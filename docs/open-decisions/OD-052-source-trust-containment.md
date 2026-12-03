---
id: OD-052
type: open-decision
status: open
owner: policy-risk
summary: Decide whether source-trust containment is needed beyond existing scoped grants, and define its authority, propagation and receiving boundaries.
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

Content ranking alone does not establish technical authority reduction. First
compare the existing bounded grants and last-mile enforcement with a concrete
failure case before adding dynamic taint or quarantine. Reading external data
must not automatically disable ordinary authorized research or peer-agent
coordination. The decision must define:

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
- Policy and Risk computes any selected containment decision. The configured
  product authority provider owns grant facts; feature-owned authorization ports
  consume them (OD-012). Agent Context owns ranking and redaction (ADR-0073),
  and Work Coordination owns admitted Work-origin facts. AR enforces supported
  technical capabilities and learns no product trust semantics.
- When a selected policy requires source classification for a sensitive
  operation, missing or unknown classification fails closed for that operation.
  The decision must not treat every ordinary input as a new global stop gate.
- Taint does not decrease inside a Run generation. Leaving containment requires
  a promoted artifact consumed by a new Run or generation, not an in-place flag
  change. This preserves ADR-0101 exclusive occupancy and its authority binding.
- Promotion cannot widen authority by an Agent's assertion. OD-012 owns which
  widening actions require an eligible person and which bounded transformations
  may run under prior machine grants
  ([#123](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/123)).
  Preserve ordinary authorized peer-agent delivery; copying or summarizing
  content never erases its provenance or creates authority.
- Dangerous actions still follow OD-032. Containment is not an approval and an
  approval does not lift containment.
- External connectors stay deferred under ADR-0074 and OD-034. Candidate inputs
  include Work from triggers, themselves still proposed
  in [#122](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/122),
  attachments, content fetched during a Run and peer-agent messages. When OD-034
  is lifted, unlinked external senders are denied or contained under this rule.
- Extension and MCP tool output is untrusted content; the OD-043 trust tiers
  decide which tools a contained Run may call
  ([#124](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/124)).

## Options

| Alternative | Confidence /10 | Complexity /10 | Reliability /10 | Production/integration TS LOC (P) | Test/fixture TS LOC (T) | Engineer-days |
|---|---|---|---|---|---|---|
| Containment per Run generation from origin and ingestion taint; intersection with grants; output quarantine; receiver policy in Agent Communication | 6 | 7 | 8 | 2,500–5,500 | 1,500–3,500 | 15–35 |
| Origin-only: a trust class set on Work at creation and inherited by descendants; no ingestion taint | 7 | 4 | 6 | 1,000–2,500 | 800–1,800 | 8–18 |
| Existing scoped grants, source provenance, context ranking and executable last-mile policy; add containment only for a demonstrated uncovered operation | 7 | 3 | 7 within the declared threat model | 300–1,000 | 400–1,000 | 4–9 |

P and T are separate incremental estimates. Days assume one experienced
engineer, existing qualified dependencies and focused review; confidence in
these estimates is low before a bounded spike. UI, deployment and unlisted
adapter/platform work remain excluded. These estimates authorize no work.

The ranges cover the trust classification, containment computation,
propagation and receiver checks over existing authorization, Work and delivery
ports. They exclude UI, tests, redaction of rendered output and AR capability
profiles. The open choices below make them uncertain. They are planning
judgments, not measured capacity or reliability. This document changes no code.

The origin-only option does not track later ingestion, such as an outside pull
request read by a person-started Run. Dynamic containment is justified only if
its scoped benefit exceeds its effect on authorized autonomous work. The third
option still enforces real permissions and last-mile policy, not model obedience.
No ranking rule alone proves resistance to prompt injection. The choice remains
open; do not mandate quarantine or human approval for every agent message.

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
9. A person authorizes a scoped change for one Work item. Any promotion uses
   the new Run or generation required above, retains provenance, and cannot
   exceed current grants; no in-place reduction of taint occurs.
10. Agents exchange ordinary authorized messages and review external material
    within a bounded policy without requesting a human approval for each item.
    Sensitive authority widening is still refused or follows its explicit policy.

## Resolution

Open. When resolved, set `status: resolved`, add `resolved_by: ADR-NNNN`, and
retain the deciding ADR in `related`.
