import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import {
  checkQualityTopology as checkFeatureTopology,
  QUALITY_TOPOLOGY_PATH as FEATURE_TOPOLOGY_PATH,
} from "./validate-quality-topology.mjs";

export const QUALITY_TOPOLOGY_PATH = "architecture/foundation/quality-source-topology.json";
function mapping(value: unknown): Record<string, unknown> {
  assert.ok(
    value !== null && typeof value === "object" && !Array.isArray(value),
    "Expected a mapping.",
  );
  return value as Record<string, unknown>;
}
function paths(value: unknown): string[] {
  assert.ok(
    Array.isArray(value) && value.every((path: unknown) => typeof path === "string"),
    "Expected paths.",
  );
  return value;
}

/** Adapt the existing checked FMS view; do not establish another module authority. */
export async function expectedQualityTopology(root: string) {
  await checkFeatureTopology(root);
  const feature = mapping(JSON.parse(await readFile(resolve(root, FEATURE_TOPOLOGY_PATH), "utf8")));
  const sourcePolicy = mapping(
    parse(
      await readFile(resolve(root, "architecture/foundation/source-dependencies.yaml"), "utf8"),
    ),
  );
  assert.equal(sourcePolicy["rootPackage"], true);
  assert.ok(Array.isArray(feature["modules"]));
  const modules = feature["modules"].map(mapping);
  return {
    schemaVersion: 1,
    censusRoots: [...new Set([...paths(feature["productionRoots"]), "tooling"])],
    packageRoots: [".", ...paths(sourcePolicy["packageRoots"])],
    sourceRoots: modules.map((module) => {
      assert.equal(typeof module["sourceRoot"], "string");
      return String(module["sourceRoot"]);
    }),
    testRoots: modules.flatMap((module) => paths(module["testRoots"])),
    excludedRoots: paths(feature["excludedRoots"]),
    toolingFiles: [],
  };
}
export async function checkQualityTopology(root = process.cwd()): Promise<void> {
  assert.deepEqual(
    JSON.parse(await readFile(resolve(root, QUALITY_TOPOLOGY_PATH), "utf8")),
    await expectedQualityTopology(root),
    "Quality topology projection has drifted from accepted authority or materialized packages.",
  );
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await checkQualityTopology();
  console.log("Foundation quality topology projection matches Orchestrator authority.");
}
