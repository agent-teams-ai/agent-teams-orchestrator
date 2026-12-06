import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { setTimeout } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { scopeValues, type PublicationObservation } from "./model.ts";
import { executable, fixture, prepared, publication } from "./fixture.ts";

await test("OD-043 PostgreSQL keeps original cleanup debt separate from a recovered acquisition", async () => {
  const host = await fixture();
  try {
    const { store, scope } = await host.installation("cleanup-identities");
    const initial = await store.read();
    const command = publication(initial, "B");
    assert.equal(await prepared(store, initial, command), true);
    const receipt = await store.publish(initial.owner, command);
    assert.equal(receipt.status, "committed");
    assert.equal(await store.beginCleanup(initial.owner, command.acquisitionId), false);
    const claimed = await store.claimOwner("owner-B", initial.owner);
    assert.ok(claimed);
    const replacement = publication(claimed, "B", "recover-B");
    assert.equal(await prepared(store, claimed, replacement), true);
    const recovered = await store.recoverAcquisition(claimed.owner, replacement.acquisitionId, claimed.head);
    assert.ok(recovered);
    assert.deepEqual(recovered.head, claimed.head);
    assert.equal(recovered.acquisitionId, replacement.acquisitionId);
    assert.equal(await store.beginCleanup(initial.owner, replacement.acquisitionId), false);
    assert.equal(await store.beginCleanup(initial.owner, command.acquisitionId), true);
    const incomplete = { complete: false, detail: "TEST-owned-resource-remains" };
    assert.equal(await store.recordCleanup(initial.owner, command.acquisitionId, incomplete), true);
    const original = await store.acquisition(command.acquisitionId);
    assert.ok(original);
    assert.equal(original.state, "cleanup-pending");
    assert.equal(original.originalCleanup, JSON.stringify(incomplete));
    const replacementBefore = await store.acquisition(replacement.acquisitionId);
    await host.restart();
    const restarted = host.store(scope);
    assert.deepEqual(await restarted.acquisition(command.acquisitionId), original);
    const complete = { complete: true, detail: "TEST-original-resource-reconciled" };
    assert.equal(await restarted.recordCleanup(initial.owner, command.acquisitionId, complete), true);
    assert.equal(await restarted.recordCleanup(initial.owner, command.acquisitionId, incomplete), false);
    const released = await restarted.acquisition(command.acquisitionId);
    assert.ok(released);
    assert.equal(released.state, "released");
    assert.equal(released.originalCleanup, JSON.stringify(incomplete));
    assert.equal(released.latestCleanup, JSON.stringify(complete));
    assert.deepEqual(await restarted.acquisition(replacement.acquisitionId), replacementBefore);
    assert.deepEqual(await restarted.read(), recovered);
    assert.deepEqual(await restarted.lookup(command), receipt);
  } finally { await host.close(); }
});

await test("OD-043 PostgreSQL captures the original command before awaiting a database lock", async () => {
  const host = await fixture();
  try {
    const { store, scope } = await host.installation("captured-command");
    const initial = await store.read();
    const command = publication(initial, "B");
    assert.equal(await prepared(store, initial, command), true);
    const lock = await host.pools.owner.connect();
    try {
      await lock.query("BEGIN");
      await lock.query("SELECT 1 FROM od043_extension_host.installations WHERE installation_id = $1 FOR UPDATE",
        [scope.installationId]);
      const mutable = { ...command, expectedHead: { ...command.expectedHead }, candidate: { ...command.candidate } };
      const mutableOwner = { ...initial.owner };
      const pending = store.publish(mutableOwner, mutable);
      mutable.originalRequest = "late-caller-change";
      mutable.expectedHead.revision = "late-caller-change";
      mutable.candidate.closureId = "late-caller-change";
      mutableOwner.ownerId = "late-caller-change";
      await lock.query("COMMIT");
      const result = await pending;
      assert.ok(result.status === "committed");
      assert.deepEqual(result.command, command);
    } finally {
      await lock.query("ROLLBACK");
      lock.release();
    }
    for (const key of ["tenantId", "projectId", "targetId", "sourceIncarnation"] as const) {
      const foreign = host.store({ ...scope, [key]: "different-scope" });
      assert.deepEqual(await foreign.lookup(command), { status: "unknown" });
      await assert.rejects(foreign.read(), /installation-unavailable/u);
    }
    assert.deepEqual(await store.lookup(publication(initial, "missing")), { status: "unknown" });
  } finally { await host.close(); }
});

