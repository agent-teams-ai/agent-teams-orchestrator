import { randomUUID } from "node:crypto";
import type { Pool, PoolClient } from "pg";
import {
  captureCommand, captureExecutable, captureScope, commandBinding, scopeValues,
  type AcquisitionSnapshot, type DurableReceipt, type ExecutableReference, type InstallationScope,
  type InstallationSnapshot, type OwnerLease, type PublicationCommand,
  type PublicationObservation, type SelectedHead,
} from "./model.ts";

interface SnapshotRow {
  enabled: boolean;
  removed: boolean;
  enablement_revision: string;
  owner_id: string;
  owner_epoch: string;
  basis: string;
  acquisition_id: string;
  generation_id: string;
  revision: string;
  artifact_digest: string;
  closure_id: string;
  contract_id: string;
  contract_revision: string;
}

interface ReceiptRow {
  command_binding: string;
  outcome: string;
  previous_generation_id: string;
  previous_revision: string;
  next_generation_id: string | null;
  next_revision: string | null;
  reason: string | null;
}

async function transaction<T>(pool: Pool, action: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  let broken = false;
  try {
    // The locked owner row is followed by a fresh statement snapshot for its head.
    await client.query("BEGIN ISOLATION LEVEL READ COMMITTED");
    const result = await action(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    broken = true;
    try { await client.query("ROLLBACK"); } catch {
      // A connection error leaves the original commit outcome unknown.
    }
    throw error;
  } finally {
    client.release(broken);
  }
}

function snapshot(scope: InstallationScope, row: SnapshotRow): InstallationSnapshot {
  return Object.freeze({
    scope, enabled: row.enabled, removed: row.removed,
    enablementRevision: row.enablement_revision,
    owner: Object.freeze({ ownerId: row.owner_id, epoch: row.owner_epoch }),
    basis: row.basis,
    acquisitionId: row.acquisition_id,
    head: Object.freeze({ generationId: row.generation_id, revision: row.revision }),
    executable: Object.freeze({
      generationId: row.generation_id, artifactDigest: row.artifact_digest,
      closureId: row.closure_id, contractId: row.contract_id,
      contractRevision: row.contract_revision,
    }),
  });
}

async function readLocked(client: PoolClient, scope: InstallationScope) {
  const locked = await client.query(`
    SELECT 1 FROM od043_extension_host.installations
    WHERE installation_id = $1 AND tenant_id = $2 AND project_id = $3
      AND target_id = $4 AND source_incarnation = $5 FOR UPDATE
  `, [...scopeValues(scope)]);
  if (locked.rowCount !== 1) { throw new Error("installation-unavailable"); }
  // READ COMMITTED takes this new snapshot AFTER acquiring the owner row lock.
  // A join in the locking statement could retain an older head while it waited.
  const result = await client.query<SnapshotRow>(`
    SELECT i.enabled, i.removed, i.enablement_revision, i.owner_id,
      i.owner_epoch::text, i.basis, h.acquisition_id, h.generation_id, h.revision,
      h.artifact_digest, h.closure_id, h.contract_id, h.contract_revision
    FROM od043_extension_host.installations i
    JOIN od043_extension_host.heads h USING (installation_id)
    WHERE i.installation_id = $1 AND i.tenant_id = $2 AND i.project_id = $3
      AND i.target_id = $4 AND i.source_incarnation = $5
  `, [...scopeValues(scope)]);
  const row = result.rows[0];
  if (row === undefined) { throw new Error("installation-unavailable"); }
  return snapshot(scope, row);
}

function matchesOwner(current: InstallationSnapshot, owner: OwnerLease): boolean {
  return current.owner.ownerId === owner.ownerId && current.owner.epoch === owner.epoch;
}

function receiptFromRow(command: PublicationCommand, row: ReceiptRow): DurableReceipt {
  const previousHead = Object.freeze({
    generationId: row.previous_generation_id, revision: row.previous_revision,
  });
  if (row.outcome === "committed" && row.next_generation_id !== null && row.next_revision !== null) {
    return Object.freeze({ status: "committed", command, previousHead,
      head: Object.freeze({ generationId: row.next_generation_id, revision: row.next_revision }) });
  }
  if (row.outcome === "rejected" && row.reason !== null) {
    return Object.freeze({ status: "rejected", command, previousHead, reason: row.reason });
  }
  throw new Error("invalid-durable-receipt");
}

async function originalReceipt(client: PoolClient, scope: InstallationScope,
  command: PublicationCommand): Promise<PublicationObservation | undefined> {
  const result = await client.query<ReceiptRow>(`
    SELECT command_binding, outcome, previous_generation_id, previous_revision,
      next_generation_id, next_revision, reason
    FROM od043_extension_host.publication_attempts
    WHERE installation_id = $1 AND attempt_id = $2
  `, [scope.installationId, command.attemptId]);
  const row = result.rows[0];
  if (row === undefined) { return undefined; }
  if (row.command_binding !== commandBinding(command)) {
    return { status: "refused", reason: "attempt-payload-mismatch" };
  }
  return receiptFromRow(command, row);
}

async function persistReceipt(client: PoolClient, scope: InstallationScope, receipt: DurableReceipt) {
  await client.query(`
    INSERT INTO od043_extension_host.publication_attempts
      (installation_id, attempt_id, command_binding, original_request, outcome,
       previous_generation_id, previous_revision, next_generation_id, next_revision, reason)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
  `, [scope.installationId, receipt.command.attemptId, commandBinding(receipt.command),
    receipt.command.originalRequest, receipt.status, receipt.previousHead.generationId,
    receipt.previousHead.revision, receipt.status === "committed" ? receipt.head.generationId : null,
    receipt.status === "committed" ? receipt.head.revision : null,
    receipt.status === "rejected" ? receipt.reason : null]);
}

async function rejection(client: PoolClient, current: InstallationSnapshot, owner: OwnerLease,
  command: PublicationCommand): Promise<string | undefined> {
  if (!matchesOwner(current, owner)) { return "owner-fenced"; }
  if (!current.enabled || current.removed) { return "installation-disabled"; }
  if (command.basis !== current.basis) { return "basis-changed"; }
  if (command.expectedHead.generationId !== current.head.generationId
    || command.expectedHead.revision !== current.head.revision) { return "head-changed"; }
  const prepared = await client.query<{ present: boolean }>(`
    SELECT true AS present FROM od043_extension_host.acquisitions
    WHERE installation_id = $1 AND generation_id = $2 AND artifact_digest = $3
      AND closure_id = $4 AND contract_id = $5 AND contract_revision = $6
      AND owner_id = $7 AND owner_epoch = $8 AND acquisition_id = $9 AND state = 'prepared'
  `, [current.scope.installationId, command.candidate.generationId,
    command.candidate.artifactDigest, command.candidate.closureId, command.candidate.contractId,
    command.candidate.contractRevision, owner.ownerId, owner.epoch, command.acquisitionId]);
  if (prepared.rows[0]?.present !== true) { return "candidate-not-prepared"; }
  return undefined;
}

async function writeHead(client: PoolClient, installationId: string,
  command: PublicationCommand, head: SelectedHead) {
  await client.query(`
    UPDATE od043_extension_host.heads SET generation_id = $2, revision = $3,
      artifact_digest = $4, closure_id = $5, contract_id = $6, contract_revision = $7,
      acquisition_id = $8
    WHERE installation_id = $1
  `, [installationId, head.generationId, head.revision, command.candidate.artifactDigest,
    command.candidate.closureId, command.candidate.contractId, command.candidate.contractRevision,
    command.acquisitionId]);
}

/** Technical persistence only. The Host owns native exclusion and current product authorization. */
export class PostgresInstallationStore {
  readonly #pool: Pool;
  readonly #scope: InstallationScope;

  constructor(pool: Pool, scope: InstallationScope) {
    this.#pool = pool;
    this.#scope = captureScope(scope);
  }

  read(): Promise<InstallationSnapshot> {
    return transaction(this.#pool, (client) => readLocked(client, this.#scope));
  }

  acquisition(acquisitionId: string): Promise<AcquisitionSnapshot | undefined> {
    return transaction(this.#pool, async (client) => {
      await readLocked(client, this.#scope);
      const rows = await client.query<{
        generation_id: string; owner_id: string; owner_epoch: string; state: string;
        original_cleanup: string | null; latest_cleanup: string | null;
        recovered_head_revision: string | null;
      }>(`SELECT generation_id, owner_id, owner_epoch::text, state,
        original_cleanup, latest_cleanup, recovered_head_revision
        FROM od043_extension_host.acquisitions WHERE installation_id = $1 AND acquisition_id = $2`,
      [this.#scope.installationId, acquisitionId]);
      const row = rows.rows[0];
      return row === undefined ? undefined : Object.freeze({
        acquisitionId, generationId: row.generation_id,
        owner: Object.freeze({ ownerId: row.owner_id, epoch: row.owner_epoch }),
        state: row.state, originalCleanup: row.original_cleanup, latestCleanup: row.latest_cleanup,
        recoveredHeadRevision: row.recovered_head_revision,
      });
    });
  }

  /** Rebind the same durable logical head to its new, separately prepared native acquisition. */
  recoverAcquisition(owner: OwnerLease, acquisitionId: string, expected: SelectedHead):
    Promise<InstallationSnapshot | undefined> {
    const captured = Object.freeze({ ownerId: owner.ownerId, epoch: owner.epoch });
    const head = Object.freeze({ generationId: expected.generationId, revision: expected.revision });
    return transaction(this.#pool, async (client) => {
      const current = await readLocked(client, this.#scope);
      if (!matchesOwner(current, captured) || !current.enabled || current.removed
        || current.head.generationId !== head.generationId || current.head.revision !== head.revision) {
        return;
      }
      const ref = current.executable;
      const recovered = await client.query(`
        UPDATE od043_extension_host.acquisitions SET recovered_head_revision = $10
        WHERE installation_id = $1 AND acquisition_id = $2 AND generation_id = $3
          AND artifact_digest = $4 AND closure_id = $5 AND contract_id = $6
          AND contract_revision = $7 AND owner_id = $8 AND owner_epoch = $9
          AND state = 'prepared' AND (recovered_head_revision IS NULL OR recovered_head_revision = $10)
      `, [this.#scope.installationId, acquisitionId, ref.generationId, ref.artifactDigest,
        ref.closureId, ref.contractId, ref.contractRevision, captured.ownerId, captured.epoch, head.revision]);
      if (recovered.rowCount !== 1) { return; }
      await client.query(`UPDATE od043_extension_host.heads SET acquisition_id = $2 WHERE installation_id = $1`,
        [this.#scope.installationId, acquisitionId]);
      return readLocked(client, this.#scope);
    });
  }

  /** An explicit replacement owner calls this only while holding the stable native lock. */
  claimOwner(ownerId: string, expected: OwnerLease): Promise<InstallationSnapshot | undefined> {
    const captured = Object.freeze({ ownerId: expected.ownerId, epoch: expected.epoch });
    return transaction(this.#pool, async (client) => {
      const current = await readLocked(client, this.#scope);
      const original = await client.query<{
        expected_owner_id: string; expected_owner_epoch: string; owner_epoch: string;
      }>(`SELECT expected_owner_id, expected_owner_epoch::text, owner_epoch::text
        FROM od043_extension_host.owner_claims WHERE installation_id = $1 AND owner_id = $2`,
      [this.#scope.installationId, ownerId]);
      const receipt = original.rows[0];
      if (receipt !== undefined) {
        return receipt.expected_owner_id === captured.ownerId
          && receipt.expected_owner_epoch === captured.epoch
          && current.owner.ownerId === ownerId && current.owner.epoch === receipt.owner_epoch
          ? current : undefined;
      }
      if (!matchesOwner(current, captured)) { return; }
      if (current.owner.ownerId === ownerId) { return; }
      await client.query(`
        INSERT INTO od043_extension_host.owner_claims
          (installation_id, owner_id, expected_owner_id, expected_owner_epoch, owner_epoch)
        VALUES ($1, $2, $3, $4, $4::bigint + 1)
      `, [this.#scope.installationId, ownerId, captured.ownerId, captured.epoch]);
      await client.query(`
        UPDATE od043_extension_host.installations SET owner_id = $2,
          owner_epoch = owner_epoch + 1, basis = $3 WHERE installation_id = $1
      `, [this.#scope.installationId, ownerId, randomUUID()]);
      return readLocked(client, this.#scope);
    });
  }

  setEnablement(owner: OwnerLease, state: "disabled" | "removed"):
    Promise<InstallationSnapshot | undefined> {
    const captured = Object.freeze({ ownerId: owner.ownerId, epoch: owner.epoch });
    return transaction(this.#pool, async (client) => {
      const current = await readLocked(client, this.#scope);
      if (!matchesOwner(current, captured)) { return; }
      await client.query(`
        UPDATE od043_extension_host.installations SET enabled = false,
          removed = removed OR $2, enablement_revision = $3, basis = $4
        WHERE installation_id = $1
      `, [this.#scope.installationId, state === "removed", randomUUID(), randomUUID()]);
      return readLocked(client, this.#scope);
    });
  }

  stage(owner: OwnerLease, executable: ExecutableReference, acquisitionId: string): Promise<boolean> {
    const capturedOwner = Object.freeze({ ownerId: owner.ownerId, epoch: owner.epoch });
    const candidate = captureExecutable(executable);
    return transaction(this.#pool, async (client) => {
      const current = await readLocked(client, this.#scope);
      if (!matchesOwner(current, capturedOwner) || !current.enabled || current.removed) { return false; }
      await client.query(`
        INSERT INTO od043_extension_host.acquisitions
          (installation_id, generation_id, artifact_digest, closure_id, contract_id,
           contract_revision, owner_id, owner_epoch, acquisition_id, state)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'staged')
        ON CONFLICT DO NOTHING
      `, [this.#scope.installationId, candidate.generationId, candidate.artifactDigest,
        candidate.closureId, candidate.contractId, candidate.contractRevision,
        capturedOwner.ownerId, capturedOwner.epoch, acquisitionId]);
      const matching = await client.query<{ present: boolean }>(`
        SELECT true AS present FROM od043_extension_host.acquisitions
        WHERE installation_id = $1 AND generation_id = $2 AND artifact_digest = $3
          AND closure_id = $4 AND contract_id = $5 AND contract_revision = $6
          AND owner_id = $7 AND owner_epoch = $8 AND acquisition_id = $9
          AND state IN ('staged', 'prepared')
      `, [this.#scope.installationId, candidate.generationId, candidate.artifactDigest,
        candidate.closureId, candidate.contractId, candidate.contractRevision,
        capturedOwner.ownerId, capturedOwner.epoch, acquisitionId]);
      return matching.rows[0]?.present === true;
    });
  }

  markPrepared(owner: OwnerLease, acquisitionId: string): Promise<boolean> {
    const captured = Object.freeze({ ownerId: owner.ownerId, epoch: owner.epoch });
    return transaction(this.#pool, async (client) => {
      const current = await readLocked(client, this.#scope);
      if (!matchesOwner(current, captured) || !current.enabled || current.removed) { return false; }
      const result = await client.query(`
        UPDATE od043_extension_host.acquisitions SET state = 'prepared'
        WHERE installation_id = $1 AND acquisition_id = $2 AND owner_id = $3
          AND owner_epoch = $4 AND state IN ('staged', 'prepared')
      `, [this.#scope.installationId, acquisitionId, captured.ownerId, captured.epoch]);
      return result.rowCount === 1;
    });
  }

  beginCleanup(owner: OwnerLease, acquisitionId: string): Promise<boolean> {
    const captured = Object.freeze({ ownerId: owner.ownerId, epoch: owner.epoch });
    return transaction(this.#pool, async (client) => {
      const current = await readLocked(client, this.#scope);
      if (current.acquisitionId === acquisitionId && current.enabled && !current.removed) { return false; }
      const result = await client.query(`
        UPDATE od043_extension_host.acquisitions SET state = 'cleanup-pending'
        WHERE installation_id = $1 AND acquisition_id = $2 AND owner_id = $3
          AND owner_epoch = $4 AND state IN ('staged', 'prepared', 'cleanup-pending')
      `, [this.#scope.installationId, acquisitionId, captured.ownerId, captured.epoch]);
      return result.rowCount === 1;
    });
  }

  recordCleanup(owner: OwnerLease, acquisitionId: string,
    observation: { readonly complete: boolean; readonly detail: string }): Promise<boolean> {
    const captured = Object.freeze({ ownerId: owner.ownerId, epoch: owner.epoch });
    const complete = observation.complete;
    const report = JSON.stringify({ complete, detail: observation.detail });
    return transaction(this.#pool, async (client) => {
      await readLocked(client, this.#scope);
      const result = await client.query(`
        UPDATE od043_extension_host.acquisitions
        SET original_cleanup = COALESCE(original_cleanup, $5), latest_cleanup = $5,
          state = CASE WHEN $6 THEN 'released' ELSE 'cleanup-pending' END
        WHERE installation_id = $1 AND acquisition_id = $2 AND owner_id = $3
          AND owner_epoch = $4 AND (state = 'cleanup-pending' OR (state = 'released' AND latest_cleanup = $5))
      `, [this.#scope.installationId, acquisitionId, captured.ownerId, captured.epoch, report, complete]);
      return result.rowCount === 1;
    });
  }

  async publish(owner: OwnerLease, request: PublicationCommand): Promise<PublicationObservation> {
    const capturedOwner = Object.freeze({ ownerId: owner.ownerId, epoch: owner.epoch });
    const command = captureCommand(request);
    try {
      return await transaction(this.#pool, async (client) => {
        const current = await readLocked(client, this.#scope);
        const original = await originalReceipt(client, this.#scope, command);
        if (original !== undefined) { return original; }
        const reason = await rejection(client, current, capturedOwner, command);
        const head = Object.freeze({ generationId: command.candidate.generationId, revision: randomUUID() });
        const receipt: DurableReceipt = reason === undefined
          ? Object.freeze({ status: "committed", command, previousHead: current.head, head })
          : Object.freeze({ status: "rejected", command, previousHead: current.head, reason });
        if (receipt.status === "committed") {
          await writeHead(client, this.#scope.installationId, command, head);
        }
        await persistReceipt(client, this.#scope, receipt);
        return receipt;
      });
    } catch {
      return { status: "unknown" };
    }
  }

  async lookup(request: PublicationCommand): Promise<PublicationObservation> {
    const command = captureCommand(request);
    try {
      return await transaction(this.#pool, async (client) => {
        await readLocked(client, this.#scope);
        return await originalReceipt(client, this.#scope, command) ?? { status: "unknown" };
      });
    } catch {
      return { status: "unknown" };
    }
  }
}
