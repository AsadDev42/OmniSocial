'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');

process.env.OMNI_QUIET_LOG = '1';

const root = path.join(__dirname, '..', '..');
const read = (rel) => fs.readFileSync(path.join(root, rel), 'utf8');

const NEW_CSS_ASSETS = ['modules.css', 'shell-chrome.css', 'site-preview.css'];
const MODULE_JS_ASSETS = [
  'composer-media.js',
  'contacts-crm.js',
  'competitors.js',
  'sites-funnels.js',
  'campaigns-ai.js',
  'shell-chrome.js',
];
const ALL_MODULE_JS_WITH_WA = ['whatsapp-inbox.js', ...MODULE_JS_ASSETS];
const NEW_SECTIONS = [
  { id: 'contacts', icon: 'user-check' },
  { id: 'competitors', icon: 'radar' },
  { id: 'sites', icon: 'globe' },
  { id: 'campaigns', icon: 'megaphone' },
];
// NOTE (2026-12-20 port): the English-only rewrite left these modules dormant on disk. They are wired back one
// piece at a time (docs/product/FEATURE-GAP.md). Every old pin below applies in full to a wired module. A module
// that is not wired yet is listed under PENDING_* and the guard test checks it is really not loaded, so the two
// lists cannot drift. Wiring a module means moving it from PENDING to WIRED, which switches on all pins for it.
// Inbox and CRM piece: WhatsApp inbox, Contacts CRM, Campaigns, Sites & Funnels.
const WIRED_JS = ['whatsapp-inbox.js', 'contacts-crm.js', 'campaigns-ai.js', 'sites-funnels.js', 'meta-inbox.js', 'yt-comments.js', 'listening.js'];
const WIRED_CSS = ['modules.css'];
const WIRED_SECTIONS = [
  { id: 'contacts', icon: 'user-check', label: 'Contacts' },
  { id: 'campaigns', icon: 'megaphone', label: 'Ads & Campaigns' },
  { id: 'sites', icon: 'globe', label: 'Sites & Funnels' },
];
const PENDING_JS = ALL_MODULE_JS_WITH_WA.filter((f) => !WIRED_JS.includes(f));
const PENDING_CSS = NEW_CSS_ASSETS.filter((f) => !WIRED_CSS.includes(f) && f !== 'site-preview.css');
const PENDING_SECTIONS = NEW_SECTIONS.filter((x) => !WIRED_SECTIONS.some((w) => w.id === x.id));
const NEW_BACKUP_KEYS = [
  'sm-contacts',
  'sm-competitors',
  'sm-competitors-meta',
  'sm-sites',
  'sm-campaigns',
  'sm-ai-dm',
  'sm-media-library',
  'sm-wa-local-threads',
];

function extractFunction(src, signature, nextMarker) {
  const start = src.indexOf(signature);
  assert.ok(start >= 0, `Missing ${signature}`);
  const end = src.indexOf(nextMarker, start + signature.length);
  assert.ok(end > start, `Missing end marker ${nextMarker} after ${signature}`);
  return src.slice(start, end);
}

test('sw.js keeps the versioned omnisocial cache name and a SHELL array of files that exist', () => {
  const sw = read('sw.js');
  assert.match(sw, /const CACHE = "omnisocial-v\d+(?:-r\d+)?"/, 'sw.js keeps the omnisocial-v<N> cache prefix');
  const shellMatch = sw.match(/const SHELL = \[([^\]]+)\]/);
  assert.ok(shellMatch, 'sw.js declares SHELL array');
  for (const m of shellMatch[1].matchAll(/"\.\/([^"]+)"/g)) {
    assert.ok(fs.existsSync(path.join(root, m[1])), `SHELL entry exists on disk: ${m[1]}`);
  }
});

