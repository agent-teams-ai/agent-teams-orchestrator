---
id: OD-016
type: open-decision
status: open
owner: platform/control-api
summary: Define stable public error codes, retryability, diagnostics, and SDK mapping.
related:
  - architecture.sdk-transports
  - architecture.public-control-contracts
  - ADR-0019
  - ADR-0020
  - ADR-0023
  - ADR-0071
  - OD-008
  - OD-032
  - OD-033
  - research.pre-implementation-gate-critique-2026-07-30
---

# OD-016: Public Error Model

## Decision required

Define stable error codes, retryability, operator-action classification,
validation details, correlation IDs, and safe diagnostics shared by APIs and
generated SDKs.

## Constraints

Public errors must not leak domain internals, provider secrets, filesystem paths,
prompts, or credentials. Transport status mapping must not become the canonical
error taxonomy.

The taxonomy must distinguish at least:

- validation and authorization failure;
- unsupported capability or incompatible API version;
- idempotency conflict, retained-result expiry, and unknown command outcome;
- stale ETag/concurrency conflict;
- operation result expiry;
- cursor expiry, unavailable history, gap, and slow consumer;
- invalid or expired page token;
- transient transport failure, deadline, and local cancellation.

Each error declares whether retry, reconciliation, user action, or operator action
is appropriate. Connect/gRPC codes are mappings, not canonical public codes.

## Current leading envelope

```text
code
category
recommendedAction
correlationId
retryAfter?
operationRef?
typedDetails[]
```

`recommendedAction` is one of `DO_NOT_RETRY`, `RETRY`, `RECONCILE`,
`REFRESH_AUTH`, `USER_ACTION`, or `OPERATOR_ACTION`. Human-readable text remains
safe diagnostics and is never parsed by a client. Each feature owns its error
codes and typed details; the Control API owns the common profile, validation,
transport mapping, and generation tooling.

## First recovery contract evidence

The first public error slice must connect an owning feature's outcome to safe
operator action, using the existing explanation boundary in
[OD-033](OD-033-ooda-convergence-and-context-activation.md) and effect recovery in
[OD-032](OD-032-last-mile-side-effect-safety.md). It must demonstrate:

- a blocked or unknown Run exposes a stable reason, an authorized resource or
  operation reference, and enough revision or freshness evidence to distinguish
  a current condition from an earlier observation;
- an older SDK retains the common code and recommended action when it does not
  understand a new typed detail; it never parses diagnostic prose;
- a lost acknowledgement exposes reconciliation for the original command
  identity. A generic Retry button cannot create a new external effect from an
  unknown outcome;
- a changed grant, policy, or resource revision invalidates a displayed recovery
  suggestion. The selected command rechecks current authority and preconditions;
- a stop request, confirmed stop, and an already completed external effect remain
  distinct. A compensating command is not advertised as erasing past effects.

A failing example is an operator receiving only a generic error, or a stale
recovery suggestion still authorizing action after revocation. The owner must
also show the corresponding permitted recovery, with classified diagnostics and
without exposing protected payload or private reasoning. Exact codes, detail
schemas, and UI presentation remain open; this is qualification of the first
feature-owned path, not a new explanation service.

## Resolution

Open.
