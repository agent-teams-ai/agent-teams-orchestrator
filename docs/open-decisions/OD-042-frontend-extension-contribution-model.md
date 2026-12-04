---
id: OD-042
type: open-decision
status: open
owner: architecture
summary: Decide the framework-neutral Frontend extension contribution, isolation, lifecycle, and capability model.
related:
  - ADR-0074
  - ADR-0095
  - architecture.extensions
  - OD-041
---

# OD-042: Frontend Extension Contribution Model

## Decision required

How should future Web and Desktop clients expose extension points without
coupling the shared foundation to a UI framework, Electron, application state,
or a global plugin manager?

## Candidate direction under review

Use framework-neutral contribution contracts owned by the consuming Frontend
features. Candidate contribution categories include:

- commands and command handlers;
- menus, toolbars, and contextual actions;
- views, panels, and navigation locations;
- settings schemas and settings editors;
- activity and execution-observation renderers;
- artifact previews and editors.

Names such as `ViewContributionPort` and `CommandContributionPort` are
provisional. The final ports must be narrow, feature-owned, versioned, and
validated by the host. An extension cannot resolve arbitrary application
services, deep-import UI internals, mutate global client state, or bypass command
authorization.

```mermaid
flowchart LR
    Extension["Frontend extension"] --> Contract["Feature-owned contribution contract"]
    Contract --> Host["Web / Desktop host"]
    Host --> Commands["Authorized application commands"]
    Host --> UI["Host-owned layout, theme, a11y, and lifecycle"]
    Environment["Browser / Electron capability profile"] --> Host
```

The Web and Desktop clients should share logical contribution contracts while
negotiating different environment capabilities. Electron-only filesystem,
process, or local-host access stays behind adapters with separate permissions and
is never implied by installing a UI contribution.

Candidate rendering tiers to evaluate are host-rendered declarative UI,
sandboxed web content for richer interfaces, and trusted in-process components
for first-party modules. The final decision must define accessibility,
internationalization, theming, routing, persistence, crash isolation, resource
budgets, and safe fallback behavior for every tier.

The eligible live-update journey is already required by
[OD-043](OD-043-extension-lifecycle-catalog-and-hot-update.md#required-product-lifecycle-target-2026-11-27).
The [Frontend research candidate](https://github.com/agent-teams-ai/agent-teams-frontend/blob/main/docs/research/frontend-plan.md)
owns its renderer feasibility. This decision selects contribution contracts,
rendering/execution profiles and their proof. The bounded LMU Configure
reference remains a TEST scope; it does not approve a Frontend SPI or
arbitrary-code execution.

## Questions that remain open

- which frontend framework and module-loading mechanism will be used;
- which contribution categories belong in the first public SPI;
- whether rich third-party UI runs in an iframe, Worker-backed sandbox, separate
  process, or another isolation boundary;
- which eligible contribution and update profiles support installation or update
  while useful application work continues, and how generation drain,
  cancellation/remount, state migration, rollback and retained resources are
  proven for each profile; unsupported or incompatible profiles may require
  explicit restart or refusal;
- how layout ownership and contribution conflicts are resolved without relying
  on registration order;
- how signed artifacts, permissions, publisher trust, revocation, and offline
  operation appear in the user experience;
- which contracts can be shared by Web and Desktop and which require explicitly
  different capability profiles.

## Required proof before acceptance

- two independent frontend extensions exercise every proposed public
  contribution point;
- a conformance suite proves lifecycle, cleanup, crash isolation, capability
  denial, version mismatch, and deterministic conflict handling;
- extension UI cannot access secrets, Node/Electron APIs, tenant data, or host
  state without a narrow granted capability;
- an extension update can be rolled back without corrupting layout, settings, or
  product state; canonical data and outstanding commands retain their owners,
  declared continuity is qualified for the selected profile, and one independent
  Host recovery route remains usable;
- accessibility, keyboard navigation, localization, theming, and responsive
  behavior are host-enforced rather than optional conventions.

## Activation scope and integrity of UI extensions (2026-12-04)

Scenario: a shared deployment activates an extension for an audience, then its
bundle changes without a reviewed activation. Clarify the authorized activating
principal, intended audience and admitted artifact identity through OD-012,
ADR-0095 and OD-043. Activation for other users needs the corresponding
governance grant, not a new human prompt for each permitted load.

The selected client/loader profile must bind executed bytes to that admitted
artifact and reject mismatch before execution. A qualified trusted delivery or
loader boundary may provide the check; this does not mandate a second
client-side artifact registry or duplicate signature machinery. Keep the
existing rendering and capability tiers available.

OpenHands' shared Canvas activation is source evidence for an audience/integrity
question within a trusted-operator model, not an executed tenant-boundary bypass
([H-5 source audit](https://github.com/agent-teams-ai/engineering-research/blob/c9db68c774ed54763c0aea1d5933996ee4ffee65/docs/competitors/openhands-capability-audit-2026-12-03.md#openhands-h-5)).

## Resolution

Open. This is a proposal for later critique, not an approved Frontend
architecture or permission to publish a public SPI.
