---
id: OD-027
type: open-decision
status: open
owner: work-coordination
summary: Define configurable Work lifecycle, workflow versioning, migrations, and task-view projections.
related:
  - ADR-0072
  - ADR-0020
  - architecture.context-map
  - domain.contexts.work-coordination
  - OD-006
  - OD-015
  - OD-019
  - OD-032
  - OD-048
  - research.proactive-work-and-assessment-boundaries-2026-12-13
---

# OD-027: Configurable Work Lifecycle

## Decision required

Define a user-configurable lifecycle model that supports custom Work states and
transitions without making Kanban columns, review overlays, Jira categories, or
runtime activity authoritative.

The decision must cover workflow definition and binding, published-version
identity, Task or Work pinning, transition guards and input validation,
post-commit actions, migration, task-view projections, external mappings, and
concurrent updates.

## Constraints

- Work Coordination remains the only authority that changes internal Work
  lifecycle.
- State names, colors, column positions, and external status names are not machine
  semantics.
- Runtime activity is an expiring evidence projection, not a Work status.
- Board, list, timeline, calendar, review queue, and external board views are
  projections or adapters.
- Transition execution uses expected Work revision and command idempotency.
- External effects run after commit through outbox/process-manager boundaries and
  cannot be rolled back as one distributed transaction.
- Published historical semantics cannot change silently for existing Work.
- Arbitrary user JavaScript cannot execute as an in-transaction domain guard.

## Options

| Alternative | Confidence /10 | Complexity /10 | Reliability /10 | Estimated production TS LOC |
|---|---|---|---|---|
| Immutable published revisions, declarative typed rules, controlled migration, and task-view projections | 8 | 8 | 9 | 3,500–9,000 |
| Mutable definitions, stable state IDs, and lazy reconciliation of active Work | 5 | 7 | 5 | 2,000–6,000 |
| Event-source workflow definitions and every Work lifecycle | 4 | 9 | 7 | 7,000–16,000 |

These planning judgments cover one bounded lifecycle publication, transition,
binding, and migration implementation over existing persistence and authority
ports. They exclude UI, tests, generated code, and a general automation platform;
the unresolved semantic kernel and migration rules make the ranges uncertain.
They are not measured capacity or reliability. This document changes no code.

The decision must also compare a fixed phase/category enum with orthogonal,
registered semantic traits. Fully arbitrary states without a small machine-readable
semantic kernel cannot safely drive scheduling, dependencies, terminal outcomes,
or automation.

## Current draft hypothesis

The strongest candidate separates authoring, publication, binding, lifecycle, and
migration:

```text
WorkflowDefinition          mutable draft
PublishedWorkflowRevision   immutable transition graph and rule set
WorkflowAlias               stable | preview | current
WorkflowBinding             scope and Work kind -> alias or exact revision
WorkLifecycle               exact revision, state ID, and Work revision
WorkflowMigrationPlan       source-to-target mappings and compatibility evidence
TaskView                    saved query, grouping, and layout projection
```

An alias resolves to an exact revision when new Work is created. Existing Work
keeps its exact revision until an explicit, dry-run migration succeeds. Migration
is not an ordinary transition and does not silently execute transition actions.
It is chunked, resumable, idempotent, conflict-aware, audited, and records an
explicit lifecycle-migrated fact.

Active orchestration execution cannot migrate implicitly with Work. It remains
pinned or first passes through quiesce, checkpoint, and replan. Exact rules for
migration while an active Run exists remain open.

`TaskView` is a candidate name for board, list, calendar, timeline, or review-queue
layout over the same Work. A view owns query and presentation preferences, never
Task lifecycle, assignment, or access grants. Human manual work and AI-assisted
work use the same Work authority; OD-048 owns their remaining participation and
assignment choices. No view or workflow requires an AR session for a human Task.

Candidate binding precedence is deliberately small and remains unaccepted:

```text
project default <- Work-kind override
```

The earlier workspace-default draft is removed: frontend Workspace navigation
and technical execution materialization are not defined policy scopes. OD-019
must resolve any additional scope before it enters binding precedence. Ambiguous
matches prevent publication. A Team selector needs a concrete non-overlapping
policy. Binding changes affect new Work; existing Work requires explicit rebind
or migration. A binding selects lifecycle semantics, not permission authority.

