import assert from "node:assert/strict";
import test from "node:test";
import type { ManifestSummaryInput } from "@orchestrator-c6b/manifest-summary-contract";
import { createFormatter } from "@orchestrator-c6b/manifest-summary-concise";

const input: ManifestSummaryInput = Object.freeze({
  name: "sandboxes/review",
  workspace: "workspaces/main",
  agentProfileVersion: "profiles/reviewer/versions/4",
  runPolicySnapshot: "policies/readonly/snapshots/2",
  roleKey: "reviewer",
  createdAt: "2026-12-10T13:00:00Z",
});

test("concise author describes all six exact values without changing the input", async () => {
  const result = await createFormatter().summarize(input, { signal: new AbortController().signal });
  assert.equal(result,
    'Manifest "sandboxes/review"; workspace "workspaces/main"; profile "profiles/reviewer/versions/4"; '
    + 'policy "policies/readonly/snapshots/2"; role "reviewer"; created "2026-12-10T13:00:00Z".');
  assert.equal(input.roleKey, "reviewer");
  assert.ok(Object.isFrozen(input));
});

test("concise author quotes plain text and distinguishes an absent role", async () => {
  const { roleKey: _roleKey, ...withoutRole } = input;
  const result = await createFormatter().summarize({ ...withoutRole, name: 'line\n"quoted" <b>&' },
    { signal: new AbortController().signal });
  assert.equal(result,
    'Manifest "line\\n\\"quoted\\" <b>&"; workspace "workspaces/main"; profile "profiles/reviewer/versions/4"; '
    + 'policy "policies/readonly/snapshots/2"; created "2026-12-10T13:00:00Z".');
  assert.equal(result.includes("; role "), false);
});

test("concise author rejects an oversized UTF-8 result instead of truncating it", async () => {
  const value = { ...input, workspace: "界".repeat(650) };
  assert.ok(new TextEncoder().encode(JSON.stringify(value)).byteLength < 4096);
  await assert.rejects(createFormatter().summarize(value, { signal: new AbortController().signal }),
    { name: "RangeError", message: "Manifest summary exceeds the output byte limit." });
});

test("concise author propagates the original cooperative abort reason", async () => {
  const controller = new AbortController();
  const reason = new Error("Original summary request closed");
  controller.abort(reason);
  await assert.rejects(createFormatter().summarize(input, { signal: controller.signal }),
    (error: unknown) => error === reason);
});
