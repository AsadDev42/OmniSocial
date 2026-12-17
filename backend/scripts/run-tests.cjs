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
const result = spawnSync(process.execPath,
  [...preload, '--test', '--test-concurrency=3', '--test-timeout=20000', ...files],
  { cwd: root, stdio: 'inherit', env: { ...process.env, OMNI_QUIET_LOG: process.env.OMNI_QUIET_LOG ?? '1' } });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
