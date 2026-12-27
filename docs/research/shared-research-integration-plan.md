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

For the first agent, execution adapters, recovery and evaluation, see the
[PraisonAI review for component owners](#praisonai-review-for-component-owners).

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

Source: Lance Martin, [Anthropic's harness article](https://claude.dev/blog/unhobbling-agent-harnesses/),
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

| ID | Revised conditional risk / confidence | Source finding, contrary evidence and route |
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
| NH-11 | Forced hierarchy: 2/10 / high confidence in contrary evidence | [ADR-0101](../decisions/0101-run-specific-rosters-coordination-and-exclusive-agent-occupancy.md) defines an ordinary optional coordinator and peer cooperation. No defect established. Compare optional delegation, single agent and explicitly chosen teams; do not conflate product Agent occupancy with technical child execution. |
| NH-12 | Legacy cognitive prompt scaffolding: 6/10 / low | Inspect actual product-contributed instructions, skills and tool descriptions, not repository engineering rules as if all were injected into every model. Look for scripted reasoning, duplicated prompts, blanket boosters or mandatory procedural steps that no longer improve the selected model. Retain goal, rationale, acceptance criteria, safety, user preferences and exact policy. Compare matched native effort settings and prompt ablations; do not request private reasoning traces or rely on provider names alone. |
| NH-13 | Silent harness impediments: 6/10 / low | The article suggests a problem-reporting tool. Inspect the existing typed Runtime diagnostics, Work/Attention and failure routes first. Can an agent report an unavailable dependency, ambiguous task, repeated no-progress loop or missing capability durably without self-grant, pretending completion or spawning unbounded recovery? Prefer an existing advisory result/message route with dedupe and redaction over a new generic tool or service. |

### Suggested comparative evidence, not a release requirement

Use existing Engineering Research and owning qualification plans. Select a
bounded, independently scored fixture corpus with solo fixes, larger coding
tasks, independent parallel research/implementation, interrupted work and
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
is authorized by this note. No automatic repeated qualification of unrelated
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

## Ten-pass critical follow-up (2026-12-09)

**Advisory source review, not ten independent reviewers, ten experimental
campaigns, a selected architecture or a new release gate.** The owner requested
ten rounds across all thirteen NH findings. The passes below re-examine the
same findings through different failure lenses and incorporate contrary evidence.
Inspected Orchestrator main `e53033ba354cb7d312a15e2d409695b46f641e01`,
Runtime main `7960ced3c4bd3d7d367ea42e311045c677c01ba4` and the
initial annotations in Orchestrator PR #171 / Runtime PR #289. Public source
documents were consulted on 2026-12-09; vendor documentation is moving and
does not establish availability in an installed SDK/CLI tuple. No live model,
load or end-to-end experiment was executed. Search coverage is incomplete;
an empty index response is not proof of absence.

### Pass 1 — Source and causal attribution

Re-read the original [Anthropic harness article](https://claude.dev/blog/unhobbling-agent-harnesses/)
and its [underlying 1,000-agent experiment](https://claude.dev/blog/safely-scaling-multi-agent-teams-with-fable-5-2/).
The article tests intentionally planted interventions, not an audit of our
system. Its verification example uses 44 tickets; the time-budget example
uses an advisory countdown rather than enforcement. In the later Lean run,
the team had pre-proved lemmas, defined milestones, a changed model, a
lead/helper hierarchy, deadline reminders, deterministic proof checking,
separate sandboxes and external monitoring. Earlier structured coordination
had actually rescued failing runs. The experiment therefore supports
autonomy inside an engineered boundary, not elimination of coordination,
specialization, safety reviews or durable state. Compare both article claims
and their controls before transferring NH-01/02/04/08/09/10/11/12.
In particular, its 1,000 sandboxes are not our fleet capacity evidence.

### Pass 2 — Independent and adverse evidence

- [External 9 Dec reproduction](https://news.sulat.com/2026/12/09/anthropic-unhobbling-agent-harnesses/)
  reports similar redundant lookup and per-tool review overhead across seven
  models but little booster effect. This is independent exploratory evidence,
  not a statistical replication: mock tools, 16 tickets, one trial per
  condition, all-perfect baselines and token counts rather than matched
  monetary costs. The reviewer prompt itself caused failures; the author discloses vendor
  ambassador affiliations. The booster comparison lacks the refund-history
  tool that explained the original effect. Do not infer
  that all checks or emphatic instructions are harmful.
- [Freehand](https://arxiv.org/abs/2612.02442v1) and its
  [public implementation](https://github.com/microsoft/FreeHand) compare a
  minimal shell/memory/meter harness against several native ones. Reported
  frontier-model gains reverse for some weaker models; the reference explicitly
  lacks a sandbox by default. The abstract and project page also give different
  aggregate cost reductions, so no percentage becomes a product target.
  This strengthens the case for testing model/profile-specific cognitive
  scaffolding (NH-01/02/05/06/08/10/12), not replacing our permission,
  custody, lifecycle or orchestration platform with a minimal harness.
- [Scaling Agent Systems](https://arxiv.org/abs/2512.08296v3) compares five
  topologies under controlled budgets in 260 configurations across six
  benchmarks (revision 3, 2026-04-08; earlier revisions had a smaller
  corpus). Decomposable tasks benefited, sequential tasks often degraded,
  and coordination affected error propagation. Its reported cross-validated
  fit is modest (R-squared 0.373), so this is not a reliable universal
  scheduler or predictor of coding-team size. Its thresholds are workload-specific,
  not a rule for our coding tasks. [MAST](https://papers.nips.cc/paper_files/paper/2025/hash/b1041e52d3be19f0a9bc491657488e4a-Abstract-Datasets_and_Benchmarks_Track.html)
  identifies specification, inter-agent alignment and verification/termination
  failures. [Communication failure study](https://arxiv.org/abs/2610.32060)
  additionally motivates testing disagreement retention; it studies failed
  trajectories, not a population failure rate. These support configurable
  topology, useful independent checks and bounded feedback (NH-04/05/09/11),
  not automatic maximum parallelism or consensus by vote.
- [Harness Sensitivity Audit](https://arxiv.org/abs/2612.06911v1), a recent
  preprint, examines one-setting changes and unchanged-harness reruns across
  models; tool decoys, ambiguous empty results and targeted re-query rules
  have heterogeneous effects. This is a direct counterexample to removing
  all retry/verification guidance. It strengthens NH-05/08/09/12/13 as
  evaluation questions, not as measured defects in Agent Teams.

- [Harness Squared](https://arxiv.org/abs/2610.14224v1) and its
  [reference implementation](https://github.com/google-research/harness2)
  report task-level and cross-task improvement of editable harness components,
  including for non-frontier profiles. This is evidence against a universal
  rule of removing structure. The reference warns that executor network
  access is unrestricted and Codex sandboxing is disabled; benchmark rubrics
  may be discoverable. Treat those results as a research input, not a
  security-equivalent baseline. An adaptive harness that can propose better
  guidance is interesting; allowing its editor to change grants, hard limits,
  canonical policy or executing artifacts would cross our existing boundaries.
  See the closing local follow-through for a bounded comparison.

### Pass 3 — Current source, accepted authority and scope

Re-read ADR-0072, ADR-0073, ADR-0101, OD-024/026/027/028/033/052/053/055,
the sandbox manifest read feature, the [runtime boundary](../architecture/runtime-boundary.md)
and the [testing strategy](../architecture/testing-strategy.md). ADR-0101
explicitly permits coordinator selection NONE and independent peer communication;
exclusive occupancy is about a canonical product Agent, not a blanket ban on
native technical children. OD-028 already separates provider compaction and
caching from product provenance and has a progressive retrieval spine.
ADR-0072 has transaction-local completion. The actual sandbox feature does not
compile general prompts. OD-033 already separates no-op, source reconciliation,
safety and activation lanes. OD-052/053 already cover untrusted derivations,
scope, stale memory and source acceptance. Do not count an accepted safeguard
as a missing mechanism or treat a proposed dossier as shipped code.
The [shared methodology](https://github.com/agent-teams-ai/engineering-research/blob/7817b6bb1383bf7b6ae0809d13a2777ef069b0b7/docs/methodology/evaluation-methodology.md)
already distinguishes modeled, inspected and observed evidence.
Extend that route rather than create another evaluation authority.

### Pass 4 — Provider and execution semantics

The interactive profile's serial handoff is an accepted constraint, while the
frozen contained-turn path explicitly uses a one-turn limit and a restricted
tool set. Neither proves a universal V3 limitation. Runtime's prior Claude
tests show queued input survives an interrupt and child handlers can outlive
parent abort. Codex's public [turn steering](https://learn.chatgpt.com/docs/app-server)
requires the expected active turn; [ACP v1](https://github.com/agentclientprotocol/agent-client-protocol/blob/main/docs/protocol/v1/prompt-turn.mdx)
and [ACP v2 migration](https://github.com/agentclientprotocol/agent-client-protocol/blob/main/docs/protocol/v2/migration.mdx)
give different insertion, cancellation and completion semantics. Do not
equate insertion, queued delivery, model incorporation, abort request and
settled effects. The Runtime companion plan records the provider-specific
matrix and required exact-version probes. NH-01/03 are concrete scoped
limits with conditional risks on broader profiles, not fixes to the frozen
paths. NH-11 must preserve product and technical child identity separation.

### Pass 5 — Resource, progress and stop semantics

[Claude task budgets](https://platform.claude.com/docs/en/build-with-claude/task-budgets)
warn against double-decrementing remaining budget when resending full
history; [Managed Agents session budgets](https://platform.claude.com/docs/en/managed-agents/budgets)
have separate session, thread and workflow outcomes and permit settlement
events at the cap. These are not interchangeable with Agent SDK options,
subscription usage or authoritative Consumption Governance reservations.
Study NH-02 and NH-13 together: truthful signals are useful only if their
basis, age, authority, limits and continuation owner are clear. Distinguish
actual execution time, queue/wait time, wall deadline, local monotonic time,
remaining context, output allowance, effort and spend. A provider usage
estimate is not the real remaining subscription quota. A handoff note alone
does not schedule a successor; budget exhaustion, context limit, a human stop,
approval wait, provider refusal, normal turn end, unknown effect and Work
completion must remain separate. Bound retries; never override a human stop
or pressure an agent to bypass safety/approval. Test native counters first.

### Pass 6 — Context, memory, instructions and observation

[Tool context management](https://platform.claude.com/docs/en/agents-and-tools/tool-use/manage-tool-context)
distinguishes definition loading, intermediate results, caching and context
editing; one optimization cannot fix all four. OD-028 already has required
versus advisory content and permits authorized retrieval handles. OD-053's
memory direction is a reusable library, not a second runtime transcript.
For NH-06/08/12 measure actual model-visible prompt segments, contribution
source and applicable scope, stable prefix/cache hit rate, tool schema bytes,
compaction frequency, lost facts, repeated retrieval and outcome. Separate
organizational AGENTS/ADR authoring guidance from text actually supplied to
agents. Inspect native skills, configured instructions, plugin contributions
and SDK/provider defaults; do not load personal secrets into telemetry.
Retain authority/provenance, erasure and required-content rules; never drop
a security constraint or a user-requested procedure merely to save tokens.
Test stale/superseded memory, contradictory instructions, newly revoked
retrieval and required evidence during provider switch. Provider cache and
opaque checkpoints are not shared memory or portable semantic truth.

### Pass 7 — Tool surfaces and threat model

[AgentDojo](https://arxiv.org/abs/2406.13352) demonstrates that untrusted
tool output can compromise agent behavior even without directly changing
instructions. The FLT experiment uses an unprivileged collaboration DB
through a gateway, not unrestricted access to a multi-tenant product DB.
Use separate categories: general scratch/analysis capabilities, narrow
product commands, technical/native execution and explicit policy gates.
General tools can reduce cognitive friction while still requiring scoped
resource permissions and receiver enforcement. A shell, SQL or code-mode
bridge must not become an escape from tenant/RLS, approval, audit, budgets,
idempotency, revocation or plugin trust. Neither hiding a tool schema nor
an LLM reviewer is authorization. For NH-01/06/08/12/13 compare native
tool search, scoped on-demand discovery and a small cohesive catalog;
exercise unknown tool, fabricated inputs, empty success, duplicate effects,
stale capability after update, injected instructions in tool output and
cross-scope retrieval. Reuse OD-052 and OD-043; no new universal tool broker,
database or security model selected.

### Pass 8 — Planning, verification, teams and recovery

Separate (a) cognitive strategy, (b) explicit user workflow, (c) irreversible
effect preconditions, (d) independently checkable completion evidence and
(e) durable coordination. The [Claude verification discussion](https://claude.dev/blog/how-the-claude-code-team-thinks-about-verification/)
and [dynamic workflow documentation](https://platform.claude.com/docs/en/managed-agents/multiagent-orchestration)
are themselves contrary evidence to a blanket ban on structured work.
For NH-04/09/10/11 compare no required plan, agent-selected planning,
explicit approved plan, simple completion, final review and risk-triggered
review. Use identical acceptance criteria and enforce required review
independently. Include naturally serial work, independent files, shared
conflicting state, ambiguous requirements, partial failure, orphan child
and a reviewer catching a real defect. An agent-selected specialist may
reduce context load; duplicated parent/child work and correlated model
errors can negate that. Do not change saved roles, force role replacement,
invent a product coordinator, require every native child to be a product
Task, or silently accept stale plans. Record disagreements and evidence,
not majority approval as truth.

### Pass 9 — Ecosystem, scale and economic trade-offs

The owner explicitly builds a broad, reusable ecosystem. Foundation-first,
DDD, independent SDKs, accepted role boundaries and future fleet envelopes
are intentional and not cognitive scaffolding. Existing
[reliability objectives](../architecture/reliability-objectives.md)
already require measuring cold start, ready/parked idle, first useful
execution, loaded profiles, control progress and resource use. NH-07 is
therefore a low-to-moderate feedback-loop risk, not architecture criticism.
For NH-04/06/07/08/13 measure avoidable per-model-call overhead separately
from necessary durable/control cost. Instrument existing boundaries:
installation (cold), Host boot, session attach, admission, context
composition, provider time, tool time, delivery/reconcile and cleanup.
Use the same exact release and hardware; compare idle/single-agent and
declared multi-agent loads, local and server separately. Track p50/p95,
queue delay, DB/broker/resource load, useful completed tasks and cancellation
progress. A count of stored Agents or parked runs is not active fleet scale.
Do not remove required roles, change Temporal, bypass accepted qualification
or duplicate a library to improve a demo. Reuse realistic disposable
consumers and the earliest admitted real product journey in parallel.

### Pass 10 — Falsification and decision convergence

Reconcile all NH rows with contrary evidence and owner boundaries. The
[Anthropic eval guide](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)
and the existing [Task Verification experiment plan](https://github.com/agent-teams-ai/task-verification/blob/main/docs/experiments/2026-11-12-stage-a-b-experiment-plan.md)
emphasize actual environment outcome, independent oracle, exact artifact
and distinction between whole-profile and single-factor comparison.
Task Verification is not a second orchestrator or yet a live effectiveness
benchmark. Keep severity conditional and confidence qualitative. The matrix
below is the updated disposition for every prior risk, not thirteen proposed
features. No evidence justifies removing accepted invariants or assigning
a new implementation today. Review the final patch for changes to accepted
bytes, source authority, unsupported claims and duplicated research.

### Risk-by-risk questions, evidence and disposition

Severity is impact if the hypothesized problem materializes; confidence
refers to applicability to the inspected target, not a statistical probability.
A scoped limitation can be confirmed while its adverse effect remains
unmeasured. Retain the earlier notes as the first review; this table is the
latest calibration, superseding their risk estimates only, not architecture.

| ID | Revised risk / confidence | What to study and how to decide objectively |
| --- | --- | --- |
| NH-01 | 8/10 / medium; scoped restrictions confirmed | Inventory exact runtime profile, native capability, exposure vs auto-approval vs enforcing authority. Test scratch/planning, skill discovery, read-only and effectful children separately, against actual native baseline; qualify scope/child accounting/custody/late effects. Keep contained and TEST guards; change only an admitted profile when capability loss and safe mapping are demonstrated. |
| NH-02 | 7/10 / medium; interface omission scoped | Find actual native effort/meter, provider response usage, subscription limits and owner signals; verify no duplicated decrement or invented remaining allowance. Compare none/native/on-demand/stale/undersized under equal enforced limits. Inspect stop reasons and whether continuation exists; reject premature handoff or overspend. |
| NH-03 | 7/10 / medium-high for scoped API, impact unmeasured | Exact native Codex/Claude/OpenCode/ACP versions and semantics; classify steering vs insertion vs next-turn queue vs cancellation. Test useful correction during long tool and pending approval, concurrent stop, lost ACK/reconnect and old generation. No broad fallback or unsupported claim. |
| NH-04 | 7/10 / medium | Trace an authorized native turn to count actual cognitive, persistence and wake work. Compare stable same-source events versus genuine invalidation, noisy tenant and late revoke. Optimize only redundant assembly/triage, not last-mile safety or durable receipt. |
| NH-05 | 8/10 / high for reviewed scope | Inventory existing empirical campaigns, then run matched comparisons and one-factor ablations (method below). Keep outcome quality, effect safety and platform costs distinct. Negative/uncertain evidence retained; no private-research absence assertion. |
| NH-06 | 6/10 / medium-low | Inspect real prompt/profile bytes and native compaction ownership before assuming duplicated context. Compare minimal required spine, scoped retrieval and eager optional context; test required fact survival and cache/retrieval cost. Existing ADR-0073/OD-028 already address much of risk. |
| NH-07 | 4/10 / medium | Check existing foundation fixtures and independent consumer journeys, time from model capability change to useful behavioral evidence, cold/warm costs and portability. Reuse ecosystem and accepted gates; neither package count nor architectural completeness measures overengineering. Do not reduce foundation scope. |
| NH-08 | 6/10 / medium-low | Census actual tools per selected profile, overlapping semantics and schema cost. Compare discoverable typed tools, cohesive generic scratch tools and a catalog with decoys; count wrong selection, missing capabilities, privilege escapes and cost. No product SQL bypass. |
| NH-09 | 6/10 / medium | Distinguish final evidence, mandatory policy, optional quality reviewer and repeated unchanged reads. Measure marginal true defects caught, false blocks, token/time cost and downstream rework against known bad artifact plus transient empty/error data. Retain required independent review. |
| NH-10 | 5/10 / medium | Compare direct, agent-chosen, user-selected and risk-required planning. Separate planning output from approved exact revision and actual effect admission. Test stale plans and re-planning with changed scope; do not require a separate Plan service absent unmet guarantee. |
| NH-11 | 2/10 / high confidence in existing contrary evidence | Current coordinator NONE/peer model already prevents forced hierarchy. Test solo, naturally parallel and dependent tasks; compare optional delegation, user team and specialized roles under equal aggregate budget, including correlated errors and duplicate effects. No need to change ADR-0101 now. |
| NH-12 | 6/10 / low; no production prompt census | Inventory actual injected contributions per provider/version, not engineering source docs. Classify true invariants, user preference, task requirements and obsolete model aids. Compare rule removal, scope clarification and supported effort; retain explicit failure/recovery instructions shown beneficial. |
| NH-13 | 6/10 / low | Inspect existing diagnostics, Work, Attention and recovery routes for agent-reported environment/problem evidence. Test ambiguous tool result, missing dependency, stale credential, explicit stop, repeated no progress and successful report without new effect. Prefer typed existing outcomes; distinguish reported vs observed failures, dedupe and avoid automated loops. |

### Proposed bounded evaluation protocol

Use the existing research methodology and owner qualification route.
No numerical product SLO, model account or spend is authorized here.

1. **Inventory and classify first (model-free).** Pin code, model/harness
   version, profile/effort, effective tools and grants, environment, task
   revision, initial checkpoint, budget semantics and oracle. Classify each
   intervention as cognitive, product authority, execution reliability or
   user-configured workflow. Never ablate a necessary invariant to make a
   baseline faster. Compare exact native vs wrapped when capabilities match;
   when security guarantees or tools differ, label a whole-profile comparison.
2. **Construct a small independent corpus before changing prompts.** Use
   disposable versioned repositories/tasks: localized edit with tests,
   cross-module change, naturally parallel independent work, serialized
   dependency, ambiguous goal, stale plan, external effect/recovery and
   untrusted tool output. Seal hidden checks and expected forbidden outcomes;
   allow multiple correct solutions. Record explicit stop and blocked/unknown
   outcomes. Avoid public benchmark contamination and same-model self-grading;
   deterministic checks first, blinded human/independent reviewer for semantic
   dimensions. Reuse Task Verification only within its qualified scope.
3. **Run a pilot, not a leaderboard.** Start with a small paired subset and
   unchanged-harness repetitions to estimate variance. Match model, effort,
   effective capabilities, task state, resource envelope and cold/warm setup.
   Randomize condition order and isolate runs/workspaces/cache assumptions.
   Compare native A vs Runtime B vs minimal Orchestrator C; only then add
   optional coordination D and selected workflow/review E. Do not run a
   combinatorial Cartesian product before identifying the largest uncertainty.
   Include at least one weaker and one frontier capability profile when
   authorized; evaluate provider/version strata rather than averaging them.
4. **One factor at a time.** On the same admitted baseline separately change
   optional context selection, budget advice, discovery, planning mandate,
   delegation policy, reviewer placement or obsolete instruction. Steering
   and recovery need their own matched failure schedules. Record actual
   tool/agent/model calls, grounded evidence, stop reason, changed file/SCM
   state and authoritative outcome, not private reasoning traces. A targeted
   retry with proof of non-delivery differs from unsafe duplicate mutation.
5. **Score outcomes and costs separately.** Include every assigned task in the
   denominator (timeouts, aborts, refusals, unsupported and unknown are not
   discarded). Report pass@1, success by task class, safety violations, false
   accept/reject, useful completions per spend and time, total input/output/
   cached/reasoning usage where observable, duplicated reads, control delay,
   wall/cpu time and lifecycle resource costs. Cost per success must account
   for failed attempts. Do not compare token counts as dollars across providers.
6. **Convergence, not arbitrary thresholds.** Specify in advance meaningful
   non-inferiority/effect margins and the hard invariant checks for the
   chosen scope, then size follow-up from pilot variance and budget. Report
   paired differences and uncertainty clustered by task/repository (retries
   and tool calls are not independent samples), retain individual failures
   and separate exploratory from confirmation runs. Avoid optimizing on the
   holdout. Small pilots can reveal obvious counterexamples but cannot prove
   universal parity. Select only a demonstrated improvement or explicit
   product trade-off. If inconclusive, retain the current behavior and list
   the missing evidence. Rerun only affected profiles after meaningful
   changes, not all foundation checks due to model churn.

No new evaluator service, universal agent loop, context engine, mandatory
multi-agent workflow, broad provider allowlist or quota authority is selected.
The next action is to inspect and select a bounded applicable evidence
campaign when the owning slice and approved resources permit it. Local
source reviews and this document are not executed E2E or live-model results.

### Local follow-through and decision records

This is the handoff for owner review, not a new implementation program.
Keep the accepted Foundation-first sequence and existing owners. The
[updated risk matrix](#risk-by-risk-questions-evidence-and-disposition) remains
the single disposition list. Do not
create thirteen features or new issue trackers simply because it has
thirteen rows.

| Evidence packet | Existing review route | Smallest decision-worthy observation |
| --- | --- | --- |
| Native capabilities, guidance, resource visibility (NH-01/02/03) | Runtime program and OD-024/026 | Exact selected launch/profile, effective capabilities and provider-specific control/usage semantics. Identify a real missing useful behavior separately from a deliberate restriction. Run the existing negative authorization and effect fixtures before considering any change. |
| Actual context and tool surface (NH-04/06/08/12/13) | OD-028/033/052/053 and Runtime | Trace an admitted stable task and a changed task through existing boundaries; distinguish required from optional context, count additional model/tool calls, and inspect safe diagnostics and provenance. Record unsupported routes instead of inventing an implementation. |
| Quality and coordination (NH-05/09/10/11) | OD-027/055, ADR-0072/0101 and shared research | Match native versus admitted compositions on paired tasks, then isolate a single optional planning, delegation or review intervention. Preserve exact completion evidence, real limits and explicitly selected workflow. |
| Ecosystem and feedback speed (NH-07) | Existing qualification and Foundation-first plans | Measure time to useful evidence, cold and warm launch components, durable overhead and independent consumer reuse separately. Do not treat number of packages or accepted boundaries as evidence of waste. |

For each packet, record the exact inspected revision and launch/configuration
path, evidence kind (source, synthetic fixture, real provider or production),
contrary evidence, an observed failing case if one exists, and the smallest
candidate comparison. A hypothesis with no observed failure remains open.
A measured trade-off may justify existing behavior; a stronger safety or
durability guarantee is not a regression merely because it costs resources.
Only the appropriate owner can select a change after reviewing results.

The original article also offers `/doctor prompt-audit`, `/claude-api prompt-audit`
and `/claude-api harness-audit`. They can be considered optional advisory
checks on disposable, sanitized input with an explicitly selected tool version
and authorized account. They were not run here. Their recommendations are
not independent tests or new policy and must not be applied automatically
to repository AGENTS files, accepted ADRs, secrets or live deployments.

For model-specific or adaptive guidance, first inspect the existing
extension, module release and authority mechanisms. If useful, compare
an unchanged harness, a reviewed static edit and an advisory proposed edit
on the same held-out task corpus, including the edit/probe cost, stale
versions and rejected proposals. Keep proposals separate from activation.
An agent cannot grant itself a capability, alter required policy, change
its live execution version or turn its own suggestion into authoritative
memory. Reuse existing owner-local review and rollback; do not introduce a
self-modifying production harness, new adaptive service or second lifecycle
owner. The question belongs to the existing NH-05/07/12 evaluation and
OD-043/052/053 review routes, not a new mandatory capability.

## Coding-agent evidence and exact-profile follow-through (2026-12-09)

This second follow-up refines the thirteen NH questions rather than adding
a new risk list, service or mandatory workstream. The earlier article is a
useful hypothesis source, but coding and collaboration studies are closer to
the actual Agent Teams use case. These are inspected sources and proposed
comparisons, not executed product evaluations or newly accepted decisions.
Runtime main remains `7960ced3c4bd3d7d367ea42e311045c677c01ba4`; Orchestrator
main remains `e53033ba354cb7d312a15e2d409695b46f641e01`.

### More directly applicable empirical studies

| Source and evidence scope | Result and limits | Consequence for the existing questions |
| --- | --- | --- |
| [Coding harness design, 2026-09-17, v1](https://arxiv.org/html/2609.20804v1), 176 matched settings on SWE-Bench Verified and Terminal-Bench 2.1 | A fixed agent loop varies planning, shell versus predefined tools, and five context policies at four window sizes. Under the tested 128k setting, planning raised the weakest model's SWE-Bench success by 11.6 percentage points; two larger models spent less with planning while their success decreased slightly. Context control mainly prevented overflow. The four models, fixed safety/stuck rules, estimated prices and capped loop do not represent all native agents. | NH-02/06/08/09/10/12: test planning as an optional capability, not only as imposed steps. Test context pressure separately from instruction quality. Do not assume a larger model always benefits from fewer tools or no planning. |
| [Software-engineering harness effects, 2026-09-26, v1](https://arxiv.org/html/2609.32459v1) | Ten models from two model families, mini-SWE-agent and OpenCode, then a modular component comparison. Larger models still benefit from structure on some repository-creation tasks; task-specific subagents and the tool registry had positive component effects on the ProgramBench cases, while general subagents and context compression could hurt. Component tests cover two models and mainly one benchmark. | NH-01/05/08/10/11: include open-ended multi-module construction, not only issue repair. Preserve explicit roles and specializations when they serve a real task or user workflow. Native skills, structured tool discovery and bounded specialist context are candidates, not interchangeable mechanisms. |
| [Code reasoning during issue resolution, 2026-10-16](https://arxiv.org/abs/2610.23782v1) | DeskCheck reports improved patch resolution on 731 SWE-bench-Pro cases using targeted root-cause, patch and edge-case checks. The paper's significance and repeat comparisons support a conditional benefit, not an obligation to run its sequence on every model or task. Test success and written reasoning do not by themselves prove maintainability or policy compliance. | NH-09/12: distinguish an unchanged reread, an independent regression test, a targeted causal check and a second model reviewing a different artifact. Removing all intermediate checks is not justified. Prefer specific failing evidence and task-dependent checks over a blanket extra-review count. |
| [Working memory in coding agents, 2026-08-31](https://arxiv.org/abs/2608.31057v1) | The study uses 55 archived trajectories and reports that different semantic object types have different retention and compression behavior. Calibration gains did not always transfer to held-out tasks. Equal nominal token budgets can produce different delivered context and management cost. Replay is not a fresh live task outcome. | NH-06/07/12: distinguish storage, delivered context, processing cost and task outcome. Evaluate source facts, instructions, tool results and generated scratch data separately. Preserve the reusable Memory SDK direction; neither retained bytes nor model-visible retrieval proves good recall. |
| [Budget-constrained agent selection, 2026-11-16](https://arxiv.org/abs/2611.21515v1) | Historical HAL replay of 58,197 run/task records reports many unresolved accuracy/cost trade-offs and discrepancies in reported cost. Its favorable adaptive selection result relies partly on advance knowledge of task cost; lack of a significant difference is not proof of equal accuracy. | NH-02/05/07: use a small paired pilot to choose which optional variations merit more evaluation, track evaluation spend separately from deployment spend, and use an explicit acceptable-loss margin. No automatic selector, new pricing store or universal score follows. |

[March 10 note on passing patches](https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/)
finds a substantial gap between passing the benchmark and maintainer
acceptance for its sampled earlier agents without feedback iterations.
Its [time-horizon limitations](https://metr.org/notes/2026-01-22-time-horizon-limitations/)
also distinguish human task duration from agent execution time and caution
against applying self-contained task results to multi-month collaborative
projects. A high score or estimated time horizon is not evidence of safe
autonomous project delivery. Include review of an exact patch, integration
target movement, subsequent feedback, handoff and actual accepted result in
the appropriate product scenario. Do not infer an agent timeout from human
task duration or a success probability from its model generation.

The organization's existing
[collaboration and enterprise benchmark study](https://github.com/agent-teams-ai/engineering-research/blob/7817b6bb1383bf7b6ae0809d13a2777ef069b0b7/docs/studies/agent-collaboration-and-enterprise-agent-benchmarks-2026-12-01.md)
already covers human interactions, task ownership, stateful tools and
handoffs. Reuse those scenario ideas in the existing evaluation method:
a support-desk benchmark and a coding benchmark cannot measure team
ownership and real human interruption costs on their own. A private
or gated benchmark described in a paper is not a reusable test fixture.

### Resolve the disputed architecture mappings

- **NH-01/08/11:** the actual ordinary Codex Host selects the exact
  restricted ADR-0090 profile, not only the earlier Claude experiment.
  The source has a fixed model, disabled native feature set and ephemeral
  thread. Runtime's S5 release record already proposes consolidating
  qualification-specific settings. Distinguish that deliberate scope
  from the capability envelope of later qualified profiles. An optional
  specialist may be a native technical child, a product Agent or a human
  participant; these are different identities and effect/occupancy rules.
  Preserve ADR-0101's optional coordinator and ordinary peer collaboration.
- **NH-02/13:** Runtime already proposes
  [ADR-0099](https://github.com/agent-teams-ai/agent-runtime/blob/7960ced3c4bd3d7d367ea42e311045c677c01ba4/docs/decisions/0099-published-provider-allowance-window-observation.md)
  and [ADR-0094](https://github.com/agent-teams-ai/agent-runtime/blob/7960ced3c4bd3d7d367ea42e311045c677c01ba4/docs/decisions/0094-published-person-actionable-failure-classification.md).
  Both are proposed, not accepted or delivered. The first is a checked,
  binding-specific read of provider allowance; the second is a bounded
  failure classification. Neither creates new authority. Reuse these
  decision routes and OD-024 rather than inventing model-facing quota or
  error services. Separate business reservation, provider window
  observation, actual metered usage and optional pacing guidance.
- **NH-03/04:** steering, context-only insertion and a new user turn
  differ. A native session may acknowledge insertion while still
  executing a tool, or finish foreground work while children remain
  active. Preserve exact provider capability negotiation, receiver
  authorization, Work and generation correlation, and current cancellation
  evidence. Do not route untrusted observation text as a user instruction.
  The ordinary wake policy may be cheaper without becoming a second
  model loop; prove that from actual owner traces, not the diagram.
- **NH-06/12:** context overflow protection and semantic context
  selection address different failures. The native provider can manage
  its history while Agent Context protects source basis and required
  facts. Compare only optional material handling; retained history
  available for audit does not need to be inserted into every request.
  Neither external memory nor native compaction replaces required evidence.
- **NH-05/09/10:** the new coding studies are direct contrary evidence
  to an unconditional removal of planning, structured tools or targeted
  review. Compare a native scratch plan separately from a durable
  approved product plan and a fixed task procedure. Test final independent
  verification plus a targeted intermediate check when the failure
  class warrants it. Retain explicit user and repository requirements.
- **NH-07:** the shared foundation has its own independent consumer,
  performance and lifecycle evidence. For example, the
  [Get Modular growth review](https://github.com/agent-teams-ai/get-modular/blob/7ff3706f2dcd8ecba903b088c2ff4012f05fb991/docs/qualification/growth-and-release-readiness-review.md)
  already separates exact compatibility from migration choreography.
  The [Extension Foundation performance record](https://github.com/agent-teams-ai/extension-foundation/blob/6acc7bb5c34b21e5fbf28dd95d37c65b0261ce71/docs/qualification/universal-module-extension-system/performance-and-slo.md)
  is expressly historical, not a current budget or achieved performance.
  Check current admitted profiles and actual consumer evidence; do not
  turn historical targets into an overhead claim. Library reuse and
  model behavior are independent evaluation dimensions.

### Native harness cost and actual ordinary-profile evidence

The [coding harness cost study](https://arxiv.org/abs/2612.05657v1)
(3 December 2026) compares eight models and three widely used coding
harnesses across four public task sets. It reports material cost differences
from repeated input context, unused tool schemas and optional delegation.
Earlier compaction can also worsen results. Some native permission checks
are bypassed in the experiments, and security and real interactive sessions
are not evaluated. This strengthens NH-05/06/08/09/11/12 as cost and
quality questions, not as evidence for replacing native harnesses or
weakening execution controls. No statistically detectable difference is
not proof of equivalence. Use a matched model, release, access route and
effective permissions; distinguish direct provider APIs from translated ones.
The [full paper and appendices](https://arxiv.org/html/2612.05657v1)
report differences introduced by format conversion, including lost image
content and changed reasoning behavior on some routes. Native-format
comparisons still report extra cost, but a missing native capability is
not evidence of Orchestrator overhead. Prefix costs dominate some short
tasks, whereas repeated history and output matter more for long tasks.
Infrequently used tools may still be required for other tasks. Compare
qualified discovery and tool exposure rather than deleting every tool
unused on one benchmark.

For NH-01/02/13, the [actual Runtime source follow-up](https://github.com/agent-teams-ai/agent-runtime/blob/8dfd3c966aa9e17137f727bc1d865044536eb41c/docs/spikes/shared-research-integration-plan.md#deeper-ordinary-execution-and-coding-evidence-2026-12-09)
adds evidence beyond the earlier experimental Claude profile. The current
ordinary Codex route fixes a model and excludes listed native features,
starts an ephemeral thread and bounds the monotonic execution deadline to
at most 45 seconds, further limited by the remaining grant time minus
the closing margin. Preparation and startup affect the available time.
These are deliberately selected ADR-0090 profile limits, not a universal
V3 ceiling, a measured production regression or a claim about what the
model sees. One protocol turn may contain many model and tool exchanges.
The Runtime note also identifies one passive token-usage notification
branch that does not publish a usage fact; do not infer absence of all
other usage paths or calculate remaining quota from that branch.

When comparing actual consumer behavior, distinguish three costs: the
native harness's model calls, additional model-facing guidance and
context supplied by our integration, and non-model infrastructure
costs (storage, transport, module activation and custody). Measure
input, output, cache use, child calls, tool time, failed attempts and
elapsed execution separately where observable. One extra durable write
does not imply another model call. Lower prompt cost does not prove
lower infrastructure cost. Keep task correctness, execution correctness
and requested product usefulness separate; a cheaper run that violates
a hard invariant cannot win.

Extend the existing evaluation sequence with a dependent series of
changes to the agent's own earlier code, as suggested by
[Multi-step software engineering](https://arxiv.org/abs/2611.07166),
and independently assess the delivered artifact in clean state. This
helps distinguish a short successful patch from maintainable results,
continuation and handoff. Reuse current benchmark studies and independent
consumer fixtures rather than build another evaluation service. A
deterministic provider double can validate the technical request,
output and stop boundaries before any paid comparison. It cannot
establish model intelligence. No live campaign or profile change is
authorized. The existing thirteen-risk matrix and Foundation-first
direction remain unchanged.

### Matched comparisons and interactive work

The coding harness cost study also excludes infrastructure faults from its
valid-run population and prices model tokens rather than the complete
sandbox or deployment cost. Report both an operational outcome over every
assigned task and a clearly labeled diagnostic subset with comparable
model execution. Never hide unavailable providers, failed infrastructure,
partial effects or user stops by dropping them from the first result.
Differences in API translation and retry policy are separate interventions.
In particular, a provider refusal must not be retried as a connection
failure just to improve a benchmark score.

The [December 1 leaderboard audit](https://arxiv.org/abs/2612.00693)
shows that public rankings do not establish which model benefits more
from a harness. For NH-05/08/09/10/11/12, only when making that claim,
compare two selected models in both matched configurations using the
same tasks and budget. Compare the within-model changes and then their
difference, rather than comparing unrelated leaderboard scores. Record
versions and access route, paired task outcomes and uncertainty. An
incomplete or unmatched comparison is descriptive, not causal evidence.
Do not build a large cross-product test matrix before a useful pilot.

For NH-03/04/09/10/11/13, the
[interactive coding session study](https://arxiv.org/abs/2606.29957)
uses 109 reconstructed tasks selected from 11,260 recorded sessions and
measures repository correctness and corrective feedback. It uses a
simulated user and a model-based assessment, not a direct measurement
of our users or their interruption cost. The
[mixed task flow study](https://arxiv.org/abs/2610.09633)
likewise observes that real sessions mix planning, questions, review,
refactoring and implementation; a fixed sequence of user prompts can
change cost even when final success does not improve.

Use these as scenario references, not imported scores or mandatory
dependencies. Add to the existing paired pilot a task with missing
requirements, a correction while work is active, an independent request
to stop and a later authorized continuation. Record delivery, observed
incorporation, unwanted work, corrective human messages, final artifact
and actual effect/cleanup evidence separately. Count necessary
clarification differently from avoidable correction. A lower number of
messages is not a success if the agent ignores the person. A turn-based
simulation does not establish mid-turn provider support. Use existing
Runtime and Work owner tests for control races and compare live behavior
only after an exact profile and resources are authorized.

### Actual Desktop guidance and skill selection

Additional source review on 2026-12-09. The inspected Desktop main is
`938a9cc18edaff7f156952748bb471ff59faaa97`, not the greenfield Runtime.
The [persistent lead context](https://github.com/777genius/agent-teams-ai/blob/938a9cc18edaff7f156952748bb471ff59faaa97/src/main/services/team/provisioning/TeamProvisioningPromptBuilders.ts#L824-L895)
contains a general TodoWrite restriction, a delegation-first rule for
future lead turns, exceptions for solo work and explicit personal
execution, and an instruction not to investigate before delegating.
It includes board-first and progress rules for solo work and is used
for launch and post-compaction context. The
[action modes](https://github.com/777genius/agent-teams-ai/blob/938a9cc18edaff7f156952748bb471ff59faaa97/src/main/services/team/actionModeInstructions.ts#L8-L36)
separately allow useful native helpers in DO and restrict execution in
ASK and DELEGATE. This is actual prompt construction, not merely an
architecture hypothesis.

For NH-01/08/10/11/12, distinguish an explicitly selected coordinator
workflow from a default instruction that prevents useful personal work.
The potential interaction between DO and the persistent lead rule,
including after compaction, needs an effective-input and behavior check.
The code alone does not establish which rule the model follows or whether
the user wanted a coordination-only lead. Conditional risk 7/10 for
the legacy lead experience; medium confidence in impact, high confidence
in the inspected text. This does not change NH-11's 2/10 estimate for
the target ADR-0101 topology. Do not inherit the legacy default merely
to preserve compatibility; preserve explicit modes and real ownership.

There is strong contrary evidence to indiscriminate prompt deletion.
The [roster rules](https://github.com/777genius/agent-teams-ai/blob/938a9cc18edaff7f156952748bb471ff59faaa97/src/main/services/team/provisioning/TeamProvisioningRosterPrompt.ts#L78-L92)
avoid duplicate product participants; the
[OpenCode bootstrap](https://github.com/777genius/agent-teams-ai/blob/938a9cc18edaff7f156952748bb471ff59faaa97/src/main/services/team/runtime/OpenCodeMemberBootstrapPrompt.ts#L7-L52)
marks a replayed launch objective as historical to avoid starting work
twice. Keep those guarantees with their owners. The compact roster and
existing action-mode distinction are useful reductions. A product task
board need not prohibit a private cognitive checklist, but scratch
state must not become a second canonical Work lifecycle.

The following studies were checked on 2026-12-09. Their conditions are
not interchangeable and none measures the Agent Teams product:

| Evidence | What to test in our existing risk matrix |
| --- | --- |
| [Instruction following across surfaces](https://arxiv.org/abs/2608.11727): 60 multi-turn coding items and 256 scored rules; performance is lower for rules that conflict with unprompted defaults. The conflict experiment does not find a simple prompt-depth ordering. | NH-12/13: test actual required actions and forbidden effects, not a model's claim of obedience. Distinguish a rule that changes behavior from a rule the model would follow anyway. Keep deterministic authority checks. |
| [Repository context files](https://arxiv.org/abs/2602.11988): the reported coding tasks show no consistent success benefit and over 20 percent additional inference cost, with more exploration and testing. | NH-06/09/12: test redundant navigation and generic explanations separately from required project rules and test commands. Do not generalize a coding-patch benchmark to architectural work across our ecosystem. |
| [Skills benchmark publication](https://www.microsoft.com/en-us/research/publication/skillsbench-benchmarking-how-well-agent-skills-work-across-diverse-tasks/): the current summary reports a 16.6-point average gain with curated skills over 87 tasks and 18 configurations. The earlier [paper](https://arxiv.org/abs/2602.12670) reports a different corpus and a much smaller software-engineering gain. | NH-05/08/12: keep source revision and task domain explicit; compare focused skills, no optional skill and existing native discovery. No universal gain or removal policy follows. |
| [Software engineering skills](https://arxiv.org/abs/2603.15401) and [web development skills](https://arxiv.org/abs/2608.23067): many injected public skills add cost without improving the selected coding outcome; stale guidance and irrelevant context can harm. The latter tests eager text injection, not all native progressive loading. | NH-06/08/12: compare correct and irrelevant optional guidance of similar size, then matching and outdated skill versions; count actual invocation and effect. Do not equate installed skills with eagerly loaded prompt bytes. |
| [Executable skill reuse](https://arxiv.org/abs/2603.00718) and [compiled skill interfaces](https://arxiv.org/abs/2605.15215): the reported experiments find savings from reusing executable procedures instead of repeating model planning. Their task and runtime boundaries differ from our own. | NH-07/08/12: reusable deterministic libraries and bounded tools can reduce cognitive work. This supports the Foundation-first direction, not an obligation to compile every skill or build a new engine. Measure total authoring, validation and reuse cost. |

The organization [documentation guide](https://github.com/agent-teams-ai/.github/blob/ced908bed7c4ef6b7f256c057b789f7e2af78c65/docs/architecture/documentation-model-and-agent-context.md)
already defines owner-local discovery and bounded reading rather than a
universal injected document body. The
[skill installer](https://github.com/777genius/universal-agent-plugins/blob/005cf5e8a5ba46fa1af7978f160ecfea03d4cf8e/docs/AGENT_SKILLS_INSTALLER.md)
preserves installed source, scope and pinned bytes; install does not
execute the scripts. Installation, discovery, selection, instruction
delivery and execution are distinct facts. Do not replace that installer
or turn it into a model router. For the selected installed version,
compare native on-demand discovery with eager optional injection,
including project compatibility and instruction provenance. A skill
does not itself grant permission to call tools.

For the existing paired pilot, add a disposable small fix in a non-solo
team with an explicit DO request, a genuine delegation request, a solo
task and a restored session with an already acted-on objective. Inspect
the delivered instruction surfaces and actual owner/effect traces, then
compare optional scratch guidance, a useful specialist, and redundant
guidance without changing required policy. Observe task ownership,
unnecessary waiting, duplicate work, correct user-visible status,
instruction conflicts, review outcomes and total model/tool cost.
Use existing tests and owner routes; no legacy code change, new plugin
registry, skill optimizer, live spend or new release gate is selected.

### Instruction delivery, compaction and process compliance

Additional source review, 2026-12-09, at Desktop main
`938a9cc18edaff7f156952748bb471ff59faaa97`. This is legacy behavior
evidence, not a V3 implementation baseline. The previous prompt review
identified text constraints; this review traces the actual delivery
mechanisms and distinguishes confirmed source facts from measured harm.

| Observed path | Refined question and conditional risk |
| --- | --- |
| [Mode selection](https://github.com/777genius/agent-teams-ai/blob/938a9cc18edaff7f156952748bb471ff59faaa97/src/renderer/components/team/messages/useAutoDelegateActionMode.ts#L20-L47) can change DO to DELEGATE on address or eligibility changes. [Message assembly](https://github.com/777genius/agent-teams-ai/blob/938a9cc18edaff7f156952748bb471ff59faaa97/src/main/services/team/messageDeliveryText.ts#L17-L102) places the selected mode block before user text, alongside product routing guidance. The persistent lead context also contains a delegation default. | NH-10/11/12, 7/10 for legacy usability: distinguish the displayed draft mode, actually submitted mode, active turn scope, and standing coordinator preference. DO permits delegation; it does not necessarily demand personal execution. No proven mode violation. Test explicit personal execution, a restored draft and roster changes. Preserve ASK and user-selected DELEGATE. |
| [Compaction event](https://github.com/777genius/agent-teams-ai/blob/938a9cc18edaff7f156952748bb471ff59faaa97/src/main/services/team/provisioning/TeamProvisioningStreamEvents.ts#L999-L1037) schedules a reminder; [idle injection](https://github.com/777genius/agent-teams-ai/blob/938a9cc18edaff7f156952748bb471ff59faaa97/src/main/services/team/provisioning/TeamProvisioningIdlePromptInjection.ts#L70-L230) serializes a separate user-role message containing the standing context and board snapshot, marks the lead active and suppresses its plain-text status output. [Result handling](https://github.com/777genius/agent-teams-ai/blob/938a9cc18edaff7f156952748bb471ff59faaa97/src/main/services/team/provisioning/TeamProvisioningStreamEvents.ts#L862-L905) allows a pending reminder after a further compaction. | NH-04/06/12, 7/10 if redundant: an additional submitted turn is confirmed in this path, not just a longer prompt. It may spend model resources and delay useful work; actual cost and recurrence frequency are unknown. Guards, one-shot attempt and error handling already exist. Do not infer an infinite loop or remove recovery without proving context preservation. |
| The same injection reads current configuration, but keeps the launch roster when the observed teammate list is empty or configuration cannot be read. The documented rationale is a pre-created incomplete configuration. It derives solo mode from the selected list. | NH-06/11/13, 7/10 conditional: determine whether the configuration owner permits a valid later lead-only roster, and whether its observation is distinguishable from incomplete or unavailable data. If so, an old nonempty list could provide stale guidance after the last teammate is removed. Do not treat empty as missing automatically. No reproduced defect or new roster authority is claimed. |
| [Board snapshot](https://github.com/777genius/agent-teams-ai/blob/938a9cc18edaff7f156952748bb471ff59faaa97/src/main/services/team/provisioning/TeamProvisioningPromptBuilders.ts#L975-L1014) filters actionable work, shortens descriptions and includes task identity, owner and dependencies. The builder has no local item-count or token cap. | NH-06/08, 6/10 conditional: inspect upstream bounds and actual rendered size before claiming unbounded cost. Test a busy board and a changed owner or dependency between read and submission. Distinguish a partial summary from absence of Work. Prefer existing scoped queries and the required context spine to copying an entire board by default. |
| [Prompt diagnostics](https://github.com/777genius/agent-teams-ai/blob/938a9cc18edaff7f156952748bb471ff59faaa97/src/main/services/team/provisioning/TeamProvisioningRuntimeDiagnostics.ts#L167-L173) count characters and lines, while provider stream handling separately observes reported usage. | NH-02/05: character counts are useful sizing signals, not token accounting. Compare actual incremental input, cache reads, compaction, recovery turns and useful-task latency. Hidden output is not free inference or evidence of model understanding. |

Existing [idle injection tests](https://github.com/777genius/agent-teams-ai/blob/938a9cc18edaff7f156952748bb471ff59faaa97/src/main/services/team/provisioning/__tests__/TeamProvisioningIdlePromptInjection.test.ts#L84-L154)
assert deferred delivery, one write, active state, output suppression and
write-error cleanup using doubles. This is positive evidence of intended
delivery behavior, not executed model-quality or cost evidence from this
review. Keep the user-mode and recovery behaviors separate from product
authorization. A user-role transport envelope for internal context is not
a newly authenticated human command; preserve source and purpose through
the target typed admission and disclosure boundaries.

The current [Claude customization guide](https://claude.com/resources/articles/steering-claude-code-skills-hooks-rules-subagents-and-more)
distinguishes persistent files, path-scoped rules, on-demand skills and
their different compaction behavior; some invoked skills can be dropped
when the shared budget fills. [Codex instruction discovery](https://learn.chatgpt.com/docs/agent-configuration/agents-md)
describes layered instruction sources and startup discovery. These
provider documents were read on 2026-12-09; they do not qualify the
installed Desktop CLI or establish a common provider no-turn API.
A useful replacement for a service reminder must be proven to deliver
current required contributions at the actual next action boundary.
If no supported context-only route exists, retain the bounded turn or
compare attaching the necessary context to the next eligible turn, with
the existing safety and freshness requirements intact.

The evidence for deleting context files is mixed. The January
[paired Codex study](https://arxiv.org/abs/2601.20404v1) reports a 28.64
percent lower median runtime and 16.58 percent lower output-token use
with root AGENTS.md on 124 PR tasks in ten selected repositories. It
uses one model and a particular root-file sample, unlike the February
study linked above; neither proves universal total-token savings.
The [May file-structure study](https://arxiv.org/abs/2605.10039) finds no
detectable main structural contrast in its narrow annotation task
despite 1,650 sessions. Its observed within-session degradation is
exploratory; it does not show that size, ordering or contradictions
never matter. The [November context-file study](https://arxiv.org/abs/2611.13709)
finds variable artifact-level adherence and lacks a no-instruction
counterfactual. Keep useful project navigation, local conventions and
mandatory rules; test changes to real behavior, not just prompt length.

The December 8 [process requirements paper](https://arxiv.org/html/2612.12229v1)
extracts 771 rules but evaluates only 14 selected mandatory rules on
100 coding tasks with four models. Reported original adherence is
38.4 to 52.5 percent. Its judge counts a rule not triggered as adhered
and human validation covers a sample, so this is not a measured
failure rate for every applicable instruction. [HANDBOOK.md](https://arxiv.org/abs/2607.25398)
uses deterministic required/prohibited action checks for 65 enterprise
tasks and reports a low strict all-criteria success rate. These
different benchmarks motivate separate measures of task success and
process compliance. Do not turn all guidance into hooks or add a
model reviewer to every tool call.

For the existing model-free evidence packet, first record the actual
launch, message and compaction route, current mode and source revision.
Exercise a live roster changing to a valid empty set if supported,
unavailable configuration, unchanged and changed board state, a
second compaction during a reminder, a user message during recovery,
and an explicit stop. Assert the correct visible status and no duplicate
work; keep required current authority and provenance checks. Compare
the existing reminder with a qualified native context-only mechanism
or a contribution delivered with the next eligible turn, if available.
Record actual submitted turns, useful work, extra context and required
facts lost or retained. Measure model behavior only in a later approved
paired campaign. Report applicable rules separately from rules not
triggered, and use independent effect and artifact oracles. This
refines NH-04/06/10/11/12/13 without selecting a new context owner,
release gate, mandatory hook framework or change to the legacy code.

### Concrete evidence order before spending on models

Use the previous risk matrix and existing qualification owners. These
are proposed bounded checks, not a new CI gate.

| Packet | Small model-free evidence check | Later comparison only if still unresolved |
| --- | --- | --- |
| A: Profile identity and capability (NH-01/03/08/11) | Read actual selected launch configuration and declared capability mapping; compare a deliberately restricted profile with a qualified broader profile when one exists. Inventory unsupported tools, skill loading, output, child and control semantics. Existing provider/session suites supply negative controls for stale generations, unknown handoff and late effects. | Same-model native and wrapped task with an exact capability difference; test genuinely useful child work rather than mandatory delegation. |
| B: Resource and stop truth (NH-02/13) | Use existing owner fixtures for stale provider window, missing value, late usage, shared binding and exhausted allowance. Distinguish technical deadline, business hold, explicit user stop and unknown outcome. Do not derive available credit from local tokens or a provider reset instant. | Compare no guidance, accurate guidance and deliberately inaccurate advice at the same real limits; score partial work and actual continuation rather than a handoff message. |
| C: Information and activation (NH-04/06/12) | Inspect the actual required/advisory manifest, source revision and delivery boundary. Trace unchanged input, changed objective, revocation, duplicate message, unknown materialization. Count calls at existing seams; use no real project secrets. | Compare optional retrieval, context reduction and native defaults under tight and comfortable context pressure; test preserved facts after resume and a separately held-out task. |
| D: Task quality and process (NH-05/09/10/11) | Pin an immutable disposable task, failing baseline, independently authored checks, forbidden effects and review rubric. Include one serial change, one independent multi-module change and one ambiguous request needing a person. | Compare matched A/B/C compositions first, then one optional process intervention. Use independent review of a real patch, not model self-grading or arbitrary reviewer count. |
| E: Ecosystem economics (NH-07) | Use existing runtime, deployment and foundation evidence to separate cold setup, warm readiness, durable admission, provider execution, tool work and cleanup. Include installed artifact and independent consumer evidence where claimed. | Measure incremental cost and benefit for the smallest admitted real consumer; scale and different deployment guarantees are separate profiles. |

Do not equate a model-free contract check with measured model behavior.
Do not execute a paid or production campaign from this note. A bounded
test may disprove a mechanism's safety but cannot establish general task
quality. Only after the relevant owner approves a profile and resources,
size a paired experiment from its observed variation. Keep rejected and
unknown outcomes in the denominator, record actual spend or explicit
unavailable cost, and preserve independently observed negative outcomes.

The new studies strengthen the need for conditional, model- and task-aware
evaluation. They establish neither a universal requirement for more
structure nor a universal requirement for less. The existing severity
matrix remains advisory; NH-01 now has stronger direct source evidence
of scoped restrictions, NH-02/13 have existing proposed owner routes,
and no current production incident or mandatory architecture change has
been established.

## Context reduction review and owner mapping (2026-12-12)

This source review concerns [Agent Context Engineering](https://x.com/xiangnong111/status/2131323608366764503)
by `@xiangnong111`, published 2026-12-11, read through its
[public article copy](https://xitter.gq/xiangnong111/article/2131323608366764503).
It is distinct from the 8 December native-harness article above. Its examples
combine tool-result clearing, compaction, external notes and background context
replacement. They motivate bounded checks; they do not establish Agent Teams
performance, a universal reduction policy or another context service.

Primary references checked on 12 December are the
[context strategy cookbook](https://platform.claude.com/cookbook/tool-use-context-engineering-context-engineering-tools),
[context editing reference](https://platform.claude.com/docs/en/build-with-claude/context-editing),
[background session example](https://platform.claude.com/cookbook/misc-session-memory-compaction)
and [prompt caching reference](https://platform.claude.com/docs/en/build-with-claude/prompt-caching).
These are moving provider sources, not qualification of an installed tuple.
The cookbook uses a synthetic research corpus; its examples cannot establish
coding-task quality or our tenant, authorization and recovery guarantees.
No model, cost or end-to-end campaign was executed for this review.

### Current source reconciliation

The 9 December paragraphs retain their dated inspected revisions and evidence.
This follow-up read Orchestrator main `580678ddc06af6425db32c28881cb47e27eadffb`
and Runtime main `fa88c15e58525f6e0043e24b9c279cc6ae287450` on 12 December.
Later design acceptance and actual API delivery remain separate facts.

| Inspected source | Established fact and remaining boundary |
| --- | --- |
| [Manifest API](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/580678ddc06af6425db32c28881cb47e27eadffb/packages/contexts/agent-context/src/features/sandbox-manifest/application/api.ts) and [feature](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/580678ddc06af6425db32c28881cb47e27eadffb/packages/contexts/agent-context/src/features/sandbox-manifest/README.md) | Immutable source-reference retrieval and Host seeding exist; `workSnapshotRef` is optional. This is not general prompt composition, context application or model-quality evidence. The bounded manifest metadata summary is not conversation compaction. |
| Runtime [session API](https://github.com/agent-teams-ai/agent-runtime/blob/fa88c15e58525f6e0043e24b9c279cc6ae287450/packages/contexts/agent-execution/src/features/interactive-agent-session/contracts/interactive-session.ts) and [provider SPI](https://github.com/agent-teams-ai/agent-runtime/blob/fa88c15e58525f6e0043e24b9c279cc6ae287450/packages/contexts/agent-execution/src/features/interactive-agent-session/application/ports/outbound/interactive-provider-driver.ts) | Neither inspected surface exposes separate no-turn context application. The API event union has no native compaction observation. Provider capabilities and technical design records do not imply those missing public capabilities are implemented. |
| [ADR-0073](../decisions/0073-separate-agent-context-bounded-context.md), [ADR-0119](../decisions/0119-manual-after-turn-portable-continuation-design.md) and [readiness gates](../architecture/implementation-readiness-gates.md) | Ownership and bounded portable continuation design are accepted. Required Work coverage and actual application evidence still need their owning implementation admission. The five broader gates remain in review. |
| [OD-033](../open-decisions/OD-033-ooda-convergence-and-context-activation.md) and [OD-053](../open-decisions/OD-053-agent-working-memory.md) | Context activation details and reusable working memory remain open. Their existing source, revision, trust and recovery constraints already address important risks raised by the article. |

### Mechanism, owner and useful counterexample

The accepted [Runtime boundary](../architecture/runtime-boundary.md#readiness-and-context-application)
keeps native transcript reduction in the selected execution backend. Runtime
owns the qualified adapter and technical evidence, Agent Context owns semantic
selection and provenance, and Run Orchestration owns activation. This is a
clarification of existing owners, not admission of a universal compactor.

| Mechanism | Existing owner and bounded evidence question |
| --- | --- |
| Sticky clearing of old tool results | Native provider implementation through Runtime qualification. Preserve the selected protocol's call/result identities and pending/parallel results; test repeated requests, large final parallel batches and newly completed results. Count actual reduction without breaking pairing. A generic last-N rule is not selected. |
| Compaction anchor and required facts | Native serialization stays provider-specific; Agent Context retains authoritative source references and required coverage. Test repeated compaction plus resume with user corrections and unresolved Work. A verbatim anchor or plausible summary cannot replace source revisions, approvals or delivery state. |
| Trigger and bounded reduction | Runtime qualifies counting and native policy exposed by the selected backend; Agent Context owns required versus optional semantic content. Test the active context, reserved output and a reduction that saves no space. Avoid repeated compaction of the same basis; overflow or failed reduction needs an explicit outcome. No universal threshold or retry count follows. |
| External notes and pre-compaction save | OD-053 owns memory admission; AR materializes bytes. An active-Run local candidate does not authorize canonical sync-back before proven stop. Test partial write, lost acknowledgement, newer revision and deletion before save; a model's confirmation cannot advance the durable source cursor. |
| Background replacement | Native provider mechanics and the existing Run/Context revision boundaries. Test stale completion, cancellation, a newer correction and a growing tail not covered by the summary. Preserve exact basis and eligible tail at replacement; single-flight scheduling alone cannot establish freshness or authority. |

The article's implementation sketches and cookbook thresholds are examples,
not cross-provider contracts. The background example's positional offsets
depend on its message layout; copy neither its arithmetic nor a summary prompt
as a universal algorithm. Preserve enough real source evidence to diagnose
loss, subject to the owning privacy and retention rules. Retained audit history
does not imply reinserting that history into every model request.

Prompt caching changes processing and billing for a matching prefix; it does
not make those tokens disappear from the model's context window. Under the
provider's documented semantics, fresh input, cache writes and cache reads may
be reported separately. Inspect that tuple before counting context pressure or
spend, and do not double-count it. Compare cold and warm execution separately;
no savings percentage from a cookbook becomes our budget or product claim.

### Bounded follow-through and evidence

For the first admitted consumer, extend the relevant owner fixtures for pairing,
required facts, stale replacement, tail preservation and unknown outcomes. Then,
only with an authorized exact model/profile and resources, compare unchanged
native behavior with one optional reduction intervention on held-out tasks.
Separate structural correctness from actual recall and task completion; record
latency, repeated retrieval, input/cache/output usage and failed attempts. A
smaller prompt is not sufficient evidence of a better agent. This refines
NH-04/06/12 and the existing evaluation route without a new CI or release gate.

The owner-requested documentation increment uses this research record,
`architecture.runtime-boundary`, OD-033 and OD-053, with one writer per file.
Its prerequisites are the inspected sources and accepted decisions above;
its result is a coherent handoff to the existing Runtime and Orchestrator owners.
It changes no production API, dependency, provider profile or implementation
admission. P = 0 production LOC; T = 0 test LOC; about 120-200 documentation
lines and less than one engineer-day, excluding queue time. Confidence 9/10,
expected documentation reliability 9/10 and complexity 3/10 are scoped planning
judgments, not execution or model-performance measurements.

Review checks ownership and immutable history, then stale/unknown/loss cases,
then references and admission claims. Validation uses the installed Docs
Protocol discovery/context route, `docs:impact`, `docs:check`,
`docs:protocol:check`, changed/fast/full repository checks and required exact-head
CI. Actual results belong to the PR's revision-bound evidence. Rollback is the
documentation diff only; no runtime state, data or frozen ADR is rewritten.

## PraisonAI review for component owners

Advisory follow-through, 2026-12-27. The
[shared comparison](https://github.com/agent-teams-ai/engineering-research/blob/065c4cf2f938fcea4dfff6373ffbfe5fe469e89a/docs/competitors/praisonai-and-agent-teams-architecture-review.md)
pins the inspected implementations, scope, earlier observations and limits.
Use the questions below when the corresponding slice is in scope. Record the
supported behavior, excluded cases and evidence in its existing owner document.
Keep an unresolved choice with that owner. This review selects no library,
changes no accepted decision and opens no implementation or release gate.

### First agent and deployment

[SDK and placement evidence](https://github.com/agent-teams-ai/engineering-research/blob/065c4cf2f938fcea4dfff6373ffbfe5fe469e89a/docs/competitors/praisonai-and-agent-teams-architecture-review.md#1-make-the-first-call-simple-and-the-costs-visible).
Start from a developer's first useful result. Compare a client using an
existing server, a native installation and a small Standalone Compose server.
Can the same SDK journey return an operation reference, reconnect and request
cancellation without requiring the caller to understand internal roles?
[Local bootstrap](../architecture/sdk-and-transports.md#local-bootstrap-and-target-selection)
stays outside the ordinary SDK. An unreachable Target cannot silently change
where data or work goes.

For the [smallest supported profile](../architecture/deployment-profiles.md#concurrent-execution-target),
consider explaining which components are installed, which run, where tools
execute and why each dependency is required. Derive this from the declared
composition. Keep capability selection, placement and capacity distinct.
Compare the whole process tree through first execution and idle with a pending
timer. Close the last client and restart before the timer fires. Account for
the obligation and its recovery owner before considering lazy shutdown.

ADR-0114, ADR-0115 and ADR-0116 retain role isolation and the native database
and workflow choices. [OD-040](../open-decisions/OD-040-fully-local-package-materialization.md)
still owns materialization. A compact placement or a separate one-shot helper
with weaker guarantees remains research. Neither is a fallback for a Run.

### Execution evidence and recovery

[Adapter evidence](https://github.com/agent-teams-ai/engineering-research/blob/065c4cf2f938fcea4dfff6373ffbfe5fe469e89a/docs/competitors/praisonai-and-agent-teams-architecture-review.md#2-check-behavior-before-promising-an-adapter).
For [OD-004](../open-decisions/OD-004-runtime-capability-ports.md), distinguish
declared support, current availability, authority, acceptance and confirmed
effect for the exact binding. Try an unsupported required option before
dispatch. Then lose a start acknowledgement, restart the coordinator, request
cancellation and deliver a late success. Count physical starts independently.
Reject blind retries, premature release of occupied Agents and automatic Work
completion. Preserve an unknown outcome when evidence is insufficient.

[Branch recovery reproduction](https://github.com/agent-teams-ai/engineering-research/blob/065c4cf2f938fcea4dfff6373ffbfe5fe469e89a/docs/competitors/praisonai-and-agent-teams-architecture-review.md#3-preserve-the-chosen-path-and-the-provenance-of-partial-work).
For [OD-005](../open-decisions/OD-005-temporal-workflow-boundary.md), interrupt
a workflow after A selects C while B is next in declaration order. Compare
the resumed path with uninterrupted execution, then change only the routing
rule. Check decision identity and version compatibility separately. The
observed discrepancy belongs to the cited Python Markdown path. For
[OD-027](../open-decisions/OD-027-configurable-work-lifecycle.md), reverse
parallel completion order and let a rejected branch write last. Preserve
provenance and keep partial output distinct from an accepted candidate.

### Agent effectiveness and discussion

[Trials and speaker selection](https://github.com/agent-teams-ai/engineering-research/blob/065c4cf2f938fcea4dfff6373ffbfe5fe469e89a/docs/competitors/praisonai-and-agent-teams-architecture-review.md#4-measure-whether-coordination-makes-an-agent-better)
refine [NH-04 and NH-05](#native-harness-calibration-review-2026-12-09).
For [OD-033](../open-decisions/OD-033-ooda-convergence-and-context-activation.md),
compare one Agent with and without optional coordination, then a Team, under
the same total budget and mandatory controls. Use explicit acceptance criteria.
Report successes per scored attempt and per attempted case, missing evidence,
grading time and cost per accepted result. Keep evaluation separate from the
ADR-0072 completion decision.

For [OD-026](../open-decisions/OD-026-communication-notification-and-attention.md),
compare bounded turns, mentions and explicit passes against model selection
in one discussion mode. Replay a duplicate message and then a new human
message. Check for duplicate turns, missed obligations and accidental resets
of spending limits. Attention proposes participation and Run owns activation.
No additional scheduler is selected.
