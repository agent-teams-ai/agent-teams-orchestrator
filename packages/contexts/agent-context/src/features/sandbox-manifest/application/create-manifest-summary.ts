import { SandboxManifestError } from "./api.js";
import type { ManifestRequestContext, SandboxManifest, SandboxManifestApi } from "./api.js";
import { assertManifestResource } from "./manifest-validation.js";
import type { ManifestAuthorization } from "./ports/manifest-store.js";
import { manifestSummaryLimits } from "./ports/manifest-summary.js";
import type { ManifestSummaryFormatter, ManifestSummaryInput } from "./ports/manifest-summary.js";

/** The trusted inbound adapter supplies this invocation's authority; there is no default provider. */
export interface ManifestSummaryInvocation {
  readonly signal: AbortSignal;
  readonly authorization: ManifestAuthorization;
}

/** Only an approved category crosses the receiver; provider diagnostics never do. */
function providerCode(error: unknown): unknown {
  try {
    return error instanceof SandboxManifestError ? Object.getOwnPropertyDescriptor(error, "code")?.value : undefined;
  } catch {
    return undefined;
  }
}

function captureContext(context: ManifestRequestContext): ManifestRequestContext {
  const captured = Object.freeze({
    tenantId: context.tenantId,
    projectId: context.projectId,
    principalId: context.principalId,
  });
  if (Object.values(captured).some(value => typeof value !== "string" || !value.isWellFormed())) {
    throw new SandboxManifestError("PERMISSION_DENIED", "Manifest summary requires authenticated scope");
  }
  return captured;
}

function captureSummary(manifest: SandboxManifest, name: string): ManifestSummaryInput {
  const captured: ManifestSummaryInput = Object.freeze({
    name: manifest.name,
    workspace: manifest.workspace,
    agentProfileVersion: manifest.agentProfileVersion,
    runPolicySnapshot: manifest.runPolicySnapshot,
    ...(manifest.roleKey === undefined ? {} : { roleKey: manifest.roleKey }),
    createdAt: manifest.createdAt,
  });
  if (captured.name !== name) {
    throw new SandboxManifestError("UNAVAILABLE", "Manifest summary source does not match the original request");
  }
  let textUnits = 0;
  for (const value of Object.values(captured)) {
    if (typeof value !== "string") {
      throw new SandboxManifestError("UNAVAILABLE", "Manifest summary source is malformed");
    }
    textUnits += value.length;
    // UTF-8 cannot use fewer bytes than these UTF-16 units. Bound the strings
    // before scanning or allocating their complete JSON/encoded representation.
    if (textUnits > manifestSummaryLimits.inputBytes) {
      throw new SandboxManifestError("INVALID_ARGUMENT", "Manifest summary input exceeds 4096 UTF-8 bytes");
    }
    if (!value.isWellFormed()) {
      throw new SandboxManifestError("UNAVAILABLE", "Manifest summary source is malformed");
    }
  }
  if (new TextEncoder().encode(JSON.stringify(captured)).byteLength > manifestSummaryLimits.inputBytes) {
    throw new SandboxManifestError("INVALID_ARGUMENT", "Manifest summary input exceeds 4096 UTF-8 bytes");
  }
  return captured;
}

async function authorizeDisclosure(
  authorize: ManifestAuthorization["assertAuthorized"],
  context: ManifestRequestContext,
  name: string,
  signal: AbortSignal,
): Promise<void> {
  signal.throwIfAborted();
  try {
    await authorize(context, "context.read", name);
  } catch (error) {
    signal.throwIfAborted();
    if (providerCode(error) === "PERMISSION_DENIED") {
      throw new SandboxManifestError("PERMISSION_DENIED", "Manifest summary disclosure denied");
    }
    throw new SandboxManifestError("UNAVAILABLE", "Manifest summary authority could not be verified");
  }
  signal.throwIfAborted();
}

async function formatSummary(
  summarize: ManifestSummaryFormatter["summarize"],
  input: ManifestSummaryInput,
  signal: AbortSignal,
): Promise<string> {
  signal.throwIfAborted();
  let result: unknown;
  try {
    result = await summarize(input, Object.freeze({ signal }));
  } catch {
    signal.throwIfAborted();
    throw new SandboxManifestError("UNAVAILABLE", "Manifest summary formatter failed");
  }
  signal.throwIfAborted();
  if (typeof result !== "string") {
    throw new SandboxManifestError("UNAVAILABLE", "Manifest summary formatter returned malformed text");
  }
  if (result.length > manifestSummaryLimits.outputBytes) {
    throw new SandboxManifestError("UNAVAILABLE", "Manifest summary output exceeds 2048 UTF-8 bytes");
  }
  if (!result.isWellFormed()) {
    throw new SandboxManifestError("UNAVAILABLE", "Manifest summary formatter returned malformed text");
  }
  if (new TextEncoder().encode(result).byteLength > manifestSummaryLimits.outputBytes) {
    throw new SandboxManifestError("UNAVAILABLE", "Manifest summary output exceeds 2048 UTF-8 bytes");
  }
  return result;
}

/**
 * Unexposed application candidate for ADR-0121. Composition must supply the real
 * per-invocation authority adapter before exposing this use case. This function
 * creates no installation, grant, Target, canonical head or lifecycle owner.
 */
export function createManifestSummary(dependencies: {
  readonly manifests: SandboxManifestApi;
  readonly formatter: ManifestSummaryFormatter;
}) {
  const read = dependencies.manifests.getManifest.bind(dependencies.manifests);
  const summarize = dependencies.formatter.summarize.bind(dependencies.formatter);
  return async (
    context: ManifestRequestContext,
    input: { readonly name: string },
    invocation: ManifestSummaryInvocation,
  ): Promise<string> => {
    const originalContext = captureContext(context);
    const originalInput = Object.freeze({ name: input.name });
    const signal = invocation.signal;
    const authority = invocation.authorization;
    const authorize = authority.assertAuthorized.bind(authority);
    signal.throwIfAborted();
    assertManifestResource(originalContext, originalInput.name, "contextManifests");
    let manifest: SandboxManifest;
    try {
      manifest = await read(originalContext, originalInput);
    } catch (error) {
      signal.throwIfAborted();
      const code = providerCode(error);
      if (code === "INVALID_ARGUMENT" || code === "PERMISSION_DENIED" || code === "NOT_FOUND") {
        throw new SandboxManifestError(code, "Manifest summary source could not be read");
      }
      throw new SandboxManifestError("UNAVAILABLE", "Manifest summary source could not be read");
    }
    signal.throwIfAborted();
    const reduced = captureSummary(manifest, originalInput.name);
    await authorizeDisclosure(authorize, originalContext, originalInput.name, signal);
    const result = await formatSummary(summarize, reduced, signal);
    await authorizeDisclosure(authorize, originalContext, originalInput.name, signal);
    signal.throwIfAborted();
    return result;
  };
}