## Effective settings and upgrade behavior

Before freezing the first workflow settings API or UI, resolve these questions
within Work Coordination; a generic configuration service is not required:

- Which authorized view explains the effective value, owning scope, contributing
  binding or default, and exact published revision? Hidden policy or secret
  values must not leak through an explanation.
- When does a change apply: new Work, an explicit rebind, or a separately approved
  migration of existing Work? A current Run is not changed by editing a default.
- What does reset mean for this field: remove an override and inherit the current
  default, or select an explicitly named published revision? The operation must
  state its target and timing; those meanings cannot be silently interchangeable.
- How do absent values, an explicitly selected value equal to today's default,
  and an explicit clear survive an upgrade? Preserve the typed update semantics
  in [ADR-0020](../decisions/0020-typed-updates-and-etags.md); an upgrade cannot
  infer user intent from value equality.
- Which definition and binding revisions does a preview describe? Applying that
  preview must use those revisions or return a concurrency conflict requiring
  a refreshed preview. Previewed configuration never freezes authorization.
- What happens when a required definition, extension, or migration dependency is
  unavailable? Show the unresolved dependency and the owner's recovery path;
  do not silently select another lifecycle.

The minimum fixture uses one real binding: preview it, publish a new default,
and apply against the old expected revisions. The result must either preserve
the previewed resolution under the declared contract or reject the stale apply;
it cannot report one lifecycle and create Work with another. After an upgrade,
existing Work keeps its pinned revision, new Work uses the resolved binding,
and reset has its documented meaning. Exercise absent, explicit-default, and
clear separately. Exact precedence and migration choices remain open here.

## State semantics under evaluation

Only intrinsic lifecycle semantics should live on a state definition. The current
candidate is display metadata, terminal behavior, and an optional stable analytics
classification. The exact minimal semantic kernel remains unresolved.

These concerns must not become state traits merely for scheduler convenience:

- whether Work can be claimed is derived from state, assignment, dependency,
  policy, and current execution evidence;
- dependency satisfaction depends on relation type and completion outcome;
- review belongs to a separate Review Cycle with artifact revision, reviewers,
  rounds, quorum, decisions, and evidence;
- actual agent activity is an expiring projection;
- successful, failed, cancelled, or other completion outcome is an explicit
  completion record, not inferred from a localized state label.

## Accepted completion boundary

ADR-0072 resolves the completion-evaluation portion of this decision without
closing the configurable Work lifecycle question:

- Work Coordination and `WorkItem` remain the only terminal Work authority;
- transaction-local plans may use a synchronous fast path;
- asynchronous or multi-step plans use one atomically linked
  `CompletionEvaluation` per immutable candidate;
- the evaluation owns typed gate readiness, while its process manager owns only
  timers, delivery, retries, and reconciliation;
- material rework supersedes the candidate, and reopening Work creates a new
  completion epoch;
- Review Management and Automation and Scheduling remain open strategic
  candidates with no packages or package-catalog entries.

The exact configurable workflow language, material-change rules, review outcome
taxonomy, gates that can be waived, retention, and lifecycle migration remain
open here.

### Completion candidates against a moving integration target (2026-12-03)

A code-producing candidate is a change relative to a base, intended for an
integration target such as a branch. ADR-0072 pins the candidate's artifact
revision or digest, which stays constant while the target moves. When two Work
items start from the same base and the first one integrates, the second
candidate can still pass every gate evaluated against its own artifact although
it no longer applies cleanly or its verification no longer holds. ADR-0072
lists gate invalidation as an implementation cost without defining the rule;
this is one of the material-change rules that remain open here.

