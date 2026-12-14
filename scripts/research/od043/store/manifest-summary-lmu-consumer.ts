import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Narrow TEST-only runtime view at the separately compiled installed-consumer
// boundary. The consumer bridge is built against the actual public declarations.
export interface CandidateDescription {
  readonly generationId: string; readonly closureId: string;
  readonly contract: { readonly id: string; readonly revision: string };
  readonly profile: "cooperative-operation-v1";
}
interface PublicationRequest {
  readonly domainId: string; readonly attemptId: string; readonly candidate: CandidateDescription;
  readonly expectedHead: { readonly generationId: string; readonly revision: string }; readonly basis: string;
}
type PublicationReceipt = { readonly status: "committed"; readonly request: PublicationRequest;
  readonly previousHead: { readonly generationId: string; readonly revision: string };
  readonly head: { readonly generationId: string; readonly revision: string } }
  | { readonly status: "rejected"; readonly request: PublicationRequest;
  readonly previousHead: { readonly generationId: string; readonly revision: string }; readonly reason: string };
type PublicationResult = PublicationReceipt | { readonly status: "refused"; readonly request: PublicationRequest; readonly reason: string } | { readonly status: "unknown" };
type ReceiptLookup = { readonly status: "known"; readonly receipt: PublicationReceipt } | { readonly status: "unknown" };
interface UpdateSnapshot { readonly planning: { readonly status: string; readonly reason?: string }; readonly publication: { readonly status: string }; readonly adoption: { readonly status: string } }
export interface Runtime {
  invoke(input: ManifestSummaryInput, signal: AbortSignal): Promise<{ readonly status: string; readonly generationId?: string; readonly value?: string }>;
  startUpdate(request: { readonly attemptId: string; readonly candidate: CandidateDescription }):
    | { readonly status: "started" | "replayed"; readonly handle: { readonly completion: Promise<UpdateSnapshot>; readonly inspect: () => UpdateSnapshot; readonly reconcile: () => Promise<UpdateSnapshot> } }
    | { readonly status: "refused"; readonly reason: string };
  inspect(): { readonly closed: boolean; readonly ownershipReleased: boolean; readonly retainedPredecessors: number;
    readonly generations: readonly { readonly generationId: string; readonly pendingWork: number; readonly retained: boolean }[] };
  close(): Promise<{ readonly complete: boolean }>;
}
interface JoinOptions {
  readonly domainId: string;
  readonly authority: {
    readonly read: () => { readonly domainId: string; readonly head: { readonly generationId: string; readonly revision: string }; readonly basis: string };
    readonly publish: (request: PublicationRequest) => Promise<PublicationResult>;
    readonly lookup: (request: PublicationRequest) => Promise<ReceiptLookup>;
  };
  readonly compatibility: { readonly check: (input: { readonly candidate: CandidateDescription; readonly current: { readonly domainId: string; readonly head: { readonly generationId: string; readonly revision: string }; readonly basis: string } }) =>
    | { readonly status: "compatible" }
    | { readonly status: "refused"; readonly reason: string } };
  readonly preparation: { readonly open: (context: { readonly request: { readonly attemptId: string; readonly candidate: CandidateDescription } }) => {
    readonly prepare: () => Promise<{ readonly invoke: (context: unknown, input: ManifestSummaryInput, signal: AbortSignal) => Promise<string> }>;
    readonly close: () => Promise<{ readonly complete: true; readonly settled: true; readonly debts: readonly [] }>;
  } };
  readonly initial: {
    readonly candidate: CandidateDescription;
    readonly invoke: (context: unknown, input: ManifestSummaryInput, signal: AbortSignal) => Promise<string>;
    readonly release: () => Promise<{ readonly complete: true; readonly settled: true; readonly debts: readonly [] }>;
  };
  readonly limits: { readonly maxAttempts: number; readonly maxCandidates: number; readonly maxRetainedPredecessors: number; readonly maxActiveWork: number };
  readonly adoption: { readonly args: readonly [ManifestSummaryInput, AbortSignal]; readonly accept: (value: string) => boolean };
}
export interface ManifestSummaryInput { readonly name: string; readonly workspace: string; readonly agentProfileVersion: string; readonly runPolicySnapshot: string; readonly roleKey?: string; readonly createdAt: string }
export interface ManifestContext { readonly tenantId: string; readonly projectId: string; readonly principalId: string }
export interface ManifestRecord extends ManifestSummaryInput { readonly instructionRef: string; readonly workSnapshotRef?: string }
export interface ManifestAuthorization {
  assertAuthorized(context: ManifestContext, action: "context.read" | "context.seed", resource: string): Promise<void>;
}
interface ManifestApi {
  getManifest(context: ManifestContext, input: { readonly name: string }): Promise<ManifestRecord>;
}
interface ManifestFeature {
  readonly api: ManifestApi;
  migrate(): Promise<void>;
  seedManifest(context: ManifestContext, manifest: ManifestRecord): Promise<void>;
}
interface ManifestSummaryUseCase {
  (context: ManifestContext, input: { readonly name: string }, invocation: { readonly signal: AbortSignal; readonly authorization: ManifestAuthorization }): Promise<string>;
}
interface ManifestSummaryFormatter {
  summarize(input: ManifestSummaryInput, request: { signal: AbortSignal }): Promise<string>;
}
interface ManifestSummaryModule {
  createManifestSummary(dependencies: {
    readonly manifests: ManifestApi;
    readonly formatter: ManifestSummaryFormatter;
  }): ManifestSummaryUseCase;
}
interface InstalledConsumerModule {
  createInstalledLmuRuntime(options: JoinOptions): Runtime;
  createConciseFormatter(): unknown;
  createLinesFormatter(): unknown;
}
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
function isInstalledConsumer(value: unknown): value is InstalledConsumerModule {
  return record(value) && typeof value.createInstalledLmuRuntime === "function"
    && typeof value.createConciseFormatter === "function" && typeof value.createLinesFormatter === "function";
}
function isManifestSummaryFormatter(value: unknown): value is ManifestSummaryFormatter {
  return record(value) && typeof value.summarize === "function";
}
function isManifestFeatureModule(value: unknown): value is ManifestFeatureModule {
  return record(value) && typeof value.createSandboxManifestFeature === "function";
}
function isManifestSummaryModule(value: unknown): value is ManifestSummaryModule {
  return record(value) && typeof value.createManifestSummary === "function";
}
interface ManifestFeatureModule {
  createSandboxManifestFeature(options: {
    readonly orm: unknown;
    readonly migrationPool: unknown;
    readonly authorization: ManifestAuthorization;
    readonly nextId?: () => string;
  }): ManifestFeature;
}

