import assert from "node:assert/strict";
import { borrowedFixture, executable } from "./fixture.ts";
import type { InstallationScope, PublicationCommand } from "./model.ts";
import { loadManifestSummaryConsumer, type ManifestAuthorization } from "./manifest-summary-lmu-consumer.ts";
import { closureId, conciseSha256, consumerRoot, contractSha256, linesSha256, manifest, manifestContext, socket } from "./manifest-summary-lmu-inputs.ts";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function record(value: unknown): Record<string, unknown> {
  assert.ok(isRecord(value), "Original TEST receipt must be a record");
  return value;
}
function string(value: unknown): string {
  assert.ok(typeof value === "string");
  return value;
}
function scopeOf(value: unknown): InstallationScope {
  const source = record(value);
  return {
    installationId: string(source["installationId"]), tenantId: string(source["tenantId"]),
    projectId: string(source["projectId"]), targetId: string(source["targetId"]),
    sourceIncarnation: string(source["sourceIncarnation"]),
  };
}
function commandOf(receipt: unknown): PublicationCommand {
  const command = record(record(receipt)["command"]);
  const head = record(command["expectedHead"]);
  const candidate = record(command["candidate"]);
  return {
    attemptId: string(command["attemptId"]), acquisitionId: string(command["acquisitionId"]),
    originalRequest: string(command["originalRequest"]), basis: string(command["basis"]),
    expectedHead: { generationId: string(head["generationId"]), revision: string(head["revision"]) },
    candidate: {
      generationId: string(candidate["generationId"]), artifactDigest: string(candidate["artifactDigest"]),
      closureId: string(candidate["closureId"]), contractId: string(candidate["contractId"]),
      contractRevision: string(candidate["contractRevision"]),
    },
  };
}

const serialized = process.env.TEST_OD043_JOIN_BEFORE_RESTART;
assert.ok(serialized, "Recovery requires the original pre-restart worker receipt");
const before = record(JSON.parse(serialized));
assert.equal(before["productionAdmission"], false);
assert.deepEqual(before["candidateArchives"], { A: conciseSha256, B: linesSha256, contract: contractSha256 });
assert.equal(before["oldInvocation"], "A");
assert.equal(before["newInvocation"], "B");
assert.equal(before["heldACompletedAfterB"], true);
assert.equal(before["adoption"], "observed");
assert.equal(before["retention"], 1);
assert.equal(before["ownershipReleased"], true);
const scope = scopeOf(before["scope"]);
assert.equal(scope.installationId, "manifest-summary-lmu-join");
const { featureModule } = await loadManifestSummaryConsumer(consumerRoot);
const host = await borrowedFixture(socket, false);
try {
  const restartedStore = host.store(scope);
  const durable = await restartedStore.read();
  assert.equal(durable.head.generationId, "B");
  assert.equal(durable.executable.artifactDigest, linesSha256);
  assert.equal(durable.executable.closureId, closureId(linesSha256));
  assert.equal(durable.enabled, false);
  assert.equal(durable.removed, true);
  for (const [key, status] of [["durableReceipt", "committed"], ["disabledReceipt", "rejected"], ["removedReceipt", "rejected"]] as const) {
    const receipt = record(before[key]);
    assert.equal(receipt["status"], status);
    assert.deepEqual(await restartedStore.lookup(commandOf(receipt)), receipt);
  }
  assert.equal(await restartedStore.stage(durable.owner, executable("E"), "after-restart"), false);
  let readAuthorizations = 0;
  const authorization: ManifestAuthorization = {
    async assertAuthorized(context, action, resource) {
      assert.deepEqual(context, manifestContext);
      assert.equal(action, "context.read");
      assert.equal(resource, manifest.name);
      readAuthorizations++;
    },
  };
  const restartedOrm = await host.createRuntimeOrm();
  const restartedFeature = featureModule.createSandboxManifestFeature({
    orm: restartedOrm, migrationPool: host.pools.owner, authorization,
    nextId: () => "TEST_manifest_summary_outbox_after_restart",
  });
  assert.deepEqual(await restartedFeature.api.getManifest(manifestContext, { name: manifest.name }), manifest);
  assert.equal(readAuthorizations, 1);
  const outboxCount = await host.pools.owner.query<{ count: string }>("SELECT count(*)::text AS count FROM agent_context.outbox");
  assert.equal(outboxCount.rows[0]?.count, "1");
  console.log(`OD043_LMU_JOIN_RESULT ${JSON.stringify({
    profile: "private-test",
    durableHead: durable.head,
    durableExecutableDigest: durable.executable.artifactDigest,
    durableReceipt: "committed", disabledReceipt: "rejected", removedReceipt: "rejected",
    afterRestartRemoved: durable.removed,
    manifestSurvivedRestart: true,
    candidateArchives: before["candidateArchives"],
    oldInvocation: before["oldInvocation"], newInvocation: before["newInvocation"],
    heldACompletedAfterB: before["heldACompletedAfterB"], adoption: before["adoption"],
    retention: before["retention"], ownershipReleased: before["ownershipReleased"],
    productionAdmission: false,
  })}`);
} finally {
  await host.close();
}
