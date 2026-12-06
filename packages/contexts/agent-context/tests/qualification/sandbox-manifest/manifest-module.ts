import { declareModule, implement } from "@get-modular/assembly";
import { optional, required } from "@get-modular/core";
import { createSandboxManifestFeature } from "@agent-teams/agent-context/module";
import { Authorization, EventIds, Manifest, MigrationDatabase, RuntimeDatabase, owner, type ManifestMap } from "./contracts.ts";

// This private TEST adapter calls the existing public factory unchanged.
export const manifestEntry = implement<ManifestMap>()(declareModule({
  moduleId: "test-manifest/feature",
  implementationId: "test-manifest/feature/postgres",
  owner,
  provides: [Manifest.provide()],
  slots: [
    RuntimeDatabase.slot("runtime", required()),
    MigrationDatabase.slot("migration", required()),
    Authorization.slot("authorization", required()),
    EventIds.slot("ids", optional()),
  ],
}), async ({ runtime, migration, authorization, ids }) => {
  const instance = createSandboxManifestFeature({
    pool: runtime,
    migrationPool: migration,
    authorization,
    ...(ids === undefined ? {} : { nextId: () => ids.next() }),
  });
  return { instance, capabilities: { [Manifest.id]: instance } };
});
