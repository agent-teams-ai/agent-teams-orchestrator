import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile, realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { assertBinding, callable, row, rows, text, type Row } from "./preflight-contract.ts";
import { pathName, sha256 } from "./host-contract.ts";

const preparation = ".github/preparation/orch-managed-v6-20261201";
const retainedSources = [
  "host-contract.test.ts",
  "host-contract.ts",
  "host-integration.ts",
  "host-runtime.ts",
  "installed-runtime.ts",
  "preflight-contract.ts",
  "preflight.test.ts",
  "preflight.ts",
  "producer-check.test.ts",
  "producer-check.ts",
  "producer-source-runtime.ts",
];
export function callerFormatFiles(tracked: readonly string[]): string[] {
  assert.equal(new Set(tracked).size, tracked.length);
  const required = [
    ...[...retainedSources, "producer-format.ts", "tsconfig.json"].map(
      (name) => preparation + "/" + name,
    ),
    ".github/workflows/orchestrator-v6-producer-20261201.yml",
    ".github/workflows/orchestrator-managed-v6-20261201.yml",
  ];
  for (const path of required) {
    assert(tracked.includes(path), "Missing maintained input: " + path);
  }
  const sources = tracked.filter(
    (path) => path.startsWith(preparation + "/") && path.endsWith(".ts"),
  );
  return [...new Set([...sources, ...required])].map(pathName).toSorted();
}
export function assertFormatReport(value: unknown, expected: readonly string[]): void {
  assert(expected.length > 0);
  assert.deepEqual(expected, [...new Set(expected)].toSorted());
  const report = row(value);
  assert.equal(report["command"], "format:check");
  assert.equal(report["status"], "passed");
  assert.equal(report["exitCode"], 0);
  assert(typeof report["durationMs"] === "number" && Number.isFinite(report["durationMs"]));
  assert(report["durationMs"] >= 0);
  const details = row(report["details"]);
  assert.equal(details["schemaVersion"], 1);
  assert.equal(details["completed"], true);
  assert.equal(details["sourceBytesUnchanged"], true);
  assert.equal(details["failure"], undefined);
  assert.equal(details["retainedControlDirectory"], undefined);
  const digest = sha256(Buffer.from(JSON.stringify(expected)));
  for (const field of ["requested", "validated", "attempted"]) {
    assert.deepEqual(details[field], expected);
    assert.equal(row(details["digests"])[field], digest);
  }
  const batches = rows(details["batches"]);
  assert(batches.length > 0 && batches.length <= expected.length);
  const completedFiles: string[] = [];
  for (const batch of batches) {
    assert.equal(batch["completed"], true);
    const files = batch["files"];
    assert(Array.isArray(files) && files.length > 0);
    completedFiles.push(...files.map(text));
    const result = row(batch["result"]);
    assert.equal(result["exitCode"], 0);
    assert.equal(result["signal"], null);
    assert(typeof result["stdout"] === "string" && typeof result["stderr"] === "string");
    const facts = row(result["facts"]);
    assert.equal(facts["initiatingCause"], "exit");
    assert.equal(facts["completionRequestedBeforeExitObservation"], false);
    assert.deepEqual(facts["observedExit"], { exitCode: 0, signal: null });
    assert.equal(facts["outputBounded"], true);
    assert.equal(facts["incompleteCustody"], false);
    assert.deepEqual(facts["lateFailureCodes"], []);
  }
  assert.deepEqual(completedFiles, expected);
}
export async function runLiteralFormat(
  api: Row,
  cwd: string,
  files: readonly string[],
  signal: AbortSignal,
): Promise<Row> {
  assert.equal(api["formatFilesContractVersion"], 1);
  const run = api["runCommand"];
  assert(callable(run));
  return row(await run({ command: "format:check", cwd, signal, formatFiles: [...files] }));
}
async function main(): Promise<void> {
  assert.equal(process.argv.length, 2);
  assert.equal(process.env["ORCH_EXECUTION_MODE"], "producer");
  assert.equal(process.env["RUN_CONTEXT_OBSERVATION_PG"], undefined);
  const lane = process.env["PRODUCER_LANE"];
  assert(lane === "source-node24" || lane === "source-node26");
  assert.equal(process.versions.node, lane === "source-node24" ? "24.21.0" : "26.11.1");
  const root = text(process.env["PRODUCER_CHECKOUT"]);
  assert.equal(await realpath(root), root);
  assert.equal(process.cwd(), root);
  assert.equal(fileURLToPath(import.meta.url), join(root, preparation, "producer-format.ts"));
  const binding: unknown = JSON.parse(
    await readFile(join(root, preparation, "binding.json"), "utf8"),
  );
  assert.equal(assertBinding(binding)["executionAuthority"], null);
  const tracked = execFileSync("git", ["--no-replace-objects", "ls-files", "-z"], {
    cwd: root,
    encoding: "utf8",
    maxBuffer: 8 * 1024 * 1024,
  })
    .split("\0")
    .filter(Boolean);
  const files = callerFormatFiles(tracked);
  const require = createRequire(join(root, "package.json"));
  const manifestPath = await realpath(require.resolve("stack-toolchain/package.json"));
  assert(manifestPath.startsWith(root + "/node_modules/"));
  const manifest: unknown = JSON.parse(await readFile(manifestPath, "utf8"));
  assert.equal(row(manifest)["name"], "stack-toolchain");
  assert.equal(row(manifest)["version"], "0.3.1");
  const versionsPath = await realpath(require.resolve("stack-toolchain/toolchain-manifest.json"));
  assert.equal(dirname(versionsPath), dirname(manifestPath));
  const versions: unknown = JSON.parse(await readFile(versionsPath, "utf8"));
  const packageName = "stack-toolchain";
  const api: unknown = await import(packageName);
  const report = await runLiteralFormat(row(api), root, files, new AbortController().signal);
  console.log(JSON.stringify(report));
  assert.deepEqual(report["versions"], versions);
  assertFormatReport(report, files);
}
if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
