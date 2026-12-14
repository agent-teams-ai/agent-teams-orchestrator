import assert from "node:assert/strict";
import { createUpdateRuntime, type Head, type PublicationReceipt, type UpdateAuthority, type UpdateRuntime } from "live-module-updates";
import { candidate, compatibility, limits, technicalHost, type Mode } from "./technical-host.js";

const domainId = "TEST-orchestrator-portable";
// Narrow test witness for a single publication. No durable or product authority.
function singlePublicationAuthority(): UpdateAuthority {
  let head: Head = { generationId: "A", revision: "h0" };
  let original: PublicationReceipt | undefined;
  const basis = "fixture-only";
  return {
    read: () => ({ domainId, head: { ...head }, basis }),
    publish(request) {
      assert.equal(original, undefined);
      assert.equal(request.domainId, domainId);
      assert.equal(request.basis, basis);
      assert.deepEqual(request.expectedHead, head);
      assert.deepEqual(request.candidate, candidate("B"));
      const previousHead = head;
      head = { generationId: "B", revision: "h1" };
      original = { status: "committed", request, previousHead, head };
      return original;
    },
    lookup(request) {
      if (original === undefined) { return { status: "unknown" }; }
      assert.deepEqual(request, original.request);
      return { status: "known", receipt: original };
    },
  };
}

async function qualify(directory: string) {
  const host = technicalHost(directory);
  const authority = singlePublicationAuthority();
  const initial = host.preparation.open({ domainId, request: { attemptId: "initial", candidate: candidate("A") }, baseline: authority.read() });
  let runtime: UpdateRuntime<readonly [Mode], string> | undefined;
  try {
    const prepared = await initial.prepare();
    runtime = createUpdateRuntime({ domainId, authority, preparation: host.preparation,
      initial: { candidate: candidate("A"), invoke: prepared.invoke, release: initial.close },
      compatibility, limits,
    });
    assert.deepEqual(await runtime.invoke("run"), { status: "returned", generationId: "A", value: "A:1" });
    const held = runtime.invoke("hold");
    await host.entered.promise;
    const bad = runtime.startUpdate({ attemptId: "bad", candidate: candidate("C", "2") });
    assert.equal(bad.status, "started");
    assert.equal((await bad.handle.completion).planning.status, "refused");
    assert.equal(host.handles.has("C"), false);
    assert.deepEqual(host.captured, ["A"]);
    assert.deepEqual(host.preparedGenerations, ["A"]);
    const update = runtime.startUpdate({ attemptId: "replace", candidate: candidate("B") });
    assert.equal(update.status, "started");
    assert.equal((await update.handle.firstPublication).status, "committed");
    assert.deepEqual(await runtime.invoke("run"), { status: "returned", generationId: "B", value: "B:2" });
    assert.deepEqual(host.released, []);
    const original = host.handles.get("A");
    assert.ok(original);
    assert.ok(original.fd >= 0);
    host.resume.resolve(true);
    assert.deepEqual(await held, { status: "returned", generationId: "A", value: "A:3" });
    assert.equal((await update.handle.completion).publication.status, "committed");
    assert.deepEqual(host.released, ["A"]);
    assert.equal(original.fd, -1);
    assert.equal((await runtime.close()).complete, true);
    assert.equal(runtime.inspect().ownershipReleased, true);
    assert.deepEqual(host.released, ["A", "B"]);
    assert.equal(host.handles.get("B")?.fd, -1);
    assert.equal(host.state.count, 3);
    assert.deepEqual(host.captured, ["A", "B"]);
    assert.deepEqual(host.preparedGenerations, ["A", "B"]);
    return { heldACompletedAfterB: true, borrowedState: 3, released: host.released, incompatibleRefused: true, productionAdmission: false };
  } finally {
    host.resume.resolve(true);
    assert.equal((runtime === undefined ? await initial.close() : await runtime.close()).complete, true);
  }
}
const directory = process.argv[2];
assert.ok(directory);
console.log(`LIVE_FOUNDATION_RESULT ${JSON.stringify(await qualify(directory))}`);
