---
id: OD-024
type: open-decision
status: open
owner: usage-capability
summary: Define detailed usage observation, metering, accounting, budget, quota, and persistence semantics.
related:
  - ADR-0045
  - ADR-0046
  - ADR-0049
  - ADR-0050
  - ADR-0080
  - ADR-0114
  - ADR-0122
  - architecture.context-map
  - architecture.persistence
  - architecture.extensions
  - OD-014
  - OD-025
---

# OD-024: Usage and Consumption Detailed Semantics

## Decision required

Within the ADR-0045 and ADR-0046 baseline, decide:

- identity and correction semantics for provider usage observations;
- meter definition, publication, aggregation, and event-time behavior;
- attribution evidence, disputes, rate tiers, FX, and period closing;
- budget, alert, soft-limit, hard-limit, reservation, and reconciliation rules;
- exact aggregate boundaries, commands, events, feeds, and retention policies;
- MikroORM codecs and projection strategies preserving local/server PostgreSQL
  semantic parity.

## Confirmed requirements

- Exact token/resource accounting, statistics, user-configured alerts, budgets,
  limits, and related settings are initial product capabilities.
- Authoritative counts, quantities, prices, and money never use JavaScript
  `number` or SQL binary floating-point representations.
- Provider observations are immutable and deduplicated by stable source identity.
  Corrections append new evidence and never overwrite the original observation.
- Meter and rate definitions are versioned. Re-rating or replay records which
  versions and rounding policy produced the result.
- Consumed quantity, pricing quantity, attributed quantity, and monetary cost are
  distinct concepts and cannot be added without compatible units and basis.
- OpenTelemetry platform observability and feature-owned usage adapters are
  separate roles. Sampled telemetry is not the sole accounting source of truth.
- Raw provider evidence has independent privacy, redaction, and retention policy.
- Source receipts are separate from high-volume fact partitions so stable source
  identity remains globally unique across retention windows.
- Rollups are versioned rebuildable projections with a source cursor, watermark,
  and projector version. They are not quota or accounting authority.
- Hosted fact tables are partition-ready. Partition activation and interval are
  selected by representative workload and retention evidence.
- Every mutating usage capability owns the ADR-0050 concurrency profile
  protecting its aggregate invariants in both PostgreSQL deployment profiles
  under ADR-0114.

## Accepted context split

ADR-0045 establishes:

1. `Usage Metering` owns immutable observations, deduplication, normalization,
   corrections, meter definitions, and exact metered quantities.
2. `Usage Accounting` owns attribution, rate-card interpretation, rated entries,
   cost reconciliation, and usage/cost projections.
3. `Consumption Governance` owns user budgets, alerts, soft limits, hard quotas,
   reservations, capture/release, expiry, and enforcement decisions.

Statistics are projections over published usage and accounting facts, not a fourth
write model. Notification transports deliver alert facts but do not own budget
state. Exact commands, events, and consistency traces remain open.

## Accepted exact-value baseline

- Whole counts and integer coefficients use BigInt-backed context-owned value
  objects and decimal-string wire formats.
- General quantities carry value, unit, scale, and semantic basis explicitly.
- Money carries an exact amount and currency; a unit price also carries its
  denominator quantity.
- `decimal.js@10.6.0` and the BigInt entry of `dinero.js@2.0.2` are hidden behind
  context-owned value objects.
- PostgreSQL maps exact quantities and money to `NUMERIC(P, 0)` coefficients plus
  explicit scale and maps bounded integers to `bigint`, preserving strings until
  domain mapping and casting exact JSON fields to text.
- ADR-0114 selects PostgreSQL for local and server authority. The earlier
  SQLite-specific mappings remain historical evidence in ADR-0049.
- Exact time uses BigInt-backed epoch microseconds in the domain,
  PostgreSQL `TIMESTAMPTZ(6)` text codecs, and fixed UTC RFC3339 wire
  strings. OD-025 owns only the internal calendar engine for Node 24.
- Every aggregate query has a declared overflow strategy.

## Required scenarios

- duplicate, reordered, cumulative, partial, final, and corrected provider usage;
- cached-input, reasoning-token, tool, image, audio, duration, and future metrics;
- one observation activating multiple versioned meters;
- attribution across team, agent, run, task, project, and organization scopes;
- rate changes, currency changes, tiered rates, rounding, and provider invoice
  reconciliation;
- late usage crossing a budget period or a meter/rate effective-time boundary;
- concurrent hard-limit reservations and provider outcomes that are uncertain;
- DST gaps and folds, negative epoch values, timezone-data changes, and exact
  budget-period boundaries;
- replay after parser, meter, attribution, or rate algorithm upgrades;
- overflow, malformed decimal input, and local/server PostgreSQL parity;
- telemetry sampling, outage, redaction, and high-cardinality protection.

## Hard-limit breach consequences (2026-12-03)

ADR-0045 fixes the reservation protocol and states that Run Orchestration
consumes governance decisions when admitting or continuing work. It does not
define what a breach does to work that is already admitted. This decision must
also define:

