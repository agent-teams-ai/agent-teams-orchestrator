import type { PoolClient } from "pg";
import { SandboxManifestError } from "../../../../application/api.js";

/** Preserve the error guard until the Host-owned migration pool regains custody. */
export function releaseMigrationClient(
  client: PoolClient,
  onError: (error: Error) => void,
  isBroken: () => boolean,
  errorMessage: string,
): void {
  try {
    client.release(isBroken());
  } catch {
    // A throwing release has not proved custody transfer; retain the guard.
    throw new SandboxManifestError("UNAVAILABLE", errorMessage);
  }
  client.removeListener("error", onError);
  if (isBroken()) {
    throw new SandboxManifestError("UNAVAILABLE", errorMessage);
  }
}
