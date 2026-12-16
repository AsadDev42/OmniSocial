#!/usr/bin/env node
/**
 * OmniSocial Git & Jira/Issue Traceability Policy Validator
 * Works identically on Windows, macOS, and Linux (pure Node.js, zero dependencies).
 *
 * Usage:
 *   node scripts/git-policy-check.mjs --commit-msg <path-to-msg-file> [--require-jira]
 *   node scripts/git-policy-check.mjs --message "<subject>" [--branch "<branch>"] [--require-jira]
 *   node scripts/git-policy-check.mjs --branch "<branch>" [--check-upstream]
 */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const BRANCH_RE = /^(?:codex\/)?(?:(feat|feature|fix|bugfix|hotfix|chore|docs|refactor|test|ci|perf|build|style|redesign|dot)\/([A-Z]{2,10}-[0-9]+-)?[a-z0-9][a-z0-9._/-]*|release\/[0-9]+\.[0-9]+\.[0-9]+(?:-[a-z0-9.-]+)?)$/;
const PROTECTED_BRANCHES = new Set(['main', 'develop']);
const CONVENTIONAL_RE = /^(feat|fix|chore|docs|refactor|test|ci|perf|build|style|revert)(\([a-z0-9._/-]+\))?(!)?: (.+)$/;
const GITMOJI_JIRA_RE = /^(🚀|✨|🐛|♻️|📚|🧪|💄|🔧|📦|🔒|⚡) ([A-Z]{2,10}-[0-9]+): (.+)$/;
const JIRA_ID_RE = /\b[A-Z]{2,10}-[0-9]+\b/;
const VAGUE_SUBJECTS = new Set(['wip', 'fix', 'fixes', 'update', 'updates', 'changes', 'stuff', 'misc', 'test', 'asdf', 'temp', 'tmp', 'cleanup']);

