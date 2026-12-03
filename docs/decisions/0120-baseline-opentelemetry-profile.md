---
id: ADR-0120
type: adr
status: proposed
owner: platform/observability
summary: Adopt a baseline OpenTelemetry profile for V1 with transport-only rejection correlation, disabled-by-default local export, head sampling and no exemplars.
related:
  - ADR-0055
  - ADR-0057
  - ADR-0115
  - OD-014
  - OD-024
  - OD-029
  - OD-030
  - architecture.eventing
  - architecture.extensions
---

# ADR-0120: Baseline OpenTelemetry Profile

## Context

OD-014 asks for semantic conventions, signals, sampling, exporters, retention,
correlation propagation, and the correlation policy for rejected or quarantined
transport messages. Its constraints already fix the privacy defaults, the
separation between telemetry and durable causality, span structure for retries,
baggage handling, resource attributes, and the ban on entity IDs as metric
labels. This record does not restate or relax them.

ADR-0115 requires Managed SaaS, Standalone Self-Hosted Server, and native Fully
Local Desktop in V1. A local desktop product must not send operational data to
any destination by default. Hosted profiles need export to an operator-owned
pipeline whose production topology is not yet qualified.

The [spike evidence recorded in OD-014](../open-decisions/OD-014-observability-and-opentelemetry.md#decision-evidence)
passed 70 of 72 checks through a real OpenTelemetry Collector. Both failures were the same assertion: the stable JavaScript metrics
SDK did not export metric exemplars.

## Decision

### Rejected-message correlation uses transport identity only

A redacted rejection record correlates through transport identity and the
transport route reference only. It carries no content-derived fingerprint,
neither of redacted canonical metadata nor a keyed digest. With this choice no
approved safe correlation fingerprint is required, so the eventing contract's
optional fingerprint field stays absent.

Repeated delivery of the same rejected content under a new transport identity
produces separate rejection records. Operators correlate those through route,
classification, error code, and time, not through content.

A redacted canonical fingerprint or a versioned keyed digest needs a new ADR.
That ADR must define the approved metadata or the key, its rotation, retention,
and deletion, and the retention side must conform to OD-029.

### Metric exemplars are excluded

V1 does not require, emit, or depend on metric exemplars. No custom mechanism
links metrics to traces. Exemplars become eligible only after the upstream
pipeline supports them and a replacement conformance test passes, through a
separate decision.

### OTLP export and profile defaults

The only exporter protocol is OTLP over HTTP. Export behavior per V1 profile:

| Profile                       | Default                         | Enabled export                      |
| ----------------------------- | ------------------------------- | ----------------------------------- |
| Fully Local Desktop           | All signal exporters disabled   | User opt-in to an explicit endpoint |
| Standalone Self-Hosted Server | All signal exporters disabled   | Operator configures an endpoint     |
| Managed SaaS                  | Export to the platform pipeline | Operator-owned Collector            |

Fully Local Desktop ships no default endpoint. An optional local Collector is
an operator choice, not a product dependency.

Export never blocks or changes business work. Exporters use bounded in-memory
queues. On overflow or endpoint failure they drop data and count the drop.
Process restart loses unexported telemetry by design.

Redaction runs in process before export through an explicit attribute
allowlist. Each telemetry surface carries the ADR-0055 classification manifest,
and redaction fixtures run in repository checks before any exporter ships.

### Sampling is head-based

Within one deployment, spans use a parent-based sampler with a configurable
ratio for root spans. At a public ingress the inbound sampled flag is not
trusted: the ingress makes its own ratio decision and keeps a valid inbound
trace context only as a span link. Malformed trace context is ignored, as
OD-014 already requires.

Tail sampling belongs to the Collector or backend. V1 application code does not
implement it.

### Signals and conventions

Applications emit traces, metrics, and structured logs with trace correlation.
Span and attribute names follow OpenTelemetry semantic conventions where a
convention exists; project-specific attributes use one registered namespace.
Metric attributes come from the ADR-0057 bounded registry.

Exact package and Collector versions are chosen by implementation
qualification, not by this record. Packages that are experimental at the selected
versions require an exact pin and a passing conformance test.

### Remaining open scope

OD-014 stays open for:

- production Collector high availability and persistent queues;
- backend retention and tail sampling;
- tenant-aware exporter authorization;
- memory pressure during long telemetry outages;
- browser telemetry trust boundaries;
- real Temporal interceptors;
- TLS rotation for export.

Telemetry retention durations and deletion belong to OD-029.

## Consequences

- No telemetry leaves a local or self-hosted installation without an explicit
  configuration change.
- Rejection records need no key management and cannot leak content through a
  digest.
- Repeated rejections of the same content are not linked automatically; this is
  an accepted diagnostic cost.
- Telemetry outages cannot alter or delay business effects, at the cost of
  losing telemetry.
- Untrusted callers cannot force sampling of server traces.
- Metric-to-trace navigation through exemplars is unavailable in V1.
- Hosted production topology remains blocked by the open OD-014 scope.

## Rejected alternatives

- A fingerprint of redacted canonical metadata. It needs an approved metadata
  set and still risks correlating user content; V1 has no use case that needs
  it.
- A versioned keyed digest. It needs key custody, rotation, and retention rules
  that do not exist yet.
- Enabled export by default in local profiles. It would send user operational
  data without consent.
- OTLP over gRPC as a second protocol. It doubles the qualification surface for
  no V1 requirement.
- Honoring the inbound sampled flag at public ingress. It lets external callers
  raise server sampling volume.
- Application-level tail sampling. It belongs to the pipeline and needs
  buffering the application should not own.
- A custom metric-to-trace link to replace exemplars. OD-014 forbids it until
  upstream support is proven.
