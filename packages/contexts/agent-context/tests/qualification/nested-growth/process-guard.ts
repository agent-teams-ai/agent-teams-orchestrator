import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { isRecord } from "./evidence.ts";
import { caps } from "./limits.ts";

// This private Linux TEST guard owns its live process group, not product custody.
assert.equal(process.platform, "linux", "Nested growth group custody is qualified only on Linux");
assert.ok(process.send && process.connected, "The group guard requires its supervisor IPC channel");
const [mode, sizeArgument, directory] = process.argv.slice(2);
assert.ok(directory !== undefined && isAbsolute(directory));
assert.ok(mode === "growth" && [8, 100, 500, 1000].includes(Number(sizeArgument))
  || mode === "worker-death-witness" && sizeArgument === "0");
assert.equal(process.argv.length, 5);
process.kill(-process.pid, 0);

let terminating = false;
const killOwnGroup = () => { process.kill(-process.pid, "SIGKILL"); };
function terminate(reason: string): void {
  if (terminating) {return;}
  terminating = true;
  // The sender is still the group leader. No caller retains numeric PID authority
  // after observing this guard's death; abrupt guard loss stays unqualified.
  setTimeout(killOwnGroup, 1_000);
  if (process.connected && process.send) {
    process.send({ type: "guard-terminating", guardPid: process.pid, reason }, killOwnGroup);
  } else {killOwnGroup();}
}
const send = (message: unknown) => {
  if (process.connected && process.send) {
    process.send(message, (error) => { if (error) {terminate(`supervisor IPC failed: ${error.message}`);} });
  } else {terminate("supervisor disconnected");}
};

process.once("disconnect", () => terminate("supervisor disconnected"));
process.once("SIGINT", () => terminate("guard interrupted"));
process.once("SIGTERM", () => terminate("guard interrupted"));
setTimeout(() => terminate("guard whole-case deadline"), caps.whole);

const workerFile = mode === "growth" ? "./worker.ts" : "./supervision-witness-worker.ts";
const worker = spawn(process.execPath, [fileURLToPath(new URL(workerFile, import.meta.url)), sizeArgument ?? "", directory], {
  detached: false, stdio: ["ignore", "inherit", "inherit", "ipc"],
  env: { ...process.env, NODE_PATH: "", NODE_OPTIONS: "", NODE_TEST_CONTEXT: undefined },
});
worker.once("spawn", () => send({ type: "guard-ready", guardPid: process.pid, workerPid: worker.pid }));
worker.on("message", (message: unknown) => send({ type: "worker-message", workerPid: worker.pid, message }));
// `exit` does not wait for a descendant that inherited the worker's resources.
worker.once("exit", (code, signal) => send({ type: "worker-completed", workerPid: worker.pid, code, signal }));
worker.once("error", (error) => {
  send({ type: "guard-error", message: `worker error: ${error.message}` });
  terminate("worker launch failed");
});
process.on("message", (message: unknown) => {
  if (!isRecord(message)) {terminate("invalid supervisor message");}
  else if (message["type"] === "terminate" && typeof message["reason"] === "string") {terminate(message["reason"]);}
  else if (message["type"] === "worker-message" && isRecord(message["message"]) && worker.connected) {
    worker.send(message["message"], (error) => {
      if (error) {
        send({ type: "guard-error", message: `worker IPC failed: ${error.message}` });
        terminate("worker IPC failed");
      }
    });
  } else {terminate("invalid supervisor message or disconnected worker");}
});
