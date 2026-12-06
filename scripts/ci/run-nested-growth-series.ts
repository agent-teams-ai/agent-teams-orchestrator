import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, resolve } from "node:path";
import { selectNative } from "./native-selection.ts";
import { nestedGrowthSeriesInputs } from "./nested-growth-selection.ts";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function record(value: unknown): Record<string, unknown> {
  assert.ok(isRecord(value));
  return value;
}

async function readRecord(path: string): Promise<Record<string, unknown>> {
  const value: unknown = JSON.parse(await readFile(path, "utf8"));
  return record(value);
}

async function writeRecord(path: string, value: unknown): Promise<void> {
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`);
}

const [directoryArgument, target] = process.argv.slice(2);
assert.equal(process.argv.length, 4, "Usage: node run-nested-growth-series.ts /absolute/new-output common|1000");
assert.ok(directoryArgument !== undefined && isAbsolute(directoryArgument));
assert.ok(target === "common" || target === "1000");
const directory = resolve(directoryArgument);
const root = process.cwd();
const head = spawnSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8", timeout: 10_000 });
if (head.error !== undefined) { throw head.error; }
assert.equal(head.status, 0, head.stderr);
const checkout = head.stdout.trim();
assert.match(checkout, /^[a-f0-9]{40}$/u);

const automatic = process.env.GITHUB_ACTIONS === "true" && process.env.GITHUB_EVENT_NAME !== "workflow_dispatch";
const observed = selectNative(root,
  automatic ? process.env.NATIVE_BASE_SHA ?? "" : checkout,
  automatic ? process.env.NATIVE_CANDIDATE_SHA ?? "" : checkout,
  nestedGrowthSeriesInputs);
const selection = { target, automatic, actualCheckout: checkout,
  selected: !automatic || observed.selected,
  reason: automatic ? observed.reason : "explicit-complete-series", nativeSelection: observed };
const expectedSizes = target === "1000" ? [1000] : [8, 100, 500];
await mkdir(directory); // A retry must use a fresh root and retain the previous attempt.
await writeRecord(join(directory, "selection.json"), selection);
console.log(JSON.stringify({ suite: "nested-growth-series", ...selection }));

if (!selection.selected) {
  assert.equal(observed.checkout, checkout);
  await writeRecord(join(directory, "execution.json"), {
    status: "not-affected", target, actualCheckout: checkout, completedSizes: [], selection,
  });
} else {
  // The owning CLI creates this child itself; selection evidence lives in its parent.
  const seriesDirectory = join(directory, "series");
  const execution: Record<string, unknown> = {
    status: "running", target, actualCheckout: checkout, expectedSizes, completedSizes: [], selection,
  };
  await writeRecord(join(directory, "execution.json"), execution);
  try {
    const args = ["packages/contexts/agent-context/tests/qualification/nested-growth/measure.ts", seriesDirectory,
      ...(target === "1000" ? ["--1000"] : [])];
    // The three existing 600-second row budgets remain independent and unchanged.
    const child = spawnSync(process.execPath, args, {
      cwd: root, encoding: "utf8", timeout: 1_900_000, maxBuffer: 4 * 1024 * 1024,
    });
    execution["child"] = { status: child.status, signal: child.signal, error: child.error?.message };
    const stdout = typeof child.stdout === "string" ? child.stdout : "";
    const stderr = typeof child.stderr === "string" ? child.stderr : "";
    await writeFile(join(directory, "series.stdout.log"), stdout, { flag: "wx" });
    await writeFile(join(directory, "series.stderr.log"), stderr, { flag: "wx" });
    process.stdout.write(stdout);
    process.stderr.write(stderr);
    if (child.error !== undefined) { throw child.error; }
    assert.equal(child.status, 0, "The selected native nested-growth series failed");

    const series = await readRecord(join(seriesDirectory, "series.json"));
    assert.equal(series["status"], "passed");
    assert.ok(Array.isArray(series["rows"]));
    const rows = series["rows"].map(record);
    assert.deepEqual(rows.map((row) => row["size"]), expectedSizes);
    const results = [];
    for (const row of rows) {
      assert.equal(row["status"], "passed");
      const attemptDirectory = row["directory"];
      assert.ok(typeof attemptDirectory === "string" && isAbsolute(attemptDirectory));
      assert.equal(dirname(attemptDirectory), seriesDirectory);
      const resultBytes = await readFile(join(attemptDirectory, "result.json"));
      const parsed: unknown = JSON.parse(resultBytes.toString("utf8"));
      const result = record(parsed);
      assert.equal(result["status"], "passed");
      assert.equal(result["completeStages"], true);
      const report = record(result["report"]);
      assert.equal(report["status"], "passed");
      assert.equal(report["size"], row["size"]);
      const source = record(report["source"]);
      assert.equal(source["head"], checkout);
      assert.equal(source["workingStatus"], "");
      const supervision = record(result["supervision"]);
      assert.equal(supervision["code"], 0);
      assert.equal(supervision["custodyQualified"], true);
      results.push({ size: row["size"], directory: attemptDirectory,
        resultSha256: createHash("sha256").update(resultBytes).digest("hex") });
    }
    execution["results"] = results;
    execution["completedSizes"] = expectedSizes;
    execution["status"] = "passed";
  } catch (error) {
    execution["status"] = "failed";
    execution["error"] = error instanceof Error ? { name: error.name, message: error.message } : String(error);
    throw error;
  } finally {
    await writeRecord(join(directory, "execution.json"), execution);
  }
}
