---
id: ADR-0121
type: adr
status: accepted
owner: architecture
summary: Select bounded manifest disclosure, one active server Host and human activation while retaining implementation qualification gates.
approved_by: product-owner
accepted_at: 2026-12-05
related:
  - ADR-0095
  - ADR-0096
  - ADR-0103
  - ADR-0113
  - ADR-0114
  - ADR-0115
  - OD-012
  - OD-041
  - OD-042
  - OD-043
  - architecture.extensions
  - architecture.implementation-readiness-gates
  - domain.contexts.agent-context
---

# ADR-0121: First Server Manifest Summary Profile

## Context

The product owner explicitly selected all three choices in the
[first server proposal](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/2261c5cee06f35ad9a6ae2ecfd684cacdcae5987/docs/open-decisions/OD-043-extension-lifecycle-catalog-and-hot-update.md#proposed-production-admission-for-the-first-server-journey)
on 2026-12-05, using the owner's Europe/Kiev calendar. This record accepts those
bounded disclosure, lifecycle and activation policies. It does not accept every
implementation proposal in that packet or resolve the broader OD-043.

**The selected profile is accepted; dependent production implementation and
qualification remain gated.** No accepted ADR is superseded. In particular,
[ADR-0103](0103-first-sandbox-runtime-migration-slice-admission.md) retains its
named sandbox scope; the summary and installation owner do not inherit its
implementation admission.

## Decision

### Six-field read-only manifest summary

The first contribution summarizes an authorized canonical sandbox manifest
through Agent Context. Its reduced input contains only `name`, `workspace`,
`agentProfileVersion`, `runPolicySnapshot`, optional `roleKey`, and `createdAt`.
It does not receive instruction or Work content references, resolved source
content, credentials or provider bindings. The source manifest remains unchanged.

The input limit is 4,096 UTF-8 bytes and the plain-text output limit is 2,048
UTF-8 bytes. Preserve the selected input values; an oversize or malformed value
refuses rather than silently truncating or repairing it. Output is plain text,
without active-content interpretation. These bounds select the private
contribution envelope, not a new public wire protocol or summary persistence
schema.

Use the existing `context.read` authority on the canonical resource. The
receiving feature must check current authority before disclosure, using the
captured original request and trusted scope. An initially authorized read or a
cached decision does not authorize later disclosure after revocation. The
existing private TEST fixture supplies only its scoped contract evidence.

### One active authoritative Linux x64 Host

The first server profile has one authoritative active Control Host on one
Linux x64 host, with PostgreSQL reconciliation. It has no overlapping
replacement Hosts or automatic failover. Qualify actual native exclusion and
owner fencing; a configured replica count is not that evidence.

Durable installation, head and original-attempt receipts retain their actual
owner. A RAM serving projection cannot become another publication authority.
Uncertain publication or readback keeps new admission closed until original
receipt and current owner/head/enablement reconciliation agree. Restart begins
closed. Existing admitted work keeps its original custody and liveness rules;
a current head change alone does not revoke a still-authorized original A
request, let A answer B's request or replace B's registration.

This profile reuses existing EF/GM/LMU mechanisms. It does not accept the TEST
reference's SQL schema, transport or package pins as Orchestrator production
contracts. The private paths, table shapes and detailed transactions retained
in OD-043 remain implementation proposals to resolve within this profile.

### Human confirmation for activation and executable changes

Require human action-bound confirmation for initial activation, every new
executable version and any widening of the requested effects. Bind the
confirmation to the actual reviewed action, candidate, Target and scope.
Changing those facts cannot reuse the earlier confirmation.

Current authority is required at each protected action, including invocation
and final disclosure. Human confirmation is not a reusable allow, a grant
writer or proof that previously authorized access is still current. Existing
configured authority, Access Control and Identity ownership remain unchanged.

This policy does not qualify the presence mechanism or select another IAM
stack. Identity D3 alone does not prove human performance of a particular
governance action. The owning adapter must supply that evidence. Proof/read-age,
final-observation-to-disclosure and clock-skew bounds remain qualification
parameters before exposure; no numeric freshness default is accepted here.

### Implementation and qualification still required

Continue the remaining work through the existing owners:

| Owner and boundary | Required next evidence |
| --- | --- |
| Agent Context and the OD-012 authority adapter | Exact private summary contract, trusted invocation/Target binding, current principal/resource/scope checks, qualified action-bound confirmation and fail-closed disclosure/freshness behavior |
| Architecture/composition, O3/O4 | Reconcile the proposed private technical feature with thin-app FMS; specify and qualify actual schema, original-attempt payload/receipt relation, PostgreSQL CAS/owner fence, native exclusion and closed-admission restart/reconciliation |
| Common foundation and selected execution profile | Accepted compatible installed cohort, real nested source enforcement and all applicable composition, lifetime, facade, artifact and target qualification |
| Owning Host and role composition | Existing first-materialization placement, actual process/transport boundary and rejecting source checks, with useful A/B, held-work, lost-response, disable/remove and restart witnesses |

The [readiness gates](../architecture/implementation-readiness-gates.md),
[OD-043 implementation proposals](../open-decisions/OD-043-extension-lifecycle-catalog-and-hot-update.md#first-server-profile-selection-and-proposed-implementation)
and applicable [OD-041 production exits](../open-decisions/OD-041-shared-extension-foundation-and-artifact-distribution.md)
remain authoritative. The three choices above no longer await a product vote.
Their implementation details still need coherent owning contracts and evidence;
routine work within this selected scope does not reopen these choices.

## Consequences

- The first useful read and its lifecycle have a concrete bounded target, while
  the broader OD-043 remains open.
- Existing package reservations and materialization policies remain unchanged;
  this decision adds no runtime package, dependency, schema or public export.
- Product E2E, real authority and release qualification remain separate from
  the existing contract fixture and upstream TEST evidence.
- [ADR-0115](0115-canonical-fully-local-v1-adoption.md)'s Fully Local V1 obligation,
  other native targets and OD-042's frontend/public contribution decisions remain
  with their existing owners and gates.

## Rejected alternatives

Not selected for this first profile:

- Three-field disclosure alone: it omits the selected profile/policy explanation.
- Active-active or automatic failover first: it requires a different qualified
  routing, exclusion and publication boundary.
- Automatic machine updates inside an earlier human envelope: each new
  executable version instead requires the selected human action-bound
  confirmation, even when requested effects do not widen.

These exclusions do not prohibit later separately accepted profiles.
