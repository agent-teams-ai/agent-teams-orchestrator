---
id: OD-055
type: open-decision
status: open
owner: run-orchestration
summary: "Decide whether a dedicated planning workflow is needed beyond existing Work artifacts and policy snapshots, and how any selected plan revision binds implementation."
related:
  - ADR-0055
  - ADR-0063
  - ADR-0072
  - ADR-0101
  - OD-012
  - OD-027
---

# OD-055: Plan-First Execution

## Decision required

People may want an Agent to propose a plan, review it and then implement an
authorized revision, possibly with another Agent. Existing decisions and drafts
already describe Work artifacts, workflow revisions, completion plans and Run
policy snapshots. Compare their owned contracts before choosing a distinct
planning artifact for a demonstrated capability.

Scenario: an implementer selects an obsolete draft after a newer revision was
approved. A selected workflow must identify which revision and approval remain
applicable; adding a separate Plan lifecycle is only one possible solution.

Decide:

- whether existing Work/artifact revisions and approval ports can express the
  selected guarantee before introducing another lifecycle or owner;
- any planning effect scope, including permitted artifact persistence and
  analysis, and its mapping to qualified capabilities through OD-012/OD-004.
  A read-only label or instruction alone does not enforce that scope;
- where an exact authorized plan revision binds, and which changes invalidate
  a promised guarantee versus permit an explicitly recorded older revision;
- who may approve under existing authority and policy. A human is required
  only where that selected policy requires one; plan approval itself widens
  no grant;
- how execution phases and any policy changes use existing Run transitions,
  replanning or successor Runs, without silently mutating an active snapshot;
- whether completion evaluation (ADR-0072) checks the result against a plan,
  and how Work lifecycle states and artifact status retain one owner each.

## Constraints

- Work Coordination alone changes Work lifecycle (ADR-0072, OD-027). Reuse
  existing approval and artifact owners rather than copying their state into
  a new central plan service.
- A Run's policy is an immutable typed snapshot (ADR-0063). Selected planning
  limits require executable enforcement; a changed plan is not authorization
  to mutate that snapshot or start implementation.
- ADR-0101 permits one active Run per Agent. It does not by itself require a
  separate Run for every planning and implementation phase; any chosen
  transition must preserve occupancy, policy and authority boundaries.
- Plan content retains its source provenance and classification. Approval of
  a revision is neither a raw command nor authority beyond the implementing
  Run's current grants (ADR-0055).
- Referencing a plan or dispatching implementation is not evidence that the
  plan was implemented. Any completion claim uses the selected verification
  contract and exact applicable artifacts.

## Open research: avoid prescribing a solution by default (2026-12-09)

