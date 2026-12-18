// Keep Linux and Windows on the same test list; do not count fixture JS as tests.
const { existsSync, readdirSync } = require('node:fs');
const { join } = require('node:path');
const { spawnSync } = require('node:child_process');
const root = join(__dirname, '..');
const files = readdirSync(join(root, 'test'), { withFileTypes: true })
  .filter(entry => entry.isFile() && entry.name.endsWith('.test.js'))
  .map(entry => join('test', entry.name)).sort();
const evalsDir = join(root, 'test', 'evals');
if (existsSync(evalsDir)) {
  const evalFiles = readdirSync(evalsDir, { withFileTypes: true })
    .filter(entry => entry.isFile() && entry.name.endsWith('.test.js'))
    .map(entry => join('test', 'evals', entry.name)).sort();
  files.push(...evalFiles);
}
if (!files.length) throw new Error('No backend test files found.');
const preload = process.argv.includes('--isolated')
  ? ['--require', join(root, '..', 'scripts', 'inprocess-qa.cjs')] : [];
const latencySuite = join('test', 'phase2-agentic-trust.test.js');
if (!files.includes(latencySuite)) throw new Error('Backend latency suite not found.');
const functional = files.filter(file => file !== latencySuite);
const run = (group, concurrency) => {
  const result = spawnSync(process.execPath,
    [...preload, '--test', `--test-concurrency=${concurrency}`, '--test-timeout=20000', ...group],
    { cwd: root, stdio: 'inherit', env: { ...process.env, OMNI_QUIET_LOG: process.env.OMNI_QUIET_LOG ?? '1' } });
  if (result.error) throw result.error;
  return result.status ?? 1;
};
// Windows runners contend on SQLite and cold Node subprocesses when several
// fixtures start together. Serialize the same test files; no reduced suite.
const functionalStatus = run(functional, process.platform === 'win32' ? 1 : 3);
// Measure the existing disk-backed p99 budget without this runner's own concurrent
// SQLite fixtures sharing the CPU and disk. Keep the same calls and limits.
const latencyStatus = run([latencySuite], 1);
process.exitCode = functionalStatus || latencyStatus;
