---
id: architecture.feature-module-standard
type: architecture
status: accepted
owner: architecture
summary: Orchestrator adoption profile and local extensions for the organization Feature Module Standard v1.1, with gated activation of new constructs.
related:
  - ADR-0117
  - ADR-0012
  - ADR-0037
  - ADR-0038
  - ADR-0042
  - ADR-0047
  - ADR-0051
  - ADR-0060
  - ADR-0075
  - ADR-0093
  - ADR-0098
  - ADR-0113
  - ADR-0114
  - architecture.deployment-profiles
code_anchors:
  - enforcement: required
    pattern: architecture/feature-module-standard-profile.json
  - enforcement: required
    pattern: architecture/source-dependency-policy.schema.json
  - enforcement: required
    pattern: architecture/source-dependency-policy.yaml
  - enforcement: required
    pattern: scripts/architecture/validate-feature-module-standard-profile.mjs
  - enforcement: required
    pattern: scripts/architecture/validate-package-topology.mjs
  - enforcement: required
    pattern: tooling/architecture-conformance/scripts/check-package-topology.mjs
---

# Orchestrator Feature Module Profile

## Adoption

Agent Teams Orchestrator adopts the immutable organization
[Feature Module Standard v1.1](https://github.com/agent-teams-ai/.github/blob/main/docs/architecture/feature-module-standard/v1.1.md).
The standard identity is `agent-teams.feature-module-standard`, version `v1.1`,
with SHA-256
`cfa088ef7396139554fe5e3bcc839271b23299c6b60c569a3a7f1cd7c9f0bc6c`
and Git blob `bd949a9a670862fea851a7791fce772fdef3b4fc`.

The machine-readable adoption is
[`architecture/feature-module-standard-profile.json`](../../architecture/feature-module-standard-profile.json).
ADR-0113 accepts this version and supersedes the v1 adoption in ADR-0098.

The organization standard owns universal feature ownership, layer
responsibilities, dependency mechanisms, test ownership, shared-code policy,
and extraction criteria. This document owns only the Orchestrator mapping,
technology extensions, stricter constraints, and enforcement coordinates.

There are no deviations from `v1.1`. A future deviation requires a repository
architecture decision and a complete machine-readable deviation record. A
successor organization standard does not apply until Orchestrator explicitly
adopts it.

Version 1.1 is a compatible minor: its new requirements apply to declared
sub-features, republication edges, and composition contracts. Their current
inventories are empty and their materialization is blocked as described below.
Adoption does not declare an unimplemented semantic checker complete.

The owner's full-foundation direction now requires implementation of these
enforcement capabilities before broad feature expansion, rather than keeping
nesting absent indefinitely. The [common foundation cards F1–F3](composition-and-dependency-injection.md#common-foundation-task-cards)
join the current shared FMS kernel/runner, existing source inventory and Get
Modular layout/conformance checks. Activate the first real nested constructs in
the same change as their source-derived rejecting fixtures and required-runner
identities. Shared FMS rules own visibility, direct-parent assembly and one-level
republication; a local parallel parser or alternate feature standard is not the
implementation. The GM/CMS runtime transition remains proposed in ADR-0118.
The separately authorized compiler/tooling candidate follows the current
[ordinary Docs validation route](repository-tooling.md#current-validation-limits).
A future managed migration requires its separately qualified owner route; this
tooling work does not activate nesting.

## Scope mapping

The standard's abstract hierarchy maps to Orchestrator as follows:

```text
repository
  -> workspace package with one cataloged architectural role
      -> src/features/<feature>/ capability slice
          -> role-appropriate internal layers
              -> operations and behavior
```

Production roots are `packages/**` and thin executable applications under
`apps/**`. Repository tooling under `scripts/**` and `tooling/**` is outside the
production feature-ownership scope and follows the repository-tooling
architecture instead.

Every materialized production package MUST contain at least one real source file
under `src/features/<feature>/` and one colocated feature `README.md` with
`type: feature`, `status: accepted`, and a reference to the package owner
document. Package assembly files do not satisfy this gate.

A package-level `src/` may contain only:

- the curated public package entry point;
- package composition that wires feature public entry points;
- context-level Published Language and migration assembly that index
  feature-owned artifacts without redefining them;
- generated artifacts under an explicitly isolated generated directory;
- narrowly scoped package primitives accepted by an architecture decision.

A bounded context, workspace package, feature, Get Modular Assembly entry, and
deployable service are different boundaries. A feature owns a cohesive
capability; a GM entry exists only for an independently wired implementation
seam. Fixed helpers remain ordinary imports. Neither a feature nor a GM entry
automatically becomes a package or a deployed service. ADR-0114 and the
[service role map](deployment-profiles.md#service-role-map) select coarse process
boundaries; ADR-0114 selects their private gRPC/Dapr invocation profile. Apply
those boundaries from first production materialization rather than deferring
them until a later extraction. New boundaries still require an accepted owner
and a concrete scaling, deployment, or isolation need. Do not create one service
per feature, endpoint, or class.

Foundation-owned terminal cleanup evidence under the exact
`.foundation-retired-evidence-` directory is transaction evidence rather than
production source and is excluded from topology inventory. No other hidden
directory receives that exclusion.

### Workspace layout

```text
packages/
  contexts/
    work-coordination/
      package.json
      src/
        features/
          task-model/
          dependency-model/
          subscriptions/
          handoffs/
        published-language/
        composition/
          context-composition.ts
        index.ts
      tests/
        features/
          task-model/
        package/
  integrations/
    runtime-gateway/
      src/
        features/
          session-control/
          runtime-observation/
        composition/
          package-composition.ts
        index.ts
  platform/
    local-host-control/
      src/
        features/
          supervisor-bootstrap/
          host-discovery/
          component-lifecycle/
        composition/
          package-composition.ts
        index.ts
    eventing/
      src/
        features/
          outbox-relay/
        composition/
          package-composition.ts
        index.ts
  sdk/
    orchestrator/
      src/
        features/
          teams/
          tasks/
        composition/
          package-composition.ts
        index.ts
```

Application executables remain thin composition roots under `apps/**`.
`apps/local-supervisor` composes technical local-host-control features and
OS-specific adapters but contains no bounded-context domain or application
behavior. `apps/cli` composes the public SDK and, for explicit host
administration commands, a separate narrow local-host-control client.

`packages/sdk/**` is reserved for supported distributable client libraries.
Executable clients belong in `apps/**`. Protocol clients used only by one
integration remain inside that owning adapter. A generic top-level client
package family is not created preemptively.

### Feature layout

The standard's role-oriented feature layout maps to TypeScript directories:

```text
features/task-model/
  README.md
  contracts/
    control-api/
    published-language/
    integration-events/
  domain/
    aggregates/
      task/
        task.ts
        task-id.ts
        task-dependency.ts
        events/
    services/
    policies/
    specifications/
    errors/
  application/
    models/
    use-cases/
    policies/
    ports/
      inbound/
      outbound/
  adapters/
    inbound/
    outbound/
      persistence/
        schema/
        migrations/
  composition/
    feature-module-factory.ts

tests/features/task-model/
  contract/
  integration/
  adapters/

tests/package/
  packed-consumer/
```

`task-model` owns every mutation of the `Task` aggregate, including assignment
when assignment is part of the Task invariant. A UI action or verb is not
automatically a separate feature.

Focused white-box unit tests are colocated as `*.test.ts` or `*.spec.ts`.
Feature contract, integration, adapter, persistence, and conformance tests live
under `tests/features/<feature>/`. Package export, declaration,
packed-artifact, and black-box consumer tests live under `tests/package/`.
A generic detached `tests/unit/` tree is prohibited because it loses feature
ownership.

Colocated tests are compiled by a separate no-emit test configuration and are
excluded from production builds and published artifacts. That configuration is
created with the first TypeScript test, not as empty scaffolding.

Role-specific feature layouts may be smaller:

```text
packages/contexts/work-coordination/src/features/task-sync/
  contracts/
  application/
  adapters/outbound/jira/
  composition/feature-module-factory.ts

packages/contexts/work-coordination/tests/features/task-sync/

packages/platform/eventing/src/features/outbox-relay/
  contracts/
  ports/
  implementation/

packages/platform/eventing/tests/features/outbox-relay/

packages/sdk/orchestrator/src/features/teams/
  contracts/
  client/
  mappers/

packages/sdk/orchestrator/tests/features/teams/
```

These are examples, not ceremonial templates. A directory exists only for real
owned artifacts.

Business features follow the aggregate placement and behavior rules in the
[Full DDD modeling standard](../domain/modeling-standard.md). Platform,
integration, SDK, host, and tooling features do not invent ceremonial domain
layers.

## Nested features and composition contracts

The accepted v1.1 model permits a real child capability at exactly
`<parent-feature-root>/features/<child>/`, recursively without a fixed depth
limit. A child shares the parent's bounded context and language. A capability
that needs independent external use or ownership should be evaluated as a
sibling or an explicitly extracted boundary. Nested directories are not a
scaffolding requirement.

The following rules govern activation of that model:

- A sub-feature is visible only to its parent and the parent's descendants.
  Other consumers use a curated ancestor surface. Nesting does not grant deep
  imports from outside the owning subtree.
- Only the direct parent assembles its direct children. Under ADR-0113 a static
  GM group mirrors that feature tree; the Host root imports top-level groups
  and its own entries rather than wiring a deep child directly.
- Republication is an explicitly declared re-export from one direct child,
  without behavior, mapping, or new types. An ancestor republishes one level at
  a time; republication cannot bypass visibility.
- The downward and lateral use graph is acyclic, including type-only edges.
  Upward contract use, assembly, and republication have distinct edge roles and
  are not folded into that use graph. Load-time dependency cycles between
  features remain independently prohibited.
- Composition contracts carry only composition-facing identifiers, descriptors,
  and value type declarations. They contain no business behavior, factories,
  concrete adapters, or leaked internal types. Only composition consumes them;
  domain, application, external contracts, and adapters do not import them.

The machine-readable `adoption.constructs` records `sub_features`,
`republications`, and `composition_contracts` as empty arrays with activation
`blocked-until-enforced`. The profile gate rejects any nonempty inventory or
activation change. It also inventories materialized production package source
and rejects nested `features/<parent>/features/` roots and conventional
`composition/<name>.contracts.*` files at feature and Host/package `src` roots,
even if the inventory remains empty. These are activation checks, not a complete
parser for nested
visibility, republication, assembly ownership, or edge semantics.

Before the first such construct is materialized, the same reviewed change must
extend the scoped classifiers and inventories, enforce those semantic rules,
and add valid and invalid regression fixtures for visibility, direct-parent
assembly, republication, and both cycle policies. Only then may it replace the
blocked activation state and declare actual constructs. Existing package,
dependency, readiness, and materialization gates remain required.

The selected Foundation and FMS tooling in [`package.json`](../../package.json)
replace the historical flat v1 quality reader with neutral
`architecture/foundation/quality-source-topology.json`, generated through the
public FMS mapper from this exact v1.1 primary authority and the materialized
catalog. Its input hashes and required adapter preserve the same
production, excluded, source and test scope. Empty construct inventories,
blocked activation and physical source restrictions remain until full nested
semantic enforcement is implemented; a newer quality reader does not implement
that separate gate. The
[repository-tooling architecture](repository-tooling.md#source-coverage-adoption)
owns the selected pins, actual Host evidence and remaining main/admission checks.

## Local extensions

### Package identity and materialization

[`architecture/package-catalog.yaml`](../../architecture/package-catalog.yaml)
is the default-deny authority for production package identities, roles, paths,
names, and owner documents. A proposed owner reserves a name and path but cannot
materialize production files.

An entry marked `state: deferred` in
[`architecture/package-materialization-policy.yaml`](../../architecture/package-materialization-policy.yaml)
remains non-materializable even when its owner document is accepted. The
topology validator and scaffolder both reject it. Reserved Fully Local entries
retain machine-readable `blocked_by` decisions. CI permits `allowed` only after
every listed gate is resolved and `decision` names the accepted ADR that
resolves OD-040. This starts implementation but does not qualify the Fully Local
deployment profile.

Deleting a reservation or policy, or substituting an unrelated ADR, is not a
valid bypass. A root-level `.gitkeep` may preserve an empty supported workspace
family without materializing a package; every other production file requires a
cataloged package boundary.

ADR-0038 owns the package catalog, ADR-0097 owns the separate materialization
policy, and ADR-0081 owns delegation to the versioned Foundation scaffolding
protocol. Foundation cannot invent a package identity, role, path, or owner.

After the package owner and first feature are accepted, use the reviewed
Plan/Apply flow:

```bash
pnpm architecture:scaffold-package -- plan --id <catalog-id>
pnpm architecture:scaffold-package -- apply --plan <saved-plan-path>
```

Review the immutable Plan between commands. After interruption, run
`pnpm architecture:scaffold-package -- recover`. The command sends the canonical
Orchestrator project, config, catalog, and Composition scope to Foundation; it
does not read Foundation journal bytes. Apply gives an already-pending scoped
recovery precedence over a new Plan. Recovery intentionally does not depend on
unrelated topology validity. A generated boundary does not pass CI
until the same change adds one real feature and the root project reference.

### Source dependencies and internal APIs

[`architecture/source-dependency-policy.yaml`](../../architecture/source-dependency-policy.yaml)
allows each production dependency by exact consumer, provider, and exported
subpath. A manifest dependency, role-compatible direction, or architecture-model
relationship does not grant a source import.

Cross-package relative, absolute, `file:`, wildcard, package-root, deep, and
package-alias bypasses are prohibited. Orchestrator policy owns package identity,
role, and allowed subpaths. Foundation independently checks physical boundaries,
ambiguous classification, runtime and type-only cycles, declared entry points,
and relative-import bypasses. Both gates must pass. Neither gate can widen the
other.

Each internal feature edge is declared once by package, consumer feature,
provider feature, and allowed internal surface. The policy is default-deny and
rejects cycles, unused edges, and ambiguous edges.

Only `domain/internal-api.ts` and `application/internal-api.ts` may expose sibling
feature internals. Domain code may consume only a sibling domain internal API.
Application code may consume domain or application internal APIs. Adapters reach
sibling features through their own application core; composition injects the
implementation. Internal APIs never expose repositories, aggregate
implementations, adapters, containers, or framework types.

### TypeScript package publication

Every materialized TypeScript library exposes built ESM and declaration targets
under `dist/**`, declares `"type": "module"`, and gives every non-null exported
subpath both `types` and ESM `import` targets. Source-only exports are prohibited.

Each package manifest provides blocking `check`, `typecheck`, `build`, and `test`
scripts. Root gates run them without `--if-present`. The build is tested through
the real root export, a declaration consumer, and an isolated packed-artifact
consumer. Root TypeScript project references contain every materialized package
exactly once after path normalization. Directory, trailing-slash, and explicit
`/tsconfig.json` spellings resolve to the same package reference.

### Contract surfaces

Feature contract directories own their schema definitions. The context-level
`published-language` module is only a curated export and compatibility manifest;
it MUST NOT redefine or copy feature-owned schemas.

Every Orchestrator external contract surface starts with one explicit `v1`
schema family. Speculative `v2` directories, writers, adapters, and SDK models
are prohibited. ADR-0037 governs the compatibility and migration decision
required before a later major exists.

Public control `.proto` files and integration-event JSON Schemas are separate
feature-owned artifacts. Neither schema is generated from the other. Every
integration-event JSON Schema MUST have an event manifest covering ownership,
scope, authorization, privacy, ordering, delivery, retention, replay, payload
limits, and compatibility. The
[public contract standard](public-control-contracts.md) owns the exact wire and
compatibility rules.

An outbound integration-event adapter maps transport-independent publication
intent into the versioned public event schema and outbox record. The
[eventing and reliability standard](eventing-and-reliability.md) owns the exact
publication and delivery rules.

GM composition contracts describe in-process wiring, not an external DTO
family. Consumer-owned application ports, provider-owned APIs, public Protobuf
messages, and integration-event JSON Schemas keep their separate owners.
External transport adapters perform explicit mappings; GM descriptors,
containers, Dapr clients, gRPC contexts, and broker handles never leak into
application ports or public contracts. An ordinary in-process dependency does
not require serializing its values through Protobuf.

### Composition and dependency selection

[ADR-0117](../decisions/0117-reconcile-mandatory-module-composition.md) reconciles
mandatory use across applicable TypeScript package families with ADR-0113's
FMS v1.1 adoption. ADR-0123 updates only the current artifact/CMS selection. An independently
assembled SDK or integration capability is not exempt merely because it is not
a business context. Pure contracts and helpers need no artificial module. The
[foundation gate](implementation-readiness-gates.md#module-foundation-before-business-expansion)
requires actual seam inventory, migration, source checks and bounded qualification
before broad expansion. No new construct is activated by this reconciliation.

ADR-0123 selects the exact `@get-modular/core` and `@get-modular/assembly` 0.8.0
pair for static composition. GM descriptors, `implement`, `input`, `group`,
`entriesOf`, and `prepare({ modules })` belong to `composition/**` and composition
tests. Domain, application, public contracts, and adapters expose ordinary
typed APIs and consumer-owned ports. Fixed internal helpers remain imports;
an Assembly entry is justified by an independently wired capability rather
than by every class or use case.

There is one production assembly authority per Host role. Host composition
builds its declared graph and owns application resources, startup, readiness,
and shutdown. A gRPC inbound adapter invokes the already-assembled API and does
not build a parallel feature graph or own process availability. Cross-role
private calls use the selected Dapr boundary; typed local calls remain within
the role. Framework selection is accepted architecture; exact runtime versions,
materialization, and conformance still require their existing gates and the
new-construct activation gate above.

Replaceable internal implementations use consumer-owned ports selected by
composition. Dynamic extensions retain the adopted FMS constraints for validated
dependency graphs, immutable activation plans, exact provider bindings, and
explicit cardinality. Every dynamic dependency declares exactly one cardinality
in its contract. Selection of a concrete compiler, module-definition API,
and lifecycle remains subject to the owning extension decision under
[OD-043](../open-decisions/OD-043-extension-lifecycle-catalog-and-hot-update.md).
Static Get Modular adoption does not activate that mechanism or make it a default
for ordinary features.

Generic `module.ts` feature files, ambient `resolve()`, service locators,
parent-container fallback, registration-order semantics, and global mutable
registries are prohibited. Named composition files such as
`composition/<capability>.module.ts` do not introduce a generic feature-root
`module.ts`. A static GM Assembly entry, a future dynamic extension definition,
and an installed plugin artifact remain separate concepts.

The application composition root constructs context bridges, concrete adapters,
process resources, and lifecycle ordering.
Context migration assembly owns ordering, dependency validation, compatibility
checks, and one context migration entry point. Feature
schemas and dialect migrations stay with the owning persistence adapter.

### Durable workflows and transport direction

Durable process managers are owned by the feature or bounded context whose
business process they coordinate. Shared platform code may provide timers,
dispatch, persistence primitives, and test harnesses, but cannot become a
generic product workflow engine.

Create `application/process-managers/` only for durable, stateful business
processes owned by that feature. A generic `coordinators/` directory is
prohibited; ordinary coordination remains in named use cases.

When Temporal is used, direction remains relative to the application core:

```text
features/<feature>/
  application/
    use-cases/
    process-managers/
    ports/inbound/
    ports/outbound/
  adapters/
    inbound/temporal/
      workflows/
      activities/
      signals/
      queries/
    outbound/temporal/client/
```

The Temporal client is outbound because the application schedules or signals
work. Workers, activities, signals, and queries are inbound because Temporal
invokes the application. Shared connections and worker bootstrap may live in
platform or application composition; feature mappings and workflow contracts do
not.

A JetStream consumer and publisher are separate adapter roles even when they
share a connection. Direction follows who initiates the application capability,
not the eventual direction of bytes or response data.

Examples of the concrete adapter direction mapping are:

```text
adapters/inbound/http/
adapters/inbound/cli/
adapters/inbound/jetstream-consumer/

adapters/outbound/postgres/
adapters/outbound/jetstream-publisher/
adapters/outbound/agent-runtime/
```

### Integration and persistence ownership

A feature-specific external adapter is promoted to `packages/integrations/**`
only after proven cross-context reuse, an independent lifecycle or publication
surface, or a dedicated provider conformance surface. The integration package
may own protocol clients and mappings, but it MUST NOT own the consuming
feature's business policy.

Platform persistence packages may expose technical drivers and transaction
primitives. Context-owned repository adapters, tables, migrations, inboxes,
outboxes, and projections remain inside the owning context. Within that context,
feature-specific artifacts stay with their owning feature as required by `v1.1`.
The [persistence boundary](persistence-boundary.md) owns the detailed rules.

### Runtime gateway ownership

`@agent-teams/runtime-gateway` is the accepted narrow AR integration boundary.
It owns the AR Published Language client, transport behavior, protocol mapping
primitives, and Runtime Published Language client and ACL conformance.
Provider-driver and provider-behavior conformance remain owned by AR.

The gateway is not a consumer-owned feature adapter. Every consuming feature
still owns the adapter from its application port to the gateway. The gateway
cannot import business contexts or define Team, Task, Run, Approval, or teammate
message semantics.

### Package surfaces

Bounded-context packages expose deliberately separate surfaces when applicable:

```text
./module       module factory and lifecycle
./api          provider-owned inbound application API
./published    Published Language and public read contracts
./contracts/*  external API and integration-event schemas
./testing      fixtures and context contract kits
```

Consumer-owned outbound ports remain private unless a separately packaged
adapter must implement one. That case may expose a narrow
`./spi/<capability>`; a broad `./spi` barrel is prohibited. Package exports
prevent imports of feature internals.

Allowed:

```ts
import { createWorkCoordination } from "@agent-teams/work-coordination/module";
```

Forbidden:

```ts
import { Task } from "@agent-teams/work-coordination/src/features/task-model/domain/task";
```

## Enforcement

The machine-readable adoption declares the gates that implement this profile:

- `pnpm architecture:feature-module-profile` validates the central identity,
  immutable digest, scope, local authorities, profile markers, and declared
  commands, and rejects activation or physical materialization of unsupported
  nested features and composition contracts;
- `pnpm architecture:topology` validates package identity, materialization,
  feature ownership, package surfaces, and source topology;
- `pnpm architecture:dependencies` rejects dependency-specifier bypasses;
- `pnpm architecture:conformance` runs the Foundation-backed boundary corpus.

`pnpm architecture:feature-module-profile:test` proves positive adoption and
negative identity, digest, scope, authority, deviation, command, and construct
activation cases. The profile check runs in `check:fast`; the check and its tests
run in the complete
`architecture:check` and root `pnpm check` gates.

The conformance harness in
`tooling/architecture-conformance/scripts/check-package-topology.mjs` invokes
the root topology validator against disposable rejecting package fixtures.
`architecture:topology` separately validates the checked-in repository.

The mandatory quality contract also runs the installed FMS Node runner over
every materialized production module selected by the existing quality topology.
The current Manifest and Local Host Discovery surfaces are explicit acceptance
inputs. New materialized modules must extend those inputs. A disposable copy
of the actual Manifest source verifies rejection of a forbidden domain-to-
composition type dependency and acceptance after restoration. This adds native
semantic enforcement without replacing the stricter source-policy and topology
checks. The nested construct activation guard remains unchanged until its
first real nested consumer is qualified.

Mechanical normalization retains the pinned standard identity, source-policy
scope, construct-activation inventory, and maintainability caps. Its review
binds before/after source hashes and finite AST/comment comparison for code;
JSON values and Markdown receive separate semantic review. A formatter pass
confirms layout, while the profile, topology, rejecting conformance, and full
native repository gates remain required.

Orchestrator claims adoption of Feature Module Standard `v1.1`, not universal
product correctness. Domain acceptance, security, reliability, deployment, and
release qualification remain separate repository-owned claims.
