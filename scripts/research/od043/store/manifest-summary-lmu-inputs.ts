import assert from "node:assert/strict";
import type { ManifestContext, ManifestRecord } from "./manifest-summary-lmu-consumer.ts";

const selectedConsumerRoot = process.env.TEST_OD043_CONSUMER_ROOT;
assert.ok(typeof selectedConsumerRoot === "string" && selectedConsumerRoot.length > 0, "The installed packed consumer root is required");
export const consumerRoot = selectedConsumerRoot;
const selectedConciseSha256 = process.env.TEST_OD043_CONCISE_SHA256;
const selectedLinesSha256 = process.env.TEST_OD043_LINES_SHA256;
const selectedContractSha256 = process.env.TEST_OD043_CONTRACT_SHA256;
assert.ok(selectedConciseSha256 !== undefined && /^[a-f0-9]{64}$/u.test(selectedConciseSha256), "Concise archive digest is required");
assert.ok(selectedLinesSha256 !== undefined && /^[a-f0-9]{64}$/u.test(selectedLinesSha256), "Lines archive digest is required");
assert.ok(selectedContractSha256 !== undefined && /^[a-f0-9]{64}$/u.test(selectedContractSha256), "Contract archive digest is required");
export const conciseSha256 = selectedConciseSha256;
export const linesSha256 = selectedLinesSha256;
export const contractSha256 = selectedContractSha256;
export const contractId = "@orchestrator-c6b/manifest-summary-contract";
export const contractRevision = "0.0.0";
export const closureId = (archiveSha256: string) => `sha256:${archiveSha256}:contract:${contractSha256}`;

export const manifestContext: ManifestContext = Object.freeze({
  tenantId: "TEST_tenant",
  projectId: "tenants/TEST_tenant/projects/TEST_project",
  principalId: "TEST_workload_principal",
});
export const manifest: ManifestRecord = Object.freeze({
  name: `${manifestContext.projectId}/contextManifests/LMU_join`,
  workspace: `${manifestContext.projectId}/workspaces/main`,
  agentProfileVersion: `${manifestContext.projectId}/agentProfileVersions/reviewer-4`,
  runPolicySnapshot: `${manifestContext.projectId}/runPolicySnapshots/readonly-2`,
  roleKey: "reviewer",
  createdAt: "1735689600000",
  instructionRef: "TEST_private:instruction-reference",
  workSnapshotRef: "TEST_private:work-reference",
});

const selectedSocket = process.env.TEST_OD043_POSTGRES_SOCKET;
assert.ok(typeof selectedSocket === "string" && selectedSocket.startsWith("/") && selectedSocket.includes("/TEST-co-pg-") && selectedSocket.endsWith("/socket"), "The qualifier-owned TEST server is required");
export const socket = selectedSocket;
