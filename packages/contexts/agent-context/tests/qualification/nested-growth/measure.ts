import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import { measureNestedGrowth } from "./supervise.ts";
import { writeRecord } from "./evidence.ts";

// This is the explicit owning growth route. The selected small witness remains
// bounded independently; the large series does not raise its timeout or selection.
const [directory, target] = process.argv.slice(2);
assert.ok(process.argv.length === 3 || process.argv.length === 4,
  "Usage: pnpm architecture:nested-growth /absolute/new-output [--1000]");
assert.ok(target === undefined || target === "--1000", "The only separate growth target is --1000");
assert.ok(directory !== undefined && isAbsolute(directory));
const sizes = target === "--1000" ? [1000] : [8, 100, 500];
await mkdir(directory); // Refuse to overwrite a previous or uncertain attempt.
const rows = [];
for (const size of sizes) {
  const result = await measureNestedGrowth({ size, directoryParent: directory });
  rows.push({ size, directory: result.directory, wallMs: result.supervision.wallMs,
    status: result.report["status"] });
  await writeRecord(join(directory, "series.json"), { rows,
    status: size === sizes.at(-1) ? "passed" : "running",
    thousand: target === "--1000" ? "separate growth row; executed by this route" : "separate growth row; not executed by this route",
    scope: "private nested TEST qualification; no production performance claim or ADR-0118 adoption" });
  console.log(JSON.stringify(rows.at(-1)));
}