await test("OD-043 PostgreSQL binds owner claim retries and each physical acquisition separately", async () => {
  const host = await fixture();
  try {
    const { store } = await host.installation("owner-and-acquisition");
    const initial = await store.read();
    const command = publication(initial, "B");
    assert.equal(await prepared(store, initial, command), true);
    assert.equal(await prepared(store, initial, command), true);
    assert.equal(await store.stage(initial.owner,
      { ...command.candidate, closureId: "different-closure" }, command.acquisitionId), false);
    assert.equal(await store.stage(initial.owner, command.candidate, "different-acquisition"), false);
    assert.equal((await store.publish(initial.owner, command)).status, "committed");
    const claimed = await store.claimOwner("owner-B", initial.owner);
    assert.ok(claimed);
    assert.equal(await store.claimOwner("owner-A", claimed.owner), undefined);
    assert.deepEqual(await store.claimOwner("owner-B", initial.owner), claimed);
    assert.equal(await store.claimOwner("owner-B", { ...initial.owner, epoch: "99" }), undefined);
    assert.equal(await store.claimOwner("owner-B", claimed.owner), undefined);
    assert.equal(await store.stage(initial.owner, executable("C"), "acquisition-C"), false);
    assert.equal(await store.setEnablement(initial.owner, "removed"), undefined);
    const old = await store.publish(initial.owner, publication(claimed, "C"));
    assert.ok(old.status === "rejected");
    assert.equal(old.reason, "owner-fenced");
    const reacquired = publication(claimed, "B", "TEST-recovery-B");
    assert.notEqual(reacquired.acquisitionId, command.acquisitionId);
    assert.equal(await prepared(store, claimed, reacquired), true);
    const again = await store.claimOwner("owner-C", claimed.owner);
    assert.ok(again);
    assert.equal(await store.claimOwner("owner-B", initial.owner), undefined);
    assert.deepEqual((await store.read()).owner, { ownerId: "owner-C", epoch: "3" });
  } finally { await host.close(); }
});

await test("OD-043 PostgreSQL rolls the head back when the original receipt cannot commit", async () => {
  const host = await fixture();
  try {
    const { store } = await host.installation("receipt-rollback");
    const initial = await store.read();
    const command = publication(initial, "B", "TEST-refused-receipt");
    assert.equal(await prepared(store, initial, command), true);
    await host.pools.owner.query(`ALTER TABLE od043_extension_host.publication_attempts
      ADD CONSTRAINT test_receipt_failure CHECK (attempt_id <> 'TEST-refused-receipt')`);
    assert.deepEqual(await store.publish(initial.owner, command), { status: "unknown" });
    assert.deepEqual(await store.read(), initial);
    assert.deepEqual(await store.lookup(command), { status: "unknown" });
    await host.pools.owner.query(`ALTER TABLE od043_extension_host.publication_attempts
      DROP CONSTRAINT test_receipt_failure`);
    assert.equal((await store.publish(initial.owner, command)).status, "committed");
    assert.equal((await store.read()).head.generationId, "B");
  } finally { await host.close(); }
});

async function losePublicationReply(host: Awaited<ReturnType<typeof fixture>>) {
  const { store, scope } = await host.installation("lost-reply-after-commit");
  const initial = await store.read();
  const command = publication(initial, "B", "TEST-lost-reply-B");
  assert.equal(await prepared(store, initial, command), true);
  const sockets = await host.pools.owner.query<{ unix_socket_directories: string }>("SHOW unix_socket_directories");
  const socket = sockets.rows[0]?.unix_socket_directories;
  assert.ok(socket !== undefined && socket.startsWith("/") && socket.includes("/TEST-co-pg-"));
  const child = spawnSync(process.execPath,
    [fileURLToPath(new URL("./lost-reply-worker.ts", import.meta.url)), socket, ...scopeValues(scope)],
    { encoding: "utf8", timeout: 15000, killSignal: "SIGKILL" });
  assert.equal(child.error, undefined, child.stderr);
  assert.equal(child.signal, "SIGKILL", child.stderr);
  assert.equal(child.status, null);
  assert.equal(child.stdout, "");

  // Observe the durable outcome from a different connection, not a response
  // from the terminated publisher or a fabricated successful receipt.
  const observed = await host.pools.owner.query<{
    outcome: string; next_generation_id: string | null; next_revision: string | null;
  }>(
    "SELECT outcome, next_generation_id, next_revision FROM od043_extension_host.publication_attempts WHERE installation_id = $1 AND attempt_id = $2",
    [scope.installationId, command.attemptId],
  );
  assert.equal(observed.rows.length, 1);
  const witness = observed.rows[0];
  assert.ok(witness);
  assert.equal(witness.outcome, "committed");
  assert.equal(witness.next_generation_id, "B");
  assert.ok(witness.next_revision !== null && witness.next_revision !== "");
  assert.notEqual(witness.next_revision, initial.head.revision);
  const expected: PublicationObservation = {
    status: "committed", command, previousHead: initial.head,
    head: { generationId: "B", revision: witness.next_revision },
  };
  // Disable while the initiating caller has received no publication receipt.
  const disabled = await store.setEnablement(initial.owner, "disabled");
  assert.ok(disabled);
  assert.equal(disabled.enabled, false);
  assert.deepEqual(disabled.head, expected.head);
  return { scope, command, expected, disabled };
}

