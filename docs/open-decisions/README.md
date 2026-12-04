---
id: open-decisions.index
type: index
status: active
owner: architecture
summary: Index of unresolved architecture decisions that implementation may not choose implicitly.
---

# Open Architecture Decisions

Each unresolved question has one stable ID and file. Implementation must not
silently choose an option. Resolution changes the document status to `resolved`
and links the deciding ADR; the historical record is retained.

Use the owner column to find the decision that gates a change. `Open` blocks an
implicit implementation choice. `Deferred` records a consciously postponed
question. `Resolved` is historical and must relate to at least one deciding ADR.

Individual records pin research evidence; the
[current shared research index](https://github.com/agent-teams-ai/engineering-research/blob/main/docs/competitors/README.md)
helps find later corrections. Research and merged proposals do not resolve a
choice or prove implementation; the deciding ADR and owner evidence do.

OD-036 retains its original ADR-0087 resolution provenance. The current release
scope is [ADR-0115: Fully Local V1 with Shared Backend Profiles](../decisions/0115-canonical-fully-local-v1-adoption.md);
the open local lifecycle, workflow, and materialization decisions are required
work for V1, without becoming resolved merely from that target selection.

| ID     | Decision                                                                                                                 | Owner                    | Status               |
| ------ | ------------------------------------------------------------------------------------------------------------------------ | ------------------------ | -------------------- |
| OD-001 | [Local control transport](OD-001-local-control-transport.md)                                                             | platform/control-api     | Open                 |
| OD-002 | [Local NATS lifecycle](OD-002-local-nats-lifecycle.md)                                                                   | platform/eventing        | Resolved by ADR-0035 |
| OD-003 | [Persistence composition](OD-003-persistence-composition.md)                                                             | platform/persistence     | Open                 |
| OD-004 | [Exact runtime capability ports](OD-004-runtime-capability-ports.md)                                                     | integration/runtime      | Open                 |
| OD-005 | [Temporal workflow boundary](OD-005-temporal-workflow-boundary.md)                                                       | run-orchestration        | Open                 |
| OD-006 | [Initial aggregate boundaries](OD-006-initial-aggregate-boundaries.md)                                                   | architecture/domain      | Open                 |
| OD-007 | [Public control protocol](OD-007-public-control-protocol.md)                                                             | platform/control-api     | Resolved by ADR-0016 |
| OD-008 | [SDK publication](OD-008-sdk-publication.md)                                                                             | clients/sdk              | Open                 |
| OD-009 | [Event-journal retention and replay](OD-009-event-journal-retention-and-replay.md)                                       | platform/eventing        | Open                 |
| OD-010 | [Legacy desktop migration boundary](OD-010-legacy-desktop-migration-boundary.md)                                         | migration/desktop        | Open                 |
| OD-011 | [Context-map validation](OD-011-context-map-validation.md)                                                               | architecture/domain      | Open                 |
| OD-012 | [Identity, authorization, and tenant isolation](OD-012-identity-authorization-tenant-isolation.md)                       | architecture/security    | Open                 |
| OD-013 | [Partial failure and compensation](OD-013-partial-failure-and-compensation.md)                                           | run-orchestration        | Open                 |
| OD-014 | [Observability and OpenTelemetry](OD-014-observability-and-opentelemetry.md)                                             | platform/observability   | Open                 |
| OD-015 | [External task-board migration](OD-015-external-task-board-migration.md)                                                 | work-coordination        | Open                 |
| OD-016 | [Public error model](OD-016-public-error-model.md)                                                                       | platform/control-api     | Open                 |
| OD-017 | [Long-running command lifecycle](OD-017-long-running-command-lifecycle.md)                                               | clients/sdk              | Resolved by ADR-0071 |
| OD-018 | [SDK subscriptions and recovery](OD-018-sdk-subscriptions-and-recovery.md)                                               | clients/sdk              | Resolved by ADR-0019 |
| OD-019 | [Public resource identity and scope](OD-019-public-resource-identity-and-scope.md)                                       | platform/control-api     | Open                 |
| OD-020 | [Architecture conformance tooling](OD-020-architecture-conformance-tooling.md)                                           | engineering/tooling      | Resolved by ADR-0032 |
| OD-021 | [Local Supervisor lifecycle and distribution](OD-021-local-supervisor-lifecycle-and-distribution.md)                     | platform/local-host      | Open                 |
| OD-022 | [JetStream topology migration](OD-022-jetstream-topology-migration.md)                                                   | platform/eventing        | Open                 |
| OD-023 | [Agent Organization detailed model](OD-023-agent-organization-model.md)                                                  | agent-organization       | Open                 |
| OD-024 | [Usage and consumption detailed semantics](OD-024-usage-accounting-boundaries-and-exact-quantities.md)                   | usage-capability         | Open                 |
| OD-025 | [ECMAScript Temporal calendar engine](OD-025-ecmascript-temporal-calendar-engine.md)                                     | architecture/domain      | Open                 |
| OD-026 | [Communication, notification, and attention](OD-026-communication-notification-and-attention.md)                         | architecture/domain      | Open                 |
| OD-027 | [Configurable Work lifecycle](OD-027-configurable-work-lifecycle.md)                                                     | work-coordination        | Open                 |
| OD-028 | [Agent Context lifecycle](OD-028-agent-context-lifecycle.md)                                                             | architecture/domain      | Resolved by ADR-0073 |
| OD-029 | [Data retention and erasure policy](OD-029-data-retention-and-erasure-policy.md)                                         | architecture/security    | Open                 |
| OD-030 | [SLO targets and error-budget policy](OD-030-slo-targets-and-error-budget-policy.md)                                     | architecture/reliability | Open                 |
| OD-031 | [Semantic authority and claim admission](OD-031-semantic-authority-and-claim-admission.md)                               | architecture/domain      | Open                 |
| OD-032 | [Last-mile side-effect safety](OD-032-last-mile-side-effect-safety.md)                                                   | architecture/security    | Open                 |
| OD-033 | [OODA convergence and context activation](OD-033-ooda-convergence-and-context-activation.md)                             | architecture/domain      | Open                 |
| OD-034 | [External Integration Management](OD-034-external-integration-management.md)                                             | architecture/domain      | Deferred             |
| OD-035 | [Local durable workflow engine](OD-035-local-durable-workflow-engine.md)                                                 | run-orchestration        | Resolved by ADR-0116 |
| OD-036 | [First usable deployment profile](OD-036-first-usable-deployment-profile.md)                                             | architecture/composition | Resolved by ADR-0087 |
| OD-037 | [Commercial capability entitlements](OD-037-commercial-capability-entitlements.md)                                       | architecture/contracts   | Open                 |
| OD-038 | [Runtime worker connectivity and enrollment](OD-038-runtime-worker-connectivity-and-enrollment.md)                       | integration/runtime      | Open                 |
| OD-039 | [Deployment qualification attestation](OD-039-deployment-qualification-attestation.md)                                   | architecture/reliability | Open                 |
| OD-040 | [Fully Local package materialization](OD-040-fully-local-package-materialization.md)                                     | architecture/composition | Open                 |
| OD-041 | [Shared extension foundation and artifact distribution](OD-041-shared-extension-foundation-and-artifact-distribution.md) | architecture             | Resolved by ADR-0096 |
| OD-042 | [Frontend extension contribution model](OD-042-frontend-extension-contribution-model.md)                                 | architecture             | Open                 |
| OD-043 | [Extension lifecycle, catalog, and hot update](OD-043-extension-lifecycle-catalog-and-hot-update.md)                     | architecture             | Open                 |
| OD-044 | [Reusable Agent Profile membership](OD-044-reusable-agent-profile-membership.md)                                         | team-topology            | Resolved by ADR-0100 |
| OD-045 | [Concurrent Agent Profile use](OD-045-concurrent-agent-profile-use.md)                                                   | run-orchestration        | Resolved by ADR-0101 |
| OD-046 | [Run roster overrides](OD-046-run-roster-overrides.md)                                                                   | run-orchestration        | Resolved by ADR-0101 |
| OD-047 | [Team coordination model](OD-047-team-coordination-model.md)                                                             | architecture/domain      | Resolved by ADR-0101 |
| OD-048 | [Mixed Human and AI Team Participation](OD-048-mixed-human-and-ai-team-participation.md) | architecture/domain | Open |
| OD-049 | [OD-049: Trigger-Originated Work](OD-049-trigger-originated-work.md) | work-coordination | Open |
| OD-050 | [OD-050: Execution Directory Allocation Envelope and Release](OD-050-execution-directory-allocation-envelope-and-release.md) | workspace-registry | Open |
| OD-051 | [OD-051: Turn Revert Semantics](OD-051-turn-revert-semantics.md) | run-orchestration | Open |
| OD-052 | [Source-Trust Containment](OD-052-source-trust-containment.md) | policy-risk | Open |
| OD-053 | [Agent Working Memory](OD-053-agent-working-memory.md) | architecture/domain | Open |
| OD-054 | [Rendering Agent-Produced Active Content](OD-054-rendering-agent-produced-active-content.md) | execution-observation | Open |
| OD-055 | [Plan-First Execution](OD-055-plan-first-execution.md) | run-orchestration | Open |

## Owner-selected product boundary (2026-11-30)

The product owner confirms **independent products, narrow contracts, and a
replaceable Authority Provider**. Platform supplies managed customer and
commercial authority through explicit contracts. Orchestrator owns business
coordination, its own scope and Run admission; AR owns technical execution.
Standalone and Fully Local do not depend on commercial Platform or cloud
Identity. Preserve independent releases and consumer-owned feature ports.

Compatible adapter substitution is not transfer of authority. The configured
scope binding and its current source determine the authority; never switch to
another grant owner on an unavailable or denied result. Share technical
mechanisms, not product grants or domain persistence. The
[Platform boundary](https://github.com/agent-teams-ai/agent-teams-platform/blob/main/docs/architecture/platform-orchestrator-boundary.md)
records the corresponding product direction. OD-012/019 remain open for
the exact public provider contract, binding and continuity rules.

The next dependent decisions should include three proposed cases from the
[additional contract research](https://github.com/agent-teams-ai/engineering-research/blob/45887cc6476955e8a1ca9990be4f4d214eaf3c5b/docs/studies/decade-scale-architecture-follow-through-2026-11-28.md):

- OD-012/019: a delayed decision from the predecessor authority cannot
  authorize the successor binding. Qualify compatible replacement within
  one source separately from a true authority change. Preserve the I1
  direct-read scope and check the actual returned resource version.
- The first composite managed-scope contract: settle narrow preparation
  authority separately from ordinary Work and Run admission. Platform
  cannot wait for a readiness receipt that in turn requires the same
  ordinary gate to be open. Keep ordinary access denied, enforce the exact
  lifecycle and scope preconditions, and reject a late predecessor receipt.
- OD-009/016/029: credential renewal does not change stable command intent.
  Resolve the exact replay key, semantic conflict, current outcome disclosure
  and recovery when the retained receipt has expired or continuity is lost.
  The [cross-version replay comparison](https://github.com/agent-teams-ai/engineering-research/blob/6f7669f070011e4751550b343471fb11e99ab31d/docs/studies/decade-scale-architecture-follow-through-2026-11-28.md#replay-compatibility-across-contract-versions)
  supplies bounded positive and rejecting cases for OD-016; an unsupported
  representation must not create new intent.

This owner decision selects strategic architecture, not a public SPI, schema,
migration protocol, TTL, or implementation admission. These contract cases
remain proposed and belong to the existing decision and readiness routes.

## Cross-product decision closure (2026-11-30)

Before assigning a slice crossing the Platform boundary, use the existing
[Platform-Orchestrator review](https://github.com/agent-teams-ai/agent-teams-platform/blob/main/docs/architecture/platform-orchestrator-review/README.md)
and its owner matrices and concurrency traces as the joint decision route.
It does not replace this repository's accepted ADRs, local open decisions,
or [implementation readiness gates](../architecture/implementation-readiness-gates.md).

- Resolve OD-012 and OD-019 at the first protected cross-product surface:
  stable principal and scope mapping, exact provider request and outcome,
  proof freshness, disclosure and revocation. Preserve independent standalone
  authority. Review the active IAM proposal in
  [Orchestrator #111](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/111)
  before selecting any duplicate contract; a Draft does not accept it.
  The first read must settle how the decision binds to the actual resource
  version returned: reject or check again when the version changes after
  admission. Compare revisions only within proven owner histories. A restored
  authority binding or resource can reuse a revision for different facts;
  matching numbers without continuity cannot qualify the old decision. Source
  and projection checks alone do not establish that proof. Use the rejecting
  and positive cases in the [bounded continuity model](https://github.com/agent-teams-ai/engineering-research/blob/a88423f9b5a4d0e7d4d6869e4ffecd6b122cb921/docs/studies/decade-scale-architecture-follow-through-2026-11-28.md#restore-continuity-equal-revisions-are-not-equal-histories).
- Resolve the applicable OD-006, OD-013, OD-016 and OD-019 representation and
  recovery questions before publishing the Orchestrator-owned composite
  managed scope capability. Platform ADR-0008 defines the consumer's semantic
  need, not the Orchestrator wire schema. Orchestration Scope owns internal
  create/bind/admit, outcome lookup and readiness evidence; the Platform
  process cannot write or independently coordinate those internal steps.
- Resolve OD-032 with OD-004 before the first applicable effect: identify the
  last owner-local admission, receiver enforcement and original-outcome
  recovery. Do not conflate Platform grant revocation, Run cutoff and AR
  technical containment. Keep [runtime boundary](../architecture/runtime-boundary.md)
  and OD-038 applicable to the selected connectivity profile.
- Resolve OD-009 and OD-029 before freezing the relevant durable formats and
  retention policy. Jointly specify the supported retry/restore horizon,
  independent Platform/Orchestrator restore, authority continuity and
  deletion/old-command rejection. Distinguish full receipt retention from
  the guard against reuse, and require current authority before revealing an
  old receipt. A missing record after restore is not proof of no effect.
  A portable archive cannot confer current
  execution authority. The [composed-delay and restore cases](https://github.com/agent-teams-ai/engineering-research/blob/6f7669f070011e4751550b343471fb11e99ab31d/docs/studies/decade-scale-architecture-follow-through-2026-11-28.md#compaction-across-delayed-delivery-and-restored-queues)
  inform the owner-specific admission-horizon proof, conditional on established
  original-identity cutoff and continuity evidence.
  Offline collaboration follows the separate
  [central proposal](https://github.com/agent-teams-ai/.github/pull/475).
- Resolve OD-037 before the first commercial capability integration and
  preserve OD-024 usage/budget semantics. A subscription, a grant, a Run
  admission, a capacity reservation and physical execution are separate.
  Baseline standalone work does not require the commercial Platform.

The [critical boundary study](https://github.com/agent-teams-ai/engineering-research/blob/b75daa4b91f0561536eb49c536389285e2a2e244/docs/studies/decade-scale-architecture-follow-through-2026-11-28.md)
records source-backed alternatives and abstract models for these decisions.
Their results are not evidence of an implemented authority or recovery profile.

Each item is a prerequisite only for the dependent contract or slice.
Use the existing owner record to settle the remaining choices with concrete
alternatives, a selected bounded contract, compatible versions and independent
positive and rejecting cases. Preserve the existing five gates; do not turn
this navigation into a sixth gate, implement an unaccepted choice, or delay
independent design work.

Use the [open-decision template](../templates/open-decision.md) for new entries.
CI verifies that every record is listed and that table owner and status match its
frontmatter.
