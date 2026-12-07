import assert from "node:assert/strict";
import test from "node:test";
import { Pool, type PoolClient } from "pg";
import { join } from "node:path";
import { ownedPostgres } from "./pg-fixture.ts";

const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

const enabled = process.env.RUN_CONTEXT_OBSERVATION_PG === "1";

/**
 * Native provider diagnostic only: proves the server can stop work on an
 * already checked-out backend using the same non-superuser runtime role.\n * It does not implement F5 request cancellation.
 */
test(
  "a separately owned PostgreSQL cancel stops the exact active backend without affecting another client",
  { skip: !enabled, timeout: 90000 },
  async () => {
    const cluster = await ownedPostgres();
    let cancellationPool: Pool | undefined;
    let target: PoolClient | undefined;
    let sibling: PoolClient | undefined;
    let foreign: Pool | undefined;
    let pending: Promise<unknown> | undefined;
    let queryInFlight = false;
    let pid: number | undefined;
    try {
      cancellationPool = cluster.createCancellationPool();
      target = await cancellationPool.connect();
      sibling = await cancellationPool.connect();
      const row = (await target.query<{ pid: number }>("SELECT pg_backend_pid() AS pid")).rows[0];
      pid = row?.pid;
      assert.equal(typeof pid, "number");
      assert.ok(pid !== undefined);
      await cluster.owner.query("CREATE ROLE test_foreign LOGIN NOSUPERUSER NOBYPASSRLS NOINHERIT");
      foreign = new Pool({ host: join(cluster.root, "socket"), user: "test_foreign", database: "postgres", max: 1 });
      assert.equal(
        (await target.query<{ role: string }>("SELECT current_user AS role")).rows[0]?.role,
        "test_runtime",
      );
      assert.deepEqual(
        (await target.query<{ rolsuper: boolean; rolbypassrls: boolean }>(
          "SELECT rolsuper, rolbypassrls FROM pg_roles WHERE rolname=current_user",
        )).rows[0],
        { rolsuper: false, rolbypassrls: false },
        "cancellation subject is not privileged by role attributes",
      );

      const statement = "SELECT pg_sleep(15) /* TEST_f5_active_owned_cancel */";
      pending = target.query(statement);
      queryInFlight = true;
      // Preserve the original promise and mark its lifetime without losing a rejection.
      void pending.then(
        () => {
          queryInFlight = false;
          return null;
        },
        () => {
          queryInFlight = false;
          return null;
        },
      );

      let observed = false;
      for (let attempt = 0; attempt < 120; attempt += 1) {
        const current = (
          await cluster.owner.query<{ state: string; query: string }>(
            "SELECT state, query FROM pg_stat_activity WHERE pid=$1",
            [pid],
          )
        ).rows[0];
        if (current?.state === "active" && current.query === statement) {
          observed = true;
          break;
        }
        await delay(25);
      }
      assert.ok(observed, "the selected backend must be executing the tagged query");

      await assert.rejects(
        foreign.query("SELECT pg_cancel_backend($1)", [pid]),
        { code: "42501" },
        "unrelated role must not cancel the current runtime query",
      );
      assert.equal(
        (await cluster.owner.query<{ state: string }>("SELECT state FROM pg_stat_activity WHERE pid=$1", [pid]))
          .rows[0]?.state,
        "active",
      );
      assert.equal((await sibling.query<{ healthy: number }>("SELECT 7 AS healthy")).rows[0]?.healthy, 7);
      const startedCancel = performance.now();
      const cancelled = (
        await cancellationPool.query<{ cancelled: boolean; role: string }>(
          "SELECT pg_cancel_backend($1) AS cancelled, current_user AS role",
          [pid],
        )
      ).rows[0];
      assert.ok(cancelled, "cancel backend result must be present");
      assert.equal(cancelled.role, "test_runtime", "cancel uses the same non-superuser runtime role");
      assert.equal(cancelled.cancelled, true, "PostgreSQL must receive cancellation for this owned backend");
      await assert.rejects(pending, (error: unknown) =>
        error instanceof Error && "code" in error && error.code === "57014");
      assert.ok(performance.now() - startedCancel < 5000, "server cancellation must settle in the native five-second budget");
      const after = (
        await cluster.owner.query<{ state: string }>(
          "SELECT state FROM pg_stat_activity WHERE pid=$1",
          [pid],
        )
      ).rows[0];
      assert.equal(after?.state, "idle", "the cancelled backend must no longer execute SQL");
      assert.equal((await target.query<{ alive: number }>("SELECT 1 AS alive")).rows[0]?.alive, 1);
      assert.equal((await sibling.query<{ healthy: number }>("SELECT 9 AS healthy")).rows[0]?.healthy, 9);
    } finally {
      try {
        if (pending !== undefined) {
          if (queryInFlight && pid !== undefined) {
            await cancellationPool?.query("SELECT pg_cancel_backend($1)", [pid]).catch(() => {});
          }
          await pending.catch(() => {});
        }
        target?.release();
        sibling?.release();
        await foreign?.end();
      } finally {
        await cluster.stop();
      }
    }
  },
);
