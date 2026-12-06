import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
import test from "node:test";
import { assemblyFor, declareModule, input } from "@get-modular/assembly";
import { checkWiring } from "@get-modular/conformance";
import { delivered, liveSubscriptions, settled } from "@get-modular/observation/testing";
import type { PoolClient } from "pg";
import { createBatchHost } from "./batch-host.ts";
import { Manifest, owner, type RegistrationMap } from "./contracts.ts";
import { context, durableEvents, manifest } from "./manifest-fixture.ts";
import { followManifest } from "./manifest-projection.ts";
import { batchWiring } from "./manifest.wiring.ts";
import { policyEntry, registrationEntry } from "./registration-module.ts";

async function failedPolicy(host: Awaited<ReturnType<typeof createBatchHost>>) {
  const calls: string[] = [];
  const cause = new Error("TEST first policy failed");
  const first = policyEntry("test-policy/first", {
    name: "first", inspect: () => { calls.push("first"); throw cause; },
  });
  const after = policyEntry("test-policy/after", {
    name: "after", inspect: () => { calls.push("after"); return "allow"; },
  });
  const registration = registrationEntry((error) => { host.reports.push(error); });
  const borrowed = input<RegistrationMap>()(declareModule({
    moduleId: "test-policy/manifest", implementationId: "test-policy/manifest", owner,
    provides: [Manifest.provide()], slots: [],
  }));
  const result = await assemblyFor<RegistrationMap>().prepare({
    profileId: "test-policy/failure", modules: [registration, first, after], roots: { registration }, inputs: { borrowed },
    bindings: [{ consumerImplementationId: "test-manifest/registration/default", slotId: "policies", providerImplementationIds: ["test-policy/first", "test-policy/after"] }],
  });
  if (result.status !== "prepared") {
    assert.fail(JSON.stringify(result));
  }
  const scope = host.lifetime.resources.child({ name: "TEST-failed-policy" });
  try {
    const run = await result.prepared.run({ scope: scope.resources, inputs: { borrowed: { [Manifest.id]: host.feature } } });
    if (run.status !== "succeeded") {
      assert.fail(JSON.stringify(run));
    }
    const before = await durableEvents(host.cluster.owner);
    await assert.rejects(run.roots.registration.seed(context, manifest("TEST_failed_policy")), (error) => error === cause);
    assert.deepEqual(calls, ["first"]);
    assert.deepEqual(await durableEvents(host.cluster.owner), before);
  } finally {
    assert.equal((await scope.control.close()).complete, true);
  }
}

await test("installed batch Host preserves Manifest behavior and independent optional-many wiring", async () => {
  const host = await createBatchHost();
  try {
    checkWiring(host.preparation.composition, [batchWiring], { declarations: host.declarations });
    const wrongOrder = {
      ...batchWiring,
      rows: [
        { consumer: "test-manifest/feature/postgres", slot: "ids", providers: ["test-batch/event-ids"] },
        { consumer: "test-manifest/registration/default", slot: "policies", providers: ["test-batch/timestamp", "test-batch/instruction"] },
      ],
    };
    assert.throws(() => checkWiring(host.preparation.composition, [wrongOrder], { declarations: host.declarations }), { code: "conformance.wiring.mismatch" });
    const first = manifest("TEST_batch_first");
    const second = { ...manifest("TEST_batch_second"), createdAt: "-1" };
    assert.deepEqual(await host.importAll([first, first, second]), ["committed", "committed", "committed"]);
    assert.deepEqual(await host.feature.api.getManifest(context, { name: first.name }), first);
    assert.deepEqual(await host.feature.api.getManifest(context, { name: second.name }), second);
    assert.deepEqual(await durableEvents(host.cluster.owner), ["TEST-batch-event-1", "TEST-batch-event-2"]);
    assert.deepEqual(host.policies, ["instruction", "timestamp", "instruction", "timestamp", "instruction", "timestamp"]);
    const denied = { ...manifest("TEST_denied"), createdAt: "invalid" };
    assert.deepEqual(await host.importAll([denied]), ["denied"]);
    assert.equal((await durableEvents(host.cluster.owner)).length, 2);
    await failedPolicy(host);
    assert.equal(host.reports.length, 0);
  } finally {
    assert.equal((await host.lifetime.control.close()).complete, true);
    assert.equal(liveSubscriptions(host.registration.selection), 0);
    assert.equal(host.cluster.owner.ended, true);
    assert.equal(host.cluster.runtime.ended, true);
    await assert.rejects(stat(host.cluster.root), { code: "ENOENT" });
  }
});

