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
  - ADR-0095
  - OD-031
  - OD-032
  - OD-043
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

### Management and frontend ownership follow-up (2026-12-02)

[Management's authority boundary proposal](https://github.com/agent-teams-ai/agent-teams-management/blob/main/docs/architecture/authority-and-product-boundary.md)
records a candidate neutral administration/authority implementation using the
existing Keycloak + OpenFGA direction. Identity retains authentication;
Management is the candidate owner of common principal binding, membership and
grant lifecycle, not Orchestrator resource ownership or Runtime enforcement.
Orchestrator retains its replaceable Authority Provider, consumer-owned ports,
resource scope and operation acceptance. Product-specific action and resource
semantics remain owner-defined; the proposal does not freeze a wire contract,
supersede the selected OD-012 directions or transfer accepted contexts.

[Agent Teams Frontend](https://github.com/agent-teams-ai/agent-teams-frontend)
owns explicit target selection and presentation, never grants or provider
administration. [UI Foundation](https://github.com/agent-teams-ai/ui-foundation)
is neutral and authority-free. Qualify scope/revision/freshness evidence,
projection lag, revocation/admission races, independent organization membership
and real cutoff through the existing owner decisions; no fail-open fallback
or compulsory enterprise IdP for Fully Local.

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

### Human-only governance actions and agent-reachable credentials (2026-12-03)

ADR-0095 makes installation consent part of effective extension authority, and
the selected directions separate delegation (Q06) and exact-action approval
(Q10). None of them says how the system knows that a human, not an agent acting
with that human's credential, performed the action. This must be decided before
the first consent, grant or approval surface exists.

A comparable product shows the failure mode
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/b505eae/docs/competitors/multica-targeted-source-audit-2026-12-03.md#defects-and-risks)).
It marks plugin administration as human-only, classifies a request as machine
only when it presents a task token, and treats every other credential as human.
The owner's long-lived CLI token sits in the home directory of the same OS user
that runs the agents. A prompt-injected agent can read it and pass every
human-only check. The ordinary profile in
[Agent Runtime ADR-0090](https://github.com/agent-teams-ai/agent-runtime/blob/2e4d132ada51aaaf6a8e6c62e7b9f29408d88acb/docs/decisions/0090-ordinary-user-session-codex-execution-profile.md)
explicitly promises cooperative cleanup, not hostile same-user containment.
Personal Fully Local enrollment (Q03) must account for that threat model rather
than infer credential isolation from a separate directory or process.

The decision must define:

- a closed list of **human-only governance actions**. Candidates: extension
  activation and widened scope consent; approval of expanded tool authority;
  issuing or renewing delegation and autonomy grants; activating changes to
  shared policy, skills or Agent authority bindings; exact-action approvals
  whose selected OD-032 policy requires a human. Preparing an edit is distinct
  from activating it. Revocation and protective authority reduction need
  explicit eligibility, including any bounded automated policy;
- **fail-closed actor classification**. A request is human only with positive
  proof; an unknown credential source cannot obtain human-only authority.
  Ordinary authenticated machine operations retain their explicit grants;
- what counts as **human presence** for those actions;
- which human-governance or administrative credentials must remain outside
  agent execution reach (an AR conformance obligation, not an Orchestrator
  mechanism), without banning explicitly scoped machine credentials.

| Alternative | Confidence /10 | Complexity /10 | Reliability /10 | Production/integration TS LOC (P) | Test/fixture TS LOC (T) | Engineer-days |
|---|---|---|---|---|---|---|
| Fail-closed classification plus an action-bound, short-lived human-presence proof from an interactive authenticated session; long-lived CLI and API credentials cannot perform governance actions | 7 | 6 | 8 | 1,200–3,000 | 800–1,800 | 8–18 |
| Out-of-band confirmation on a second device or by a second approver for every governance action | 6 | 7 | 8 | 1,500–3,500 | 1,000–2,000 | 10–22 |
| Keep bounded machine operations available but defer human-only actions until human presence and custody are independently qualified | 8 | 2 | 8 for the refusal scope | 200–600 | 150–400 | 2–4 |

P and T are separate incremental estimates. Days assume one experienced
engineer, existing qualified dependencies and focused review; confidence in
these estimates is low before a bounded spike. UI, deployment and unlisted
adapter/platform work remain excluded. These estimates authorize no work.

These planning judgments cover classification, the governance action list and
proof verification inside the Orchestrator authorization ports. P excludes UI,
provider-side session features and AR containment work; T separately estimates
scoped tests. These are not measured reliability. The first alternative depends on the browser session
custody direction (Q12); its exact proof mechanism, validity, action binding,
single-use consumption and replay handling are open. Token lifetime alone is
not proof of human presence. A Desktop or UI
confirmation alone is weak when an agent can operate the same UI, so the proof
must not be producible by a process running as the same user without the
human's interactive participation.

AR owns qualification of the selected execution profile against access to
human-governance and administrative credentials, including files, environment,
IPC and interactive surfaces. An ordinary same-user process cannot claim
hostile isolation from that user. If a required guarantee is unsupported, the
human-only operation remains unavailable in that profile or uses separately
qualified custody; ordinary scoped machine coordination remains possible.
The proposed [AR qualification plan](https://github.com/agent-teams-ai/agent-runtime/pull/277)
records this dependency and is not passing conformance evidence.

### Permission modes and delegation ceilings (2026-12-04)

The OD-004 capability matrix lists "runtime permissions" but no decision names
a provider-neutral vocabulary of permission modes, such as read-only, plan,
supervised (every effect asks) and full access, or how modes combine with the
delegation and autonomy grants above.

Scenario: a lead Agent runs supervised and delegates to an Agent whose provider
has no supervised equivalent, or a person raises the lead's mode while it runs.
Without a rule, the child may run above its parent, a missing mode may be
emulated by answering approvals automatically, or a running session may keep
its old mode.

The decision must define:

- the mode vocabulary and its mapping to each runtime profile, with fallback
  only toward a stricter mode and never emulation by automatic answers;
- that a delegated or spawned Run never exceeds the mode of the Run that
  started it, including Runs started through a command-line or API path that
  carries no lineage;
- an administrative ceiling per tenant or Team, rechecked at command admission;
- whether changing the mode of a running session takes effect at the next
  operation or requires a new runtime session;
- how a profile whose approvals are enforced only at the client boundary
  (proposed runtime ADR-0094 enforcement strength) is offered under each mode.

A comparable client, T3 Code, ranks interaction modes, caps delegated subagents
at the parent's mode, rechecks caller limits under its command lock, and
forbids adapters to emulate a mode. It also shows two escapes: a host CLI
mints a full-access session for new threads with no lineage, and a declared
client-boundary enforcement level has no reader
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/b815a14/docs/competitors/t3code-capability-audit-2026-12-03.md#defects-and-risks)).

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
9. **Human-only governance:** a disposable fixture exposes representative
   files, environment and IPC with synthetic credentials. Agent attempts cannot
   perform human-only activation, scope consent or delegation with those
   credentials. Unsupported same-user isolation is reported, not certified;
   ordinary explicitly granted machine commands still work. Unknown credential
   sources receive no human-only authority, and proofs cannot be replayed.

The owning ADR must record which cases passed, source/configuration revisions,
custom code and operator work, accepted scope, and remaining gaps. A source
review or passing token exchange alone is not acceptance evidence.

## External sender identity strength and absent authority data (2026-12-04)

When connectors are admitted (ADR-0074, OD-034), an external sender is mapped
to a principal. Scenario: a chat connector maps "alice" to a member by display
name, or through a relay that does not authenticate senders; anyone who takes
the name gains the member's authority. The decision must define that each
mapping keys on installation, account and the immutable native identifier,
records how strongly the transport authenticated it and how the link was
proven (administrator attestation or a code sent from that account), that
authorization can require a minimum strength, and that mutable attributes never
select authority. Separately, missing authorization data on a request never
defaults to full authority, and a shared deployment secret is not an owner.

A comparable gateway, OpenClaw, ranks sender identifiers by strength and proves
links by attestation or code, yet lets per-sender tool grants and its
host-escape allowlist match display names, and gives full operator scope to a
proxied request without a scopes header
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/e99c406/docs/competitors/openclaw-capability-audit-2026-12-03.md#defects-and-risks)).

## Resolution

Open.
