import assert from "node:assert/strict";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createProcessExecutor } from "node-or-bun";
import { createNodeProcessAdapter } from "node-or-bun/node";
import { parse } from "yaml";

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function record(value: unknown): JsonRecord {
  assert.ok(isRecord(value), "Source fixture value must be a record.");
  return value;
}

function records(value: unknown): JsonRecord[] {
  assert.ok(Array.isArray(value) && value.every(isRecord), "Expected a record list.");
  return value;
}

function stringValue(value: unknown): string {
  assert.ok(typeof value === "string", "Expected a string.");
  return value;
}

const foundationManifestPath = fileURLToPath(
  import.meta.resolve("@agent-teams/engineering-foundation/package.json"),
);
const foundationManifest = record(JSON.parse(await readFile(foundationManifestPath, "utf8")));
const foundationCli = join(
  dirname(foundationManifestPath),
  stringValue(record(foundationManifest["bin"])["agent-teams-foundation"]),
);
const executor = createProcessExecutor(createNodeProcessAdapter());
const repositoryRoot = fileURLToPath(new URL("../../", import.meta.url));
const configPath = "architecture/foundation/source-dependencies.yaml";
const policy = record(parse(await readFile(join(repositoryRoot, configPath), "utf8")));

// The installed public CLI owns policy evaluation. The shared executor owns
// bounded capture, timeout and direct-child cleanup, including failed checks.
async function inspectSource(root: string) {
  const result = await executor.run({
    command: process.execPath,
    args: [foundationCli, "check", "architecture.source-dependencies", "--consumer", root, "--json"],
    cwd: root,
    timeoutMs: 60_000,
    strictUtf8: true,
  });
  assert.equal(result.signal, null, result.stderr);
  return { ...result, report: record(JSON.parse(result.stdout)) };
}

async function writeJson(root: string, path: string, value: unknown): Promise<void> {
  await mkdir(join(root, dirname(path)), { recursive: true });
  await writeFile(join(root, path), `${JSON.stringify(value, null, 2)}\n`);
}

test("live source policy is schema v3 with root package and workspace package roots", () => {
  assert.equal(policy["schemaVersion"], 3);
  assert.equal(policy["rootPackage"], true);
  assert.equal(Object.hasOwn(policy, "includeRootPackage"), false);
  assert.deepEqual(policy["packageRoots"], [
    "packages/contexts/agent-context",
    "packages/contexts/agent-context/tests/qualification/manifest-summary-authors",
    "packages/contexts/agent-context/tests/qualification/sandbox-manifest",
    "packages/platform/local-host-control",
    "tooling/architecture-conformance",
  ]);
});

test("oxlint counterexample fixtures are classified as fixture.lint", () => {
  assert.ok(Array.isArray(policy["governedRoots"]));
  assert.ok(policy["governedRoots"].includes("tooling/lint-fixtures"));
  const fixture = records(policy["boundaries"]).find((boundary) => boundary["id"] === "fixture.lint");
  assert.ok(fixture, "fixture.lint must exist");
  assert.equal(fixture["dependencyMode"], "development");
  assert.deepEqual(fixture["roots"], ["tooling/lint-fixtures"]);
  assert.deepEqual(record(fixture["allow"])["runtimeReferences"], ["dynamic"]);
});

