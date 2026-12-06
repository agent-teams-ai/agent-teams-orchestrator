import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, open, readFile, realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { caps } from "./limits.ts";
import { isRecord, readRecord, record, sha256, treeIdentity, writeRecord } from "./evidence.ts";

export const ownDirectory = dirname(fileURLToPath(import.meta.url));
export const packageRoot = resolve(ownDirectory, "../../..");
export const repositoryRoot = resolve(packageRoot, "../../..");
export const compiler = join(repositoryRoot, "node_modules/typescript/bin/tsc");
export type StageKind = "compiler" | "runtime" | "source";

async function exchange(type: "begin" | "end", stage: string, kind: StageKind): Promise<void> {
  const send = process.send?.bind(process);
  assert.ok(send, "A separate deadline owner must supervise this worker");
  await new Promise<void>((_resolve, reject) => {
    const cleanup = () => { process.off("message", receive); process.off("disconnect", disconnected); };
    const receive = (message: unknown) => {
      cleanup();
      if (!isRecord(message) || message["stage"] !== stage || message["type"] !== (type === "begin" ? "armed" : "ended")
        || type === "begin" && message["capMs"] !== caps[kind]) {reject(new Error("Invalid supervisor acknowledgement"));}
      else {_resolve();}
    };
    const disconnected = () => { cleanup(); reject(new Error("Deadline owner disconnected")); };
    process.once("message", receive); process.once("disconnect", disconnected);
    send({ type, stage, kind }, (error) => { if (error) { cleanup(); reject(error); } });
  });
}

export async function sourceStage<T>(name: string, action: () => Promise<T>): Promise<T> {
  await exchange("begin", name, "source");
  const result = await action();
  await exchange("end", name, "source");
  return result;
}

/** File-backed output survives a kill; only the parent owns a native child deadline. */
export async function invoke(input: {
  readonly directory: string;
  readonly subject: string;
  readonly name: string;
  readonly kind: "compiler" | "runtime";
  readonly arguments: readonly string[];
  readonly rejectingCode?: string;
}) {
  const stdoutPath = join(input.directory, `${input.name}.stdout.log`);
  const stderrPath = join(input.directory, `${input.name}.stderr.log`);
  const stdout = await open(stdoutPath, "wx");
  const stderr = await open(stderrPath, "wx");
  let result: ReturnType<typeof spawnSync>;
  let wallMs: number;
  try {
    await exchange("begin", input.name, input.kind);
    const started = performance.now();
    result = spawnSync(process.execPath, input.arguments, {
      cwd: input.subject, stdio: ["ignore", stdout.fd, stderr.fd],
      env: { ...process.env, NODE_PATH: "", NODE_OPTIONS: "", NODE_TEST_CONTEXT: undefined },
    });
    wallMs = performance.now() - started;
    await exchange("end", input.name, input.kind);
  } finally { await stdout.close(); await stderr.close(); }
  const output = await readFile(stdoutPath, "utf8");
  const errors = await readFile(stderrPath, "utf8");
  const observation = { stage: input.name, command: [process.execPath, ...input.arguments], cwd: input.subject,
    wallMs, exit: result.status, signal: result.signal, error: result.error?.message,
    expected: input.rejectingCode ?? "exit-zero", stdoutSha256: sha256(output), stderrSha256: sha256(errors),
    diagnostics: Object.fromEntries(output.split("\n").filter((line) => /^[\w ]+:\s*\S/u.test(line)).map((line) => {
      const colon = line.indexOf(":"); return [line.slice(0, colon).trim(), line.slice(colon + 1).trim()];
    })) };
  await writeRecord(join(input.directory, `${input.name}.json`), observation);
  assert.equal(result.error, undefined, `${input.name}: ${result.error?.message}`);
  assert.equal(result.signal, null, `${input.name}: ${result.signal}`);
  assert.notEqual(result.status, null, `${input.name}: native child did not return an exit status`);
  if (input.rejectingCode === undefined) {assert.equal(result.status, 0, `${input.name}:\n${output}${errors}`);}
  else {
    assert.notEqual(result.status, 0, `${input.name} unexpectedly compiled`);
    assert.ok(output.includes(input.rejectingCode), `${input.name}:\n${output}${errors}`);
  }
  return observation;
}

export async function prepareCompiler(root: string) {
  const manifest = await readRecord(join(repositoryRoot, "node_modules/typescript/package.json"));
  assert.equal(manifest["version"], "7.0.2");
  const base = await readRecord(join(root, "tsconfig.json"));
  const options = record(base["compilerOptions"]);
  assert.equal(options["strict"], true);
  assert.equal(options["rewriteRelativeImportExtensions"], true);
  await mkdir(join(root, "build-info"));
  await writeRecord(join(root, "tsconfig.growth.json"), {
    extends: "./tsconfig.json", compilerOptions: { noEmit: false, noEmitOnError: true,
      rootDir: ".", outDir: "out", declaration: true, incremental: true,
      tsBuildInfoFile: "build-info/current.tsbuildinfo" },
    include: ["src/**/*.ts", "tests/features/manifest/**/*.ts"],
  });
  return { version: manifest["version"], path: compiler, cliSha256: sha256(await readFile(compiler)),
    inheritedStrictOptions: options, configSha256: sha256(await readFile(join(root, "tsconfig.growth.json"))),
    arguments: [compiler, "-p", "tsconfig.growth.json", "--singleThreaded", "--extendedDiagnostics", "--pretty", "false"] };
}

