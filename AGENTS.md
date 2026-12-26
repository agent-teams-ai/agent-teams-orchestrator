# Agent Navigation and Guardrails

**Live-update-first:** before applicable module design, implementation or review, read the [organization rule and maintained executable examples](https://github.com/agent-teams-ai/.github/blob/main/docs/engineering-quality-standard.md#live-update-first-start-here). Check the current example sources and qualification status before copying them; use LMU only for qualified target profiles and keep any temporary fallback explicit in the owning plan/ADR.

This file routes coding agents to canonical project knowledge. It is not a second
copy of the architecture.

For new or materially changed launch paths for finite external commands in maintained JS/TS code, follow the [shared node-or-bun rule](https://github.com/agent-teams-ai/.github/blob/main/docs/development-tools.md#node-or-bun-process-execution): use node-or-bun directly or an existing qualified runner that delegates the actual launch to it. A runner is qualified only if it preserves bounded stdout/stderr, timeout/cancellation and direct-child cleanup semantics, has real-process consumer tests on the target runtime, and does not reimplement those mechanisms. Select the Node/Bun adapter explicitly at the existing entrypoint; never autodetect. Exceptions are limited to capabilities outside the current contract (PTY, interactive stdin, live streaming, supervision, detached descendants/process-tree control, OS-specific or Electron/Host lifecycle); record the exact gap and existing owner. Develop reusable gaps upstream. Preserve existing Host custody, native qualification and trusted CI authority. Do not migrate unrelated code.

## Fast start

- [Organization Foundation-first vision](https://github.com/agent-teams-ai/.github/blob/main/docs/architecture/ecosystem-vision.md) — global product and shared foundation boundaries; preserve the existing module foundation and admission gates when planning implementation.
- [Universal SDK engineering standard](https://github.com/agent-teams-ai/.github/blob/main/docs/universal-sdk-standard.md) — required for SDK work; follow this repository's [Service profile and authoring route](docs/architecture/sdk-and-transports.md#universal-sdk-service-profile-alignment).
- [Offline client integration](docs/architecture/sdk-and-transports.md#offline-client-integration) — reuse Sync Foundation at its qualified boundary while preserving feature-owned commands, receipts, authorization and the existing queue owner.

- [Proposed shared research integration](docs/research/shared-research-integration-plan.md)

Read these before making any change:

1. [Documentation map](docs/README.md)
2. [Architecture overview](docs/architecture/overview.md)
3. [Open decisions](docs/open-decisions/README.md)
4. [Documentation standard](docs/standards/documentation.md)
5. Follow the documentation route below.

<!-- agent-teams-docs:route/v1 begin -->
Use [.agents/skills/docs-authoring/SKILL.md](.agents/skills/docs-authoring/SKILL.md) for documentation.
<!-- agent-teams-docs:route/v1 end -->

Use the single task router in [the documentation map](docs/README.md#navigate-by-task).
For plugin lifecycle and hot replacement, follow OD-043 and its reviewed
cross-repository research reference before proposing mechanisms. Read the
relevant source-backed patterns and critic dispositions; do not treat research
as runtime adoption or silently rewrite an approved ADR.
Do not preload every architecture document when a change touches one boundary.
Search stable IDs such as `ADR-0051`, `OD-004`, or
`domain.contexts.run-orchestration`, not only filenames.
Do not hand-copy frontmatter or bypass the ordered discovery, authoring,
reachability, impact, and repository-semantic checks.

The exact registry-pinned Docs Protocol command suite is the only document
writer and query engine. Start with `pnpm docs:info`, search with
`pnpm docs:find`, preview before every `pnpm docs:new -- --apply`, and use
`pnpm docs:doctor` before recovery. Mutation and recovery qualification runs
only in disposable fixtures, never against the real repository.

## Current phase

**Foundation only (owner direction, 14 December 2026).** Do not create or
expand business features, including Agent Context and Observation, or resume
frozen PR #174. Preserve admitted existing code. Work on architecture,
engineering tooling, shared-library adoption and isolated technical qualification.
Use the [foundation-only continuation](docs/architecture/composition-and-dependency-injection.md#foundation-only-continuation--14-december-2026),
[TypeScript Foundation template](https://github.com/agent-teams-ai/typescript-foundation-template)
and [organization contract-first and DX guidance](https://github.com/agent-teams-ai/.github/blob/main/docs/engineering-quality-standard.md#developer-experience-before-broad-module-and-plugin-adoption).
A reviewed, qualified Host composition is not authority to start product work.
Resume business implementation only on explicit owner direction.

Before selecting or changing backend technologies, read the
[shared backend adoption](docs/decisions/0114-canonical-backend-stack-and-distributed-role-adoption.md#shared-reference-and-local-adoption)
and [public HTTP Host boundary](docs/architecture/sdk-and-transports.md#public-http-host).
Follow the pinned central reference and local owners; do not copy the stack
catalog, update dependency pins implicitly, or include frontend choices.

The broader product remains in architecture definition. Introduce production
behavior only within an accepted owning boundary and its exact admitted scope.

The [implementation readiness record](docs/architecture/implementation-readiness-gates.md)
separates five broad business gates from the bounded
[ADR-0103 sandbox](docs/decisions/0103-first-sandbox-runtime-migration-slice-admission.md).
The sandbox retains its accepted scope and the applicable foundation, native
consumer and first-materialization prerequisites. Broader implementation still
requires its own admission; a passing shared-library fixture cannot establish
product readiness. Research, deterministic contract fixtures, diagrams and
disposable spikes may proceed while an applicable gate is in review.

When work depends on an unresolved choice:

1. name the owning open-decision ID;
2. present concrete alternatives and consequences;
3. wait for explicit product-owner approval;
4. record the outcome in a new or superseding ADR;
5. only then implement the affected production behavior.

Agents create ADRs as `proposed`. Only an explicit product-owner instruction can
change an ADR to `accepted` or `superseded`.

## Product boundary

The orchestrator owns multi-agent coordination: organizations, teams, projects,
work, runs, product messages, product approvals, governance, and provider-neutral
runtime observations and commands.

The `ar` runtime owns provider execution: runtime sessions, processes, resume,
reattach, recovery, capacity, technical permissions, sandbox enforcement,
provider bindings, leases, and private fences. The orchestrator stores opaque AR
references and its own projections; it does not mirror AR aggregates.

## Hard guardrails

The linked documents own the exact rules. This summary exists only to stop agents
before a high-cost boundary violation.

- Business behavior belongs to the owning bounded context and feature. Follow the
  [context map](docs/architecture/context-map.md) and
  [Orchestrator feature profile](docs/architecture/feature-module-standard.md),
  which adopts the organization Feature Module Standard v1.1.
- Distinguish a feature, nested feature, Get Modular entry/group, package, bounded
  context, and deployed service. Do not map them one-to-one. Only a direct parent
  assembles its children; external callers use declared ancestor republication.
  Add the required source checks with the first materialized nested constructs.
- Domain code is pure. Application code depends only on domain and declared
  ports. Adapters implement ports. See
  [dependency rules](docs/architecture/dependency-rules.md).
- Cross-context collaboration uses Published Language, integration events, or a
  consumer-owned port plus ACL. Never deep-import another context or write its
  tables.
- NATS, Temporal, AR, PostgreSQL, Electron, HTTP, provider SDKs, Dapr, and
  MikroORM remain adapters or composition concerns. Get Modular imports and
  descriptors remain in composition and tests.
- Public transport models, integration events, domain events, application models,
  and provider contracts are separate surfaces. See
  [public contracts](docs/architecture/public-control-contracts.md).
- Assume at-least-once delivery, partial failure, duplicated messages, ambiguous
  external outcomes, and only explicitly declared ordering. See
  [eventing](docs/architecture/eventing-and-reliability.md).
- Each bounded context owns its state, migrations, inbox, outbox, feed, and
  transaction boundary. There is no cross-context Unit of Work or distributed
  transaction.
- Full strategic and tactical DDD applies to business contexts with real domain
  complexity. Do not invent ceremonial aggregates in platform, SDK, integration,
  host, or tooling packages. See [the DDD standard](docs/domain/modeling-standard.md).
- Aggregate roots own transitions and invariants. Repositories persist aggregate
  roots; query services and projections serve reads.
- Production package paths and owners must be declared in
  [`architecture/package-catalog.yaml`](architecture/package-catalog.yaml).
  Proposed owners reserve topology but do not authorize production code.
- Plan modules within the blocking Foundation maintainability budgets. Product
  and repository-tooling source uses 500 effective lines per file, 150 per
  function, complexity 20, depth 4, and 5 parameters; tests and conformance
  harnesses use 800, 250, 30, 5, and 6. Split responsibilities before the gate,
  rather than adding a local lint exception.
- The selected Host assembles capabilities once through the exact Get Modular
  Core/Assembly `0.8.0` pair selected by ADR-0123. Meaningful composition seams use typed entries and
  static groups; private helpers stay direct imports. Never retain a parallel
  Awilix graph or reconstruct a remote role's features in transport service factories.
  Follow the [composition profile](docs/architecture/composition-and-dependency-injection.md),
  including its stricter authoring budgets and first-scope conformance requirements.
  ADR-0117 requires the same framework for applicable independently assembled
  capabilities in other TypeScript package families; private cohesive helpers
  stay ordinary code. The owner's 26 November direction requires the
  [full foundation plan](docs/architecture/composition-and-dependency-injection.md#full-foundation-implementation-plan),
  including all module and engineering capabilities, before broad feature
  expansion. Follow its common and target-specific qualification gates, including
  real nested source enforcement and representative hundreds-of-modules evidence.
  ADR-0123 records the owner's current-artifact and replaceable-persistence
  direction. ADR-0118 still proposes the complete capability transition;
  do not call static success full foundation completion. Source-built
  unpublished candidates may be qualified through the documented artifact lane.
  Do not create a second handwritten assembly path.
- Keep both convenient one-agent operation and enterprise execution within the
  [concurrent execution target](docs/architecture/deployment-profiles.md#concurrent-execution-target).
  Exercise independent Runs including concentrated load within one team and tenant.
  Qualify per-Run capacity separately. Follow the accepted
  [service role map](docs/architecture/deployment-profiles.md#service-role-map)
  and its Compose, Kubernetes, and native-local V1 mappings. A semantic
  mutation owner can have many qualified replicas; process lifecycle and AR
  execution custody remain separate ownership questions.
- V1 requires Managed SaaS, Standalone Self-Hosted, and native Fully Local under
  [ADR-0115](docs/decisions/0115-canonical-fully-local-v1-adoption.md).
  Reuse owned business implementations, contracts, and PostgreSQL migrations;
  select lifecycle and infrastructure adapters in composition. Required V1 scope
  does not resolve local implementation-start or release-qualification gates.
- Materialize each selected isolated role as a separate OS process with its first
  owning feature. Control Host to Team Topology S3 is the first stateful private
  boundary. Do not postpone the role to a later scaling milestone, create empty
  services, or hide it behind an in-process production fallback. Before the first
  role or new handler ships, complete the
  [placement record](docs/architecture/deployment-profiles.md#first-materialization-placement-record)
  and [blocking role gate](docs/architecture/implementation-readiness-gates.md#first-materialization-role-gate),
  including actual process/transport evidence and rejecting source checks in the
  required runner. Current documentation is not proof those checks exist.
- Private request/reply uses feature-owned Protobuf and standard gRPC through
  Dapr under [ADR-0114](docs/decisions/0114-canonical-backend-stack-and-distributed-role-adoption.md).
  Public clients use Connect; ordinary calls inside a role remain typed local
  collaboration. Durable JetStream handlers invoke owned application ports
  directly and receive no Dapr sidecar without a real RPC dependency. Do not
  introduce Moleculer, a custom registry/RPC bus, or incidental Dapr state,
  pub/sub, actors, jobs, or workflows on that path. Keep framework and wire types
  in adapters/composition, with explicit discovery, trust, admission, drain,
  retry, and recovery ownership.
- Define each application's input port and narrow trusted invocation profile
  without transport types. Connect, future GraphQL, and selected private RPC
  adapters map to that port. Keep composed queries behind owned query ports and
  ACLs, and follow the [additional API profile](docs/architecture/sdk-and-transports.md#additional-client-api-styles)
  for request caches, operation scopes, and first-materialization evidence.
- Native PostgreSQL is the selected authoritative SQL engine for local and
  hosted profiles. Reuse the PostgreSQL adapter family and context-owned
  migrations; keep local process and distribution management behind the Local
  Supervisor boundary. Desktop chooses a Target and uses its Host API, never
  direct SQL or a second authoritative local fallback. [ADR-0114](docs/decisions/0114-canonical-backend-stack-and-distributed-role-adoption.md)
  selects `embedded-postgres` behind the Supervisor component adapter. Exact
  artifacts and every released platform/capability require the [packaged PostgreSQL qualification](docs/architecture/local-host-lifecycle.md#packaged-postgresql-qualification),
  including Windows/macOS packaging and verified restore. Library selection and
  unrelated platform CI are not that evidence.
- The Local Supervisor manages local component availability only. It contains no
  orchestration domain and does not proxy normal public control traffic.
- SDKs contain contract, transport, and client ergonomics, never orchestration
  business rules or process ownership.
- Legacy code is a behavior oracle and adapter donor, not a source of domain
  boundaries. Migration keeps exactly one mutation owner.
- Authoritative exact values never use JavaScript `number`, SQL binary floating
  point, or JSON numbers. Follow the exact-value profile in
  [persistence](docs/architecture/persistence-boundary.md#exact-quantities-money-and-instants).
- Product identity and grant facts belong to the configured authority provider;
  each owning use case owns its authorization port and business invariants.
  Runtime, sandbox, capability, and technical permission enforcement belongs to
  `ar`.
- Trusted tenant scope comes from authenticated context and canonical resources,
  never from payload or workspace configuration. Untrusted content never becomes
  a command without a typed authenticated control boundary.
- Raw secrets remain inside secret adapters; other layers carry only `SecretRef`.
  Outbound HTTP crosses a controlled egress adapter. Follow
  [security architecture](docs/architecture/security-architecture.md).
- SLOs measure a small set of user journeys. Correctness, tenant isolation, and
  resource saturation remain separate invariants or budgets. Numerical targets
  require calibration and explicit approval under
  [reliability objectives](docs/architecture/reliability-objectives.md).
- When presenting implementation alternatives, include expected reliability,
  confidence, and complexity on a 10-point scale plus a scoped estimate of
  hand-maintained lines of code. Higher reliability means stronger expected
  robustness, higher confidence means stronger evidence, and higher complexity
  means harder engineering and operations. Separate integration code, tests, and
  configuration where useful; exclude generated and vendor code. State scope,
  exclusions, and estimate uncertainty. Scores and line ranges are engineering
  judgments, not measured uptime or delivery commitments.

The root quality tooling lane uses the Node default in [.node-version](.node-version)
and exact pnpm selection in [package.json](package.json). The explicit Node 24
compatibility lane is pinned in [Architecture CI](.github/workflows/architecture.yml).
Historical Node staging evidence and
accepted ADRs retain their original values; earlier guidance to keep Node 26
inactive does not govern this migration. Node 26 does not bundle Corepack;
invoke the existing Corepack JavaScript entrypoint with the selected Node
executable and use a job-owned pnpm shim for nested commands. Keep frozen
installation and engine strictness enabled.
`pnpm quality:coverage:test` binds all mandatory quality test files and identities
to the installed Foundation execution runner. `pnpm lint:typed` includes the
default unknown-assertion bridge gate; never bypass a reported shared defect.

The [compiler-closure migration](docs/architecture/repository-tooling.md#current-validation-limits)
uses the exact packages in `package.json` and `pnpm-lock.yaml`; the retired TS 5.9/6
closure must never be executed. Inspect installed compiler owners before running
new or updated tooling, including embedded parsers, and retain the ordinary gates.
The canonical [Docs caller](.github/workflows/docs-protocol.yml) selects ordinary
validation of the exact registry package in the manifest and lockfile, using the
inert [authoring profile](architecture/foundation/docs-protocol.yaml). Run the
actual Docs and repository gates for the current revision. The former
[consumer integration](scripts/docs/fixtures/managed-recovery-v3/docs-consumer-integration.json)
and [managed state](scripts/docs/fixtures/managed-recovery-v3/docs-protocol-managed-state.json)
are historical recovery fixtures; they do not select current package versions.
Read the scoped [managed observations](docs/architecture/repository-tooling.md#source-coverage-adoption)
with their original source bindings. A future managed install, migration or restore
uses its separately qualified owner route. Never rewrite old evidence to fit
current pins.

Foundation `architecture.source-dependencies` is schema v3: `rootPackage: true`
and `packageRoots` for every workspace package. Required CI runs
`agent-teams-foundation check` on the installed registry package. When that
gate reports a boundary violation, fix the source rather than shrinking scope
or adding a baseline:

- forbidden domain/tooling dependency -> introduce a consumer-owned port and
  adapter; do not import filesystem, environment, network SDK, or a concrete
  adapter into a constrained production boundary;
- deep import -> use the public entrypoint listed for that boundary;
- cross-package relative import -> package export or a dynamic repo-root load
  from a development boundary, never a new production package;
- new root or package -> owner, `packageRoots`/`rootPackage`, and a
  non-overlapping boundary, never an exclusion;
- `includeRootPackage` in YAML is invalid; public v3 uses `rootPackage: true`;
- `@agent-teams/engineering-foundation` stays a root-only exact registry
  development dependency. Nested workspace packages must load it from the
  repository root install, not declare it in their own manifests;
- oxlint counterexample fixtures live in `tooling/lint-fixtures` so they can
  fail lint on purpose. Production oxlint lanes keep them ignored.
  Foundation source-dependencies classifies them as `fixture.lint` so they
  cannot sit outside the graph;
- CI greening by dropping a governed root, pending a root silently, or adding
  an unbounded suppression is forbidden.

## Change workflow

For architecture or implementation work:

1. identify the owning context, feature, and authoritative documents;
2. check related open decisions and superseded ADRs;
3. confirm language, invariants, aggregate boundary, and concurrency model;
   distinguish the feature/module boundary from any proposed deployment boundary;
4. define domain, application, Published Language, and client surfaces separately;
5. implement inward dependencies and narrow consumer-owned ports;
6. add adapters and composition at the edge;
7. add or extend tests only for concrete plausible risks using the smallest sufficient
   layer under the [risk-based testing policy](docs/architecture/testing-strategy.md#risk-based-test-selection);
   preserve all applicable mandatory gates;
8. update canonical documentation in the same change;
9. run `pnpm check:changed` during iteration; Foundation routes the current Git
   delta to the configured path-aware and project-wide checks;
10. run `pnpm check:fast` before handoff;
11. run the authoritative `pnpm check` before opening or merging a pull request;
12. use `pnpm nx:projects` and `pnpm nx:affected -- --base=<base> --head=<head>`
    for repository-pinned project discovery and impact inspection;
13. run additional surface-specific gates when the owning documentation requires
    them. A passing changed-file or fast check never replaces the complete gate.

For governed documentation changes, the repository-local `docs-authoring` Skill
is the exact route for `agent-teams.docs-protocol/v1`; it does not duplicate the
machine-readable profile. Its ordered checks are mandatory. An impact report is
a review route, not permission to rewrite an unrelated authority.

Do not create generic `shared`, `core`, workflow-engine, repository, event, DTO, or
utility packages to avoid choosing an owner. Reuse semantics through explicit
contracts and proven narrow primitives, not through an unowned dumping ground.

## Verification

Minimum documentation and architecture preflight:

```bash
pnpm docs:check
pnpm architecture:nx:check
pnpm architecture:check
pnpm lint
pnpm security:check
pnpm typecheck
```

Run narrower tests first while iterating. The final gate must match the changed
surface.

## Runtime testing safety

Never test agent launch, provisioning, terminal runtime, task assignment,
recovery, or message delivery on real user projects. Use a new sandbox project or
an explicitly test-only fixture.

## Documentation authority

Use the [authority matrix](docs/standards/documentation.md#authority-by-knowledge-type)
when documents differ:

- ADRs own decision rationale and consequences;
- architecture documents own current cross-context rules;
- bounded-context dossiers own domain language and invariants;
- machine-readable schemas own exact wire shape;
- runbooks own operations and recovery;
- research records evidence but is never normative.

Fix conflicting artifacts explicitly. Do not let two sources of truth survive.

<!-- agent-teams:quality-standard:start -->
Before planning, implementing, or reviewing changes, read and follow the
[organization Engineering Quality Standard](https://github.com/agent-teams-ai/.github/blob/main/docs/engineering-quality-standard.md).
Apply it with this repository's instructions, accepted decisions and local
adoption profiles. This reference does not change pinned architecture contracts
or certify existing code as conformant.
<!-- agent-teams:quality-standard:end -->

## Required persistence stack

Follow the organization [MikroORM-first rule](https://github.com/agent-teams-ai/.github/blob/main/docs/backend-stack.md#orm-first-persistence-and-direct-driver-exceptions)
and its [stable family and qualification evidence](https://github.com/agent-teams-ai/.github/blob/main/docs/backend-stack-versions.md#mikroorm--selected-stable-orm).
**All new TypeScript/PostgreSQL application persistence uses MikroORM**, not
Drizzle, Prisma, TypeORM, a standalone query builder or direct pg CRUD.
Qualify and pin the newest compatible stable package family. Keep ORM types
and explicit metadata inside the owning persistence adapter, with an
operation-scoped EntityManager and Host-owned connections. Existing legacy
adapters remain for essential maintenance only until their qualified
replacement; do not expand them or broaden source-policy permissions for new
features. Direct driver operations require a narrow owner-approved exception
with evidence and an exit condition. Follow [adoption issue #161](https://github.com/agent-teams-ai/agent-teams-orchestrator/issues/161).
Preserve migrations, ports, behavior and required tests. No unrelated implementation
or toolchain upgrades are authorized by this instruction.
