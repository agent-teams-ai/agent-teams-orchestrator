import assert from "node:assert/strict";
import { Pool } from "pg";

interface Pools {
  readonly owner: Pool;
  readonly runtime: Pool;
}

function pools(value: unknown): Pools {
  assert.ok(value !== null && typeof value === "object");
  assert.ok("owner" in value && value.owner instanceof Pool);
  assert.ok("runtime" in value && value.runtime instanceof Pool);
  return { owner: value.owner, runtime: value.runtime };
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
  const initial = pools(original);
  assert.ok(original !== null && typeof original === "object");
  assert.ok("restart" in original && "stop" in original);
  const restart = original.restart;
  const stop = original.stop;
  assert.ok(callable(restart) && callable(stop));
  return {
    ...initial,
    async restart(): Promise<Pools> {
      return pools(await restart.call(original));
    },
    async stop(current: readonly Pool[]): Promise<void> {
      assert.equal(await stop.call(original, current), undefined);
    },
  };
}
