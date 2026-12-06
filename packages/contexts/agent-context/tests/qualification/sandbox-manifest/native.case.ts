import assert from "node:assert/strict";
import test from "node:test";
import { Cause, Deferred, Effect, Exit, Fiber } from "effect";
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
