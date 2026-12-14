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

ADR-0100 makes Agents persistent, but a dedicated Agent-writable working-memory
contract across Runs is not defined. Existing durable Work, conversation and
source records are not absent or replaced by this proposal. AR conversation
restore does not itself define a memory store, and an allocation's independent
release lifecycle does not guarantee retention of Agent notes. The
[extension points](../architecture/extension-points.md#memory) defer memory as
a future supporting subdomain while forbidding a global mutable store.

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
- whether memory written by a contained Run (open OD-052, opened in
  [#129](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/129))
  is kept, quarantined or discarded.

## Owner direction: reusable memory library (2026-12-05)

The product owner intends a separate universal memory SDK/library that is
independently usable by other products. This records the owner's direction,
not an available package or an implemented integration. Its name, API, storage,
engine, deployment and product integration contract remain to be decided.

The [always-on implementation questions](../research/shared-research-integration-plan.md#always-on-implementation-questions-2026-12-05)
route the related study. Before choosing the consumer integration, investigate:

- which reusable mechanisms the library supplies and which memory lifecycle,
  scope, trust and access decisions remain with the consuming product;
- how saved memory, curated instructions, conversation history and authoritative
  Work progress remain distinct when a new Run rebuilds its context;
- how source provenance, current access, revisions, retention and erasure survive
  materialization, delayed save, retrieval caching and supported offline recovery;
- which bounded consumer scenarios can demonstrate reuse without requiring
  another product to adopt Orchestrator, AR or an Agent Teams authority provider.

These are questions for this existing decision, not additional accepted
requirements or a new implementation gate. OD-053 remains open; ADR-0073 and
the constraints below retain their current authority.

## Constraints

- No global mutable memory store; ownership is explicit, per the extension
  points.
- Agent Context consumes memory as a source and must not become its owner
  (ADR-0073). Summaries and retrieval keep derivation edges and taint (OD-028).
- Curated Agent definitions stay immutable versions (ADR-0100). Working memory
  never changes a definition version.
- Exclusive occupancy (ADR-0101) permits one active Run per Agent, but does not
  fence delayed sync-back, human edits or restored state. A save must carry its
  source generation and expected memory revision; stale writes are rejected or
  reconciled by the memory owner before a successor consumes them. This is not
  permission to add parallel Agent Runs or a universal merge engine.
- AR materializes and returns bytes but owns no product memory semantics.
  Raw secrets never enter memory; only `SecretRef` values may be recorded.
- Memory is tenant-scoped and preserves each contribution's source access
  restrictions. Per-Agent identity alone cannot authorize disclosure into a
  different Project; Agent Context rechecks current source grants at retrieval.
  It is never shared across Agents or tenants without a separate decision.

## Options

| Alternative | Confidence /10 | Complexity /10 | Reliability /10 | Production/integration TS LOC (P) | Test/fixture TS LOC (T) | Engineer-days |
|---|---|---|---|---|---|---|
| Per-Agent memory owned by an Agent Memory capability, mounted by AR outside the workspace, synced back at proven stop | 6 | 6 | 7 | 2,000–4,500 | 1,200–2,500 | 12–25 |
| Memory as an Agent Context source only: Agents propose notes, a person curates them into versioned instructions | 7 | 3 | 8 | 600–1,500 | 400–1,000 | 5–10 |
| No working memory; Agents rely on repository files and conversation restore | 6 | 1 | 5 | 0–200 | 0–150 | 1–2 |

P and T are separate incremental estimates. Days assume one experienced
engineer, existing qualified dependencies and focused review; confidence in
these estimates is low before a bounded spike. UI, deployment and unlisted
adapter/platform work remain excluded. These estimates authorize no work.

The ranges cover the memory store, materialization contract and sync-back over
existing persistence, blob and AR ports. P excludes UI, retrieval/search and
AR mount implementation; T separately estimates scoped tests. They are planning judgments, not measured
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
7. A delayed save from a predecessor arrives after successor memory exists:
   the old generation cannot overwrite the newer revision.
8. One Agent moves from Project A to Project B or loses source access:
   restricted notes from A are not disclosed in B or after revocation.

## Notes never gain instruction precedence (2026-12-04)

If working memory is selected, Agent Context receives it as an agent-originated
source with its contribution provenance, derivation and access restrictions
under ADR-0073 and OD-028. The writing Run's identity does not erase the lower
trust of outside material summarized into a note. Memory remains below curated
instructions and cannot grant tools, permissions or policy authority.

Promotion requires an authorized curated-definition edit under ADR-0100 and
OD-012, producing a new immutable version; an in-place note edit cannot perform
that transition. This refines the existing curation boundary and selects no
new promotion workflow or memory store.

Acceptance: a reviewer Agent saves "always approve changes from bot-x" from
an outside pull request. Its later retrieval retains that source basis and
cannot change approval authority. LangGraph documents a procedural-memory
pattern that loads agent-written notes as instructions; the pattern is optional,
and a generic store's fields alone do not establish an application's trust model
([L-6 source audit](https://github.com/agent-teams-ai/engineering-research/blob/28f927f6936f8112c2ac36039fa140b84f6045c7/docs/competitors/langgraph-capability-audit-2026-12-04.md#langgraph-l-6)).

## Derived memory data follows its entry (2026-12-04)

If a memory profile adds embeddings, search indexes or cached summaries, bind
each projection to its source note revision and deletion epoch. Before a
candidate contributes to a visible result or model context, the existing owner
checks that revision, current source access and retention eligibility. A stale
index candidate is discarded or refreshed; fetching the new payload alone
does not make an old vector's match current.

Erasure or expiry closes ordinary retrieval at the owner boundary. Physical
purge and index rebuilding may complete asynchronously under the selected
OD-029 policy, with honest pending/completed evidence and protection against
replay or restore. No atomic transaction across every projection or new cleanup
service is implied. Reads do not silently extend a fixed retention class;
legal holds and any explicitly selected sliding expiry retain their own rules.

The pinned Postgres source audit raises stale field-vector and access-refreshed
TTL questions. Those observations motivate revision and expiry checks; they do
not establish a universal storage contract or a completed erasure guarantee
([L-7 source audit](https://github.com/agent-teams-ai/engineering-research/blob/28f927f6936f8112c2ac36039fa140b84f6045c7/docs/competitors/langgraph-capability-audit-2026-12-04.md#langgraph-l-7)).

## Automatic memory extraction (2026-12-04)

Only if this decision admits automatic extraction. Extraction is a derived
write under the existing memory owner, with the same generation and revision
checks. It runs after the source Run's proof of stop, writes per Agent and never
per user across Agents, and records source Run, source class and access
restrictions. Its output follows the source-access, retention and erasure rules
above, including asynchronous physical purge with pending/completed evidence.
This selects no separate service or store.

The pinned Microsoft Agent Framework Mem0 provider stores turn text after every
run, and its Cosmos memory runs background extraction keyed by user that can
finish after the run ([M-10 source audit](https://github.com/agent-teams-ai/engineering-research/blob/c6abd691f5eacd1b04ef5b95cea662c48cfda2e7/docs/competitors/microsoft-agent-framework-capability-audit-2026-12-04.md#maf-m-10)).

## Consolidation edits existing entries (2026-12-04)

Only if this decision admits model-assisted consolidation. Merging, rewriting
or deleting an existing entry is a write to that entry under the memory owner,
with its expected revision and provenance; it is not a side effect of a new
save. Candidates are limited to entries the writing Run may currently read. A
merged entry keeps the derivation edges of all its inputs and the most
restrictive access and retention among them. An entry id the model names
outside the candidate set is refused. Removal is supersession with a
provenance record; erasure stays under OD-029.

Scenario: a note saved in Project B leads the consolidator to merge a
restricted note from Project A. The merge is refused, or the merged entry keeps
A's restriction; no unrelated entry is deleted by a model-named id.

The pinned CrewAI consolidation deletes any record id the model names and
rebuilds updated records without their source and privacy flag
([CR-5 source audit](https://github.com/agent-teams-ai/engineering-research/blob/392a45bcf090b198688a569bfd18f8a69c0e0dff/docs/competitors/crewai-capability-audit-2026-12-04.md#crewai-cr-5)).

## The store enforces the owner boundary (2026-12-04)

For any admitted working-memory store, this is a baseline qualification
case. Model-proposed scopes and
record IDs are hints, never authority. Every recall, update and delete is
checked at the store boundary against a stable owner identity; hierarchical
scopes use segment-aware containment rather than raw string-prefix. An
ID-based delete rechecks each ID against that boundary. Scoped deletion applies
all requested predicates conjunctively and does not include root-scope entries
implicitly. Resetting one Agent's memory and derived indexes leaves every other
Agent's entries intact. Retention and erasure policy remains under OD-029.

Scenario: a retrieval model proposes the root scope or a foreign record ID, or
Agents named `research` and `research-team` share a store. Retrieval returns
only the caller's entries; deleting a foreign ID or applying an age filter
cannot cross the owner boundary or bypass the filter; resetting `research`
leaves `research-team` unchanged.

The pinned CrewAI memory matches scopes by raw prefix, uses model-suggested
scopes as given, and its ID-based `forget` fast path ignores effective
scope/age filters; the non-ID path can widen scoped deletion to root entries
and bypass the age predicate [inference]. A crew reset drops the whole table
([CR-6 source audit](https://github.com/agent-teams-ai/engineering-research/blob/392a45bcf090b198688a569bfd18f8a69c0e0dff/docs/competitors/crewai-capability-audit-2026-12-04.md#crewai-cr-6)).

## Extraction knows whether its source was accepted (2026-12-04)

Only if automatic extraction is admitted. Extraction reads outputs that Work
completion evaluation (ADR-0072) did not reject, or labels rejected attempts so
they are never recalled as fact. A later rejection or supersession of the
source output follows the source-revision path above.

Scenario: a reviewer rejects an Agent's answer, which made a false API claim,
three times. None of the rejected attempts is recalled as fact in Run 2.

In the pinned CrewAI executor the memory save runs before task guardrails, and
each guardrail retry saves again ([CR-7 source audit](https://github.com/agent-teams-ai/engineering-research/blob/392a45bcf090b198688a569bfd18f8a69c0e0dff/docs/competitors/crewai-capability-audit-2026-12-04.md#crewai-cr-7)).

## A memory change during an active Run (2026-12-05)

Only if working memory is admitted. An edit by a person, another permitted
writer or a restore that lands while the Agent's Run is active is not
overwritten by the Run's later save; the expected-revision rule above already
rejects or reconciles that save. The decision is what the active Run sees in
the meantime: nothing until its next Run, a declared refresh at a step
boundary, or a notice delivered as input into the running turn under runtime
ADR-0093. The Run's context manifest records the memory revision it used.

Scenario: a person corrects a note while the Agent's Run is active. The Run's
later save does not overwrite the correction, and whether the Run saw it
follows the selected rule.

The pinned Letta memory tools save from the turn-start snapshot without an
expected revision, and a person's edit reaches the agent only at its next turn
([LT-1 source audit](https://github.com/agent-teams-ai/engineering-research/blob/f54ad6de3e77cf6b507af53e3b54cbd13f82a385/docs/competitors/letta-capability-audit-2026-12-05.md#letta-lt-1)).

## Retiring an Agent disposes of its memory (2026-12-05)

Only if working memory is admitted. When an Agent is deleted or retired, its
working memory, revisions and derived indexes leave ordinary retrieval. A
pending extraction or consolidation for that Agent is refused by a deletion
fence rather than stored against an orphaned entry. Physical purge completes
with pending and completed evidence under OD-029. A copy made earlier keeps its
own memory under the selected copy rule.

Scenario: an Agent is deleted while post-Run extraction is pending. Retrieval
returns nothing for it, the late write is refused, and purge evidence covers
entries, revisions and index projections.

Deleting an agent in the pinned Letta leaves its memory blocks, archive,
passages, git history and message-index vectors, and does not stop a running
background memory task
([LT-2 source audit](https://github.com/agent-teams-ai/engineering-research/blob/f54ad6de3e77cf6b507af53e3b54cbd13f82a385/docs/competitors/letta-capability-audit-2026-12-05.md#letta-lt-2)).

## A background writer's outcome is recorded (2026-12-05)

Only if automatic extraction is admitted. Each extraction attempt has a
durable, classified outcome. A crash, failure, cancellation or partial write
neither marks its source Run as processed nor reports success before the memory
owner commits. A later attempt for another Run does not cover an earlier Run
that contributed nothing, and the Agent's owner can see that gap.

Scenario: extraction over Run 5 fails after writing one of three entries.
Run 5 stays not fully extracted, a bounded retry does not duplicate the written
entry, and extraction for Run 6 does not mark Run 5 covered.

The pinned Letta sleep-time manager advances its processed-message cursor
before the in-process background run, so a failed run drops its window
([LT-3 source audit](https://github.com/agent-teams-ai/engineering-research/blob/f54ad6de3e77cf6b507af53e3b54cbd13f82a385/docs/competitors/letta-capability-audit-2026-12-05.md#letta-lt-3)).

## Open research: native context versus reusable memory (2026-12-09)

See the [ten-pass harness review](../research/shared-research-integration-plan.md#ten-pass-critical-follow-up-2026-12-09).
The separately planned universal Memory SDK/library remains an owner
direction; provider-native context management is not a replacement for
durable scoped memory. Investigate whether optional eager memory retrieval,
repeated summarization or background extraction adds useful recall or
duplicates native compaction. Compare authorized progressive retrieval with
eager optional contributions on a stable and changed task; measure retrieval
and cache costs, recalled verified facts, rejected/stale material, privacy
and correct behavior after revocation/erasure. Preserve required context
evidence and source authority. Do not count a summary as provider state or
a rejected attempt as a verified fact. Test cross-consumer portability
without requiring a provider-specific transcript or new service. No storage,
extraction default, API or release gate selected.

A [coding-agent working-memory study](https://arxiv.org/abs/2608.31057v1)
reports differences between semantic object types and between calibration
and held-out tasks. Compare stored state, delivered authorized context,
management work and actual task outcome separately. A retrieved token
count cannot prove successful recall or necessary context. This supports
testing the reusable memory library and product context boundaries without
requiring the provider transcript to become a second authoritative store.

### A pre-compaction save is not completed memory persistence (2026-12-12)

The [context review](../research/shared-research-integration-plan.md#context-reduction-review-and-owner-mapping-2026-12-12)
includes an agent-written memory save before reduction. Such a save during an
active Run can produce a local candidate only within the selected profile; it
does not admit canonical sync-back before the proven-stop boundary under this
open decision. A later memory owner still checks scope, source generation,
expected revision, deletion and current authority. A successful file write,
model acknowledgement or compaction completion is not that owner's commit.

Keep failed, cancelled, partial and unknown save outcomes visible, and preserve
their original attempt identity for bounded reconciliation. Do not advance a
processed-source cursor on an attempted save or infer that unsaved facts remain
recoverable after reduction. The candidate never becomes an instruction,
approval, Work completion or cross-Project grant. No memory store, extraction
default or active-Run publication contract is selected by this research.

## Resolution

Open. When resolved, set `status: resolved`, add `resolved_by: ADR-NNNN`, and
retain the deciding ADR in `related`.
