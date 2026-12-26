import assert from "node:assert/strict";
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

async function observeFacts(): Promise<CmsFacts> {
  const topology = await deriveQualityTopology(repositoryRoot);
  const sourcePaths = strings(await readProductionFeaturePaths(repositoryRoot, topology.censusRoots));
  const manifests = await Promise.all(topology.sourceRoots.map((root) => json(join(dirname(root), "package.json"))));
  const catalogs = record(record(await yaml("pnpm-workspace.yaml"))["catalogs"]);
  const cohort = record(catalogs["foundation-test"]);
  return {
    sourceRoots: topology.sourceRoots,
    compositionFiles: sourcePaths.filter((path) =>
      path.includes("/composition/") && /\.[cm]?[jt]sx?$/u.test(path)),
    runtimeDependencies: manifests.flatMap(runtimeMechanisms),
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
  const decision = await readFile(join(repositoryRoot, "docs/decisions/0123-current-shared-artifacts-and-replaceable-persistence.md"), "utf8");
  const standard = record(record(profile)["standard"]);
  assert.ok(decision.includes("status: accepted"));
  for (const field of ["commit", "sha256"]) {
    const value = standard[field];
    assert.ok(typeof value === "string" && decision.includes(value));
  }
});

test("selected CMS rejects an omitted owner, new composition seam or changed cohort", () => {
  assertSelectedCms(profile, facts);
  const root = facts.sourceRoots[0];
  assert.ok(root !== undefined);
  assert.throws(() => assertSelectedCms(profile, { ...facts, sourceRoots: facts.sourceRoots.slice(1) }), /production-root census mismatch/u);
  assert.throws(() => assertSelectedCms(profile, { ...facts, sourceRoots: [...facts.sourceRoots, "packages/extra/src"] }), /production-root census mismatch/u);
  assert.throws(() => assertSelectedCms(profile, { ...facts, compositionFiles: [...facts.compositionFiles, `${root}/composition/undeclared.ts`] }), /composition inventory mismatch/u);
  assert.throws(() => assertSelectedCms(profile, { ...facts, selectedPair: { ...facts.selectedPair, "@get-modular/core": "0.0.0" } }), /catalog selection drift/u);
});

test("selected CMS distinguishes TEST tooling from unadmitted production mechanisms", () => {
  assertSelectedCms(profile, facts);
  const devDependencies = { "@get-modular/core": "catalog:foundation-test", "live-module-updates": "0.5.0" };
  assert.deepEqual(runtimeMechanisms({ devDependencies }), []);
  for (const dependencies of [
    { "@get-modular/core": "0.8.0" },
    { "live-module-updates": "0.5.0" },
    { "@extension-foundation/core": "0.1.0" },
    { awilix: "1.0.0" },
    { alias: "npm:live-module-updates@0.5.0" },
  ]) {
    for (const field of ["dependencies", "peerDependencies", "optionalDependencies"]) {
      const found = runtimeMechanisms({ [field]: dependencies });
      assert.equal(found.length, 1);
      assert.throws(() => assertSelectedCms(profile, { ...facts, runtimeDependencies: found }), /runtime packages require/u);
    }
  }
  const boundary = { allow: { packages: ["@get-modular/core"] } };
  assert.deepEqual(runtimePolicyMechanisms({ boundaries: [{ ...boundary, dependencyMode: "development" }] }), []);
  const runtimeAllowedPackages = runtimePolicyMechanisms({ boundaries: [boundary] });
  assert.deepEqual(runtimeAllowedPackages, ["@get-modular/core"]);
  assert.throws(() => assertSelectedCms(profile, { ...facts, runtimeAllowedPackages }), /runtime imports require/u);
});
