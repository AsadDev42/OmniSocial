'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');

test('Frontend CSP, byte budget, WhatsApp dist CSP, and sw.js cache integrity hold', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const lfBytes = Buffer.byteLength(indexHtml.replace(/\r\n/g, '\n'), 'utf8');
  assert.ok(lfBytes < 70000, `index.html LF byte size (${lfBytes}) must stay < 70,000`);

  const htmlTargets = [
    path.join(ROOT, 'index.html'),
    ...fs.readdirSync(path.join(ROOT, 'website'))
      .filter((f) => f.endsWith('.html'))
      .map((f) => path.join(ROOT, 'website', f)),
  ];
  for (const file of htmlTargets) {
    const html = fs.readFileSync(file, 'utf8');
    const rel = path.relative(ROOT, file);
    assert.ok(!/\sstyle\s*=/i.test(html), `${rel} must contain zero inline style= attributes`);
    assert.ok(!/\son[a-z]+\s*=/i.test(html), `${rel} must contain zero inline on*= handlers`);
  }

  const waSrcHtmlPath = path.join(ROOT, 'whatsapp-tool', 'apps', 'web', 'index.html');
  assert.ok(fs.existsSync(waSrcHtmlPath), 'whatsapp-tool/apps/web/index.html must exist');
  assert.match(fs.readFileSync(waSrcHtmlPath, 'utf8'), /Content-Security-Policy/i, 'WhatsApp web HTML must include CSP meta tag');
  const waDistHtmlPath = path.join(ROOT, 'whatsapp-tool', 'apps', 'web', 'dist', 'index.html');
  if (fs.existsSync(waDistHtmlPath)) {
    const waDistHtml = fs.readFileSync(waDistHtmlPath, 'utf8');
    assert.match(waDistHtml, /Content-Security-Policy/i, 'WhatsApp web dist build must include CSP meta tag');
  }

  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const cachedPaths = [...sw.matchAll(/['"](\.\/[^'"]+)['"]/g)].map((m) => m[1]);
  // The optional feature modules are no longer precached; the shell is the app, its pages and its icons.
  assert.ok(cachedPaths.length >= 25, `Expected sw.js to cache >=25 local paths, found ${cachedPaths.length}`);
  for (const rel of cachedPaths) {
    const clean = rel.replace(/^\.\//, '');
    const target = clean.endsWith('/') || clean === '' ? path.join(ROOT, clean, 'index.html') : path.join(ROOT, clean);
    assert.ok(fs.existsSync(target), `sw.js references missing path: ${rel}`);
  }
});

