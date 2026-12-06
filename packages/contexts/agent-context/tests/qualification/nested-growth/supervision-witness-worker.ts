import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { isRecord } from "./evidence.ts";

assert.equal(process.platform, "linux");
assert.ok(process.send && process.connected);
const directory = process.argv[3];
assert.ok(directory);
if (process.argv[2] === "descendant") {
  const statText = readFileSync("/proc/self/stat", "utf8");
  const stat = statText.slice(statText.lastIndexOf(")") + 2).split(" ");
  const startTime = stat[19];
  assert.ok(startTime);
  let heartbeat = 0;
  const beat = () => {
    const temporary = join(directory, "descendant-heartbeat.next");
    writeFileSync(temporary, JSON.stringify({ pid: process.pid, startTime, heartbeat: ++heartbeat }));
    renameSync(temporary, join(directory, "descendant-heartbeat.json"));
  };
  beat();
  setInterval(beat, 20);
  process.send({ type: "descendant-ready", pid: process.pid, startTime });
} else {
  assert.equal(process.argv[2], "0");
  const descendant = spawn(process.execPath, [fileURLToPath(import.meta.url), "descendant", directory], {
    detached: false, stdio: ["ignore", "inherit", "inherit", "ipc"],
  });
  descendant.once("error", (error) => {throw error;});
  descendant.once("message", (message: unknown) => {
    assert.ok(isRecord(message) && message["type"] === "descendant-ready" && message["pid"] === descendant.pid);
    process.send?.(message);
  });
  process.once("message", (message: unknown) => {
    assert.ok(isRecord(message) && message["type"] === "witness-armed");
    process.kill(process.pid, "SIGKILL");
  });
}
