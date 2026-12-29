---
id: package.contexts.agent-context
type: index
status: active
owner: agent-context
summary: Navigation for the admitted immutable sandbox manifest feature.
related:
  - domain.contexts.agent-context
---

# Agent Context Package

Owns the admitted [Agent Context](../../../docs/domain/contexts/agent-context/README.md)
sandbox implementation. Broader context compilation and memory remain outside
this slice.

## Features

- [Sandbox Manifest](src/features/sandbox-manifest/README.md)

## Private foundation qualification

The [installed Manifest candidate](../../../docs/architecture/composition-and-dependency-injection.md#private-installed-manifest-qualification)
qualifies the existing public feature through separately authored batch and
request TEST Hosts. Its private fixture owns its frozen dependency graph and
stays in the package's strict test coverage. Production adoption and the complete
foundation gates retain their separate required evidence.

## Manifest summary author candidate

The [OD-043 continuation](../../../docs/open-decisions/OD-043-extension-lifecycle-catalog-and-hot-update.md#manifest-summary-contract-continuation-2026-12-10)
implements the six-field semantics selected by ADR-0121. The candidate
[application receiver](src/features/sandbox-manifest/application/create-manifest-summary.ts)
uses the canonical manifest reader and requires an explicit per-invocation
authority adapter. It captures the original scope and cancellation signal,
checks current `context.read` before disclosure to the formatter and again
before returning the result, enforces exact input/output byte limits, and
keeps protected provider diagnostics out of errors.

The pure [author contract](src/features/sandbox-manifest/application/ports/manifest-summary.ts)
contains the reduced input and a finite asynchronous formatter. It imports no
product model, storage adapter, framework or Host. Two separately authored
implementations live in the [qualification packet](tests/qualification/manifest-summary-authors/harness/qualify.ts).
The maintained campaign builds a real contract archive, compiles each author
against that installed contract, deletes the producers, then strictly compiles
and executes a fresh consumer of the three archives. It records exact source,
archive and consumer-lock hashes and checks the authored results, absent/empty
role, UTF-8 refusal, original cancellation and closed exports.

Run the existing owning route:

```sh
pnpm --filter @agent-teams/agent-context run test:summary-contract
```

This candidate is unexposed: the package's existing public exports and product
transport are unchanged. The campaign explicitly reports
`productionAdmission: false`. Actual Target/current authority, action-bound
human confirmation and the selected durable Control Host join remain the
OD-043 owners' required work before exposure.
