---
id: ADR-0119
type: adr
status: accepted
owner: run-orchestration
approved_by: product-owner
accepted_at: 2026-12-02
summary: Select the bounded manual continuation design without expanding sandbox implementation admission.
related:
  - ADR-0079
  - ADR-0101
  - ADR-0103
  - ADR-0116
  - OD-004
  - OD-005
  - OD-006
  - architecture.runtime-boundary
  - domain.contexts.agent-context
  - domain.contexts.run-orchestration
---

# ADR-0119: Manual After-turn Portable Continuation Design

## Context

The product owner explicitly delegated bounded technical decisions after spikes
for the first manual after-turn portable continuation. This decision records that
delegation for one participant changing from target A to a fresh target B. The
decision date uses the owner's Europe/Kiev calendar; execution evidence retains
its actual UTC timestamps.

The [research handoff][research] separates product, semantic, native and execution
continuity. Product Conversation ownership, Run authority and occupancy, Runtime
custody, and the selected Temporal engine are already decided. A portable switch
needs a small additional design commitment without admitting the broader Work,
Context, native-return or automatic-fallback models.

The inspected baselines are Orchestrator
`88e3d6081055b3d16b0369197729adab2fa2867d`, Runtime
`be8a55df3f5cf177a08fe7e2c5492c957872cbaf`, Engineering Research
`6554ec9b05074365388fd4afb50df81c32473d2f` and Central
`dbc8ff2de49439efe2f63837df01ef7d1710c9d0`.

**This accepts a design, not production implementation admission.**
[ADR-0103](0103-first-sandbox-runtime-migration-slice-admission.md) still admits
only its named sandbox features. In particular, the accepted Context feature is
`sandbox-manifest`, the Run feature is `team-activation`, and planned Work
placement does not establish actual WorkExecution dispatch. No frozen ADR is
superseded by this decision. The remaining [readiness gates][gates], module
foundation and first-materialization role evidence still apply.

## Decision

### One bounded product profile

The first supported intent is a manual A-to-B switch in one existing Run,
participant, direct Conversation audience, Work scope and workspace. It is
accepted only at an observed completed-turn boundary with no unresolved accepted
queue, active interaction or uncertain predecessor handoff. A busy or ambiguous
source returns a typed not-yet-eligible result without accepting the continuation
intent. This profile has no hidden queue-retargeting operation. Client drafts
remain client state.

Keep the product identities and Agent occupancy. Allocate a fresh technical
target and RuntimeSession under the same Run association. The current target
selection has an expected revision; concurrent conflicting selections cannot
both win. Run-owned inventory retains predecessor targets, original child
identities and obligations separately from the bounded current binding. Preserve
[ADR-0079](0079-runtime-authority-binding-cutoff-and-disposition.md)'s lifetime
session-to-Run allocation and tombstones. A new RuntimeSession is not a new
business effect or permission grant.

Native restore/return, same-session provider rebinding, live step switching,
cross-Run reuse, forks, queue migration, attachments, automatic fallback and LMU
H2 are outside this design. Existing independently assigned work is unaffected.

### The predecessor barrier is actual owner evidence

Seal new conflicting predecessor admission at the Run gate and obtain the
applicable AR receiver evidence before B can dispatch Work. Evaluate admission,
canonical-output fencing, required provider containment and effect reconciliation
separately under ADR-0079. A completed turn, idle UI, interrupt acknowledgement
or accepted cutoff alone is insufficient. Qualified evidence may establish that
containment is not required; the product cannot manufacture that evidence.

Use the narrowest applicable target cutoff. Closing A cannot stop a neighbouring
session's shared backing host. For this first profile, defer effectful target
preparation until the required predecessor barrier permits it. Static capability
inspection can precede the barrier. A failed preflight preserves the effective
old target when it has not been cut off; failure after cutoff reports paused or
reconciliation-required state rather than resurrecting A.

The same ongoing Work conservatively retains unresolved predecessor obligations.
The semantic effect owner may prove that a separately authorized effect is
independent, as ADR-0079 permits; a new command, target, model or account is not
that proof. Already committed predecessor output keeps its original attribution
and cannot promote a stale target or complete the successor Work.

### Separate portable context application

Agent Communication supplies authorized immutable source occurrences. Agent
Context constructs a bounded manifest for the current role/instructions, required
Work snapshot, workspace/artifact references, unresolved obligations and selected
Conversation history. Required sources have exact provenance and revisions;
optional omissions are explicit. Two legitimate occurrences with identical text
remain distinct. The next user input is separate and is never represented as
already applied history. Text does not confer control or tool authority.

