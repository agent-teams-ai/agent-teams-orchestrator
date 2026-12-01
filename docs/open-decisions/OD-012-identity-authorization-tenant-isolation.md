---
id: OD-012
type: open-decision
status: open
owner: architecture/security
summary: Define principal, authorization, service identity, and hosted tenant-isolation semantics.
related:
  - ADR-0117
  - architecture.context-map
  - domain.contexts.access-control
  - domain.contexts.orchestration-scope
  - ADR-0021
  - ADR-0079
  - ADR-0080
  - OD-031
  - OD-032
  - research.identity-provider-comparison-2026-10-21
  - research.iam-critical-decisions-review-2026-10-23
---

# OD-012: Identity, Authorization, and Tenant Isolation

## Decision required

Define principal types, tenant/project membership, service identities,
authorization checks, API authentication, secret references, and hosted isolation.

## Constraints

A configured product authority provider owns external principal, membership,
grant, and external Tenant or Project lifecycle facts. Orchestration Scope owns
stable provider-neutral Orchestrator scope identity, binding, admission, and
disposition coordination. Every application feature owns the authorization port
and business invariants it consumes; ACLs translate provider decisions without
becoming durable authorities. This decision selects the managed and standalone
provider topology and which operations require authoritative synchronous
decisions or bounded local projections, including revocation and fail-closed
behavior.

ADR-0021 fixes the client boundary:

- clients and tenant/project subclients are immutable;
- an asynchronous credential provider owns token refresh and secure persistence;
- actor, subject, client, tenant, and delegation facts come from verified auth
  context, never business payloads;
- SDK and domain/application code never store raw credentials;
- audience, resource, scope, tenant, and delegation participate in credential
  cache isolation.

This decision still selects concrete identity providers, grant flows, token
validation, revocation propagation, service identities, and authorization
consistency.

