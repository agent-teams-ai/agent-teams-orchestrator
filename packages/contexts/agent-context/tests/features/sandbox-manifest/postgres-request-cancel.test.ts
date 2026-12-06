import assert from "node:assert/strict";
import test from "node:test";
import { Pool } from "pg";
import { createSandboxManifestFeature } from "../../../dist/index.js";
import { ownedPostgres } from "./pg-fixture.ts";

const enabled = process.env.RUN_CONTEXT_OBSERVATION_PG === "1";

test(
  "aborting an owned Manifest read stops its blocked PostgreSQL query without cancelling another client",
  { skip: !enabled, timeout: 90000 },
  async () => {
    const cluster = await ownedPostgres();
    const cancellationPool = new Pool({
      host: `${cluster.root}/socket`,
      user: "test_runtime",
      database: "postgres",
      max: 1,
    });
    const context = {
      tenantId: "TEST_tenant",
      projectId: "tenants/TEST_tenant/projects/TEST_project",
      principalId: "TEST_human",
    };
    const manifest = {
      name: `${context.projectId}/contextManifests/abort-test`,
      workspace: `${context.projectId}/workspaces/workspace`,
      agentProfileVersion: `${context.projectId}/agentProfileVersions/profile`,
      runPolicySnapshot: `${context.projectId}/runPolicySnapshots/policy`,
      instructionRef: "instructions:v1",
      createdAt: "1",
    };
    const feature = createSandboxManifestFeature({
      pool: cluster.runtime,
      migrationPool: cluster.owner,
      cancellationPool,
      authorization: { async assertAuthorized() {} },
    });
    let blocker: Awaited<ReturnType<typeof cluster.owner.connect>> | undefined;
    let blocked: Promise<unknown> | undefined;
    try {
      await feature.migrate();
      await cluster.owner.query("GRANT USAGE ON SCHEMA agent_context TO test_runtime");
      await cluster.owner.query(
        "GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA agent_context TO test_runtime",
      );
      await feature.seedManifest(context, manifest);
      const controller = new AbortController();
      blocker = await cluster.owner.connect();
      await blocker.query("BEGIN");
      await blocker.query("LOCK TABLE agent_context.manifests IN ACCESS EXCLUSIVE MODE");
      blocked = feature.api.getManifest(context, { name: manifest.name }, { signal: controller.signal });
      void blocked.catch(() => {});

      let targetPid: number | undefined;
      for (let attempt = 0; attempt < 120; attempt += 1) {
        const rows = (
          await cluster.owner.query<{ pid: number; query: string; state: string }>(
            "SELECT pid,query,state FROM pg_stat_activity WHERE usename='test_runtime' AND state='active' AND query LIKE 'SELECT facts,fingerprint FROM agent_context.manifests WHERE tenant_id=%'",
          )
        ).rows;
        if (rows.length === 1) {
          targetPid = rows[0]?.pid;
          break;
        }
        await new Promise<void>((resolve) => {
          setTimeout(resolve, 20);
        });
      }
      assert.equal(typeof targetPid, "number", "the exact Manifest SQL must be active first");

      const beganAbort = performance.now();
      controller.abort();
      await assert.rejects(blocked, { code: "UNAVAILABLE" });
      assert.ok(performance.now() - beganAbort < 2000, "cancel must beat the 3000ms lock timeout");
      assert.equal(
        (
          await cluster.owner.query<{ active: number }>(
            "SELECT count(*)::integer AS active FROM pg_stat_activity WHERE pid=$1 AND state='active'",
            [targetPid],
          )
        ).rows[0]?.active,
        0,
        "the original backend must no longer be running the blocked read",
      );
      await blocker.query("ROLLBACK");
      blocker.release();
      blocker = undefined;
      assert.deepEqual(await feature.api.getManifest(context, { name: manifest.name }), manifest);
      assert.equal(
        (await cancellationPool.query<{ alive: number }>("SELECT 1 AS alive")).rows[0]?.alive,
        1,
      );

      const alreadyCancelled = new AbortController();
      alreadyCancelled.abort();
      await assert.rejects(
        () => feature.api.getManifest(context, { name: manifest.name }, { signal: alreadyCancelled.signal }),
        { code: "UNAVAILABLE" },
      );
    } finally {
      if (blocker !== undefined) {
        await blocker.query("ROLLBACK").catch(() => {});
        blocker.release();
      }
      if (blocked !== undefined) {
        await blocked.catch(() => {});
      }
      await cancellationPool.end();
      await cluster.stop([cluster.owner, cluster.runtime]);
    }
  },
);
