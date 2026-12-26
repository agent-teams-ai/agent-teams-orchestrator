import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { parse } from "yaml";
import { deriveQualityTopology } from "./validate-quality-topology.ts";
import { readProductionFeaturePaths } from "./validate-feature-module-standard-profile.mjs";
import { assertSelectedCms, record, runtimeMechanisms, runtimePolicyMechanisms, strings, type CmsFacts } from "./validate-consumer-module-standard.ts";

const repositoryRoot = fileURLToPath(new URL("../../", import.meta.url));

async function json(path: string): Promise<unknown> {
  return JSON.parse(await readFile(join(repositoryRoot, path), "utf8"));
}

async function yaml(path: string): Promise<unknown> {
  return parse(await readFile(join(repositoryRoot, path), "utf8"));
}

function standardSection(document: string): string {
  return document.slice(document.indexOf("## Consumer module standard\n"), document.indexOf("## API and metadata ownership\n"));
}

async function observeRuntimeDependencies(
  sourceRoots: readonly string[],
  readManifest = json,
): Promise<string[]> {
  const paths = ["package.json", ...sourceRoots.map((root) => join(dirname(root), "package.json"))];
  const manifests = await Promise.all(paths.map((path) => readManifest(path)));
  return manifests.flatMap(runtimeMechanisms);
}

async function observeFacts(): Promise<CmsFacts> {
  const topology = await deriveQualityTopology(repositoryRoot);
  const sourcePaths = strings(await readProductionFeaturePaths(repositoryRoot, topology.censusRoots));
  const runtimeDependencies = await observeRuntimeDependencies(topology.sourceRoots);
  const catalogs = record(record(await yaml("pnpm-workspace.yaml"))["catalogs"]);
  const cohort = record(catalogs["foundation-test"]);
  return {
    sourceRoots: topology.sourceRoots,
    compositionFiles: sourcePaths.filter((path) =>
      path.includes("/composition/") && /\.[cm]?[jt]sx?$/u.test(path)),
    runtimeDependencies,
    runtimeAllowedPackages: runtimePolicyMechanisms(await yaml("architecture/foundation/source-dependencies.yaml")),
    selectedPair: {
      "@get-modular/core": cohort["@get-modular/core"],
      "@get-modular/assembly": cohort["@get-modular/assembly"],
    },
  };
}

const profile = await json("architecture/consumer-module-standard.json");
const facts = await observeFacts();

test("selected CMS binds the accepted standard and every actual production seam", async () => {
  assertSelectedCms(profile, facts);
  const decision = await readFile(join(repositoryRoot, "docs/decisions/0124-refresh-pending-consumer-module-standard-selection.md"), "utf8");
  const standard = record(record(profile)["standard"]);
  assert.ok(decision.includes("status: accepted"));
  for (const field of ["commit", "sha256"]) {
    const value = standard[field];
    assert.ok(typeof value === "string" && decision.includes(value));
  }
  const evidenceRoot = "architecture/cms-evidence/2026-12-26";
  const previous = await readFile(join(repositoryRoot, evidenceRoot, "previous.txt"), "utf8");
  const selected = await readFile(join(repositoryRoot, evidenceRoot, "selected.txt"), "utf8");
  assert.equal(createHash("sha256").update(previous).digest("hex"), "c54d74ee921f892c0982c7551402e4dcc9b17b5ec10e0d8e5ea191b8756df7e3");
  assert.equal(createHash("sha256").update(selected).digest("hex"), standard["sha256"]);
  assert.equal(standardSection(selected), standardSection(previous), "Reviewed CMS section changed");
  assert.equal(createHash("sha256").update(standardSection(selected)).digest("hex"), "ec739208c3ef8770b200164c367b40057c42d5ea6a87d3910b958e6c6f508a34");
});

