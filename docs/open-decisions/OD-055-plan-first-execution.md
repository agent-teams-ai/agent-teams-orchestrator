---
id: OD-055
type: open-decision
status: open
owner: run-orchestration
summary: "Decide whether Work can start with a read-only planning Run whose approved plan binds a later implementing Run, and how stale plans are refused."
related:
  - ADR-0063
  - ADR-0072
  - ADR-0101
  - OD-027
---

# OD-055: Plan-First Execution

## Decision required

People often want an Agent to propose a plan first, review or approve it, and
only then let an Agent change files, possibly a different Agent in an isolated
directory. No decision names a plan as a product object, so today a "plan" is
either free text in a message, which nothing binds to the later Run, or a Work
lifecycle state that each team models differently under
[OD-027](OD-027-configurable-work-lifecycle.md).

Scenario: a lead Agent proposes a migration plan in a read-only Run. A person
edits and approves it. Two days later an implementer Agent starts from an older
draft, because nothing tied the implementing Run to the approved revision, and
the plan it follows was superseded.

Decide:

- whether a plan is a durable artifact with revisions and a status (proposed,
  approved, superseded, implemented, abandoned), and which context owns it;
- whether a planning Run has its own restricted mode (read-only, no effects
  beyond the plan artifact), and how that mode maps to the permission-mode
  vocabulary proposed in OD-012;
- how an implementing Run references the exact approved plan revision, and
  what happens when the plan changed or was superseded after approval;
- who may approve a plan and whether approval is a governance action under
  OD-012 or an ordinary Work transition;
- whether completion evaluation (ADR-0072) may check the result against the
  approved plan;
- the relation to Work lifecycle states: whether "planned" is a lifecycle state,
  a separate artifact, or both.

## Constraints

- Work Coordination alone changes Work lifecycle; a plan artifact cannot
  change it by itself (ADR-0072, OD-027).
- A Run's policy is an immutable typed snapshot (ADR-0063); a planning
  restriction is part of that snapshot, not an instruction the Agent may
  ignore.
- One active Run per Agent (ADR-0101); planning and implementing are separate
  Runs, possibly of different Agents.
- An approved plan is untrusted Agent output with provenance; approval does not
  make its text a command (ADR-0055) and grants no authority beyond the
  implementing Run's own grants.

## Options

| Alternative | Confidence /10 | Complexity /10 | Reliability /10 | Production/integration TS LOC (P) | Test/fixture TS LOC (T) | Engineer-days |
|---|---|---|---|---|---|---|
| Plan artifact with revisions and status in Run Orchestration; read-only planning Run mode; implementing Run binds an exact approved revision; stale or superseded plans refused | 6 | 5 | 8 | 1,200–2,800 | 800–1,800 | 8–16 |
| Plan as a Work lifecycle state and attached document under OD-027 lifecycle templates; no plan revision binding | 7 | 3 | 6 | 500–1,200 | 400–900 | 4–8 |
| No plan object; teams use messages and ordinary Work states | 6 | 1 | 4 | 0–100 | 0–100 | 0–1 |

P and T are separate incremental estimates. Days assume one experienced
engineer, existing qualified dependencies and focused review; confidence in
these estimates is low before a bounded spike. UI, deployment and unlisted
adapter/platform work remain excluded. These estimates authorize no work.

The ranges cover the plan artifact, its revision binding and the planning mode
over existing Run policy and Work ports. They are planning judgments, not
measured capacity or reliability. This document changes no code.

The lifecycle-state option is simpler but cannot prove which plan revision an
implementing Run followed. The status quo keeps the stale-plan failure above.

A comparable client, T3 Code, has a read-only plan interaction mode ranked
below its default mode for caller limits. A proposed plan is a durable artifact
with a status; a later run, possibly in another thread of the same project,
implements it by explicit reference, which marks the plan completed, and a
non-active plan or one from another project is refused
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/b815a14/docs/competitors/t3code-capability-audit-2026-12-03.md#orchestrator)).

## Acceptance criteria

The decision passes when each scenario has an exact expected result:

1. A planning Run tries to edit a file: refused by its policy snapshot; only
   the plan artifact changes.
2. A person approves plan revision 3; an implementing Run starts referencing
   revision 3 and its record shows that binding.
3. The plan is revised to revision 4 after an implementing Run was requested
   against revision 3: the selected rule applies (refuse, require re-approval,
   or continue with an explicit record); it never silently follows revision 4.
4. An implementing Run references a superseded or abandoned plan: refused.
5. Approving a plan grants the implementing Run no authority beyond its own
   grants.
6. Two implementing Runs reference the same approved plan: the selected rule
   (allowed, refused, or one per Work item) has an exact outcome.

## Resolution

Open. When resolved, set `status: resolved`, add `resolved_by: ADR-NNNN`, and
retain the deciding ADR in `related`.
