---
id: OD-043
type: open-decision
status: open
owner: architecture
summary: Decide extension catalog governance, isolation tiers, lifecycle transitions, hot update, rollback, and operator experience.
related:
  - ADR-0095
  - ADR-0096
  - architecture.extensions
  - architecture.security
  - domain.contexts.agent-context
  - domain.contexts.policy-risk
  - OD-012
  - OD-037
  - OD-042
---

# OD-043: Extension Lifecycle, Catalog, and Hot Update

## Decision required

What exact catalog, installation, activation, update, drain, rollback,
uninstallation, revocation, isolation, and recovery protocols should apply to
built-in, first-party private, community, and custom extensions?

## Accepted constraints

- OCI, ORAS, Cosign, immutable digests, and the shared extension foundation are
  fixed by ADR-0096.
- Artifact storage is separate from catalog and marketplace governance.
- The shared Foundation has already selected one PostgreSQL canonical store
  per writable catalog source and explicit deterministic authority routes in
  [EF ADR-0003](https://github.com/agent-teams-ai/extension-foundation/blob/main/docs/decisions/0003-postgresql-canonical-catalog-state-and-signed-snapshots.md)
  and [EF ADR-0004](https://github.com/agent-teams-ai/extension-foundation/blob/main/docs/decisions/0004-deterministic-catalog-federation-and-namespace-authority.md).
  This open decision still needs to select product adoption and placement; it does not introduce
  Git, a search index or an OCI registry as a co-equal catalog writer.
- A catalog listing, publisher identity, signature, entitlement, and manifest
  permission request do not grant product authority.
- Active generations are explicit. Update cannot silently replace in-flight
  ownership or leave two mutation authorities active.
- Install, update, disable, rollback, and uninstall require durable observable
  outcomes and must not rely on registration order.
- Uninstall does not implicitly erase user or bounded-context data.

## Questions that remain open

- the first product catalog placement and adoption profile: a writable service,
  qualified federation or a read-only local/signed-snapshot resolver, under the
  shared canonical-store and authority rules;
- trust roots, publisher onboarding, moderation, revocation, transparency, and
  compromised-key recovery;
- trusted in-process, sandboxed process, Web Worker, iframe, and remote-service
  isolation tiers;
- exact generation drain, state migration, cleanup, leak detection, rollback,
  and restart fallback behavior;
- offline installation, air-gapped Harbor, cache integrity, and registry outage
  behavior;
- CLI and UI workflows that hide raw OCI, ORAS, and Cosign mechanics;
- conformance requirements for publishing the first stable public SPI.

## Required product lifecycle target, 2026-11-27

The owner requires the complete journey: verify/install, activate and obtain a
useful authorized result, update while admitted old work remains coherent,
disable/remove, then restart and reconcile without resurrection or loss of
owner data. A qualified restart fallback retains its explicit scope; it does
not complete the required live old/new-generation journey.

The [Orchestrator handoff in PR #111](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/c01efb6813f0c048497caeefbb8235cead480cb2/docs/open-decisions/OD-043-extension-lifecycle-catalog-and-hot-update.md#first-orchestrator-adoption-journey)
reserves the read-only Agent Context inspection candidate and product-owned
integration cards. It remains a proposal at that source, not an
accepted public SPI or implemented contribution. Refresh the current handoff
before implementation. [EF #70](https://github.com/agent-teams-ai/extension-foundation/pull/70)
and [LMU delivery plan](https://github.com/agent-teams-ai/live-module-updates/blob/77a3ecc4ace12509961bd3ff43e80703b0303c40/docs/plans/first-operation-implementation-plan.md)
own their shared mechanisms and qualification; product adapters join the actual
verified artifact and operation through the feature-owned invocation port.

Apply the [consolidated research](https://github.com/agent-teams-ai/engineering-research/blob/e2a5f6c47e008f93094dc88ed39ea9618722f28d/docs/lessons/preimplementation-decisions.md)
within this decision's existing profile selection:

- Observe useful successor work through the actual product port while held old
  work remains coherent. Retain the original attempt/receipt across lost
  acknowledgement, restart and uncertain publication; reject stale effects at
  the real receiver and prevent a late disposer from removing successor resources.
- State owners record the compatibility horizon for retained readers/writers,
  pending effects, cleanup and replay. Returning to old code uses fresh authority
  against current state and grants; unknown effects remain reconciliation work.
- Select finite pin/drain, explicit safe-boundary handover, exclusive-resource
  transfer or a recyclable realm per capability. Streams and callbacks require
  their actual consumption/finalization lifetime. A separately owned executor
  handles self-update; the caller cannot wait for its own retirement.
  Bound cumulative evaluations and retained artifacts; logical
  retirement alone does not unload Node ESM.
- For selective replacement, LMU consumes GM's old/new graph and binding facts
  plus resource ownership and compatibility. Include all affected consumers
  outside the selected root; retain unchanged shared owners while retained
  consumers still need them, and preserve unaffected siblings.
- The chosen trust profile names actual containment and current capability
  enforcement. A signature, successful import or Worker is not hostile-code
  isolation. Preserve the existing independent-integration and public SPI gates.

Use existing GM Resources/Observation and the EF/LMU owner contracts. These
acceptance details introduce no second loader, scheduler, lifecycle engine or
automatic state migration; the unresolved protocol choices below remain open.

## Research and next qualification target

The [reviewed research reference](https://github.com/agent-teams-ai/extension-foundation/blob/10deea1a11748df1fcbfc2766033c462fce3acd0/docs/research/plugin-system-research-reference.md)
records mature plugin systems, production replacement, stateful updates and
OpenClaw at an exact source revision. Its
[hot-reload proposal](https://github.com/agent-teams-ai/extension-foundation/blob/10deea1a11748df1fcbfc2766033c462fce3acd0/docs/research/hot-reload-and-generation-replacement.md)
contains the failure matrix, independent critic corrections and alternatives
rated for confidence, reliability and complexity, with separate production and
test LOC estimates. The links pin the reviewed proposal from
[Extension Foundation PR #55](https://github.com/agent-teams-ai/extension-foundation/pull/55),
not an assumed publication on main. These estimates assume existing product
authority and durable-operation primitives; they are not a production
qualification claim.

The recommended first target is a trusted, overlap-safe request capability:
one closed group of modules behind one typed request port, immutable Get Modular
construction per generation, product-owned durable publication and admission,
bounded old-work drain, and explicit execution/cleanup evidence. The owning
product must still select the concrete capability, trust tier, deployment
boundary, state authority, budgets and approval record before implementing that
profile. This research recommendation is not an accepted first-capability choice;
headless portability does not establish isolation for untrusted code.

Keep the following choices separate:

- normal upgrade and emergency security revocation;
- overlap-safe preparation and exclusive-resource ownership transfer;
- selection of a new generation and migration of already accepted work/state;
- logical authority revocation, registered cleanup and observed physical exit;
- reverting new-work selection and reconciling an uncertain external effect.

The static GM/FMS choice is accepted under ADR-0113 and ADR-0117, with the
current Core/Assembly 0.5.0 baseline and local foundation gate. It does not
select a dynamic Host, release or adopt a private lifecycle-kernel candidate, or satisfy
[OD-041](OD-041-shared-extension-foundation-and-artifact-distribution.md).
The stricter product requirement for two independent integrations and its
distribution/trust/lifecycle evidence remains in force. Research cannot lower
that floor or publish the deferred public connector SPI.

## Skills and external MCP tool sets (2026-12-03)

Two kinds of agent-affecting material can enter a Run without being signed
OCI extension artifacts, so ADR-0096 alone does not govern them:

- **skills**: instruction bundles imported from a repository or registry and
  applied to agents. Agent Context already owns managed instruction modules
  with exact version and provenance;
- **external MCP tool sets**: the tools, descriptions and input schemas a
  third-party MCP server advertises. The server can change them at any time
  without a new artifact. Policy and Risk owns tool policy, Approval Management
  owns the approval lifecycle, and `ar` executes and enforces tools.

A comparable product shows both failure modes
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/b505eae/docs/competitors/multica-targeted-source-audit-2026-12-03.md#defects-and-risks)).
It imports skills from the default branch of third-party repositories, records
no commit or digest, and pulls the current head on refresh. An upstream
force-push or account takeover reaches every bound agent with no record of
what changed. Its plugin MCP integration, by contrast, approves tool sets by
name and schema digest and keeps changed tools inert until a human approves
again.

The decision must define, for both kinds:

- the pinned identity: source, exact commit or version, and content digest for
  a skill; server identity plus each tool's name and a digest over its
  description, schemas and other security-relevant advertised metadata for an
  MCP tool set;
- update: an explicit, reviewable change from one pinned identity to the next,
  showing the content diff or the tool-set delta; no silent refresh;
- who may approve adoption, authority expansion and routine updates under
  OD-012. Any human-only requirement remains proposed; existing automation
  grants do not allow an Agent to widen its own authority;
- runtime behavior when the live source no longer matches the approved pin:
  a changed or new MCP tool is not callable until approved; a skill keeps its
  pinned bytes;
- revocation and its effect on Runs that already composed the material;
- provenance retained with each Run's context manifest.

A catalog digest identifies approved metadata, not the live server's behavior.
An unchanged catalog does not prove unchanged implementation or safe effects.
Existing scoped grants and last-mile checks still apply at execution; define
what happens to an in-flight call when its catalog or authority changes.
Landing this proposal does not select a universal manual review requirement
for updates that stay within an already accepted bounded automation policy.

| Alternative | Confidence /10 | Complexity /10 | Reliability /10 | Production/integration TS LOC (P) | Test/fixture TS LOC (T) | Engineer-days |
|---|---|---|---|---|---|---|
| Pin skills by source, commit and digest as managed instruction modules; approve MCP tool sets by name and catalog digest; explicit diff-based updates; mismatch is inert until re-approval | 7 | 6 | 8 | 1,500–3,500 | 1,000–2,500 | 10–22 |
| Package skills and MCP configuration as signed OCI extensions under ADR-0096 and reuse the extension lifecycle | 6 | 7 | 8 | 1,000–3,000 beyond the extension lifecycle | 800–1,800 | 8–18 |
| Retain existing pinned managed instructions and defer third-party dynamic catalog admission | 8 | 2 | 8 for that limited scope | 300–800 | 200–600 | 3–6 |

P and T are separate incremental estimates. Days assume one experienced
engineer, existing qualified dependencies and focused review; confidence in
these estimates is low before a bounded spike. UI, deployment and unlisted
adapter/platform work remain excluded. These estimates authorize no work.

These planning judgments cover pinning, approval records, update and drift
detection over the existing Agent Context, Policy and Risk and Approval
Management ports, plus the `ar` enforcement hook. P excludes UI, catalog
service work and provider adapters; T separately estimates scoped tests.
These are not measured reliability. If dynamic third-party admission is selected,
signed packaging alone does not replace the pinning and drift checks in the
first alternative. The deferral option admits no new dynamic surface and does
not require implementing that first alternative.

Acceptance scenarios:

1. An upstream skill repository is force-pushed. Agents keep the approved
   bytes until the selected update policy authorizes the diff; the manifest names the exact
   commit and digest used.
2. An approved MCP server changes one tool's description under the same name.
   The next call to that tool is refused as unapproved; other tools still work.
3. An MCP server adds a tool. It is not callable until approved.
4. An agent tries to authorize new authority or bypass the selected skill or
   tool-set update policy. It is refused under OD-012. An already-authorized
   routine update may proceed within that policy without widening authority.
5. A skill is revoked while a Run that composed it is active. The outcome for
   that Run is defined and recorded, and new Runs cannot compose it.

### Install scope and activation consent

ADR-0095 and ADR-0096 make manifest permissions requests and pin immutable
digests, but two cases have no executable scenario yet. A comparable product,
Paperclip, installs an upgrade in place before checking for added capabilities,
and its next activation stores the new manifest without approval; it also
limits hosted installs to a bundled catalog rather than deciding who may
install code per tenant
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/1a42829/docs/competitors/paperclip-capability-audit-2026-12-03.md#implications-and-limits)).

1. An extension update requests more permissions than the consented version.
   It stays inactive, and no restart or re-activation adopts a manifest
   or digest without consent; the previous consented version keeps running or the
   extension is inactive, as decided.
2. In a multi-tenant deployment, a tenant administrator tries to activate
   extension code that runs in a host process shared with other tenants. It is
   refused unless its isolation tier is qualified for hostile code; who may
   install shared code is decided with OD-012.

## Resolution

Open. Implementation must not invent these semantics implicitly.
