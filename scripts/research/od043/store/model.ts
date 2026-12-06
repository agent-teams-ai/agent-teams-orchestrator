/** Private OD-043 transaction experiment; these are not product authority or public SPI. */
export interface InstallationScope {
  readonly installationId: string;
  readonly tenantId: string;
  readonly projectId: string;
  readonly targetId: string;
  readonly sourceIncarnation: string;
}

export interface ExecutableReference {
  readonly generationId: string;
  readonly artifactDigest: string;
  readonly closureId: string;
  readonly contractId: string;
  readonly contractRevision: string;
}

export interface SelectedHead {
  readonly generationId: string;
  readonly revision: string;
}

export interface OwnerLease {
  readonly ownerId: string;
  readonly epoch: string;
}

export interface InstallationSnapshot {
  readonly scope: InstallationScope;
  readonly enabled: boolean;
  readonly removed: boolean;
  readonly enablementRevision: string;
  readonly owner: OwnerLease;
  readonly basis: string;
  readonly head: SelectedHead;
  readonly acquisitionId: string;
  readonly executable: ExecutableReference;
}

export interface AcquisitionSnapshot {
  readonly acquisitionId: string;
  readonly generationId: string;
  readonly owner: OwnerLease;
  readonly state: string;
  readonly originalCleanup: string | null;
  readonly latestCleanup: string | null;
  readonly recoveredHeadRevision: string | null;
}

/** The outer LMU adapter retains its original complete request as an opaque binding. */
export interface PublicationCommand {
  readonly attemptId: string;
  readonly acquisitionId: string;
  readonly originalRequest: string;
  readonly expectedHead: SelectedHead;
  readonly basis: string;
  readonly candidate: ExecutableReference;
}

export type DurableReceipt = {
  readonly status: "committed";
  readonly command: PublicationCommand;
  readonly previousHead: SelectedHead;
  readonly head: SelectedHead;
} | {
  readonly status: "rejected";
  readonly command: PublicationCommand;
  readonly previousHead: SelectedHead;
  readonly reason: string;
};

export type PublicationObservation = DurableReceipt | {
  readonly status: "refused";
  readonly reason: "attempt-payload-mismatch";
} | {
  readonly status: "unknown";
};

export function captureScope(value: InstallationScope): InstallationScope {
  return Object.freeze({
    installationId: value.installationId,
    tenantId: value.tenantId,
    projectId: value.projectId,
    targetId: value.targetId,
    sourceIncarnation: value.sourceIncarnation,
  });
}

export function captureExecutable(value: ExecutableReference): ExecutableReference {
  return Object.freeze({
    generationId: value.generationId,
    artifactDigest: value.artifactDigest,
    closureId: value.closureId,
    contractId: value.contractId,
    contractRevision: value.contractRevision,
  });
}

export function captureCommand(value: PublicationCommand): PublicationCommand {
  return Object.freeze({
    attemptId: value.attemptId,
    acquisitionId: value.acquisitionId,
    originalRequest: value.originalRequest,
    expectedHead: Object.freeze({ generationId: value.expectedHead.generationId,
      revision: value.expectedHead.revision }),
    basis: value.basis,
    candidate: captureExecutable(value.candidate),
  });
}

export function commandBinding(command: PublicationCommand): string {
  return JSON.stringify([
    command.attemptId, command.acquisitionId, command.originalRequest,
    command.expectedHead.generationId, command.expectedHead.revision, command.basis,
    command.candidate.generationId, command.candidate.artifactDigest,
    command.candidate.closureId, command.candidate.contractId,
    command.candidate.contractRevision,
  ]);
}

export function scopeValues(scope: InstallationScope): readonly string[] {
  return [scope.installationId, scope.tenantId, scope.projectId,
    scope.targetId, scope.sourceIncarnation];
}