await test("Observation coalesces the actual Manifest view while durable commands and owned loads settle", async () => {
  const host = await createBatchHost();
  const views = host.lifetime.resources.child({ name: "TEST-views" });
  try {
    const values = [manifest("TEST_view_first"), manifest("TEST_view_second"), manifest("TEST_view_third")] as const;
    await host.importAll(values);
    const selection = host.registration.selection;
    const before = selection.read(["name"]);
    assert.equal(Object.isFrozen(before), true);
    assert.equal(Object.isFrozen(before.values), true);
    assert.equal("set" in selection, false);
    const view = followManifest(selection, host.feature, views.resources);
    for (const value of values) {
      host.registration.select(value.name);
    }
    await settled({ stores: [selection] });
    assert.equal(before.values.name, undefined);
    assert.equal(selection.read(["name"]).values.name, values[2].name);
    assert.deepEqual(view.deliveredNames, [values[2].name]);
    assert.deepEqual(view.current(), { status: "ready", manifest: values[2] });
    assert.equal((await durableEvents(host.cluster.owner)).length, 3);
    assert.equal(liveSubscriptions(selection), 2);
    const failed = host.lifetime.resources.child({ name: "TEST-failing-view" });
    const cause = new Error("TEST listener failure");
    selection.watch(selection.read(["name"]), {
      resources: failed.resources, name: "manifest-view/failing",
      onChange: () => { throw cause; },
    });
    host.registration.select(values[1].name);
    await settled({ stores: [selection] });
    assert.equal(host.reports.length, 1);
    assert.equal(host.reports[0]?.cause, cause);
    assert.equal((await failed.control.close()).complete, true);
    assert.equal((await views.control.close()).complete, true);
    assert.equal(liveSubscriptions(selection), 0);
    host.registration.select(values[0].name);
    await delivered({ stores: [selection] });
    assert.deepEqual(view.current(), { status: "ready", manifest: values[1] });
    assert.equal((await durableEvents(host.cluster.owner)).length, 3);
    assert.equal(host.reports.length, 1);
  } finally {
    assert.equal((await views.control.close()).complete, true);
    assert.equal((await host.lifetime.control.close()).complete, true);
    assert.equal(liveSubscriptions(host.registration.selection), 0);
  }
});

await test("Observation drains an aborted Manifest query before its Host releases borrowed database pools", async () => {
  const host = await createBatchHost();
  const release = Promise.withResolvers<null>();
  const started = Promise.withResolvers<AbortSignal>();
  const finished: string[] = [];
  const results: string[] = [];
  try {
    const value = manifest("TEST_pending_query");
    await host.importAll([value]);
    host.registration.select(value.name);
    const views = host.lifetime.resources.child({ name: "TEST-pending-view" });
    const selection = host.registration.selection;
    selection.load(selection.read(["name"]), {
      resources: views.resources, name: "manifest-view/pending-query",
      loader: async ({ values }, { signal }) => {
        started.resolve(signal);
        await release.promise;
        assert.equal(typeof values.name, "string");
        if (values.name === undefined) {
          assert.fail("The selected Manifest name was lost");
        }
        const loaded = await host.feature.api.getManifest(context, { name: values.name });
        finished.push(loaded.name);
        return loaded;
      },
      onLoading: () => {},
      onResult: (loaded) => { results.push(loaded.name); },
      onError: (cause) => { throw cause instanceof Error ? cause : new Error("TEST query failed", { cause }); },
    });
    const signal = await started.promise;
    const original = host.lifetime.control.close();
    const snapshot = await host.lifetime.control.close({ abandon: AbortSignal.abort("TEST observer stopped waiting") });
    assert.equal(snapshot.complete, false);
    assert.equal(snapshot.settled, false);
    assert.equal(snapshot.debts.some((debt) => debt.state === "pending" && debt.path.includes("load:manifest-view/pending-query")), true);
    assert.equal(signal.aborted, true);
    assert.equal(host.cluster.owner.ended, false);
    assert.equal(host.cluster.runtime.ended, false);
    assert.equal(liveSubscriptions(selection), 0);
    release.resolve(null);
    assert.equal((await original).complete, true);
    assert.deepEqual(finished, [value.name]);
    assert.deepEqual(results, []);
    assert.equal(host.cluster.owner.ended, true);
    assert.equal(host.cluster.runtime.ended, true);
  } finally {
    release.resolve(null);
    assert.equal((await host.lifetime.control.close()).complete, true);
    assert.equal(liveSubscriptions(host.registration.selection), 0);
  }
  await assertNativeLockedLoadDrain();
});

