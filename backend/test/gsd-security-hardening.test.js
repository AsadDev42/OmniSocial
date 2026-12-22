'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { createNativeDeps } = require('../src/native-engine');
const WA = require('../src/whatsapp-automation');

const ROOT = path.resolve(__dirname, '..', '..');

async function withServer(options, fn) {
  const db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: 'test-secret-0123456789abcdef', ...options });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    await fn({ base, db, app });
  } finally {
    await new Promise((resolve) => server.close(resolve));
    db.close();
  }
}

async function req(base, method, urlPath, { token, body, headers = {} } = {}) {
  const h = { ...headers };
  if (token) h.authorization = `Bearer ${token}`;
  if (body !== undefined && !h['content-type']) h['content-type'] = 'application/json';
  const res = await fetch(base + urlPath, {
    method,
    headers: h,
    body: body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body)),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, text, json };
}

async function registerUser(base, email, name = 'Tester') {
  const r = await req(base, 'POST', '/api/auth/register', {
    body: { email, password: 'Password123!', name },
  });
  assert.equal(r.status, 201, `register failed: ${r.text}`);
  return r.json.token;
}

test('Phase 1 security: /api/complete tenant isolation, SQLite backing, public webhook fail-closed, and email relay prevention', async () => {
  const sentEmails = [];
  const mailer = async (msg) => { sentEmails.push(msg); return { id: 'm1' }; };
  const publishCalls = [];
  const completeDeps = {
    env: { WHATSAPP_VERIFY_TOKEN: 'verify-xyz', WHATSAPP_APP_SECRET: 'meta-secret-123' },
    publishNow: async (_u, post) => { publishCalls.push(post); return { published: 1 }; },
  };
  await withServer({ mailer, completeDeps }, async ({ base, db }) => {
    const tokenA = await registerUser(base, 'alice@example.invalid', 'Alice');
    const tokenB = await registerUser(base, 'bob@example.invalid', 'Bob');

    // 1. SQLite-backed store (complete_approvals table created inside app db, not unlocked shared JSON)
    const tbl = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='complete_approvals'").get();
    assert.ok(tbl, 'complete_approvals table must exist in SQLite');

    // 2. Alice creates an approval with an arbitrary third-party victim email -> must NOT relay email
    const created = await req(base, 'POST', '/api/complete/approvals', {
      token: tokenA,
      body: {
        post: { id: 'post-42', title: 'Launch' },
        chain: [{ role: 'client' }],
        approverEmail: 'victim@external.invalid',
      },
    });
    assert.equal(created.status, 200, created.text);
    assert.equal(sentEmails.length, 0, 'arbitrary approverEmail must not be emailed');
    const approvalId = created.json.approval.id;
    const shareToken = created.json.approval.shareToken;
    assert.ok(shareToken && shareToken.startsWith('shr_'));

    // 3. Cross-tenant IDOR blocked: Bob cannot read, decide, comment, or delegate Alice's approval
    assert.equal((await req(base, 'GET', `/api/complete/approvals/${approvalId}`, { token: tokenB })).status, 404);
    assert.equal((await req(base, 'POST', `/api/complete/approvals/${approvalId}/decide`, { token: tokenB, body: { decision: 'approved' } })).status, 404);
    assert.equal((await req(base, 'POST', `/api/complete/approvals/${approvalId}/comment`, { token: tokenB, body: { text: 'hijack' } })).status, 404);

    // 4. Server-side approval hard gate: Alice cannot bypass stored pending approval by omitting approvalChain
    const blocked = await req(base, 'POST', '/api/complete/publish-now', {
      token: tokenA,
      body: { post: { id: 'post-42', text: 'Bypass attempt' } },
    });
    assert.equal(blocked.status, 409, 'stored pending approval must block publish-now');
    assert.equal(blocked.json.code, 'approval_gate');
    assert.equal(publishCalls.length, 0);

    // 5. Public client no-login share-decide works WITHOUT Bearer token, rejects bad token with 403
    const badShare = await req(base, 'POST', `/api/complete/approvals/${approvalId}/share-decide`, {
      body: { token: 'shr_wrong', decision: 'approved' },
    });
    assert.equal(badShare.status, 403);
    const okShare = await req(base, 'POST', `/api/complete/approvals/${approvalId}/share-decide`, {
      body: { token: shareToken, decision: 'approved', comment: 'Looks good' },
    });
    assert.equal(okShare.status, 200, okShare.text);

    // After approval, Alice can publish
    const pub = await req(base, 'POST', '/api/complete/publish-now', {
      token: tokenA,
      body: { post: { id: 'post-42', text: 'Approved post' } },
    });
    assert.equal(pub.status, 200, pub.text);
    assert.equal(publishCalls.length, 1);

    // 6. WhatsApp tenant isolation: Alice's agent name never leaks into Bob's status
    await req(base, 'POST', '/api/complete/whatsapp/agent', { token: tokenA, body: { agent: { name: 'AliceBot' } } });
    const bobWa = await req(base, 'GET', '/api/complete/whatsapp/status', { token: tokenB });
    assert.equal(bobWa.status, 200);
    assert.notEqual(bobWa.json.agent.name, 'AliceBot', 'WhatsApp state must be isolated per tenant');

    // 7. Public Meta WhatsApp webhook GET verify + POST HMAC check works without Bearer auth
    const verOk = await req(base, 'GET', '/api/complete/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=verify-xyz&hub.challenge=chal99');
    assert.equal(verOk.status, 200);
    assert.equal(verOk.text, 'chal99');
    const verBad = await req(base, 'GET', '/api/complete/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=chal99');
    assert.equal(verBad.status, 403);

    const payload = JSON.stringify({ entry: [] });
    const badSig = await req(base, 'POST', '/api/complete/whatsapp/webhook', {
      body: payload,
      headers: { 'x-hub-signature-256': 'sha256=deadbeef' },
    });
    assert.equal(badSig.status, 403);
    const goodSig = 'sha256=' + crypto.createHmac('sha256', 'meta-secret-123').update(payload).digest('hex');
    const okHook = await req(base, 'POST', '/api/complete/whatsapp/webhook', {
      body: payload,
      headers: { 'x-hub-signature-256': goodSig },
    });
    assert.equal(okHook.status, 200);
    assert.equal(okHook.json.signature, 'verified');

    // 8. /reports/dispatch-due ignores arbitrary client-supplied schedules (prevents email relay)
    const relay = await req(base, 'POST', '/api/complete/reports/dispatch-due', {
      token: tokenA,
      body: {
        schedules: [{ id: 'evil', enabled: true, email: 'victim@external.invalid', cadence: 'daily', nextRunAt: '2020-01-01T00:00:00Z' }],
      },
    });
    assert.equal(relay.status, 200);
    assert.equal(relay.json.due, 0);
    assert.equal(sentEmails.length, 0);
  });
});

