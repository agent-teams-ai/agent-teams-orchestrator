import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { isAbsolute, join } from "node:path";
import { packManifest, materializeManifestConsumer, installManifestConsumer } from "../installed/installed-manifest-consumer.ts";
import { generateNestedSource } from "./generate.ts";
import { generateProbes } from "./generate-probes.ts";
import { qualifySource, qualifySourceControls } from "./source.ts";
import { compilerControls, leafEdit, replaceSource, restoreSource, sharedContractEdit, wrongProviderEdit } from "./patches.ts";
import { invoke, installedCohort, ownDirectory, prepareCompiler, repositoryRoot, sourceStage, sourceToolCohort } from "./native.ts";
import { readRecord, sha256, treeIdentity, writeRecord } from "./evidence.ts";

const size = Number(process.argv[2]);
const directoryArgument = process.argv[3];
assert.ok([8, 100, 500, 1000].includes(size));
assert.ok(directoryArgument !== undefined && isAbsolute(directoryArgument));
const directory = directoryArgument;
assert.ok(process.send, "The worker requires its external deadline owner");
const subject = join(directory, "subject");
const stages: unknown[] = [];
const report: Record<string, unknown> = { status: "running", size, stages,
  scope: "Orchestrator-shaped nested private TEST descriptor workload; production pins and admission unchanged",
  rss: "not-collected; compiler diagnostics are not process RSS",
  cache: "fresh own emitted output/build info; native tool/store caches are not claimed cold",
  node: process.version, platform: process.platform, arch: process.arch };
const save = () => writeRecord(join(directory, "report.json"), report);

async function run(): Promise<void> {
  await save();
  const sourceHead = spawnSync("git", ["rev-parse", "HEAD"], { cwd: repositoryRoot, encoding: "utf8", timeout: 10_000 });
  const sourceDiff = spawnSync("git", ["status", "--porcelain"], { cwd: repositoryRoot, encoding: "utf8", timeout: 10_000 });
  assert.equal(sourceHead.status, 0); assert.equal(sourceDiff.status, 0);
  report["source"] = { head: sourceHead.stdout.trim(), workingStatus: sourceDiff.stdout,
    maintainedFixture: await treeIdentity(ownDirectory),
    nativeHelperSha256: sha256(await readFile(new URL("../installed/installed-manifest-consumer.ts", import.meta.url))),
    sourceCheckerSha256: sha256(await readFile(join(repositoryRoot, "scripts/architecture/check-nested-growth-source.ts"))),
    rootLockSha256: sha256(await readFile(join(repositoryRoot, "pnpm-lock.yaml"))) };
  report["sourceTools"] = await sourceToolCohort();
  await mkdir(join(directory, "artifacts"));
  const artifact = await packManifest(join(directory, "artifacts"));
  await materializeManifestConsumer(subject, artifact);
  await installManifestConsumer(subject);
  report["manifestArtifactSha256"] = sha256(await readFile(artifact));
  report["installed"] = await installedCohort(subject);
  await generateNestedSource(subject, size);
  await generateProbes(subject, size);
  const initial = await treeIdentity(join(subject, "src"));
  report["initialSource"] = initial;
  report["generatedTests"] = await treeIdentity(join(subject, "tests/features/manifest"));
  await save();
  report["sourceEnforcement"] = await sourceStage("nested-source", () => size === 8
    ? qualifySourceControls(subject) : qualifySource(subject, size));
  await save();
  const compiler = await prepareCompiler(subject);
  report["compiler"] = compiler;
  async function compile(name: string, rejectingCode?: string) {
    const observation = await invoke({ directory, subject, name, kind: "compiler", arguments: compiler.arguments,
      ...(rejectingCode === undefined ? {} : { rejectingCode }) });
    const source = await treeIdentity(join(subject, "src"));
    const output = rejectingCode === undefined ? await treeIdentity(join(subject, "out")) : undefined;
    const row = { ...observation, source, output,
      buildInfoSha256: sha256(await readFile(join(subject, "build-info/current.tsbuildinfo"))) };
    stages.push(row); await save(); return row;
  }
  async function runtime(variant: string) {
    const observation = await invoke({ directory, subject, name: `runtime-${variant}`, kind: "runtime",
      arguments: [join(subject, "out/tests/features/manifest/runtime.js"), variant] });
    const observed = await readRecord(join(subject, `runtime-${variant}.json`));
    stages.push({ ...observation, observed }); await save(); return observed;
  }
  const cold = await compile("cold");
  report["runtime"] = await runtime("baseline");
  if (size === 8) {
    const controls = [];
    for (const control of compilerControls) {
      const patch = await replaceSource(subject, control.path, control.before, control.after);
      try {
        const observation = await compile(control.name, control.expected);
        controls.push({ name: control.name, patch, observation });
      } finally { await restoreSource(subject, [patch]); }
    }
    report["compilerControls"] = controls;
    const patches = await wrongProviderEdit(subject);
    try {
      await compile("wrong-provider");
      report["wrongProvider"] = { patches, observed: await runtime("wrong-provider") };
    } finally { await restoreSource(subject, patches); }
  } else {
    const unchanged = await compile("unchanged-incremental");
    assert.deepEqual(unchanged.source, cold.source); assert.deepEqual(unchanged.output, cold.output);
    const leaf = await leafEdit(subject, size);
    try {
      await compile("leaf-edit");
      report["leafEdit"] = { patches: leaf, observed: await runtime("leaf") };
    } finally { await restoreSource(subject, leaf); }
    const rewarm = await compile("baseline-rewarm");
    assert.deepEqual(rewarm.output, cold.output);
    const shared = await sharedContractEdit(subject);
    try {
      await compile("shared-contract-edit");
      report["sharedContractEdit"] = { patches: shared, observed: await runtime("shared-contract") };
    } finally { await restoreSource(subject, shared); }
  }
  assert.deepEqual(await treeIdentity(join(subject, "src")), initial);
  report["restoredSource"] = true;
  report["finalEmittedVariant"] = size === 8 ? "wrong-provider" : "shared-contract";
  report["finalOutput"] = await treeIdentity(join(subject, "out"));
  report["status"] = "passed";
  await save();
}

try { await run(); }
catch (error) {
  report["status"] = "failed";
  report["failure"] = { name: error instanceof Error ? error.name : "UnknownFailure",
    message: error instanceof Error ? error.message : String(error) };
  await save(); console.error(error); process.exitCode = 1;
} finally { process.disconnect?.(); }
