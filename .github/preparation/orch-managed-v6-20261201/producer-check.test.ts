import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { row, type Row } from "./preflight-contract.ts";
import { sha256 } from "./host-contract.ts";
import { changedGate, contractRun, producerGuard, publishedInputs } from "./producer-check.ts";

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
