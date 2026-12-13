---
id: OD-049
type: open-decision
status: open
owner: work-coordination
summary: "Define how scheduled and admitted external triggers originate Work: occurrence identity, missed fires, overlap, authority and quota."
related:
  - ADR-0072
  - ADR-0074
  - ADR-0101
  - ADR-0116
  - domain.contexts.work-coordination
  - OD-012
  - OD-024
  - OD-026
  - OD-027
  - OD-031
  - OD-032
  - OD-034
  - research.agent-harness-mechanism-options-2026-11-02
  - research.proactive-work-and-assessment-boundaries-2026-12-13
---

# OD-049: Trigger-Originated Work

## Decision required

Decide how Work is created without a person issuing the create command: by a
recurring schedule, a one-shot timer, or an admitted external event. This
covers routine work such as triage, audits and dependency updates.

The decision must define:

- the trigger definition, its owner, revisions and enable/disable lifecycle;
- occurrence identity and the deduplication key, so one planned occurrence
  creates at most one Work item;
- the missed-fire policy after downtime;
- the overlap policy when the previous occurrence's Work is still open;
- the acting principal of an occurrence and when its authority is checked;
- quota and budget reservation for an occurrence;
- how skipped, refused or deferred occurrences are recorded and shown;
- time zone and daylight-saving rules for calendar schedules.

No accepted decision covers this today. ADR-0074 and OD-034 defer external
connectors, OD-035 and ADR-0116 select a workflow engine with persisted timers,
and OD-027 defines Work lifecycle. None defines the product semantics of an
occurrence.

## Constraints

- Work Coordination remains the only Work lifecycle authority. An occurrence
  creates ordinary Work through the same create command and idempotency
  receipt as a person; it has no second Work store or private status. Waking or
  reorienting existing Work is a different operation with its existing Run and
  Attention owners; a heartbeat need not create another Work item.
- Keep trigger identity, definition revision, planned occurrence and intentional
  manual invocation distinct. The chosen schedule key binds the applied
  definition and calendar policy; edits and time-zone changes must not alias
  retries or create duplicate occurrences. Admitted events use ADR-0074 source
  identity plus the source occurrence identity. The exact key remains open.
- Cursor advancement commits either a terminal occurrence disposition or a
  recoverable Work-creation intent in the owning transaction. A recorded key
  alone is insufficient. Reuse ordinary receipts and outbox reconciliation;
  a crash or lost create response must neither lose nor duplicate Work.
- The overlap decision and Work admission require a serialized owner-local
  transition or an equivalent proven reservation. Two distinct occurrences
  and simultaneous manual starts must not both claim an absent predecessor.
- Workflow engine timers are an implementation detail behind owned ports
  (ADR-0116). Product occurrence dispositions and recovery obligations remain
  product state; the smallest sufficient representation is still open. Engine
  types do not enter contracts, and an engine schedule loss cannot erase an
  already admitted occurrence's recovery obligation.
