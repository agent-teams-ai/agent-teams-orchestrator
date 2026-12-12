---
id: ADR-0123
type: adr
status: accepted
owner: architecture/composition
summary: Adopt current shared artifacts before implementation while keeping persistence mechanisms behind owned ports.
approved_by: product-owner
accepted_at: 2026-12-11
related:
  - ADR-0113
  - ADR-0117
  - ADR-0118
  - ADR-0122
  - architecture.composition
  - architecture.persistence
  - architecture.repository-tooling
  - architecture.sdk-transports
  - architecture.implementation-readiness-gates
---

# ADR-0123: Current Shared Artifacts and Replaceable Persistence

## Context

On 11 December 2026 the product owner explicitly required the latest shared
versions before further implementation and a persistence architecture that can
replace MikroORM without rewriting business behavior. The owner also requested
a maintained repository template connected to the shared component owners.

The repository already installs the newer Get Modular cohort for independent
Manifest Hosts, while its active architecture still directs future production
composition to the older Core/Assembly 0.5.0 selection. Keeping both as current
instructions would recreate a migration immediately after implementation.

## Decision

### Current artifact selection

Use the current reviewed stable artifacts for new or changed foundation work.
This decision updates only the module artifact and Consumer Module Standard
selection fields inherited from ADR-0113/0117. Their historical bodies, FMS v1.1
identity, ownership, authoring budgets and readiness obligations remain intact.

- Select Core and Assembly **0.8.0** as the exact pair.
- Select the complete Consumer Module Standard at Get Modular commit
  `9ead0ae89e8907486f75cf55c8da532fbb235db3`, document Git blob
  `daa5695bc70bf257721595b936d96f0e9fa54d3c`, 88,337 bytes, SHA-256
  `c54d74ee921f892c0982c7551402e4dcc9b17b5ec10e0d8e5ea191b8756df7e3`.
- Retain the actual six-package development cohort, peer closure and artifact
  receipts in the [composition profile](../architecture/composition-and-dependency-injection.md#foundation-reconciliation--11-december-2026).
  New runtime use still needs an actual owning capability and its qualified
  consumer profile. Public availability alone does not install the lifecycle
  kernel, EF, LMU, Sync Foundation or another optional runtime package.
- Keep engineering tools and Docs at the exact versions in the manifest,
  catalog and native lock, as recorded by the [tooling adoption](../architecture/repository-tooling.md).
  Qualify the current package bytes and protected central admission before
  claiming completion. A rejected producer contract requires its reviewed
  central successor, not a permanent older-version fallback.

The complete capability/target transition in ADR-0118 remains proposed. This
bounded approval selects the foundation artifacts; it does not certify a
production Host, complete the five business gates, or expand ADR-0103's scope.
No runtime graph is deemed migrated merely because its dependencies install.

### Replaceable persistence

MikroORM remains the selected PostgreSQL adapter implementation under ADR-0122.
The owning feature defines a narrow persistence port in its application layer.
That port carries detached owner-defined values, results and error semantics.
Domain, application, feature API and public SDK contracts contain no ORM entity,
EntityManager, query builder, filter type, decorator or lazy collection.

The adapter maps entities and errors, applies authenticated tenant scope, and
owns each operation's transaction. Atomic mutation plus outbox intent remains
one adapter operation. Preserve SQL migrations, RLS, idempotency, conflict and
unknown-commit semantics when replacing the library. The Host owns pools and
selects adapters at its technical composition boundary.

The Host-only module factory may accept MikroORM and migration resources; this
does not make them feature API dependencies. Replacing the ORM changes that
adapter, its Host binding and dependency closure. The application port, domain,
use cases and public API remain stable when their behavior contract is stable.
Use the existing [Manifest example and migration route](../architecture/persistence-boundary.md#adapter-local-mikroorm).

Do not create a generic ORM facade, a second Unit of Work or a repository
inheritance framework. Source checks must reject value imports, type imports,
type re-exports and import-type queries that cross these boundaries. A second
adapter must pass the same owner behavior suite, including real PostgreSQL
consistency and isolation cases where applicable.

### Shared owners and maintained examples

The Universal SDK standard applies through the existing
[Service profile](../architecture/sdk-and-transports.md#universal-sdk-service-profile-alignment).
Sync Foundation supplies qualified client synchronization mechanisms; it does
not own Orchestrator commands, authorization, receipts or durable business work.
Shared gaps belong to their existing library owners.

A starter is a maintained consumer of these mechanisms. Its own artifact pins,
real feature journey, packed independent consumers and renamed-copy checks must
be refreshed when a selected producer or central contract changes. Keep central
standards canonical and project-specific decisions local. A usable template
does not establish every copied project's product readiness.

## Consequences

- Future implementation starts from one current module selection and exact
  tested tool versions. Historical receipts remain bound to their original
  commits and artifacts; current checks must establish current results.
- ORM replacement is concentrated at persistence and composition boundaries.
  It still requires implementation and data/transaction compatibility work;
  abstraction does not make a new database or ORM automatically equivalent.
- Upstream defects discovered by the real starter must be fixed and released by
  their owners before the affected public bootstrap path is called qualified.
- Target-specific lifecycle, native execution, security and business admission
  remain explicit prerequisites; this decision does not mark them passed.

## Rejected alternatives

- Leave old active pins for the first implementation: contradicts the owner's
  requirement and creates immediate dependency migration work.
- Accept the whole proposed foundation ADR as part of a version update: would
  conflate artifact selection with unfinished production capability admission.
- Expose ORM types or add a universal persistence framework: the first spreads
  migration cost through business code; the second duplicates library concerns.
- Copy shared implementation into a template: creates another mechanism owner
  and prevents producer fixes from reaching ordinary consumers.
