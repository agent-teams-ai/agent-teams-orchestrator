import type { Pool } from "pg";
import { ownedPostgres } from "./postgres-fixture-loader.ts";
import { PostgresInstallationStore } from "./postgres.ts";
import { installationSchema } from "./schema.ts";
import { scopeValues, type ExecutableReference, type InstallationScope,
  type InstallationSnapshot, type PublicationCommand } from "./model.ts";

export function executable(generationId: string): ExecutableReference {
  return {
    generationId, artifactDigest: `TEST-artifact-${generationId}`,
    closureId: `closure-${generationId}`, contractId: "TEST.manifest-summary", contractRevision: "1",
  };
}

export function publication(current: InstallationSnapshot, generationId: string,
  attemptId = `publish-${generationId}`): PublicationCommand {
  return {
    attemptId, acquisitionId: `acquisition-${generationId}-${current.owner.epoch}`,
    originalRequest: `TEST-original-${attemptId}`,
    expectedHead: { ...current.head }, basis: current.basis, candidate: executable(generationId),
  };
}

export async function prepared(store: PostgresInstallationStore, current: InstallationSnapshot,
  command: PublicationCommand): Promise<boolean> {
  return await store.stage(current.owner, command.candidate, command.acquisitionId)
    && await store.markPrepared(current.owner, command.acquisitionId);
}

async function seed(owner: Pool, scope: InstallationScope) {
  await owner.query(`
    INSERT INTO od043_extension_host.installations
      (installation_id, tenant_id, project_id, target_id, source_incarnation,
       enabled, enablement_revision, owner_id, owner_epoch, basis)
    VALUES ($1, $2, $3, $4, $5, true, 'enablement-1', 'owner-A', 1, 'basis-A')
  `, [...scopeValues(scope)]);
  await owner.query(`
    INSERT INTO od043_extension_host.owner_claims
      (installation_id, owner_id, expected_owner_id, expected_owner_epoch, owner_epoch)
    VALUES ($1, 'owner-A', 'TEST-unowned', 0, 1)
  `, [scope.installationId]);
  await owner.query(`
    INSERT INTO od043_extension_host.acquisitions
      (installation_id, acquisition_id, generation_id, artifact_digest, closure_id,
       contract_id, contract_revision, owner_id, owner_epoch, state)
    VALUES ($1, 'initial-A', 'A', 'TEST-artifact-A', 'closure-A',
      'TEST.manifest-summary', '1', 'owner-A', 1, 'prepared')
  `, [scope.installationId]);
  await owner.query(`
    INSERT INTO od043_extension_host.heads
      (installation_id, acquisition_id, generation_id, revision, artifact_digest, closure_id,
       contract_id, contract_revision)
    VALUES ($1, 'initial-A', 'A', 'head-A', 'TEST-artifact-A', 'closure-A', 'TEST.manifest-summary', '1')
  `, [scope.installationId]);
}

export async function fixture() {
  const postgres = await ownedPostgres();
  let pools = { owner: postgres.owner, runtime: postgres.runtime };
  try {
    await pools.owner.query(installationSchema);
    await pools.owner.query(`
      GRANT USAGE ON SCHEMA od043_extension_host TO test_runtime;
      GRANT SELECT, UPDATE ON od043_extension_host.installations TO test_runtime;
      GRANT SELECT, UPDATE ON od043_extension_host.heads TO test_runtime;
      GRANT SELECT, INSERT ON od043_extension_host.publication_attempts TO test_runtime;
      GRANT SELECT, INSERT ON od043_extension_host.owner_claims TO test_runtime;
      GRANT SELECT, INSERT, UPDATE ON od043_extension_host.acquisitions TO test_runtime;
      CREATE TABLE od043_extension_host.unrelated_owner_data (id text PRIMARY KEY, value text NOT NULL);
      INSERT INTO od043_extension_host.unrelated_owner_data VALUES ('source-manifest-sentinel', 'unchanged');
    `);
  } catch (error) {
    await postgres.stop([pools.owner, pools.runtime]);
    throw error;
  }
  return {
    get pools() { return pools; },
    createRuntimeOrm: () => postgres.createRuntimeOrm(),
    async installation(installationId: string) {
      const scope = { installationId, tenantId: "tenant-A", projectId: "project-A",
        targetId: "target-A", sourceIncarnation: "source-A" };
      await seed(pools.owner, scope);
      return { scope, store: new PostgresInstallationStore(pools.runtime, scope) };
    },
    store(scope: InstallationScope) { return new PostgresInstallationStore(pools.runtime, scope); },
    async restart() { pools = await postgres.restart(); },
    async close() { await postgres.stop([pools.owner, pools.runtime]); },
  };
}
