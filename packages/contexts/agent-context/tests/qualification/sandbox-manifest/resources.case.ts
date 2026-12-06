import assert from "node:assert/strict";
import { mkdtemp, open, rm, writeFile, type FileHandle } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { assemblyFor, declareModule, defineContract, implement, input, type CapabilitiesOf } from "@get-modular/assembly";
import { required } from "@get-modular/core";
import { createScope, scoped, type CloseReport, type ModuleContext, type Scope } from "@get-modular/resources";

const owner = { authority: "orchestrator-test", path: ["manifest-session"] };
const BorrowedFile = defineContract<FileHandle>()({ id: "test-resources/borrowed-file", revision: 1 });
const SessionFile = defineContract<FileHandle>()({ id: "test-resources/session-file", revision: 1 });
interface FileMap extends CapabilitiesOf<typeof BorrowedFile | typeof SessionFile> {}
const borrowedInput = input<FileMap>()(declareModule({
  moduleId: "test-resources/borrowed", implementationId: "test-resources/borrowed", owner,
  provides: [BorrowedFile.provide()], slots: [],
}));

await test("Resources retains late acquisition, original close, abandonment and borrowed lifetime", async () => {
  const root = await mkdtemp(join(tmpdir(), "TEST-resources-late-"));
  const path = join(root, "receipt.txt");
  await writeFile(path, "TEST receipt");
  const borrowed = await open(path);
  const scope = createScope({ name: "TEST-late-acquisition" });
  const release = Promise.withResolvers<null>();
  const started = Promise.withResolvers<FileHandle>();
  const released: FileHandle[] = [];
  let reentered: Promise<CloseReport> | undefined;
  scope.resources.signal.addEventListener("abort", () => { reentered = scope.control.close(); }, { once: true });
  const acquisition = scope.resources.setup({
    name: "receipt",
    setup: async () => {
      const acquired = await open(path);
      started.resolve(acquired);
      await release.promise;
      return acquired;
    },
    cleanup: async (acquired) => { await acquired.close(); released.push(acquired); },
  });
  const rejected = assert.rejects(acquisition, { code: "resources.scope.closed" });
  try {
    const owned = await started.promise;
    const original = scope.control.close();
    const snapshot = await scope.control.close({ abandon: AbortSignal.abort("TEST abandoned waiter") });
    assert.equal(snapshot.complete, false);
    assert.equal(snapshot.settled, false);
    assert.equal(snapshot.debts.some((debt) => debt.state === "pending"), true);
    assert.equal(released.length, 0);
    assert.equal((await owned.stat()).isFile(), true);
    assert.equal((await borrowed.stat()).isFile(), true);
    assert.ok(reentered);
    release.resolve(null);
    await rejected;
    assert.equal((await original).complete, true);
    assert.equal((await reentered).complete, true);
    assert.deepEqual(released, [owned]);
    await assert.rejects(owned.stat(), { code: "EBADF" });
    assert.equal((await borrowed.stat()).isFile(), true);
  } finally {
    release.resolve(null);
    await rejected;
    assert.equal((await scope.control.close()).complete, true);
    await borrowed.close();
    await rm(root, { recursive: true, force: true });
  }
});

await test("Resources retains failed cleanup debt and retries only its original owned release", async () => {
  const scope = createScope({ name: "TEST-close-debt" });
  const cause = new Error("TEST receipt release failed");
  const released: string[] = [];
  let attempts = 0;
  scope.resources.use({ [Symbol.dispose]: () => { released.push("borrower"); } }, "borrower");
  await scope.resources.setup({
    name: "receipt", setup: () => "TEST receipt",
    cleanup: (receipt, { escalate }) => {
      assert.equal(receipt, "TEST receipt");
      attempts += 1;
      if (attempts === 1) {
        throw cause;
      }
      assert.equal(escalate.aborted, true);
      released.push("receipt");
    },
  });
  const original = scope.control.close();
  const first = await original;
  assert.deepEqual(first, { complete: false, settled: true, debts: [{ path: ["TEST-close-debt", "receipt"], state: "failed", cause }] });
  const debt = first.debts[0];
  assert.ok(debt?.state === "failed");
  assert.equal(debt.cause, cause);
  assert.deepEqual(released, ["borrower"]);
  const retried = await scope.control.close({ escalate: AbortSignal.abort("TEST release faster") });
  assert.equal(retried.complete, true);
  assert.deepEqual(released, ["borrower", "receipt"]);
  assert.equal(attempts, 2);
  assert.equal(await original, first);
  assert.equal((await original).complete, false);
});

