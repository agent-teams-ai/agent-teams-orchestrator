import type { Pool } from "pg";
import { SandboxManifestError } from "../../../../application/api.js";
import { sandboxManifestMigration } from "./0001-sandbox-manifest.js";
import { releaseMigrationClient } from "./pg-migration-client.js";

/**
 * Execute the existing immutable owner-role DDL migration.
 * This is the sole direct-pg exception; ordinary reads/writes use MikroORM.
 */
export async function migrateSandboxManifest(pool: Pool): Promise<void> {
  const client = await pool.connect().catch(() => {
    throw new SandboxManifestError(
      "UNAVAILABLE",
      "Migration requires same-identity reconciliation",
    );
  });
  const health = { broken: false };
  let committing = false;
  const onError = () => {
    health.broken = true;
  };
  client.on("error", onError);
  const isBroken = () => health.broken;

  try {
    await client.query("BEGIN");
    await client.query(sandboxManifestMigration);
    if (isBroken()) {
      throw new SandboxManifestError("UNAVAILABLE", "Migration connection was interrupted");
    }
    committing = true;
    await client.query("COMMIT");
    if (isBroken()) {
      throw new SandboxManifestError("UNAVAILABLE", "Migration commit requires reconciliation");
    }
  } catch {
    if (committing) {
      health.broken = true;
    } else {
      try {
        await client.query("ROLLBACK");
      } catch {
        health.broken = true;
      }
    }
    throw new SandboxManifestError(
      "UNAVAILABLE",
      "Migration requires same-identity reconciliation",
    );
  } finally {
    releaseMigrationClient(
      client,
      onError,
      isBroken,
      "Migration cleanup requires same-identity reconciliation",
    );
  }
}
