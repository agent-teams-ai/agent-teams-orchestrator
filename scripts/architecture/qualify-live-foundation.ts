import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cp, mkdir, mkdtemp, readFile, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createProcessExecutor } from "node-or-bun";
import { createNodeProcessAdapter } from "node-or-bun/node";
import { parse } from "yaml";

const fixture = fileURLToPath(new URL("../../tooling/architecture-conformance-fixtures/portable-live-host/", import.meta.url));
const executor = createProcessExecutor(createNodeProcessAdapter());
const cancellation = new AbortController();
const cancel = () => { cancellation.abort(); };
const environment: Record<string, string> = {};
for (const [key, value] of Object.entries(process.env)) {
  if (value !== undefined && key !== "NODE_TEST_CONTEXT") { environment[key] = value; }
}

function record(value: unknown): Record<string, unknown> {
  assert.ok(value !== null && typeof value === "object" && !Array.isArray(value));
  return Object.fromEntries(Object.entries(value));
}
function string(value: unknown): string {
  assert.ok(typeof value === "string" && value.length > 0);
  return value;
}
async function json(path: string): Promise<Record<string, unknown>> {
  const value: unknown = JSON.parse(await readFile(path, "utf8"));
  return record(value);
}
async function run(root: string, args: readonly string[]): Promise<string> {
  const result = await executor.run({
    command: process.execPath, args, cwd: root, environment,
    timeoutMs: 120_000, maxCaptureBytesTotal: 2_097_152, strictUtf8: true, signal: cancellation.signal,
  });
  cancellation.signal.throwIfAborted();
  assert.equal(result.signal, null, result.stderr);
  assert.equal(result.exitCode, 0, `${result.stdout}\n${result.stderr}`);
  return result.stdout;
}

async function stage(root: string): Promise<void> {
  await mkdir(join(root, "src"));
  for (const file of ["package.json", "pnpm-workspace.yaml", "artifacts.json", "tsconfig.json", "foundation.config.yaml", "source-policy.yaml", "src/probe.ts"]) {
    await cp(join(fixture, file), join(root, file));
  }
}

async function install(root: string, pnpm: string): Promise<string> {
  const source: unknown = JSON.parse(await readFile(join(root, "artifacts.json"), "utf8"));
  assert.ok(Array.isArray(source) && source.length === 4);
  const rows: readonly unknown[] = source;
  const artifacts = rows.map((row) => {
    const item = record(row);
    return { name: string(item["name"]), version: string(item["version"]), integrity: string(item["integrity"]) };
  });
  assert.equal(new Set(artifacts.map(({ name }) => name)).size, 4);
  const manifest = await json(join(root, "package.json"));
  assert.deepEqual(manifest["dependencies"], Object.fromEntries(artifacts.map(({ name, version }) => [name, version])));
  const flags = ["install", "--ignore-scripts", "--config.engine-strict=true", "--strict-peer-dependencies"];
  await run(root, [pnpm, ...flags, "--lockfile-only"]);
  const lockPath = join(root, "pnpm-lock.yaml");
  const before = await readFile(lockPath, "utf8");
  const lock: unknown = parse(before);
  const packages = record(record(lock)["packages"]);
  assert.equal(Object.keys(packages).some(key => key.startsWith("@mikro-orm/")), false, "Portable qualification must not install ORM peers");
  for (const { name, version, integrity } of artifacts) {
    assert.equal(record(record(packages[`${name}@${version}`])["resolution"])["integrity"], integrity);
  }
  await run(root, [pnpm, ...flags, "--frozen-lockfile"]);
  await run(root, [pnpm, "peers", "check"]);
  assert.equal(await readFile(lockPath, "utf8"), before);
  for (const { name, version } of artifacts) {
    const physical = await realpath(join(root, "node_modules", name));
    assert.ok(physical.startsWith(root + sep), "The selected package escaped the isolated consumer");
    const installed = await json(join(physical, "package.json"));
    assert.equal(installed["name"], name);
    assert.equal(installed["version"], version);
  }
  return createHash("sha256").update(before).digest("hex");
}

async function check(root: string): Promise<void> {
  const pnpm = process.env.npm_execpath;
  assert.ok(pnpm, "Run using the repository's pinned pnpm command");
  assert.ok(["v24.22.3", "v26.12.1"].includes(process.version));
  await stage(root);
  assert.equal((await run(root, [pnpm, "--version"])).trim(), "11.28.10");
  const lockSha256 = await install(root, pnpm);
  const foundationPath = fileURLToPath(import.meta.resolve("@agent-teams/engineering-foundation/package.json"));
  const foundation = await json(foundationPath);
  assert.equal(foundation["version"], "4.3.3");
  const cli = join(dirname(foundationPath), string(record(foundation["bin"])["agent-teams-foundation"]));
  const report = record(JSON.parse(await run(root, [cli, "check", "architecture.source-dependencies", "--consumer", root, "--json"])));
  assert.equal(report["outcome"], "passed");
  const compilerPath = fileURLToPath(import.meta.resolve("typescript/package.json"));
  assert.equal((await json(compilerPath))["version"], "7.0.2");
  await run(root, [join(dirname(compilerPath), "bin/tsc"), "--project", "tsconfig.json", "--pretty", "false"]);
  const directory = join(root, "native");
  await mkdir(directory);
  const result = await run(root, [join(root, "dist/probe.js"), directory]);
  const prefix = "LIVE_FOUNDATION_RESULT ";
  const receipts = result.split(/\r?\n/u).filter(line => line.startsWith(prefix));
  assert.equal(receipts.length, 1, result);
  const receipt = receipts[0];
  assert.ok(receipt !== undefined);
  const evidence: unknown = JSON.parse(receipt.slice(prefix.length));
  assert.deepEqual(evidence, { heldACompletedAfterB: true, borrowedState: 3, released: ["A", "B"], incompatibleRefused: true, productionAdmission: false });
  console.log(JSON.stringify({ profile: "portable-live-foundation-test", node: process.version, compiler: "7.0.2", lockSha256, evidence }));
}

const root = await realpath(await mkdtemp(join(tmpdir(), "TEST-orchestrator-live-foundation-")));
process.once("SIGINT", cancel);
process.once("SIGTERM", cancel);
try {
  await check(root);
  cancellation.signal.throwIfAborted();
  await rm(root, { recursive: true });
} catch (cause) {
  throw new Error(`Portable foundation qualification failed; retained original input: ${root}`, { cause });
} finally {
  process.off("SIGINT", cancel);
  process.off("SIGTERM", cancel);
}
