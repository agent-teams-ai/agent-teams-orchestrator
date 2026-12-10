import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { fixture, prepared, publication } from "./fixture.ts";

const consumerRoot = process.env.TEST_OD043_CONSUMER_ROOT;
assert.ok(consumerRoot, "The installed packed consumer root is required");
const conciseSha256 = process.env.TEST_OD043_CONCISE_SHA256;
const linesSha256 = process.env.TEST_OD043_LINES_SHA256;
const contractSha256 = process.env.TEST_OD043_CONTRACT_SHA256;
assert.ok(conciseSha256 !== undefined && /^[a-f0-9]{64}$/u.test(conciseSha256), "Concise archive digest is required");
assert.ok(linesSha256 !== undefined && /^[a-f0-9]{64}$/u.test(linesSha256), "Lines archive digest is required");
assert.ok(contractSha256 !== undefined && /^[a-f0-9]{64}$/u.test(contractSha256), "Contract archive digest is required");
const contractId = "@orchestrator-c6b/manifest-summary-contract";
const contractRevision = "0.0.0";
const closureId = (archiveSha256: string) => `sha256:${archiveSha256}:contract:${contractSha256}`;
const candidateDigests = new Map([["A", conciseSha256], ["B", linesSha256]]);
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
interface UpdateSnapshot { readonly publication: { readonly status: string }; readonly adoption: { readonly status: string } }
interface Runtime {
  invoke(input: ManifestSummaryInput, signal: AbortSignal): Promise<{ readonly status: string; readonly generationId?: string; readonly value?: string }>;
  startUpdate(request: { readonly attemptId: string; readonly candidate: CandidateDescription }):
    | { readonly status: "started" | "replayed"; readonly handle: { readonly completion: Promise<UpdateSnapshot>; readonly reconcile: () => Promise<UpdateSnapshot> } }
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
  readonly compatibility: { readonly check: (input: { readonly candidate: CandidateDescription; readonly current: { readonly domainId: string; readonly head: { readonly generationId: string; readonly revision: string }; readonly basis: string } }) => { readonly status: "compatible" } };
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
const lmu = await import(pathToFileURL(lmuEntry).href) as { createUpdateRuntime(options: JoinOptions): Runtime };
const conciseModule = await import(pathToFileURL(conciseEntry).href) as { createFormatter(): { summarize(input: ManifestSummaryInput, request: { signal: AbortSignal }): Promise<string> } };
const linesModule = await import(pathToFileURL(linesEntry).href) as { createFormatter(): { summarize(input: ManifestSummaryInput, request: { signal: AbortSignal }): Promise<string> } };
const concise = conciseModule.createFormatter();
const lines = linesModule.createFormatter();
interface ManifestSummaryInput { readonly name: string; readonly workspace: string; readonly agentProfileVersion: string; readonly runPolicySnapshot: string; readonly roleKey?: string; readonly createdAt: string }
const input: ManifestSummaryInput = Object.freeze({
  name: "tenants/TEST_tenant/projects/TEST_project/contextManifests/LMU_join",
  workspace: "workspaces/main",
  agentProfileVersion: "profiles/reviewer/4",
  runPolicySnapshot: "policies/readonly/2",
  roleKey: "reviewer",
  createdAt: "2026-12-10T13:00:00Z",
});
const controller = new AbortController();
const domainId = "od043:manifest-summary:TEST-installation";
const artifact = (generationId: string, digest: string) => ({
  generationId,
  closureId: closureId(digest),
  contract: { id: contractId, revision: contractRevision },
  profile: "cooperative-operation-v1" as const,
});
const held = Promise.withResolvers<void>();
const started = Promise.withResolvers<void>();
const expectedB = await lines.summarize(input, { signal: controller.signal });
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
    compatibility: { check: () => ({ status: "compatible" }) },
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
            return { invoke: async (_context: unknown, value: ManifestSummaryInput, signal: AbortSignal) => lines.summarize(value, { signal }) };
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
        started.resolve();
        await held.promise;
        return concise.summarize(value, { signal });
      },
      async release() {
        initialClosed = true;
        return { complete: true as const, settled: true as const, debts: [] as const };
      },
    },
    limits: { maxAttempts: 2, maxCandidates: 2, maxRetainedPredecessors: 1, maxActiveWork: 4 },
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
  const mismatch = runtime.startUpdate({ attemptId: "replace-A-with-B", candidate: { ...artifact("B", linesSha256), closureId: "changed" } });
  assert.deepEqual(mismatch, { status: "refused", reason: "attempt-payload-mismatch" });
  let durableReceipt: Awaited<ReturnType<typeof store.lookup>> | undefined;
  for (let attempt = 0; attempt < 250; attempt += 1) {
    if (publishedCommand !== undefined && lastPublicationStatus !== undefined) {
      durableReceipt = await store.lookup(publishedCommand);
      if (durableReceipt.status !== "unknown") { break; }
    }
    await new Promise<void>(resolve => setTimeout(resolve, 20));
  }
  if (durableReceipt?.status !== "committed" || publishedCommand === undefined) {
    const current = await store.read();
    throw new Error(`LMU PostgreSQL publication did not produce its original receipt: publish=${lastPublicationStatus ?? "pending"}, lookup=${durableReceipt?.status ?? "pending"}, head=${current.head.generationId}`);
  }
  const reconciled = await handle.reconcile();
  if (reconciled.publication.status !== "committed") {
    throw new Error(`LMU coordinator could not reconcile the original PostgreSQL receipt: ${reconciled.publication.status}`);
  }
  assert.equal(durableReceipt.head.generationId, "B");
  let updateSnapshot = handle.inspect();
  for (let attempt = 0; attempt < 250
    && (updateSnapshot.publication.status !== "committed" || updateSnapshot.adoption.status !== "observed"); attempt += 1) {
    await new Promise<void>(resolve => setTimeout(resolve, 20));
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
  held.resolve();
  const resultA = await inFlightA;
  assert.equal(resultA.status, "returned");
  assert.equal(resultA.generationId, "A");
  assert.equal(resultA.value, await concise.summarize(input, { signal: controller.signal }));
  const completion = await handle.completion;
  assert.equal(completion.publication.status, "committed");
  assert.equal(completion.adoption.status, "observed");
  const closed = await runtime.close();
  assert.equal(closed.complete, true);
  assert.equal(initialClosed, true);
  const final = runtime.inspect();
  assert.equal(final.closed, true);
  assert.equal(final.ownershipReleased, true);
  const durable = await store.read();
  assert.equal(durable.head.generationId, "B");
  assert.equal(durable.executable.artifactDigest, linesSha256);
  assert.equal(durable.executable.closureId, closureId(linesSha256));
  console.log(`OD043_LMU_JOIN_RESULT ${JSON.stringify({
    profile: "private-test",
    durableHead: durable.head,
    durableExecutableDigest: durable.executable.artifactDigest,
    durableReceipt: durableReceipt.status,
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
  held.resolve();
  try {
    if (runtime !== undefined) {
      await runtime.close();
    }
  } finally {
    await host.close();
  }
}
