---
id: OD-032
type: open-decision
status: open
owner: architecture/security
summary: Define feature-owned action intent, last-mile enforcement, target-aware safety, ambiguous outcomes, and automation downgrade.
blocked_by:
  - OD-012
  - OD-013
  - OD-031
related:
  - ADR-0028
  - ADR-0063
  - ADR-0079
  - ADR-0080
  - architecture.eventing
  - architecture.extensions
  - architecture.public-control-contracts
  - architecture.security
  - domain.contexts.access-control
  - domain.contexts.approval-management
  - domain.contexts.policy-risk
  - domain.contexts.run-orchestration
  - OD-004
  - OD-012
  - OD-013
  - OD-028
  - OD-031
  - OD-033
  - research.iam-critical-decisions-review-2026-10-23
---

# OD-032: Last-Mile Side-Effect Safety

## Decision required

Define how an agent, user, workflow, or integration proposal becomes one safe
external side effect despite revocation races, stale context, duplicate delivery,
process crashes, multi-region failover, partial remote effects, and APIs with
different idempotency guarantees.

## Fixed boundary constraints

No shared universal business `ActionIntent` aggregate is allowed. Each semantic
owner defines a typed intent and its invariants, for example
`TaskTransitionIntent`, `SendMessageIntent`, or `MergeChangeIntent`.

The responsibility chain is:

```text
proposal
  -> feature-owned typed intent and expected domain revisions
  -> risk and approval decisions
  -> feature-owned authorization decision
  -> feature-owned durable execution process
  -> dispatch claim and fence
  -> capability-specific outbound policy-enforcement point
  -> target CAS, idempotency, or outcome lookup
  -> confirmed outcome, partial effect, or OUTCOME_UNKNOWN
```

- The semantic owner owns intent, business invariants, expected revisions,
  result, cancellation, and compensation policy.
- The configured product authority provider owns grant, delegation, revocation,
  and authorization evidence; a feature-owned port consumes that decision.
- Policy and Risk owns risk and automation decisions.
- Approval Management owns approval facts.
- Run Orchestration owns Run authority and a product
  `RunAuthorityGeneration`. AR's observable `executionEpoch` is technical
  evidence and never substitutes for that authority.
- The still-unaccepted integration boundary owns installation lifecycle,
  credential references, and installation security revision only after its
  context boundary is accepted.
- The feature-owned execution process gathers current owner decisions through
  narrow ports and owns dispatch admission. The outbound adapter performs only
  capability-specific technical checks, credential resolution, the remote call,
  and outcome mapping. It does not decide business authorization, context
  readiness, risk, or compensation.
- AR separately owns technical tool, sandbox, filesystem, and process
  enforcement for runtime-executed operations.

Owner-specific revisions and epochs remain separate. There is no central
`SafetyEpochLedger`, `JITGuardService`, global saga, or policy god-service.
Technical reuse is limited to outbox, inbox, claim lease and fence algorithms,
canonical fingerprints, safe error envelopes, and conformance harnesses.

No network call occurs inside a database transaction. The feature transaction
commits intent, durable execution state, and dispatch work. A dispatcher claims
that work and the outbound adapter performs the final checks immediately before
credential resolution and target invocation.

A short-lived permit or dispatch authorization bundle is not an exactly-once
lock. It is bound to exact intent fingerprint, actor and `onBehalfOf`, resource,
purpose, audience, scope, authorization and approval evidence, and expiry. A
remote signed representation would be a capability credential and therefore
requires key custody, rotation, revocation, replay, logging, and disclosure rules.
The exact in-process versus signed remote representation remains open. It contains
no raw credential and is never exposed to the model.

## Target-aware safety evidence

One mixed `SideEffectSafetyProfile` would blur owners. Every external operation
instead composes three independently owned inputs:

```text
OperationTechnicalCapabilities, owned by the adapter:
idempotency: none | request-key | natural-resource-key
conditional mutation: none | etag | revision | compare-and-set
outcome lookup: none | request-key | operation-ref | conclusive-absence
cancellation: none | best-effort | confirmed
execution: synchronous | asynchronous
idempotency retention
request duration and correlation support

BusinessEffectProfile, owned by the semantic feature:
atomicity: atomic | enumerable-partial
reversibility: reversible | compensatable | irreversible
business duplicate and partial-effect consequences

AutomationDecision, owned by Policy and Risk:
allowed level, approval and audit requirements
retry, reconcile, downgrade, and manual-resolution constraints
```

