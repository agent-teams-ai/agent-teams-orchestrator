import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { row, text, type Row } from "./preflight-contract.ts";
import { sha256 } from "./host-contract.ts";
import { changedGate, contractRun, producerGuard, publishedInputs } from "./producer-check.ts";
import { assertFormatReport, callerFormatFiles, runLiteralFormat } from "./producer-format.ts";

const binding: unknown = JSON.parse(readFileSync(new URL("binding.json", import.meta.url), "utf8"));
function environment(): Row {
  return {
    ORCH_EXECUTION_MODE: "producer",
    GITHUB_ACTIONS: "true",
    GITHUB_REPOSITORY: "agent-teams-ai/agent-teams-orchestrator",
    GITHUB_REPOSITORY_ID: "1310245598",
    GITHUB_EVENT_NAME: "push",
    GITHUB_REF: "refs/heads/prep/orch-v6-producer-20261201",
    GITHUB_WORKFLOW_REF:
      "agent-teams-ai/agent-teams-orchestrator/.github/workflows/orchestrator-v6-producer-20261201.yml@refs/heads/prep/orch-v6-producer-20261201",
    GITHUB_SHA: "a".repeat(40),
    GITHUB_WORKFLOW_SHA: "a".repeat(40),
  };
}
void test("neutral producer accepts the exact inert branch without consumer capability", () => {
  producerGuard(row(binding), environment());
});
for (const [key, value] of [
  ["ORCH_EXECUTION_MODE", "physical"],
  ["GITHUB_EVENT_NAME", "pull_request"],
  ["GITHUB_REF", "refs/heads/test/orch-managed-v6-20261201"],
  ["GITHUB_WORKFLOW_SHA", "b".repeat(40)],
  ["E2E_CONSUMER", "/TEST/consumer"],
  ["CONSUMER", "/TEST/consumer"],
  ["CENTRAL_READ_TOKEN", "TEST-token"],
  ["RUN_CONTEXT_OBSERVATION_PG", "1"],
  ["TEST_POSTGRES_BIN", "/TEST/postgres"],
] as const) {
  void test("producer refuses " + key, () => {
    const invalid = environment();
    invalid[key] = value;
    assert.throws(() => {
      producerGuard(row(binding), invalid);
    });
  });
}
void test("published input evidence names only the producer checkout and refuses physical consumer scope", () => {
  const observed: Row = {
    scope: "INERT_PUBLISHED_RUNTIME_INPUTS",
    producerCheckoutIdentity: { root: "/TEST/producer" },
    node24: { node: "24.22.3" },
    node26: { node: "26.12.1" },
    publishedRuntimeCensusSha256:
      "sha256:bed15763d69a54276b4fc5ac7a684b025c3c32170eac9a0bbc860489f1e36595",
  };
  publishedInputs(observed, "/TEST/producer");
  for (const change of [
    { scope: "PHYSICAL_LIFECYCLE_RUNTIME_INPUTS" },
    { consumerIdentity: { root: "/TEST/consumer" } },
    { producerCheckoutIdentity: { root: "/TEST/other" } },
    { publishedRuntimeCensusSha256: "sha256:" + "0".repeat(64) },
  ]) {
    assert.throws(() => {
      publishedInputs({ ...observed, ...change }, "/TEST/producer");
    });
  }
});
void test("producer cannot reuse a binding that has already acquired execution authority", () => {
  const invalid = structuredClone(row(binding));
  invalid["executionAuthority"] = { revision: "a".repeat(40) };
  assert.throws(() => {
    producerGuard(invalid, environment());
  });
});
void test("physical lifecycle and Host reject producer, missing and unknown modes before input access", () => {
  for (const script of ["lifecycle.sh", "host.sh"]) {
    for (const mode of ["producer", undefined, "TEST-unknown"]) {
      const result = spawnSync("bash", [fileURLToPath(new URL(script, import.meta.url))], {
        encoding: "utf8",
        env: {
          PATH: process.env["PATH"] ?? "",
          ...(mode === undefined ? {} : { ORCH_EXECUTION_MODE: mode }),
        },
      });
      assert.equal(result.status, 64);
      assert.equal(result.stdout, "");
      assert.equal(result.stderr, "physical-mode-required\n");
    }
  }
});
function changedFixture() {
  const base = "853c4820af50fd5a1e4b12713abf6def8c9d5d1d",
    revision = "a".repeat(40);
  const paths = [
    ".github/preparation/orch-managed-v6-20261201/preflight.ts",
    ".github/workflows/orchestrator-v6-producer-20261201.yml",
  ];
  const groups = {
    committed: { paths: [...paths], deletedPaths: [] },
    staged: { paths: [], deletedPaths: [] },
    unstaged: { paths: [], deletedPaths: [] },
    untracked: { paths: [], deletedPaths: [] },
  };
  const report: Row = {
    reportSchemaVersion: 1,
    outcome: "passed",
    coverage: "fast-full",
    baselineCommit: base,
    requestedBaseRef: base,
    resolvedBaseRef: base,
    baseCommit: base,
    headRef: "HEAD",
    headCommit: revision,
    mergeBaseCommit: base,
    changeGroups: groups,
    changedPaths: [...paths],
    steps: [
      {
        id: "fast-full",
        script: "check:fast",
        outcome: "passed",
        paths: [],
        output: "TEST full fast gate output",
      },
    ],
    scopeDigest:
      "sha256:" +
      sha256(
        Buffer.from(
          JSON.stringify({
            protocol: "agent-teams-foundation.changed-scope-evidence.v1",
            requestedBaseRef: base,
            resolvedBaseRef: base,
            baseCommit: base,
            headRef: "HEAD",
            headCommit: revision,
            mergeBaseCommit: base,
            changeGroups: groups,
          }),
        ),
      ),
  };
  return { report, expected: { revision, changedPaths: [...paths] } };
}
void test("source feedback requires the full fast script and exact immutable changed-scope evidence", () => {
  const fixture = changedFixture();
  changedGate(fixture.report, fixture.expected);
});
for (const [label, mutate] of [
  [
    "empty changed success",
    (report: Row) => {
      report["coverage"] = "changed";
      report["steps"] = [];
    },
  ],
  [
    "partial script",
    (report: Row) => {
      const steps = report["steps"];
      assert(Array.isArray(steps));
      row(steps[0])["script"] = "lint:fast";
    },
  ],
  [
    "failed fast gate",
    (report: Row) => {
      const steps = report["steps"];
      assert(Array.isArray(steps));
      row(steps[0])["outcome"] = "violations";
    },
  ],
  [
    "moving head",
    (report: Row) => {
      report["headCommit"] = "b".repeat(40);
    },
  ],
  [
    "omitted path",
    (report: Row) => {
      report["changedPaths"] = [];
    },
  ],
  [
    "scope digest drift",
    (report: Row) => {
      report["scopeDigest"] = "sha256:" + "0".repeat(64);
    },
  ],
] as const) {
  void test("source feedback rejects " + label, () => {
    const fixture = changedFixture();
    mutate(fixture.report);
    assert.throws(() => {
      changedGate(fixture.report, fixture.expected);
    });
  });
}
const tap = [
  "TAP version 13",
  ...Array.from({ length: 64 }, (_, index) => `ok ${index + 1} - TEST contract ${index}`),
  "1..64",
  "# tests 64",
  "# pass 64",
  "# fail 0",
  "# cancelled 0",
  "# skipped 0",
  "# todo 0",
  "",
].join("\n");
void test("input qualification retains at least all original64 passing contracts and zero skips", () => {
  assert.equal(contractRun(tap), 64);
});
for (const [label, invalid] of [
  ["skipped", tap.replace("# skipped 0", "# skipped 1")],
  ["partial", tap.replace("# tests 64", "# tests 63")],
  ["missing result", tap.replace("ok 64 - TEST contract 63", "")],
  ["failed", tap.replace("ok 64", "not ok 64")],
] as const) {
  void test("contract output refuses " + label, () => {
    assert.throws(() => contractRun(invalid));
  });
}

