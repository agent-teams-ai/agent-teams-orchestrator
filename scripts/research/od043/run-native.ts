import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { selectNative } from "../../ci/native-selection.ts";
import { od043Inputs } from "./native-selection.ts";

const contract = "scripts/research/od043/required-tests.json";
const contractSha256 = "7ab6daf91727e724b662b5902c1d3ed433889b4feb797f0cf41514e51dd92cca";
const selection = process.env.GITHUB_ACTIONS === "true"
  ? selectNative(process.cwd(), process.env.NATIVE_BASE_SHA ?? "", process.env.NATIVE_CANDIDATE_SHA ?? "", od043Inputs)
  : { selected: true, reason: "complete-local-qualification" };
console.log(JSON.stringify({ suite: "od043-native-postgres", ...selection }));

if (selection.selected) {
  assert.equal(createHash("sha256").update(await readFile(contract)).digest("hex"), contractSha256,
    "The required OD-043 identities changed from their reviewed contract");
  const manifestPath = fileURLToPath(import.meta.resolve("@agent-teams/engineering-foundation/package.json"));
  const manifest: unknown = JSON.parse(await readFile(manifestPath, "utf8"));
  assert.ok(manifest !== null && typeof manifest === "object" && "bin" in manifest);
  const bins = manifest.bin;
  assert.ok(bins !== null && typeof bins === "object" && "agent-teams-node-test" in bins);
  const bin = bins["agent-teams-node-test"];
  assert.ok(typeof bin === "string");
  const child = spawnSync(process.execPath, [join(dirname(manifestPath), bin), "--contract", contract,
    "--", "scripts/research/od043/store/store.test.ts"], {
    encoding: "utf8", timeout: 180_000, maxBuffer: 4 * 1024 * 1024,
  });
  if (child.error !== undefined) { throw child.error; }
  process.stdout.write(child.stdout);
  process.stderr.write(child.stderr);
  assert.equal(child.status, 0, `OD-043 required execution failed: ${JSON.stringify({ status: child.status, signal: child.signal })}`);
  assert.ok(child.stdout.includes("8 required identities completed"), "The selected OD-043 identities did not complete");
}