Automation and retry behavior derive from all three:

- CAS plus idempotency plus outcome lookup may permit automatic recovery.
- An idempotency key is reused only with the same semantic fingerprint.
- A lookup-first target is reconciled before any retry.
- After a request may have crossed the network, absence must be conclusive before
  a new invocation.
- An irreversible operation without idempotency or outcome lookup cannot be
  fully automated.
- A target that lacks technical guarantees forces an explicit lower automation
  level or manual resolution.

No architecture can promise exactly-once external effects when the target lacks
atomic preconditions, stable idempotency, or conclusive outcome lookup.

## Candidate execution semantics

The following is common vocabulary and conformance behavior, not a shared domain
aggregate:

```text
READY -> CLAIMED -> PREPARED -> DISPATCHING
DISPATCHING -> REMOTE_ACCEPTED
            -> CONFIRMED_SUCCEEDED
            -> CONFIRMED_REJECTED
            -> OUTCOME_UNKNOWN

OUTCOME_UNKNOWN -> RECONCILING
                -> RECONCILED_SUCCEEDED
                -> RECONCILED_REJECTED
                -> PARTIAL_EFFECT
                -> MANUAL_RESOLUTION_REQUIRED
```

`DISPATCHING` means that the request might have crossed the external boundary. A
crash from this point never blindly returns work to `READY`. Cancellation is an
orthogonal lifecycle with before-dispatch, requested, confirmed, unknown, and
too-late outcomes rather than an implicit return to a previous state.

The last-mile check validates, as applicable:

```text
intent and expected domain revision
Run authority and RunAuthorityGeneration
authorization and delegation revision
approval validity
installation security revision
context readiness for the action
permit fingerprint, audience, and expiry
dispatch fence
target precondition and safety profile
```

The final preflight blocks a revocation already visible before dispatch
admission. It cannot by itself prevent a revocation committed between that check
and the external network send. A strong revoke-before-effect guarantee requires a
target-enforced conditional mutation, target authorization, idempotent
linearization point, or another protocol that binds the effect to current
authority. Without one, the race is classified as a possible effect and enters
reconciliation, cancellation, compensation, or manual resolution. It never
blindly retries or claims the effect did not occur.

## Scale and failure hypothesis

Hosted mutations use one home-region writer per tenant or stable authority
partition. A region epoch fences orchestrator state but cannot fence an external
target by itself. Failover must prove the old writer quiescent or wait through a
bounded permit, request, and clock-skew window, then reconcile all uncertain work
before related dispatch resumes. Active-active external mutation is prohibited
unless the target enforces a compatible fence or linearization protocol.

Safety work has reserved capacity independent of ordinary data and context lanes.
Stale or unknown authorization, missing audit commit for a high-risk action,
database unavailability, disk full, secret unavailability, or a safety-feed gap
fails closed.

Safe errors record stage, stable code, whether a remote effect is impossible,
possible, partial, or confirmed, and whether recovery is forbidden, same-key,
reconcile-first, or manual. Raw payloads, credentials, permits, and protected
content do not enter events, logs, or telemetry.

## Decisions still open

1. Exact feature-local `ActionExecution` aggregate and dispatch record boundaries.
2. Permit or authorization-bundle representation for embedded, sidecar, and
   remote workers.
3. Initial technical-capability, business-effect, and automation-decision
   schemas.
4. Multi-region authority partitioning and failover coordination.
5. Audit-before-dispatch policy by risk class.
6. Operator reconciliation and manual-resolution contracts.
7. Which initial reversible integration proves the vertical slice.

### Deferred dangerous-action approval research

Dangerous actions will require product approval. The detailed approver model
and mechanism remain unresolved and are deferred for later research under this
decision. Task assignment or claim records responsibility for work; it does
not grant product authorization, approve a dangerous action, satisfy an AR
technical permission request, or establish Work completion. This requirement
does not introduce human approval for every assignment or every action.

ADR-0028 preserves a selected human or machine authority and separate product
approval and technical runtime permission state. The later research must resolve:

1. **Approver eligibility and current authority:** who may approve an action in
   the relevant organization and Project, which role or delegation permits that
   decision, and when current authority must be checked. Team membership,
   coordination, assignment, and participation alone do not select an approver.