const preparation = ".github/preparation/orch-managed-v6-20261201";
const maintained = [
  ...readdirSync(new URL(".", import.meta.url))
    .filter((name) => name.endsWith(".ts") || name === "tsconfig.json")
    .map((name) => preparation + "/" + name),
  ".github/workflows/orchestrator-v6-producer-20261201.yml",
  ".github/workflows/orchestrator-managed-v6-20261201.yml",
].toSorted();
void test("literal formatter retains all caller sources, strict config and both workflows", () => {
  assert.deepEqual(callerFormatFiles([...maintained, "src/unrelated.ts"]), maintained);
  assert.equal(maintained.filter((path) => path.endsWith(".ts")).length, 12);
  const config: unknown = JSON.parse(
    readFileSync(new URL("tsconfig.json", import.meta.url), "utf8"),
  );
  const included = row(config)["include"];
  assert(Array.isArray(included));
  assert.deepEqual(
    included.map((name: unknown) => preparation + "/" + text(name)).toSorted(),
    maintained.filter((path) => path.endsWith(".ts")),
  );
});
void test("literal formatter automatically includes a future caller source", () => {
  const added = preparation + "/future-source.ts";
  assert.deepEqual(callerFormatFiles([...maintained, added]), [...maintained, added].toSorted());
});
void test("literal formatter refuses deletion from the maintained file census", () => {
  for (const omitted of maintained) {
    assert.throws(() => callerFormatFiles(maintained.filter((path) => path !== omitted)));
  }
  assert.throws(() => callerFormatFiles([...maintained, text(maintained[0])]));
});
function formatFixture(): { report: Row; files: string[] } {
  const files = [...maintained];
  const digest = sha256(Buffer.from(JSON.stringify(files)));
  return {
    files,
    report: {
      command: "format:check",
      status: "passed",
      exitCode: 0,
      durationMs: 1,
      details: {
        schemaVersion: 1,
        requested: [...files],
        validated: [...files],
        attempted: [...files],
        digests: { requested: digest, validated: digest, attempted: digest },
        batches: [
          {
            files: [...files],
            completed: true,
            result: {
              exitCode: 0,
              signal: null,
              stdout: "TEST formatter output",
              stderr: "",
              facts: {
                initiatingCause: "exit",
                completionRequestedBeforeExitObservation: false,
                observedExit: { exitCode: 0, signal: null },
                lateFailureCodes: [],
                outputBounded: true,
                incompleteCustody: false,
              },
            },
          },
        ],
        completed: true,
        sourceBytesUnchanged: true,
      },
    },
  };
}
function formatBatch(report: Row): Row {
  const batches = row(report["details"])["batches"];
  assert(Array.isArray(batches));
  return row(batches[0]);
}
void test("literal formatter accepts only the full completed immutable source census", () => {
  const { report, files } = formatFixture();
  assertFormatReport(report, files);
  const first = formatBatch(report);
  const second = structuredClone(first);
  first["files"] = files.slice(0, 7);
  second["files"] = files.slice(7);
  row(report["details"])["batches"] = [first, second];
  assertFormatReport(report, files);
});
void test("literal formatter invokes only the marker1 public API with the full literal census", async () => {
  const { report, files } = formatFixture();
  const signal = new AbortController().signal;
  let calls = 0;
  const api = {
    formatFilesContractVersion: 1,
    runCommand(input: Row) {
      calls++;
      assert.deepEqual(input, {
        command: "format:check",
        cwd: "/TEST/producer",
        signal,
        formatFiles: files,
      });
      assert.notEqual(input["formatFiles"], files);
      return report;
    },
  };
  assert.equal(await runLiteralFormat(api, "/TEST/producer", files, signal), report);
  assert.equal(calls, 1);
  for (const marker of [undefined, 0, 2, "1"]) {
    await assert.rejects(
      runLiteralFormat(
        { ...api, formatFilesContractVersion: marker },
        "/TEST/producer",
        files,
        signal,
      ),
    );
  }
  await assert.rejects(
    runLiteralFormat({ ...api, runCommand: null }, "/TEST/producer", files, signal),
  );
  assert.equal(calls, 1);
});
for (const [scope, field, invalid] of [
  ["report", "command", "lint"],
  ["report", "status", "failed"],
  ["report", "exitCode", 1],
  ["report", "durationMs", -1],
  ["report", "durationMs", Number.NaN],
  ["details", "schemaVersion", 2],
  ["details", "completed", false],
  ["details", "sourceBytesUnchanged", false],
  ["details", "sourceBytesUnchanged", null],
  ["details", "failure", "TOOLCHAIN_CANCELLED"],
  ["details", "retainedControlDirectory", "/TEST/retained"],
  ["details", "requested", []],
  ["details", "validated", []],
  ["details", "attempted", []],
  ["details", "batches", []],
  ["batch", "completed", false],
  ["batch", "files", []],
  ["batch", "result", null],
  ["result", "exitCode", 1],
  ["result", "signal", "SIGTERM"],
  ["result", "stdout", null],
  ["result", "stderr", null],
  ["facts", "initiatingCause", "deadline"],
  ["facts", "completionRequestedBeforeExitObservation", true],
  ["facts", "observedExit", { exitCode: 1, signal: null }],
  ["facts", "outputBounded", false],
  ["facts", "incompleteCustody", true],
  ["facts", "lateFailureCodes", ["TEST_LATE_FAILURE"]],
] as const) {
  void test(`literal formatter rejects ${scope}.${field}=${JSON.stringify(invalid)}`, () => {
    const { report, files } = formatFixture();
    const batch = formatBatch(report);
    const result = row(batch["result"]);
    const target = {
      report,
      details: row(report["details"]),
      batch,
      result,
      facts: row(result["facts"]),
    }[scope];
    target[field] = invalid;
    assert.throws(() => {
      assertFormatReport(report, files);
    });
  });
}
for (const field of ["requested", "validated", "attempted"]) {
  void test("literal formatter rejects " + field + " census digest drift", () => {
    const { report, files } = formatFixture();
    row(row(report["details"])["digests"])[field] = "0".repeat(64);
    assert.throws(() => {
      assertFormatReport(report, files);
    });
  });
}
void test("literal formatter refuses partial, repeated, reordered and foreign batch coverage", () => {
  const { files } = formatFixture();
  for (const invalid of [
    files.slice(1),
    [...files, files[0]],
    files.toReversed(),
    [...files.slice(1), "TEST-foreign.ts"],
  ]) {
    const { report } = formatFixture();
    formatBatch(report)["files"] = invalid;
    assert.throws(() => {
      assertFormatReport(report, files);
    });
  }
});
