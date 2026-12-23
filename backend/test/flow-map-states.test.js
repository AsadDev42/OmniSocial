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
  // V-02: Compose has one UTM control. It is the tag button of the writing box (omni-media.js), because composer-media.js with the other builder is not loaded.
  assert.equal((indexHtml.match(/data-act="addUtm"/g) || []).length + (read('omni-media.js').match(/addUtm\(\)/g) || []).length, 1, 'Compose has one UTM control');
  assert.ok(!indexHtml.includes('composer-media.js'), 'the second UTM builder is not loaded next to it');
  // V-19: Dead closeAnd* keys removed from app.js
  // The phone "More" sheet now uses closeAndCmd and closeAndTheme, so a closeAnd* helper is dead only when nothing references it.
  for (const dead of ['closeAndCmd', 'closeAndSettings', 'closeAndShortcuts', 'closeAndTheme']) {
    const defined = appJs.includes(`function ${dead}(`);
    const referenced = appJs.includes(`data-act="${dead}"`) || indexHtml.includes(`data-act="${dead}"`);
    assert.ok(!defined || referenced, `dead function ${dead} removed from app.js`);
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

test('Chunk 6 live createApp() mounting: all Phase 3-7 routers respond on Express app & Voice remains strictly default-OFF', async () => {
  const http = require('node:http');
  const os = require('node:os');
  const { openDb } = require('../src/db');
  const { createApp } = require('../src/app');

  const ccJs = read('channel-connect.js');
  const swJs = read('sw.js');
  for (const mod of ['./media-studio.js', './copilot-ui.js', './i18n-rtl.js', './voice-copilot.js']) {
    assert.ok(ccJs.includes(mod), `${mod} wired in channel-connect.js PARITY_MODULES`);
    // The app works offline with what index.html loads. A module that is not loaded is not stored on the device either.
    assert.equal(swJs.includes(`"${mod}"`), read('index.html').includes(mod.slice(2)), `${mod} is precached exactly when the app loads it`);
  }
  assert.equal(swJs.includes('./vendor/voice/elevenlabs-client.js'), read('index.html').includes('voice-copilot.js'), 'the voice client is precached only together with the voice module');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-flow-p36-'));
  const db = openDb(path.join(tmpDir, 'test.db'));
  const app = createApp(db, { jwtSecret: 'flow-map-integration-test-secret-0123456789abcdef', nodeEnv: 'test' });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const reg = await fetch(`${base}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'flow-qa@example.invalid', password: 'StrongPassword123!' }),
    });
    assert.equal(reg.status, 201);
    const { token } = await reg.json();
    const authHeaders = { Authorization: `Bearer ${token}`, Accept: 'application/json' };

    for (const ep of [
      '/api/media',
      '/api/oauth-apps/byok',
      '/api/plugs',
      '/api/analytics/live/channels',
      '/api/ai/connectors',
      '/api/announcements',
    ]) {
      const res = await fetch(`${base}${ep}`, { headers: authHeaders });
      assert.equal(res.status, 200, `Mounted route ${ep} expected 200, got ${res.status}`);
    }

    // Phase 7 Opt-In Voice AI stays strictly default-OFF unless OMNI_VOICE_ENABLED=1
    const voiceStatus = await fetch(`${base}/api/voice/status`, { headers: authHeaders });
    assert.equal(voiceStatus.status, 200);
    const voiceJson = await voiceStatus.json();
    assert.equal(voiceJson.enabled, false, 'Voice module must default to disabled (OMNI_VOICE_ENABLED=0)');
    const voiceSession = await fetch(`${base}/api/voice/session`, {
      method: 'POST',
      headers: { ...authHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ agentKey: 'ops_copilot' }),
    });
    assert.equal(voiceSession.status, 403, 'POST /api/voice/session must fail closed (403) when default-OFF');
  } finally {
    await new Promise((resolve) => server.close(resolve));
    db.close();
    try { fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }); } catch { /* ignore */ }
  }
});

test('Node 22.13 SQLite compatibility: runImmediate falls back to SAVEPOINT when db.isTransaction is undefined', () => {
  const os = require('node:os');
  const { openDb } = require('../src/db');
  const { runImmediate } = require('../src/sqlite-transactions');
  const { getSystemRootSigner } = require('../src/crypto-signer');
  const { createEvidenceLedger } = require('../src/evidence-ledger');
  const { createAgentTrustEngine } = require('../src/agent-trust');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-node2213-tx-'));
  let db = null;
  try {
    db = openDb(path.join(tmpDir, 'test.db'));
    // Simulate Node 22.13 DatabaseSync where db.isTransaction is not yet implemented (undefined)
    const legacyDb = new Proxy(db, {
      get(target, prop, receiver) {
        if (prop === 'isTransaction') return undefined;
        const val = Reflect.get(target, prop, receiver);
        return typeof val === 'function' ? val.bind(target) : val;
      },
    });
    assert.equal(legacyDb.isTransaction, undefined);

    // 1. Nested runImmediate inside an active outer transaction succeeds + inner throw rolls back savepoint only
    runImmediate(legacyDb, 'outer_tx', () => {
      legacyDb.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('tx_outer_ok', '1')").run();
      assert.throws(() => {
        runImmediate(legacyDb, 'inner_fail', () => {
          legacyDb.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('tx_inner_rolled_back', '1')").run();
          throw new Error('simulated inner failure');
        });
      }, /simulated inner failure/);
      const okVal = runImmediate(legacyDb, 'inner_ok', () => {
        legacyDb.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('tx_inner_ok', '1')").run();
        return 'committed';
      });
      assert.equal(okVal, 'committed');
    });
    assert.equal(db.prepare("SELECT value FROM app_settings WHERE key = 'tx_outer_ok'").get()?.value, '1');
    assert.equal(db.prepare("SELECT value FROM app_settings WHERE key = 'tx_inner_rolled_back'").get(), undefined);
    assert.equal(db.prepare("SELECT value FROM app_settings WHERE key = 'tx_inner_ok'").get()?.value, '1');

    // 2. Full Phase 2 nested stack: agent-trust.issueAgentIdentity -> evidence-ledger.appendRecord -> crypto-signer on legacyDb
    db.prepare("INSERT INTO users (email, password_hash, name) VALUES ('n22@example.invalid', 'hash', 'N22')").run();
    db.prepare("INSERT INTO workspaces (name, owner_id) VALUES ('N22 WS', 1)").run();
    db.prepare("INSERT INTO workspace_members (workspace_id, user_id, email, role, status) VALUES (1, 1, 'n22@example.invalid', 'owner', 'active')").run();
    const signer = getSystemRootSigner(legacyDb);
    const ledger = createEvidenceLedger(legacyDb, signer);
    const trust = createAgentTrustEngine(legacyDb, { ledger });
    const issued = trust.issueAgentIdentity({
      workspaceId: 1,
      ownerUserId: 1,
      name: 'Node2213Agent',
      agentType: 'mcp_client',
      scopes: ['post.draft'],
      channelConstraints: ['Bluesky:@brand'],
      ttlDays: 7,
    });
    assert.ok(issued && issued.agent && issued.agent.id, 'issueAgentIdentity succeeds under nested Node 22.13 proxy');
    assert.equal(ledger.verifyChain('ws:1').valid, true);
  } finally {
    if (db) { try { db.close(); } catch { /* ignore */ } }
    try { fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }); } catch { /* ignore */ }
  }
});
