function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// The native supervisor must not turn an empty, skipped-only or failed child
// report into successful evidence merely because the process exited zero.
export function assertNativeResult(candidate: 'openworkflow' | 'dbos' | 'temporal', value: unknown): void {
  if (isRecord(value)) {
    if (candidate === 'temporal') {
      if (value.allExecutedScenariosPassed === true && !('error' in value) && !('failedAt' in value) &&
        isRecord(value.scenarios) && Object.values(value.scenarios).some((entry) => isRecord(entry) && entry.pass === true) &&
        Object.values(value.scenarios).every((entry) => isRecord(entry) && entry.pass !== false)) {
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