test('Platform static assets exist on disk, parse cleanly, and are wired in sw.js SHELL and index.html', () => {
  const sw = read('sw.js');
  const html = read('index.html');

  const shellMatch = sw.match(/const SHELL = \[([^\]]+)\]/);
  assert.ok(shellMatch, 'sw.js declares SHELL array');
  const shellEntries = new Set([...shellMatch[1].matchAll(/"\.\/([^"]+)"/g)].map((m) => m[1]));

  for (const asset of [...NEW_CSS_ASSETS, ...ALL_MODULE_JS_WITH_WA]) {
    const fullPath = path.join(root, asset);
    assert.ok(fs.existsSync(fullPath), `Asset exists on disk: ${asset}`);
    const content = fs.readFileSync(fullPath, 'utf8');
    assert.ok(content.trim().length > 0, `Asset is non-empty: ${asset}`);
  }
  // site-preview.css is loaded into the Sites preview iframe, not linked from index.html, so it only needs the SW precache.
  for (const asset of [...WIRED_CSS, ...WIRED_JS, 'site-preview.css']) assert.ok(shellEntries.has(asset), `sw.js SHELL lists ./${asset}`);

  for (const jsFile of ALL_MODULE_JS_WITH_WA) {
    const code = read(jsFile);
    assert.doesNotThrow(() => new vm.Script(code, { filename: jsFile }), `JS syntax check passes: ${jsFile}`);
  }
  for (const jsFile of WIRED_JS) {
    assert.match(
      html,
      new RegExp(`<script\\s+src="${jsFile.replace('.', '\\.')}(?:\\?v=\\d+)?"\\s+defer></script>`),
      `index.html loads deferred script ${jsFile}`
    );
  }
  // Guard: a module that is not wired must not be loaded, or it belongs in WIRED_* above.
  for (const jsFile of PENDING_JS) {
    assert.doesNotMatch(html, new RegExp(`<script[^>]+src="${jsFile.replace('.', '\\.')}"`), `${jsFile} is loaded: move it from PENDING to WIRED`);
  }
  for (const cssFile of PENDING_CSS) {
    assert.doesNotMatch(html, new RegExp(`<link[^>]+href="${cssFile.replace('.', '\\.')}"`), `${cssFile} is linked: move it from PENDING to WIRED`);
  }

  assert.match(html, /<link\s+rel="stylesheet"\s+href="modules\.css(?:\?v=\d+)?">/, 'index.html links modules.css');
  assert.doesNotMatch(
    html,
    /<link\s+rel="stylesheet"\s+href="site-preview\.css">/,
    'site-preview.css stays scoped to the sandboxed preview iframe rather than top-level index.html'
  );
  assert.ok(
    read('sites-funnels.js').includes('"site-preview.css"'),
    'sites-funnels.js references site-preview.css for preview rendering'
  );
});