Retain the [current Runtime boundary][runtime-boundary]: context application is
separate from a provider-visible Work operation. Technical evidence must bind
the original application identity, exact manifest/payload basis and target
incarnation to the relevant current configuration and source requirements. The
owning adapters translate these facts through narrow published contracts; this
ADR does not publish a combined DTO or provider transcript schema.

SDK consumption, provider acceptance, technical application and model
understanding are different facts. Lost acknowledgement stays unknown. Assistant
or tool output during declared no-turn application is an anomaly. Required
content overflow, stale source/authority or a wrong target blocks readiness.
The next Work input requires current Run authority and applicable exact context
evidence at actual dispatch, not an old ready observation.

The inspected Runtime [InteractiveSessionApi][runtime-api] and
[provider Session][runtime-spi] expose no separate context-application method.
The inspected [SandboxManifestApi][manifest-api] exposes manifest retrieval, not
application. Existing manifest validation also permits
an absent Work snapshot and therefore does not establish this profile's required
Work coverage. An inline-only target is unsupported for the selected profile.
Adding the missing technical capability requires its Runtime owner contract and
scoped adoption; a supplied Boolean or hypothetical receipt cannot supply it.

### Owned progress, restart and cancellation

Represent each accepted continuation by bounded Run-owned application process
state associated with its product Operation and participant/selection revision.
Reuse existing process, receipt and outbox mechanisms. This is not another
aggregate, global manager or workflow language. Persist immutable intent, exact
source/candidate references and original child command identities before their
dispatch. Store only required references and bounded progress; source owners
retain Conversation content, Work semantics and private runtime state.

Process steps invoke revision-checked owner commands after their own intent
commit. They do not atomically persist themselves with another aggregate.
[ADR-0101](0101-run-specific-rosters-coordination-and-exclusive-agent-occupancy.md)
continues to govern the transaction for actual plan/participant/occupancy changes.
No AR call or cross-context Unit of Work enters that transaction.

Use the [selected Temporal adapter](0116-native-temporal-for-fully-local-durable-workflows.md)
for the production continuation process, with the workflow bound to its durable
feature process identity. Idempotent Activities invoke owned application ports;
engine history owns scheduling progress only. Feature outbox delivery and
reconciliation must rediscover a committed intent after a crash before wakeup.
Application receipts and current revisions determine resumed progress. This
does not select continuity ahead of OD-005's other production workflow candidates.
Deterministic in-process fixtures remain valid evidence for owned ports and do
not qualify a production scheduler or deployment.

Follow the existing [service role map][roles]: durable coordination runs in the
Coordination worker; Conversation-derived assembly materializes the Agent Context
worker/service with its first owning feature. Their first implementation must
include the [placement record][placement] and required process/source evidence.
The Control Host and Local Supervisor do not acquire this background workflow.
Independent Runtime consumers do not acquire a Temporal or Orchestrator dependency.

Progress observations correlate with the exact Operation, selection revision and
technical target. Requested, accepted, applied and effective remain distinct.
Cancelling the continuation does not cancel the whole Run implicitly. Cancellation
after predecessor cutoff preserves that cutoff and its cleanup obligations;
late output cannot undo it. Unknown stop retains occupancy under ADR-0101.

### Receipt validity and unknown effects

Reuse the [existing command-validity and receipt rules][receipts], including
finite `validUntil`, result expiry and reuse-detection expiry. An expired command
may resolve retained evidence but cannot create a new effect, including after
its receipt tombstone expires. No production duration default is chosen here.

Record the actual receiver's deduplication namespace/window and evidence lifetime
in the selected implementation profile. Retry eligibility depends on that
contract, the original fingerprint, current authority, deadline and remaining
allowance. SDK, Activity and product retries cannot reset those product bounds.
Query/reconcile original child identities before deciding on another attempt.
Claimed-but-uncertain provider input has no automatic replay or fresh-target
fallback. Expired evidence does not turn an unknown effect into known-not-sent.
Technical session closure does not erase an unresolved input or effect obligation.
Consume an existing successful effect; preserve unresolved and no-retry facts
with their semantic owner.

### Evidence and next admission boundary

The [executed decision spikes][spikes] retain their pinned inputs, commands,
receipts, independent wrong controls and evidence-class limitations. They include
actual Runtime-store PostgreSQL checks and a separate SQL intent/wake prototype;
those results do not demonstrate provider application, product restart, Temporal
integration, product continuation durability on PostgreSQL or deployment
qualification. The no-turn API gap remains. Future admission must cite the exact
retained results rather than infer passes from this ADR.

