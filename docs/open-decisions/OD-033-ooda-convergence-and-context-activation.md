---
id: OD-033
type: open-decision
status: open
owner: architecture/domain
summary: Define cross-context OODA convergence, attention-to-context activation, safe resume, feedback control, and scale behavior without a global coordinator.
blocked_by:
  - OD-005
  - OD-006
  - OD-013
  - OD-026
  - OD-027
  - OD-031
  - OD-032
related:
  - ADR-0068
  - architecture.eventing
  - architecture.runtime-boundary
  - domain.contexts.run-orchestration
  - OD-005
  - OD-006
  - OD-013
  - OD-026
  - OD-027
  - OD-028
  - OD-031
  - OD-032
  - research.proactive-work-and-assessment-boundaries-2026-12-13
---

# OD-033: OODA Convergence and Context Activation

## Decision required

Define how independently owned observations converge into a current orientation,
how attention becomes a safe Run-owned activation, and how feedback starts a new
cycle without one global OODA service, manifest god-object, or duplicated
business authority.

OODA is an architectural collaboration pattern. It is not a bounded context,
aggregate, transport, queue, workflow engine, or claim that an LLM understood
context.

## Fixed boundary constraints

- Source owners remain authoritative for their facts and issue coverage or gap
  evidence for requested scopes.
- Agent Context composes semantic manifests and readiness
  evidence. It does not wake runtimes, authorize product actions, or command AR.
- Agent Attention owns agent-specific relevance, orientation need, and bounded
  disruption intent. It does not own source freshness or Run authority.
- Run Orchestration owns the process that binds one manifest and its current
  decisions to one action-capable runtime generation.
- Product side effects enter the owning feature use case. AR owns technical
  runtime application, process, tool, sandbox, and capability enforcement.
- A model proposal is advisory. It never becomes a decision, acknowledgement,
  authorization, or domain fact without the owning application boundary.
- No cross-context database transaction, shared aggregate, global validity
  revision, or universal OODA queue is introduced.

## Leading process split

```text
Observe
  source adapter receipt
  -> authenticity, dedupe, retrieval, and source-owner admission

Orient
  source positions + coverage + conflicts + current owner decisions
  -> immutable semantic manifest + vector-valued validity assessment

Decide
  agent or operator proposal
  -> feature-owned use case + Access/Policy/Approval decisions

Activate
  Attention intent or explicit Run need
  -> Run-owned ContextActivationProcess
  -> AR materialization and classified outcome

Act
  feature-owned command
  -> last-mile checks from OD-032

Feedback
  typed owner fact
  -> claim admission, causation limits, and next observation
```

The activation process must bind:

```text
activationId
runId and RunAuthorityGeneration
purpose and Work revision
manifestRef and validityAssessmentRef
attentionIntentRef or explicit wake reason
runtimeSessionRef and observable AR execution epoch
required authorization, policy, approval, budget, and deletion evidence refs
deadline, downgrade policy, and current state
```

It stores coordination state and opaque references only. It never imports source
aggregates, AR models, or another context's authorization rules.

## Wake-after-orient and resume gate

A wake or interrupt cannot race ahead of the context it requires. The candidate
flow is:

```text
attention accepted
  -> desired orientation recorded
  -> source heads and coverage reconciled
  -> semantic manifest becomes ready
  -> Run claims activation for its current authority generation
  -> pre-dispatch safety and deletion checks
  -> AR materialization
  -> classified outcome
  -> wake, safe-point resume, downgrade, or hold
```

Before any action-capable resume, a `ResumeGate` reconciles Run authority, Work
state, pending attention, source gaps, context validity, deletion epoch, and the
last materialization outcome. Tool execution remains fenced until the gate
produces an accepted activation or an explicit read-only or paused outcome.

No receipt may state that the model read, understood, remembered, or followed the
context. A public `OrientationReceipt` is a bounded explanation containing why
orientation changed, relevant purpose and Work revision, freshness and coverage
summary, conflicts, omissions, superseded instructions, continuity impact, and
retrieval handles.

## Convergence and load

Every observation contract declares one mode:

- `state-head`: converge to current state with separate desired, claimed, and
  applied generations, source incarnation, lease epoch, and compare-and-swap;
