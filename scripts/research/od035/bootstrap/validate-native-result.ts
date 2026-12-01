// Research-only scenario census. A successful process must report the whole
// declared matrix, with only the explicit native-Windows suspension skips.
export const nativeScenarioNames = {
  openworkflow: [
    'raw-early-signal-is-lost-negative-control',
    'approval-commit-before-wait-durable-timeout-rechecks',
    'approval-COMMIT-process-dies-before-signal-recovered-with-no-send',
    'supported-recurring-reconciliation-after-worker-outage',
    'recurring-schedule-rejects-versioned-workflow-negative-control',
    'duplicate-approval-and-command-receipt',
    'SIGKILL-after-business-commit-before-engine-checkpoint',
    'durable-timer-SIGKILL-restart',
    'pending-approval-compatible-code-named-step-identity',
    'pending-approval-explicit-incompatible-version-routes-N-and-Nminus1',
    'unsafe-step-rename-same-version-negative-control',
    'cancel-parked-run-before-late-approval',
    'cancel-active-callback-requires-business-cutoff',
    'SIGSTOP-predecessor-lease-takeover-resume-fencing',
    'waiting-workflows-free-concurrency-slot-control-progress',
    'pending-backlog-delays-awakened-control-negative-control',
    'process-readiness-and-RSS-sample',
    '1000-total-step-attempt-limit-negative-control',
  ],
  dbos: [
    'early-and-duplicate-approval',
    'feature-approval-commit-before-send-requires-durable-outbox-dispatch',
    'sigkill-after-business-commit-before-engine-checkpoint',
    'durable-timer-sigkill-restart',
    'default-hash-compatible-code-update-does-not-auto-recover',
    'explicit-compatible-version-code-update-recovers-pending-approval',
    'unpatched-incompatible-change-rejected',
    'supported-patch-incompatible-change-recovers-old-and-runs-new',
    'cancel-durable-wait-then-late-approval-and-restart',
    'least-privilege-runtime-denies-ddl',
    'bounded-pool-under-many-durable-waits-control-remains-responsive',
    'waiting-queue-saturation-and-reserved-control-queue',
    'supported-history-delete-keeps-feature-state-and-receipts',
    'paused-predecessor-replacement-resume-same-receipt',
    'paused-predecessor-replacement-resume-feature-generation-fence',
  ],
  temporal: [
    'leastPrivilegeRuntime',
    'earlyAndDuplicateApproval',
    'approvalCommitWithoutSignal',
    'boundedWorkersWith80DurableWaits',
    'workerSigkillAfterBusinessCommitBeforeEngineCheckpoint',
    'timerThroughWorkerAndFullServiceSigkillRestart',
    'pendingApprovalCompatiblePatchedWorkerUpdate',
    'newWorkflowUsesV2Patch',
    'incompatibleWorkflowUpdateNegativeAndRecovery',
    'cancelPendingApproval',
    'pausedPredecessorAfterReplacement',
  ],
} as const;

type Candidate = keyof typeof nativeScenarioNames;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isWindowsSkip(candidate: Candidate, name: string, host: NodeJS.Platform): boolean {
  return host === 'win32' && (
    (candidate === 'openworkflow' && name === 'SIGSTOP-predecessor-lease-takeover-resume-fencing') ||
    (candidate === 'dbos' && name.startsWith('paused-predecessor-replacement-resume-')) ||
    (candidate === 'temporal' && name === 'pausedPredecessorAfterReplacement')
  );
}

function hasSkipReason(value: Record<string, unknown>): boolean {
  return typeof value.reason === 'string' && value.reason.trim().length > 0;
}

// A zero exit, partial report, duplicate scenario or unexpected skip is not evidence.
export function assertNativeResult(candidate: Candidate, value: unknown, host: NodeJS.Platform = process.platform): void {
  const remaining = new Set<string>(nativeScenarioNames[candidate]);
  if (isRecord(value)) {
    if (candidate === 'temporal') {
      if (value.allExecutedScenariosPassed === true && !('error' in value) && !('failedAt' in value) &&
        isRecord(value.scenarios)) {
        const { resourceSnapshot, ...scenarios } = value.scenarios;
        if (isRecord(resourceSnapshot) && !('pass' in resourceSnapshot) && !('executed' in resourceSnapshot) &&
          Object.entries(scenarios).every(([name, entry]) => {
            if (!remaining.delete(name) || !isRecord(entry)) { return false; }
            if (isWindowsSkip(candidate, name, host)) {
              return !('pass' in entry) && entry.executed === false && hasSkipReason(entry);
            }
            return entry.pass === true && (entry.executed === undefined || entry.executed === true);
          }) && remaining.size === 0) { return; }
      }
    } else {
      const rows = candidate === 'openworkflow' ? value.results : value.scenarios;
      const nameField = candidate === 'openworkflow' ? 'scenario' : 'name';
      const field = candidate === 'openworkflow' ? 'status' : 'outcome';
      const passed = candidate === 'openworkflow' ? 'passed' : 'pass';
      if (Array.isArray(rows) && rows.length === remaining.size && rows.every((entry: unknown) => {
        if (!isRecord(entry)) { return false; }
        const name = entry[nameField];
        if (typeof name !== 'string' || !remaining.delete(name)) { return false; }
        return isWindowsSkip(candidate, name, host)
          ? entry[field] === 'skipped' && hasSkipReason(entry)
          : entry[field] === passed;
      }) && remaining.size === 0) {
        if (candidate === 'openworkflow') { return; }
        // DBOS writes intermediate snapshots after every scenario, before finalization.
        const { finishedAt, summary } = value;
        const skipped = nativeScenarioNames.dbos.filter(name => isWindowsSkip('dbos', name, host)).length;
        if (typeof finishedAt === 'string' && finishedAt.trim().length > 0 &&
          isRecord(summary) && summary.passed === rows.length - skipped &&
          summary.failed === 0 && summary.skipped === skipped) { return; }
      }
    }
  }
  throw new Error(`${candidate} did not produce successful executed scenario evidence`);
}
