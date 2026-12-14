import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, realpath, stat } from "node:fs/promises";
import { isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import {
  projectQualitySourceTopology,
  type QualitySourceTopology,
} from "@agent-teams/feature-module-standard/quality-topology";
import {
  EXPECTED_STANDARD,
  readProductionFeaturePaths,
  validateConstructActivation,
} from "./validate-feature-module-standard-profile.mjs";

export const QUALITY_TOPOLOGY_PATH = "architecture/foundation/quality-source-topology.json";
export const QUALITY_PROFILE_PATH = "architecture/foundation/quality-source-coverage.yaml";
const AUTHORITY_PATH = "architecture/feature-module-standard-profile.json";
const CATALOG_PATH = "architecture/package-catalog.yaml";
const ADAPTER_PATH = "scripts/architecture/validate-quality-topology.ts";
const TEST_PACKAGES = [
  {
    root: "packages/contexts/agent-context/tests/qualification/sandbox-manifest",
    name: "@test/orchestrator-manifest-foundation",
  },
  ...["contract", "concise", "lines"].map((name) => ({
    root: `packages/contexts/agent-context/tests/qualification/manifest-summary-authors/${name}`,
    name: `@orchestrator-c6b/manifest-summary-${name}`,
  })),
];
const PROJECTION_INPUTS = [
  AUTHORITY_PATH, CATALOG_PATH, QUALITY_PROFILE_PATH, ADAPTER_PATH,
  ...TEST_PACKAGES.map(({ root }) => `${root}/package.json`),
];

function canonicalRepositoryPath(value: unknown, label: string): asserts value is string {
  assert.ok(
    typeof value === "string" &&
      value.length > 0 &&
      !isAbsolute(value) &&
      !value.includes("\\") &&
      !value.includes(":") &&
      !Array.from(value).some((character) => { const code = character.charCodeAt(0); return code < 0x20 || code === 0x7f; }) &&
      value.split("/").every((part) => part.length > 0 && part !== "." && part !== ".."),
    `${label} must be a canonical repository-relative path.`,
  );
}

function assertWithinRepository(root: string, candidate: string, label: string): void {
  const path = relative(root, candidate);
  assert.ok(
    path.length > 0 && path !== ".." && !path.startsWith(`..${sep}`) && !isAbsolute(path),
    `${label} must resolve inside the repository root.`,
  );
}

async function confinedRepositoryPath(root: string, path: string, label: string): Promise<string> {
  const actual = await realpath(resolve(root, path));
  assertWithinRepository(root, actual, label);
  return actual;
}

type MaterializedModule = {
  readonly root: string;
  readonly sourceRoot: string;
  readonly testRoots: readonly string[];
};
type QualityProjection = QualitySourceTopology & {
  readonly derivedFrom: readonly { readonly path: string; readonly sha256: string }[];
};

function record(value: unknown, label: string): Record<string, unknown> {
  assert.ok(value !== null && typeof value === "object" && !Array.isArray(value), label);
  return Object.fromEntries(Object.entries(value));
}

function strings(value: unknown): readonly string[] {
  assert.ok(Array.isArray(value), "Quality topology requires an explicit path list.");
  return value.map((path: unknown) => {
    canonicalRepositoryPath(path, "Quality topology path");
    return path;
  });
}

async function materializedModules(root: string, value: unknown): Promise<MaterializedModule[]> {
  assert.ok(Array.isArray(value), "Quality topology requires the package catalog.");
  const repositoryRoot = await realpath(root);
  const modules: MaterializedModule[] = [];
  for (const item of value) {
    const entry = record(item, "Package catalog entries must be records.");
    const packageRoot = entry["path"];
    canonicalRepositoryPath(packageRoot, "Package catalog path");
    let packageDirectory: string;
    try {
      packageDirectory = await realpath(resolve(repositoryRoot, packageRoot));
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "ENOENT") {
        continue;
      }
      throw error;
    }
    assertWithinRepository(repositoryRoot, packageDirectory, "Package catalog directory");
    let packageManifest: string;
    try {
      packageManifest = await realpath(resolve(packageDirectory, "package.json"));
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "ENOENT") {
        continue;
      }
      throw error;
    }
    assertWithinRepository(repositoryRoot, packageManifest, "Package manifest");
    assert.ok((await stat(packageManifest)).isFile(), "Package manifest must be a file.");
    assert.notEqual(
      entry["role"],
      "app",
      "Materialized applications require explicit quality adoption.",
    );
    for (const directory of ["src", "tests"]) {
      const materializedDirectory = await realpath(resolve(packageDirectory, directory));
      assertWithinRepository(repositoryRoot, materializedDirectory, `Package ${directory} root`);
      assert.ok(
        (await stat(materializedDirectory)).isDirectory(),
        `Quality topology requires ${packageRoot}/${directory}.`,
      );
    }
    modules.push({
      root: packageRoot,
      sourceRoot: `${packageRoot}/src`,
      testRoots: [`${packageRoot}/tests`],
    });
  }
  assert.ok(modules.length > 0, "Quality topology requires a materialized module.");
  return modules;
}

