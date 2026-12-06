import assert from "node:assert/strict";
import { mkdtemp, open, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { measureNestedGrowth } from "./supervise.ts";
import { isRecord, readRecord, record, writeRecord } from "./evidence.ts";
import { launchGuardedWorker } from "./guarded-worker.ts";

const delay = (milliseconds: number) => new Promise<void>((resolve) => {
  setTimeout(resolve, milliseconds);
});

async function processIdentity(pid: number) {
  try {
    const text = await readFile(`/proc/${pid}/stat`, "utf8");
    const fields = text.slice(text.lastIndexOf(")") + 2).split(" ");
    const state = fields[0]; const startTime = fields[19];
    assert.ok(state && startTime);
    return { pid, state, startTime };
  } catch (error) {
    if (isRecord(error) && error["code"] === "ENOENT") {return;}
    throw error;
  }
}

await test("nested growth guard retains group custody when its worker dies with a live native descendant", { timeout: 10_000 }, async (context) => {
  const directory = await mkdtemp(join(tmpdir(), "orchestrator-f7-guard-"));
  const stdout = await open(join(directory, "worker.stdout.log"), "wx");
  const stderr = await open(join(directory, "worker.stderr.log"), "wx");
  let before: Awaited<ReturnType<typeof processIdentity>>;
  let heartbeatBefore: Record<string, unknown> | undefined;
  const guarded = launchGuardedWorker({ mode: "worker-death-witness", directory, stdout: stdout.fd, stderr: stderr.fd,
    onMessage: async (message: unknown) => {
      assert.ok(isRecord(message) && message["type"] === "descendant-ready");
      const pid = message["pid"];
      assert.ok(typeof pid === "number" && Number.isSafeInteger(pid) && pid > 0);
      before = await processIdentity(pid);
      assert.ok(before && before.startTime === message["startTime"] && !["Z", "X"].includes(before.state));
      heartbeatBefore = await readRecord(join(directory, "descendant-heartbeat.json"));
      assert.equal(heartbeatBefore["pid"], pid);
      assert.equal(heartbeatBefore["startTime"], before.startTime);
      assert.ok(typeof heartbeatBefore["heartbeat"] === "number" && heartbeatBefore["heartbeat"] > 0);
      // Only this acknowledgement permits the fixture worker's controlled death.
      guarded.send({ type: "witness-armed" });
    } });
  const abort = () => guarded.terminate("owning witness cancelled");
  context.signal.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(() => guarded.terminate("worker-death witness deadline"), 5_000);
  let completion: Awaited<typeof guarded.completion>;
  try {completion = await guarded.completion;}
  finally {
    clearTimeout(timer); context.signal.removeEventListener("abort", abort);
    guarded.terminate("witness finished");
    await stdout.close(); await stderr.close();
  }
  await writeRecord(join(directory, "witness.json"), { status: "failed", before, heartbeatBefore, completion });
  assert.ok(before);
  assert.equal(completion.failure, undefined);
  assert.deepEqual(completion.worker, { code: null, signal: "SIGKILL" });
  assert.equal(completion.custodyQualified, true);
  assert.deepEqual(completion.guard, { code: null, signal: "SIGKILL" });
  assert.equal(completion.termination?.method, "live-guard-self-process-group");
  let after = await processIdentity(before.pid);
  for (let attempt = 0; attempt < 20 && after?.startTime === before.startTime && !["Z", "X"].includes(after.state); attempt += 1) {
    await delay(25); after = await processIdentity(before.pid);
  }
  assert.ok(after === undefined || after.startTime !== before.startTime || ["Z", "X"].includes(after.state),
    "The original native descendant must stop after owned group cleanup");
  const heartbeatAfter = await readRecord(join(directory, "descendant-heartbeat.json"));
  await delay(100);
  assert.deepEqual(await readRecord(join(directory, "descendant-heartbeat.json")), heartbeatAfter);
  await writeRecord(join(directory, "witness.json"), { status: "passed", before, after, heartbeatBefore, heartbeatAfter, completion,
    scope: "Controlled worker death in a trusted Linux TEST group; abrupt guard death or external containment is not qualified" });
  console.log(`Nested growth worker-death witness retained: ${directory}`);
});

// The affected-input native qualification route owns selection of this bounded case.
await test("installed nested descriptor growth preserves source boundaries and complete maps at eight entries", { timeout: 240_000 }, async (context) => {
  const result = await measureNestedGrowth({ size: 8, signal: context.signal });
  assert.equal(result.report["status"], "passed");
  assert.equal(result.report["restoredSource"], true);
  const sourceControls = record(result.report["sourceEnforcement"])["controls"];
  const compilerControls = result.report["compilerControls"];
  assert.ok(Array.isArray(sourceControls) && sourceControls.length === 7);
  assert.ok(Array.isArray(compilerControls) && compilerControls.length === 3);
  console.log(`Nested source/compiler/runtime witness retained: ${result.directory}`);
});
