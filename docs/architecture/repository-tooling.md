---
id: architecture.repository-tooling
type: architecture
status: accepted
owner: engineering/tooling
summary: Staged repository tooling plan for deterministic package growth, architecture feedback, and low-lock-in Nx adoption.
related:
  - ADR-0031
  - ADR-0032
  - ADR-0038
  - ADR-0039
  - ADR-0041
  - ADR-0053
  - ADR-0054
  - ADR-0056
  - ADR-0059
  - ADR-0078
  - ADR-0102
  - ADR-0103
  - ADR-0113
  - ADR-0114
  - architecture.deployment-profiles
  - architecture.dependency-rules
  - architecture.feature-module-standard
  - architecture.machine-readable-model
code_anchors:
  - pattern: architecture/foundation/document-authoring.yaml
    enforcement: advisory
  - pattern: architecture/foundation/quality-gate-runner.yaml
    enforcement: advisory
  - pattern: architecture/package-catalog.yaml
    enforcement: advisory
  - pattern: scripts/architecture/**
    enforcement: advisory
  - pattern: tooling/architecture-conformance/**
    enforcement: advisory
  - pattern: tooling/architecture-conformance-fixtures/**
    enforcement: advisory
  - pattern: tooling/lint-fixtures/**
    enforcement: required
  - pattern: .oxlintrc*.json
    enforcement: required
  - pattern: scripts/lint/**
    enforcement: required
  - pattern: scripts/security/validate-reviewrouter-workflow.mjs
    enforcement: required
  - pattern: pnpm-workspace.yaml
    enforcement: advisory
  - pattern: nx.json
    enforcement: required
  - pattern: scripts/architecture/validate-nx-workspace.mjs
    enforcement: required
---

# Repository Tooling Plan

## Purpose

Repository tooling must make the compliant architecture path easier than an
invalid one. Documentation explains intent; blocking checks, generators, package
exports, and dependency graphs prevent agents and contributors from silently
creating a second architecture.

This document owns the staged adoption plan. It does not redefine package roles,
DDD boundaries, or source dependency rules.

## Implementation status

An accepted tooling decision is target architecture, not proof that its rollout
is complete.

| Capability                                                                       | Decision state                                | Implementation state                                                                                                           |
| -------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Repository-local Stage 0 validators, lint, docs, security, and reliability gates | Accepted                                      | Implemented and blocking                                                                                                       |
| Repository-local documentation authoring workflow                                | Accepted in ADR-0053                          | Implemented with metadata discovery, template-backed guarded creation, code-impact routing, and blocking validation            |
| Versioned engineering foundation distribution                                    | Accepted in ADR-0059                          | Implemented with exact public npm dependency, explicit local lifecycle, consumer E2E proof, and fail-closed CI registry checks |
| Nx package graph and affected foundation                                         | Accepted in ADR-0039                          | Implemented with pinned Nx Core and blocking pnpm-workspace discovery validation                                               |
| Nx task pipelines and local cache                                                | Accepted in ADR-0039                          | Planned; no task is cacheable until its complete inputs and outputs are proven                                                 |
| Structural AST rules                                                             | Accepted in ADR-0041                          | Planned for the first matching production source and invariant fixture                                                         |
| Dead-code analysis                                                               | Accepted in ADR-0041                          | Planned after the first production vertical slice                                                                              |
| Publishable API and package validation                                           | Accepted in ADR-0041                          | Planned before the first publishable package release                                                                           |
| Production package graph                                                         | Scoped sandbox admission accepted in ADR-0103 | Agent Context sandbox manifests and Local Host Control materialized; broader reservations remain deferred                      |
| Federated Consistency Evidence Gate                                              | Accepted in ADR-0078                          | Planned; Phase 1 starts with the first real durable mutation and remains build-time only                                       |

The implementation state changes only with executable evidence in this
repository. Documentation must not describe a planned dependency, wrapper, or
gate as active.

## Node.js compatibility qualification

The managed recovery selects Node.js `26.12.1` as the root tooling default and
physical pnpm `11.28.10`. Node.js `24.22.3` remains an explicit compatibility lane.
Both lanes retain strict frozen engine and peer checks, the installed-lock
peer check, the disposable incompatible-peer rejection fixture, and the full
repository gate. The package engine ranges remain unchanged. ADR-0025 and
proposed ADR-0102 retain their historical wording and evidence.

The earlier PR candidate `dc76b6f09bed96c95ff8d9c004072c089125116f`
recorded qualification against earlier inputs. Those results remain historical;
they do not qualify this integration. The managed profiles, state and caller now
come from the genuine public-controller target described below. Its lifecycle
proof does not replace combined Host CI or product runtime qualification.

## Cross-repository engineering foundation

ADR-0059 places reusable engineering tooling in the versioned
`@agent-teams/engineering-foundation` dev dependency. This repository remains the
source of truth for its business architecture and supplies project-specific facts
through a narrow local adapter. Production packages cannot import the foundation.

Registry mode is the reproducible default. Local sibling development uses only
the guarded `foundation:attach`, `foundation:status`, and `foundation:detach`
workflow. CI, packaging, and release paths fail closed unless
`foundation:assert-registry` proves that the exact lockfile package is active.
The foundation release repository owns package tarball verification; this
consumer additionally runs `foundation:e2e` to prove registry restoration and
manifest and lockfile immutability around the local link lifecycle.

Capability adoption is explicit. Existing repository-local tooling moves only
after the extracted capability has equivalent fixtures, a migration path, and a
consumer conformance test. During a measured parity window the donor remains a
blocking oracle; after parity, only Orchestrator-specific residue remains. The
foundation checkout is accepted only through the guarded local lifecycle and is
rejected by CI.

### Source coverage adoption

The managed integration selects `docs-2026-12-03-managed-recovery-v3`, Foundation
`4.2.2`, Docs `0.7.1` and adapter `0.11.0`, with repository-mutation `0.5.2` and
document-authoring `0.3.9`. Its policy `3.3.0` selects physical Node `26.12.1` and
pnpm `11.28.10`. Stack remains the separately frozen exact `0.4.0` prerequisite.

The genuine public-controller lifecycle completed in original
[run 47291525408, attempt 1](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47291525408/attempts/1):
A retained its permission-failure and cold-resume proof, B committed the target
and performed public committed restore, and independent C repeated forward
execution from the restored Source. The imported B commit is
`093fa9e674ecc53b4a2952714b1bce3985aec77e`, parent
`9d56a2d35222c350be7084c611fdac0a4ebeed80`. All seven managed images and the real
frozen lock come from that authenticated Git object, not reconstructed assets.
This qualifies the managed lifecycle, not the combined Host, default-main
adoption, Central observation or the common cohort's CANARY publication.

This Source adds only explicit `allowBuilds.bun: false` to the earlier Source's
workspace policy. The optional Bun installer is deliberately denied through
pnpm's supported per-package policy; unknown dependency builds remain strict.
The new public lifecycle retains that denial in its generated workspace image.
The earlier [run 47279823314](https://github.com/agent-teams-ai/agent-teams-orchestrator/actions/runs/47279823314)
remains proof for the earlier Source, not qualification of this new Source.

The `architecture/foundation/quality-source-coverage.yaml` uses v5's
neutral `topologyPath`, `toolchainConfigPath` and one invocation `budgetMs`.
The provisional 120000 ms budget reuses the existing bounded quality diagnostic
ceiling; actual typed-gate latency remains unmeasured until native qualification.
`toolchain.config.json` owns the production compiler projects and strict tooling
project. The root exact development pin is `stack-toolchain@0.4.0`, whose actual
registry archive and public presets were inspected with matching SHA-512. Its
manifest owns TypeScript `7.0.2`, Oxlint `1.83.0`, oxlint-tsgolint `7.0.2001` and
Oxfmt `0.74.0`. The imported managed lock retains the actual public tuple;
combined Host frozen installation and full native CI remain required.

`architecture/foundation/quality-source-topology.json` adapts the existing checked
`quality-feature-topology.json` view into neutral data. The original FMS validator
and view remain unchanged; Foundation 4 reads only the neutral projection. Its neutral data preserves broad `apps`, `packages` and
`tooling` census roots, every declared workspace package plus the root package,
the same two materialized production source/test trees, and the existing tooling
exclusions. Catalog reservations remain inactive. `validate-quality-topology.ts`
independently derives and checks that view against the package catalog, source
policy and exact accepted FMS v1.1 authority. Empty construct inventories and
`blocked-until-enforced` activation remain mandatory; physical nested features
and composition contracts still reject. The preparation adds no module activation.

The CMS baseline remains the exact accepted ADR-0113/ADR-0117 pin
`a3a079baca2c6af48c9d45bc08992825be1c2bbd`, document SHA-256
`e5cb510c5ea83e54a6833cc40b6ad31fc5cf8c70d9838e4e0c6923edc6f70919`.
Review against upstream `f1d30069e52af5ab832a8d84137615e3ad254e2f`, document SHA-256
`c54d74ee921f892c0982c7551402e4dcc9b17b5ec10e0d8e5ea191b8756df7e3`,
found subscription/resource ownership refinements, complete descriptor unions,
optional native Effect construction and lifecycle release admission. No relevant
production composition is introduced by this technical tooling adapter. Migration
of that production CMS pin and its first-scope conformance remains pending under
the composition owner's accepted route; this patch neither edits ADR bytes nor
claims current upstream CMS adoption.

Existing base/common/typed lint routing retains the same rules, source/test
selectors, suppression controls and ceilings. Preset paths now resolve from the
public Stack package; the removed Foundation presets are not emulated locally.
`quality:coverage:scope` and `lint:typed` retain their public Foundation commands.
The 18 required quality identities remain byte-bound by the same reviewed
contract, and all existing positive and rejecting fixture identities remain.
Tests bind schemas and package pins to the actual declared managed cohort.
The genuine lifecycle proof does not replace the final combined target checks.

The delivery retains its phase boundary. The physical Source froze Stack's
dependency, TS7-only tooling catalog/manifests, strict tooling scripts and the
Docs tests that bind schema/versions to the declared managed cohort. A/B/C used
the original quality-v1 profile, Foundation preset paths and FMS view.
`docs:protocol:check` does not run quality coverage or graph conformance; its
integration schema/pin assertions were the concrete Source prerequisites.
The nonmanaged v5/neutral topology, preset, tsconfig and quality-fixture changes
follow successful C and require combined Host CI. Managed-only
restore reverses seven managed images; it does not reverse these later Host
files and is not full Host rollback evidence. A real combined rollback must
first reverse the nonmanaged Host patch through its owner, then perform the
selected public managed restore and complete consumer CI.

The strict `tsconfig.tooling.json` covers the migrated topology and graph adapters
and the graph rejection tests, through `typecheck:tooling` on the existing fast/full
typecheck route. The legacy quality-coverage and lint fixtures receive only
localized input-format/preset changes; unrelated JavaScript remains unchecked.
This is partial tooling coverage, not a repository-wide typed-coverage claim.

The conformance adapter replaces the TS6 dependency-cruiser process with
Foundation's public `source-graph` export. Latest dependency-cruiser `18.9.0`
explicitly supports TypeScript below 7 or at least 7.1, excluding the qualified
`7.0.2` toolchain. The shared parser remains in Foundation; this consumer retains
only its existing layer, cycle and unresolved-input rules. Parser/package metadata
is checked before graph module evaluation. Fixture rules stay blocking; production
graph findings remain advisory. Bare packages are independently resolved from
each importing source; unresolved/computed imports and parse failures cannot
qualify fixtures. This does not establish complete tsconfig-alias equivalence or
public graph qualification: actual native fixture execution is still required.
No TS6 compiler/parser is executed or kept as a fallback.

The physical Source captured the exact Host prerequisites in `package.json`
(Stack dependency and strict tooling route) and `pnpm-workspace.yaml` (removal of
the TS6-only tool catalog) before lifecycle preparation. The authenticated B
object now owns the package pins, integration/state, caller, Node pin and lock.
The later nonmanaged Host and CI changes preserve all seven B images and modes.
No old proof is rebound. Full Linux PostgreSQL 16, Node24 compatibility, macOS,
Windows, quality, FMS, Docs and security gates remain required before merge.
Central observation requires the resulting default-main push's genuine Docs
authorization and qualification; PR or A/B/C success alone does not satisfy it.

### Advisory quality diagnostics

The Orchestrator owns `architecture/foundation/quality-gate-runner.yaml`. Its one
`ci-diagnostics` profile allows only the existing root `lint:fast`,
`architecture:feature-module-profile`, and `specs:check` scripts. These
read-only leaves run with concurrency three and a 120000 ms deadline each. The
deadlines cap the concurrent diagnostic at two minutes within the Ubuntu
Architecture job's 15-minute budget, which has remained unchanged since it was
introduced. This ceiling is not timing evidence or a speed claim.

The Ubuntu CI invocation emits canonical JSON only after the independent
`pnpm check` succeeds and is advisory through `continue-on-error`; it neither
removes nor replaces any required gate. The profile does not authorize `check`,
`check:fast`, `check:changed`, architecture aggregates, `foundation:*`, `docs:*`,
`packages:*`, `typecheck*`, `security:*`, `reliability:*`, `specs:test`,
`specs:generate`, Nx, scaffolding, preview, QGR wrapper, writing, runtime, or
agent-flow scripts. It writes no report file or committed timing artifact and
provides no Windows evidence. Rollback removes the advisory CI step, package
script, capability declaration, and consumer-owned profile together.

The current exact Foundation release keeps `workspace.dependency-declarations`,
`architecture.source-dependencies`, `documentation.local-references`, and
`quality.suppression-governance` blocking through strict
`foundation.config.yaml`. Source dependency policy starts with materialized
production roots and expands in the same change that scaffolds a new package.
Generic local-reference and suppression policy belongs to Foundation; the local
documentation and lint gates retain project-specific metadata, diagram, owner,
and protected-rule checks.

Package-local feature dependencies remain an Orchestrator-specific closed-world
policy. Oxlint permits only the structural `domain/internal-api.ts` and
`application/internal-api.ts` shapes. The topology validator then requires an
exact, acyclic, used `feature_edges` entry for every production cross-feature
import and rejects deep imports, forbidden layer directions, and production
self-imports through the package export. The architecture-conformance corpus
contains both accepted and rejected fixtures for every supported edge shape.

`governance.architecture-decisions` is also blocking. Every real supersession is
declared in both directions, the lifecycle sections in
`docs/decisions/README.md` list each ADR exactly once, and the generated accepted
baseline makes accepted history immutable. The concern map uses stable IDs as
navigation labels rather than duplicating lifecycle links.

Foundation ADR-0003, ADR-0004, and ADR-0005 are accepted. Suppression governance
is enabled with an Orchestrator-owned expiring waiver ledger while the local donor
continues as a parity oracle. Public API
compatibility starts only for a real versioned package surface with
release-owned baselines. The accepted combined repository-security profile does
not apply while Orchestrator publishes no package and must not be enabled with
fabricated package evidence. Each adoption is a separate parity-proven tooling
change.

### Documentation authoring readiness

The live authoring profile materializes only a requested document and its real
parent path. It does not create empty `docs/contracts/` or `docs/operations/`
catalogs as readiness evidence. The first contract or runbook is linked directly
from `docs/README.md`; its collection index is introduced with the second real
document.

The Foundation v3 authoring profile declares the consumer-local
`registered-owners` set once, with the exact current membership from
`docs/owners.yaml`. All six qualified authoring types reference that set by ID.
YAML anchors are not an authority boundary, and a catalog-wide wildcard remains
forbidden because it would silently authorize future owners.

The shared Docs Protocol owns metadata-schema validation, registered-owner
membership, and repository-wide ID uniqueness. The Orchestrator validator keeps
only consumer semantics such as required headings, local links and anchors,
Mermaid, index policy, relation lifecycle, and content-impact routing.

The pnpm release-age delay is disabled for all dependencies. Exact manifest
versions, registry integrity, reviewed upgrades, and npm Trusted Publisher remain
mandatory for first-party packages.

## Sources of truth

| Concern                                 | Authoritative source                                |
| --------------------------------------- | --------------------------------------------------- |
| Workspace membership                    | `pnpm-workspace.yaml` and package manifests         |
| Allowed package identity and role       | `architecture/package-catalog.yaml`                 |
| Context acceptance and domain ownership | Owning bounded-context dossier and ADR              |
| Source dependency direction             | Dependency rules and architecture conformance gates |
| Compiler behavior                       | Package and root TypeScript configurations          |
| Portable task command                   | Package manifest script                             |
| Task and project execution graph        | Nx derived view                                     |
| Strategic relationship graph            | LikeC4 source model                                 |

Nx consumes or validates the standard sources. Nx metadata never becomes a
parallel hand-maintained architecture catalog.

## Adoption stages

### Stage 0: deterministic baseline

Status: active.

The baseline consists of:

- pnpm workspaces and TypeScript Project References;
- strict pnpm catalogs for reusable external dependency versions;
- TypeScript 7 as the primary compiler;
- the default-deny package catalog and package scaffolder;
- blocking materialized-library typecheck, test, build, declaration-consumer,
  and built-export gates;
- Oxlint with boundary rules as a blocking source gate;
- dependency-cruiser in the isolated TypeScript 6 tooling package as an advisory
  complete-graph gate;
- fixture-based architecture conformance tests;
- LikeC4 semantic validation and package-catalog consistency checks;
- repository-local documentation Skill, template-backed `docs:new` scaffolding,
  metadata query, and code impact anchors.

### Source-quality lanes

Status: active.

Oxlint is the only lint runtime. The repository does not install or invoke ESLint.
The JavaScript boundary plugin executes inside Oxlint and is covered by the
architecture conformance corpus.

The root `.oxlintrc.json` is the single policy for CLI, CI, and editor use.
Type-aware commands enable that capability on the same config rather than
maintaining a second rule copy. Nested Oxlint configs are disabled so a package
cannot weaken repository policy. Package-specific differences use reviewed root
overrides or a separate explicit capability gate. The conformance config inherits
that policy by deriving a temporary root-level config that clears only ignore
patterns, so intentional invalid fixtures can prove that blocking diagnostics
fire without maintaining a second rule copy. Oxlint counterexamples live in
`tooling/lint-fixtures`. Production lanes keep that directory ignored.
Foundation source-dependencies classifies it as `fixture.lint`
(`development` plus `dynamic`, not a `packageRoot`) so the files cannot sit
outside the graph. The Vitest counterexample is `*.test.ts` without a
`vitest` package import, so focused, disabled, and assertion-free tests
remain provable.

The quality lanes are deliberately different:

| Lane                      | Command                              | Policy                                                                         |
| ------------------------- | ------------------------------------ | ------------------------------------------------------------------------------ |
| Focused fast feedback     | `pnpm lint:fast:files -- <paths>`    | Blocking rules for files being edited                                          |
| Focused typed feedback    | `pnpm lint:type-aware:files <paths>` | Blocking typed safety for one or more explicit TypeScript files or directories |
| Repository fast gate      | `pnpm lint:fast`                     | Blocking correctness, suspicious-code, runtime, test, and boundary rules       |
| Type-aware gate           | `pnpm lint:type-aware`               | Blocking typed safety over production TypeScript roots                         |
| Full lint gate            | `pnpm lint`                          | Fast, type-aware, suppression-policy, and lint-configuration conformance       |
| Durable workflow research | `pnpm research:od035:check`          | Strict TypeScript and protected typed lint for the disposable engine fixtures  |
| Evaluation lane           | `pnpm lint:advisory`                 | Non-blocking bounded complexity and modernization findings                     |

The advisory lane runs fast repository-wide analysis first, then limits its
type-aware pass to materialized paths from the package catalog. Invalid fixtures
and repository tooling do not become accidental TypeScript programs, and a new
production package cannot silently fall outside typed analysis.

The blocking baseline enables the built-in TypeScript, Oxc, Unicorn, import,
JSDoc, Vitest, Promise, and Node plugins where they provide high-signal checks.
Capability-specific plugins such as React, JSX accessibility, Next.js, Vue, or
Jest are activated only when a real package needs them. Every promotion requires
valid and invalid fixtures and a clean baseline review.

The root policy explicitly extends the Foundation Node and production
maintainability presets. Handwritten product and repository-tooling source is
limited to 500 effective lines per file, 150 per function, complexity 20,
nesting depth 4, and 5 parameters. Package tests, script `*.test.mjs` and
`*.test.ts` files, intentional fixtures, architecture-conformance harnesses,
and the disposable `scripts/research/od035` engine harnesses use the Foundation
test profile:
800, 250, 30, 5, and 6 respectively. Generated and vendored paths disable only
these five budgets. Agents must split responsibilities before crossing a budget;
there is no untracked per-file maintainability exception.

TypeScript 7 remains the authoritative compiler. Type-aware Oxlint supplements it
through the exact pinned `oxlint-tsgolint` release and never replaces
`pnpm typecheck`. Unsupported rules are not listed as protection; the conformance
suite proves that representative blocking diagnostics really fire. The
type-aware runner resolves explicit source roots, reports the number of selected
TypeScript files, and fails closed when that count is zero. Blocking lanes also
deny warnings so a newly introduced warning cannot silently weaken CI.

Explicit typed-lint targets must exist and contain TypeScript inputs. The runner
checks both repository-relative containment and canonical physical containment,
rejecting parent or symlink escapes. It invokes Oxlint from this repository root
with repository-relative paths, so the exact consumer override selectors apply
to focused inputs as they do to the full typed route. There is no implicit
whole-repository fallback when paths are absent.

Inline suppressions are exceptional evidence, not a local configuration surface.
`eslint-disable`, file-wide disables, unexplained exceptions, and local
suppression of architecture rules are rejected. A permitted exception uses one
rule-scoped `oxlint-disable-next-line` preceded by a specific explanation.

Source classes remain distinct:

- handwritten source receives the complete blocking rule set;
- generated contracts must compile and pass contract-drift tests, while any lint
  relaxation is a narrow path override owned by the generator;
- vendored source is excluded and cannot be imported by domain or application
  layers;
- intentional invalid fixtures are ignored by normal lint, classified in
  source v3 as `fixture.lint`, and exercised directly by conformance tests.

Stage 0 remains active through every later stage. Nx does not replace it.

### Durable workflow research tooling

[OD-035](../open-decisions/OD-035-local-durable-workflow-engine.md) owns the
comparison of native workflow engines. Its disposable fixtures live under
`scripts/research/od035`. Their SDKs, PostgreSQL distribution, execution loader,
and supporting libraries are exact catalog-pinned root development dependencies.
These research pins do not accept a production engine or qualify a PostgreSQL
distribution for release.

`research:od035:typecheck` compiles every fixture with the primary TypeScript
compiler and the Foundation Node profile. `research:od035:check` also runs
`.oxlintrc.research.json`, which inherits the protected Foundation typed preset
and repository common policy, enables type-aware analysis, denies warnings, and
disables nested configurations. Root `typecheck:root` invokes this explicit gate,
so both full and fast verification include the research source. The production
quality topology and its mandatory test identities remain unchanged.

The source graph declares development boundaries for the bootstrap and each
candidate. A small PostgreSQL binary adapter resolves fixed public optional
distribution exports relative to the wrapper package. Its reviewed CommonJS
runtime-reference capability is limited to that file; it accepts no arbitrary
module name or path. Research sources also remain inside suppression governance
and the existing conformance-harness maintainability budgets.

`pnpm research:od035 <candidate>` starts an owned disposable native PostgreSQL
cluster, executes process-failure scenarios, records public JSON evidence, and
stops its cluster. The native CI matrix uses the explicit Node 24 compatibility
lane on Linux, macOS, and Windows. A negative control verifies that a bootstrap
failure returns a nonzero status. Windows uses PostgreSQL's own `pg_ctl`
restricted-process startup; all platforms initialize UTF-8 data. The results
distinguish executed assertions, expected negative controls, and unsupported
process-suspension probes. Successful runtime CI does not qualify signed
installation, upgrades, restore, or every OS/architecture combination.

### Dependency catalogs

Status: active.

The default pnpm catalog owns the exact primary toolchain and reusable external
dependency versions. Workspace package manifests refer to those dependencies with
`catalog:` and refer to internal packages with `workspace:`.

Named catalogs exist only for accepted compatibility islands. The initial
`tooling-ts6` catalog isolates dependency-cruiser and TypeScript 6 from the primary
TypeScript 7 toolchain. A second version is not added directly to a package
manifest.

Dependabot is limited to security updates, so TypeScript patch and minor updates
arrive through manually opened reviewed pull requests, and a major transition
never comes from the updater. A major compiler transition must update the primary compiler and each
accepted compatibility island through one reviewed toolchain decision. This also
prevents the updater from mistaking the `tooling-ts6` catalog for an obsolete
copy of the primary TypeScript 7 dependency.

Strict catalog mode and `pnpm architecture:dependencies` are blocking. The latter
checks every workspace manifest, including manual edits, and rejects direct
external versions, non-`workspace:` internal references, missing catalog entries,
and non-exact catalog versions.

Package release-age waiting is intentionally disabled for delivery speed. Supply-chain
safety remains covered by exact catalog versions, lockfile review, audit tooling, and
the repository quality gates.

Adding a dependency requires:

1. verifying its current stable version and maintenance state;
2. adding the exact version to the appropriate catalog;
3. using `catalog:` from the owning package;
4. committing the resulting lockfile change;
5. adding an architecture decision when the dependency introduces a framework,
   runtime, process, storage, transport, compiler, or new compatibility island.

Named catalogs are not general-purpose version groups. A package that needs an
exception documents why the default version cannot satisfy it and how the exception
will retire. Once its staged activation gate is met, Knip reports unused catalog
entries; install commands do not silently delete them in the meantime.

### Stage 1: Nx Foundation

Trigger: ADR-0039 is accepted.

Status: active for package discovery, graph inspection, and affected calculation.
Task pipelines and local cache remain inactive until their inputs and outputs are
proven.

Use the exact current accepted `nx` release in package-based mode. Configure only:

- project discovery from pnpm workspaces;
- project and task graph inspection;
- task dependencies and parallel execution;
- affected-project calculation;
- local cache for deterministic tasks.

Guardrails:

- no Nx Cloud or remote cache;
- no integrated layout, `project.json`, or Nx executors;
- no product import from `nx` or `@nx/*`;
- no task is cacheable until its complete inputs, environment dependencies, and
  outputs are declared;
- stateful, live-integration, timing-sensitive, and external-service tests are not
  cached by default;
- full blocking gates remain in CI while affected execution is evaluated;
- Nx runs only from this repository root and never discovers sibling repositories
  or a shared hosting workspace root.

The blocking `architecture:nx:check` command compares Nx discovery with the pnpm
workspace and rejects root-project, fixture, or sibling-repository discovery.
`nx.json` disables telemetry, terminal UI, and every attempt to connect the
workspace to Nx Cloud. Repository scripts also disable the daemon and cloud use
for deterministic agent and CI commands.

Completion evidence:

1. Nx discovers exactly the materialized workspace packages and no fixtures.
2. The project graph matches declared workspace dependencies.
3. Cached and uncached deterministic tasks produce equivalent outputs.
4. Affected calculation is tested for source, contract, configuration, lockfile,
   and shared-tooling changes.
5. Every existing quality gate remains directly runnable with pnpm.

The checked-in `nx:projects` and `nx:affected` commands expose current graph
discovery to coding agents. After the remaining completion evidence exists, add
task-running guidance using `nx show project` and machine-readable graph output.
The official Nx MCP server is optional and must use the repository's pinned Nx
binary, this repository as its fixed working directory, and a restricted
workspace-only tool set. It cannot enable Nx Cloud implicitly or discover sibling
repositories.

Do not run an AI-configuration generator unattended. Generated skills, MCP files,
`AGENTS.md`, or `CLAUDE.md` changes require review against this repository's
canonical navigation and must not replace project-specific guardrails.

### Stage 2: TypeScript integration

Trigger: the first real implementation package and its first vertical slice are
accepted and materialized.

Evaluate the matching `@nx/js` version in an isolated compatibility spike. Adopt
`@nx/js/typescript` only after proving:

- the pinned TypeScript 7 CLI remains the primary type-checker;
- tools requiring a TypeScript programmatic API stay in the isolated TypeScript 6
  tooling lane;
- inferred build and typecheck tasks match package scripts;
- `nx sync:check` detects missing and stale TypeScript Project References;
- sync never adds dependencies prohibited by the package catalog or dependency
  rules;
- CI is non-interactive and fails on drift rather than modifying tracked files.

Until this gate passes, Project References remain explicit. The Foundation Recipe
owns only the initial library boundary; the Orchestrator change owns the matching
root reference and accepted first feature.

### Stage 3: architecture-aware generators

Trigger: one complete vertical slice has passed package, architecture, test, and
build gates and is accepted as the reference shape.

Create local Nx commands only as adapters over the existing catalog and
Foundation scaffolding protocol. A generator must:

- accept a catalog ID, never an arbitrary package role or path;
- refuse a proposed owner or an existing target;
- generate no empty domain, application, adapter, port, or repository folders;
- delegate package identity and ownership validation to the catalog tooling;
- add a real accepted feature slice in the same change;
- pass fixture and idempotency tests;
- leave no partial output after failure.

Nx generators do not own templates independently from the Foundation Recipe.

### Package scaffolding protocol

Status: `IMPLEMENTED` and `ORCHESTRATOR_QUALIFIED`.

The exact Foundation package owns deterministic compilation, final boundary bytes,
journaled filesystem publication, replay, and recovery. Orchestrator owns
`architecture/package-catalog.yaml`, owner evidence, the admitted library roles,
and all post-Apply topology checks. The Composition is declared in
`architecture/foundation/scaffolding.yaml`; qualification evidence is recorded in
`architecture/foundation/scaffolding-qualification.yaml` and rerun by architecture
conformance.

The repository adapter passes an immutable consumer-owned recovery scope into the
Foundation API and consults Foundation's public transaction-aware status only to
give an existing scaffolding transaction Apply precedence. Journal parsing,
lease-protected scope validation, and recovery mutation remain Foundation-owned.

`platform.local-host-control` is the only real donor. Synthetic fixtures vary
consumer roles, paths, and npm names without claiming a second product donor.
Applications are deliberately excluded from the current Composition. The legacy
renderer is not retained as a fallback after donor-byte parity passes. The same
consumer qualification suite runs on Linux, macOS, and Windows.

### Stage 4: derived architecture metadata

Trigger: several materialized packages provide a representative graph across app,
bounded-context, integration, platform, SDK, testing, and tooling roles.

Derive any Nx project tags or graph metadata from the package catalog. Add a drift
gate before using that metadata for blocking Nx boundary rules. Manually duplicated
role or context tags are prohibited.

Nx graph checks supplement, rather than replace:

- package exports and workspace dependency checks;
- Oxlint boundary rules;
- complete dependency-cruiser analysis;
- architecture conformance fixtures.

### Stage 5: affected CI promotion

Trigger: affected execution has demonstrated equivalent change coverage to full
execution across representative source, schema, package, lockfile, tooling, and
configuration changes.

Promote affected execution for expensive package-local tasks. Repository-wide
topology, documentation, schema compatibility, security, release, and architecture
checks remain full gates unless their dependency inputs are mechanically complete.

Every affected CI path keeps a manually invocable full fallback. A false negative
demotes the affected path until a regression fixture is added.

### Stage 6: optional remote and release capabilities

Trigger: measured CI or publication cost justifies another dependency and its
operational burden.

Remote cache, Nx Cloud, self-hosted cache, distributed task execution, and Nx
Release require separate decisions. Evaluation must cover secrets, tenant and
repository isolation, artifact integrity, cache poisoning, outage fallback,
retention, cost, and vendor exit. SDK publication automation is evaluated only
when the first publishable package exists.

## Change feedback and dependency locality

With the first materialized product feature, record a baseline for two
representative changes: a private implementation change preserving its public
contract, and a public contract change affecting real consumers. Reuse the
existing package graph and quality commands; do not add a benchmark platform.

Measure time from saving a change to local diagnostics, and from committing to
the result of required CI checks. Separate cold bootstrap from a warm run, and
CI queue time from gate execution.
Record the exact revision, environment, selected commands, changed packages,
affected consumers, and cache state so later comparisons are meaningful.
Choose feedback budgets from this baseline with the repository-tooling owner;
the existing Architecture job timeout is not a measurement of developer feedback.

For the private change, demonstrate that an invalid change is caught by its
owning checks and explain any unrelated rebuild or gate dependency. For the
contract change, demonstrate that a genuinely affected consumer cannot be
omitted. Source, configuration, shared policy, and lockfile dependencies remain
real inputs; apparent speed obtained by excluding them is not improvement.

Before Stage 5 promotion or a change to graph/cache semantics, rerun the relevant
pair and compare coverage with the full gate. A missed consumer blocks promotion;
an unnecessary dependency is corrected at its owner. Preserve existing mandatory
global gates until their complete dependency inputs are proven. Review measured
feedback cost when adding a high fan-out dependency, without requiring a new
record for every private helper or ordinary edit.

## Agent workflow

Agents working in this repository must:

1. inspect the package catalog before proposing or creating a package;
2. use the repository scaffolder rather than creating package roots manually;
3. inspect the Nx project graph before changing cross-package dependencies after
   Stage 1 is active;
4. run affected checks for fast feedback and the required full gate before merging;
5. treat a graph, sync, cache, or boundary disagreement as a tooling defect, never
   bypass it with an undocumented exclusion;
6. update a conformance fixture with every new permitted dependency shape or fixed
   false negative.

The Gateway review wrapper in `.github/workflows/reviewrouter-review.yml` comes
from the current-main migration in commit `dec970e`. It dispatches an explicit
review request, PR number and exact review head to
`777genius/review-router/.github/workflows/reviewrouter-runtime.yml@workflow-v1`.
The consumer guard checks the dispatch-only boundary, required inputs, input guard,
request-scoped serialization, read-only repository permissions, OIDC permission,
bound input forwarding and absence of inherited secrets. It also freezes the
complete reviewed wrapper bytes with SHA-256
`d30c359c172a2d2e6ad8af7b5557894ae8d601f5f4957a87153aa93810966cc4`. This verifies the consumer workflow,
not the remote Gateway service's runtime behavior.

The explicit interaction V2 workflow retains the ReviewRouter `v1.0.138` baseline
at commit `75cbecab131d74021677fcd1fb21962994d306b8`: event filters,
read-only fallback permissions, OIDC exchange, immutable checkout actions and
explicit runtime steps remain local. Its Node.js 26.11.1 runner source keeps
SHA-256 `336a904791d2e84164b44b2342aa5acc6d63cff36aac71cbce80a8c6fc8b8843`.

The security gate requires both current workflow files. Targeted Gateway and
interaction mutation fixtures reject authority drift, and exact-source checks
reject any other unreviewed changes. An upgrade updates the affected reviewed
digest, semantic expectations and negative witnesses together.

## Upgrade policy

All official Nx packages use one exact version. Upgrade them together through the
official migration flow in an isolated tooling change. The change must verify:

- package discovery and project graph snapshots;
- affected calculations;
- cold and warm cache behavior;
- TypeScript integration when active;
- architecture and documentation gates;
- direct pnpm fallback commands.

Do not accept an automated migration that introduces integrated layout, executors,
remote services, telemetry, or new project metadata without an explicit review.

## Consistency evidence gate

Status: accepted, implementation begins with the first real durable mutation.

The generic engine, strategy vocabulary, generators, diagnostics, and bundle
formats belong to `@agent-teams/engineering-foundation`. This repository owns
its mutation contracts, invariant identities, enabled deployment profiles,
bindings, semantic oracles, and evidence fixtures. The initial gate generates
agent dossiers and build-time indexes, not a production handler registry.

The normal agent entrypoint is `foundation context --changed`, followed by the
mutation generator and `foundation consistency:check --changed --explain`.
Release CI still runs complete write-path discovery so an affected-graph omission
cannot hide an unregistered mutation. ADR-0078 owns the complete policy and
staged rollout.

## Structural architecture rules

Status: accepted, implementation begins with the first matching production source.

ast-grep owns structural code invariants that are more precise than text search and
are not import-graph questions. The initial rule families cover:

- GM imports, descriptors, Assembly entries, static groups, and graph preparation
  containment inside `composition/**` and composition tests under ADR-0113;
- one Host-owned assembly graph and application lifecycle per declared role,
  with gRPC/Dapr invocation mapping confined to adapters behind typed ports
  under ADR-0114 and the [service role map](deployment-profiles.md#service-role-map);
  framework handles must not enter application ports or public contracts;
- prohibited direct clocks, randomness, process APIs, and infrastructure
  constructors in domain code;
- accepted factory and public-handle shapes where TypeScript types alone cannot
  prevent service-locator leakage.

A rule is introduced with valid and invalid fixtures and starts advisory. It becomes
blocking only after it reports the intended invalid forms, accepts supported valid
forms, has a remediation message, and produces no unexplained findings against the
real source tree. Generic style and import direction remain with Oxlint and the
dependency graph stack.

The first materialization PR for a selected private process boundary must connect
its source rules and process/RPC conformance to the required quality runner with
declared test identities and rejecting fixtures. Control Host to Team Topology
S3 must exercise separate processes through Dapr; a same-process router cannot
satisfy that boundary. These boundary checks must block production admission;
an advisory-only rule does not satisfy the materialization requirement. This is
an implementation obligation, not a claim that the current structural tooling
verifies Dapr, deployment, or active-agent
capacity. Deployment and workload qualification retain their own evidence.

## Dead-code and dependency hygiene

Status: accepted, implementation begins after the first vertical slice.

Knip reports unused files, exports, dependencies, binaries, and catalog entries
across pnpm workspaces. It starts advisory because framework entrypoints and
generated contract artifacts can produce false positives. Promotion requires
fixtures for every intentional dynamic or generated entrypoint.

## Public TypeScript API reports

Status: accepted, implementation begins before the first publishable package
release.

API Extractor produces a reviewed API report for every publishable TypeScript
package. The report is committed and a public type-surface change becomes an
explicit review item. Its TypeScript 7 compatibility is proven in a spike; if it
requires a legacy compiler API, it runs in an isolated tooling package over emitted
declarations rather than changing the primary compiler.

API reports do not define wire compatibility. Buf and schema compatibility gates
remain authoritative for Protobuf and JSON Schema contracts.

## Packed-package validation

Status: accepted, implementation begins before the first SDK release.

Every publishable package is packed to the actual npm tarball before validation.
publint checks package exports and runtime compatibility. Are The Types Wrong checks
the consumer-visible type resolution matrix. The packed-artifact suite also imports
the package through every supported Node ESM, CommonJS, and browser profile declared
by ADR-0036.

Passing source typecheck or API Extractor is not sufficient evidence that the
published artifact is correct.

## Tool ownership

| Failure class                                    | Owning tool                                                        |
| ------------------------------------------------ | ------------------------------------------------------------------ |
| Package identity                                 | Package catalog and topology validator                             |
| Package materialization                          | Package materialization policy, topology validator, and scaffolder |
| Project and task impact                          | Nx                                                                 |
| Structural source import boundaries              | Oxlint with boundary rules                                         |
| Exact package and feature dependency edges       | Topology validator and conformance fixtures                        |
| Complete dependency graph and cycles             | dependency-cruiser                                                 |
| Repository-specific structural patterns          | ast-grep                                                           |
| Unused code and dependencies                     | Knip                                                               |
| TypeScript public API review                     | API Extractor                                                      |
| Protobuf compatibility                           | Buf                                                                |
| Packed npm runtime and type resolution           | publint and Are The Types Wrong                                    |
| Strategic context relationship topology          | LikeC4 plus repository consistency validator                       |
| Documentation workflow and implementation impact | Repository-local Skill and code anchors                            |

Do not add overlapping task runners or multiple tools that claim the same
architectural authority. A new tool needs a distinct failure class, deterministic
output, a maintained release line, acceptable TypeScript compatibility, and a
conformance fixture proving value beyond the existing stack.
