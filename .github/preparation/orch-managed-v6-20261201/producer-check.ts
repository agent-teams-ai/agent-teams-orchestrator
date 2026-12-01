import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { lstat, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { assertBinding, row, rows, text, type Row } from "./preflight-contract.ts";
import { metadata, pathName, sha256 } from "./host-contract.ts";
import { assertFormatReport, callerFormatFiles } from "./producer-format.ts";

const preparation = fileURLToPath(new URL("./", import.meta.url));
const workflow = ".github/workflows/orchestrator-v6-producer-20261201.yml";
const producerRef = "refs/heads/prep/orch-v6-producer-20261201";
const sourceBase = "853c4820af50fd5a1e4b12713abf6def8c9d5d1d";
const repository = "agent-teams-ai/agent-teams-orchestrator";
export function producerGuard(binding: Row, environment: Row): void {
  assertBinding(binding);
  assert.equal(
    binding["executionAuthority"],
    null,
    "Producer qualification requires an inert binding",
  );
  assert.equal(environment["ORCH_EXECUTION_MODE"], "producer");
  assert.equal(environment["GITHUB_ACTIONS"], "true");
  assert.equal(environment["GITHUB_REPOSITORY"], repository);
  assert.equal(environment["GITHUB_REPOSITORY_ID"], "1310245598");
  assert.equal(environment["GITHUB_EVENT_NAME"], "push");
  assert.equal(environment["GITHUB_REF"], producerRef);
  assert.equal(environment["GITHUB_WORKFLOW_REF"], repository + "/" + workflow + "@" + producerRef);
  assert.match(text(environment["GITHUB_SHA"]), /^(?!0{40}$)[0-9a-f]{40}$/u);
  assert.equal(environment["GITHUB_WORKFLOW_SHA"], environment["GITHUB_SHA"]);
  for (const name of [
    "E2E_CONSUMER",
    "CONSUMER",
    "E2E_CANDIDATE",
    "E2E_ROOT",
    "E2E_EVIDENCE",
    "CENTRAL_READ_TOKEN",
    "RUN_CONTEXT_OBSERVATION_PG",
    "TEST_POSTGRES_BIN",
  ]) {
    assert.equal(environment[name], undefined, `Producer must not receive ${name}`);
  }
}
const git = (root: string, ...args: string[]): string =>
  execFileSync("git", ["-C", root, ...args], {
    encoding: "utf8",
    maxBuffer: 8 * 1024 * 1024,
  }).trim();
async function file(path: string): Promise<{ bytes: Buffer; mode: string }> {
  const info = await lstat(path);
  assert(info.isFile() && info.nlink === 1 && info.size <= 32 * 1024 * 1024);
  assert.equal(await realpath(path), path);
  const mode = "100" + (info.mode & 0o777).toString(8);
  assert(["100644", "100755"].includes(mode));
  const bytes = await readFile(path),
    after = await lstat(path);
  assert.deepEqual(
    [after.dev, after.ino, after.size, after.mtimeMs, after.ctimeMs],
    [info.dev, info.ino, info.size, info.mtimeMs, info.ctimeMs],
  );
  return { bytes, mode };
}
async function json(path: string): Promise<Row> {
  const parsed: unknown = JSON.parse((await file(path)).bytes.toString("utf8"));
  return row(parsed);
}
async function writeJson(path: string, value: unknown): Promise<void> {
  await writeFile(path, JSON.stringify(value, null, 2) + "\n", { flag: "wx" });
}
async function census(root: string): Promise<Row[]> {
  assert.equal(git(root, "status", "--porcelain=v1", "--untracked-files=all"), "");
  const result: Row[] = [];
  for (const path of git(root, "ls-files", "-z").split("\0").filter(Boolean).toSorted()) {
    const source = await file(join(root, pathName(path)));
    result.push({ path, ...metadata(source.bytes, source.mode) });
  }
  return result;
}
async function context() {
  const binding = await json(join(preparation, "binding.json"));
  producerGuard(binding, process.env);
  assert.notEqual(process.getuid?.(), 0);
  const root = text(process.env["PRODUCER_CHECKOUT"]);
  assert.equal(root, text(process.env["GITHUB_WORKSPACE"]) + "/harness");
  assert.equal(await realpath(root), root);
  assert.equal(git(root, "rev-parse", "HEAD"), process.env["GITHUB_SHA"]);
  const lane = text(process.env["PRODUCER_LANE"]);
  assert(["inputs", "source-node26", "source-node24"].includes(lane));
  const evidence = text(process.env["PRODUCER_EVIDENCE"]);
  assert.equal(
    evidence,
    `${text(process.env["RUNNER_TEMP"])}/orch-v6-producer-${text(process.env["GITHUB_RUN_ID"])}-${text(process.env["GITHUB_RUN_ATTEMPT"])}-${lane}`,
  );
  return { root, evidence, binding, lane };
}
type Context = Awaited<ReturnType<typeof context>>;
async function capture(current: Context): Promise<void> {
  await mkdir(current.evidence);
  await mkdir(join(current.evidence, "commands"));
  const files = await census(current.root);
  for (const record of files) {
    const path = text(record["path"]);
    if (
      path.startsWith(".github/preparation/orch-managed-v6-20261201/") ||
      path === workflow ||
      ["package.json", "pnpm-lock.yaml", "pnpm-workspace.yaml", ".node-version"].includes(path)
    ) {
      const destination = join(current.evidence, "inputs", path);
      await mkdir(dirname(destination), { recursive: true });
      await writeFile(destination, (await file(join(current.root, path))).bytes, { flag: "wx" });
    }
  }
  const changedPaths = git(
    current.root,
    "diff",
    "--no-renames",
    "--name-only",
    sourceBase,
    "HEAD",
  ).split("\n");
  assert(changedPaths.includes(workflow));
  assert(changedPaths.includes(".github/preparation/orch-managed-v6-20261201/preflight.ts"));
  assert(
    changedPaths.every(
      (path) =>
        path.startsWith(".github/preparation/orch-managed-v6-20261201/") ||
        [workflow, ".github/workflows/orchestrator-managed-v6-20261201.yml"].includes(path),
    ),
  );
  await writeJson(join(current.evidence, "input-census.json"), {
    scope: "INERT_PRODUCER_SOURCE_INPUTS",
    repository,
    revision: process.env["GITHUB_SHA"],
    tree: git(current.root, "rev-parse", "HEAD^{tree}"),
    workflowRevision: process.env["GITHUB_WORKFLOW_SHA"],
    workflowRef: process.env["GITHUB_WORKFLOW_REF"],
    runId: process.env["GITHUB_RUN_ID"],
    runAttempt: process.env["GITHUB_RUN_ATTEMPT"],
    lane: current.lane,
    sourceBase,
    sourceBaseTree: git(current.root, "rev-parse", sourceBase + "^{tree}"),
    changedPaths,
    files,
    bindingSha256: sha256((await file(join(preparation, "binding.json"))).bytes),
    authorityAccepted: false,
    consumerExecuted: false,
    postgresExecuted: false,
  });
  await writeFile(
    join(current.evidence, "caller-commit.raw"),
    execFileSync("git", [
      "-C",
      current.root,
      "cat-file",
      "commit",
      text(process.env["GITHUB_SHA"]),
    ]),
    { flag: "wx" },
  );
}
export function changedGate(report: Row, expected: Row): void {
  assert.equal(report["reportSchemaVersion"], 1);
  assert.equal(report["outcome"], "passed");
  assert.equal(report["coverage"], "fast-full");
  for (const field of [
    "baselineCommit",
    "baseCommit",
    "mergeBaseCommit",
    "requestedBaseRef",
    "resolvedBaseRef",
  ]) {
    assert.equal(report[field], sourceBase);
  }
  assert.equal(report["headCommit"], expected["revision"]);
  assert.equal(report["headRef"], "HEAD");
  assert.deepEqual(report["changedPaths"], expected["changedPaths"]);
  const groups = row(report["changeGroups"]);
  assert.deepEqual(row(groups["committed"])["paths"], expected["changedPaths"]);
  assert.deepEqual(row(groups["committed"])["deletedPaths"], []);
  for (const key of ["staged", "unstaged", "untracked"]) {
    assert.deepEqual(groups[key], { paths: [], deletedPaths: [] });
  }
  const steps = rows(report["steps"]);
  assert.equal(steps.length, 1);
  const step = row(steps[0]);
  assert.equal(step["id"], "fast-full");
  assert.equal(step["script"], "check:fast");
  assert.equal(step["outcome"], "passed");
  assert.deepEqual(step["paths"], []);
  text(step["output"]);
  assert.equal(
    report["scopeDigest"],
    "sha256:" +
      sha256(
        Buffer.from(
          JSON.stringify({
            protocol: "agent-teams-foundation.changed-scope-evidence.v1",
            requestedBaseRef: report["requestedBaseRef"],
            resolvedBaseRef: report["resolvedBaseRef"],
            baseCommit: report["baseCommit"],
            headRef: "HEAD",
            headCommit: report["headCommit"],
            mergeBaseCommit: report["mergeBaseCommit"],
            changeGroups: report["changeGroups"],
          }),
        ),
      ),
  );
}
export function contractRun(tap: string): number {
  const count = (label: string): number => {
    const matches = [...tap.matchAll(new RegExp(`^# ${label} ([0-9]+)$`, "gmu"))];
    assert.equal(matches.length, 1);
    const match = matches[0];
    assert(match);
    return Number(match[1]);
  };
  const total = count("tests");
  assert(total >= 64);
  assert.equal(count("pass"), total);
  for (const label of ["fail", "cancelled", "skipped", "todo"]) {
    assert.equal(count(label), 0);
  }
  assert.equal(tap.split("\n").filter((line) => /^ok [0-9]+ - /u.test(line)).length, total);
  assert(!/^not ok|# (SKIP|TODO)/mu.test(tap));
  return total;
}
export function publishedInputs(observed: Row, root: string): void {
  assert.equal(observed["scope"], "INERT_PUBLISHED_RUNTIME_INPUTS");
  assert.equal(observed["consumerIdentity"], undefined);
  assert.equal(row(observed["producerCheckoutIdentity"])["root"], root);
  assert.equal(row(observed["node24"])["node"], "24.22.3");
  assert.equal(row(observed["node26"])["node"], "26.12.1");
  assert.equal(
    observed["publishedRuntimeCensusSha256"],
    "sha256:bed15763d69a54276b4fc5ac7a684b025c3c32170eac9a0bbc860489f1e36595",
  );
}
async function command(current: Context, label: string): Promise<Row> {
  const path = join(current.evidence, "commands", label),
    result = await json(path + ".meta.json");
  assert.equal(result["label"], label);
  assert.equal(result["exitCode"], 0);
  for (const [field, suffix] of [
    ["stdoutSha256", ".stdout.json"],
    ["stderrSha256", ".stderr.log"],
  ] as const) {
    assert.equal(result[field], sha256((await file(path + suffix)).bytes));
  }
  return result;
}
async function finish(current: Context): Promise<void> {
  const input = await json(join(current.evidence, "input-census.json"));
  assert.equal(input["revision"], process.env["GITHUB_SHA"]);
  assert.equal(input["lane"], current.lane);
  assert.deepEqual(input["files"], await census(current.root));
  const labels =
    current.lane === "inputs"
      ? [
          "inspect",
          "controller-install",
          "published-runtime",
          "harness-typecheck",
          "node24-contracts",
          "node26-contracts",
        ]
      : [
          "peer-enforcement",
          "install",
          "source-ownership",
          "peers",
          "project-discovery",
          "affected-discovery",
          "changed-fast",
          "caller-lint",
          "caller-type-aware",
          "caller-typecheck",
          "caller-format",
        ];
  const checks: Row[] = [];
  for (const label of labels) {
    checks.push(await command(current, label));
  }
  if (current.lane !== "inputs") {
    changedGate(await json(join(current.evidence, "commands/changed-fast.stdout.json")), input);
    assertFormatReport(
      await json(join(current.evidence, "commands/caller-format.stdout.json")),
      callerFormatFiles(rows(input["files"]).map((record) => text(record["path"]))),
    );
    const ownership = await json(join(current.evidence, "commands/source-ownership.stdout.json"));
    assert.equal(
      ownership["nodeVersion"],
      current.lane === "source-node26" ? "26.11.1" : "24.21.0",
    );
    assert.equal(ownership["scope"], "EXISTING_SOURCE_TOOLCHAIN_ONLY");
    assert.equal(ownership["compiler"], "7.0.2");
  } else {
    const inspected = await json(join(current.evidence, "commands/inspect.stdout.json"));
    assert.equal(inspected["state"], "preparation-inputs-verified");
    assert.equal(inspected["executionAuthorized"], false);
    publishedInputs(
      await json(join(current.evidence, "commands/published-runtime.stdout.json")),
      current.root,
    );
    const counts = [];
    for (const lane of ["node24", "node26"]) {
      counts.push(
        contractRun(
          (
            await file(join(current.evidence, "commands", lane + "-contracts.stdout.json"))
          ).bytes.toString("utf8"),
        ),
      );
    }
    assert.equal(counts[0], counts[1]);
  }
  await writeJson(join(current.evidence, "summary.json"), {
    schemaVersion: 1,
    scope: "HOSTED_INERT_PRODUCER_QUALIFICATION",
    outcome: "passed",
    revision: process.env["GITHUB_SHA"],
    tree: input["tree"],
    lane: current.lane,
    runId: input["runId"],
    runAttempt: input["runAttempt"],
    inputCensusSha256: sha256((await file(join(current.evidence, "input-census.json"))).bytes),
    checks,
    checkFastViaChangedRouter: current.lane !== "inputs",
    sourceBytesUnchanged: true,
    authorityAccepted: false,
    managedLifecyclePassed: false,
    hostPassed: false,
    postgresExecuted: false,
    consumerMainMerged: false,
    canaryAccepted: false,
  });
}
async function main(): Promise<void> {
  assert.equal(process.argv.length, 3);
  const current = await context(),
    mode = process.argv[2];
  if (mode === "capture") {
    await capture(current);
  } else if (mode === "finish") {
    await finish(current);
  } else {
    assert.equal(mode, "guard");
  }
  console.log(
    JSON.stringify({
      scope: "inert-producer",
      mode,
      lane: current.lane,
      checkout: relative(text(process.env["GITHUB_WORKSPACE"]), current.root),
      consumerExecutionAuthorized: false,
    }),
  );
}
if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  void main();
}
