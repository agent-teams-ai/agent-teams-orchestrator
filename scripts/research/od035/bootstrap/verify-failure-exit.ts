import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { assertNativeResult } from './validate-native-result.ts';

assertNativeResult('openworkflow', { results: [{ status: 'passed' }, { status: 'skipped' }] });
assertNativeResult('dbos', { scenarios: [{ outcome: 'pass' }, { outcome: 'skipped' }] });
assertNativeResult('temporal', { allExecutedScenariosPassed: true, scenarios: { approval: { pass: true }, resourceSnapshot: {} } });
assert.throws(() => { assertNativeResult('openworkflow', []); }, /scenario evidence/);
assert.throws(() => { assertNativeResult('openworkflow', { results: [] }); }, /scenario evidence/);
assert.throws(() => { assertNativeResult('openworkflow', { results: [{ status: 'skipped' }] }); }, /scenario evidence/);
assert.throws(() => { assertNativeResult('openworkflow', { results: [{ status: 'passed' }, { status: 'failed' }] }); }, /scenario evidence/);
assert.throws(() => { assertNativeResult('dbos', { scenarios: [{ outcome: 'pass' }, { outcome: 'fail' }] }); }, /scenario evidence/);
assert.throws(() => { assertNativeResult('dbos', { scenarios: [] }); }, /scenario evidence/);
assert.throws(() => { assertNativeResult('temporal', { allExecutedScenariosPassed: true, scenarios: {} }); }, /scenario evidence/);
assert.throws(() => { assertNativeResult('temporal', { scenarios: { approval: { pass: true } } }); }, /scenario evidence/);
assert.throws(() => { assertNativeResult('temporal', { allExecutedScenariosPassed: true, error: {}, scenarios: { approval: { pass: true } } }); }, /scenario evidence/);
assert.throws(() => { assertNativeResult('temporal', { allExecutedScenariosPassed: true, scenarios: { approval: { pass: true }, recovery: { pass: false } } }); }, /scenario evidence/);
assertNativeResult('temporal', { allExecutedScenariosPassed: true, scenarios: { approval: { pass: true }, paused: { executed: false, reason: 'POSIX only' } } });
assert.throws(() => { assertNativeResult('temporal', { allExecutedScenariosPassed: true, scenarios: { approval: { pass: true }, recovery: { pass: 'false' } } }); }, /scenario evidence/);
assert.throws(() => { assertNativeResult('temporal', { allExecutedScenariosPassed: true, scenarios: { approval: { pass: true }, recovery: {} } }); }, /scenario evidence/);
assert.throws(() => { assertNativeResult('temporal', { allExecutedScenariosPassed: true, scenarios: { approval: { pass: true }, recovery: { pass: true, executed: false } } }); }, /scenario evidence/);
assert.throws(() => { assertNativeResult('temporal', { allExecutedScenariosPassed: true, scenarios: { approval: { pass: true }, recovery: { executed: false } } }); }, /scenario evidence/);
assert.throws(() => { assertNativeResult('temporal', { allExecutedScenariosPassed: true, scenarios: { approval: { pass: true }, recovery: { executed: false, reason: ' ' } } }); }, /scenario evidence/);
console.log('PASS native evidence validation: 19 cases');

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
