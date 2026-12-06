import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { isRecord } from "./evidence.ts";

type Exit = { code: number | null; signal: string | null };
type Termination = { method: "live-guard-self-process-group"; guardPid: number; reason: string };
export type GuardedCompletion = {
  workerPid: number | undefined;
  worker: Exit | undefined;
  guardPid: number | undefined;
  guard: Exit;
  termination: Termination | undefined;
  custodyQualified: boolean;
  failure: string | undefined;
};

/** The normal caller selects only the fixed growth worker; the other mode is its bounded rejecting witness. */
export function launchGuardedWorker(input: {
  readonly mode: "growth" | "worker-death-witness";
  readonly size?: number;
  readonly directory: string;
  readonly stdout: number;
  readonly stderr: number;
  readonly onMessage: (message: unknown) => void | Promise<void>;
}) {
  assert.equal(process.platform, "linux", "Nested growth group custody is qualified only on Linux");
  const guard = spawn(process.execPath, [fileURLToPath(new URL("./process-guard.ts", import.meta.url)),
    input.mode, String(input.size ?? 0), input.directory], {
    detached: true, stdio: ["ignore", input.stdout, input.stderr, "ipc"],
    env: { ...process.env, NODE_PATH: "", NODE_OPTIONS: "", NODE_TEST_CONTEXT: undefined },
  });
  let workerPid: number | undefined;
  let worker: Exit | undefined;
  let termination: Termination | undefined;
  let requested: string | undefined;
  let failure: string | undefined;
  let cleanupTimer: ReturnType<typeof setTimeout> | undefined;
  let settled = false;
  const { promise: completion, resolve: settle } = Promise.withResolvers<GuardedCompletion>();
  const finish = (exit: Exit, custodyQualified: boolean) => {
    if (settled) {return;}
    settled = true;
    clearTimeout(cleanupTimer);
    settle({ workerPid, worker, guardPid: guard.pid, guard: exit, termination, custodyQualified, failure });
  };
  const terminate = (reason: string) => {
    if (settled || requested !== undefined) {return;}
    requested = reason;
    // A failed cleanup handshake is bounded evidence of lost custody, never a
    // successful case or permission to target a potentially reused numeric group.
    cleanupTimer = setTimeout(() => {
      failure ??= "guard did not confirm process-group cleanup within 2000ms";
      if (guard.connected) {guard.disconnect();}
      guard.unref();
      finish({ code: guard.exitCode, signal: guard.signalCode }, false);
    }, 2_000);
    if (guard.connected) {
      guard.send({ type: "terminate", reason }, (error) => { if (error) {failure ??= `guard cleanup IPC failed: ${error.message}`;} });
    } else {failure ??= "guard disconnected before cleanup request";}
  };
  const fail = (reason: string) => { failure ??= reason; terminate(reason); };
  const send = (message: unknown) => {
    if (settled || !guard.connected) {fail("guard disconnected before worker acknowledgement"); return;}
    guard.send({ type: "worker-message", message }, (error) => { if (error) {fail(`guard IPC failed: ${error.message}`);} });
  };
  guard.on("message", (message: unknown) => {
    if (settled) {return;}
    if (!isRecord(message)) {fail("invalid guard message"); return;}
    if (message["type"] === "guard-ready" && workerPid === undefined && message["guardPid"] === guard.pid
      && typeof message["workerPid"] === "number" && Number.isSafeInteger(message["workerPid"]) && message["workerPid"] > 0) {
      workerPid = message["workerPid"];
    } else if (message["type"] === "worker-message" && workerPid !== undefined && message["workerPid"] === workerPid) {
      Promise.resolve().then(() => input.onMessage(message["message"])).catch((error: unknown) => {
        fail(`worker message handler failed: ${error instanceof Error ? error.message : String(error)}`);
      });
    } else if (message["type"] === "worker-completed" && worker === undefined && workerPid !== undefined
      && message["workerPid"] === workerPid && (message["code"] === null || typeof message["code"] === "number")
      && (message["signal"] === null || typeof message["signal"] === "string")) {
      worker = { code: message["code"], signal: message["signal"] };
      terminate("worker completed");
    } else if (message["type"] === "guard-terminating" && message["guardPid"] === guard.pid
      && typeof message["guardPid"] === "number" && typeof message["reason"] === "string") {
      termination = { method: "live-guard-self-process-group", guardPid: message["guardPid"], reason: message["reason"] };
      if (requested !== message["reason"]) {failure ??= "guard cleanup did not match its supervisor request";}
    } else if (message["type"] === "guard-error" && typeof message["message"] === "string") {fail(message["message"]);}
    else {fail("out-of-order or invalid guard message");}
  });
  guard.once("error", (error) => fail(`guard error: ${error.message}`));
  guard.once("close", (code, signal) => {
    const custodyQualified = workerPid !== undefined && termination !== undefined
      && termination.reason === requested && signal === "SIGKILL";
    if (!custodyQualified) {failure ??= "guard exited without observed owned group cleanup; descendant custody is unqualified";}
    finish({ code, signal }, custodyQualified);
  });
  return { completion, send, terminate };
}
