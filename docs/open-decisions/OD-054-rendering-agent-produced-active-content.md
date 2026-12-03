---
id: OD-054
type: open-decision
status: open
owner: execution-observation
summary: "Decide how people view HTML, SVG, PDF and similar artifacts a Run produces: origin isolation, network, sibling files, viewer trust and provenance."
related:
  - ADR-0055
  - ADR-0085
  - ADR-0088
  - OD-042
---

# OD-054: Rendering Agent-Produced Active Content

## Decision required

[ADR-0085](../decisions/0085-protected-observation-payload-and-rebuildable-search.md)
treats all runtime text as untrusted and requires a strict Markdown profile
without raw HTML. Runs also produce files that people want to see rendered: an
HTML report, an SVG diagram, a PDF, notebook output, a generated web page in
the Execution Directory. No decision says how a client shows them.
[OD-042](OD-042-frontend-extension-contribution-model.md) lists artifact
previews only as an extension contribution.

Scenario: a Run below full authority, possibly after reading an outside pull
request, writes an HTML report. When a reviewer opens it in the Web client, its
script sends the report, or files next to it, to an outside host. With a weaker
isolation choice, it calls the Host API with the viewer's session.

Decide:

- which artifact types may be rendered at all, and which are shown only as
  source or downloaded;
- origin isolation: an opaque or dedicated origin with no access to the
  client's session, storage or Host API;
- network: closed by default, and whether any allowlist exists;
- sibling files: whether a rendered page may load files next to it, or only
  assets bundled into the artifact;
- viewer trust: whether rendering is automatic, needs a click, or is refused
  for viewers with lower trust than the producer (guests, external
  collaborators) or for artifacts from a contained Run (proposed OD-052);
- provenance shown with the rendered artifact: producing Run, Agent and source
  trust class;
- whether a server-side render or preview tool that fetches pages on a Run's
  behalf is part of this decision or of the Run's egress policy.

## Constraints

- Untrusted content never becomes a command without a typed authenticated
  boundary ([ADR-0055](../decisions/0055-security-boundaries-and-data-classification.md)).
  Rendering is display; it grants the artifact no authority.
- Client targets are explicit profiles
  ([ADR-0088](../decisions/0088-explicit-client-target-profiles.md)); each
  target states which rendering it supports and refuses the rest.
- Artifact bytes stay protected payloads with their classification and
  retention (ADR-0085); a renderer must not copy them into a less protected
  store.
- Extension-contributed previews follow OD-042 and the extension safety
  invariants of ADR-0095; this decision covers the product's own renderer and
  sets the floor an extension preview cannot lower.
- A rendered artifact cannot answer approvals, send messages or change Work.

## Options

| Alternative | Confidence /10 | Complexity /10 | Reliability /10 | Production/integration TS LOC (P) | Test/fixture TS LOC (T) | Engineer-days |
|---|---|---|---|---|---|---|
| Isolated renderer: dedicated opaque origin, network closed by default, bundled assets only, click-to-render for lower-trust viewers and contained Runs, provenance banner | 7 | 5 | 8 | 1,000–2,500 | 600–1,500 | 6–14 |
| Static conversion: render HTML and SVG server-side to an image or sanitized document; no script ever runs in a viewer | 6 | 4 | 8 | 800–2,000 | 500–1,200 | 5–12 |
| No rendering of active content: show source and offer download only | 8 | 1 | 7 | 0–200 | 0–150 | 1–2 |

P and T are separate incremental estimates. Days assume one experienced
engineer, existing qualified dependencies and focused review; confidence in
these estimates is low before a bounded spike. UI, deployment and unlisted
adapter/platform work remain excluded. These estimates authorize no work.

The ranges cover the renderer boundary, content-security policy, asset
resolution and viewer-trust checks over existing artifact and client ports.
They are planning judgments, not measured capacity or reliability. This
document changes no code.

Static conversion avoids script entirely but loses interactive reports and
needs its own headless renderer, which itself becomes a tool that may fetch on
a Run's behalf. The download-only option is safe but pushes risk to the
viewer's own browser without provenance.

A comparable client, T3 Code, serves agent HTML with a sandboxed opaque origin
but no network restriction, renders it inline without a click for the owner and
for guests, and lets workspace pages load sibling script and HTML files. Its
own app-extension surface is stricter and closes the network by default
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/b815a14/docs/competitors/t3code-capability-audit-2026-12-03.md#defects-and-risks)).

## Acceptance criteria

The decision passes when each scenario has an exact expected result:

1. A Run's HTML report contains a script that posts its contents to an outside
   host. When a reviewer opens it, no request leaves the viewer, and the
   attempt is visible as blocked or the script never runs.
2. The report references `../secrets.env` and a sibling `app.js`. Neither is
   served unless it was bundled into the artifact.
3. The rendered page tries to read the client's session or call the Host API:
   it has no access.
4. A guest or external collaborator opens an artifact from a contained Run:
   the selected rule applies (refused, source only, or click-to-render with a
   provenance banner); it never renders automatically.
5. An SVG with embedded script is shown without executing the script.
6. A client target that cannot meet the selected isolation refuses to render
   and offers the source or a download.

## Resolution

Open. When resolved, set `status: resolved`, add `resolved_by: ADR-NNNN`, and
retain the deciding ADR in `related`.
