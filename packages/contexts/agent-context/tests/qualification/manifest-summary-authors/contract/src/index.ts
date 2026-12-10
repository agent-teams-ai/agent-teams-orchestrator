/**
 * Agent Context's reduced manifest-summary contract. These semantic values are
 * independent of the stored manifest, transport and selected implementation.
 * No instruction/Work content, credentials, provider binding or authority is
 * disclosed to the formatter. The receiver preserves every supplied value.
 */
export interface ManifestSummaryInput {
  readonly name: string;
  readonly workspace: string;
  readonly agentProfileVersion: string;
  readonly runPolicySnapshot: string;
  readonly roleKey?: string;
  readonly createdAt: string;
}

export interface ManifestSummaryRequest {
  /** Cooperative cancellation; this is not process termination or authority. */
  readonly signal: AbortSignal;
}

export interface ManifestSummaryFormatter {
  /**
   * Return well-formed plain text. The receiver neither trims nor interprets it
   * as active content and refuses malformed/oversize output without fallback.
   * A rejection is a failed invocation, never a request to retry another version.
   */
  readonly summarize: (input: ManifestSummaryInput, request: ManifestSummaryRequest) => Promise<string>;
}

/** Input measures the receiver's reduced JSON in declared field order; output measures literal text. */
export const manifestSummaryLimits = Object.freeze({ inputBytes: 4096, outputBytes: 2048 });
