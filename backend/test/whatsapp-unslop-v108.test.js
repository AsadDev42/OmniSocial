// Regression contract for GSD v108 Unslopped WhatsApp 4-Tab Single-Page Hub & Global P0 Design Fixes.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

describe('v108 Unslop WhatsApp 4-tab hub & global P0 design contracts', () => {
  const waJs = read('whatsapp-inbox.js');
  const wtJs = read('walkthrough-2026-12-21.js');
  const wtCss = read('walkthrough-2026-12-21.css');
  const tokensCss = read('design-tokens.css');
  const versionJson = JSON.parse(read('version.json'));

  it('wires 4 single-page WhatsApp tabs (Chats, Automation, Tools & Profile, Setup) without dropping IDs', () => {
    for (const tab of ['"chats"', '"automation"', '"tools"', '"setup"']) {
      assert.ok(wtJs.includes(tab), `missing WhatsApp tab ${tab}`);
    }
    for (const id of ['wa-panel-chats', 'wa-panel-automation', 'wa-panel-tools', 'wa-panel-setup', 'wa-hub-tabs', 'wa-hub-head']) {
      assert.ok(wtJs.includes(id), `missing WhatsApp hub container ${id}`);
    }
    assert.match(wtJs, /wt-wa-sched-list/, 'scheduled messages list rendered');
    assert.match(wtJs, /wt-wa-rules-list/, 'custom logic rules list rendered');
    assert.match(wtJs, /wt-wa-profile-preview/, 'live business profile preview rendered');
  });

  it('upgrades WhatsApp chat UI with left/right bubbles, avatars, and inline composer mode tabs', () => {
    assert.match(waJs, /id="wa-composer-dock"/);
    assert.match(waJs, /id="wa-composer-tabs"/);
    assert.match(waJs, /data-wa-cmode="reply"/);
    assert.match(waJs, /data-wa-cmode="note"/);
    assert.match(waJs, /data-wa-cmode="saved"/);
    assert.match(waJs, /wa-msg-in/, 'incoming bubbles classed distinctly');
    assert.match(waJs, /wa-msg-out/, 'outgoing bubbles classed distinctly');
    assert.match(waJs, /wa-conv-row/, 'scannable contact rows with avatars');
    assert.match(waJs, /waThreadOpen/, 'mobile focused full-screen thread state synced');
  });

  it('locks global P0 contrast, violet accent, flush mobile bottomnav, and My Team subtitle order', () => {
    assert.match(tokensCss, /--color-accent:#6d28d9/, 'light mode accent aligned to OmniSocial Violet');
    assert.doesNotMatch(tokensCss, /--color-accent:#0f766e/, 'no leaked teal light accent');
    assert.match(wtCss, /--wt-violet-solid:var\(--ac-600,#7c3aed\)/, 'dark mode solid violet meets WCAG AA (>=5.7:1)');
    assert.match(wtCss, /\.ad-hm\.lv4.*#7c3aed/, 'dark mode Analytics heatmap contrast fixed');
    assert.match(wtCss, /\.ghost\.danger\{color:#b91c1c/, 'light mode danger ghost button contrast fixed');
    assert.match(wtCss, /border-radius:18px 18px 0 0!important/, 'mobile #bottomnav docked flush to prevent bottom bleed');
    assert.match(wtJs, /\$\("\.pagetitle \+ \.sub",sec\)/, 'My Team workspaces inserted after .sub');
  });

  it('keeps the forced-update version in lockstep across all release files', () => {
    const v = versionJson.version;
    assert.match(v, /^\d+$/);
    assert.ok(Number(v) >= 108, 'the release never goes back before v108');
    assert.equal(versionJson.cache, `omnisocial-v${v}`);
    assert.match(read('update-check.js'), new RegExp(`APP_VERSION\\s*=\\s*"${v}"`));
    assert.match(read('sw.js'), new RegExp(`CACHE\\s*=\\s*"omnisocial-v${v}"`));
    assert.match(read('docs/product/diagrams/technical-architecture.drawio'), new RegExp(`sw\\.js v${v}\\b`));
    const used = [...read('index.html').matchAll(/\?v=(\d+)/g)].map((m) => m[1]);
    assert.ok(used.length > 10);
    assert.deepEqual([...new Set(used)], [v], 'every asset in index.html carries the same version');
  });
});
