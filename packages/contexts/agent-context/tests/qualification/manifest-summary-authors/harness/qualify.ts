import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cp, mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { createProcessExecutor, type ProcessExecutor } from "node-or-bun";
import { createNodeProcessAdapter } from "node-or-bun/node";

const packetRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const packageRoot = resolve(packetRoot, "../../..");
const repositoryRoot = resolve(packageRoot, "../../..");
const contractName = "@orchestrator-c6b/manifest-summary-contract";
const authors = ["concise", "lines"] as const;
const qualifiedLmu = Object.freeze({
  name: "live-module-updates",
  version: "0.5.0",
  sourceCommit: "52f3f7f323575d3974137f156b23b34e5d63bfde",
  releaseRunId: 49307751613,
  sha256: "d871f414d3ea140a7066a918b9e7f0cae469362ffde96a7a672ad624dda024ad",
  integrity: "sha512-E5DqDoSQ3Qddn990kpY8bva/skhj2mS10pT2MfEFTMrilXxXa70iSFGyHjkPhu2eksvoxmeKWOonQzC/ls/Gsw==",
  bytes: 55448,
  url: "https://registry.npmjs.org/live-module-updates/-/live-module-updates-0.5.0.tgz",
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function record(value: unknown): Record<string, unknown> {
  assert.ok(isRecord(value));
  return value;
}
async function metadata(path: string): Promise<Record<string, unknown>> {
  const parsed: unknown = JSON.parse(await readFile(path, "utf8"));
  return record(parsed);
}
const digest = (bytes: Uint8Array | string): string => createHash("sha256").update(bytes).digest("hex");

interface Tools {
  readonly executor: ProcessExecutor;
  readonly compiler: string;
  readonly pnpm: string;
  readonly environment: Readonly<Record<string, string>>;
  readonly signal: AbortSignal | undefined;
}
interface Packed {
  readonly name: string;
  readonly version: string;
  readonly archive: string;
  readonly sha256: string;
  readonly bytes: number;
  readonly entrySourceSha256: string;
}
interface QualifiedArchive {
  readonly name: string;
  readonly version: string;
  readonly archive: string;
  readonly sha256: string;
  readonly bytes: number;
}

/** This fixed qualifier delegates launch, capture, cancellation and cleanup to node-or-bun. */
async function run(
  tools: Tools,
  args: readonly string[],
  cwd: string,
  environmentOverrides: Readonly<Record<string, string>> = {},
): Promise<string> {
  const result = await tools.executor.run({ command: process.execPath, args, cwd,
    environment: { ...tools.environment, ...environmentOverrides },
    timeoutMs: 120_000, maxCaptureBytesTotal: 1_048_576, strictUtf8: true,
    ...(tools.signal === undefined ? {} : { signal: tools.signal }) });
  tools.signal?.throwIfAborted();
  assert.equal(result.signal, null, result.stderr);
  assert.equal(result.exitCode, 0, `${result.stdout}\n${result.stderr}`);
  return result.stdout;
}

async function selectedTools(signal: AbortSignal | undefined): Promise<Tools> {
  const require = createRequire(join(repositoryRoot, "package.json"));
  const compilerManifest = require.resolve("typescript/package.json");
  assert.equal((await metadata(compilerManifest))["version"], "7.0.2");
  const runnerManifest = resolve(dirname(fileURLToPath(import.meta.resolve("node-or-bun"))), "../package.json");
  assert.equal((await metadata(runnerManifest))["version"], "0.3.0");
  const pnpm = process.env.npm_execpath;
  assert.ok(pnpm, "Run this qualification through the owning pinned pnpm command");
  const environment: Record<string, string> = {};
  for (const [key, value] of Object.entries(process.env)) {
    // Each child is an independent program, not a worker of the outer Node test.
    if (value !== undefined && key !== "NODE_TEST_CONTEXT") {
      environment[key] = value;
    }
  }
  const tools = { executor: createProcessExecutor(createNodeProcessAdapter()),
    compiler: join(dirname(compilerManifest), "bin/tsc"), pnpm, environment, signal };
  const version = (await run(tools, [pnpm, "--version"], repositoryRoot)).trim();
  assert.equal(`pnpm@${version}`, (await metadata(join(repositoryRoot, "package.json")))["packageManager"]);
  return tools;
}

async function pack(tools: Tools, source: string, destination: string): Promise<Packed> {
  const configuration = await metadata(join(source, "tsconfig.json"));
  const options = record(configuration["compilerOptions"]);
  assert.equal(options["strict"], true);
  assert.equal(options["noEmitOnError"], true);
  assert.equal(options["paths"], undefined, "Installed declarations cannot use workspace aliases");
  assert.equal(configuration["extends"], undefined);
  assert.equal(configuration["references"], undefined);
  const entrySourceSha256 = digest(await readFile(join(source, "src/index.ts")));
  await run(tools, [tools.compiler, "--project", "tsconfig.json", "--pretty", "false"], source);
  const output = await run(tools, [tools.pnpm, "pack", "--json", "--pack-destination", destination], source);
  const marker = output.startsWith("{") ? 0 : output.lastIndexOf("\n{") + 1;
  const parsed: unknown = JSON.parse(output.slice(marker));
  const packed = record(parsed);
  const filename = packed["filename"];
  assert.ok(typeof filename === "string");
  const files = packed["files"];
  assert.ok(Array.isArray(files));
  const paths = files.map((file: unknown) => record(file)["path"]);
  assert.ok(paths.includes("dist/index.js") && paths.includes("dist/index.d.ts"));
  assert.equal(paths.some((path) => typeof path === "string" && path.startsWith("src/")), false);
  const archive = join(destination, basename(filename));
  const bytes = await readFile(archive);
  const manifest = await metadata(join(source, "package.json"));
  const name = manifest["name"];
  const version = manifest["version"];
  assert.ok(typeof name === "string" && typeof version === "string");
  return { name, version, archive, sha256: digest(bytes), bytes: bytes.byteLength, entrySourceSha256 };
}

async function installed(tools: Tools, root: string): Promise<string> {
  await run(tools, [tools.pnpm, "install", "--offline", "--ignore-scripts", "--lockfile-only"], root);
  const lock = await readFile(join(root, "pnpm-lock.yaml"), "utf8");
  await run(tools, [tools.pnpm, "install", "--offline", "--ignore-scripts", "--frozen-lockfile"], root);
  assert.equal(await readFile(join(root, "pnpm-lock.yaml"), "utf8"), lock);
  return digest(lock);
}

async function downloadQualifiedLmuArchive(tools: Tools, destination: string): Promise<QualifiedArchive> {
  const response = await fetch(qualifiedLmu.url, tools.signal === undefined ? {} : { signal: tools.signal });
  assert.equal(response.status, 200, "The exact released LMU archive must be reachable");
  const bytes = new Uint8Array(await response.arrayBuffer());
  assert.equal(bytes.byteLength, qualifiedLmu.bytes);
  assert.equal(digest(bytes), qualifiedLmu.sha256, "The released LMU archive must match the verified release bytes");
  assert.equal(`sha512-${createHash("sha512").update(bytes).digest("base64")}`, qualifiedLmu.integrity);
  const archive = join(destination, `${qualifiedLmu.name}-${qualifiedLmu.version}.tgz`);
  await writeFile(archive, bytes);
  return { name: qualifiedLmu.name, version: qualifiedLmu.version, archive,
    sha256: qualifiedLmu.sha256, bytes: bytes.byteLength };
}

async function stageContract(tools: Tools, producer: string, artifacts: string): Promise<Packed> {
  const canonical = await readFile(join(packageRoot, "src/features/sandbox-manifest/application/ports/manifest-summary.ts"));
  const derived = await readFile(join(packetRoot, "contract/src/index.ts"));
  assert.ok(derived.equals(canonical), "The TEST contract must be an exact derived copy of its application owner");
  await mkdir(join(producer, "src"), { recursive: true });
  await cp(join(packetRoot, "contract/package.json"), join(producer, "package.json"));
  await cp(join(packetRoot, "contract/tsconfig.json"), join(producer, "tsconfig.json"));
  await writeFile(join(producer, "src/index.ts"), derived);
  return pack(tools, producer, artifacts);
}

async function stageAuthor(tools: Tools, name: string, producer: string, contract: Packed, artifacts: string): Promise<Packed> {
  await mkdir(producer, { recursive: true });
  await cp(join(packetRoot, name, "src"), join(producer, "src"), { recursive: true });
  await cp(join(packetRoot, name, "tsconfig.json"), join(producer, "tsconfig.json"));
  const original = await readFile(join(packetRoot, name, "package.json"), "utf8");
  const parsed: unknown = JSON.parse(original);
  const manifest = record(parsed);
  assert.deepEqual(Object.keys(record(manifest["dependencies"])), [contractName]);
  assert.equal(record(manifest["dependencies"])[contractName], "workspace:*");
  assert.equal(contract.name, contractName);
  await writeFile(join(producer, "package.json"), JSON.stringify({ ...manifest,
    dependencies: { [contractName]: `file:${contract.archive}` } }));
  await installed(tools, producer);
  // Match pnpm's workspace:* packing rewrite without retaining a source link or temporary path.
  await writeFile(join(producer, "package.json"), JSON.stringify({ ...manifest,
    dependencies: { [contractName]: contract.version } }, null, 2) + "\n");
  return pack(tools, producer, artifacts);
}

/** Actual packed contract and independent author candidates; no product-authority claim. */
export async function qualifyManifestSummaryAuthors(signal?: AbortSignal) {
  const tools = await selectedTools(signal);
  const root = await mkdtemp(join(tmpdir(), "TEST-manifest-summary-authors-"));
  try {
    const producers = join(root, "producers");
    const artifacts = join(root, "artifacts");
    await mkdir(artifacts);
    const contract = await stageContract(tools, join(producers, "contract"), artifacts);
    const packages: Packed[] = [contract];
    for (const name of authors) {
      packages.push(await stageAuthor(tools, name, join(producers, name), contract, artifacts));
    }
    const conciseRoot = join(producers, "concise");
    await cp(join(packetRoot, "concise/tests"), join(conciseRoot, "tests"), { recursive: true });
    const authoredTests = await run(tools, ["--test", "--test-reporter=tap", "tests/concise.case.ts"], conciseRoot);
    for (const [key, count] of Object.entries({ tests: 4, pass: 4, fail: 0, cancelled: 0, skipped: 0, todo: 0 })) {
      assert.match(authoredTests, new RegExp(`^# ${key} ${count}$`, "mu"));
    }
    await rm(producers, { recursive: true });

    const lmuArchive = await downloadQualifiedLmuArchive(tools, artifacts);
    const dependencies: readonly (Packed | QualifiedArchive)[] = [...packages, lmuArchive];
    const consumer = join(root, "consumer");
    await mkdir(join(consumer, "src"), { recursive: true });
    await cp(join(packetRoot, "harness/installed-consumer.case.ts"), join(consumer, "src/index.ts"));
    await cp(join(packetRoot, "tsconfig-template.json"), join(consumer, "tsconfig.json"));
    await writeFile(join(consumer, "package.json"), JSON.stringify({
      name: "@orchestrator-c6b/manifest-summary-consumer", version: "0.0.0", private: true, type: "module",
      dependencies: Object.fromEntries(dependencies.map((item) => [item.name, `file:${item.archive}`])),
    }));
    await writeFile(join(consumer, "pnpm-workspace.yaml"),
      `packages: []\noverrides:\n  ${JSON.stringify(contractName)}: ${JSON.stringify(`file:${contract.archive}`)}\n`);
    const lockSha256 = await installed(tools, consumer);
    for (const item of dependencies) {
      assert.equal(digest(await readFile(item.archive)), item.sha256);
      const packagePath = await realpath(join(consumer, "node_modules", item.name));
      assert.ok(packagePath.startsWith(await realpath(consumer) + sep), "Installed package escaped its consumer");
      const installedManifest = await metadata(join(packagePath, "package.json"));
      assert.equal(installedManifest["name"], item.name);
      assert.equal(installedManifest["version"], item.version);
    }
    await writeFile(join(consumer, "src/lmu-typecheck.ts"), [
      'import { createUpdateRuntime } from "live-module-updates";',
      'import type { UpdateRuntimeOptions } from "live-module-updates";',
      'import type { ManifestSummaryInput } from "@orchestrator-c6b/manifest-summary-contract";',
      'export { createFormatter as createConciseFormatter } from "@orchestrator-c6b/manifest-summary-concise";',
      'export { createFormatter as createLinesFormatter } from "@orchestrator-c6b/manifest-summary-lines";',
      'export function createInstalledLmuRuntime(options: UpdateRuntimeOptions<[ManifestSummaryInput, AbortSignal], string>) {',
      '  return createUpdateRuntime(options);',
      "}",
      "",
    ].join("\n"));
    await run(tools, [tools.compiler, "--project", "tsconfig.json", "--pretty", "false"], consumer);
    const output = await run(tools, [join(consumer, "dist/index.js")], consumer);
    await run(tools, [tools.compiler, "--project", "tsconfig.json", "--pretty", "false"], join(repositoryRoot, "scripts/research/od043"));
    const prefix = "MANIFEST_SUMMARY_PACKED_RESULT ";
    const receipts = output.split(/\r?\n/u).filter((line) => line.startsWith(prefix));
    assert.equal(receipts.length, 1);
    const receiptLine = receipts[0];
    assert.ok(receiptLine !== undefined);
    const parsed: unknown = JSON.parse(receiptLine.slice(prefix.length));
    const receipt = record(parsed);
    const expected = authors.flatMap((name) => ["six-fields", "absent-role", "empty-role", "utf8-output-refusal",
      "original-cancellation", "private-export-refusal"].map((row) => `${name}:${row}`));
    assert.deepEqual(receipt["completed"], [...expected, "distinct-authored-results"]);
    assert.equal(receipt["productionAdmission"], false);
    let lmuJoin: unknown = { status: "not-run", reason: "TEST_POSTGRES_BIN is not configured" };
    if (process.env.RUN_CONTEXT_OBSERVATION_PG === "1") {
      assert.ok(process.env.TEST_POSTGRES_BIN, "Native C6b join requires the selected PostgreSQL fixture binaries");
      const lmuOutput = await run(tools,
        [join(repositoryRoot, "scripts/research/od043/store/manifest-summary-lmu-join.ts")],
        repositoryRoot,
        {
          TEST_OD043_CONSUMER_ROOT: consumer,
          TEST_OD043_CONCISE_SHA256: packages.find(item => item.name.endsWith("manifest-summary-concise"))?.sha256 ?? "",
          TEST_OD043_LINES_SHA256: packages.find(item => item.name.endsWith("manifest-summary-lines"))?.sha256 ?? "",
          TEST_OD043_CONTRACT_SHA256: contract.sha256,
        });
      const lmuPrefix = "OD043_LMU_JOIN_RESULT ";
      const lmuReceipts = lmuOutput.split(/\r?\n/u).filter(line => line.startsWith(lmuPrefix));
      assert.equal(lmuReceipts.length, 1, lmuOutput);
      const lmuReceiptLine = lmuReceipts[0];
      assert.ok(lmuReceiptLine !== undefined);
      lmuJoin = record(JSON.parse(lmuReceiptLine.slice(lmuPrefix.length)));
      assert.equal(record(lmuJoin)["productionAdmission"], false);
    }
    const evidence = { profile: "private-test", compiler: "7.0.2", processAdapter: "node-or-bun/node@0.3.0",
      artifacts: packages.map(({ name, version, sha256, bytes, entrySourceSha256 }) => ({ name, version, sha256, bytes, entrySourceSha256 })), lockSha256,
      contractSourceSha256: contract.entrySourceSha256,
      lmuArchive: { version: lmuArchive.version, sourceCommit: qualifiedLmu.sourceCommit, releaseRunId: qualifiedLmu.releaseRunId,
        sha256: lmuArchive.sha256, integrity: qualifiedLmu.integrity, bytes: lmuArchive.bytes },
      lmuJoin,
      authorFocusedTests: 4, producersRemovedBeforeConsumer: true,
      completed: receipt["completed"], productionAdmission: false };
    await rm(root, { recursive: true });
    return evidence;
  } catch (cause) {
    // A cleanup failure may retain a real child. Keep its input and original evidence.
    throw new Error(`Manifest summary qualification failed; retained inputs: ${root}`, { cause });
  }
}
