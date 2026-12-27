---
id: architecture.testing
type: architecture
status: accepted
owner: architecture/quality
summary: Required test layers, conformance suites, architecture checks, and quality gates.
related:
  - ADR-0117
  - ADR-0114
  - ADR-0115
  - ADR-0028
  - ADR-0015
  - ADR-0016
  - ADR-0017
  - ADR-0019
  - ADR-0045
  - ADR-0046
  - ADR-0047
  - ADR-0048
  - ADR-0049
  - ADR-0050
  - ADR-0055
  - ADR-0057
  - ADR-0058
  - ADR-0060
  - ADR-0071
  - ADR-0078
  - ADR-0080
  - ADR-0089
  - ADR-0092
  - ADR-0094
  - ADR-0064
  - ADR-0065
  - architecture.local-host-lifecycle
  - architecture.deployment-profiles
  - architecture.security
code_anchors:
  - pattern: architecture/executable-specs/**
    enforcement: advisory
  - pattern: scripts/orchestration-specs/**
    enforcement: advisory
---

# Testing Strategy

## Risk-based test selection

Add or extend tests only when they protect a concrete, plausible regression,
invariant, or declared contract that existing evidence does not adequately
cover. Use the smallest sufficient test layer that can actually expose that
failure. Reuse existing behavioral fixtures; duplicate coverage across layers
only when each layer detects a distinct failure.

Do not add tests that copy production logic as their oracle, verify only a
mock's configured response, assert incidental implementation details, inflate
coverage percentages or test counts, or create snapshot churn without
protecting a meaningful contract. Independent expected outcomes and contract
golden fixtures remain valid.

Prose-only, reversible documentation changes do not require new tests. Run the
existing checks required for the changed surface. Broaden or repeat testing only
for a concrete remaining risk, changed evidence inputs, or an applicable
mandatory gate.

This selection rule does not waive accepted conformance, security, concurrency,
process-boundary, deployment, or release gates. It introduces no separate
approval or reporting artifact.

## Test layers

### Domain tests

Fast, deterministic tests for:

- aggregate invariants;
- value-object validation;
- state transitions;
- domain events;
- policy edge cases.

Domain-heavy features also use property-based value-object tests, aggregate
command-trace tests, invalid-state construction tests, and explicit assertions
that domain events remain distinct from public integration-event fixtures.

They use no mocks for infrastructure because infrastructure is absent.

### Pre-production executable state specifications

Accepted Orchestrator-owned semantics may be captured before production package
admission as strict [canonical JSON specifications](../../architecture/executable-specs/orchestrator-state-machine.schema.json)
with deterministic traces and fault cases. The current specifications cover only
ADR-0079 `RunAuthorityState` plus `RunAuthorityGeneration`, and ADR-0080
`OrchestrationProject` identity lifecycle.

The JSON files are authoritative for this harness. Strict schema validation,
property tests, and a semantic mutation pack protect their invariants. XState and
its graph package derive pure test and Mermaid views without actors, services,
timers, actions, persisted snapshots, or Agent Runtime state. Deterministic
derived evidence lives under `architecture/executable-specs/fixtures/proof-artifacts`
and changes only through the explicit generation command; the blocking check
compares expected content without writing files.

This is partial evidence only. It does not accept the proposed tactical dossiers,
activate a production package, define Agent Runtime contracts, or pass an
implementation-readiness gate.

Foundation 0.11.0 validates the consumer-owned executable-specification catalog
and classifies the harness source boundary as development tooling. XState, graph,
schema, and property-test dependencies remain exact development dependencies and
cannot cross into a runtime source boundary. The Foundation capability validates
static connectivity only; the repository-owned property, mutation, and model
scripts remain the independent executable evidence gates.

### Application tests

Test use cases through ports using deterministic fakes:

- transaction behavior;
- authorization and policy coordination;
- idempotency;
- optimistic concurrency;
- outbox creation;
- failure mapping.

### Get Modular composition qualification

ADR-0117 selects Get Modular; the
[module foundation gate](implementation-readiness-gates.md#module-foundation-before-business-expansion)
owns activation evidence. Each real production root must use the central
conformance kit with an independently written wiring oracle, failed/cancelled
construction cases, and resource ownership evidence. Pure domain tests remain
framework-free. Packed-artifact tests and supported-toolchain growth complement
runtime smoke tests; none substitutes for actual nested source conformance.

The current profile and Foundation compatibility tests prove only immutable
binding, preserved flat coverage, and rejection of premature construct activation.
They do not prove that existing features already use Get Modular or qualify its
runtime, browser behavior, or scale. Add those claims only with their bounded
consumer evidence, not by renaming an existing test.

### Contract tests

Validate:

- Protobuf control-contract and JSON integration-event compatibility;
- event envelopes;
- SDK/server compatibility;
- runtime-adapter conformance;
- transport error mapping.

For the first application capability, behavior fixtures call its input port
without Connect, GraphQL, Dapr, generated messages, or a DI container. The
first wire adapter adds mapping fixtures for trusted scope, typed failures, and
applicable deadline/cancellation behavior, plus negative architecture fixtures
for framework leakage. The [additional API profile](sdk-and-transports.md#additional-client-api-styles)
reuses those capability fixtures when GraphQL is introduced, adding nullability,
error mapping, query-cost rejection, and authenticated cache isolation. An owned
composed or batched query also proves bounded backend calls, per-key outcomes,
and its declared consistency. Durable-work disconnect semantics are checked only
for capabilities that accept durable work. These are first-materialization
obligations, not a claim that unimplemented adapters are already qualified.

### Security architecture conformance

The deterministic security gate validates feature-owned data-classification
manifest fragments and executes paired allow/deny fixtures for cross-tenant
substitution, malicious workspace configuration, prompt authority confusion,
controlled egress and SSRF, replay and stale authority, credential leakage, and
unredacted operational output.

These fixtures are architecture fitness functions. They do not replace
context-owned authorization tests, adapter threat tests, hosted tenant-isolation
tests, or `ar`-owned runtime enforcement conformance.

### Reliability architecture conformance

The reliability gate validates candidate SLI specifications, deployment profiles,
strict invariants, resource budgets, owners, lifecycle state, and metric
attributes. Negative fixtures prove that high-cardinality dimensions, active
objectives without approval evidence, and 100 percent targets are rejected.

This architecture gate does not prove a production SLO. Activating an objective
also requires representative measurements, controlled failure evidence,
product-owner approval, an operational owner, and an enforceable error-budget
policy.

Integration-event compatibility tests use separate exact producer and
major-compatible consumer-reader schemas. Their matrix covers additive payload
fields, required-field removal, incompatible type changes, unsupported major
versions, mismatched event-type and schema-version majors, unknown string values,
duplicate `eventId`, malformed JSON, and redacted terminal rejection. A closed
producer schema passing validation is not evidence that an older consumer can
read a newer additive payload.

Cross-context fan-out conformance publishes one producer-owned source fact to
independent durable consumers. It proves that one unavailable consumer does not
block the others, redelivery creates no duplicate local effect, the same
producer/event identity deduplicates across migration routes, and human
notification mute or digest state cannot suppress Agent Attention or context
invalidation.

All official SDK transports run one behavioral conformance suite covering:

- validation, authorization context, and project scoping;
- idempotency keys, retry safety, duplicate commands, and unknown outcomes;
- full-receipt expiry, compact tombstones, reuse-detection expiry, and same-key
  fingerprint conflicts;
- stable semantic fingerprints across equivalent wire encodings;
- canonicalization-version retention and safe comparison across supported
  idempotency horizons;
- accepted-versus-completed long-running operations;
- caller-persisted command IDs, SDK crash before response, deterministic operation
  lookup, and operation-handle restoration in another process;
- command-ID conflict, result expiry, tombstone expiry, and canonicalization
  version retention;
- local cancellation versus explicit business cancellation;
- cancellation-versus-completion races and privileged termination separation;
- disconnect and explicit client cleanup without terminating durable work;
- stale ETags, invalid field masks, and protection against old-client field loss;
- live-keyset and snapshot pagination, scope-bound tokens, changed queries,
  authorization rechecks, and token expiry;
- stream reconnect, duplicates, gaps, cursor expiry, bounded buffering, and slow
  consumers;
- snapshot-watermark handoff, projection lag, resume vectors, and caller-owned
  checkpoints;
- credential refresh concurrency, token expiry midstream, tenant substitution,
  delegation, and one bounded forced refresh;
- Supervisor and Host spoofing, stale locators, rotating endpoints, instance and
  boot identity, renderer isolation, and lifecycle-capability separation;
- concurrent CLI and Desktop discovery converging on one compatible Host;
- incompatible client, Supervisor, Host, and component versions with no silent
  replacement or fallback;
- generic SDK disconnect and observer `Ctrl+C` without durable-work cancellation;
- attached CLI clean exit, abrupt death, sponsorship expiry, stale heartbeat,
  bounded cancellation, and detached Run survival;
- unknown additive fields, event variants, and enum values;
- binary and ProtoJSON golden fixtures for TypeScript browser, TypeScript Node,
  Go, and the accepted Rust transport;
- stable error mapping and safe diagnostic redaction.

SDK compatibility CI tests the supported previous SDK against the current server
and the current SDK against supported previous servers. Public API reports, Buf
format/lint/breaking checks, generated-code drift checks, package consumer
fixtures, and documentation examples are release gates once package
implementation begins.

During Desktop migration, the same application-capability fixtures run through
Electron IPC, hosted HTTP compatibility routes, Connect, and the direct
handwritten SDK backend. They verify equivalent authorization, durable command
identity, Operation recovery, progress projection, cancellation, feed resume,
errors, and redaction. Provider-specific compatibility routes are excluded from
the target public Orchestrator API.

TypeScript SDK publication tests install the real packed artifact and cover the
publish allowlist, explicit Node ESM and CommonJS entry points, browser conditional
exports, TypeScript `NodeNext` and `Bundler`, esbuild and Rollup tree shaking,
forbidden browser dependencies, forbidden generated deep imports, previous
compiled consumers, bundle-size budgets, and Connect-Web streaming through a
cross-origin proxy. Source-workspace imports do not satisfy this gate.

Hosted proxy conformance runs Chromium, Firefox, and WebKit through every
maintained nginx and Envoy profile. Static configuration validation is necessary
but insufficient: dynamic probes detect response buffering, compression-induced
delay, short idle timeouts, missing CORS headers, broken cancellation, auth
rotation and resume failures, and proxy limits below the typed application limit.
Tests allow browser frame coalescing while requiring ordered, gap-aware,
deduplicated feed semantics.

Each narrow runtime capability port has a conformance suite. The applicable suites
run against the fake runtime, legacy compatibility adapter, and `ar` adapter.
Capability discovery tests verify that an adapter cannot claim unsupported resume,
approval, streaming, or recovery behavior.

Runtime integration uses two complementary conformance layers:

- `ar`-owned Runtime Published Language/API conformance validates canonical wire
  schemas, compatibility, typed errors, idempotency, capability negotiation,
  ordering, replay, redaction, and ambiguous outcomes;
- orchestrator-owned runtime-port conformance validates ACL mapping and the
  consumer semantics required by each narrow port.

Both repositories run the applicable shared Published Language fixtures in CI.
The orchestrator additionally verifies permission decision replay, same-ID
payload conflicts, stale published concurrency preconditions, expired decisions,
capability scope mismatch, unknown enforcement outcomes, event replay, duplicate
and gap handling, runtime epochs, cursor persistence, and snapshot reconciliation.
Shared contract tests verify that execution fences never enter the Runtime
Published Language, Runtime ACL, persistence, SDK models, public schemas,
snapshots, logs, or safe diagnostics. AR-owned tests verify stale-fence enforcement
internally.

The migration-derived runtime matrix additionally verifies:

- process liveness, session availability, context application, pending
  interaction, participant readiness, and completion remain distinct;
- context application without a model turn produces no assistant or tool effect;
- partial participant failure does not disturb healthy siblings without an
  explicit Run policy outcome;
- late reconciliation can promote a pending participant without relaunching
  healthy runtime sessions;
- stale launch, input, permission, reconcile, and stop commands are rejected
  before an external effect;
- accepted input, provider processing, visible output, and product processing
  acknowledgement remain distinct outcomes;
- uncertain delivery and stop preserve evidence and enter reconciliation;
- shared provider-host adoption and release never transfer or stop another
  session's ownership.

AR-owned provider-adapter conformance additionally covers exact host-adoption
identity, cross-process startup single-flight, PID reuse, execution-proof
freshness, provider message ordering, and precedence when provider status and
durable transcript evidence disagree.

Operational rejection tests verify that credentials, prompts, attachments, raw
payloads, and unkeyed digests of secret-bearing content never enter audit or
quarantine records.

Each production persistence adapter runs:

- platform technical harnesses for transactions, crash simulation, migrations, and
  backup/restore;
- its context-owned semantic suite for aggregate, repository, query, and scope
  behavior;
- applicable capability suites for event outbox, command dispatch, inbox, tenant
  isolation, and projection cursors.

Exact-value conformance for Usage Metering, Usage Accounting, and Consumption
Governance covers BigInt values above `Number.MAX_SAFE_INTEGER`, canonical decimal
parsing, scale conversion, half-even and policy-specific rounding, currency
mismatch, allocation conservation, malformed values, overflow, and lossless
contract/persistence round trips. PostgreSQL fixtures prove bounded aggregate
overflow, `bigint`/`numeric` string mapping, and rejection of exact values exposed as
JSON numbers. Exact-time fixtures cover microsecond preservation, negative epoch
conversion, explicit rounding, DST gaps and folds, period boundaries, and
provider evidence with finer precision. The same semantic vectors run through
native local and hosted PostgreSQL bindings.

Each local and hosted mutating capability runs its declared conflict matrix against
real PostgreSQL. Tests force same-revision races, write skew, deadlocks,
serialization failures, lock-order inversions, timeout, complete-Unit-of-Work
retry, and lost commit acknowledgement. ADR-0114 applies ADR-0050's concurrency
requirements to both profiles; a single-client spike, process mutex, or
in-memory adapter does not substitute for that evidence.

Migration tests distinguish transactional and online-resumable steps. They kill
the runner after intent persistence, external operation dispatch, ambiguous
response, verification, and completion recording; rerun under the same generation;
and prove that compatibility never advances before verified completion.

Local and hosted tenant-isolation fixtures exercise application predicates and PostgreSQL
RLS independently. They cover pooled connection reuse, forbidden session-level
tenant state, transaction-local reset after commit and rollback, missing context,
cross-tenant identifiers, prepared statements, owner and `BYPASSRLS` hazards,
separate migration and maintenance identities, background dispatch, connection
loss, retry rebinding, and pool plus checked-out-client error handling.

Optional PgBouncer fixtures repeat the hosted semantic suite through transaction
pooling and force physical-backend switches. Negative controls cover plain
session `SET`, SQL-level prepared statements, `LISTEN`, advisory locks, preserved
temporary tables, holdable cursors, statement pooling, pool-level repository
calls during a Unit of Work, and tenant identity in startup parameters.

Hosted PostgreSQL failover and recovery suites exercise asynchronous and synchronous
replication profiles separately. They verify explicit RPO outcomes, transaction
phase classification, same-command reconciliation, replica-lag read policy,
endpoint and deployment-epoch replacement, tenant rebinding, old-primary fencing,
physical base backup, archived WAL, selected-point restore, context watermarks,
and fail-closed too-early, too-late, missing-WAL, and corrupted-WAL plans.
They treat physical cluster PITR separately from logical context export/import and
prove that a schema dump is never accepted as physical PITR evidence.

Multi-context local backup tests additionally kill the coordinator after every
barrier, manifest, staging, activation, and commit stage; time out individual
participants; mix or tamper with generations; and prove that normal product access
never observes a partial restore set. Native PostgreSQL fixtures additionally
prove one verified cluster activation, required blob availability, fresh recovery
authority, and reconciliation of restored receipts against already-performed
external actions. Missing restored receipts never authorize blind repeat dispatch.

These runtime contract suites are separate from provider-adapter conformance owned
by `ar` and from platform or bounded-context persistence conformance. Passing one
suite never substitutes for another.

Project retirement conformance races restriction add and clear, cancellation and
irreversible commit, binding rebind, queued owner writes, participant catalog
upgrade, legal-hold change, lost receipt acknowledgement, and backup restore.
Every owner proves a local freeze before inventory, exact receipt replay, and
truthful policy-retained, unsupported, unknown, and reconcile-required outcomes.
Managed Shared fixtures additionally attempt cross-tenant substitution during
inventory, credential detach, workspace unlink, evidence query, and restore.

### Concurrent execution and service-role qualification

The [service role map](deployment-profiles.md#service-role-map) owns placement
and the first owning feature's process-isolation requirement under ADR-0114.
The first production implementation of a selected role proves its independently
runnable composition root, separate OS process, bounded admission, lifecycle,
and declared resource profile. A package, Get Modular group, worker thread, or
same-process fake cannot substitute for this evidence. Unimplemented roles do
not justify empty production packages or framework scaffolding.

Applicable conformance proves:

- real consumers invoke the selected private feature-owned Protobuf/gRPC contract
  through the paired Dapr sidecars, while public clients retain Connect;
- role and sidecar death, stall, overload, startup delay, and restart do not
  transfer another role's mutation authority or AR execution custody;
- replica routing includes only interchangeable method sets, and concurrent
  replicas preserve owned revisions, receipts, claims, and transaction semantics;
- when the profile supports repeated application IDs across namespaces, actual
  proxy-path fixtures distinguish a foreign namespace from the caller's local
  application and reject unqualified routing combinations;
- readiness verifies the selected resolver, peer trust, authorization, schema and
  durable topology before admission; sidecar health or a listening port alone
  cannot satisfy it;
- drain closes admission and pulling before bounded completion, preserves
  accepted outcomes and recoverable work, and keeps required outbound adapters
  available until that stage ends;
- lost responses, peer credential rotation, direct-backend bypass attempts,
  stale discovery, and unavailable dependencies produce typed, bounded outcomes
  with one retry budget per logical RPC operation;
- unauthorized workload enrollment and forged service identity fail before
  admission; protected caller-to-sidecar and sidecar-to-application hops reject
  bypass attempts, and a valid workload identity cannot substitute for product
  actor, delegation, tenant, or grant evidence;
- durable-only workers run with direct official JetStream pull adapters and no
  Dapr dependency unless an actual separately declared RPC capability requires it.

AR observation subscriptions use the AR Published Language and its qualified
adapter. They are not assumed to be JetStream consumers. The direct JetStream
rule applies to declared internal durable publications and subscriptions.

Qualification covers both ends of the
[concurrent execution target](deployment-profiles.md#concurrent-execution-target).
The minimum supported native and small-server compositions record cold installed
start, readiness, ready idle, idle with a durable future obligation, first actual
execution, and sustained one-agent execution. Measure the complete selected
process tree, including role processes, sidecars, native dependencies, AR, and
provider execution. Record component and aggregate CPU, memory, disk growth,
connections and handles, startup and first-use latency, exact hardware,
configuration, artifact versions, and observation duration. A two-role Topology
slice does not qualify a complete useful agent composition. Numerical budgets
remain subject to OD-030 calibration and approval.

At the loaded end, each qualification states the exact admitted execution concurrency, command and
event rates, bursts, payload sizes, fanout, data size, duration, hardware, replica
limits, and deployed adapter set. Stored Agents, queued work, idle sessions, or
open client connections do not establish that capacity. Exercise aggregate
connection budgets across all pools in live role replicas, workers, maintenance,
rollout surge, terminating instances, and overlapping rollouts;
bounded admission; relay fairness; long queries and result decoding; observation
processing; and shared disk pressure. Cancellation, health, feeds, and recovery
remain usable under the tested saturation and failure conditions. Record queue
and pool waits, backlog, event-loop delay, memory, and disk growth.

The primary workload follows the
[aggregate concurrent execution target](deployment-profiles.md#concurrent-execution-target):
many independent Runs, including Runs within one team and tenant. Qualify
per-Run limits separately and exercise the largest advertised Run and
concentrated tenant load; thousands within one Run are not a baseline release
requirement. Run authority gates, per-Run feed sequencing, and shared quota
keys may serialize conflicting work even when other work scales across
replicas. Record key contention and cancellation/revocation progress under
these workload shapes. Preserve exclusive Agent occupancy, receipts, fences,
and ordering; do not split one semantic Run merely to meet a throughput target.

Deterministic traffic and a fake AR may qualify Orchestrator and persistence
behavior at a modeled execution workload without launching provider agents.
Actual simultaneous execution capacity additionally requires AR-owned runtime
and provider-adapter evidence, including admission, custody, resources, and the
advertised execution placement. Neither modeled traffic nor a successful RPC
qualifies provider capacity, runtime connectivity, or a production SLO.

Actual execution-capacity claims also use the AR-owned
[fleet qualification charter](https://github.com/agent-teams-ai/agent-runtime/blob/main/docs/architecture/agent-runtime-greenfield-foundation-plan.md#111-fleet-qualification-charter):
record offered load and useful completions through execution turnover, enforce
its bounded pending, output, and cleanup debt and cancellation/settlement
criteria, and demonstrate the declared recovery or drain after overload. A
sustained concurrency count alone is insufficient.

Local lifecycle cases retain a pending timer or approval and an active or
unknown operation through supported restart, sleep/wake, and update. Verify
receipts, stale-predecessor rejection, and bounded overdue-work recovery;
idle optimization must not drop those obligations. Reuse the existing lifecycle
and workload fixtures for the affected capability instead of adding a parallel
qualification framework.

| Deployment form              | Additional qualification evidence                                                                                                                                                                                              |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Compose server               | Actual application/sidecar replica pairing, private network and selected resolver, authenticated readiness, stop order, restart, and bounded drain in the released composition                                                 |
| Kubernetes server            | Actual injected sidecars, discovery and peer identity, application and sidecar readiness, replica rollout/surge and termination, credential rotation, and bounded drain in the released cluster profile                        |
| Native Fully Local V1 target | Installed-package role processes and sidecars under Supervisor custody, signed offline artifacts, protected endpoints, authenticated readiness, and each released OS/architecture tuple under the local lifecycle requirements |

Compose and Kubernetes both require their own evidence; one does not qualify the
other. ADR-0115 requires Fully Local for V1. ADR-0116 resolves the OD-035 engine
selection prerequisite with full native Temporal; OD-021 and OD-040 still block
local package implementation start. The exact historical prerequisite set stays
in the materialization policy. The selected adapter must then satisfy ADR-0116
and the existing deployment-qualification gates. Native evidence cannot be inferred from
container tests. A compact native role composition requires explicit approval
and separate qualification, not silent co-location that removes selected process
isolation. These obligations do not introduce production code or a checker.

### Adapter integration tests

Test concrete adapters against disposable infrastructure:

- NATS JetStream;
- native local and hosted PostgreSQL;
- Temporal test environment;
- local Host transport and Supervisor bootstrap control;
- Centrifugo client realtime edge;
- `ar` test runtime.

Temporal adapter tests retain representative histories and exercise replay against
the next worker bundle, stable duplicate workflow starts, worker process death,
activities failing before and after application commit, overlapping timeout
attempts, stale and duplicate signals, product and workflow cancellation,
late-completion fencing, continue-as-new, pinned deployment routing, deployment
registration readiness, and application/Temporal reconciliation. The same
application command fixtures run through the in-process scheduler without
Temporal imports in domain or application code.

Local lifecycle integration also verifies:

- the same behavioral contract for launchd, systemd-user, Windows, and portable
  Supervisor adapters;
- process start, readiness, bounded restart, crash-loop degradation, drain,
  side-by-side activation, failed activation, and recovery;
- Host restart reconciliation without duplicated commands, consumers, or process
  owners;
- AR-owned provider execution is not terminated by Host replacement;
- local NATS process ownership is separate from JetStream topology and message
  semantics;
- local PostgreSQL process and data custody is separate from context SQL and
  migration ownership;
- target/profile/workspace separation, deterministic target selection, and
  rejection of project-controlled endpoint or trust overrides.

Native PostgreSQL packaging and lifecycle tests follow the
[managed PostgreSQL lifecycle](local-host-lifecycle.md#managed-postgresql-lifecycle)
and its [release qualification matrix](local-host-lifecycle.md#packaged-postgresql-qualification).
They cover signed offline first start and persistent reopen, concurrent ensure,
port collision, foreign-cluster rejection, interrupted initialization,
Supervisor death with a surviving database process, effective durability
configuration, bootstrap credential-file permissions and crash cleanup,
child-process errors, bounded graceful and forced shutdown, and each supported
OS/architecture. Verify actual bundled engine identity as well as wrapper version.
Windows and macOS require tests of the installed package; Local Host Control CI
does not exercise the PostgreSQL component. Backup tests restore into a clean
isolated root and validate the complete required set before activation, rather
than accepting backup-file creation as successful recovery.
Process-kill evidence does not qualify power-loss or filesystem durability.

Retain independent lifecycle oracles when a launcher can alter its worker's
exit status. Require fresh structured completion, the expected case inventory,
actual owned-process state, and a separately computed verdict. Exercise stale
control generations and losing-contender cleanup without stopping the winner.
Helper verification rejects altered binaries, native libraries, or an untrusted
manifest before execution; test relocation without access to the build prefix.
Recorded hashes, version strings, a backup table of contents, and a green
launcher exit do not individually qualify the complete released capability.

Update fixtures separate Host replacement, context schema migration, and engine
upgrade. A candidate cannot migrate the old Host's live schema during preflight;
stale checked-out clients and dispatchers cannot commit after fencing. Interrupt
each supported upgrade and activation stage, reject unsupported versions, and
prove that binary rollback neither loses later acknowledged writes nor reopens
an incompatible cluster. Restore tests qualify the recovery mechanism rather
than treating old SQL epoch values as fresh authority.

Managed JetStream store tests additionally inject active-publication process
death, repeated crash/redelivery, configured limits, physical `ENOSPC`, store
bit-flip and truncation, tampered backup, adjacent patch update/rollback, invalid
configuration, duplicate-window expiry, and competing store owners. Readiness
tests verify process liveness, broker service health, and expected store content
independently.

Hosted R3 topology tests kill and isolate stream leaders, verify metadata quorum
and placement readiness, crash consumers after business commit but before ACK,
roll nodes one at a time, coexist old and new consumers, backfill with separate
transport identities, and demonstrate that stream sequence cannot become global
business ordering. Every management request has an explicit deadline and uses a
quorum-side control path during partition tests.

Versioned topology tests additionally kill the migration coordinator after every
durable stage, reconcile ambiguous publishes with the same route-scoped transport
identity, prove one business effect through inbox deduplication, exercise rollback
before retirement, and require fail-closed behavior after retirement. Broker
upgrade tests use exact image digests and verify mixed-version quorum, replica
catch-up, traffic, downgrade, and re-upgrade for every explicitly supported
version pair.

Centrifugo conformance runs the same SDK feed fixtures against the local memory
profile, hosted Redis-compatible profile, and a deterministic fake realtime edge.
It verifies scoped token issuance and revocation, disabled client publication,
authorized channel isolation, bounded buffers, duplicates, slow consumers,
process restart, reconnect storms, `recovered=false`, history expiry, missed
wake-ups, authoritative snapshot and cursor reconciliation, and cleanup. Packaging
tests cover nested macOS signing and notarization, Windows signing and lifecycle,
Linux packaging, staged activation, rollback, crash loops, and absence of
first-launch downloads.

Observability integration tests send sampled, unsampled, and malformed W3C trace
context through Connect, persistence, outbox, JetStream, inbox, and durable work.
They verify new-root span links for delayed work, one span per retry or
redelivery, structured-log correlation, explicit signal allowlists, absent secret
baggage, bounded metric labels, and unchanged business effects while the
Collector is unavailable. An instrumentation feature is not claimed merely
because its SDK exports model types; the configured exporter path must emit it.

### End-to-end tests

Use isolated sandbox projects and test identities. End-to-end tests verify only
critical workflows and recovery boundaries.

Never run agent launch or task execution tests against real user projects.

## Architecture tests

Automated checks must reject:

- forbidden imports;
- package dependency cycles;
- cross-context deep imports;
- broad package exports;
- provider branches in core;
- public SDK/transport contract imports in application or domain;
- transport types in domain;
- Centrifugo channels, tokens, offsets, epochs, or errors in domain, application,
  public SDK, or canonical feed models;
- unversioned external contracts;
- public control JSON Schemas that duplicate canonical Protobuf;
- public Protobuf fields outside the accepted cross-language profile;
- context-owned storage or projections placed in global platform packages;
- process-wide resources instantiated below the application composition root;
- multiple process-owner implementations wired simultaneously;
- selected role placement implemented only as a same-process module, shared heap,
  or worker thread instead of the required process boundary;
- Dapr types or routing metadata in domain/application ports, incidental Dapr
  sidecars on durable-only workers, or public clients using private sidecar APIs;
- bounded-context domain/application imports in Local Supervisor packages;
- process installation, supervision, update, or termination in the ordinary SDK;
- normal public API commands proxied through Local Supervisor adapters;
- project or workspace configuration imported as target endpoint, credential, or
  trust configuration;
- runtime ports owned or exported by the Runtime ACL;
- `ar` Published Language schemas imported by orchestrator domain/application
  code;
- product approval state merged with technical runtime permission state;
- one event handler mutating multiple bounded contexts;
- cross-context foreign keys, joins, transactions, or table writes;
- broad `spi` or root package barrel exports;
- feature dependency cycles inside one bounded context;
- generic aggregate repositories or ORM entities in domain/application;
- child-entity repositories or direct application mutation of aggregate internals;
- JavaScript `Date`, Temporal implementation objects, Decimal, Dinero, MikroORM,
  or driver types in domain/application models or public contracts;
- integration-event schemas without complete manifests or with broker-specific
  semantics in canonical contract metadata.
- provider payload rendered, indexed, exported, or promoted into activity without
  Execution Observation admission, classification, redaction, and registered
  deterministic normalization;
- search indexes or realtime history used as canonical activity or lifecycle
  truth;
- blob, database, and search writes presented as one atomic Unit of Work;
- observation cursors that are not bound to authorization scope, snapshot
  watermark, projection or index generation, and index-local commit position;
- search authorization applied after matching, ranking, count, pagination, or
  cursor advancement;
- latest-only search documents presented as snapshot-stable pagination;
- observation safety modeled as one latest-revision pointer instead of explicit
  revision intervals and current payload disposition;
- Run attribution updates without monotonic compare-and-advance, conflict, gap,
  and idempotent correction semantics;
- realtime history replaying materialized Activity content without current Host
  authorization, deletion, and disclosure hydration;
- public runtime fragments emitted before durable evidence and feed commit;
- observation admission that does not compare current freeze revision and
  deletion epoch in its database transaction;
- rebuild code that queries another bounded context's current state instead of a
  context-local versioned reference projection;
- full raw provider payload indexed by default or globally deduplicated across
  tenants;
- compressed or chunked provider input without expansion, nesting, object-count,
  and per-partition limits;
- client resources, caches, cursors, subscriptions, or late responses not fenced
  by Target identity and client generation;
- local-device execution advertised before OD-038 connectivity conformance;
- materialization of a package marked `deferred` in the package materialization
  policy;
- durable write entry points that do not resolve to exactly one mutation and one
  ADR-0078 consistency contract;
- mutations without a compatible binding for every enabled deployment profile;
- concurrency strategies without independent semantic and required adapter
  evidence;
- process-local mutexes presented as hosted or multi-instance correctness;
- write-capable query contexts, direct inbound-to-handler imports, dynamic write
  registrations, and runtime database access outside owning adapters.

## Replay and simulation

The [recovery research examples](../research/shared-research-integration-plan.md#execution-evidence-and-recovery)
cover a lost reply, a changed route and rejected parallel output.

Build a deterministic harness that can:

- replay integration events into projections;
- simulate duplicate and out-of-order delivery;
- race durable replay with live publication and prove a contiguous handoff;
- expire, tamper with, and cross-feed replay cursors before any partial tail is
  exposed;
- exercise complete, snapshot-plus-tail, and non-rebuildable replay classes;
- erase detachable payloads, remove upcasters, inject journal gaps, and verify
  all-feed preflight before projection or broker reconstruction;
- reauthorize replay using current project scope before exposing a plan, snapshot,
  or event;
- inject runtime crashes and stale snapshots;
- verify retry and compensation policy;
- kill cross-context process workers before and after each local commit, publish,
  inbox, acknowledgement, reply, and compensation boundary;
- prove that owner process managers preserve one policy decision while
  choreography-only negative controls expose duplicated policy ownership;
- compare legacy and new runtime projections.

Replay tests are a reliability tool, not a commitment to event sourcing.

## Test doubles

Fakes model declared contracts and deterministic state. Mocks are reserved for
interaction boundaries where call ordering is itself the behavior. Tests must not
encode implementation details that prevent refactoring adapters.

## Quality gates

Before merging behavior:

- affected domain and application tests pass;
- contract schemas validate;
- architecture tests pass;
- changed adapters have focused integration coverage;
- migrations include rollback or forward-recovery verification;
- documentation and ADRs match the implementation.
