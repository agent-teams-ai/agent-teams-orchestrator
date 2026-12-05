---
id: OD-034
type: open-decision
status: deferred
owner: architecture/domain
summary: Define the future ownership and lifecycle of external connector installations and source continuity.
related:
  - ADR-0074
  - architecture.extensions
  - OD-012
  - OD-015
  - OD-026
  - OD-029
  - OD-031
  - research.iam-critical-decisions-review-2026-10-23
---

# OD-034: External Integration Management

## Decision required

Before the first Jira, Notion, Discord, A2A, or comparable connector, decide
whether installation lifecycle and source continuity form an Integration
Management bounded context or a narrower integration capability.

The decision must assign installation identity, opaque credential references,
source incarnation, webhook verification and deduplication, cursors, disable and
revoke fencing, reconciliation, health evidence, and tenant deletion behavior.

## Constraints

- External connectors and a public plugin SPI are excluded from v1 by ADR-0074.
- Raw credentials remain behind a secret-provider adapter.
- Vendor IDs never become internal Work, Conversation, Agent, or Project IDs.
- Connector acknowledgement never proves semantic admission.
- Work, Communication, Agent Context, Notification, and Attention retain their
  own models and admit external observations through consumer-owned ACLs.
- Loss of source continuity creates a new source incarnation and cannot inherit
  trust, cursor, or deduplication state silently.

## Related identity research

The [IAM critical-decisions review](../research/iam-critical-decisions-review-2026-10-23.md#10-external-connections-and-credentials-used-by-agents)
records proposed connection ownership, separate connect/manage/use authority,
employee departure, credential custody, and exact webhook connection binding.
OD-012 owns the identity and authorization contract; this decision retains
connector lifecycle ownership. The evidence does not lift ADR-0074's exclusion,
select a new bounded context, or authorize an integration package.

## Options

1. A dedicated Integration Management bounded context after event storming the
   first real connector.
2. A focused installation capability inside an accepted identity or project
   boundary if its lifecycle and language prove inseparable there.
3. Adapter-local state, only if no durable cross-connector lifecycle or
   reconciliation invariants emerge.

## Acceptance criteria

- A selected real connector supplies success, rotation, revocation, compromise,
  deletion, webhook loss, duplicate, reordering, and reconciliation scenarios.
- Installation, source incarnation, credential reference, cursor, and semantic
  fact ownership are unambiguous.
- Tenant isolation, secret handling, retention, replay, and disable fencing have
  executable conformance cases.
- The decision does not create a universal webhook hub or let adapters own
  product semantics.

## Delegated consent missing during a Run (2026-12-04)

For when this decision is resumed and a delegated-consent profile is selected.
A missing delegated grant yields a typed consent-required outcome for the
principal authorized to supply it. Calls requiring that grant and dependent
calls are held. The existing owner decides whether the selected step is
indivisible or whether independent authorized calls may continue. No token value
enters agent context (proposed runtime ADR-0101). Resume follows runtime ADR-0091 reply
binding.

The pinned Microsoft Agent Framework Foundry hosting turns a missing OAuth
grant into a consent request and an incomplete response, with the token held
by the platform proxy ([M-8 source audit](https://github.com/agent-teams-ai/engineering-research/blob/3ce85845dc95505870d3150f328dcf170c06116e/docs/competitors/microsoft-agent-framework-capability-audit-2026-12-04.md#maf-m-8)).

## Imported content keeps its source audience (2026-12-04)

For when the deferral lifts. A connector that copies or indexes source content
names how source access maps into product disclosure: imported per-item access
intersected with the Project audience, disclosure only to principals proven to
hold source access, or an explicitly organization-scoped connection with a
declared audience. Refresh uses only the recorded connection and generation.
Loss of an applicable personal or delegated grant, including departure when it
ends that grant, or narrowed source access stops the affected refresh and
re-evaluates existing copies through Agent Context invalidation (OD-028) and
memory (OD-053). An independent organization or service grant does not end
solely because a configured person leaves; continued refresh and disclosure
still require that grant and current source access.

Scenario: a member imports a document only they and HR can see into a Project
knowledge source under that member's delegated grant. Other Project members and
Agents cannot retrieve it. When the member's departure ends that grant,
background refresh using it stops.

The pinned Dify datasource credentials default to team visibility, and the
inspected document model has no dedicated source-audience field. Its dataset
defaults to `ONLY_ME`, and documents retain arbitrary metadata; those source
observations alone do not prove that ingestion discards source access
([original DF-5 source audit](https://github.com/agent-teams-ai/engineering-research/blob/5ba73e1910f8fa63a18587634a8a9b00457656af/docs/competitors/dify-capability-audit-2026-12-04.md#dify-df-5);
[reviewed knowledge and connector evidence](https://github.com/agent-teams-ai/engineering-research/blob/096b65dd1475712b6fa0350b51d80d72f570f546/docs/competitors/dify-capability-audit-2026-12-04.md#knowledge-connectors-and-telemetry)).

## Resolution

Deferred until a concrete external connector enters product scope. No package or
public plugin contract may be materialized implicitly before this decision is
resolved.
