import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, readdir, realpath, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, resolve, relative } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { promisify } from "node:util";
import type { ManagedSuccessorProfile } from "@agent-teams/docs-protocol-agent-teams";

type PublicApi = typeof import("@agent-teams/docs-protocol-agent-teams");
type Qualification = typeof import("@agent-teams/docs-protocol-agent-teams/qualification");
// Exact published implementation, limited to this external disposable fixture.
type Generation = typeof import("./node_modules/@agent-teams/docs-protocol-agent-teams/dist/consumer-integration/adapters/managed-generation-projectors.js");
type Manifest = typeof import("./node_modules/@agent-teams/docs-protocol-agent-teams/dist/consumer-integration/adapters/pnpm-manifest-adapter-v2.js");
type Workspace = typeof import("./node_modules/@agent-teams/docs-protocol-agent-teams/dist/consumer-integration/adapters/consumer-upgrade-projector-support.js");
type Row = Record<string, unknown>;
type Census = Record<string, { sha256: string; mode: number }>;
const execute = promisify(execFile);
const SOURCE = "1d6a1de8e8ce8767e306077fbf509654177d1eca";
const SOURCE_TREE = "17d79051b5a9aa22d165b716a012f10de0a952da";
const B = "17445989afc7f4a9908916a9a2416802311bc8f1";
const B_TREE = "35df2f0108feddcbea8e68dbacba657578626d5e";
const COHORT = "docs-2026-11-29-orchestrator-v5";
const RECORD = "sha256:c60691e6290f3c381625f6e21e0ad7b6e7250c381f57817067b6c3057381f7fe";
const EVENT = "sha256:df84273d4017f164fca329a480564ee5744a05d6d2c2963a3965e4bcc434ab04";
const CLOSURE = "sha256:9f6614c8e0402b400053af5cb46c422ff237962994b6bcadc58021367d2a806a";
const PROFILE = "architecture/foundation/docs-consumer-integration.json";
const QUALITY = "architecture/foundation/required-quality-tests.json";
const repository = { provider: "github", id: "1310245598", nameWithOwner: "agent-teams-ai/agent-teams-orchestrator" } as const;
const scope = {
  kind: "PROSPECTIVE_PUBLISHED_IMPLEMENTATION_HOST_FIXTURE",
  currentAuthoritySelected: false, preparationOrAdoptionAuthorized: false,
  receiptsAbsent: true, currentQ: null, preparationP: null, completion: null,
  authoritySuccessorPending: true, successorCohort: null, successorWorkflowM: null,
  source: SOURCE, sourceTree: SOURCE_TREE, candidateB: B, candidateTree: B_TREE,
  cohortId: COHORT, recordDigest: RECORD, qualificationEventDigest: EVENT,
  expectedRuntimeClosure: CLOSURE,
} as const;
const hashes: Readonly<Record<string, string>> = {
  "host-source-only.patch": "86962370826ea6a584d8ebf7abf370bdffec1b4dba742a828f20ba48a15f6f05",
  "host-native-follow-up.patch": "49ae34da9d0adb6b42b79addbefadcf4fd953f5e8c738be6f1b0d2e4c1281384",
  "selected-lock.yaml": "e942abda2157ae20bff1b64a14e8a8779f964a69c97441e6679594c229772e63",
  "pr111-package.json": "8b91be1768d86f3cb2d2481353679fd68389fa189a4105580dcb6f184129f32c",
  "pr111-workspace.yaml": "35701c169c939801991b7de795ced29d0b0cefa29fe7960df9e9b2cf169741f6",
  "published-runtime-census.json": "bed15763d69a54276b4fc5ac7a684b025c3c32170eac9a0bbc860489f1e36595",
};
const hash = (bytes: Uint8Array | string): string => createHash("sha256").update(bytes).digest("hex");
const row = (value: unknown): Row => { assert(value !== null && typeof value === "object" && !Array.isArray(value)); return value as Row; };
const array = (value: unknown): unknown[] => { assert(Array.isArray(value)); return value; };
const string = (value: unknown): string => { assert(typeof value === "string" && value.length > 0); return value; };
const json = async (path: string): Promise<unknown> => JSON.parse(await readFile(path, "utf8"));
const writeJson = async (path: string, value: unknown): Promise<void> => {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`, { flag: "wx" });
};
async function git(root: string, ...args: string[]): Promise<string> {
  return (await execute("git", ["-c", "core.hooksPath=/dev/null", "-C", root, ...args], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 })).stdout;
}
async function assertCheckout(root: string, revision: string, tree: string): Promise<void> {
  assert.equal((await git(root, "rev-parse", "HEAD")).trim(), revision);
  assert.equal((await git(root, "rev-parse", "HEAD^{tree}")).trim(), tree);
  assert.equal(await git(root, "diff", "HEAD", "--"), "", "Input checkout must remain unchanged");
}
async function census(root: string): Promise<Census> {
  const files = (await git(root, "ls-files", "-z")).split("\0").filter(Boolean).sort();
  const result: Census = {};
  for (const file of files) {
    assert(!file.startsWith("/") && file.split("/").every((part) => part !== ".."));
    const metadata = await lstat(join(root, file));
    assert(metadata.isFile() && metadata.nlink === 1, `Expected independent regular file: ${file}`);
    result[file] = { sha256: hash(await readFile(join(root, file))), mode: metadata.mode & 0o777 };
  }
  return result;
}
async function authenticatedInputs(inputs: string): Promise<void> {
  for (const [name, expected] of Object.entries(hashes)) assert.equal(hash(await readFile(join(inputs, name))), expected, name);
}
async function regularPackageFiles(root: string, prefix = ""): Promise<string[]> {
  const files: string[] = [];
  for (const entry of await readdir(join(root, prefix), { withFileTypes: true })) {
    assert(!entry.isSymbolicLink(), "Authenticated archive cannot contain symbolic links");
    const name = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) files.push(...await regularPackageFiles(root, name));
    else { assert(entry.isFile(), name); files.push(name); }
  }
  return files.sort();
}
async function published(publishedModules: string, inputs: string) {
  const adapter = await realpath(join(publishedModules, "@agent-teams/docs-protocol-agent-teams"));
  const require = createRequire(join(adapter, "package.json"));
  const roots = [adapter, dirname(require.resolve("@agent-teams/repository-mutation/package.json"))];
  const packages = array(await json(join(inputs, "published-runtime-census.json")));
  assert.equal(packages.length, 2);
  for (const [index, raw] of packages.entries()) {
    const entry = row(raw), root = roots[index];
    assert(root !== undefined);
    const manifest = row(await json(join(root, "package.json")));
    assert.equal(manifest["name"], entry["name"]);
    assert.equal(manifest["version"], index === 0 ? "0.9.0" : "0.5.2");
    const files = array(entry["files"]);
    assert.equal(files.length, index === 0 ? 582 : 353);
    assert.deepEqual(await regularPackageFiles(root), files.map((file) => string(row(file)["path"])).sort());
    for (const rawFile of files) {
      const file = row(rawFile), name = string(file["path"]);
      assert(!name.startsWith("/") && name.split("/").every((part) => part !== ".."));
      const bytes: Buffer = await readFile(join(root, name));
      assert.equal(bytes.length, file["bytes"], name);
      assert.equal(hash(bytes), file["sha256"], name);
    }
  }
  // Verify parser-owner metadata before importing the complete public controller.
  const docs = dirname(require.resolve("@agent-teams/docs-protocol/package.json"));
  assert.equal(row(await json(join(docs, "package.json")))["version"], "0.7.0");
  for (const owner of [adapter, docs]) {
    const ownerRequire = createRequire(join(owner, "package.json"));
    assert.equal(row(await json(ownerRequire.resolve("typescript/package.json")))["version"], "7.0.2");
  }
  const api: PublicApi = await import(pathToFileURL(join(adapter, "dist/index.js")).href);
  const qualification: Qualification = await import(pathToFileURL(join(adapter, "dist/qualification/index.js")).href);
  const internal = join(adapter, "dist/consumer-integration/adapters");
  const generation: Generation = await import(pathToFileURL(join(internal, "managed-generation-projectors.js")).href);
  const manifest: Manifest = await import(pathToFileURL(join(internal, "pnpm-manifest-adapter-v2.js")).href);
  const workspace: Workspace = await import(pathToFileURL(join(internal, "consumer-upgrade-projector-support.js")).href);
  return { api, qualification, generation, manifest, workspace };
}
async function candidate(central: string, runtime: Awaited<ReturnType<typeof published>>) {
  await assertCheckout(central, B, B_TREE);
  const registry = await readFile(join(central, "governance/docs-qualified-cohorts.json"));
  assert.equal(hash(registry), "e5b248cec70b2628ed872f75ef14f20a15faa83775b0a56bd6b046adc31afae2");
  const authority = runtime.qualification.projectDocsProtocolQualificationCohortV3Authority({
    cohortId: COHORT, registry: row(JSON.parse(registry.toString("utf8"))), repository, revision: B,
  });
  assert.equal(authority.cohort.recordDigest, RECORD);
  assert.equal(authority.cohort.qualificationEventDigest, EVENT);
  assert.equal(authority.cohort.runtime.runtimeClosure.digest, CLOSURE);
  const { lifecycleState, canaryRepositoryIds, ...cohort } = authority.cohort;
  assert.equal(lifecycleState, "QUALIFIED");
  assert(Array.isArray(canaryRepositoryIds));
  return cohort;
}
async function quality(root: string): Promise<void> {
  const required = row(await json(join(root, QUALITY)));
  assert.equal(array(required["required"]).length, 18);
  assert.deepEqual(required["exceptions"], []);
}
async function installed(root: string): Promise<void> {
  const require = createRequire(join(root, "package.json"));
  const owners: Readonly<Record<string, string>> = {
    "@agent-teams/engineering-foundation": "4.2.0", "stack-toolchain": "0.3.1",
    "@agent-teams/docs-protocol": "0.7.0", "@agent-teams/docs-protocol-agent-teams": "0.9.0",
    "@agent-teams/feature-module-standard": "0.4.3",
  };
  assert.equal(row(await json(require.resolve("typescript/package.json")))["version"], "7.0.2");
  for (const [name, version] of Object.entries(owners)) {
    const manifestPath = require.resolve(`${name}/package.json`);
    const manifest = row(await json(manifestPath));
    assert.equal(manifest["version"], version, name);
    const ownerRequire = createRequire(manifestPath);
    assert.equal(row(await json(ownerRequire.resolve("typescript/package.json")))["version"], "7.0.2", `${name}: actual compiler owner`);
    if (name === "@agent-teams/engineering-foundation") {
      assert(!Object.hasOwn(row(manifest["dependencies"]), "@microsoft/api-extractor"));
      assert.throws(() => ownerRequire.resolve("@microsoft/api-extractor/package.json"), { code: "MODULE_NOT_FOUND" });
    }
  }
  const store = join(root, "node_modules/.pnpm");
  const entries = await readdir(store, { withFileTypes: true });
  const compilers = entries.filter((entry) => entry.isDirectory() && entry.name.startsWith("typescript@"));
  assert.deepEqual(compilers.map((entry) => entry.name).sort(), ["typescript@7.0.2"], "Installed pnpm graph must contain only the selected compiler");
  for (const entry of entries.filter((item) => item.isDirectory() && item.name.startsWith("@typescript-eslint+typescript-estree@"))) {
    const parserRequire = createRequire(join(store, entry.name, "node_modules/@typescript-eslint/typescript-estree/package.json"));
    assert.equal(row(await json(parserRequire.resolve("typescript/package.json")))["version"], "7.0.2", "Actual embedded TypeScript parser owner");
  }
}
const args = new Map<string, string>();
const command = process.argv[2];
assert(command === "build" || command === "verify", "Expected build or verify");
for (let i = 3; i < process.argv.length; i += 2) {
  const key = process.argv[i], value = process.argv[i + 1];
  assert(key !== undefined && key.startsWith("--") && value !== undefined && !args.has(key), "Expected unique named path arguments");
  args.set(key, value);
}
const argument = (key: string): string => resolve(string(args.get(key)));
const inputs = args.has("--inputs") ? argument("--inputs") : join(dirname(fileURLToPath(import.meta.url)), "inputs");
await authenticatedInputs(inputs);
if (command === "verify" && args.get("--phase") === "installed") await installed(argument("--fixture"));
const runtime = await published(argument("--published"), inputs);
const cohort = await candidate(argument("--central"), runtime);

if (command === "build") {
  assert.equal(process.versions.node, cohort.runtime.qualificationRuntime.nodeVersion);
  const source = argument("--source"), output = argument("--output");
  assert(relative(source, output).startsWith(".."), "Fixture must be outside the immutable source checkout");
  await assert.rejects(lstat(output), { code: "ENOENT" });
  await assertCheckout(source, SOURCE, SOURCE_TREE);
  await execute("git", ["-c", "core.hooksPath=/dev/null", "clone", "--no-local", "--no-checkout", source, output]);
  await git(output, "checkout", "--detach", SOURCE);
  for (const patch of ["host-source-only.patch", "host-native-follow-up.patch"]) {
    await git(output, "apply", "--check", join(inputs, patch));
    await git(output, "apply", join(inputs, patch));
  }
  const original = await readFile(join(output, PROFILE));
  assert.equal(hash(original), "d9c9c92cae27d4e542e200fc34b850d8c7c3a59ffe7751e1d1be8cdba2cfc722");
  const projectedProfile = await runtime.generation.projectManagedGenerationProfile({ bytes: original, cohort });
  // The owning projector validates the complete schema before returning these bytes.
  const desired = JSON.parse(Buffer.from(projectedProfile).toString("utf8")) as ManagedSuccessorProfile;
  const manifest = runtime.generation.projectManagedGenerationRuntime(runtime.manifest.projectPnpmManifestCohortPinsV2({
    bytes: await readFile(join(inputs, "pr111-package.json")), cohort,
  }), cohort.runtime.node, true);
  const workspace = runtime.workspace.projectPnpmWorkspaceCohortExclusionsV2({ bytes: await readFile(join(inputs, "pr111-workspace.yaml")), cohort });
  const assets = runtime.api.describeCanonicalConsumerAssets(cohort);
  assert.equal(`sha256:${hash(await readFile(join(output, desired.skillPath)))}`, assets.skillDigest);
  const state = runtime.api.canonicalManagedState(desired, {
    ...assets, agentsRouteDigest: `sha256:${hash(runtime.api.canonicalManagedRoute(desired.skillPath))}`,
    docsScriptsDigest: runtime.api.canonicalDocsScriptsDigest(desired.profilePath),
  });
  for (const [path, bytes] of new Map<string, Uint8Array | string>([
    [PROFILE, projectedProfile], ["package.json", manifest], ["pnpm-workspace.yaml", workspace],
    ["pnpm-lock.yaml", await readFile(join(inputs, "selected-lock.yaml"))],
    [".node-version", `${cohort.runtime.qualificationRuntime.nodeVersion}\n`],
    [desired.callerWorkflowPath, runtime.api.canonicalCallerWorkflow(cohort)], [desired.managedStatePath, state],
  ])) await writeFile(join(output, path), bytes);
  await quality(output);
  await git(output, "add", "--all");
  await writeJson(`${output}.json`, { ...scope, files: await census(output), stagedTree: (await git(output, "write-tree")).trim() });
  await assertCheckout(source, SOURCE, SOURCE_TREE);
  console.log(JSON.stringify({ ...scope, fixture: output }));
} else {
  const fixture = argument("--fixture"), phase = args.get("--phase");
  assert(phase === "resolved" || phase === "installed");
  const marker = row(await json(`${fixture}.json`));
  for (const [name, value] of Object.entries(scope)) assert.deepEqual(marker[name], value);
  const before = row(marker["files"]), after = await census(fixture);
  assert.deepEqual(Object.keys(after), Object.keys(before));
  for (const [file, value] of Object.entries(after)) if (file !== "pnpm-lock.yaml") assert.deepEqual(value, before[file], `Non-lock bytes or mode changed: ${file}`);
  assert.equal((await git(fixture, "write-tree")).trim(), marker["stagedTree"], "Disposable staged source tree changed");
  assert.equal(await git(fixture, "ls-files", "--others", "--exclude-standard"), "", "Unexpected untracked source files");
  await quality(fixture);
  const desired = await json(join(fixture, PROFILE)) as ManagedSuccessorProfile;
  assert.deepEqual(desired.cohort, cohort);
  const lock = await readFile(join(fixture, "pnpm-lock.yaml"));
  const observation = runtime.qualification.observeDocsProtocolQualificationV3Lockfile({ profile: desired, lockfileBytes: lock });
  assert.equal(observation.runtimeClosureDigest, CLOSURE);
  let check: unknown;
  if (process.versions.node === cohort.runtime.qualificationRuntime.nodeVersion) {
    const selectedRuntimeCheck = await runtime.api.checkConsumerIntegration({ consumerRoot: fixture });
    assert.equal(selectedRuntimeCheck.outcome, "current", JSON.stringify(selectedRuntimeCheck));
    assert.equal(selectedRuntimeCheck.receipt, undefined);
    check = selectedRuntimeCheck;
  } else {
    assert.equal(phase, "installed");
    assert.equal(process.versions.node, "24.22.3", "Only the explicit Host compatibility runtime is admitted");
    const resolvedBytes = await readFile(`${fixture}.resolved.json`);
    const previous = row(JSON.parse(resolvedBytes.toString("utf8")));
    for (const [name, value] of Object.entries(scope)) assert.deepEqual(previous[name], value);
    assert.equal(previous["node"], `v${cohort.runtime.qualificationRuntime.nodeVersion}`);
    assert.equal(previous["lockSha256"], hash(lock));
    assert.equal(row(previous["consumerFileCheck"])["outcome"], "current");
    check = {
      outcome: "not-run-runtime-not-selected", selectedNode: cohort.runtime.qualificationRuntime.nodeVersion,
      actualNode: process.versions.node, exactSelectedRuntimeEvidenceSha256: hash(resolvedBytes),
    };
  }
  const report = { ...scope, phase, node: process.version, lockSha256: hash(lock), runtimeClosureDigest: observation.runtimeClosureDigest, consumerFileCheck: check, trackedFilesPreserved: Object.keys(after).length, mandatoryQualityIdentities: 18 };
  if (phase === "resolved") await writeJson(`${fixture}.resolved.json`, report);
  else assert.equal(row(await json(`${fixture}.resolved.json`))["lockSha256"], hash(lock), "Frozen install changed resolved lock");
  await writeJson(argument("--evidence"), report);
  console.log(JSON.stringify({ phase, outcome: "PROSPECTIVE_FIXTURE_VERIFIED", lockSha256: hash(lock), currentAuthoritySelected: false }));
}
