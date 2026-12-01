import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import * as fs from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { acceptedAuthority, assertBinding, row } from "./preflight.ts";
import {
  candidateRevision,
  image,
  json,
  lifecycle,
  managedPaths,
  metadata,
  pathName,
  preservedManagedPaths,
  reconcilePackage,
  reconcileWorkspace,
  retarget,
  rows,
  sha256,
  sourceRevision,
  text,
  type Row,
} from "./host-contract.ts";

const preparation = fileURLToPath(new URL("./", import.meta.url));
const inputs = join(preparation, "inputs");
const git = (root: string, ...args: string[]): string =>
  execFileSync("git", ["-C", root, ...args], {
    encoding: "utf8",
    maxBuffer: 8 * 1024 * 1024,
  }).trim();
async function regular(path: string): Promise<{ bytes: Buffer; mode: string }> {
  const info = await fs.lstat(path);
  assert(info.isFile() && info.nlink === 1 && info.size <= 32 * 1024 * 1024, path);
  assert.equal(await fs.realpath(path), path);
  const mode = "100" + (info.mode & 0o777).toString(8);
  assert(["100600", "100644", "100755"].includes(mode), path);
  const bytes = await fs.readFile(path),
    after = await fs.lstat(path);
  assert.deepEqual(
    [after.dev, after.ino, after.size, after.mtimeMs, after.ctimeMs],
    [info.dev, info.ino, info.size, info.mtimeMs, info.ctimeMs],
  );
  return { bytes, mode };
}
async function readJson(path: string): Promise<Row> {
  return json((await regular(path)).bytes);
}
async function writeJson(path: string, value: unknown): Promise<void> {
  await fs.writeFile(path, JSON.stringify(value, null, 2) + "\n", { flag: "wx", mode: 0o644 });
}
async function identity(root: string): Promise<Row> {
  assert.equal(await fs.realpath(root), root);
  const info = await fs.lstat(root, { bigint: true });
  assert(info.isDirectory());
  return {
    root,
    device: String(info.dev),
    inode: String(info.ino),
    birthtimeNs: String(info.birthtimeNs),
  };
}
async function treeFiles(root: string, prefix = ""): Promise<Row[]> {
  const result: Row[] = [];
  for (const entry of await fs.readdir(join(root, prefix), { withFileTypes: true })) {
    const path = prefix ? prefix + "/" + entry.name : entry.name;
    if (!prefix && path === "host") {
      continue;
    }
    assert(!entry.isSymbolicLink());
    if (entry.isDirectory()) {
      result.push(...(await treeFiles(root, path)));
    } else {
      const file = await regular(join(root, path));
      result.push({ path, ...metadata(file.bytes, file.mode) });
    }
  }
  return result.toSorted(comparePath);
}
function comparePath(a: Row, b: Row): number {
  return text(a["path"]) < text(b["path"]) ? -1 : text(a["path"]) > text(b["path"]) ? 1 : 0;
}
async function trackedFiles(root: string): Promise<Row[]> {
  assert.equal(git(root, "ls-files", "--others", "--exclude-standard"), "");
  const paths = git(root, "ls-files", "-z").split("\0").filter(Boolean).toSorted();
  const result: Row[] = [];
  for (const path of paths) {
    pathName(path);
    const file = await regular(join(root, path));
    assert(["100644", "100755"].includes(file.mode));
    result.push({ path, ...metadata(file.bytes, file.mode) });
  }
  return result;
}
async function assertInputs(binding: Row): Promise<void> {
  for (const [name, expected] of Object.entries(row(binding["inputs"]))) {
    assert.match(name, /^[a-z0-9-]+\.(json|yaml)$/u);
    const file = await regular(join(inputs, name)),
      actual = metadata(file.bytes, file.mode);
    delete actual["mode"];
    assert.deepEqual(actual, expected, name);
  }
}
async function loadContext() {
  assert.equal(process.env["GITHUB_ACTIONS"], "true");
  assert.equal(process.env["GITHUB_REPOSITORY"], "agent-teams-ai/agent-teams-orchestrator");
  assert.equal(process.env["GITHUB_REPOSITORY_ID"], "1310245598");
  assert.notEqual(process.getuid?.(), 0);
  const run = {
    repository: process.env["GITHUB_REPOSITORY"],
    runId: text(process.env["GITHUB_RUN_ID"]),
    runAttempt: text(process.env["GITHUB_RUN_ATTEMPT"]),
  };
  const root = text(process.env["E2E_CONSUMER"]),
    candidate = text(process.env["E2E_CANDIDATE"]);
  assert.equal(root, text(process.env["GITHUB_WORKSPACE"]) + "/consumer");
  assert.equal(candidate, text(process.env["GITHUB_WORKSPACE"]) + "/candidate");
  const evidence = text(process.env["E2E_EVIDENCE"]);
  assert.equal(
    evidence,
    `${text(process.env["RUNNER_TEMP"])}/orch-v6-managed-${run.runId}-${run.runAttempt}/evidence`,
  );
  assert.equal(await fs.realpath(evidence), evidence);
  const bindingBytes = (await regular(join(preparation, "binding.json"))).bytes;
  assert.deepEqual((await regular(join(evidence, "binding.json"))).bytes, bindingBytes);
  const binding = assertBinding(json(bindingBytes));
  acceptedAuthority(binding);
  await assertInputs(binding);
  const physical = await identity(root),
    summary = await readJson(join(evidence, "summary.json"));
  lifecycle(summary, binding, run, physical);
  assert.equal(row(summary["harness"])["revision"], text(process.env["GITHUB_SHA"]));
  assert.equal(
    row(summary["harness"])["workflowRevision"],
    text(process.env["GITHUB_WORKFLOW_SHA"]),
  );
  assert.equal(row(summary["harness"])["workflowRef"], text(process.env["GITHUB_WORKFLOW_REF"]));
  assert.equal(
    git(join(text(process.env["GITHUB_WORKSPACE"]), "harness"), "rev-parse", "HEAD"),
    text(process.env["GITHUB_SHA"]),
  );
  assert.equal(summary["harnessInputBindingSha256"], "sha256:" + sha256(bindingBytes));
  assert.equal(git(root, "rev-parse", "HEAD"), sourceRevision);
  assert.equal(git(root, "rev-parse", "HEAD^{tree}"), row(binding["consumer"])["sourceTree"]);
  assert.equal(git(candidate, "rev-parse", "HEAD"), candidateRevision);
  assert.equal(git(candidate, "rev-parse", "HEAD^{tree}"), row(binding["candidate"])["headTree"]);
  assert.equal(git(candidate, "status", "--porcelain=v1", "--untracked-files=all"), "");
  const completion = await regular(join(evidence, "proofs/C/completion.json"));
  const c = row(row(summary["phases"])["C"]),
    finalize = row(c["finalize"]);
  assert.equal("sha256:" + sha256(completion.bytes), row(finalize["restoration"])["digest"]);
  assert.equal(json(completion.bytes)["preparationDigest"], c["preparationDigest"]);
  assert.deepEqual(json(completion.bytes)["receipt"], finalize["receipt"]);
  return {
    root,
    candidate,
    evidence,
    host: join(evidence, "host"),
    binding,
    summary,
    physical,
    run,
  };
}
type Context = Awaited<ReturnType<typeof loadContext>>;
async function quality(context: Context): Promise<void> {
  const expected = row(row(context.binding["candidate"])["files"]);
  for (const path of [
    "architecture/foundation/required-quality-tests.json",
    "docs/open-decisions/OD-012-identity-authorization-tenant-isolation.md",
    "docs/open-decisions/OD-043-extension-lifecycle-catalog-and-hot-update.md",
  ]) {
    const file = await regular(join(context.root, path));
    assert.equal(sha256(file.bytes), row(expected[path])["sha256"]);
  }
  const contract = await readJson(
    join(context.root, "architecture/foundation/required-quality-tests.json"),
  );
  assert.equal(rows(contract["required"]).length, 22);
  assert.deepEqual(contract["exceptions"], []);
}
async function postC(context: Context): Promise<void> {
  const assets = rows(context.summary["assets"]);
  assert.deepEqual(assets.map((item) => text(item["path"])).toSorted(), [...managedPaths]);
  for (const asset of assets) {
    const path = pathName(asset["path"]),
      file = await regular(join(context.root, path));
    assert.equal("sha256:" + sha256(file.bytes), asset["sha256"]);
    assert.equal(file.bytes.length, asset["bytes"]);
    assert.equal(file.mode, asset["mode"]);
    assert.deepEqual(
      file.bytes,
      (await regular(join(context.evidence, "managed-assets", path))).bytes,
    );
  }
  const sourceBytes = (await regular(join(context.evidence, "source-inventory.json"))).bytes;
  const original: unknown = JSON.parse(sourceBytes.toString("utf8"));
  const expected = new Map(rows(original).map((item) => [text(item["path"]), item]));
  for (const asset of assets) {
    expected.set(text(asset["path"]), {
      path: asset["path"],
      digest: asset["sha256"],
      mode: asset["mode"] === "100755" ? 0o755 : 0o644,
    });
  }
  const current = (await trackedFiles(context.root)).map((file) => ({
    path: file["path"],
    digest: "sha256:" + text(file["sha256"]),
    mode: file["mode"] === "100755" ? 0o755 : 0o644,
  }));
  assert.deepEqual(
    current,
    [...expected.values()].toSorted(comparePath),
    "Host preparation requires the whole genuine post-C source census",
  );
}
async function prepareWrites(
  context: Context,
): Promise<Map<string, { bytes: Buffer; mode: string } | null>> {
  const delta = await readJson(join(inputs, "host-change-set.json"));
  assert.equal(delta["sourceRevision"], sourceRevision);
  assert.equal(delta["candidateRevision"], candidateRevision);
  const changes = rows(delta["changes"]);
  assert.equal(changes.length, 60);
  assert.deepEqual(
    changes.map((change) => text(change["path"])),
    git(
      context.candidate,
      "diff",
      "--no-renames",
      "--name-only",
      sourceRevision,
      candidateRevision,
    ).split("\n"),
  );
  const writes = new Map<string, { bytes: Buffer; mode: string } | null>();
  for (const change of changes) {
    const path = pathName(change["path"]);
    if ((managedPaths as readonly string[]).includes(path)) {
      continue;
    }
    if (change["before"] === null) {
      await assertAbsent(join(context.root, path));
    } else {
      const before = await regular(join(context.root, path));
      image(before.bytes, before.mode, change["before"]);
    }
    if (change["after"] === null) {
      writes.set(path, null);
    } else {
      const after = await regular(join(context.candidate, path));
      image(after.bytes, after.mode, change["after"]);
      writes.set(path, after);
    }
  }
  for (const [path, reconcile] of [
    ["package.json", reconcilePackage],
    ["pnpm-workspace.yaml", reconcileWorkspace],
  ] as const) {
    const candidate = await regular(join(context.candidate, path)),
      actual = await regular(join(context.root, path));
    writes.set(path, { bytes: reconcile(candidate.bytes, actual.bytes), mode: actual.mode });
  }
  writes.set("pnpm-lock.yaml", await regular(join(inputs, "selected-host-lock.yaml")));
  const retargets = await readJson(join(inputs, "host-retargets.json"));
  assert.equal(retargets["candidateRevision"], candidateRevision);
  assert.equal(rows(retargets["changes"]).length, 5);
  for (const change of rows(retargets["changes"])) {
    const path = pathName(change["path"]);
    assert(!(managedPaths as readonly string[]).includes(path));
    const before = writes.get(path) ?? (await regular(join(context.root, path)));
    writes.set(path, { bytes: retarget(before.bytes, change), mode: before.mode });
  }
  return writes;
}
async function assertAbsent(path: string): Promise<void> {
  await assert.rejects(fs.lstat(path), { code: "ENOENT" });
}
async function parentDirectory(root: string, path: string): Promise<void> {
  const parts = pathName(path).split("/");
  parts.pop();
  let current = root;
  for (const part of parts) {
    current = join(current, part);
    await fs.mkdir(current, { recursive: true });
    assert.equal(await fs.realpath(current), current);
    assert((await fs.lstat(current)).isDirectory());
  }
}
async function prepare(context: Context): Promise<void> {
  await assertAbsent(context.host);
  await postC(context);
  const originals = await treeFiles(context.evidence),
    writes = await prepareWrites(context);
  // A local object read only; this checkout never fetches or mutates a remote.
  assert.equal(git(context.root, "cat-file", "-t", candidateRevision), "commit");
  await fs.mkdir(context.host);
  await fs.mkdir(join(context.host, "commands"));
  await writeJson(join(context.host, "original-evidence.json"), originals);
  for (const [path, file] of writes) {
    assert(!(preservedManagedPaths as readonly string[]).includes(path));
    await parentDirectory(context.root, path);
    if (file === null) {
      await fs.unlink(join(context.root, path));
    } else {
      await fs.writeFile(join(context.root, path), file.bytes, {
        mode: parseInt(file.mode.slice(3), 8),
      });
      await fs.chmod(join(context.root, path), parseInt(file.mode.slice(3), 8));
    }
  }
  await quality(context);
  git(context.root, "add", "--all", "--", ...new Set([...writes.keys(), ...managedPaths]));
  const changed = git(context.root, "diff", "--cached", "--name-only", candidateRevision)
    .split("\n")
    .toSorted();
  const retargets = rows((await readJson(join(inputs, "host-retargets.json")))["changes"]);
  assert.deepEqual(
    changed,
    [...managedPaths, ...retargets.map((change) => text(change["path"]))].toSorted(),
  );
  await fs.writeFile(
    join(context.host, "candidate-successor.patch"),
    execFileSync("git", ["-C", context.root, "diff", "--cached", "--binary", candidateRevision], {
      maxBuffer: 4 * 1024 * 1024,
    }),
    { flag: "wx" },
  );
  await writeJson(join(context.host, "prepared.json"), {
    schemaVersion: 1,
    scope: "ACTUAL_POST_C_HOST_INPUTS",
    run: context.run,
    consumerIdentity: context.physical,
    sourceRevision,
    candidateRevision,
    authorityRevision: context.summary["authorityRevision"],
    lifecycleSummarySha256: sha256((await regular(join(context.evidence, "summary.json"))).bytes),
    originalEvidenceSha256: sha256(
      (await regular(join(context.host, "original-evidence.json"))).bytes,
    ),
    stagedTree: git(context.root, "write-tree"),
    files: await trackedFiles(context.root),
    managedCAssets: context.summary["assets"],
    preservedManagedPaths,
    requiredQualityIdentities: 22,
    iamDirections: 18,
    hostLockSha256: row(context.binding["sameRootHost"])["hostLockSha256"],
    nativeHostPassed: false,
    candidatePublished: false,
    consumerMainMerged: false,
  });
  await verify(context);
}
async function verify(context: Context): Promise<Row> {
  const marker = await readJson(join(context.host, "prepared.json"));
  assert.equal(marker["scope"], "ACTUAL_POST_C_HOST_INPUTS");
  assert.deepEqual(marker["run"], context.run);
  assert.deepEqual(marker["consumerIdentity"], context.physical);
  assert.equal(marker["candidateRevision"], candidateRevision);
  assert.equal(marker["sourceRevision"], sourceRevision);
  assert.equal(marker["authorityRevision"], context.summary["authorityRevision"]);
  assert.equal(
    marker["lifecycleSummarySha256"],
    sha256((await regular(join(context.evidence, "summary.json"))).bytes),
  );
  const originalBytes = (await regular(join(context.host, "original-evidence.json"))).bytes;
  assert.equal(marker["originalEvidenceSha256"], sha256(originalBytes));
  const original: unknown = JSON.parse(originalBytes.toString("utf8"));
  assert.deepEqual(
    await treeFiles(context.evidence),
    original,
    "Original physical evidence changed during Host checks",
  );
  assert.deepEqual(
    await trackedFiles(context.root),
    marker["files"],
    "Host source bytes or modes changed",
  );
  assert.equal(git(context.root, "write-tree"), marker["stagedTree"]);
  assert.equal(git(context.root, "diff", "--name-only"), "");
  assert.equal(marker["hostLockSha256"], row(context.binding["sameRootHost"])["hostLockSha256"]);
  assert.equal(
    sha256((await regular(join(context.root, "pnpm-lock.yaml"))).bytes),
    marker["hostLockSha256"],
  );
  for (const path of preservedManagedPaths) {
    assert.deepEqual(
      await regular(join(context.root, path)),
      await regular(join(context.evidence, "managed-assets", path)),
    );
  }
  await quality(context);
  return marker;
}
async function finish(context: Context): Promise<void> {
  const marker = await verify(context),
    checks: Row[] = [];
  for (const version of ["26.12.1", "24.22.3"]) {
    const prefix = version.startsWith("26") ? "node26" : "node24";
    for (const name of [
      "peer-enforcement",
      "install",
      "ownership",
      "peers",
      "full-check",
      "postgres",
      "postgres-proof",
      "source-preserved",
    ]) {
      checks.push(await successfulCommand(context.host, `${prefix}-${name}`));
    }
    const runtime = await readJson(
      join(context.host, "commands", `${prefix}-ownership.stdout.json`),
    );
    assert.equal(runtime["nodeVersion"], version);
    assert.equal(runtime["closureDigest"], row(context.binding["target"])["runtimeClosureDigest"]);
    assert.equal(runtime["compiler"], "7.0.2");
  }
  checks.push(await successfulCommand(context.host, "node26-consumer-check"));
  checks.push(await successfulCommand(context.host, "controller-reverified"));
  checks.push(await successfulCommand(context.host, "final-authority"));
  assert.deepEqual(
    await readJson(join(context.host, "commands/controller-reverified.stdout.json")),
    context.summary["runtimes"],
  );
  const authority = await readJson(join(context.host, "commands/final-authority.stdout.json"));
  assert.equal(authority["state"], "producer-preflight-passed");
  assert.equal(authority["authorityRevision"], context.summary["authorityRevision"]);
  const check = await readJson(join(context.host, "commands/node26-consumer-check.stdout.json"));
  assert.equal(check["outcome"], "current");
  assert.deepEqual(check["issues"], []);
  assert.equal(check["receipt"], undefined);
  await writeJson(join(context.host, "summary.json"), {
    schemaVersion: 1,
    scope: "ACTUAL_SAME_ROOT_POST_C_HOST",
    outcome: "passed",
    run: context.run,
    consumerIdentity: context.physical,
    candidateRevision,
    lifecycleSummarySha256: marker["lifecycleSummarySha256"],
    stagedTree: marker["stagedTree"],
    hostLockSha256: marker["hostLockSha256"],
    originalEvidenceUnchanged: true,
    preservedManagedPaths,
    requiredQualityIdentities: 22,
    iamDirections: 18,
    postgresMajor: 16,
    nodes: ["26.12.1", "24.22.3"],
    fullRepositoryCommand: ["pnpm", "check"],
    checks,
    candidatePublished: false,
    consumerMainMerged: false,
    canaryAccepted: false,
  });
}
async function successfulCommand(host: string, label: string): Promise<Row> {
  const result = await readJson(join(host, "commands", label + ".meta.json"));
  assert.equal(result["label"], label);
  assert.equal(result["exitCode"], 0);
  assert.equal(result["logExitCode"], 0);
  for (const [field, suffix] of [
    ["stdoutSha256", ".stdout.json"],
    ["stderrSha256", ".stderr.log"],
  ] as const) {
    assert.equal(
      result[field],
      sha256((await regular(join(host, "commands", label + suffix))).bytes),
    );
  }
  return result;
}
async function main(): Promise<void> {
  assert.equal(process.argv.length, 3);
  const current = await loadContext(),
    command = process.argv[2];
  if (command === "prepare") {
    await prepare(current);
  } else if (command === "verify") {
    await verify(current);
  } else {
    assert.equal(command, "finish");
    await finish(current);
  }
  console.log(
    JSON.stringify({
      scope: "same-root-post-C-host",
      command,
      sourceRevision,
      candidateRevision,
      outcome: command === "finish" ? "passed" : "verified",
      candidatePublished: false,
    }),
  );
}
if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void main();
}