// Keep this independent of the proposed request-cancellation API. The existing
// installed feature does not abort server SQL; Resources must drain that work.
async function lockedManifestRead(host: Awaited<ReturnType<typeof createBatchHost>>): Promise<number> {
  const deadline = performance.now() + 1500;
  while (performance.now() < deadline) {
    const result = await host.cluster.owner.query<{ pid: number }>(
      "SELECT pid FROM pg_stat_activity WHERE usename='test_runtime' AND state='active' AND wait_event_type='Lock' AND query=$1",
      ["SELECT facts,fingerprint FROM agent_context.manifests WHERE tenant_id=$1 AND project_id=$2 AND name=$3"],
    );
    if (result.rows.length === 1) {
      const row = result.rows[0];
      assert.ok(row);
      return row.pid;
    }
    await new Promise<void>((resolve) => { setTimeout(resolve, 10); });
  }
  return assert.fail("The actual Manifest SQL must be waiting for the owned PostgreSQL lock");
}

async function releaseManifestBlocker(client: PoolClient | undefined): Promise<void> {
  if (client === undefined) { return; }
  let discard = true;
  try {
    await client.query("ROLLBACK");
    discard = false;
  } finally { client.release(discard); }
}

async function assertNativeLockedLoadDrain(): Promise<void> {
  const host = await createBatchHost();
  const started = Promise.withResolvers<AbortSignal>();
  const finished: string[] = [];
  const results: string[] = [];
  let blocker: PoolClient | undefined;
  try {
    const value = manifest("TEST_native_pending_query");
    await host.importAll([value]);
    blocker = await host.cluster.owner.connect();
    await blocker.query("BEGIN");
    await blocker.query("LOCK TABLE agent_context.manifests IN ACCESS EXCLUSIVE MODE");

    host.registration.select(value.name);
    const views = host.lifetime.resources.child({ name: "TEST-native-pending-view" });
    const selection = host.registration.selection;
    selection.load(selection.read(["name"]), {
      resources: views.resources, name: "manifest-view/native-pending-query",
      loader: async ({ values }, { signal }) => {
        started.resolve(signal);
        assert.equal(values.name, value.name);
        const loaded = await host.feature.api.getManifest(context, { name: value.name });
        finished.push(loaded.name);
        return loaded;
      },
      onLoading: () => {},
      onResult: (loaded) => { results.push(loaded.name); },
      onError: (cause) => { throw cause instanceof Error ? cause : new Error("TEST query failed", { cause }); },
    });
    const signal = await started.promise;
    const pid = await lockedManifestRead(host);
    const original = host.lifetime.control.close();
    const snapshot = await host.lifetime.control.close({ abandon: AbortSignal.abort("TEST observer stopped waiting") });
    assert.equal(snapshot.complete, false);
    assert.equal(snapshot.settled, false);
    assert.equal(snapshot.debts.some((debt) => debt.state === "pending" && debt.path.includes("load:manifest-view/native-pending-query")), true);
    assert.equal(signal.aborted, true);
    assert.deepEqual(finished, []);
    assert.equal(host.cluster.owner.ended, false);
    assert.equal(host.cluster.runtime.ended, false);
    assert.equal(liveSubscriptions(selection), 0);
    // The independent database witness still sees the very same active query.
    assert.equal(await lockedManifestRead(host), pid);

    const held = blocker;
    blocker = undefined;
    await releaseManifestBlocker(held);
    assert.equal((await original).complete, true);
    assert.deepEqual(finished, [value.name]);
    assert.deepEqual(results, []);
    assert.equal(host.cluster.owner.ended, true);
    assert.equal(host.cluster.runtime.ended, true);
  } finally {
    try { await releaseManifestBlocker(blocker); }
    finally {
      assert.equal((await host.lifetime.control.close()).complete, true);
      assert.equal(liveSubscriptions(host.registration.selection), 0);
    }
  }
}