// The primary local FMS profile remains authoritative. This adapter translates
// its materialized package facts into the public mapper's supported input, then
// records neutral quality roots rather than forging another standard identity.
export async function deriveQualityTopology(root = process.cwd()): Promise<QualityProjection> {
  const repositoryRoot = await realpath(root);
  const inputs = new Map(
    await Promise.all(
      PROJECTION_INPUTS.map(async (path) => {
        const input = await confinedRepositoryPath(repositoryRoot, path, "Quality projection input");
        return [path, await readFile(input, "utf8")] as const;
      }),
    ),
  );
  const read = (path: string): string => {
    const source = inputs.get(path);
    assert.ok(source !== undefined, `Missing quality projection input ${path}.`);
    return source;
  };
  const authority = record(JSON.parse(read(AUTHORITY_PATH)), "FMS authority must be a record.");
  assert.deepEqual(
    authority["standard"],
    EXPECTED_STANDARD,
    "Quality topology projection requires the exact accepted FMS v1.1 authority.",
  );
  const adoption = record(authority["adoption"], "FMS adoption must be a record.");
  const scope = record(adoption["scope"], "FMS scope must be a record.");
  const productionRoots = strings(scope["production_roots"]);
  await Promise.all(
    productionRoots.map((path) =>
      confinedRepositoryPath(repositoryRoot, path, "Quality production root"),
    ),
  );
  validateConstructActivation(
    adoption["constructs"],
    await readProductionFeaturePaths(repositoryRoot, productionRoots),
  );
  const catalog = record(parse(read(CATALOG_PATH)), "Package catalog must be a record.");
  const quality = record(parse(read(QUALITY_PROFILE_PATH)), "Quality profile must be a record.");
  assert.equal(
    quality["schemaVersion"],
    5,
    "Quality topology requires quality-source-coverage v5.",
  );
  assert.equal(
    quality["topologyPath"],
    QUALITY_TOPOLOGY_PATH,
    "Quality topology path has drifted.",
  );
  const sourcePolicyPath = quality["sourcePolicyPath"];
  canonicalRepositoryPath(sourcePolicyPath, "Quality source policy path");
  const topology = projectQualitySourceTopology(
    {
      schemaVersion: 1,
      standard: authority["standard"],
      productionRoots,
      applicationRoots: [],
      excludedRoots: strings(scope["excluded_roots"]),
      topology: { sourcePolicy: sourcePolicyPath },
      modules: await materializedModules(root, catalog["packages"]),
    },
    sourcePolicyPath,
  );
  for (const { root: testRoot, name } of TEST_PACKAGES) {
    const testPackage = record(JSON.parse(read(`${testRoot}/package.json`)), "Manifest TEST package must be a record.");
    assert.equal(testPackage["name"], name);
    assert.equal(testPackage["private"], true, "Manifest qualification requires a private TEST package.");
    assert.equal(testPackage["type"], "module");
    assert.ok(
      topology.testRoots.some((path) => testRoot.startsWith(`${path}/`)),
      "Manifest TEST package must remain inside the owning module's test scope.",
    );
    assert.equal(topology.packageRoots.includes(testRoot), false,
      "Manifest TEST package must not be materialized as a production module.");
  }
  return {
    ...topology,
    packageRoots: [...topology.packageRoots, ...TEST_PACKAGES.map(({ root: testRoot }) => testRoot)].toSorted(),
    derivedFrom: [...inputs]
      .map(([path, source]) => ({
        path,
        sha256: createHash("sha256").update(source).digest("hex"),
      }))
      .toSorted((a, b) => a.path.localeCompare(b.path)),
  };
}

export async function checkQualityTopology(root = process.cwd()): Promise<void> {
  const repositoryRoot = await realpath(root);
  const projection = await confinedRepositoryPath(
    repositoryRoot,
    QUALITY_TOPOLOGY_PATH,
    "Quality topology projection",
  );
  assert.deepEqual(
    JSON.parse(await readFile(projection, "utf8")),
    await deriveQualityTopology(repositoryRoot),
    "Quality topology projection has drifted from accepted authority or materialized packages.",
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await checkQualityTopology();
  console.log("Foundation quality topology projection matches Orchestrator authority.");
}
