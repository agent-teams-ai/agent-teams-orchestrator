# Orchestrator v6 physical lifecycle preparation

This is an inert preservation branch for the existing Docs/Foundation migration
in Orchestrator #111. Its exact parent is
`853c4820af50fd5a1e4b12713abf6def8c9d5d1d`, tree
`65e774c9116b914b90e3e0838c0ad0bd83b7f75d`.
The prepared physical lifecycle has not executed. Central Q revision and tree
remain `null` in [the selection template](expected-selection.template.json).

The nine reviewed payload files are stored at their eventual repository paths
under `.github/scripts/` and `.github/inputs/`. Their bytes are unchanged from
the reviewed local preparation. The workflow remains
[workflow.template.yml](workflow.template.yml) in this preparation directory;
no executable lifecycle workflow is added under `.github/workflows/`.
This branch creates no PR and does not update #111.

## Exact inputs

| Input | Value |
| --- | --- |
| Preparation branch | `prep/orchestrator-managed-v6-20261201` |
| Later physical test branch | `test/orchestrator-managed-v6-20261201` |
| Current incident source main | `88e3d6081055b3d16b0369197729adab2fa2867d` |
| Physical source revision | `1d6a1de8e8ce8767e306077fbf509654177d1eca` |
| Physical source tree | `17d79051b5a9aa22d165b716a012f10de0a952da` |
| Host input (#111) | `853c4820af50fd5a1e4b12713abf6def8c9d5d1d` |
| Target cohort | `docs-2026-11-29-orchestrator-v6` |
| Cohort record digest | `sha256:ba7404460d532f93d3f4802da3be3269a0beb43d5947d12da610f27cd7c1c830` |
| QUALIFIED event | `sha256:809e2e874afe183455a444337b3012592c74c38c22f6f9946a5e28f3700e0663` |
| Reusable workflow | `b83d72c9bf53226700e40af6a167672602390c7c` |
| Runtime closure | `sha256:938fba792075fc24c8f276023107110ef59358a36e16ee16a607ba0fb7589325` |
| Physical selected lock | `sha256:31e45d7035395b20e960c283f9a7b84413174431099006ff54cd5ee426d46c43` |
| Physical lock Git blob | `ec140d5e17b23f571ca8582a37397b472fd0066d` (320744 bytes) |
| Controller | Published `@agent-teams/docs-protocol-agent-teams@0.9.0` |
| Controller build | `sha256:a2cf460f245da6ebcdb6b4afdba19dfa78997f774ab7ce64d3e10952aada9cd4` |
| RM 0.5.2 build | `sha256:89c1df01b0fd3ea5d8db6adf51fa65a92f8509aaffde78217cb31a2c9084e8e1` |
| Harness input binding | `sha256:f785cec6bdd64eeb1a4587643260be7685a0aff85a3cea3050e2943383d78b51` |

The physical source is the published child of main88 containing the resolved
foreign dependency lock refresh. It is distinct from both the incident source
and Host input. The selected lock preserves 1016 foreign snapshots and contains
90 managed snapshots without collisions.

## Retained local checks

[provenance.json](provenance.json) contains exact payload Git blobs/SHA256,
source URLs, and the original local preflight reports. Those reports retain
their historical workspace-relative paths; no workspace dependencies are
required to interpret the recorded identities.

- All 582 installed adapter files and 353 Repository Mutation files matched the
  published archive census. No installed package files were edited.
- Published controller 0.9 accepted the physical lock through
  `assertManagedRestorationLockScope`; its qualification lock observer returned
  the exact v6 closure digest.
- The Host preflight matched 18 complete text preimages across seven files on
  exact #111 head853. Research implementation and native matrix cases remain
  unchanged. Physical projection preserves the source Host Node range; the
  separately owned Host integration selects
  `>=24.22.3 <25 || >=26.12.1 <27`.
- Bash and JavaScript syntax, embedded scripts, immutable workflow action
  references, and strict TypeScript 7.0.2 renderer checks passed locally.
  The renderer refuses an unfilled authority before creating an output file.

These checks are preparation evidence, not live physical execution or Central
qualification. No resulting-main observations or future receipts are asserted.

## Prepared execution

The future workflow uses an exclusive disposable root and installs the fixed
external controller with `npm ci` and ignored lifecycle scripts.

1. **A:** real preparation, a real completion-write `EACCES`, fresh-process
   resume, then exact original restoration with source-byte and mode checks.
2. **B:** fresh preparation/finalization, ordinary local commit of exactly seven
   managed paths, then committed restoration using the actual revision/tree and
   selection proof.
3. **C:** fresh preparation/finalization and export of actual assets, outputs,
   receipts, proof digests and observations.
4. **Host:** a separate exact853 checkout consumes C output, verifies all nine
   managed outcomes and frozen generated assets, then performs separately
   recorded package/workspace/lock reconciliation and real public Docs checks.
   The derived candidate is exported for review.

The observer requires explicit `E2E_EXPECTED_AUTHORITY_REVISION` and
`E2E_EXPECTED_AUTHORITY_TREE`. It checks current protected Central main before
and after every actual managed invocation; authority movement fails the attempt.
The published CLI retains its original anonymous authority requests. The
read-only observer token stays in a non-exported shell variable. The inherited
110-minute timeout and absence of managed-operation retries remain unchanged.

## Activation after completed Central Q

1. Finish the actual protected Central source installation and finite
   Orchestrator archive/authorization/selection operation. Record its real
   resulting protected revision and tree. This preparation does not select a
   source-successor version or invent those operation results.
2. Create the separate physical test branch from this preserved preparation
   commit. Keep the executable nine-file payload unchanged unless a real
   execution identifies a necessary correction.
3. Copy `expected-selection.template.json` to a working JSON outside this
   preserved preparation. Fill actual source/operation evidence as observed,
   including `orchestratorQ.currentProtectedAuthorityRevision` and
   `orchestratorQ.currentProtectedAuthorityTree`. Future execution fields stay
   null. The generic source-chain fields intentionally do not preselect V14/V15.
4. From the repository root, render the future workflow using Node 24 or 26:

   ```sh
   node .github/preparation/orchestrator-managed-v6/render-workflow.ts \
     /absolute/path/completed-selection.json \
     .github/workflows/orchestrator-managed-lifecycle.yml
   ```

   The renderer resolves its template relative to itself, accepts only explicit
   immutable authority SHA/tree literals, and refuses to overwrite an output.
   Its standalone `package.json` declares module semantics; its strict
   `tsconfig.json` uses the checked-out repository's normal Node type resolution.
5. Review that rendered file and push the dedicated test branch only while the
   selected Central SHA/tree remain current. The workflow selects its exact
   push SHA as harness, source1d6 as consumer and head853 as Host.
6. Inspect original physical and Host artifacts. Apply the exported candidate
   to #111 only after real success, then run final-head required checks and
   update the migration narrative from observed evidence. Existing head853
   research success does not certify a later integrated HEAD.
7. Complete the protected consumer merge, successful resulting-main Docs run,
   Central observed binding and separate CANARY transition with actual evidence.

This preparation covers Orchestrator v6 with adapter 0.9.0. It does not adopt the
independent EF rollout or package 0.10.1. The #496 concurrency-policy change is
not required for completing this Orchestrator selection before an EF wave.

## Primary sources

- [Orchestrator #111](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/111)
- [Exact physical source](https://github.com/agent-teams-ai/agent-teams-orchestrator/commit/1d6a1de8e8ce8767e306077fbf509654177d1eca)
- [Retained harness source](https://github.com/agent-teams-ai/agent-teams-orchestrator/tree/c29a5b3d4dbe4beabfc0e5acc1d026eeedc54a14/.github/scripts)
- [Earlier v6 Host preparation](https://github.com/agent-teams-ai/agent-teams-orchestrator/tree/af4f1d32186383e2efef45a7594bb6bb92b845f3/.github/preparation/iam-orch-successor-host)
- [v6 registry snapshot](https://github.com/agent-teams-ai/.github/blob/6621fe57f25f4fbb44afb81733b6edaba2495832/governance/docs-qualified-cohorts.json)
- [Published adapter 0.9 source](https://github.com/agent-teams-ai/engineering-foundation/tree/9285758e4bfb0bec9e67d8577162a34c158ef3ca/packages/docs-protocol-agent-teams)
