---
id: architecture.sdk-transports
type: architecture
status: accepted
owner: clients/sdk
summary: SDK responsibility, contract generation, transport adapters, and compatibility rules.
related:
  - ADR-0111
  - ADR-0015
  - ADR-0016
  - ADR-0019
  - ADR-0021
  - ADR-0024
  - ADR-0036
  - ADR-0037
  - ADR-0058
  - ADR-0060
  - ADR-0071
  - ADR-0086
  - ADR-0064
  - ADR-0067
  - ADR-0114
  - architecture.deployment-profiles
  - architecture.local-host-lifecycle
  - architecture.public-control-contracts
  - architecture.persistence
  - domain.contexts.work-coordination
  - OD-001
  - OD-008
  - OD-016
  - OD-019
---

# SDK and Transports

## SDK role

The SDK is a typed client for orchestrator commands, queries, and subscriptions.
It contains no orchestration business logic and does not expose aggregates.

Illustrative API:

```ts
client.teams.create(input);
client.tasks.assign(input);
client.runs.create(input);
client.runs.cancel(input);
client.messages.send(input);
client.events.subscribe(options);
```

Method names are illustrative until public contracts are accepted.

The primary client surface is a handwritten, idiomatic facade organized by
capability or resource. It is not a generated protocol client and not one broad
interface with every operation.

Capability facades may share one internal connection, credential provider,
retry coordinator, and lifecycle owner. Interface segregation at the public
surface does not require a separate network connection for every capability.

Clients and scoped subclients are immutable and safe for concurrent use. The
internal backend is shared by composition, but environment detection never
silently changes transport, scope, or credential behavior.

## Universal SDK Service profile alignment

