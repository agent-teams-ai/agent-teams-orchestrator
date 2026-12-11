import type { ManifestRequestContext, SandboxManifest, SandboxManifestApi } from "../../../dist/features/sandbox-manifest/application/api.js";
import type { ManifestAuthorization } from "../../../dist/features/sandbox-manifest/application/ports/manifest-store.js";

// Private ADR-0121 / OD-043 contract probe shared only by colocated TEST cases.
// The candidate below is TEST code. It does not materialize a Host, installation,
// canonical head, durable attempt, grant owner, verified artifact, or public SPI.
type SummaryInput = Pick<
  SandboxManifest,
  "name" | "workspace" | "agentProfileVersion" | "runPolicySnapshot" | "roleKey" | "createdAt"
>;
type Summarize = (input: SummaryInput) => Promise<unknown>;

export function createSummaryCandidate(dependencies: {
  readonly api: SandboxManifestApi;
  readonly authorization: ManifestAuthorization;
  readonly summarize: Summarize;
}) {
  const { api, authorization, summarize } = dependencies;
  return async (
    context: ManifestRequestContext,
    input: { readonly name: string },
    request: { readonly signal: AbortSignal },
  ): Promise<string> => {
    const originalContext = Object.freeze(structuredClone(context));
    const originalInput = Object.freeze(structuredClone(input));
    const originalSignal = request.signal;
    originalSignal.throwIfAborted();
    const manifest = await api.getManifest(originalContext, originalInput);
    originalSignal.throwIfAborted();
    if (manifest.name !== originalInput.name) {
      throw new TypeError("TEST summary requires the requested manifest");
    }
    const reduced: SummaryInput = Object.freeze({
      name: manifest.name,
      workspace: manifest.workspace,
      agentProfileVersion: manifest.agentProfileVersion,
      runPolicySnapshot: manifest.runPolicySnapshot,
      ...(manifest.roleKey === undefined ? {} : { roleKey: manifest.roleKey }),
      createdAt: manifest.createdAt,
    });
    if (Object.values(reduced).some((value) => typeof value !== "string" || !value.isWellFormed())) {
      throw new TypeError("TEST summary input must contain well-formed strings");
    }
    if (new TextEncoder().encode(JSON.stringify(reduced)).byteLength > 4096) {
      throw new RangeError("TEST summary input exceeds 4096 UTF-8 bytes");
    }
    const result = await summarize(reduced);
    if (typeof result !== "string" || !result.isWellFormed()) {
      throw new TypeError("TEST summary output must be a well-formed string");
    }
    if (new TextEncoder().encode(result).byteLength > 2048) {
      throw new RangeError("TEST summary output exceeds 2048 UTF-8 bytes");
    }
    await authorization.assertAuthorized(originalContext, "context.read", originalInput.name);
    originalSignal.throwIfAborted();
    return result;
  };
}

