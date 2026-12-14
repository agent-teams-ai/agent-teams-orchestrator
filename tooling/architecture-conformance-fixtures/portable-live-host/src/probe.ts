import assert from "node:assert/strict";
import { open, type FileHandle } from "node:fs/promises";
import { join } from "node:path";
import { assemblyFor, declareModule, defineContract, implement, input, type CapabilitiesOf } from "@get-modular/assembly";
import { required } from "@get-modular/core";
import { scoped } from "@get-modular/resources";
import { createUpdateRuntime, type CandidateDescription, type Head, type PublicationReceipt, type UpdateAuthority, type UpdateRuntime } from "live-module-updates";
import { createResourcesPreparation } from "live-module-updates/resources";

type Mode = "run" | "hold";
interface Counter { count: number }
interface Probe { readonly invoke: (mode: Mode) => Promise<string> }
const Borrowed = defineContract<Counter>()({ id: "test-foundation/borrowed", revision: 1 });
const Probe = defineContract<Probe>()({ id: "test-foundation/probe", revision: 1 });
interface CapabilityMap extends CapabilitiesOf<typeof Borrowed | typeof Probe> {}
const owner = { authority: "orchestrator-test", path: ["technical"] };
const domainId = "TEST-orchestrator-portable";
function candidate(generationId: string, revision = "1"): CandidateDescription {
  return { generationId, closureId: `test-${generationId}`, contract: { id: Probe.id, revision }, profile: "cooperative-operation-v1" };
}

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

function technicalHost(directory: string) {
  const state: Counter = { count: 0 };
  const entered = Promise.withResolvers<true>();
  const resume = Promise.withResolvers<true>();
  const handles = new Map<string, FileHandle>();
  const released: string[] = [];
  const hostInput = input<CapabilityMap>()(declareModule({
    moduleId: "test-foundation/input", implementationId: "test-foundation/input", owner,
    provides: [Borrowed.provide()], slots: [],
  }));
  const preparation = createResourcesPreparation<readonly [Mode], string>(async ({ request }, resources) => {
    const generation = request.candidate.generationId;
    assert.ok(generation === "A" || generation === "B");
    assert.deepEqual(request.candidate, candidate(generation));
    const declaration = declareModule({
      moduleId: "test-foundation/probe", implementationId: `test-foundation/probe/${generation.toLowerCase()}`, owner,
      provides: [Probe.provide()], slots: [Borrowed.slot("state", required())],
    });
    const entry = implement<CapabilityMap>()(declaration, scoped(declaration.implementationId,
      async ({ state: borrowed }: { readonly state: Counter }, { resources: owned }) => {
        const file = await owned.setup({ name: "probe-file", setup: () => open(join(directory, generation), "wx+"),
          cleanup: async value => { await value.close(); released.push(generation); } });
        handles.set(generation, file);
        await file.writeFile(generation);
        const instance: Probe = { async invoke(mode) {
          if (mode === "hold") { entered.resolve(true); await resume.promise; }
          const bytes = Buffer.alloc(1);
          await file.read(bytes, 0, 1, 0);
          assert.equal(bytes.toString(), generation);
          borrowed.count += 1;
          return `${generation}:${borrowed.count}`;
        } };
        return { instance, capabilities: { [Probe.id]: instance } };
      }));
    const prepared = await assemblyFor<CapabilityMap>().prepare({
      profileId: "test-foundation/portable", modules: [entry], roots: { entry }, inputs: { host: hostInput },
    });
    if (prepared.status !== "prepared") { assert.fail(JSON.stringify(prepared)); }
    const result = await prepared.prepared.run({ scope: resources, inputs: { host: { [Borrowed.id]: state } } });
    if (result.status !== "succeeded") { assert.fail(JSON.stringify(result)); }
    return { invoke: (_context, mode) => result.roots.entry.invoke(mode) };
  });
  return { state, entered, resume, handles, released, preparation };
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
      compatibility: { check: ({ candidate: value }) => value.contract.id === Probe.id && value.contract.revision === "1"
        ? { status: "compatible" } : { status: "refused", reason: "unsupported-test-contract" } },
      limits: { maxAttempts: 5, maxCandidates: 2, maxRetainedPredecessors: 1, maxActiveWork: 4 },
    });
    assert.deepEqual(await runtime.invoke("run"), { status: "returned", generationId: "A", value: "A:1" });
    const held = runtime.invoke("hold");
    await host.entered.promise;
    const bad = runtime.startUpdate({ attemptId: "bad", candidate: candidate("C", "2") });
    assert.equal(bad.status, "started");
    assert.equal((await bad.handle.completion).planning.status, "refused");
    assert.equal(host.handles.has("C"), false);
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
    return { heldACompletedAfterB: true, borrowedState: 3, released: host.released, incompatibleRefused: true, productionAdmission: false };
  } finally {
    host.resume.resolve(true);
    assert.equal((runtime === undefined ? await initial.close() : await runtime.close()).complete, true);
  }
}
const directory = process.argv[2];
assert.ok(directory);
console.log(`LIVE_FOUNDATION_RESULT ${JSON.stringify(await qualify(directory))}`);
