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

test('SQLite ER diagram (database-er.drawio) covers all 25 persistent SQLite tables with valid topology', () => {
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
  assert.equal(erTables.size, 25, 'database-er.drawio must contain all 25 persistent SQLite tables');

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
  assert.ok(cachedPaths.length >= 70, 'sw.js must retain full offline shell and proof manifest');
  for (const rel of cachedPaths) {
    const full = path.join(ROOT, rel.slice(2));
    assert.ok(fs.existsSync(full), `sw.js cached asset missing on disk: ${rel}`);
  }
  assert.match(sw, /isWebsiteRoot/, 'sw.js must refresh ./website/ directory navigations');

  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  const prefix = 'https://asaddev42.github.io/OmniSocial/';
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  assert.equal(locs.length, 13, 'sitemap.xml must list all 13 public pages');
  for (const loc of locs) {
    assert.ok(loc.startsWith(prefix), `Unexpected sitemap host: ${loc}`);
    const sub = loc.slice(prefix.length);
    const full = sub === '' || sub.endsWith('/') ? path.join(ROOT, sub, 'index.html') : path.join(ROOT, sub);
    assert.ok(fs.existsSync(full), `sitemap.xml URL missing on disk: ${loc}`);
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
  const rev = (sw.match(/omnisocial-v41-(r\d+)/) || [])[1];
  const techDiag = fs.readFileSync(path.join(ROOT, 'docs', 'product', 'diagrams', 'technical-architecture.drawio'), 'utf8');
  assert.ok(rev && techDiag.includes(`sw.js ${rev}`), `technical-architecture.drawio must match sw.js revision (${rev})`);
});