SDK work must follow the **S — service SDK** profile in the
[organization Universal SDK engineering standard](https://github.com/agent-teams-ai/.github/blob/main/docs/universal-sdk-standard.md).
Use Foundation's [Universal SDK authoring guide](https://github.com/agent-teams-ai/engineering-foundation/blob/main/docs/reference/universal-sdk.md)
for the shared development route. Orchestrator keeps its own public package,
contracts, runtime and release. This local adoption record distinguishes that
required route from an implemented, qualified or published product SDK.

- **Owner:** Orchestrator owns its API semantics, command identity, operation
  lifecycle, authorization metadata, versioning, pagination/subscription
  behavior and idiomatic capability facade. Runtime and product domains remain
  independently owned.
- **Contract/generation:** feature-owned Protobuf/Buf and JSON Schema remain
  canonical for their distinct audiences. Generated Connect/Protobuf stubs stay
  behind feature mappers; the root SDK exposes the handwritten facade and
  curated models. The accepted ADRs below remain authoritative.
- **Shared development route:** [package.json](../../package.json), the
  [workspace catalog](../../pnpm-workspace.yaml) and
  [native lock](../../pnpm-lock.yaml) own the exact Foundation, FMS, Stack and
  compiler tuple. Qualify that dependency graph through the existing repository
  tooling route when changing it. Foundation remains development-only and does
  not become a public SDK runtime dependency.
- **Qualification:** generated schema compatibility, actual service behavior,
  installed packed-consumer ergonomics, Node/browser/native target claims and
  release compatibility are separate gates. A proposed method or transport
  table is not E2E evidence.
- **No duplication:** use Foundation's existing package/public-API/pack and
  applicable SDK generation observation mechanisms. Do not add a second
  generator, generic RPC facade, common business model or per-language package
  without a concrete owner requirement.

### Service implementation and qualification route

Keep the one feature-owned Protobuf/Buf source and selected native generators.
Generate into owned generated-only directories; authored facades and package
metadata remain outside them. Reuse Foundation's public
`compareGeneratedSdkDirectories` from
`@agent-teams/engineering-foundation/sdk-generation` to compare complete fresh
outputs in a separate temporary directory with the accepted generated files.
Missing, extra and changed files are failures. Tool identity and Buf wire
compatibility remain separate checks; the comparator does not run a generator
or qualify a service call.

Build and pack through the native package route, then install the actual archive
in an independent consumer without workspace aliases or producer source access.
Exercise the real disposable service through the handwritten facade, useful
behavior and typed refusals, resource cleanup and the relevant contract vectors.
Each claimed language and target needs its own executed journey. Foundation's
document-origin TypeScript/Go Service example is a reference for that route;
Orchestrator's request identity, Operation, cancellation and scope semantics
remain its own qualification inputs.

Add these checks to the required native gate with the first SDK implementation.
Use the standard `sdk:generate`, `sdk:check` and `sdk:pack` names where applicable,
or explicitly map existing equivalent commands. The current `specs:generate`
and `specs:check` validate architecture models; they are not a product SDK
generation or installed-consumer gate. Do not introduce empty SDK commands.

| Stage at the 2026-12-11 reconciliation | Actual status |
| --- | --- |
| API ownership and required Service profile | Accepted architecture; the ADRs retain their scope |
| Product SDK package and generated language artifacts | Not materialized by this documentation change |
| Installed product SDK, actual service and supported-target qualification | Pending the owning implementation; architecture fixtures are separate evidence |
| Product SDK publication and consumer adoption | Pending their own release and product gates |

Identity's Service profile and Sync's Library profile demonstrate reusable
engineering routes. Their contracts, runtime dependencies and authentication
semantics do not transfer to Orchestrator.

## Responsibilities

An SDK may own:

- request and response typing;
- schema validation;
- authentication metadata;
- idempotency-key generation;
- transport retries that are safe by contract;
- pagination and subscription cursors;
- error-code mapping;
- protocol-version negotiation;
- connection lifecycle and explicit cleanup;
- language-idiomatic asynchronous iteration and cancellation primitives.

An SDK may not own:

- task assignment policy;
- retry or completion policy;
- runtime selection;
- message routing decisions;
- aggregate state;
- provider-specific behavior.

## Public and generated surfaces

Handwritten SDK methods and SDK-owned public models form the supported developer
surface. Generated protocol stubs and protocol-native messages remain behind
mappers and are not exported from the root SDK package.

Generated artifacts may be published separately for advanced transport
integration, but doing so does not make them the recommended SDK and requires an
explicit compatibility policy. Domain entities, application command models, and
frontend DTOs are never reused as public SDK models.

The internal transport interface is not a public extension point in the first
version. The local-Host and hosted adapters implement it behind the same facade;
an in-process backend is limited to tests. Publishing a third-party transport SPI
requires a separate ADR because it would freeze lifecycle, streaming, error, and
retry semantics beyond the supported adapters.

The TypeScript publication boundary is:

```text
@agent-teams/orchestrator-sdk
  Node import  -> explicit ESM output
  Node require -> explicit CommonJS output
  Browser      -> isolated ESM conditional export

@agent-teams/orchestrator-local-host
  Node only    -> Supervisor discovery, local auth, and lifecycle control
```

ADR-0036 retains Node.js 22 as the planned initial product SDK support floor.
The exact supported lines require the release matrix and installed-consumer
qualification; the repository's development Node version is separate evidence.
Generated Protobuf descriptors and Connect clients are bundled implementation
details and cannot be reached through root or deep imports.

## Contract source

ADR-0016 separates contract sources by audience:

- feature-owned Protobuf is canonical for public control commands, queries,
  operations, errors, and subscriptions;
- feature-owned JSON Schema Draft 2020-12 is canonical for integration events;
- `ar` owns its independent Runtime Published Language;
- language SDK source and API reports define each handwritten SDK surface.

The platform schema registry discovers and validates feature contributions, builds
publishable bundles, and runs compatibility tooling. It never defines, copies, or
rewrites business contracts.

Buf formats, lints, generates, and checks control Protobuf. Generated code is not
edited manually. The cross-language type profile, resource model, operation
lifecycle, mutations, pagination, and feeds are defined in
[Public Control Contracts](public-control-contracts.md).

Client control contracts are not reused automatically as context Published
Language or integration events. The owning feature may define each surface beside
the same capability, but separate mappings and compatibility policies preserve
their different audiences.

Inbound adapters map validated public contracts into transport-independent
application models. Application and domain code never import generated SDK types
or public control/integration contract types.

Schema-generated contract artifacts are lower-level inputs to language SDKs.
Every supported language receives an idiomatic facade rather than exposing a
foreign language's object model or generated RPC stub as the product API.

## Public HTTP host

[ADR-0114](../decisions/0114-canonical-backend-stack-and-distributed-role-adoption.md)
selects Fastify with `@connectrpc/connect-fastify` for the public Node HTTP Host.
Connect handlers are registered in the same server and process; Fastify is not
an extra network proxy in front of Connect. The feature-owned inbound adapters
map public messages into application models and invoke capabilities constructed
once by the role's composition. Framework and generated wire types remain at
the adapter boundary.

An application capability uses typed local calls within its role or an outbound
gRPC/Dapr adapter for a declared remote dependency. It does not reach private
services by calling its own public HTTP routes. Public and private adapters
preserve their separate contracts, trusted scopes and authorization rules.
Fastify is not mandatory for private RPC servers or durable workers that need
no public HTTP host. Direct JetStream delivery retains its owning consumer path.

The first Host implementation qualifies its exact Fastify/Connect versions
against the existing public API behavior and deployment probes. Framework
selection does not qualify load, Windows IPC, local packaging or graceful drain.
OD-001 retains the unresolved local transport choices. The
[shared backend adoption](../decisions/0114-canonical-backend-stack-and-distributed-role-adoption.md#shared-reference-and-local-adoption)
records the central source without duplicating its stack catalog here.

## Transport adapters

Expected inbound adapters:

- in-process adapter for tests;
- Connect adapter for local Host and hosted control operations;
- compatible gRPC adapter where a non-Connect client requires it;
- JetStream consumers for explicitly published integration commands or events.

JetStream is an orchestrator integration adapter, not an SDK backend. The normal
SDK never asks users to manage subjects, streams, consumers, or acknowledgements.

Not every operation should be a broker message. Immediate validation and queries
may use request-response transports while durable work and event delivery use the
event bus.

Commands and events never share one generic envelope. A durable command has one
logical owner, authorization, deadline, idempotency, acceptance, result-query, and
unknown-outcome semantics. An event is an immutable fact and may have many
consumers.

Every accepted official adapter passes one behavioral conformance suite.
An in-process test adapter may remove serialization and network overhead, but it
must not bypass authorization, idempotency, validation, scoping, error mapping, or
lifecycle semantics. OD-001 still selects the protected local IPC substrate; it
cannot replace the Supervisor-owned lifecycle fixed by ADR-0060.

The maintained Connect-Node transport supports direct Unix-domain-socket
operation through HTTP/1.1 `socketPath`. Unary calls and server streaming have
passed the same generated-contract and handwritten-SDK path without a custom
transport. The built-in HTTP/2 client path does not expose `socketPath`.
Therefore local UDS uses Connect HTTP/1.1 unless a later decision proves another
substrate. OD-001 remains responsible for Windows, production authentication,
credential rotation, and the final fallback profile.

NATS subjects, streams, consumers, and acknowledgements are not part of the
normal public SDK. The orchestrator may expose explicitly durable NATS
integration surfaces without making broker configuration the client programming
model.

## Service boundaries and language portability

[ADR-0114](../decisions/0114-canonical-backend-stack-and-distributed-role-adoption.md)
selects feature-owned Protobuf and standard gRPC through Dapr service invocation
for real private RPC boundaries. ADR-0114 selects coarse service roles; the
[service role map](deployment-profiles.md#service-role-map) owns their global
placement. These are accepted architecture choices, not qualification of an
exact runtime version or another public SDK backend.

| Boundary                             | Selected implementation                                                     | Contract preserved across deployment or language changes                                |
| ------------------------------------ | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Ordinary collaboration within a role | Curated internal APIs and typed local calls                                 | Owning application models and explicit feature dependency                               |
| Private RPC between declared roles   | Feature-owned Protobuf and standard gRPC through Dapr                       | Versioned schema, trusted scope, errors, deadlines, acceptance, and retry semantics     |
| Durable integration delivery         | Official JetStream SDK adapter directly invoking the owned application port | Event or command contract, inbox, outbox, acknowledgement, and reconciliation semantics |
| Public client control                | Connect edge and handwritten SDK                                            | Accepted public control and SDK contracts                                               |

The first real private boundary is Control Host to Team Topology's S3 persistent
Team create/get/list capability in a separate process through Dapr. Its first
production materialization includes the private schema, actual consumer, typed
port and ACL, role composition, and process/RPC conformance. A same-process
Connect router transport is useful for tests but does not satisfy this boundary.
Moleculer is not selected for this path and must not become an additional facade.
S1/S2 checker fixtures do not establish S3 persistence or deployment readiness.

Do not create speculative Protobuf services for every Get Modular entry, nested
feature, team, agent, or runtime session. Ordinary collaboration inside a role
retains application models and checked dependencies. Each Host role constructs
its capabilities once; inbound adapters invoke those handles. Code generation
removes repetitive stubs; contract semantics and compatibility still require
review. JetStream handlers call their owner directly without an incidental RPC
hop, and AR retains execution ownership.

Dapr supplies configured invocation discovery and routing mechanisms. The
selected deployment profile still names peer identity, authorization mapping,
message bounds, admission, deadlines, retries, recovery, and lifecycle owners.
Discovery and routing do not establish durable business ownership or autoscaling.
Selecting invocation does not adopt Dapr state, pub/sub, actors, or workflows.
Compose and Kubernetes qualification follows the deployment profile; the future
local Desktop composition retains Supervisor-owned component availability.

Host lifecycle closes admission before bounded drain. A propagated shutdown or
cancellation signal does not itself establish that admission barrier. Verify
Dapr policies on the actual standard-gRPC path, including sidecar and application
loss, typed failures, restart, overload, and accepted work recovery. Unary,
self-app, and streaming paths cannot inherit untested equivalent limits. One
retry budget applies to a logical operation across its hops; a timeout does not
prove a mutation failed or authorize another owner to repeat it.

A common Protobuf schema alone does not make a plain gRPC server serve the
Connect protocol. Private callers use the selected gRPC contract; browser clients
retain the public Connect edge. The private boundary does not change the accepted
HTTP/1.1 local UDS profile for public control. ADR-0114 separately selects the
public HTTP framework; it does not change that local transport contract.

Before claiming language portability, qualification replaces one representative
TypeScript capability with another-language implementation and runs the same
consumer contract fixtures. Consumers retain their business code; wiring may
change. The fixtures cover serialization, typed failures, trusted scope,
deadlines, duplicate commands, unknown outcomes, and original-operation lookup.
Accepted architecture and in-process fixtures do not establish that result.

## Additional client API styles

From the first application capability, all inbound adapters call the same narrow
owner-defined input port and map wire models to application input and output
types. This boundary applies to Connect, a future GraphQL resolver, and the
selected private gRPC adapter. Direct invocation remains available within a
role and in tests. The capability declares the framework-independent
[invocation profile](public-control-contracts.md#authentication-boundary)
it actually consumes; no global service bag or mandatory generic context is
introduced. Its authorization port remains responsible for access decisions.

Connect remains the canonical public control transport. A real client need may
later justify GraphQL as an additional inbound adapter, most likely for composed
read models used by Web or Desktop clients. It reuses the owning application
commands and query ports. A new composed view may require an owned batch query
port or read projection with declared consistency. Domain invariants, trusted
tenant scope, authorization, mutation idempotency, operation receipts, and feed
recovery retain their existing owners. GraphQL does not authorize cross-context
database access.
Composed queries use consumer-owned query ports and ACLs against the providers'
Published APIs. Batch queries belong to the relevant query owner. A projection
declares its consistency and watermark; nested fields do not create an atomic
snapshot across contexts or grant access through a generic repository registry.

A GraphQL adapter owns its schema, resolvers, authentication mapping, pagination,
error and nullability mapping, query cost limits, and transport-specific tests.
Resolver execution uses bounded request-scoped batching and caching, explicit
cost limits, and cancellation propagation. The official
[GraphQL performance guidance](https://graphql.org/learn/performance/)
describes batching and demand control for composed queries.
Request caches are isolated by authenticated scope, and each data access retains
the owning authorization policy. A request disconnect does not cancel previously
accepted durable work. Request resources and operation transactions follow the
[composition scopes](composition-and-dependency-injection.md#lifetimes-and-scopes).
The adapter maps into the same transport-independent application models as
Connect and must pass the same capability behavior fixtures. It is not a second
source of business contracts, does not expose domain entities directly, and does
not turn the internal transport interface into a public extension point.

GraphQL is added capability by capability after an explicit consumer and query
shape exist. Changes may extend the inbound and owned query paths while
preserving existing domain and handwritten SDK behavior. Schema design,
authorization, limits, subscriptions, and compatibility still require
implementation work.
The first materialized capability and adapter supply the corresponding
[behavior and mapping evidence](testing-strategy.md#contract-tests); this plan
does not claim that prose alone enforces cross-transport equivalence.

## Client realtime edge

Centrifugo is the default replaceable realtime edge selected by ADR-0058. It
accelerates live delivery to interactive clients but does not replace the
authoritative application feed or the Connect control API.

```text
capability SDK subscription
  -> internal RealtimeFeedBackend
       -> Centrifugo live adapter
       -> Connect snapshot, resume, and reconciliation adapter
  -> application feed event and application cursor
```

The internal backend hides Centrifugo channels, JWT claims, offsets, epochs,
recovery flags, and transport errors. Public SDK users see feed identity, typed
events, opaque application cursors, checkpoints, and typed gap or expiry
outcomes. The SDK never asks users to configure Centrifugo.

The SDK requests an opaque subscription descriptor and short-lived token from
the Host through Connect. The descriptor supplies the adapter endpoint and
internal channel identity required by the backend without exposing them as stable
public API. Refresh repeats Host authorization; the Supervisor and Local Connector
never mint product subscription tokens.

A Centrifugo publication is an optimization over a committed context-owned feed
item. It may contain a bounded authorized client projection or only a wake
reference, according to the feature's classification manifest. It is never a raw
domain event, JetStream envelope, or authority credential.

When Centrifugo cannot prove continuity, the SDK does not continue past a silent
gap. It obtains the authoritative snapshot and resume cursor through Connect, or
resumes the owning feed from the caller's checkpoint. Centrifugo history remains
a short reconnect cache and its position is not persisted as the application
checkpoint.

Client publication and generic realtime RPC are disabled. Product mutations,
including Conversation messages, always enter through typed application commands.
An accepted alternative realtime adapter must pass the same authorization,
reconnect, recovery, duplicate, gap, slow-consumer, and cleanup conformance
fixtures.

## Local bootstrap and target selection

The [first-agent research scenario](../research/shared-research-integration-plan.md#first-agent-and-deployment)
compares the same SDK journey across local and remote Targets.

The public SDK and local process administration have different authority:

```text
Product CLI / Desktop
  -> Local Connector
       -> Local Host Control Client -> Local Supervisor
       -> Orchestrator SDK -> Orchestrator Host
```

The Local Connector may ensure and discover an explicitly selected local target.
After an authenticated instance, protocol, and capability handshake, normal SDK
traffic connects directly to the Host. The Supervisor does not proxy commands,
queries, operations, or subscriptions.

The ordinary SDK cannot install, update, start, stop, or kill local components.
Explicit CLI administration commands may use a separately packaged, narrow Local
Host Control Client. An OS-specific bootstrapper in the local CLI/Desktop
composition may register or start an absent Supervisor. Browser-safe SDK packages
never import either capability.

Target resolution is deterministic:

- `Target` identifies a concrete local or remote deployment and trust boundary;
- `Client Profile` selects a target and optional default scope;
- an Execution Directory is a project-scoped technical filesystem resource;
- a frontend Workspace presents navigation or a saved view over the selected
  Target and authorized Tenant/Project;
- no failed target silently falls back to another local or remote target;
- project and workspace files cannot select endpoints, credentials, installation
  channels, or trust policy.

[ADR-0111](../decisions/0111-human-collaboration-and-execution-directory-terminology.md)
selects Execution Directory while preserving `WorkspaceRegistration` and
`ExecutionWorkspaceAllocation`. Neither the filesystem resource nor the frontend
Workspace controls connection configuration or grants authorization. The term
includes remote filesystem views; exact public API spelling and any migration
remain open under OD-019.

The default local target is zero-touch. Foreground and ephemeral modes are
explicit target modes for development and CI and cannot accidentally adopt the
durable target's process or data root.

A compatible active Host is reused. An ordinary SDK call never triggers component
replacement. An incompatible client receives a typed compatibility outcome;
privileged drain and activation remain outside the ordinary SDK.

## Behavioral contract

The SDK contract includes behavior, not only request and response types:

- SDK SemVer and control-protocol schema versions are separate;
- capability negotiation reports supported operations and limits explicitly;
- credential caching and single-flight refresh are keyed by canonical provider,
  authority, audience, tenant, scope set, and delegation context;
- one logical call performs at most one compare-and-refresh after authentication
  failure; a stale failure cannot evict a newer credential;
- one durable command has one caller-supplied `requestId`, used only for
  idempotency and unknown-outcome recovery;
- complete idempotency scope is the authenticated canonical resource scope plus
  a stable server-derived command descriptor plus `requestId`;
- Operation state and receipts remain feature-owned; the common Operations API
  routes by server-owned kind and route bucket and owns no central write
  registry;
- crash-safe callers persist a caller-selected request ID before first send;
- accepted durable commands return recoverable, serializable operation handles;
- `CreateRun` command completion and Run readiness observation are independent;
- Run readiness exposes a typed snapshot, resumable feed, and SDK-local
  `waitFor` conditions without putting observer preferences into command
  identity;
- operation cancellation cancels the local wait or transport request only;
- cancelling an orchestration run is a separate explicit command;
- disconnecting or closing a client never implicitly stops `DURABLE` work;
- terminal closure and `Ctrl+C` detach a generic SDK wait or subscription only;
- a product CLI may explicitly sponsor `CLIENT_BOUND` Run lifetime and translate
  clean exit or sponsorship expiry into an idempotent business cancellation;
- automatic retries are limited to reads and commands declared idempotent;
- one logical command keeps the same `requestId` across transport retries;
- SDK Operation handles persist the complete opaque Operation name rather than
  relying on a request ID;
- idempotency fingerprints use versioned semantic canonicalization rather than
  raw serialized bytes;
- full-result retention and historical key-reuse detection are separate
  contract horizons;
- an ambiguous delivery result becomes a typed unknown outcome with a
  reconciliation query, never a blind retry;
- pagination and subscription cursors are opaque;
- unbounded lists are paginated from v1 and use scope-bound keyset tokens;
- subscriptions expose language-idiomatic asynchronous iteration with bounded
  buffering and explicit reconnect, gap, expiry, and slow-consumer behavior;
- callers own durable subscription checkpoints;
- snapshot bootstrap returns the applied watermark and matching resume cursor;
- durable replay reads from the owning feed log; transport or in-memory
  notifications only wake readers and never become replay state;
- expired cursors fail before any partial retained tail is exposed;
- cursors are integrity protected and bound to their issuing feed and scope;
- resumable auth reconnect requires a credential with enough usable lifetime to
  make forward progress and stops under repeated same-checkpoint auth churn;
- one merged event view cannot claim global ordering or one resumable cursor when
  its underlying feeds do not provide those guarantees;
- client cleanup is explicit and releases SDK-owned connections, iterators, and
  local connector state without terminating independently owned durable work or
  bypassing an explicitly created Run sponsorship.

The last cleanup rule means connections and SDK-owned iterators, not the
Supervisor-managed Host. Lifecycle administration uses a separate privileged
control surface and never relies on SDK connection reference counts.

Server cursor verification uses a persisted keyring with explicit key IDs and
transactional `active -> previous -> retired` rotation. A bounded grace period
accepts active and previous keys; unknown, retired, tampered, expired, and
scope-mismatched cursors remain distinct typed outcomes. Public cursors may expose
a key ID but never key material.

Deadlines, cancellation, business rejection, stale state, authorization failure,
transport failure, and unknown outcome are distinct semantics. Transport-native
status codes and exceptions are mapped into the stable public error model selected
by OD-016.

## Compatibility

The initial product exposes one control-contract major family, `v1`. No
speculative `v2` package, facade, mapper, or generated client exists. Compatible
evolution remains in v1; a later major requires the explicit migration decision,
support horizon, and retirement plan in ADR-0037.

Contracts follow additive evolution where possible:

- required fields cannot be added to an existing version;
- semantic changes require a new schema version;
- unknown additive fields must be tolerated where the protocol permits;
- unknown event variants and enum values retain their numeric identity through an
  explicit handwritten-SDK fallback;
- published v1 fields remain present and deprecated; removal plus reservation
  requires a later breaking major;
- published field names/numbers, enum names/numbers, service/method names, and
  existing oneof membership are immutable within v1;
- new request oneof variants and required behavior are gated by protocol-minor
  and capability negotiation, not wire compatibility alone;
- unknown typed error details do not hide the stable error code/reason or known
  details;
- direct binary Protobuf relays preserve unknown fields, but SDK/application DTO
  mapping never claims transparent unknown-field preservation;
- SDK and server compatibility is tested as a matrix.

Compatibility tests cover the supported previous SDK against the current server
and the current SDK against supported previous server versions. Package version
checks alone never replace protocol negotiation.

The matrix includes previous/current TypeScript and Go clients and servers,
unknown enum/detail fixtures, request-capability negative controls, opaque cursor
round trips, and direct binary unknown-field preservation in both languages.

The cross-language contract pipeline must continuously prove at least one
TypeScript and one non-TypeScript generated client. Buf lint, format,
deterministic generation, generation-drift detection, and breaking-change checks
are repository gates. Before public v1, `FILE` breaking results require explicit
review; after v1, the accepted compatibility policy becomes blocking.

## Pre-v1 freeze gate

The following decisions must be explicit before the first public stable SDK.
Changing them later is expected to require broad client refactoring:

1. exact public resource names and remaining workspace-scope rules;
2. public error taxonomy and safe diagnostics;
3. concrete identity provider, grant, and revocation model;
4. exact local IPC substrate and packaging support matrix;
5. SDK SemVer, deprecation, and compatibility support window;
6. package registry, provenance, signing, and compatibility support policy;
7. feature-specific payload limits and artifact transfer profiles.

These are release gates, not reasons to place unresolved behavior in domain code.
OD-001, OD-008, OD-012, OD-016, and OD-019 retain ownership of their unresolved
choices.

## Package and browser release gates

SDK release validation installs the packed artifact rather than importing the
source workspace. It covers:

- the publish-file allowlist and a negative generated-subpath import;
- Node ESM and CommonJS on every supported Node line;
- TypeScript `NodeNext` and `Bundler` resolution;
- browser conditional resolution, forbidden dependency graphs, and tree shaking
  with esbuild and Rollup;
- supported previous compiled consumers against the current additive package;
- Connect-Web unary and resumable server-stream behavior through a CORS proxy;
- package and browser gzip budgets;
- public API extraction and SemVer review.

Production reverse proxies must preserve incremental server-stream chunks,
Connect headers, CORS preflight and exposed response headers, cancellation, and
idle timeouts. A deployment conformance probe rejects a profile that buffers a
control feed until completion.

Browser Fetch implementations may coalesce multiple application frames. SDK
correctness and UI state therefore use `eventId`, per-feed sequence, opaque
cursor, and duplicate suppression, never one callback per upstream write or the
wall-clock timing of individual browser chunks.

Every hosted proxy profile passes two readiness gates:

1. static configuration validation;
2. a dynamic Connect-Web probe covering CORS, unary calls, first-stream progress,
   heartbeat-aware idle survival, cancellation, deadlines, typed errors,
   authentication rotation, cursor resume, duplicate suppression, and limits.

The maintained nginx streaming location disables response buffering and
compression and sets its read timeout above the declared heartbeat gap. The
maintained Envoy route disables generic request and stream idle timeouts or sets
explicit heartbeat-aware values. Equivalent custom profiles must pass the same
probe rather than copying implementation-specific settings blindly.

Feature-owned application message limits remain below proxy hard limits so normal
oversize rejection produces the stable typed public error. Proxy-generated
`400`, `413`, or `431` responses may bypass application CORS and error mapping and
therefore remain deployment diagnostics, not stable SDK error contracts.

## Offline client integration

[Sync Foundation](https://github.com/agent-teams-ai/sync-foundation) owns portable
command settlement and optional PowerSync/Get Modular adapters. Its
[Library profile adoption](https://github.com/agent-teams-ai/sync-foundation/blob/bcf920df7e3f248789f267f1bc631800f28215b5/docs/integration/universal-sdk.md)
and [consumer readiness](https://github.com/agent-teams-ai/sync-foundation/blob/bcf920df7e3f248789f267f1bc631800f28215b5/docs/integration/consumer-readiness.md)
provide reusable examples and the existing Work metadata mapping. Reuse those
owners before adding a local synchronization mechanism. They are reference
evidence, not an Orchestrator product adoption or a second API definition.

| Boundary | Existing owner and reuse rule |
| --- | --- |
| Task command, opaque ETag, authorization, receipt and Operation | Work Coordination; preserve its canonical contracts and atomic PostgreSQL transaction |
| Application persistence and outbox | The owning context's MikroORM adapter under the [persistence boundary](persistence-boundary.md); a client replica is not another authoritative database |
| Submit, persist receipt, acknowledge upload | Sync's public `settleUpload`; an unknown result remains pending |
| Durable upload queue and retries | The selected upstream engine; an SDK transport call must not add a second durable queue or automatic retry owner |
| Projection, draft, conflict and observation semantics | The consuming feature and frontend Host through narrow headless ports |
| Store, pending work and receipt lifetime | Host ownership outside replaceable module generations; GM composition and LMU retain their existing boundaries |

Fully Local uses its local authoritative owner. WAN independence and independent
client custody while that owner is unavailable are different requirements.
Select the needed client profile in the feature's existing admission. Keep one
command/receipt owner across direct and replicated paths; do not copy a Notes
Host's SQL, DTOs or numeric revision rules into Work.

For the first optional metadata connection, refresh Sync's
[Work mapping](https://github.com/agent-teams-ai/sync-foundation/blob/bcf920df7e3f248789f267f1bc631800f28215b5/docs/integration/consumer-readiness.md#work-metadata-adoption-contract)
against the current [Work owner](../domain/contexts/work-coordination/README.md)
and [sandbox contract](../contracts/desktop-runtime-migration-admission-v1.md).
Preserve masked absence versus explicit clear, opaque ETags, the original request
identity and the server-owned Operation name. Acceptance, terminal result and
authorized observation are distinct. A newer draft survives settlement of an
older command; account/Target changes retain the original pending work. Actual
adoption proves offline edit, restart, reconnect, lost response, one owner
effect, current authorization and the direct profile on the consuming feature.

### Reference evidence and package selection

The 2026-12-11 [D11 delivery record](https://github.com/agent-teams-ai/sync-foundation/pull/23#issuecomment-7626396038)
binds the qualified standalone Node/Chromium profiles to main
`b573e072e989b25713e0200ce698c70b60406467` and
[resulting-main qualification](https://github.com/agent-teams-ai/sync-foundation/actions/runs/48817975358).
It covers real installed archives, PostgreSQL/PowerSync, SQLite, Chromium and a
bounded GM/LMU join. It does not qualify Orchestrator integration, production IAM,
automatic restore continuity or additional platforms.

| Artifact at that reconciliation | Permitted interpretation |
| --- | --- |
| Published `@agent-teams/sync-foundation@0.1.0` | Existing registry release; it predates the `./contracts` entry |
| Qualified `0.2.0` source candidate | Use only its exact retained archive and native lock for the qualified profile until separate registry publication is verified |
| Private `@agent-teams/sync-contracts` archive | Contract-only qualification; not a public npm dependency |
| [Standalone Notes application PR #24](https://github.com/agent-teams-ai/sync-foundation/pull/24) | Merged at `bcf920df7e3f248789f267f1bc631800f28215b5`; independently installed Node/Linux/Chromium startup, offline restart and reconnect journey; retain its exact source/archive and target limits |

The merged [standalone developer journey](https://github.com/agent-teams-ai/sync-foundation/blob/bcf920df7e3f248789f267f1bc631800f28215b5/docs/plans/standalone-developer-experience-plan.md)
provides a usable application reference with its own setup, build, service and
foreground stop/start commands. Reuse that maintained guide and its evidence
before designing another demonstration Host. Its disposable SQL admission does
not change Orchestrator's MikroORM persistence rule, and the application archive
does not establish a new npm publication or an Orchestrator integration.

The subsequent [0.3.0 release record](https://github.com/agent-teams-ai/sync-foundation/blob/1c7c283303074fc86219ce2ffe0d372e85b250e6/docs/integration/qualification.md#released-030-and-exact-main-qualification-2026-12-13)
binds the current published archive to
`b0374e4eae27228f2b083497edc729ac8e62fa39` and
[release run 49163776553](https://github.com/agent-teams-ai/sync-foundation/actions/runs/49163776553).
Its portable public entry and type-only contracts are the selected reference
for a future independently installed Orchestrator TEST consumer. The original
SDK archive from [the no-WAN release artifact](https://github.com/agent-teams-ai/sync-foundation/actions/runs/49163776553/artifacts/16697326622)
has SHA-256 `47d08019787f9304dd5629a1135aa37d9a03d775001bc530a8ff2bb31096e4c8`.
The producer's release and native profiles passed; this does not establish
Orchestrator product integration. No new Task or frontend feature is admitted.

The newer `0.4.0` source candidate exposes a live entry with an exact LMU 0.4.0
optional peer. The 26 December registry read still reports `0.3.0`, with optional
Assembly `^0.8.0` and PowerSync common `^2.5.0` peers. The source manifest at
[`1c7c283303074fc86219ce2ffe0d372e85b250e6`](https://github.com/agent-teams-ai/sync-foundation/blob/1c7c283303074fc86219ce2ffe0d372e85b250e6/packages/sync-foundation/package.json)
also selects Core `^0.8.0` and Resources `^0.2.3`; that is source evidence, not
a published `0.4.0` artifact. The independently qualified Orchestrator live test cohort
selects LMU 0.5.0. Keep the portable Sync surface independent, and require a
matching qualified successor before joining the live SDK entry to that cohort.
Do not override the peer, add a second durable queue, or depend on the
unpublished source candidate.

The SDK archive embeds its public contract declarations. Consumers do not need a
private workspace override or Foundation at runtime. Keep publication,
independent fixture qualification and actual product adoption separate; a
candidate package version or a merged example alone proves none of the others.

## Client-specific adapters

[Agent Teams Frontend](https://github.com/agent-teams-ai/agent-teams-frontend)
owns Web/Desktop/Mobile product clients and their shared presentation. Clients
translate local DTOs into public SDK contracts; IPC, state stores, UI models,
renderer selection and native privilege adapters remain outside this repository.
[UI Foundation](https://github.com/agent-teams-ai/ui-foundation) owns neutral UI
mechanisms and [Management](https://github.com/agent-teams-ai/agent-teams-management)
owns candidate common administration and optional functional admin UI. These
are consumer boundaries, not Orchestrator runtime dependencies. SaaS/self-hosted
reuse the same applicable frontend; no backend API or CLI ownership changes.

This prevents `TeamCreateRequest` or another current frontend DTO from becoming a
permanent domain boundary by accident.
