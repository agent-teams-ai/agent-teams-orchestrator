import assert from "node:assert/strict";
import { assemblyFor, declareModule, entriesOf, group, input } from "@get-modular/assembly";
import type { ListenerError } from "@get-modular/observation";
import { createScope } from "@get-modular/resources";
import type { SandboxManifest } from "@agent-teams/agent-context/api";
import { ownedPostgres } from "./postgres-fixture-loader.ts";
import { Authorization, MigrationDatabase, RuntimeDatabase, owner, type HostMap } from "./contracts.ts";
import { manifestEntry } from "./manifest-module.ts";
import { registrationEntry } from "./registration-module.ts";
import { context, grantFixtureTables } from "./manifest-fixture.ts";

// A separate in-process request adapter and lifetime owner; this is no network route.
export async function createRequestHost() {
  const lifetime = createScope({ name: "TEST-request-host" });
  const reports: ListenerError[] = [];
  const sessions = new Set<string>();
  const registration = registrationEntry((error) => { reports.push(error); });
  const connections = input<HostMap>()(declareModule({
    moduleId: "test-request/connections", implementationId: "test-request/connections", owner,
    provides: [RuntimeDatabase.provide(), MigrationDatabase.provide(), Authorization.provide()], slots: [],
  }));
  const modules = [group("requests", [registration, group("manifest", [manifestEntry])])] as const;
  const preparation = await assemblyFor<HostMap>().prepare({
    profileId: "test-request/default", modules, roots: { registration, manifest: manifestEntry }, inputs: { connections },
    bindings: [
      { consumerImplementationId: "test-manifest/feature/postgres", slotId: "ids", providerImplementationIds: [] },
      { consumerImplementationId: "test-manifest/registration/default", slotId: "policies", providerImplementationIds: [] },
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
      inputs: { connections: {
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
      preparation, declarations: [...entriesOf(modules).map((entry) => entry.declaration), connections.declaration],
      feature: outcome.roots.manifest, registration: outcome.roots.registration,
      cluster, runtimePool, lifetime, reports, sessions,
      accept: async (request: { readonly id: string; readonly manifest: SandboxManifest }) => {
        assert.equal(sessions.has(request.id), false);
        const session = lifetime.resources.child({ name: request.id });
        session.resources.use({ [Symbol.dispose]: () => { sessions.delete(request.id); } }, "session");
        sessions.add(request.id);
        try {
          const result = await outcome.roots.registration.seed(context, request.manifest);
          return { requestId: request.id, result };
        } finally {
          assert.equal((await session.control.close()).complete, true);
        }
      },
    };
  } catch (error) {
    assert.equal((await lifetime.control.close()).complete, true);
    throw error;
  }
}
