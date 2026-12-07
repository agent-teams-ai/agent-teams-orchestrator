import assert from "node:assert/strict";
import { mkdtemp, open } from "node:fs/promises";
import { tmpdir } from "node:os";
import { isAbsolute, join } from "node:path";
import { isRecord, readRecord, writeRecord } from "./evidence.ts";
import { launchGuardedWorker } from "./guarded-worker.ts";
import { caps, isStageKind, type StageKind } from "./limits.ts";
export { caps } from "./limits.ts";

/** One externally bounded original attempt; failed sources and logs remain available. */
export async function measureNestedGrowth(input: {
  readonly size: number;
  readonly directoryParent?: string;
  readonly signal?: AbortSignal;
}) {
  assert.equal(process.platform, "linux", "Nested growth group custody is qualified only on Linux");
  assert.ok([8, 100, 500, 1000].includes(input.size));
  const parent = input.directoryParent ?? tmpdir();
  assert.ok(isAbsolute(parent));
  input.signal?.throwIfAborted();
  const directory = await mkdtemp(join(parent, `orchestrator-f7-${input.size}-`));
  const stdout = await open(join(directory, "worker.stdout.log"), "wx");
  const stderr = await open(join(directory, "worker.stderr.log"), "wx");
  const started = performance.now();
  let failure: string | undefined;
  let active: { stage: string; kind: StageKind; started: number } | undefined;
  let stageTimer: ReturnType<typeof setTimeout> | undefined;
  const stages: { stage: string; kind: StageKind; capMs: number; wallMs: number }[] = [];
  const stop = (reason: string) => {
    failure ??= reason;
    guarded.terminate(reason);
  };
  const guarded = launchGuardedWorker({ mode: "growth", size: input.size, directory, stdout: stdout.fd, stderr: stderr.fd,
    onMessage: (message: unknown) => {
      if (failure !== undefined) {return;}
      if (!isRecord(message) || typeof message["stage"] !== "string") { stop("invalid stage message"); return; }
      const stage = message["stage"];
      if (message["type"] === "begin" && active === undefined && isStageKind(message["kind"])) {
        const kind = message["kind"];
        active = { stage, kind, started: performance.now() };
        stageTimer = setTimeout(() => stop(`${kind} deadline: ${stage}`), caps[kind]);
        guarded.send({ type: "armed", stage, capMs: caps[kind] });
      } else if (message["type"] === "end" && active?.stage === stage) {
        clearTimeout(stageTimer);
        const wallMs = performance.now() - active.started;
        if (wallMs > caps[active.kind]) { stop(`${active.kind} deadline: ${stage}`); return; }
        stages.push({ stage, kind: active.kind, capMs: caps[active.kind], wallMs });
        active = undefined;
        guarded.send({ type: "ended", stage });
      } else {stop("out-of-order stage message");}
  } });
  const abort = () => stop("owning test or caller cancelled");
  const interrupted = () => stop("supervisor interrupted");
  input.signal?.addEventListener("abort", abort, { once: true });
  process.once("SIGINT", interrupted);
  process.once("SIGTERM", interrupted);
  const timer = setTimeout(() => stop("whole-case deadline"), caps.whole);
  let completion: Awaited<typeof guarded.completion>;
  try {
    if (input.signal?.aborted) {abort();}
    completion = await guarded.completion;
    failure ??= completion.failure;
  } finally {
    clearTimeout(timer); clearTimeout(stageTimer);
    input.signal?.removeEventListener("abort", abort);
    process.off("SIGINT", interrupted); process.off("SIGTERM", interrupted);
    guarded.terminate("supervision finished");
    await stdout.close(); await stderr.close();
  }
  const supervision = { code: completion.worker?.code ?? null, signal: completion.worker?.signal ?? null,
    caps, wallMs: performance.now() - started, workerPid: completion.workerPid, guardPid: completion.guardPid,
    guard: completion.guard, custodyQualified: completion.custodyQualified, failure, active, stages, termination: completion.termination };
  await writeRecord(join(directory, "supervision.json"), supervision);
  let report: Record<string, unknown>;
  try { report = await readRecord(join(directory, "report.json")); }
  catch (error) { report = { status: "failed", failure: error instanceof Error ? error.message : String(error) }; }
  const expectedStages = input.size === 8
    ? ["nested-source", "cold", "runtime-baseline", "complete-descriptor-union", "unused-value-conflict",
      "unused-revision-conflict", "wrong-provider", "runtime-wrong-provider"]
    : ["nested-source", "cold", "runtime-baseline", "unchanged-incremental", "leaf-edit", "runtime-leaf",
      "baseline-rewarm", "shared-contract-edit", "runtime-shared-contract"];
  const completeStages = stages.length === expectedStages.length
    && stages.every((stage, index) => stage.stage === expectedStages[index]);
  const passed = failure === undefined && active === undefined && completion.worker?.code === 0 && completion.custodyQualified
    && report["status"] === "passed" && completeStages && supervision.wallMs <= caps.whole;
  const reportFailure = isRecord(report["failure"])
    ? {
        name: report["failure"]["name"],
        message: typeof report["failure"]["message"] === "string"
          ? report["failure"]["message"].slice(0, 600)
          : report["failure"]["message"],
      }
    : report["failure"];
  const failureContext = {
    worker: { code: supervision.code, signal: supervision.signal },
    custodyQualified: supervision.custodyQualified,
    supervisorFailure: supervision.failure,
    reportStatus: report["status"],
    reportFailure,
    expectedStages,
    observedStages: stages.map(({ stage, kind, wallMs }) => ({
      stage,
      kind,
      wallMs: Math.round(wallMs),
    })),
    completeStages,
  };
  await writeRecord(join(directory, "result.json"), {
    status: passed ? "passed" : "failed",
    expectedStages,
    completeStages,
    report,
    supervision,
    failureContext,
  });
  assert.ok(
    passed,
    `Nested growth failed; original attempt retained at ${directory}; ${JSON.stringify(failureContext)}`,
  );
  return { directory, report, supervision };
}
