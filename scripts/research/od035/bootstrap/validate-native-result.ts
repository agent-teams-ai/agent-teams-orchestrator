function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isTemporalEvidence(name: string, value: unknown): boolean {
  if (!isRecord(value)) { return false; }
  if (value.pass === true) { return value.executed !== false; }
  if ('pass' in value) { return false; }
  // Resource measurements are not scenarios; omitted scenarios must explicitly report a skip.
  return name === 'resourceSnapshot' || (value.executed === false && typeof value.reason === 'string' && value.reason.trim().length > 0);
}

// The native supervisor must not turn an empty, skipped-only or failed child
// report into successful evidence merely because the process exited zero.
export function assertNativeResult(candidate: 'openworkflow' | 'dbos' | 'temporal', value: unknown): void {
  if (isRecord(value)) {
    if (candidate === 'temporal') {
      if (value.allExecutedScenariosPassed === true && !('error' in value) && !('failedAt' in value) &&
        isRecord(value.scenarios) && Object.values(value.scenarios).some((entry) => isRecord(entry) && entry.pass === true) &&
        Object.entries(value.scenarios).every(([name, entry]) => isTemporalEvidence(name, entry))) {
        return;
      }
    } else {
      const rows = candidate === 'openworkflow' ? value.results : value.scenarios;
      const field = candidate === 'openworkflow' ? 'status' : 'outcome';
      const passed = candidate === 'openworkflow' ? 'passed' : 'pass';
      if (Array.isArray(rows) && rows.some((entry: unknown) => isRecord(entry) && entry[field] === passed) &&
        rows.every((entry: unknown) => isRecord(entry) && (entry[field] === passed || entry[field] === 'skipped'))) {
        return;
      }
    }
  }
  throw new Error(`${candidate} did not produce successful executed scenario evidence`);
}
