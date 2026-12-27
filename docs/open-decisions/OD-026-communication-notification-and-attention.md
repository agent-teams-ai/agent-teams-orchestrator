---
id: OD-026
type: open-decision
status: open
owner: architecture/domain
summary: Define boundaries among conversations, notifications, alerts, subscriptions, attention, and runtime delivery.
related:
  - ADR-0068
  - architecture.context-map
  - architecture.runtime-boundary
  - domain.contexts.agent-communication
  - domain.contexts.work-coordination
  - OD-004
  - OD-006
  - OD-027
  - OD-028
  - OD-032
  - OD-033
  - OD-034
  - research.human-notification-agent-attention-boundary-critique-2026-07-30
  - research.pre-implementation-gate-critique-2026-07-30
  - research.asynchronous-question-mechanism-2026-11-22
---

# OD-026: Communication, Notification, and Attention

## Decision required

ADR-0068 fixed separate Human Notification Management and Agent Attention bounded
contexts. Define the remaining tactical ownership and behavior for:

- human-to-agent and agent-to-agent conversations;
- task comments and other source-owned collaboration facts;
- recipient-specific notifications and subscriptions;
- rare user-facing alerts, acknowledgement, suppression, and escalation;
- product delivery timing, wake, safe-point, and interruption intent;
- technical runtime-input application and reconciliation.

The strategic split is no longer open. The contexts share technical platform
primitives but no domain model, database transaction, repository, status enum,
subscription aggregate, or delivery pipeline. The complete evidence, tactical
candidates, failure matrix, and deferred scope are in the
[boundary critique](../research/human-notification-agent-attention-boundary-critique-2026-07-30.md).

## Already fixed constraints

- Human Notification Management and Agent Attention are separate bounded contexts
  under one conceptual subdomain, as accepted by ADR-0068.
- Product Conversation belongs to the Orchestrator. AR owns technical runtime input,
  provider output, transcript, compaction, and input-application mechanisms.
- A task comment remains owned by Work Coordination and never creates a
  Conversation message implicitly.
- A notification references its source fact and cannot become a second owner of the
  source content or lifecycle.
- An ordinary agent-to-user message is a Conversation command.
- A critical alert cannot be expressed as `PostMessage(critical = true)`. Alert
  authority, evidence, fingerprinting, cooldown, acknowledgement, and escalation
  require an explicit policy.
- Attention severity and runtime interruption are independent decisions.
- Durable product delivery remains in Orchestrator state. AR may keep technical
  dispatch state but cannot become the product mailbox.
- Transport acknowledgement, runtime acceptance, presentation, read, processing,
  and domain acknowledgement are different facts.
- Approvals, permissions, workflow signals, and telemetry do not become chat
  messages or notification kinds merely to reuse a queue.
- A connector webhook, broker record, and external protocol event are observations,
  not trusted prompt content. They pass through signature, tenancy, ACL, dedupe,
  schema, and semantic-owner boundaries before they can affect attention or context.
- Conversation ordering is a domain sequence. Broker sequence, source timestamp,
  and delivery-attempt order are transport evidence only.

## Candidate source-to-agent model

```text
External source
  -> future integration owner selected by OD-034 verifies and reconciles source input
  -> semantic owner admits the change and publishes one source-owned fact
       -> Human Notification ACL -> local notification command
       -> Agent Attention ACL -> local attention command -> orientation intent
       -> Agent Context ACL -> invalidation or refresh command
  -> Run Orchestration alone decides wake, checkpoint, or interruption
  -> Runtime ACL -> AR technical context application
```

The producer does not know which consumers exist and does not publish
downstream-specific candidates. Each consumer independently maps the same
producer-owned fact through its anti-corruption layer and durable inbox.
Suppressing, snoozing, or digesting a human notification cannot suppress agent
orientation or leave an already disclosed context contribution falsely marked as
fresh. Context invalidation does not by itself authorize waking or interrupting
an agent.

The following subscriptions have separate owners and must not collapse into one
generic subscription table:

- a connector subscription selects upstream Jira, Notion, Discord, A2A, or other
  events and belongs to the future integration owner selected by OD-034;
- a human notification subscription or preference expresses presentation,
  mute, snooze, digest, acknowledgement, and escalation policy and belongs to
  Human Notification Management;
- an agent attention subscription expresses agent, purpose, source, novelty,
  budget, coalescing, and expiry policy and belongs to Agent Attention;
- a context binding authorizes a source to contribute to a team, agent, purpose,
  or Run and belongs to Agent Context.

