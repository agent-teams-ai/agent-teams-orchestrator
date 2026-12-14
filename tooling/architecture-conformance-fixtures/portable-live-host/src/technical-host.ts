import assert from "node:assert/strict";
import { open, type FileHandle } from "node:fs/promises";
import { join } from "node:path";
import { assemblyFor, declareModule, defineContract, implement, input, type CapabilitiesOf } from "@get-modular/assembly";
import { required } from "@get-modular/core";
import { scoped } from "@get-modular/resources";
import type { CandidateDescription, CompatibilityPort, PreparationPort, UpdateLimits } from "live-module-updates";
import { createResourcesPreparation } from "live-module-updates/resources";

export type Mode = "run" | "hold";
interface Counter { count: number }
interface Probe { readonly invoke: (mode: Mode) => Promise<string> }
const Borrowed = defineContract<Counter>()({ id: "test-foundation/borrowed", revision: 1 });
const Probe = defineContract<Probe>()({ id: "test-foundation/probe", revision: 1 });
interface CapabilityMap extends CapabilitiesOf<typeof Borrowed | typeof Probe> {}
const owner = { authority: "orchestrator-test", path: ["technical"] };
export function candidate(generationId: string, revision = "1"): CandidateDescription {
  return { generationId, closureId: `test-${generationId}`, contract: { id: Probe.id, revision }, profile: "cooperative-operation-v1" };
}

export const compatibility: CompatibilityPort = {
  check: ({ candidate: value }) => value.contract.id === Probe.id && value.contract.revision === "1"
    ? { status: "compatible" } : { status: "refused", reason: "unsupported-test-contract" },
};
export const limits: UpdateLimits = { maxAttempts: 5, maxCandidates: 2, maxRetainedPredecessors: 1, maxActiveWork: 4 };

export function technicalHost(directory: string) {
  const state: Counter = { count: 0 };
  const entered = Promise.withResolvers<true>();
  const resume = Promise.withResolvers<true>();
  const handles = new Map<string, FileHandle>();
  const released: string[] = [];
  const captured: string[] = [];
  const preparedGenerations: string[] = [];
  const hostInput = input<CapabilityMap>()(declareModule({
    moduleId: "test-foundation/input", implementationId: "test-foundation/input", owner,
    provides: [Borrowed.provide()], slots: [],
  }));
  const resourcePreparation = createResourcesPreparation<readonly [Mode], string>(async ({ request }, resources) => {
    const generation = request.candidate.generationId;
    preparedGenerations.push(generation);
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
  const preparation: PreparationPort<readonly [Mode], string> = {
    open(context) {
      captured.push(context.request.candidate.generationId);
      return resourcePreparation.open(context);
    },
  };
  return { state, entered, resume, handles, released, captured, preparedGenerations, preparation };
}