test("source v3 rejects includeRootPackage as an unknown public field", async () => {
  const root = await mkdtemp(join(tmpdir(), "orch-foundation-include-root-"));
  try {
    await mkdir(join(root, dirname(configPath)), { recursive: true });
    await writeJson(root, "package.json", {
      name: "@agent-teams/orchestrator-repository", private: true, type: "module",
    });
    await writeFile(join(root, "pnpm-workspace.yaml"), "packages: []\n");
    await writeFile(
      join(root, configPath),
      `${await readFile(join(repositoryRoot, configPath), "utf8")}\nincludeRootPackage: true\n`,
    );
    await writeJson(root, "foundation.config.yaml", {
      schemaVersion: 1,
      project: { id: "foundation-include-root-fixture" },
      capabilities: { "architecture.source-dependencies": { configPath } },
    });
    const result = await inspectSource(root);
    assert.notEqual(result.report["outcome"], "passed", result.stdout);
    assert.match(result.stdout, /includeRootPackage|unknown property|invalid-input/iu);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("source v3 rejects missing declared roots and unowned governed dist source", async () => {
  for (const mutation of ["missing-root", "unowned-dist"]) {
    const root = await mkdtemp(join(tmpdir(), "orchestrator-source-census-"));
    try {
      await mkdir(join(root, "dist"));
      await writeJson(root, "package.json", {
        name: "@fixture/source-census", private: true, type: "module",
      });
      await writeFile(join(root, "pnpm-workspace.yaml"), "packages: []\n");
      await writeFile(join(root, "dist/known.ts"), "export const known = 1;\n");
      await writeJson(root, "source-policy.yaml", {
        schemaVersion: 3,
        workspace: { kind: "pnpm", manifest: "pnpm-workspace.yaml" },
        rootPackage: true,
        packageRoots: [],
        governedRoots: ["dist"],
        boundaries: [{
          id: "fixture.known",
          roots: ["dist/known.ts"],
          entrypoints: ["dist/known.ts"],
          allow: { boundaries: [], packages: [], builtins: [], runtimeReferences: [] },
        }],
      });
      await writeJson(root, "foundation.config.yaml", {
        schemaVersion: 2,
        project: { id: "orchestrator-source-census-fixture" },
        capabilities: { "architecture.source-dependencies": { configPath: "source-policy.yaml" } },
      });
      const baseline = await inspectSource(root);
      assert.equal(baseline.exitCode, 0, baseline.stdout);
      if (mutation === "missing-root") {
        await rm(join(root, "dist"), { recursive: true });
      } else {
        await writeFile(join(root, "dist/uncovered.ts"), "export const uncovered = 1;\n");
      }
      const rejected = await inspectSource(root);
      assert.notEqual(rejected.exitCode, 0, rejected.stdout);
      assert.match(
        rejected.stdout,
        mutation === "missing-root" ? /SOURCE_DIRECTORY_UNAVAILABLE/u : /dist\/uncovered\.ts/u,
      );
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  }
});

const manifestPackage = "packages/contexts/agent-context";
const manifestFeature = `${manifestPackage}/src/features/sandbox-manifest`;
const manifestBoundary = "context.agent-context.sandbox-manifest";

async function copyManifestFixture(root: string): Promise<void> {
  await cp(join(repositoryRoot, manifestPackage, "src"), join(root, manifestPackage, "src"), {
    recursive: true,
  });
  await cp(join(repositoryRoot, manifestPackage, "package.json"), join(root, manifestPackage, "package.json"));
  await writeJson(root, "package.json", {
    name: "@fixture/manifest-persistence-boundary", private: true, type: "module",
  });
  const workspace = record(parse(await readFile(join(repositoryRoot, "pnpm-workspace.yaml"), "utf8")));
  await writeJson(root, "pnpm-workspace.yaml", { ...workspace, packages: [manifestPackage] });
  // Keep the actual runtime boundary rules and complete feature source. Only the
  // disposable fixture's package/root selection differs from the live repository.
  const boundaries = records(policy["boundaries"]).filter((boundary) =>
    stringValue(boundary["id"]).startsWith(`${manifestBoundary}.`) &&
    boundary["dependencyMode"] === "runtime");
  assert.ok(boundaries.length > 0);
  const sourcePolicy: JsonRecord = {
    ...policy,
    packageRoots: [manifestPackage],
    governedRoots: [`${manifestPackage}/src`],
    boundaries,
  };
  delete sourcePolicy["rootPackage"];
  await writeJson(root, configPath, sourcePolicy);
  await writeJson(root, "foundation.config.yaml", {
    schemaVersion: 2,
    project: { id: "manifest-persistence-boundary-fixture" },
    capabilities: { "architecture.source-dependencies": { configPath } },
  });
}

test("live Manifest boundaries reject ORM types and concrete persistence in the core and public API", async () => {
  const root = await mkdtemp(join(tmpdir(), "orchestrator-persistence-boundary-"));
  const controls = [
    {
      path: "domain/manifest.ts",
      source: 'import type { EntityManager } from "@mikro-orm/postgresql";\nexport type DomainSession = EntityManager;\n',
      subject: `${manifestBoundary}.domain->@mikro-orm/postgresql`,
    },
    {
      path: "application/ports/manifest-store.ts",
      source: 'export type { EntityManager } from "@mikro-orm/postgresql";\n',
      subject: `${manifestBoundary}.ports->@mikro-orm/postgresql`,
    },
    {
      path: "application/api.ts",
      source: 'export type PersistenceRecord = import("@mikro-orm/core").EntityName<object>;\n',
      subject: `${manifestBoundary}.models->@mikro-orm/core`,
    },
    {
      path: "application/create-manifest-api.ts",
      source: 'export { createMikroOrmManifestStore } from "../adapters/outbound/persistence/mikro-orm-manifest-store.js";\n',
      subject: `${manifestBoundary}.application->${manifestBoundary}.outbound`,
    },
    {
      path: "api.ts",
      source: 'export type { EntityManager } from "@mikro-orm/postgresql";\n',
      subject: `${manifestBoundary}.feature-api->@mikro-orm/postgresql`,
    },
    {
      path: "api.ts",
      source: 'export { createSandboxManifestFeature } from "./composition/feature-module-factory.js";\n',
      subject: `${manifestBoundary}.feature-api->${manifestBoundary}.composition`,
    },
  ];
  try {
    await copyManifestFixture(root);
    const baseline = await inspectSource(root);
    assert.equal(baseline.exitCode, 0, baseline.stdout);
    assert.equal(baseline.report["outcome"], "passed", baseline.stdout);
    for (const control of controls) {
      const path = `${manifestFeature}/${control.path}`;
      const original = await readFile(join(root, path), "utf8");
      try {
        await writeFile(join(root, path), `${original}\n${control.source}`);
        const rejected = await inspectSource(root);
        assert.notEqual(rejected.exitCode, 0, `${control.subject}: ${rejected.stdout}`);
        assert.equal(rejected.report["outcome"], "violations", rejected.stdout);
        const diagnostics = records(rejected.report["capabilities"])
          .flatMap((capability) => records(capability["diagnostics"]));
        assert.ok(diagnostics.some((diagnostic) =>
          diagnostic["subject"] === control.subject &&
          record(diagnostic["location"])["path"] === path), rejected.stdout);
      } finally {
        await writeFile(join(root, path), original);
      }
    }
    const restored = await inspectSource(root);
    assert.equal(restored.exitCode, 0, restored.stdout);
    assert.equal(restored.report["outcome"], "passed", restored.stdout);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
