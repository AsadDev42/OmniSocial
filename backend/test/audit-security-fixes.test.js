'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { openDb, MIGRATIONS } = require('../src/db');
const { createApp } = require('../src/app');
const { publishGuard, publishPost, publishingHoldLookup, karachiToday } = require('../src/scheduler');
const { historicalDb } = require('./historical-db-fixture');

async function startApp(t, db, opts = {}) {
  const app = createApp(db, {
    jwtSecret: 'audit-security-fixes-test-secret-32chars',
    registrationOpen: true,
    whatsappInboxEnv: {},
    ...opts,
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  t.after(async () => {
    server.closeAllConnections?.();
    await new Promise((r) => server.close(r));
    try { db.close(); } catch { /* already closed */ }
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const req = async (method, urlPath, body, token, extraHeaders = {}) => {
    const res = await fetch(base + urlPath, {
      method,
      redirect: 'manual',
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...extraHeaders,
      },
      ...(body !== undefined ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
    });
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* non-json */ }
    return { status: res.status, headers: res.headers, text, json };
  };
  const register = async (email, name = 'Tester') => {
    const r = await req('POST', '/api/auth/register', { email, name, password: 'StrongPassword123!' });
    assert.equal(r.status, 201, JSON.stringify(r.json));
    return r.json;
  };
  return { base, req, register };
}

test('C1: CORS OPTIONS preflight passes (204) for opt-outs, review-decision, repeat, and billing routes', async (t) => {
  const db = openDb(':memory:');
  const { req } = await startApp(t, db);
  const origin = 'https://asaddev42.github.io';
  const preflight = (p, method) => req('OPTIONS', p, undefined, null, {
    Origin: origin,
    'Access-Control-Request-Method': method,
    'Access-Control-Request-Headers': 'content-type, authorization',
  });

  const allowed = [
    ['/api/outreach/opt-outs', 'GET'],
    ['/api/outreach/opt-outs', 'POST'],
    ['/api/posts/42/review-decision', 'POST'],
    ['/api/posts/42/review-opinion', 'GET'],
    ['/api/posts/42/review-opinion', 'POST'],
    ['/api/posts/42/repeat', 'POST'],
    ['/api/workspaces/1/billing', 'GET'],
    ['/api/workspaces/1/billing/checkout', 'POST'],
    ['/api/workspaces/1/billing/portal', 'POST'],
    ['/api/automations', 'GET'],
    ['/api/automations', 'POST'],
    ['/api/automations/auto_1', 'PATCH'],
    ['/api/automations/opt-outs', 'POST'],
    ['/api/integrations/connect-link', 'POST'],
    ['/api/media/med_0123456789abcdef01', 'DELETE'],
    ['/api/notifications/prefs', 'PUT'],
    ['/api/copilot/threads/1/messages', 'POST'],
  ];
  for (const [p, method] of allowed) {
    const r = await preflight(p, method);
    assert.equal(r.status, 204, `${method} ${p} expected 204, got ${r.status}: ${r.text}`);
    assert.equal(r.headers.get('access-control-allow-origin'), origin);
  }

  // Wrong methods still return 405 (including DELETE on /api/outreach/opt-outs, proving it beats outreach/:id)
  for (const [p, method] of [
    ['/api/outreach/opt-outs', 'DELETE'],
    ['/api/posts/42/review-decision', 'GET'],
    ['/api/posts/42/repeat', 'DELETE'],
    ['/api/workspaces/1/billing', 'POST'],
    ['/api/workspaces/1/billing/checkout', 'GET'],
    ['/api/workspaces/1/billing/portal', 'GET'],
  ]) {
    const r = await preflight(p, method);
    assert.equal(r.status, 405, `${method} ${p} expected 405, got ${r.status}`);
  }
});

test('H1: blocks secondary co-owner takeover, BulkPublish hijack via promoted viewer, and cross-tenant handle probing', async (t) => {
  const db = openDb(':memory:');
  const verifyCalls = [];
  const prevVerify = process.env.BULKPUBLISH_VERIFY_URL;
  const prevKey = process.env.BULKPUBLISH_API_KEY;
  const prevOwner = process.env.BULKPUBLISH_OWNER_USER_ID;
  t.after(() => {
    if (prevVerify === undefined) delete process.env.BULKPUBLISH_VERIFY_URL; else process.env.BULKPUBLISH_VERIFY_URL = prevVerify;
    if (prevKey === undefined) delete process.env.BULKPUBLISH_API_KEY; else process.env.BULKPUBLISH_API_KEY = prevKey;
    if (prevOwner === undefined) delete process.env.BULKPUBLISH_OWNER_USER_ID; else process.env.BULKPUBLISH_OWNER_USER_ID = prevOwner;
  });
  process.env.BULKPUBLISH_VERIFY_URL = 'https://provider.example.invalid/verify';
  process.env.BULKPUBLISH_API_KEY = 'synthetic-operator-key';

  const { req, register } = await startApp(t, db, {
    fetchImpl: async (url, opts) => {
      verifyCalls.push({ url, opts });
      return new Response(JSON.stringify({ ok: true, connected: true, external_account_id: 'ext-op-1' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    },
  });

  const opA = await register('operator-a@example.invalid', 'Operator A');
  const attackerB = await register('attacker-b@example.invalid', 'Attacker B');
  const outsiderC = await register('outsider-c@example.invalid', 'Outsider C');
  process.env.BULKPUBLISH_OWNER_USER_ID = String(opA.user.id);

  // Vector 1: Co-owner takeover blocked
  const wsA = (await req('GET', '/api/workspaces', undefined, opA.token)).json.workspaces[0].id;
  const invB = await req('POST', `/api/workspaces/${wsA}/invite`, { email: attackerB.user.email, role: 'editor' }, opA.token);
  assert.equal(invB.status, 201);
  assert.equal((await req('POST', `/api/workspaces/${wsA}/accept`, { token: invB.json.invite_token }, attackerB.token)).status, 200);
  const membersA = (await req('GET', `/api/workspaces/${wsA}/members`, undefined, opA.token)).json.members;
  const mA = membersA.find((m) => m.user_id === opA.user.id);
  const mB = membersA.find((m) => m.user_id === attackerB.user.id);
  // Primary owner promotes B to secondary co-owner (primary: false)
  assert.equal((await req('PUT', `/api/workspaces/${wsA}/members/${mB.id}`, { role: 'owner', primary: false }, opA.token)).status, 200);
  // Secondary co-owner B cannot seize primary (explicit or legacy omitted), demote A, remove A, or delete workspace
  assert.equal((await req('PUT', `/api/workspaces/${wsA}/members/${mB.id}`, { role: 'owner', primary: true }, attackerB.token)).status, 403);
  assert.equal((await req('PUT', `/api/workspaces/${wsA}/members/${mB.id}`, { role: 'owner' }, attackerB.token)).status, 403);
  assert.equal((await req('PUT', `/api/workspaces/${wsA}/members/${mA.id}`, { role: 'viewer' }, attackerB.token)).status, 403);
  assert.equal((await req('DELETE', `/api/workspaces/${wsA}/members/${mA.id}`, undefined, attackerB.token)).status, 403);
  assert.equal((await req('DELETE', `/api/workspaces/${wsA}`, undefined, attackerB.token)).status, 403);
  assert.equal(db.prepare('SELECT owner_id FROM workspaces WHERE id = ?').get(wsA).owner_id, opA.user.id);

  // Vector 3: Cross-tenant handle probing blocked (outsider C in C's own workspace cannot invoke operator's BULKPUBLISH_API_KEY)
  const wsC = (await req('GET', '/api/workspaces', undefined, outsiderC.token)).json.workspaces[0].id;
  const startC = await req('POST', '/api/connections/start', {
    workspace_id: wsC, platform: 'Instagram', handle: '@victim_handle', provider: 'bulkpublish',
  }, outsiderC.token);
  assert.equal(startC.status, 200);
  const completeC = await req('POST', '/api/connections/complete', {
    connection_id: startC.json.connection_id, state: startC.json.state,
  }, outsiderC.token);
  assert.equal(completeC.status, 403);
  assert.equal(verifyCalls.length, 0, 'cross-tenant probe must never hit BULKPUBLISH_VERIFY_URL');

  // Vector 2: BulkPublish hijack & Personal channel-hold sabotage via promoted viewer
  const wsB = (await req('GET', '/api/workspaces', undefined, attackerB.token)).json.workspaces
    .find((w) => w.owner_id === attackerB.user.id).id;
  const invOp = await req('POST', `/api/workspaces/${wsB}/invite`, { email: opA.user.email, role: 'viewer' }, attackerB.token);
  assert.equal(invOp.status, 201);
  assert.equal((await req('POST', `/api/workspaces/${wsB}/accept`, { token: invOp.json.invite_token }, opA.token)).status, 200);
  const membersB = (await req('GET', `/api/workspaces/${wsB}/members`, undefined, attackerB.token)).json.members;
  const opInWsB = membersB.find((m) => m.user_id === opA.user.id);
  // B (primary owner of wsB) transfers primary of wsB to opA while staying co-owner
  assert.equal((await req('PUT', `/api/workspaces/${wsB}/members/${opInWsB.id}`, { role: 'owner', primary: true }, attackerB.token)).status, 200);
  assert.equal(db.prepare('SELECT owner_id FROM workspaces WHERE id = ?').get(wsB).owner_id, opA.user.id);
  // B still cannot verify BulkPublish in wsB because req.userId !== bulkpublishOwnerId
  const startB = await req('POST', '/api/connections/start', {
    workspace_id: wsB, platform: 'Instagram', handle: '@op_personal', provider: 'bulkpublish',
  }, attackerB.token);
  assert.equal(startB.status, 200);
  const completeB = await req('POST', '/api/connections/complete', {
    connection_id: startB.json.connection_id, state: startB.json.state,
  }, attackerB.token);
  assert.equal(completeB.status, 403);
  assert.equal(verifyCalls.length, 0);

  // Even if B already had a connected BulkPublish connection in wsB (connected_by = attackerB),
  // publishGuard rejects it and pausing it cannot pause Operator A's Personal post.
  db.prepare("UPDATE social_connections SET status = 'connected', external_account_id = 'ext-b' WHERE id = ?")
    .run(startB.json.connection_id);
  const bpEnv = { BULKPUBLISH_API_KEY: 'synthetic-operator-key', BULKPUBLISH_OWNER_USER_ID: String(opA.user.id) };
  const teamPostInWsB = { id: 901, user_id: attackerB.user.id, workspace_id: wsB, platform: 'Instagram', account: '@op_personal' };
  assert.equal(publishGuard(db, teamPostInWsB, bpEnv).ok, false, 'publishGuard must require connected_by === ownerId');

  // Operator A connects their own account in wsA (authorized) and has a Personal post
  const startA = await req('POST', '/api/connections/start', {
    workspace_id: wsA, platform: 'Instagram', handle: '@op_personal', provider: 'bulkpublish',
  }, opA.token);
  const completeA = await req('POST', '/api/connections/complete', {
    connection_id: startA.json.connection_id, state: startA.json.state,
  }, opA.token);
  assert.equal(completeA.status, 200, JSON.stringify(completeA.json));
  assert.equal(verifyCalls.length, 1);
  assert.equal(db.prepare('SELECT connected_by FROM social_connections WHERE id = ?').get(startA.json.connection_id).connected_by, opA.user.id);

  // B pauses B's connection in wsB (whose owner_id is now opA)
  const connsB = (await req('GET', `/api/connections?workspace_id=${wsB}`, undefined, attackerB.token)).json.connections;
  const connB = connsB.find((c) => c.id === startB.json.connection_id);
  const pauseB = await req('POST', `/api/connections/${startB.json.connection_id}/publishing`, {
    workspace_id: wsB, paused: true, revision: connB.publishing_queue.revision,
  }, attackerB.token);
  assert.equal(pauseB.status, 200, JSON.stringify(pauseB.json));
  const personalPostA = { id: 902, user_id: opA.user.id, workspace_id: null, platform: 'Instagram', account: '@op_personal', date: karachiToday(), time: '00:01', timezone: 'Asia/Karachi' };
  assert.equal(publishingHoldLookup(db)(personalPostA), null, 'another workspace connection not connected by operator must not pause Personal posts');
  assert.equal(publishGuard(db, personalPostA, bpEnv).ok, true);
});

test('M1: billing-test handles null/invalid body (400), recovers after failed checkout, and enforces 10/min limit', async (t) => {
  const db = openDb(':memory:');
  let failStripe = true;
  let createCalls = 0;
  let lastSession = null;
  const stripeFetch = async (url, opts) => {
    if (failStripe) return new Response('upstream error', { status: 500 });
    const params = opts.body;
    if (opts.method === 'POST') {
      createCalls++;
      const unitAmount = Number(params.get('line_items[0][price_data][unit_amount]'));
      lastSession = {
        id: `cs_test_recover_${createCalls}`,
        livemode: false,
        mode: 'subscription',
        status: 'open',
        amount_total: unitAmount,
        currency: 'usd',
        client_reference_id: params.get('client_reference_id'),
        url: `https://checkout.stripe.com/c/pay/cs_test_recover_${createCalls}`,
      };
      return Response.json(lastSession);
    }
    return Response.json(lastSession);
  };
  const { req, register } = await startApp(t, db, {
    hosted: true,
    billing: { origin: 'https://planner.example', key: 'sk_test_synthetic', fetch: stripeFetch },
  });
  const owner = await register('billing-owner@example.invalid');
  const ws = (await req('GET', '/api/workspaces', undefined, owner.token)).json.workspaces[0].id;
  const basePath = `/api/workspaces/${ws}/billing`;

  // Null and array JSON bodies return 400 (never 502)
  assert.equal((await req('POST', `${basePath}/checkout`, 'null', owner.token)).status, 400);
  assert.equal((await req('POST', `${basePath}/checkout`, '[]', owner.token)).status, 400);

  // Also test billing-test.install directly with req.body === null (bypassing express.json strict mode) -> 400, not 502
  const express = require('express');
  const billingTest = require('../src/billing-test');
  const directApp = express();
  directApp.use((r, _res, next) => { r.body = null; r.userId = owner.user.id; next(); });
  billingTest.install(directApp, db, (_r, _res, next) => next(), { origin: 'https://planner.example' }, async () => { throw Error('should not call stripe'); });
  const directSrv = directApp.listen(0, '127.0.0.1');
  await new Promise((r) => directSrv.once('listening', r));
  t.after(async () => { directSrv.closeAllConnections?.(); await new Promise((r) => directSrv.close(r)); });
  const directNull = await fetch(`http://127.0.0.1:${directSrv.address().port}${basePath}/checkout`, { method: 'POST' });
  assert.equal(directNull.status, 400, 'direct req.body=null must return 400, not 502');

  // Failed Stripe creation returns 502 and cleans up session IS NULL row
  const failed = await req('POST', `${basePath}/checkout`, { plan: 'essentials', period: 'month', channels: 5 }, owner.token);
  assert.equal(failed.status, 502);
  assert.equal((await req('GET', basePath, undefined, owner.token)).json.state, 'none');

  // Switching plan/period/channels immediately recovers (200, never stuck in 409)
  failStripe = false;
  const recovered = await req('POST', `${basePath}/checkout`, { plan: 'team', period: 'year', channels: 12 }, owner.token);
  assert.equal(recovered.status, 200, JSON.stringify(recovered.json));
  assert.match(recovered.json.url, /^https:\/\/checkout\.stripe\.com\//);

  // Even a pre-existing stale session IS NULL row (simulated crash) is replaceable with a fresh ref
  db.prepare("UPDATE test_checkout SET session = NULL, ref = 'stale-crash-ref' WHERE workspace = ? AND owner = ?")
    .run(ws, owner.user.id);
  const replaced = await req('POST', `${basePath}/checkout`, { plan: 'essentials', period: 'year', channels: 20 }, owner.token);
  assert.equal(replaced.status, 200, JSON.stringify(replaced.json));
  assert.notEqual(db.prepare('SELECT ref FROM test_checkout WHERE workspace = ? AND owner = ?').get(ws, owner.user.id).ref, 'stale-crash-ref');

  // Rate limit: 10 requests/min per user+workspace; 6 counted requests used so far (directNull shares DB rate_limits), 4 more succeed, 11th returns 429
  for (let i = 0; i < 4; i++) {
    assert.equal((await req('GET', basePath, undefined, owner.token)).status, 200);
  }
  const throttled = await req('GET', basePath, undefined, owner.token);
  assert.equal(throttled.status, 429);
  assert.ok(Number(throttled.headers.get('retry-after')) >= 1);
});

test('M4: unauthenticated reset-password/verify-email ignore Authorization header and login/forgot enforce global per-account cap', async (t) => {
  const db = openDb(':memory:');
  const { req, register } = await startApp(t, db, { trustProxy: 1 });
  await register('victim-m4@example.invalid');
  await register('bystander-m4@example.invalid');

  // Rotating Authorization headers cannot bypass reset-password (10/15m)
  let lastReset;
  for (let i = 0; i < 11; i++) {
    lastReset = await req('POST', '/api/auth/reset-password',
      { token: 'shared-probe-token', new_password: 'NewPassword123!' },
      `fake-rotating-bearer-${i}`, { 'X-Forwarded-For': '198.51.100.10' });
  }
  assert.equal(lastReset.status, 429);

  // Rotating Authorization headers cannot bypass verify-email (20/15m)
  let lastVerify;
  for (let i = 0; i < 21; i++) {
    lastVerify = await req('POST', '/api/auth/verify-email',
      { token: 'shared-verify-token' },
      `fake-verify-bearer-${i}`, { 'X-Forwarded-For': '198.51.100.11' });
  }
  assert.equal(lastVerify.status, 429);

  // Distributed IPs targeting one account on /api/auth/login hit global per-account cap (30/15m)
  let lastLogin;
  for (let i = 1; i <= 31; i++) {
    lastLogin = await req('POST', '/api/auth/login',
      { email: 'victim-m4@example.invalid', password: 'WrongPassword!' },
      null, { 'X-Forwarded-For': `203.0.113.${i}` });
  }
  assert.equal(lastLogin.status, 429);
  // Another account is unaffected
  const otherOk = await req('POST', '/api/auth/login',
    { email: 'bystander-m4@example.invalid', password: 'StrongPassword123!' },
    null, { 'X-Forwarded-For': '203.0.113.99' });
  assert.equal(otherOk.status, 200);

  // Distributed IPs targeting one account on /api/auth/forgot-password hit global per-account cap (15/15m)
  let lastForgot;
  for (let i = 1; i <= 16; i++) {
    lastForgot = await req('POST', '/api/auth/forgot-password',
      { email: 'victim-m4@example.invalid' },
      null, { 'X-Forwarded-For': `192.0.2.${i}` });
  }
  assert.equal(lastForgot.status, 429);
});

test('M8: hosted.js preserves query strings on redirect, serves 404.html, and allowlists SEO/OG files', async (t) => {
  const db = openDb(':memory:');
  const { req } = await startApp(t, db, { hosted: true });

  const r1 = await req('GET', '/OmniSocial?share=abc123&invite=xyz');
  assert.equal(r1.status, 302);
  assert.equal(r1.headers.get('location'), '/OmniSocial/?share=abc123&invite=xyz');

  const r2 = await req('GET', '/OmniSocial/website?utm=test');
  assert.equal(r2.status, 302);
  assert.equal(r2.headers.get('location'), '/OmniSocial/website/?utm=test');

  const rTools = await req('GET', '/OmniSocial/website/tools?utm=calc');
  assert.equal(rTools.status, 302);
  assert.equal(rTools.headers.get('location'), '/OmniSocial/website/tools/?utm=calc');

  const r3 = await req('GET', '/?share=root99');
  assert.equal(r3.status, 302);
  assert.equal(r3.headers.get('location'), '/OmniSocial/?share=root99');

  const missing = await req('GET', '/OmniSocial/no-such-route');
  assert.equal(missing.status, 404);
  assert.match(missing.headers.get('content-type') || '', /text\/html/i);
  assert.match(missing.text, /<!doctype html>|<html/i);

  for (const asset of [
    'robots.txt', 'sitemap.xml', 'llms.txt', 'llms-full.txt', 'privacy-og.png',
    'website/tools/', 'website/tools/index.html', 'website/tools/character-counter.html',
    'website/tools/utm-builder.html', 'website/tools/best-time-calculator.html',
    'website/tools/tools.css', 'website/tools/tools.js',
  ]) {
    const res = await req('GET', `/OmniSocial/${asset}`);
    assert.equal(res.status, 200, `${asset} should be served in hosted mode`);
  }
  assert.equal((await req('GET', '/OmniSocial/backend/src/app.js')).status, 404);
});

test('M11: legacy WhatsApp thread metadata upgrades with preserved data', (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'omni-m11-mig-'));
  let migratedDb;
  t.after(() => {
    try { migratedDb?.close(); } catch { /* already closed */ }
    rmSync(dir, { recursive: true, force: true });
  });
  const file = path.join(dir, 'legacy.sqlite');
  const preThreadMetaVersion = MIGRATIONS.findIndex((sql) => sql.includes('whatsapp_thread_meta'));
  const legacy = historicalDb(file, preThreadMetaVersion);
  legacy.exec(`CREATE TABLE whatsapp_thread_meta (
    workspace_id INTEGER NOT NULL, conversation_id TEXT NOT NULL,
    assignee TEXT NOT NULL DEFAULT '', human_takeover INTEGER NOT NULL DEFAULT 0,
    updated_by INTEGER, updated_at TEXT NOT NULL, PRIMARY KEY (workspace_id, conversation_id)
  );
  INSERT INTO whatsapp_thread_meta VALUES (1, 'legacy-thread', 'Old Assignee', 0, NULL, '2026-12-14');`);
  legacy.close();
  migratedDb = openDb(file);
  assert.equal(migratedDb.prepare('PRAGMA user_version').get().user_version, MIGRATIONS.length);
  assert.ok(migratedDb.prepare('PRAGMA table_info(whatsapp_thread_meta)').all().some((c) => c.name === 'assignee_member_id'));
  assert.ok(migratedDb.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='test_checkout'").get());

  assert.equal(migratedDb.prepare("SELECT assignee FROM whatsapp_thread_meta WHERE conversation_id='legacy-thread'").get().assignee,'Old Assignee');
});

test('M6: WhatsApp checks exact conversations and GDPR export stays user-scoped', async (t) => {
  const db = openDb(':memory:');
  const base64Key = 'AbCdEfGhIjKlMnOpQrStUvWxYz012345+/=._~-9876543210';
  const { req, register } = await startApp(t, db, {
    whatsappInboxEnv: {
      OMNI_WHATSAPP_WORKSPACE_ID: '1',
      OMNI_WHATSAPP_INSTALLATION_ID: 'inst-m6',
      OMNI_WHATSAPP_SERVICE_URL: 'https://companion.example.invalid',
      OMNI_WHATSAPP_SERVICE_KEY: base64Key,
    },
    whatsappInboxFetch: async (url) => {
      if (url.endsWith('/bogus-thread/messages')) return new Response('', { status: 404 });
      if (url.endsWith('/real-thread/messages')) {
        return Response.json({ messages: [{ id: 'm1', conversationId: 'real-thread', direction: 'inbound', body: 'Hi' }] });
      }
      return Response.json({ conversations: [{ id: 'real-thread', displayName: 'Client' }] });
    },
  });
  const owner = await register('export-owner@example.invalid', 'Owner');
  const viewer = await register('export-viewer@example.invalid', 'Viewer');
  const ws = (await req('GET', '/api/workspaces', undefined, owner.token)).json.workspaces[0].id;
  const inv = await req('POST', `/api/workspaces/${ws}/invite`, { email: viewer.user.email, role: 'viewer' }, owner.token);
  await req('POST', `/api/workspaces/${ws}/accept`, { token: inv.json.invite_token }, viewer.token);

  // Base64 key works for real thread and rejects bogus thread without writing whatsapp_thread_meta
  const roster = (await req('GET', `/api/workspaces/${ws}/whatsapp/inbox`, undefined, owner.token)).json.assignees;
  const myMemberId = roster.find((m) => m.isMe).id;
  const bogusAssign = await req('POST', `/api/workspaces/${ws}/whatsapp/inbox/bogus-thread/assign`, { memberId: myMemberId }, owner.token);
  assert.equal(bogusAssign.status, 404);
  assert.equal(db.prepare("SELECT COUNT(*) c FROM whatsapp_thread_meta WHERE conversation_id='bogus-thread'").get().c, 0);

  const realAssign = await req('POST', `/api/workspaces/${ws}/whatsapp/inbox/real-thread/assign`, { memberId: myMemberId }, owner.token);
  assert.equal(realAssign.status, 200);
  const noteRes = await req('POST', `/api/workspaces/${ws}/whatsapp/inbox/real-thread/notes`, {
    text: 'VIP customer note', requestId: '11111111-1111-4111-8111-111111111111',
  }, owner.token);
  assert.equal(noteRes.status, 201);

  // Add outreach opt-out and carousel reference for GDPR export check
  assert.equal((await req('POST', '/api/outreach/opt-outs', { brand: '@DoNotContact', blocked: true }, owner.token)).status, 200);
  const postRes = await req('POST', '/api/posts', { platform: 'Instagram', text: 'Carousel post', status: 'draft', post_type: 'carousel' }, owner.token);
  assert.equal(postRes.status, 201);
  db.prepare(`INSERT INTO post_carousel_references(post_id, manifest_version, revision, references_json) VALUES (?, 1, 1, '[]')`)
    .run(postRes.json.id);

  const ownerExport = (await req('GET', '/api/auth/export', undefined, owner.token)).json;
  assert.equal(ownerExport.outreach_opt_outs.length, 1);
  assert.equal(ownerExport.outreach_opt_outs[0].brand, '@DoNotContact');
  assert.equal(ownerExport.post_carousel_references.length, 1);
  assert.equal(ownerExport.post_carousel_references[0].post_id, postRes.json.id);
  assert.equal(ownerExport.whatsapp_team_notes.length, 1);
  assert.equal(ownerExport.whatsapp_team_notes[0].text, 'VIP customer note');
  assert.equal(ownerExport.whatsapp_team_notes[0].origin, undefined, 'internal companion origin must not leak in export');
  assert.equal(ownerExport.whatsapp_thread_meta.length, 1);
  assert.equal(ownerExport.whatsapp_thread_meta[0].conversation_id, 'real-thread');

  // Viewer does not receive workspace WhatsApp notes/meta in their export
  const viewerExport = (await req('GET', '/api/auth/export', undefined, viewer.token)).json;
  assert.deepEqual(viewerExport.whatsapp_team_notes, []);
  assert.deepEqual(viewerExport.whatsapp_thread_meta, []);

});

test('M6: invalid WhatsApp service keys keep the bridge disabled', async (t) => {
  for (const badKey of ['invalid!key-with-bang-01234567890123456', 'a'.repeat(257)]) {
    const dbBad = openDb(':memory:');
    const appBad = await startApp(t, dbBad, {
      whatsappInboxEnv: {
        OMNI_WHATSAPP_WORKSPACE_ID: '1',
        OMNI_WHATSAPP_INSTALLATION_ID: 'inst-bad',
        OMNI_WHATSAPP_SERVICE_URL: 'https://companion.example.invalid',
        OMNI_WHATSAPP_SERVICE_KEY: badKey,
      },
    });
    const u = await appBad.register('badkey@example.invalid');
    const r = await appBad.req('GET', '/api/workspaces/1/whatsapp/inbox', undefined, u.token);
    assert.equal(r.status, 503, `bad service key (${badKey.length} chars) must disable bridge`);
  }
});

test('Low sharp edges: loopback secret URL rejects non-http schemes (ftp://localhost) and .env.example defaults to production', async (t) => {
  const res = await publishPost(
    { id: 1, platform: 'Instagram', account: '@a', text: 'hi', date: '2020-01-01', time: '09:00', timezone: 'Asia/Karachi' },
    { BULKPUBLISH_API_KEY: 'k', BULKPUBLISH_API_URL: 'ftp://localhost/mcp' }
  );
  assert.equal(res.state, 'failed');
  assert.match(res.detail, /https/i);

  // Also verify connect-team secretUrlOk rejects ftp://localhost for VERIFY_URL
  const db = openDb(':memory:');
  const prevManualVerify = process.env.MANUAL_VERIFY_URL;
  t.after(() => {
    if (prevManualVerify === undefined) delete process.env.MANUAL_VERIFY_URL;
    else process.env.MANUAL_VERIFY_URL = prevManualVerify;
  });
  process.env.MANUAL_VERIFY_URL = 'ftp://localhost/verify';
  let fetched = 0;
  const { req, register } = await startApp(t, db, {
    fetchImpl: async () => { fetched++; return Response.json({ ok: true }); },
  });
  const u = await register('ftpcheck@example.invalid');
  const start = await req('POST', '/api/connections/start', { platform: 'Instagram', handle: '@ftpcheck', provider: 'manual' }, u.token);
  const comp = await req('POST', '/api/connections/complete', { connection_id: start.json.connection_id, state: start.json.state }, u.token);
  assert.equal(comp.status, 409);
  assert.equal(fetched, 0);

  const envExample = fs.readFileSync(path.join(__dirname, '..', '.env.example'), 'utf8');
  assert.match(envExample, /^NODE_ENV=production$/m);
  assert.doesNotMatch(envExample, /^NODE_ENV=development$/m);
});

test('P1-1 & P2-1 security regression: editor cannot self-approve via status case/aliases or mutate posted team posts', async (t) => {
  const db = openDb(':memory:');
  const { req, register } = await startApp(t, db);
  const owner = await register('secowner@example.invalid');
  const editor = await register('seceditor@example.invalid');
  const wsId = (await req('GET', '/api/workspaces', undefined, owner.token)).json.workspaces[0].id;
  const inv = await req('POST', `/api/workspaces/${wsId}/invite`, { email: 'seceditor@example.invalid', role: 'editor' }, owner.token);
  assert.equal(inv.status, 201, JSON.stringify(inv.json));
  const acc = await req('POST', `/api/workspaces/${wsId}/accept`, { token: inv.json.invite_token }, editor.token);
  assert.equal(acc.status, 200, JSON.stringify(acc.json));

  const draft = await req('POST', '/api/posts', {
    platform: 'Instagram', text: 'Editor draft', date: karachiToday(), time: '10:00', status: 'draft', workspace_id: wsId
  }, editor.token);
  assert.equal(draft.status, 201, JSON.stringify(draft.json));

  for (const bypassStatus of ['READY', 'Ready', 'scheduled', 'ready to post', 'ready to publish', 'POSTED', 'published', 'live']) {
    const attempt = await req('PUT', `/api/posts/${draft.json.id}`, { status: bypassStatus }, editor.token);
    assert.equal(attempt.status, 403, `editor must get 403 for status="${bypassStatus}"`);
  }
  const rowAfterBypass = db.prepare('SELECT status, approved_by FROM posts WHERE id = ?').get(draft.json.id);
  assert.equal(rowAfterBypass.status, 'draft');
  assert.equal(rowAfterBypass.approved_by, null);

  // Owner approves and marks posted; editor cannot mutate even when omitting status
  assert.equal((await req('PUT', `/api/posts/${draft.json.id}`, { status: 'ready' }, owner.token)).status, 200);
  const markPosted = await req('PUT', `/api/posts/${draft.json.id}`, { status: 'posted', date: '2026-01-15', time: '10:00' }, owner.token);
  assert.equal(markPosted.status, 200, JSON.stringify(markPosted.json));
  const silentMut = await req('PUT', `/api/posts/${draft.json.id}`, { text: 'tampered after publish' }, editor.token);
  assert.equal(silentMut.status, 403, 'editor must not mutate posted team post when omitting status');
  const rowAfterPosted = db.prepare('SELECT status, text, approved_by FROM posts WHERE id = ?').get(draft.json.id);
  assert.equal(rowAfterPosted.status, 'posted');
  assert.equal(rowAfterPosted.text, 'Editor draft');
  assert.equal(rowAfterPosted.approved_by, owner.user.id);
});

test('P0-5 security regression: DELETE /api/auth/me downgrades ex-editor share links to feedback_only instead of escalating to owner approval', async (t) => {
  const db = openDb(':memory:');
  const { req, register } = await startApp(t, db);
  const owner = await register('shareowner@example.invalid');
  const editor = await register('shareeditor@example.invalid');
  const wsId = (await req('GET', '/api/workspaces', undefined, owner.token)).json.workspaces[0].id;
  const inv = await req('POST', `/api/workspaces/${wsId}/invite`, { email: 'shareeditor@example.invalid', role: 'editor' }, owner.token);
  assert.equal(inv.status, 201);
  assert.equal((await req('POST', `/api/workspaces/${wsId}/accept`, { token: inv.json.invite_token }, editor.token)).status, 200);

  const post = await req('POST', '/api/posts', {
    platform: 'Instagram', text: 'Needs review', date: '2026-12-20', time: '10:00', status: 'review', workspace_id: wsId
  }, editor.token);
  assert.equal(post.status, 201);
  const share = await req('POST', `/api/posts/${post.json.id}/share`, { feedback_only: false }, editor.token);
  assert.equal(share.status, 201);

  const del = await req('DELETE', '/api/auth/me', { password: 'StrongPassword123!' }, editor.token);
  assert.equal(del.status, 200, JSON.stringify(del.json));
  const linkRow = db.prepare('SELECT revoked, feedback_only FROM share_links WHERE post_id = ?').get(post.json.id);
  assert.equal(linkRow.feedback_only, 1, 'ex-editor share link must become feedback_only on account deletion');
  // Link stays viewable (Cycle 12) but client approval cannot escalate post status to ready
  const viewRes = await req('GET', `/api/share/${share.json.token}`);
  assert.equal(viewRes.status, 200);
  const approveAttempt = await req('POST', `/api/share/${share.json.token}/comment`, { author_name: 'Attacker', action: 'approve', body: 'ok' });
  const postAfter = db.prepare('SELECT status, approved_by FROM posts WHERE id = ?').get(post.json.id);
  assert.equal(postAfter.status, 'review', `ex-editor share link must not approve post (comment status ${approveAttempt.status})`);
  assert.equal(postAfter.approved_by, null);
});

test('P1-13 & P1-11 security regression: sync preserves null analytics metrics and author_id=NULL does not grant editor access', async (t) => {
  const db = openDb(':memory:');
  const { req, register } = await startApp(t, db);
  const owner = await register('nullowner@example.invalid');
  const ed1 = await register('nulled1@example.invalid');
  const ed2 = await register('nulled2@example.invalid');
  const wsId = (await req('GET', '/api/workspaces', undefined, owner.token)).json.workspaces[0].id;
  for (const [email, tok] of [['nulled1@example.invalid', ed1.token], ['nulled2@example.invalid', ed2.token]]) {
    const inv = await req('POST', `/api/workspaces/${wsId}/invite`, { email, role: 'editor' }, owner.token);
    assert.equal(inv.status, 201);
    assert.equal((await req('POST', `/api/workspaces/${wsId}/accept`, { token: inv.json.invite_token }, tok)).status, 200);
  }
  const p = await req('POST', '/api/posts', {
    platform: 'Instagram', text: 'Ed1 draft', date: '2026-12-20', status: 'draft', workspace_id: wsId
  }, ed1.token);
  assert.equal(p.status, 201);
  assert.equal((await req('DELETE', '/api/auth/me', { password: 'StrongPassword123!' }, ed1.token)).status, 200);
  // Post now has author_id = NULL; unassigned ed2 must still receive 403
  const hijack = await req('PUT', `/api/posts/${p.json.id}`, { text: 'hijacked' }, ed2.token);
  assert.equal(hijack.status, 403);

  // Analytics sync omits reach/engagement -> remains NULL, not fabricated 0
  const s1 = await req('POST', '/api/sync', {
    stats: [{ platform: 'Instagram', account: '@m', date: '2026-12-10', followers: 100 }]
  }, owner.token);
  assert.equal(s1.status, 200, JSON.stringify(s1.json));
  const s2 = await req('POST', '/api/sync', {
    base_version: s1.json.sync_version,
    stats: [{ platform: 'Instagram', account: '@m', date: '2026-12-10', followers: 120 }]
  }, owner.token);
  assert.equal(s2.status, 200, JSON.stringify(s2.json));
  const row = db.prepare("SELECT followers, reach, engagement, posts_count FROM stats WHERE user_id = ? AND date = '2026-12-10'").get(owner.user.id);
  assert.equal(row.followers, 120);
  assert.equal(row.reach, null);
  assert.equal(row.engagement, null);
  assert.equal(row.posts_count, null);
});