export async function loadManifestSummaryConsumer(consumerRoot: string) {
  const bridgeEntry = join(consumerRoot, "dist/lmu-typecheck.js");
  const installed: unknown = await import(pathToFileURL(bridgeEntry).href);
  if (!isInstalledConsumer(installed)) {
    throw new Error("Installed consumer has no qualified public LMU and formatter bridge");
  }
  const concise = installed.createConciseFormatter();
  const lines = installed.createLinesFormatter();
  if (!isManifestSummaryFormatter(concise) || !isManifestSummaryFormatter(lines)) {
    throw new Error("Installed consumer returned an invalid formatter");
  }
  const repositoryRoot = join(dirname(fileURLToPath(import.meta.url)), "../../../../");
  // These are same-repository private feature seams, not a new product export.
  const featureFactoryEntry = join(repositoryRoot, "packages/contexts/agent-context/dist/features/sandbox-manifest/composition/feature-module-factory.js");
  const manifestSummaryEntry = join(repositoryRoot, "packages/contexts/agent-context/dist/features/sandbox-manifest/application/create-manifest-summary.js");
  const featureModule: unknown = await import(pathToFileURL(featureFactoryEntry).href);
  const manifestSummaryModule: unknown = await import(pathToFileURL(manifestSummaryEntry).href);
  if (!isManifestFeatureModule(featureModule) || !isManifestSummaryModule(manifestSummaryModule)) {
    throw new Error("Built Manifest feature or summary candidate is unavailable");
  }
  return { installed, concise, lines, featureModule, manifestSummaryModule };
}
