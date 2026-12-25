const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');

test('Public onboarding uses real product proof and ships no decorative WebGL', () => {
  const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
  const site = read('website/index.html');
  for (const directory of ['website', 'website/tools']) {
    const pages = fs.readdirSync(path.join(ROOT, directory)).filter(x => x.endsWith('.html'));
    for (const name of pages) {
      const html = read(directory + '/' + name);
      assert.doesNotMatch(html, /three-stage\.(?:js|css)|hero-3d-canvas|studio-3d-canvas/);
      assert.match(html, /script-src 'self'/);
      assert.match(html, /style-src 'self'/);
      assert.doesNotMatch(html, /\s(?:style|on[a-z]+)\s*=/);
    }
  }
  // The homepage proof is an interactive try-it form and a tabbed demo of the real tool.
  assert.match(site, /href="\.\.\/index\.html">Start free/);
  assert.match(site, /id="try-form"/);
  assert.match(site, /id="tab-calendar"/);
  assert.match(site, /id="panel-calendar"/);
  assert.match(site, /id="try-count"/);
  assert.equal((site.match(/<select id="try-platform"/g) || []).length, 1);
  assert.doesNotMatch(site, /data-(?:try|pick)-platform=/);
  assert.doesNotMatch(read('sw.js'), /website\/three-stage\.(?:js|css)/);
});

test('Every public page links to the app sign-in entry', () => {
  const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
  for (const directory of ['website', 'website/tools']) {
    const pages = fs.readdirSync(path.join(ROOT, directory)).filter(x => x.endsWith('.html'));
    const prefix = directory === 'website' ? '../' : '../../';
    for (const name of pages) {
      assert.ok(read(directory + '/' + name).includes(`href="${prefix}index.html?page=signin">Sign in</a>`), name);
    }
  }
});

// The screenshot tour left the homepage on 2026-12-19 (docs/product/FEATURE-GAP.md). Its proof is the demo above; the screenshots are on the inner pages.
test('Public pages show real product screenshots, and every picture they name exists', () => {
  const shown = new Set();
  for (const name of fs.readdirSync(path.join(ROOT, 'website')).filter(x => x.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(ROOT, 'website', name), 'utf8');
    for (const [, file] of html.matchAll(/(?:src|srcset|poster)="(screens\/[^" ]+)/g)) {
      assert.ok(fs.existsSync(path.join(ROOT, 'website', file)), `${name}: ${file}`);
      shown.add(file);
    }
  }
  for (const file of ['screens/film-write.mp4', 'screens/film-queue.mp4', 'screens/film-followup.mp4', 'screens/analytics.mp4', 'screens/phone-calendar.webp']) assert.ok(shown.has(file), file);
});

test('Homepage explains what stays on this device and what needs a backend, and ends with a call to action', () => {
  const site = fs.readFileSync(path.join(ROOT, 'website/index.html'), 'utf8');
  assert.match(site, /id="try-count" aria-live="polite"/);
  const answer = question => (site.split(`<h3>${question}</h3></summary>`)[1] || '').split('</details>')[0];
  assert.match(answer('Where does my data go?'), /stays in your browser[\s\S]*only if you export a backup or connect a backend/);
  assert.match(answer('Does it publish directly?'), /^<p>Not yet\.[\s\S]*needs the deployed OmniSocial backend with a connected account/);
  const end = site.slice(site.lastIndexOf('<div class="end">'), site.indexOf('</main>'));
  assert.match(end, /<h2>[^<]+<\/h2>[\s\S]*<a class="btn big" href="\.\.\/index\.html">Start free<\/a>/);
});

test('The app has the sign-in button that the public pages point to', () => {
  assert.match(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), /id="be-signin-btn"/);
});

test('The app index.html stays inside its byte budget', () => {
  const app = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.ok(Buffer.byteLength(app.replace(/\r\n/g, '\n')) < 70000);
});

test('Spec-Kit, OpenSpec, Superpowers, and Draw.io planning artifacts are present and valid', () => {
  const requiredFiles = [
    '.specify/memory/constitution.md',
    '.specify/specs/001-website-threejs-3d/spec.md',
    '.specify/specs/001-website-threejs-3d/plan.md',
    '.specify/specs/001-website-threejs-3d/data-model.md',
    '.specify/specs/001-website-threejs-3d/tasks.md',
    'openspec/changes/website-threejs-3d-stage/proposal.md',
    'openspec/changes/website-threejs-3d-stage/design.md',
    'openspec/changes/website-threejs-3d-stage/tasks.md',
    'openspec/changes/website-threejs-3d-stage/specs/public-website/spec.md',
    'docs/superpowers/plans/2026-12-17-website-threejs-3d-stage.md',
    'docs/product/diagrams/README.md',
    'docs/product/diagrams/user-flows.drawio',
    'docs/product/diagrams/technical-architecture.drawio',
    'docs/product/diagrams/database-er.drawio',
    'openspec/changes/omni-flow-ux-ui-upgrade/proposal.md',
    'openspec/changes/omni-flow-ux-ui-upgrade/design.md',
    'openspec/changes/omni-flow-ux-ui-upgrade/tasks.md',
    'openspec/changes/omni-flow-ux-ui-upgrade/specs/omni-flow-ux/spec.md',
    'docs/superpowers/plans/2026-12-17-omni-flow-ux-ui-upgrade.md',
  ];
  for (const rel of requiredFiles) {
    const abs = path.join(ROOT, rel);
    assert.ok(fs.existsSync(abs), `Missing planning artifact: ${rel}`);
    const content = fs.readFileSync(abs, 'utf8');
    assert.ok(content.trim().length > 100, `Planning artifact appears empty: ${rel}`);
    if (rel.endsWith('.drawio')) {
      assert.match(content, /<mxGraphModel[\s\S]*<\/mxGraphModel>/, `${rel} must be well-formed draw.io XML`);
      assert.ok(!content.includes('<!--'), `${rel} must contain no XML comments`);
    }
  }
});
