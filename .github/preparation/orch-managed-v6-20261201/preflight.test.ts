import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { acceptedAuthority, assertBinding, assertLive, row } from "./preflight.ts";

function json(name: string): unknown {
  const value: unknown = JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8"));
  return value;
}
const retained = assertBinding(json("./binding.json"));
const target = row(json("./inputs/qualified-target.json"));
const originalAuthority = structuredClone(retained["executionAuthority"]);
function fixturePolicy() {
  return {
    repositories: [
      {
        repository: "agent-teams-ai/agent-teams-orchestrator",
        repository_id: 1310245598,
        cohort_binding_status: "rollout_pending",
        desired_cohort_id: "docs-2026-11-29-orchestrator-v6",
        desired_cohort_generation: 3,
        observed_cohort_id: "docs-2026-10-03-stable31",
        observed_cohort_generation: 2,
        v3_qualification_coordinates: {
          profile_schema_version: 4,
          cohort_schema_version: 3,
          managed_state_schema_version: 3,
          receipt_schema_version: 1,
          execution_envelope_schema_version: 1,
          evidence_class: "cohort-v3-supporting-canary",
        },
      },
    ],
  };
}
function entryVersions(coordinate: { path: string; blob: string; revision: string }) {
  const entry = {
    path: coordinate.path,
    type: "blob",
    mode: "100644",
    sha: coordinate.blob,
    size: 1234,
  };
  return {
    recordedRevision: coordinate.revision,
    recorded: structuredClone(entry),
    selection: structuredClone(entry),
    current: structuredClone(entry),
  };
}

function fixture() {
  const binding = structuredClone(retained);
  // Synthetic positive preflight data only; the checked-in execution binding is null.
  binding["executionAuthority"] = {
    revision: "1".repeat(40),
    policyBlob: "2".repeat(40),
    registryBlob: "3".repeat(40),
    selectionHeadRevision: "4".repeat(40),
    selectionMergeRevision: "5".repeat(40),
    selectionAuthorityBlob: "6".repeat(40),
    revokedAuthorityBlob: "7".repeat(40),
    revocationHeadRevision: "8".repeat(40),
    selectionPullNumber: 987654,
    selectionPullId: 987654321,
    revocationPullNumber: 987655,
    revocationPullId: 987654322,
  };
  const policy = fixturePolicy();
  const registry = {
    cohorts: [structuredClone(target["cohort"])],
    events: [structuredClone(target["qualifiedEvent"])],
  };
  const grant = {
    id: "synthetic-orch-selection",
    state: "active",
    valid_from: "2026-12-01T01:00:00Z",
    expires_at: "2026-12-02T01:00:00Z",
    controller: { repository: "agent-teams-ai/.github", repository_id: 1316243981 },
    pull_number: 987654,
    pull_id: 987654321,
    head_ref: "synthetic-orch-selection",
    operation: {
      kind: "selection",
      repository_id: 1310245598,
      before_policy_blob: "e".repeat(40),
      after_policy_blob: "2".repeat(40),
      registry_blob: "3".repeat(40),
      exceptions_blob: "d".repeat(40),
      target: {
        cohort: structuredClone(target["cohort"]),
        qualified_event: structuredClone(target["qualifiedEvent"]),
      },
    },
    incident: {
      repository: "agent-teams-ai/agent-teams-orchestrator",
      repository_id: 1310245598,
      source_head: "88e3d6081055b3d16b0369197729adab2fa2867d",
      source_tree: "539571f60c2576af3ba427d8220923bc592f5637",
      runner_revision: "b30455e32cf5d54ade6d8301637701347e4ce57c",
    },
    proof: {
      revision: "b".repeat(40),
      path: "governance/evidence/docs-b304-policy-transition/orch.json",
      blob: "c".repeat(40),
    },
    verifier_source: {
      revision: "9".repeat(40),
      path: "scripts/docs-b304-policy-transition.ts",
      blob: "a".repeat(40),
    },
    owner_decision: {
      comment_id: 987654,
      actor_id: 123456,
      actor_login: "synthetic-owner",
      body_digest: "sha256:" + "a".repeat(64),
    },
  };
  const before = {
    schema_version: 1,
    runtime: null as unknown,
    token: null as unknown,
    ef: null as unknown,
    orch: grant,
  };
  const after = structuredClone(before);
  after.orch.state = "revoked";
  const observed = {
    centralBranch: { name: "main", protected: true, commit: { sha: "1".repeat(40) } },
    consumerBranch: {
      name: "main",
      protected: true,
      commit: { sha: "88e3d6081055b3d16b0369197729adab2fa2867d" },
    },
    candidate: {
      number: 111,
      state: "open",
      head: {
        sha: "08a29746ab0bf244a1978f3a72713a902a45286c",
        repo: { full_name: "agent-teams-ai/agent-teams-orchestrator" },
      },
      base: { sha: "88e3d6081055b3d16b0369197729adab2fa2867d" },
    },
    selection: {
      id: 987654321,
      number: 987654,
      state: "closed",
      merged: true,
      merge_commit_sha: "5".repeat(40),
      head: {
        sha: "4".repeat(40),
        ref: "synthetic-orch-selection",
        repo: { full_name: "agent-teams-ai/.github" },
      },
      base: { ref: "main", repo: { full_name: "agent-teams-ai/.github" } },
    },
    revocation: {
      id: 987654322,
      number: 987655,
      state: "closed",
      merged: true,
      merge_commit_sha: "1".repeat(40),
      changed_files: 1,
      head: {
        sha: "8".repeat(40),
        ref: "synthetic-orch-revoke",
        repo: { full_name: "agent-teams-ai/.github" },
      },
      base: { ref: "main", repo: { full_name: "agent-teams-ai/.github" } },
    },
    selectionToRevocation: {
      baseRevision: "5".repeat(40),
      headRevision: "1".repeat(40),
      comparison: {
        status: "ahead",
        behind_by: 0,
        ahead_by: 1,
        base_commit: { sha: "5".repeat(40) },
        merge_base_commit: { sha: "5".repeat(40) },
        files: [{ filename: "governance/docs-b304-policy-transition.json", status: "modified" }],
      },
    },
    policy,
    registry,
    selectionPolicy: structuredClone(policy),
    selectionRegistry: structuredClone(registry),
    selectionAuthority: before,
    revokedAuthority: after,
    retainedSources: {
      proof: entryVersions(grant.proof),
      verifier_source: entryVersions(grant.verifier_source),
    },
  };
  return { binding, observed };
}

