---
id: OD-054
type: open-decision
status: open
owner: execution-observation
summary: "Decide how client profiles view produced artifacts with authorized access, scoped active content and retained provenance."
related:
  - ADR-0055
  - ADR-0085
  - ADR-0088
  - ADR-0095
  - OD-042
  - OD-052
---

# OD-054: Rendering Agent-Produced Active Content

## Decision required

[ADR-0085](../decisions/0085-protected-observation-payload-and-rebuildable-search.md)
treats runtime text as untrusted and requires strict Markdown without raw HTML.
Runs also produce HTML, SVG, PDF, notebook output and other artifacts people
want to view. Qualify which additional viewing guarantees are needed beyond
existing client and artifact boundaries.
[OD-042](OD-042-frontend-extension-contribution-model.md) already considers
extension-contributed previews; this record selects no universal renderer.

Scenario: active content in a produced report attempts network access or use
of the reviewer's session. Display occurs under a different audience and
authority boundary from the producing Run. A click or a producer trust label
alone does not qualify that boundary.

Decide:

- which formats each client target can show through an existing inert
  representation, qualified active rendering, source display or download;
- for any active profile, origin, session/storage access, egress and asset
  grants, with refusal when the required boundary is unsupported;
- current viewer authorization and artifact classification, separately from
  source trust and any selected containment policy. Guest identity or a click
  alone neither grants disclosure nor proves isolation;
- whether a selected profile permits automatic display or requires explicit
  interaction, without imposing a human approval on every permitted artifact;
- provenance retained with the artifact and its derived representations;
- how existing capability boundaries constrain any converter or host tool.
  Tools acting for a Run retain its applicable grants and selected egress
  restrictions under OD-052; reviewer-requested rendering uses its own
  authorized scope and does not inherit new authority from the producer.

## Constraints

- Untrusted content cannot become a command without a typed authenticated
  boundary ([ADR-0055](../decisions/0055-security-boundaries-and-data-classification.md)).
  Rendering grants the artifact no product authority.
- Client targets are explicit profiles
  ([ADR-0088](../decisions/0088-explicit-client-target-profiles.md)). This
  decision requires each target to qualify its supported formats and refuse
  unsupported guarantees; ADR-0088 does not state that rule.
- Artifact bytes and derived output keep current source access,
  classification and retention. ADR-0085 governs protected observation
  payloads, and its strict Markdown rule covers runtime text; whether produced
  artifacts are ADR-0085 payloads or need their own classification owner
  remains open here. Bundling assets or converting a format does not
  declassify them.
- Extension previews retain OD-042 and ADR-0095 constraints. Reuse those
  boundaries where sufficient; this record creates no second grant owner.
- Artifact content cannot itself answer approvals, send messages or change
  Work. Any trusted surrounding UI action uses the ordinary product boundary.

## Options

| Alternative | Confidence /10 | Complexity /10 | Reliability /10 | Production/integration TS LOC (P) | Test/fixture TS LOC (T) | Engineer-days |
|---|---|---|---|---|---|---|
| Qualified active rendering per format and client target, with isolated authority, bounded egress/assets and an explicit audience policy | 7 | 5 | 8 for qualified profiles | 1,000–2,500 | 600–1,500 | 6–14 |
| Existing inert representation or bounded conversion where needed; separately qualify converter effects and output format | 7 | 4 | 8 for declared formats | 800–2,000 | 500–1,200 | 5–12 |
| Defer active rendering; retain authorized source display or download with format and provenance information | 8 | 1 | 8 for the declared display scope | 0–200 | 0–150 | 1–2 |

P and T are separate incremental estimates. Days assume one experienced
engineer, existing qualified dependencies and focused review; confidence in
these estimates is low before a bounded spike. UI, deployment and unlisted
adapter/platform work remain excluded. These estimates authorize no work.

The ranges cover selected rendering boundaries and asset/access checks over
existing artifact and client ports. They are planning judgments, not measured
capacity or reliability. This document changes no code.

An inert viewer representation can avoid executing artifact code in the
viewer, but conversion may execute code or fetch resources in its own host.
Qualify that boundary rather than assuming conversion is harmless or requiring
a new server renderer for every format. Source/download-only avoids in-product
active rendering; it does not certify later execution in an external viewer,
and provenance can still be retained.

A pinned source audit describes T3 Code's agent-HTML path using an opaque
sandboxed origin with broader network and sibling-file access than its
extension surface. This is source-read evidence for the cited HTML paths, not
an executed result or one policy to copy onto every SVG, PDF or viewer
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/de54a549d9ed585259db26607e0e834daa73ce97/docs/competitors/t3code-capability-audit-2026-12-03.md#defects-and-risks)).

## Acceptance criteria

These scenarios qualify only the selected format, audience and client profile;
they do not select active rendering over the smaller alternatives.

1. Active content attempts egress outside the selected allowed scope: the
   request is blocked or the content remains inert. Any permitted network
   access stays within explicit grants; a click alone cannot expand them.
2. An artifact references a file outside its declared asset set and a bundled
   asset. Only authorized assets are served; bundling cannot authorize secrets
   or content the viewer cannot otherwise receive.
3. Active content tries to read the client's session or call the Host API:
   the selected boundary prevents access and grants no product authority.
4. A guest or collaborator opens an artifact from a contained Run: current
   disclosure rights and the selected audience/source policy apply. Automatic
   inert display may be permitted; interaction is not a substitute for safety.
5. Selected inert SVG/PDF representations execute no active content. Any
   active profile is qualified for its own format; HTML evidence alone does
   not qualify another viewer or converter.
6. An unsupported required boundary refuses rendering. Source or download is
   offered only where its own disclosure policy permits.

## Opening rendered output outside its frame (2026-12-04)

An isolated inline preview does not qualify a different active-opening path.
For each supported format and client target, a new tab/window or other active
view must preserve the selected audience, origin/session and capability
boundary, or refuse that rendering. A response policy, isolated serving origin
or qualified existing viewer may supply it; one embedding frame alone is not
evidence for a separate navigation route.

Inert/source display and authorized downloads retain their declared disclosure
policy. A download does not promise isolation after execution in an external
application, and this proposal does not mandate universal sandbox headers for
every file or a new renderer. Acceptance should exercise the actual selected
opening paths and an unsupported-path refusal.

The OpenHands source read motivates checking alternate views; it does not
establish executed session access or one response policy suitable for every
format
([H-7 source audit](https://github.com/agent-teams-ai/engineering-research/blob/c9db68c774ed54763c0aea1d5933996ee4ffee65/docs/competitors/openhands-capability-audit-2026-12-03.md#openhands-h-7)).

## Resolution

Open. When resolved, set `status: resolved`, add `resolved_by: ADR-NNNN`, and
retain the deciding ADR in `related`.
