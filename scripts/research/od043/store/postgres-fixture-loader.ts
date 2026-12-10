import assert from "node:assert/strict";
import { Pool } from "pg";

interface Pools {
  readonly owner: Pool;
  readonly runtime: Pool;
}

function pools(owner: unknown, runtime: unknown): Pools {
  assert.ok(owner instanceof Pool);
  assert.ok(runtime instanceof Pool);
  return { owner, runtime };
}

function callable(value: unknown): value is (...args: readonly unknown[]) => unknown {
  return typeof value === "function";
}

/** Borrow the one repository-owned TEST fixture without adding a product export. */
export async function ownedPostgres() {
  const target = new URL(
    "../../../../packages/contexts/agent-context/tests/features/sandbox-manifest/pg-fixture.ts",
    import.meta.url,
  );
  const loaded: unknown = await import(target.href);
  assert.ok(loaded !== null && typeof loaded === "object" && "ownedPostgres" in loaded);
  const start = loaded.ownedPostgres;
  assert.ok(callable(start));
  const original = await start();
  assert.ok(original !== null && typeof original === "object");
  assert.ok("owner" in original && original.owner instanceof Pool);
  assert.ok("createDirectPool" in original && callable(original.createDirectPool));
  assert.ok("createRuntimeOrm" in original && callable(original.createRuntimeOrm));
  assert.ok("restart" in original && callable(original.restart));
  assert.ok("stop" in original && callable(original.stop));
  const createDirectPool = original.createDirectPool;
  const createRuntimeOrm = original.createRuntimeOrm;
  const restart = original.restart;
  const stop = original.stop;
  let current = pools(original.owner, createDirectPool.call(original));
  return {
    ...current,
    async createRuntimeOrm(): Promise<unknown> {
      return await createRuntimeOrm.call(original);
    },
    async restart(): Promise<Pools> {
      const restarted = await restart.call(original);
      assert.ok(restarted !== null && typeof restarted === "object" && "owner" in restarted);
      current = pools(restarted.owner, createDirectPool.call(original));
      return current;
    },
    async stop(_current: readonly Pool[]): Promise<void> {
      assert.equal(await stop.call(original), undefined);
    },
  };
}
