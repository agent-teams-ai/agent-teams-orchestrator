# Agent Teams Orchestrator

Headless control plane being designed for collaboration between people and AI
agents, with shared Teams and Tasks and separate agent execution.

The project is being designed as an event-driven modular control plane with
coarse service and worker processes, Clean and Hexagonal Architecture, Full DDD,
broker-neutral messaging, provider-neutral runtime integration, and versioned
contracts. The server architecture targets one team through thousands of
simultaneously running agents, with Docker Compose and Kubernetes deployment
forms. These are architecture commitments, not claims of qualified capacity.
See the [service role map](docs/architecture/deployment-profiles.md#service-role-map).

## Project status

The repository is in architecture definition. Production code is gated by
accepted boundaries, accepted decisions, and the first approved vertical slice.
Current work is [foundation only](docs/architecture/composition-and-dependency-injection.md#foundation-only-continuation--14-december-2026):
no new or expanded business features until explicit owner direction. The
[TypeScript Foundation template](https://github.com/agent-teams-ai/typescript-foundation-template)
is the reference consumer, not a replacement for this repository's architecture.

## Canonical repositories

- [`agent-teams-ai/agent-teams-orchestrator`](https://github.com/agent-teams-ai/agent-teams-orchestrator)
  is the public canonical orchestrator repository.
- [`agent-teams-ai/agent-runtime`](https://github.com/agent-teams-ai/agent-runtime)
  is the public canonical agent-runtime repository.

Both repositories are licensed under Apache-2.0. Repository location does not
replace versioned Published Languages, SDK contracts, or anti-corruption
boundaries between the systems. ADR-0070 records the governance decision.

## Start here

- [Agent navigation and guardrails](AGENTS.md)
- [Technical documentation map](docs/README.md)
- [Universal SDK engineering standard and local Service profile](docs/architecture/sdk-and-transports.md#universal-sdk-service-profile-alignment)
- [Offline client boundaries and Sync Foundation references](docs/architecture/sdk-and-transports.md#offline-client-integration)
- [Architecture index](docs/architecture/README.md)
- [Open decisions](docs/open-decisions/README.md)

The machine-readable package topology is reserved in
[`architecture/package-catalog.yaml`](architecture/package-catalog.yaml).

## Engineering foundation

Normal development and CI use the exact public
`@agent-teams/engineering-foundation` version recorded in the manifest and
lockfile. Cross-repository foundation work uses the guarded local lifecycle:

```bash
pnpm foundation:attach -- /absolute/path/to/engineering-foundation
pnpm foundation:status
pnpm foundation:detach
pnpm foundation:check
```

Run the complete consumer lifecycle proof with:

```bash
pnpm foundation:e2e -- /absolute/path/to/engineering-foundation
```

CI requires registry mode. Product code cannot import the development-only
foundation package.
Dependabot is limited to security updates by `open-pull-requests-limit: 0` in
`.github/dependabot.yml`. New Foundation releases are adopted through dedicated,
manually opened, reviewed exact-version pull requests; floating ranges and
automerge are forbidden, and adding a capability is separate from updating
package bytes. This deviates from the Dependabot statement in ADR-0059 until a
superseding ADR is accepted.

The package catalog remains Orchestrator-owned. A qualified library boundary uses
the Foundation Plan, Apply, and Recover protocol:

```bash
pnpm architecture:scaffold-package -- plan --id <catalog-id>
pnpm architecture:scaffold-package -- apply --plan <saved-plan-path>
pnpm architecture:scaffold-package -- recover
```

There is no one-shot command. Review the saved Plan before Apply, then add the
accepted first feature and root project reference in the same change.

## Product shape

The orchestrator is headless. Desktop, web, CLI, automation, and third-party
applications use versioned APIs and SDKs. Local and hosted compositions share the
same business core and contracts. Client applications do not own orchestration or
agent-runtime state.

Standalone Self-Hosted is an independent product direction: one installation can
serve multiple separately governed organizations, and one human can have
independent memberships in several of them. People perform manual Tasks without
an agent process. Team participation, permissions, and AI activation remain
separate; their remaining choices are recorded in
[mixed collaboration](docs/open-decisions/OD-048-mixed-human-and-ai-team-participation.md).

The commercial [Platform](https://github.com/agent-teams-ai/agent-teams-platform)
consumes Orchestrator API/SDK capabilities. Its
[companion product relationship proposal in PR #55](https://github.com/agent-teams-ai/agent-teams-platform/blob/a4d47e1c27c3c1efc0e94f770fc9064b0bc17bfc/docs/architecture/platform-orchestrator-boundary.md)
records the hosted integration direction. This link pins the reviewed proposal,
not merged Platform authority. Orchestrator retains the independent
authority adapters and [composition boundaries](docs/architecture/composition-and-dependency-injection.md#shared-mechanisms-and-independent-products)
needed by standalone and managed delivery.

The [discussion and research coverage](docs/research/collaboration-hierarchy-and-workspace-review-2026-10-22.md)
maps organizations, human/AI Teams, Tasks, Workspace naming, module foundation,
and Platform integration to their owners and remaining decisions. Service
topology and Dapr/Protobuf now have a separate
[canonical backend adoption](https://github.com/agent-teams-ai/agent-teams-orchestrator/blob/94a480d004e8e6eaf79507feeae30428d372a3d3/docs/decisions/0114-canonical-backend-stack-and-distributed-role-adoption.md).
The reconciled decisions and retained source history are recorded in
[branch integration status](docs/architecture/overview.md#branch-integration-status).
