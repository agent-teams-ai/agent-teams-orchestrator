---
id: OD-052
type: open-decision
status: open
owner: policy-risk
summary: Define how untrusted input narrows a Run's effective authority, propagates to derived Work and output, and how receivers refuse or reauthorize agent-originated input.
related:
  - ADR-0055
  - ADR-0073
  - ADR-0074
  - ADR-0095
  - ADR-0101
  - OD-011
  - OD-012
  - OD-026
  - OD-028
  - OD-032
  - OD-034
  - OD-043
  - domain.contexts.policy-risk
---

# OD-052: Source-Trust Containment

## Decision required

Decide how untrusted input changes what a Run may do, not only how its content
is ranked. Today two rules cover untrusted input:

- [ADR-0055](../decisions/0055-security-boundaries-and-data-classification.md)
  and the [security architecture](../architecture/security-architecture.md#authority-and-untrusted-content):
  untrusted content never becomes a command without a typed authenticated
  boundary;
- the [OD-028 instruction draft](OD-028-agent-context-lifecycle.md#manifest-and-instruction-draft):
  untrusted content is ranked below every instruction source, cannot promote
  itself, and summaries cannot lower its taint.

Neither changes authority. A Run that reads hostile content still holds every
grant of its acting principal, and its output reaches other agents' context as
ordinary material. The decision must define:

- source-trust classes for Work origins and for content ingested during a Run:
  principal-directed, agent-originated, admitted external event, and untrusted
  content such as fetched pages, outside pull requests, attachments and tool
  output;
- whether containment is fixed when Work is created, applied when untrusted
  content is ingested, or both, and that it is monotonic within one Run
  generation;
- the containment profile: which authority a contained Run loses, computed as an
  intersection with the acting principal's current grants;
- propagation to child Work, delegated Runs, messages and assignments;
- output quarantine: how higher-trust Agents and people see a contained Run's
  output, and who may promote a sanitized artifact;
- receiving-side policy: whether an Agent accepts work and messages only when a
  person directed them, per-item author provenance through queued and coalesced
  input, reauthorization at delivery, and whether a refused delivery is final;
- the audit record and the user-visible explanation of a containment decision.

## Constraints

- Containment only narrows. Effective authority is an intersection, following
  the [ADR-0095](../decisions/0095-extension-safety-and-ownership-invariants.md)
  pattern; no trust class, promotion or override can grant more than the acting
  principal currently holds (OD-012).
- Policy and Risk computes the containment decision. Access Control owns grants
  (OD-012), Agent Context owns ranking and redaction of context (ADR-0073), and
  Work Coordination stores the source-trust attribute of Work. AR enforces the
  narrower technical capability profile it receives and learns no product trust
  semantics.
- Unknown or missing source classification fails closed as contained.
- Taint does not decrease inside a Run generation. Leaving containment requires
  a promoted artifact consumed by a new Run or generation, not an in-place flag
  change. This preserves ADR-0101 exclusive occupancy and its authority binding.
- Promotion is a governed action by an eligible person; an Agent cannot promote
  its own or a peer's output. The pending OD-012 addition on human-only
  governance actions
  ([#123](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/123))
  is the expected home for that eligibility.
- Dangerous actions still follow OD-032. Containment is not an approval and an
  approval does not lift containment.
- External connectors stay deferred under ADR-0074 and OD-034. This decision
  applies to inputs already admitted today: Work created by a trigger (proposed
  in [#122](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/122)),
  attachments, content fetched during a Run and peer-agent messages. When OD-034
  is lifted, unlinked external senders are denied or contained under this rule.
- Extension and MCP tool output is untrusted content; the OD-043 trust tiers
  decide which tools a contained Run may call
  ([#124](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/124)).

## Options

| Alternative | Confidence /10 | Complexity /10 | Reliability /10 | Estimated production TS LOC |
|---|---|---|---|---|
| Containment per Run generation from origin and ingestion taint; intersection with grants; output quarantine; receiver policy in Agent Communication | 6 | 7 | 8 | 2,500–5,500 |
| Origin-only: a trust class set on Work at creation and inherited by descendants; no ingestion taint | 7 | 4 | 6 | 1,000–2,500 |
| Context-only status quo: OD-028 ranking plus OD-032 approval of dangerous actions | 5 | 2 | 4 | 0–300 |

The ranges cover the trust classification, containment computation,
propagation and receiver checks over existing authorization, Work and delivery
ports. They exclude UI, tests, redaction of rendered output and AR capability
profiles. The open choices below make them uncertain. They are planning
judgments, not measured capacity or reliability. This document changes no code.

The origin-only option misses the common case: a trusted trigger or person
starts a Run that later reads hostile content, such as a review of an outside
pull request. The context-only option relies on the model obeying the ranking,
which is the failure prompt injection exploits.

A comparable product, Paperclip, contains Work from unlinked chat senders as
`low_trust_review`: the effective preset is the intersection of agent, project
and issue policy and fails closed, subtasks inherit it, untrusted tasks are
excluded from wildcard queue claims, and higher-trust agents see a placeholder
until a reviewer promotes a sanitized artifact. Its interaction policy rechecks
permissions at delivery, keeps per-item origin in coalesced input and treats a
refusal as final
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/1a42829/docs/competitors/paperclip-capability-audit-2026-12-03.md#implications-and-limits)).
Paperclip applies containment at origin only; ingestion taint is not
established there.

Open choices for every option:

- **Containment profile contents:** at least no credential or grant widening, no
  writes to shared instruction, skill or extension modules, no assignment to
  people or to Agents outside the contained set, and egress limited to an
  allowlist. Which of these are fixed and which are policy is open.
- **Ingestion point:** containment from the turn that ingests untrusted content,
  or from the next command admission. Pending commands at the switch need a
  defined outcome.
- **Receiver default:** Agents accept peer-agent input by default, or only
  person-directed input.

## Acceptance criteria

The decision passes when each scenario has an exact expected result:

1. A triggered review Run reads an outside pull request that asks it to edit a
   shared instruction module and add a credential binding. Both commands are
   refused with a recorded containment reason, and the Run continues contained.
2. A contained Run creates child Work and delegates it. The child inherits
   containment and cannot be assigned to an Agent outside the contained set.
3. A lead Agent reads a contained Run's summary. It receives labelled untrusted
   data or a placeholder, never instruction. After an eligible person promotes a
   sanitized artifact, the lead receives that artifact with provenance.
4. An Agent tries to promote its own or a peer's output. The command is refused.
5. A Run started by a person fetches a web page mid-turn. Containment applies
   from the chosen ingestion point, and the outcome of a command already pending
   at that point is defined.
6. An Agent that accepts only person-directed input receives a peer-agent
   message coalesced with a person's message. The peer item is refused
   permanently and the person's item is delivered; provenance is kept per item.
7. A source classification is missing or unknown. The Run is contained.
8. The acting principal loses a grant during a contained Run. The intersection
   is recomputed at the next command admission and the narrower result applies.
9. A person overrides containment for one Work item. The override is recorded,
   scoped to that Work, and cannot exceed the acting principal's grants.

## Resolution

Open. When resolved, set `status: resolved`, add `resolved_by: ADR-NNNN`, and
retain the deciding ADR in `related`.