The selected private RPC profile also needs authorized workload enrollment.
Self-hosted Sentry's default insecure validator is not evidence that a caller
is entitled to a service identity. Qualification under the
[private RPC trust profile](../architecture/security-architecture.md#private-rpc-trust)
binds workload identity, protected application/sidecar hops, credential
rotation, and negative bypass fixtures. This service enrollment is separate
from product membership and OD-038 device enrollment; selecting Dapr does not
resolve any of those authority decisions.

OD-031 separately owns semantic claim admission and conflict resolution. The
configured authority provider determines whether a principal may attempt an
operation; it does not
decide whether a Jira observation, agent statement, comment, or model summary is
the accepted business fact. OD-032 separately owns the final pre-side-effect
enforcement chain. Neither concern may be absorbed into one authorization
god-service.

An isolated real-Connect security spike passed 43/43 assertions in three runs. It
proved exact-scope credential cache keys, 100-way single-flight refresh,
compare-and-invalidate after concurrent authentication failure, one bounded forced
refresh, durable stream reconnect, per-boot local credential rotation, and
transactional cursor signing-key rotation. It also exposed a required
minimum-usable-lifetime guard and same-checkpoint auth-churn circuit breaker.

KMS/keychain custody, multi-replica revocation, browser cookie/CSRF behavior, and
distributed clock skew remain open.

A PostgreSQL tenant-isolation spike passed 40/40 checks against PostgreSQL 18.4
and `node-postgres` 8.22.0. It proved that session-level tenant `SET` leaks across
pooled borrowers, while transaction-local binding clears on commit and rollback.
It also proved that table owners bypass ordinary RLS, `FORCE ROW LEVEL SECURITY`
constrains non-bypass owners, and `BYPASSRLS` remains globally privileged.

The accepted persistence constraint is therefore application-enforced tenant
predicates plus hosted PostgreSQL RLS as defense in depth. Runtime, migration, and
elevated maintenance use separate pools and credentials. This evidence does not
select identity providers, grant flows, token validation, or revocation policy,
so this decision remains open.

The retained `PostgreSQL tenant isolation` fingerprint is in the
[foundation evidence manifest](../research/foundation-spike-evidence-manifest-2026-07-26.md).

## Provider direction and qualification

The owner's provisional direction is **Keycloak plus OpenFGA**, with ZITADEL plus
OpenFGA retained as the strongest alternative. The dated findings, complete
primary references, comparison scores, and bounded estimates are preserved in
the [provider research report](../research/identity-provider-comparison-2026-10-21.md).
This is not an accepted provider ADR or an implemented integration. OD-012
remains open until the selected slice, identity lifecycle, administrative
boundary, and failure behavior are qualified.

The confirmed baseline permits one human to hold independent memberships in
customers A and B; ending A must preserve B and stable identity. Organization-
specific mandatory SSO and SCIM are separate enterprise growth qualifications.
Neither IAM membership nor an OpenFGA tuple replaces product-owned permission,
Team, Work, Task, grant, or lifecycle policy. The same reusable provider mechanism
must support independent standalone and managed compositions through narrow
consumer-owned ports; standalone operation must not depend on commercial
Platform. Get Modular composition remains owned by ADR-0117, and service topology
remains outside this provider decision.

### Owner-selected directions — 2026-11-26

The owner endorsed the recommended answers in the [18-question follow-up](https://github.com/agent-teams-ai/engineering-research/blob/578b166650b916efa51f011598a42fabadaeff2f/evidence/imports/iam/iam-open-decisions-review-2026-10-28.md)
and requested preservation of the alternatives. The table records the selected
directions with their original first-scope and future-growth conditions; the
archive preserves all options, /10 scores, estimates and historical status.
These selections are product planning input, not an implementation instruction,
provider qualification or retroactive acceptance of every research statement.
OD-012 remains open for its exact contracts and evidence. A subsequent owning
ADR records the selected boundary before dependent production implementation;
it must not silently reopen these choices or rewrite accepted ADR history.

| Question | Selected direction | Remaining owner/evidence boundary |
| --- | --- | --- |
| 01 | Configured product authority stores memberships and rich grants in its PostgreSQL; Keycloak authenticates; OpenFGA projects needed relations. | One writer per fact; no shared business DB or second ACL grant ledger. |
| 02 | Independent common account first; scoped corporate authentication/recovery is the enterprise target. | A-controlled login/recovery must not open B. Identity D3-A now selects progressive independent proof; exact protected-surface parameters and mechanism qualification remain open. |
| 03 | One owner for personal Fully Local, with protected Desktop/CLI enrollment; server self-hosted profile for collaboration. | Stable principal, first-owner claim, rotation and lost-key recovery still need qualification; no allow-all/cloud prerequisite. |
| 04 | Versioned fixed roles and bounded explicit permissions/grantable sets first. | Exact capability catalog and later custom-role need remain product-owned. |
| 05 | Separate Agent-version edit, activation and authority binding. | Agent and Access owners qualify every authority-changing configuration path. |
| 06 | Finite human delegation; administrator-issued organization autonomy first. | Bounded templates are a later growth option, not transitive delegation or automatic renewal. |
| 07 | Authoritative sensitive checks, declared bounded freshness for eligible reads, fail-closed uncertainty. | No numerical SLO or the Identity plan's candidate 60 seconds accepted here. |
| 08 | Atomic single-use approval/budget consumption at the owning operation. | OpenFGA eligibility is not reservation; unknown external outcomes retain reconciliation. |
| 09 | Close affected disclosure and rebuild authorized context after access narrows; isolated sensitive contexts. | Context owner handles lineage; no claim to erase already disclosed knowledge. |
| 10 | Exact-action approvals and execution recheck, starting with one dangerous effect. | OD-032 retains detailed approver, expiry and execution policy; no universal approval engine. |
| 11 | Redacted diagnostics and reducing emergency authority by default. | Temporary customer-authorized support access is future need; recovery remains separately owned. |
| 12 | Product-owned BFF, server-held tokens, protected cookies and exact Target binding. | Browser/CSRF, two-replica refresh and session-scope contracts remain evidence gates. |
| 13 | Verified workload identity plus audience-bound product context at actual service boundaries. | Preserve Dapr trust/enrollment requirements and feature authorization; mTLS alone is insufficient. |
| 14 | Distinct personal/organization connections and separate connect/configure/use rights; one provider first. | OD-034 owns connection and secret custody; no implicit secret disclosure. |
| 15 | Shared FGA store for the first measured authority/environment envelope, with explicit scope and limits. | A narrow routing boundary permits later measured separation; no speculative fleet manager. |
| 16 | Restore with admission closed, reconcile continuity and projections before reopening. | Unprovable continuity needs explicit recovery/new Target; local full rollback cannot be detected from rolled-back evidence alone. |
| 17 | Offboard-to-rehire starts a new membership period with baseline roles only; sensitive grants need fresh decisions. | Access and Authority owns policy; provisioning applies it. Principal lifecycle remains with Identity. Temporary suspension differs. |
| 18 | Bounded personal queue with current authorization before disclosure/counts/pagination and Task deduplication. | Work/query owner qualifies search/cursor semantics; no authorization filter after disclosure. |

The [expanded Identity plan](https://github.com/agent-teams-ai/identity/blob/deb399260bea43e8486e2b6c2c35efeb659e572e/docs/plans/identity-service-implementation-plan.md) is compatible with these directions:
central AccountId, authentication bindings and global lifecycle remain separate
from product principals, memberships, grants, Task/Run authority and SCM secrets.
The service is not an unconditional dependency of Standalone or Fully Local.
Managed Platform and standalone authority may use the same narrow mechanisms
under independently configured trust; neither imports the other's domain/DB.

Before a future Identity integration is admitted, the product owner maps global
logout, account suspend/close and consumer detach separately from local principal
disable, membership end, exact grant/delegation revoke, API-key compromise and
Run sponsorship. Preserve ADR-0079: subject-bound authority and tenant-autonomous
authority have different causes of suspension, and AR owns actual containment.
An account-status lease is not proof of a current resource grant or a stopped
runtime effect.

Identity D3-A now records the owner's selection of progressive independent
proof before protected organizational access, while preserving ordinary
GitHub/GitLab login. Actual session-bound assurance, independent recovery and
the protected resource/action map still need implementation and qualification;
a public provider hostname or mutable factor-enrolled flag is insufficient.
D8 separately retains the finite scope/bound of native per-session logout with
lost delivery. D3 selection neither resolves D8 nor accepts a numerical SLO.

### Remaining IAM decisions and evidence

The [critical-decisions review dated 2026-10-23](../research/iam-critical-decisions-review-2026-10-23.md)
extends the provider comparison with the following unresolved contracts and
qualification questions. Its dated scores, estimates and unselected alternatives
remain research. The owner-selected direction table above records the later
endorsement; it does not accept an implementation or qualify the preferred stack.

- Shared-account login, account linking, factors, and recovery need an explicit
  trust boundary. Removing membership in A does not prove isolation from A's
  corporate IdP or mailbox when the same person retains access in B.
- Customer administration and SCIM need relationship-scoped lifecycle rules,
  including global credential and recovery writes, delayed reactivation, and
  the continuity of grants after a person is enabled again.
- Fully Local needs a selected authority scope, protected enrollment, stable
  principal custody, rotating boot credentials, and lost-key recovery. The
  personal single-owner direction is now selected above; its precise protocol
  and qualification remain open.
- Browser session custody and native authorization-code flows using Proof Key
  for Code Exchange need exact Target binding, refresh concurrency, logout, and
  stream-reconnect contracts.
- Trusted workload, actor, subject, Agent, Run, and client bindings remain
  distinct. Permission to act does not by itself authorize issuing or renewing
  delegation, or replacing it with an autonomous organization grant.
- Graph qualification must cover source changes not yet projected, stale
  writers, revoke and replacement races, model activation, and restore. OpenFGA
  cache bypass alone cannot prove that a source revocation reached the graph.
  SpiceDB is a bounded consistency comparator, not a selected replacement.
- Protected personal queues, search, exports, and realtime require current
  disclosure rules for counts, ranking, pagination, and cursors as well as rows.
  Policy rollout, audit, and recovery retain their owning consistency evidence.

The report's qualification sequence refines the experiment below. External
connection ownership, worker enrollment, local materialization, and dangerous
effects remain with OD-034, OD-038, OD-040, and OD-032 respectively; this decision
must not absorb those lifecycles into a universal IAM service.

### Owner-confirmed replaceable Authority Provider boundary — 2026-12-01

The owner selected **independent products, narrow consumer-owned contracts, and a replaceable Authority Provider**. This is now the architecture direction. It does not select a new concrete identity provider, define a released public SPI, or permit two independent authorities to own the same grant or lifecycle fact. The provisional Keycloak + OpenFGA preference above remains provisional and owner-local.

#### Three changes that must not be conflated

| Change | What changes | What must remain invariant |
| --- | --- | --- |
| Replace a provider implementation | Adapter, transport, deployment, or internal implementation behind the existing provider contract | The same logical authority owner and source of truth; stable subject/actor mapping; grant semantics; current authority epoch and policy revision. This is not an authority transfer. |
| Migrate an authentication issuer | Issuer, signing keys, login/recovery flow, and verified issuer-subject binding | Product-owned memberships, grants, Tenant/Project ownership, and business policy do not move merely because authentication moved. Revalidate the identity mapping; never infer it from an email or untrusted payload. |
| Transfer authority ownership | The system that is entitled to create/revoke the relevant membership, grant, or lifecycle fact | Exactly one active writer at a time. Transfer requires an explicit fenced cutover, a new monotonically distinguishable authority generation, reconciliation of in-flight operations, and a retained transfer receipt. |

**No automatic failover to another authority owner.** If Authority A is unavailable, the outage does not make Authority B the owner and does not authorize B to issue a competing allow. Sensitive mutations fail closed or remain explicitly pending/unknown until A recovers or an authorized ownership transfer completes. A cached projection may serve only a separately declared read profile with bounded freshness; it cannot silently authorize a high-risk mutation or erase revocation debt.

#### Narrow consumer contract — semantic requirements, not a selected wire schema

- The consumer supplies a provider-neutral, authenticated request context: subject, acting actor/delegation where applicable, client/workload identity, product scope, target resource, requested action, and the operation's stable business identity. The adapter validates issuer, subject, audience, token type and delegation provenance before translating to provider-specific inputs.
- The decision result distinguishes **allow**, **deny**, and **indeterminate/unavailable**. It carries enough provenance for the consumer to bind the result to the logical authority owner, authority generation, policy revision and an explicit freshness/expiry boundary. Exact field names and serialization remain open; do not leak vendor SDK objects, raw tokens, database models or provider-specific grant types into the consumer contract.
- The provider answers authorization questions; the product retains business invariants, canonical domain state, entitlement semantics and the final check at the actual effect receiver. An allow from the provider is necessary where policy requires it, but it is not proof that a business operation is valid or that an external effect completed.
- Business operation identity is independent of access-token bytes, refresh-token rotation, adapter implementation and transport request IDs. A retry after credential refresh must address the same original operation and receipt; unknown outcomes are reconciled under that identity, never converted into a new effect by minting a new ID.
- Project preparation is a distinct, narrowly scoped capability. It may permit creation/bootstrap of the target's minimum metadata and binding, but it does not imply ordinary Task/Run execution, arbitrary project administration or a reusable broad grant. This avoids the circular dependency where Orchestrator needs a fully admitted project to prepare the project that Platform must then admit.

#### Failure, revocation and transfer invariants

1. One writer per fact. Do not dual-write grants or membership state to Platform Authority and Standalone Authority, and do not merge their results as a union.
2. Every authority-changing decision is bound to the current owner/generation and policy revision at the point of the actual mutation or effect dispatch. A stale allow from a previous owner must be rejected after transfer, even if its token remains cryptographically valid.
3. A source revocation and its authorization projection are different events. Stronger consistency on the projection store can bypass its cache, but cannot prove that an upstream IAM revocation has already been delivered and applied. Track source revision, projection revision and freshness separately.
4. If transfer is required, fence the old writer before enabling the new one; reconcile accepted, rejected and unknown operations; verify the imported state and source revision; then publish the new owner binding. Rollback is another explicit transfer with a new generation, not a silent fallback to the previous provider.
5. Provider outages do not justify relaxing issuer/audience checks, accepting stale authority generations, or treating missing decisions as permission. Recovery preserves original operation IDs and receipts.

#### Falsifying E2E cases

| Case | Required observable result |
| --- | --- |
| Old provider A issued an allow; authority ownership is transferred to B | The old allow is refused at the real receiver after the generation changes; B's current decision is required. |
| A is unavailable while B is healthy but is not the owner | No B-issued allow or dual-write is accepted; the mutation remains fail-closed/pending. |
| Only the authentication issuer changes | The same business grant is not widened; issuer-subject and actor mappings are revalidated independently. |
| Token refresh occurs after an accepted command but before its response | Replay uses the same business operation ID and returns/reconciles the original receipt; no duplicate effect. |
| Project preparation is allowed but ordinary Run is not | Bootstrap succeeds only for the bounded preparation action; Task/Run dispatch is refused. |
| Source revocation is delayed in the authorization projection | Sensitive dispatch observes the required source freshness or refuses; a cache-bypass read is not misrepresented as source synchronization. |
| Ownership transfer races an in-flight mutation | Exactly one owner/generation wins; the old writer is fenced and unknown outcomes remain attached to the original operation. |

#### Research basis and limits

- [RFC 8693 — OAuth 2.0 Token Exchange](https://www.rfc-editor.org/rfc/rfc8693.html) distinguishes the subject and acting actor in delegated token exchange. That is useful for preserving who is acting for whom; it does not itself transfer business-authority ownership.
- [RFC 8725 — JWT Best Current Practices](https://www.rfc-editor.org/rfc/rfc8725.html) requires context-appropriate issuer/subject and audience validation and recommends mutually exclusive validation rules for distinct JWT kinds. This supports separating authentication provenance from product authorization; it does not define the product's grant model.
- [Google AIP-155 — Request identification](https://google.aip.dev/155) describes stable request IDs as an idempotency mechanism for retries and deduplication. Applying that identity across token refresh and provider-adapter changes is an explicit product contract inference, not a claim made by AIP-155 about our system.
- [Zanzibar](https://www.usenix.org/conference/atc19/presentation/pang) demonstrates causal ordering and external consistency for authorization decisions. [OpenFGA's consistency options](https://openfga.dev/blog/query-consistency-options-announcement) distinguish cache-minimizing and higher-consistency queries; neither removes the need to prove that the upstream source revocation reached the projection.
- The single-writer, authority-generation and explicit-transfer rules above are the selected architecture's safety invariants and proposed falsifiers. They are not yet a qualified implementation, measured availability target or adopted public wire schema.

The next owning ADR must select the exact consumer contract and the first qualified provider slice. Preserve the current Keycloak/OpenFGA preference as provisional until its identity lifecycle, revocation, outage, recovery and transfer cases pass the actual acceptance experiment. This section adds no provider, SDK, database, runtime or release dependency.

### Proposed acceptance experiment

Use disposable installations and A/B/neutral organizations, one shared human,
customer admins, and a service actor. No IAM fork is allowed. The first slice
runs relevant baseline cases; enterprise cases qualify growth separately.

1. **Stable identity:** join A and B, remove A, and retain B plus the same
   provider-neutral principal; reject silent managed-lifecycle conversion.
2. **SSO growth:** require A's IdP and then B's IdP; test local credentials,
   an existing session, IdP hints, linking, and wrong-organization provenance.
3. **Safe administration:** admin A manages only A's allowed relationships and
   roles; deny B changes, global user deletion, credentials, and escalation.
4. **SCIM growth:** create, update, suspend, and delete A's relationship through
   the selected provisioning path while B and shared identity remain usable.
5. **Revoke and grant again:** revoke an exact proof during admission and dispatch;
   delayed revocation cannot invalidate an unrelated successor proof.
6. **Projection failure:** interrupt IAM/FGA delivery, restart consumers, inject
   duplicates and reordered facts, then prove convergence and gap handling.
7. **Agent authority:** bind subject, actor, client, scope, expiry, and delegation;
   deny widening and prove owner-local Run cutoff without false stop receipts.
8. **Independent operation and load:** run standalone without Platform, then
   managed through the same mechanism; ramp measured agent/SSO traffic and record
   tail latency, saturation, token renewal, failures, and recovery.

The owning ADR must record which cases passed, source/configuration revisions,
custom code and operator work, accepted scope, and remaining gaps. A source
review or passing token exchange alone is not acceptance evidence.

## Resolution

Open.
