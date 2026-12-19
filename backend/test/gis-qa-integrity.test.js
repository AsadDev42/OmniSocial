const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');
const postClock = require('../vendor/post-clock');

test('Temporal CRS (post-clock.js) rejects missing, non-string, blank, and padded time zones without host fallback', () => {
  for (const badZone of [undefined, null, '', '   ', 'Asia/Karachi ', ' UTC', 'Invalid/Zone', 123, {}]) {
    const res = postClock.classify('2026-06-15', '12:00', badZone);
    assert.equal(res.kind, 'invalid', `zone ${JSON.stringify(badZone)} must classify as invalid`);
    assert.deepEqual(res.instants, []);
    assert.ok(
      postClock.problem('2026-06-15', '12:00', badZone).includes('valid date, time and time zone'),
      `problem() must reject zone ${JSON.stringify(badZone)}`
    );
  }
  assert.equal(postClock.classify('2026-06-15', '12:00', 'UTC').kind, 'exact');
  assert.equal(postClock.classify('2026-10-04', '02:15', 'Australia/Lord_Howe').kind, 'skipped');
  assert.equal(postClock.classify('2026-04-05', '01:45', 'Australia/Lord_Howe').kind, 'repeated');
  assert.equal(postClock.classify('2026-09-27', '03:00', 'Pacific/Chatham').kind, 'skipped');
  assert.equal(postClock.classify('2026-03-29', '02:00', 'Antarctica/Troll').kind, 'skipped');
  assert.equal(postClock.classify('2026-10-25', '01:30', 'Antarctica/Troll').kind, 'repeated');
});

test('SQLite ER diagram (database-er.drawio) covers all persistent SQLite tables with valid topology', () => {
  const schemaSources = [
    path.join(ROOT, 'backend', 'src', 'schema.sql'),
    path.join(ROOT, 'backend', 'src', 'db.js'),
  ];
  const sqlTables = new Set();
  for (const file of schemaSources) {
    if (!fs.existsSync(file)) continue;
    const sql = fs.readFileSync(file, 'utf8');
    for (const m of sql.matchAll(/CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?([a-zA-Z0-9_]+)\s*\(/gi)) {
      const name = m[1];
      if (!name.endsWith('_new') && name !== 'stats_nullable') sqlTables.add(name);
    }
  }
  const erXml = fs.readFileSync(path.join(ROOT, 'docs', 'product', 'diagrams', 'database-er.drawio'), 'utf8');
  const erTables = new Set();
  for (const m of erXml.matchAll(/<mxCell\b[^>]*\bid="([^"]+)"[^>]*\bvertex="1"[^>]*\bparent="1"/g)) {
    erTables.add(m[1]);
  }
  const missing = [...sqlTables].filter((t) => !erTables.has(t)).sort();
  const extra = [...erTables].filter((t) => !sqlTables.has(t)).sort();
  assert.deepEqual(missing, [], `Missing SQLite tables in database-er.drawio: ${missing.join(', ')}`);
  assert.deepEqual(extra, [], `Unexpected tables in database-er.drawio: ${extra.join(', ')}`);
  assert.equal(erTables.size, sqlTables.size, 'database-er.drawio must contain every persistent SQLite table');

  // Verify every edge connects existing cell IDs (zero dangling edges) and zero duplicate IDs
  const allIds = [];
  for (const m of erXml.matchAll(/<mxCell\b[^>]*\bid="([^"]+)"/g)) allIds.push(m[1]);
  const idSet = new Set(allIds);
  assert.equal(idSet.size, allIds.length, 'database-er.drawio must have zero duplicate mxCell IDs');
  for (const m of erXml.matchAll(/<mxCell\b[^>]*\bedge="1"[^>]*>/g)) {
    const tag = m[0];
    const src = (tag.match(/\bsource="([^"]+)"/) || [])[1];
    const tgt = (tag.match(/\btarget="([^"]+)"/) || [])[1];
    assert.ok(src && idSet.has(src), `Dangling edge source in database-er.drawio: ${src}`);
    assert.ok(tgt && idSet.has(tgt), `Dangling edge target in database-er.drawio: ${tgt}`);
  }
});

test('Three.js stage enforces Euler rail alignment, WebGL probe context release, and reduced-motion hide', () => {
  const src = fs.readFileSync(path.join(ROOT, 'tools', 'three-stage', 'src', 'index.js'), 'utf8');
  assert.match(src, /\bEuler\b/, 'Three.js stage must import Euler for exact rail coordinate transforms');
  assert.match(src, /applyEuler\(outer \? outerRailEuler : innerRailEuler\)/, 'Orbital beads must use rail Euler transform');
  assert.match(src, /WEBGL_lose_context/, 'canUseWebGL probe must release temporary WebGL context');
  assert.ok(
    !src.includes('if (reducedQuery.matches && rafId)'),
    'Hero reduced-motion handler must hide canvas even when rafId is 0'
  );
});

