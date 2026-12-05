---
id: OD-029
type: open-decision
status: open
owner: architecture/security
summary: Decide product and legal retention sources, erasure semantics, legal holds, and backup interaction without embedding arbitrary durations in contracts.
related:
  - ADR-0055
  - ADR-0079
  - ADR-0080
  - ADR-0085
  - ADR-0116
  - ADR-0114
  - architecture.security
  - OD-009
  - OD-012
---

# OD-029: Data Retention and Erasure Policy

## Decision required

Define who supplies product and jurisdiction-specific retention rules, how
tenant or deployment policy selects them, and how erase, anonymize, tombstone,
legal hold, backup expiry, and externally retained data are represented.

## Constraints

- Every bounded context owns deletion semantics for its data.
- No cross-context database transaction or shared-table cleanup service is
  allowed.
- Retention classes express intent and must not embed an invented legal period.
- Durable deletion must prevent restore, replay, projection rebuild, or delayed
  delivery from resurrecting erased payload.
- Audit and accounting retention may differ from user-content retention while
  minimizing linkable personal data.
- Local and hosted PostgreSQL must expose equivalent product outcomes even when
  their qualified backup and recovery mechanisms differ.

## Options

1. Product-owned policy profiles selected per tenant and jurisdiction.
2. Deployment-owned retention configuration constrained by product minima.
3. A future Data Governance bounded context, but only if legal holds, policy
   versioning, exports, and erasure coordination prove an independent domain.

## Acceptance criteria

- The policy source and authority are explicit.
- Every class maps to lifecycle semantics without hard-coding a vendor or region.
- Cross-context erasure uses an idempotent process with verification and durable
  tombstones.
- Backup, feed, blob, telemetry, and external-system behavior are covered.
- Local and hosted conformance scenarios are defined.

## Project archive and transfer questions

