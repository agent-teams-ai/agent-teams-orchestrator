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
