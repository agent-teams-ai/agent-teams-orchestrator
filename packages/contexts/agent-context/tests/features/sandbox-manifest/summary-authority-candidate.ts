import { SandboxManifestError } from "../../../dist/features/sandbox-manifest/application/api.js";
import type { ManifestAuthorization } from "../../../dist/features/sandbox-manifest/application/ports/manifest-store.js";

// Private TEST vocabulary for OD-012 semantics at the existing Agent Context port.
// These shapes, arbitrary clock ticks and synthetic observations are not an
// admitted wire schema, provider, authentication proof, grant ledger or presence flow.
export interface CandidateBinding {
  readonly invocationId: string;
  readonly receiverId: string;
  readonly targetId: string;
  readonly targetGeneration: bigint;
  readonly authorityId: string;
  readonly authorityIncarnation: string;
  readonly principalKind: "human" | "workload";
  readonly principalId: string;
  readonly actorId: string;
  readonly clientId: string;
  readonly tenantId: string;
  readonly projectId: string;
  readonly resource: string;
  readonly action: "context.read" | "context.seed";
}

export interface CandidateEvidence {
  readonly principalBindingRevision: bigint;
  readonly membershipPeriodId: string;
  readonly membershipRevision: bigint;
  readonly grantId: string;
  readonly grantRevision: bigint;
  readonly scopeBindingRevision: bigint;
  readonly policyRevision: bigint;
  readonly projectionModel: string;
}

export interface CandidateInvocation {
  readonly binding: CandidateBinding;
  readonly clockId: string;
  readonly proofDeadline: bigint;
  readonly invocationDeadline: bigint;
  readonly maximumReadAge: bigint;
  readonly clockUncertainty: bigint;
}

interface TimedObservation {
  readonly clockId: string;
  readonly observedAt: bigint;
  readonly validUntil: bigint;
}

export interface CandidateAllow extends TimedObservation {
  readonly outcome: "allow";
  readonly binding: CandidateBinding;
  readonly source: CandidateEvidence;
  readonly projection: CandidateEvidence;
}

export interface CandidateCurrent extends TimedObservation {
  // The configured source affirms its own current authorization predicate.
  // This consumer does not derive or mutate that predicate from account labels.
  readonly outcome: "current-allow";
  readonly binding: CandidateBinding;
  readonly evidence: CandidateEvidence;
}

export interface CandidateRefusal {
  readonly outcome: "deny" | "insufficient-proof" | "stale" | "indeterminate" | "unavailable" | "unsupported";
}

export interface CandidateDependencies {
  readonly trusted: CandidateInvocation;
  readonly clock: () => { readonly id: string; readonly tick: bigint };
  readonly decide: (request: CandidateBinding) => Promise<CandidateAllow | CandidateRefusal>;
  readonly current: (request: CandidateBinding) => Promise<CandidateCurrent | CandidateRefusal>;
}

function refuse(outcome: CandidateRefusal["outcome"]): never {
  const code = outcome === "unavailable" || outcome === "indeterminate" ? "UNAVAILABLE" : "PERMISSION_DENIED";
  throw new SandboxManifestError(code, "TEST summary authority refused");
}

function assertBinding(reply: CandidateBinding, expected: CandidateBinding): void {
  if (
    reply.invocationId !== expected.invocationId ||
    reply.receiverId !== expected.receiverId ||
    reply.targetId !== expected.targetId ||
    reply.targetGeneration !== expected.targetGeneration ||
    reply.authorityId !== expected.authorityId ||
    reply.authorityIncarnation !== expected.authorityIncarnation ||
    reply.principalKind !== expected.principalKind ||
    reply.principalId !== expected.principalId ||
    reply.actorId !== expected.actorId ||
    reply.clientId !== expected.clientId ||
    reply.tenantId !== expected.tenantId ||
    reply.projectId !== expected.projectId ||
    reply.resource !== expected.resource ||
    reply.action !== expected.action
  ) {
    refuse("deny");
  }
}

function assertEvidence(left: CandidateEvidence, right: CandidateEvidence): void {
  if (
    left.principalBindingRevision !== right.principalBindingRevision ||
    left.membershipPeriodId !== right.membershipPeriodId ||
    left.membershipRevision !== right.membershipRevision ||
    left.grantId !== right.grantId ||
    left.grantRevision !== right.grantRevision ||
    left.scopeBindingRevision !== right.scopeBindingRevision ||
    left.policyRevision !== right.policyRevision ||
    left.projectionModel !== right.projectionModel
  ) {
    refuse("stale");
  }
}

async function observe<T>(operation: () => Promise<T>): Promise<T> {
  try {
    // The provider retains no reference to the observation used after later awaits.
    return structuredClone(await operation());
  } catch {
    return refuse("unavailable");
  }
}

export function createSummaryAuthorityCandidate(dependencies: CandidateDependencies): ManifestAuthorization {
  const { decide, current, clock } = dependencies;
  const trusted = Object.freeze({
    ...structuredClone(dependencies.trusted),
    binding: Object.freeze(structuredClone(dependencies.trusted.binding)),
  });
  const original = trusted.binding;
  let lastClockTick = 0n;

  function now(startedAt: bigint): bigint {
    const reading = clock();
    if (
      reading.id !== trusted.clockId || reading.tick < startedAt || reading.tick < lastClockTick ||
      trusted.maximumReadAge <= 0n || trusted.clockUncertainty < 0n ||
      reading.tick + trusted.clockUncertainty >= trusted.proofDeadline ||
      reading.tick + trusted.clockUncertainty >= trusted.invocationDeadline
    ) {
      refuse("stale");
    }
    lastClockTick = reading.tick;
    return reading.tick;
  }

  function assertTime(observation: TimedObservation, startedAt: bigint, finalTick: bigint): void {
    if (
      observation.clockId !== trusted.clockId ||
      observation.observedAt < startedAt || observation.observedAt > finalTick ||
      observation.validUntil <= observation.observedAt ||
      finalTick + trusted.clockUncertainty >= observation.validUntil ||
      finalTick - observation.observedAt + trusted.clockUncertainty > trusted.maximumReadAge
    ) {
      refuse("stale");
    }
  }

  return {
    async assertAuthorized(context, action, resource) {
      if (
        original.action !== "context.read" || action !== "context.read" ||
        original.principalKind !== "human" || original.actorId !== original.principalId ||
        context.principalId !== original.principalId || context.tenantId !== original.tenantId ||
        context.projectId !== original.projectId || resource !== original.resource
      ) {
        refuse("deny");
      }
      const startedAt = now(0n);
      const decision = await observe(() => decide(original));
      if (decision.outcome !== "allow") {
        refuse(decision.outcome);
      }
      assertBinding(decision.binding, original);
      assertEvidence(decision.source, decision.projection);
      assertTime(decision, startedAt, now(startedAt));

      // A graph allow is not proof that its source facts remain current.
      // This is a separate source observation, not a cross-owner atomic commit.
      const source = await observe(() => current(original));
      if (source.outcome !== "current-allow") {
        refuse(source.outcome);
      }
      assertBinding(source.binding, original);
      assertEvidence(decision.source, source.evidence);
      const finalTick = now(startedAt);
      assertTime(decision, startedAt, finalTick);
      assertTime(source, startedAt, finalTick);
    },
  };
}
