import { createFormatter as concise } from "@orchestrator-c6b/manifest-summary-concise";
import { createFormatter as lines } from "@orchestrator-c6b/manifest-summary-lines";
import { createUpdateRuntime } from "live-module-updates";
import type { UpdateRuntimeOptions } from "live-module-updates";
import {
  manifestSummaryLimits,
  type ManifestSummaryFormatter,
  type ManifestSummaryInput,
} from "@orchestrator-c6b/manifest-summary-contract";

function check(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

async function refuses(operation: Promise<unknown>, accepts: (cause: unknown) => boolean): Promise<void> {
  let refused = false;
  try { await operation; }
  catch (cause) { refused = true; check(accepts(cause), "Unexpected rejecting outcome"); }
  check(refused, "The operation unexpectedly succeeded");
}

const input: ManifestSummaryInput = Object.freeze({
  name: "tenants/t1/projects/p1/contextManifests/review",
  workspace: "workspaces/main",
  agentProfileVersion: "profiles/reviewer/versions/4",
  runPolicySnapshot: "policies/readonly/snapshots/2",
  roleKey: "reviewer",
  createdAt: "2026-12-10T13:00:00Z",
});
const conciseExpected = 'Manifest "tenants/t1/projects/p1/contextManifests/review"; workspace "workspaces/main"; '
  + 'profile "profiles/reviewer/versions/4"; policy "policies/readonly/snapshots/2"; role "reviewer"; created "2026-12-10T13:00:00Z".';
const linesExpected = 'Name: "tenants/t1/projects/p1/contextManifests/review"\nWorkspace: "workspaces/main"\n'
  + 'Agent profile version: "profiles/reviewer/versions/4"\nRun policy snapshot: "policies/readonly/snapshots/2"\n'
  + 'Role: "reviewer"\nCreated at: "2026-12-10T13:00:00Z"';
const withoutRole: ManifestSummaryInput = Object.freeze({
  name: input.name, workspace: input.workspace, agentProfileVersion: input.agentProfileVersion,
  runPolicySnapshot: input.runPolicySnapshot, createdAt: input.createdAt,
});
const completed: string[] = [];

async function qualify(
  name: string,
  formatter: ManifestSummaryFormatter,
  expected: string,
  roleFragment: string,
): Promise<string> {
  const before = JSON.stringify(input);
  const signal = new AbortController().signal;
  const result = await formatter.summarize(input, { signal });
  check(result === expected, `${name}: wrong six-field result`);
  check(JSON.stringify(input) === before, `${name}: input changed`);
  completed.push(`${name}:six-fields`);

  const absent = await formatter.summarize(withoutRole, { signal });
  check(absent === expected.replace(roleFragment, ""), `${name}: absent role was not preserved`);
  completed.push(`${name}:absent-role`);
  const empty = await formatter.summarize({ ...input, roleKey: "" }, { signal });
  check(empty === expected.replace(roleFragment, roleFragment.replace('"reviewer"', '""')),
    `${name}: empty role was mistaken for absence`);
  completed.push(`${name}:empty-role`);

  const large = { ...input, workspace: "界".repeat(650) };
  check(new TextEncoder().encode(JSON.stringify(large)).byteLength < 4096, "Oversize-output setup must be valid input");
  await refuses(formatter.summarize(large, { signal }), (cause) => cause instanceof RangeError);
  completed.push(`${name}:utf8-output-refusal`);

  const controller = new AbortController();
  const reason = new Error("The original admitted request closed");
  controller.abort(reason);
  await refuses(formatter.summarize(input, { signal: controller.signal }), (cause) => cause === reason);
  completed.push(`${name}:original-cancellation`);

  const privatePath = `@orchestrator-c6b/manifest-summary-${name}/dist/index.js`;
  await refuses(import(privatePath), (cause) => cause instanceof Error
    && "code" in cause && cause.code === "ERR_PACKAGE_PATH_NOT_EXPORTED");
  completed.push(`${name}:private-export-refusal`);
  return result;
}

check(manifestSummaryLimits.inputBytes === 4096 && manifestSummaryLimits.outputBytes === 2048,
  "Installed contract byte bounds changed");
const first = await qualify("concise", concise(), conciseExpected, 'role "reviewer"; ');
const second = await qualify("lines", lines(), linesExpected, 'Role: "reviewer"\n');
check(first !== second, "The independently authored providers must demonstrate distinct useful results");
completed.push("distinct-authored-results");
console.log(`MANIFEST_SUMMARY_PACKED_RESULT ${JSON.stringify({ completed, productionAdmission: false })}`);

/** Compile against the retained LMU public declarations without importing a source alias. */
export function createInstalledLmuRuntime(
  options: UpdateRuntimeOptions<[ManifestSummaryInput, AbortSignal], string>,
) {
  return createUpdateRuntime(options);
}
