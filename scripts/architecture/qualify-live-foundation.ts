import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cp, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createProcessExecutor } from "node-or-bun";
import { createNodeProcessAdapter } from "node-or-bun/node";
import { parse } from "yaml";

const postgres = process.argv[2] === "--postgres";
assert.ok(process.argv.length === (postgres ? 3 : 2), "Select the portable or PostgreSQL qualification");
const fixture = fileURLToPath(new URL("../../tooling/architecture-conformance-fixtures/portable-live-host/", import.meta.url));
const executor = createProcessExecutor(createNodeProcessAdapter());
const cancellation = new AbortController();
const cancel = () => { cancellation.abort(); };
const environment: Record<string, string> = {};
for (const [key, value] of Object.entries(process.env)) {
  if (value !== undefined && key !== "NODE_TEST_CONTEXT" && !key.startsWith("PG")) { environment[key] = value; }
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
async function run(root: string, args: readonly string[], command = process.execPath): Promise<string> {
  const result = await executor.run({
    command, args, cwd: root, environment,
    timeoutMs: 120_000, maxCaptureBytesTotal: 2_097_152, strictUtf8: true, signal: cancellation.signal,
  });
  cancellation.signal.throwIfAborted();
  assert.equal(result.signal, null, result.stderr);
  assert.equal(result.exitCode, 0, `${result.stdout}\n${result.stderr}`);
  return result.stdout;
}

async function stage(root: string): Promise<void> {
  await mkdir(join(root, "src"));
  for (const file of ["package.json", "pnpm-workspace.yaml", "artifacts.json", "tsconfig.json", "foundation.config.yaml", "source-policy.yaml", "src/probe.ts", "src/technical-host.ts"]) {
    await cp(join(fixture, file), join(root, file));
  }
  if (postgres) {
    await stagePostgres(root);
  }
}

async function stagePostgres(root: string): Promise<void> {
  await cp(join(fixture, "src/postgres-probe.ts"), join(root, "src/postgres-probe.ts"));
  const peerRows: unknown = JSON.parse(await readFile(join(fixture, "postgres-peers.json"), "utf8"));
  const baseRows: unknown = JSON.parse(await readFile(join(root, "artifacts.json"), "utf8"));
  assert.ok(Array.isArray(peerRows) && peerRows.length === 2);
  assert.ok(Array.isArray(baseRows) && baseRows.length === 4);
  const peers: readonly unknown[] = peerRows;
  const artifacts: readonly unknown[] = baseRows;
  const dependencies = Object.fromEntries(peers.map((value) => {
    const row = record(value);
    return [string(row["name"]), string(row["version"])];
  }));
  const manifestPath = join(root, "package.json");
  const manifest = await json(manifestPath);
  await writeFile(manifestPath, JSON.stringify({ ...manifest, name: "@test/orchestrator-postgres-live-foundation", dependencies: { ...record(manifest["dependencies"]), ...dependencies } }));
  await writeFile(join(root, "artifacts.json"), JSON.stringify([...artifacts, ...peers]));
  const policyPath = join(root, "source-policy.yaml");
  const policy = await json(policyPath);
  const boundaries = policy["boundaries"];
  assert.ok(Array.isArray(boundaries) && boundaries.length === 1);
  const boundary = record(boundaries[0]);
  await writeFile(policyPath, JSON.stringify({ ...policy, boundaries: [{ ...boundary, entrypoints: ["src/probe.ts", "src/postgres-probe.ts"] }] }));
}

async function install(root: string, pnpm: string): Promise<string> {
  const source: unknown = JSON.parse(await readFile(join(root, "artifacts.json"), "utf8"));
  const expected = postgres ? 6 : 4;
  assert.ok(Array.isArray(source) && source.length === expected);
  const rows: readonly unknown[] = source;
  const artifacts = rows.map((row) => {
    const item = record(row);
    return { name: string(item["name"]), version: string(item["version"]), integrity: string(item["integrity"]) };
  });
  assert.equal(new Set(artifacts.map(({ name }) => name)).size, expected);
  const manifest = await json(join(root, "package.json"));
  assert.deepEqual(manifest["dependencies"], Object.fromEntries(artifacts.map(({ name, version }) => [name, version])));
  const flags = ["install", "--ignore-scripts", "--config.engine-strict=true", "--strict-peer-dependencies"];
  await run(root, [pnpm, ...flags, "--lockfile-only"]);
  const lockPath = join(root, "pnpm-lock.yaml");
  const before = await readFile(lockPath, "utf8");
  const lock: unknown = parse(before);
  const packages = record(record(lock)["packages"]);
  assert.deepEqual(Object.keys(packages).filter(key => key.startsWith("@mikro-orm/")).toSorted(),
    postgres ? ["@mikro-orm/core@7.2.14", "@mikro-orm/postgresql@7.2.14", "@mikro-orm/sql@7.2.14"] : [],
    "Unexpected ORM closure for the selected qualification");
  if (postgres) {
    assert.equal(record(record(packages["@mikro-orm/sql@7.2.14"])["resolution"])["integrity"],
      "sha512-1INnh4CsaJkcw2D8w+H0+fCHkgjjodQXiFa41y5SQ8mEdwabhTGIwS+AkF3CfggFDcnrRSEh+mCNuzxnz968Ng==");
  }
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
  if (postgres) {
    const evidence = await checkPostgres(root, directory);
    console.log(JSON.stringify({ profile: "postgres-live-foundation-test", node: process.version, compiler: "7.0.2", lockSha256, evidence }));
    return;
  }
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

async function checkPostgres(root: string, directory: string) {
  assert.equal(process.platform, "linux");
  const socket = process.env.TEST_LIVE_POSTGRES_SOCKET;
  assert.ok(socket && /^\/tmp\/TEST-orch-lmu-pg\.[a-zA-Z0-9]+\/socket$/u.test(socket), "Use the private qualification cluster");
  assert.equal(await realpath(socket), socket);
  const lock = join(directory, "owner.lock");
  await writeFile(lock, "", { flag: "wx", mode: 0o600 });
  const reports = [];
  for (const mode of ["create", "reopen"]) {
    const phase = join(directory, mode);
    await mkdir(phase);
    const output = await run(root, ["--no-fork", "--nonblock", "--conflict-exit-code=73", lock, process.execPath,
      join(root, "dist/postgres-probe.js"), mode, socket, lock, phase], "flock");
    const prefix = "POSTGRES_FOUNDATION_RESULT ";
    const rows = output.split(/\r?\n/u).filter(line => line.startsWith(prefix));
    assert.equal(rows.length, 1, output);
    const row = rows[0];
    assert.ok(row !== undefined);
    const report = record(JSON.parse(row.slice(prefix.length)));
    assert.equal(report["mode"], mode);
    assert.equal(report["disabled"], true);
    assert.equal(report["productionAdmission"], false);
    reports.push(report);
  }
  const [first, reopened] = reports;
  assert.ok(first && reopened);
  assert.equal(first["served"], "B:2");
  assert.equal(first["held"], "A:3");
  assert.equal(reopened["served"], "B:1");
  assert.equal(reopened["noInitialReevaluation"], true);
  assert.equal(reopened["disabledWithoutPreparation"], true);
  assert.deepEqual(first["released"], ["A", "B"]);
  assert.deepEqual(reopened["released"], ["B"]);
  assert.notEqual(first["pid"], reopened["pid"]);
  assert.notEqual(first["ownerEpoch"], reopened["ownerEpoch"]);
  assert.deepEqual(first["receipt"], reopened["receipt"]);
  return { heldACompletedAfterB: true, durableReceiptRetained: true, disabledRecovered: true, disabledWithoutPreparation: true, generationReconstructed: "B", productionAdmission: false };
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
