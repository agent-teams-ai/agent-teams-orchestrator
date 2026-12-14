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

async function loadPostgresFixture() {
  const target = new URL(
    "../../../../packages/contexts/agent-context/tests/features/sandbox-manifest/pg-fixture.ts",
    import.meta.url,
  );
  const loaded: unknown = await import(target.href);
  assert.ok(loaded !== null && typeof loaded === "object");
  return loaded;
}

function adaptConnections(original: unknown) {
  assert.ok(original !== null && typeof original === "object");
  assert.ok("owner" in original && original.owner instanceof Pool);
  assert.ok("createDirectPool" in original && callable(original.createDirectPool));
  assert.ok("createRuntimeOrm" in original && callable(original.createRuntimeOrm));
  assert.ok("stop" in original && callable(original.stop));
  const createDirectPool = original.createDirectPool;
  const createRuntimeOrm = original.createRuntimeOrm;
  const stop = original.stop;
  return {
    ...pools(original.owner, createDirectPool.call(original)),
    async createRuntimeOrm(): Promise<unknown> {
      return await createRuntimeOrm.call(original);
    },
    poolAfterRestart(owner: unknown): Pools {
      return pools(owner, createDirectPool.call(original));
    },
    async stop(_current: readonly Pool[]): Promise<void> {
      assert.equal(await stop.call(original), undefined);
    },
  };
}

/** Borrow the one repository-owned TEST fixture without adding a product export. */
export async function ownedPostgres() {
  const loaded = await loadPostgresFixture();
  assert.ok("ownedPostgres" in loaded && callable(loaded.ownedPostgres));
  const original = await loaded.ownedPostgres();
  assert.ok(original !== null && typeof original === "object");
  assert.ok("restart" in original && callable(original.restart));
  const restart = original.restart;
  const connections = adaptConnections(original);
  return {
    ...connections,
    async restart(): Promise<Pools> {
      const restarted = await restart.call(original);
      assert.ok(restarted !== null && typeof restarted === "object" && "owner" in restarted);
      return connections.poolAfterRestart(restarted.owner);
    },
  };
}

/** Child connection custody only; native lifecycle stays with the qualifier. */
export async function borrowedPostgres(socket: string) {
  const loaded = await loadPostgresFixture();
  assert.ok("borrowedPostgres" in loaded && callable(loaded.borrowedPostgres));
  const { owner, runtime, createRuntimeOrm, stop } = adaptConnections(await loaded.borrowedPostgres(socket));
  return { owner, runtime, createRuntimeOrm, stop };
}