test('Phase 1 security: WhatsApp webhook fails closed when WHATSAPP_APP_SECRET is unset', async () => {
  await withServer({ completeDeps: { env: {} } }, async ({ base }) => {
    const res = await req(base, 'POST', '/api/complete/whatsapp/webhook', { body: { entry: [] } });
    assert.equal(res.status, 503);
    assert.equal(res.json.code, 'webhook_secret_not_configured');
  });
});

test('Phase 1 security: native-engine blocks SSRF URLs (localhost, private IP, non-HTTPS)', async () => {
  let called = 0;
  const fetchFn = async () => { called += 1; return { ok: true, status: 200, text: async () => '{}' }; };
  const deps = createNativeDeps({
    env: {},
    fetchFn,
    accounts: {
      WordPress: { siteUrl: 'http://169.254.169.254/latest', username: 'a', token: 'b' },
      Mastodon: { instanceUrl: 'https://127.0.0.1', token: 'm' },
    },
  });
  const out = await deps.publishPost({ platforms: ['WordPress', 'Mastodon'], text: 'ssrf test' });
  assert.equal(out.published, 0);
  assert.equal(called, 0, 'blocked SSRF targets must never invoke fetch');
  for (const r of out.results) assert.equal(r.ok, false);
});

test('Phase 1 security: whatsapp-automation rejects credentialed/non-http QR service URLs', () => {
  assert.equal(WA.createQrClient({ WHATSAPP_QR_SERVICE_URL: 'ftp://evil.example' }), null);
  assert.equal(WA.createQrClient({ WHATSAPP_QR_SERVICE_URL: 'https://user:pass@qr.example' }), null);
});

test('Phase 1 release plumbing: update-check.js has no hardcoded v101 bust URLs', () => {
  const src = fs.readFileSync(path.join(ROOT, 'update-check.js'), 'utf8');
  assert.doesNotMatch(src, /\?v=101\b/, 'update-check.js must bust dynamically using target/APP_VERSION');
  assert.doesNotMatch(src, /showGate\("101"\)/, 'update-check.js demo hook must not hardcode 101');
});