test('Service worker cache and sitemap metadata reference only existing files on disk', () => {
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const cachedPaths = [...sw.matchAll(/"(\.\/[^"]+)"/g)].map((m) => m[1]);
  // The offline shell was deliberately slimmed to the app, public site entry and legal pages.
  assert.ok(cachedPaths.length >= 25, 'sw.js must retain the full offline shell manifest');
  for (const core of ['./index.html', './app.js', './app.css', './website/index.html', './privacy.html', './terms.html', './404.html']) {
    assert.ok(cachedPaths.includes(core), `sw.js offline shell must cache ${core}`);
  }
  for (const rel of cachedPaths) {
    const full = path.join(ROOT, rel.slice(2));
    assert.ok(fs.existsSync(full), `sw.js cached asset missing on disk: ${rel}`);
  }
  assert.match(sw, /rel === "website\/"[^\n]*\.\/website\/index\.html/, 'sw.js must serve ./website/ directory navigations from the cached website index');

  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  const prefix = 'https://asaddev42.github.io/OmniSocial/';
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  assert.equal(new Set(locs).size, locs.length, 'sitemap URLs must be unique');
  const tools = ['website/tools/', ...['character-counter', 'utm-builder', 'best-time-calculator'].map((slug) => `website/tools/${slug}.html`)];
  for (const rel of tools) {
    assert.ok(locs.includes(prefix + rel), `Public tool missing from sitemap: ${rel}`);
  }
  for (const loc of locs) {
    assert.ok(loc.startsWith(prefix), `Unexpected sitemap host: ${loc}`);
    const sub = loc.slice(prefix.length);
    const full = sub === '' || sub.endsWith('/') ? path.join(ROOT, sub, 'index.html') : path.join(ROOT, sub);
    assert.ok(fs.existsSync(full), `sitemap.xml URL missing on disk: ${loc}`);
    const html = fs.readFileSync(full, 'utf8');
    assert.ok(html.includes(`<link rel="canonical" href="${loc}">`), `Noncanonical sitemap entry: ${loc}`);
  }
});