2. **Action and argument binding:** which exact action, target, arguments,
   actor and delegation, and relevant resource versions an approval covers;
   which changes require another decision.
3. **Change, revocation, and expiry:** how edits, replacement, authority removal,
   policy changes, cancellation, and deadlines affect pending or recorded
   approvals, including races with dispatch.
4. **Execution and enforcement boundary:** how the owning feature checks
   approval at dispatch admission, which technical checks the outbound capability
   performs, what AR independently enforces for runtime actions, and how stale,
   conflicting, or unknown outcomes are handled.
5. **Outcome delivery and continuation:** every outcome that settles or
   changes the request (approve, reject, request revision, expire, cancel,
   target gone) owes durable delivery to its owner. Revision is not necessarily
   terminal. A continuation is created only if the current requester and target
   remain eligible; a completed or reassigned target is settled without a new
   activation. A pending approval lapses when its target Work closes. Every
   transition, including revision and resubmission, checks expected state.
6. **Agent capability and credential requests:** an Agent may ask for a tool
   profile, credential binding or, once OD-034 allows it, a connection it lacks.
   The request is addressed to an eligible person, never approved by the
   requester, deduplicated per Work, requester and capability, and expires when
   the Work closes or is reassigned. The configured authority provider owns
   the grant. Each owner commits its local state and durable delivery obligation;
   idempotent handoff and reconciliation join grant evidence to a guarded
   continuation, with no cross-context transaction. Recheck the current request,
   assignment and grant before activation. Retain a decline for its request
   scope so retries do not repeatedly prompt; later changed requirements use an
   explicit new request. [OD-012](OD-012-identity-authorization-tenant-isolation.md)
   owns the grant semantics.

A comparable product, Paperclip, shows both failure modes: revision and
resubmission update an approval without checking its current state, a rejected
or revised request never wakes the requesting agent, and any agent can name
another agent as the requester. Its newer decision records and connection
requests fix this with signed effects, expiry on a stale target, a continuation
owed on every outcome and one keyed resume
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/1a42829/docs/competitors/paperclip-capability-audit-2026-12-03.md#implications-and-limits)).

[Approval Management](../domain/contexts/approval-management/README.md) retains
product approval lifecycle and evidence; [Policy and Risk](../domain/contexts/policy-risk/README.md)
retains risk and automation decisions. [OD-012](OD-012-identity-authorization-tenant-isolation.md)
owns detailed product authorization semantics, and
[OD-004](OD-004-runtime-capability-ports.md) owns exact runtime permission mappings.
This research scope accepts no new approval architecture, public contract, or
implementation admission.

