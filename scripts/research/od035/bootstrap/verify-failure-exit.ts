import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { assertNativeResult, nativeScenarioNames } from './validate-native-result.ts';

const ow = nativeScenarioNames.openworkflow.map(scenario => ({ scenario, status: 'passed' }));
const dbos = nativeScenarioNames.dbos.map(name => ({ name, outcome: 'pass' }));
const temporalScenarios = Object.fromEntries(nativeScenarioNames.temporal.map(name => [name, { pass: true }]));
const temporal = { allExecutedScenariosPassed: true, scenarios: { ...temporalScenarios, resourceSnapshot: {} } };
const owWindows = ow.map(row => row.scenario.startsWith('SIGSTOP') ? { ...row, status: 'skipped', reason: 'POSIX only' } : row);
const dbosWindows = dbos.map(row => row.name.startsWith('paused-predecessor-replacement-resume-') ? { ...row, outcome: 'skipped', reason: 'POSIX only' } : row);
const temporalWindows = { ...temporal, scenarios: { ...temporal.scenarios, pausedPredecessorAfterReplacement: { executed: false, reason: 'POSIX only' } } };

const dbosReport = { scenarios: dbos, finishedAt: '2026-01-01T00:00:00.000Z', summary: { passed: dbos.length, failed: 0, skipped: 0 } };
const dbosWindowsReport = { ...dbosReport, scenarios: dbosWindows, summary: { passed: dbosWindows.filter(row => row.outcome === 'pass').length, failed: 0, skipped: dbosWindows.filter(row => row.outcome === 'skipped').length } };

assertNativeResult('openworkflow', { results: ow }, 'linux');
assertNativeResult('dbos', dbosReport, 'linux');
assertNativeResult('temporal', temporal, 'linux');
assertNativeResult('openworkflow', { results: owWindows }, 'win32');
assertNativeResult('dbos', dbosWindowsReport, 'win32');
assertNativeResult('temporal', temporalWindows, 'win32');
const invalid: Array<[Parameters<typeof assertNativeResult>[0], unknown, NodeJS.Platform?]> = [
  ['openworkflow', []],
  ['openworkflow', { results: [] }],
  ['openworkflow', { results: ow.slice(1) }],
  ['openworkflow', { results: [...ow.slice(1), ow[1]] }],
  ['openworkflow', { results: [{ scenario: 'unregistered', status: 'passed' }, ...ow.slice(1)] }],
  ['openworkflow', { results: ow.map(row => ({ ...row, status: 'skipped' })) }],
  ['openworkflow', { results: [{ ...ow[0], status: 'failed' }, ...ow.slice(1)] }],
  ['openworkflow', { results: owWindows }],
  ['openworkflow', { results: owWindows.map(row => ({ ...row, reason: '' })) }, 'win32'],
  ['dbos', { ...dbosReport, scenarios: [] }],
  ['dbos', { ...dbosReport, scenarios: dbos.slice(1) }],
  ['dbos', { ...dbosReport, scenarios: [...dbos.slice(1), dbos[1]] }],
  ['dbos', { ...dbosReport, scenarios: [{ ...dbos[0], outcome: 'fail' }, ...dbos.slice(1)] }],
  ['dbos', { ...dbosReport, scenarios: dbosWindows }],
  ['dbos', { ...dbosWindowsReport, scenarios: dbosWindows.map(row => ({ ...row, reason: '' })) }, 'win32'],
  ['dbos', { ...dbosReport, finishedAt: '', summary: { passed: 0, failed: 0, skipped: 0 } }],
  ['dbos', { ...dbosReport, finishedAt: '' }],
  ['dbos', { ...dbosReport, summary: { passed: dbos.length, failed: 1, skipped: 0 } }],
  ['dbos', { ...dbosReport, summary: { passed: dbos.length - 1, failed: 0, skipped: 1 } }],
  ['dbos', { ...dbosWindowsReport, summary: dbosReport.summary }, 'win32'],
  ['dbos', { scenarios: dbos }],
  ['temporal', { allExecutedScenariosPassed: true, scenarios: {} }],
  ['temporal', { scenarios: temporal.scenarios }],
  ['temporal', { ...temporal, error: {} }],
  ['temporal', { ...temporal, failedAt: 'now' }],
  ['temporal', { ...temporal, scenarios: { resourceSnapshot: { pass: true } } }],
  ['temporal', { ...temporal, scenarios: { ...temporal.scenarios, resourceSnapshot: { pass: true } } }],
  ['temporal', { ...temporal, scenarios: { ...temporalScenarios } }],
  ['temporal', { ...temporal, scenarios: { ...temporal.scenarios, unregistered: { pass: true } } }],
  ['temporal', { ...temporal, scenarios: { ...temporal.scenarios, earlyAndDuplicateApproval: { pass: false } } }],
  ['temporal', { ...temporal, scenarios: { ...temporal.scenarios, earlyAndDuplicateApproval: { pass: 'false' } } }],
  ['temporal', { ...temporal, scenarios: { ...temporal.scenarios, earlyAndDuplicateApproval: {} } }],
  ['temporal', { ...temporal, scenarios: { ...temporal.scenarios, earlyAndDuplicateApproval: { pass: true, executed: false } } }],
  ['temporal', temporalWindows],
  ['temporal', { ...temporalWindows, scenarios: { ...temporalWindows.scenarios, pausedPredecessorAfterReplacement: { executed: false } } }, 'win32'],
  ['temporal', { ...temporalWindows, scenarios: { ...temporalWindows.scenarios, pausedPredecessorAfterReplacement: { executed: false, reason: ' ' } } }, 'win32'],
];
for (const [candidate, report, host = 'linux'] of invalid) {
  assert.throws(() => { assertNativeResult(candidate, report, host); }, /scenario evidence/);
}
console.log(`PASS native evidence validation: ${String(invalid.length + 6)} cases`);

const output = await mkdtemp(join(tmpdir(), 'od035-exit-control-'));
try {
  await writeFile(join(output, 'results.json'), '{"results":[{"scenario":"prior-run","status":"passed"}]}');
  await writeFile(join(output, 'native-summary.json'), '{"outcome":"passed"}');
  await writeFile(join(output, 'unrelated.txt'), 'preserve');
  const bootstrap = join(dirname(fileURLToPath(import.meta.url)), 'run-native.ts');
  const child = spawnSync(process.execPath, ['--import', 'tsx', bootstrap, 'dbos'], {
    env: { ...process.env, SPIKE_OUTPUT_DIR: output, OD035_RESEARCH_FORCE_BOOTSTRAP_FAILURE: '1' },
    encoding: 'utf8', timeout: 30_000,
  });
  if (child.error !== undefined) { throw child.error; }
  assert.equal(child.status, 1, `Bootstrap failure must exit 1. ${child.stdout} ${child.stderr}`);
  const summary: unknown = JSON.parse(await readFile(join(output, 'native-summary.json'), 'utf8'));
  assert.ok(typeof summary === 'object' && summary !== null && 'outcome' in summary && summary.outcome === 'failed');
  assert.ok('error' in summary && typeof summary.error === 'string' && summary.error.includes('intentional-bootstrap-failure'));
  await assert.rejects(readFile(join(output, 'results.json')), { code: 'ENOENT' });
  assert.equal(await readFile(join(output, 'unrelated.txt'), 'utf8'), 'preserve');
  console.log('PASS intentional bootstrap failure preserves exit status 1 and only current evidence');
} finally {
  await rm(output, { recursive: true, force: true });
}