test("selected CMS rejects an omitted owner, new composition seam or changed cohort", () => {
  assertSelectedCms(profile, facts);
  const root = facts.sourceRoots[0];
  assert.ok(root !== undefined);
  assert.throws(() => assertSelectedCms(profile, { ...facts, sourceRoots: facts.sourceRoots.slice(1) }), /production-root census mismatch/u);
  assert.throws(() => assertSelectedCms(profile, { ...facts, sourceRoots: [...facts.sourceRoots, "packages/extra/src"] }), /production-root census mismatch/u);
  assert.throws(() => assertSelectedCms(profile, { ...facts, compositionFiles: [...facts.compositionFiles, `${root}/composition/undeclared.ts`] }), /composition inventory mismatch/u);
  assert.throws(() => assertSelectedCms(profile, { ...facts, selectedPair: { ...facts.selectedPair, "@get-modular/core": "0.0.0" } }), /catalog selection drift/u);
  const standard = record(record(profile)["standard"]);
  assert.throws(() => assertSelectedCms({ ...record(profile), standard: { ...standard, commit: "9ead0ae89e8907486f75cf55c8da532fbb235db3" } }, facts), /standard drift/u);
  assert.throws(() => assertSelectedCms({ ...record(profile), standard: { ...standard, sha256: "invalid" } }, facts), /standard drift/u);
});

test("selected CMS distinguishes TEST tooling from unadmitted production mechanisms", async () => {
  assertSelectedCms(profile, facts);
  const devDependencies = { "@get-modular/core": "catalog:foundation-test", "live-module-updates": "0.5.0" };
  assert.deepEqual(runtimeMechanisms({ devDependencies }), []);
  for (const dependencies of [
    { "@get-modular/core": "0.8.0" },
    { "live-module-updates": "0.5.0" },
    { "@extension-foundation/core": "0.1.0" },
    { "@agent-teams/sync-foundation": "0.3.0" },
    { "@agent-teams/sync-contracts": "0.0.0" },
    { awilix: "1.0.0" },
    { alias: "npm:live-module-updates@0.5.0" },
    { alias: "npm:@agent-teams/sync-foundation@0.3.0" },
    { alias: "npm:@agent-teams/sync-contracts@0.0.0" },
    { alias: "npm:@get-modular/core@0.8.0" },
  ]) {
    for (const field of ["dependencies", "peerDependencies", "optionalDependencies"]) {
      const found = runtimeMechanisms({ [field]: dependencies });
      assert.equal(found.length, 1);
      assert.throws(() => assertSelectedCms(profile, { ...facts, runtimeDependencies: found }), /runtime packages require/u);
    }
  }
  // The root is an actual workspace importer, even while its source is tooling-only.
  // Inject one changed manifest at the existing discovery boundary, not just a
  // precomputed dependency list. Development-only fixture dependencies remain legal.
  const ownerManifestPaths = facts.sourceRoots.map((path) => join(dirname(path), "package.json"));
  const manifestPaths = ["package.json", ...ownerManifestPaths];
  const manifests = new Map(await Promise.all(manifestPaths.map(async (path) => [path, record(await json(path))] as const)));
  const readFixture = (path: string) => {
    const manifest = manifests.get(path);
    assert.ok(manifest !== undefined, `Unknown fixture manifest: ${path}`);
    return Promise.resolve(manifest);
  };
  for (const target of manifestPaths) {
    const base = await readFixture(target);
    for (const field of ["dependencies", "peerDependencies", "optionalDependencies"]) {
      for (const [name, specifier] of [
        ["@get-modular/core", "catalog:foundation-test"],
        ["cms-alias", "npm:@agent-teams/sync-foundation@0.3.0"],
      ]) {
        assert.ok(name !== undefined && specifier !== undefined);
        const observed = await observeRuntimeDependencies(facts.sourceRoots, (path) =>
          path === target ? Promise.resolve({ ...base, [field]: {
            ...record(base[field] ?? {}), [name]: specifier,
          } }) : readFixture(path));
        assert.deepEqual(observed, [name], `${target}:${field}:${name}`);
        assert.throws(() => assertSelectedCms(profile, { ...facts, runtimeDependencies: observed }), /runtime packages require/u);
      }
    }
    const development = await observeRuntimeDependencies(facts.sourceRoots, (path) =>
      path === target ? Promise.resolve({ ...base, devDependencies: { ...record(base["devDependencies"] ?? {}), ...devDependencies } }) : readFixture(path));
    assert.deepEqual(development, facts.runtimeDependencies);
  }
  const boundary = { allow: { packages: ["@get-modular/core"] } };
  assert.deepEqual(runtimePolicyMechanisms({ boundaries: [{ ...boundary, dependencyMode: "development" }] }), []);
  const runtimeAllowedPackages = runtimePolicyMechanisms({ boundaries: [boundary] });
  assert.deepEqual(runtimeAllowedPackages, ["@get-modular/core"]);
  assert.throws(() => assertSelectedCms(profile, { ...facts, runtimeAllowedPackages }), /runtime imports require/u);
});
