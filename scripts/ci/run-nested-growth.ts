import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { nestedGrowthInputs } from "./nested-growth-selection.ts";
import { selectNative } from "./native-selection.ts";

const contract = "architecture/foundation/nested-growth-tests.json";
const contractSha256 = "d66d713a70bfeef0f7d8f55154afebb633f274e3ba88fb4dd8cfec20442867f7";
const file = "packages/contexts/agent-context/tests/qualification/nested-growth/installed-nested-growth.case.ts";
const selection = process.env.GITHUB_ACTIONS === "true"
  ? selectNative(process.cwd(), process.env.NATIVE_BASE_SHA ?? "", process.env.NATIVE_CANDIDATE_SHA ?? "", nestedGrowthInputs)
  : { selected: true, reason: "complete-local-qualification" };
console.log(JSON.stringify({ suite: "installed-nested-growth-eight", ...selection }));

if (selection.selected) {
  assert.equal(createHash("sha256").update(await readFile(contract)).digest("hex"), contractSha256,
    "The required nested-growth identity changed from its reviewed contract");
  const manifestPath = fileURLToPath(import.meta.resolve("@agent-teams/engineering-foundation/package.json"));
  const manifest: unknown = JSON.parse(await readFile(manifestPath, "utf8"));
  assert.ok(manifest !== null && typeof manifest === "object" && "bin" in manifest);
  const bins = manifest.bin;
  assert.ok(bins !== null && typeof bins === "object" && "agent-teams-node-test" in bins);
  const bin = bins["agent-teams-node-test"];
  assert.ok(typeof bin === "string");
  const child = spawnSync(process.execPath, [join(dirname(manifestPath), bin), "--contract", contract, "--", file], {
    encoding: "utf8", timeout: 300_000, maxBuffer: 4 * 1024 * 1024,
  });
  if (child.error !== undefined) {
    throw child.error;
  }
  process.stdout.write(child.stdout);
  process.stderr.write(child.stderr);
  assert.equal(child.status, 0, `Nested-growth required execution failed: ${JSON.stringify({ status: child.status, signal: child.signal })}`);
  assert.ok(child.stdout.includes("2 required identities completed"), "The selected nested-growth identity did not complete");
}