Jira, Notion, Discord, A2A, and similar systems are adapters. Their raw schemas do
not become internal domain events, notification kinds, or Agent Context models.

## Candidate delivery policy

Human notification intent and agent attention intent must not share one public
or domain type. The earlier generic candidate is split:

```text
HumanNotificationIntent
  humanRecipientSelector
  presentationProfile
  deliverBy?
  expiresAt?
  acknowledgementRequirement?
  aggregationPolicy?

AgentAttentionIntent
  agentRef
  purposeRef
  semanticSubjectRef
  orientationProfile
  deliverBy?
  expiresAt?
  sourceRevision
  policySnapshotRef
```

Agent Attention may normalize its intent into:

```text
importance and urgency
not-before, deliver-by, and expiry
disruption budget
offline policy: retain | wake-existing | start-if-authorized
application boundary: next-checkpoint | after-operation | safe-point
required evidence
ordering lane
```

Human presentation preferences never modify these dimensions. The names and exact
profiles remain unresolved. `Critical` does not automatically grant process-start
or interruption authority. `When idle`
cannot be inferred from silence, prompt text, or UI status; it requires a current
runtime observation and matching execution generation. Interruption is a
cooperative request to reach a supported safe point, not an alias for process kill.

## Candidate delivery evidence

A single `message.status` cannot represent end-to-end delivery. Candidate models
are an immutable Message revision, one recipient-specific Delivery, one or more
Delivery Attempts, and append-only typed evidence. This is an audit and
reconciliation ledger, not mandatory event sourcing of Conversation state.

```text
message.committed
dispatch.committed
mailbox.committed
runtime.accepted
context.applied
turn.observed
agent.acknowledged
agent.acted
agent.replied
human.presented
human.read
```

`transport.publication-accepted` is operational delivery evidence only. A broker
acknowledgement cannot advance product delivery state because it proves neither
mailbox commit nor runtime application.

`turn.observed` and `context.applied` never claim that a model understood the
content. `AgentAcknowledged`, a causally linked domain action, and a reply are
separate evidence. For group messages, evidence is per logical recipient and UI
shows an aggregate projection rather than one shared `delivered` flag.

Candidate delivery outcomes additionally include `acceptance-unknown`,
`application-unknown`, `blocked-by-policy`, `expired`, `superseded`, and
`failed-terminal`. Unknown application cannot trigger blind prompt replay; it
requires runtime reconciliation or controlled recovery.

Edits append an immutable message revision. Before context application, delivery
may advance to the desired revision. After application, a material correction is
a successor contribution with explicit supersession. Revocation prevents future
application but cannot erase data already disclosed to a provider.

## Open research: asynchronous questions and continuation

Product-owner direction recorded on 2026-11-21: prefer asynchronous questions
that preserve useful independent progress. An answer may come from a person,
another agent, or an external service. This refines the existing incoming feedback,
communication, attention, and context model. Exact policy, schemas, and
implementation remain open; this section accepts no new production behavior.

