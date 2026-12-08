---
id: ADR-0122
type: adr
status: accepted
owner: platform/persistence
summary: Select MikroORM for TypeScript/PostgreSQL persistence with explicit metadata and transaction-scoped RLS.
approved_by: product-owner
accepted_at: 2026-12-07
supersedes:
  - ADR-0052
superseded_by: []
related:
  - ADR-0025
  - ADR-0047
  - ADR-0049
  - ADR-0050
  - ADR-0114
  - OD-003
  - architecture.persistence
---

# ADR-0122: MikroORM PostgreSQL Persistence

## Context

ADR-0052 selected Drizzle as the default query and schema toolkit while the
architecture supported distinct SQLite and PostgreSQL persistence profiles.
ADR-0114 later selected native PostgreSQL for both local and server profiles,
removing the earlier two-dialect implementation requirement. The organization
subsequently selected MikroORM as the standard ORM for new TypeScript/PostgreSQL
application persistence in
[the central backend stack](https://github.com/agent-teams-ai/.github/blob/main/docs/backend-stack.md).

The product owner confirmed the local rollout order: Orchestrator first, Identity
after shared qualification, Platform when persistence is introduced, Runtime V3
only, and Account Gateway as an existing direct-pg exception for legacy code.
Review Router remains on Prisma and is outside this decision.

The technology selection is accepted. It is not evidence that a package version
or a production adapter has passed runtime qualification. The existing Sandbox
Manifest PostgreSQL adapter remains the behavior oracle until the replacement
passes the gates below.

## Decision

1. **Use MikroORM for new TypeScript/PostgreSQL application persistence.** Pin
   @mikro-orm/core and @mikro-orm/postgresql to the same exact, published
   stable version in the workspace catalog and frozen lock. At this decision's
   review, 7.2.13 is the newest compatible stable family; prerelease, dev,
   floating, RC and mismatched package versions are not allowed. Recheck the
   published package metadata and peer graph immediately before adoption.
   pnpm frozen installation with strict peer dependencies and the existing
   pnpm peers check must pass.

2. **Keep ORM metadata at the persistence boundary.** Use explicit
   defineEntity metadata. Do not add a reflection compiler, decorators that
   require emitted runtime metadata, a second schema generator, a generic ORM
   SDK or a repository inheritance framework. ORM types may appear in the
   Host's composition entry point and the owning persistence adapter; they must
   not enter domain, application, feature API or public SDK contracts.

3. **Keep connection and transaction ownership with the Host.** The Host owns
   the MikroORM instance and its PostgreSQL pool for the full Host lifetime.
   Each persistence operation forks an operation-scoped EntityManager with a
   cleared identity map. No global mutable EntityManager, per-agent pool,
   feature-owned pool, or second transaction owner is introduced. The adapter
   must use transaction-scoped session context (sessionContext: transaction)
   and set the authenticated app.tenant_id, statement timeout and lock timeout
   inside each transaction. Connection-scoped tenant state is not the default.

4. **Preserve the existing consistency contract.** Reads use read-only
   repeatable-read transactions. Mutations use read-committed transactions.
   Immutable manifest insertion, fingerprint reconciliation and outbox intent
   remain one atomic transaction. A repeated identical identity creates no
   second outbox event; different facts under the same identity conflict.
   Exact microsecond timestamps remain strings through mapping to
   timestamptz(6); JavaScript Date must not truncate the persisted value.
   Tenant RLS, restart recovery, rollback and unknown COMMIT outcomes remain
   mandatory behavior, not ORM implementation details.

5. **Preserve immutable SQL migrations.** Existing applied SQL migration files
   are not regenerated or rewritten by an ORM schema generator. The Host-owned
   elevated migration pool may continue to execute the existing owner-role DDL
   migration through pg; this is a narrow migration-only native exception.
   Ordinary manifest reads and writes must not use direct-pg CRUD after the
   qualified replacement. The feature does not own or close the migration pool.

6. **Treat query parameter formatting as a known limitation.** MikroORM
   7.2.13's SQL connection formats query values into SQL text before execution;
   this is not the same as sending PostgreSQL protocol bind parameters.
   See [upstream issue #8001](https://github.com/mikro-orm/mikro-orm/issues/8001).
   Do not claim true bind-parameter or named-prepared-statement behavior for
   this path. The Sandbox Manifest contract does not depend on stable statement
   identity or named prepared statements. Query, query-parameter and slow-query logging must remain disabled unless a
   custom logger demonstrably redacts SQL text and values. Qualification must
   verify safe value escaping, tenant isolation and logging behavior. If a
   consumer later requires true bind parameters or stable prepared-statement
   identity, treat that as a blocker for that consumer rather than silently
   patching MikroORM or weakening the requirement.

7. **Require executable qualification before replacing legacy code.** The exact
   package family must pass strict TypeScript 7.0.2 with skipLibCheck false,
   Node.js 24 and 26 compatibility, and real PostgreSQL integration tests. The
   tests must cover current-tenant RLS and cross-tenant denial, reused pooled
   connections, concurrent idempotent writes, atomic outbox, rollback,
   commit-acknowledgement loss and same-identity reconciliation, restart,
   exact microseconds, connection termination and recovery, logging and the
   immutable migration path. Existing positive and negative tests and branch
   protections remain intact. If any invariant fails, keep the bounded direct-pg
   implementation and publish the failure evidence; do not force the ORM into
   production by weakening checks.

## Consequences

- New TypeScript/PostgreSQL persistence has one centrally selected ORM and
  explicit feature-local metadata.
- The Host retains one owner for ORM, pool and transaction lifetime. Domain and
  application contracts remain persistence-independent.
- The existing immutable SQL migration remains the only direct-pg exception
  for this feature; the PostgreSQL driver itself continues to use pg.
- The known SQL parameter-formatting behavior is documented and must be
  considered in logging and statement-observability decisions.
- Runtime qualification and the Sandbox Manifest adapter replacement are
  separate implementation work. This ADR does not certify them as complete,
  install MikroORM fleet-wide, or authorize unrelated repository migrations.

## Rejected alternatives

- **Continue Drizzle as the default ORM:** superseded by the owner-selected
  central MikroORM standard and the move to one PostgreSQL dialect.
- **Replace Drizzle with Prisma, TypeORM or another query builder:** creates a
  competing persistence standard without an owner-approved requirement.
- **Keep direct-pg CRUD beside MikroORM:** duplicates ordinary query and mapping
  ownership. Direct pg remains only for the narrowly scoped immutable DDL
  migration and as a temporary behavior oracle until qualification passes.
- **Create a universal ORM SDK, base repository or per-agent connection pool:**
  adds a second abstraction and resource owner without removing a proven
  capability boundary.
