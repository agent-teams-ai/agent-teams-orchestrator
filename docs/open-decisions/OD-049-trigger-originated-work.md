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
  receipt as a person; it has no second Work store or private status.
- Occurrence identity is deterministic and recorded before Work creation. For a
  schedule it derives from the trigger and its planned instant. For an
  admitted external event it uses the source identity rules of ADR-0074
  (installation, source incarnation, feed). An engine retry, a replica race or
  a redelivered event must not create a second Work item.
- Workflow engine timers are an implementation detail behind owned ports
  (ADR-0116). The trigger definition and occurrence ledger are product state;
  no engine type appears in contracts, and losing an engine schedule must not
  lose the record of planned occurrences.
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
- Budget and quota reservation follow OD-024. Exhaustion produces a recorded
  deferred or skipped occurrence, never a silent drop.
- Runtime success is not completion (ADR-0072). Overlap decisions use Work
  state, not runtime activity.

## Options

| Alternative | Confidence /10 | Complexity /10 | Reliability /10 | Estimated production TS LOC |
|---|---|---|---|---|
| Trigger definitions and an occurrence ledger in Work Coordination; engine timers only wake evaluation; occurrences create ordinary Work | 7 | 6 | 8 | 2,000–4,500 |
| Engine-native schedules as the system of record with a thin product projection | 5 | 4 | 5 | 800–2,000 |
| Triggers start Runs directly in Run Orchestration, with Work optional | 4 | 5 | 5 | 1,500–3,500 |

These planning judgments cover trigger definition, occurrence admission and
recording over existing persistence and authority ports. They exclude UI,
tests, connector intake and calendar libraries; the open policy choices below
make the ranges uncertain. They are not measured capacity or reliability.
This document changes no code.

The second option keeps occurrence history in engine state, which ADR-0116
keeps behind ports, and makes deduplication and refusal records
engine-specific. The third bypasses Work Coordination, so triggered work would
have no Work identity, assignment or review.

Whichever option is chosen, these policies need explicit, per-trigger choices
with a safe default:

- **Missed fires:** skip to the latest occurrence, catch up a bounded number,
  or none. Every skipped occurrence is still recorded.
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

## Resolution

Open. When resolved, set `status: resolved`, add `resolved_by: ADR-NNNN`, and
retain the deciding ADR in `related`.