- External connector ingress stays deferred under ADR-0074 and OD-034. This
  decision defines only how an observation already admitted by its semantic
  owner may originate Work. Intake follows the owner-local deterministic gate
  in the [mechanism research](../research/agent-harness-mechanism-options-2026-11-02.md#m1--event-intake-and-new-work-admission);
  an event is never a command by itself.
- An occurrence acts as an explicit principal with current grants checked at
  each occurrence, not frozen when the trigger was created (OD-012). Losing the
  owner's authority stops future occurrences with a recorded refusal.
- A trigger is not a human approval. Effects of triggered Work follow OD-032
  automation and downgrade rules.
- Agent occupancy is exclusive (ADR-0101). A trigger never preempts running
  work; new Work waits for normal assignment and claim.
- Budget and quota reservation follow OD-024 through the existing owner's
  contract, with defined admission and consumption timing; this is not a
  cross-context transaction. Exhaustion produces a recorded deferred or skipped
  occurrence, never a silent drop.
- Runtime success is not completion (ADR-0072). Overlap decisions use Work
  state, not runtime activity.

## Options

| Alternative | Confidence /10 | Complexity /10 | Reliability /10 | Production/integration TS LOC (P) | Test/fixture TS LOC (T) | Engineer-days |
|---|---|---|---|---|---|---|
| Trigger definitions and an occurrence ledger in Work Coordination; engine timers only wake evaluation; occurrences create ordinary Work | 7 | 6 | 8 | 2,000–4,500 | 1,000–2,500 | 12–25 |
| Engine-native schedules as wake producers, with a minimal product-owned disposition and recoverable Work-creation intent | 7 | 4 | 7 | 1,200–2,500 | 800–1,800 | 8–18 |
| Defer automatic triggers; keep the existing ordinary manual Work command | 8 | 1 | 8 for manual scope only | 0–200 | 0–150 | 1–2 |

P and T are separate incremental estimates. Days assume one experienced
engineer, existing qualified dependencies and focused review; confidence in
these estimates is low before a bounded spike. UI, deployment and unlisted
adapter/platform work remain excluded. These estimates authorize no work.

These planning judgments cover trigger definition, occurrence admission and
recording over existing persistence and authority ports. P excludes UI,
connector intake and calendar libraries; T separately estimates scoped tests.
The open policy choices below make the ranges uncertain. They are not measured capacity or reliability.
This document changes no code.

The first two options preserve ordinary Work and compare the smallest product
record needed when engine schedules supply wake delivery. The third does not
provide automatic work. Engine-only business authority and direct Run creation
that bypasses Work are rejected boundary violations, not viable alternatives.
No option or storage table is selected by this record.

Whichever option is chosen, these policies need explicit, per-trigger choices
with a safe default:

- **Missed fires:** skip to the latest occurrence, catch up a bounded number,
  or none. Non-admitted missed ranges may have bounded, revision-bound coverage
  records; do not require one row per missed tick after a long outage. Admitted
  occurrences retain their individual receipts. Define allowed start lateness
  separately from recurrence frequency.
- **Overlap with an open predecessor:** skip and record, coalesce into the
  existing Work, or allow parallel Work. Replacing (cancelling) the predecessor
  depends on cancellation semantics that are not defined yet, so it should not
  be offered until they are.
- **External events without a provider event id:** an explicit content-derived
  key within a declared window, or accepted duplicates labelled as such.

A comparable product, Multica, removed its first overlap policy because "skip
had orphan bug, queue didn't actually queue, replace didn't cancel running
tasks" and needed further corrective migrations
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/b505eae/docs/competitors/multica-targeted-source-audit-2026-12-03.md#implications-and-limits)).
This is why each policy needs an acceptance scenario before a table exists.

## Acceptance criteria

The decision passes when each scenario has an exact expected result:

1. Hourly trigger, two replicas, a 3-hour controller outage, previous Work
   still open: state how many Work items exist afterward under each overlap and
   missed-fire policy, and which occurrences are recorded as skipped.
2. The same occurrence is delivered twice (engine retry, replica race): one
   Work item and one occurrence record.
3. The trigger is edited between its planned instant and admission: the
   applied revision is defined and recorded.
4. The trigger owner loses the required grant: the next occurrence is refused
   and recorded, and no Work is created.
5. Budget is exhausted at an occurrence: the occurrence is deferred or skipped
   with a visible record.
6. A schedule at 02:30 in a zone with a daylight-saving gap and overlap: exactly
   the defined number of occurrences on both transition days.
7. The trigger is disabled while an occurrence is being admitted: admission is
   fenced and the outcome recorded.
8. An admitted external event arrives twice without a provider event id: the
   declared key or labelled duplicates, as chosen.
9. A crash follows cursor advancement, and Work creation later loses its
   response: the durable disposition or intent recovers exactly one result.
10. Distinct simultaneous occurrences and a manual start race for one trigger:
    the selected overlap policy still holds at Work admission.
11. A minute schedule returns after a year offline: missed-range evidence and
    catch-up work are bounded, and the independent start-lateness policy applies.

## Approvals needed by unattended occurrences (2026-12-04)

A trigger is not an approval. If an action needs additional authorization
under the selected OD-032 policy while no eligible approver is available,
use existing Approval, Work, Run and Attention owners to choose bounded waiting,
refusal or another authorized outcome. Already-granted automation remains
eligible, and independent permitted work may continue under the existing
waiting and occupancy contracts.

Distinguish an occurrence refused before Work creation from an approval-blocked
action in already-created Work. The latter retains its ordinary lifecycle and
evidence; it is not rewritten as a skipped occurrence. A wait or refusal is
not proof that earlier effects stopped; unknown outcomes still reconcile.

Any reusable approval or automation grant binds the applicable operation,
target, scope and relevant definition revision through existing owners. Check
expiry, revocation and changes that invalidate its guarantee at use; a trigger
edit neither silently widens authorization nor automatically invalidates an
unaffected operation solely because unrelated text changed.

A pinned source audit describes OpenClaw job-revision and command-context
bindings and a refusal path with no connected approver. Those are comparison
inputs, not the selected waiting or reusable-grant contract here
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/de54a549d9ed585259db26607e0e834daa73ce97/docs/competitors/openclaw-capability-audit-2026-12-03.md#orchestrator)).

## Uncertain delivery into existing Work (2026-12-04)

Scenario: delivery of a new event to existing Work times out after possible
acceptance. Retain its occurrence/delivery identity and reconcile through the
existing Work, Run and Attention owners. Do not create another Work item merely
to resolve that unknown delivery. A conclusive no-effect result can follow the
selected ordinary admission policy; timeout alone is not that result.

Define the applicable per-subject queue bound and overflow policy with the
selected trigger profile. Record the actual pre-admission refusal, deferral or
admitted delivery outcome. Work already created or input already accepted must
not be rewritten as a skipped occurrence. Reuse existing receipts and
owner-local queues; no new global subject coordinator is implied.

The inspected OpenHands follow-up path can turn an exception into a new run,
which makes duplication after lost acknowledgement plausible; it was not
reproduced end to end
([H-1 source audit](https://github.com/agent-teams-ai/engineering-research/blob/c9db68c774ed54763c0aea1d5933996ee4ffee65/docs/competitors/openhands-capability-audit-2026-12-03.md#openhands-h-1)).

## Trigger editor versus acting principal (2026-12-04)

An editor, definition source, activating principal and execution principal are
different facts. Compare explicit delegated management, re-binding, acceptance
or intersected grants under OD-012 for the selected profile. Prefer existing
scoped delegation where it provides the required guarantee; an authorized
administrator may manage an automation without becoming its execution identity.
An edit cannot silently widen a standing grant.

Imported definitions retain source/revision and verified or claimed author
provenance as such. A commit author is not an authenticated execution principal.
Activation uses the importer's or service principal's explicit current
authorization, including any needed delegation, rather than inheriting authority
from the text or commit identity.

OpenHands explicitly gates management and selected service-account authority;
its model is a comparison input, not a proven privilege bypass
([H-2 source audit](https://github.com/agent-teams-ai/engineering-research/blob/c9db68c774ed54763c0aea1d5933996ee4ffee65/docs/competitors/openhands-capability-audit-2026-12-03.md#openhands-h-2)).

## Suspension after repeated permanent failures (2026-12-04)

Scenario: a revoked credential causes repeated scheduled failures. Reuse the
existing OD-004 binding hold when it already stops useless activations. If a
trigger-local policy is needed, define its bounded failure budget, classified
cause, affected scope and reset evidence; a provider outage is not evidence of
a permanent credential fault.

Resume follows current authorization and the evidence required by the selected
policy. A person acts when the cause requires person action; an authorized,
qualified automatic recovery may handle a demonstrably cleared transient
condition. Releasing a hold does not retry prior Work or uncertain effects.
Keep known started/accepted activity and reconciliation obligations intact.

OpenHands uses a permanent-failure rule and a separate no-success time window.
The window can dampen short outages but does not categorically exclude provider
outages
([H-3 source audit](https://github.com/agent-teams-ai/engineering-research/blob/c9db68c774ed54763c0aea1d5933996ee4ffee65/docs/competitors/openhands-capability-audit-2026-12-03.md#openhands-h-3)).

## Agent definition version per occurrence (2026-12-04)

An occurrence records its effective Team version and the exact Agent definition
versions referenced by that Team. ADR-0100 already requires an explicit,
revision-guarded Team edit to adopt a new Agent definition; a later Agent edit
never mutates an existing Team or active Run implicitly.

Whether a trigger pins a Team version or resolves the current authorized Team
at admission remains a choice here. Both alternatives retain the effective
versions and current acting authority. A definition update cannot widen the
trigger's standing grant. Reuse qualified delegated management where permitted;
no new person prompt is required solely because a version number changed.
Removing a tool is not, by itself, proof that an update is compatible or safe
for an existing trigger.

Scenario: an Agent definition gains a write tool after a nightly trigger was
created. The next occurrence must not silently acquire a broader grant. The
LangGraph audit describes resolving an assistant's latest version on each fire;
that is a comparison input, not the selected Team-version contract
([L-3 source audit](https://github.com/agent-teams-ai/engineering-research/blob/28f927f6936f8112c2ac36039fa140b84f6045c7/docs/competitors/langgraph-capability-audit-2026-12-04.md#langgraph-l-3)).

## Ongoing responsibility and existing work (2026-12-13)

The [dated responsibility comparison](../research/proactive-work-and-assessment-boundaries-2026-12-13.md#open-representation-of-an-ongoing-responsibility)
distinguishes a task with completion criteria, continuation of admitted work
and an ongoing responsibility. This distinction does not require all Work to
be finite or accept a new `Goal` aggregate. The model, name and eventual owner
remain open; this document's owner does not decide that future ownership.

Compare a narrow policy in an existing owner's scope, an explicit domain object
only when separate invariants justify it, and an external originator using
ordinary Work commands. These are alternatives for representation and origin,
independent of the continuation policy in
[OD-033](OD-033-ooda-convergence-and-context-activation.md#continuation-after-requirements-assessment-2026-12-13).
An external originator does not become a second lifecycle owner after Work is
admitted, and its continued polling cannot be the only holder of an internal
continuation obligation retained under the selected lifetime and authority
policy. Preserve the `CLIENT_BOUND` and `DURABLE` distinction in
[ADR-0064](../decisions/0064-explicit-attached-and-durable-run-lifetime.md),
including sponsor-expiry cancellation where applicable.

The remaining product questions are:

- Which independently meaningful lifecycle or invariants, if any, cannot fit
  an existing owner without mixing responsibilities?
- When does an observation relate to existing Work, its continuation or a new
  occurrence? What correlation prevents duplicate work without merging
  distinct authorized tasks solely because they look similar?
- What does disabling the responsibility affect: future observations,
  admission already in progress or existing Work? Define each outcome rather
  than inferring cancellation or completion from a disabled schedule.
- Which current principal and scope authorize each proposed operation? An
  organization-wide responsibility cannot widen project grants by implication.
- Which missed-observation and overlap policies preserve accepted work and
  uncertain-effect reconciliation after an originator or host restarts?

Events, scheduled checks and recovery reconciliation are delivery choices
under the existing selected engine and semantic owners. No fixed heartbeat,
global polling agent, separate responsibility store or new package is selected.
The useful comparison case is a responsibility that discovers work resembling
an existing task and is then disabled during admission: record the expected
correlation, Work and pending-effect outcomes before choosing its representation.

## Follow-up comparison: occurrence and provider deployment (2026-12-13)

The [shared research](https://github.com/agent-teams-ai/engineering-research/blob/9f1b83c66c9d868a8c011e44ac4b609ca2f16566/evidence/imports/proactive-work-2026-12-13/06-native-outcomes-and-custody.md#e-standing-work-and-provider-deployment-lifecycle)
compares provider schedule semantics that distinguish a scheduled occurrence,
session admission and execution. A provider may allow manual triggers while
scheduled triggers are paused, skip missed occurrences, retain active sessions
and apply its cap per session instead of cumulatively. These are documented
provider choices, not our default policy.

In addition to the existing correlation and disable questions, compare an
occurrence whose admission failed with an accepted ordinary Work, version and
current authority at admission, pause of future intake versus manual intake,
missed-fire disposition and cumulative responsibility limits. Preserve existing
accepted Work and unknown effects under their owners. No independent
responsibility aggregate or provider schedule contract is accepted by this
comparison.

## Resolution

Open. When resolved, set `status: resolved`, add `resolved_by: ADR-NNNN`, and
retain the deciding ADR in `related`.