void test("unbound producer refuses execution and inspect makes no completion claim", () => {
  assert.throws(
    () => acceptedAuthority({ ...retained, executionAuthority: null }),
    /No accepted Central selection/u,
  );
  const cli = fileURLToPath(new URL("./preflight.ts", import.meta.url));
  const inspected = spawnSync(process.execPath, [cli, "inspect"], {
    encoding: "utf8",
    timeout: 10000,
  });
  assert.equal(inspected.status, 0, inspected.stderr);
  const value: unknown = JSON.parse(inspected.stdout);
  assert.equal(row(value)["executionAuthorized"], false);
});
void test("synthetic merged selection then restrictive revocation retains exact qualification and current candidate", () => {
  const { binding, observed } = fixture();
  assertLive(binding, target, observed);
  assert.deepEqual(retained["executionAuthority"], originalAuthority);
});

for (const [name, edit] of [
  [
    "unmerged selection",
    (f) => {
      f.observed.selection.merged = false;
    },
  ],
  [
    "wrong selection head",
    (f) => {
      f.observed.selection.head.sha = "9".repeat(40);
    },
  ],
  [
    "wrong selection PR",
    (f) => {
      f.observed.selection.id += 1;
    },
  ],
  [
    "moving authority",
    (f) => {
      f.observed.centralBranch.commit.sha = "9".repeat(40);
    },
  ],
  [
    "unprotected authority",
    (f) => {
      f.observed.centralBranch.protected = false;
    },
  ],
  [
    "moving consumer main",
    (f) => {
      f.observed.consumerBranch.commit.sha = "9".repeat(40);
    },
  ],
  [
    "stale current candidate",
    (f) => {
      f.observed.candidate.head.sha = "9".repeat(40);
    },
  ],
  [
    "unselected registry-only v6",
    (f) => {
      row(f.observed.policy.repositories[0])["desired_cohort_id"] =
        "docs-2026-11-27-orchestrator-v3";
      f.observed.selectionPolicy = structuredClone(f.observed.policy);
    },
  ],
  [
    "rewritten observation",
    (f) => {
      row(f.observed.policy.repositories[0])["observed_cohort_generation"] = 3;
      f.observed.selectionPolicy = structuredClone(f.observed.policy);
    },
  ],
  [
    "later lifecycle event",
    (f) => {
      row(f.observed.registry.events[0])["state"] = "CANARY";
      f.observed.selectionRegistry = structuredClone(f.observed.registry);
    },
  ],
  [
    "substituted controller",
    (f) => {
      row(f.binding["target"])["controllerVersion"] = "0.10.1";
    },
  ],
  [
    "dropped quality identities",
    (f) => {
      row(f.binding["candidate"])["requiredQualityIdentities"] = 18;
    },
  ],
  [
    "unrelated source checkout",
    (f) => {
      row(f.binding["consumer"])["sourceRevision"] = "9".repeat(40);
    },
  ],
  [
    "authority input override",
    (f) => {
      row(f.binding["executionAuthority"])["override"] = true;
    },
  ],
  [
    "unrevoked ORCH grant",
    (f) => {
      f.observed.revokedAuthority.orch.state = "active";
    },
  ],
  [
    "wrong revocation PR",
    (f) => {
      f.observed.revocation.number += 1;
    },
  ],
  [
    "unmerged revocation",
    (f) => {
      f.observed.revocation.merged = false;
    },
  ],
  [
    "changed revocation head",
    (f) => {
      f.observed.revocation.head.sha = "a".repeat(40);
    },
  ],
  [
    "selection outside revocation ancestry",
    (f) => {
      f.observed.selectionToRevocation.comparison.merge_base_commit.sha = "a".repeat(40);
    },
  ],
  [
    "diverged revocation",
    (f) => {
      f.observed.selectionToRevocation.comparison.status = "diverged";
    },
  ],
  [
    "collateral revocation path",
    (f) => {
      f.observed.selectionToRevocation.comparison.files.push({
        filename: "scripts/another-source.ts",
        status: "modified",
      });
    },
  ],
  [
    "policy mutation after selection",
    (f) => {
      row(f.observed.policy.repositories[0])["observed_cohort_generation"] = 3;
    },
  ],
  [
    "registry mutation after selection",
    (f) => {
      row(f.observed.registry.events[0])["state"] = "CANARY";
    },
  ],
  [
    "rewritten revocation record",
    (f) => {
      f.observed.revokedAuthority.orch.expires_at = "2026-12-03T01:00:00Z";
    },
  ],
  [
    "another active grant",
    (f) => {
      f.observed.selectionAuthority.ef = { state: "active" };
      f.observed.revokedAuthority.ef = { state: "active" };
    },
  ],
  [
    "changed current verifier",
    (f) => {
      f.observed.retainedSources.verifier_source.current.sha = "f".repeat(40);
    },
  ],
  [
    "changed recorded verifier",
    (f) => {
      f.observed.retainedSources.verifier_source.recorded.sha = "f".repeat(40);
    },
  ],
  [
    "changed proof custody",
    (f) => {
      f.observed.retainedSources.proof.current.mode = "120000";
    },
  ],
  [
    "foreign grant target",
    (f) => {
      row(f.observed.selectionAuthority.orch.operation.target.cohort)["cohort_id"] = "foreign";
      f.observed.revokedAuthority.orch.operation.target = structuredClone(
        f.observed.selectionAuthority.orch.operation.target,
      );
    },
  ],
  [
    "dropped IAM direction",
    (f) => {
      row(f.binding["candidate"])["iamDirections"] = 17;
    },
  ],
] satisfies readonly [string, (f: ReturnType<typeof fixture>) => void][]) {
  void test("producer preflight refuses " + name, () => {
    const f = fixture();
    edit(f);
    assert.throws(() => {
      assertLive(f.binding, target, f.observed);
    });
  });
}
