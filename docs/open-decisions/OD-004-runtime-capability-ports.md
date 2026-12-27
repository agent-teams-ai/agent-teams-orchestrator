---
id: OD-004
type: open-decision
status: open
owner: integration/runtime
summary: Define exact consumer-owned runtime capability ports and AR contract mappings.
related:
  - ADR-0003
  - ADR-0079
  - ADR-0080
  - ADR-0028
  - ADR-0063
  - architecture.runtime-boundary
  - research.legacy-electron-opencode-behavior-audit-2026-07-30
---

# OD-004: Exact Runtime Capability Ports

## Decision required

Use the [adapter comparison](../research/shared-research-integration-plan.md#execution-evidence-and-recovery)
to challenge a capability claim when the start acknowledgement is lost.

Complete a capability matrix against `ar`, OpenCode requirements, managed resume,
streaming, runtime permissions, snapshots, topology, and recovery. Define exact
consumer-owned port methods, application models, mappings, and conformance suites.

The matrix must cover at least:

- capability and execution-proof discovery with freshness and binding identity;
- runtime-session establishment without assuming provider process topology;
- context application that does not create a model turn;
- runtime input acceptance, processing, visible output, and ambiguous outcome as
  distinct evidence;
- technical permission requests and decision outcomes;
- control and output feeds with cursor, gap, and replay behavior;
- cancellation, stop, reattach, and recovery with unknown outcomes;
- contradictory provider observations normalized by AR rather than resolved by
  the Orchestrator.
- a provider-neutral failure classification and Agent run-eligibility signal (see
  below).

## Accepted constraints

ADR-0028 fixes Runtime Published Language ownership, product-versus-runtime
semantics, the AR-internal execution fence, and separate inbound event and outbound
command adapters. This decision must select any external permission concurrency
guard without exposing or reconstructing `ExecutionFence`.

ADR-0079 fixes separate Orchestration Scope and Run Orchestration consumers,
target-specific cutoff, lifetime session-to-Run association, successor operation
semantics, and AR-owned pre-materialization prevention. Exact methods and wire
representations remain open but cannot collapse those boundaries.

AR owns exact provider-host adoption identity, cross-process startup
serialization, PID-reuse protection, provider-message ordering, and precedence
among provider-specific evidence sources. Orchestrator ports consume typed,
provider-neutral outcomes and never recreate those mechanisms.

## Failure classes and Agent run eligibility (2026-12-03)

The [runtime boundary](../architecture/runtime-boundary.md) lists an "outcome
or failure classification" in the Run snapshot but defines no vocabulary, and
AR's published failures are technical: invalid input, conflict, dependency
unavailable and uncertain handoff. Nothing tells Run Orchestration that an
Agent cannot run until a person acts, as opposed to one transient failure.

Scenario: a subscription login expires overnight. Schedules, assignments and
wakes keep activating the Agent; each attempt fails preflight with no retry
(ADR-0006, ADR-0010 in AR), so many Work items fail one by one with no single
"re-authenticate this Agent" signal and no time at which to resume.

The matrix must therefore also define:

- a bounded, secret-free classification published by AR, at least:
  re-authentication required, provider allowance exhausted with an optional
  not-before time, configuration invalid, model unavailable, transient
  dependency and model refusal, each with whether provider work provably did
  not start; accounts stay AR-private;
- an Agent- or binding-level run-eligibility hold owned by Run Orchestration that
  defers affected new activations while a person-actionable class is active and
  is separate from budget and manual holds. A not-before time only permits
  re-verification; it does not prove restored allowance or clear another hold.
  Release uses current evidence bound to the same execution configuration;
- re-verification of an Agent's execution configuration after it changes,
  before the Agent is shown as available. A late result for an old binding or
  configuration cannot clear the current hold, and an unknown work-start
  outcome cannot be converted into an automatic retry.

AR still never retries; a product retry stays a successor ParticipantActivation
decided by the Orchestrator. This is separate from the turn liveness budgets
proposed in AR ADR-0092
([agent-runtime#276](https://github.com/agent-teams-ai/agent-runtime/pull/276)).
A comparable product, Paperclip, verifies an agent before it becomes ready,
parks it on authentication or configuration errors, and holds new automatic
wakes on provider quota until the reported reset
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/1a42829/docs/competitors/paperclip-capability-audit-2026-12-03.md#implications-and-limits)).

## Resolution

Open. [ADR-0119](../decisions/0119-manual-after-turn-portable-continuation-design.md)
selects separate context application and exact target/source evidence for the
first manual after-turn portable continuation design. The inspected interactive
API/SPI lacks that capability; inline-only targets remain unsupported. This is
not implementation admission or closure of the remaining runtime-port choices.
