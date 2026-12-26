import type { ManifestFacts } from "../../domain/manifest.js";
import type { ManifestRequestContext } from "../api.js";
export interface ManifestAuthorization {
  readonly assertAuthorized: (
    context: ManifestRequestContext,
    action: "context.read" | "context.seed",
    resource: string,
  ) => Promise<void>;
}
export interface ManifestStore {
  /** Return detached owner facts in the requested tenant/project, or undefined when absent. */
  readonly read: (context: ManifestRequestContext, name: string) => Promise<ManifestFacts | undefined>;
  /**
   * Atomically register immutable facts and their one outbox intent. Repeating
   * the same identity/facts is idempotent; changed facts produce CONFLICT.
   * An uncertain commit produces UNAVAILABLE for same-identity reconciliation.
   * Persistence transactions, entities and query APIs stay inside the adapter.
   */
  readonly seed: (context: ManifestRequestContext, manifest: ManifestFacts) => Promise<void>;
}
