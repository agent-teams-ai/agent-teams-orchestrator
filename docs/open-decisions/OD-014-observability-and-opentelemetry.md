---
id: OD-014
type: open-decision
status: open
owner: platform/observability
summary: Define OpenTelemetry conventions, privacy, export, sampling, and retention.
related:
  - ADR-0120
  - architecture.eventing
  - architecture.extensions
---

# OD-014: Observability and OpenTelemetry

## Decision required

Choose semantic conventions, metrics, tracing, logs, sampling, exporters,
retention, correlation propagation, and the safe fingerprint policy for rejected
or quarantined transport messages.

## Constraints

Provider prompts, credentials, attachments, workspace content, and authority
evidence are private by default. Redaction rules must be testable before export.
An unkeyed digest of secret-bearing raw content is not an acceptable substitute
for redaction. Rejection correlation must choose explicitly between transport
identity only, a fingerprint of approved redacted canonical metadata, and a
versioned keyed digest with key-rotation and retention rules.

Telemetry is not durable causality or authority:

- `eventId`, `correlationId`, `causationId`, command receipts, inbox state,
  revisions, fences, and workflow attempts remain application data;
- `traceparent` is optional observability metadata and never an idempotency,
  ordering, authorization, or recovery input;
- malformed trace context is ignored and cannot reject a business command;
- synchronous request/application/database work may use parent-child spans;
- delayed outbox, redelivery, replay, and workflow attempts use bounded new-root
  spans with links to their causal observation;
- every publish, delivery, and activity retry is a distinct attempt span.

OpenTelemetry also has two separate product roles. Platform observability owns
traces, metrics, logs, exporters, and operational correlation. A usage-owning
bounded context may expose feature-owned OpenTelemetry ingestion or export
adapters. Those adapters translate into the context's Published Language and do
not make sampled telemetry authoritative accounting evidence. OD-024 owns the
usage-specific identity, precision, deduplication, and correction rules.

Public inbound baggage is not propagated by default. Resource attributes contain
service and deployment identity only. Tenant, project, workspace, command, event,
task, run, and agent IDs may be allowlisted trace or log attributes for lookup but
never default metric labels. Prompts, credentials, attachments, raw provider
payloads, and authority evidence are absent from all signals by default.

## Decision evidence

An isolated Connect to database/outbox to JetStream/inbox to durable-workflow
matrix ran twice through a real OpenTelemetry Collector. Seventy of 72 checks
passed with stable OpenTelemetry API 1.9.1, trace/metrics SDK 2.10.0, experimental
Node/OTLP/log packages 0.221.0, semantic conventions 1.43.0, and Collector 0.157.0.

The two repeated failures are one explicit negative result: metric exemplars were
not exported by the exact stable JavaScript metrics SDK. Exemplar support is
therefore unproven and must not become a release requirement or custom
application mechanism until the upstream pipeline supports it and a replacement
conformance test passes.

The matrix proved:

- publish unknown-outcome recovery with the same event identity;
- consumer crash after durable commit and safe redelivery deduplication;
- independent spans and links for delayed publish, delivery, and workflow retry;
- sampled, unsampled, and malformed inbound trace-context behavior;
- structured OTLP logs with trace correlation;
- telemetry outage and process restart without changed business effects;
- explicit attribute allowlists, no untrusted baggage, and bounded metric series.

Production Collector HA and persistent queues, backend retention and tail
sampling, tenant-aware exporter authorization, long-outage memory pressure,
browser trust boundaries, real Temporal interceptors, TLS rotation, and legal
deletion remain open.

## Redaction that configuration cannot weaken (2026-12-04)

Scenario: adding a custom redaction rule unintentionally removes the selected
credential protections from an export. Qualify composition and any authorized
replacement of the versioned redaction profile before export; customization
must not silently weaken its promised guarantees. Pattern matching alone is
not proof that secret-bearing content is safe to disclose.

Use existing observability and ADR-0085 diagnostic-export boundaries to declare
payloads, destinations, classification and current disclosure authority.
Existing bounded export policy may authorize automation; require separate
human consent only where the selected policy requires it. Local logs retain
the classification of their possible contents. This selects no new exporter
or compulsory upload workflow.

A pinned source audit describes custom patterns replacing built-in patterns
in inspected OpenClaw paths. That is a source-level composition risk, not
measured leakage from every export surface
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/e99c406/docs/competitors/openclaw-capability-audit-2026-12-03.md#defects-and-risks)).

## Who may widen an export policy (2026-12-04)

An existing bounded export policy may authorize automation. Creating or widening
one follows OD-012's owner-selected governance classification: a process cannot
supply its own missing disclosure authority. Independently granted, bounded
machine policy administration remains available; human-only changes still need
the selected human-presence proof
([CR-3 source audit](https://github.com/agent-teams-ai/engineering-research/blob/392a45bcf090b198688a569bfd18f8a69c0e0dff/docs/competitors/crewai-capability-audit-2026-12-04.md#crewai-cr-3)).

## Durable buffers hold only the redacted signal (2026-12-04)

Only if a persistent queue, spill or retry store is admitted (open above).
Content exclusion and redaction apply before the first durable write, including
a broker message. The buffer carries the signal's classification and retention
class and is purged after delivery or expiry under OD-029. An event too large
for the pipeline is truncated or refused, never stored raw.

Scenario: content export is off and a large event exceeds the inline limit. No
raw prompt or output is written to storage. Fulfilling an erasure request also
accounts for eligible buffered copies under the selected retention and deletion
policy, which defines the scope and completion timing.

The inspected Dify enterprise metric/log gateway spills large payloads to object
storage before its content filter runs. No deletion was found in that inspected
path; external storage retention remains unknown
([original DF-6 source audit](https://github.com/agent-teams-ai/engineering-research/blob/5ba73e1910f8fa63a18587634a8a9b00457656af/docs/competitors/dify-capability-audit-2026-12-04.md#dify-df-6);
[reviewed telemetry scope and limits](https://github.com/agent-teams-ai/engineering-research/blob/096b65dd1475712b6fa0350b51d80d72f570f546/docs/competitors/dify-capability-audit-2026-12-04.md#knowledge-connectors-and-telemetry)).

## Product analytics and identifiers leaving the deployment (2026-12-05)

The [reliability objectives](../architecture/reliability-objectives.md) separate
product analytics from reliability telemetry and require a separate privacy and
consent decision for it; no record owns that decision. Decide here, or name the
owner, for:

- whether any vendor-bound usage analytics exists, and its default per profile;
- which identifiers may leave, if any: user, membership, tenant or resource ids,
  or authorization-decision facts;
- who may enable it, under OD-012's export-policy governance;
- identity metadata sent to model providers, such as request headers,
  separately from content.

Scenario: a self-hosted deployment with default settings runs authorization
checks and model calls. No analytics event leaves the deployment, and provider
requests carry no tenant, user or resource identifier beyond what the selected
provider binding declares.

The pinned Mastra adds thread and resource ids as headers on every model call
and, with its enterprise authorization, sends user and resource ids to the
vendor's analytics unless telemetry is disabled
([MS-5 source audit](https://github.com/agent-teams-ai/engineering-research/blob/18fd76e9774dabb0f4adf90afb2316d10d8f5fe3/docs/competitors/mastra-capability-audit-2026-12-05.md#mastra-ms-5)).

## Resolution

Open. [ADR-0120](../decisions/0120-baseline-opentelemetry-profile.md) proposes
the baseline profile: transport-only rejection correlation, no metric exemplars,
OTLP export disabled by default in local and self-hosted profiles, and head
sampling. The hosted production topology listed above stays open after that
record is accepted.
