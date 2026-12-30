---
id: docs.index
type: index
status: active
owner: architecture
summary: Canonical task-oriented map and authority index for all technical documentation.
---

# Technical Documentation

- [Shared Research Integration Plan](research/shared-research-integration-plan.md)
- [PraisonAI review for component owners](research/shared-research-integration-plan.md#praisonai-review-for-component-owners)
  — first agent, deployment cost, execution evidence, recovery and evaluation.

This directory is the canonical architecture knowledge base for Agent Teams
Orchestrator. Navigate by the question you need to answer; do not read the whole
repository by default.

## Five-minute orientation

1. [Architecture overview](architecture/overview.md)
2. [Strategic context map](architecture/context-map.md)
3. [Open decisions](open-decisions/README.md)
4. [Domain documentation](domain/README.md)
5. [Glossary](glossary.md)

Agents should also follow the short repository-level
[navigation and guardrails](../AGENTS.md).

## Navigate by task

For requirements assessment and proactive work, start with
[completion evidence in OD-027](open-decisions/OD-027-configurable-work-lifecycle.md#requirements-assessment-integration-2026-12-13),
[continuation in OD-033](open-decisions/OD-033-ooda-convergence-and-context-activation.md#continuation-after-requirements-assessment-2026-12-13)
and [ongoing responsibility in OD-049](open-decisions/OD-049-trigger-originated-work.md#ongoing-responsibility-and-existing-work-2026-12-13).
The [dated source review](research/proactive-work-and-assessment-boundaries-2026-12-13.md)
keeps mechanisms open and records the existing assessment prototype's limits.

| Task                                                           | Primary source                                                                                                                         | Supporting sources                                                                                                                                                                                                                                                                                                                                                                 |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Prepare the complete module and engineering foundation | [Full foundation implementation plan](architecture/composition-and-dependency-injection.md#full-foundation-implementation-plan) | [Proposed artifact transition](decisions/0118-full-foundation-capability-adoption.md), [tooling migration](architecture/repository-tooling.md#full-foundation-tooling-adoption), [source review](research/orchestrator-full-foundation-review-2026-11-26.md), [dependent extension/update work](open-decisions/OD-043-extension-lifecycle-catalog-and-hot-update.md#full-foundation-integration-handoff) |
| Understand the system                                          | [Architecture index](architecture/README.md)                                                                                           | [Overview](architecture/overview.md), [quality attributes](architecture/evolution-quality-attributes.md)                                                                                                                                                                                                                                                                           |
| Select backend technology or public HTTP hosting               | [Shared backend adoption](decisions/0114-canonical-backend-stack-and-distributed-role-adoption.md#shared-reference-and-local-adoption) | [Public HTTP Host](architecture/sdk-and-transports.md#public-http-host); the central reference owns the reusable stack, local documents own its application                                                                                                                                                                                                                        |
| Model or change a business capability                          | [Domain index](domain/README.md)                                                                                                       | [Context dossiers](domain/contexts/README.md), [Full DDD standard](domain/modeling-standard.md)                                                                                                                                                                                                                                                                                    |
| Add a package or feature                                       | [Orchestrator feature module profile](architecture/feature-module-standard.md)                                                         | [Organization Feature Module Standard v1.1](https://github.com/agent-teams-ai/.github/blob/f5653f5630057524a4ee44e50c16e138442a9b42/docs/architecture/feature-module-standard/v1.1.md), [composition profile](architecture/composition-and-dependency-injection.md), [dependency rules](architecture/dependency-rules.md), [package catalog](../architecture/package-catalog.yaml) |
| Integrate AR or a provider runtime                             | [Runtime boundary](architecture/runtime-boundary.md)                                                                                   | `OD-004`, [eventing](architecture/eventing-and-reliability.md)                                                                                                                                                                                                                                                                                                                     |
| Design persistence or concurrency                              | [Persistence boundary](architecture/persistence-boundary.md)                                                                           | `OD-003`, [testing](architecture/testing-strategy.md)                                                                                                                                                                                                                                                                                                                              |
| Author or qualify the public SDK | [SDK and transports](architecture/sdk-and-transports.md#universal-sdk-service-profile-alignment) | [Organization Universal SDK standard](https://github.com/agent-teams-ai/.github/blob/main/docs/universal-sdk-standard.md) |
| Design offline client state or reuse Sync Foundation | [Offline client integration](architecture/sdk-and-transports.md#offline-client-integration) | [Work owner](domain/contexts/work-coordination/README.md), [persistence boundary](architecture/persistence-boundary.md), [Sync consumer readiness](https://github.com/agent-teams-ai/sync-foundation/blob/b573e072e989b25713e0200ce698c70b60406467/docs/integration/consumer-readiness.md) |
| Add events, feeds, inbox, or outbox                            | [Eventing and reliability](architecture/eventing-and-reliability.md)                                                                   | [Public contracts](architecture/public-control-contracts.md)                                                                                                                                                                                                                                                                                                                       |
| Add client realtime delivery                                   | [SDK and transports](architecture/sdk-and-transports.md)                                                                               | [ADR-0058](decisions/0058-centrifugo-default-replaceable-client-realtime-edge.md), [Local Host lifecycle](architecture/local-host-lifecycle.md)                                                                                                                                                                                                                                    |
| Classify data or cross a trust boundary                        | [Security architecture](architecture/security-architecture.md)                                                                         | [Machine-readable security schemas](../architecture/security/data-classification.schema.json), `OD-012`, `OD-029`                                                                                                                                                                                                                                                                  |
| Add an SDK or API capability                                   | [SDK and transports](architecture/sdk-and-transports.md)                                                                               | [Public control contracts](architecture/public-control-contracts.md)                                                                                                                                                                                                                                                                                                               |
| Change local lifecycle                                         | [Local Host lifecycle](architecture/local-host-lifecycle.md)                                                                           | `OD-001`, `OD-021`                                                                                                                                                                                                                                                                                                                                                                 |
| Plan reusable headless behavior or optional UI | [Static foundation and extension evolution](architecture/composition-and-dependency-injection.md#static-foundation-and-extension-evolution) | [Cross-product headless/UI proposal](https://github.com/agent-teams-ai/live-module-updates/blob/9c9952ad1edac0c773921e6aa3db73777ce04c10/docs/architecture/headless-plugins-and-ui.md), `OD-042`, `OD-043`; product adoption remains local |
| Design plugin lifecycle or hot replacement | [OD-043](open-decisions/OD-043-extension-lifecycle-catalog-and-hot-update.md) | [Extension points](architecture/extension-points.md), [reviewed industry research](https://github.com/agent-teams-ai/extension-foundation/blob/10deea1a11748df1fcbfc2766033c462fce3acd0/docs/research/plugin-system-research-reference.md) |
| Add or split a service or worker role                          | [Service role map](architecture/deployment-profiles.md#service-role-map)                                                               | [ADR-0114](decisions/0114-canonical-backend-stack-and-distributed-role-adoption.md), [private RPC decision](decisions/0114-canonical-backend-stack-and-distributed-role-adoption.md), [first-materialization gate](architecture/implementation-readiness-gates.md#first-materialization-role-gate)                                                                                 |
| Change deployment profiles or client targets                   | [Deployment profiles](architecture/deployment-profiles.md)                                                                             | [Fully Local V1 and shared backend profiles](decisions/0115-canonical-fully-local-v1-adoption.md), [native Temporal adoption](decisions/0116-native-temporal-for-fully-local-durable-workflows.md), `ADR-0088`, `ADR-0091`, `OD-037`, `OD-038`                                                                                                                                                                                                                            |
| Migrate legacy behavior                                        | [Migration boundary](architecture/migration-boundary.md)                                                                               | owning context dossier and migration open decision                                                                                                                                                                                                                                                                                                                                 |
| Change repository tooling                                      | [Repository tooling](architecture/repository-tooling.md)                                                                               | [Testing strategy](architecture/testing-strategy.md)                                                                                                                                                                                                                                                                                                                               |
| Change strategic relationships                                 | [Machine-readable architecture model](architecture/architecture-model.md)                                                              | [Context map](architecture/context-map.md), owning context dossiers                                                                                                                                                                                                                                                                                                                |
| Define SLI, SLO, invariants, or resource budgets               | [Reliability objectives](architecture/reliability-objectives.md)                                                                       | [Testing strategy](architecture/testing-strategy.md), `OD-030`                                                                                                                                                                                                                                                                                                                     |
| Determine whether production implementation may start          | [Implementation readiness gates](architecture/implementation-readiness-gates.md)                                                       | [Open decisions](open-decisions/README.md), [Testing strategy](architecture/testing-strategy.md)                                                                                                                                                                                                                                                                                   |
| Record a decision                                              | [Decision index](decisions/README.md)                                                                                                  | [ADR template](templates/adr.md), [open-decision index](open-decisions/README.md)                                                                                                                                                                                                                                                                                                  |
| Add or reorganize documentation                                | [Documentation standards](standards/README.md)                                                                                         | `pnpm docs:new -- --help`, [templates](templates/README.md)                                                                                                                                                                                                                                                                                                                        |
| Inspect experimental evidence                                  | [Research index](research/README.md)                                                                                                   | owning ADR or open decision                                                                                                                                                                                                                                                                                                                                                        |
| Understand Platform and standalone Orchestrator                | [Independent product composition](architecture/composition-and-dependency-injection.md#shared-mechanisms-and-independent-products)     | [Platform companion proposal in PR #55](https://github.com/agent-teams-ai/agent-teams-platform/blob/a4d47e1c27c3c1efc0e94f770fc9064b0bc17bfc/docs/architecture/platform-orchestrator-boundary.md), [discussion coverage](research/collaboration-hierarchy-and-workspace-review-2026-10-22.md)                                                                                      |
| Decide identity, authorization, or dangerous-action boundaries | [Identity and tenant-isolation decision](open-decisions/OD-012-identity-authorization-tenant-isolation.md)                             | [IAM choices and shared Identity review](https://github.com/agent-teams-ai/engineering-research/blob/896812ea0f25b6f23f48f8c770c378775610ad53/docs/studies/identity-provider-evidence.md), [last-mile safety](open-decisions/OD-032-last-mile-side-effect-safety.md)                                                                                                                                                                                                                               |

- [Desktop Runtime Migration Admission v1](contracts/desktop-runtime-migration-admission-v1.md)
- [Incremental delivery and agent handoff](research/orchestrator-mvp-research-and-collaboration-2026-11-08.md#delivery-partition-and-agent-handoff--2026-11-26)
  — MVP scope and deferrals; [implementation entrance/exit](architecture/implementation-readiness-gates.md#incremental-implementation-route)
  and [first IAM contract](open-decisions/OD-012-identity-authorization-tenant-isolation.md#first-iam-implementation-increments)
  remain with their existing owners.

## Knowledge map

| Area              | Owns                                                                           | Index                                      |
| ----------------- | ------------------------------------------------------------------------------ | ------------------------------------------ |
| `architecture/`   | Current cross-context structure, boundaries, and quality rules                 | [Architecture](architecture/README.md)     |
| `domain/`         | Strategic context dossiers, Ubiquitous Language, invariants, and DDD standards | [Domain](domain/README.md)                 |
| `decisions/`      | Stable architectural rationale and consequences                                | [ADRs](decisions/README.md)                |
| `open-decisions/` | One unresolved or historically resolved design question per file               | [Open decisions](open-decisions/README.md) |
| `standards/`      | Documentation and repository-wide authoring rules                              | [Standards](standards/README.md)           |
| `templates/`      | Required skeletons for governed document types                                 | [Templates](templates/README.md)           |
| `research/`       | Time-bounded, reproducible evidence; never normative                           | [Research](research/README.md)             |

`operations/`, `migrations/`, and contract reference directories are created only
with their first real document. Empty architecture placeholders are prohibited.

Machine-readable governance:

- [`owners.yaml`](owners.yaml) defines valid documentation responsibility IDs;
- [`metadata.schema.json`](metadata.schema.json) defines document metadata;
- [`architecture/package-catalog.yaml`](../architecture/package-catalog.yaml)
  reserves production package topology.
- [`architecture/likec4/`](../architecture/likec4/model.c4) owns the exact
  strategic relationship graph and security trust-boundary view.
- [`architecture/security/`](../architecture/security/data-classification.schema.json)
  owns machine-readable security classification and fixture schemas.
- [`architecture/reliability/`](../architecture/reliability/reliability-catalog.yaml)
  owns candidate SLIs, strict reliability invariants, and resource budgets.
- [The repository-local docs-authoring Skill](../.agents/skills/docs-authoring/SKILL.md)
  provides the canonical agent workflow without becoming architecture authority.
- `pnpm docs:find`, `pnpm docs:new`, and `pnpm docs:impact` provide the guarded
  find, create, and review-impact path without storing a generated authority.

## Authority and lifecycle

Document type determines authority. ADRs own rationale, architecture documents
own current system rules, context dossiers own domain language and invariants,
machine-readable schemas own exact wire shape, and runbooks own operations.
Research only supplies evidence.

Every document declares machine-validated metadata. An unresolved question stays
in `open-decisions/`; implementation must not choose it silently. A changed
accepted decision gets a new superseding ADR rather than a rewritten history.

See the [documentation standard](standards/documentation.md) for the complete
authority matrix, placement rules, metadata, lifecycle, and review workflow.

## Quality gate

Run:

```bash
pnpm docs:check
pnpm docs:impact
pnpm docs:repository:check
```

CI applies the same metadata, ID, hierarchy, index, navigation, link, anchor,
code-impact, Skill, LikeC4, Mermaid, Markdown, terminology, and spelling checks. Vale enforces only
project-owned terminology rules; CSpell uses the reviewed project dictionary.
External HTTP availability is checked separately because it is nondeterministic.

- [Agent Context Package](../packages/contexts/agent-context/README.md)

## Research direction for self-hosted deployment automation

An open-source Ansible example could help users install the supported headless Orchestrator stack and give maintainers disposable environments for integration and recovery checks. Keep service configuration, health checks, migrations and version compatibility with Orchestrator. An external playbook can apply those supported procedures and run a smoke test. Operators supply their inventory and credentials.

Use the [Platform research note](https://github.com/agent-teams-ai/agent-teams-platform/blob/main/docs/README.md#research-direction-for-reusable-ansible-deployment-templates) for the Qaspa reference, suggested template scope, and checks for repeat installs, updates and recovery. A playbook remains a candidate until a supported server profile and a real repeatable installation justify it.
