import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./check-change-secrets.mjs', import.meta.url));

test('range checker uses only synthetic fixtures and never prints detected values', (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-secret-test-'));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git('init', '-q');
  git('config', 'user.name', 'Fixture');
  git('config', 'user.email', 'fixture@example.invalid');
  git('config', 'commit.gpgsign', 'false');
  const commit = (message, contents) => {
    fs.writeFileSync(path.join(cwd, 'fixture.md'), contents);
    git('add', 'fixture.md');
    git('commit', '-qm', message);
    return git('rev-parse', 'HEAD');
  };
  const scan = (base, head) => spawnSync(process.execPath, [script, base, head], { cwd, encoding: 'utf8' });
  const initial = commit('initial', 'hello\n');
  const clean = commit('clean change', 'hello\nupdated\n');
  const synthetic = 'gh' + 'p_' + 'f'.repeat(36);
  const unsafe = commit('synthetic credential', `hello\nupdated\n${synthetic}\n`);
  const unrelated = commit('edit unrelated line', `hello\nupdated\n${synthetic}\nnotes\n`);
  const removed = commit('remove synthetic credential', 'hello\nupdated\nnotes\n');
  assert.equal(scan(initial, clean).status, 0);
  assert.equal(scan('0'.repeat(40), clean).status, 0);
  assert.equal(scan(unsafe, unrelated).status, 0);
  assert.equal(scan(unrelated, removed).status, 0);
  for (const [base, head] of [[clean, unsafe], [initial, removed], ['0'.repeat(40), unrelated]]) {
    const out = scan(base, head);
    assert.equal(out.status, 1);
    assert.match(out.stderr, /GitHub token/);
    assert.ok(!(out.stdout + out.stderr).includes(synthetic));
  }
  assert.match(scan('f'.repeat(40), clean).stderr, /could not inspect/);
  assert.equal(scan('not-a-sha', clean).status, 1);
});
