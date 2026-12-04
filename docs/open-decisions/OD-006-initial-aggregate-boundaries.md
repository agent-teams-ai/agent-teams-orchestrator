---
id: OD-006
type: open-decision
status: open
owner: architecture/domain
summary: Validate initial aggregate and consistency boundaries using concrete invariants and concurrency.
related:
  - ADR-0065
  - ADR-0066
  - ADR-0079
  - ADR-0080
  - domain.modeling-standard
  - domain.contexts.orchestration-scope
  - OD-011
  - research.pre-implementation-gate-critique-2026-07-30
---

# OD-006: Initial Aggregate Boundaries

## Decision required

Validate candidate boundaries:

- `Team` versus `TeamRoster`;
- `Project` versus `WorkspaceRegistration`;
- `Task` versus dependency-graph ownership;
- `TaskSubscription` and work-execution process ownership;
- durable handoff identity, acceptance, rejection, supersession, deadline, and
  concurrency boundaries;
- Task-scoped discussion and comment growth/concurrency boundaries;
- Task-to-OrchestrationRun cardinality, retry authority, and late completion;
- remaining internal invariants of `OrchestrationRun`, immutable
  `RunPlanVersion`, `ParticipantActivation`, and `ManagedRuntimeBinding` after
  ADR-0065;
- exact repository and consistency boundaries for `RuntimeScopeBinding`,
  `RunRuntimeTarget`, authority gates, allocation tombstones, and cutoff process
  records after ADR-0079 and ADR-0080;
- active Run behavior when the referenced Team topology version changes;
- `Conversation`, append-only message records, audience snapshots, membership,
  subscriptions, per-recipient delivery, and inbox projections;
- `ApprovalRequest` versus reusable approval or grant state;
- feature-specific durable process-manager state;
- the exact consistency splits among `OrchestrationTenant`,
  `OrchestrationProject`, `ProjectAdmissionAuthority`, `RuntimeScopeBinding`,
  and `OrchestrationProjectDispositionProcess` after ADR-0080.

## Constraints

Boundaries must follow invariants, consistency, lifecycle, and concurrency rather
than nouns or folders. Avoid aggregates requiring global locks or unbounded
collections.

ADR-0065 already fixes the cross-context ownership:

- `OrchestrationRun` is the Run authority aggregate;
- plan versions are immutable and promoted by durable application process state;
- Work Coordination owns `WorkExecution`;
- Run Orchestration owns `WorkPlacement`;
- AR owns `RuntimeOperation`.

ADR-0080 separately fixes Orchestration Scope as the sole owner of stable
orchestration tenant and Project identity, coarse admission, Project-level
runtime bindings, and whole-Project disposition coordination. This decision may
split those responsibilities into focused aggregates and features, but cannot
move them back to Run Orchestration or recreate Tenant and Project Registry.

This decision cannot reopen those owners. It still validates exact entity,
aggregate, repository, and concurrency boundaries inside each owner.

ADR-0079 and ADR-0080 additionally fix Orchestration Scope as the owner of
project-level runtime placement and disposition coordination, and Run
Orchestration as the owner of participant bindings, target inventory, and cutoff
obligations. Tactical discovery cannot move either responsibility into an ACL,
AR, or the other bounded context.

OD-026 owns the strategic distinction among conversations, notifications, alerts,
and runtime delivery. This decision validates tactical aggregates only after that
ownership boundary is resolved.

Work handoff remains a typed Work Coordination concept rather than a Conversation
message or runtime command. Candidate data includes source and target, reason,
summary, priority, expected outcome, `contextRefs`, `artifactRefs`, deadline,
acceptance policy, provenance, and revision. This list is a discovery contract,
not an accepted aggregate shape.

### Handoff yield and release (2026-12-03)

The handoff boundary must also fence the source after the handoff commits.
ADR-0101 occupancy is per Agent, not per handed-off Work; occupancy alone does
not define the Work handoff fence or release evidence. Existing authority and
terminal-race protections remain in force. The boundary must define:

- that once a handoff commits, further mutations of the handed-off Work by the
  source executor's Run are rejected with a recorded reason, using the
  generation fencing of ADR-0066 and ADR-0079;
- that the target is dispatched only after evidence that the source Run
  released execution of that Work, not on the handoff record alone;
- a durable target-wake obligation recorded with the handoff at its owner,
  with idempotent delivery after release. Source cancellation or a lost
  notification cannot erase that obligation;
- the outcome when release evidence never arrives: the handoff stays pending
  with a visible reason, never a silent dispatch.

Scenario: the source Agent's late turn edits or completes the Work after the
target has started, yielding two writers or a completion the target never
produced. A comparable product, Paperclip, rejects the source run's task writes
after it yields and dispatches the target only after the source run is terminal
with cleanup recorded
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/1a42829/docs/competitors/paperclip-capability-audit-2026-12-03.md#implications-and-limits)).

### Effects from the handoff turn (2026-12-04)

For the selected handoff profile, release evidence also accounts for admitted
tool calls issued by the source in that turn: each has a terminal or `unknown`
outcome before dispatch of the target. Unknown effects retain their identity
and reconciliation obligation under OD-032; handoff neither marks them
successful nor authorizes replay. The target must not inherit them silently.
Competing handoff requests for the same Work permit at most one authorized
handoff transition; the other requests receive an explicit conflict or refusal.
Reuse the existing Work, Run and effect owners rather than a new turn coordinator.

The pinned LangGraph swarm source suggests that a parent handoff can discard
another handoff or a sibling tool's result. This is an inferred control-flow
risk, not an executed outcome or a guarantee about every agent composition
([L-5 source audit](https://github.com/agent-teams-ai/engineering-research/blob/28f927f6936f8112c2ac36039fa140b84f6045c7/docs/competitors/langgraph-capability-audit-2026-12-04.md#langgraph-l-5)).

## Current leading Run matrix

| Model                          | Leading tactical role                                                                       |
| ------------------------------ | ------------------------------------------------------------------------------------------- |
| `OrchestrationRun`             | Small aggregate root with no participant, activation, Work, runtime, or history collections |
| `RunPlanVersion`               | Immutable domain artifact                                                                   |
| `RunPlanTransitionProcess`     | Application process state that requests a separate revision-checked Run promotion           |
| `RunParticipant`               | Run-scoped aggregate candidate for one concrete occupant                                    |
| `ParticipantActivationProcess` | Application process state for one participant and plan generation                           |
| `ManagedRuntimeBinding`        | Opaque application integration record, not imported AR state                                |
| `WorkExecution`                | Work Coordination aggregate root                                                            |
| `WorkPlacementProcess`         | Run-owned application process state                                                         |
| `RuntimeOperation`             | AR aggregate outside this repository                                                        |

The unresolved proof is the exact repository, containment, cardinality, and
transaction boundary for `RunParticipant`, activation, and runtime-binding
records. No process manager may atomically persist its own state and another
aggregate. It commits a dispatch intent and invokes a revision-checked command in
a later local transaction.

## Resolution

Open. [ADR-0119](../decisions/0119-manual-after-turn-portable-continuation-design.md)
selects one stable participant with sequential distinct technical targets for
the first manual portable continuation design. Current selection is bounded and
revision-checked; predecessor inventory and obligations remain separate. Existing
Run transactions and separate process commands remain authoritative. Exact
repository/aggregate materialization and unrelated tactical choices stay open;
this design does not expand sandbox implementation admission.
