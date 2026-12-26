---
id: ADR-0124
type: adr
status: accepted
owner: architecture/composition
summary: Refresh the reviewed CMS document pin while retaining pending production adoption and accepted artifact selection.
approved_by: product-owner
accepted_at: 2026-12-26
related:
  - ADR-0123
  - architecture.composition
  - architecture.repository-tooling
---

# ADR-0124: Refresh pending Consumer Module Standard selection

## Context

The owner approved O1 in the organization cleanup plan on 26 December 2026:
deliver the independent root admission correction in
[PR #184](https://github.com/agent-teams-ai/agent-teams-orchestrator/pull/184),
review and refresh its CMS pin, and preserve accepted decision bytes.
[ADR-0123](0123-current-shared-artifacts-and-replaceable-persistence.md)
retains its original artifact selection and historical standard identity.

The prior complete document at `9ead0ae89e8907486f75cf55c8da532fbb235db3`
contains 88,337 bytes, SHA-256
`c54d74ee921f892c0982c7551402e4dcc9b17b5ec10e0d8e5ea191b8756df7e3`.
The current document is byte-identical to the intermediate reviewed revision
`053f0577e363ffce7dfd0375d5aefe8824ab6ec5`. The Consumer Module Standard
section itself is unchanged across all three revisions; its SHA-256 is
`ec739208c3ef8770b200164c367b40057c42d5ea6a87d3910b958e6c6f508a34`.
The only complete-document delta adds an aggregate 262,144 provider-reference
ceiling for distinct preparation diagnostic snapshots outside the CMS section.
It does not change module authoring or admit another execution profile.

## Decision

Replace only ADR-0123's active CMS content selection with
[Get Modular commit a51f18de](https://github.com/agent-teams-ai/get-modular/blob/a51f18dee264170b9e427aa85b4cacf5472b900f/docs/architecture/common-assembly.md#consumer-module-standard):
Git blob `8a0c128400f90a65dd7385b9e6153042414bb418`, 88,894 bytes, SHA-256
`10ab5f59997da8163b24fdab534d73782ef3bfe0af6365f110f99ad1b8a2de4c`.
This is a scoped successor to that selection, not supersession of the rest of
ADR-0123. Preserve every existing accepted ADR body and the exact
Core/Assembly 0.8.0 TEST cohort. No package or lockfile changes follow.

The [pending profile](../../architecture/consumer-module-standard.json) names
this decision and stays `selected-not-activated`. Its existing mandatory tests
bind the new pin to the retained bytes, reject old pins, observe the root and
all materialized production manifests, and reject unadmitted runtime mechanisms.
Keep source imports under the installed Foundation source policy and semantic
ownership under FMS. The standard's shared guidance remains unchanged because
this correction changes only the consumer's observation scope.

[Retained review](../../architecture/cms-evidence/2026-12-26/review.json),
[previous complete document](../../architecture/cms-evidence/2026-12-26/previous.txt),
[selected complete document](../../architecture/cms-evidence/2026-12-26/selected.txt)
and [exact delta](../../architecture/cms-evidence/2026-12-26/document.diff)
are non-authoritative evidence; Get Modular remains the standard owner.

## Consequences

- Pin drift and root runtime declarations fail existing mandatory quality tests.
  Development-only qualification remains available. The same 35 required test
  identities and existing CI jobs remain in force.
- The preparation ceiling is reviewed guidance for the still-pending profile;
  this delivery does not upgrade installed libraries or claim that their
  execution implements that later ceiling.
- The existing Foundation public exports provide no reusable dependency-name
  classifier. A possible 40–90 line Foundation helper would own manifest-field
  and alias mechanics, with consumer checks depending on it; package selection,
  paths and admission policy would remain here. No common policy is proved by
  this local pending-admission fix, so retain the narrow existing classifier
  rather than introduce a shared library coupling independent policies. The
  dependency-catalog validator already rejects aliases inside catalogs.
- Native `@get-modular/effect` was considered: this static file check acquires
  no application resources and needs no typed construction failure, Layer or
  lifetime owner. Keep it ordinary async tooling. The deferred native-query
  experiment retains its separate Effect requirement.
- Roll back through a scoped revert PR; do not alter historical snapshots,
  accepted ADRs or preserved experiment branches.

## Rejected alternatives

- Leave the content pin stale after reviewing upstream: loses the current
  complete-document identity and conflicts with O1's accepted migration scope.
- Rewrite ADR-0123: destroys the exact selection that historical evidence uses.
- Activate production composition or import the combined experimental Host:
  exceeds O1 and its unchanged admission status.
