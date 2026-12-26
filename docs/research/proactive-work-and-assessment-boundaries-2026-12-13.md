---
id: research.proactive-work-and-assessment-boundaries-2026-12-13
type: research
status: active
owner: architecture
summary: Dated evidence and open options for proactive Work continuation and requirements assessment integration.
related:
  - ADR-0072
  - ADR-0116
  - ADR-0119
  - OD-027
  - OD-033
  - OD-049
---

# Proactive Work and Assessment Boundaries 2026-12-13

## Scope and provenance

This is a source review dated 2026-12-13, prompted by Ashpreet Bedi's
[The Proactive Agent Platform](https://www.agno.com/blog/the-proactive-agent-platform)
and the owner's direction to relate proactive work to Hassan's existing
requirements-assessment research. It compares product boundaries and open
mechanisms; it does not accept a continuation strategy or qualify a provider.

The Orchestrator baseline is
[`c54a4d40bd6c8b471e30620e5ae3aac34425d5e1`](https://github.com/agent-teams-ai/agent-teams-orchestrator/tree/c54a4d40bd6c8b471e30620e5ae3aac34425d5e1).
External implementation evidence is pinned below. Vendor documentation is a
dated observation, not an independent production audit. No live model,
Orchestrator integration or end-to-end autonomous-task experiment was run for
this review. Provider qualification results below belong to their named
research records and are not new results from this change.

## Current research checkpoint (2026-12-13)

The full follow-through is maintained in the shared
[Engineering Research study](https://github.com/agent-teams-ai/engineering-research/blob/a5da08be737605faf32cca42e837f7956dc2df66/docs/studies/always-on-agents-open-questions-2026-12-05.md#proactive-execution-research-follow-through--2026-12-13).
The [provenance record](https://github.com/agent-teams-ai/engineering-research/blob/a5da08be737605faf32cca42e837f7956dc2df66/evidence/imports/proactive-work-2026-12-13/provenance.json) preserves the initial report and the seven
dated follow-ups, including negative controls and their original limitations.
The source commit is under [research PR #85](https://github.com/agent-teams-ai/engineering-research/pull/85).
The [current comparison](https://github.com/agent-teams-ai/engineering-research/blob/a5da08be737605faf32cca42e837f7956dc2df66/evidence/imports/proactive-work-2026-12-13/06-native-outcomes-and-custody.md) adds Claude Managed Agents outcomes,
workflow and session lifecycle, budgets and schedules, plus Inngest and
OpenAI background execution. The product decisions remain here; do not
duplicate the full shared corpus in this repository.

**Most consequential refinements to compare before implementation:**

| Observation | Product question and owning decision |
| --- | --- |
| Native Goals and Outcomes can continue across turns; some providers already evaluate artifacts | Compare native execution with external continuation and targeted independent assessment before adding either (OD-004, OD-027, OD-033). |
| Native outcome, workflow end, foreground idle, artifact availability and product completion differ | Keep proof applicability and required effect settlement under ADR-0072/OD-027 and custody under OD-013/Run. |
| A limit checked between requests may allow in-flight overrun | Distinguish proven reservation/exposure from a threshold and actual usage through existing usage and consumption owners (OD-024, OD-033). |
| Replay can reproduce a historically correct but stale read | Revalidate the relevant owner facts for new admission, without changing historical evidence (OD-032, OD-033). |
| Provider deployment pause, existing execution and revocation differ | Bind occurrence and current admission independently; select catch-up and disable policy in OD-049. |
| Native helpers are not necessarily persistent product participants | Reuse qualified native delegation for scoped assistance; keep actual Work assignment, occupancy and completion under existing owners (ADR-0101, OD-006, OD-027). |

For a finite task, compare native execution, a qualified native multi-turn
objective and Run-owned explicit continuation as separate execution profiles.
Do not activate two independent continuation owners for the same eligible
execution. This is a comparison requirement, not a new public enum, default,
scheduler or automatic fallback. The exact transition, authority, provider
support and recovery contracts remain open. The optional ordinary coordinator
is a staffing choice, not an alternative durability mechanism.

Keep authentic Work requirements, a cognitive working plan, any authorized
plan revision under OD-055, the Run policy snapshot and the CompletionPlanRevision
distinct. Native or independent assessment needs exact applicable evidence;
no provider verdict, elapsed iteration count or approved implementation plan
is itself Work completion. Compare genuine independent evidence rather than
an arbitrary number of reviewers.

The shared research includes a disposable SQLite control with two competing
reservations: 30/30 intentionally racy read-then-write trials over-admitted;
0/30 serialized check-and-reserve trials did. Late settlement after premature
release and actual consumption above a reservation also exceeded the synthetic
cap. These results are neither product PostgreSQL qualification nor a
provider billing guarantee. Reuse existing consumption ownership and qualify
actual target behavior before advertising a strict bound.

The next research compares one qualified execution profile, one authentic
prospective task and an independent outcome oracle. The Task Verification
TV-P5 limits and Runtime pause remain unchanged. No new production feature,
automatic completion policy, memory store or standing-responsibility
aggregate is accepted by this checkpoint.

## Documentation follow-through (2026-12-26)

The 13 December observations and pinned evidence above remain historical.
Use the [shared study on current main](https://github.com/agent-teams-ai/engineering-research/blob/main/docs/studies/always-on-agents-open-questions-2026-12-05.md)
and [its owning follow-through PR #85](https://github.com/agent-teams-ai/engineering-research/pull/85)
for later maintenance and delivery status. The immutable `a5da08be` links
above identify the actual reviewed corpus; later publication does not change
those claim bindings or establish product admission.

The current [foundation-only continuation](../architecture/composition-and-dependency-injection.md#foundation-only-continuation--14-december-2026)
permits architecture and research work while business implementation remains
closed. This documentation follow-through does not resume frozen PR #174,
Runtime development, or any proposed proactive-execution implementation.

## Findings and design options

### Product objective and existing owners

The desired experience is that admitted work remains accounted for after a
model turn ends: the system can explain the remaining obligation and either
continue eligible work or preserve a concrete reason to wait. A pending CI
result does not mean the user must issue the task again. Continuous model
execution, frequent polling and a permanently occupied agent are not measures
of that experience.

Three questions need separate answers: how to assess the result against the
requirements, how the owning Work policy applies evidence, and how further
execution becomes eligible. A fourth question is how an ongoing responsibility
originates or relates to work. The current owner split already supports this
separation:

| Concern | Existing authority or boundary | Consequence for this research |
|---|---|---|
| Work criteria, lifecycle and terminal transition | [Work Coordination](../domain/contexts/work-coordination/README.md), [ADR-0072](../decisions/0072-atomic-work-completion-evaluation.md) | A provider report cannot close Work or redefine the completion plan. |
| Completion gates for an immutable candidate | Work Coordination's typed plan and, when asynchronous, `CompletionEvaluation` | Evaluation applies accepted facts; it is not the semantic investigation algorithm. |
| Run continuation and activation | [Run Orchestration](../domain/contexts/run-orchestration/README.md), [OD-033](../open-decisions/OD-033-ooda-convergence-and-context-activation.md) | A next-step proposal enters owned commands and current eligibility checks. |
| Relevance and required orientation | Agent Attention and [Agent Context](../domain/contexts/agent-context/README.md) | Context readiness or interesting new information does not grant execution authority. |
| Provider execution, custody and recovery | [Runtime boundary](../architecture/runtime-boundary.md) | Product policy does not mirror sessions, leases or technical permission stores. |
| Timers, delivery and replay | Owned processes with the [selected Temporal adapter](../decisions/0116-native-temporal-for-fully-local-durable-workflows.md) | Comparing decision strategies does not reopen the workflow-engine selection. |
| New work from an admitted trigger | [OD-049](../open-decisions/OD-049-trigger-originated-work.md) | Occurrence semantics remain open; a wake of existing work need not create new Work. |

This table summarizes linked authority; it neither creates features nor changes
their accepted boundaries. In particular, the optional ordinary coordinator in
[ADR-0101](../decisions/0101-run-specific-rosters-coordination-and-exclusive-agent-occupancy.md)
does not need a privileged new coordinator service.

### Requirements assessment and Hassan's research

The concrete candidate is Hassan's native `ocr requirements` work in
[OpenCodeReview PR #15](https://github.com/agent-teams-ai/open-code-review/pull/15).
At review time it is open and unmerged at
`f504f018ab842dc919ae3091650d4a924dc6f84c`. Its experimental contract is
`ocr.requirements-spike/v2`; this is not a stable Orchestrator API.

The [native runner](https://github.com/agent-teams-ai/open-code-review/blob/f504f018ab842dc919ae3091650d4a924dc6f84c/internal/requirementstask/runner.go)
and [assessment semantics](https://github.com/agent-teams-ai/open-code-review/blob/f504f018ab842dc919ae3091650d4a924dc6f84c/internal/requirementstask/semantics.go)
separate investigation lifecycle from findings about individual requirements.
A `completed` investigation can report a `confirmed_violation`.
Other criterion outcomes include `supported_satisfaction`,
`insufficient_evidence`, `unassessed`, `ambiguous`, and
`optional_improvement`. These are provider assertions, not Work states or a
ready-made public enum for the consumer.

The [managed-fork boundary](https://github.com/agent-teams-ai/open-code-review/blob/c78d898bbf2f3e6cda340189d9f7724f7035cfc4/docs/managed-fork.md)
keeps the native engine and its result contract in OpenCodeReview. Task
Verification owns research fixtures, scoring and evaluation protocol. A product
consumer owns its integration. This review proposes reusing that seam, not
copying the verifier into Orchestrator or creating another evaluation engine.

The newer Task Verification branch was reviewed at
`00cf08effd95529369d4f0aeca0555abb99e8056`:

- [TV-P4](https://github.com/agent-teams-ai/task-verification/blob/00cf08effd95529369d4f0aeca0555abb99e8056/docs/experiments/tv-p4-operator-runner-receipts.md)
  qualifies an offline-fake runner and receipts under a trusted local
  Operator/process assumption. It binds supplied requirements, candidate and
  invocation evidence. It does not authenticate an arbitrary external owner or
  an approved plan; plan-bearing input is rejected.
- [TV-P5](https://github.com/agent-teams-ai/task-verification/blob/00cf08effd95529369d4f0aeca0555abb99e8056/docs/experiments/tv-p5-prospective-pilot-gate.md)
  has not selected or executed a genuine prospective live pilot. This limitation
  concerns the current integration prototype; earlier D4 research did include
  bounded real-model runs.
- [D4 closure](https://github.com/agent-teams-ai/task-verification/blob/00cf08effd95529369d4f0aeca0555abb99e8056/docs/experiments/d4-p33-closure-and-maintainer-handoff.md)
  records missed requirements and a false violation on a control. Autonomous
  discovery is paused and general transfer is unproven. Structural source
  binding cannot establish the semantic correctness of a model's conclusion.

These findings support an integration investigation, not automatic production
trust. The narrower supplied-requirements direction is a useful candidate;
it still needs its own prospective qualification.

### Assessment admission without a second completion owner

[OD-027](../open-decisions/OD-027-configurable-work-lifecycle.md#requirements-assessment-integration-2026-12-13)
owns the remaining questions about consuming assessments against the existing
immutable candidate. The architectural sequence is conceptual, not a new API:

1. The consuming application selects the applicable candidate and authentic
   requirements basis under its existing policy.
2. A replaceable provider investigates that basis and returns findings and
   evidence with its own process outcome.
3. The consumer admits or rejects the result through its narrow port and
   anti-corruption layer.
4. The pinned Work-owned completion plan applies admissible typed facts.
   Only Work Coordination can commit the terminal transition.
5. Any remaining obligation can inform a separate continuation proposal under
   existing Work and Run authority.

The physical invocation path is open. A library/API call, asynchronous request
or qualified agent execution could serve this boundary. An assessment is not
automatically a child Run; Work does not gain direct AR control. The eventual
design must place request custody, cancellation and unknown-outcome
reconciliation once, using the applicable existing process owner.

A provider verdict alone does not establish gate readiness. Conversely, a
future qualified typed assertion can be evidence for a selected semantic gate;
this review does not impose a human approval or another model review on every
assessment. Tests and semantic assessment answer different questions and may
both be required by a particular plan. Neither silently substitutes for the
other.

Do not promote an inferred requirement into an authentic owner instruction
merely because the assessor wrote it. Do not copy a provider-local candidate
digest into the Work identity. Do not keep rerunning the same candidate until
a favorable verdict appears. Exact criteria admission, coverage, conflict and
supersession policies remain in OD-027 rather than a parallel research schema.

### Comparison of external approaches

| Source observation | Useful input for our design | Limit or rejected inference |
|---|---|---|
| [Agno's article](https://www.agno.com/blog/the-proactive-agent-platform) describes recurring sources, routines and responsibility beyond one prompt. | Separate discovery of work from execution of already admitted work. | Product vocabulary and a platform narrative do not establish recovery or completion guarantees. |
| [Agno task documentation](https://docs.agno.com/features/products-projects-and-tasks) separates task state from individual runs; its [routines example](https://docs.agno.com/features/sources-and-routines) keeps human acceptance. | Make the promised outcome and follow-up explicit. | A successful run is not task acceptance; the task's Done state alone does not prove GitHub merge or a separately defined external outcome. The example does not prove autonomous end-to-end completion. |
| [Anthropic's harness study](https://www.anthropic.com/research/harness-design-long-running-apps) reports premature stopping and lenient self-evaluation; a separate evaluator helps, but remains fallible. It also simplifies intermediate scaffolding as models improve. | Compare assessment quality and the marginal value of orchestration steps. | Do not make a fixed planner/executor/reviewer count or a repeated review ritual an architectural invariant. |
| [LangGraph interrupts](https://docs.langchain.com/oss/javascript/langgraph/interrupts#when-approval-lives-outside-the-graph) distinguish resumption from an externally owned approval and re-observe the existing job. | A wake is a reason to consult the owner, not proof of permission or result. | Importing its graph or interrupt API would not answer our ownership question and is not proposed. |
| [Temporal durable execution](https://docs.temporal.io/durable-execution) preserves execution progress and distinguishes transient failures, permanent causes and negative results. | Keep recovery separate from deciding what the task still needs. | Retrying execution cannot repair a bad interpretation of the goal or prove that a business requirement was satisfied. |

The useful common thread is persistent responsibility for admitted work and
explicit feedback. None of these sources establishes a universal best
continuation policy. A Markdown task file, a periodic model prompt and an
always-running process are alternative implementation ingredients, not
necessary domain concepts. No vendor-specific term is added to our glossary.

### Open alternatives for choosing further action

These are policy alternatives within the existing owners, not three workflow
engines. They use the same facts, allowed operations, authorization and recovery
boundaries. They compare who proposes the next action after relevant feedback;
ordinary native steps within an admitted turn need not acquire another
orchestration loop.

| Alternative | Fit and main cost | Confidence /10 | Complexity /10 | Expected reliability /10 | P LOC | T LOC | Engineer-days |
|---|---|---|---|---|---|---|---|
| Bounded rules over owned facts | Predictable waits, retries and known successors; unfamiliar semantic situations need an explicit unresolved outcome. | 6 | 3 | 8 within covered cases | 600–1,400 | 500–1,200 | 5–12 |
| Bounded model proposal through owned commands | Flexible interpretation of remaining work; valid output shape does not prove a useful or correct proposal. | 4 | 5 | 6 | 900–2,000 | 800–1,800 | 8–18 |
| Selected profile combines rules and model proposals | Useful only when distinct observed cases justify both; adds selection and configuration costs. | 4 | 6 | 7 | 1,200–2,600 | 1,000–2,200 | 10–24 |

P estimates hand-maintained production/integration code for one bounded decision
profile over already qualified Work/Run ports. T separately estimates scoped
fixtures and tests. Days assume one experienced engineer and focused review.
Confidence in all ranges is low before a spike. They exclude assessment-engine
development, durable infrastructure, UI, new runtime adapters, generated/vendor
code and the broader readiness work. Scores are engineering judgments, not
measured quality or uptime. The combined option overlaps the first two; do not
sum their estimates. This documentation change adds zero production or test LOC.

The conditional research recommendation is to compare the first two on the same
tasks and evidence before deciding whether the third earns its extra machinery.
No rules-first cascade, mandatory model fallback or voting scheme is selected.
A proposal can identify a useful action, a wait condition, missing information
or retained uncertainty without inventing a new global lifecycle enum.

A new relevant negative fact can change eligibility: for example, a previously
unknown test failure identifies work to repair. A new assessment ID containing
the same result is not new information. Neither kind of fact grants execution
by itself. OD-033 retains the continuation, no-op, authority and causal-budget
questions; OD-027 retains assessment admissibility.

### Open representation of an ongoing responsibility

A task with completion criteria, continuation of admitted work, and an ongoing
responsibility are distinct product questions. This does not require all Work
to be finite or require a separate `Goal` aggregate. [OD-049](../open-decisions/OD-049-trigger-originated-work.md#ongoing-responsibility-and-existing-work-2026-12-13)
records the relationship and disable/correlation questions. Its document owner
does not decide the owner of a future responsibility model.

| Alternative | When credible / limitation | Confidence /10 | Complexity /10 | Expected reliability /10 | P LOC | T LOC | Engineer-days |
|---|---|---|---|---|---|---|---|
| Policy in an existing owner's scope | Fits a narrow standing rule; avoid hiding a separate lifecycle inside an expanding configuration object. | 6 | 3 | 8 for the bounded scope | 500–1,200 | 400–1,000 | 4–10 |
| Explicit domain object after evidence establishes its owner and invariants | Fits independently meaningful identity/lifecycle across tasks; the article's terminology alone does not justify it. | 3 | 7 | 7 | 1,600–3,600 | 1,000–2,400 | 12–28 |
| External originator uses ordinary Work commands | Fits an existing automation/product; its own availability and policy remain external, while admitted Work keeps internal ownership. | 5 | 4 | 7 for the integration scope | 400–1,000 | 350–900 | 4–9 |

These are separate, non-additive estimates for one responsibility profile and
its ordinary Work integration. P/T/days use the assumptions above and exclude
building an external automation product, calendar or connector platform. This
axis is independent of next-action selection; it is not a commitment to nine
combinations or to supporting every option.

Prefer investigating the smallest existing-owner policy for a narrow use case.
Consider an explicit object only if distinct lifecycle and invariants demand
it. An external originator may request work, but obligations retained under the
selected lifetime and authority policy must remain accounted for when external
prompts stop arriving. This does not override `CLIENT_BOUND` cancellation or
sponsor expiry, or change the `DURABLE` lifetime contract. The representation,
eventual owner and overlap policy are all unselected.

Events, scheduled checks and reconciliation after missed notifications are
delivery choices, not responsibility models. A fixed heartbeat interval or a
global polling agent is not selected. Existing
[Run lifetime](../decisions/0064-explicit-attached-and-durable-run-lifetime.md)
and deployment profiles still determine whether work may outlive a client;
durability does not provide compute while its qualified host is unavailable.

### Layering, modularity and replacement review

The practical application of SOLID, Clean Architecture, DRY and DDD is to keep
one owner for each invariant, rather than create a service for each noun:

- Separate reasons for change: assessment methodology, Work completion policy,
  continuation eligibility and provider execution can evolve independently.
  A universal manager combining them would obscure those boundaries.
- The consuming application declares a narrow port; provider schemas, prompts,
  CLI/process mechanics and transport mapping stay in adapters. Domain code
  does not depend on OCR, Temporal, provider SDKs or an LLM framework.
- Substitutable providers must expose unsupported, partial and technical outcomes
  honestly. A fallback cannot silently lower the completion guarantee or turn
  missing evidence into success.
- Reuse the existing candidate, typed gate catalog, receipts, budgets and
  process recovery. Share a primitive only after it has the same semantics;
  a generic assessment/goal/workflow package is not needed to reserve a name.
- Follow the [feature module profile](../architecture/feature-module-standard.md)
  and [composition boundary](../architecture/composition-and-dependency-injection.md).
  A port or feature does not by itself require a package, bounded context or
  deployed service. Get Modular assembles admitted capabilities; it does not
  decide task policy.
- A future replaceable assessor or decision profile must preserve the
  interpretation and applicable implementation basis of in-flight work.
  New code cannot silently reinterpret old evidence or mutate a pinned plan.
  Qualify the actual update/custody path under
  [OD-043](../open-decisions/OD-043-extension-lifecycle-catalog-and-hot-update.md);
  this review does not certify LMU support for a native process or introduce
  update infrastructure into the domain.

This records integration constraints to investigate at existing boundaries,
not a package graph, schema migration, universal public interface or new
privileged agent.

## Decision status and qualification

Accepted authority remains in the linked ADRs and context dossiers. The
[implementation readiness gates](../architecture/implementation-readiness-gates.md)
remain unchanged. In particular,
[ADR-0119](../decisions/0119-manual-after-turn-portable-continuation-design.md)
is a manual continuation design, not evidence of an implemented autonomous
continuation policy.

The open decisions are divided by their existing questions:

| Record | Clarification added | Still unselected |
|---|---|---|
| OD-027 | Assessment evidence and the pinned Work completion boundary | Provider admission, criterion mapping, coverage and conflicting/stale result policy |
| OD-033 | Feedback that can justify considering further action | Decision strategy, semantic no-op policy refinements and exact process placement |
| OD-049 | Ongoing responsibility, occurrence and existing-work relationship | Representation, future model owner, correlation, disable and overlap policy |

### Proposed comparison scenarios

These are future discriminating scenarios, not executed E2E results or new
universal gates. Reuse the existing failure and authorization contracts.

| Scenario | What the comparison must distinguish |
|---|---|
| Executor finishes and tests pass, but one authentic requirement is unsatisfied | Investigation completion, criterion findings and Work completion remain different; the next proposal addresses the real residual task. |
| Assessor returns partial, ambiguous or technically failed investigation | Missing evidence is neither satisfaction nor an automatic instruction to rewrite code; select a bounded outcome under the chosen policy. |
| Two assessments disagree, or an old result arrives after requirements/artifact change | Apply the declared admissibility/conflict policy; no last-response-wins or repeated sampling until acceptance. |
| Work awaits CI; a duplicate event and restart occur | Preserve the wait and external operation identity, re-observe the actual result, continue other eligible work and avoid duplicate effects. |
| A new concrete failure appears versus a repeated unchanged report | Relevant negative information may justify reconsideration; a fresh transport ID cannot create unlimited retries. |
| User correction, pause or stop races a prepared proposal and late result | Current owning state controls applicability; a report or wake cannot undo a stop or silently expand scope. |
| An ongoing responsibility finds work resembling already admitted Work, then is disabled | The selected correlation/overlap and disable semantics apply without losing accepted work or uncertain effects. |
| Provider/profile replacement happens during assessment | Retained evidence keeps its original interpretation; stale output cannot apply to a successor candidate or authority generation. |

Compare false completion, false rejection, useful further actions, abandoned
eligible work, duplicate effects, empty wakes, model calls, elapsed time and
cost. Measure recovery/control correctness separately from semantic quality.
The source corpus must include controls, changed requirements and real product
outcomes; passing synthetic receipts alone cannot establish task satisfaction.

### Critique disposition

Three independent source/architecture reviews informed this revision:

- Ownership review removed any implication that assessment must dispatch through
  Run or that an assessor can finalize Work. It also preserved the existing
  possibility of qualified automatic completion without mandatory human review.
- Operational review separated new information from permission to retry, retained
  unknown effects and stop precedence, and rejected repeated favorable sampling.
- Integration and product review kept the OCR and Task Verification prototypes'
  actual limits, separated responsibility representation from continuation
  strategy, and avoided new packages or accepted aggregates.

These are documentation review findings. They are not product-owner approval,
production qualification or proof that the proposed scenarios passed.

## Evidence and sources

Primary sources are linked at the claims they support. Reproduce the internal
source review using the pinned Orchestrator base, OCR PR #15 head and Task
Verification branch commit above; do not replace the newer TV-P4/TV-P5 status
with the older milestone text in a README or PR description.

The prior [harness research](agent-harness-mechanism-options-2026-11-02.md)
and [shared research integration](shared-research-integration-plan.md)
supply related decision history. This report adds the specific requirements
assessment connection and compares unselected continuation/responsibility
options; it does not supersede their owners.

## Limitations and remaining questions

- Which representative user task and explicit requirements basis should qualify
  the first assessment consumer? Code review evidence does not establish fitness
  for every non-code responsibility.
- Which existing candidate and criterion facts can OCR consume without a second
  definition of the task? What requires an adapter or a changed provider contract?
- Which findings may satisfy which selected gates, and what coverage/conflict
  policy avoids false completion without unnecessary universal review?
- What is the smallest useful continuation policy for the selected task family?
  No comparative experiment here establishes a winner.
- Does an ongoing responsibility need independent identity and invariants, and
  which existing owner can enforce them? Do not infer the answer from a schedule.
- Where does assessment execution custody belong for the chosen provider, and
  which update, cancellation and restore paths are actually qualified?

A later owner decision can accept a bounded contract and its qualification
plan. This report leaves those mechanisms open and authorizes no production
implementation, live provider calls or changes to Hassan's research branches.
