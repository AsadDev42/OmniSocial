#!/usr/bin/env node
/**
 * Activates OmniSocial's repository-tracked Git hooks (.githooks/).
 * Idempotent and cross-platform (Windows, macOS, Linux).
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const hooksDir = path.join(ROOT, '.githooks');
for (const hook of ['commit-msg', 'pre-push']) {
  const full = path.join(hooksDir, hook);
  if (!fs.existsSync(full)) {
    console.error(`Missing hook file: ${full}`);
    process.exit(1);
  }
  if (process.platform !== 'win32') {
    try { fs.chmodSync(full, 0o755); } catch {}
  }
}

execFileSync('git', ['config', 'core.hooksPath', '.githooks'], { cwd: ROOT, stdio: 'inherit' });
const active = execFileSync('git', ['config', '--get', 'core.hooksPath'], { cwd: ROOT, encoding: 'utf8' }).trim();
console.log(`Git hooks activated: core.hooksPath=${active}`);
console.log('Optional strict Jira gate: set OMNI_REQUIRE_JIRA=1 in your shell.');