The [dated source study](https://github.com/agent-teams-ai/engineering-research/blob/818cfb9b06728ff7365a5f5e82e98963a16a0913/docs/studies/asynchronous-questions-and-independent-progress-2026-11-21.md)
preserves external evidence, its limits, and critical review. It does not
qualify provider support or select the remaining product policies.

The [mechanism proposal of 2026-11-22](../research/asynchronous-question-mechanism-2026-11-22.md)
develops a durable registration followed by separate answer admission, compares
bounded owner state with a separate same-owner aggregate, and identifies the
deadline, fallback and provider choices for a later ADR. Its first-slice preference
is deliberately limited; the broader Work/Run prerequisites are not all admitted
or implemented today. This OD remains open and the product owner has not accepted
the proposed mechanism.

Two distinctions constrain that discussion. Closing a question, including by
refusal, does not necessarily satisfy its dependency. A product registration
receipt cannot substitute for a native provider tool's actual answer or permission.
Likewise, a durable product request may outlive the Runtime interaction that first
presented it; stale callbacks require reconciliation or a qualified new input path.

Candidate behavior for the next design discussion:

- When an answer is optional, allow a configurable waiting interval and a fallback
  within existing authority. Recheck current applicability and make the chosen
  assumption visible. Silence cannot create approval or expand permissions.
  Explicit refusal is not silence.
- When an answer is required, keep the dependent action waiting and continue
  eligible independent work in the current goal, permissions, budget, and resource
  ownership. Urgency, answer necessity, and the scope of waiting are separate.
- Minimize the scope of waiting. If no eligible work remains, preserve durable
  waiting without token polling, invented tasks, or false completion. A wider
  pause needs an explanation; its frequency depends on the task's dependencies.
- Admit responses through the relevant semantic owner. A person, agent, and
  service may provide different kinds of facts or decisions with different
  authority. Delivery, valid response, decision, context application, and resumed
  execution remain distinct facts.
- Resolve races among reply, deadline, cancellation, and changed requirements
  through one owner-local transition for the request revision. Duplicates and late
  answers need explicit outcomes; they cannot silently replay external effects.
  An accepted answer or fallback still passes current dispatch authority, fencing,
  and outcome reconciliation under OD-032.

Do not assign all question semantics to Communication. Task dependencies belong
with Work Coordination; approvals remain with Approval Management and applicable
authority. Attention, Human Notification, Agent Context, and Run retain their
existing roles. Runtime maps provider capabilities and applies technical input.
A provider that suspends its session cannot promise continued execution of that
session merely because the UI accepts a later reply.

Waiting also does not release exclusive Agent occupancy or prove a process has
stopped. Other work must respect the
[Run ownership contract](../domain/contexts/run-orchestration/README.md).
Business waiting, Agent occupancy, and physical capacity remain separate.

Questions deliberately left open:

1. Who classifies an answer as optional or required, and who can override that
   classification within existing authority?
2. How do organization, user, workflow, and request preferences compose? Which
   limits remain fixed, and what balance may the user configure?
3. Is fallback selected in advance or chosen later within authorized bounds?
   What evidence makes the choice acceptable?
4. When does the waiting interval start? How do delivery failure, trusted receipt,
   delayed processing, reminders, and a deadline race affect it?
5. How much dependency granularity is useful in current Work? What establishes
   that another action is independent of the unanswered decision?
6. When should a required unanswered request be retained, reassigned, escalated,
   cancelled, or used to end the affected work?
7. How are late or conflicting answers, changed requirements, revoked authority,
   and worker replacement handled without rewriting completed effects?
8. How does the UI show what waits, what continues, and what happens without a
   reply? How are open questions, duplicate delivery, and reminders bounded?

The next design review should examine an optional unanswered clarification, a
required decision with independent work continuing, an answer/deadline race, a
late or duplicate answer, and durable waiting with no eligible work. These are
research scenarios, not additional release gates.

Keep the design within existing owners and consumer-owned ports. Reuse technical
correlation and delivery for a concrete repeated need, including known use across
projects through the organization's library-first route. Current evidence does
not justify a generic question service, new dependency engine, or second scheduler.
Related choices remain with [OD-027](OD-027-configurable-work-lifecycle.md),
[OD-032](OD-032-last-mile-side-effect-safety.md), and
[OD-033](OD-033-ooda-convergence-and-context-activation.md).

## Remaining decisions

- exact Human Notification aggregates, preference precedence, presentation
  channels, acknowledgement, escalation, and retention;
- exact Agent Attention aggregates, orientation profiles, coalescing, budgets,
  expiry, feedback-loop prevention, and reconciliation;
- the producer facts and consumer ACL mappings in the first vertical slice;
- the capability and evidence contract between Agent Attention, Agent Context, and
  Run Orchestration;
- exact downgrade and recovery behavior for unsupported safe-point or wake
  capabilities.
- whether a teammate's result reaches a running turn through an explicitly
  authorized command bound to the current operation, at a supported safe
  point, or only after the turn. Preserve the actual author, source class and
  causation through the qualified runtime mapping; a product rule cannot
  impersonate the owner or create authority. Select bounded ordering with
  existing attention priority, expiry and coalescing, including human input;
- the payload classification of each human notification channel (mobile push,
  email, chat), and how any actionable decision returns through an authenticated,
  authorized product command boundary. Channel delivery or a click alone does
  not supply any human-presence proof required by the selected OD-012 policy.

A pinned source audit describes T3 Code steering delegated-task results only
when the provider can do so without cancelling pending tools, queueing them
otherwise, and ordering automatic deliveries with human input by request time.
That ordering is one candidate, not the selected product policy. Its push
payloads use fixed headlines and titles without an approve action
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/b815a14/docs/competitors/t3code-capability-audit-2026-12-03.md#orchestrator)).

## Acceptance criteria

- Event-storming covers task comments, direct messages, group messages, ordinary
  agent-to-user messages, user alerts, approvals, offline agents, runtime
  replacement, source edits, access revocation, and external mentions.
- The model prevents notification-to-model feedback loops and alert spam.
- Duplicate, stale, reordered, expired, edited, retracted, reassigned, and
  authorization-changed source facts have deterministic outcomes.
- `interrupt`, `next-safe-point`, `after-operation`, and `when-idle` have exact
  capability negotiation, fencing, downgrade, cancellation, and recovery behavior.
- The product can expose separate Messages and Notifications views without a second
  source of truth.
- Notion-like invalidation signals, Discord-like resumable streams, Jira-like
  source changes, and A2A push callbacks pass conformance scenarios without raw
  external content entering a prompt.
- OODA is demonstrated as collaboration among existing owners: Integration and
  source contexts observe, Attention and Agent Context orient, Run and the agent
  decide, AR and tools act, and typed outcomes begin the next observation cycle.
- Shared infrastructure reuse is limited to technical outbox, idempotency,
  connection, serialization, and transport primitives.
- A reviewer Agent finishes during an implementer's turn: authorized delivery
  follows the selected supported point and ordering policy, retains original
  authorship and source restrictions, and cannot silently become a human steer.
- An approval request reaches a person through a third-party push channel:
  payload classification and current recipient access are enforced. Any reply
  uses the normal current-target authorization boundary; human presence is
  proved where the selected OD-012 policy requires it, not by notification
  delivery alone.

## Several Agents in one conversation (2026-12-04)

Compare the [bounded discussion example](../research/shared-research-integration-plan.md#agent-effectiveness-and-discussion)
when assessing mentions, passes and duplicate messages.

A Conversation may contain several Agents and people under OD-048. Scenario:
peer replies repeatedly create attention without advancing the Work. Refine
the existing Communication, Attention and Run policies rather than selecting
a new conversation scheduler. Open choices include:

- how mentions, replies and the orchestrator ADR-0101 coordinator select eligible recipients;
- whether an optional response ends with a recorded pass or no-reply outcome;
- which existing message, Work and Run references provide the needed causation,
  and whether a distinct root identity is justified for a selected capability;
- the bounded work scope, admission and restart behavior under existing
  Attention/Usage/Run owners. Any reservation is owner-local or uses existing
  inter-owner protocols; no global registry or cross-owner atomic budget is
  implied. Runtime capacity and physical custody remain separate;
- how sibling output retains authorship, source restrictions and causation.
  A digest label alone neither enforces those restrictions nor creates a command.

Qualify duplicate delivery, restart and exhausted or unknown budgets without
false completion or unbounded replay. A rate limit alone does not prove a
total-work bound, while repeated replies alone do not prove an infinite loop.
A pinned source audit describes OpenClaw's per-root room turn slots, bounded
sibling digests and pass outcome, with in-memory budgets and a separate
per-pair bot rate limit
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/e99c406/docs/competitors/openclaw-capability-audit-2026-12-03.md#orchestrator)).

## Outbound completion callbacks (2026-12-04)

If completion callbacks are selected, qualify them through the existing
notification/effect owner and ADR-0055 egress boundary:

- publish a minimal typed outcome projection with recipient-authorized fields.
  Exclude raw credentials, forwarded authorization headers and unrelated Run
  configuration; identity fields need a declared disclosure purpose;
- retain a stable logical delivery identity and use the selected authenticated
  delivery profile. A signed-webhook profile keeps rotatable signing material
  behind `SecretRef`; this does not require a second custom signing service;
- use the owner's durable outbox and bounded delivery policy. Target support
  determines deduplication and reconciliation; lost acknowledgement can leave
  an `unknown` outcome, not a proven failure or permission to duplicate an effect;
- resolve the destination under current owner authorization and egress policy
  before each attempt. Request-supplied data alone cannot authorize an arbitrary
  destination; no new global destination registry is selected here.

The pinned Agent Server source audit describes in-process, unsigned delivery
of a Run record that can include identity/configuration and forwarded headers.
That motivates payload and delivery qualification; it is not evidence that
all deployment profiles expose the same data or guarantees
([L-4 source audit](https://github.com/agent-teams-ai/engineering-research/blob/28f927f6936f8112c2ac36039fa140b84f6045c7/docs/competitors/langgraph-capability-audit-2026-12-04.md#langgraph-l-4)).

## A participant acts with their own grants (2026-12-05)

When a person who did not start a Conversation addresses an Agent in it, the
turn runs with that author's current grants. The starter's personal delegated
connections, memory and earlier private disclosures stay out of the turn unless
a shared-conversation policy the starter authorized permits them. A refusal is
visible, and the recorded acting principal is the author. OD-012 keeps grant and
delegation semantics; this section states only which principal a Conversation
turn binds.

Scenario: member A starts a Conversation and the Agent uses A's personal
connection. Member B then asks the Agent in the same Conversation to use that
connection or recall A's private context. The request is refused under B's own
grants, and the refusal names B.

The pinned Mastra channel integration binds a thread's memory to the person who
started the thread rather than to the author of the current message
([MS-2 source audit](https://github.com/agent-teams-ai/engineering-research/blob/18fd76e9774dabb0f4adf90afb2316d10d8f5fe3/docs/competitors/mastra-capability-audit-2026-12-05.md#mastra-ms-2)).

## A message from another Agent binds a principal (2026-12-05)

The section above settles a person addressing an Agent. When an Agent acting
for principal U sends a message that starts a turn of an Agent bound to
principal V, decide whether the turn runs under V's binding alone, under an
intersection with U's current grants, or is held or refused when U and V
differ. The record keeps requester and acting principal distinct. OD-012 keeps
grant semantics and OD-052 keeps the message's source class.

Scenario: Agent A acts for U, who cannot write repository R, and asks Agent B,
bound to V who can, to push a patch. The push follows the selected rule, and no
effect exceeds it.

The pinned Letta agent-to-agent tools call the API with whatever key the tool
environment holds, so the receiving turn acts as that key's owner
([LT-7 source audit](https://github.com/agent-teams-ai/engineering-research/blob/f54ad6de3e77cf6b507af53e3b54cbd13f82a385/docs/competitors/letta-capability-audit-2026-12-05.md#letta-lt-7)).

## Recipients resolve under the sender's scope (2026-12-05)

For a message to several recipients, the recipient set is resolved within the
sender's Team or Project scope and current grants, never from labels that the
recipients' owners can assign. The resolved set is recorded with the message;
a later label change affects only later messages.

Scenario: an Agent in Project Q labels itself `reviewer`. A message to all
reviewers from Project P does not reach it.

The pinned Letta broadcast tool selects recipients by agent tags across the
whole organization, ignoring projects
([LT-8 source audit](https://github.com/agent-teams-ai/engineering-research/blob/f54ad6de3e77cf6b507af53e3b54cbd13f82a385/docs/competitors/letta-capability-audit-2026-12-05.md#letta-lt-8)).

## Open research: adaptive delivery and coordination (2026-12-09)

The [harness review](../research/shared-research-integration-plan.md#native-harness-calibration-review-2026-12-09) identifies two separate questions.

First, an important authorized correction during an active turn may arrive
too late if every message is serialized until the next turn. ADR-0091 in
Runtime deliberately defines sequential input handoff and independent
interaction replies; the current interactive SPI does not declare steering.
That is a scoped contract limit, not proof all providers lack steering or
that sequential handoff is defective. Compare native steering where qualified,
safe-point delivery, and durable next-turn delivery with explicit user-visible
state. Preserve sender and principal provenance, scope, stable input identity,
current receiver authority, generation fencing and tool/result attribution.
Do not equate a provider acknowledgement with model consumption or cancel
in-flight effects merely to deliver a note. Risk 7/10 for interactive use,
medium confidence about impact until measured.

Further provider review: distinguish Codex turn-bound steering, ACP versioned
insertion/queue semantics and provider-native continuation. A new prompt may
be a new operation rather than a steer; never substitute one after an
ambiguous result. Record delivery/consumption uncertainty, stop and pending
approval independently. Include late delivery after user stop and a
correction arriving during a long-running tool. See the ten-pass review.

The [interactive coding session study](https://arxiv.org/abs/2606.29957)
motivates measuring useful corrections and unnecessary human interventions,
not merely final task success or message count. It does not qualify
mid-turn support. See the [matched comparison note](../research/shared-research-integration-plan.md#matched-comparisons-and-interactive-work)
for proposed paired scenarios with changed requirements, a stop and an
authorized continuation. Preserve all existing scope and delivery evidence.

Second, optional peer coordination, shared project artifacts and native
technical children should not automatically become canonical Work, Run or
Team records. Compare ordinary peer messages, agent-selected delegation and
user-defined structured teams; preserve explicit product effects and the
current authorization and occupancy decisions. General scratch tools can be
useful without giving an agent unrestricted access to canonical product SQL.
Check overlap with existing Workspace and Memory owners first. Risk 6/10,
low-to-medium confidence: no observed mandatory delegation or over-narrow
production tool set. These questions add no new delivery API, role or gate.

## Resolution

Open for tactical decisions. ADR-0068 resolves the strategic context split.
