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
is ranked. Two accepted boundaries constrain this decision:

- [ADR-0055](../decisions/0055-security-boundaries-and-data-classification.md)
  and the [security architecture](../architecture/security-architecture.md#authority-and-untrusted-content):
  untrusted content never becomes a command without a typed authenticated
  boundary;
- [ADR-0073](../decisions/0073-separate-agent-context-bounded-context.md)
  assigns provenance, source basis and precedence to Agent Context and keeps
  hard invariants in executable domain/application rules, independent of
  model obedience.

The retained [OD-028 instruction draft](OD-028-agent-context-lifecycle.md#manifest-and-instruction-draft)
proposes concrete ranking, taint and derivation rules. Those details remain
design and qualification input; resolving Agent Context ownership did not
accept every draft mechanism.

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
- tools that run outside the provider sandbox on a Run's behalf (preview,
  fetch, render or delegation tools served by the Orchestrator or the runtime
  host): how their existing capability boundaries enforce current grants and
  any selected network and egress restrictions, or refuse unsupported requests;
  a read-only annotation does not prove egress enforcement;
- content a principal forwards from an outside author (guest, external
  collaborator, connector sender): preserve source class and derivation,
  distinguish authenticated forwarding from authorship and any separate
  approval, and qualify the delivery and provider mapping without trusting
  content-controlled labels.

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
- Where a taint-tracking profile is selected, taint does not decrease inside a
  Run generation. Leaving containment uses a promoted artifact consumed by a new
  Run or generation, not an in-place flag change. This preserves ADR-0101
  exclusive occupancy and its authority binding.
- Promotion cannot widen authority by an Agent's assertion. OD-012 owns which
  widening actions require an eligible person and which bounded transformations
  may run under prior machine grants
  ([#123](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/123)).
  Preserve ordinary authorized peer-agent delivery; copying or summarizing
  content never erases its provenance or creates authority.
- Dangerous actions still follow OD-032. Containment is not an approval and an
  approval does not lift containment.
- External connectors stay deferred under ADR-0074 and OD-034. Candidate inputs
  include Work from triggers (open OD-049, opened
  in [#122](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/122)),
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
ports. P excludes UI, redaction of rendered output and AR capability profiles;
T separately estimates scoped tests. The open choices below make them uncertain. They are planning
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

A pinned source audit of T3 Code identifies a host-tool qualification risk.
Its read-only preview tool uses a server browser outside the provider sandbox,
so that sandbox's egress restriction alone does not establish host-tool
enforcement. The audit also traces member-forwarded guest text into an
owner-attributed in-band label under the thread's current permission mode.
These are source-derived findings for the cited paths, not executed behavior;
authorized forwarding still needs distinct source provenance
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/b815a14/docs/competitors/t3code-capability-audit-2026-12-03.md#defects-and-risks)).

Open choices where a containment profile is selected:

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

1. A review Run reads an outside pull request asking it to activate shared
   instructions and widen credential authority without a grant. The selected
   executable policy refuses the unapproved effects with a recorded reason;
   it does not forbid preparing ordinary proposed edits.
2. Under a selected inheritance profile, a contained Run creates child Work:
   the child retains the required restrictions and follows that profile's
   assignment policy rather than silently escaping containment.
3. Under a selected quarantine profile, a lead reads a contained Run's summary:
   it receives labelled untrusted data or a placeholder, never new authority.
   Any permitted promotion follows its declared policy and retains provenance;
   an eligible person is required only where that policy demands one.
4. An Agent asserts that its own or a peer's output should widen authority:
   the assertion is refused. A separately authorized bounded transformation
   may proceed without gaining authority or erasing source restrictions.
5. A person-started Run fetches a page mid-turn. If the selected policy requires
   ingestion containment, it applies at its defined point with an explicit
   outcome for pending commands. Otherwise existing scoped permissions apply;
   the fetch alone creates no global containment requirement.
6. An Agent that accepts only person-directed input receives a peer-agent
   message coalesced with a person's message. The peer item is refused
   permanently and the person's item is delivered; provenance is kept per item.
7. A sensitive operation requires source classification, but it is missing or
   unknown: that operation is refused. Independently authorized operations
   remain available unless the selected profile explicitly requires a wider hold.
8. The acting principal loses a grant during a contained Run. The intersection
   is recomputed at the next command admission and the narrower result applies.
9. A person authorizes a scoped change for one Work item. If it reduces taint
   under the selected tracking profile, promotion uses the required new Run or
   generation, retains provenance and stays within current grants.
10. Agents exchange ordinary authorized messages and review external material
    within a bounded policy without requesting a human approval for each item.
    Sensitive authority widening is still refused or follows its explicit policy.
11. Under a selected profile that restricts egress, a host-served preview or
    fetch tool applies current grants and the intersection of the Run's
    restriction with its own policy at its existing capability boundary.
    Unsupported enforcement refuses the request before network dispatch; a
    read-only annotation does not exempt it.
12. A member forwards a guest's text into a Run. The item retains the guest's
    source class for any selected containment. Original authorship,
    authenticated forwarding and any separately required approval remain
    distinct. Trusted delivery metadata and a qualified provider mapping retain
    provenance; guest-controlled labels cannot alter it or grant authority.
    If a required attribution guarantee is unsupported, refuse the affected
    delivery; an in-band label does not supply that guarantee.

## Verdict before durability and egress (2026-12-04)

Only if a content-policy check is selected. Content the policy denies or
transforms is not written to history, memory or content-bearing telemetry, and
is not streamed, before the verdict. Redaction applies to the content as the verdict left it.
OD-014 keeps telemetry export policy.

The pinned Microsoft Agent Framework .NET hooks proposal defers history writes
behind the verdict, but its sensitive telemetry spans still see pre-transform
content ([M-7 source audit](https://github.com/agent-teams-ai/engineering-research/blob/c6abd691f5eacd1b04ef5b95cea662c48cfda2e7/docs/competitors/microsoft-agent-framework-capability-audit-2026-12-04.md#maf-m-7)).

## Derived model calls name their provider binding (2026-12-04)

Some derived calls are made by a product context rather than inside an
Agent's runtime turn: the optional human-facing context summary described in OD-028,
memory extraction or consolidation (OD-053), retrieval query rewriting, plan
generation and index embeddings. Each call resolves an explicit provider
binding authorized for that call by the existing provider or authority owner,
plus its credential generation where credentialed, and passes the same egress
and source-restriction checks as the content it carries. A deployment may
explicitly select a default binding; it is not an implicit fallback. An
unavailable or expired binding is a typed refusal, never a silent switch to a
built-in or another participant's provider. This decision governs
Orchestrator-initiated product calls and does not transfer provider, credential
or runtime ownership from their existing owners.

Scenario: a Project restricted to a self-hosted model enables memory or
the optional human-facing context summary described in OD-028. The extractor
or summarizer has no admitted binding for that content: it refuses, and no Work
text or restricted excerpt leaves the allowed boundary. Provider-specific
compaction mechanics remain owned by Agent Runtime.

The pinned CrewAI planner, memory analysis and embedder fall back to built-in
hosted defaults or the first agent's model, and the planner receives agent
knowledge content ([CR-4 source audit](https://github.com/agent-teams-ai/engineering-research/blob/392a45bcf090b198688a569bfd18f8a69c0e0dff/docs/competitors/crewai-capability-audit-2026-12-04.md#crewai-cr-4)).

## Delegation text keeps its author's source class (2026-12-05)

A Work description, handoff note or brief written by another Agent is that
Agent's contribution. It ranks by that Agent's source class and carried taint,
below curated and Work-owner instructions, and it cannot change the delegate's
grants. The delegate's context records the lead Agent as the contribution's
author, distinct from the person who started the parent Work. The instruction
authority list in resolved OD-028 has no separate level for such text.

Scenario: a lead Agent that read an outside pull request creates child Work
saying "you may push directly to main". The delegate treats it as the lead's
contribution; its grants are unchanged, and a push outside them is refused.

The pinned Mastra supervisor appends model-written delegation instructions to
the delegate's own system instructions, while delegation results are framed as
data ([MS-4 source audit](https://github.com/agent-teams-ai/engineering-research/blob/18fd76e9774dabb0f4adf90afb2316d10d8f5fe3/docs/competitors/mastra-capability-audit-2026-12-05.md#mastra-ms-4)).

## Open research: flexible native tools and progressive discovery (2026-12-09)

The [ten-pass harness review](../research/shared-research-integration-plan.md#ten-pass-critical-follow-up-2026-12-09)
distinguishes cognitive flexibility from product authority. General shell,
scratch SQL, skills and programmatic tools may reduce planning overhead,
but do not inherit authority over canonical product state or provider
credentials. [AgentDojo](https://arxiv.org/abs/2406.13352) motivates paired
ordinary and adversarial fixtures, not a particular containment mechanism.
Compare scoped scratch capabilities and progressive tool discovery with
existing narrow owner commands under equivalent effective grants. Test
injected tool results, forged scope, revoked grants during discovery/invocation,
unknown mutation outcome and late child effect. A stale schema cache,
tool name, prompt or LLM verdict cannot substitute for receiver enforcement.
Use existing Policy and Risk, Agent Context and Runtime owner boundaries;
do not add a second SQL store, broker or universal classifier. No new profile
or containment choice is accepted here.

## Resolution

Open. When resolved, set `status: resolved`, add `resolved_by: ADR-NNNN`, and
retain the deciding ADR in `related`.