See the [harness review](../research/shared-research-integration-plan.md#native-harness-calibration-review-2026-12-09). Risk 5/10, medium confidence as a future
default-selection risk, not a defect: this open decision already permits
ordinary Work/messages and reuse of exact existing artifacts, and ADR-0101
does not mandate a separate Run for every phase.

Compare a simple authorized change with direct execution, agent-chosen
planning, user-selected plan-first and policy-required plan-first. A plan may
be essential for irreversible actions, expensive integration or reviewable
scope, but should not be made mandatory for all tasks merely because a model
once needed scripted steps. Verify that the model can choose/revise its own
strategy within the admitted scope, while material changes respect exact
approved revision and effect authority. Never bypass an explicit user
requirement, required approval or existing repository/process policy.

Measure quality, stale-plan conflicts, duplicated planning, elapsed time,
tokens and completed Work. Prefer existing Work/artifact/approval ownership
unless a concrete unsupported guarantee requires more. The alternatives
below remain open; this annotation selects no lifecycle, default or ADR.

Further review: [Scaling Agent Systems](https://arxiv.org/abs/2512.08296v3)
suggests planning/delegation benefits depend on task dependencies and
aggregate budgets; provider-native dynamic workflows also deliberately
structure certain work. Test dependent versus independent tasks, stale
plan revision and user-required process before selecting any default.
Existing explicit product workflow remains a first-class option. See the
ten-pass research matrix; no universal planning policy is inferred.

Two coding-agent studies, [matched component experiments](https://arxiv.org/html/2609.20804v1)
and [repository-level harness effects](https://arxiv.org/html/2609.32459v1),
find that planning, tools and specialist context can benefit some models
or task classes. The benefit of a native cognitive plan does not establish
a need for a durable product Plan aggregate or a mandatory human approval.
Measure both separately; a simple change, a larger repository construction
task and a changed approved revision should not be conflated.
See the [coding-agent follow-up](../research/shared-research-integration-plan.md#coding-agent-evidence-and-exact-profile-follow-through-2026-12-09).

### Follow-up: native goals, plans and evidence (2026-12-13)

The [shared study](https://github.com/agent-teams-ai/engineering-research/blob/a5da08be737605faf32cca42e837f7956dc2df66/docs/studies/always-on-agents-open-questions-2026-12-05.md#proactive-execution-research-follow-through--2026-12-13)
and the [planning-boundary analysis](https://github.com/agent-teams-ai/engineering-research/blob/a5da08be737605faf32cca42e837f7956dc2df66/evidence/imports/proactive-work-2026-12-13/04-a-native-goals.md#3-planning-must-have-its-own-semantic-question-not-its-own-unnecessary-service)
inform this follow-up. For this product, distinguish authentic requirements,
an executor's working plan, an authorized exact plan revision where required,
Run policy snapshot and the Work-owned completion plan. A native goal or
outcome may simplify cognitive planning and continuation; it does not
establish the authorized revision binding or current completion evidence.
Compare direct work, native planning and a selected artifact/approval
binding using the same actual outcome. Material changes must follow the
applicable owner policy; ordinary permitted cognitive replanning does not
itself require a new durable product Plan lifecycle. No planning mode,
mandatory approval or new aggregate is selected.

## Options

| Alternative | Confidence /10 | Complexity /10 | Reliability /10 | Production/integration TS LOC (P) | Test/fixture TS LOC (T) | Engineer-days |
|---|---|---|---|---|---|---|
| Dedicated versioned plan artifact only if existing contracts cannot express the selected guarantee; reuse approval and Work owners and bind the authorized revision | 6 | 5 | 8 for the selected contract | 1,200–2,800 | 800–1,800 | 8–16 |
| Reuse Work artifacts, exact revision references and existing approval/lifecycle ports, without a separate Plan lifecycle | 7 | 3 | 8 for the selected contract | 500–1,200 | 400–900 | 4–8 |
| Defer a plan-specific contract; use ordinary Work/messages without claiming approved-plan revision binding | 8 | 1 | 8 for that limited scope | 0–100 | 0–100 | 0–1 |

P and T are separate incremental estimates. Days assume one experienced
engineer, existing qualified dependencies and focused review; confidence in
these estimates is low before a bounded spike. UI, deployment and unlisted
adapter/platform work remain excluded. These estimates authorize no work.

The ranges cover selected artifact/revision binding and planning restrictions
over existing Run policy and Work ports. They are planning judgments, not
measured capacity or reliability. This document changes no code.

A Work lifecycle state alone cannot identify an artifact revision, but an
existing exact artifact reference may supply that guarantee without another
aggregate. Deferral remains valid where the product makes no plan-binding
promise. Compare these scopes before selecting a dedicated object.

A pinned source audit describes T3 Code's planning mode, durable proposed-plan
status and explicit reference when requesting implementation. Those source-read
mechanics do not prove implementation completion or qualify our authority and
revision contract
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/b815a14/docs/competitors/t3code-capability-audit-2026-12-03.md#orchestrator)).

## Acceptance criteria

These scenarios apply to the capability and guarantees the owning decision
selects. Deferral reports unsupported plan-specific guarantees rather than
emulating them through unbound text.

1. Under a selected restricted planning profile, an out-of-scope file mutation
   is refused by the qualified execution boundary. Declared artifact persistence
   and other explicitly authorized planning operations remain available.
2. Where approved revision binding is selected, an eligible actor or policy
   approves revision 3; implementation records that exact authorized binding.
3. Revision 4 appears after implementation was requested against revision 3:
   the selected applicability rule refuses, requires renewed authorization or
   explicitly retains revision 3. It never silently switches to revision 4.
4. A plan reference is withdrawn or ineligible for the requested operation:
   admission refuses it. An older revision remains usable only where the
   selected contract explicitly preserves its authorization.
5. Plan approval widens no authority or completion claim. Any resulting
   continuation is admitted under current grants and the selected Run policy.
6. Concurrent uses of one approved revision follow the selected Work policy.
   Existing occupancy and command idempotency still apply; a shared reference
   alone neither permits conflicting work nor requires a new global lock.

## Resolution

Open. When resolved, set `status: resolved`, add `resolved_by: ADR-NNNN`, and
retain the deciding ADR in `related`.
