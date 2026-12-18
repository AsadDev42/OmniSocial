const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');

test('Public onboarding uses real product proof and ships no decorative WebGL', () => {
  const read = name => fs.readFileSync(path.join(ROOT, name), 'utf8');
  const site = read('website/index.html');
  const app = read('index.html');
  for (const directory of ['website', 'website/tools']) {
    const pages = fs.readdirSync(path.join(ROOT, directory)).filter(x => x.endsWith('.html'));
    const prefix = directory === 'website' ? '../' : '../../';
    for (const name of pages) {
      const html = read(directory + '/' + name);
      assert.ok(html.includes(`href="${prefix}index.html?entry=signin#settings">Sign in</a>`), name);
      assert.doesNotMatch(html, /three-stage\.(?:js|css)|hero-3d-canvas|studio-3d-canvas/);
      assert.match(html, /script-src 'self'/);
      assert.match(html, /style-src 'self'/);
      assert.doesNotMatch(html, /\s(?:style|on[a-z]+)\s*=/);
    }
  }
  assert.match(site, /href="\.\.\/index\.html">Start planning free/);
  assert.match(site, /id="try-form"/);
  assert.match(site, /id="tour-calendar"/);
  assert.match(site, /src="screens\/calendar\.webp"/);
  assert.match(site, /id="try-meter"/);
  assert.equal((site.match(/<select id="try-platform"/g) || []).length, 1);
  assert.doesNotMatch(site, /data-(?:try|pick)-platform=/);
  assert.match(site, /<details class="home-practice" id="home-practice" hidden>/);
  assert.match(site, /<h3>On this device<\/h3>/);
  assert.match(site, /<h3>With a connected workspace<\/h3>/);
  assert.match(site, /class="home-cta-band"/);
  assert.match(app, /id="be-signin-btn"/);
  assert.doesNotMatch(read('sw.js'), /website\/three-stage\.(?:js|css)/);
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
