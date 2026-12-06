import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { open, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { readRecord, treeIdentity, writeRecord } from "./evidence.ts";
import { repositoryRoot } from "./native.ts";
import { expectedFeatureRows, expectedInventory, expectedSourcePaths } from "./oracle.ts";

/** The worker sourceStage bounds this complete child and restoration check. */
async function runSourceCheck(root: string, size: number, mode: "baseline" | "controls") {
  assert.ok(process.send, "Source qualification requires its external deadline owner");
  const directory = dirname(root);
  const before = await treeIdentity(join(root, "src"));
  const inventory = expectedInventory(size);
  assert.equal(before.files, inventory.sourceFiles);
  const inputPath = join(directory, "nested-source-input.json");
  const outputPath = join(directory, "nested-source-result.json");
  await writeRecord(inputPath, { size, inventory, paths: expectedSourcePaths(size), features: expectedFeatureRows(size) });
  const stdoutPath = join(directory, "nested-source.stdout.log");
  const stderrPath = join(directory, "nested-source.stderr.log");
  const stdout = await open(stdoutPath, "wx");
  const stderr = await open(stderrPath, "wx");
  let result: ReturnType<typeof spawnSync>;
  try {
    result = spawnSync(process.execPath, [join(repositoryRoot, "scripts/architecture/check-nested-growth-source.ts"),
      root, String(size), inputPath, outputPath, mode], {
      cwd: repositoryRoot, stdio: ["ignore", stdout.fd, stderr.fd],
      env: { ...process.env, NODE_PATH: "", NODE_OPTIONS: "", NODE_TEST_CONTEXT: undefined },
    });
  } finally { await stdout.close(); await stderr.close(); }
  if (result.error !== undefined) {
    throw result.error;
  }
  assert.equal(result.status, 0, `${JSON.stringify({ status: result.status, signal: result.signal })}\n${await readFile(stdoutPath, "utf8")}\n${await readFile(stderrPath, "utf8")}`);
  const report = await readRecord(outputPath);
  assert.equal(report["status"], "passed");
  const checkpoint = await readRecord(`${outputPath}.fms-checkpoint.json`);
  assert.equal(checkpoint["schemaVersion"], 1);
  assert.equal(checkpoint["status"], "fms-only-passed");
  assert.equal(checkpoint["size"], size);
  const timings = report["stageTimings"];
  assert.ok(timings !== null && typeof timings === "object" && !Array.isArray(timings));
  assert.equal(checkpoint["fmsWallMs"], (timings as Record<string, unknown>)["fmsWallMs"]);
  assert.ok(typeof checkpoint["fmsWallMs"] === "number" && Number.isFinite(checkpoint["fmsWallMs"]));
  assert.ok(typeof (timings as Record<string, unknown>)["graphWallMs"] === "number");
  assert.deepEqual(await treeIdentity(join(root, "src")), before);
  return { ...report, source: before };
}

export async function qualifySource(root: string, size: number) {
  return runSourceCheck(root, size, "baseline");
}

export async function qualifySourceControls(root: string) {
  return runSourceCheck(root, 8, "controls");
}
