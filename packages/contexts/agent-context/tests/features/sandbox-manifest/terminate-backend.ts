import assert from "node:assert/strict";
import type { Pool, PoolClient } from "pg";

function queryText(value: unknown): string {
  if (typeof value === "string") {
    return value;
  }
  if (value !== null && typeof value === "object" && "text" in value) {
    return String(value.text);
  }
  return "";
}

function startsTransaction(value: unknown): boolean {
  return /^(?:BEGIN\b|START\s+TRANSACTION\b)/iu.test(queryText(value).trim());
}

/** Terminate the real PostgreSQL backend after BEGIN while the ORM owns the transaction. */
export async function terminateOwnedCheckout(
  pool: Pool,
  control: Pool,
  action: () => Promise<unknown>,
): Promise<void> {
  const ready = Promise.withResolvers<number>();
  const resume = Promise.withResolvers<null>();
  let held = false;
  const originalQueries = new Map<PoolClient, PoolClient["query"]>();
  const restoreQueries = () => {
    for (const [client, query] of originalQueries) {
      client.query = query;
    }
    originalQueries.clear();
  };
  const onAcquire = (client: PoolClient) => {
    if (held || originalQueries.has(client)) {
      return;
    }
    const originalQuery = client.query;
    originalQueries.set(client, originalQuery);
    client.query = new Proxy(originalQuery, {
      apply(target, thisArg, args: unknown[]) {
        if (held || !startsTransaction(args[0])) {
          return Reflect.apply(target, thisArg, args);
        }
        held = true;
        const callbackIndex = args.findIndex(
          (argument, index) => index > 0 && typeof argument === "function",
        );
        if (callbackIndex >= 0) {
          const callback = args[callbackIndex] as (...callbackArgs: unknown[]) => void;
          const forwarded = [...args];
          forwarded[callbackIndex] = (...callbackArgs: unknown[]) => {
            const error = callbackArgs[0];
            if (error !== null && error !== undefined) {
              ready.reject(error);
              callback(...callbackArgs);
              return;
            }
            void (async () => {
              try {
                const result = (await Reflect.apply(target, thisArg, [
                  "SELECT pg_backend_pid() AS pid",
                ])) as { rows: readonly { pid?: unknown }[] };
                const pid = result.rows[0]?.pid;
                assert.equal(typeof pid, "number");
                if (typeof pid !== "number") {
                  throw new Error("TEST backend PID missing");
                }
                ready.resolve(pid);
                await resume.promise;
                callback(...callbackArgs);
              } catch (cause: unknown) {
                ready.reject(cause);
                callback(cause);
              }
            })();
          };
          return Reflect.apply(target, thisArg, forwarded);
        }
        const result = Reflect.apply(target, thisArg, args) as Promise<unknown>;
        return result.then(
          async (value: unknown) => {
            const backend = (await Reflect.apply(target, thisArg, [
              "SELECT pg_backend_pid() AS pid",
            ])) as { rows: readonly { pid?: unknown }[] };
            const pid = backend.rows[0]?.pid;
            assert.equal(typeof pid, "number");
            if (typeof pid !== "number") {
              throw new Error("TEST backend PID missing");
            }
            ready.resolve(pid);
            await resume.promise;
            return value;
          },
          (error: unknown) => {
            ready.reject(error);
            throw error;
          },
        );
      },
    }) as typeof client.query;
  };

  // Instrument checked-out clients, not Pool.connect: pg-pool's Pool.query
  // relies on its callback overload even when the public call returns a Promise.
  pool.on("acquire", onAcquire);
  const pending = Promise.resolve().then(action);
  void pending.then(
    () => {
      if (!held) {
        ready.reject(new Error("TEST operation completed before a transaction backend was observed"));
      }
      return null;
    },
    (cause: unknown) => {
      if (!held) {
        ready.reject(cause);
      }
      return null;
    },
  );

  try {
    const pid = await ready.promise;
    // The control and recovery queries must use the uninstrumented Pool contract,
    // including when the control pool is the same object as the target pool.
    pool.off("acquire", onAcquire);
    restoreQueries();
    assert.equal(
      (
        await control.query<{ terminated: boolean }>(
          "SELECT pg_terminate_backend($1) AS terminated",
          [pid],
        )
      ).rows[0]?.terminated,
      true,
    );
    const deadline = Date.now() + 5000;
    while (Date.now() < deadline) {
      const active = await control.query<{ active: boolean }>(
        "SELECT EXISTS (SELECT 1 FROM pg_stat_activity WHERE pid = $1) AS active",
        [pid],
      );
      if (active.rows[0]?.active === false) {
        break;
      }
      await new Promise<void>((resolve) => {
        setTimeout(resolve, 10);
      });
    }
    const stillActive = await control.query<{ active: boolean }>(
      "SELECT EXISTS (SELECT 1 FROM pg_stat_activity WHERE pid = $1) AS active",
      [pid],
    );
    assert.equal(stillActive.rows[0]?.active, false, "TEST backend must be terminated before resuming the ORM");
    resume.resolve(null);
    await assert.rejects(pending, { code: "UNAVAILABLE" });
    assert.equal(
      (await pool.query<{ alive: number }>("SELECT 1 AS alive")).rows[0]?.alive,
      1,
      "discarded connection must not poison the next borrower",
    );
  } finally {
    pool.off("acquire", onAcquire);
    resume.resolve(null);
    restoreQueries();
    await pending.catch(() => {});
  }
}
