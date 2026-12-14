import assert from "node:assert/strict";
import { openPostgresAuthorityStore, type PostgresHostSession } from "live-module-updates/postgres";
import type { UpdateRuntime } from "live-module-updates";
import { candidate, compatibility, limits, technicalHost, type Mode } from "./technical-host.js";

type Host = ReturnType<typeof technicalHost>;
const domainId = "TEST-orchestrator-postgres";
const attemptId = "replace";

async function attach(session: PostgresHostSession, host: Host): Promise<UpdateRuntime<readonly [Mode], string>> {
  const result = await session.attach({ preparation: host.preparation, compatibility, limits });
  assert.equal(result.status, "attached");
  return result.runtime;
}

async function first(session: PostgresHostSession, host: Host) {
  const runtime = await attach(session, host);
  assert.deepEqual(await runtime.invoke("run"), { status: "returned", generationId: "A", value: "A:1" });
  const held = runtime.invoke("hold");
  await host.entered.promise;
  const update = runtime.startUpdate({ attemptId, candidate: candidate("B") });
  assert.equal(update.status, "started");
  assert.equal((await update.handle.firstPublication).status, "committed");
  assert.deepEqual(await runtime.invoke("run"), { status: "returned", generationId: "B", value: "B:2" });
  assert.deepEqual(host.released, []);
  const original = host.handles.get("A");
  assert.ok(original);
  assert.ok(original.fd >= 0);
  host.resume.resolve(true);
  assert.deepEqual(await held, { status: "returned", generationId: "A", value: "A:3" });
  const completed = await update.handle.completion;
  assert.equal(completed.publication.status, "committed");
  assert.equal(original.fd, -1);
  assert.deepEqual(host.released, ["A"]);
  const receipt = await session.original(attemptId);
  assert.equal(receipt.status, "known");
  assert.equal(receipt.disposition, "completed");
  assert.deepEqual(receipt.receipt, completed.publication.receipt);
  assert.equal(await session.setEnabled(false), "applied");
  assert.equal(session.inspect().serving, false);
  assert.equal(session.inspect().head.generationId, "B");
  const refused = await runtime.invoke("run");
  assert.equal(refused.status, "refused");
  assert.equal(refused.reason, "authority-unavailable");
  assert.ok(refused.cause instanceof Error);
  assert.equal(refused.cause.message, "Durable authority admission is closed");
  assert.equal(host.state.count, 3);
  return { receipt, disabled: true, served: "B:2", held: "A:3" };
}

async function reopen(session: PostgresHostSession, host: Host) {
  assert.equal(session.inspect().enabled, false);
  assert.equal(session.inspect().head.generationId, "B");
  const disabled = await session.attach({ preparation: host.preparation, compatibility, limits });
  assert.equal(disabled.status, "disabled");
  assert.equal(host.handles.size, 0);
  assert.deepEqual(host.captured, []);
  assert.deepEqual(host.preparedGenerations, []);
  const receipt = await session.original(attemptId);
  assert.equal(receipt.status, "known");
  assert.equal(receipt.disposition, "completed");
  assert.equal(await session.setEnabled(true), "applied");
  const runtime = await attach(session, host);
  assert.deepEqual([...host.handles.keys()], ["B"]);
  assert.deepEqual(host.captured, ["B"]);
  assert.deepEqual(host.preparedGenerations, ["B"]);
  assert.deepEqual(await runtime.invoke("run"), { status: "returned", generationId: "B", value: "B:1" });
  return { receipt, disabled: true, served: "B:1", noInitialReevaluation: true, disabledWithoutPreparation: true };
}

const [mode, socket, lockPath, directory] = process.argv.slice(2);
assert.ok(mode === "create" || mode === "reopen");
assert.ok(socket && lockPath && directory);
const store = await openPostgresAuthorityStore({ host: socket, database: "postgres", user: "lmu_owner" });
let session: PostgresHostSession | undefined;
const host = technicalHost(directory);
try {
  if (mode === "create") {
    await store.install();
    assert.equal(await store.readStatus(domainId), undefined);
  } else {
    const status = await store.readStatus(domainId);
    assert.equal(status?.head.generationId, "B");
    assert.equal(status?.enabled, false);
  }
  const options = { domainId, incarnation: "TEST-v1", initial: candidate("A"), history: { maxAttempts: 16, maxBytes: 1_048_576 }, lock: { path: lockPath, fd: 3 } };
  session = await (mode === "create" ? store.create(options) : store.openExisting(options));
  const evidence = mode === "create" ? await first(session, host) : await reopen(session, host);
  assert.equal((await session.close()).complete, true);
  const expected = mode === "create" ? ["A", "B"] : ["B"];
  assert.deepEqual(host.captured, expected);
  assert.deepEqual(host.preparedGenerations, expected);
  assert.deepEqual(host.released, expected);
  assert.ok([...host.handles.values()].every(file => file.fd === -1));
  await store.close();
  console.log(`POSTGRES_FOUNDATION_RESULT ${JSON.stringify({ mode, ...evidence, pid: process.pid, ownerEpoch: session.inspect().ownerEpoch, released: host.released, productionAdmission: false })}`);
} finally {
  host.resume.resolve(true);
  if (session !== undefined) {
    assert.equal((await session.close()).complete, true);
  }
  await store.close();
}
