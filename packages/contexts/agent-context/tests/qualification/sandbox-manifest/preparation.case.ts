import assert from "node:assert/strict";
import test from "node:test";
import { assemblyFor, declareModule, implement, input } from "@get-modular/assembly";
import { Authorization, EventIds, MigrationDatabase, RuntimeDatabase, owner, type HostMap } from "./contracts.ts";
import { manifestEntry } from "./manifest-module.ts";

await test("invalid Manifest optional wiring rejects before an installed Host starts factories", async () => {
  let started = 0;
  const borrowed = input<HostMap>()(declareModule({
    moduleId: "test-preparation/borrowed", implementationId: "test-preparation/borrowed", owner,
    provides: [RuntimeDatabase.provide(), MigrationDatabase.provide(), Authorization.provide()], slots: [],
  }));
  const ids = implement<HostMap>()(declareModule({
    moduleId: "test-preparation/ids", implementationId: "test-preparation/ids", owner,
    provides: [EventIds.provide()], slots: [],
  }), async () => {
    started += 1;
    const instance = { next: () => "TEST-never-started" };
    return { instance, capabilities: { [EventIds.id]: instance } };
  });
  const result = await assemblyFor<HostMap>().prepare({
    profileId: "test-preparation/missing-optional", modules: [manifestEntry, ids],
    roots: { manifest: manifestEntry }, inputs: { borrowed },
  });
  assert.equal(result.status, "failed");
  if (result.status !== "failed") {
    assert.fail("An explicit optional binding was required before construction");
  }
  assert.equal(result.error.code, "assembly.prepare.unresolved-binding");
  assert.equal(started, 0);
});
