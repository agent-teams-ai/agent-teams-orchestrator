import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { installManifestConsumer, materializeManifestConsumer, packManifest } from "./installed-manifest-consumer.ts";

const qualificationRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const packetRoot = join(qualificationRoot, "sandbox-manifest");
const packageRoot = resolve(qualificationRoot, "../..");
const repositoryRoot = resolve(packageRoot, "../../..");

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function record(value: unknown): Record<string, unknown> {
  assert.ok(isRecord(value));
  return value;
}
function run(args: readonly string[], cwd: string, env = process.env): string {
  const result = spawnSync(process.execPath, [...args], { cwd, env, encoding: "utf8", timeout: 180_000, maxBuffer: 4 * 1024 * 1024 });
  if (result.status !== 0) {
    const output = `${result.stdout}\n${result.stderr}`;
    const lines = output.split(/\r?\n/u);
    const relevant = lines.filter((line) =>
      /not ok|FAIL|AssertionError|ERR_TEST_FAILURE|Error:|TypeError:|ReferenceError:|ECONN|timeout|PostgreSQL|actual:|expected:|operator:/iu.test(line),
    );
    const diagnostic = (relevant.length > 0 ? relevant : lines).slice(-100).join("\n").slice(-16000);
    process.stderr.write(`\nINSTALLED CONSUMER DIAGNOSTIC (exit=${result.status}, signal=${result.signal})\n${diagnostic}\n`);
    throw new Error(`Installed consumer exit=${result.status} signal=${result.signal}\n${diagnostic.slice(-1200)}`);
  }
  return result.stdout;
}
async function postgresReceipt() {
  const bin = process.env.TEST_POSTGRES_BIN;
  assert.ok(bin, "Select the disposable TEST PostgreSQL binary explicitly");
  const version = spawnSync(join(bin, "postgres"), ["--version"], { encoding: "utf8", timeout: 5_000 });
  assert.equal(version.status, 0, version.stderr);
  const binaries = [];
  for (const name of ["postgres", "initdb", "pg_ctl"]) {
    const path = await realpath(join(bin, name));
    binaries.push({ name, path, sha256: createHash("sha256").update(await readFile(path)).digest("hex") });
  }
  return { version: version.stdout.trim(), platform: process.platform, arch: process.arch, binaries };
}
async function installedRequiredRunner(): Promise<string> {
  const require = createRequire(join(repositoryRoot, "package.json"));
  const path = require.resolve("@agent-teams/engineering-foundation/package.json");
  const manifest = record(JSON.parse(await readFile(path, "utf8")));
  assert.equal(manifest["version"], "4.2.2");
  const compiler = record(JSON.parse(await readFile(createRequire(path).resolve("typescript/package.json"), "utf8")));
  assert.equal(compiler["version"], "7.0.2");
  const bin = record(manifest["bin"])["agent-teams-node-test"];
  if (typeof bin !== "string") {
    assert.fail("The installed Foundation has no public required test runner");
  }
  return join(dirname(path), bin);
}
async function qualifyConsumer(root: string, contractName: string, expectedCount: number): Promise<Record<string, unknown>> {
  await installManifestConsumer(root);
  const contractSource = await readFile(join(packetRoot, contractName), "utf8");
  await writeFile(join(root, "required-tests.json"), contractSource);
  const required = record(JSON.parse(contractSource))["required"];
  assert.ok(Array.isArray(required));
  assert.equal(required.length, expectedCount);
  const files = new Set<string>();
  for (const row of required) {
    const file = record(row)["file"];
    assert.equal(typeof file, "string");
    if (typeof file !== "string") {
      assert.fail("A required child identity has no file");
    }
    files.add(file);
  }
  const runnerOutput = run([await installedRequiredRunner(), "--contract", "required-tests.json", "--", ...files], root, { ...process.env, TEST_INSTALLED_MANIFEST_HOST: "1" });
  assert.ok(runnerOutput.includes(`${expectedCount} required identities completed`), runnerOutput);
  return { ...record(JSON.parse(await readFile(join(root, "qualification-receipt.json"), "utf8"))), requiredIdentities: expectedCount, runnerOutput };
}

await test("installed private Manifest foundation cohort qualifies two independently wired Hosts", { timeout: 240_000 }, async (t) => {
  assert.equal(process.env.RUN_CONTEXT_OBSERVATION_PG, "1", "This required qualification uses disposable native PostgreSQL");
  const postgres = await postgresReceipt();
  const root = await mkdtemp(join(tmpdir(), "TEST-installed-manifest-foundation-"));
  try {
    const packRoot = join(root, "pack");
    await mkdir(packRoot);
    const artifact = await packManifest(packRoot);
    const batchRoot = join(root, "batch");
    const requestRoot = join(root, "request");
    await materializeManifestConsumer(batchRoot, artifact);
    await materializeManifestConsumer(requestRoot, artifact);
    const batch = await qualifyConsumer(batchRoot, "batch.required.json", 12);
    const request = await qualifyConsumer(requestRoot, "request.required.json", 2);
    const artifactSha256 = createHash("sha256").update(await readFile(artifact)).digest("hex");
    assert.equal(batch["artifactSha256"], artifactSha256);
    assert.equal(request["artifactSha256"], artifactSha256);
    assert.equal(batch["frozenLockSha256"], request["frozenLockSha256"]);
    const batchIdentities = record(batch["identities"]);
    const requestIdentities = record(request["identities"]);
    assert.deepEqual(Object.keys(batchIdentities).toSorted(), Object.keys(requestIdentities).toSorted());
    for (const [name, raw] of Object.entries(batchIdentities)) {
      const one = record(raw);
      const two = record(requestIdentities[name]);
      assert.notEqual(one["entry"], two["entry"]);
      assert.equal(one["manifestSha256"], two["manifestSha256"]);
    }
    t.diagnostic(JSON.stringify({ profile: "private-test", postgres, batch, request }));
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
