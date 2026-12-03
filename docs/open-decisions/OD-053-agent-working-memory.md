---
id: OD-053
type: open-decision
status: open
owner: architecture/domain
summary: "Decide whether a persistent Agent gets durable working memory across Runs: owner, scope, materialization outside task workspaces, sync-back, limits, provenance and erasure."
related:
  - ADR-0073
  - ADR-0100
  - ADR-0101
  - OD-028
  - OD-029
  - OD-044
  - architecture.extensions
  - domain.contexts.agent-context
  - domain.contexts.agent-organization
---

# OD-053: Agent Working Memory

## Decision required

ADR-0100 makes Agents persistent, but nothing an Agent learns survives its Run.
Restore after an interruption is conversation-only in AR, execution directories
are released after a Run (proposed OD-050,
[#126](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/126)),
and the [extension points](../architecture/extension-points.md#memory) defer
memory as a future supporting subdomain while forbidding a global mutable store.

Scenario: a reviewer Agent records a project's conventions during Run 1, and
Run 2 starts without them. Today users either edit the Agent definition, which
creates a new immutable definition version and touches every Team version that
pins it, or Agents write notes into the repository, which pollutes the task's
deliverables.

Decide whether a persistent Agent gets durable, Agent-writable working memory,
and if so define:

- the owning context and its boundary with Agent Organization (definitions),
  Agent Context (what enters a model context) and Workspace Registry
  (execution directories);
- scope: per Agent, and what copying or forking an Agent (ADR-0100, OD-044)
  does to its memory;
- materialization: a home outside the task workspace that AR mounts for the Run
  and that never syncs to Git or task deliverables;
- sync-back: only at a boundary where the Run is proven stopped, with defined
  partial-save behavior when limits are exceeded;
- limits on size and entry count, and what the Agent sees when it reaches them;
- provenance of each change (Run, Work and acting principal) and erasure under
  OD-029;
- the line between curated, versioned instructions and mutable working memory;
- whether memory written by a contained Run (proposed OD-052,
  [#129](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/129))
  is kept, quarantined or discarded.

## Constraints

- No global mutable memory store; ownership is explicit, per the extension
  points.
- Agent Context consumes memory as a source and must not become its owner
  (ADR-0073). Summaries and retrieval keep derivation edges and taint (OD-028).
- Curated Agent definitions stay immutable versions (ADR-0100). Working memory
  never changes a definition version.
- Exclusive occupancy (ADR-0101) means one active Run per Agent, so memory
  sync-back has no concurrent writer from the same Agent; the decision must keep
  that property rather than add merge rules for parallel Runs.
- AR materializes and returns bytes but owns no product memory semantics.
  Raw secrets never enter memory; only `SecretRef` values may be recorded.
- Memory is tenant-scoped. It is never shared across Agents or tenants without a
  separate decision.

## Options

| Alternative | Confidence /10 | Complexity /10 | Reliability /10 | Estimated production TS LOC |
|---|---|---|---|---|
| Per-Agent memory owned by an Agent Memory capability, mounted by AR outside the workspace, synced back at proven stop | 6 | 6 | 7 | 2,000–4,500 |
| Memory as an Agent Context source only: Agents propose notes, a person curates them into versioned instructions | 7 | 3 | 8 | 600–1,500 |
| No working memory; Agents rely on repository files and conversation restore | 6 | 1 | 5 | 0–200 |

The ranges cover the memory store, materialization contract and sync-back over
existing persistence, blob and AR ports. They exclude UI, tests, retrieval or
search and AR mount implementation. They are planning judgments, not measured
capacity or reliability. This document changes no code.

The curated option is safer but loses everything an Agent learns until a person
acts, so it fits review-heavy teams better than autonomous ones. The status quo
keeps the pollution and lost-notes failures described above.

A comparable product, Paperclip, gives each agent a durable home stored as a
database manifest plus object storage, restored per run and merged back per
file against the run's starting state. Because one agent may run concurrently,
the same file is merged last-writer-wins, and a run over a storage limit drops
all of its changes
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/1a42829/docs/competitors/paperclip-capability-audit-2026-12-03.md#implications-and-limits)).

## Acceptance criteria

The decision passes when each scenario has an exact expected result:

1. An Agent writes a note in Run 1 and reads it in Run 2 on the same Project;
   the task workspace and its Git history contain no memory file.
2. A Run is cancelled before proof of stop. No partial memory is synced until
   the stop is proven, and the outcome is recorded.
3. A Run exceeds the memory limit. The defined partial-save rule applies and the
   Agent and owner see what was not kept.
4. An Agent is copied. The copy's memory follows the chosen rule and the source
   Agent's memory is unchanged.
5. An erasure request for a person removes their content from Agent memory
   under OD-029 and leaves a provenance record without the content.
6. Editing memory never creates a new Agent definition or Team version.

## Resolution

Open. When resolved, set `status: resolved`, add `resolved_by: ADR-NNNN`, and
retain the deciding ADR in `related`.
