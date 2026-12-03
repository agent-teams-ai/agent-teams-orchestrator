---
id: OD-038
type: open-decision
status: open
owner: integration/runtime
summary: Define secure enrollment and durable connectivity between a server Orchestrator and AR capacity on a user or customer device.
related:
  - ADR-0024
  - ADR-0064
  - ADR-0087
  - ADR-0088
  - ADR-0090
  - architecture.deployment-profiles
  - architecture.runtime-boundary
  - architecture.security
  - OD-012
  - research.iam-critical-decisions-review-2026-10-23
---

# OD-038: Runtime Worker Connectivity and Enrollment

## Decision Required

Define how a Managed or Standalone Self-Hosted Orchestrator discovers, enrolls,
authorizes, reaches, revokes, and recovers AR capacity running on a user or
customer device without making Desktop the durable lifecycle owner.

## Constraints

- The device initiates the protected connection; inbound NAT reachability is not
  assumed.
- Device identity, installation identity, human identity, runtime execution
  identity, and provider identity remain distinct.
- Enrollment is explicit, target-bound, tenant-bound, expiring, revocable, and
  resistant to copied bootstrap material.
- The channel authenticates both deployment and device and binds messages to a
  negotiated protocol and connection generation.
- Disconnect, Desktop exit, sleep, network change, credential rotation, and Host
  restart have typed durable outcomes.
- Reconnect never revives stale custody, stale execution authority, or a
  cancelled Run.
- Command acceptance, dispatch, provider acceptance, and observation remain
  distinct; ambiguous delivery enters reconciliation rather than blind retry.
- A local connector owns connectivity and process availability only. AR owns
  technical runtime state; Orchestrator owns business coordination.
- Logs, diagnostic payload, workspace data, and secrets follow explicit data-flow
  and redaction contracts across the channel.

## Related identity research

The [IAM critical-decisions review](../research/iam-critical-decisions-review-2026-10-23.md#5-agent-identity-delegated-work-and-service-trust)
distinguishes authenticated device/workload identity from trusted product actor,
subject, Agent, Run, client, and delegation bindings. Use its counterexamples
when qualifying enrollment and dispatch with OD-012. A shared worker's verified
identity does not itself prove isolation after that worker is compromised.
This evidence selects no new enrollment model or transport qualification.

## Qualification Evidence

- enrollment, renewal, revocation, and stolen-bootstrap threat fixtures;
- outbound tunnel reconnect and generation-fencing tests;
- device offline, sleep, Desktop exit, Host failover, and duplicate connector
  scenarios;
- cancellation and containment while the device is unavailable;
- protocol N/N-1 negotiation and capability downgrade behavior;
- proof that a local runtime cannot attach to another Target or tenant;
- proof that Desktop closure does not silently terminate durable accepted work.
- proof that signing in to a product or relay account alone never enrolls a
  device into execution-capable scope, and that each deployment profile states
  whether a hosted relay or tunnel can read channel traffic in plaintext.

A comparable client, T3 Code, lets any device signed in to the same relay
account receive full scope, including terminal access, unless device approval
is turned on; its relay carries TLS per hop, not end-to-end encryption
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/b815a14/docs/competitors/t3code-capability-audit-2026-12-03.md#defects-and-risks)).

## Candidate Directions

1. A dedicated signed Local Runtime Connector with an outbound multiplexed
   channel to a server runtime gateway.
2. A customer-operated worker daemon for self-hosted environments, with Desktop
   only managing user onboarding.
3. Direct server-to-AR networking, allowed only for explicitly managed networks
   and never as the universal desktop path.

## Approval of each offered capability (2026-12-04)

Enrollment proves a worker's identity, not what it may be asked to do.
Scenario: an enrolled worker on a laptop upgrades and starts offering host
command execution, a signed-in browser profile and a home directory. The
decision must define that each offered capability surface is approved
separately, that a widening is a pending request priced by risk (host
execution needs a human governance action under OD-012), that queued dispatch
rechecks the approved surface and enrollment generation when it is selected,
and that revocation also withdraws authority already held by admitted work.

A comparable gateway, OpenClaw, separates device pairing from approval of each
node's declared commands, prices approvals by the scopes they need, rechecks
the pairing generation for queued work, and has revocation reach running work
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/e99c406/docs/competitors/openclaw-capability-audit-2026-12-03.md#orchestrator)).

## Resolution

Open. Until this decision is accepted and its conformance passes, server profiles
must not advertise local-device execution as a qualified capability.
