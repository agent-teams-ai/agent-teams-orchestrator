---
id: research.shared-research-integration
type: research
status: active
owner: integration/runtime
summary: Proposed owner-local follow-through from shared competitor research, preserving accepted decisions and unresolved product policies.
related:
  - ADR-0114
  - ADR-0115
  - OD-013
  - OD-021
  - OD-024
  - OD-026
  - OD-032
  - OD-039
  - OD-049
  - OD-053
---

# Shared Research Integration Plan

## Scope and provenance

Research integration proposal dated 2026-11-03. The shared
[Paperclip source dossier](https://github.com/agent-teams-ai/engineering-research/blob/12c40892e805944719d6fbec14d2c26874803b2c/docs/competitors/paperclip.md)
was published in [Engineering Research PR #1](https://github.com/agent-teams-ai/engineering-research/pull/1) at the reviewed commit
`12c40892e805944719d6fbec14d2c26874803b2c`. Publication status checked
2026-11-24: that PR merged on 2026-11-05 as
[`86bbdd819a3ecc85730f3cf2f45a5842b86294f1`](https://github.com/agent-teams-ai/engineering-research/commit/86bbdd819a3ecc85730f3cf2f45a5842b86294f1).
The [shared research index](https://github.com/agent-teams-ai/engineering-research/blob/main/docs/README.md)
is the maintained discovery route. This publication update does not renew the
source review. This report's `active` status does not accept its proposed
follow-through or change an existing decision. Shared facts and methods belong centrally; product policy,
implementation acceptance and unresolved choices remain here with their owners.

The source review inspected Paperclip at
[`61e8d5c7eb097664958e00c30ccd88bb51359043`](https://github.com/paperclipai/paperclip/tree/61e8d5c7eb097664958e00c30ccd88bb51359043).
It is source and committed-evidence review, not an executed competitor benchmark.
Its durable command identities, uncertain-outcome handling, resource protections
and bounded viewer delivery are useful positive evidence. A particular lock,
queue or deployment constraint does not establish a numerical agent ceiling.

## Findings and design options

### Existing choices remain the baseline

[ADR-0045](../decisions/0045-three-usage-bounded-contexts.md) already establishes
Usage Metering, Usage Accounting and Consumption Governance, including soft limits,
hard quotas and the reservation lifecycle. Do not reopen a choice between hard
and soft policy. [OD-024](../open-decisions/OD-024-usage-accounting-boundaries-and-exact-quantities.md)
owns detailed estimates, overshoot, reconciliation, aggregate boundaries and
concurrency. The [Consumption Governance dossier](../domain/contexts/consumption-governance/README.md)
remains proposed at the tactical level.

[ADR-0114](../decisions/0114-canonical-backend-stack-and-distributed-role-adoption.md)
and [ADR-0115](../decisions/0115-canonical-fully-local-v1-adoption.md) own service
roles, selected transport/storage responsibilities and Fully Local V1. Preserve
required role isolation and materialize each selected role with its first owning
feature. A small initial workload does not authorize an in-process fallback
where the accepted role map requires a process boundary.

### Proposed refinements within existing owners

| Priority and question | Owner and current route | Acceptance detail to carry into the existing slice |
| --- | --- | --- |
| Before consumption implementation: what promise does a policy make? | Consumption Governance; OD-024 | State allowance basis, estimate, period, overshoot and freshness. Race reservation with capture/release, expiry, policy reduction and unknown commit. A provider spend estimate is not an externally enforced dollar cap. |
| Before usage implementation: what writes serialize? | Usage Metering and Usage Accounting; [persistence boundary](../architecture/persistence-boundary.md) | Keep immutable idempotent source receipts distinct from rollups and mutable governance balances. Inventory all same-scope writers before changing a lock. Compare one large tenant with many small tenants and include zero-policy and configured-policy workloads. |
| Before dispatch integration: what is eligible and authorized? | Work Coordination and Run Orchestration; [runtime boundary](../architecture/runtime-boundary.md) | Provide stable dependency eligibility, authorized workload classification and resource demand. Preserve identity on replay and policy snapshots. Runtime owns technical capacity admission and reclaim; no duplicate product scheduler or copied runtime queue. |
| During runtime integration: how does business work continue? | Run Orchestration and Execution Observation; [OD-013](../open-decisions/OD-013-partial-failure-and-compensation.md) | Distinguish waiting, accepted, executing, unknown, terminal and cleanup observations as the published contract specifies. A cancelled product request does not prove a physical process stopped. Reconcile under the original identity. |
| During side-effect integration: where is revocation checked? | Owning capability and runtime boundary; [OD-032](../open-decisions/OD-032-last-mile-side-effect-safety.md) | Preserve receiver-enforced authority and the accepted cutoff boundary. Delayed spend/view projections cannot replace current security decisions or grant fresh authority. |
| During feed integration: can summary views stay bounded? | Owning context feed and client edge; [SDK and transports](../architecture/sdk-and-transports.md) | Separate latest-state summaries from selected detailed streams. Bound subscription cardinality, retained count/bytes and replay work; authorize materialized items and handle policy changes, slow viewers, gaps and resynchronization. |
| Before profile qualification: does reconstruction survive overlap? | Existing roles and feature-owned outbox/inbox; [eventing](../architecture/eventing-and-reliability.md) | Lose, duplicate and delay notifications while controllers overlap beyond a rollout window. Durable owner state remains authority; the selected JetStream integration transport does not itself supply quota fairness or physical reclaim. |

These rows refine existing task acceptance and required failure traces. They do
not introduce a new central gate, universal IAM or accounting framework, shared
product domain, package or transport. Reuse a mechanism through a narrow owner
contract when there is a concrete shared consumer. Keep ordinary typed
collaboration inside a role and established adapters across roles.

## Decision status and qualification

Exact quantities retain [ADR-0046](../decisions/0046-exact-usage-and-money-values.md)
and the PostgreSQL profile. Observe usage independently from pricing and policy;
rebuildable projections cannot become authoritative quota balances. The accepted
context split does not authorize the still-proposed tactical aggregates.

Use OD-024 for remaining consumption semantics and OD-032 for side-effect safety.
Use the existing [implementation readiness gates](../architecture/implementation-readiness-gates.md)
for the first production slice. Numerical targets remain under the current
[reliability objectives](../architecture/reliability-objectives.md) process.
No source inspection, model fixture or documentation change promotes a
thousands-of-active-agents claim.

Runtime v3 ordinary S1-S5 and its separate capacity C0-C3 program have different
scope. Orchestrator integrates the published technical outcomes; it does not
make ordinary-runtime completion equivalent to fleet qualification or require
another runtime allocation implementation. Global, tenant and provider limits
must have explicit owners when work spans pools; no pool may independently
consume the whole shared allowance.

## Evidence and sources

The published [central evaluation method](https://github.com/agent-teams-ai/engineering-research/blob/12c40892e805944719d6fbec14d2c26874803b2c/docs/methodology/evaluation-methodology.md)
and [decision cards](https://github.com/agent-teams-ai/engineering-research/blob/12c40892e805944719d6fbec14d2c26874803b2c/docs/lessons/preimplementation-decisions.md)
retain exact sources, limitations and alternative assessments. The
[source inventory](https://github.com/agent-teams-ai/engineering-research/blob/12c40892e805944719d6fbec14d2c26874803b2c/data/source-inventory.json) records the original study
identities. This document proposes local acceptance refinements without claiming
fresh test execution or product adoption from central publication.

Current owner references include [OD-024](../open-decisions/OD-024-usage-accounting-boundaries-and-exact-quantities.md),
[Consumption Governance](../domain/contexts/consumption-governance/README.md),
[OD-032](../open-decisions/OD-032-last-mile-side-effect-safety.md), the
[runtime boundary](../architecture/runtime-boundary.md) and
[deployment profiles](../architecture/deployment-profiles.md).
The existing [research index](README.md) retains its historical source reports.

## Limitations and remaining questions

Reusable [identity-provider evidence](https://github.com/agent-teams-ai/engineering-research/blob/12c40892e805944719d6fbec14d2c26874803b2c/docs/studies/identity-provider-evidence.md),
[composition and scale evidence](https://github.com/agent-teams-ai/engineering-research/blob/12c40892e805944719d6fbec14d2c26874803b2c/docs/studies/composition-and-scale-evidence.md)
and [persistence-tooling evidence](https://github.com/agent-teams-ai/engineering-research/blob/12c40892e805944719d6fbec14d2c26874803b2c/docs/studies/persistence-tooling-evidence.md)
are published as central extracts. Notices in the three original studies provide
reciprocal routes while their full local bodies, metadata, decision sections and
heading anchors remain intact. Accepted ADRs, historical evidence and exact
adoption pins remain with their owners. The pinned central snapshot identifies
this publication; the maintained discovery route does not imply a new review
date or replace an immutable citation.

This change contains zero production implementation lines. Any implementation
estimate must subtract already-planned consumption, feed and runtime integration
work and count the remaining slice once. Tests, configuration and release work
are separate estimates. A new implementation choice requires the existing
owner's concrete alternatives and approval route; this report adds no new
approval ritual for routine documentation or existing authorized work.

## AgentField follow-through (2026-11-30)

The [pinned AgentField audit](https://github.com/agent-teams-ai/engineering-research/blob/253e4308d916064d91f8651b07cfda46c43653c6/docs/competitors/competitor-watchlist.md#agentfield-targeted-source-audit-2026-11-30)
records twelve positive patterns, twelve limitations/antipatterns and ten
rejecting scenarios with immutable upstream source references. This section
routes those findings to existing Orchestrator owners, not new accepted
decisions. That initial audit inspected upstream tests without executing them;
the later sections retain separately dated probe and released-server evidence.
Current implementation and conditional target guarantees remain distinct.

| Priority and finding | Existing owner | Proposed refinement and rejecting evidence |
| --- | --- | --- |
| P0, AF-P04/E03 | Run Orchestration, Work Coordination and [OD-024](../open-decisions/OD-024-usage-accounting-boundaries-and-exact-quantities.md) | Bound dynamic recursive fan-out by Run-level descendant/depth/work/cost limits, not only per-worker concurrency. Race child admission, cancel, retry, quota expiry and cross-pool placement; parents waiting for children must not deadlock technical capacity. Runtime retains technical reservations. |
| P0, AF-A01/A03/A04/E01 | [Eventing](../architecture/eventing-and-reliability.md), [OD-013](../open-decisions/OD-013-partial-failure-and-compensation.md), [OD-032](../open-decisions/OD-032-last-mile-side-effect-safety.md) | A start receipt survives response loss and controller death; original operation identity prevents duplicate external effects. Unknown acceptance requires reconciliation. Retain PostgreSQL, JetStream and Temporal behind owned ports. Do not substitute a process-local queue or replay an entire prompt on timeout. |
| P0, AF-P05/A02/E02 | [OD-038](../open-decisions/OD-038-runtime-worker-connectivity-and-enrollment.md), [runtime boundary](../architecture/runtime-boundary.md) | Compare outbound remote-worker link with accepted transport choices; separate enrollment, worker/boot, session and generation. Stale reconnect, old output, overlapping versions and loss of link cannot revive dispatch authority. AR owns physical custody. |
| P0, AF-P06/A08/E04 | [OD-026](../open-decisions/OD-026-communication-notification-and-attention.md) and existing [asynchronous question proposal](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/104) | Separate durable question/answer from native approval and continuation; kill both processes while parked, revoke permission, deliver stale and duplicate answers, test optional fallback versus mandatory approval. Unaffected branches continue without retaining execution permits. |
| P1, AF-P02/E07 | Execution Observation, [OD-014](../open-decisions/OD-014-observability-and-opentelemetry.md) and [public contracts](../architecture/public-control-contracts.md) | Actual execution/delegation DAG is a read projection of authoritative observations, not another workflow state owner. Separate planned dependencies, actual calls, attempts, output provenance, usage and approval. Rebuild with replay/cursor gaps; bound graph growth, redact and authorize each edge. |
| P1, AF-P03/E06 | Run Orchestration, Agent Context, OD-032 | Research explicit successor-Run reuse of still-valid pure outputs or immutable artifacts. Distinguish Temporal history replay, command idempotency and cross-Run reuse. Bind exact operation/context/schema/config/artifact and current authority; repeated equal inputs may be distinct operations. A prior write is reconciled, not cached as a new successful write. |
| P1, AF-P01/E08 | Public control SDK and runtime boundary | Offer ergonomic typed start/observe/cancel with durable operation receipts and structured error categories, from CLI, Desktop, Web and later external consumers. Do not expose private runtime calls, assign process-per-agent, or bypass Team/Task/Run admission. |
| P2, AF-P08/P09/E09 | Run/profile owner and [OD-034](../open-decisions/OD-034-external-integration-management.md) | Compare pinned profile cohort selection for new Runs only; active Runs retain accepted basis. External agent catalog/adapter remains deferred until a concrete consumer and trust/lifecycle scope exist; compare MCP/A2A first. |
| P2, AF-P10/P11/E10 | OD-032, existing Agent Context/Memory and Platform authority owners | Receipts may provide verifiable provenance; memory and discovery remain data with scope, freshness and deletion semantics. Neither signatures nor retrieved context grant permission or prove task correctness. |

Retain [ADR-0114](../decisions/0114-canonical-backend-stack-and-distributed-role-adoption.md)
and [ADR-0116](../decisions/0116-native-temporal-for-fully-local-durable-workflows.md).
AgentField documents best-effort interrupted-run handoff, same-input reuse,
process-local concurrency limits and single-replica node constraints. These
do not replace our durable intent, generation/fence and multi-profile
requirements. AgentField's handler-registration benchmark is not an active
coding-agent capacity result; neither is our architecture target.

The central record includes contrary evidence, alternatives, ordinal scores,
conditional LOC ranges, research/stop criteria and exact source pins. Start
with existing evidence inventory and one disposable counterexample per
uncovered owner gap. A separate new graph engine, universal agent manager,
scheduler, policy engine or custom discovery protocol is out of scope.
Zero new production lines. Do not reopen accepted choices, treat this
research as an implementation instruction, or add a new release gate.

### Deeper verification and owner follow-through

The [second pinned source review](https://github.com/agent-teams-ai/engineering-research/blob/3b8f8648a78e68292bf5cff64ace0373f69083f4/docs/competitors/competitor-watchlist.md#agentfield-deeper-verification-2026-11-30)
contains AF-R01-R08, thirty immutable source references, eight executed
isolated algorithm probes, contrary evidence, alternatives and remaining
real-system E2E experiments. The extracted Go probe is not an upstream
server run or product qualification.

AF-R01 confirms the source matcher ignores the version and invocation occurrence; isolated numeric
canonicalization probes collapse distinct large integers and duplicate fields. Keep ADR-0046 and OD-032
exact-value and receipt semantics; distinguish Temporal history, same-operation receipt replay, and
opt-in pure-result reuse across Runs. Test late child completion, deliberate repeated equal input and
lost successor response. AF-R02 confirms a zero-weight selector can receive traffic and has no
Run-affinity input: separate disabled eligibility and persist selected profile per Run. AF-R04 requires
typed approval round, effect, responder and cutoff; a completed form is not a mandatory safety approval.
AF-R06/R07 require durable remote intent and separate external discovery/binding/authority; AF-R08 routes
Memory to verified scoped access. These refine existing owners, not new gates.

Reconcile against current owner tests before any implementation. The
central record explicitly keeps unverified deployment behavior open.
Zero production changes; no adopted ADR, dependency or qualification.

### Retained evidence and owner gap reconciliation

The [third pinned review](https://github.com/agent-teams-ai/engineering-research/blob/d55ef151e3d0f12840764ee6e07041f24e43c7a2/docs/competitors/competitor-watchlist.md#agentfield-evidence-reconciliation-and-owner-gap-review-2026-11-30)
retains the previous eight and eight further executed isolated cases,
exact source/log Git blobs and the current owner evidence inventory.
All 16 cases passed their observation or control assertions, not an
upstream server or product E2E. No existing qualification is promoted.

The new SQLite probe demonstrates that the inspected upstream storage lookup
may skip weighted selection even for versioned-only registrations. For the
new-Run version-selection seam, test actual routing rather than the setter
or selector in isolation; persist the selected version and reject a stale
configuration/authority basis. The approval probe reproduces an old explicit
request ID resolving a later waiter through execution-ID fallback. OD-026
must reject conflicting round, Run, execution generation and effect
identities at admission and continuation; an unknown old round is never
an answer to a new round. Existing Temporal native component evidence and
the Run authority state model cover different scopes and do not need
replacement. Real cross-Run pure artifact reuse and the remote enrollment
slice remain owner-specific decisions, not new product requirements.

Use the existing owner slices and negative tests for remaining real-system
qualification. No new dependency, production change or accepted decision.

### Approval transaction evidence refinement

The [approval storage study](https://github.com/agent-teams-ai/engineering-research/blob/095e98ae29f7d57a3a4c269381ebc48f90ee9ec9/docs/competitors/competitor-watchlist.md#agentfield-approval-storage-transition-verification-2026-11-30)
retains eight additional SQLite projection cases. AgentField's storage
locks and terminal state guards are real protections, but the projected
admission predicates allow a conflicting or delayed decision to write
a different pending round even with serialized transactions. A fresh
sequential duplicate and terminal cancellation are correctly rejected.
OD-026 should admit the exact question, round, effect and authority
generation in the same transaction as the decision receipt and outbox
intent. A duplicate must replay that receipt, not resolve another round.
Test two controllers with controlled barriers and interruption between
writes; no new approval service or distributed lock is proposed. These
are source-based transaction projections, not actual upstream Go or
product E2E results. Preserve existing owner scope and qualification.

### Delivery and observation evidence refinement

The [relay and delivery verification](https://github.com/agent-teams-ai/engineering-research/blob/62f578ed254c5211659e8fc9f12a3b0a1e9aad57/docs/competitors/competitor-watchlist.md#agentfield-durable-relay-and-webhook-delivery-verification-2026-11-30)
contains seven additional isolated SQL assertions and a retained
child-process claim-exit experiment. The complete shared dossier has
53 isolated cases; it is not a full upstream server or product E2E.

The durable relay and delivery study distinguishes a stored transcript
from a command receipt and a terminal event. The inspected upstream
webhook SQL accepts pending registrations before terminal execution,
and a committed delivery claim is not selected again after a process
exit. A stale final update can also overwrite a newer delivery.
Reuse the existing event and notification owners: immutable eligible
event, bounded claim and generation, exact receiver identity, durable
retry state, and reconciliation of uncertain acceptance. For observed
events, preserve the owner feed, cursor and explicit retention gaps.
Do not build a second relay or scheduler.

Use the existing owner qualification for the remaining real-system
experiments. No production change or new release gate is introduced.

### Released-server evidence refinement

The [released-server verification](https://github.com/agent-teams-ai/engineering-research/blob/ea134a9cf6916080edecde8a0f388d740c058edf/docs/competitors/competitor-watchlist.md#agentfield-released-server-verification-2026-11-30)
retains the hash-verified AgentField v0.1.147 binary identity, three
successful local HTTP experiment scripts and five real-server scenario
groups, separately from the 53 isolated cases. The earlier inability
to acquire the binary is resolved. The control plane and SQLite were
real; worker and receiver were synthetic loopback fixtures.

The actual released-server evidence now confirms the version-routing
and re-registration behavior, the execution-level direct approval round
semantics, and the early terminal webhook plus crash-after-claim
observations. A signed callback naming the old round was correctly
rejected, whereas the execution-level direct answer resolved the current
round. Preserve exact round and authority identity, immutable eligible
event and durable claim receipt. The real controller restart retained
the unresolved delivery; no normal recovery was observed through startup
and one complete polling interval. These tests strengthen OD-026/OD-032
acceptance, not a new notification owner or an adopted dependency.

The initial released-server profile did not cover multi-controller
PostgreSQL, real provider continuation or shared-tenant qualification.
Later sections refine the PostgreSQL evidence. This document
promotes only the competitor evidence class for the tested scenarios;
no qualification of our product, new decision or release gate follows.

### Released replay and Memory evidence refinement

The [nested replay experiment](https://github.com/agent-teams-ai/engineering-research/blob/0db211120c59078fdcca68de82ec971925084192/docs/competitors/competitor-watchlist.md#af-l06--actual-nested-replay-and-occurrence-identity)
confirms that the actual released controller can reuse the first
original result for two equal-input child occurrences. Preserve distinct
intended operation identity and separate receipt replay, durable workflow
history and opt-in pure-result reuse. Existing Run and Temporal owners
remain authoritative; no additional cache or workflow engine is proposed.

The [Memory authority experiment](https://github.com/agent-teams-ai/engineering-research/blob/0db211120c59078fdcca68de82ec971925084192/docs/competitors/competitor-watchlist.md#af-l07--actual-memory-scope-and-caller-identity-boundaries)
adds 32 HTTP assertions across two local authorization profiles.
Explicit session/workflow reads and history have shared selector
semantics, while wildcard history excludes non-participating events.
Registered actor ownership is checked, but unsigned API-key callers
use asserted identity even with DID request authentication enabled.
For existing Run and Agent Context contracts, resource identifiers
are locators, not permission grants. Require verified tenant and
principal, current authority, and equivalent direct and stream
access checks. Separate participation history from current permission.
This is competitor evidence, not qualification of our product.
No new dependency, authority owner or release gate is introduced.

### Released signed DID evidence refinement

The [signed DID experiment](https://github.com/agent-teams-ai/engineering-research/blob/8311cc73702c94458e8a2483956d78dae7b03c2d/docs/competitors/competitor-watchlist.md#af-l08--actual-signed-did-request-and-memory-scope-boundaries)
adds 14 passing HTTP assertions on the verified release. Verified
DID precedence, body tampering rejection, timestamp checks and
same-process signature replay rejection are positive controls.
Two separately signed synthetic agent identities using one shared
API key still share session-scoped access. This is not an
independently credentialed tenant test or a signature bypass.

For Run and Agent Context, independently authorize the verified
principal for the precise session or Run and intended operation;
shared selector semantics are not a tenant isolation contract.
Cross-process replay, resource-selector binding and DID revocation
are open qualification questions. No new dependency, adopted
architecture decision, product qualification or gate follows.

### Released crash and recovery evidence refinement

The [worker replacement experiment](https://github.com/agent-teams-ai/engineering-research/blob/35c858927d075a4a3c3db371a13f98d2e5d36c59/docs/competitors/competitor-watchlist.md#af-l09--live-worker-replacement-and-terminal-state-divergence)
reproduced an execution changing from failed to succeeded after
the old worker's late response, while its workflow record stayed
failed. Both stored rows were read back directly. The
[controller timer](https://github.com/agent-teams-ai/engineering-research/blob/35c858927d075a4a3c3db371a13f98d2e5d36c59/docs/competitors/competitor-watchlist.md#af-l10--controller-crash-during-deferred-orphan-reap)
and [queue crash](https://github.com/agent-teams-ai/engineering-research/blob/35c858927d075a4a3c3db371a13f98d2e5d36c59/docs/competitors/competitor-watchlist.md#af-l11--accepted-queue-after-hard-controller-crash)
experiments also demonstrate lost deferred recovery and dispatch
progress after process death, under the isolated local profile.

For existing Run, workflow and observation owners, accept and
persist the exact generation and operation basis before dispatch.
Reject stale terminal writes; reconstruct projections from the
committed authority and retain late observations separately.
Test hard controller death after admission, and before or after
worker dispatch; reconcile unknown acceptance without repeating
effects. Preserve existing Temporal and durable event contracts.
No new scheduler, dependency, product qualification or gate.

### Released automatic recovery and shared capacity evidence

The [automatic handoff experiment](https://github.com/agent-teams-ai/engineering-research/blob/c7e3bdb8b8abb480a8dd419688abac789b166a3c/docs/competitors/competitor-watchlist.md#af-l12--automatic-handoff-before-old-worker-completion)
observed a new Run succeeding before the old worker settled.
The old execution then reported success while its workflow stayed
failed. Early completion before the grace deadline correctly
prevented automatic restart.

The [shared PostgreSQL admission experiment](https://github.com/agent-teams-ai/engineering-research/blob/c7e3bdb8b8abb480a8dd419688abac789b166a3c/docs/competitors/competitor-watchlist.md#af-l13--shared-postgresql-and-per-controller-admission)
confirmed two real controllers each accepting one held invocation
of the same agent, despite each local limit being one. Both
rejected further local admissions and restored capacity after
completion. The knob is process-local, not a fleet-wide budget.

The [concurrent automatic handoff experiment](https://github.com/agent-teams-ai/engineering-research/blob/c7e3bdb8b8abb480a8dd419688abac789b166a3c/docs/competitors/competitor-watchlist.md#af-l14--concurrent-automatic-handoff-on-shared-postgresql)
used an intentional SQL timing barrier in a disposable database.
Both controllers dispatched successors before the source forward
pointer was committed. Both successors succeeded with distinct
Run IDs and the same source and attempt number; only one source
pointer remained visible. This reproduces the documented upstream
limitation, not an uninstrumented race frequency or actual duplicate
external provider effect.

For existing Run and Temporal owners, reserve a durable, unique,
generation-bound successor or reconciliation intent before dispatch.
Test two simultaneous recovery controllers, delayed persistence,
both lineage directions and actual worker invocation count.
Separate process-local throttles from authoritative shared capacity,
including descendant budgets and expiry. Preserve the current Run,
Runtime custody and effect reconciliation boundaries.
The two-controller tests ran on one hosted Linux runner with real
PostgreSQL 16.16 and a hash-verified v0.1.147 binary. Network
partitions, independent tenants and native provider continuation
remain separate qualifications. No production change, dependency,
new architecture decision or release gate is introduced.

## Paradev implementation reference (2026-12-02; advisory)

[Central source-pinned research dossier](https://github.com/agent-teams-ai/engineering-research/blob/bac02d07ee3bce3a0b4b2efd318ce0510c9597e7/docs/competitors/competitor-watchlist.md#paradev-targeted-source-audit-2026-12-02) (PD-01/02/06–09/14–18). Durable coordination, persistent agent identities, channels, task ownership and delegation, routines, attention and agent-drivable CLI/SDK/MCP. Compare existing team/task/Run ownership, consumption and event contracts before proposing changes; do not treat Temporal or local task-slot limits as an adopted orchestration or capacity mechanism.

Reference only: inspected source and documented claims, no executed competitor benchmark or adoption. First reconcile current owner evidence; preserve accepted decisions, existing gates, and smallest real consumer scope. Review counterexamples and independent evidence before changing any contract. No new implementation is authorized by this link.

## Always-on implementation questions (2026-12-05)

The owner requested that the [shared always-on research questions](https://github.com/agent-teams-ai/engineering-research/blob/1f33e2a3c0132f82243bc24288b741923270c320/docs/studies/always-on-agents-open-questions-2026-12-05.md#questions-to-revisit)
be retained for later implementation study. That source records the article
review and its limitations as research evidence, not adopted architecture.
The questions below route to existing owners; they do not select designs,
declare implementation defects or add a readiness gate.

| Topic | Existing owner and question to investigate | Observation to seek in the affected slice |
| --- | --- | --- |
| Triggered work | [OD-049](../open-decisions/OD-049-trigger-originated-work.md): when should an occurrence create Work, and when should it wake existing Work? How do missed fires, overlap, duplicate intake, definition changes and current authority interact? | Restart around occurrence admission and Work creation; account for every admitted occurrence through the selected policy without inferring product semantics from an engine timer. |
| Recovery progress | [OD-013](../open-decisions/OD-013-partial-failure-and-compensation.md) and [eventing](../architecture/eventing-and-reliability.md): after a duplicate is recognized or an unsafe repeat is refused, which durable process makes the original work progress or exposes an unresolved outcome? | Lose the Host or worker after admission and before outcome recording. Observe both preserved identity and eventual progress or an explicit unresolved state; deduplication alone proves neither recovery nor completion. |
| Deferred approval | [OD-032](../open-decisions/OD-032-last-mile-side-effect-safety.md) with [OD-026](../open-decisions/OD-026-communication-notification-and-attention.md): what pending decision, exact action basis and continuation information survive a cold restart? Which provider continuation capabilities are actually available? | Restart while an answer is pending; inspect valid, duplicate, stale and revoked answers plus unrelated work. Distinguish a recorded approval from current grants, runtime permission and successful continuation. |
| Reusable memory | [OD-053](../open-decisions/OD-053-agent-working-memory.md#owner-direction-reusable-memory-library-2026-12-05): how should the intended universal memory SDK/library connect to existing product owners without becoming another authority for Work or instructions? | A later Run retrieves only eligible memory with its source restrictions; compare a second consumer's independence. Study the open scope, revision, materialization and erasure questions before selecting a contract. |
| Durable results | [OD-026](../open-decisions/OD-026-communication-notification-and-attention.md) and [eventing](../architecture/eventing-and-reliability.md): which source record, dispatch intent and receiver evidence support the selected result-delivery promise? | Interrupt delivery after result commit, disconnect the client and lose a delivery acknowledgement. Distinguish outcome availability, publication, presentation and human acknowledgement; identify possible duplicate or missing notifications. |
| Bounded consumption | [OD-024](../open-decisions/OD-024-usage-accounting-boundaries-and-exact-quantities.md): how do periodic wakeups, retries, repeated failures and descendant work consume the selected budget, including uncertain provider outcomes? | Observe concurrent admissions and recovery across the applicable owners and limits. Separate spend estimates, technical capacity and authoritative product allowance; retain deferred or refused work visibly. |
| Local operating cost | [OD-021](../open-decisions/OD-021-local-supervisor-lifecycle-and-distribution.md), [OD-039](../open-decisions/OD-039-deployment-qualification-attestation.md) and [deployment profiles](../architecture/deployment-profiles.md#concurrent-execution-target): what does the complete selected composition cost when idle, when waking and with one executing Agent? | Measure actual processes, memory, startup, wake, recovery and shutdown on declared hardware. Parked workflows and zero model calls do not establish a low-cost or continuously available local deployment. |

The selected slice should identify which questions apply, what existing evidence
already answers them and what remains unknown. These proposed observations are
not executed E2E results or a requirement to implement every capability at once.
Use the existing owner records for any later decision and qualification. The
accepted Runtime ownership, event contracts, Temporal selection and service-role
boundaries remain the baseline; no replacement is selected by this comparison.
## Native harness calibration review (2026-12-09)

**AI-assisted source review; advisory, not an accepted decision or completed
evaluation.** Owner requested a critical review and annotations for later
local implementation. Preserve the large, reusable, foundation-first ecosystem
direction; this is not a request to simplify away product or library boundaries.
Severity is conditional impact on intended product behavior (10 = highest);
confidence is the strength of evidence for applicability, not a measured
probability. No production incident, live provider comparison, capacity
measurement or approved implementation is claimed.

Source: Lance Martin, [Unhobbling agent harnesses](https://claude.dev/blog/unhobbling-agent-harnesses/),
2026-12-08. The vendor's support-ticket experiments used intentionally added
patterns, a narrow task distribution and specific Claude models. Reported cost
differences (~23% repeat lookup, ~89% reviewer on every tool call, ~55%
mandatory delegation, ~11% instruction booster) are evidence for those
comparisons only. The later mathematical proof used a different model and
parts of an earlier proof, so the savings cannot be attributed solely to
coordination tooling. These results justify local controlled experiments, not
a universal default or removal of checks. The article itself retains necessary
boundaries and hard backstops. Corroborating vendor documentation:
[Claude SDK subagents](https://platform.claude.com/cookbook/claude-agent-sdk-01-the-chief-of-staff-agent)
and [dynamic workflows](https://platform.claude.com/cookbook/claude-agent-sdk-08-dynamic-workflows):
native specialization and deliberate structured execution both remain useful.
Neither document qualifies our integration or another provider.

Inspected Orchestrator main `e53033ba354cb7d312a15e2d409695b46f641e01`
and Runtime main `7960ced3c4bd3d7d367ea42e311045c677c01ba4` on 2026-12-09.
The current Agent Context sandbox manifest API only reads admitted manifest
facts; it does not implement a universal prompt/compiler. The accepted
architecture, experimental adapters, proposed tactical models and future
qualification must not be conflated.

| ID | Revised conditional risk / confidence | Source finding, counterevidence and route |
| --- | --- | --- |
| NH-01 | Native capability loss: 8/10 / medium | The Runtime [TEST adapter](https://github.com/agent-teams-ai/agent-runtime/blob/7960ced3c4bd3d7d367ea42e311045c677c01ba4/experiments/interactive-provider-contract/src/claude/config.ts#L32-L48) rejects broad native tool prefixes. This is deliberate isolation, not a production bug. Its own July child-effect/roster/abort tests show why removing this guard blindly is unsafe. Review eligible native scratch/planning tools separately from product Team/Task writers and effectful child operations; use the existing Runtime owner/profile and conformance. |
| NH-02 | Resource signals: 7/10 / medium | [OD-024](../open-decisions/OD-024-usage-accounting-boundaries-and-exact-quantities.md#open-research-resource-signals-visible-to-agents-2026-12-09) owns real allowance; technical Runtime limits are distinct. Current SPI lacks explicit model-facing remaining-resource semantics, but other/native delivery may exist. Measure truthful advisory signals, premature stops and handoff; keep authoritative reservations and hard limits. |
| NH-03 | Active-turn guidance: 7/10 / medium | [OD-026](../open-decisions/OD-026-communication-notification-and-attention.md#open-research-adaptive-delivery-and-coordination-2026-12-09) and existing Runtime session contracts; current scoped serial handoff is intentional. Test safe native steering vs next-turn fallback; never synthesize universal capability. |
| NH-04 | Cognitive OODA overhead: 7/10 / medium | [OD-033](../open-decisions/OD-033-ooda-convergence-and-context-activation.md#open-research-calibration-of-orchestration-work-2026-12-09) already rejects a global coordinator and includes no-op suppression. Risk only if optional cognitive steps become unconditional per native step. Measure both safety and useful throughput. |
| NH-05 | Missing comparative effectiveness evidence: 8/10 / high for inspected scope | The available plans and scoped tests establish contract behavior rather than native-vs-wrapped agent effectiveness. [Task Verification](https://github.com/agent-teams-ai/task-verification/blob/main/README.md) is experimental; live-review experiments are a different question. Absence of an observed comparison is not proof no private or other evaluation exists. Inventory existing research before running a new campaign. |
| NH-06 | Redundant context processing: 6/10 / medium-low | [ADR-0073](../decisions/0073-separate-agent-context-bounded-context.md) explicitly keeps provider formatting, tokenization, cache and compaction in AR; [Agent Context](../domain/contexts/agent-context/README.md) admits only the sandbox manifest. Preserve the owner and provenance. Avoid transmitting an entire organization/Run history or repeatedly summarizing unchanged native session state. Compare minimal required contributions plus on-demand retrieval with broader eager delivery, under identical authorization/omission/revocation guarantees. No claim of existing giant-prompt implementation. |
| NH-07 | Delayed empirical feedback: 5/10 / medium | The [foundation-first vision](https://github.com/agent-teams-ai/.github/blob/ced908bed7c4ef6b7f256c057b789f7e2af78c65/docs/architecture/ecosystem-vision.md#foundation-first-delivery) already calls for realistic disposable consumer fixtures and explicitly limits future prerequisites. The owner expects large-scale reuse, independent open-source consumers and a coherent ecosystem. Foundation-first is not a defect; risk is only stale cognitive assumptions or fixtures that miss real agent behavior. Use the earliest admitted thin real consumer and independent fixtures in parallel, not a duplicate prototype or bypass of foundation qualification. |
| NH-08 | Too narrow or overlapping model tools: 6/10 / low-medium | [Extension points](../architecture/extension-points.md#mcp-and-tool-surfaces) separates runtime and product tools, without requiring a particular number of tools. Test cohesive general scratch/coordination mechanisms, discovery and progressive disclosure against task-specific tools. Canonical mutations, grants, budgets and durable effects keep typed owner commands and last-mile checks. No direct product DB access or replacement service. |
| NH-09 | Excess review rituals: 6/10 / medium | [OD-027](../open-decisions/OD-027-configurable-work-lifecycle.md#open-research-verification-effort-and-configurable-process-2026-12-09); ADR-0072 already supports a fast path and exact completion evidence. No current mandatory per-tool LLM reviewer found. Compare optional review levels; retain independent/deterministic gates when risk or policy requires. |
| NH-10 | Mandatory fixed planning: 5/10 / medium | [OD-055](../open-decisions/OD-055-plan-first-execution.md#open-research-avoid-prescribing-a-solution-by-default-2026-12-09) is open, not mandatory. Compare agent-chosen, explicit and risk-required plans; use existing artifacts when sufficient. |
| NH-11 | Forced hierarchy: 2/10 / high confidence in counterevidence | [ADR-0101](../decisions/0101-run-specific-rosters-coordination-and-exclusive-agent-occupancy.md) defines an ordinary optional coordinator and peer cooperation. No defect established. Compare optional delegation, single agent and explicitly chosen teams; do not conflate product Agent occupancy with technical child execution. |
| NH-12 | Legacy cognitive prompt scaffolding: 6/10 / low | Inspect actual product-contributed instructions, skills and tool descriptions, not repository engineering rules as if all were injected into every model. Look for scripted reasoning, duplicated prompts, blanket boosters or mandatory procedural steps that no longer improve the selected model. Retain goal, rationale, acceptance criteria, safety, user preferences and exact policy. Compare matched native effort settings and prompt ablations; do not request private reasoning traces or rely on provider names alone. |
| NH-13 | Silent harness impediments: 6/10 / low | The article suggests a problem-reporting tool. Inspect the existing typed Runtime diagnostics, Work/Attention and failure routes first. Can an agent report an unavailable dependency, ambiguous task, repeated no-progress loop or missing capability durably without self-grant, pretending completion or spawning unbounded recovery? Prefer an existing advisory result/message route with dedupe and redaction over a new generic tool or service. |

### Suggested comparative evidence, not a release requirement

Use existing Engineering Research and owning qualification plans. Select a
bounded, independently scored fixture corpus with solo fixes, larger coding
tasks, parallelizable research/implementation, interrupted work and
authorization/unknown-effect negatives. Compare (A) native provider, (B) same
native harness through Runtime, (C) minimal admitted Orchestrator, (D)
agent-selected delegation and (E) explicit workflow/review; each comparison
must keep model/release/effort, tools, effective grants, workspace snapshot,
task, real resource limit and scoring oracle as comparable as possible.
Disclose incomparable capabilities and extra guarantees rather than claiming
a faster unsafe baseline is superior. Repeat sufficiently to report variance,
task success and critical negative failures; track tokens/spend, latency
(including wake and handoff), useful progress, recovery, duplicated calls,
and marginal review value. Avoid evaluating on the same model's unverified
self-report. Change one optional intervention at a time, retain failures and
exact evidence tuples, and re-evaluate only affected model/profile changes.
No live account, new benchmark service, new package or implementation scope
is authorized by this note. No automatic requalification of unrelated
foundation mechanisms.

### Disposition

The earlier audit's highest scores treated experimental absences and design
hypotheses too strongly. Revised severities above reflect the limited evidence
and existing accepted constraints. Do not reclassify a deliberate TEST-only
guard, open decision, or missing measurement as a confirmed production error.
Keep the required foundation, DDD owners, process boundaries, least privilege,
idempotency, reconciliation, completion evidence and fail-closed qualification.
The candidate principle is to preserve native cognitive capabilities within
each independently qualified profile and require evidence for additional
optional cognitive control. It is a research hypothesis, not new architecture
authority. This annotation changes no behavior or accepted ADR.