await test("OD-043 PostgreSQL retains committed history and disable tombstones across a real restart", async () => {
  const host = await fixture();
  try {
    const { store, scope } = await host.installation("restart-tombstone");
    const sibling = await host.installation("independent-sibling");
    const siblingBefore = await sibling.store.read();
    const lost = await losePublicationReply(host);
    const initial = await store.read();
    const command = publication(initial, "B");
    assert.equal(await prepared(store, initial, command), true);
    const committed = await store.publish(initial.owner, command);
    assert.equal(committed.status, "committed");
    const disabled = await store.setEnablement(initial.owner, "disabled");
    assert.ok(disabled);
    assert.equal(disabled.enabled, false);
    assert.notEqual(disabled.basis, initial.basis);
    await host.restart();
    const restarted = host.store(scope);
    assert.deepEqual(await restarted.lookup(command), committed);
    assert.deepEqual(await restarted.read(), disabled);
    const lostStore = host.store(lost.scope);
    assert.deepEqual(await lostStore.read(), lost.disabled);
    assert.deepEqual(await lostStore.lookup(lost.command), lost.expected);
    assert.deepEqual(await lostStore.publish(lost.disabled.owner, lost.command), lost.expected);
    assert.deepEqual(await lostStore.publish(lost.disabled.owner, { ...lost.command, originalRequest: "changed-lost-request" }),
      { status: "refused", reason: "attempt-payload-mismatch" });
    assert.deepEqual(await lostStore.read(), lost.disabled);
    const lostRemoved = await lostStore.setEnablement(lost.disabled.owner, "removed");
    assert.ok(lostRemoved);
    assert.equal(lostRemoved.removed, true);
    const recovered = await restarted.claimOwner("owner-B", disabled.owner);
    assert.ok(recovered);
    assert.deepEqual(recovered.owner, { ownerId: "owner-B", epoch: "2" });
    assert.equal(recovered.enabled, false);
    assert.equal(await restarted.stage(recovered.owner, executable("C"), "acquisition-C"), false);
    const rejected = await restarted.publish(recovered.owner, publication(recovered, "C"));
    assert.ok(rejected.status === "rejected");
    assert.equal(rejected.reason, "installation-disabled");
    const removed = await restarted.setEnablement(recovered.owner, "removed");
    assert.ok(removed);
    assert.equal(removed.removed, true);
    const stillRemoved = await restarted.setEnablement(recovered.owner, "disabled");
    assert.ok(stillRemoved);
    assert.equal(stillRemoved.removed, true);
    await host.restart();
    assert.deepEqual(await host.store(scope).read(), stillRemoved);
    const lostAfterRestart = host.store(lost.scope);
    assert.deepEqual(await lostAfterRestart.read(), lostRemoved);
    assert.deepEqual(await lostAfterRestart.lookup(lost.command), lost.expected);
    assert.deepEqual(await lostAfterRestart.publish(lostRemoved.owner, lost.command), lost.expected);
    assert.deepEqual(await lostAfterRestart.read(), lostRemoved);
    assert.deepEqual(await host.store(sibling.scope).read(), siblingBefore);
    const data = await host.pools.owner.query<{ value: string }>(
      "SELECT value FROM od043_extension_host.unrelated_owner_data WHERE id = 'source-manifest-sentinel'",
    );
    assert.equal(data.rows[0]?.value, "unchanged");
  } finally { await host.close(); }
});