test('Platform UI templates obey strict CSP (zero inline style=/onclick= violations; preview iframe uses external stylesheet)', () => {
  const html = read('index.html');
  assert.match(
    html,
    /<meta http-equiv="Content-Security-Policy"[^>]*script-src 'self'[^>]*style-src 'self'/,
    'index.html declares strict script-src/style-src self CSP'
  );

  // HTML attribute patterns that violate strict CSP (ignore JS property assignments like r.onload = ...)
  const inlineStyleAttr = /\bstyle\s*=\s*["']/i;
  const inlineEventAttr = /(?<![.\w$])on(?:click|dblclick|change|input|submit|focus|blur|keydown|keyup|keypress|mousedown|mouseup|mouseover|mouseout|load|error)\s*=\s*["']/i;

  for (const jsFile of ALL_MODULE_JS_WITH_WA) {
    const code = read(jsFile);
    assert.doesNotMatch(code, inlineStyleAttr, `${jsFile} has zero inline style="..." attributes`);
    assert.doesNotMatch(code, inlineEventAttr, `${jsFile} has zero inline on*="..." event handler attributes`);
    if (jsFile !== 'sites-funnels.js') {
      assert.doesNotMatch(code, /<style[\s>]/i, `${jsFile} has zero inline <style> tags`);
      assert.doesNotMatch(code, /<script[\s>]/i, `${jsFile} has zero inline <script> tags`);
    }
  }

  // Verify sites-funnels.js iframe preview keeps sandbox isolation and zero inline <style>/<script> outside forExport=true
  const sitesCode = read('sites-funnels.js');
  assert.match(
    sitesCode,
    /<iframe[^>]*id="site-preview-frame"[^>]*sandbox=""/,
    'sites-funnels preview iframe is sandboxed without allow-scripts or allow-same-origin'
  );

  const compileSrc = extractFunction(sitesCode, 'function compilePageHtml(', 'function paintPreview(');
  const actionSrc = extractFunction(sitesCode, 'function safeFormActionUrl(', 'function readSavedBioLinks(');
  // The page builder also reads the steps, the name on the pages and the tracking numbers.
  const partsSrc = ['const isLegal =', 'const stepsOf =', 'const brandOf =', 'const TRACKERS =', 'const goodTrack =']
    .map((name) => extractFunction(sitesCode, name, ';\n')).join(';\n');
  const escH = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const { compilePageHtml } = new Function('escH', 'location', `${partsSrc};
${actionSrc}
${compileSrc}; return { compilePageHtml };`)(
    escH,
    { href: 'http://localhost:4173/' }
  );

  const visualProj = {
    name: 'Studio <Preview>',
    kind: 'website',
    accent: '#7c3aed',
    pages: [
      {
        id: 'p1',
        title: 'Home',
        slug: 'home',
        seoDesc: 'Desc',
        mode: 'visual',
        blocks: [
          { type: 'hero', heading: 'Hero <1>', body: 'Body', cta: 'Go' },
          { type: 'features', heading: 'Feat', body: 'A | B' },
          { type: 'proof', heading: 'Proof', body: 'Quote' },
          { type: 'pricing', heading: 'Plan', body: 'P1 | P2', cta: 'Buy' },
          { type: 'faq', heading: 'FAQ', body: 'Q1 | Q2' },
          { type: 'form', heading: 'Form', body: 'Fill', cta: 'Send' },
          { type: 'cta', heading: 'CTA', body: 'Now', cta: 'Start' },
        ],
      },
      { id: 'p2', title: 'About', slug: 'about', mode: 'visual', blocks: [] },
    ],
  };

  const visualPreview = compilePageHtml(visualProj, visualProj.pages[0], false);
  assert.ok(
    visualPreview.includes('<link rel="stylesheet" href="http://localhost:4173/site-preview.css">'),
    'Visual preview loads external site-preview.css'
  );
  assert.doesNotMatch(visualPreview, /<style[\s>]/i, 'Visual preview contains zero <style> tags');
  assert.doesNotMatch(visualPreview, inlineStyleAttr, 'Visual preview contains zero inline style= attributes');
  assert.doesNotMatch(visualPreview, /<script[\s>]/i, 'Visual preview contains zero <script> tags');
  assert.doesNotMatch(visualPreview, inlineEventAttr, 'Visual preview contains zero inline event handlers');
  assert.ok(visualPreview.includes('Hero &lt;1&gt;'), 'Visual preview escapes heading HTML');

  const codePage = {
    id: 'pc',
    title: 'Custom',
    slug: 'custom',
    seoDesc: 'Custom SEO',
    mode: 'code',
    customHtml: '<section class="custom-hero" style="color:red" onclick="alert(1)"><h1>Hi</h1><style>body{}</style><script>alert(1)</script></section>',
    customCss: '.custom-hero{color:red}',
    customJs: 'console.log("hi")',
  };
  const codePreview = compilePageHtml(visualProj, codePage, false);
  assert.ok(
    codePreview.includes('<link rel="stylesheet" href="http://localhost:4173/site-preview.css">'),
    'Code preview loads external site-preview.css'
  );
  assert.doesNotMatch(codePreview, /<style[\s>]/i, 'In-app code preview omits inline <style> tag under strict CSP');
  assert.doesNotMatch(codePreview, inlineStyleAttr, 'In-app code preview strips inline style= under strict CSP');
  assert.doesNotMatch(codePreview, /<script[\s>]/i, 'In-app code preview omits inline <script> tag under strict CSP');
  assert.doesNotMatch(codePreview, inlineEventAttr, 'In-app code preview strips inline on*= handlers under strict CSP');

  const exportedVisual = compilePageHtml(visualProj, visualProj.pages[0], true);
  assert.match(exportedVisual, /<style>[\s\S]+<\/style>/, 'Standalone visual export bundles CSS in <style>');
  assert.ok(exportedVisual.includes('Studio &lt;Preview&gt;'), 'Standalone export escapes project title');
  assert.doesNotMatch(exportedVisual, /<form\b/, 'Export without a destination does not submit to the current page');
  visualProj.pages[0].blocks.find(b => b.type === 'form').formAction = 'https://lead.example.invalid/submit';
  assert.match(compilePageHtml(visualProj, visualProj.pages[0], true), /<form[^>]*action="https:\/\/lead.example.invalid\/submit"[^>]*method="POST"/);
});

test('vendor/design/lucide-nav.svg defines all 4 new nav icons and every sprite icon referenced by index.html', () => {
  const svg = read('vendor/design/lucide-nav.svg');
  const html = read('index.html');
  const symbols = new Set([...svg.matchAll(/<symbol\s+id="([^"]+)"/g)].map((m) => m[1]));

  for (const { icon } of NEW_SECTIONS) assert.ok(symbols.has(icon), `lucide-nav.svg defines <symbol id="${icon}">`);
  // index.html is at its byte budget, so app.js builds the wired nav rows from the sprite (see MODULE nav rows).
  const appSrc = read('app.js');
  assert.ok(appSrc.includes('vendor/design/lucide-nav.svg#'), 'app.js builds nav icons from the sprite');
  for (const { id, icon, label } of WIRED_SECTIONS) {
    assert.ok(appSrc.includes(`,"${id}","${label}","${icon}"]`), `app.js nav row for ${id} uses lucide-nav.svg#${icon}`);
  }

  const referenced = [...html.matchAll(/vendor\/design\/lucide-nav\.svg#([a-z0-9-]+)/g)].map((m) => m[1])
    .concat(WIRED_SECTIONS.map((w) => w.icon));
  assert.ok(referenced.length >= WIRED_SECTIONS.length, 'the app references lucide-nav.svg sprite symbols');
  const missing = [...new Set(referenced.filter((id) => !symbols.has(id)))];
  assert.deepEqual(missing, [], `All sprite icon references resolve in lucide-nav.svg (missing: ${missing.join(', ')})`);
});

test('the wired sections have nav buttons, mobile #more-sheet entries, and section containers', () => {
  const html = read('index.html');
  const appSrc = read('app.js');
  const navMatch = html.match(/<nav id="nav"[\s\S]*?<\/nav>/);
  const moreMatch = html.match(/<dialog[^>]*id="more-sheet"[\s\S]*?<\/dialog>/);
  const mainMatch = html.match(/<main id="main"[\s\S]*?<\/main>/);

  assert.ok(navMatch, 'Sidebar #nav exists');
  assert.ok(moreMatch, 'Mobile #more-sheet exists');
  assert.ok(mainMatch, 'Main #main container exists');

  for (const { id, icon, label } of WIRED_SECTIONS) {
    // The nav row (button, sprite icon, badge counter) and the #more-sheet entry are built by app.js.
    assert.ok(
      appSrc.includes(`,"${id}","${label}","${icon}"]`) && appSrc.includes('id="nav-\'+id+\'"') && appSrc.includes('data-s="\'+id+\'"'),
      `app.js builds the sidebar #nav button, sprite icon, and badge counter for ${id}`
    );
    assert.ok(
      appSrc.includes(`["${id}","${label}"]`) && /const MORE_SECTIONS=\[/.test(appSrc) && appSrc.includes('data-act="closeAndOpen" data-ev="click" data-args=\'["more-sheet","${escArg(s)}"]\''),
      `Mobile #more-sheet has entry for ${id}`
    );
    assert.match(
      mainMatch[0],
      new RegExp(`<section\\s+id="s-${id}"\\s+class="section">`),
      `Main contains <section id="s-${id}" class="section">`
    );
  }
  for (const { id } of PENDING_SECTIONS.filter((x) => x.id !== 'competitors')) {
    assert.doesNotMatch(mainMatch[0], new RegExp(`<section\\s+id="s-${id}"`), `s-${id} exists: move ${id} from PENDING to WIRED`);
  }

  // Preserved core DOM contracts + shell-chrome header/sidebar anchors
  for (const coreId of [
    's-whatsapp',
    'wa-inbox-mount',
    'p-media-file',
    'pv-body',
    'ask-dialog',
    'cmd-open',
    'theme-toggle',
  ]) {
    assert.ok(html.includes(`id="${coreId}"`), `Core DOM contract preserved: #${coreId}`);
  }
  // sync-line, sync-dot, sync-text and shortcuts-btn (plus the header menus) come from shell-chrome.js, still PENDING.
  const shellJs = read('shell-chrome.js');
  for (const shellId of ['header-notif-btn', 'header-notif-menu', 'header-profile-btn', 'header-profile-menu']) {
    assert.ok(shellJs.includes(`id="${shellId}"`), `shell-chrome.js mounts #${shellId}`);
  }
});

test('index.html keeps the competitors and WhatsApp nav buttons, their sections, and the core DOM contracts that exist today', () => {
  const html = read('index.html');
  const navMatch = html.match(/<nav id="nav"[\s\S]*?<\/nav>/);
  const mainMatch = html.match(/<main id="main"[\s\S]*?<\/main>/);
  assert.ok(navMatch, 'Sidebar #nav exists');
  assert.ok(mainMatch, 'Main #main container exists');
  assert.ok(html.match(/<dialog[^>]*id="more-sheet"/), 'Mobile #more-sheet exists');
  for (const id of ['competitors', 'whatsapp']) {
    assert.match(navMatch[0], new RegExp(`<button[^>]*data-s="${id}"`), `Sidebar #nav has the ${id} button`);
    assert.match(mainMatch[0], new RegExp(`<section\\s+id="s-${id}"\\s+class="section">`), `Main contains section s-${id}`);
  }
  for (const coreId of ['s-whatsapp', 'p-media-file', 'pv-body', 'ask-dialog', 'cmd-open', 'theme-toggle']) {
    assert.ok(html.includes(`id="${coreId}"`), `Core DOM contract preserved: #${coreId}`);
  }
});

test('app.js keeps the WhatsApp and Competitors command palette entries', () => {
  const appJs = read('app.js');
  assert.ok(appJs.includes('["whatsapp","WhatsApp"]'), 'command palette keeps the WhatsApp entry');
  assert.ok(appJs.includes('["competitors","Competitors"]'), 'command palette keeps the Competitors entry');
});

test('app.js exports & validates all new personal backup keys and keeps WhatsApp automation palette entry intact', () => {
  const appJs = read('app.js');

  assert.ok(
    appJs.includes('["whatsapp","WhatsApp"]'),
    'app.js keeps the ["whatsapp","WhatsApp"] command palette entry intact'
  );
  for (const { id } of [...WIRED_SECTIONS, { id: 'competitors' }]) {
    assert.match(
      appJs,
      new RegExp(`\\["${id}","[^"]+"\\]`),
      `app.js command palette includes section ${id}`
    );
  }

  const exportSrc = extractFunction(appJs, 'function exportData(){', 'function renderBackupNote(');
  assert.ok(exportSrc.includes('readPersonalBackupSnapshot()'), 'export reads the persisted snapshot');
  const snapshotSrc = extractFunction(appJs, 'const BACKUP_EXTRA_KEYS=', 'function exportData(){');
  assert.ok(snapshotSrc.includes('BACKUP_EXTRA_KEYS.filter'), 'snapshot serializes the declared extra backup keys');
  for (const key of NEW_BACKUP_KEYS) {
    assert.ok(snapshotSrc.includes(`"${key}"`), `saved backup snapshot includes key "${key}"`);
  }

  const validateSrc = extractFunction(appJs, 'function validateBackupPreferences(extra){', 'function importData(');
  const { validateBackupPreferences } = new Function(`${validateSrc}; return { validateBackupPreferences };`)();

  const validExtra = {
    'sm-contacts': [{ id: 'c1', name: 'Amina' }],
    'sm-competitors': [{ id: 'comp1', name: 'Studio Ref' }],
    'sm-competitors-meta': { niche: 'SaaS & Tech', dismissed: [] },
    'sm-sites': [{ id: 'site1', name: 'Funnel', pages: [] }],
    'sm-campaigns': [{ id: 'cmp1', name: 'Q1 Launch' }],
    'sm-ai-dm': { channel: 'Instagram DM', mode: 'suggest', faqs: [] },
    'sm-media-library': [{ id: 'm1', src: 'https://example.invalid/a.png' }],
    'sm-wa-local-threads': [{ id: 'local-1', displayName: 'Client' }],
    'sm-unknown-key': ['should-be-dropped'],
  };
  const accepted = validateBackupPreferences(validExtra);
  for (const key of NEW_BACKUP_KEYS) {
    assert.deepEqual(accepted[key], validExtra[key], `validateBackupPreferences accepts valid ${key}`);
  }
  assert.equal(Object.hasOwn(accepted, 'sm-unknown-key'), false, 'Unknown extra key is dropped');

  const badTypes = {
    'sm-contacts': 'not-an-array',
    'sm-competitors': { bad: true },
    'sm-competitors-meta': ['array-not-object'],
    'sm-sites': null,
    'sm-campaigns': 123,
    'sm-ai-dm': ['array-not-object'],
    'sm-media-library': { bad: true },
    'sm-wa-local-threads': 'bad',
  };
  assert.deepEqual(validateBackupPreferences(badTypes), {}, 'Wrong types are rejected for all new backup keys');

  const overCap = {
    'sm-contacts': Array.from({ length: 2001 }, () => ({})),
    'sm-competitors': Array.from({ length: 201 }, () => ({})),
    'sm-sites': Array.from({ length: 101 }, () => ({})),
    'sm-campaigns': Array.from({ length: 201 }, () => ({})),
    'sm-media-library': Array.from({ length: 41 }, () => ({})),
    'sm-wa-local-threads': Array.from({ length: 201 }, () => ({})),
  };
  assert.deepEqual(validateBackupPreferences(overCap), {}, 'Oversized arrays above caps are rejected');
});

test('backend/src/whatsapp-inbox.js write endpoints (/assign, /takeover, /reply) enforce workspace roles, validation, and revocation', async (t) => {
  const db = openDb(':memory:');
  db.exec(`INSERT INTO whatsapp_thread_meta(workspace_id,conversation_id,assignee,assignee_member_id,human_takeover,updated_by,updated_at)
    VALUES(1,'thread-9','Migrated label',NULL,0,NULL,'2026-12-14');`);
  const upstreamCalls = [];
  let replyHandler = (_url, opts) => Response.json({
    ok: true, conversationId: 'thread-9', mode: JSON.parse(opts.body).mode,
    id: 'wa_msg_1', status: 'sent', timestamp: '2026-12-14T18:30:00Z', dryRun: false, engine: 'cloud-api',
  });
  let companionMuted = false;
  const serviceKey = 'platform-modules-whatsapp-key-32chars';

  const app = createApp(db, {
    jwtSecret: 'platform-modules-jwt-secret',
    whatsappInboxEnv: {
      OMNI_WHATSAPP_WORKSPACE_ID: '1',
      OMNI_WHATSAPP_INSTALLATION_ID: 'inst-platform-qa',
      OMNI_WHATSAPP_SERVICE_URL: 'https://companion.invalid',
      OMNI_WHATSAPP_SERVICE_KEY: serviceKey,
    },
    whatsappInboxFetch: async (url, opts) => {
      upstreamCalls.push({ url, opts });
      if (opts.method === 'POST' && url.endsWith('/takeover')) {
        companionMuted = JSON.parse(opts.body).botMuted;
        return Response.json({ ok: true, conversationId: 'thread-9', botMuted: companionMuted });
      }
      if (opts.method === 'POST') return replyHandler(url, opts);
      if (url.endsWith('/messages')) {
        return Response.json({
          messages: [{ id: 'm1', conversationId: 'thread-9', direction: 'inbound', body: 'Need pricing' }],
        });
      }
      return Response.json({
        conversations: [{ id: 'thread-9', displayName: 'Client Nine', botMuted: companionMuted }],
      });
    },
  });

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  });

  const rpc = (relPath, token, body) =>
    fetch(`http://127.0.0.1:${server.address().port}/api/${relPath}`, {
      method: body !== undefined ? 'POST' : 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });

  const users = {};
  for (const role of ['owner', 'admin', 'editor', 'viewer', 'outsider']) {
    const email = `${role}-pm@example.invalid`;
    const reg = await rpc('auth/register', null, { email, name: ['admin','editor'].includes(role) ? 'Sana' : role, password: 'Synthetic-Password-42' });
    assert.equal(reg.status, 201);
    users[role] = await reg.json();
    if (['admin', 'editor', 'viewer'].includes(role)) {
      const inv = await rpc('workspaces/1/invite', users.owner.token, { email, role });
      assert.equal(inv.status, 201);
      const { invite_token } = await inv.json();
      const acc = await rpc('workspaces/1/accept', users[role].token, { token: invite_token });
      assert.equal(acc.status, 200);
    }
  }

  const base = 'workspaces/1/whatsapp/inbox/thread-9';
  const writePayloads = [
    ['/assign', { assignee: 'Ali' }],
    ['/takeover', { paused: true }],
    ['/reply', { body: 'Hello from QA' }],
  ];

  // 1. Unauthenticated requests rejected with 401
  for (const [suffix, payload] of writePayloads) {
    const res = await rpc(base + suffix, null, payload);
    assert.equal(res.status, 401, `Unauthenticated ${suffix} returns 401`);
  }

  // 2. Viewer and non-member outsider rejected with 403 whatsapp_forbidden (no upstream calls, no DB writes)
  for (const deniedRole of ['viewer', 'outsider']) {
    for (const [suffix, payload] of writePayloads) {
      const res = await rpc(base + suffix, users[deniedRole].token, payload);
      assert.equal(res.status, 403, `${deniedRole} ${suffix} returns 403`);
      assert.equal(res.headers.get('cache-control'), 'no-store');
      assert.equal((await res.json()).code, 'whatsapp_forbidden');
    }
  }
  assert.equal(upstreamCalls.length, 0, 'Forbidden roles never trigger upstream fetch');
  assert.deepEqual(
    db.prepare('SELECT conversation_id, assignee, human_takeover FROM whatsapp_thread_meta').all().map(row => ({ ...row })),
    [{ conversation_id: 'thread-9', assignee: 'Migrated label', human_takeover: 0 }],
    'Forbidden roles never mutate whatsapp_thread_meta'
  );

  // 3. Unbound workspace rejected with 503 whatsapp_unavailable
  const outsiderWs = await (await rpc('workspaces', users.outsider.token)).json();
  const unboundId = outsiderWs.workspaces[0].id;
  for (const [suffix, payload] of writePayloads) {
    const res = await rpc(`workspaces/${unboundId}/whatsapp/inbox/thread-9${suffix}`, users.outsider.token, payload);
    assert.equal(res.status, 503, `Unbound workspace ${suffix} returns 503`);
    assert.equal((await res.json()).code, 'whatsapp_unavailable');
  }

  // 4. Invalid conversationId rejected with 404 whatsapp_not_found
  for (const [suffix, payload] of writePayloads) {
    const res = await rpc(`workspaces/1/whatsapp/inbox/bad.id${suffix}`, users.owner.token, payload);
    assert.equal(res.status, 404, `Invalid conversationId on ${suffix} returns 404`);
    assert.equal((await res.json()).code, 'whatsapp_not_found');
  }

  // 5. Allowed roles (owner, admin, editor) succeed and preserve cross-fields
  const migrated = (await (await rpc(base, users.owner.token)).json()).meta;
  assert.deepEqual(migrated, { assignee: 'Migrated label', assigneeState: 'legacy', humanTakeover: false });
  const pendingInvite = await rpc('workspaces/1/invite', users.owner.token, { email: 'pending@example.invalid', role: 'editor' });
  assert.equal(pendingInvite.status, 201);
  const directory = (await (await rpc('workspaces/1/whatsapp/inbox', users.editor.token)).json()).assignees;
  const memberId = directory.find(m => m.isMe).id;
  const memberLabel = directory.find(m => m.isMe).label;
  const candidates = directory.filter(m => m.label.startsWith('Sana'));
  assert.equal(candidates.length, 2);
  assert.equal(new Set(candidates.map(m => m.label)).size, 2);
  assert.equal(directory.length, 3, 'no viewer, pending invite, or other-workspace member');
  assert.ok(directory.every(m => !Object.hasOwn(m, 'email') && !m.label.includes('@')));
  const excluded = db.prepare("SELECT id FROM workspace_members WHERE role='viewer' OR status='invited' OR workspace_id<>1").all();
  for (const row of excluded) assert.equal((await rpc(base + '/assign', users.owner.token, { memberId: row.id })).status, 409);
  const adminAssign = await rpc(base + '/assign', users.admin.token, { memberId });
  assert.equal(adminAssign.status, 200);
  assert.equal(adminAssign.headers.get('cache-control'), 'no-store');
  assert.equal((await adminAssign.json()).assignee, memberLabel);

  const editorTakeover = await rpc(base + '/takeover', users.editor.token, { paused: true });
  assert.equal(editorTakeover.status, 200);
  const takeoverBody = await editorTakeover.json();
  assert.equal(takeoverBody.assignee, memberLabel, 'takeover preserves existing assignee');
  assert.equal(takeoverBody.humanTakeover, true);

  const threadRead = await (await rpc(base, users.owner.token)).json();
  assert.deepEqual(threadRead.meta, { assignee: memberLabel, assigneeMemberId: memberId, assigneeState: 'active', humanTakeover: true });
  db.prepare("UPDATE workspace_members SET role='viewer' WHERE id=?").run(memberId);
  assert.equal((await rpc(base + '/assign', users.owner.token, { memberId })).status, 409);
  assert.equal((await (await rpc(base, users.owner.token)).json()).meta.assigneeState, 'inactive');
  db.prepare("UPDATE workspace_members SET role='editor' WHERE id=?").run(memberId);
  db.prepare("UPDATE whatsapp_thread_meta SET assignee_member_id=NULL,assignee='Old label' WHERE conversation_id='thread-9'").run();
  assert.deepEqual((await (await rpc(base, users.owner.token)).json()).meta, {
    assignee: 'Old label', assigneeState: 'legacy', humanTakeover: true,
  });

  // Input validation boundaries
  assert.equal((await rpc(base + '/assign', users.owner.token, { assignee: 'x'.repeat(121) })).status, 400);
  assert.equal((await rpc(base + '/takeover', users.owner.token, { paused: 'yes' })).status, 400);
  assert.equal((await rpc(base + '/reply', users.owner.token, { body: '' })).status, 400);
  assert.equal((await rpc(base + '/reply', users.owner.token, { body: 'a'.repeat(4097) })).status, 400);

  // Clearing assignee preserves humanTakeover; resuming clears humanTakeover
  const cleared = await (await rpc(base + '/assign', users.owner.token, { assignee: '' })).json();
  assert.equal(cleared.assignee, '');
  assert.equal(cleared.humanTakeover, true);
  const resumed = await (await rpc(base + '/takeover', users.admin.token, { paused: false })).json();
  assert.equal(resumed.humanTakeover, false);

  // 6. Template reply forwards headers, redirect:'error', and returns 201 receipt
  const tplReply = await rpc(base + '/reply', users.editor.token, {
    body: 'Your booking is confirmed.',
    mode: 'template',
    templateName: 'appointment_confirm',
  });
  assert.equal(tplReply.status, 201);
  const receipt = await tplReply.json();
  assert.equal(receipt.mode, 'template');
  assert.equal(receipt.status, 'accepted');
  assert.equal(receipt.dryRun, false);
  assert.equal(receipt.id, 'wa_msg_1');
  const takeoverCalls = upstreamCalls.filter((c) => c.opts.method === 'POST' && c.url.endsWith('/takeover'));
  assert.equal(takeoverCalls.length, 2, 'pause and resume both forward POST /takeover to companion');
  assert.equal(takeoverCalls[0].url, 'https://companion.invalid/internal/omni-inbox/conversations/thread-9/takeover');
  assert.equal(takeoverCalls[0].opts.redirect, 'error');
  assert.equal(takeoverCalls[0].opts.headers.Authorization, `Bearer ${serviceKey}`);
  assert.equal(takeoverCalls[0].opts.headers['X-Omni-Workspace-Id'], '1');
  assert.equal(takeoverCalls[0].opts.headers['X-Omni-Installation-Id'], 'inst-platform-qa');
  assert.equal(JSON.parse(takeoverCalls[0].opts.body).botMuted, true);
  assert.equal(JSON.parse(takeoverCalls[1].opts.body).botMuted, false);
  assert.equal(takeoverBody.companionSynced, true);
  assert.equal(resumed.companionSynced, true);

  const postCall = upstreamCalls.find((c) => c.opts.method === 'POST' && c.url.endsWith('/reply'));
  assert.equal(postCall.url, 'https://companion.invalid/internal/omni-inbox/conversations/thread-9/reply');
  assert.equal(postCall.opts.redirect, 'error');
  assert.equal(postCall.opts.headers.Authorization, `Bearer ${serviceKey}`);
  assert.equal(postCall.opts.headers['X-Omni-Workspace-Id'], '1');
  assert.equal(postCall.opts.headers['X-Omni-Installation-Id'], 'inst-platform-qa');
  assert.deepEqual(JSON.parse(postCall.opts.body), {
    body: 'Your booking is confirmed.',
    mode: 'template',
    templateName: 'appointment_confirm',
  });

  // Upstream error mapping (404 -> 404, 500 -> 502)
  replyHandler = () => new Response('', { status: 404 });
  assert.equal((await rpc(base + '/reply', users.owner.token, { body: 'Ping' })).status, 404);
  replyHandler = () => new Response('', { status: 500 });
  assert.equal((await rpc(base + '/reply', users.owner.token, { body: 'Ping' })).status, 502);

  // 7. Mid-flight role revocation during /reply rejects with 403
  replyHandler = () => {
    db.prepare("UPDATE workspace_members SET role='viewer' WHERE workspace_id=1 AND user_id=?").run(users.editor.user.id);
    return Response.json({ id: 'wa_msg_2', status: 'sent', timestamp: '2026-12-14T18:31:00Z' });
  };
  const revoked = await rpc(base + '/reply', users.editor.token, { body: 'Mid-flight demotion' });
  assert.equal(revoked.status, 403);
  assert.equal((await revoked.json()).code, 'whatsapp_forbidden');
});

// Connected comments: meta-inbox.js, yt-comments.js and listening.js mount into a separate Comments page that
// app.js builds (index.html is under a byte budget), and read the app through window.OmniAppHooks.
test('connected comments modules have their Comments page, nav entry and app bridge', () => {
  const appJs = read('app.js');
  for (const jsFile of ['meta-inbox.js', 'yt-comments.js', 'listening.js']) {
    assert.doesNotThrow(() => new vm.Script(read(jsFile), { filename: jsFile }), `${jsFile} parses`);
  }
  assert.match(appJs, /section\.id="s-comments"/, 'app.js builds the #s-comments section');
  assert.match(appJs, /id="comments-sources"/, 'the Comments page has #comments-sources');
  assert.match(appJs, /window\.OmniAppHooks=Object\.freeze\(\{beFetch,getBackend/, 'app.js defines the OmniAppHooks bridge');
  assert.match(appJs, /OmniYouTubeComments\?\.reset\(\)/, 'workspace switch and logout reset YouTube comments');
  assert.match(read('index.html'), /<button type="button" data-s="comments" title="Comments">/, 'the Comments nav row opens #s-comments');
  assert.match(appJs, /\["comments","Comments"\]/, 'More sheet and palette list Comments');
});
