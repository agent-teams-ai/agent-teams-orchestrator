import { manifestSummaryLimits, type ManifestSummaryFormatter, type ManifestSummaryInput } from "@orchestrator-c6b/manifest-summary-contract";

/** Independently authored line-oriented plain-text summary; no Host capabilities. */
export function createFormatter(): ManifestSummaryFormatter {
  return Object.freeze<ManifestSummaryFormatter>({
    async summarize(input, request) {
      request.signal.throwIfAborted();
      const fields: readonly (readonly [string, string])[] = fieldsFor(input);
      const text = fields.map(([label, value]) => `${label}: ${JSON.stringify(value)}`).join("\n");
      if (text.length > manifestSummaryLimits.outputBytes ||
          new TextEncoder().encode(text).byteLength > manifestSummaryLimits.outputBytes) {
        throw new RangeError("The complete manifest summary exceeds the output limit");
      }
      request.signal.throwIfAborted();
      return text;
    },
  });
}

function fieldsFor(input: ManifestSummaryInput): readonly (readonly [string, string])[] {
  const fields: [string, string][] = [
    ["Name", input.name],
    ["Workspace", input.workspace],
    ["Agent profile version", input.agentProfileVersion],
    ["Run policy snapshot", input.runPolicySnapshot],
  ];
  if (input.roleKey !== undefined) {
    fields.push(["Role", input.roleKey]);
  }
  fields.push(["Created at", input.createdAt]);
  return fields;
}
