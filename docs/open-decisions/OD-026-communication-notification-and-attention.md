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
- whether a teammate's result reaches a running turn as a steer, at the next
  safe point, or only after the turn. Runtime ADR-0093 refuses steering from
  any principal other than the operation's owner, so a mid-turn delivery needs
  a product rule under which the Orchestrator re-issues it as the owner, and a
  fair order between automatic deliveries and the person's own queued input;
- the payload classification of each human notification channel (mobile push,
  email, chat), and whether any channel may carry an actionable decision.

A comparable client, T3 Code, steers delegated-task results into a running
parent turn only when the provider can steer without cancelling pending tools,
queues them otherwise, and orders automatic deliveries and human input by
request time so neither starves the other. Its push payloads carry only fixed
headlines and titles, and a notification offers no approve action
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
- A reviewer Agent finishes while the implementer is 40 minutes into a turn:
  the result is delivered at the selected point, never as the human owner's own
  steer without a recorded product rule, and never overtakes earlier human input.
- An approval request reaches a person through a third-party push channel: the
  payload stays within the channel's declared classification, and the decision
  is answered only inside an authenticated session, under the human-presence
  rule of OD-012.

## Several Agents in one conversation (2026-12-04)

A message can reach a Conversation that holds several Agents, or people and
Agents together under OD-048. Scenario: a person writes "@reviewer @writer
check this"; each answer names the other Agent and wakes it again, and the
exchange continues at any rate below an attention budget. The decision must
define:

- which Agents a message addresses: an explicit mention, a reply to an Agent's
  message, or the coordinator by default (ADR-0101);
- whether "no reply" is a valid, recorded outcome;
- a causal-root identity carried on every message, and a budget of Agent
  turns per root message across follow-ups and peer replies, reserved
  atomically and either surviving restart or ending with a visible notice;
- that sibling output reaches other Agents as attributed data, not as
  instructions.

Adding causation to an immutable message log later is expensive, because
committed history has none. A comparable gateway, OpenClaw, reserves turn slots
per root message before launch, shows sibling replies as a labelled, size-capped
digest, lets an agent pass, and stops when all pass; its budget lives in memory,
and its bot-to-bot guard bounds rate per pair rather than total work
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/e99c406/docs/competitors/openclaw-capability-audit-2026-12-03.md#orchestrator)).

## Resolution

Open for tactical decisions. ADR-0068 resolves the strategic context split.
