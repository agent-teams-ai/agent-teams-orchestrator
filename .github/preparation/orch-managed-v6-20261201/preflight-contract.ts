import assert from "node:assert/strict";

export type Row = Record<string, unknown>;
export function callable(value: unknown): value is (input: Row) => unknown {
  return typeof value === "function";
}
export const repository = "agent-teams-ai/agent-teams-orchestrator";
export const central = "agent-teams-ai/.github";
const main = "88e3d6081055b3d16b0369197729adab2fa2867d";
export const candidate = "853c4820af50fd5a1e4b12713abf6def8c9d5d1d";
const cohort = "docs-2026-11-29-orchestrator-v6";
export const policyPath = "governance/docs-protocol-policy-v2.json";
export const registryPath = "governance/docs-qualified-cohorts.json";
export const authorityPath = "governance/docs-b304-policy-transition.json";
export const verifierPath = "scripts/docs-b304-policy-transition.ts";
export const proofPath = "governance/evidence/docs-b304-policy-transition/orch.json";
function mapping(value: unknown): value is Row {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
export function row(value: unknown): Row {
  assert(mapping(value), "Expected an object");
  return value;
}
function closed(value: unknown, keys: readonly string[]): Row {
  const result = row(value);
  assert.deepEqual(Object.keys(result).toSorted(), [...keys].toSorted());
  return result;
}
export function rows(value: unknown): Row[] {
  assert(Array.isArray(value));
  return value.map(row);
}
export function text(value: unknown): string {
  assert(typeof value === "string" && value.length > 0);
  return value;
}
export function sha(value: unknown): string {
  const result = text(value);
  assert.match(result, /^(?!0{40}$)[0-9a-f]{40}$/u, "An actual immutable SHA is required");
  return result;
}
export function positive(value: unknown): number {
  assert(typeof value === "number" && Number.isSafeInteger(value) && value > 0);
  return value;
}

export function assertBinding(value: unknown): Row {
  const binding = row(value),
    consumer = row(binding["consumer"]),
    target = row(binding["target"]),
    pull = row(binding["candidate"]);
  assert.equal(binding["schemaVersion"], 1);
  assert.equal(binding["scope"], "INERT_MANAGED_LIFECYCLE_PREPARATION");
  assert.deepEqual(consumer, {
    repository,
    repositoryId: 1310245598,
    mainRevision: main,
    sourceRevision: "1d6a1de8e8ce8767e306077fbf509654177d1eca",
    sourceTree: "17d79051b5a9aa22d165b716a012f10de0a952da",
    sourceLockSha256: "0ebee389b33d6ee41beb3f4a3dd28e20f956c177b17a2911d5a812160ea07044",
  });
  assert.match(text(consumer["sourceLockSha256"]), /^[0-9a-f]{64}$/u);
  assert.equal(pull["pullNumber"], 111);
  assert.equal(pull["headRevision"], candidate);
  assert.equal(pull["headTree"], "65e774c9116b914b90e3e0838c0ad0bd83b7f75d");
  assert.equal(pull["headRef"], "docs/iam-selected-directions-20261126");
  assert.equal(pull["requiredQualityIdentities"], 22);
  assert.equal(pull["iamDirections"], 18);
  assert.equal(target["cohortId"], cohort);
  assert.equal(target["controllerVersion"], "0.9.0");
  assert.equal(
    target["controllerArchiveSha256"],
    "4ae3d8225d8f326f92c55f94b6d5c853b93f4d9783ef7be4ec7d8c23c68683ec",
  );
  assert.equal(
    target["controllerIntegrity"],
    "sha512-H13b1TqJhzPGysaRmkGxqw0VdajjYdJW+LLTVDi+1s8vmo2RmMiZkedOWkF4EGb8Ft+PVHPSnAlD7xFfVAtZ4Q==",
  );
  assert.equal(
    target["recordDigest"],
    "sha256:ba7404460d532f93d3f4802da3be3269a0beb43d5947d12da610f27cd7c1c830",
  );
  assert.equal(
    target["qualifiedEventDigest"],
    "sha256:809e2e874afe183455a444337b3012592c74c38c22f6f9946a5e28f3700e0663",
  );
  assert.equal(
    target["runtimeClosureDigest"],
    "sha256:938fba792075fc24c8f276023107110ef59358a36e16ee16a607ba0fb7589325",
  );
  assert.equal(target["node24"], "24.22.3");
  assert.equal(target["node26"], "26.12.1");
  assert.equal(target["sourcePnpm"], "11.18.0");
  assert.equal(target["targetPnpm"], "11.20.0");
  assert.equal(
    row(row(binding["inputs"])["selected-target-lock.yaml"])["sha256"],
    "bd660f782de0d4fa0c17d1943433e1de11f403531bab405c29651bded81a406c",
  );
  assert.equal(
    row(row(binding["inputs"])["published-runtime-census.json"])["sha256"],
    "bed15763d69a54276b4fc5ac7a684b025c3c32170eac9a0bbc860489f1e36595",
  );
  assert.deepEqual(binding["sameRootHost"], {
    hostLockSha256: "77a24b55d77260ef73c39eeee692ac4be72155a32967d0696a75c97af16cbe2d",
    hostChangeSetSha256: "57c066675c6eb33d819956d60db5caa928c64e3b6bb01571e89479b4e2be1414",
    hostRetargetsSha256: "5bf68f60257ff98ff85dd42126410f6cf9ffd5903ff66144168c696df0c00429",
    postgresMajor: 16,
    nodeVersions: ["26.12.1", "24.22.3"],
    sourceDeltaPaths: 60,
    retargetPaths: 5,
    fullRepositoryCommand: ["pnpm", "check"],
    requiresActualC: true,
    reusePhysicalConsumerRoot: true,
    hostedHostPassed: false,
  });
  assert.deepEqual(binding["claims"], {
    hostedLifecyclePassed: false,
    qualificationAccepted: false,
    authoritySelected: false,
    candidateImported: false,
    consumerMainMerged: false,
  });
  return binding;
}

export function acceptedAuthority(binding: Row): Row {
  assert(
    binding["executionAuthority"] !== null,
    "No accepted Central selection is bound: producer execution remains unavailable",
  );
  const authority = closed(binding["executionAuthority"], [
    "policyBlob",
    "registryBlob",
    "revocationHeadRevision",
    "revocationPullId",
    "revocationPullNumber",
    "revokedAuthorityBlob",
    "revision",
    "selectionAuthorityBlob",
    "selectionHeadRevision",
    "selectionMergeRevision",
    "selectionPullId",
    "selectionPullNumber",
  ]);
  for (const key of [
    "revision",
    "policyBlob",
    "registryBlob",
    "selectionHeadRevision",
    "selectionMergeRevision",
    "selectionAuthorityBlob",
    "revokedAuthorityBlob",
    "revocationHeadRevision",
  ]) {
    sha(authority[key]);
  }
  for (const key of [
    "selectionPullId",
    "selectionPullNumber",
    "revocationPullId",
    "revocationPullNumber",
  ]) {
    positive(authority[key]);
  }
  assert.notEqual(authority["revision"], authority["selectionMergeRevision"]);
  assert.notEqual(authority["selectionPullId"], authority["revocationPullId"]);
  assert.notEqual(authority["selectionPullNumber"], authority["revocationPullNumber"]);
  assert.notEqual(authority["selectionAuthorityBlob"], authority["revokedAuthorityBlob"]);
  return authority;
}

function mergedPull(
  value: unknown,
  expected: { number: unknown; id: unknown; head: unknown; merge: unknown },
): Row {
  const pull = row(value);
  assert.equal(pull["number"], expected.number);
  assert.equal(pull["id"], expected.id);
  assert.equal(pull["state"], "closed");
  assert.equal(pull["merged"], true, "The exact operation PR must be actually merged");
  assert.equal(pull["merge_commit_sha"], expected.merge);
  assert.equal(row(pull["head"])["sha"], expected.head);
  assert.equal(row(row(pull["head"])["repo"])["full_name"], central);
  assert.equal(row(pull["base"])["ref"], "main");
  assert.equal(row(row(pull["base"])["repo"])["full_name"], central);
  return pull;
}

function retainedEntry(value: unknown, path: string, expectedBlob: unknown, limit: number): void {
  const entry = row(value);
  assert.equal(entry["path"], path);
  assert.equal(entry["type"], "blob");
  assert.equal(entry["mode"], "100644");
  assert.equal(entry["sha"], sha(expectedBlob));
  assert(positive(entry["size"]) <= limit);
}

function revokedSelection(authority: Row, expected: Row, observed: Row): void {
  const selection = mergedPull(observed["selection"], {
    number: authority["selectionPullNumber"],
    id: authority["selectionPullId"],
    head: authority["selectionHeadRevision"],
    merge: authority["selectionMergeRevision"],
  });
  const revocation = mergedPull(observed["revocation"], {
    number: authority["revocationPullNumber"],
    id: authority["revocationPullId"],
    head: authority["revocationHeadRevision"],
    merge: authority["revision"],
  });
  assert.equal(revocation["changed_files"], 1);
  const history = row(observed["selectionToRevocation"]);
  assert.equal(history["baseRevision"], authority["selectionMergeRevision"]);
  assert.equal(history["headRevision"], authority["revision"]);
  const comparison = row(history["comparison"]);
  assert.equal(comparison["status"], "ahead");
  assert.equal(comparison["behind_by"], 0);
  positive(comparison["ahead_by"]);
  assert.equal(row(comparison["base_commit"])["sha"], authority["selectionMergeRevision"]);
  assert.equal(
    row(comparison["merge_base_commit"])["sha"],
    authority["selectionMergeRevision"],
    "Selection is not an ancestor of revocation",
  );
  const changed = rows(comparison["files"]);
  assert.equal(changed.length, 1, "Revocation may change only the authority document");
  assert.equal(row(changed[0])["filename"], authorityPath);
  assert.equal(row(changed[0])["status"], "modified");
  assert.equal(row(changed[0])["previous_filename"], undefined);
  assert.deepEqual(
    observed["selectionPolicy"],
    observed["policy"],
    "Selected policy must survive revocation unchanged",
  );
  assert.deepEqual(
    observed["selectionRegistry"],
    observed["registry"],
    "Qualified registry must survive revocation unchanged",
  );
  const keys = ["schema_version", "runtime", "token", "ef", "orch"];
  const before = closed(observed["selectionAuthority"], keys);
  const after = closed(observed["revokedAuthority"], keys);
  assert.equal(before["schema_version"], 1);
  const grant = closed(before["orch"], [
    "id",
    "state",
    "valid_from",
    "expires_at",
    "controller",
    "pull_number",
    "pull_id",
    "head_ref",
    "operation",
    "incident",
    "proof",
    "verifier_source",
    "owner_decision",
  ]);
  assert.equal(grant["state"], "active");
  assert.deepEqual(
    after,
    { ...before, orch: { ...grant, state: "revoked" } },
    "Revocation preserves the complete original record",
  );
  for (const slot of ["runtime", "token", "ef"]) {
    assert(
      before[slot] === null || row(before[slot])["state"] === "revoked",
      "No recovery grant may remain active",
    );
  }
  assert.match(text(grant["id"]), /^[a-z0-9][a-z0-9-]{0,79}$/u);
  const start = Date.parse(text(grant["valid_from"])),
    end = Date.parse(text(grant["expires_at"]));
  assert(
    Number.isFinite(start) && Number.isFinite(end) && end > start && end - start <= 7 * 86400000,
  );
  assert.deepEqual(grant["controller"], { repository: central, repository_id: 1316243981 });
  assert.equal(grant["pull_number"], authority["selectionPullNumber"]);
  assert.equal(grant["pull_id"], authority["selectionPullId"]);
  assert.equal(grant["head_ref"], row(selection["head"])["ref"]);
  const operation = closed(grant["operation"], [
    "kind",
    "repository_id",
    "before_policy_blob",
    "after_policy_blob",
    "registry_blob",
    "exceptions_blob",
    "target",
  ]);
  assert.equal(operation["kind"], "selection");
  assert.equal(operation["repository_id"], 1310245598);
  assert.equal(operation["after_policy_blob"], authority["policyBlob"]);
  assert.equal(operation["registry_blob"], authority["registryBlob"]);
  assert.notEqual(sha(operation["before_policy_blob"]), operation["after_policy_blob"]);
  sha(operation["exceptions_blob"]);
  assert.deepEqual(operation["target"], {
    cohort: expected["cohort"],
    qualified_event: expected["qualifiedEvent"],
  });
  assert.deepEqual(grant["incident"], {
    repository,
    repository_id: 1310245598,
    source_head: main,
    source_tree: "539571f60c2576af3ba427d8220923bc592f5637",
    runner_revision: "b30455e32cf5d54ade6d8301637701347e4ce57c",
  });
  const sourceFiles = row(observed["retainedSources"]);
  for (const [key, path, limit] of [
    ["proof", proofPath, 2 * 1024 * 1024],
    ["verifier_source", verifierPath, 1024 * 1024],
  ] as const) {
    const coordinate = closed(grant[key], ["revision", "path", "blob"]);
    sha(coordinate["revision"]);
    assert.equal(coordinate["path"], path);
    const versions = row(sourceFiles[key]);
    assert.equal(versions["recordedRevision"], coordinate["revision"]);
    for (const version of ["recorded", "selection", "current"]) {
      retainedEntry(versions[version], path, coordinate["blob"], limit);
    }
  }
  const owner = closed(grant["owner_decision"], [
    "comment_id",
    "actor_id",
    "actor_login",
    "body_digest",
  ]);
  positive(owner["comment_id"]);
  positive(owner["actor_id"]);
  assert.match(text(owner["actor_login"]), /^[A-Za-z0-9-]+$/u);
  assert.match(text(owner["body_digest"]), /^sha256:[0-9a-f]{64}$/u);
}

export function assertLive(binding: Row, expected: Row, observed: Row): void {
  const authority = acceptedAuthority(assertBinding(binding));
  const branch = row(observed["centralBranch"]),
    sourceBranch = row(observed["consumerBranch"]);
  assert.equal(branch["name"], "main");
  assert.equal(branch["protected"], true);
  assert.equal(
    row(branch["commit"])["sha"],
    authority["revision"],
    "Central moved after accepted selection",
  );
  assert.equal(sourceBranch["name"], "main");
  assert.equal(sourceBranch["protected"], true);
  assert.equal(row(sourceBranch["commit"])["sha"], main, "Consumer main moved");
  const pull = row(observed["candidate"]);
  assert.equal(pull["number"], 111);
  assert.equal(pull["state"], "open");
  assert.equal(row(pull["head"])["sha"], candidate, "Current candidate changed");
  assert.equal(row(row(pull["head"])["repo"])["full_name"], repository);
  assert.equal(row(pull["base"])["sha"], main);
  revokedSelection(authority, expected, observed);
  const policy = rows(row(observed["policy"])["repositories"]).filter(
    (item) => item["repository_id"] === 1310245598,
  );
  assert.equal(policy.length, 1);
  const entry = row(policy[0]);
  assert.equal(entry["repository"], repository);
  assert.equal(entry["cohort_binding_status"], "rollout_pending");
  assert.equal(
    entry["desired_cohort_id"],
    cohort,
    "Registry presence alone is not policy selection",
  );
  assert.equal(entry["desired_cohort_generation"], 3);
  assert.equal(entry["observed_cohort_id"], "docs-2026-10-03-stable31");
  assert.equal(entry["observed_cohort_generation"], 2);
  assert.deepEqual(entry["v3_qualification_coordinates"], {
    profile_schema_version: 4,
    cohort_schema_version: 3,
    managed_state_schema_version: 3,
    receipt_schema_version: 1,
    execution_envelope_schema_version: 1,
    evidence_class: "cohort-v3-supporting-canary",
  });
  const registry = row(observed["registry"]);
  assert.deepEqual(
    rows(registry["cohorts"]).filter((item) => item["cohort_id"] === cohort),
    [expected["cohort"]],
  );
  const events = rows(registry["events"]).filter((item) => item["cohort_id"] === cohort);
  assert.deepEqual(
    events.at(-1),
    expected["qualifiedEvent"],
    "Exact original qualification must remain current",
  );
}