export async function installedCohort(root: string) {
  const require = createRequire(join(root, "package.json"));
  const rows = [];
  const artifactBytes = await readFile(new URL("../sandbox-manifest/public-artifacts.json", import.meta.url));
  const memberBytes = await readFile(new URL("./selected-artifact-members.json", import.meta.url));
  const artifacts: unknown = JSON.parse(artifactBytes.toString("utf8"));
  const selectedMembers: unknown = JSON.parse(memberBytes.toString("utf8"));
  assert.ok(Array.isArray(artifacts));
  assert.ok(Array.isArray(selectedMembers));
  const memberRows = new Map<string, Record<string, unknown>>();
  for (const candidate of selectedMembers) {
    const row = record(candidate);
    const name = row["package"]; assert.ok(typeof name === "string");
    assert.equal(memberRows.has(name), false, `Duplicate archive-member evidence for ${name}`);
    memberRows.set(name, row);
  }
  assert.equal(memberRows.size, artifacts.length);
  const observedNames = new Set<string>();
  for (const candidate of artifacts) {
    const expected = record(candidate);
    const name = expected["package"]; assert.ok(typeof name === "string");
    assert.equal(observedNames.has(name), false, `Duplicate selected package ${name}`);
    observedNames.add(name);
    const selected = memberRows.get(name); assert.ok(selected);
    assert.equal(selected["archiveSha256"], expected["sha256"], name);
    const memberHashes = record(selected["selectedMembers"]);
    assert.deepEqual(Object.keys(memberHashes).toSorted(),
      ["package/dist/index.d.ts", "package/dist/index.js", "package/package.json"]);
    const entry = await realpath(require.resolve(name));
    let packageDirectory = dirname(entry);
    for (;;) {
      try {
        const manifest = await readRecord(join(packageDirectory, "package.json"));
        if (manifest["name"] === name) {
          assert.equal(manifest["version"], expected["version"]);
          for (const [member, expectedHash] of Object.entries(memberHashes)) {
            assert.ok(member.startsWith("package/") && !member.split("/").includes(".."));
            assert.equal(sha256(await readFile(join(packageDirectory, member.slice(8)))), expectedHash, member);
          }
          rows.push({ ...expected, selectedMembers: memberHashes, installedEntry: entry, installedPackage: packageDirectory,
            installedBytes: await treeIdentity(packageDirectory) });
          break;
        }
      } catch (error) {
        if (!isRecord(error) || error["code"] !== "ENOENT") {throw error;}
      }
      const next = dirname(packageDirectory);
      assert.notEqual(next, packageDirectory, `Package owner not found for ${name}`);
      packageDirectory = next;
    }
  }
  const core = await realpath(require.resolve("@get-modular/core"));
  const assemblyRequire = createRequire(require.resolve("@get-modular/assembly"));
  assert.equal(await realpath(assemblyRequire.resolve("@get-modular/core")), core);
  return { rows, coreAssemblyIdentityEqual: true, artifactReceiptSha256: sha256(artifactBytes),
    selectedMembersReceiptSha256: sha256(memberBytes),
    memberVerificationScope: "Archive-derived manifest and public root runtime/declaration bytes; full installed trees below are observations, not independent archive-closure verification.",
    lockSha256: sha256(await readFile(join(root, "pnpm-lock.yaml"))) };
}

export async function sourceToolCohort() {
  const require = createRequire(import.meta.url);
  const root = await readRecord(join(repositoryRoot, "package.json"));
  const selected = record(root["devDependencies"]);
  const rows = [];
  for (const name of ["@agent-teams/engineering-foundation", "@agent-teams/feature-module-standard"]) {
    const path = await realpath(require.resolve(`${name}/package.json`));
    const manifest = await readRecord(path);
    assert.equal(manifest["version"], selected[name]);
    rows.push({ name, version: manifest["version"], path, packageBytes: await treeIdentity(dirname(path)) });
  }
  const foundation = await realpath(require.resolve("@agent-teams/engineering-foundation/package.json"));
  const fms = require.resolve("@agent-teams/feature-module-standard/package.json");
  assert.equal(await realpath(createRequire(fms).resolve("@agent-teams/engineering-foundation/package.json")), foundation);
  const parser = await readRecord(createRequire(foundation).resolve("typescript/package.json"));
  assert.equal(parser["version"], "7.0.2");
  return { rows, fmsFoundationIdentityEqual: true, embeddedParserVersion: parser["version"] };
}