- the hold a breach produces: its scope (Agent, Team, Project or organization)
  and that it is a restriction source of its own, so that, as in ADR-0080, a
  budget release cannot clear a manual or Project restriction and the reverse;
- whether in-flight Runs are stopped, refused at their next continuation or
  turn, or allowed to finish within the policy's declared overshoot;
- who may override or raise the limit; an override is a recorded governance
  action by an eligible person, not an Agent capability;
- the resume obligation after an override: at most one keyed successor for an
  eligible stopped Run, only while its Work is still open and assigned and the
  stopped Run is still current. Cancellation alone does not prove effects did
  not occur; uncertain outcomes remain in reconciliation before any retry.
  Recheck current grants, all hold sources and runtime release evidence;
- how the hold, the stopped Runs and the resume appear to the user (OD-026).

A comparable product, Paperclip, implements this loop: a hard stop holds the
Agent or pauses the Project or company, cancels in-flight runs, opens an
override approval and, on "raise budget and resume", files one retry per
cancelled run keyed by that run and attributed to the approving person; budget,
manual and company holds are independent
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/1a42829/docs/competitors/paperclip-capability-audit-2026-12-03.md#implications-and-limits)).

## Open research: resource signals visible to agents (2026-12-09)

The [harness review](../research/shared-research-integration-plan.md#native-harness-calibration-review-2026-12-09) raises a distinct usability and performance question,
not a change to accounting authority or accepted limit enforcement.

The existing accounting, reservations, overshoot and hard-hold semantics are
necessary. The inspected interactive Runtime SPI has technical queue/byte/time
bounds and usage observations, but no explicit model-facing remaining-budget
contract. That does not prove a provider or higher-level prompt never supplies
such information. Investigate the actual selected composition before adding
any field or tool.

- Separate remaining context window, completion/output budget, monetary
  allowance, reserved capacity and elapsed/deadline time. None is interchangeable.
  Distinguish measured, estimated, stale and unknown values, especially delayed
  cumulative usage, caching, subscription quotas, child work and corrections.
- Compare native provider parameters, a scoped on-demand resource query, and
  compact event-driven guidance. Do not create another balance owner, a
  periodically injected countdown, a global clock service or a second effort
  setting when existing profile/native mechanisms suffice.
- Soft pacing guidance can cause premature handoff even without hard
  enforcement; an unknown or small estimate must not imply a stop, additional
  grant or permission to overspend. Never disclose another tenant's balances,
  secrets or commercial details to the model.
- Evaluate identical tasks with accurate signals, absent signals and
  deliberately stale/undersized signals, holding actual enforced limits
  constant. Measure completion, cost, unnecessary handoffs and recovery.
  Include budget reduction during execution and independent child accounting.

Further review: native [task budgets](https://platform.claude.com/docs/en/build-with-claude/task-budgets)
and [session budgets](https://platform.claude.com/docs/en/managed-agents/budgets)
have different scopes; avoid double-decrementing a provider's own countdown.
Inventory exact model/version and account route before adding an advisory
signal. A limit-induced handoff is not Work completion or proof of scheduled
continuation. Compare accurate, unknown and stale advice with the same
enforced limits; keep elapsed active time distinct from queued/wait time.
See the ten-pass review in the shared research plan for falsifiers.

Runtime's existing proposed
[ADR-0099](https://github.com/agent-teams-ai/agent-runtime/blob/7960ced3c4bd3d7d367ea42e311045c677c01ba4/docs/decisions/0099-published-provider-allowance-window-observation.md)
already defines an optional read-only provider-window observation, and
proposed ADR-0094 covers actionable provider failure. Neither is a real
reservation or accepted production contract. Compare shared-binding use,
stale window and missing reported values; a reset instant is not permission
to retry or proof of sufficient remaining allowance. Reuse the owning
proposal if selected rather than creating another read API or poller.

Risk if neglected: 7/10, medium confidence; source-level interface gap is
observed, user-visible harm and the appropriate mechanism are unmeasured.
Consumption Governance retains allowance authority; Run Orchestration owns
business deadline/continuation; Runtime owns technical bounds and native
provider materialization. No implementation or new gate is selected here.

## Acceptance criteria

- bounded contexts have distinct language, ownership, lifecycle, and consistency
  reasons rather than package symmetry;
- every authoritative quantity round-trips losslessly through domain, contracts,
  local/server PostgreSQL, JSON, and Protobuf;
- rounding occurs only at named business boundaries with a recorded policy;
- property-based tests cover arithmetic, scale conversion, allocation, and
  overflow;
- conformance suites cover provider semantics, corrections, rating, budgets,
  reservations, recovery, and persistence parity;
- MikroORM codec and representative workload spikes validate the accepted
  arithmetic baseline before production schema materialization.
- a Team hard-limit breach with three Runs mid-turn, followed by an owner
  raising the limit, yields one continuation per eligible reconciled Run, none
  for completed or uncertain Runs, and a manual hold still applies after the
  budget hold clears. Duplicate override delivery creates no second successor.

## Resolution

Open.
