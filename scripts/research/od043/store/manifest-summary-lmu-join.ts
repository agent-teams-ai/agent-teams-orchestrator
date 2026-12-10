import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { executable, fixture, prepared, publication } from "./fixture.ts";

const consumerRoot = process.env.TEST_OD043_CONSUMER_ROOT;
assert.ok(typeof consumerRoot === "string" && consumerRoot.length > 0, "The installed packed consumer root is required");
const conciseSha256 = process.env.TEST_OD043_CONCISE_SHA256;
const linesSha256 = process.env.TEST_OD043_LINES_SHA256;
const contractSha256 = process.env.TEST_OD043_CONTRACT_SHA256;
assert.ok(conciseSha256 !== undefined && /^[a-f0-9]{64}$/u.test(conciseSha256), "Concise archive digest is required");
assert.ok(linesSha256 !== undefined && /^[a-f0-9]{64}$/u.test(linesSha256), "Lines archive digest is required");
assert.ok(contractSha256 !== undefined && /^[a-f0-9]{64}$/u.test(contractSha256), "Contract archive digest is required");
const contractId = "@orchestrator-c6b/manifest-summary-contract";
const contractRevision = "0.0.0";
const closureId = (archiveSha256: string) => `sha256:${archiveSha256}:contract:${contractSha256}`;
const candidateDigests = new Map([["A", conciseSha256], ["B", linesSha256], ["B-incompatible", linesSha256]]);
function artifactDigest(candidate: CandidateDescription): string {
  const digest = candidateDigests.get(candidate.generationId);
  assert.ok(digest !== undefined, "Candidate must resolve to an installed formatter archive");
  assert.equal(candidate.closureId, closureId(digest), "Candidate closure must bind its exact formatter and contract archives");
  assert.equal(candidate.contract.id, contractId);
  assert.equal(candidate.contract.revision, contractRevision);
  return digest;
}
const lmuEntry = join(consumerRoot, "node_modules/live-module-updates/dist/index.js");
const conciseEntry = join(consumerRoot, "node_modules/@orchestrator-c6b/manifest-summary-concise/dist/index.js");
const linesEntry = join(consumerRoot, "node_modules/@orchestrator-c6b/manifest-summary-lines/dist/index.js");
const repositoryRoot = join(dirname(fileURLToPath(import.meta.url)), "../../../../");
const featureFactoryEntry = join(repositoryRoot, "packages/contexts/agent-context/dist/features/sandbox-manifest/composition/feature-module-factory.js");
const manifestSummaryEntry = join(repositoryRoot, "packages/contexts/agent-context/dist/features/sandbox-manifest/application/create-manifest-summary.js");
interface CandidateDescription {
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
interface Runtime {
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
interface ManifestSummaryInput { readonly name: string; readonly workspace: string; readonly agentProfileVersion: string; readonly runPolicySnapshot: string; readonly roleKey?: string; readonly createdAt: string }
interface ManifestContext { readonly tenantId: string; readonly projectId: string; readonly principalId: string }
interface ManifestRecord extends ManifestSummaryInput { readonly instructionRef: string; readonly workSnapshotRef?: string }
interface ManifestAuthorization {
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
interface FormatterFactoryModule { createFormatter(): unknown }
interface LmuModule { createUpdateRuntime(options: JoinOptions): Runtime }
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
function isLmuModule(value: unknown): value is LmuModule {
  return record(value) && typeof value.createUpdateRuntime === "function";
}
function isFormatterFactoryModule(value: unknown): value is FormatterFactoryModule {
  return record(value) && typeof value.createFormatter === "function";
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
function delay(milliseconds: number): Promise<undefined> {
  return new Promise(resolve => {
    setTimeout(() => resolve(undefined), milliseconds);
  });
}
const lmuLoaded: unknown = await import(pathToFileURL(lmuEntry).href);
if (!isLmuModule(lmuLoaded)) { throw new Error("Installed LMU archive has no public update runtime"); }
const lmu = lmuLoaded;
const conciseLoaded: unknown = await import(pathToFileURL(conciseEntry).href);
if (!isFormatterFactoryModule(conciseLoaded)) { throw new Error("Installed concise archive has no formatter factory"); }
const conciseCandidate = conciseLoaded.createFormatter();
if (!isManifestSummaryFormatter(conciseCandidate)) { throw new Error("Installed concise archive has an invalid formatter"); }
const concise = conciseCandidate;
const linesLoaded: unknown = await import(pathToFileURL(linesEntry).href);
if (!isFormatterFactoryModule(linesLoaded)) { throw new Error("Installed lines archive has no formatter factory"); }
const linesCandidate = linesLoaded.createFormatter();
if (!isManifestSummaryFormatter(linesCandidate)) { throw new Error("Installed lines archive has an invalid formatter"); }
const lines = linesCandidate;
const featureLoaded: unknown = await import(pathToFileURL(featureFactoryEntry).href);
if (!isManifestFeatureModule(featureLoaded)) { throw new Error("Built Manifest feature factory is unavailable"); }
const featureModule = featureLoaded;
const manifestSummaryLoaded: unknown = await import(pathToFileURL(manifestSummaryEntry).href);
if (!isManifestSummaryModule(manifestSummaryLoaded)) { throw new Error("Built Manifest summary candidate is unavailable"); }
const manifestSummaryModule = manifestSummaryLoaded;
interface ManifestFeatureModule {
  createSandboxManifestFeature(options: {
    readonly orm: unknown;
    readonly migrationPool: unknown;
    readonly authorization: ManifestAuthorization;
    readonly nextId?: () => string;
  }): ManifestFeature;
}
const manifestContext: ManifestContext = Object.freeze({
  tenantId: "TEST_tenant",
  projectId: "tenants/TEST_tenant/projects/TEST_project",
  principalId: "TEST_workload_principal",
});
const manifest: ManifestRecord = Object.freeze({
  name: `${manifestContext.projectId}/contextManifests/LMU_join`,
  workspace: `${manifestContext.projectId}/workspaces/main`,
  agentProfileVersion: `${manifestContext.projectId}/agentProfileVersions/reviewer-4`,
  runPolicySnapshot: `${manifestContext.projectId}/runPolicySnapshots/readonly-2`,
  roleKey: "reviewer",
  createdAt: "1735689600000",
  instructionRef: "TEST_private:instruction-reference",
  workSnapshotRef: "TEST_private:work-reference",
});
const input: ManifestSummaryInput = Object.freeze({
  name: manifest.name,
  workspace: manifest.workspace,
  agentProfileVersion: manifest.agentProfileVersion,
  runPolicySnapshot: manifest.runPolicySnapshot,
  ...(manifest.roleKey === undefined ? {} : { roleKey: manifest.roleKey }),
  createdAt: manifest.createdAt,
});
const controller = new AbortController();
const domainId = "od043:manifest-summary:TEST-installation";
const artifact = (generationId: string, digest: string) => ({
  generationId,
  closureId: closureId(digest),
  contract: { id: contractId, revision: contractRevision },
  profile: "cooperative-operation-v1" as const,
});
const held = Promise.withResolvers<undefined>();
const started = Promise.withResolvers<undefined>();
const host = await fixture();
let runtime: Runtime | undefined;
try {
  const { store, scope } = await host.installation("manifest-summary-lmu-join");
  const initialClosure = closureId(conciseSha256);
  await host.pools.owner.query(`
    UPDATE od043_extension_host.acquisitions
    SET artifact_digest = $2, closure_id = $3, contract_id = $4, contract_revision = $5
    WHERE installation_id = $1 AND acquisition_id = 'initial-A'
  `, [scope.installationId, conciseSha256, initialClosure, contractId, contractRevision]);
  await host.pools.owner.query(`
    UPDATE od043_extension_host.heads
    SET artifact_digest = $2, closure_id = $3, contract_id = $4, contract_revision = $5
    WHERE installation_id = $1
  `, [scope.installationId, conciseSha256, initialClosure, contractId, contractRevision]);
  let canonical = await store.read();
  assert.equal(canonical.executable.artifactDigest, conciseSha256);
  assert.equal(canonical.executable.closureId, initialClosure);
  const toHead = () => ({ generationId: canonical.head.generationId, revision: canonical.head.revision });
  const toAuthority = () => ({ domainId, head: toHead(), basis: canonical.basis });
  const initialOwner = canonical.owner;
  let initialClosed = false;
  let publishedCommand: ReturnType<typeof publication> | undefined;
  let lastPublicationStatus: string | undefined;
  let losePublicationResponse = true;
  let authorizationCalls = 0;
  const authorizationActions: Array<"context.read" | "context.seed"> = [];
  let deniedAtAuthorizationCall: number | undefined;
  const authorization: ManifestAuthorization = {
    async assertAuthorized(context, action, resource) {
      assert.equal(context.tenantId, manifestContext.tenantId);
      assert.equal(context.projectId, manifestContext.projectId);
      assert.equal(context.principalId, manifestContext.principalId);
      assert.equal(resource, manifest.name);
      authorizationActions.push(action);
      authorizationCalls += 1;
      if (authorizationCalls === deniedAtAuthorizationCall) {
        throw new Error("TEST authority revoked");
      }
    },
  };
  const orm = await host.createRuntimeOrm();
  const manifestFeature = featureModule.createSandboxManifestFeature({
    orm,
    migrationPool: host.pools.owner,
    authorization,
    nextId: () => "TEST_manifest_summary_outbox",
  });
  await manifestFeature.migrate();
  await host.pools.owner.query("GRANT USAGE ON SCHEMA agent_context TO test_runtime");
  await host.pools.owner.query("GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA agent_context TO test_runtime");
  await manifestFeature.seedManifest(manifestContext, manifest);
  assert.deepEqual(authorizationActions, ["context.seed"]);
  authorizationCalls = 0;
  authorizationActions.length = 0;
  const summarizeA = manifestSummaryModule.createManifestSummary({ manifests: manifestFeature.api, formatter: concise });
  const summarizeB = manifestSummaryModule.createManifestSummary({ manifests: manifestFeature.api, formatter: lines });
  const expectedA = await summarizeA(manifestContext, { name: manifest.name }, { signal: controller.signal, authorization });
  const expectedB = await summarizeB(manifestContext, { name: manifest.name }, { signal: controller.signal, authorization });
  assert.notEqual(expectedA, expectedB, "independent installed authors must retain distinct useful behavior");
  assert.deepEqual(await manifestFeature.api.getManifest(manifestContext, { name: manifest.name }), manifest);
  assert.ok(authorizationActions.includes("context.read"));
  runtime = lmu.createUpdateRuntime({
    domainId,
    authority: {
      read: toAuthority,
      async publish(request) {
        const command = {
          attemptId: request.attemptId,
          acquisitionId: `lmu-${request.attemptId}`,
          originalRequest: JSON.stringify([request.domainId, request.attemptId, request.candidate, request.expectedHead, request.basis]),
          expectedHead: request.expectedHead,
          basis: request.basis,
          candidate: {
            generationId: request.candidate.generationId,
            artifactDigest: artifactDigest(request.candidate),
            closureId: request.candidate.closureId,
            contractId: request.candidate.contract.id,
            contractRevision: request.candidate.contract.revision,
          },
        };
        publishedCommand = command;
        const receipt = await store.publish(initialOwner, command);
        canonical = await store.read();
        lastPublicationStatus = receipt.status;
        if (receipt.status === "committed" && losePublicationResponse) {
          losePublicationResponse = false;
          lastPublicationStatus = "committed-response-lost";
          throw new Error("TEST publication receipt lost after PostgreSQL commit");
        }
        if (receipt.status === "committed") {
          return { status: "committed", request, previousHead: receipt.previousHead, head: receipt.head };
        }
        if (receipt.status === "rejected") {
          return { status: "rejected", request, previousHead: receipt.previousHead, reason: receipt.reason };
        }
        if (receipt.status === "refused") {
          return { status: "refused", request, reason: receipt.reason };
        }
        return { status: "unknown" };
      },
      async lookup(request) {
        const command = {
          attemptId: request.attemptId,
          acquisitionId: `lmu-${request.attemptId}`,
          originalRequest: JSON.stringify([domainId, request.attemptId, request.candidate, request.expectedHead, request.basis]),
          expectedHead: request.expectedHead,
          basis: request.basis,
          candidate: {
            generationId: request.candidate.generationId,
            artifactDigest: artifactDigest(request.candidate),
            closureId: request.candidate.closureId,
            contractId: request.candidate.contract.id,
            contractRevision: request.candidate.contract.revision,
          },
        };
        const receipt = await store.lookup(command);
        if (receipt.status === "committed") {
          return { status: "known", receipt: { status: "committed", request, previousHead: receipt.previousHead, head: receipt.head } };
        }
        if (receipt.status === "rejected") {
          return { status: "known", receipt: { status: "rejected", request, previousHead: receipt.previousHead, reason: receipt.reason } };
        }
        return { status: "unknown" };
      },
    },
    compatibility: { check: ({ candidate }) => candidate.contract.id !== contractId
      || candidate.contract.revision !== contractRevision
      ? ({ status: "refused", reason: "incompatible-contract" })
      : ({ status: "compatible" }) },
    preparation: {
      open(context) {
        return {
          async prepare() {
            const command = publication(canonical, context.request.candidate.generationId, context.request.attemptId);
            assert.equal(await prepared(store, canonical, {
              ...command,
              acquisitionId: `lmu-${context.request.attemptId}`,
              candidate: {
                ...command.candidate,
                artifactDigest: artifactDigest(context.request.candidate),
                closureId: context.request.candidate.closureId,
                contractId: context.request.candidate.contract.id,
                contractRevision: context.request.candidate.contract.revision,
              },
            }), true);
            return { invoke: async (_context: unknown, value: ManifestSummaryInput, signal: AbortSignal) =>
              summarizeB(manifestContext, { name: value.name }, { signal, authorization }) };
          },
          async close() {
            return { complete: true as const, settled: true as const, debts: [] as const };
          },
        };
      },
    },
    initial: {
      candidate: artifact("A", conciseSha256),
      async invoke(_context: unknown, value: ManifestSummaryInput, signal: AbortSignal) {
        started.resolve(undefined);
        await held.promise;
        return summarizeA(manifestContext, { name: value.name }, { signal, authorization });
      },
      async release() {
        initialClosed = true;
        return { complete: true as const, settled: true as const, debts: [] as const };
      },
    },
    limits: { maxAttempts: 3, maxCandidates: 2, maxRetainedPredecessors: 1, maxActiveWork: 4 },
    adoption: { args: [input, controller.signal], accept: value => value === expectedB },
  });

  const inFlightA = runtime.invoke(input, controller.signal);
  await started.promise;
  const update = runtime.startUpdate({ attemptId: "replace-A-with-B", candidate: artifact("B", linesSha256) });
  if (update.status !== "started") {
    throw new Error(`Expected update to start, received ${update.status}`);
  }
  const handle = update.handle;
  const replay = runtime.startUpdate({ attemptId: "replace-A-with-B", candidate: artifact("B", linesSha256) });
  if (replay.status !== "replayed" || replay.handle !== handle) {
    throw new Error("Identical update retry did not return the original handle");
  }
  const incompatible = runtime.startUpdate({ attemptId: "reject-incompatible-B", candidate: {
    ...artifact("B-incompatible", linesSha256),
    contract: { id: contractId, revision: "0.0.1" },
  } });
  if (incompatible.status !== "started") {
    throw new Error(`Expected incompatible candidate to be evaluated, received ${incompatible.status}`);
  }
  const incompatibleResult = await incompatible.handle.completion;
  assert.equal(incompatibleResult.planning.status, "refused");
  assert.equal(incompatibleResult.planning.reason, "incompatible-contract");
  assert.equal(incompatibleResult.publication.status, "not-requested");
  assert.equal(runtime.inspect().generations.some(generation => generation.generationId === "B-incompatible"), false);
  const mismatch = runtime.startUpdate({ attemptId: "replace-A-with-B", candidate: { ...artifact("B", linesSha256), closureId: "changed" } });
  assert.deepEqual(mismatch, { status: "refused", reason: "attempt-payload-mismatch" });
  let durableReceipt: Awaited<ReturnType<typeof store.lookup>> | undefined;
  for (let attempt = 0; attempt < 250; attempt += 1) {
    if (publishedCommand !== undefined && lastPublicationStatus !== undefined) {
      durableReceipt = await store.lookup(publishedCommand);
      if (durableReceipt.status !== "unknown") { break; }
    }
    await delay(20);
  }
  if (durableReceipt?.status !== "committed" || publishedCommand === undefined) {
    const current = await store.read();
    throw new Error(`LMU PostgreSQL publication did not produce its original receipt: publish=${lastPublicationStatus ?? "pending"}, lookup=${durableReceipt?.status ?? "pending"}, head=${current.head.generationId}`);
  }
  assert.equal(lastPublicationStatus, "committed-response-lost");
  const reconciled = await handle.reconcile();
  if (reconciled.publication.status !== "committed") {
    throw new Error(`LMU coordinator could not reconcile the original PostgreSQL receipt: ${reconciled.publication.status}`);
  }
  assert.equal(durableReceipt.head.generationId, "B");
  let updateSnapshot = handle.inspect();
  for (let attempt = 0; attempt < 250
    && (updateSnapshot.publication.status !== "committed" || updateSnapshot.adoption.status !== "observed"); attempt += 1) {
    await delay(20);
    updateSnapshot = handle.inspect();
  }
  assert.equal(updateSnapshot.publication.status, "committed");
  assert.equal(updateSnapshot.adoption.status, "observed");
  const stateWithA = runtime.inspect();
  assert.equal(stateWithA.retainedPredecessors, 1);
  assert.ok(stateWithA.generations.some(generation => generation.generationId === "A" && generation.retained && generation.pendingWork === 1));
  const resultB = await runtime.invoke(input, controller.signal);
  assert.equal(resultB.status, "returned");
  assert.equal(resultB.generationId, "B");
  assert.equal(resultB.value, expectedB);
  const disabled = await store.setEnablement(initialOwner, "disabled");
  assert.ok(disabled);
  canonical = disabled;
  assert.equal(disabled.enabled, false);
  const disabledCommand = publication(disabled, "C", "after-disable");
  assert.equal(await store.stage(disabled.owner, disabledCommand.candidate, disabledCommand.acquisitionId), false);
  const disabledReceipt = await store.publish(disabled.owner, disabledCommand);
  assert.equal(disabledReceipt.status, "rejected");
  assert.equal(disabledReceipt.reason, "installation-disabled");
  const removed = await store.setEnablement(disabled.owner, "removed");
  assert.ok(removed);
  canonical = removed;
  assert.equal(removed.enabled, false);
  assert.equal(removed.removed, true);
  const removedCommand = publication(removed, "D", "after-remove");
  assert.equal(await store.stage(removed.owner, removedCommand.candidate, removedCommand.acquisitionId), false);
  const removedReceipt = await store.publish(removed.owner, removedCommand);
  assert.equal(removedReceipt.status, "rejected");
  assert.equal(removedReceipt.reason, "installation-disabled");
  held.resolve(undefined);
  const resultA = await inFlightA;
  assert.equal(resultA.status, "returned");
  assert.equal(resultA.generationId, "A");
  assert.equal(resultA.value, expectedA);
  const completion = await handle.completion;
  assert.equal(completion.publication.status, "committed");
  assert.equal(completion.adoption.status, "observed");
  const closed = await runtime.close();
  assert.equal(closed.complete, true);
  assert.equal(initialClosed, true);
  const final = runtime.inspect();
  assert.equal(final.closed, true);
  assert.equal(final.ownershipReleased, true);
  authorizationCalls = 0;
  authorizationActions.length = 0;
  deniedAtAuthorizationCall = 3;
  await assert.rejects(
    summarizeB(manifestContext, { name: manifest.name }, { signal: controller.signal, authorization }),
    (error: unknown) => error !== null && typeof error === "object" && "code" in error && error.code === "UNAVAILABLE",
  );
  assert.equal(authorizationCalls, 3, "revocation at final disclosure must prevent returning the formatter result");
  assert.deepEqual(authorizationActions, ["context.read", "context.read", "context.read"]);
  deniedAtAuthorizationCall = undefined;
  authorizationCalls = 0;
  authorizationActions.length = 0;
  const cancelController = new AbortController();
  const cancellingSummary = manifestSummaryModule.createManifestSummary({
    manifests: manifestFeature.api,
    formatter: { async summarize(value, request) {
      cancelController.abort();
      return lines.summarize(value, request);
    } },
  });
  await assert.rejects(
    cancellingSummary(manifestContext, { name: manifest.name }, { signal: cancelController.signal, authorization }),
    { name: "AbortError" },
  );
  assert.equal(authorizationCalls, 2, "cancellation during formatting must prevent final disclosure");
  assert.deepEqual(authorizationActions, ["context.read", "context.read"]);
  await host.restart();
  const restartedStore = host.store(scope);
  const durable = await restartedStore.read();
  assert.equal(durable.head.generationId, "B");
  assert.equal(durable.executable.artifactDigest, linesSha256);
  assert.equal(durable.executable.closureId, closureId(linesSha256));
  assert.equal(durable.enabled, false);
  assert.equal(durable.removed, true);
  assert.deepEqual(await restartedStore.lookup(publishedCommand), durableReceipt);
  assert.deepEqual(await restartedStore.lookup(disabledCommand), disabledReceipt);
  assert.deepEqual(await restartedStore.lookup(removedCommand), removedReceipt);
  assert.equal(await restartedStore.stage(durable.owner, executable("E"), "after-restart"), false);
  const restartedOrm = await host.createRuntimeOrm();
  const restartedFeature = featureModule.createSandboxManifestFeature({
    orm: restartedOrm,
    migrationPool: host.pools.owner,
    authorization,
    nextId: () => "TEST_manifest_summary_outbox_after_restart",
  });
  assert.deepEqual(await restartedFeature.api.getManifest(manifestContext, { name: manifest.name }), manifest);
  const outboxCount = await host.pools.owner.query<{ count: string }>("SELECT count(*)::text AS count FROM agent_context.outbox");
  assert.equal(outboxCount.rows[0]?.count, "1");
  console.log(`OD043_LMU_JOIN_RESULT ${JSON.stringify({
    profile: "private-test",
    durableHead: durable.head,
    durableExecutableDigest: durable.executable.artifactDigest,
    durableReceipt: durableReceipt.status,
    disabledReceipt: disabledReceipt.status,
    removedReceipt: removedReceipt.status,
    afterRestartRemoved: durable.removed,
    manifestSurvivedRestart: true,
    candidateArchives: { A: conciseSha256, B: linesSha256, contract: contractSha256 },
    oldInvocation: resultA.generationId,
    newInvocation: resultB.generationId,
    heldACompletedAfterB: true,
    adoption: completion.adoption.status,
    retention: stateWithA.retainedPredecessors,
    ownershipReleased: final.ownershipReleased,
    productionAdmission: false,
  })}`);
} finally {
  held.resolve(undefined);
  try {
    if (runtime !== undefined) {
      await runtime.close();
    }
  } finally {
    await host.close();
  }
}
