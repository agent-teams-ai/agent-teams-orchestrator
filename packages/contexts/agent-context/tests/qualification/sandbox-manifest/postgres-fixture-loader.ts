import assert from "node:assert/strict";
import { Pool, type PoolConfig } from "pg";
import type { MikroORM } from "@mikro-orm/postgresql";

type MikroOrmPoolConfig = PoolConfig & {
  onPoolCreated?: (pool: Pool) => unknown;
};
type MikroOrmDebug = boolean | string[];

function callable(value: unknown): value is (...args: readonly unknown[]) => unknown {
  return typeof value === "function";
}

/** Consume the canonical TEST lifecycle through a fixed repository-owned source. */
export async function ownedPostgres() {
  const repository = new URL("../../../../../../", import.meta.url);
  const target = new URL("packages/contexts/agent-context/tests/features/sandbox-manifest/pg-fixture.ts", repository);
  const loaded: unknown = await import(target.href);
  assert.ok(loaded !== null && typeof loaded === "object" && "ownedPostgres" in loaded);
  const start = loaded.ownedPostgres;
  assert.ok(callable(start));
  const original = await start.call(loaded);
  assert.ok(original !== null && typeof original === "object");
  assert.ok("root" in original && typeof original.root === "string");
  assert.ok("owner" in original && original.owner instanceof Pool);
  assert.ok("createRuntimeOrm" in original && callable(original.createRuntimeOrm));
  assert.ok("stop" in original && callable(original.stop));
  assert.ok("restart" in original && callable(original.restart));
  const restart = original.restart;
  const create = original.createRuntimeOrm;
  const stop = original.stop;
  return {
    root: original.root,
    owner: original.owner,
    async createRuntimeOrm(driverOptions: MikroOrmPoolConfig = {}, debug: MikroOrmDebug = false): Promise<MikroORM> {
      const orm: unknown = await create.call(original, driverOptions, debug);
      assert.ok(orm !== null && typeof orm === "object");
      return orm as MikroORM;
    },
    async restart(): Promise<void> {
      const restarted: unknown = await restart.call(original);
      assert.ok(restarted !== null && typeof restarted === "object" && "owner" in restarted && restarted.owner instanceof Pool);
    },
    async stop(): Promise<void> {
      assert.equal(await stop.call(original), undefined);
    },
  };
}
