const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');

test('Three.js website stage satisfies strict CSP, zero-CDN, fallback, cache, and isolation contracts', () => {
  const stageJsPath = path.join(ROOT, 'website', 'three-stage.js');
  const stageCssPath = path.join(ROOT, 'website', 'three-stage.css');
  const licensePath = path.join(ROOT, 'vendor', 'three', 'LICENSE');
  const homeHtmlPath = path.join(ROOT, 'website', 'index.html');
  const appHtmlPath = path.join(ROOT, 'index.html');
  const swPath = path.join(ROOT, 'sw.js');

  assert.ok(fs.existsSync(stageJsPath), 'website/three-stage.js bundle must exist locally');
  assert.ok(fs.existsSync(stageCssPath), 'website/three-stage.css must exist locally');
  assert.ok(fs.existsSync(licensePath), 'vendor/three/LICENSE MIT attribution must exist');

  const stageJs = fs.readFileSync(stageJsPath, 'utf8');
  const stageCss = fs.readFileSync(stageCssPath, 'utf8');
  const license = fs.readFileSync(licensePath, 'utf8');
  const homeHtml = fs.readFileSync(homeHtmlPath, 'utf8');
  const appHtml = fs.readFileSync(appHtmlPath, 'utf8');
  const sw = fs.readFileSync(swPath, 'utf8');

  assert.match(license, /MIT License/i, 'Three.js MIT license must be preserved');
  assert.ok(stageJs.length > 10000, 'website/three-stage.js must contain bundled Three.js runtime');
  for (const forbidden of ['unpkg.com', 'jsdelivr.net', 'cdnjs.cloudflare.com', 'esm.sh', 'fonts.googleapis.com']) {
    assert.ok(!stageJs.includes(forbidden), `website/three-stage.js must not reference CDN ${forbidden}`);
    assert.ok(!stageCss.includes(forbidden), `website/three-stage.css must not reference CDN ${forbidden}`);
    assert.ok(!homeHtml.includes(forbidden), `website/index.html must not reference CDN ${forbidden}`);
  }

  assert.match(homeHtml, /script-src 'self'/, 'website/index.html must preserve strict script-src CSP');
  assert.match(homeHtml, /style-src 'self'/, 'website/index.html must preserve strict style-src CSP');
  assert.ok(!/\sstyle\s*=/.test(homeHtml), 'website/index.html must contain zero inline style= attributes');
  assert.ok(!/\son[a-z]+\s*=/.test(homeHtml), 'website/index.html must contain zero inline on*= handlers');

  assert.match(homeHtml, /href="three-stage\.css"/, 'homepage must load three-stage.css');
  assert.match(homeHtml, /src="three-stage\.js"/, 'homepage must load three-stage.js');
  assert.match(homeHtml, /id="hero-3d-canvas"/, 'homepage hero must include subtle 3D backdrop canvas');
  assert.match(homeHtml, /id="studio-3d"/, 'homepage must include interactive #studio-3d section');
  assert.match(homeHtml, /id="studio-3d-toggle"/, 'homepage 3D stage must include WCAG Pause/Play control');
  assert.match(homeHtml, /class="studio-3d-fallback"/, 'homepage 3D stage must include static fallback');
  for (const mode of ['calendar', 'channels', 'queue', 'outreach']) {
    assert.match(homeHtml, new RegExp(`data-stage-mode="${mode}"`), `3D stage must provide mode button: ${mode}`);
  }
  const channelChips = homeHtml.match(/data-stage-channel="\d+"/g) || [];
  assert.equal(channelChips.length, 19, '3D stage must expose all 19 interactive channel spotlight chips');
  assert.match(homeHtml, /id="studio-3d-cta"/, '3D stage must include mode-synced app deep-link CTA');
  assert.match(homeHtml, /id="try-meter"/, 'post editor trial must include live character limit meter');
  assert.match(homeHtml, /class="try-quick-pills"/, 'post editor trial must include 1-click quick platform switcher');
  assert.match(homeHtml, /class="home-cta-band"/, 'homepage must include calm closing CTA band');

  const tryIdx = homeHtml.indexOf('id="try-form"');
  const wfIdx = homeHtml.indexOf('class="home-workflows"');
  const stageIdx = homeHtml.indexOf('id="studio-3d"');
  assert.ok(tryIdx > 0 && wfIdx > tryIdx, '#try-form must appear before .home-workflows');
  assert.ok(stageIdx > wfIdx, '#studio-3d must appear after .home-workflows so opening proof stays untouched');

  const detailPages = fs.readdirSync(path.join(ROOT, 'website')).filter((f) => f.endsWith('.html') && f !== 'index.html');
  assert.equal(detailPages.length, 9, 'website/ must keep exactly 9 detail pages (10 pages total)');
  for (const page of detailPages) {
    const html = fs.readFileSync(path.join(ROOT, 'website', page), 'utf8');
    assert.ok(!html.includes('three-stage.js'), `Detail page ${page} must not load homepage three-stage.js`);
  }

  const swRev = sw.match(/omnisocial-v41-r(\d+)/);
  assert.ok(swRev && Number(swRev[1]) >= 188, 'sw.js cache revision must be omnisocial-v41-r188 or newer');
  assert.match(sw, /\.\/website\/three-stage\.css/, 'sw.js WEBSITE_PROOF must include three-stage.css');
  assert.match(sw, /\.\/website\/three-stage\.js/, 'sw.js WEBSITE_PROOF must include three-stage.js');

  const appLfBytes = Buffer.byteLength(appHtml.replace(/\r\n/g, '\n'), 'utf8');
  assert.ok(appLfBytes < 70000, `index.html LF byte size (${appLfBytes}) must remain < 70,000`);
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