The [IAM critical-decisions review](../research/iam-critical-decisions-review-2026-10-23.md#11-dangerous-actions-and-approval-minimum-contract-now)
adds a proposed minimum feature-owned enforcement seam and an unresolved
granularity question. A provider turn with unmediated effects cannot claim
exact-operation approval from a UI record alone. The selected dangerous feature
must distinguish a mediated operation from explicitly bounded whole-turn
authority. A final check or signed permit also does not close the external
check/send race. These are research and qualification inputs, not adoption of
a universal approval engine or a completed runtime permission contract.

## Agent-originated commands and request identity (2026-12-03)

The [public control contract](../architecture/public-control-contracts.md)
makes `requestId` the one caller-supplied idempotency identity and expects a
crash-safe caller to persist it before sending. Coordination tools map to the
same application commands
([extension points](../architecture/extension-points.md)). When the caller is
an agent, model output alone is not a trusted durable command receipt. After a
provider crash, resume or retry, a repeated call may carry a new provider call
ID. A trusted component must assign and durably retain operation identity before
dispatch, and the decision is how it reuses that identity on verified recovery.

This applies to internal product commands an agent issues, such as posting a
comment, requesting a Work transition or sending a message, and to external
intents an agent proposes under this decision. It is distinct from orchestrator
activities, which already carry a stable command ID (ADR-0063 and the extension
points).

A comparable product derives a comment key from the run, the target, the
content and attachments. A rerun inside the same run returns the saved comment,
but a retry runs as a new task with a new key and posts the comment again
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/b505eae/docs/competitors/multica-targeted-source-audit-2026-12-03.md#defects-and-risks)).

The decision must define:

- which trusted component assigns the request identity for an agent tool call:
  the runtime tool bridge, the coordination tool adapter, or both;
- the authenticated participant binding (Run, `RunParticipant`, runtime-binding
  generation, `ParticipantActivation`) and the durable operation record to
  which provider call identities map. A semantic fingerprint detects payload
  conflict under one operation identity; equal text does not establish replay;
- the deduplication scope: one provider turn, one runtime-binding generation
  (survives reattach and resume), or the participant lineage across successor
  activations;
- how a deliberately repeated identical action differs from a replay. Each
  command owner decides whether its command is naturally idempotent (a
  transition to a target state) or additive (a comment or message);
- what the agent sees when a call is deduplicated: the retained outcome marked
  as already applied, so it does not retry with different text to get past the
  check.

| Alternative | Confidence /10 | Complexity /10 | Reliability /10 | Production/integration TS LOC (P) | Test/fixture TS LOC (T) | Engineer-days |
|---|---|---|---|---|---|---|
| Trusted bridge persists an operation identity before dispatch and reuses it through an explicit recovery binding; command receipts return retained outcomes | 7 | 6 | 8 | 800–2,000 | 600–1,500 | 6–12 |
| Owner-specific naturally idempotent commands use a declared semantic key; additive commands retain distinct operation identities | 7 | 5 | 8 within those declared commands | 600–1,500 | 500–1,200 | 5–10 |
| Keep ambiguous additive actions pending for reconciliation or, when no recovery binding exists, an explicitly authorized new attempt evaluated as a different business effect; ADR-0079 forbids a new effect identity merely to bypass an unknown predecessor | 8 | 3 | 8 for preventing blind replay | 300–800 | 300–800 | 3–7 |

P and T are separate incremental estimates. Days assume one experienced
engineer, existing qualified dependencies and focused review; confidence in
these estimates is low before a bounded spike. UI, deployment and unlisted
adapter/platform work remain excluded. These estimates authorize no work.

These planning judgments cover request identity derivation, fingerprint rules
and the already-applied outcome across the tool bridge and the coordination
adapter. P excludes feature receipts and UI; T separately estimates scoped
tests. These are not measured reliability. Fingerprint-only deduplication across a generation or lineage can
suppress legitimate repeats; provider-call-only keys can duplicate re-issued
calls. Neither is a general solution for additive commands. ADR-0063 makes a
successor activation a new product attempt that sees prior effects in its
orientation. Without an authoritative recovery binding, the bridge cannot infer
intent from equal text: retain uncertainty and reconcile rather than invent a
replay key or blindly resend.

Acceptance scenarios:

1. The agent posts a comment, the provider crashes before acknowledging the
   result, and recovery reuses the durable operation: one comment and the
   retained outcome. A new call without that recovery binding remains ambiguous
   until reconciled; equal text alone does not authorize a resend or suppression.
2. The agent intentionally posts two identical status comments an hour apart in
   the same generation as distinct admitted operations: both comments exist;
   a content fingerprint cannot silently suppress the second.
3. A product retry creates a successor `ParticipantActivation` that repeats the
   predecessor's comment: the outcome follows the selected scope, and the
   successor's orientation shows the predecessor's comment.
4. A tool call requests a Work transition already applied by the same
   generation: the retained outcome returns; a conflicting fingerprint under
   the same identity is a typed conflict.
5. A model-supplied `requestId` in tool arguments is ignored; only the trusted
   derivation is used.

## Options

1. Feature-owned intent and execution with capability-owned last-mile
   enforcement. This is the leading option.
2. One central action-execution service. This risks duplicating feature
   invariants and becoming a god-component.
3. Adapter retries without durable intent and reconciliation. This is not viable
   for crash recovery or ambiguous outcomes.

## Acceptance criteria

- every external mutation has one semantic owner and one capability-specific
  enforcement point;
- the feature-owned execution process, not the adapter, owns business dispatch
  admission and gathers owner decisions through narrow ports;
- no owner-specific domain revision or epoch is transferred to a central safety
  aggregate;
- crash injection covers every durable and network boundary;
- target simulators cover idempotency, CAS, lookup, partial effect, lost
  acknowledgement, delayed success, cancellation, and credential revocation;
- duplicate, stale worker, lease expiry, revoke race, and region failover cannot
  create an unclassified blind retry;
- failover never treats an orchestrator region epoch as proof that the old writer
  or external target is fenced;
- automation is explicitly downgraded when the target cannot support the promised
  safety;
- reconciliation and manual recovery are authorized, durable, observable
  operations rather than database edits.
- a rejected, revised, expired or target-invalidated approval produces one
  durable settlement and at most one eligible continuation; a closed target is
  never reactivated. Concurrent approval and revision preserve one valid
  state-checked transition;
- an Agent's request for a missing capability, granted after the Work was
  reassigned, widens no one's authority and resumes nothing.

## Replies to the source system (2026-12-04)

Candidate refinement for admitted connectors, which remain deferred under
OD-034 and ADR-0074: retain source correlation and one feature-owned logical
reply intent for an outcome. An Agent may propose or request the reply through
the owned capability; the existing semantic owner authorizes and records it.
A universal reply service or new cross-context aggregate is unnecessary.

The target's qualified idempotency, conditional update and outcome lookup
determine actual delivery guarantees. If acknowledgement is lost, reconcile
the same intent or retain an unknown/manual disposition; an idempotency key
alone cannot promise one visible remote comment. Credential custody remains
with existing owners. A required agent-non-readable credential guarantee needs
its own qualified profile; this does not mandate a proxy or installation
credential for every supported connector.

For connector intake, bind dedupe identity to the authenticated source and
transport. Prefer provider-authenticated delivery identity where available;
otherwise declare the qualified alternative and replay/retention envelope.
An unsigned header alone is not trusted identity. Do not invent a universal
retention duration or a signed-ID capability that a provider does not supply.

The OpenHands audit raises delivery and intake-boundary questions from source,
without executing duplicate effects or replay
([H-4 source audit](https://github.com/agent-teams-ai/engineering-research/blob/c9db68c774ed54763c0aea1d5933996ee4ffee65/docs/competitors/openhands-capability-audit-2026-12-03.md#openhands-h-4)).

## Source-control effects bound to a principal (2026-12-04)

For a source-control capability, retain the authorized principal, resource and
operation scope, and current credential binding/generation at the existing
effect owner. A missing or stale grant refuses the operation; no adapter may
silently borrow another person's or an ambient deployment token.

Authorized installation, service or machine principals remain valid. A shared
credential is neither sufficient authorization nor inherently forbidden: its
qualified scope and current delegated authority determine the permitted use.
Reads retain their access/disclosure policy, while mutations use the
target-aware effect and uncertainty rules above. This selects no new connector
context while OD-034 remains deferred.

The OpenHands audit distinguishes shared-server secret scope from automation
organization/service-account checks; those profiles cannot be conflated
([H-6 source audit](https://github.com/agent-teams-ai/engineering-research/blob/c9db68c774ed54763c0aea1d5933996ee4ffee65/docs/competitors/openhands-capability-audit-2026-12-03.md#openhands-h-6)).

## Recorded rejections stay terminal (2026-12-04)

Record the approval requirement and policy basis when an action request is
created. A recorded rejection or expiry is terminal for that exact action
identity; later policy evaluation cannot convert it into a dispatch. Current
authorization and policy may still tighten a pending request. A new attempt
needs a new request identity and its own current checks; it does not reuse a
rejected answer as approval.

Scenario: a person rejects a production deploy. Before the turn continues, a
target label changes and re-evaluation says no approval is needed. The same
request stays refused. The pinned LangGraph middleware documents a conditional
profile where a re-evaluated predicate instead skips the recorded answer
([L-1 source audit](https://github.com/agent-teams-ai/engineering-research/blob/28f927f6936f8112c2ac36039fa140b84f6045c7/docs/competitors/langgraph-capability-audit-2026-12-04.md#langgraph-l-1)).

## Approvals that carry modified input (2026-12-04)

If the product lets a reviewer approve with changed input, that is a distinct
decision kind, allowed only when the request's policy permits editing. The
approved tool, target and authorized effect scope stay fixed; a different
intent needs a new request. Validate the arguments against the selected tool
schema and request scope before recording the decision. Retain requested and
executed input plus the decider as structured facts, subject to their disclosure
policy. An unsupported edit is refused rather than approximated. Provider
permission mapping remains with [proposed runtime ADR-0102](https://github.com/agent-teams-ai/agent-runtime/blob/bb17ed693c88440f4891b3eacf6edbc922633b5f/docs/decisions/0102-provider-permission-option-mapping.md).

The pinned LangGraph audit contrasts permissive batched edits with a stricter
per-call mode. This is a qualification scenario for the selected profile, not a
requirement to support editing or to copy either middleware design
([L-2 source audit](https://github.com/agent-teams-ai/engineering-research/blob/28f927f6936f8112c2ac36039fa140b84f6045c7/docs/competitors/langgraph-capability-audit-2026-12-04.md#langgraph-l-2)).

## Input changed after approval (2026-12-04)

An approval covers the exact canonical input it was shown. If a hook, repair or
normalization step, provider callback or template re-evaluation changes that
input after the decision, the changed action needs a new request identity and
its own current checks. It never runs under the earlier decision. A representation
change that preserves the approved canonical input and its bound scope does not
itself require another approval. Reviewer edits remain governed by the previous
section.

Scenario: a person approves a deploy to `staging`. A later normalization step
rewrites the canonical target to `production`. The rewritten action is held as
a new request, not dispatched under the recorded approval. The pinned Microsoft
Agent Framework Python function loop issues a replacement approval in this case
([M-1 source audit](https://github.com/agent-teams-ai/engineering-research/blob/3ce85845dc95505870d3150f328dcf170c06116e/docs/competitors/microsoft-agent-framework-capability-audit-2026-12-04.md#maf-m-1)).

## Deferred implicit allowances (2026-12-04)

When a batch is held for one gated action, record its non-gated siblings per
action. Before dispatch, re-check each against current policy. Policy may only
tighten: an action that now needs approval becomes a recorded refusal or a new
request; it does not run on the earlier implicit allowance. This mirrors the
terminal-rejection rule above for the allow side.

The pinned Microsoft Agent Framework .NET path re-checks recorded mixed-batch
approval-mode allowances; Python retains them but still applies its current
function and security middleware ([M-3 source audit](https://github.com/agent-teams-ai/engineering-research/blob/3ce85845dc95505870d3150f328dcf170c06116e/docs/competitors/microsoft-agent-framework-capability-audit-2026-12-04.md#maf-m-3)).

## Code execution does not pool authority (2026-12-04)

Only for a profile that offers a code-execution tool with host-tool callbacks.
Each nested call passes the same grant, source-trust and approval checks as a
direct call. The execution budget counts host-tool time. Approving a program
names its effective nested tool set and does not cover tools added later.
OD-052 keeps egress and containment; proposed runtime ADR-0098 would keep host
resource limits.

The pinned Microsoft Agent Framework CodeAct proposal grants one approval to
the whole execution, and its sandbox budget, network allow-list and labels do
not reach nested host-tool calls ([M-6 source audit](https://github.com/agent-teams-ai/engineering-research/blob/c6abd691f5eacd1b04ef5b95cea662c48cfda2e7/docs/competitors/microsoft-agent-framework-capability-audit-2026-12-04.md#maf-m-6)).

## An approval decision is an explicit choice (2026-12-04)

Research item 5 names the outcome kinds; this states how a reply becomes one.
Only an explicit, enumerated choice by an eligible decider, bound to the
request, records an approval decision. An approval decision is not an authority
grant (ADR-0028). An empty reply, a timeout, a default option or text that does
not match exactly records no approval: the request stays pending under its expiry,
records a non-granting outcome, or asks for an explicit choice. A model or
parser may suggest how to read free text, but the decider confirms the
suggested choice before it counts; the text is kept as the decider's comment.

Scenario: an approval reaches a person through the OD-026 push channel. The
reply is empty, or reads "approve once the legal line is removed". Neither
records an approval, and the unchanged action does not dispatch. Proposed
runtime ADR-0102 would refuse authority from a provider option's position or
label; this is the product-side mirror for a person's reply.

The pinned CrewAI generic review maps an empty reply to its default or first
option and has a model choose an option for free text; CrewAI's own tool
approval instead accepts only the exact token and defaults to reject
([CR-1 source audit](https://github.com/agent-teams-ai/engineering-research/blob/392a45bcf090b198688a569bfd18f8a69c0e0dff/docs/competitors/crewai-capability-audit-2026-12-04.md#crewai-cr-1)).

## Policy fixes the approver set (2026-12-04)

Refines research item 1. The eligible approver set comes from the request's policy and
the approvers' current grants. Run data, an event payload, a template or Agent
output may select among eligible approvers or narrow the set; it never adds
one. An address or handle that appears in content is not an identity, and
control of a mailbox or chat account is not eligibility. When a required
approver cannot be resolved, the request is held or refused with a visible
reason; the remaining recipients cannot settle it. Each request kind states
whether the requester may approve it and how many decisions settle it. OD-049
unattended approvals use the same rule.

Scenarios: a trigger payload names `manager_email` as the approver; that
address is not added to the set. The configured approver's access is revoked
while the request is pending; the request is held, and the requester alone
cannot approve it.

The pinned Dify human-input node accepts any valid address from run variables
as a recipient and skips unresolvable recipients with a warning
([DF-1 source audit](https://github.com/agent-teams-ai/engineering-research/blob/5ba73e1910f8fa63a18587634a8a9b00457656af/docs/competitors/dify-capability-audit-2026-12-04.md#dify-df-1)).

## A decision lends no authority (2026-12-05)

Refines research item 2. Approving, declining or resuming a held action records
who decided; it does not change who acts. The continued action and later steps
of the same Work run with the requester's or Agent's bound actor and delegation
under current checks. None of the decider's grants, identity or request context
reaches the execution.

Scenario: an Agent acting under user U's delegation requests a repository write
that needs approval, and an administrator with wider grants approves it. The
write runs under U's delegation and is refused if it exceeds it. Later steps
gain nothing from the administrator, and the decision record names the
administrator as the decider.

The pinned Mastra resume fills the continued run's request context from the
resumer first, and from the starter only for keys the resumer did not send
([MS-1 source audit](https://github.com/agent-teams-ai/engineering-research/blob/18fd76e9774dabb0f4adf90afb2316d10d8f5fe3/docs/competitors/mastra-capability-audit-2026-12-05.md#mastra-ms-1)).

## A reply never supplies the action's outcome (2026-12-05)

A reply to a pending approval records only an enumerated decision. The
outcome of an approved action comes only from the component that executed it.
If a profile declares a caller-executed tool kind, its result is accepted only
from the bound executor and is labelled caller-supplied in the Agent's context
and the audit record. Runtime ADR-0091 keeps reply validation.

Scenario: an Agent requests a gated deploy, and the reply carries a "success"
result instead of a decision. The reply is refused, the request stays pending,
and nothing reaches the Agent as the deploy's outcome.

The pinned Letta approval response may carry a tool result for any pending
call, including an approval-gated server tool; the result is persisted and the
tool never runs ([LT-5 source audit](https://github.com/agent-teams-ai/engineering-research/blob/f54ad6de3e77cf6b507af53e3b54cbd13f82a385/docs/competitors/letta-capability-audit-2026-12-05.md#letta-lt-5)).

## A cut-off call reaches the Agent as unknown (2026-12-05)

The request-identity section above defines what the Agent sees for a
deduplicated call. When a mediated call times out, is cancelled or loses its
acknowledgement inside a turn that continues, the Agent receives a typed
"outcome unknown, being reconciled" result with no retry advice. A repeated call
maps to the existing operation only through a verified recovery binding to its
durable identity; equal payload in the same generation is insufficient. Without
that binding, an ambiguous call stays pending for reconciliation. Distinct
admitted additive operations remain distinct. A call refused before dispatch is
reported as not performed and may be issued again. Runtime ADR-0006 and ADR-0092
keep the runtime side.

Scenario: a mediated comment call times out after dispatch. Recovery reuses its
durable operation through the verified binding, and no second comment is
dispatched.

The pinned Letta reports a cancelled remote-sandbox call to the model as a
transient failure to retry, and a local timeout as an ordinary error
([LT-6 source audit](https://github.com/agent-teams-ai/engineering-research/blob/f54ad6de3e77cf6b507af53e3b54cbd13f82a385/docs/competitors/letta-capability-audit-2026-12-05.md#letta-lt-6)). This route corrects LT-6's initial equality-based wording
under the request-identity distinction above.

## Resolution

Open. The first accepted ADR must be based on one complete reversible adapter
slice and a failure-injection matrix, not only a generic state diagram.