A comparable product, Conductor, runs many agents in parallel worktrees and
hands merge conflicts to an agent after the fact; it documents no detection
of conflicts between parallel workspaces
([documentation audit](https://github.com/agent-teams-ai/engineering-research/blob/fdb0b96/docs/competitors/conductor-documentation-audit-2026-12-03.md#review-integration-and-failures)).

The decision must define:

- **integration basis**: whether a candidate records its integration target and
  base revision next to the artifact digest, and whether gates are evaluated
  against that basis;
- **drift**: when the target advances past the base, which outcome applies:
  invalidate the evaluation, re-run only verification gates against the new
  target, invalidate only on conflict or overlapping changes, or leave it valid
  and check at integration time;
- **integration step**: whether integration is part of completion, a later
  typed effect under OD-032, or outside the product; who performs it and what a
  failed integration does to terminal Work;
- **conflict resolution**: a conflict produces rework and a new candidate, not
  an edit of the evaluated one;
- **ordering**: whether parallel candidates for one target are integrated in a
  defined order, and how a waiting candidate learns that its basis changed.

| Alternative | Confidence /10 | Complexity /10 | Reliability /10 | Production/integration TS LOC (P) | Test/fixture TS LOC (T) | Engineer-days |
|---|---|---|---|---|---|---|
| Record target and base in the candidate; target advance re-runs registered verification gates and invalidates on conflict; integration is a separate typed effect under OD-032 | 6 | 7 | 8 | 1,500–3,500 | 1,000–2,000 | 10–20 |
| Complete against a verified artifact only, explicitly excluding integration; a later integration operation has its own result and selected follow-up policy | 7 | 3 | 8 for artifact verification only | 400–1,000 | 300–800 | 4–8 |
| Serialize all integration for one target through a queue that rebases and re-verifies each candidate before it can complete | 6 | 8 | 8 | 2,500–5,000 | 1,500–3,000 | 15–30 |

P and T are separate incremental estimates. Days assume one experienced
engineer, existing qualified dependencies and focused review; confidence in
these estimates is low before a bounded spike. UI, deployment and unlisted
adapter/platform work remain excluded. These estimates authorize no work.

These planning judgments cover candidate basis fields, drift detection,
invalidation and the integration effect boundary over existing Work
Coordination and completion evaluation ports. P excludes SCM adapters,
continuous-integration providers and UI; T separately estimates scoped tests.
These are not measured reliability. The second option is credible when completion promises a verified
artifact, not integration. Its later integration failure does not implicitly
reopen terminal Work. The selected lifecycle may create follow-up Work or an
explicit authorized reopening under ADR-0072. Invalidate only a guarantee the
completion plan actually promises; none of these options may report successful
integration for an artifact that has not been integrated.

### Open research: verification effort and configurable process (2026-12-09)

Consider the [parallel branch example](../research/shared-research-integration-plan.md#execution-evidence-and-recovery)
when a failed contribution leaves usable notes but cannot establish acceptance.

The [harness review](../research/shared-research-integration-plan.md#native-harness-calibration-review-2026-12-09) distinguishes acceptance checks from model-level
verification rituals. ADR-0072 already has a synchronous path and typed,
pinned completion plans; that is contrary evidence to a claim that all Work
requires repeated model review.

Risk 6/10, medium confidence, conditional on default configuration: a
preset that unconditionally adds a reviewer after every intermediate step,
repeats unchanged checks, forces delegation or demands a fixed number of
LLM rounds may add cost and latency without detecting new defects. Conversely,
a strong model's self-assessment cannot replace independent evidence,
mandatory approvals or deterministic checks of a specific artifact.

Compare simple completion, final independent review and risk-triggered
intermediate review on the same task/artifact and model. Count marginal
defects caught, false acceptance, false rejection, rework, reviewer calls,
elapsed time and cost. Include a deliberately wrong artifact, changed target
revision and a failed test. Bound retries and return concrete failing evidence
to the agent. No fixed universal round count or new reviewer service is
selected; respect user-configured review, branch protection and existing
authority policies. Keep a persisted, revision-bound failure/result separate
from agent confidence, and do not treat tool or turn completion as Work
completion.

The follow-up [Harness Sensitivity Audit](https://arxiv.org/abs/2612.06911v1)
also suggests a targeted re-query rule can help under transient empty tool
results, whereas redundant unchanged verification may hurt. Distinguish
proven not-sent, explicit failure, unknown effect and success; do not abolish
recovery or deterministic/required review. Evaluate marginal useful evidence
and false blocks rather than count reviews. The ten-pass research matrix
contains matched comparison and independent-oracle guidance.

A later [coding-agent study](https://arxiv.org/abs/2610.23782v1)
reports benefits from targeted patch and edge-case checks. A passing test
suite may also miss maintainer acceptance requirements. Treat a repeated
unchanged lookup, a targeted independent check, a required approval and
a final artifact assessment as different interventions. Compare actual
marginal evidence under the selected completion policy. The
[coding-agent follow-up](../research/shared-research-integration-plan.md#coding-agent-evidence-and-exact-profile-follow-through-2026-12-09)
records the study limits and local evidence sequence.

### Requirements assessment integration (2026-12-13)

The [dated assessment review](../research/proactive-work-and-assessment-boundaries-2026-12-13.md#requirements-assessment-and-hassans-research)
connects Hassan's experimental OpenCodeReview implementation and Task
Verification research to the existing ADR-0072 boundary. It does not select a
provider, stable schema, invocation path or new automatic completion behavior.

Keep three meanings distinct: a provider's investigation finished, its findings
support a particular requirement, and the pinned Work-owned plan is ready for
finalization. A provider may finish successfully while reporting violations.
Passing tests, a model's confidence and an investigation status do not substitute
for the applicable completion criteria.

The consuming application owns the assessment request and evidence-admission
boundary through a narrow port and adapter. Physical execution and coordination
placement remain open; assessment is not necessarily a child Run, and the
provider gains no Work or Run authority. Investigate reuse of the existing native
assessment capability through that boundary without copying the verifier into
Orchestrator. This does not adopt the current experimental provider.

A provider verdict alone does not establish gate readiness. Admissibility and
application remain governed by the pinned completion plan. A later qualified
typed assessment may satisfy a selected semantic gate; this research neither
requires a human for every result nor prohibits the verified automatic presets
already accepted by ADR-0072. A typed mapping is not evidence of semantic
accuracy, and the current experimental provider is not qualified here.

Resolve these questions before accepting that consumer:

- Which authentic request or applicable specification defines the requirements?
  How are derived criteria admitted without silently expanding or weakening the
  task? Source text and an agent-authored plan are not approval by themselves.
- Which existing immutable candidate and completion-relevant facts does the
  provider assess? How are mismatched, superseded or incomplete results
  rejected? Reuse ADR-0072 identity; provider-local hashes are not Work IDs.
- Which criterion outcomes and evidence coverage are sufficient for each
  selected gate? Keep a violation, insufficient evidence, unsupported scope,
  ambiguity, partial investigation and technical failure distinguishable.
- Which provider/implementation basis is retained when evidence is consumed or
  the provider changes? A hot update cannot silently change the interpretation
  of a pinned candidate or already accepted facts.
- How are legitimate conflicting assessments, delivery duplicates and
  out-of-order results handled? Do not select the last network response or
  repeatedly sample the unchanged candidate until it receives a favorable
  verdict. Reassessment needs the selected plan's explicit policy.
- What does the completion promise cover: an artifact, integration, deployment
  or another outcome? The moving-target questions above remain open; an
  assessment cannot prove an external effect that did not occur.

The proposed comparison includes tests passing with a genuine unmet criterion,
a completed investigation containing a violation, a partial investigation, two
conflicting results and a late result after a material basis change. These are
future qualification cases, not results executed by the documentation change.
An admitted assessment can inform further action under
[OD-033](OD-033-ooda-convergence-and-context-activation.md#continuation-after-requirements-assessment-2026-12-13);
it does not itself request an unrestricted retry or finalize Work.

### Follow-up comparison: native outcome evidence

The [shared research](https://github.com/agent-teams-ai/engineering-research/blob/a5da08be737605faf32cca42e837f7956dc2df66/docs/studies/always-on-agents-open-questions-2026-12-05.md#proactive-execution-research-follow-through--2026-12-13) and its
[native outcome comparison](https://github.com/agent-teams-ai/engineering-research/blob/a5da08be737605faf32cca42e837f7956dc2df66/evidence/imports/proactive-work-2026-12-13/06-native-outcomes-and-custody.md#b-native-outcome-is-a-useful-competitor-to-both-continuation-and-verification)
identify native artifact grading as an additional baseline alongside the
existing supplied-requirements Task Verification candidate. Compare native
grading, deterministic readback and an independent advisory assessment on
the same authentic requirements and applicable immutable candidate. Select
additional evaluation only if it supplies useful independently corroborated
evidence. A native satisfied result can refer to a different rubric,
artifact or target; artifact availability may lag the reported outcome.
An exhausted evaluation or incomplete evidence is not proof of satisfaction.

A required child's matching evidence, a hard Work dependency and any
selected required effect settlement differ from optional assistance. Do not
infer completion from native parent/child idle, or add a universal wait-all
gate. Existing owners retain outstanding cleanup and effects regardless of
the selected completion gate. Use the current authorized plan, candidate and
first-terminal-commit boundary. No native grader, independent evaluator
count, automatic gate or new dependency model is accepted here.

## Transition and automation draft

```text
authorize
  -> evaluate pure guards
  -> collect required input
  -> validate Work invariants and expected revision
  -> atomically change lifecycle, history, domain events, and outbox
  -> execute idempotent asynchronous actions after commit
```

Automations call the same application commands as people, agents, and SDKs. They
carry rule version, command identity, causation chain, recursion budget, and an
execution record. They never write status columns directly. Arbitrary user code
does not run in the transaction; extensions use a declarative condition language
or a capability-limited post-commit plugin boundary.

Dependencies are typed relations. Only hard blocker relations require acyclic
validation. Completing a blocker satisfies the relation instead of deleting it,
preserving history. Board drag-and-drop invokes an explicit transition; when more
than one transition can reach a column, the UI asks for the intended action.

## Product lessons to preserve and avoid

Useful mechanisms, without copying their full administrative models:

- Jira demonstrates explicit transitions and scope-to-workflow schemes, but shared
  configuration creates a large blast radius and status plus Resolution can become
  two sources of completion truth;
- GitHub Projects demonstrates multiple saved views over the same items, but a
  flexible board alone does not enforce lifecycle invariants;
- Linear demonstrates excellent simple defaults and typed relations, but fixed
  global status categories are too restrictive for the domain kernel;
- YouTrack demonstrates guarded state machines, but arbitrary server-side scripts
  and implicit resets make behavior difficult to audit and migrate;
- Asana demonstrates reusable templates, rules, approvals, and dependencies, but
  live bundle propagation and rule-triggered-rule cascades can cause surprising
  mass changes and loops.

## Acceptance criteria

- Users can define states and directed transitions independent of Kanban.
- One Work item can appear consistently in several board/list/review projections.
- Rename, add, remove, merge, and split state changes have explicit compatibility
  and migration behavior.
- Active Work can remain pinned or migrate through dry-run, resumable,
  idempotent, conflict-aware plans.
- Migration maps stable state identity, defines incompatible-item handling, and
  separates migration effects from ordinary transition actions.
- Guards, validators, deterministic same-transaction effects, and asynchronous
  actions have separate contracts.
- External Jira or other board mappings use provider IDs, mapping revisions, and
  explicit conflict/reconciliation policy.
- Concurrency scenarios cover two transitions, workflow publication during a
  transition, migration versus edit, external webhook races, and stale drag/drop.
- Legacy fixed statuses and review state can enter through a compatibility adapter
  without becoming the target model.
- Workflow bindings resolve deterministically and changing an alias or default
  never silently mutates existing Work.
- Automation recursion, mass-update blast radius, and stale external-board mapping
  have explicit limits, evidence, and recovery paths.
- Two Work items verify artifacts from the same base for the same target.
  After the first integrates, the second follows the selected drift rule. A
  plan requiring integration cannot report completion before that guarantee is
  proved; an artifact-only plan may complete but must show integration as a
  separate pending or failed result. No failure silently reopens terminal Work.

## Resolution

Open. When resolved, set `status: resolved` and link the deciding ADR.