await test("OD-043 PostgreSQL serializes waiting publishers against the exact previous head", async () => {
  const host = await fixture();
  try {
    const { store, scope } = await host.installation("racing-heads");
    await host.pools.owner.query(
      "ALTER ROLE test_runtime SET default_transaction_isolation TO 'repeatable read'",
    );
    const initial = await store.read();
    const commands = [publication(initial, "B"), publication(initial, "C")];
    for (const command of commands) {
      assert.equal(await prepared(store, initial, command), true);
    }
    const lock = await host.pools.owner.connect();
    let outcomes: readonly PublicationObservation[] = [];
    try {
      await lock.query("BEGIN");
      await lock.query("SELECT 1 FROM od043_extension_host.installations WHERE installation_id = $1 FOR UPDATE",
        [scope.installationId]);
      const pending = Promise.all(commands.map((command) => store.publish(initial.owner, command)));
      let waiting = 0;
      for (let attempt = 0; attempt < 200 && waiting < 2; attempt += 1) {
        const rows = await host.pools.owner.query<{ count: string }>(`
          SELECT count(*)::text FROM pg_stat_activity
          WHERE usename = 'test_runtime' AND wait_event_type = 'Lock'
        `);
        waiting = Number(rows.rows[0]?.count);
        if (waiting < 2) { await setTimeout(10); }
      }
      await lock.query("COMMIT");
      outcomes = await pending;
      assert.equal(waiting, 2, "Both actual PostgreSQL publishers must wait before the lock is released");
    } finally {
      await lock.query("ROLLBACK");
      lock.release();
    }
    const winner = outcomes.find((value) => value.status === "committed");
    const loser = outcomes.find((value) => value.status === "rejected");
    assert.ok(winner?.status === "committed");
    assert.ok(loser?.status === "rejected");
    assert.equal(loser.reason, "head-changed");
    assert.deepEqual((await store.read()).head, winner.head);
    const current = await store.read();
    const next = publication(current, "D");
    assert.equal(await prepared(store, current, next), true);
    assert.equal((await store.publish(current.owner, next)).status, "committed");
    assert.deepEqual(await store.lookup(winner.command), winner);
    assert.deepEqual(await store.lookup(loser.command), loser);
    assert.equal((await store.read()).head.generationId, "D");
  } finally { await host.close(); }
});

await test("OD-043 PostgreSQL retains an immutable original publication receipt", async () => {
  const host = await fixture();
  try {
    const { store, scope } = await host.installation("original-receipt");
    const initial = await store.read();
    const command = publication(initial, "B");
    assert.equal(await prepared(store, initial, command), true);
    const [committed, concurrent] = await Promise.all([
      store.publish(initial.owner, command), store.publish(initial.owner, command),
    ]);
    assert.ok(committed.status === "committed");
    assert.deepEqual(concurrent, committed);
    assert.deepEqual(await store.lookup(command), committed);
    assert.deepEqual(await store.publish(initial.owner, command), committed);
    const after = await store.read();
    assert.equal(after.head.generationId, "B");
    assert.notEqual(after.head.revision, "head-A");
    assert.deepEqual(after.executable, executable("B"));
    const rows = await host.pools.owner.query<{ count: string }>(
      "SELECT count(*)::text FROM od043_extension_host.publication_attempts WHERE installation_id = $1",
      [scope.installationId],
    );
    assert.equal(rows.rows[0]?.count, "1");
    await assert.rejects(host.pools.runtime.query(
      "UPDATE od043_extension_host.publication_attempts SET reason = 'changed' WHERE installation_id = $1",
      [scope.installationId],
    ), /permission denied/u);
    assert.deepEqual(await store.lookup(command), committed);
  } finally { await host.close(); }
});

await test("OD-043 PostgreSQL refuses changed original request bindings without rewriting history", async () => {
  const host = await fixture();
  try {
    const { store } = await host.installation("changed-payload");
    const initial = await store.read();
    const command = publication(initial, "B");
    assert.equal(await prepared(store, initial, command), true);
    const committed = await store.publish(initial.owner, command);
    assert.equal(committed.status, "committed");
    const variants = [
      { ...command, originalRequest: "different-original-request" },
      { ...command, acquisitionId: "different-acquisition" },
      { ...command, basis: "different-basis" },
      { ...command, expectedHead: { ...command.expectedHead, generationId: "different-generation" } },
      { ...command, expectedHead: { ...command.expectedHead, revision: "different-revision" } },
      ...Object.keys(command.candidate).map((key) => ({ ...command,
        candidate: { ...command.candidate, [key]: "different-candidate-field" } })),
    ];
    for (const variant of variants) {
      assert.deepEqual(await store.publish(initial.owner, variant),
        { status: "refused", reason: "attempt-payload-mismatch" });
      assert.deepEqual(await store.lookup(variant),
        { status: "refused", reason: "attempt-payload-mismatch" });
    }
    assert.deepEqual(await store.lookup(command), committed);
    assert.equal((await store.read()).head.generationId, "B");
  } finally { await host.close(); }
});
