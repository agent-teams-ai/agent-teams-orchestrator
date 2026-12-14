import assert from "node:assert/strict";
import test from "node:test";
import { Cause, Context, Deferred, Effect, Exit, Fiber, Layer } from "effect";
import type { Pool, PoolClient } from "pg";
import { createBatchHost } from "./batch-host.ts";
import { Manifest, MigrationDatabase } from "./contracts.ts";
import { manifest } from "./manifest-fixture.ts";
import { ManifestSessionFailure, NativeRoots, nativeManifestProfile } from "./native-manifest.ts";

await test("native Effect constructs one shared Manifest session and keeps its private Layer through dependent finalization", async () => {
  const host = await createBatchHost();
  const events: string[] = [];
  const finalizing = Deferred.makeUnsafe<null>();
  const release = Deferred.makeUnsafe<null>();
  try {
    const value = manifest("TEST_native_read");
    await host.importAll([value]);
    const preparation = await nativeManifestProfile({
      events, ready: Effect.void,
      finalize: Effect.gen(function* () { yield* Deferred.succeed(finalizing, null); yield* Deferred.await(release); }),
    });
    if (preparation.status !== "prepared") {
      assert.fail(JSON.stringify(preparation));
    }
    assert.equal(events.length, 0);
    const layer = preparation.prepared.layer(NativeRoots, { inputs: { borrowed: {
      [Manifest.id]: host.feature, [MigrationDatabase.id]: host.cluster.owner,
    } } });
    const use = Effect.gen(function* () {
      const roots = yield* NativeRoots;
      assert.equal(roots.reader, roots.counter);
      assert.deepEqual(yield* roots.reader.read(value.name), value);
      assert.equal(yield* roots.counter.count(), "1");
      events.push("manifest-read");
    });
    const program = Effect.gen(function* () {
      const running = yield* Effect.forkChild(Effect.provide(use, layer));
      yield* Deferred.await(finalizing);
      assert.deepEqual(events, ["connection-acquired", "manifest-read"]);
      assert.equal(host.cluster.owner.ended, false);
      yield* Deferred.succeed(release, null);
      yield* Fiber.join(running);
    }).pipe(Effect.ensuring(Deferred.succeed(release, null)));
    await Effect.runPromise(program);
    assert.deepEqual(events, ["connection-acquired", "manifest-read", "reader-finalized", "connection-released"]);
    assert.equal(host.cluster.owner.ended, false);
    assert.equal((await host.cluster.owner.query("SELECT 1")).rowCount, 1);
  } finally {
    await Effect.runPromise(Deferred.succeed(release, null));
    assert.equal((await host.lifetime.control.close()).complete, true);
  }
});

await test("native Effect keeps typed failure and defect distinct and finalizes the acquired Manifest session", async () => {
  const host = await createBatchHost();
  try {
    const typed = new ManifestSessionFailure("TEST typed construction failure");
    const defect = new Error("TEST construction defect");
    for (const scenario of [
      { ready: Effect.fail(typed), failures: [typed], defects: [] },
      { ready: Effect.die(defect), failures: [], defects: [defect] },
    ]) {
      const events: string[] = [];
      const preparation = await nativeManifestProfile({ events, ready: scenario.ready, finalize: Effect.void });
      if (preparation.status !== "prepared") {
        assert.fail(JSON.stringify(preparation));
      }
      const layer = preparation.prepared.layer(NativeRoots, { inputs: { borrowed: {
        [Manifest.id]: host.feature, [MigrationDatabase.id]: host.cluster.owner,
      } } });
      const result = await Effect.runPromiseExit(Effect.provide(NativeRoots, layer));
      if (!Exit.isFailure(result)) {
        assert.fail("Native failed construction published roots");
      }
      const failures = result.cause.reasons.filter(Cause.isFailReason).map((reason) => reason.error);
      const defects = result.cause.reasons.filter(Cause.isDieReason).map((reason) => reason.defect);
      assert.deepEqual(failures, scenario.failures);
      assert.deepEqual(defects, scenario.defects);
      assert.equal(failures[0], scenario.failures[0]);
      assert.equal(defects[0], scenario.defects[0]);
      assert.equal(Exit.hasInterrupts(result), false);
      assert.deepEqual(events, ["connection-acquired", "reader-finalized", "connection-released"]);
      assert.equal(host.cluster.owner.ended, false);
      assert.equal((await host.cluster.owner.query("SELECT 1")).rowCount, 1);
    }
  } finally {
    assert.equal((await host.lifetime.control.close()).complete, true);
  }
});

