'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('FLOW-MAP.md exists and locks all 7 pre-code locks + approval status', () => {
  const flowMap = read('FLOW-MAP.md');
  assert.match(flowMap, /APPROVED BY OWNER/);
  for (const lock of ['Lock 1', 'Lock 2', 'Lock 3', 'Lock 4', 'Lock 5', 'Lock 6', 'Lock 7']) {
    assert.ok(flowMap.includes(lock), `FLOW-MAP.md must define ${lock}`);
  }
});

test('Chunk 2 & 3 flow fixes: zero Overview growth nav-clone, single AI DM simulator, single Compose UTM button, clean ACTIONS', () => {
  const indexHtml = read('index.html');
  const appJs = read('app.js');
  const campJs = read('campaigns-ai.js');
  const ccJs = read('channel-connect.js');
  const sitesJs = read('sites-funnels.js');

  // V-20: Overview does not build a 5-tile duplicate sidebar card
  assert.ok(!campJs.includes('overview-growth-grid'), 'campaigns-ai.js must not mount #overview-growth-grid on Overview');
  // V-16: Single unified AI DM simulator (no stacked #ai-sandbox-form)
  assert.ok(!campJs.includes('id="ai-sandbox-form"'), 'campaigns-ai.js must consolidate #ai-sandbox-form into #flow-sim-form');
  assert.ok(campJs.includes('id="flow-sim-faq"'), 'unified flow simulator includes FAQ pricing preset');
  // V-02: No legacy prompt-based addUtm button in index.html Compose tools
  assert.ok(!indexHtml.includes('data-act="addUtm"'), 'index.html removes legacy addUtm duplicate button');
  // V-19: Dead closeAnd* keys removed from app.js
  for (const dead of ['closeAndCmd', 'closeAndSettings', 'closeAndShortcuts', 'closeAndTheme']) {
    assert.ok(!appJs.includes(`function ${dead}(`), `dead function ${dead} removed from app.js`);
  }
  // V-11 & V-10: Inline Accounts connection strip and Library -> Sites Link-in-Bio handoff wired
  assert.ok(ccJs.includes('accounts-conn-summary'), 'channel-connect.js mounts inline #accounts-conn-summary in #s-accounts');
  assert.ok(sitesJs.includes('lib-open-sites-bio'), 'sites-funnels.js mounts Link-in-Bio handoff in #s-library');
  // Budget preserved strictly < 70,000 LF bytes
  const lfBytes = Buffer.byteLength(indexHtml.replace(/\r\n/g, '\n'), 'utf8');
  assert.ok(lfBytes < 70000, `index.html LF bytes (${lfBytes}) must remain < 70000`);
});

test('Chunk 4 mandatory 4-state coverage: Loading (aria-busy) and Error (role=alert) across workspace modules', () => {
  const modules = [
    'whatsapp-inbox.js',
    'contacts-crm.js',
    'sites-funnels.js',
    'campaigns-ai.js',
    'channel-connect.js',
    'composer-rich.js',
    'agents-hub.js',
    'automations-ui.js',
  ];
  for (const mod of modules) {
    const src = read(mod);
    assert.match(src, /aria-busy/, `${mod} must declare an aria-busy loading state`);
    assert.match(src, /role="alert"|setAttribute\("role",\s*(?:[^)]*?"alert"|"alert")\)/, `${mod} must declare a role="alert" error state`);
  }
  const waJs = read('whatsapp-inbox.js');
  assert.ok(waJs.includes('id="wa-inbox-empty"') && waJs.includes('class="empty"'), 'whatsapp-inbox.js defines explicit .empty state');
  assert.ok(waJs.includes('id="wa-inbox-retry-btn"'), 'whatsapp-inbox.js provides Retry button on error');
});
