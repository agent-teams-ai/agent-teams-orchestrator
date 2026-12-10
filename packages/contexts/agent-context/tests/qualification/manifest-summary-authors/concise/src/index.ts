import {
  manifestSummaryLimits,
  type ManifestSummaryFormatter,
} from "@orchestrator-c6b/manifest-summary-contract";

/** A compact literal description; quoted values preserve whitespace and delimiters. */
export function createFormatter(): ManifestSummaryFormatter {
  return Object.freeze<ManifestSummaryFormatter>({
    async summarize(input, { signal }) {
      signal.throwIfAborted();
      const fields = [
        `Manifest ${JSON.stringify(input.name)}`,
        `workspace ${JSON.stringify(input.workspace)}`,
        `profile ${JSON.stringify(input.agentProfileVersion)}`,
        `policy ${JSON.stringify(input.runPolicySnapshot)}`,
      ];
      if (input.roleKey !== undefined) {
        fields.push(`role ${JSON.stringify(input.roleKey)}`);
      }
      fields.push(`created ${JSON.stringify(input.createdAt)}`);
      const summary = fields.join("; ") + ".";
      if (new TextEncoder().encode(summary).byteLength > manifestSummaryLimits.outputBytes) {
        throw new RangeError("Manifest summary exceeds the output byte limit.");
      }
      signal.throwIfAborted();
      return summary;
    },
  });
}
