import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { row } from "./preflight.ts";
import {
  candidateRevision,
  directPackages,
  image,
  json,
  lifecycle,
  managedPackages,
  managedPaths,
  metadata,
  passedPostgresTap,
  pathName,
  pgTests,
  reconcilePackage,
  reconcileWorkspace,
  retarget,
  rows,
  text,
  type Row,
} from "./host-contract.ts";

const directory = fileURLToPath(new URL("./", import.meta.url));
const candidateFile = (path: string): Buffer =>
  execFileSync("git", ["-C", directory, "show", candidateRevision + ":" + path]);
const packageBytes = candidateFile("package.json");
const workspaceBytes = candidateFile("pnpm-workspace.yaml");
function syntheticC() {
  // Unit fixture only. These bytes never become an actual managed receipt.
  const packageValue = json(packageBytes);
  Object.assign(row(packageValue["devDependencies"]), directPackages);
  packageValue["packageManager"] = "pnpm@11.20.0";
  row(packageValue["engines"])["pnpm"] = "11.20.0";
  let workspace = workspaceBytes.toString("utf8");
  for (const [name, version] of Object.entries(managedPackages)) {
    const before = workspace.split("\n").find((line) => line.startsWith(`  - "${name}@`));
    assert(before !== undefined);
    workspace = workspace.replace(before, `  - "${name}@${version}"`);
  }
  return { packageValue, workspace };
}
void test("post-C reconciliation retains all current Host scripts, FMS, Stack and the unrelated catalog", () => {
  const c = syntheticC(),
    before = json(packageBytes);
  const result = json(reconcilePackage(packageBytes, Buffer.from(JSON.stringify(c.packageValue))));
  const expected = structuredClone(before);
  Object.assign(row(expected["devDependencies"]), directPackages);
  expected["packageManager"] = "pnpm@11.20.0";
  row(expected["engines"])["pnpm"] = "11.20.0";
  assert.deepEqual(result, expected);
  const workspace = reconcileWorkspace(workspaceBytes, Buffer.from(c.workspace));
  assert.equal(workspace.toString("utf8"), c.workspace);
  assert.match(workspace.toString("utf8"), /'@types\/node': 26\.6\.5/u);
  assert.match(workspace.toString("utf8"), /"stack-toolchain@0\.3\.1"/u);
  assert.match(workspace.toString("utf8"), /"@agent-teams\/feature-module-standard@0\.4\.3"/u);
});
for (const [label, mutate] of [
  [
    "unselected adapter",
    (value: Row) => {
      row(value["devDependencies"])["@agent-teams/docs-protocol-agent-teams"] = "0.10.1";
    },
  ],
  [
    "unselected Foundation",
    (value: Row) => {
      row(value["devDependencies"])["@agent-teams/engineering-foundation"] = "4.3.0";
    },
  ],
  [
    "manager drift",
    (value: Row) => {
      value["packageManager"] = "pnpm@11.25.0";
    },
  ],
  [
    "engine drift",
    (value: Row) => {
      row(value["engines"])["node"] = ">=26";
    },
  ],
] as const) {
  void test("Host rejects C " + label, () => {
    const c = syntheticC();
    mutate(c.packageValue);
    assert.throws(() =>
      reconcilePackage(packageBytes, Buffer.from(JSON.stringify(c.packageValue))),
    );
  });
}
void test("Host refuses missing, duplicated and wrong selected workspace exclusions", () => {
  const c = syntheticC(),
    selected = '  - "@agent-teams/docs-protocol-agent-teams@0.9.0"';
  for (const source of [
    c.workspace.replace(selected, ""),
    c.workspace + "\n" + selected,
    c.workspace.replace(selected, selected.replace("0.9.0", "0.10.1")),
  ]) {
    assert.throws(() => reconcileWorkspace(workspaceBytes, Buffer.from(source)));
  }
  assert.throws(() =>
    reconcileWorkspace(
      Buffer.from(
        workspaceBytes.toString("utf8") + '\n  - "@agent-teams/docs-protocol-agent-teams@0.3.2"',
      ),
      Buffer.from(c.workspace),
    ),
  );
});
void test("five finite Host retargets preserve test identity and exact expected afterimages", () => {
  const manifest = json(readFileSync(new URL("inputs/host-retargets.json", import.meta.url)));
  const changes = rows(manifest["changes"]);
  assert.equal(changes.length, 5);
  for (const change of changes) {
    const before = candidateFile(text(change["path"]));
    const after = retarget(before, change);
    image(after, "100644", change["after"]);
    if (change["path"] === "scripts/architecture/quality-source-coverage.test.ts") {
      assert.match(
        after.toString("utf8"),
        /test\("adoption pins the installed Foundation and Docs adapter"/u,
      );
      assert.match(after.toString("utf8"), /assert\.equal\(managed\["schemaVersion"\], 3\)/u);
    }
    assert.throws(() => retarget(Buffer.concat([before, Buffer.from("\n")]), change));
  }
  const contract = json(
    readFileSync(new URL("inputs/candidate-required-quality-tests.json", import.meta.url)),
  );
  assert.equal(rows(contract["required"]).length, 22);
  assert.deepEqual(contract["exceptions"], []);
});
void test("retarget refuses occurrence and afterimage drift", () => {
  const manifest = json(readFileSync(new URL("inputs/host-retargets.json", import.meta.url)));
  const change = structuredClone(row(rows(manifest["changes"])[0]));
  const before = candidateFile(text(change["path"]));
  row(rows(change["replacements"])[0])["count"] = 2;
  assert.throws(() => retarget(before, change));
  row(rows(change["replacements"])[0])["count"] = 1;
  row(change["after"])["sha256"] = "0".repeat(64);
  assert.throws(() => retarget(before, change));
});
for (const path of [
  "../package.json",
  "/tmp/a",
  "a/../b",
  "a\\b",
  "a//b",
  "a/.git/config",
  "node_modules/a",
  ".agent-teams-local/a",
]) {
  void test("finite Host path refuses " + path, () => {
    assert.throws(() => pathName(path));
  });
}
void test("exact image checks reject a mode change even with the same bytes", () => {
  const bytes = Buffer.from("fixture\n");
  assert.throws(() => {
    image(bytes, "100755", metadata(bytes, "100644"));
  });
});
function syntheticLifecycle() {
  const binding = json(readFileSync(new URL("binding.json", import.meta.url)));
  binding["executionAuthority"] = { revision: "1".repeat(40) };
  const run = { repository: "synthetic", runId: "1", runAttempt: "1" };
  const identity = { root: "/synthetic", device: "1", inode: "2", birthtimeNs: "3" };
  const result = {
    outcome: "upgraded",
    issues: [],
    receipt: {
      outcome: "applied",
      planDigest: "synthetic-plan",
      operations: managedPaths.map((path) => ({ path, outcome: "replaced" })),
    },
  };
  const restored = { outcome: "restored", issues: [] };
  const summary: Row = {
    scope: "physical-managed-lifecycle",
    outcome: "passed",
    run,
    authorityRevision: "1".repeat(40),
    source: {
      revision: "1d6a1de8e8ce8767e306077fbf509654177d1eca",
      tree: row(binding["consumer"])["sourceTree"],
      consumer: identity,
    },
    runtimes: { consumerIdentity: identity },
    candidate: binding["candidate"],
    candidateImported: false,
    phases: {
      A: {
        faultExitCode: 1,
        resume: { receipt: { outcome: "already-satisfied" } },
        inventoryRestored: true,
        restore: restored,
      },
      B: {
        inventoryRestored: true,
        committedRestore: restored,
        targetCommit: "2".repeat(40),
        targetTree: "3".repeat(40),
        planDigest: "synthetic-plan",
        finalize: structuredClone(result),
      },
      C: { planDigest: "synthetic-plan", finalize: structuredClone(result) },
    },
  };
  return { binding, run, identity, summary };
}
void test("Host requires completed A, committed B restoration and actual C on the same attempt/root", () => {
  const fixture = syntheticLifecycle();
  lifecycle(fixture.summary, fixture.binding, fixture.run, fixture.identity);
});
for (const [label, mutate] of [
  [
    "another run",
    (summary: Row) => {
      row(summary["run"])["runId"] = "2";
    },
  ],
  [
    "replacement root",
    (summary: Row) => {
      row(row(summary["source"])["consumer"])["inode"] = "99";
    },
  ],
  [
    "C prepare only",
    (summary: Row) => {
      row(row(row(summary["phases"])["C"])["finalize"])["outcome"] = "prepared";
    },
  ],
  [
    "missing C operation",
    (summary: Row) => {
      const receipt = row(row(row(row(summary["phases"])["C"])["finalize"])["receipt"]);
      receipt["operations"] = rows(receipt["operations"]).slice(1);
    },
  ],
  [
    "A fake resume",
    (summary: Row) => {
      row(row(row(row(summary["phases"])["A"])["resume"])["receipt"])["outcome"] = "applied";
    },
  ],
  [
    "B unrestored",
    (summary: Row) => {
      row(row(summary["phases"])["B"])["inventoryRestored"] = false;
    },
  ],
] as const) {
  void test("Host refuses " + label, () => {
    const fixture = syntheticLifecycle(),
      changed = structuredClone(fixture.summary);
    mutate(changed);
    assert.throws(() => {
      lifecycle(changed, fixture.binding, fixture.run, fixture.identity);
    });
  });
}
const positiveTap = [
  "TAP version 13",
  ...pgTests.map((name, index) => `ok ${index + 1} - ${name}`),
  "1..2",
  "# tests 2",
  "# pass 2",
  "# fail 0",
  "# cancelled 0",
  "# skipped 0",
  "# todo 0",
  "",
].join("\n");
void test("PG proof accepts only both exact passing identities and no skips", () => {
  passedPostgresTap(positiveTap);
});
for (const [label, tap] of [
  ["skip", positiveTap.replace(pgTests[0], pgTests[0] + " # SKIP")],
  ["failure", positiveTap.replace("ok 2", "not ok 2")],
  ["partial", positiveTap.replace("# tests 2", "# tests 1")],
  ["cancelled", positiveTap.replace("# cancelled 0", "# cancelled 1")],
  ["different test", positiveTap.replace(pgTests[1], "another PostgreSQL test")],
  ["duplicate", positiveTap + "ok 3 - " + pgTests[0] + "\n"],
] as const) {
  void test("PG proof rejects " + label, () => {
    assert.throws(() => {
      passedPostgresTap(tap);
    });
  });
}
void test("unaccepted inert Host cannot execute outside the real hosted lifecycle", () => {
  const result = spawnSync(
    process.execPath,
    [fileURLToPath(new URL("host-integration.ts", import.meta.url)), "prepare"],
    { encoding: "utf8", env: { PATH: process.env["PATH"] ?? "", GITHUB_ACTIONS: "false" } },
  );
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /AssertionError/u);
});
