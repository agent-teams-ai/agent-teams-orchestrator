import assert from "node:assert/strict";
import test from "node:test";
import { Pool } from "pg";
import { join } from "node:path";
import type { MikroORM } from "@mikro-orm/postgresql";
import { createSandboxManifestFeature } from "../../../dist/features/sandbox-manifest/composition/feature-module-factory.js";
import { ownedPostgres } from "./pg-fixture.ts";
import { terminateOwnedCheckout } from "./terminate-backend.ts";

const make = (orm: MikroORM, migrationPool: Pool) =>
  createSandboxManifestFeature({
    orm,
    migrationPool,
    authorization: { async assertAuthorized() {} },
  });

test(
  "MikroORM transactions and owner migrations survive termination of their checked-out PostgreSQL backend",
  { skip: process.env.RUN_CONTEXT_OBSERVATION_PG !== "1", timeout: 90000 },
  async () => {
    const cluster = await ownedPostgres();
    const context = {
      tenantId: "TEST_tenant",
      projectId: "tenants/TEST_tenant/projects/TEST_project",
      principalId: "TEST_human",
    };
    const manifest = {
      name: `${context.projectId}/contextManifests/disconnect`,
      workspace: `${context.projectId}/workspaces/workspace`,
      agentProfileVersion: `${context.projectId}/agentProfileVersions/profile`,
      runPolicySnapshot: `${context.projectId}/runPolicySnapshots/policy`,
      instructionRef: "instructions:one",
      createdAt: "1",
    };
    try {
      const unavailableOrm = await cluster.createRuntimeOrm();
      const endedPool = await unavailableOrm.em.getConnection().getNativeClient();
      await endedPool.end();
      const unavailable = make(unavailableOrm, cluster.owner);
      await assert.rejects(() => unavailable.seedManifest(context, manifest), {
        code: "UNAVAILABLE",
      });
      await assert.rejects(() => unavailable.api.getManifest(context, { name: manifest.name }), {
        code: "UNAVAILABLE",
      });
      assert.equal(endedPool.totalCount, 0);

      const endedMigrationPool = new Pool({
        host: join(cluster.root, "socket"),
        user: "TEST_owner",
        database: "postgres",
      });
      await endedMigrationPool.end();
      const migrationUnavailableOrm = await cluster.createRuntimeOrm();
      await assert.rejects(() => make(migrationUnavailableOrm, endedMigrationPool).migrate(), {
        code: "UNAVAILABLE",
      });

      const orm = await cluster.createRuntimeOrm();
      const feature = make(orm, cluster.owner);
      await feature.migrate();
      await cluster.owner.query("GRANT USAGE ON SCHEMA agent_context TO test_runtime");
      await cluster.owner.query(
        "GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA agent_context TO test_runtime",
      );

      const runtimePool = await orm.em.getConnection().getNativeClient();
      await terminateOwnedCheckout(runtimePool, cluster.owner, () =>
        feature.seedManifest(context, manifest),
      );
      await assert.rejects(() => feature.api.getManifest(context, { name: manifest.name }), {
        code: "NOT_FOUND",
      });
      assert.equal(
        (await cluster.owner.query("SELECT count(*)::text AS count FROM agent_context.outbox"))
          .rows[0].count,
        "0",
      );

      await terminateOwnedCheckout(cluster.owner, cluster.owner, () => feature.migrate());
      await feature.seedManifest(context, manifest);
      assert.deepEqual(await feature.api.getManifest(context, { name: manifest.name }), manifest);
      assert.equal(
        (await cluster.owner.query("SELECT count(*)::text AS count FROM agent_context.outbox"))
          .rows[0].count,
        "1",
      );
    } finally {
      await cluster.stop([cluster.owner, cluster.runtime]);
    }
  },
);
