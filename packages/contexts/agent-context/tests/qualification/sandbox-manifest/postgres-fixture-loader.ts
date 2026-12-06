import assert from "node:assert/strict";
import { Pool } from "pg";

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
  assert.ok("runtime" in original && original.runtime instanceof Pool);
  assert.ok("stop" in original && callable(original.stop));
  const stop = original.stop;
  return {
    root: original.root,
    owner: original.owner,
    runtime: original.runtime,
    async stop(current: readonly Pool[]): Promise<void> {
      assert.equal(await stop.call(original, current), undefined);
    },
  };
}
