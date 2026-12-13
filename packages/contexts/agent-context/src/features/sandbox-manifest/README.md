---
id: feature.agent-context.sandbox-manifest
type: feature
status: accepted
owner: agent-context
summary: Register and read immutable sandbox context source references with current scoped authority.
related:
  - ADR-0103
  - ADR-0121
  - ADR-0122
  - OD-012
  - OD-043
  - domain.contexts.agent-context
---

# Sandbox Manifest

## Scope

[ADR-0103](../../../../../../docs/decisions/0103-first-sandbox-runtime-migration-slice-admission.md)
admits immutable sandbox context manifests. The manifest records exact Workspace,
AgentProfileVersion and RunPolicySnapshot references with opaque instruction and
optional Work snapshot references. These facts do not grant filesystem or runtime
authority. General prompt compilation, memory and provider configuration are deferred.

## Public surface

The package exports `SandboxManifestApi.getManifest`. The module entry point
exposes `createSandboxManifestFeature`, which assembles that API and the Host-only
`seedManifest` bootstrap use case. No public mutation RPC is admitted. Inputs and
authenticated scope are copied before authorization can suspend; current authority
is checked before every read or seed, including repeated identities.

## Owned behavior and invariants

`agent-context.manifest-identity-immutable` protects one canonical manifest name
and its exact immutable facts. Foreign project references, raw paths, undeclared
payload fields and malformed exact times fail validation. Identical registration
reconciles without another outbox event; changed facts under the same name conflict.

## Application use cases and ports

`createManifestApi` depends only on authorized read access. The separate registration
use case owns validation and authorized seeding. `ManifestAuthorization` supplies
current scope authority; `ManifestStore` is feature-owned. Domain fingerprints
contain explicit immutable facts and no persistence or transport DTO.

[`ManifestStore`](application/ports/manifest-store.ts) also records the observable
replacement contract: scoped detached reads, immutable idempotent registration,
atomic outbox intent and same-identity recovery after an uncertain commit.
Application factories take that port, not an ORM session or ORM repository object.

## Adapters and composition

The Host owns the MikroORM instance and its PostgreSQL pool for the Host
lifetime, plus a separate elevated migration pool. The feature uses explicit
adapter-local metadata and an operation-scoped EntityManager with transaction-
scoped tenant RLS. The only direct-pg path is the immutable owner-role DDL
migration; ordinary reads and writes use MikroORM under
[ADR-0122](../../../../../../docs/decisions/0122-mikroorm-postgresql-persistence.md).
ORM types do not enter the public feature API. No provider SDK dependency enters
this feature.

Each feature activation retains its originally selected Host resources and
port receivers. The returned feature and its read API are closed handles;
creating another activation does not change the old migration pool or store.
Current authority still evaluates every operation. Neither handle owns or
closes the borrowed Host resources.

