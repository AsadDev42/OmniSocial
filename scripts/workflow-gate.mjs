#!/usr/bin/env node
/**
 * OmniSocial Unified Workflow Gate (Local Pre-Push + CI Parity)
 * Single cross-platform command replacing 6+ ad-hoc scripts.
 *
 * Modes:
 *   node scripts/workflow-gate.mjs --fast   (default; ~3-6s: syntax, CSP, budget, SW, identity, OpenSpec, git policy)
 *   node scripts/workflow-gate.mjs --ci     (strict CI mode: fast checks + strict missing-tool failure, skips local upstream check)
 *   node scripts/workflow-gate.mjs --full   (everything in --fast + backend tests, carousel smoke, WhatsApp build/typecheck/tests)
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { checkUpstreamSafety, findSecrets, validateBranchName } from './git-policy-check.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = new Set(process.argv.slice(2));
const mode = args.has('--full') ? 'full' : args.has('--ci') ? 'ci' : 'fast';

const INDEX_HTML_HARD_LIMIT = 70000;
const INDEX_HTML_WARN_LIMIT = 68500;
const FORBIDDEN_CDNS = ['unpkg.com', 'jsdelivr.net', 'cdnjs.cloudflare.com', 'esm.sh', 'fonts.googleapis.com', 'fonts.gstatic.com'];

const results = [];

function runCheck(name, fn) {
  const start = Date.now();
  try {
    const detail = fn() || 'ok';
    const ms = Date.now() - start;
    results.push({ name, ok: true, detail, ms });
    console.log(`  [PASS] ${name} (${ms}ms) — ${detail}`);
  } catch (err) {
    const ms = Date.now() - start;
    const detail = err?.message || String(err);
    results.push({ name, ok: false, detail, ms });
    console.error(`  [FAIL] ${name} (${ms}ms) — ${detail}`);
  }
}

function findPython() {
  const candidates = process.platform === 'win32'
    ? [['py', ['-3']], ['python', []], ['python3', []]]
    : [['python3', []], ['python', []]];
  for (const [cmd, prefix] of candidates) {
    const probe = spawnSync(cmd, [...prefix, '--version'], { encoding: 'utf8', stdio: 'pipe' });
    if (probe.status === 0) return { cmd, prefix };
  }
  return null;
}

function runCmd(cmd, cmdArgs, cwd = ROOT, envExtra = {}) {
  let exec = cmd;
  let finalArgs = cmdArgs;
  if (cmd === 'npm' && process.platform === 'win32') {
    const npmCli = path.join(path.dirname(process.execPath), 'node_modules', 'npm', 'bin', 'npm-cli.js');
    if (fs.existsSync(npmCli)) {
      exec = process.execPath;
      finalArgs = [npmCli, ...cmdArgs];
    }
  }
  const res = spawnSync(exec, finalArgs, {
    cwd,
    encoding: 'utf8',
    shell: false,
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, OMNI_QUIET_LOG: '1', OPENSPEC_TELEMETRY: '0', ...envExtra },
  });
  if (res.error) throw res.error;
  if (res.status !== 0) {
    const tail = `${res.stdout || ''}\n${res.stderr || ''}`.trim().split('\n').slice(-12).join('\n');
    throw new Error(`${cmd} ${cmdArgs.join(' ')} exited ${res.status}\n${tail}`);
  }
  return (res.stdout || '').trim();
}

function listJsFiles() {
  const out = [];
  for (const entry of fs.readdirSync(ROOT, { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith('.js')) out.push(path.join(ROOT, entry.name));
  }
  for (const dir of ['website', path.join('backend', 'vendor')]) {
    const full = path.join(ROOT, dir);
    if (!fs.existsSync(full)) continue;
    for (const entry of fs.readdirSync(full, { withFileTypes: true })) {
      if (entry.isFile() && entry.name.endsWith('.js')) out.push(path.join(full, entry.name));
    }
  }
  for (const scriptFile of ['git-policy-check.mjs', 'workflow-gate.mjs', 'setup-hooks.mjs']) {
    const full = path.join(ROOT, 'scripts', scriptFile);
    if (fs.existsSync(full)) out.push(full);
  }
  return out;
}

console.log(`\nOmniSocial Workflow Gate [mode=${mode}]`);
console.log('='.repeat(60));

// 1. Git policy, upstream safety & secret hygiene
runCheck('Git hygiene & secret guard', () => {
  const gi = fs.readFileSync(path.join(ROOT, '.gitignore'), 'utf8');
  for (const required of ['mcp.local.json', '.env*', '*.pem', '*.key']) {
    if (!gi.includes(required)) throw new Error(`.gitignore missing required secret pattern: ${required}`);
  }
  if (mode !== 'ci') {
    const branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
    const bRes = validateBranchName(branch);
    if (!bRes.ok) throw new Error(bRes.errors.join(' '));
    const upstreamWarns = checkUpstreamSafety(branch);
    if (upstreamWarns.length) console.warn(`  [WARN] ${upstreamWarns.join(' ')}`);
    const diff = execFileSync('git', ['diff', '--cached', '--unified=0'], { cwd: ROOT, encoding: 'utf8' });
    const addedLines = diff.split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++')).join('\n');
    const leaked = findSecrets(addedLines);
    if (leaked.length) throw new Error(`Staged diff appears to include secrets: ${leaked.join(', ')}`);
    return `branch=${branch}, .gitignore ok, staged diff clean`;
  }
  return '.gitignore secret rules intact';
});

// 2. Frontend & workflow script syntax
runCheck('JS/MJS syntax check', () => {
  const files = listJsFiles();
  for (const file of files) {
    const res = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8', stdio: 'pipe' });
    if (res.status !== 0) {
      throw new Error(`Syntax error in ${path.relative(ROOT, file)}: ${(res.stderr || res.stdout || '').trim()}`);
    }
  }
  return `${files.length} files parsed cleanly`;
});

// 3. HTML byte budget, strict CSP, zero inline style/handler, zero CDN
runCheck('HTML budget, strict CSP & zero-CDN', () => {
  const idxRaw = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const idxBytes = Buffer.byteLength(idxRaw.replace(/\r\n/g, '\n'), 'utf8');
  if (idxBytes >= INDEX_HTML_HARD_LIMIT) {
    throw new Error(`index.html LF bytes (${idxBytes}) exceeded hard limit (${INDEX_HTML_HARD_LIMIT})`);
  }
  const htmlFiles = ['index.html', 'help.html', 'privacy.html', 'terms.html', '404.html'].map((f) => path.join(ROOT, f));
  const webDir = path.join(ROOT, 'website');
  for (const f of fs.readdirSync(webDir)) {
    if (f.endsWith('.html')) htmlFiles.push(path.join(webDir, f));
  }
  for (const file of htmlFiles) {
    const rel = path.relative(ROOT, file);
    const html = fs.readFileSync(file, 'utf8');
    if (!/script-src\s+'self'/.test(html) || !/style-src\s+'self'/.test(html)) {
      throw new Error(`${rel} missing strict script-src/style-src 'self' CSP`);
    }
    if (/\sstyle\s*=/.test(html)) throw new Error(`${rel} contains forbidden inline style= attribute`);
    if (/\son[a-z]+\s*=/.test(html)) throw new Error(`${rel} contains forbidden inline on*= handler`);
    for (const cdn of FORBIDDEN_CDNS) {
      if (html.includes(cdn)) throw new Error(`${rel} references forbidden runtime CDN: ${cdn}`);
    }
  }
  const headroom = INDEX_HTML_HARD_LIMIT - idxBytes;
  if (idxBytes >= INDEX_HTML_WARN_LIMIT) {
    console.warn(`  [WARN] index.html is ${idxBytes}/${INDEX_HTML_HARD_LIMIT} LF bytes (only ${headroom} bytes headroom)`);
  }
  return `${htmlFiles.length} HTML pages clean; index.html=${idxBytes}/${INDEX_HTML_HARD_LIMIT} LF bytes`;
});

// 4. Static Pages assets, SW precache, manifests, sitemap, Draw.io XML
runCheck('Static deploy, SW precache & Draw.io XML', () => {
  if (!fs.existsSync(path.join(ROOT, '.nojekyll'))) throw new Error('Missing .nojekyll for GitHub Pages');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const assetMatches = [...sw.matchAll(/["'](\.\/[^"']+)["']/g)].map((m) => m[1]);
  const missing = assetMatches.filter((rel) => !fs.existsSync(path.join(ROOT, rel.slice(2))));
  if (missing.length) throw new Error(`sw.js references missing files: ${missing.join(', ')}`);

  for (const jsonRel of ['manifest.webmanifest', 'manifest-light.webmanifest', 'mcp.json']) {
    JSON.parse(fs.readFileSync(path.join(ROOT, jsonRel), 'utf8'));
  }
  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  if (!sitemap.includes('<urlset') || !sitemap.includes('</urlset>')) {
    throw new Error('sitemap.xml is malformed');
  }
  const diagramDir = path.join(ROOT, 'docs', 'product', 'diagrams');
  let diagramsChecked = 0;
  for (const f of fs.readdirSync(diagramDir)) {
    if (!f.endsWith('.drawio')) continue;
    const xml = fs.readFileSync(path.join(diagramDir, f), 'utf8');
    if (!/<mxGraphModel[\s\S]*<\/mxGraphModel>/.test(xml)) throw new Error(`${f} missing valid <mxGraphModel>`);
    if (xml.includes('<!--')) throw new Error(`${f} contains forbidden XML comment <!--`);
    diagramsChecked++;
  }
  return `${assetMatches.length} SW assets verified, manifests/sitemap valid, ${diagramsChecked} draw.io diagrams valid`;
});

// 5. Approved Brand Identity Freeze
runCheck('Approved brand identity freeze', () => {
  const py = findPython();
  if (!py) throw new Error('Python 3 not found in PATH to run scripts/qa_approved_identity.py');
  return runCmd(py.cmd, [...py.prefix, path.join('scripts', 'qa_approved_identity.py')]);
});

// Prevent the public account list from silently falling behind the app.
runCheck('Public channel catalog parity', () =>
  runCmd(process.execPath, ['scripts/qa_public_channel_catalog.mjs']).trim()
);

// 7. OpenSpec strict validation
runCheck('OpenSpec strict validation', () => {
  const openspecJs = path.join(ROOT, 'tools', 'product-workflow', 'node_modules', '@fission-ai', 'openspec', 'bin', 'openspec.js');
  if (!fs.existsSync(openspecJs)) {
    if (mode === 'fast') return 'skipped locally (run npm ci --prefix tools/product-workflow --ignore-scripts)';
    throw new Error('tools/product-workflow/node_modules missing; run npm ci --prefix tools/product-workflow --ignore-scripts');
  }
  const out = runCmd(process.execPath, [openspecJs, 'validate', '--all', '--strict']);
  const totalLine = out.split('\n').find((l) => l.includes('Totals:')) || 'validated';
  return totalLine.trim();
});

if (mode === 'full') {
  runCheck('Backend isolated test suite', () => {
    const out = runCmd('npm', ['test', '--prefix', 'backend']);
    const passLine = out.split('\n').reverse().find((l) => l.includes('pass')) || 'passed';
    return passLine.trim();
  });

  runCheck('Backend carousel release smoke', () => {
    return runCmd('npm', ['run', 'smoke:carousel-release', '--prefix', 'backend']).split('\n').pop();
  });

  runCheck('WhatsApp companion build, typecheck & API tests', () => {
    runCmd('npm', ['run', 'build', '--prefix', 'whatsapp-tool']);
    runCmd('npm', ['run', 'typecheck', '--prefix', 'whatsapp-tool']);
    const out = runCmd('npm', ['test', '--prefix', 'whatsapp-tool']);
    const summary = out.split('\n').find((l) => l.includes('Tests ')) || 'passed';
    return `build + typecheck + ${summary.trim()}`;
  });
}

const failed = results.filter((r) => !r.ok);
const totalMs = results.reduce((acc, r) => acc + r.ms, 0);
console.log('='.repeat(60));
console.log(`Workflow Gate Summary: ${results.length - failed.length}/${results.length} passed (${totalMs}ms)`);
if (failed.length) {
  process.exitCode = 1;
}