- `discrete-ledger`: preserve every admitted fact and detect gaps before applying
  a safety-sensitive successor.

Revocations, withdrawals, approvals, comments, and messages are not silently
coalesced. Stateful vendor objects may coalesce intermediate updates only when
the source owner can retrieve and attest the complete current head.

The execution profile needs:

- independent safety, source-reconciliation, context-assembly, activation, and
  external-action lanes;
- tenant and ordering-key fairness rather than one FIFO;
- reserved database, disk, broker, and downstream capacity for safety work;
- semantic no-op fingerprints, single-flight assembly, bounded debounce, jitter,
  and cohorts to prevent fanout storms;
- one in-flight publication per ordered key or an explicit consumer gap and
  reorder protocol;
- inbox reuse detection whose horizon covers replay, outage, and topology
  migration, or a fail-closed old-replay outcome.

Exact scheduling, quotas, and cell placement remain open. Local and hosted
profiles must preserve the same application outcomes even when capacity differs.

### Workload classification acceptance

Close this part of OD-033 together with OD-006, OD-013, and OD-026. The following
is a policy candidate, not an accepted wire enum or permission to implement a
new scheduler. Keep business importance, execution class, resource cost,
deadline, and delivery durability separate.

The organization-wide [early product advantage authority](https://github.com/agent-teams-ai/.github/blob/dcf32221aa6759f5011183e7210c0efd5b2f0d5b/docs/engineering-quality-standard.md#early-product-advantage)
governs this acceptance bar and is pinned here to its reviewed bytes.

Work Coordination owns Work and Handoff priority facts. Agent Attention owns
urgency and orientation intent; those facts cannot grant execution or runtime
interruption. Run Orchestration owns the authorized, versioned mapping of those
inputs to activation, continuation, and retry requests. AR validates technical
class, caller scope, capacity, fairness, and cutoff. NATS JetStream transports
committed integration facts; neither a subject nor an acknowledgement grants
business priority or proves that execution started.

The initial classification candidate is:

| Class       | Meaning                                            | Required treatment                                                              |
| ----------- | -------------------------------------------------- | ------------------------------------------------------------------------------- |
| Interactive | Work needed to complete a current user interaction | Bounded preference within quota, with a fairness escape for other eligible work |
| Scheduled   | Planned autonomous execution                       | Explicit eligibility and deadline; a schedule does not imply low importance     |
| Maintenance | Deferrable work outside an active response         | Eventual service under declared load and resource assumptions                   |

Classify by authorized purpose, not trigger name. A manual request is not an
unlimited priority grant. A dependency-ready child or continuation may be on an
interactive critical path; an agent-to-agent message alone proves no such
relationship. Summarization needed for the current response differs from
periodic optional summarization. Recovery and retries are not automatically
the highest priority. An attention notification is not execution authority.

Cancellation, revocation, lease renewal, and reclaim use the relevant owner's
separate bounded control capacity. This is not a fourth user-selectable class.
Protect each control stage and downstream resource under overload; a separate
transport subject alone does not reserve execution, database, or I/O capacity.

Before acceptance, specify exact types, defaults, mapping revision, deadlines,
budget attribution, expiry, and authorized reclassification. Exact replay or
transport redelivery of the same accepted command preserves command/reservation
identity, waiting age, class, policy snapshot, and existing debit. A product retry
or reauthorization creates the owner-required successor activation/attempt,
receives a new admission identity, and passes classification and budget checks
again. Preserve only explicitly stable business/effect correlation; a new attempt
does not erase the enclosing Run's consumed retry budget. Reclassification of
existing queued work requires an explicit owner command and concurrency guard,
not identity reuse. Delegation preserves accountable correlation without
multiplying tenant quota or blindly inheriting permissions.

Qualify at least these cases with the AR capacity owner:

- an interactive parent awaiting an authorized child without resource deadlock;
- a scheduled deadline with explicit expiry behavior during interactive load;
- maintenance progress under continuous interactive arrivals, with a finite
  bound in eligible grant opportunities under stated fairness assumptions;
- rejection of forged class, unauthorized mapping revision, and retry-based
  priority escalation, without invalidating replay of an accepted snapshot;
- cancellation and renewal under saturated admission and broker redelivery;
- restart preserving waiting age, policy revision, and capacity accounting.

Expose business importance separately from technical wait reason and observation
freshness. Neither elapsed time nor a broker acknowledgement can establish a
stuck, started, completed, or safely stopped outcome. Keep this product mapping
here; AR's capacity plan owns enforcement acceptance, not a duplicate taxonomy.

## Feedback-loop controls

Every automated feedback item carries bounded causation metadata:

```text
correlationId
causationId
automationDepth
sourceOwner
semanticFingerprint
producedByPolicyVersion
```

Repeated semantic no-ops are suppressed. Cycles, depth limits, oscillating
instructions, and source-to-notification-to-context feedback are detected and
reported. Summaries, memory, compaction, and translations preserve provenance and
cannot launder taint or authority.

## Foundation-first design follow-through, 2026-11-24

The [organization ecosystem vision](https://github.com/agent-teams-ai/.github/blob/main/docs/architecture/ecosystem-vision.md) requires the global placement, budget and feedback contracts to be agreed before dependent product implementation. This section records candidate deltas, not an adopted scheduling algorithm, multi-cell deployment or wire schema.

- Causation depth alone is not a workload bound. Define owner-scoped maximum outstanding descendants, fan-out width, cumulative admitted work and bytes, retry/activation budgets and deadlines. Reserve admission before spawning children, carry the original causal budget across delivery retries, and prevent delegated work from minting new quota. Independently authorized work is not implicitly the same cause. Preserve current safety-lane progress under saturation.
- Keep stable business resource identity separate from routing, deployment stamp and placement generation. Coordinate with Platform Deployment Management and AR: each semantic authority partition has one current writer; transfer fences old dispatch and output before admitting a successor. A large tenant may need more than one eligible placement without splitting a single atomic invariant or semantic Run. Start with a bounded deployment, not a global scheduler.
- Compare central owner reservations with hierarchical bounded grants and fixed partition quotas. Delegation, expiry, reconciliation, unknown outcomes and receiver enforcement must preserve the global hard bound; expiry alone cannot prove physical release. Usage, provider limits and technical capacity retain different semantic owners.
- Qualify overload with burst fan-out, a concentrated tenant, a waiting parent and child, delayed revocation, slow storage, duplicate delivery, restart and cross-placement stale output. Record offered load, useful completions, debt and control progress, not only simultaneous identity count.

Cross-link the relevant OD-024, OD-032, persistence and runtime-capacity decisions rather than inventing a second ledger, universal workflow or new broker. Review the alternatives against existing ADR-0114/0115/0117 and selected foundation scope; change accepted decisions only through their owners.

### Causal continuation and placement acceptance, 2026-11-27

The [consolidated research](https://github.com/agent-teams-ai/engineering-research/blob/e2a5f6c47e008f93094dc88ed39ea9618722f28d/docs/lessons/preimplementation-decisions.md)
adds rejecting traces to this open decision's existing activation and causal
budget work. Before implementing the dependent continuation, record its durable
cause, owner-defined wait predicate, progress witness, remaining retry/fanout
budget and deadline. Delivery replay retains the accepted identity and debit;
a successor attempt follows the existing reauthorization rules.

Qualify self-authored wake with no new progress, repeated unchanged input,
an explicit user stop followed by late approval, and an unknown external
acceptance followed by restore. Neither an observation nor a late approval
silently reverses the owning Run's stop. Preserve the original wait reason and
effect receipt; retain uncertainty until the actual owner reconciles it.
If SQL selects eligible work, compare its admitted set with the owning
domain decision. Exercise bounded parent/child fanout without new quota from
redelivery or delegation, using the existing workload-classification cases.

The initial placement record uses one logical placement without automatic
movement of active Runs. [ADR-0079](../decisions/0079-runtime-authority-binding-cutoff-and-disposition.md)
keeps project-to-runtime binding authority in Orchestration Scope; Run
Orchestration and AR retain their distinct generations and technical fences.
Before freezing new routing/storage keys, record stable business identity,
the selected placement scope and concentrated-tenant workload. A future
transfer must preserve receipts, deduplication, custody and pending obligations
through old-writer cutoff, receiver enforcement, restore and lost ACK.
Its mechanism remains with the existing placement and transfer owners.

Reuse [Runtime C0-C3](https://github.com/agent-teams-ai/agent-runtime/blob/cae4d350c947cd9f74bc04130531527c9a36baeb/docs/architecture/capacity-admission-delivery-plan.md)
for technical quota/reclaim acceptance and [eventing](../architecture/eventing-and-reliability.md#adapter-reconnect-and-backpressure)
for bounded delivery. Name actual DB, disk, RPC and provider control reserves
in the selected composition. Keep the first pool/placement scope; distributed
quota cases apply only when independently admitted partitions share a limit.
Existing OD-024/032 and deployment owners decide the remaining mechanisms.

## Evolution and operator evidence

The design must version independently:

- source and contribution contracts;
- canonicalization and fingerprint rules;
- context contracts and manifests;
- representation transformers;
- validity and explanation models;
- activation protocol and materialization reports;
- semantic checkpoints and upcasters.

A stable business process identity does not include a contract version. An
incompatible workflow replacement uses an explicit successor generation,
handoff, and fence rather than creating a second owner for the same Run.

Replay has three distinct modes:

1. historical reproduction using recorded model and external outcomes;
2. current-policy reevaluation over retained inputs;
3. counterfactual simulation with new model calls marked non-authoritative.

Migration from the legacy giant prompt requires inventory and precedence
mapping, shadow manifest generation, comparison evidence, session pinning,
read-only canaries, guarded action canaries, rollback, and a corpus proving that
required commitments survive compaction and resume.

## Open research: calibration of orchestration work (2026-12-09)

The [repeated trials comparison](../research/shared-research-integration-plan.md#agent-effectiveness-and-discussion)
separates scored results, attempted cases and the cost of grading.

See the [harness review](../research/shared-research-integration-plan.md#native-harness-calibration-review-2026-12-09). Risk 7/10 if implemented incorrectly;
medium confidence in the risk, no observed production regression. OODA here
is a cross-owner collaboration model, not a second inference loop. The
existing no-op, coalescing, bounded fan-out, fairness, durable identity and
required activation/resume evidence are positive contrary evidence.

Investigate whether ordinary native model steps, reads or tool calls can
continue within the selected grant/profile without a fresh external
orientation, manifest rebuild, LLM triage or product Run transition. Compare
one authorized agent on a stable task against the full selected composition.
Do not bypass any required authorization, revocation, deletion, source-gap,
freshness, effect or activation check; the comparison changes only optional
cognitive orchestration and redundant work. A native action needing an
owner-command remains on its qualified boundary.

Suggested counterexamples: a burst of semantically unchanged events while
an agent is working, a meaningful correction during a long turn, revoked
authority during a queued wake, a duplicate result, and an uncertain write.
Measure model calls, context bytes, wake/admission latency, durable writes,
useful completions and safety-control progress. A faster run that misses a
required wake or admits a stale effect is not a valid optimization.

Check whether a native long-running objective can supply useful progress
without a new scheduling owner; an agent-authored progress/problem report is
advisory, not a terminal decision. Consider a bounded existing result or
diagnostic surface for reporting blockers and environmental failures rather
than automatically spawning another reviewer or retrying indefinitely.

This is a research annotation for the existing activation/SLI decision,
not an authorization for a new fast-path service, polling agent, queue,
global OODA coordinator or weakened safety profile.

Further review: measure source-to-wake and cognitive overhead separately
from durable-control costs, and inspect actual prompt/profile contributions
before claiming repeated native context work. Preserve the required
progressive retrieval spine of OD-028. Test both stable no-op bursts and a
real revocation/changed objective; neither a no-op cache nor a model report
may suppress necessary safety work. See the ten-pass review and OD-052/053.

The [legacy delivery trace](../research/shared-research-integration-plan.md#instruction-delivery-compaction-and-process-compliance)
confirms a separate post-compaction reminder turn in the inspected Desktop
path. Its cost is not yet measured. Compare preserving required context
through the existing native capability or the next eligible turn, when
qualified, against that bounded reminder. A provider context update is
not a new authenticated Work request. Reconcile a valid empty roster
with unavailable data, and retain freshness, stop and effect safeguards.
This remains an open design question; no general no-turn mechanism or
new gate is selected.

### Context reduction and delayed publication (2026-12-12)

The [context review](../research/shared-research-integration-plan.md#context-reduction-review-and-owner-mapping-2026-12-12)
refines NH-04/06/12 within the existing owner split. The reminder comparison
above concerns the legacy delivery path. It does not replace
[ADR-0119](../decisions/0119-manual-after-turn-portable-continuation-design.md)'s
separate-application contract: an inline-only target remains unsupported for
that selected portable continuation profile. A proposed next-turn contribution
needs its own qualified capability and cannot claim context was already applied.

For the eventual admitted asynchronous path, test a frozen source basis against
a newer user correction, stop, authority revision and runtime generation. A
late summary must neither discard the remaining tail nor overwrite a newer
published basis. Bounded single-flight work alone does not prove freshness.
The owning receiver validates replacement eligibility and preserves the
required context and control state; the selected backend owns native mechanics
through the qualified Runtime adapter. Recheck target fit at the applicable
publication/action boundary using the summary, eligible tail, new input,
current tool definitions and reserved output. A fitting frozen snapshot does
not prove the final request fits.
Unknown, failed or insufficient reduction needs a bounded outcome rather than
unlimited retries or a fabricated ready observation. These are refinements of
the existing concurrency and activation questions, not a new coordinator.

Keep provider observation, technical replacement, semantic required-content
coverage and actual task quality separate. Use structural fixtures to reject
stale publication or lost tail, and matched real-model comparisons to assess
useful recall and task completion. Record both under the existing
qualification owners when that consumer is admitted, without creating a new
CI service or changing the five broader readiness gates.

## Continuation after requirements assessment (2026-12-13)

[OD-027](OD-027-configurable-work-lifecycle.md#requirements-assessment-integration-2026-12-13)
owns admissibility of an assessment against the Work completion candidate.
This decision owns the existing convergence and activation questions after
relevant feedback; it does not define another assessment-validity policy.
Assessment findings, completion-policy application and further execution are
different operations.

The [continuation comparison](../research/proactive-work-and-assessment-boundaries-2026-12-13.md#open-alternatives-for-choosing-further-action)
leaves bounded rules, bounded model proposals and a profile combining them
open. They are ways to propose further action through existing owners, not new
workflow engines. Compare the simpler alternatives before requiring a combined
profile, mandatory planner/reviewer loop or a coordinator on every model turn.
The physical execution owner for an assessment is not assigned by this section.

Clarify the existing progress-witness question: new relevant information can
be negative. A previously unknown failure or an authentic correction may change
the owner's eligibility assessment even before the artifact improves. A new
assessment ID or timestamp with the same substantive result does not establish
progress. Neither finding automatically grants another activation; the selected
policy still decides whether to act, wait, seek input or retain uncertainty.

The desired product behavior is accountable continuation after a turn ends:
unfinished work with an eligible authorized next action is not silently
abandoned, and work that cannot proceed retains an explicit reason and the
condition for reconsideration. Define the exact liveness and wait contract for
the selected profile before implementation. Reuse existing Run holds, receipts,
causal budgets and recovery; do not add a global progress ledger.

Keep these cases distinct when comparing policies:

- An unmet criterion can require repair; an unavailable source or ambiguous
  criterion can require more evidence or input. Neither means blindly rewriting
  the artifact or retrying a provider forever.
- A queued or running external check remains a wait, with its existing identity
  and owned result. On wake, observe that result rather than resubmit it or ask
  the user to repeat the whole task. Independent eligible work may continue.
- Stop, pause, changed scope and current authority constrain a prepared
  proposal. Late assessment or approval cannot silently reverse a stop.
  Unknown earlier effects retain their reconciliation obligation.
- Repeated delivery keeps existing receipt and budget semantics. A bounded
  successor attempt is different from replay, and exhausting its budget does
  not mean the task was satisfied.

Run Orchestration still owns admitted continuation and activation; Runtime
owns technical execution. The existing manual portable continuation design is
not qualification of an autonomous strategy. New-work discovery and the model
of an ongoing responsibility remain with the questions in
[OD-049](OD-049-trigger-originated-work.md#ongoing-responsibility-and-existing-work-2026-12-13).

### Native continuation and durable wait follow-through (2026-12-13)

The [native goal source comparison](https://github.com/agent-teams-ai/engineering-research/blob/a5da08be737605faf32cca42e837f7956dc2df66/evidence/imports/proactive-work-2026-12-13/04-a-native-goals.md)
and [shared findings register](https://github.com/agent-teams-ai/engineering-research/blob/a5da08be737605faf32cca42e837f7956dc2df66/docs/studies/always-on-agents-open-questions-2026-12-05.md#proactive-execution-research-follow-through--2026-12-13) refine the existing continuation
question. Compare a supported native long turn, qualified native multi-turn
continuation and explicit Run-owned continuation. Determine one current
continuation admission owner for the selected execution scope. A native
automatic turn and an external wake may race; delivering relevant evidence,
applying context and starting a turn are separate operations. Do not select
a universal external prompt loop, nor claim an unsupported native profile
from upstream documentation. Handover, cutoff and prior effect custody
remain with existing owners.

A retained wait is a durable owner obligation, not a notification edge.
Compare event-before-registration, missed notification after recheck,
duplicate claim and process rollover. Reconcile current applicable evidence
under the existing owner; exact replay retains the original identity and
debit. A recorded historical read is not current permission. A new revision,
native objective replacement or repeated report cannot renew causal quota
by itself. Coordinate with Consumption Governance on actual reservations,
thresholds and late usage; native budget counters are not product allowance.

Test conditional liveness and truthful unresolved disposition separately
from model quality. Native idle, budget exhaustion or a timeout cannot
establish that all technical work stopped. Preserve ADR-0064 and ADR-0101.
The exact custody after Run settlement remains in OD-005/OD-006; effect
identity and unknown outcomes remain in OD-032/OD-013. No scheduler,
automatic mode transition, numerical SLO or budget policy is selected.

## Decisions still open

1. Exact aggregate and process boundary for Run-owned context activation.
2. Exact internal source-head admission contract; external connector ownership is
   deferred to OD-034 and is not required by the first slice.
3. Instruction conflict, path-scope, correction, and supersession semantics.
4. Safety watermark and gap policy for revocation-sensitive actions.
5. Fair scheduling, overload admission, and cell placement or transfer protocol.
6. Privacy-preserving evidence retention, crypto-erasure, and backup behavior.
7. Initial OODA SLIs, evaluation corpus, and accepted targets.

## Options

1. A Run-owned durable `ContextActivationProcess` consumes accepted Agent Context
   evidence and commands AR through consumer-owned ports. This is the leading
   option.
2. Agent Context owns runtime activation. This conflicts with ADR-0073 because
   semantic readiness would gain execution authority.
3. One global OODA coordinator owns observation, context, decisions, and action.
   This duplicates semantic owners and creates a cross-context god-component.

## Acceptance criteria

- event storming covers external edits, comments, direct and group messages,
  revocation, deletion, offline agents, provider switch, compaction, stale
  activation, unknown outcome, and feedback loops;
- no wake or action-capable resume can outrun required context activation;
- stale workers, old source reconciliation, and old runtime generations cannot
  overwrite a newer desired state;
- safety-sensitive gaps fail closed and have bounded reconciliation;
- one noisy source or tenant cannot starve revocation, fencing, or another tenant;
- operator evidence explains why an action was allowed, blocked, downgraded, or
  left unknown without exposing private manifest contents;
- mixed-version, failover, overload, and replay fixtures prove deterministic
  behavior before Temporal or multi-cell deployment.

## Cancelling delegated remote work (2026-12-04)

Where the admitted protocol supports cancellation, cancelling a parent sends
an explicit cancel to its active owned remote delegations under the existing
owner policy. Unsupported or unconfirmed cancellation retains an unknown or
reconciliation outcome; a local timeout or a cancelled HTTP call is not proof
of stop. The protocol boundary is runtime communication boundaries question 9.

The inspected Microsoft Agent Framework A2A client paths showed no remote
task-cancel call ([M-9 source audit](https://github.com/agent-teams-ai/engineering-research/blob/c6abd691f5eacd1b04ef5b95cea662c48cfda2e7/docs/competitors/microsoft-agent-framework-capability-audit-2026-12-04.md#maf-m-9)).

## Resolution

Open. The leading option requires one embedded vertical slice with synthetic
source facts, failure injection, and shadow comparison against the legacy prompt
flow before an ADR accepts aggregate or deployment boundaries. An external
connector is not required and remains deferred by ADR-0074.
