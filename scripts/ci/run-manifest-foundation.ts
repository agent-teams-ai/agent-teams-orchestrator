import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { manifestFoundationInputs } from "./manifest-foundation-selection.ts";
import { selectNative } from "./native-selection.ts";

const contract = "architecture/foundation/manifest-foundation-tests.json";
const contractSha256 = "26add57603d495a1693ba9c5406e06062ddff3c7b44105787b3f0341e08e5c1d";
const file = "packages/contexts/agent-context/tests/qualification/installed/installed-foundation.case.ts";
const selection = process.env.GITHUB_ACTIONS === "true"
  ? selectNative(process.cwd(), process.env.NATIVE_BASE_SHA ?? "", process.env.NATIVE_CANDIDATE_SHA ?? "", manifestFoundationInputs)
  : { selected: true, reason: "complete-local-qualification" };
console.log(JSON.stringify({ suite: "manifest-installed-foundation", ...selection }));

if (selection.selected) {
  assert.equal(createHash("sha256").update(await readFile(contract)).digest("hex"), contractSha256,
    "The required Manifest identity changed from its reviewed contract");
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
  assert.equal(child.status, 0, `Manifest required execution failed: ${JSON.stringify({ status: child.status, signal: child.signal })}`);
  assert.ok(child.stdout.includes("1 required identities completed"), "The selected Manifest identity did not complete");
}