await test("native Effect interruption joins asynchronous Manifest finalization before returning its owned connection to the borrowed pool", async () => {
  const host = await createBatchHost();
  const events: string[] = [];
  const entered = Deferred.makeUnsafe<null>();
  const finalizing = Deferred.makeUnsafe<null>();
  const release = Deferred.makeUnsafe<null>();
  try {
    const preparation = await nativeManifestProfile({
      events,
      ready: Effect.gen(function* () { yield* Deferred.succeed(entered, null); yield* Effect.never; }),
      finalize: Effect.gen(function* () { yield* Deferred.succeed(finalizing, null); yield* Deferred.await(release); }),
    });
    if (preparation.status !== "prepared") {
      assert.fail(JSON.stringify(preparation));
    }
    const layer = preparation.prepared.layer(NativeRoots, { inputs: { borrowed: {
      [Manifest.id]: host.feature, [MigrationDatabase.id]: host.cluster.owner,
    } } });
    const program = Effect.gen(function* () {
      const running = yield* Effect.forkChild(Effect.provide(NativeRoots, layer));
      yield* Deferred.await(entered);
      const interrupting = yield* Effect.forkChild(Fiber.interrupt(running));
      yield* Deferred.await(finalizing);
      assert.deepEqual(events, ["connection-acquired"]);
      assert.equal(host.cluster.owner.ended, false);
      yield* Deferred.succeed(release, null);
      yield* Fiber.join(interrupting);
      const result = yield* Fiber.await(running);
      assert.equal(Exit.hasInterrupts(result), true);
    }).pipe(Effect.ensuring(Deferred.succeed(release, null)));
    await Effect.runPromise(program);
    assert.deepEqual(events, ["connection-acquired", "reader-finalized", "connection-released"]);
    assert.equal(host.cluster.owner.ended, false);
    assert.equal((await host.cluster.owner.query("SELECT 1")).rowCount, 1);
  } finally {
    await Effect.runPromise(Deferred.succeed(release, null));
    assert.equal((await host.lifetime.control.close()).complete, true);
  }
});

const activeStatement = "SELECT pg_sleep(15) /* TEST_f6_native_effect_cancel */";
type QueryOutcome = { readonly status: "returned" } | { readonly status: "failed"; readonly cause: unknown };
interface ActiveRead {
  readonly client: PoolClient;
  readonly pid: number;
  readonly result: Promise<QueryOutcome>;
  readonly settled: () => boolean;
}
class ActiveQuery extends Context.Service<ActiveQuery, ActiveRead>()("test-native/active-query") {}

async function startActiveRead(pool: Pool, events: string[]): Promise<ActiveRead> {
  const client = await pool.connect();
  try {
    const identity = (await client.query<{ pid: number; role: string }>(
      "SELECT pg_backend_pid() AS pid, current_user AS role",
    )).rows[0];
    assert.ok(identity);
    assert.equal(identity.role, "test_runtime");
    assert.ok(Number.isSafeInteger(identity.pid));
    let settled = false;
    const result = client.query(activeStatement).then(
      () => { settled = true; return { status: "returned" } as const; },
      (cause: unknown) => { settled = true; return { status: "failed", cause } as const; },
    );
    events.push("active-query-started");
    return { client, pid: identity.pid, result, settled: () => settled };
  } catch (cause) {
    client.release(true);
    throw cause;
  }
}

// The TEST-only lease remains checked out until both the exact native cancel
// request and original query have settled. No cancellation of a reused client.
async function releaseActiveRead(pool: Pool, read: ActiveRead, events: string[]): Promise<void> {
  let healthy = false;
  try {
    let receipt: { cancelled: boolean; role: string } | undefined;
    let outcome: QueryOutcome | undefined;
    try {
      assert.equal(read.settled(), false, "the actual query must still be active");
      receipt = (await pool.query<{ cancelled: boolean; role: string }>(
        "SELECT pg_cancel_backend($1) AS cancelled, current_user AS role", [read.pid],
      )).rows[0];
    } finally {
      outcome = await read.result;
    }
    assert.deepEqual(receipt, { cancelled: true, role: "test_runtime" });
    assert.equal(outcome.status, "failed");
    assert.ok(outcome.cause instanceof Error && "code" in outcome.cause && outcome.cause.code === "57014");
    events.push("active-query-cancelled");
    assert.equal((await read.client.query("SELECT 1")).rowCount, 1);
    healthy = true;
  } finally {
    read.client.release(!healthy);
    events.push("active-query-released");
  }
}

