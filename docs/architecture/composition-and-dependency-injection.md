---
id: architecture.composition
type: architecture
status: accepted
owner: architecture/composition
summary: Mandatory Get Modular composition, scope, and lifecycle rules for independently assembled TypeScript capabilities.
related:
  - ADR-0123
  - ADR-0117
  - ADR-0042
  - ADR-0030
  - ADR-0113
  - ADR-0114
  - architecture.dependency-rules
  - architecture.deployment-profiles
  - architecture.feature-module-standard
  - architecture.implementation-readiness-gates
---

# Composition and Dependency Injection

## Purpose

Composition connects typed feature capabilities to concrete adapters without
exposing the construction mechanism to business code. Semantic ownership,
workspace packages, feature groups, composition entries, and deployed services
are distinct boundaries. Their sizes do not have to match.

## Get Modular adoption profile

The owner clarified on 26 November 2026 that the complete module and engineering
foundation must be designed and prepared before broad business expansion. The
[full foundation implementation plan](#full-foundation-implementation-plan)
replaces the earlier interpretation of a Core/Assembly-only starter. The current
artifact selection follows the owner's 11 December instruction in
[ADR-0123](../decisions/0123-current-shared-artifacts-and-replaceable-persistence.md).
The complete [ADR-0118 capability transition](../decisions/0118-full-foundation-capability-adoption.md)
retains its separate qualification and activation gates; full capability coverage
is required now.

ADR-0113 records the earlier static Get Modular baseline. ADR-0117 reconciles the
broader mandatory scope and foundation requirement. ADR-0123 updates only their
artifact/CMS selection fields; their other rules remain applicable. The historical ADR-0110 pin is superseded;
Awilix and competing handwritten production assembly remain prohibited.
The following is the local Consumer Module Standard adoption profile; the
[feature profile](feature-module-standard.md) separately owns FMS v1.1.

| Profile field | Selected value |
|---|---|
| Standard repository | `agent-teams-ai/get-modular` |
| Standard path and anchor | `docs/architecture/common-assembly.md#consumer-module-standard` |
| Immutable commit | `a51f18dee264170b9e427aa85b4cacf5472b900f` |
| SHA-256 of complete document | `10ab5f59997da8163b24fdab534d73782ef3bfe0af6365f110f99ad1b8a2de4c` |
| Core and Assembly | `@get-modular/core@0.8.0`, `@get-modular/assembly@0.8.0`, exact pair |
| Accepting decision | `ADR-0124` for the refreshed CMS pin; `ADR-0123` for the artifact selection; `ADR-0113` and `ADR-0117` for retained scope and foundation rules |
| Production scope | Applicable independently assembled TypeScript capabilities under `apps/**` and `packages/**`; each actual composition surface is inventoried before activation |
| Composition owner | One selected Host process role, with context-owned entries and curated context handles |
| Lifecycle owner | Each Host for its application resources; Local Supervisor or hosted platform for component availability |
| Legacy boundary | Historical Awilix ADR only; no parallel production container or direct assembly fallback |
| Exceptions | None declared |
| Current implementation status | Selected architecture; production materialization and first-scope conformance remain gated |

The [26 December pin review](../decisions/0124-refresh-pending-consumer-module-standard-selection.md)
retains the original ADR-0123 bytes and both complete document snapshots.
Production remains `selected-not-activated`.

The immutable [upstream standard](https://github.com/agent-teams-ai/get-modular/blob/a51f18dee264170b9e427aa85b4cacf5472b900f/docs/architecture/common-assembly.md#consumer-module-standard)
owns the exact authoring rules. Every applicable production composition seam
uses Get Modular, including meaningful platform, integration, SDK, contract,
and testing-package assembly, not only Host/context package families. Pure
contracts, private helpers, parsers, mappers, and fixed library dependencies
remain ordinary typed code. Owner-local factories implement capabilities; they
are not an alternative production graph. Library composition exposes a narrow
API without leaking framework descriptors into consumer business code.

The complete successor foundation positively includes Resources, Observation,
development Conformance and a native Effect qualification profile, together with
the lifecycle kernel's scoped integration decision. Their uses and exact
selected artifacts are listed below; none is silently omitted because the MVP
is small. Version selection does not activate a production capability. Pure
and borrow-only modules do not acquire artificial scopes; state-free modules do
not acquire stores. A competing resource, composition or lifecycle framework is
not the fallback. Core and Assembly adoption alone does not activate
runtime plugin discovery or hot replacement.
The existing extension safety and artifact-admission contracts still apply.

## Runtime topology

```mermaid
flowchart TB
    Profile["Selected process role"] --> Root["Core and Assembly root"]
    Root --> Capabilities["Declared owned capabilities"]
    Root --> Inbound["Inbound adapters"]
    Root --> Outbound["Outbound port adapters"]
    Inbound --> Capabilities
    Capabilities --> Outbound
    Host["Host lifecycle"] --> Root
    Host --> Resources["Owned technical resources"]
    Resources -. "explicit borrowed capabilities" .-> Inbound
    Resources -. "explicit borrowed capabilities" .-> Outbound
```

Each declared Host process role has one production composition authority. It
selects bindings once, constructs its declared capabilities once, and retains
the closed root handles. The [service role map](deployment-profiles.md#service-role-map)
owns process placement under ADR-0114; this diagram describes construction
inside one role. Context-internal capabilities remain private. Other contexts
receive only a declared Published API through their consumer-owned adapters. No
context inspects another context's registrations, implementation instances, or
internal graph.

A separately running Host constructs only its own declared profile; it does not
reconstruct a remote owner's capabilities as an in-process fallback. Agent,
tenant, project, team, task, run, and session identities do not create extra graphs,
brokers, containers, database clusters, or processes.

## Physical placement

The pinned standard maps a feature's composition to flat files:

```text
apps/<host>/src/composition/
  <profile>.root.ts
  <owned-input>.contracts.ts
  <owned-input>.declaration.ts
  <owned-input>.module.ts

packages/contexts/<context>/src/
  composition/
    create-context-handle.ts
  features/<feature>/
    domain/
    application/use-cases/
    application/ports/
    adapters/
    composition/
      <feature>.contracts.ts
      <implementation>.declaration.ts
      <implementation>.module.ts
      <feature>.group.ts
    features/<child>/
      composition/
        <child>.group.ts
```

This is an ownership map, not a scaffold. Directories and composition contracts
appear only with real adopted constructs and their enforcement. The feature
profile currently rejects activation of new nested constructs until its scoped
checker supports them. A Host root may import only curated composition exports;
it never deep-imports a context's feature implementation.

Descriptors carry stable capability identities and revisions. Declarations use
`declareModule` and the selected contract descriptors. `implement` and `input`
produce entries, `group` gives a static navigable grouping, and the root lists
entries and groups in `prepare({ modules })`. Do not reproduce wire-generation
literals, compatibility tokens, or registry lookup in business code.

A parent group owns its own entries and the groups of its direct children. A
root lists top-level groups, Host-level groups, and its own entries. It cannot
assemble a private descendant through an alternate path. Group membership is
static; a deployment variant has its own explicit root and profile identity.
An entry must not be listed twice or depend on registration order.

A composition descriptor at `composition/<feature>.contracts.ts` is not an
application port or a public wire message. Get Modular capability revisions
change with the descriptor value type under its own compatibility rules;
Protobuf, event schema, and SDK evolution remain independent contracts.

## Construction contract

Get Modular imports and types stay in composition and tests. Feature factories
accept narrow dependency records and return narrow APIs. Application and domain
code use only their owned ports and models, never a descriptor, resolver, broker,
SDK DTO, or container abstraction. Port members use function-typed properties,
not method signatures that hide parameter variance.

Prepare and declaration evaluation are free of external effects. Graph errors
must fail before capability factories run. Ordinary factories build passive
components; external startup happens in explicit Host lifecycle steps. Async
construction, where required, retains an explicit owner for every acquired
resource and every returned product until custody is transferred or cleaned up.
No effect may escape a failed construction attempt.

Prohibited mechanisms include:

- filesystem scanning, reflection, decorators, or implicit registration order;
- mutable singleton registration or string lookup from business code;
- a generic `ContainerPort`, `ServiceLocator`, or arbitrary capability registry;
- a second Awilix or direct-factory production graph for the same capabilities;
- constructing the feature graph again inside a gRPC handler or service adapter;
- acquiring runtime execution authority through module registration;
- using `any`, broad casts, or a double assertion through `unknown` to hide a
  binding, capability, or lifetime mismatch.

Get Modular isolates construction; it is not wrapped in a second general-purpose
DI framework. The Clean Architecture boundary is the owned application port.

## Lifetimes and scopes

Constructed context capabilities normally live for the Host process lifetime.
An explicit operation scope is created when a command, query, event delivery, or
Temporal activity needs Unit of Work, authenticated facts, trace context, or
request-local idempotency handling. Its factory and cleanup remain private to
the owning context adapter and lifecycle.

A longer-lived capability cannot retain an operation-scoped dependency. The
operation scope is disposed in `finally` after commit, rollback, and post-commit
intent handling reach their defined boundary. Do not keep a SQL transaction open
for an RPC call, model response, user approval, or durable workflow wait.

Inbound adapters receive already-constructed capability handles from the Host.
A GraphQL request may own bounded loaders and authenticated request resources;
it does not construct another feature graph or hold one SQL transaction across
resolvers. Each command or query retains its owning operation scope. Request
caches cannot outlive their authenticated scope or be retained by singleton
capabilities. Framework contexts are mapped to the narrow application invocation
profile before calling the input port.

## Lifecycle

The Host owns bootstrap order, readiness, health aggregation, process signals,
and ordered shutdown. Contexts borrow only explicitly listed technical
capabilities and never dispose Host-owned resources. A module declaration is not
permission to own an operating-system process.

Startup follows the declared dependency order; shutdown is bounded, idempotent,
and in reverse dependency order. Stop admission and consumers, drain bounded
work, reconcile or preserve durable dispatch intent, close context-owned
resources, and then close shared resources. Do not infer this ordering from a
container or a broker's global exit hook.

The Local Supervisor separately owns the availability and activation of local
Host roles, Dapr sidecars, PostgreSQL, and NATS components. Host adapters own
protocol connections and behavior, not a competing process lifecycle. Hosted
component supervision belongs to the deployment platform. Dapr service readiness
and Host application readiness are explicit observations; neither transfers
business ownership or qualifies the other component automatically.

A graph or Host restart has no business meaning. Tasks, runs, operations, inboxes,
outboxes, and dispatchers recover from their owning durable contracts.

## Context handle

Context bootstrap returns a narrow opaque handle conceptually shaped as:

```ts
interface ContextHandle<TPublishedApi> {
  readonly api: TPublishedApi;
  readonly start: () => Promise<void>;
  readonly health: () => Promise<ContextHealth>;
  readonly stop: () => Promise<void>;
}
```

The composition-owned real type exposes no Core, Assembly, Dapr, gRPC, or database
implementation type. Internal factories, repositories, operation-scope creation,
and graph inspection remain private.

## Cross-context collaboration and service boundaries

A consuming context receives an adapter implementing its consumer-owned port.
That adapter calls the provider's Published API or versioned transport contract.
Integration events remain the preferred mechanism where synchronous
collaboration is not required. Synchronous dependencies form an acyclic graph;
cycles require corrected ownership, events, or an owning process manager.

Before materializing a declared service role, name its owning capability,
selected placement, contract and wire protocol, state and transaction owner,
durability, authorization, concurrency and recovery semantics, lifecycle owner,
and resource budgets. Record these in the owning feature/context and accepted
deployment profile. A new role beyond the accepted map requires a concrete
scaling or isolation reason and an accepted deployment decision; file size,
feature count, or an entity count does not create another service.

[ADR-0114](../decisions/0114-canonical-backend-stack-and-distributed-role-adoption.md) selects
feature-owned Protobuf and standard gRPC through Dapr at real private RPC
boundaries. Apply the process separation from first production materialization.
Control Host reaches Team Topology S3 through its consumer-owned port and ACL in
a separate process through Dapr; an in-process router cannot satisfy that
boundary. Each process assembles its capabilities once, and adapters invoke the
resulting handles. Ordinary collaboration within a role remains typed and local.

The public Connect API, direct JetStream durable handlers, AR execution ownership,
and Host construction retain their existing contracts. Moleculer is not selected
as an additional private RPC layer. Dapr invocation does not adopt Dapr state,
pub/sub, actors, or workflows. Exact dependency and deployment qualification
remains separate from these architecture selections.

## Profiles, verification, and replacement

Local and server profiles assemble the same application capabilities with their
explicit adapter and deployment configuration. Business unit tests use direct
factories and fakes, not a production graph. An in-process test implementation
never becomes an undeclared production fallback.

The upstream authoring budgets are stricter within an adopted Get Modular
feature: 300 effective lines per non-test file, 60 per function, 4 parameters,
and 80 effective lines per module wiring file. Other existing repository budgets
remain in force. Do not enlarge a budget to accommodate generated wiring.

Current `architecture:feature-module-profile` and the quality topology check in
`foundation:check` bind adoption and the construct activation boundary. They do not prove
Get Modular graph or nested-source semantic conformance. Before the first
production scope materializes, qualify its exact pinned `@get-modular/conformance`
development cohort and connect the standard's checks to the existing
Foundation execution gate with declared test identities: `checkModuleLayout`,
`checkNamespaces`, `isolate`, `smoke`, and an independent binding oracle checked
by `checkWiring`. A capability with two implementations, including its fake,
also requires the owner's `contractSuite` and `runContractSuite`.
Cover rejected duplicate entries, invalid bindings, forbidden imports, illegal
nested visibility, cleanup on construction failure, scope disposal, and ordered
shutdown, alongside a valid representative Host graph. Runner integration belongs
to that materialization change; replacing the standard's required checks needs
an explicit accepted exception rather than a weaker local substitute.

Use `pnpm check:changed` during iteration, `pnpm check:fast` for handoff, and the
complete `pnpm check` before a pull request. Passing document checks or installing
the selected packages does not qualify a running Host or distributed deployment.

The earlier compiler and quality-profile migrations are implemented, and the
existing Foundation-based aggregates remain the required executable gates.
The [current validation limits](repository-tooling.md#current-validation-limits)
describe qualification of the newly selected tooling and package cohort. Earlier
source-bound passes do not qualify those new bytes; portable documentation
checks do not replace the complete required gates.

Replacing Core/Assembly changes composition and its conformance evidence. It
must not require changes to domain behavior, application ports, public contracts,
or persistence authority.

### Static foundation and extension evolution

The [module foundation gate](implementation-readiness-gates.md#module-foundation-before-business-expansion)
requires full capability design and the common foundation evidence below before
broad business expansion. Exact artifacts, real consumer composition, independent
binding oracles, nested source rules, lifetime and representative growth evidence
are part of that foundation. Dynamic installation and update work has concrete
owners and acceptance rows; a static pass is not full foundation completion.

A reusable capability keeps its contracts independent from one product's UI,
composition root, and persistence authority. Distinct Host integrations are
required to claim portability across those Hosts; two configurations of one
consumer graph establish only their declared profile coverage. This distinction
does not satisfy the separate two-product adoption floor in OD-041.

Plugin lifecycle and replacement mechanisms remain under
[OD-043](../open-decisions/OD-043-extension-lifecycle-catalog-and-hot-update.md).
Frontend contribution semantics remain under
[OD-042](../open-decisions/OD-042-frontend-extension-contribution-model.md).
Neither research navigation nor a static composition qualification selects an
extension trust tier, publishes a public SPI, or qualifies hot replacement.

The [current cross-repository handoff](../open-decisions/OD-043-extension-lifecycle-catalog-and-hot-update.md#full-foundation-integration-handoff)
tracks Extension Foundation A and Live Module Updates B with exact reviewed
revisions and per-stage evidence. Reuse their shared implementation; Orchestrator
supplies its product authority, state, effect receivers and Host integration.
Realistic independent fixtures can qualify the shared mechanisms before products
are ready, but product adoption still needs its own evidence.

## Full foundation implementation plan

This is the current preparation route for the owner's full-foundation request.
The [dated source review](../research/orchestrator-full-foundation-review-2026-11-26.md)
retains its original observations, comparisons and estimates. The reconciliation
below records the current continuation of the same F0–F9 cards. ADR-0123 selects
the current artifacts; ADR-0118 proposes the complete capability transition.
The existing readiness document owns gate
status. No runtime dependency or machine activation changes through this
documentation.

### Foundation-only continuation — 14 December 2026

The owner approved deferral of the #182/#185/#183 live-Host and native-query
cancellation series on 26 December 2026. Only the independent
[root runtime-admission correction #184](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/184)
continues to delivery. Preserve F0–F9, the dated results and experiment branches
as reference; do not add those experimental dependencies, adapters or CI jobs.
Return to live replacement for a concrete Host with admitted versions,
compatibility before acquisition, an operational owner and useful acceptance
criteria. Return to query cancellation for a real product request, using the
native `@get-modular/effect` adapter and one connection-release owner. Reassess
the optional lifecycle kernel when that dynamic scope resumes. The frozen #174
and every unrelated workstream retain their existing status.

The owner's current scope is foundation work only. Preserve existing admitted
business code and the frozen [Manifest Summary prototype](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/174);
do not use a business feature as the vehicle for new foundation development.
This limits the execution scope of the F0–F9 cards, not the accepted decisions.
The older plan and qualification observations below remain historical evidence
and requirements for a future admitted production integration.

The maintained [TypeScript Foundation template](https://github.com/agent-teams-ai/typescript-foundation-template/tree/19ceac62519271914db7058ce59412b5a1a5124e)
is a reference consumer, not a product skeleton to copy wholesale. Its
independent author and live-composition examples inform the neutral Host
qualification. The [organization vision](https://github.com/agent-teams-ai/.github/blob/main/docs/architecture/ecosystem-vision.md#foundation-first-delivery)
and current engineering guidance remain authoritative. The local package
catalog and source policy retain their existing ownership.

| Existing cards | Foundation-only execution and required evidence |
| --- | --- |
| F0/F1 | Reconcile exact artifacts, public APIs, peers, toolchain and template profile. Preserve the reviewed source and installed artifact identities. |
| F2 | Bind the selected Consumer Module Standard to actual production roots and composition surfaces. Retain all existing native FMS and source checks; no production activation is inferred. |
| F3/F4 | Qualify one small, independently wired technical consumer of the shared composition, resource and lifecycle APIs. No new business use case, repository, endpoint or feature package. |
| F5/F6 | Exercise observation, authority boundaries, native cancellation and Effect with isolated technical fixtures at existing owners. Retain product authority and business persistence outside the fixture. |
| F7 | Reuse the existing installed nested-growth campaign and budgets. Do not add a second graph engine or repeat successful upstream scale work without a consumer-specific reason. |
| F8/F9 | Use the qualified shared EF/LMU artifact and lifecycle contracts through a technical Host profile. Verify admission, held work, refusal, disable/remove and recovery before proposing product activation. |

The current machine-readable [CMS profile](../../architecture/consumer-module-standard.json)
records the refreshed ADR-0124 standard and ADR-0123 exact Core/Assembly pair, with
production adoption explicitly pending. The existing mandatory quality runner
checks actual materialized roots, TypeScript/JavaScript files under
`/composition/` and the development/runtime boundary. An omitted owner,
unclassified file in those directories, changed selected pair or runtime
dependency without admission fails the gate. It does not discover assembly
logic placed elsewhere from its function bodies. Shared source and FMS checks
remain responsible for actual dependency and layer semantics. A successor
profile and its applicable qualification must precede production activation.

The current [LMU public delivery](https://github.com/agent-teams-ai/live-module-updates/pull/80)
and [EF native recovery evidence](https://github.com/agent-teams-ai/extension-foundation/pull/107)
supersede the need to develop competing lifecycle or publication mechanisms.
The ongoing [LMU contract-first programme](https://github.com/agent-teams-ai/live-module-updates/pull/81),
[EF authoring programme](https://github.com/agent-teams-ai/extension-foundation/pull/109)
and [EF release](https://github.com/agent-teams-ai/extension-foundation/pull/97)
must be assessed at their actual qualified versions. Do not treat open PRs as
released APIs or change dependency pins without a verified compatible cohort.
Host-specific grants, product authority and persistence remain at their owners.

The first bounded increment adds only the consumer profile, quality checks and
the explicit scope; approximately 240 lines of test/tooling/profile code,
complexity 3/10, target reliability 9/10, confidence 8/10 before hosted
qualification. Subsequent technical adoption must demonstrate the real
installed Host path, not substitute another test harness for the shared APIs.
No business implementation, accepted ADR, runtime dependency or production
export is changed here.

### Foundation reconciliation — 11 December 2026

Prepare the existing foundation before expanding business modules. Reuse the
shared implementations and their maintained qualifiers; completed library
mechanisms do not need an Orchestrator replacement. Four distinct facts must
remain visible: accepted architecture, installed TEST dependencies, actual
production composition and admission for a selected deployment profile.

ADR-0113/0117 retain the historical Core/Assembly `0.5.0` selection in their
original bodies. ADR-0123 replaces those active artifact/CMS fields with the
current selection above; it is not evidence that a production graph has already
migrated. The `foundation-test` catalog and
[independent consumer](../../packages/contexts/agent-context/tests/qualification/sandbox-manifest/consumer-package.json)
select Core/Assembly `0.8.0`, Resources `0.2.3`, Observation `0.2.2`,
Conformance `0.5.3`, the native Effect adapter `0.1.2` and Effect `4.1.4`.
The catalog, ordinary root and consumer locks, exact archive record,
[nested selected-member receipt](../../packages/contexts/agent-context/tests/qualification/nested-growth/selected-artifact-members.json)
and installed identity assertions change together. Their existing commands must qualify this
exact cohort; earlier runs keep their original package and source bindings.

The current upstream review is Get Modular
[`9ead0ae89e8907486f75cf55c8da532fbb235db3`](https://github.com/agent-teams-ai/get-modular/tree/9ead0ae89e8907486f75cf55c8da532fbb235db3).
The [ADR-0118 inventory](../decisions/0118-full-foundation-capability-adoption.md#reviewed-candidate-cohort)
retains the complete current CMS document and capability candidates; ADR-0123
accepts only the artifact selection. Upstream
[ADR-0045](https://github.com/agent-teams-ai/get-modular/blob/9ead0ae89e8907486f75cf55c8da532fbb235db3/docs/decisions/0045-admit-public-lifecycle-kernel-releases.md)
admits the public lifecycle kernel `0.1.0`. Public availability does not add it
to this consumer: the local kernel records synchronous generation/call/custody
facts; LMU still coordinates updates and the actual native owner retains physical
execution and cleanup. Do not insert a second lifecycle owner or a runtime
dependency without an identified use and its qualification.

| Existing cards | Delivered implementation or evidence to reuse | Remaining consumer obligation |
| --- | --- | --- |
| F0/F1: inventory, artifacts and tools | The owning manifest/catalog/locks select the current engineering toolchain and strict TypeScript 7.0.2 closure; ADR-0123 records current artifact/CMS selection. [MikroORM Manifest persistence](persistence-boundary.md#adapter-local-mikroorm) is already implemented and qualified for its bounded profile. | Complete the current source, tool, archive and actual Host qualification together before production activation. Reuse the [Universal SDK Service profile](sdk-and-transports.md#universal-sdk-service-profile-alignment) and its Sync Foundation ownership guidance. |
| F2/F3: enforcement and composition | Existing F7 source/compiler rejection controls and two independently authored installed Manifest Hosts exercise real GM public roots. Their TEST entries call the canonical Manifest factory. | Migrate the actual production factory seam and activate only the nested constructs its source checks cover. Keep Local Host Discovery's fixed borrowed dependencies ordinary code until a real selectable graph exists. |
| F4: resource ownership | Installed resource cases cover late setup, cancellation, borrowed dependencies, original cleanup, retained debt and retry. | Attach the existing resource owner to each actual acquisition boundary; prove its physical release on the selected native profile. |
| F5/F6: observation and native Effect | Existing installed projection, policy, settlement, native construction, typed failure, defect and interruption cases already exist. Native PostgreSQL cancellation also has a separate provider diagnostic. | Qualify current authority at protected disclosure and cancellation of actual in-flight query work. A synthetic permission counter or `pg_cancel_backend` diagnostic does not implement an application cancellation boundary. |
| F7: nested growth | The maintained difficult descriptor-map fixture already exercises 8/100/500 and its independent rejecting controls. Original PR/main records below remain valid for their exact sources. | Run the existing selected common series on the updated cohort under unchanged budgets. The separate 1,000-entry row retains its own result; no source-only substitute or throughput claim. |
| F8/F9: roles and dynamic profiles | EF and LMU supply contribution/artifact and cooperative-update mechanisms. Their independent fixtures do not require a new Orchestrator framework. | The actual role/Host owns authenticated Target scope, current grants, confirmation, canonical state, original receipts and native exclusion/recovery. Complete the selected product and environment exits at those owners. |

EF's [merged private author profile](https://github.com/agent-teams-ai/extension-foundation/blob/8ba4ee3bbb5eb4cea2f125201f74df96fd7d5ef9/docs/architecture/plugin-delivery-plan.md#plugin-only-e2e-completion-2026-12-11)
includes exact point/operation/payload tuples and the signed installed author
journey from #85/#86. LMU's
[retained private delivery](https://github.com/agent-teams-ai/live-module-updates/blob/e0b1ce2b67e3aab8a90a24dceea807fd7256f713/docs/plans/competitive-extension-implementation-plan.md#supported-private-delivery-contract)
already provides the cooperative operation through an immutable archive; npm
publication is not a prerequisite for that selected private route. Reuse those
owners and exact artifacts. Their completed profiles do not supply production
permissions, a public stable extension SPI, hostile-code containment or an
Orchestrator Control Host. The private candidate
[PR #174](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/174)
keeps its own source evidence and `productionAdmission:false`; this plan neither
reimplements that work nor accepts the separate proposed admission in #172.

The four GM patch archives were downloaded and matched their registry SRI and
SHA-256 in the [archive record](../../packages/contexts/agent-context/tests/qualification/sandbox-manifest/public-artifacts.json).
The current preparation also executed native Agent Context clean/build/prepack,
ordinary pnpm `11.28.10` consumer-lock generation, a strict frozen consumer
installation and the existing physical-identity assertion. The lock was generated
against the actual newly packed source, preserving MikroORM dependencies and its
patch. These bounded checks do not substitute for the complete installed
PostgreSQL/Effect, common growth and repository checks on the final source.
Earlier failed local setup/build attempts are not successful qualification.

Continue the existing cards in this order: reconcile artifacts and current
authorities in F0/F1; migrate the admitted seam with its source controls in
F2/F3; qualify actual resource, authority and cancellation behavior in F4–F6;
then run F7 against the same installed cohort. F8/F9 retain their selected-role
and profile prerequisites. Keep domain/application ports independent of ORM,
transport and composition types throughout this work.

| Bounded continuation of existing cards | Remaining handwritten runtime LOC | Tests/configuration LOC | Documentation LOC | Complexity / reliability / confidence |
| --- | --- | --- | --- | --- |
| F0/F1: reconcile and qualify the current cohort and references | 0 | 40–120 | 100–220 | 3 / 8 / 9 |
| F2/F3: migrate the existing Manifest composition seam and enforce its exact scope | 150–350 | 250–500 | 60–120 | 5 / 8 / 7 |
| F4–F6: close demonstrated resource/current-authority/native-cancellation gaps at existing ports | 250–650 | 400–900 | 60–120 | 7 / 8 / 6 |
| F7: execute the maintained common series and correct only demonstrated integration defects | 0–80 | 0–120 | 20–50 | 4 / 8 / 8 |

These are incremental planning judgments on a 1–10 scale, not code-size targets
or measured reliability. Higher complexity means harder implementation; higher
reliability/confidence means stronger expected behavior/evidence. Generated locks,
vendor code and previously delivered fixtures are excluded. F4–F6 assume an
existing qualified authority provider and native cancellation mechanism can serve
the narrow owning ports; implementing missing IAM or a new Control Host is not
hidden in that estimate. Re-estimate the owning F8/F9 profile when selected,
without charging shared GM/EF/LMU mechanisms again. The cards below remain the
implementation backlog; this reconciliation does not create a second one.

### Complete capability coverage

Every row is required design coverage. The common rows are implemented and
qualified before broad business assembly; target-dependent rows have mandatory
exits before their use and before any release claiming them. Unsupported
operations refuse before evaluation/effect. An empty interface, a link to future
work or a success stub is not an implementation of a row.

| Capability | Concrete Orchestrator use and owner | Required mechanism and evidence |
| --- | --- | --- |
| Core validation and diagnostics | Composition owner validates role/deployment inventories and externally carried inert declarations | Object and UTF-8 byte compilation, invalid duplicate/size/revision/cycle cases, deterministic plan and bounded structured diagnostics; zero factories after rejection |
| Typed authoring and complete maps | Feature owners publish owned descriptors and curated composition exports | Full descriptor unions and separate imported `CapabilitiesOf` interface bases; used and unused ID conflicts plus union/map parity reject; no global service bag |
| Entries, groups and profiles | Direct parents assemble child groups; each Host selects its own local graph | Explicit required/optional/many choices, ordered hooks, completed static profiles and independent compiled-profile conformance; wrong provider/order fails an independent wiring oracle |
| Repeated instance templates | Host-owned session/operation/worker lifetimes when independent construction is useful | One immutable prepared template, declared borrowed inputs and isolated concurrent runs; reserve ownership before await; plan digest plus factory-set identity for any cache |
| Resource ownership | Resource-owning adapters and Host lifecycle | Resources setup/use/scoped, nested close, cancellation, escalation, abandonment, retry and retained debt; borrowed resources survive, late acquisition remains owned, original close is retained |
| Current-state observation | Owning projection publishes health, execution status or provider availability to local consumers | Single writer, frozen snapshots, read-only facets, watch/load, error reporting, subscription ownership and load settlement; authorization-filtered projections prepared before disclosure |
| Typed commands and hooks | Each consuming feature owns its input port or ordered policy contribution | GM slots supply capabilities; owner defines invocation, order, result, deadlines, cancellation, concurrency, failure and compensation; optional hooks never own mandatory authorization |
| Durable occurrences and processes | Context-owned Work, Run, audit and integration event handlers | Common proof uses owned port contracts and realistic outbox/inbox, JetStream and workflow fixtures; actual business transitions stay in admitted feature increments; duplicates, replay, gaps and ambiguous effects remain separate from Observation |
| Module and architecture conformance | Architecture/tooling plus contract owners | Conformance isolation/smoke/contract suites/namespaces/wiring/layout and handle diagnostics; actual shared source facts and FMS checks, not a second parser |
| Native Effect | A representative resource-owning asynchronous execution/integration profile | Native GM Effect construction with exact errors/requirements, interruption, provider sharing and borrowed inputs; private Layer details stay inside modules; no parallel inter-module resolver |
| Executable generation lifecycle | Host adapter and LMU, with the actual executor owning physical execution | Stable facade, operation affinity, admission, current receiver fence, original-attempt outcome and retained-work/cleanup custody; optional public kernel use follows its scoped owner contract |
| Extension trust and typed contribution | Extension Foundation plus owning product contract | Verified immutable artifact/closure, owner-defined namespaced contribution revisions, required/optional outcomes and rejecting evidence before evaluation |
| Installation, update and state | Product installation/publication/state owners plus LMU algorithm | Durable enablement/head/attempt records, current-grant checks, CAS/unknown reconciliation, schema/retention policy, exact retirement and safe rollback |
| Browser, Desktop and isolated execution | Frontend, Local Host/Runtime and protected product receivers | Actual environment, privilege, crash, reconnect, old-client asset and physical containment evidence; presentation stays outside domain/application |
| Engineering and agent tools | Repository tooling, shared Engineering Foundation/FMS/Stack/Docs | Full source census, strict compiler/lint, quality/format, contract/release checks, guarded authoring/scaffolding, required-runner and provenance routes from the tooling plan |

Get Modular groups are labels, not tenant authorization trees or runtime
namespaces. Product organization/department/team hierarchies remain domain data;
thousands of agents reuse a finite module graph and independent execution state.
Features, source files, groups, instances, packages and OS processes are separate
inventories. A module is not automatically a package, service or plugin.

### Common foundation task cards

Cards below define the required implementation scope and exits, not completion
claims. The private qualification records below bind executed TEST evidence to
its exact sources. New source uses ordinary strictly checked `.ts`. Each
implementation PR binds exact files, test identities and an evidence location
to its owner before materialization; TEST evidence does not admit production.

F0–F7 form the common gate, using existing admitted seams and substantive test
consumers. The role and dynamic cards F8/F9 below are separate dependent gates;
their design is required now, but they are not common entrance rows. This avoids
requiring a new role feature to exist before its own foundation can qualify.

| Card and owner | Concrete work and source boundary | Entrance and independently observable exit |
| --- | --- | --- |
| F0 — architecture/composition | Inventory actual composition seams, capability owners, process profiles, borrowed/owned resources, contribution/update boundaries and exact source/artifact states in the adoption record | Full table above and OD-043 target rows have owners, failure contracts and evidence; proposed ADR-0118 transition contains no invented public API or implicitly upgraded pin |
| F1 — engineering/tooling | Qualify the current candidate through the [coherent tooling migration](repository-tooling.md#full-foundation-tooling-adoption), reusing delivered compiler, quality v5 and source-coverage changes across Foundation/FMS/Stack/Docs | Exact installed closure respects TS >=7.0.2; frozen/strict-peer profiles and original rejecting quality gates pass; rollout and rollback preserve recovery state |
| F2 — architecture/tooling | Extend `architecture/feature-module-standard-profile.json`, existing source/topology profiles and `tooling/architecture-conformance` through shared source facts and FMS/CMS kernels; register tests in `architecture/foundation/required-quality-tests.json` | A real nested consumer and source-derived forbidden child access, indirect parent assembly, skipped republication, type/load cycles and composition-import failures run in required gates; activate constructs only with this proof |
| F3 — feature and Host composition | Migrate the existing Sandbox Manifest seam in `packages/contexts/agent-context/src/features/sandbox-manifest/composition/feature-module-factory.ts`; classify Local Host discovery without turning pure code into artificial modules; add curated entries/groups/roots in the owning package | Same portable behavior through two independently wired test Hosts with their own Host-owned MikroORM instances, elevated DDL migration pools, adapters and lifetime owners; installed public roots, meaningful profiles, exact optional/many rows and wrong-wiring oracle; keep application semantics |
| F4 — Host and resource owners | Integrate Resources around actual acquisition, inbound subscription/session and repeated-instance boundaries; original factory remains implementation code | Failed/aborted partial startup closes owned resources, late setup is retained, raw unsettled work cannot release borrowed dependencies, close reentry/debt/retry are witnessed independently |
| F5 — projection and hook owners | Connect one real latest-state projection, one ordered policy capability collection and existing command/durable-event ports | Coalescing is observed without losing durable work; hook order/failure/denial is explicit; latest-only load settles before release; disclosure and revocation use current owning authority |
| F6 — integration and composition | Qualify a native Effect version of a representative resource-owning integration graph, using installed GM/Effect roots and shared source/typed diagnostics | Native success, typed failure, defect, interruption, private Layer finalization, sharing and borrowed lifetime pass; Promise `isolate`/`smoke` is not claimed as native evidence |
| F7 — architecture/tooling | Retain an Orchestrator-shaped nested descriptor-map and module fixture at 100/500/1,000 entries, with actual source enforcement and complete map parity | Common foundation requires the 500-entry difficult shape on the supported toolchain; report compiler, construction/runtime and source-check measurements separately; 1,000 remains a distinct growth row |

Two configurations under one generic Host do not establish the F3 portability
claim. These independent test integrations also do not satisfy OD-041's separate
two-product acceptance floor. The following are dependent implementation cards:

| Card and owner | Concrete work and source boundary | Entrance and independently observable exit |
| --- | --- | --- |
| F8 — selected role owner | Compose the first actual Control Host and Team Topology S3 boundary under the existing placement record, using separate processes and gRPC/Protobuf through Dapr | Real local and remote contract suites, dropped reply, wrong target, sidecar/role failure, readiness and drain; no in-process production fallback or reconstruction of remote features |
| F9 — lifecycle, Runtime and product owners | Join the real shared EF/LMU mechanisms through the [owned dependent cards](../open-decisions/OD-043-extension-lifecycle-catalog-and-hot-update.md#full-foundation-integration-handoff) | Useful installed contribution, current authorization and state authority, real facade/CAS/unknown/retirement evidence; actual Browser/Desktop/isolation and distribution/product floors remain explicit |

F0 and exact-source qualification can proceed immediately. F1 prepares the
tooling closure for F2; F2 and F3 evolve together so enforcement precedes each
new construct. F4–F6 qualify real uses of that graph. F7 measures the same
authoring shape, rather than an easier substitute. F8 progresses with the first
owning role feature, preserving its existing placement gate. F9 progresses with
the shared owner workstreams; a replaceable boundary needs its working invocation
facade before dependent business code. It must not be backfilled with an
Orchestrator-local update engine while waiting for the upstream implementation.

Use existing `scripts/architecture`, package tests and conformance owners for the
required witnesses. The implementation adds explicit named fixture identities to
the installed required runner; merely adding a file beside tests is insufficient.
Packed consumers use built public exports and installed declarations. Runtime
and type identity, absence of deep imports and deliberate rejecting mutations
must be tested from the installed artifacts, not inferred from workspace tests.

### Private installed Manifest qualification

The F3–F6 candidate lives in the owning package's
[private test workspace](../../packages/contexts/agent-context/tests/qualification/sandbox-manifest/package.json).
Its declared workspace dependencies supply the public declarations for strict
source checking. The maintained TypeScript remains in the existing package test
compiler project and the complete source-dependency census. The separate
[consumer manifest](../../packages/contexts/agent-context/tests/qualification/sandbox-manifest/consumer-package.json),
frozen lock and workspace templates define each independently installed TEST
Host. The materializer copies those reviewed templates into each external
consumer before its frozen installation. This fixture does not establish
production package adoption or an application Host.

The named `foundation-test` development catalog selects Core and Assembly
`0.8.0`, Resources `0.2.3`, Observation `0.2.2`, Conformance `0.5.3`, the native
Effect adapter `0.1.2`, and Effect `4.1.4`. The
[archive record](../../packages/contexts/agent-context/tests/qualification/sandbox-manifest/public-artifacts.json)
binds the published registry bytes and integrity values. In particular, Core's
registry archive digest beginning `39a20572` is an archive identity, not a source
revision or the identity of a source-built archive with the same version.
ADR-0123 selects this current cohort for further foundation work. The historical
Core/Assembly `0.5.0` decision bodies and receipts remain unchanged; version
selection alone does not establish production materialization.

`pnpm qualification:manifest` packs the existing Manifest implementation through
its native clean/build/prepack route and materializes two consumers outside the
checkout. Both install the same candidate archive and frozen dependency closure.
The batch and request Hosts are separately authored: each owns its MikroORM
instance and underlying node-postgres pool, a separate elevated DDL migration
pool, and the complete lifetime. Their typed entries call the Host-only
`createSandboxManifestFeature` module factory. That factory fixes the selected
borrowed resources for one activation and returns closed feature/API handles;
the owning Host remains responsible for releasing them. The real PostgreSQL
feature test changes the caller options after construction and verifies that
migration still uses the original owner pool. Handwritten Conformance expectations
check roots, optional selection and ordered `many` providers independently of the
compiled plan. Negative instants retain the existing Manifest contract.

The [batch contract](../../packages/contexts/agent-context/tests/qualification/sandbox-manifest/batch.required.json)
requires twelve identities; the
[request contract](../../packages/contexts/agent-context/tests/qualification/sandbox-manifest/request.required.json)
requires two. The installed public required runner rejects missing, skipped and
failed selected identities. Receipts compare the archive, frozen lock, package
metadata and distinct physical public roots of the two installations. The
[tooling route](repository-tooling.md#installed-manifest-and-mikroorm-persistence-qualification) owns
CI selection and strict preparation. The current required quality contract
retains the original identities and the added production-source FMS control.

Resources cases require useful file acquisition and release, aborted and failed
startup, late raw setup, independent instances, original close results, pending
and failed cleanup debt, and retry. Each Host reuses the canonical owned
PostgreSQL TEST fixture through a fixed source URL and a runtime-checked consumed ORM, migration-pool and cleanup ports. The adapter keeps the original cleanup receiver; it introduces
no alternate PostgreSQL lifecycle.

Observation drives an actual Manifest query projection while registration still
writes durable outbox occurrences. The cases require ordered policies,
coalescing, owned subscriptions, listener failure reporting and settlement of an
aborted load before its borrowed pools close. Both Hosts use synthetic TEST
authorization. F5's current-authority disclosure and revocation obligation
remains open and needs its owning authorization evidence.

Native Effect uses installed `implement` and `effectFor`, shared capabilities,
a private Layer and an acquired PostgreSQL connection. Its cases require typed
failure, defect and interruption to remain distinct and dependency finalization
to follow dependent finalization. Interruption is exercised during suspended
native construction. Cancellation of an already running PostgreSQL Promise or
query remains outside this evidence.

Local Host Discovery retains its existing ordinary application factory. It
borrows one source, one clock and immutable freshness policy, reads once per
call, and owns no acquired process, connection or subscription. Its present
implementation has no independently selected construction graph to migrate.
A future owning Host composes its real adapters when that seam is materialized.

The earlier installed Host cohort passed on 6 December 2026 in
[PR #150](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/150),
source `5a600d23561c8ce374e13cedda5817bd7b3eb7d6`, and again on merged main
`7440638957acc46ff28e36c0e7353d94b89c72f3`. Their source trees match. Both Linux
Node 26 and Node 24 lanes completed the mandatory outer identity, which requires
all twelve batch and two request identities without exceptions, equal archive
and frozen-lock receipts, and distinct physical installed public roots.

| Subject | Architecture | Documentation | Documentation Protocol |
| --- | --- | --- | --- |
| Reviewed PR source | [47652352419](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47652352419) | [47652352265](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47652352265) | [47652352586](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47652352586) |
| Merged main | [47654142932](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47654142932) | [47654142950](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47654142950) | [47654143317](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47654143317) |

All listed runs passed. Each Linux Architecture lane also completed the thirty
quality and seven shared selector identities before the installed qualification.
The actual native fixture used `/usr/lib/postgresql/16/bin`. The outer runner's
success proves its child completion and receipt assertions; it does not expose
the child stdout or diagnostic receipt JSON as independently retained CI
artifacts. Earlier local Unix-socket setup failures remain failed attempts and
do not replace these hosted results. This closes the private two-Host TEST row,
while the current-authority, active PostgreSQL cancellation, production artifact
adoption and common foundation limitations above remain in force.

### Private installed nested growth qualification

F7 extends the same installed TEST cohort with an Orchestrator-shaped nested
feature tree and complete descriptor maps. The maintained fixture uses the
public Foundation source facts and FMS checks through one repository-owned
checker. Its independent oracle retains the whole generated source census,
seven rejecting source controls with restoration, three rejecting compiler
controls and the wrong-provider runtime control. No second parser or alternative
assembly graph supplies acceptance.

The [owning tooling route](repository-tooling.md#installed-nested-growth-tests)
runs the common series in order: 8, 100, then 500 entries. The eight-entry row
qualifies the rejecting controls; the larger rows retain the actual nested and
complete-map shape. Compiler measurements distinguish cold output, unchanged
incremental compilation, a leaf edit and a shared-contract edit. Source checking,
compiler diagnostics and runtime observations remain separate evidence. Fixed
limits are 60 seconds per source stage, 180 seconds per compiler stage,
120 seconds per runtime stage and 600 seconds for each complete row.

Two separate mandatory identities protect the eight-entry qualification and
controlled worker-death cleanup, with no exceptions. A live Linux TEST guard
retains ownership of its process group when the worker dies with a live native
descendant, then terminates that same group itself. The rejecting witness
observes the original descendant's identity and stopped heartbeat. Unexpected
guard death or a missing cleanup handshake leaves descendant cleanup
unqualified; this bounded mechanism does not establish product execution
custody or external containment.

#### Hosted common result — 6 December 2026

The selected common series passed on PR #152 source
[`e758fb171ea934af8e9989fe006fd65b015edcbf`](https://github.com/agent-teams-ai/agent-teams-orchestrator/tree/e758fb171ea934af8e9989fe006fd65b015edcbf)
in [Architecture run 47664049911](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47664049911),
job `Nested Growth (common)` (`146127907623`). The actual clean checkout was
test merge `0d8d2ff9c77f36845f37dbc103bfa37cbb35adc1`, whose parents are accepted
main `1b51b7dfa2d74d574da064590950aac549bad24d` and that PR source. Both source
and test merge have tree `c5ac3b11bb23d2361acca94e457c82a0c342c56c`.

The downloaded [artifact 15994245702](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47664049911/artifacts/15994245702)
has SHA-256 `b772a13feee034889ea8436a40a259d307452cd37f74fa0c0a945b73d7438d2b`.
Its original selection, execution, series and per-attempt receipts were read
independently of the job result. Selection was true, the completed size order
was exactly 8/100/500, and every row had `completeStages: true`, zero worker
exit and `custodyQualified: true`. Each report binds the clean checkout, all
eighteen maintained fixture files, the installed-consumer helper, the root
source checker and the root lock. Result hashes match `execution.json`.

| Entries | Completed stages | Source stage, seconds | Cold compiler, seconds | Baseline runtime, seconds | Whole row, seconds |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 8 | 8 | 1.245 | 0.673 | 0.091 | 6.603 |
| 100 | 9 | 1.842 | 1.555 | 0.297 | 10.587 |
| 500 | 9 | 23.799 | 8.800 | 2.275 | 54.661 |

The retained source census contains 69/713/3,513 files and 127/1,507/7,507
source edges respectively. All seven source controls rejected their changes
and restored the original bytes. The eight-entry compiler rejected the
complete-map omission with `TS2344` and both unused conflicts with `TS2320`;
the compiled wrong-provider variant was rejected by the independent wiring
oracle and produced the distinct expected root 25,484. The 100/500 rows passed
unchanged incremental compilation, leaf edits and shared-contract edits, with
the original source restored and the final emitted variant retained.

For baseline, leaf and shared-contract variants, independent arithmetic matched
every runtime value at seeds 17 and 23. The baseline roots were
24,612/603,377 at eight entries, 452,417/948,032 at 100 and
750,269/886,955 at 500. The leaf edit changed only the final value by one;
the shared-contract edit preserved the baseline results. The smoke runs
completed 17/201/1,001 ordered normal, failure and abort attempts, with
80/10,200/251,000 factory calls and complete, settled cleanup throughout.
The artifact retains generated sources, final outputs, packed Manifest bytes,
frozen locks, inventories and raw stage logs. Installed `node_modules` are
excluded; the reviewed public-root archive-member checks retain their declared
scope rather than asserting a complete third-party archive closure. These are
measurements of this TEST cohort, not product throughput or cold native-cache
claims.

Both ordinary Linux lanes also completed the separate required two-identity
contract on this source and test merge:
[Node 26 job 146127907578](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47664049911/job/146127907578)
and [Node 24 job 146127907234](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47664049911/job/146127907234).
The installed Foundation runner validates the exact eight-entry and controlled
worker-death identities before emitting its completion count of two; the
contract has no exceptions. This completes the bounded common growth and
guard-witness evidence without changing the common foundation admission gate.

#### Merged main and separate growth result — 6 December 2026

[PR #152](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/152)
merged as `d463ab75478badf8fa1ec51689cbac418b1c462e`, with tree
`e557eaa4a76eaeac1846373519f9c8013b7fdd5f`. The final PR head
`eb1ce811730e6cd5a4fb3619208af343cf9a6cd2` and clean test merge
`6e4ebf40d1476ddbf8820fb32c260167c32ffc48` have that same tree.
Its final PR common artifact `15995075470` was independently read in full,
including after recovery from a disconnected local executor; no CI rerun was
needed to recover the retained evidence.

The merged-main common job `146136755047` in
[Architecture run 47666874312](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47666874312)
also passed the exact selected 8/100/500 series. The downloaded
[artifact 15995486047](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47666874312/artifacts/15995486047)
has SHA-256 `570b8ccc4d8da327a6b32fac0175b731c3e37911537cc884c407400fafe7e9ed`.
Independent readback verified all source, result, stage and runtime bindings,
the original generated and emitted bytes, rejecting controls, source restoration
and qualified live-guard cleanup. Every row has complete stages and zero worker
exit. The whole rows took 10.073/15.873/83.829 seconds respectively; the
500-entry source stage took 41.332 seconds. These are separate observations
from the earlier PR measurements, with the same unchanged limits.

The separate manual `1000` target ran against that exact main in
[Architecture run 47667108388](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47667108388),
job `146137518490`. It failed with `source deadline: nested-source` at the
60,000-millisecond source limit after retaining 7,013 generated source files.
The whole attempt took 64.856 seconds; no stage completed, and compiler and
runtime execution were not reached. Its downloaded
[artifact 15995291478](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47667108388/artifacts/15995291478)
has SHA-256 `dbc8062a2473e33ce090df37a9914a178cea5282fcddec70298631827062232e`.
Original source hashes, installed cohort and failure receipts were read
independently. The live guard completed matching process-group cleanup with
`custodyQualified: true`; `completeStages: false` and the failed final result
still leave the 1,000-entry row unqualified. The last worker report is a
`running` checkpoint preserved by termination, not a successful final result.

This evidence identifies the bounded source-stage deadline. It does not locate
the elapsed time within the FMS check versus the subsequent source-graph
observation, and it does not qualify compiler or runtime behavior at 1,000.
The separate growth failure does not replace or invalidate the common
500-entry result. No limit, source shape, required gate or production pin was
changed to obtain either outcome.

#### Historical failed attempts and remaining scope

The local 6 December checkpoint
`ffe34f822ac1df783ffcacce850e5b8b49ba8b03` retained these outcomes before the
subsequent supervisor correction. They remain evidence for that checkpoint:

| Recorded local attempt | Actual result | Qualification limit |
| --- | --- | --- |
| `common-ffe34f8`, 8 entries | Passed the bounded source, compiler and runtime controls | Evidence for that checkpoint only |
| `common-ffe34f8`, 100 entries | Passed source, compiler and runtime measurements | Evidence for that checkpoint only |
| `common-ffe34f8`, 500 entries | Source stage passed in 52.838 seconds; cold compiler ended with `SIGKILL` after 6.609 seconds | Failed; runtime was not reached |
| `thousand-ffe34f8`, 1,000 entries | Generated 7,013 source files; source stage reached its 60-second deadline | Failed; compiler and runtime were not reached |

The original attempt trees and raw logs under
`/home/agent/f7-qualification-tmp` were lost during an environment reconnect.
The persistent recovery summary `native-attempts-before-guard.json` records
the observed outcomes, source bindings, timings and original record hashes,
including the earlier 500-entry source timeout at
`ec5de5ab379ef0841762154425d09c33a5f48b72`. These historical summaries do not
replace complete retained native artifacts. A successful source-only diagnostic
replay does not qualify the complete row or establish the cause of an earlier
timeout. The hosted common result above qualifies its exact corrected source
and preserves these earlier failures. The later hosted `--1000` attempt above
also failed its source deadline; a passing result cannot be inferred from
common-series success.
Those historical qualification routes did not change production pins, accept
ADR-0118 or qualify a product Host. ADR-0123 subsequently selected the current
artifacts. F5 current authority and active PostgreSQL query cancellation remain open.

At corrected supervisor source `56d23b1807962d4d60713ca056f706b9456e04a2`, the
standalone controlled worker-death witness passed. The full owning
`qualification:nested-growth` attempt then ended with `SIGKILL` after
6.670 seconds, without a completed stage for the eight-entry row. The persistent
`required-two-56d23b1-failure.json` and `guard-independent-review.json` summaries
retain that outcome, the original record hashes and the controlled witness
readback; the full local attempt trees and raw logs are no longer available.
A standalone witness did not complete the two-identity contract; the later
hosted executions above provide that source-bound evidence.

Two earlier hosted attempts also remain failed evidence:

- Source `d881cc52a32a9ec1aa28e9372d8829dae58825f3`,
  [run 47662583515](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47662583515),
  failed workflow validation with no jobs or artifacts.
- Source `afc5608dbd5cdcd183a6cac4504086735b8ca36b`,
  [run 47662995282](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47662995282),
  selected the common series but the raw Node invocation omitted the owning
  pnpm environment. The first eight-entry worker failed before any native
  stage at the existing `npm_execpath` assertion. Artifact `15993039095`
  retains the failure, with ZIP SHA-256
  `d91d1a2135e6738ebe3ce16cd00feb8110ece37d5d8d86eedd345eba6a09a78c`.

The successful successor uses the actual pinned pnpm command and preserves
the helper assertion, all rejecting controls and the original fixed caps.

### State, lifetime and upgrade boundaries designed now

Stable operation ports hide replaceable instances. Supported continuations,
callbacks, streams and raw external work belong to the complete operation, not
merely its returned Promise. A single selected generation remains coherent
through nested/reentrant calls and awaits. Stop ingress, request cancellation,
settle work, revoke write authority, close resources and observe physical exit
are distinct transitions with different owners.

Canonical domain state, grants and durable operation receipts outlive transient
instances. Product records distinguish contract revision, package version,
artifact digest, installation, contribution, generation, attempt, head revision
and state baseline. An old generation retaining a resource lease has no implied
permission to perform a new protected effect. The real receiver rechecks its
current scope and fence. Cross-context state uses owned ports and events, never
a joint database transaction.

Publication returns committed, rejected/conflict or unknown. Unknown retains
the original candidate/attempt until authoritative reconciliation; a current
head alone cannot prove an earlier operation's result. Retirement addresses an
exact registration instance, so a late A disposer cannot delete B by name.
Rollback selects a new compatible authorized generation and preserves committed
effects and schema/grant history. Existing workflow, persistence and Runtime
owners retain their machinery; this foundation does not create copies.

### Source artifacts and rollout

Unpublished source is an allowed evaluation and qualification input. Build and
pack an immutable reviewed cohort, retain its build and archive identities, and
exercise separate frozen installed consumers. The
[tooling adoption route](repository-tooling.md#full-foundation-tooling-adoption)
specifies how those candidates reach a truthful production distribution and
managed profile. No dependency waits merely because research used newer source;
no current registry assertion is claimed to pass for different local bytes.

Change package pins, lock, source profiles, required gates and qualified evidence
together. Keep a coherent rollback pair and preserve incomplete operations and
authoring recovery journals. Leave the old accepted ADR bodies as provenance;
the accepting successor identifies exactly which adoption fields change.

Complete design and common foundation qualification enable dependent increments
within their qualified transitive closure. They do not complete the whole
extension/update/target programme. Its pending rows stay visible until actual
implementations and independent evidence satisfy the promised profiles.

## Commands, hooks, state, and durable events

Choose communication by the guarantee the consumer needs:

| Need | Mechanism and owner |
|---|---|
| Request an operation and receive a typed result | Consumer-owned command/query port, selected through a slot |
| Select a policy or contribute ordered behavior | Explicit required/optional/many capability contracts, with owner-defined order and failure semantics |
| Observe replaceable latest state | Get Modular Observation, with one writer and subscriber-owned lifetime |
| Call a remote service | Published Protobuf contract and selected transport adapter |
| Preserve every committed occurrence | Feature-owned durable event or operation contract, outbox/inbox and reliable adapter |
| Recover a long-lived business process | Owning process manager and selected durable scheduling adapter |

A hook is an explicit capability with a purpose, owner, order, failure result,
and permission boundary. It is not an unrestricted global callback registry.
Authorization and business invariants cannot be delegated to optional notification
hooks.

Observation `watch` and `load` may coalesce changes and operate on latest state.
They are appropriate for replaceable state or an invalidation hint that causes a
read of authoritative state. They cannot be the sole source for incremental
durable projections, Work dispatch, billing, audit, or access revocation.
A durable subscriber may publish its resulting current state into Observation
after its durable checkpoint commits.

This is a deliberate semantic distinction, not a requirement to add durable
delivery to Observation. Browser use needs its own qualification; Node behavior
does not prove browser parity.

## Shared mechanisms and independent products

Orchestrator owns Team, Work, Task, assignment, Run, project-owned Execution
Directory registration/materialization, and orchestration placement/binding
intent. Agent Runtime owns actual execution, sandbox, and process resources
under the [runtime boundary](runtime-boundary.md). Platform invokes Orchestrator
capabilities through the public API/SDK and versioned managed lifecycle/authority
contracts. It does not implement a second task engine or write Orchestrator
storage.

Platform retains its own customer, commercial, product-project, admission, and
deployment policy. Its product authority adapter is one selected deployment
integration. Standalone Self-Hosted selects its independent authority and must
operate without a Platform endpoint or private package registry.

The [companion Platform proposal in PR #55](https://github.com/agent-teams-ai/agent-teams-platform/blob/a4d47e1c27c3c1efc0e94f770fc9064b0bc17bfc/docs/architecture/platform-orchestrator-boundary.md)
records the hosted product relationship and proposed exact integration contracts.
The link pins the reviewed proposal, not merged Platform authority. Each product
can release independently; a managed composition binds compatible contract and
capability versions explicitly. A shared mechanism must not force standalone
Orchestrator to deploy Platform or update both products together.
[The research coverage](../research/collaboration-hierarchy-and-workspace-review-2026-10-22.md)
records the evidence, pending Platform adoption, and remaining product choices.

Reusable libraries may own concrete mechanisms shared by real consumers: OIDC
validation, provider administration adapters, the selected relationship-
authorization client and its conformance suite, transport primitives, and Get
Modular itself. OpenFGA remains the candidate described in
[OD-012](../open-decisions/OD-012-identity-authorization-tenant-isolation.md); this composition
contract neither selects the IAM stack nor requires speculative package
extraction. Product permission names, role policy, membership lifecycle, domain
aggregates, repositories, and transactions remain with their owners. Similar
fields do not justify a shared `Tenant`, `Project`, `Principal`, or `Task` domain
package.

For a concrete mechanism already expected to serve both products, follow the
organization's [library-first rule](https://github.com/agent-teams-ai/.github/blob/main/docs/engineering-quality-standard.md#library-first-design-and-deliberate-evolution):
design one reusable library and contract from the start, and validate it with
disposable consumers and at least one real consumer in the same delivery.
Do not first duplicate the mechanism in both products while waiting for a
second implementation. This does not authorize speculative packages, a shared
business domain, or a universal IAM framework; the named owners and actual
repeated need still determine the boundary.

A shared provider adapter does not imply one remotely mandatory authorization
service. Each product/process supplies its own policy through narrow ports and
uses explicitly versioned contracts. This avoids both copied provider plumbing
and a distributed application that can only change all services together.

## Activation and existing implementation

ADR-0117 preserves the mandatory framework choice. Production activation is pending
the [module foundation gate](implementation-readiness-gates.md#module-foundation-before-business-expansion).
ADR-0123 selects the current exact Core/Assembly pair and CMS snapshot. Actual
production materialization and runtime, scale, browser and complete source
conformance still require their owning evidence.

At reviewed main `2526abd0080782a2ff9627cfbf0624ee7396af76`, the materialized
`agent-context/sandbox-manifest/composition/feature-module-factory.ts` remains a
known migration seam. `packages/platform/local-host-control` also requires
classification of actual independently assembled seams; pure utilities do not
automatically need entries. New source from concurrent materialization must be
included in the same inventory before activation. Neither package receives an
implicit permanent exemption.

Required consumer evidence includes:

- source inventory and exact adoption scope with no second production resolver;
- complete nested visibility, direct-parent assembly, republication, and cycle
  checks from the existing source classifier;
- `isolate`, per-root `smoke`, an independent `checkWiring` oracle,
  `checkNamespaces`, and `checkModuleLayout` integration;
- contract suites for alternative implementations, including fakes;
- preparation failure with zero factory calls, attempt isolation, cancellation,
  startup failure, and resource handoff/cleanup;
- supported-toolchain growth and exact packed-artifact tests.

`checkModuleLayout` validates supplied source facts; it is not an import parser.
Foundation remains the source/dependency policy engine. A second handwritten
parser or module framework is not the migration plan.
