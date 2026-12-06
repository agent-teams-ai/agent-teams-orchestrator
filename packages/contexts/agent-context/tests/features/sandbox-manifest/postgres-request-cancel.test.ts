import assert from "node:assert/strict";
import test from "node:test";
import { Pool, type PoolClient } from "pg";
import { createSandboxManifestFeature } from "../../../dist/index.js";
import { ownedPostgres } from "./pg-fixture.ts";

const enabled = process.env.RUN_CONTEXT_OBSERVATION_PG === "1";

// Cleanup must also handle an exception before the normal-path release.
// Keep the checked-out value as a parameter: TypeScript's local narrowing
// cannot assume successful completion of a try block.
async function releaseUnsettledBlocker(client: PoolClient | undefined): Promise<void> {
  if (client === undefined) {
    return;
  }
  await client.query("ROLLBACK").catch(() => {});
  client.release();
}

function releaseUnsettledSibling(client: PoolClient | undefined): void {
  client?.release();
}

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
    let blocker: PoolClient | undefined;
    let blocked: Promise<unknown> | undefined;
    let sibling: PoolClient | undefined;
    let siblingQuery: Promise<unknown> | undefined;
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

      // A second same-role connection must keep its active statement. The
      // cancellation guard is tied to the borrowed Manifest PID and SQL, not
      // to every query sharing the PostgreSQL role or pool.
      sibling = await cluster.runtime.connect();
      const siblingPid = (await sibling.query<{ pid: number }>("SELECT pg_backend_pid() AS pid"))
        .rows[0]?.pid;
      assert.equal(typeof siblingPid, "number");
      assert.notEqual(siblingPid, targetPid);
      const pendingSibling = sibling.query("SELECT pg_sleep(6)");
      siblingQuery = pendingSibling;
      void pendingSibling.catch(() => {});
      let siblingActive = false;
      for (let attempt = 0; attempt < 120; attempt += 1) {
        const observed = (
          await cluster.owner.query<{ query: string; state: string }>(
            "SELECT query,state FROM pg_stat_activity WHERE pid=$1",
            [siblingPid],
          )
        ).rows[0];
        if (observed?.state === "active" && observed.query === "SELECT pg_sleep(6)") {
          siblingActive = true;
          break;
        }
        await new Promise<void>((resolve) => {
          setTimeout(resolve, 20);
        });
      }
      assert.equal(siblingActive, true, "unrelated same-role SQL must be active before abort");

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
      assert.deepEqual(
        (
          await cluster.owner.query<{ query: string; state: string }>(
            "SELECT query,state FROM pg_stat_activity WHERE pid=$1",
            [siblingPid],
          )
        ).rows[0],
        { query: "SELECT pg_sleep(6)", state: "active" },
        "cancelling the Manifest must leave unrelated SQL running",
      );
      await blocker.query("ROLLBACK");
      blocker.release();
      blocker = undefined;
      assert.deepEqual(await feature.api.getManifest(context, { name: manifest.name }), manifest);
      assert.equal(
        (await cancellationPool.query<{ alive: number }>("SELECT 1 AS alive")).rows[0]?.alive,
        1,
      );

      await siblingQuery;
      siblingQuery = undefined;

      // An AbortSignal from an already completed request must not cancel the
      // next statement on a pooled connection or revise the settled result.
      const completed = new AbortController();
      assert.deepEqual(
        await feature.api.getManifest(context, { name: manifest.name }, { signal: completed.signal }),
        manifest,
      );
      completed.abort();
      assert.deepEqual(
        await feature.api.getManifest(context, { name: manifest.name }),
        manifest,
      );

      // If a supported same-role cancel pool was not supplied, refuse a
      // cancellable read rather than silently running it as uncancellable.
      const withoutCancel = createSandboxManifestFeature({
        pool: cluster.runtime,
        migrationPool: cluster.owner,
        authorization: { async assertAuthorized() {} },
      });
      await assert.rejects(
        () => withoutCancel.api.getManifest(
          context,
          { name: manifest.name },
          { signal: new AbortController().signal },
        ),
        { code: "UNAVAILABLE" },
      );
      assert.deepEqual(await withoutCancel.api.getManifest(context, { name: manifest.name }), manifest);

      const alreadyCancelled = new AbortController();
      alreadyCancelled.abort();
      await assert.rejects(
        () => feature.api.getManifest(context, { name: manifest.name }, { signal: alreadyCancelled.signal }),
        { code: "UNAVAILABLE" },
      );
    } finally {
      await releaseUnsettledBlocker(blocker);
      if (blocked !== undefined) {
        await blocked.catch(() => {});
      }
      if (siblingQuery !== undefined) {
        await siblingQuery.catch(() => {});
      }
      releaseUnsettledSibling(sibling);
      await cancellationPool.end();
      await cluster.stop([cluster.owner, cluster.runtime]);
    }
  },
);