The next implementation admission must identify the actual owner extensions and
map their fixtures to the existing five gates. Applicable falsifiers include two
competing selections, delayed old receiver dispatch, uncertain predecessor
effects, stale context at an unchanged history ordinal, lost application ACK,
crash after intent commit before wakeup, expired receiver deduplication evidence,
late ready/output after cancellation, and closure of only the selected target.
Keep a useful successful control for each claimed boundary. Actual source/store,
packed contract, role transport and provider evidence remain distinct.

OD-004, OD-005 and OD-006 record these scoped design choices and remain open for
their other questions. No public schema, package, service or broader tactical
aggregate is admitted by this record.

## Consequences

- Product continuity can be implemented without preserving a provider process,
  rebinding one technical session or copying a provider transcript into a product
  aggregate. Existing owners and consumer-owned ports remain independently usable.
- The first implementation has a narrow rejecting boundary: a target without
  genuine no-turn application is unavailable, even if it can accept ordinary
  prompts. This is the strongest counterexample to treating portable context as
  an already available integration detail.
- Separately applied context and post-cutoff failures can add latency or a visible
  paused state. Correct evidence takes precedence over immediate UI success.
- Accepted design and current sandbox implementation admission remain separate.
  Broader domain models, production roles and provider support need their own
  scoped implementation evidence; the decision does not create a new release gate.

## Rejected alternatives

The comparison concerns the continuation mechanism after the existing domain,
module, authority, store and role prerequisites are available. U is confidence in
fitness, N expected reliability within the stated scope, and C complexity; scales
are 1-10, with higher C worse. They are ordinal judgments, not measured uptime.

| Option | U / N / C | Conditional incremental estimate | Disposition and falsifier |
| --- | --- | --- | --- |
| Stable product identity, fresh target and separately applied portable context | 9 / 8 / 5 | P 700-1,800; T 1,200-3,000; 8-18 engineer-days | Selected. Requires actual no-turn application and exact target evidence; an inline-only target is unsupported. |
| Fresh target with manifest and next input combined in one admitted handoff | 6 / 7 / 5 | P 600-1,600; T 1,100-2,800; 7-16 engineer-days | Deferred. Potentially useful for inline-only providers, but needs a scoped successor to the separate-application contract and cannot claim pre-applied context. |
| One RuntimeSession with multiple provider binding incarnations | 4 / 7 / 8 | P 1,800-4,000; T 2,500-5,500; 15-30 engineer-days | Deferred. Requires Runtime lifecycle/feed/recovery and compatibility changes; stale generation or retained callback authority must be rejected. It supplies no necessary first-profile guarantee. |

P is handwritten production/integration LOC and T tests/fixtures LOC. These
low-confidence planning ranges cover the bounded handoff and Run integration,
assuming an already qualified provider capability. They exclude generated code,
provider SDK/native implementation, infrastructure and role bootstrap, existing
domain/module prerequisites, documentation and release qualification. They are
alternatives, not additive estimates or a delivery commitment. This actual
documentation change adds P 0 and T 0. Inventory the missing owner implementation
before committing a production scope or date.

A new Conversation on every switch would defeat product continuity. A global
session service, additional recovery engine, fake no-turn Work operation or
automatic replay after uncertainty would violate the selected owner contracts;
they are not equivalent supported options.

[research]: https://github.com/agent-teams-ai/engineering-research/blob/6554ec9b05074365388fd4afb50df81c32473d2f/docs/studies/agent-runtime-industry-architecture-research.md#16-architecture-fit-and-minimum-commitments
[spikes]: https://github.com/agent-teams-ai/engineering-research/blob/0d8434bb5f75cadc0f871bc37399efa4c9a4b0a6/docs/studies/agent-continuity-decision-spikes-2026-12-02.md
[gates]: ../architecture/implementation-readiness-gates.md
[runtime-boundary]: ../architecture/runtime-boundary.md#readiness-and-context-application
[roles]: ../architecture/deployment-profiles.md#service-role-map
[placement]: ../architecture/deployment-profiles.md#first-materialization-placement-record
[receipts]: ../contracts/desktop-runtime-migration-admission-v1.md#idempotency
[runtime-api]: https://github.com/agent-teams-ai/agent-runtime/blob/be8a55df3f5cf177a08fe7e2c5492c957872cbaf/packages/contexts/agent-execution/src/features/interactive-agent-session/contracts/interactive-session.ts
[runtime-spi]: https://github.com/agent-teams-ai/agent-runtime/blob/be8a55df3f5cf177a08fe7e2c5492c957872cbaf/packages/contexts/agent-execution/src/features/interactive-agent-session/application/ports/outbound/interactive-provider-driver.ts
[manifest-api]: ../../packages/contexts/agent-context/src/features/sandbox-manifest/application/api.ts
