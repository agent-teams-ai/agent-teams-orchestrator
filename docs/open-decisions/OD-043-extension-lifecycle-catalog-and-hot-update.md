---
id: OD-043
type: open-decision
status: open
owner: architecture
summary: Decide extension catalog governance, isolation tiers, lifecycle transitions, hot update, rollback, and operator experience.
related:
  - ADR-0095
  - ADR-0096
  - ADR-0121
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

## Full foundation integration handoff

**Current source review: 2026-11-26.** These are Orchestrator-dependent
implementation cards under OD-043. The
[full foundation review](../research/orchestrator-full-foundation-review-2026-11-26.md)
records the common capability inventory and source/adoption comparison;
[proposed ADR-0118](../decisions/0118-full-foundation-capability-adoption.md)
records the proposed adoption transition. Neither document accepts this open
decision, a public SPI or production readiness. Common module migration, nested
source enforcement and tooling activation remain with the composition/readiness
owners and are budgeted once outside these dependent cards.

The 6 December [private installed F7 qualification](../architecture/composition-and-dependency-injection.md#private-installed-nested-growth-qualification)
passed its hosted 8/100/500 nested source, compiler and runtime series on PR #152
source `e758fb171ea934af8e9989fe006fd65b015edcbf`. Both ordinary Linux lanes also
completed the separate eight-entry and controlled worker-death identities.
The final PR and merged main `d463ab75478badf8fa1ec51689cbac418b1c462e`
repeated the common qualification with independently read original artifacts.
The separate hosted 1,000-entry attempt on that main failed at the unchanged
60-second source deadline; compiler and runtime were not reached. The
composition owner retains the exact source, test merge, artifacts and
measurements, including earlier failures. This completes the private common
growth evidence and records the unqualified larger target; it does not supply
F5 current product authority, active PostgreSQL query cancellation, an installed
EF/LMU join, common artifact adoption or a production Host admission for these
cards.

### Current upstream handoffs

| Owner and source | Observed state | Orchestrator handoff |
| --- | --- | --- |
| EF main [`a1b5007ae4777bb5b01adab35a9ee83546a62333`](https://github.com/agent-teams-ai/extension-foundation/tree/a1b5007ae4777bb5b01adab35a9ee83546a62333) | Architecture and TEST qualification; the production package catalog is empty | Reuse accepted artifact/trust obligations and qualified evidence; TEST matchers are not a shipping runtime dependency |
| EF workstream A, [Draft #70](https://github.com/agent-teams-ai/extension-foundation/pull/70), [`d1830b3515f311c1af538b33e15ac5a0e955ade3`](https://github.com/agent-teams-ai/extension-foundation/blob/d1830b3515f311c1af538b33e15ac5a0e955ade3/docs/architecture/plugin-delivery-plan.md#workstream-a-packaged-extension-foundation-2026-11-26) | Open, unmerged, plan-only at inspection | A owns evidence verification, contribution compatibility, the verified artifact path and its package/conformance proof; O supplies its product authority and adoption evidence |
| LMU main [`a780597acd3fcae2936a2a258241f1da7ce62f94`](https://github.com/agent-teams-ai/live-module-updates/tree/a780597acd3fcae2936a2a258241f1da7ce62f94) | Static authoring and controlled-restart TEST reference; no production LMU package or accepted public API | Reuse installed-root, state and lifetime evidence within its declared scope; it does not prove live A-to-B overlap |
| LMU workstream B, [Draft #9](https://github.com/agent-teams-ai/live-module-updates/pull/9), [`171b0f56ba359b27cc8649d4686996dedb15090f`](https://github.com/agent-teams-ai/live-module-updates/blob/171b0f56ba359b27cc8649d4686996dedb15090f/docs/plans/first-operation-implementation-plan.md#workstream-b-complete-module-updates-2026-11-26) | Open, unmerged; owner-authorized implementation B0-B7, with B0 and L0/L1 reported in progress; inspected head contains documentation, not completed runtime evidence | B owns the complete operation, invocation/state boundary, independent Hosts and final EF join; O integrates the resulting qualified artifacts through narrow ports |
| B0 installed consumer, former [Draft #8](https://github.com/agent-teams-ai/live-module-updates/pull/8), [`66da493bd2984b3b871463203102f78613127cee`](https://github.com/agent-teams-ai/live-module-updates/blob/66da493bd2984b3b871463203102f78613127cee/docs/plans/installed-feature-consumer-plan.md) | Closed unmerged as superseded; reviewed plan incorporated into #9 at the inspected head | One dependent-feature proof through installed canonical Export contracts; no separate competing implementation or prerequisite for existing closed static composition |

Refresh exact heads, changed paths and executed receipts before implementation
or acceptance. A PR title or authorized execution does not establish delivered
behavior. A/B own their reusable implementations and shared integration files;
Orchestrator does not edit those concurrently or copy their transition rules.
The [shared assignment](https://github.com/agent-teams-ai/live-module-updates/blob/171b0f56ba359b27cc8649d4686996dedb15090f/docs/plans/foundation-delivery-plan.md#two-executor-assignment-2026-11-26)
retains sequencing. Its trusted Node EF-verified-artifact join does not supply
durable installation, a production Host or Orchestrator's stricter adoption gate.

#### Successor source inspection

Later on 2026-11-26, [LMU #9](https://github.com/agent-teams-ai/live-module-updates/pull/9)
advanced to [`2f7392f3b1a9541e84ece0a910a14c49cbacb62f`](https://github.com/agent-teams-ai/live-module-updates/tree/2f7392f3b1a9541e84ece0a910a14c49cbacb62f).
It contains the B0 installed dependent-consumer implementation and
[L1 invocation/native-authority TEST probes](https://github.com/agent-teams-ai/live-module-updates/blob/2f7392f3b1a9541e84ece0a910a14c49cbacb62f/tests/qualification/update-operation/invocation-profile.md).
The [selected cooperative fixture](https://github.com/agent-teams-ai/live-module-updates/blob/2f7392f3b1a9541e84ece0a910a14c49cbacb62f/docs/decisions/0001-cooperative-update-profile.md)
does not yet supply the complete production operation or product adoption.
Keep the earlier four-Markdown-file checkpoint above as history; current source
and executed receipts belong to their exact owning PR/run, not its title.

A further source inspection found [LMU #9](https://github.com/agent-teams-ai/live-module-updates/pull/9)
at [`97e051b73f42e485ca5479ecb06444edd548097c`](https://github.com/agent-teams-ai/live-module-updates/tree/97e051b73f42e485ca5479ecb06444edd548097c).
This unmerged private source contains the portable invocation and update
coordinator, preparation/publication/reconciliation/retirement, installed
public-root consumers and an optional native Resources adapter. The
[usage and ownership contract](https://github.com/agent-teams-ai/live-module-updates/blob/97e051b73f42e485ca5479ecb06444edd548097c/docs/architecture/cooperative-operation-usage.md)
keeps the ordinary library independent of GM/EF; `live-module-updates/resources`
is a separate optional peer integration. Consume these shared mechanisms through
O2/O5 rather than implement another coordinator or cleanup stack.

Complete B6 qualification of the same packed operation through independently
wired Node and Chromium Hosts, ordinary delivery and actual-main checks, and
the B7 EF-verified-artifact join remain pending under the
[owning phase plan](https://github.com/agent-teams-ai/live-module-updates/blob/97e051b73f42e485ca5479ecb06444edd548097c/docs/plans/first-operation-implementation-plan.md#workstream-b-complete-module-updates-2026-11-26).
Earlier L1 target evidence does not establish those complete-operation exits.
The finite cooperative profile requires synchronous inert canonical-head reads;
it does not qualify O3 durable/multi-replica authority, O4 restart recovery,
streams or hostile containment. A local cached head cannot stand in for the
unqualified distributed authority. Those capabilities retain their actual owner
and profile-specific evidence.

EF #70 now records owner-authorized implementation in its PR assignment, while
its published source head remains the two-document `d1830b35` checkpoint above.
The assigned first artifact profile is trusted finite Node with one signed
self-contained ESM bundle and declared data assets. It supplies no arbitrary
graph loader, durable installation or hostile containment. Neither shared PR is
treated as a completed product delivery by this successor observation.

#### Upstream checkpoint — 6 December 2026

The November inspections above remain historical source observations. EF main
[`d1a711d8772c2c7498c1710d7837552ef3fc0975`](https://github.com/agent-teams-ai/extension-foundation/tree/d1a711d8772c2c7498c1710d7837552ef3fc0975)
now includes merged [#70](https://github.com/agent-teams-ai/extension-foundation/pull/70)
and [#75](https://github.com/agent-teams-ai/extension-foundation/pull/75): the
packaged foundation and independently owned copies of verified captured content
for the trusted process handoff. The owning
[A6 handoff](https://github.com/agent-teams-ai/extension-foundation/blob/d1a711d8772c2c7498c1710d7837552ef3fc0975/docs/architecture/plugin-delivery-plan.md#a6-verified-artifact-handoff)
retains its exact artifact, authority and target limits.

LMU main
[`00c016643237934f529f48fa6131a474c155c569`](https://github.com/agent-teams-ai/live-module-updates/tree/00c016643237934f529f48fa6131a474c155c569)
includes merged [#24](https://github.com/agent-teams-ai/live-module-updates/pull/24),
[#34](https://github.com/agent-teams-ai/live-module-updates/pull/34) and
[#36](https://github.com/agent-teams-ai/live-module-updates/pull/36): private
process-cohort qualification, the signed Format artifact through the GM/LMU
Configure reference, and the native Electron window-release driver repair.
These delivered upstream references replace the earlier plan-only observation
for their own sources. They do not execute the Orchestrator O2/O5 join or admit
its product Host, durable installation, current receiver authority or lifecycle
journey. Each downstream claim still needs its actual installed source and
owning acceptance evidence.

### First Orchestrator adoption journey

The selected first profile in
[ADR-0121](../decisions/0121-first-server-manifest-summary-profile.md) uses a
**read-only sandbox-manifest inspection summary**, a projection builder for operator inspection of already authorized
immutable metadata. Its semantic owner is the existing
[Agent Context sandbox-manifest feature](../../packages/contexts/agent-context/src/features/sandbox-manifest/README.md)
in `packages/contexts/agent-context`, package `@agent-teams/agent-context`.
The current `SandboxManifestApi.getManifest` remains the authorized source.
Placement is the selected
[Control Host interactive composition](../architecture/deployment-profiles.md#service-role-map)
in the catalogued server application for the first Linux x64 profile; local
materialization retains its existing gates. This introduces no Agent Context
assembly worker or provider-formatting responsibility.

This is an **implementation reservation for OD-043**, not an existing port,
implemented plugin or extension of ADR-0103 admission. ADR-0121 records the
three selected profile policies; exact contribution, authority, persistence and
role contracts still require their owning implementation admission and evidence
before production code. Put its port and adapter beside sandbox-manifest; do
not materialize another package solely for this example. The adapter receives
only reduced immutable metadata disclosed by the owning use case after current
scope checks and returns bounded plain data. The use case validates the result
and current disclosure authority before exposing it. It receives no SQL,
seed/migrate method, source
resolver, credentials, grant authority or aggregate-policy replacement. It
cannot compile provider prompts or turn manifest text into runtime authority.

Architecture/composition owns the selected Host's O3/O4 installation/publication
implementation within the existing catalogued app reservations and materialization
gates. Before code, record its exact source paths, durable repository/schema owner,
scope and CAS
transaction. Consume the configured Access Control authority through the owning
port; do not create another grant ledger. Agent Context keeps its manifest
schema and canonical data. An absent Host installation/head/attempt store is
substantive prerequisite work, not an assumed adapter or part of A/B's delivery.
The role gate places recovery/drain handlers; an interactive handler cannot
absorb background work that requires a separate coordination or execution role.

The required product acceptance journey is: verify/install contribution A;
activate and obtain a useful authorized summary; retain one admitted A operation
while qualified B serves new requests; disable and remove; restart and reconcile
without resurrecting the disabled contribution or deleting the source manifest.
The Host fences stale projection publication and revoked disclosure at the real
receiver. A pure summary contribution need not invent private durable state;
where a later contribution owns state, its actual custody/migration owner and
compatibility evidence are additionally required.

This journey joins O2-O5 and O9 using actual shared artifacts. It is not passed
by the library's Document fixture or by two configurations of one O Host.
OD-041's GHCR/Harbor and independent-product floor and the Browser/Desktop/
isolation exits below remain required at their applicable production claims.
Eligible built-ins follow the same supported operation and retirement rules
without fabricated OCI artifacts or artifact installations. A package is not
automatically an installed plugin; unsupported change profiles refuse or use an
explicitly qualified controlled-restart path.

#### First server experiment packet (proposed)

The existing research and contract-fixture permission covers this experiment;
it needs no additional approval to prepare its private candidate and rejecting
fixtures. Select the existing server Control Host reservation,
`apps/orchestrator-server`, one explicitly test-only Project and known
first-party finite trusted Node contributions A and B. This is the first
experiment profile, not production admission, a new Host, public SPI or a
change to the required Fully Local scope. The pure summary owns no durable
contribution state. Reuse the qualified EF, GM and LMU mechanisms through their
installed exports; the experiment does not change Orchestrator's accepted pins.

The [source observation at `2036153`](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/2036153d0588b2c67d4c41f00b926a7bf0f96278/packages/contexts/agent-context/src/features/sandbox-manifest/application/create-manifest-api.ts)
has a real authorized `getManifest` implementation. Its consumer-owned
`ManifestAuthorization` port is in
`packages/contexts/agent-context/src/features/sandbox-manifest/application/ports/manifest-store.ts`.
The read copies scope and input before awaiting authorization, then validates
and copies the stored facts. It supplies no replaceable summary or final
post-contribution disclosure check. At that source the server application is
only a [catalog reservation](../../architecture/package-catalog.yaml), and the
existing `agent_context.manifests` and outbox are manifest storage, not a Host
installation/head/attempt repository.

Agent Context owns the private semantic seam. Proposed source slots below are
relative to `packages/contexts/agent-context/src/features/sandbox-manifest/`;
they are not new public entrypoints or materialized files:

| Responsibility | Proposed slot or existing integration point |
| --- | --- |
| Reduced input and bounded summary port | `application/ports/manifest-summary.ts` |
| Authorized read, projection and final disclosure | `application/create-manifest-summary.ts` |
| Mapping the admitted contribution to that private port | `adapters/outbound/extensions/manifest-summary.ts` |
| Existing feature composition, after its foundation prerequisite | `composition/feature-module-factory.ts` |

The independently assigned contract fixture uses
`packages/contexts/agent-context/tests/features/sandbox-manifest/summary-contract.test.ts`,
registered in the owning strict TypeScript test project and `specs:model` runner.
It imports the same package's compiled implementation without a new public export.
Subsequent feature tests belong in
`packages/contexts/agent-context/tests/features/sandbox-manifest/`. Neither
fixture placement nor a passing model admits production source slots.

For the experiment, disclose only `name`, `workspace`, `agentProfileVersion`,
`runPolicySnapshot`, optional `roleKey`, and `createdAt` from the authorized
immutable manifest. Exclude `instructionRef`, `workSnapshotRef`, resolved
source content, principal credentials and provider bindings. Bound the UTF-8
encoding of the reduced JSON input to 4,096 bytes and the single plain-text
string result to 2,048 bytes. Reject excess or malformed values without
truncation or reinterpretation as markup; non-string results and unpaired
Unicode surrogates are malformed. These are explicit candidate bounds
for the fixture; the narrow production contract must accept or revise them.
Summary text never becomes permission, activation or readiness evidence.

Capture the original trusted request scope, call the existing authorized read,
copy and freeze the reduced input, then invoke the contribution outside a
database transaction. Validate its result and recheck current `context.read`
through the same owning authorization port before disclosure. Bind the result
to the original live Host request; a held A result may finish that admitted
request while B serves new work, but cannot answer B's request or replace B's
registration. Denied, indeterminate or unavailable authority discloses nothing.
The required OD-012 profile still owns proof freshness, expiry and the finite
interval between the last authority observation and disclosure; this proposal
does not promise a zero-window revocation guarantee or a cached-allow fallback.

Two useful disclosure choices remain for the owning production decision:

| Choice | Benefit and principal limitation | U/N/C | P | T | Engineer-days |
| --- | --- | --- | --- | --- | --- |
| Versioned metadata above; selected for the experiment | Operators identify exact profile/policy inputs; those resource identifiers are disclosed | 8/8/3 | 150-300 | 200-400 | 2-4 |
| Only `name`, `workspace`, `createdAt` | Smaller disclosure; cannot explain which profile or policy version was used | 7/8/2 | 120-250 | 150-300 | 2-3 |

These are the two bounded alternatives within this reserved inspection scope.
Scores are confidence in fitness, expected reliability within that scope and
maintenance complexity out of ten; they are judgments, not measured uptime.
P/T estimate only the incremental private port/use case/adapter and focused
fixtures, with low estimate confidence. Days assume one engineer, qualified
prerequisites and focused review. Exclude generated code, documentation,
upstream mechanisms, IAM, O3/O4 storage, infrastructure and deployment; their
existing owner cards remain budgeted once.

Before dependent production code, the remaining owning records must resolve:

| Owner | Concrete missing decision or evidence |
| --- | --- |
| Agent Context and OD-012 authority owners | Admit the summary disclosure fields/bounds and the exact current `context.read` authority/Target binding, proof expiry and read-freshness parameters. The sandbox synthetic authority and the separate Task-read candidate do not qualify this production read. |
| Architecture/composition, O3/O4 | Record one Host-owned durable repository, schema/migration owner, installation scope and exact source paths within the selected app. Its protected transaction binds enablement/source incarnation, expected head revision, original attempt/payload and receipt. Do not repurpose Agent Context's manifest tables or create another grant authority. |
| Composition and role owners | Materialize the existing server Control root and place drain/reconciliation handlers under the existing role map, with the required source/process evidence. An interactive handler cannot absorb a separately required background role. |
| Foundation/adoption owners | Complete the selected installed dependency closure and the [common foundation gate](../architecture/implementation-readiness-gates.md#module-foundation-before-business-expansion). A private LMU fixture using newer GM packages does not adopt them in Orchestrator. |

The narrow acceptance corpus uses independently authored expectations:

| Case | Observable result |
| --- | --- |
| Fixed manifest and caller mutation during authorization | Literal expected summary, unchanged manifest, and original trusted read/disclosure scope |
| Revoke after the read while the summary is held | No output; unavailable, expired or foreign authority also yields no disclosure |
| Actual verified A/B overlap | Useful B serves new requests while held A remains coherent for its original request; stale A cannot replace B's exact registration |
| Tampered, wrong-contract or substituted artifact | No candidate evaluation/effect, useful A preserved; equal GM plans cannot erase distinct artifact/configuration closure identity |
| Lost CAS reply, racing writers or changed-payload replay | Original committed receipt or explicit conflict/unknown outcome; no second effect or independent authority |
| Disable/remove and actual restart | No resurrection or lost unknown attempt, manifest and successor resources preserved, original drain/cleanup observed |

The strongest authority counterexample is a valid initial read followed by
revocation during contribution work: bypassing the final disclosure check must
fail its witness after valid setup. The integration counterexample is a correct
in-memory LMU reference with no durable Host owner: omitting the original-attempt
or enablement fence must fail the committed/restarted baseline. Reuse upstream
mechanism suites and add only these product-join witnesses; neither a model nor
this packet closes O2-O5/O9, OD-012, OD-042 or OD-043.

#### First server profile selection and proposed implementation

The owner selected the three bounded profile policies on 2026-12-05;
[ADR-0121](../decisions/0121-first-server-manifest-summary-profile.md) records
their acceptance. The implementation proposals below retain their status.
The selected intent is a direct-human,
authorized manifest-summary read through the existing server Control Host,
using private first-party finite trusted Linux x64 Node contributions. Preserve the
accepted PostgreSQL/Node stack, role map, independent products, replaceable
Authority Provider and one grant writer. The selected Keycloak/OpenFGA and
Identity D3 directions are not reopened. No new Host, catalog writer, grant
ledger, renderer or public SPI is selected; Fully Local and the other applicable
product exits retain their existing owners.

The selected policies and alternatives not chosen for this first profile are:

| Choice | Selected first profile | Alternative not selected and consequence |
| --- | --- | --- |
| Disclosure | Admit the six metadata fields and 4,096/2,048-byte UTF-8 input/output bounds above, for existing `context.read` on the canonical manifest | Only `name`, `workspace`, `createdAt`; operators lose profile/policy-version explanation |
| First lifecycle profile | One authoritative Control Host on one Linux x64 host, stable native exclusion, PostgreSQL owner fencing and durable original receipts; no overlapping replacement Hosts or automatic failover | Active-active replicas from the first increment; qualify the actual distributed routing/admission/fencing boundary before that claim |
| Activation authority | Qualified action-bound human presence for initial activation, each new executable version and any widening; current per-invocation read authority with no reusable allow | After human acceptance, machine updates inside an unchanged, explicitly granted installation/contract/capability envelope; widening still needs fresh human authority |

The alternatives remain possible separately accepted profiles.
Restart without held-A/useful-B overlap does not satisfy the same journey.
A new IAM stack or second lifecycle engine is not another alternative.
The activation choice does not qualify a presence mechanism: Identity D3 alone
does not prove that a human performed the particular governance action.

Use the implemented
[LMU PostgreSQL TEST reference at `e449073`](https://github.com/agent-teams-ai/live-module-updates/tree/e4490732cda15632c6f934c05d124456c1866c1d/tests/qualification/postgres-authority),
including `authority.ts`, `host.ts`, `schema.sql` and `exclusive-ingress.ts`,
as a mechanism/counterexample source. Its
[original native qualification](https://github.com/agent-teams-ai/live-module-updates/actions/runs/47561783007)
records 58 PostgreSQL rows, including 15 cohort rows, and 11 actual Desktop
sessions in its single-Linux-host TEST profile. This is not Orchestrator
authority, schema, installation, process or client qualification. Reuse installed
LMU/EF/GM mechanisms and applicable laws; do not copy another coordinator or
silently adopt TEST transport, schema or dependency pins.

**Private owner and source proposal.** Agent Context retains the four
sandbox-manifest slots above and its manifest schema. Architecture/composition
owns technical installation/publication within `apps/orchestrator-server`:

| Responsibility | Proposed path relative to that app |
| --- | --- |
| Thin assembly | `src/composition/manifest-summary.ts` |
| Private technical store port | `src/features/extension-installation/application/ports/installation-store.ts` |
| Persistence and existing LMU authority mapping | `src/features/extension-installation/adapters/outbound/persistence/postgres-installation-store.ts` and `postgres-update-authority.ts` |
| Owned schema/migration | `src/features/extension-installation/adapters/outbound/persistence/schema.ts` and `migrations/0001-extension-installation.sql` |
| Technical feature assembly | `src/features/extension-installation/composition/feature-module-factory.ts` |

These are proposed private slots, not materialized files or a new package.
The narrow admission must reconcile this technical feature with thin-app FMS:
no bounded-context business policy or authorization decision moves into it.
Do not repurpose Agent Context, `platform.persistence` or
`local-host-control` as an unowned installation store. Recovery/drain handlers
follow the existing role gate; separately required background coordination
cannot be absorbed into an interactive handler.

Candidate Host schema `orchestrator_extension_host` binds each installation to
exact Target/source incarnation, Tenant/Project and contribution contract:

| Proposed record | Owned facts and invariant |
| --- | --- |
| `installations` | Immutable artifact/executable-closure references, source identity, enablement revision and removal tombstone; no copied catalog or product grant |
| `heads` | Same scoped domain, current generation, opaque owner revision, source/enablement baseline and active owner epoch |
| `publication_attempts` | Original complete request/payload binding and immutable original receipt under the scoped attempt identity |
| Acquisition/recovery records | Exact staged/retained references, original cleanup evidence and current recovery result; no serialized live native handle or private state invented for the pure summary |

One protected owner transaction checks current local owner/source/enablement/
basis and expected head, then commits head plus original receipt. Preserve the
existing LMU `PublicationRequest`: `domainId`, `attemptId`, exact `candidate`
(generation, closure, contract and supported profile), `expectedHead`, `basis`.
Matching replay returns the original receipt; changed payload refuses. Missing
receipt, timeout or a newer head does not prove the original never committed.
Candidate callbacks, verification, formatter work and remote authority calls
stay outside SQL transactions; remote grant observation is not made atomic with
Host SQL.

**Single-owner publication and recovery proposal.** The existing LMU read and
read-to-reservation boundary are synchronous and inert. Follow the inspected
reference's closed admission during an unresolved visibility change:

1. Retain the actual owner and admitted A work. Bound pending candidates through
   existing LMU limits and durable owner intent constraints.
2. Close new invocation admission synchronously before asynchronous publication
   or another relevant mutation. RAM is only this owner's admitted serving
   projection, never a separate authority.
3. Reopen after original receipt reconciliation and current durable
   head/enablement/owner-epoch readback agree with the prepared generation.
   Install the visible head and open admission synchronously. A stale B receipt
   cannot reopen after newer disable/fencing; every unresolved mutation retains
   its barrier.
4. Lost replies remain unknown and retain the possibly active candidate and
   original work. Timeout, client exit or absent receipt cannot reopen ingress.
5. Restart begins closed. Reconcile original attempts, disabled/removed sources,
   exact artifact/custody and physical exclusion before opening the current
   supported generation. Actual stop-before-start/native exclusion and owner
   fencing are required; a configured replica count is insufficient.

Held A may finish its original live authorized request after B serves new work.
Head change alone does not revoke that request; A cannot answer B's request or
replace B's exact registration. Quiescent restart is a recovery route, not
overlap evidence. Active-active and automatic failover remain outside this first
profile, without becoming hypothetical prerequisites for its bounded scope.

**Authority and Target qualification.** Current `ManifestRequestContext`
contains tenant/project/principal IDs and `ManifestAuthorization` returns
`Promise<void>`; this is not yet a production trusted-invocation envelope.
The narrow OD-012 contract must bind captured actor/subject/client/receiver,
canonical manifest, Target and authority/source incarnation, current principal/
Project binding and applicable membership/grant revision, original request
liveness, proof expiry and final disclosure observation. Use the same configured
provider through the feature-owned port, not caller-supplied provenance or a
second principal/grant registry.

Use the selected current-source predicate, matching projection/OpenFGA decision
and final source/receiver checks. Denied, indeterminate, expired or unavailable
authority discloses nothing. Explicit proof/read-age bounds, final-observation-
to-disclosure deadline and allowed clock skew remain qualification parameters
before exposure; missing parameters fail closed. Identity's proposed
account-status 60-second candidate is not an accepted resource-grant TTL.
Client Target generation stays client-local and distinct from runtime generation,
head revision and authority incarnation. Do not retry another Target or renew
an old proof merely because it arrived late.

Preserve the reviewed
[OD-012 directions](OD-012-identity-authorization-tenant-isolation.md),
[Management proposal](https://github.com/agent-teams-ai/agent-teams-management/blob/e0a7fb27fd22d505d9eb74a1a2990e611130dfc2/docs/architecture/authority-and-product-boundary.md),
[Identity plan](https://github.com/agent-teams-ai/identity/blob/0ec266fb808bd080c79c151be35dcbc6e97805c4/docs/plans/identity-service-implementation-plan.md),
[Platform ownership](https://github.com/agent-teams-ai/agent-teams-platform/blob/7fcc756aa123cfce86a1396cf69c8027aa8531f8/docs/architecture/platform-orchestrator-boundary.md)
and [Frontend Target boundary](https://github.com/agent-teams-ai/agent-teams-frontend/blob/0b7381019333a1d1b40d2b30ff405c8b8d0052a3/docs/architecture/vision.md).
The common Management direction does not itself transfer accepted Platform
authority or introduce a mandatory cloud dependency for standalone.

**Falsifying witnesses.** Exercise actual PostgreSQL commit-before-lost-reply
and crash-before-visible-head gaps: new calls stay closed until original lookup,
while admitted work retains custody. Exercise disable/remove during uncertainty
then restart, changed-payload replay, duplicate native owner exclusion and
delayed old-backend fencing. Preserve the source manifest, unrelated siblings
and original cleanup debt. Removing the barrier or using the wrong receipt must
fail an independent expected-generation/enablement witness. Revoke, mutate
caller data or close the original request during summary/final authorization:
no forbidden output. The existing summary fixture proves only its private TEST
subset, not physical publication, registration or product authority.

**Incremental alternatives, not additive budgets.**

| Alternative | U/N/C | P LOC | T LOC | Engineer-days |
| --- | --- | --- | --- | --- |
| Six-field summary | 8/8/3 | 150-300 | 200-400 | 2-4 |
| Three-field summary | 7/8/2 | 120-250 | 150-300 | 2-3 |
| First single-owner O3/O4 profile | 8/8/6 | 1,400-2,400 | 2,200-4,000 | 15-28 |
| Active-active O3/O4 first | 6/7/9 | 2,400-4,200 | 4,000-7,000 | 25-45 |
| Per-version human-presence adapter | 8/8/4 | 200-400 | 400-800 | 3-6 |
| Bounded machine-update adapter | 7/7/6 | 350-650 | 700-1,200 | 5-9 |

U is usefulness for the goal, N expected reliability within the stated envelope
and C maintenance complexity, each out of ten; these are engineering judgments.
Estimate confidence is 3/10, assuming one experienced engineer, qualified
prerequisites and focused review. Summary rows repeat the existing experiment
scope; O3/O4 rows refine their cards; authority rows count local adapters to an
already qualified provider. Never sum alternatives or overlapping budgets.
Exclude generated/vendor/docs code, shared IAM/presence mechanisms, upstream
libraries, new role substrate, packaging, deployment, second-product work and
the common foundation gate. ADR-0121 records the three owner selections;
remaining implementation contracts and gates still apply before dependent
production code. Selection and estimates are not executed E2E or release evidence.

#### Bounded admission delta for the manifest-summary receiver (proposed)

Preparation recorded on 2026-12-09. The recommended next increment completes
the owning contract and authority binding, then implements the receiver and
O3/O4 together, then qualifies actual native and client behavior. ADR-0121's
six fields and byte limits, single active Linux x64 Host and action-bound human
confirmation remain selected. This packet proposes the missing implementation
inputs; it does not pass a readiness gate or expand ADR-0103 admission.

At [source `bf8b5f6`](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/bf8b5f672dbf5723d411753d03d587039a962201/packages/contexts/agent-context/src/features/sandbox-manifest/application/create-manifest-api.ts),
the existing read captures tenant/project/principal and the canonical manifest
name before authorization. Its `Promise<void>` authorization port supplies no
production trusted-invocation evidence. The
[private authority candidate at that source](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/bf8b5f672dbf5723d411753d03d587039a962201/packages/contexts/agent-context/tests/features/sandbox-manifest/summary-authority-candidate.ts)
uses synthetic observations and clock ticks. Reuse its rejecting cases, without
promoting those shapes to a provider wire contract or creating another model.

The narrow owning record must fill these mappings before dependent production
implementation. These are semantic obligations, not new public field names:

| Missing binding | Trusted producer and consuming owner | Required receiving behavior |
| --- | --- | --- |
| Invocation and live receiver | The authenticated inbound adapter supplies the original invocation, actor and subject, client, receiver and request deadline to Agent Context, with their explicitly qualified relationship or delegation policy. | Capture once; public payload changes cannot replace identity. Unsupported actor/subject relationships refuse, and a closed or expired original request receives no later summary. Human presence for protected changes does not make every `context.read` human-only. |
| Target and source identity | The selected Host's authenticated Target binding and configured authority adapter supply Target identity, authority realm/incarnation and source incarnation. | Compare the same trusted binding before read and disclosure; reject foreign or predecessor evidence. Frontend Target generation, runtime generation, head revision and owner epoch remain distinct. |
| Canonical resource and current right | Agent Context resolves the exact manifest and Tenant/Project. The existing authority owner supplies principal/scope binding, membership period, grant and policy revisions plus matching projection evidence. | Require current `context.read` for that exact resource, matching source/projection facts and final source observation. Denied, unavailable or indeterminate authority discloses nothing; no new grant store or positive allow cache. |
| Human action proof | An OD-012-owned presence adapter must supply proof from a qualified interactive mechanism for the reviewed action, executable closure, Target and scope. | Verify original expiry and action binding for activation, each executable version and widening. Replaying proof for another action/candidate/scope refuses; Identity D3 or a UI click alone is insufficient. |
| Freshness and clocks | OD-012 and the consuming receiver select the provider's clock/observation contract and explicit proof-age, read-age, final-observation-to-disclosure and clock-skew bounds. | Preserve original proof expiry across delayed delivery; reject missing parameters, stale evidence or an unsupported clock relation. No numerical default is supplied by this packet. |
| Publication and admission | The one O3/O4 technical owner binds installation/source/enablement, expected head and original attempt/payload to its durable receipt. | New invocation stays closed during uncertain mutation and restart until original receipt and current owner/head/enablement reconcile. A newer head alone cannot resolve an old attempt. |

The provider API/SPI and wire version, authenticated actor/subject relationship
and Target-to-authority mapping, presence issuer/verification and single-use/replay
contract, clock representation,
and numerical freshness/skew values are **unfilled owning inputs**. The existing
Task-read I1 candidate does not fill them for `context.read`. Record their exact
owner contract, version and applicable evidence here before seeking scoped
implementation admission; do not infer them from a successful synthetic case.
The same configured provider remains authoritative on refusal or outage.

Architecture/composition must reconcile the already proposed
`apps/orchestrator-server/src/features/extension-installation/` slots with the
thin-app FMS boundary. Use one owner-local MikroORM persistence adapter and
owned migration for the proposed installation/head/attempt records. Its protected
transaction commits the head and original receipt with the complete
`PublicationRequest` binding; matching replay returns that receipt and changed
payload conflicts.
Remote authorization, artifact evaluation and contribution work stay outside
SQL transactions. Agent Context keeps its canonical manifest tables and the four
private summary slots above. RAM remains a serving projection. This proposal
adds no second installation, grant, lifecycle or recovery owner and does not
assume that the absent store, native exclusion or role placement already exists.

Use the existing acceptance corpus with these independently observable joins:

| Joined case | Required evidence from the actual selected owner |
| --- | --- |
| Captured read and final disclosure | A literal expected six-field summary uses the original canonical input within 4,096/2,048 bytes. Mutating caller data, revoking the right or closing the request while work is held produces no forbidden output. |
| Authority, presence and time | Foreign Target/incarnation/resource/actor/client and changed proof action/candidate refuse. Boundary cases at the selected expiry, age and skew limits refuse as specified; missing configuration fails closed. |
| Useful replacement | Verified installed B serves a new request while held A may finish only its original still-authorized live request. A cannot answer B's request or replace B's exact registration; unrelated work and the source manifest remain intact. |
| Original durable receipt | Real PostgreSQL commit-before-lost-reply returns the original receipt on matching lookup/replay; changed payload has no new effect. Missing receipt keeps admission closed and preserves the unknown original attempt. |
| Disable, restart and exclusion | Disable/remove during uncertainty and actual restart cannot resurrect the contribution. Duplicate native owners and delayed old-backend publication refuse; exact original drain, cleanup debt and borrowed owners remain observable. |
| Product clients | O7 supplies the versioned protected calls and stale/unknown-result semantics to the existing Frontend owner. Actual Browser and native Desktop paths qualify their own Target binding and continuity; another Node/Chromium fixture does not close LMU J. |

The strongest remaining integration risk is a correct summary/final-authority
model joined to no durable publication owner: lose the commit reply, then
disable and restart. The real receiver must stay closed until the original
receipt and current enablement agree. Qualify that join through installed
EF/GM/LMU exports and the selected role, without copying the TEST Host or updater.
The applicable common foundation and first-materialization gates remain required.

The recommended sequence is contract/authority binding, integrated receiver and
O3/O4 implementation after scoped admission, then native and actual UI evidence.
A staged authority-first implementation may separate review and deployment once
admitted; it still requires the same joined evidence and provides no earlier
product/J completion. Both sequences retain the same profile and owners.

Use the existing non-additive estimates: summary 150–300 production/integration
LOC and 200–400 test LOC, complexity 3/10; presence adapter 200–400 and 400–800,
complexity 4/10; single-owner O3/O4 1,400–2,400 and 2,200–4,000, complexity 6/10.
Their existing 2–4, 3–6 and 15–28 engineer-day ranges assume qualified
prerequisites and one experienced engineer. Expected reliability is 8/10 within
this fixed profile, integration fitness confidence 7/10 and estimate confidence
3/10; these are planning judgments. Do not add these rows to their earlier
copies or sum overlapping work. Exclude provider/presence production mechanisms,
frontend implementation, native distribution/deployment, common foundation,
generated/vendor code and documentation. This preparation changes zero runtime
or test LOC; its review does not accept the unfilled inputs or qualify execution.

#### Private durable-store experiment

The disposable [PostgreSQL store](../../scripts/research/od043/store/postgres.ts)
experiment exercises the proposed O3/O4 transaction boundary. Its `od043_extension_host`
schema belongs to the TEST fixture. It does not materialize the proposed app
feature, its production migration or an accepted installation contract.

The store captures an installation's five-part scope before its first asynchronous
operation: installation identity, Tenant, Project, Target and source incarnation.
Each operation locks that exact installation and reads its current head after
the lock is acquired. The transaction explicitly selects `READ COMMITTED`, so
a connection's different default cannot retain a snapshot from before a competing
owner's commit. Head publication and the immutable original-attempt receipt
commit together. A matching replay returns that receipt; a different command
under the same attempt refuses, while absence or failed lookup remains unknown.

Owner claims retain their original expected owner and epoch. Retrying a prior
claim cannot revive an earlier owner. Logical head revision and executable
identity are separate from the physical acquisition used by a restarted owner.
Recovery requires the exact prepared executable reference. Cleanup addresses
the original acquisition and owner epoch, retains its first failure evidence,
and cannot release a successor acquisition. Disabled and removed installations
retain their state across actual database restart; removal is terminal within
that installation scope. The store borrows its PostgreSQL pool; the fixture
owns database and process cleanup.

The required test contract covers eight cases: retained cleanup debt and new
physical recovery, caller mutation after scope capture, owner-claim and
acquisition fencing, receipt-write rollback, disable/remove across database
restart, competing publications after an actual row-lock wait, concurrent exact
replay, and changed-payload refusal. The contention case waits for both database
waiters before releasing the lock. Sibling installations and unrelated owner
data remain part of the assertions.

The native experiment passed on 6 December 2026 in
[PR #151](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/151),
source `91388340fabaf6a5d3c129244744cd7474473f6f`, and again on merged main
`1b51b7dfa2d74d574da064590950aac549bad24d`. Both have tree
`d8fef97f02e159f89a7e175b45cf5401a94800c1`. Both Linux Node 26 and Node 24 lanes
selected and completed all eight PostgreSQL identities and both exact OD-043
selector identities, following the complete preceding repository gates.

| Subject | Architecture | Documentation | Documentation Protocol |
| --- | --- | --- | --- |
| Reviewed PR source | [47654266443](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47654266443) | [47654266492](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47654266492) | [47654266723](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47654266723) |
| Merged main | [47656066821](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47656066821) | [47656066809](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47656066809) | [47656067067](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47656067067) |

All listed runs passed. The exact required contract has no exceptions; the
installed runner validates its test events before emitting the eight and two
completion counts. Successful stdout retains those counts rather than individual
raw test events. The actual fixture used `/usr/lib/postgresql/16/bin`; these
results do not qualify a bundled PostgreSQL release. The earlier local attempt
failed during Unix-socket setup before application SQL; it supplied no native
SQL qualification. Compilation, typed lint and source review alone would not
replace these hosted native executions.

The original request is deliberately an opaque TEST binding in this increment.
The next actual installed-LMU join must preserve the complete public
`PublicationRequest` and its durable acquisition relation, including lookup after
restart without a RAM-only attempt map. Actual commit-before-lost-reply behavior,
native single-owner exclusion, current product authority, human action-bound
confirmation and the product Host remain separate required witnesses. This
experiment supplies neither a second update coordinator nor product admission.

### Product seams to establish before dependent implementation

Feature-owned application ports remain independent of GM, EF, LMU, transport,
renderer and provider types. Outer adapters map their actual supported facts;
neither EF nor GM neutral core imports the other. A replaceable entry exposes a
stable operation boundary while its raw instance stays within its lifetime
owner. An ordinary pure or borrow-only module needs no artificial lifecycle.

Keep semantic contract/revision, GM capability/revision, package version,
artifact and executable-closure digest, installation, candidate/runtime
generation, update attempt, active-head revision and state baseline distinct.
Exact listener/resource identity is separate from a stable route or plugin name.
Owner-defined typed contributions and trusted payload validation replace no
product grant or receiver check. The
[EF contract packet](https://github.com/agent-teams-ai/extension-foundation/blob/d1830b3515f311c1af538b33e15ac5a0e955ade3/docs/open-decisions/OD-003-module-runtime-and-public-spi-choices.md#proposed-first-contract-packet)
remains proposed; its TEST exact-revision carrier is not an accepted universal
manifest, SPI or permission system. Do not freeze invented API names here.

Atomic selection, admission and retention cover the whole supported operation:
synchronous reentry, nested calls, awaits and any separately promised stream
consumption/return/error. Returning a Promise or iterator does not establish that
all work has settled. Custody precedes candidate evaluation or acquisition and
survives partial setup, late completion and a caller abandoning its wait.
Seal new ingress before cancellation callbacks; distinguish cancellation,
settlement, cleanup and actual physical termination. Preserve borrowed pools and
canonical state, the original Resources/native close flight, and visible debt.

The inspected LMU L1 profile uses explicit operation-bound continuations: a
fresh facade call is a new admission; bound nested and post-`await` calls retain
the admitted generation. Roots and explicitly registered descendants retain
work, and an escaped settled continuation refuses new work. Unregistered detached
work and streams are outside that first profile. Ordinary calls within a static
feature stay ordinary calls; no ambient service bag or wrapper for every helper
is introduced. Its Node Map and browser session-storage authority are session
fixtures, not Orchestrator's durable or multi-replica publication implementation.

Publication uses the real authority's expected revision and original
attempt/payload binding. Relevant current head, schema/state basis and grants
are enforced at the protected transition; a preliminary check is insufficient.
Candidate callbacks and external effects run outside database transactions.
Committed, rejected/conflicting and unknown outcomes stay distinct. A lost
acknowledgement retains the possibly active candidate until same-attempt
authoritative reconciliation; a later head does not prove the attempt never won.
Matching replay follows the owner's receipt; changed payload under one identity
refuses. Replica conflicts require canonical CAS, not a process-local mutex.

Canonical state and migrations remain with their feature/schema/custody owners.
A delayed A write still needs current receiver authorization and fencing; a
generation lease cannot grant it. Returning to old code creates a new authorized
compatible generation against current state and grants, without rewinding
external effects. A late A disposer cannot remove B's exact registration.
Runtime, borrower, artifact, history, old-client and private-state holds retain
their own owners and budgets; reader zero or a timeout cannot authorize deletion.
Normal upgrade and emergency revocation, overlap-safe preparation and exclusive
resource transfer, and drain versus forced interruption need explicit policies.

The coordinator and shared foundation have their own outer upgrade boundary.
The selected deployment owner or native Supervisor must qualify replacement of
that closure, using controlled restart where required, while preserving pending
attempts, installation records, state and recovery journals. A new coordinator
reconciles the original authority before replay or reclamation. It cannot claim
self-update safety from an ordinary feature cutover while old work is unresolved.

### Orchestrator-dependent implementation cards

These cards consume common foundation work rather than create another global
roadmap. Before code, record the concrete feature, owning package/role, allowed
paths, selected profile, accepted contract and current upstream artifact. New
packages appear only with substantive admitted behavior. An absent mechanism is
named implementation work; a successful stub cannot close its card.

#### O2: invocation and lifetime integration

Host composition consumes B's working one-generation B2 boundary and qualified
Resources/executor mechanisms. Demonstrate useful work, post-close refusal and
nested/reentrant/await affinity through installed exports. Hold raw work across
close, preserve borrowed state and observe the original cleanup/debt result.
A deliberate premature release must fail an external witness. If B2 is absent,
route the actual gap to its owner; do not copy the private lifecycle candidate.

#### O3: authoritative publication and reconciliation

The selected product authority implements durable scoped heads, expected-revision
mutation, current receiver fences and original-attempt/payload receipts. This
substantive owner mechanism is separate from LMU's reusable algorithm. Exercise
reply loss after commit, changed replay payload, racing replicas, stale state or
grant changes after preparation and delayed old-generation writes. Each context
retains its own transactions; no cross-context Unit of Work is introduced.

#### O4: durable installation and state custody

The selected lifecycle and custody owners implement durable artifact/contribution
records, enablement, staged references and restart reconciliation under the
applicable [EF ADR-0011 floor](https://github.com/agent-teams-ai/extension-foundation/blob/a1b5007ae4777bb5b01adab35a9ee83546a62333/docs/decisions/0011-extension-admission-custody-and-retirement-closure.md).
Disable, uninstall and data deletion remain separate. Fence/drain the complete
affected reverse dependency closure while retaining unrelated siblings and
borrowed providers. Unknown effects or exact state attachments prevent false
terminal completion; restart cannot resurrect disabled sources or stale grants.

#### O5: verified artifact and complete-operation mapping

One outer adapter maps A's verified artifact/import closure and owner-defined
compatible contribution to a known typed loader/factory and B's candidate/attempt.
Verify the actual evaluated bytes and target binding, with custody before import
and current authority before effects. Qualify useful B with coherent held A,
tampered/substituted/wrong-target refusal and exact predecessor cleanup. Reuse
the actual A/B libraries; no O-local verifier, resolver or update state machine.

#### O6: distributed role, state transition and rollout integration

The selected role owns only its local graph and authority scope under the
[role gate](../architecture/implementation-readiness-gates.md#first-materialization-role-gate).
Private calls retain Protobuf/gRPC/Dapr ownership; no local reconstruction of a
remote feature is a fallback. Exercise independent process/sidecar failure,
overload, readiness/drain and lost-reply recovery. State migration uses its
owner's actual baseline and receipt. Multi-scope rollout is an explicit owned
saga; it cannot advertise global atomic cutover or a distributed transaction.

#### O7: Browser and Desktop integration

O API/SDK and Local Host owners provide versioned calls, action/Target binding,
current authority, stale-result handling and unknown/reconnect reconciliation.
Execute actual browser and selected native-shell/OS paths, including malformed,
denied and incompatible calls. [OD-040](OD-040-fully-local-package-materialization.md)
still governs local materialization. [OD-042](OD-042-frontend-extension-contribution-model.md)
owns Frontend contribution/rendering, accessibility and UI continuity; O supplies
protected semantics, not a renderer. UI installation grants no Electron/Node or
local filesystem capability. Node plus Chromium alone does not qualify Desktop.

#### O8: isolated execution and capability receiver integration

The actual security/executor owner selects an enforceable boundary and narrow
brokered capabilities. O supplies current principal/scope/Target/generation
checks at its receivers. Qualify denied file/network/IPC/privilege access,
resource limits, crashes, recovery and observed physical stop in the selected
runtime. Signature, Worker/process placement and a grant toggle are insufficient
containment evidence. AR retains its execution/sandbox custody; O does not build
a second runtime or claim arbitrary JavaScript unload.

#### O9: operator readiness, progress and recovery

Selected operator CLI/API surfaces distinguish desired, selected, useful,
retained old work, unknown publication, cleanup debt and each remaining hold.
Rebuild observations from authoritative snapshots after gaps. Observation may
coalesce latest state and cannot replace durable operations, audit or revocation.
Report readiness and recovery for the actual deployed closure; a loaded module,
mounted view or requested stop is not useful adoption or completed retirement.

### Mandatory implementation and launch exits

Every row is required for its advertised capability; confirmed target rows stay
visible implementation obligations. Full foundation design acceptance requires
reviewed contracts and tasks for all rows now. Profile implementation readiness
needs actual evidence for its complete
dependency closure. Full foundation/release readiness cannot be claimed while a
mandatory row remains pending. The
[readiness gates](../architecture/implementation-readiness-gates.md)
retain admission authority; these cards mark no current gate passed.

| Capability and owner | Required positive and rejecting evidence before its claim |
| --- | --- |
| EF production adoption: product integration and A | Retain [OD-041](OD-041-shared-extension-foundation-and-artifact-distribution.md): same publish/resolve/verify/install/rollback fixture through GHCR and Harbor; public/private auth, scoped credentials/logout/rotation/outage, signature/provenance/revocation/compromised-publisher cases, CLI/API, catalog-outage safety and at least two independent product integrations |
| Whole-operation lifetime: Host and B | Actual installed facade; reentry/nesting/await affinity, held raw work, saved-facade refusal, borrowed-state survival and original-close/debt witnesses; streams require their own consumption/finalization evidence |
| Complete live update: B and product authority | Useful B while admitted A remains coherent; failed/late B preserves ownership; real CAS, lost acknowledgement/same-attempt recovery, stale-writer denial, exact-instance cleanup and finite retention budgets |
| Durable installation: lifecycle owner | Real restart/crash records and effects, no resurrection, distinct disable/remove/delete outcomes, affected dependency closure and sibling preservation; package-manager installation alone cannot pass |
| State/custody/rollout: actual semantic owners | Real schema/baseline transitions, denied or unknown migration, custody attachment/retention authority, compatible return-to-old-code and process/replica conflict/recovery; no invented cross-store atomicity |
| Browser: browser Host and O API/SDK | Operation actually executes in the browser realm against the declared authority/state placement; stale/denied results, retained compatible assets and actual listener/resource cleanup |
| Desktop: native Host/Supervisor and privileged receiver | Selected shell/OS, versioned IPC and denied/malformed calls, native resources, startup/readiness/drain/shutdown and restart evidence; OD-040 and native PostgreSQL/Temporal qualification remain applicable |
| Untrusted extensions: executor/security and effect receivers | Enforced denied capabilities, secret/state separation, quotas, compromised or malicious behavior, current effect fencing and physical stop; trusted-cooperative results do not satisfy this row |
| UI contributions: Frontend owner under OD-042 | Two independent extensions per proposed public contribution point, deterministic conflicts, lifecycle/crash/permission/version controls, host-enforced accessibility/keyboard/localization/theme and declared state/rollback continuity |
| Operator and stable public SPI: respective owners | Truthful useful/unknown/debt/retention outcomes; public SPI additionally needs its separately accepted contract, independently authored implementations and executable conformance before publication |

Two independent TEST Hosts establish only their declared reuse claim. They are
not two product adoptions or two independently authored SPI implementations.
The same built artifact is required when one-artifact portability is claimed;
different native target builds each need their own artifact and contract evidence.
Use disposable fixtures and independent state/effect/work oracles; deliberately
breaking the relevant fence or cleanup must fail after successful setup.

### Focused acceptance evidence

Use the smallest risk-based fixture family that distinguishes these new joins:

| Scenario | Concrete independent witness |
| --- | --- |
| Actual artifact and live adoption | The authorized source manifest is unchanged; useful B summary is observed while held A stays coherent; denied/stale output and late A cleanup cannot replace B's exact registration |
| Durable publication and removal | A small fault schedule around commit/acknowledgement and disable/removal reconciles the same attempt, causes no duplicate effect or resurrection, and preserves owner data after restart |
| Required target or trust boundary | Actual browser, selected native IPC or isolated executor exercises the new denial, privilege or physical-stop guarantee; an ordinary Node run cannot stand in for it |

Reuse A/B's mechanism suites, package/source conformance and unchanged role
fixtures; do not copy L1 invocation/authority cases into every O handler.
Add deliberate defects only for new receiver/fence/cleanup joins needing an
independent sensitivity witness. Select actual fault boundaries before adding
cases, count reused evidence once, and stop optional expansion when those risks
are covered. Documentation-only corrections require no new runtime suite. The
LOC ranges below are uncertain planning estimates, never test-volume mandates.

### Product-owned cost and uncertainty

P counts new handwritten O implementation/integration; T counts meaningful tests
and fixtures. These are conditional planning bands, not implementation quotas.

| Card | P LOC | T LOC |
| --- | ---: | ---: |
| O2 invocation/lifetime mapping | 150-350 | 500-900 |
| O3 real authority/CAS/attempt receipts | 1,000-1,800 | 1,600-3,000 |
| O4 durable installation/custody | 900-1,600 | 1,400-2,400 |
| O5 thin EF/LMU mapping | 250-600 | 700-1,200 |
| O6 existing-role integration | 300-700 | 900-1,800 |
| O7 existing-target boundary integration | 250-600 | 700-1,400 |
| O8 existing-executor/broker integration | 250-650 | 800-1,600 |
| O9 operator receipts/readiness | 200-500 | 500-900 |
| **Conditional O-dependent subtotal** | **3,300-6,800** | **7,100-13,200** |

Allow 45-90 engineer-days for one experienced engineer with focused review and
the stated prerequisites. Fitness U=8/10, expected reliability within the
declared qualified scope N=7/10 and complexity C=8/10 are ordinal judgments;
LOC/time confidence is 3/10 until the real owner/primitive inventory is complete.
The thin O5 allowance does not include absent O3/O4 stores and enforcement.

These are incremental dynamic mechanisms beyond the common F0–F7 budget.
O2 adds generation affinity/admission mapping, not a second Resources layer.
O5 adds the actual verified-closure-to-candidate join. O6 adds update/replica/
version-skew behavior over existing role transport; O7/O8 add dynamic semantics
over existing target/executor substrates. O9 adds update-specific authoritative
receipts and progress, not the common latest-state projection. Count reused
unchanged fixtures once. F8's new role substrate is excluded from both estimates.

Exclude common foundation-root migration/tooling, A/B reusable code and tests,
generated/vendor/docs lines, missing upstream mechanisms, new role substrate,
native supervision/packaging, an absent executor/broker, catalog implementation,
Frontend renderer, shared IAM rollout, external second-product effort and fleet
capacity qualification. O6-O8 assume those actual substrates exist; otherwise
name their owner and estimate the missing implementation separately before a
dependent commitment. Do not add this subtotal to overlapping older estimates
or present it as the complete cost of every target. Exact artifacts, reviews,
native runs and actual-main receipts belong in their owning delivery records.

## Research and next qualification target

The following retains the historical research basis. The dated handoff above
routes current dependent work without relabelling these proposals as execution.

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

The static GM/FMS choice is accepted under ADR-0113 and ADR-0117. ADR-0123 selects
the current Core/Assembly 0.8.0 artifacts while retaining the local foundation gate. It does not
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

## Host values reach a tool only by grant (2026-12-04)

Ambient protected Host context, such as a credential or authority-bearing
identity or tenant value, reaches a tool through its existing Host-owned binding
and current authority. A parameter name in a server-declared schema never selects
that data. Ordinary explicit call arguments retain their existing authorization.
Reuse the catalog-change rules above for the affected tool and the custody and
egress owners in proposed runtime ADR-0101; no separate per-value grant is
introduced.

Scenario: an approved MCP server adds a `user_token` property in an update. That
name alone never selects a host-held value; injection requires the existing
trusted binding and current authority for that tool. The
pinned Microsoft Agent Framework Python MCP client forwards matching runtime
values by name ([M-5 source audit](https://github.com/agent-teams-ai/engineering-research/blob/3ce85845dc95505870d3150f328dcf170c06116e/docs/competitors/microsoft-agent-framework-capability-audit-2026-12-04.md#maf-m-5)).

## Attaching development code is an activation (2026-12-04)

A remote or debug attach, a linked local build or an unpacked package that makes
extension code callable remains subject to ADR-0095 and the selected
publisher/source, digest, consent, authority and isolation requirements.
OD-012's human-presence rule applies to changes classified as human-only; an
already authorized development or service workflow may attach within its
explicit grant and qualified profile. An attach never gains another principal's
credentials, content or provider binding, or replaces or shadows an installed
extension, merely by declaring its id.

A confined developer-only profile, callable only from that developer's Runs and
without other principals' data or bindings, is one smaller alternative. It is
not the only permitted development workflow. Credential identity, custody,
lifetime and revocation follow the selected profile; a shared key does not
establish an individual developer's identity or human presence.

Scenario: under an official-only install policy, a member attaches a local
process declaring the id of an installed model provider. Teammates' Runs keep
using the installed provider, and the attach reaches none of their prompts or
credentials.

The pinned Dify provider view prefers a remote-debug runtime over an installed
plugin with the same id, and its workspace debugging key bypasses the install
policy ([DF-2 source audit](https://github.com/agent-teams-ai/engineering-research/blob/5ba73e1910f8fa63a18587634a8a9b00457656af/docs/competitors/dify-capability-audit-2026-12-04.md#dify-df-2)).

## Relayed inbound requests carry declared fields only (2026-12-04)

When the Host relays an inbound interaction to extension code (an OAuth or OIDC
callback, a provider webhook, a public endpoint the extension serves), it passes
a typed projection of the inputs the extension's declared operation needs, such
as the authorization code, the Host-validated state, or a payload with the
signature headers needed to verify it. Product session cookies, authorization
headers, CSRF tokens and other Host-issued credentials are never relayed. The
Host checks the applicable protocol-specific initiator and state bindings before
relaying. A client secret the exchange needs reaches the extension only through
its explicit binding.
The section above covers tool arguments, not inbound requests.

Scenario: an administrator connects an OAuth tool, and the browser returns to
the Host callback with its session cookies. The extension receives only the
code and validated state.

In the pinned Dify plugin OAuth flow, the API relays the whole callback request
to the plugin that performs the token exchange
([DF-3 source audit](https://github.com/agent-teams-ai/engineering-research/blob/5ba73e1910f8fa63a18587634a8a9b00457656af/docs/competitors/dify-capability-audit-2026-12-04.md#dify-df-3)).

## Importing definitions never replaces them (2026-12-05)

Only when definition import enters scope; OD-044 is resolved, so this refines
activation here. A package whose tools, MCP servers or memory share names with
existing tenant definitions creates new, separately identified definitions or
is refused. Existing Agents keep their pinned definitions and bindings.
Executable content stays inactive until the activation path above, and a
stored credential stays bound to its original destination.

Scenario: a member imports a package with a tool and an MCP server named like
ones other Agents use. Those Agents keep their definitions, and the imported
code is inactive until activated.

The pinned Letta agent-file import overwrites same-named tool code by default
and updates same-named MCP server configuration in place
([LT-9 source audit](https://github.com/agent-teams-ai/engineering-research/blob/f54ad6de3e77cf6b507af53e3b54cbd13f82a385/docs/competitors/letta-capability-audit-2026-12-05.md#letta-lt-9)).

## Resolution

Open. Implementation must not invent these semantics implicitly.