test('Live layout geometry contracts prevent 1024px website header overflow, Compose Account squeeze, and diagram SW drift', () => {
  const editorialCss = fs.readFileSync(path.join(ROOT, 'website', 'editorial.css'), 'utf8');
  assert.match(
    editorialCss,
    /@media\s*\(min-width:\s*981px\)\s*and\s*\(max-width:\s*1120px\)/,
    'website/editorial.css must keep compact intermediate desktop nav rules for 981px-1120px viewports'
  );

  const workspaceCss = fs.readFileSync(path.join(ROOT, 'workspace.css'), 'utf8');
  assert.match(
    workspaceCss,
    /#s-composer\s+\.post-destination\{[^}]*minmax\(12\.5rem,1\.35fr\)/,
    'workspace.css must reserve >= 12.5rem for Compose Account select in 3-column mode'
  );
  assert.match(
    workspaceCss,
    /@container\(max-width:32rem\)\{[\s\S]*?#s-composer\s+\.post-destination\{grid-template-columns:minmax\(0,1fr\)\s+auto\}/,
    'workspace.css must wrap Platform above Account + Add account when .composer-main <= 32rem'
  );

  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const rev = (sw.match(/omnisocial-(v\d+(?:-r\d+)?)/) || [])[1];
  const techDiag = fs.readFileSync(path.join(ROOT, 'docs', 'product', 'diagrams', 'technical-architecture.drawio'), 'utf8');
  assert.ok(rev && techDiag.includes(`sw.js ${rev}`), `technical-architecture.drawio must match sw.js revision (${rev})`);
});

test('GIS schema parity: ER columns, zero diagram overlaps, SVG 17-symbol sprite, and direct-connection invalid-date CRS guard', () => {
  const { MIGRATIONS, openDb } = require('../src/db');
  const { encryptToken, loadKey } = require('../src/crypto-box');
  const { publishGuard } = require('../src/scheduler');

  // 1. ER diagram covers v25-v30 columns and has zero top-level bounding-box overlaps
  const erXml = fs.readFileSync(path.join(ROOT, 'docs', 'product', 'diagrams', 'database-er.drawio'), 'utf8');
  for (const col of ['posts.youtube_title', 'posts.recycle_until', 'share_links.review_binding', 'share_links.review_scope', 'whatsapp_thread_meta.assignee_member_id', 'whatsapp_rule_drafts.revision']) {
    assert.ok(erXml.includes(`id="${col}"`), `database-er.drawio missing required column cell: ${col}`);
  }
  const boxes = [];
  for (const m of erXml.matchAll(/<mxCell\b[^>]*\bid="([^"]+)"[^>]*\bvertex="1"[^>]*\bparent="1"[^>]*><mxGeometry\b([^>]*)\/>/g)) {
    const attrs = m[2];
    const num = (k) => Number((attrs.match(new RegExp(`\\b${k}="([^"]+)"`)) || [])[1]);
    const x = num('x'), y = num('y'), w = num('width'), h = num('height');
    if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(w) && Number.isFinite(h)) {
      boxes.push({ id: m[1], x1: x, y1: y, x2: x + w, y2: y + h });
    }
  }
  const tableNodes = [...erXml.matchAll(/<mxCell\b[^>]*\bid="([^"]+)"[^>]*\bvertex="1"[^>]*\bparent="1"/g)].length;
  assert.equal(boxes.length, tableNodes, 'Every ER table must have a box with valid coordinates');
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i], b = boxes[j];
      const overlaps = a.x1 < b.x2 && a.x2 > b.x1 && a.y1 < b.y2 && a.y2 > b.y1;
      assert.equal(overlaps, false, `ER tables overlap: ${a.id} and ${b.id}`);
    }
  }

  // 2. Technical architecture diagram cites exact SQLite migration count (v30)
  const techDiag = fs.readFileSync(path.join(ROOT, 'docs', 'product', 'diagrams', 'technical-architecture.drawio'), 'utf8');
  assert.ok(techDiag.includes(`v${MIGRATIONS.length}`), `technical-architecture.drawio must match schema v${MIGRATIONS.length}`);

  // 3. Platform SVG sprite integrity (every <use> reference across website/*.html exists in website/platform-icons.svg)
  const spriteSvg = fs.readFileSync(path.join(ROOT, 'website', 'platform-icons.svg'), 'utf8');
  const symbols = new Set([...spriteSvg.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  assert.ok(symbols.size >= 17, 'website/platform-icons.svg must define all 17 platform symbols');
  for (const entry of fs.readdirSync(path.join(ROOT, 'website'))) {
    if (!entry.endsWith('.html')) continue;
    const html = fs.readFileSync(path.join(ROOT, 'website', entry), 'utf8');
    for (const ref of html.matchAll(/platform-icons\.svg#([a-z0-9_-]+)/g)) {
      assert.ok(symbols.has(ref[1]), `${entry} references missing SVG symbol: #${ref[1]}`);
    }
  }

  // 4. Direct-connection Temporal CRS rejects impossible calendar date (2026-02-30) instead of rolling over to March 2
  const db = openDb(':memory:');
  try {
    const key = loadKey(require('node:crypto').randomBytes(32).toString('hex'));
    db.prepare('INSERT INTO users(email,password_hash,name) VALUES(?,?,?)').run('gis@example.invalid', 'h', 'GIS');
    const uid = db.prepare('SELECT last_insert_rowid() AS id').get().id;
    db.prepare('INSERT INTO workspaces(owner_id,name) VALUES(?,?)').run(uid, 'WS');
    const wid = db.prepare('SELECT last_insert_rowid() AS id').get().id;
    db.prepare('INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES(?,?,?,?,?)').run(wid, uid, 'gis@example.invalid', 'owner', 'active');
    const enc = encryptToken(JSON.stringify({ identifier: 'a.bsky.social', appPassword: 'abcd-efgh-ijkl-mnop', serviceUrl: 'https://bsky.social' }), key);
    db.prepare(
      `INSERT INTO social_connections(workspace_id,platform,handle,provider,status,access_token_enc,token_expires_at,connected_by)
       VALUES(?,?,?,?,?,?,?,?)`
    ).run(wid, 'Bluesky', '@gis.bsky.social', 'direct', 'connected', enc, '2026-02-30', uid);
    const guard = publishGuard(db, { user_id: uid, workspace_id: wid, platform: 'Bluesky', account: '@gis.bsky.social' }, {}, { tokenKey: key });
    assert.equal(guard.ok, false, 'Impossible calendar expiry 2026-02-30 must fail closed');
  } finally {
    db.close();
  }
});
