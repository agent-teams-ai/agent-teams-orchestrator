---
id: OD-050
type: open-decision
status: open
owner: workspace-registry
summary: Define per-allocation local resources, trust of preparation and cleanup commands, and release without silent loss of agent work.
related:
  - ADR-0062
  - ADR-0101
  - ADR-0111
  - domain.contexts.workspace-registry
  - domain.contexts.policy-risk
  - OD-012
  - OD-032
---

# OD-050: Execution Directory Allocation Envelope and Release

## Decision required

ADR-0062 makes `ExecutionWorkspaceAllocation` the durable resource for a usable
Execution Directory, with normalized guarantees, lifecycle, release and cleanup
reconciliation. Three questions about that allocation remain undecided:

1. **Local resource envelope.** Parallel Runs on one host start dev servers,
   databases and caches. What, beyond the directory, does an allocation own:
   ports, environment variables, named local resources? How are they kept
   disjoint between allocations and released on cleanup?
2. **Preparation and cleanup commands.** Materializing a usable directory
   often runs project commands: install dependencies, copy environment files,
   start services, and clean up afterwards. Who may define and change these
   commands, how are they versioned, and what authority do they run with?
3. **Release without silent loss.** What happens to uncommitted changes,
   commits not yet pushed and other unsaved agent output when an allocation is
   released, archived or cleaned up?

## Constraints

- Workspace Registry owns allocation, materialization lifecycle, release and
  cleanup reconciliation; adapters own the mechanics (ADR-0062).
- A worktree or directory is not a security boundary. Policy and Risk decides
  required isolation; AR enforces it (ADR-0062, ADR-0111).
- Durable product state records normalized guarantees and opaque references,
  never raw paths, process IDs or port numbers as authority.
- A possibly live writable allocation is not reused until reconciliation proves
  it safe (ADR-0062). Agent occupancy is per Agent, not per directory
  (ADR-0101).
- Changing a command that later allocations run automatically is a governance
  action; it follows the human-only rules proposed for OD-012 and the
  last-mile rules of OD-032 when it runs.
- Raw secrets stay behind secret adapters; environment files reach a directory
  only through an explicit, scoped materialization step.

## Evidence

A comparable product, Conductor, documents each failure mode
([documentation audit](https://github.com/agent-teams-ai/engineering-research/blob/fdb0b96/docs/competitors/conductor-documentation-audit-2026-12-03.md)).
It gives each workspace a block of ten ports and environment variables, but the
ports are a convention: a shared local database stays the user's problem, and
processes that leave the stopped process group "can survive and keep ports
open". It states that "an agent can read and change the repository's setup
script, archive script, run mode, and actions", and later workspaces run those
scripts automatically. It does not document what happens to uncommitted work or commits not
yet pushed when a workspace is archived.

## Options

| Alternative | Confidence /10 | Complexity /10 | Reliability /10 | Estimated production TS LOC |
|---|---|---|---|---|
| Allocation envelope: disjoint port range, scoped environment and named local resources recorded with the allocation; preparation commands as versioned, approved configuration; release refuses or preserves unsaved work | 7 | 7 | 8 | 2,500–5,500 |
| Directory only: leave ports and resources to project conventions; run repository commands as found; release deletes after a warning | 5 | 3 | 4 | 600–1,500 |
| Delegate everything to a per-allocation container or VM adapter and require stronger isolation for every Run | 5 | 8 | 8 | 1,500–3,500 beyond adapter work |

These planning judgments cover allocation records, envelope assignment and
release, command versioning and approval references, and release checks over
existing Workspace Registry, Policy and Risk and Approval Management ports.
They exclude adapter mechanics, AR enforcement, UI and tests, and are not
measured reliability. The third option solves port and resource clashes by
isolation, but it makes every local Run pay container cost and does not by
itself answer command trust or unsaved work.

Within the leading option, open choices include:

- whether ports are reserved by the registry or allocated by the adapter and
  reported back, and how a stale reservation is reclaimed after a crash;
- which local resources are named (database, cache, queue) and whether the
  envelope creates them or only scopes their names;
- where preparation commands live (repository file, project setting, or both
  with precedence) and whether a repository change to them needs approval
  before first use;
- whether release preserves unsaved work as a commit on a recovery reference,
  an archived snapshot, or by refusing release until a human disposes of it.

## Acceptance criteria

1. Two allocations of the same project both start a dev server on the
   project's default port and use its default local database: each gets a
   disjoint port and database, and neither sees the other's data.
2. A crashed allocation leaves a process holding its port: reconciliation
   detects it, and the port is not handed to a new allocation until freed.
3. An agent in allocation A edits the preparation command. Allocation B does
   not run the changed command until a human approves it; the change is
   recorded with its author.
4. A repository update changes the preparation command: the next allocation
   uses the approved version or waits for approval, as the decision selects.
5. An allocation with a dirty tree and a commit not yet pushed is released: either
   release is refused with a typed reason, or a durable, discoverable copy
   exists afterwards. Nothing is silently deleted.
6. Release of an allocation whose cleanup outcome is unknown keeps it out of
   reuse and preserves its content until reconciliation.

## Resolution

Open. When resolved, set `status: resolved`, add `resolved_by: ADR-NNNN`, and
retain the deciding ADR in `related`.