function activeQueryFailure(cause: unknown): ManifestSessionFailure {
  return new ManifestSessionFailure("TEST active native query failed", { cause });
}

function activeQueryProbe(pool: Pool, events: string[]) {
  const started = Promise.withResolvers<number>();
  void started.promise.catch(() => null);
  const layer = Layer.effect(ActiveQuery, Effect.acquireRelease(
    Effect.tryPromise({
      try: async () => {
        const read = await startActiveRead(pool, events);
        started.resolve(read.pid);
        return read;
      },
      catch: (cause) => { const error = activeQueryFailure(cause); started.reject(error); return error; },
    }),
    (read) => Effect.orDie(Effect.tryPromise({ try: () => releaseActiveRead(pool, read, events), catch: activeQueryFailure })),
  ));
  const wait = Effect.gen(function* () {
    const read = yield* ActiveQuery;
    yield* Effect.tryPromise({
      try: async () => {
        const outcome = await read.result;
        if (outcome.status === "failed") { throw activeQueryFailure(outcome.cause); }
      },
      catch: activeQueryFailure,
    });
  });
  return { ready: Effect.provide(wait, layer), entered: Effect.tryPromise({ try: () => started.promise, catch: activeQueryFailure }) };
}

async function observeActiveRead(pool: Pool, pid: number): Promise<void> {
  const deadline = performance.now() + 3_000;
  while (performance.now() < deadline) {
    const row = (await pool.query<{ state: string; query: string; role: string }>(
      "SELECT state, query, usename AS role FROM pg_stat_activity WHERE pid=$1", [pid],
    )).rows[0];
    if (row?.state === "active" && row.query === activeStatement && row.role === "test_runtime") { return; }
    await new Promise<void>((resolve) => { setTimeout(resolve, 25); });
  }
  assert.fail("the exact owned non-superuser query must be executing");
}

await test("native Effect interrupts an active owned PostgreSQL query before returning its borrowed pool lease", { timeout: 45_000 }, async () => {
  const host = await createBatchHost();
  const events: string[] = [];
  try {
    const probe = activeQueryProbe(host.runtimePool, events);
    const preparation = await nativeManifestProfile({ events, ready: probe.ready, finalize: Effect.void });
    if (preparation.status !== "prepared") { assert.fail(JSON.stringify(preparation)); }
    const layer = preparation.prepared.layer(NativeRoots, { inputs: { borrowed: {
      [Manifest.id]: host.feature, [MigrationDatabase.id]: host.cluster.owner,
    } } });
    const program = Effect.gen(function* () {
      const running = yield* Effect.forkChild(Effect.provide(NativeRoots, layer));
      const pid = yield* probe.entered;
      yield* Effect.tryPromise({ try: () => observeActiveRead(host.cluster.owner, pid), catch: activeQueryFailure });
      assert.equal(host.runtimePool.ended, false);
      const before = yield* Effect.tryPromise({ try: () => host.runtimePool.query<{ healthy: number }>("SELECT 7 AS healthy"), catch: activeQueryFailure });
      assert.equal(before.rows[0]?.healthy, 7);
      const startedCancel = performance.now();
      yield* Fiber.interrupt(running);
      const result = yield* Fiber.await(running);
      assert.ok(Exit.isFailure(result));
      assert.equal(Exit.hasInterrupts(result), true);
      assert.equal(result.cause.reasons.some(Cause.isDieReason), false);
      assert.ok(performance.now() - startedCancel < 5_000, "native cancellation must settle within its existing budget");
      assert.deepEqual(events, ["connection-acquired", "active-query-started", "active-query-cancelled",
        "active-query-released", "reader-finalized", "connection-released"]);
      const after = yield* Effect.tryPromise({
        try: () => host.cluster.owner.query<{ state: string }>("SELECT state FROM pg_stat_activity WHERE pid=$1", [pid]),
        catch: activeQueryFailure,
      });
      assert.equal(after.rows[0]?.state, "idle");
    });
    await Effect.runPromise(program);
    assert.equal(host.runtimePool.ended, false);
    assert.equal(host.cluster.owner.ended, false);
    assert.equal((await host.runtimePool.query<{ healthy: number }>("SELECT 9 AS healthy")).rows[0]?.healthy, 9);
  } finally {
    assert.equal((await host.lifetime.control.close()).complete, true);
  }
});