`./module` is the technical Host composition surface; its ORM inputs must not be
reexported through the root API or `./api`. A future qualified library change
replaces the persistence adapter and its Host/composition binding while retaining
the application port and use cases. Follow the
[replacement workflow](../../../../../../docs/architecture/persistence-boundary.md#replacing-the-persistence-library)
and the existing native contract cases; a generic ORM facade is unnecessary.

The workspace carries a declaration-only patch for
`@mikro-orm/core@7.2.13`'s `CleanTypeConfig` mapping so strict exact-optional
TypeScript checking accepts the published declarations. It removes
`undefined` from the mapped optional property type; it changes no runtime or
SQL behavior and should be removed when an upstream stable release includes the
fix.

## Persistence and concurrency

The feature-owned consistency contract below applies
[ADR-0050](../../../../../../docs/decisions/0050-capability-owned-hosted-concurrency.md)
and [ADR-0078](../../../../../../docs/decisions/0078-federated-consistency-evidence-gate.md).
These stable identities do not claim installation of a global consistency gate.

| Capability                                | Invariant                                   | Strategy and conflict scope                    | Durable write path                                                               |
| ----------------------------------------- | ------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------------------------------- |
| `agent-context.register-sandbox-manifest` | `agent-context.manifest-identity-immutable` | `unique-admission`, exact scoped manifest name | Host `seedManifest` -> registration -> `ManifestStore.seed` -> owner transaction |

One READ COMMITTED transaction inserts the immutable row, verifies the authoritative
fingerprint after conflicting insertion, and records `SandboxManifestCreated`
outbox intent only for a new row. PostgreSQL uniqueness arbitrates concurrent
instances. Exact microsecond time survives SQL conversion, including before 1970.
Queries use REPEATABLE READ READ ONLY transactions. Migration affects this
capability's `agent_context` schema and remains a separately governed operation.

## Failure and recovery

Outbox failure rolls back the manifest. A lost COMMIT response returns safe
`UNAVAILABLE`, discards that connection, and requires reconciliation with the same
manifest identity and facts. The adapter does not replay an unkeyed mutation. MikroORM 7.2.13 formats query
values into SQL text rather than sending true PostgreSQL bind parameters; query,
query-parameter and slow-query logging therefore remain disabled unless a
custom logger redacts SQL text and values. This upstream limitation is
documented in ADR-0122 and is not prepared-statement or bind-parameter support.
Invalid stored facts fail closed. Outbox publication and production deployment
qualification are outside this bounded implementation.

## Verification

Run `RUN_CONTEXT_OBSERVATION_PG=1 pnpm --filter @agent-teams/agent-context test`
after building the package. The typed tests own an isolated PostgreSQL 16 cluster,
restart it, and remove only their own state. Each private consumer binds the exact
locally packed tarball SHA-512 into its file lock before a frozen offline install;
registry dependency integrities remain committed and unchanged. Default tests skip
the explicit infrastructure suite when that environment flag is absent.

| Evidence         | Executable assertion                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Unique admission | Concurrent identical seeds produce one row and one outbox intent; changed facts conflict                                  |
| Authority        | Raw-path and undeclared payload rejection; current authorization and forced RLS; held authorization preserves entry scope |
| Tenant reuse     | One ORM connection runs a foreign-tenant read followed by an authorized-tenant read without leaking transaction context |
| Durability       | Actual PostgreSQL restart retains exact facts and timestamp                                                               |
| Faults           | Outbox trigger failure rolls back; applied COMMIT with lost acknowledgement reconciles without another event              |

These assertions establish the local MikroORM adapter behavior. Hosted deployment,
public mutation Operations and broader context features remain unqualified.

### Private summary authority contract

[ADR-0121](../../../../../../docs/decisions/0121-first-server-manifest-summary-profile.md)
selects the bounded first summary policies. Run
`pnpm --filter @agent-teams/agent-context test:summary-contract` for its private
TEST contract. The existing `specs:model` route includes this command, and the
package's strict test project covers every colocated helper and case.

The [original 14 cases](../../../tests/features/sandbox-manifest/summary-contract.test.ts)
retain their complete corpus. A [shared TEST helper](../../../tests/features/sandbox-manifest/summary-candidate.ts)
preserves the same maintained summary function and real `getManifest` path.
The [authority cases](../../../tests/features/sandbox-manifest/summary-authority-contract.test.ts)
exercise a private adapter to the existing `ManifestAuthorization` port.
It captures the trusted invocation before suspension and matches the returned
invocation, receiver, Target, authority incarnation, caller, scope and resource.
Source and projection evidence must agree with a separate current source
observation; refusals, uncertainty and elapsed original deadlines withhold output.
Provider-held objects cannot change an already captured decision during an await.

The final-disclosure cases first complete the real read and contribution, then
return a foreign binding from either the final decision or its current-source
observation. Every invocation component is checked against a literal
no-disclosure expectation. The actual read and final authority calls remain
observable through the existing feature API.

Candidate field names and arbitrary clock ticks are TEST vocabulary, not an
accepted wire schema or a production freshness duration. Observations come from
controlled test callbacks; no authentication, grant source, provider transport,
atomic cross-owner disclosure or human-presence mechanism is qualified. Caller
human/session labels cannot replace a current grant. Selecting B in the fixture
tests original A request affinity only, not canonical publication or owner fencing.
The remaining [OD-012 contracts](../../../../../../docs/open-decisions/OD-012-identity-authorization-tenant-isolation.md),
[OD-043 implementation](../../../../../../docs/open-decisions/OD-043-extension-lifecycle-catalog-and-hot-update.md)
and common foundation, role, presence and production profile gates remain open.