const SECRET_PATTERNS = [
  { name: 'Stripe secret key', re: /\bsk_(?:live|test)_[A-Za-z0-9]{16,}\b/ },
  { name: 'GitHub token', re: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b|\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
  { name: 'AWS access key', re: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'Google API key', re: /\bAIzaSy[A-Za-z0-9_-]{25,}\b/ },
  { name: 'Private key header', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: 'BulkPublish live key', re: /\bbp_live_[A-Za-z0-9_-]{12,}\b/ },
];

export function findSecrets(text) {
  const s = String(text || '');
  return SECRET_PATTERNS.filter((p) => p.re.test(s)).map((p) => p.name);
}

export function validateBranchName(rawBranch, { requireJira = false } = {}) {
  const branch = String(rawBranch || '').trim();
  const errors = [];
  const warnings = [];
  if (!branch || branch === 'HEAD') {
    warnings.push('Detached HEAD detected; create a named branch before pushing (e.g., git switch --no-track -c feat/my-change origin/main).');
    return { ok: true, errors, warnings, branch };
  }
  const secrets = findSecrets(branch);
  if (secrets.length) {
    errors.push(`Branch name appears to contain a secret (${secrets.join(', ')}). Never place credentials in branch names.`);
  }
  if (PROTECTED_BRANCHES.has(branch)) {
    warnings.push(`Currently on protected branch "${branch}". Prefer working on a short-lived feature/fix branch and merging via PR.`);
    return { ok: errors.length === 0, errors, warnings, branch };
  }
  if (!BRANCH_RE.test(branch)) {
    errors.push(
      `Invalid branch name "${branch}". Use <type>/<description> or <type>/<JIRA-ID>-<description> `
      + '(types: feat, feature, fix, bugfix, hotfix, chore, docs, refactor, test, ci, perf, release/X.Y.Z).'
    );
  }
  if (requireJira && !branch.startsWith('release/') && !JIRA_ID_RE.test(branch)) {
    errors.push(`Branch "${branch}" is missing a Jira task ID (e.g., feat/OMNI-123-short-slug).`);
  }
  return { ok: errors.length === 0, errors, warnings, branch };
}

export function validateCommitSubject(rawText, { requireJira = false } = {}) {
  const firstLine = String(rawText || '').replace(/\r\n/g, '\n').split('\n')[0].trim();
  const errors = [];
  const warnings = [];
  if (!firstLine) {
    errors.push('Commit message subject is empty.');
    return { ok: false, errors, warnings, subject: firstLine };
  }
  const secrets = findSecrets(rawText);
  if (secrets.length) {
    errors.push(`Commit message appears to contain a secret (${secrets.join(', ')}). Remove credentials immediately.`);
  }
  if (/^(Merge |Revert |fixup! |squash! )/.test(firstLine)) {
    return { ok: errors.length === 0, errors, warnings, subject: firstLine };
  }
  if (firstLine.length > 100) {
    errors.push(`Commit subject is ${firstLine.length} chars (max 100). Keep the first line concise and put details in the body.`);
  } else if (firstLine.length > 72) {
    warnings.push(`Commit subject is ${firstLine.length} chars (recommended <= 72).`);
  }

  const conv = CONVENTIONAL_RE.exec(firstLine);
  const gitmoji = GITMOJI_JIRA_RE.exec(firstLine);
  if (!conv && !gitmoji) {
    errors.push(
      `Invalid commit subject: "${firstLine}". `
      + 'Use Conventional Commits ("feat(scope): short description" or "feat(scope): OMNI-123 short description") '
      + 'or Gitmoji+Jira ("✨ OMNI-123: short description").'
    );
  } else {
    const desc = (conv ? conv[4] : gitmoji[3]).trim();
    const cleanedDesc = desc.replace(/^[A-Z]{2,10}-[0-9]+:?\s*/, '').trim();
    if (cleanedDesc.length < 4 || VAGUE_SUBJECTS.has(cleanedDesc.toLowerCase())) {
      errors.push(`Commit description "${desc}" is too vague. Describe the concrete change.`);
    }
    if (requireJira && !JIRA_ID_RE.test(firstLine)) {
      errors.push('Commit subject is missing a Jira task ID (e.g., "feat(queue): OMNI-123 fix draft order" or "✨ OMNI-123: fix draft order").');
    }
  }
  return { ok: errors.length === 0, errors, warnings, subject: firstLine };
}

function gitOutput(args) {
  try {
    return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

export function checkUpstreamSafety(branch) {
  if (!branch || branch === 'HEAD' || PROTECTED_BRANCHES.has(branch)) return [];
  const upstream = gitOutput(['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}']);
  if (upstream === 'origin/main' || upstream === 'origin/master') {
    return [
      `Branch "${branch}" tracks "${upstream}" as its upstream (risk of accidental push to main). `
      + `Fix with: git branch --unset-upstream && git push -u origin ${branch}`
    ];
  }
  return [];
}

function parseArgs(argv) {
  const out = { requireJira: process.env.OMNI_REQUIRE_JIRA === '1' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--commit-msg') out.commitMsgFile = argv[++i];
    else if (a === '--message') out.message = argv[++i];
    else if (a === '--branch') out.branch = argv[++i];
    else if (a === '--require-jira') out.requireJira = true;
    else if (a === '--check-upstream') out.checkUpstream = true;
  }
  return out;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const errors = [];
  const warnings = [];

  const branch = args.branch !== undefined ? args.branch : gitOutput(['rev-parse', '--abbrev-ref', 'HEAD']);
  if (branch) {
    const bRes = validateBranchName(branch, { requireJira: args.requireJira });
    errors.push(...bRes.errors);
    warnings.push(...bRes.warnings);
    if (args.checkUpstream) {
      warnings.push(...checkUpstreamSafety(branch));
    }
  }

  let msgText = args.message;
  if (args.commitMsgFile) {
    msgText = fs.readFileSync(args.commitMsgFile, 'utf8');
  }
  if (msgText !== undefined) {
    const cRes = validateCommitSubject(msgText, { requireJira: args.requireJira });
    errors.push(...cRes.errors);
    warnings.push(...cRes.warnings);
  }

  for (const w of warnings) console.warn(`[git-policy] WARN: ${w}`);
  if (errors.length) {
    for (const e of errors) console.error(`[git-policy] FAIL: ${e}`);
    process.exitCode = 1;
    return;
  }
  console.log(`[git-policy] PASS (branch=${branch || 'n/a'})`);
}

if (import.meta.url === `file://${process.argv[1]?.replace(/\\/g, '/')}` || process.argv[1]?.endsWith('git-policy-check.mjs')) {
  main();
}
