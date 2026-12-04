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
reconciliation. Four questions about that allocation remain undecided:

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
4. **Work spanning several repositories.** Compare a qualified combined
   allocation with coordinated allocations through existing owner contracts;
   retain current placement constraints and refusal where unsupported. If
   membership can change while active, define its revision and lifecycle
   binding. How do release, cleanup and turn revert (OD-051) expose per-member
   results when some repositories cannot be processed?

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
- Separate proposing a preparation-command edit from activating it for later
  automatic runs. Activation authority and any human-only requirement remain
  open in OD-012; execution follows OD-032. This record accepts neither rule.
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

A pinned source audit describes T3 Code using one worktree per repository on
a shared branch name, adding repositories to an active thread, and restoring
repositories with snapshots while reporting skipped members. A shared branch
name or membership label is not evidence of atomic restore or cleanup
([source audit](https://github.com/agent-teams-ai/engineering-research/blob/b815a14/docs/competitors/t3code-capability-audit-2026-12-03.md#orchestrator)).

## Options

| Alternative | Confidence /10 | Complexity /10 | Reliability /10 | Production/integration TS LOC (P) | Test/fixture TS LOC (T) | Engineer-days |
|---|---|---|---|---|---|---|
| Allocation envelope: adapter-confirmed resource scope behind opaque references; versioned, approved preparation commands; release refuses or preserves unsaved work | 7 | 7 | 8 for declared capabilities | 2,500–5,500 | 1,500–3,000 | 15–30 |
| Directory-only capability with explicit resource limits, approved preparation commands and retained unsaved work; refuse requests requiring resource isolation | 7 | 3 | 8 for directory-only scope | 600–1,500 | 400–1,000 | 5–10 |
| Select a qualified container or VM adapter only for allocations requiring its declared isolation capabilities | 6 | 8 | 8 for qualified isolation scope | 1,500–3,500 beyond adapter work | 1,000–2,500 | 12–25 |

P and T are separate incremental estimates. Days assume one experienced
engineer, existing qualified dependencies and focused review; confidence in
these estimates is low before a bounded spike. UI, deployment and unlisted
adapter/platform work remain excluded. These estimates authorize no work.

These planning judgments cover allocation records, envelope assignment and
release, command versioning and approval references, and release checks over
existing Workspace Registry, Policy and Risk and Approval Management ports.
P excludes adapter mechanics, AR enforcement and UI; T separately estimates
scoped tests. These are not measured reliability. A disjoint port range or database name prevents some
accidental clashes; it does not prove data isolation. Required access isolation
needs qualified adapter/runtime enforcement under ADR-0062 or refusal before
activation. No option creates a second process-custody owner or a universal
resource manager. Containers alone do not settle command trust or unsaved work.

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

1. Two allocations request disjoint dev-server and database resources. The
   selected adapter proves its declared allocation guarantees or refuses the
   unsupported request. If data isolation is required, test actual enforcement;
   different names or ports alone do not establish it.
2. A crashed allocation may still own a process or resource: owner evidence
   settles release before reuse. Missing evidence keeps cleanup uncertain;
   Workspace Registry does not independently take over AR process custody.
3. An agent in allocation A edits the preparation command. Allocation B does
   not run it until the selected activation policy authorizes the change;
   authoring the edit alone grants no new authority.
4. A repository update changes the preparation command: the next allocation
   uses the authorized version or waits for the required approval, as selected.
5. Release applies an owner-authorized retention/disposal policy bound to the
   allocation and lifecycle generation. Required output, including dirty files
   or commits not yet pushed that are classified for retention, remains
   discoverable or release is refused. Explicitly disposable output may be removed under that policy;
   unknown classification refuses destructive cleanup. Retention stays within
   authorized custody and does not require copying secrets into a backup.
6. Release with an unknown cleanup outcome keeps the allocation out of reuse
   and preserves required output until reconciliation. A stale disposition
   cannot delete a successor generation's data.
7. One Work item needs two repositories: the selected supported composition
   binds current membership and lifecycle generations, or the request is
   refused. Each member follows its authorized retention/disposal policy.
   Partial cleanup records completed, failed and unknown member outcomes for
   reconciliation; it neither reports false overall success nor assumes an
   atomic release across members.

## Resolution

Open. When resolved, set `status: resolved`, add `resolved_by: ADR-NNNN`, and
retain the deciding ADR in `related`.
