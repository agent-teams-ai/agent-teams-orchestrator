import type { Pool, PoolClient, QueryResult, QueryResultRow } from "pg";
import { SandboxManifestError } from "../../../application/api.js";

function unavailable(): SandboxManifestError {
  return new SandboxManifestError("UNAVAILABLE", "Manifest read cancellation requires reconciliation");
}

// Re-read cancellation state after each asynchronous boundary. TypeScript's
// local narrowing does not model another task aborting a signal during await.
function wasAborted(signal: AbortSignal): boolean {
  return signal.aborted;
}

/**
 * Cancel only the borrowed client's currently active read. The pool must use
 * the same PostgreSQL role; it is never the privileged migration pool.
 * No new statement may be issued on the borrowed client until this completes.
 */
export async function queryOwnedManifestRead<T extends QueryResultRow>(
  client: PoolClient,
  cancellationPool: Pool | undefined,
  signal: AbortSignal | undefined,
  text: string,
  values: unknown[],
): Promise<QueryResult<T>> {
  if (signal === undefined) {
    return client.query<T>(text, values);
  }
  if (wasAborted(signal) || cancellationPool === undefined) {
    throw unavailable();
  }

  const identity = (
    await client.query<{ pid: number; backend_start: string }>(
      "SELECT pid,backend_start::text AS backend_start FROM pg_stat_activity WHERE pid=pg_backend_pid()",
    )
  ).rows[0];
  if (
    wasAborted(signal) ||
    identity === undefined ||
    typeof identity.pid !== "number" ||
    typeof identity.backend_start !== "string"
  ) {
    throw unavailable();
  }

  let inFlight = true;
  let cancellation: Promise<void> | undefined;
  const cancellationState: { failed: boolean } = { failed: false };
  const cancel = () => {
    if (!inFlight || cancellation !== undefined) {
      return;
    }
    // Both identity and statement must still match at the server. A missing
    // match is a fail-closed observation, never permission to cancel another PID.
    cancellation = (async () => {
      try {
        const { rows } = await cancellationPool.query<{ cancelled: boolean }>(
          "SELECT COALESCE((SELECT pg_cancel_backend(pid) FROM pg_stat_activity WHERE pid=$1 AND backend_start::text=$2 AND usename=current_user AND state='active' AND query=$3),false) AS cancelled",
          [identity.pid, identity.backend_start, text],
        );
        if (rows[0]?.cancelled !== true) {
          cancellationState.failed = true;
        }
      } catch {
        cancellationState.failed = true;
      }
    })();
  };
  signal.addEventListener("abort", cancel, { once: true });

  let result: QueryResult<T> | undefined;
  let queryError: unknown;
  try {
    if (wasAborted(signal)) {
      throw unavailable();
    }
    result = await client.query<T>(text, values);
  } catch (error) {
    queryError = error;
  } finally {
    inFlight = false;
    signal.removeEventListener("abort", cancel);
    // Holding this checkout until its cancel attempt completes prevents
    // pid/statement reuse across another request on the same client.
    if (cancellation !== undefined) {
      await cancellation;
    }
  }

  if (wasAborted(signal) || cancellationState.failed) {
    throw unavailable();
  }
  if (queryError !== undefined) {
    if (queryError instanceof Error) {
      throw queryError;
    }
    throw unavailable();
  }
  if (result === undefined) {
    throw unavailable();
  }
  return result;
}