test('Frontend bug-fix & security regressions stay locked (sites-funnels, app, shell-chrome, competitors, workspace)', () => {
  const sitesJs = fs.readFileSync(path.join(ROOT, 'sites-funnels.js'), 'utf8');
  assert.match(sitesJs, /style-src \$\{escH\(previewStyleSrc\)\}/, 'sites-funnels.js preview CSP must allow exact local cssHref');
  assert.match(sitesJs, /Array\.isArray\(raw\.snapshot\)/, 'sites-funnels.js must normalize Array and {pages} version snapshots');

  const appJs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
  assert.ok((appJs.match(/Object\.hasOwn\(/g) || []).length >= 4, 'app.js normalizers must guard map lookups with Object.hasOwn');

  const shellJs = fs.readFileSync(path.join(ROOT, 'shell-chrome.js'), 'utf8');
  assert.ok(!/\bisOverduePost\s*\(/.test(shellJs), 'shell-chrome.js must not call non-existent isOverduePost()');
  assert.match(shellJs, /isOverdueReadyPost/, 'shell-chrome.js must delegate overdue checks to isOverdueReadyPost');

  const compJs = fs.readFileSync(path.join(ROOT, 'competitors.js'), 'utf8');
  assert.ok(compJs.includes("/^'?\\s*[=+\\-@|]|^'?[\\t\\r]/"), 'competitors.js csvCell must neutralize leading-quote CSV formula bypasses');

  const wsJs = fs.readFileSync(path.join(ROOT, 'workspace.js'), 'utf8');
  assert.match(wsJs, /:is\(h2,h3\)/, 'workspace.js jump selectors must match promoted h2 and h3 headings');
});

test('Public website visual fixes and locked token alignment hold', () => {
  const editorialCss = fs.readFileSync(path.join(ROOT, 'website', 'editorial.css'), 'utf8');
  const homeHtml = fs.readFileSync(path.join(ROOT, 'website', 'index.html'), 'utf8');

  assert.doesNotMatch(editorialCss, /#e6ff5c|#e2ff59|#f3ccff/i, 'editorial.css must stay on locked OmniSocial tokens (no neon lime/orchid clash)');
  assert.doesNotMatch(editorialCss, /repeating-conic-gradient/, 'editorial.css must not render decorative dashed conic rings behind hero/content');
  assert.match(editorialCss, /border:\s*1px solid var\(--color-border-control\)/, 'editorial.css form controls must use high-contrast --color-border-control');
  assert.match(editorialCss, /\.demo-tab\[aria-selected="true"\]::after\s*\{\s*content:\s*""/, 'selected demo tab must keep a visible contrast indicator');
  assert.doesNotMatch(homeHtml, /id="tour-compose"[\s\S]{0,300}loading="lazy"/, '#tour-compose must not lazy-collapse when switched');
  assert.doesNotMatch(homeHtml, /id="tour-outreach"[\s\S]{0,300}loading="lazy"/, '#tour-outreach must not lazy-collapse when switched');

  const appCss = fs.readFileSync(path.join(ROOT, 'app.css'), 'utf8');
  assert.match(appCss, /body:has\(#s-composer\.active\)\s*#toast\{bottom:108px\}/, 'Compose desktop toast must clear the sticky Review and save bar');
  const shadcnCss = fs.readFileSync(path.join(ROOT, 'shadcn.css'), 'utf8');
  assert.match(shadcnCss, /body #toast\{left:16px;right:16px;bottom:calc\(78px \+ env\(safe-area-inset-bottom\)\);max-width:none;text-align:center\}/, 'Mobile toast must stay inset cleanly within viewport');
  assert.match(editorialCss, /\.site-press \.try-quick-pills button,\s*\.site-press \.studio-3d-channels button\s*\{\s*min-block-size:\s*44px;/, 'Mobile website buttons must satisfy 44px touch target minimum');
});

test('Calendar enhancements (filters, color chips, undated drafts drag/slot, best times, ICS export) stay wired', () => {
  const appJs = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
  for (const fn of [
    'function ensureCalendarControls()',
    'function toggleCalBestTimes()',
    'function clearCalFilters()',
    'function calBestHintFor(',
    'async function calBestDay(',
    'function icsEscape(',
    'function exportCalendarICS()',
    'function scheduleCalDraftNextSlot(',
    'function renderCalMeta(',
  ]) {
    assert.ok(appJs.includes(fn), `app.js must define ${fn}`);
  }
  const actionsMatch = appJs.match(/const ACTIONS=\{([^}]+)\};/);
  assert.ok(actionsMatch, 'app.js must define ACTIONS registry');
  for (const act of ['toggleCalBestTimes', 'exportCalendarICS', 'clearCalFilters', 'calBestDay', 'scheduleCalDraftNextSlot']) {
    assert.ok(actionsMatch[1].includes(act), `ACTIONS must register ${act}`);
  }
  assert.ok(appJs.includes('BEGIN:VCALENDAR') && appJs.includes('END:VEVENT') && appJs.includes('omnisocial-calendar.ics'), 'ICS export must emit RFC 5545 calendar events');
  assert.ok(appJs.includes('#cal-unscheduled .cal-draft-chip[draggable="true"]'), 'wireCalDrag must support dragging undated drafts onto calendar days');

  const modCss = fs.readFileSync(path.join(ROOT, 'modules.css'), 'utf8');
  for (const cls of ['.cal-summary', '.cal-state-ready', '.cal-best-hint', '.cal-unscheduled', '.cal-draft-chip']) {
    assert.ok(modCss.includes(cls), `modules.css must style ${cls}`);
  }
});
