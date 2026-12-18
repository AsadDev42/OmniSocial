#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { findSecrets } from './git-policy-check.mjs';

const sha = /^[a-f0-9]{40}$/;
const zero = '0'.repeat(40);
const [base, head, extra] = process.argv.slice(2);
function git(...args) {
  return execFileSync('git', args, {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 32 * 1024 * 1024,
  }).trimEnd();
}
function inspect(patch, findings) {
  let inHunk = false;
  for (const line of patch.split('\n')) {
    if (line.startsWith('diff --git ')) inHunk = false;
    if (line.startsWith('@@ ')) inHunk = true;
    if (inHunk && line.startsWith('+')) {
      for (const label of findSecrets(line.slice(1))) findings.add(label);
    }
  }
}
try {
  if (!sha.test(base) || !sha.test(head) || head === zero || extra !== undefined) {
    throw new Error('invalid range');
  }
  git('cat-file', '-e', head + '^{commit}');
  const findings = new Set();
  let checked;
  const patchOptions = ['--no-ext-diff', '--no-textconv', '--no-color', '--no-renames', '--unified=0'];
  if (base === zero) {
    // No prior ref: inspect the initial tree, without writing a Git object.
    const emptyTree = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';
    inspect(git('diff', ...patchOptions, emptyTree, head, '--'), findings);
    checked = 'initial tree';
  } else {
    git('cat-file', '-e', base + '^{commit}');
    const commits = git('rev-list', base + '..' + head).split('\n').filter(Boolean);
    for (const commit of commits) {
      inspect(git('diff-tree', '--root', '-r', '-p', '--no-commit-id',
        '--diff-merges=first-parent', ...patchOptions, commit, '--'), findings);
    }
    // Also inspect the aggregate change for non-fast-forward ref updates.
    inspect(git('diff', ...patchOptions, base, head, '--'), findings);
    checked = `${commits.length} introduced commit(s) and ref diff`;
  }
  if (findings.size) {
    console.error(`[change-secrets] FAIL: possible credentials (${[...findings].join(', ')}); values omitted.`);
    process.exitCode = 1;
  } else {
    console.log(`[change-secrets] PASS: ${checked}.`);
  }
} catch {
  console.error('[change-secrets] FAIL: could not inspect the supplied commit range.');
  process.exitCode = 1;
}