await test("Resources closes failed Assembly startup and isolates repeated instances without owning borrowed inputs", async () => {
  const root = await mkdtemp(join(tmpdir(), "TEST-resources-instances-"));
  const path = join(root, "receipt.txt");
  await writeFile(path, "TEST shared receipt");
  const borrowed = await open(path);
  const scopes: Scope[] = [];
  const released: FileHandle[] = [];
  const reader = implement<FileMap>()(declareModule({
    moduleId: "test-resources/reader", implementationId: "test-resources/reader", owner,
    provides: [SessionFile.provide()], slots: [BorrowedFile.slot("borrowed", required())],
  }), async ({ borrowed: borrowedReceipt }, { resources }: ModuleContext) => {
    const instance = await resources.setup({ name: "receipt", setup: () => open(path), cleanup: async (file) => {
      await file.close(); released.push(file);
    } });
    assert.equal((await borrowedReceipt.stat()).isFile(), true);
    return { instance, capabilities: { [SessionFile.id]: instance } };
  }, scoped);
  const failure = new Error("TEST downstream startup failed");
  const failed = implement<FileMap>()(declareModule({
    moduleId: "test-resources/failed", implementationId: "test-resources/failed", owner,
    provides: [], slots: [SessionFile.slot("reader", required())],
  }), async ({ reader: file }) => { await file.stat(); throw failure; });
  try {
    const prepared = await assemblyFor<FileMap>().prepare({ profileId: "test-resources/repeated", modules: [reader], roots: { reader }, inputs: { borrowed: borrowedInput } });
    if (prepared.status !== "prepared") {
      assert.fail(JSON.stringify(prepared));
    }
    const instances: FileHandle[] = [];
    for (const name of ["TEST-first", "TEST-second"]) {
      const scope = createScope({ name });
      scopes.push(scope);
      const outcome = await prepared.prepared.run({ scope: scope.resources, inputs: { borrowed: { [BorrowedFile.id]: borrowed } } });
      if (outcome.status !== "succeeded") {
        assert.fail(JSON.stringify(outcome));
      }
      instances.push(outcome.roots.reader);
    }
    assert.notEqual(instances[0], instances[1]);
    const failing = await assemblyFor<FileMap>().prepare({ profileId: "test-resources/failed", modules: [reader, failed], roots: { failed }, inputs: { borrowed: borrowedInput } });
    if (failing.status !== "prepared") {
      assert.fail(JSON.stringify(failing));
    }
    const failedScope = createScope({ name: "TEST-failed" });
    scopes.push(failedScope);
    const outcome = await failing.prepared.run({ scope: failedScope.resources, inputs: { borrowed: { [BorrowedFile.id]: borrowed } } });
    if (outcome.status !== "failed") {
      assert.fail(JSON.stringify(outcome));
    }
    assert.equal(outcome.cause, failure);
    assert.equal(released.length, 0);
    assert.equal((await failedScope.control.close()).complete, true);
    assert.equal(released.length, 1);
    assert.equal((await borrowed.stat()).isFile(), true);
  } finally {
    for (const scope of scopes) {
      assert.equal((await scope.control.close()).complete, true);
    }
    assert.equal(released.length, 3);
    assert.equal((await borrowed.stat()).isFile(), true);
    await borrowed.close();
    await rm(root, { recursive: true, force: true });
  }
});

await test("cancelled Assembly startup retains raw setup until its borrowed receipt reader is safe to release", async () => {
  const root = await mkdtemp(join(tmpdir(), "TEST-resources-cancelled-"));
  const path = join(root, "receipt.txt");
  await writeFile(path, "TEST pending receipt");
  const lifetime = createScope({ name: "TEST-cancelled-host" });
  const events: string[] = [];
  const borrowed = await lifetime.resources.setup({ name: "borrowed", setup: () => open(path), cleanup: async (file) => {
    await file.close(); events.push("borrowed-released");
  } });
  const release = Promise.withResolvers<null>();
  const started = Promise.withResolvers<FileHandle>();
  const reader = implement<FileMap>()(declareModule({
    moduleId: "test-resources/raw-reader", implementationId: "test-resources/raw-reader", owner,
    provides: [SessionFile.provide()], slots: [BorrowedFile.slot("borrowed", required())],
  }), async ({ borrowed: borrowedReceipt }, { resources }: ModuleContext) => {
    const instance = await resources.setup({
      name: "reader",
      setup: async () => {
        const file = await open(path);
        started.resolve(file);
        await release.promise;
        assert.equal((await borrowedReceipt.stat()).isFile(), true);
        events.push("raw-setup-settled");
        return file;
      },
      cleanup: async (file) => { await file.close(); events.push("reader-released"); },
    });
    return { instance, capabilities: { [SessionFile.id]: instance } };
  }, scoped);
  try {
    const preparation = await assemblyFor<FileMap>().prepare({ profileId: "test-resources/cancelled", modules: [reader], roots: { reader }, inputs: { borrowed: borrowedInput } });
    if (preparation.status !== "prepared") {
      assert.fail(JSON.stringify(preparation));
    }
    const cancellation = new AbortController();
    const reason = new Error("TEST startup cancelled");
    const running = preparation.prepared.run({ signal: cancellation.signal, scope: lifetime.resources, inputs: { borrowed: { [BorrowedFile.id]: borrowed } } });
    const owned = await started.promise;
    cancellation.abort(reason);
    const original = lifetime.control.close();
    const snapshot = await lifetime.control.close({ abandon: AbortSignal.abort("TEST waiter") });
    assert.equal(snapshot.complete, false);
    assert.equal(snapshot.settled, false);
    assert.equal((await borrowed.stat()).isFile(), true);
    assert.equal((await owned.stat()).isFile(), true);
    assert.equal(events.length, 0);
    release.resolve(null);
    const outcome = await running;
    if (outcome.status !== "failed") {
      assert.fail(JSON.stringify(outcome));
    }
    assert.equal(outcome.code, "assembly.run.factory-rejected");
    assert.equal(outcome.cancellation?.reason, reason);
    assert.equal((await original).complete, true);
    assert.deepEqual(events, ["raw-setup-settled", "reader-released", "borrowed-released"]);
    await assert.rejects(owned.stat(), { code: "EBADF" });
    await assert.rejects(borrowed.stat(), { code: "EBADF" });
  } finally {
    release.resolve(null);
    assert.equal((await lifetime.control.close()).complete, true);
    await rm(root, { recursive: true, force: true });
  }
});
