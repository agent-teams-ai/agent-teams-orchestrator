import assert from "node:assert/strict";
import { assemblyFor, declareModule, entriesOf, group, implement, input } from "@get-modular/assembly";
import type { ListenerError } from "@get-modular/observation";
import { createScope } from "@get-modular/resources";
import type { SandboxManifest } from "@agent-teams/agent-context/api";
import { ownedPostgres } from "./postgres-fixture-loader.ts";
import { Authorization, EventIds, MigrationDatabase, RuntimeDatabase, owner, type HostMap } from "./contracts.ts";
import { manifestEntry } from "./manifest-module.ts";
import { policyEntry, registrationEntry } from "./registration-module.ts";
import { context, grantFixtureTables } from "./manifest-fixture.ts";

export async function createBatchHost() {
  const lifetime = createScope({ name: "TEST-batch-host" });
  const reports: ListenerError[] = [];
  const policies: string[] = [];
  const registration = registrationEntry((error) => { reports.push(error); });
  const database = input<HostMap>()(declareModule({
    moduleId: "test-batch/database", implementationId: "test-batch/database", owner,
    provides: [RuntimeDatabase.provide(), MigrationDatabase.provide(), Authorization.provide()], slots: [],
  }));
  const ids = implement<HostMap>()(declareModule({
    moduleId: "test-batch/event-ids", implementationId: "test-batch/event-ids", owner,
    provides: [EventIds.provide()], slots: [],
  }), async () => {
    let sequence = 0;
    const instance = { next: () => `TEST-batch-event-${++sequence}` };
    return { instance, capabilities: { [EventIds.id]: instance } };
  });
  const instruction = policyEntry("test-batch/instruction", {
    name: "instruction",
    inspect: (value) => { policies.push("instruction"); return value.instructionRef.length > 0 ? "allow" : "deny"; },
  });
  const timestamp = policyEntry("test-batch/timestamp", {
    name: "timestamp",
    inspect: (value) => { policies.push("timestamp"); return /^-?\d+$/u.test(value.createdAt) ? "allow" : "deny"; },
  });
  const modules = [group("manifest", [manifestEntry, registration]), ids, instruction, timestamp] as const;
  const preparation = await assemblyFor<HostMap>().prepare({
    profileId: "test-batch/default", modules, roots: { manifest: manifestEntry, registration }, inputs: { database },
    bindings: [
      { consumerImplementationId: "test-manifest/feature/postgres", slotId: "ids", providerImplementationIds: ["test-batch/event-ids"] },
      { consumerImplementationId: "test-manifest/registration/default", slotId: "policies", providerImplementationIds: ["test-batch/instruction", "test-batch/timestamp"] },
    ],
  });
  if (preparation.status !== "prepared") {
    assert.fail(JSON.stringify(preparation));
  }
  try {
    const cluster = await lifetime.resources.setup({
      name: "postgres", setup: ownedPostgres,
      cleanup: (owned) => owned.stop(),
    });
    const orm = await cluster.createRuntimeOrm();
    const runtimePool = await orm.em.getConnection().getNativeClient();
    const outcome = await preparation.prepared.run({
      scope: lifetime.resources,
      inputs: { database: {
        [RuntimeDatabase.id]: orm, [MigrationDatabase.id]: cluster.owner,
        [Authorization.id]: { async assertAuthorized() {} },
      } },
    });
    if (outcome.status !== "succeeded") {
      assert.fail(JSON.stringify(outcome));
    }
    await outcome.roots.manifest.migrate();
    await grantFixtureTables(cluster.owner);
    return {
      preparation, declarations: [...entriesOf(modules).map((entry) => entry.declaration), database.declaration],
      feature: outcome.roots.manifest, registration: outcome.roots.registration,
      cluster, runtimePool, lifetime, reports, policies,
      importAll: async (values: readonly SandboxManifest[]) => {
        const receipts: ("committed" | "denied")[] = [];
        for (const value of values) {
          receipts.push(await outcome.roots.registration.seed(context, value));
        }
        return receipts;
      },
    };
  } catch (error) {
    assert.equal((await lifetime.control.close()).complete, true);
    throw error;
  }
}