Versioned owner exports are already part of the
[organization evolution guidance](https://github.com/agent-teams-ai/.github/blob/main/docs/architecture/evolution-readiness.md).
The remaining product question is how a user preserves a Project across its
owners. Before freezing a persisted surface that limits export, identify its
owner representation and classify which of these promises it can support:

| Promise | Required distinction |
| --- | --- |
| Readable archive | Retained, authorized Work, artifacts, and history remain intelligible without the original cloud, provider, or optional extension. |
| Import | Supported owner schemas migrate through their owners; unsupported versions, missing extensions, or excluded data produce explicit incomplete or unsupported results. |
| Continued execution | A new operation uses current receiver authority and valid provider capabilities; archived grants, receipts, and credentials never authorize it. |

Select the coordinating product surface and declared participants explicitly;
Orchestration Scope does not gain product export ownership through its deletion
process. Each owner supplies its version, provenance, disclosure and retention
rules, integrity evidence, and any readable representation for otherwise opaque
extension state. An archive reports the scope and omissions that the caller is
allowed to see. It must not claim a single cross-context atomic snapshot unless
the selected consistency protocol proves one.

A first qualification scenario exports one completed Work, a retained artifact,
and permitted history, then reads the result in a clean installation without the
source provider or optional extension. Supported content remains readable;
missing or incompatible parts are explicit. If import or continuation is
advertised, also prove owner migrations and fresh authorization without replaying
historical external effects. Partial export and interrupted import need
recoverable, observable outcomes before those capabilities are advertised.

Export repeats current authorization and disclosure checks. Import must respect
the receiving owners' retention, erasure, and deletion-epoch rules. The policy
must state the limit of control over previously authorized copies outside the
system; an erase receipt cannot claim those copies were revoked or destroyed.

[ADR-0085](../decisions/0085-protected-observation-payload-and-rebuildable-search.md)
owns diagnostic export and remains a separate disclosure surface.
[ADR-0116](../decisions/0116-native-temporal-for-fully-local-durable-workflows.md)
does not promise portable Temporal histories or automatic engine failover.
Provider execution checkpoints likewise require an explicit provider guarantee.
These questions do not select an archive format, a new bounded context, or a
universal export store; product coverage and coordination remain open here.

## Working draft: coordinated erasure

This section is a proposed model, not an accepted architecture decision.

A cross-context erasure process manager is justified only when one deletion
request affects two or more independently durable owners, or an external system
whose outcome can be delayed or unknown. Examples include deleting a hosted
Project whose tasks, runs, messages, usage records, blobs, public feeds, and AR
references are owned by different bounded contexts.

It is not used for:

- deleting an aggregate wholly owned by one bounded context;
- ordinary retention expiry that one owner can execute independently;
- wiping a local installation whose complete state can be removed atomically
  without remote or externally retained data;
- speculative future integrations that do not exist yet.

ADR-0080 assigns Orchestrator-side Project coordination to
`OrchestrationProjectDispositionProcess` inside Orchestration Scope because
OrchestrationProject lifecycle supplies the initiating local intent and deletion
epoch. External Platform or Standalone Authority still owns the product
retirement workflow. Every participant remains the sole disposition owner for
its data.

This decision does not assign product legal policy to Orchestration Scope. If
legal holds, subject exports, jurisdiction-specific policy versions, and
independent governance workflows become a coherent domain, a Data Governance
bounded context may take policy ownership through a new ADR and Published
Language.

The process is one durable instance per erasure request, not a global listener or
a shared cleanup service:

```text
Authorized erasure command
  -> establish deletion epoch and stop new writes
  -> pin a static versioned participant plan and dispatch intents
  -> each owner freezes Project writes in its local transaction
  -> each owning context erases, anonymizes, unlinks, retains, or proves absence
  -> collect idempotent acknowledgements and reconcile unknown outcomes
  -> verify required participants
  -> retain a minimal non-sensitive tombstone
```

The process manager stores coordination state only: erasure ID, scoped resource
reference, policy version, deletion epoch, participant statuses, deadlines, and
opaque evidence references. It never reads or mutates another context's tables.
Participants are selected from a versioned declared catalog rather than
discovered by subscribing to every event.

An immutable policy snapshot defines intended actions but cannot authorize every
later irreversible step indefinitely. Each owner performs a fresh typed policy
and hold check immediately before its irreversible action. A changed or unknown
hold fails closed as retention plus reconciliation without reopening access.

Each bounded context owns its local transaction, including projections, inbox or
outbox records, and blob references. External AR or integration effects use typed
idempotent commands and explicit `unknown` outcomes followed by reconciliation.
Delayed events and restored backups must check the deletion epoch or durable
erasure ledger so they cannot recreate erased payload.

Temporal may execute timers, retries, and waiting, but it does not own the
business erasure state or participant semantics. ADR-0116 selects native Temporal
for Fully Local V1 as well as the hosted engine family. The process-manager
contract remains engine-independent behind its owning adapter; this does not
require a second local engine.

Materialization is deferred until the first real deletion flow crosses an
independent durability boundary. Before that point this draft defines constraints
only and does not justify creating a package, aggregate, or generic workflow
engine.

## Restore never revives revoked authority (2026-12-04)

The archive/continuation rule above already requires current receiving
authority. Refine its qualification for an installation restored after device
revocation or credential rotation: historical enrollment, grants, approvals
and credential references cannot by themselves authorize new effects.

Existing identity, authority, enrollment and credential owners establish
current applicability before the affected operation is admitted. Compare
their existing generation/epoch, reconciliation or re-enrollment mechanisms;
do not mandate one global revocation store or universal backup topology.
Where fresh evidence cannot be established, refuse the affected authority
claim while preserving permitted recovery/read-only operation. Unknown prior
effects still follow OD-032 reconciliation, not blind replay. This record
does not transfer authority lifecycle ownership into retention policy.

A pinned audit notes that OpenClaw backup documentation discusses rolled-back
approvals and delivery state without explaining every revocation case. That
documentation gap motivates a recovery scenario; it does not prove a restored
device can regain revoked authority
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/e99c406/docs/competitors/openclaw-capability-audit-2026-12-03.md#defects-and-risks)).

## Memory revisions stay inside erasure scope (2026-12-05)

If working memory (OD-053) keeps revisions, undo or a browsable history,
every retained revision is in erasure scope. Undo, revert or re-import cannot
reinstate erased content; a content-free provenance record may remain. A copy
exported before erasure is reported as outside the system's control, as for
other archives above.

Scenario: a person's details are erased from a note with three earlier
revisions. Browsing, undo and revert cannot reach the erased text.

The pinned Letta git-backed memory keeps deleted content in history, and its
block history copies full values
([LT-4 source audit](https://github.com/agent-teams-ai/engineering-research/blob/f54ad6de3e77cf6b507af53e3b54cbd13f82a385/docs/competitors/letta-capability-audit-2026-12-05.md#letta-lt-4)).

## Resolution

Open for policy source selection, concrete retention classes and durations,
legal-hold and export semantics, backup expiry, and jurisdiction behavior.
ADR-0080 resolves only the Orchestrator Project coordination owner and its
owner-local process constraints.
