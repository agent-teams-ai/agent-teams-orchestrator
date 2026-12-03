---
id: OD-051
type: open-decision
status: open
owner: run-orchestration
summary: "Define what reverting an agent turn restores: conversation, Execution Directory files, or both, and how effects a revert cannot undo are shown."
related:
  - ADR-0062
  - ADR-0072
  - ADR-0101
  - domain.contexts.run-orchestration
  - domain.contexts.workspace-registry
  - OD-032
---

# OD-051: Turn Revert Semantics

## Decision required

Users of coding agents expect to undo an agent turn: go back to the state
before turn 3 and continue from there. No accepted decision defines that
product action. Decide:

- what a revert restores: the conversation, the Execution Directory files, or
  both together;
- which turns can be reverted and when: only while the participant is idle,
  only in a change-isolated allocation, only the latest turns or any earlier
  one;
- what happens to the reverted turns: deleted, or retained and marked as
  reverted;
- how effects that a revert cannot undo are shown: comments, messages, Work
  transitions, pushed commits, pull requests and external side effects;
- what a revert does to completion candidates and approvals that referenced
  the reverted state.

## Constraints

- Agent Runtime restore is explicit and creates a new generation. It "restores
  conversation only, not filesystem state or effect truth", restores no old
  callback authority, and admits no silent fresh fallback (agent-runtime
  ADR-0091). Any file revert therefore needs a separate owner.
- Workspace Registry owns the Execution Directory allocation, its
  materialization and cleanup (ADR-0062). A file snapshot or restore is an
  allocation capability, not a Run Orchestration mechanism, and it never
  records raw paths as authority.
- A shared-allowed allocation can hold changes from several participants.
  Agent occupancy is per Agent, not per directory (ADR-0101).
- External and product effects are not undone by a revert. OD-032 owns their
  outcome, compensation and reconciliation; a revert must not imply they did
  not happen.
- Completion evaluation binds exact artifacts (ADR-0072); a candidate built
  from reverted state must not silently remain valid.
- Release without silent loss is proposed as OD-050
  (agent-teams-ai/agent-teams-orchestrator#126); a revert must not become a
  path that loses work without a durable copy.

## Evidence

A comparable product, Conductor, snapshots the branch as a private git ref
before each turn. Reverting a turn "permanently" deletes later messages and
code changes, and its documentation warns about several chats in one
workspace
([documentation audit](https://github.com/agent-teams-ai/engineering-research/blob/fdb0b96/docs/competitors/conductor-documentation-audit-2026-12-03.md#agent-execution)).
That shows the expected user model (code and conversation together), and two
risks: destructive history and unsafe concurrent writers.

A second product, T3 Code, separates "conversation only" from "files too".
A pinned source audit describes per-folder snapshots with reverse compensation,
but identifies a path where destructive Codex conversation rollback precedes
a failed file restore, leaving the two states inconsistent. This is a
source-derived risk, not an observed execution; reversing the order alone does
not make joint restore atomic. The audit also finds that the writer check
covers product-tracked writers only, so an editor or terminal agent sharing
the directory may have edits overwritten without a product-retained recovery
copy
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/b815a14/docs/competitors/t3code-capability-audit-2026-12-03.md#defects-and-risks)).

## Options

| Alternative | Confidence /10 | Complexity /10 | Reliability /10 | Production/integration TS LOC (P) | Test/fixture TS LOC (T) | Engineer-days |
|---|---|---|---|---|---|---|
| Joint revert: Workspace Registry keeps a per-turn snapshot of a change-isolated allocation; revert restores files and creates a new runtime generation from the matching conversation checkpoint; reverted turns stay retained and marked; effects it cannot undo are listed | 6 | 7 | 7 | 2,000–4,500 | 1,200–2,500 | 12–25 |
| Conversation-only revert, as Agent Runtime restore does today, with every surface stating that files and effects are unchanged | 7 | 3 | 7 | 500–1,200 | 400–1,000 | 5–10 |
| No product revert; users rely on version control in the directory and start a new turn | 6 | 1 | 6 | 0–200 | 0–150 | 1–2 |

P and T are separate incremental estimates. Days assume one experienced
engineer, existing qualified dependencies and focused review; confidence in
these estimates is low before a bounded spike. UI, deployment and unlisted
adapter/platform work remain excluded. These estimates authorize no work.

These planning judgments cover the product command, snapshot references,
retained turn history and the listing of effects a revert cannot undo across Run
Orchestration, Workspace Registry and the runtime restore port. P excludes
snapshot adapter mechanics and UI; T separately estimates scoped tests.
These are not measured reliability.
The second option is consistent with ADR-0091 but leaves code and conversation
out of step, which users are likely to misread as a full undo.

## Acceptance criteria

These scenarios qualify only the capability selected by the owning decision;
listing joint restore does not select it over the smaller alternatives.

1. For joint revert, reverting turn 3 of 5 in a change-isolated allocation
   restores the matching files and conversation, retains turns 3–5 marked as
   reverted, and continues in a new generation. For conversation-only revert,
   files remain unchanged and that limit is explicit. If product revert is
   deferred, the operation reports unsupported rather than emulating it.
2. The same request in a shared-allowed allocation where another participant
   also wrote files: the outcome is defined; it is refused or limited, never a
   silent overwrite of the other participant's changes.
3. Turn 4 posted a comment, moved a Work item and pushed a commit: the revert
   lists each as not undone; nothing reports them as reverted.
4. A completion candidate was built from turn 5: after the revert it is no
   longer valid for completion.
5. Revert is requested while the participant is running: it is refused or
   waits for the defined safe point; it never races the active turn.
6. Revert after a crash where the runtime checkpoint is missing or
   incompatible: a typed failure, no fresh session silently substituted.
7. In the joint option, one owner restores successfully while the other fails:
   no generation resumes against mismatched state. Existing owner-local intent
   and reconciliation retain the recoverable result; no cross-context atomic
   transaction or deletion of the prior evidence is assumed.
8. In the joint option, the profile declares destructive conversation rollback
   before offering the capability. Test failure and unknown outcomes after
   either step; changing the order or using a non-destructive step alone does
   not prove joint completion. Unsupported guarantees are refused before
   destructive dispatch. Partial or unknown results retain recovery evidence
   and remain in reconciliation; no generation resumes until matching state
   is proved.
9. An editor or terminal agent outside product tracking changed files after the
   target turn. Tracked-writer absence is not evidence of exclusive access.
   Refuse joint restore if the selected profile cannot protect those writes;
   otherwise required changes remain recoverable under the owner-authorized
   policy bound to the allocation generation. Explicitly disposable output
   follows that policy; unknown disposition blocks destructive restore.
   Retention stays within authorized custody and does not require copying
   secrets into a backup.

## Resolution

Open. When resolved, set `status: resolved`, add `resolved_by: ADR-NNNN`, and
retain the deciding ADR in `related`.
