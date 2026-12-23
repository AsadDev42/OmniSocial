'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '../..');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { createJobStore } = require('../src/job-store');
const { processWorkflowJobs } = require('../src/scheduler');
const { TOOLS } = require('../src/mcp-core');
const { WIDGET_RESOURCES } = require('../src/mcp-widgets');
const { computePkceS256 } = require('../src/oauth-provider');
const { verifyWebhookSignature } = require('../src/webhooks-dispatcher');
const { parseFeedXml } = require('../src/rss-poller');
const { runCli } = require('../cli');
const { OmniSocialClient, verifyWebhookSignature: sdkVerifyWebhook } = require('../../packages/sdk');
const { OmniSocial: N8nOmniNode, verifyOmniWebhook } = require('../../packages/n8n-node/OmniSocial.node');

const PUBLIC_DNS_LOOKUP = async () => [{ address: '93.184.216.34', family: 4 }];
const PRIVATE_DNS_LOOKUP = async () => [{ address: '169.254.169.254', family: 4 }];

function makeTestEnv(extraOpts = {}) {
  const db = openDb(':memory:');
  const jwtSecret = crypto.randomBytes(32).toString('hex');
  const encryptionKey = crypto.randomBytes(32).toString('hex');
  const app = createApp(db, {
    jwtSecret,
    encryptionKey,
    registrationOpen: true,
    schedulerMode: 'off',
    authWebhookUrl: 'disabled-for-local-test',
    lookupImpl: PUBLIC_DNS_LOOKUP,
    ...extraOpts,
  });
  return { db, app, jwtSecret, encryptionKey };
}

async function startServer(app) {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  return { server, base };
}

async function httpJson(base, method, reqPath, body, headers = {}) {
  const res = await fetch(`${base}${reqPath}`, {
    method,
    redirect: 'manual',
    headers: {
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = null; }
  return { status: res.status, headers: res.headers, text, json };
}

async function registerOwner(base, email = 'p2owner@example.test', name = 'P2 Owner') {
  const reg = await httpJson(base, 'POST', '/api/auth/register', {
    email,
    password: 'StrongPassword!123456',
    name,
  });
  assert.equal(reg.status, 201, reg.text);
  const ws = await httpJson(base, 'GET', '/api/workspaces', undefined, {
    Authorization: `Bearer ${reg.json.token}`,
  });
  assert.equal(ws.status, 200);
  const workspaceId = ws.json.workspaces[0].id;
  return { token: reg.json.token, user: reg.json.user, workspaceId };
}

test('Phase 2 MCP Core: 26 English tools, 4 zero-CDN ui:// widgets, Streamable HTTP + SSE, Trust Gate & Evidence Ledger', async () => {
  const { db, app } = makeTestEnv();
  const { server, base } = await startServer(app);
  try {
    const owner = await registerOwner(base, 'mcp26@example.test');
    const auth = { Authorization: `Bearer ${owner.token}` };

    // Mint a scoped API key with full write capabilities for MCP testing
    const keyRes = await httpJson(base, 'POST', '/api/api-keys', {
      workspace_id: owner.workspaceId,
      name: 'MCP Integration Key',
      scopes: [
        'mcp.read', 'mcp.write', 'post.read', 'post.draft', 'post.review', 'post.ready', 'post.delete',
        'channel.read', 'analytics.read', 'queue.read', 'slot.read', 'rss.read', 'rss.write',
        'webhook.read', 'shortlink.read', 'shortlink.write', 'trust.read',
      ],
    }, auth);
    assert.equal(keyRes.status, 201, keyRes.text);
    assert.ok(keyRes.json.secret.startsWith('omni_live_'));
    const mcpAuth = { Authorization: `Bearer ${keyRes.json.secret}` };

    const rpc = async (method, params, id = 1) => {
      const r = await httpJson(base, 'POST', '/api/mcp', { jsonrpc: '2.0', id, method, params }, mcpAuth);
      assert.equal(r.status, 200, r.text);
      assert.ok(r.headers.get('mcp-session-id'));
      return r.json.result;
    };

    const callTool = async (name, args = {}) => {
      const res = await rpc('tools/call', { name, arguments: args });
      assert.equal(res.isError, undefined, `Tool ${name} failed: ${res.content?.[0]?.text}`);
      return JSON.parse(res.content[0].text);
    };

    // 1. Initialize + tools/list -> exact 26 tools
    const init = await rpc('initialize', { protocolVersion: '2025-06-18' });
    assert.equal(init.protocolVersion, '2025-06-18');
    assert.deepEqual(init.capabilities, { tools: {}, resources: {} });

    const { tools } = await rpc('tools/list', {});
    // 26 core tools plus the 10 omnisocial_* completion-layer tools (complete-mcp-tools.js).
    const coreTools = tools.filter((t) => !t.name.startsWith('omnisocial_'));
    const completionTools = tools.filter((t) => t.name.startsWith('omnisocial_'));
    assert.equal(coreTools.length, 26, 'MCP must expose exactly 26 core tools');
    assert.equal(completionTools.length, 10, 'MCP must expose exactly 10 completion tools');
    assert.equal(tools.length, 36, 'MCP must expose exactly 36 tools in total');
    assert.equal(TOOLS.length, 36);
    assert.equal(coreTools.filter((t) => t.annotations.readOnlyHint === true).length, 17);
    assert.equal(coreTools.filter((t) => t.annotations.readOnlyHint === false).length, 9);

    // 2. Notification returns 202 Accepted
    const notif = await httpJson(base, 'POST', '/api/mcp', { jsonrpc: '2.0', method: 'notifications/initialized' }, mcpAuth);
    assert.equal(notif.status, 202);

    // 3. Streamable HTTP SSE stream (?once=1)
    const sse = await httpJson(base, 'GET', '/api/mcp?once=1', undefined, mcpAuth);
    assert.equal(sse.status, 200);
    assert.match(sse.headers.get('content-type') || '', /text\/event-stream/);
    assert.ok(sse.text.includes('event: endpoint'));
    assert.ok(sse.text.includes('event: ready'));

    // 4. resources/list & resources/read for all 4 ui:// MCP Apps widgets (strict zero-CDN CSP!)
    const { resources } = await rpc('resources/list', {});
    assert.equal(resources.length, 4);
    assert.deepEqual(
      resources.map((r) => r.uri),
      ['ui://omni/calendar', 'ui://omni/composer', 'ui://omni/analytics', 'ui://omni/trust-ledger']
    );
    assert.equal(WIDGET_RESOURCES.length, 4);

    for (const resMeta of resources) {
      const readRes = await rpc('resources/read', { uri: resMeta.uri });
      assert.equal(readRes.contents.length, 1);
      const html = readRes.contents[0].text;
      assert.ok(html.includes('<!DOCTYPE html>'));
      assert.ok(!/https?:\/\/[^\s"'<>]+(?:cdn|unpkg|jsdelivr|googleapis|cdnjs)/i.test(html), `CDN found in ${resMeta.uri}`);
      assert.ok(!/<script\b/i.test(html), `Script tag found in ${resMeta.uri}`);
      assert.ok(!/\son[a-z]+\s*=/i.test(html), `Inline event handler found in ${resMeta.uri}`);
      assert.ok(!/\sstyle\s*=/i.test(html), `Inline style= attribute found in ${resMeta.uri}`);
    }

    // 5. Exercise ALL 26 MCP tools!
    const schemaAll = await callTool('get_platform_schema', {});
    assert.equal(schemaAll.ok, true);
    assert.ok(schemaAll.platforms.length >= 27);

    const created = await callTool('create_post', {
      platform: 'Bluesky',
      text: 'MCP Phase 2 draft post',
      status: 'draft',
      workspace_id: owner.workspaceId,
    });
    assert.ok(created.id > 0);
    assert.equal(created.creation_method, 'mcp');

    const fetched = await callTool('get_post', { id: created.id });
    assert.equal(fetched.id, created.id);

    const updated = await callTool('update_post', { id: created.id, text: 'MCP Phase 2 updated caption' });
    assert.equal(updated.text, 'MCP Phase 2 updated caption');

    const rescheduled = await callTool('reschedule_post', { id: created.id, date: '2030-05-01', time: '14:30', timezone: 'UTC' });
    assert.equal(rescheduled.date, '2030-05-01');
    assert.equal(rescheduled.time, '14:30');

    const inReview = await callTool('update_post_status', { id: created.id, status: 'review' });
    assert.equal(inReview.status, 'review');

    const resultUpdated = await callTool('update_post_result', { id: created.id, reach: 1200, saves: 45, clicks: 89 });
    assert.equal(resultUpdated.result_reach, 1200);

    const listedPosts = await callTool('list_posts', { status: 'review' });
    assert.ok(listedPosts.some((p) => p.id === created.id));

    const nextSlot = await callTool('find_next_slot', { workspace_id: owner.workspaceId, platform: 'Bluesky', timezone: 'UTC' });
    assert.equal(nextSlot.found, true);

    assert.ok(Array.isArray(await callTool('list_accounts', {})));
    assert.ok(Array.isArray(await callTool('list_workspaces', {})));
    assert.ok(Array.isArray(await callTool('list_connections', { workspace_id: owner.workspaceId })));
    assert.ok(Array.isArray(await callTool('list_team_members', { workspace_id: owner.workspaceId })));
    assert.ok(Array.isArray(await callTool('list_inbox', {})));
    assert.ok(Array.isArray(await callTool('analytics_summary', {})));
    assert.ok(Array.isArray(await callTool('publish_queue', {})));

    const channelSets = await callTool('list_channel_sets', { workspace_id: owner.workspaceId });
    assert.equal(channelSets.ok, true);

    const rssCreated = await callTool('create_rss_feed', {
      workspace_id: owner.workspaceId,
      name: 'Engineering Blog',
      url: 'https://example.com/feed.xml',
      channel_keys: ['Bluesky'],
      target_status: 'draft',
    });
    assert.equal(rssCreated.ok, true);
    const rssListed = await callTool('list_rss_feeds', { workspace_id: owner.workspaceId });
    assert.equal(rssListed.feeds.length, 1);

    const whListed = await callTool('list_webhooks', { workspace_id: owner.workspaceId });
    assert.equal(whListed.ok, true);

    const slCreated = await callTool('create_short_link', {
      workspace_id: owner.workspaceId,
      target_url: 'https://example.com/launch',
      slug: 'mcp-launch',
    });
    assert.equal(slCreated.short_link.slug, 'mcp-launch');

    const streak = await callTool('get_posting_streak', { workspace_id: owner.workspaceId, timezone: 'UTC' });
    assert.equal(streak.ok, true);

    // Outreach add + list (needs outreach.write on a separate full-scope key)
    const fullKey = await httpJson(base, 'POST', '/api/api-keys', {
      workspace_id: owner.workspaceId,
      name: 'Full Scope Key',
      scopes: ['*'],
    }, auth);
    const rpcFull = async (name, args) => {
      const r = await httpJson(base, 'POST', '/api/mcp', {
        jsonrpc: '2.0', id: 99, method: 'tools/call', params: { name, arguments: args },
      }, { Authorization: `Bearer ${fullKey.json.secret}` });
      assert.equal(r.status, 200);
      assert.equal(r.json.result.isError, undefined, r.json.result.content?.[0]?.text);
      return JSON.parse(r.json.result.content[0].text);
    };
    const outAdded = await rpcFull('add_outreach', { brand: '@acme_brand' });
    assert.equal(outAdded.brand, '@acme_brand');
    const outListed = await callTool('list_outreach', {});
    assert.ok(outListed.some((o) => o.brand === '@acme_brand'));

    const delRes = await callTool('delete_post', { id: created.id });
    assert.equal(delRes.ok, true);

    // 6. Verify immutable SHA-256 evidence_ledger & agent_trace_spans recorded every write!
    const trustStatus = await callTool('get_agent_trust_status', { workspace_id: owner.workspaceId });
    assert.equal(trustStatus.ok, true);
    assert.equal(trustStatus.evidence_chain.valid, true);
    assert.ok(trustStatus.evidence_chain.checkedCount >= 8, `Expected >= 8 ledger rows, got ${trustStatus.evidence_chain.checkedCount}`);
    const spanCount = db.prepare('SELECT COUNT(*) AS n FROM agent_trace_spans WHERE workspace_id = ?').get(owner.workspaceId).n;
    assert.ok(spanCount >= 20, `Expected >= 20 trace spans, got ${spanCount}`);

    // 7. Fail-closed check: read-only API key cannot call write tools!
    const roKey = await httpJson(base, 'POST', '/api/api-keys', {
      workspace_id: owner.workspaceId,
      name: 'Read Only Key',
      scopes: ['post.read', 'mcp.read'],
    }, auth);
    const denied = await httpJson(base, 'POST', '/api/mcp', {
      jsonrpc: '2.0', id: 77, method: 'tools/call',
      params: { name: 'create_post', arguments: { platform: 'Bluesky', text: 'Should fail', workspace_id: owner.workspaceId } },
    }, { Authorization: `Bearer ${roKey.json.secret}` });
    assert.equal(denied.status, 200);
    assert.equal(denied.json.result.isError, true);
    assert.match(denied.json.result.content[0].text, /Trust Gate denied|scope_insufficient/i);
  } finally {
    server.close();
    db.close();
  }
});

test('Phase 2 OAuth2 RFC 7591 DCR, PKCE S256 Authorize/Token/Refresh/Revoke, Approved Apps & Self-Hosted MCP Relays', async () => {
  const { db, app } = makeTestEnv();
  const { server, base } = await startServer(app);
  try {
    const owner = await registerOwner(base, 'oauth2@example.test');
    const auth = { Authorization: `Bearer ${owner.token}` };

    // 1. Discovery metadata (RFC 8414 + RFC 9728)
    const asMeta = await httpJson(base, 'GET', '/.well-known/oauth-authorization-server');
    assert.equal(asMeta.status, 200);
    assert.ok(asMeta.json.registration_endpoint.endsWith('/api/oauth/register'));
    assert.deepEqual(asMeta.json.code_challenge_methods_supported, ['S256']);

    const prMeta = await httpJson(base, 'GET', '/.well-known/oauth-protected-resource');
    assert.equal(prMeta.status, 200);
    assert.ok(prMeta.json.resource.endsWith('/api/mcp'));

    // 2. DCR rejects non-HTTPS non-loopback redirect URI
    const badDcr = await httpJson(base, 'POST', '/api/oauth/register', {
      client_name: 'Bad Client',
      redirect_uris: ['http://evil.example.com/cb'],
    });
    assert.equal(badDcr.status, 400);

    // 3. DCR succeeds with loopback redirect URI
    const dcr = await httpJson(base, 'POST', '/api/oauth/register', {
      client_name: 'Cursor MCP Client',
      redirect_uris: ['http://127.0.0.1:49999/callback'],
      scope: 'mcp.read mcp.write post.read post.draft',
    });
    assert.equal(dcr.status, 201, dcr.text);
    assert.ok(dcr.json.client_id.startsWith('omni_app_'));
    assert.ok(dcr.json.client_secret.startsWith('omni_sec_'));

    // 4. PKCE S256 Authorization Code flow
    const codeVerifier = crypto.randomBytes(32).toString('base64url');
    const codeChallenge = computePkceS256(codeVerifier);
    const authz = await httpJson(base, 'POST', '/api/oauth/authorize', {
      client_id: dcr.json.client_id,
      redirect_uri: 'http://127.0.0.1:49999/callback',
      response_type: 'code',
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      scope: 'mcp.read mcp.write post.read post.draft',
      state: 'xyz123',
      workspace_id: owner.workspaceId,
    }, auth);
    assert.equal(authz.status, 200, authz.text);
    assert.ok(authz.json.code.startsWith('omni_code_'));

    // Wrong PKCE verifier rejected!
    const badTok = await httpJson(base, 'POST', '/api/oauth/token', {
      grant_type: 'authorization_code',
      client_id: dcr.json.client_id,
      client_secret: dcr.json.client_secret,
      code: authz.json.code,
      redirect_uri: 'http://127.0.0.1:49999/callback',
      code_verifier: 'wrong-verifier-value',
    });
    assert.equal(badTok.status, 400);

    // Correct PKCE verifier succeeds!
    const tok = await httpJson(base, 'POST', '/api/oauth/token', {
      grant_type: 'authorization_code',
      client_id: dcr.json.client_id,
      client_secret: dcr.json.client_secret,
      code: authz.json.code,
      redirect_uri: 'http://127.0.0.1:49999/callback',
      code_verifier: codeVerifier,
    });
    assert.equal(tok.status, 200, tok.text);
    assert.ok(tok.json.access_token.startsWith('omni_oauth_'));
    assert.ok(tok.json.refresh_token.startsWith('omni_ref_'));

    // OAuth token works on Streamable HTTP MCP!
    const mcpPing = await httpJson(base, 'POST', '/api/mcp', {
      jsonrpc: '2.0', id: 1, method: 'tools/call',
      params: { name: 'create_post', arguments: { platform: 'Bluesky', text: 'Via OAuth2 MCP', status: 'draft', workspace_id: owner.workspaceId } },
    }, { Authorization: `Bearer ${tok.json.access_token}` });
    assert.equal(mcpPing.status, 200, mcpPing.text);
    assert.equal(mcpPing.json.result.isError, undefined);

    // Refresh token rotation works!
    const refreshed = await httpJson(base, 'POST', '/api/oauth/token', {
      grant_type: 'refresh_token',
      client_id: dcr.json.client_id,
      client_secret: dcr.json.client_secret,
      refresh_token: tok.json.refresh_token,
    });
    assert.equal(refreshed.status, 200);
    assert.notEqual(refreshed.json.access_token, tok.json.access_token);

    // Approved Apps lists the app (no client_secret exposed!)
    const apps = await httpJson(base, 'GET', `/api/oauth/apps?workspace_id=${owner.workspaceId}`, undefined, auth);
    assert.equal(apps.status, 200);
    assert.equal(apps.json.apps.length, 1);
    assert.equal(apps.json.apps[0].client_secret, undefined);

    // Revoke token -> subsequent MCP call returns 401
    const rev = await httpJson(base, 'POST', '/api/oauth/revoke', { token: refreshed.json.access_token });
    assert.equal(rev.status, 200);
    const afterRev = await httpJson(base, 'POST', '/api/mcp', { jsonrpc: '2.0', id: 2, method: 'ping' }, {
      Authorization: `Bearer ${refreshed.json.access_token}`,
    });
    assert.equal(afterRev.status, 401);

    // Delete approved app
    const delApp = await httpJson(base, 'DELETE', `/api/oauth/apps/${apps.json.apps[0].id}`, undefined, auth);
    assert.equal(delApp.status, 200);

    // 5. Self-Hosted MCP Relays (rejects SSRF localhost URL, accepts public HTTPS)
    const badRelay = await httpJson(base, 'POST', '/api/mcp/relays', {
      workspace_id: owner.workspaceId,
      target_url: 'http://127.0.0.1:9000/mcp',
      label: 'Bad Local Relay',
    }, auth);
    assert.equal(badRelay.status, 400);

    const relay = await httpJson(base, 'POST', '/api/mcp/relays', {
      workspace_id: owner.workspaceId,
      target_url: 'https://selfhosted.example.com/api/mcp',
      label: 'Home Lab Relay',
    }, auth);
    assert.equal(relay.status, 201, relay.text);
    assert.ok(relay.json.relay_token.startsWith('omni_relay_'));

    const hb = await httpJson(base, 'POST', '/api/mcp/relays/heartbeat', {}, {
      Authorization: `Bearer ${relay.json.relay_token}`,
    });
    assert.equal(hb.status, 200);
    assert.ok(hb.json.last_seen_at);

    const listRelays = await httpJson(base, 'GET', `/api/mcp/relays?workspace_id=${owner.workspaceId}`, undefined, auth);
    assert.equal(listRelays.json.relays.length, 1);
    assert.equal(listRelays.json.relays[0].relay_token, undefined);
  } finally {
    server.close();
    db.close();
  }
});

test('Phase 2 Public REST API v1 (36 endpoints), Ed25519 Signed Requests, Per-Key Rate Limits & Trust REST Routes', async () => {
  const { db, app } = makeTestEnv();
  const { server, base } = await startServer(app);
  try {
    const owner = await registerOwner(base, 'apiv1@example.test');
    const auth = { Authorization: `Bearer ${owner.token}` };

    // 1. OpenAPI 3.1 manifest
    const spec = await httpJson(base, 'GET', '/api/v1/openapi.json');
    assert.equal(spec.status, 200);
    assert.equal(spec.json.openapi, '3.1.0');
    assert.ok(Object.keys(spec.json.paths).length >= 25);

    // 2. Trust REST Routes: Issue Ed25519 agent, rotate, delegate, verify, export offline bundle!
    const ag1 = await httpJson(base, 'POST', '/api/trust/agents', {
      workspace_id: owner.workspaceId,
      name: 'Signed API Agent',
      agent_type: 'api_key',
      alg: 'Ed25519',
      scopes: ['post.read', 'post.draft', 'post.review', 'post.ready'],
      ttl_days: 30,
    }, auth);
    assert.equal(ag1.status, 201, ag1.text);
    assert.ok(ag1.json.private_key_pem.includes('BEGIN PRIVATE KEY'));

    const ag2 = await httpJson(base, 'POST', '/api/trust/agents', {
      workspace_id: owner.workspaceId,
      name: 'Subagent ECDSA',
      agent_type: 'subagent',
      alg: 'ECDSA-P256',
      scopes: ['post.read', 'post.draft'],
      ttl_minutes: 15,
    }, auth);
    assert.equal(ag2.status, 201, ag2.text);

    // Hop 0 human -> ag1, Hop 1 ag1 -> ag2 (monotonic attenuation)
    const expFuture = new Date(Date.now() + 10 * 60 * 1000).toISOString();
    const del0 = await httpJson(base, 'POST', '/api/trust/delegations', {
      workspace_id: owner.workspaceId,
      delegator_id: `user:${owner.user.id}`,
      delegatee_id: ag1.json.agent.id,
      scopes: ['post.read', 'post.draft', 'post.review'],
      expires_at: expFuture,
    }, auth);
    assert.equal(del0.status, 201, del0.text);

    const del1 = await httpJson(base, 'POST', '/api/trust/delegations', {
      workspace_id: owner.workspaceId,
      delegator_id: ag1.json.agent.id,
      delegatee_id: ag2.json.agent.id,
      delegator_private_key_pem: ag1.json.private_key_pem,
      parent_link_hash: del0.json.delegation.link_hash,
      scopes: ['post.read', 'post.draft'],
      expires_at: expFuture,
    }, auth);
    assert.equal(del1.status, 201, del1.text);

    const verChain = await httpJson(base, 'POST', '/api/trust/delegations/verify', {
      workspace_id: owner.workspaceId,
      chain: [del0.json.delegation, del1.json.delegation],
    }, auth);
    assert.equal(verChain.status, 200);
    assert.equal(verChain.json.valid, true);
    assert.deepEqual(verChain.json.effectiveScopes, ['post.draft', 'post.read']);

    // Verify Evidence Chain & Export Compliance Bundle -> run standalone verify-evidence-chain.cjs CLI!
    const evVerify = await httpJson(base, 'GET', `/api/trust/evidence/verify?workspace_id=${owner.workspaceId}`, undefined, auth);
    assert.equal(evVerify.status, 200);
    assert.equal(evVerify.json.valid, true);

    const evExport = await httpJson(base, 'GET', `/api/trust/evidence/export?workspace_id=${owner.workspaceId}`, undefined, auth);
    assert.equal(evExport.status, 200);
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-p2-bundle-'));
    try {
      const bundlePath = path.join(tmpDir, 'bundle.json');
      fs.writeFileSync(bundlePath, JSON.stringify(evExport.json, null, 2));
      const cliCheck = spawnSync(process.execPath, [path.join(ROOT, 'backend/scripts/verify-evidence-chain.cjs'), bundlePath], {
        encoding: 'utf8',
      });
      assert.equal(cliCheck.status, 0, cliCheck.stderr || cliCheck.stdout);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }

    // Rotate ag2 and revoke ag1 (should propagate revocation to del0/del1)
    const rot = await httpJson(base, 'POST', `/api/trust/agents/${ag2.json.agent.id}/rotate?workspace_id=${owner.workspaceId}`, {}, auth);
    assert.equal(rot.status, 200);
    assert.ok(rot.json.private_key_pem);

    const revAg1 = await httpJson(base, 'POST', `/api/trust/agents/${ag1.json.agent.id}/revoke?workspace_id=${owner.workspaceId}`, {
      reason: 'key_compromise_drill',
    }, auth);
    assert.equal(revAg1.status, 200);
    assert.equal(revAg1.json.trust.level, 'NONE');
    assert.ok(revAg1.json.revoked_delegations >= 1);

    // 3. Scoped API Key + Full Public API v1 CRUD + Ed25519 Request Signing!
    const keyRes = await httpJson(base, 'POST', '/api/api-keys', {
      workspace_id: owner.workspaceId,
      name: 'CI Automation Key',
      scopes: ['*'],
      rate_limit_rpm: 120,
    }, auth);
    assert.equal(keyRes.status, 201);
    const v1Auth = { Authorization: `Bearer ${keyRes.json.secret}` };

    // Test Ed25519 X-Omni-Agent-Sig + X-Omni-Nonce headers using ag2's rotated keypair
    const signedPath = '/api/v1/channels';
    const nonce = crypto.randomBytes(16).toString('hex');
    const bodyHash = crypto.createHash('sha256').update('').digest('hex');
    const goodSig = crypto.sign(null, Buffer.from(`GET\n${signedPath}\n${nonce}\n${bodyHash}`, 'utf8'), rot.json.private_key_pem).toString('base64url');
    const signedOk = await httpJson(base, 'GET', signedPath, undefined, {
      ...v1Auth,
      'X-Omni-Agent-Id': ag2.json.agent.id,
      'X-Omni-Nonce': nonce,
      'X-Omni-Agent-Sig': goodSig,
    });
    assert.equal(signedOk.status, 200, signedOk.text);
    assert.ok(signedOk.json.platforms.length >= 27);

    // Replayed nonce rejected with 401!
    const replay = await httpJson(base, 'GET', signedPath, undefined, {
      ...v1Auth,
      'X-Omni-Agent-Id': ag2.json.agent.id,
      'X-Omni-Nonce': nonce,
      'X-Omni-Agent-Sig': goodSig,
    });
    assert.equal(replay.status, 401);

    // Forged signature rejected with 401!
    const forged = await httpJson(base, 'GET', signedPath, undefined, {
      ...v1Auth,
      'X-Omni-Agent-Id': ag2.json.agent.id,
      'X-Omni-Nonce': crypto.randomBytes(16).toString('hex'),
      'X-Omni-Agent-Sig': 'AAAA',
    });
    assert.equal(forged.status, 401);

    // Posts lifecycle on /api/v1/posts
    const p1 = await httpJson(base, 'POST', '/api/v1/posts', {
      platform: 'Bluesky',
      text: 'API v1 post lifecycle test',
      status: 'draft',
    }, v1Auth);
    assert.equal(p1.status, 201, p1.text);
    const postId = p1.json.post.id;

    assert.equal((await httpJson(base, 'GET', `/api/v1/posts/${postId}`, undefined, v1Auth)).status, 200);
    assert.equal((await httpJson(base, 'PATCH', `/api/v1/posts/${postId}`, { text: 'Updated via v1' }, v1Auth)).status, 200);
    assert.equal((await httpJson(base, 'POST', `/api/v1/posts/${postId}/review`, {}, v1Auth)).json.post.status, 'review');
    assert.equal((await httpJson(base, 'PATCH', `/api/v1/posts/${postId}/reschedule`, { date: '2030-06-15', time: '10:00' }, v1Auth)).status, 200);
    assert.equal((await httpJson(base, 'POST', `/api/v1/posts/${postId}/approve`, {}, v1Auth)).json.post.status, 'ready');
    assert.equal((await httpJson(base, 'POST', `/api/v1/posts/${postId}/schedule`, { date: '2030-06-16', time: '11:00' }, v1Auth)).status, 200);

    // Check 409 on rescheduling an already posted post
    db.prepare("UPDATE posts SET status = 'posted' WHERE id = ?").run(postId);
    const reschedPosted = await httpJson(base, 'PATCH', `/api/v1/posts/${postId}/reschedule`, { date: '2030-07-01' }, v1Auth);
    assert.equal(reschedPosted.status, 409);
    assert.equal(reschedPosted.json.code, 'POST_ALREADY_PUBLISHED');

    // Check remaining /api/v1/* endpoints
    assert.equal((await httpJson(base, 'GET', '/api/v1/channels/bluesky/schema', undefined, v1Auth)).status, 200);
    assert.equal((await httpJson(base, 'GET', '/api/v1/connections', undefined, v1Auth)).status, 200);
    assert.equal((await httpJson(base, 'POST', '/api/v1/slots/find-next', { platform: 'Bluesky', timezone: 'UTC' }, v1Auth)).json.found, true);
    assert.equal((await httpJson(base, 'GET', '/api/v1/customers', undefined, v1Auth)).status, 200);
    assert.equal((await httpJson(base, 'GET', '/api/v1/channel-sets', undefined, v1Auth)).status, 200);
    assert.equal((await httpJson(base, 'GET', '/api/v1/signatures', undefined, v1Auth)).status, 200);
    assert.equal((await httpJson(base, 'GET', '/api/v1/tags', undefined, v1Auth)).status, 200);
    assert.equal((await httpJson(base, 'GET', '/api/v1/analytics/summary', undefined, v1Auth)).status, 200);
    assert.equal((await httpJson(base, 'GET', '/api/v1/analytics/streak', undefined, v1Auth)).status, 200);
    assert.equal((await httpJson(base, 'GET', '/api/v1/posts/streak', undefined, v1Auth)).status, 200);
    assert.equal((await httpJson(base, 'GET', '/api/v1/trust/identities', undefined, v1Auth)).status, 200);
    assert.equal((await httpJson(base, 'GET', '/api/v1/trust/agents', undefined, v1Auth)).status, 200);
    assert.equal((await httpJson(base, 'GET', '/api/v1/trust/delegations', undefined, v1Auth)).status, 200);
    assert.equal((await httpJson(base, 'GET', '/api/v1/trust/evidence', undefined, v1Auth)).status, 200);
    assert.equal((await httpJson(base, 'GET', '/api/v1/trust/evidence/verify', undefined, v1Auth)).json.valid, true);
    assert.equal((await httpJson(base, 'GET', '/api/v1/trust/evidence/export', undefined, v1Auth)).status, 200);
    assert.equal((await httpJson(base, 'GET', '/api/v1/trust/traces', undefined, v1Auth)).status, 200);
    assert.equal((await httpJson(base, 'POST', '/api/v1/mcp/tools/call', { name: 'get_platform_schema', arguments: { platform: 'nostr' } }, v1Auth)).status, 200);
    assert.equal((await httpJson(base, 'POST', '/api/v1/mcp/invoke', { name: 'get_posting_streak', arguments: {} }, v1Auth)).status, 200);
    assert.equal((await httpJson(base, 'DELETE', `/api/v1/posts/${postId}`, undefined, v1Auth)).status, 200);

    // 4. Per-key RPM rate limit (rpm = 2 -> 3rd call returns 429)
    const tightKey = await httpJson(base, 'POST', '/api/api-keys', {
      workspace_id: owner.workspaceId,
      name: 'Tight Limit Key',
      scopes: ['channel.read'],
      rate_limit_rpm: 2,
    }, auth);
    const tAuth = { Authorization: `Bearer ${tightKey.json.secret}` };
    assert.equal((await httpJson(base, 'GET', '/api/v1/channels', undefined, tAuth)).status, 200);
    assert.equal((await httpJson(base, 'GET', '/api/v1/channels', undefined, tAuth)).status, 200);
    assert.equal((await httpJson(base, 'GET', '/api/v1/channels', undefined, tAuth)).status, 429);

    // Revoking key immediately blocks further calls
    const delK = await httpJson(base, 'DELETE', `/api/api-keys/${tightKey.json.api_key.id}`, undefined, auth);
    assert.equal(delK.status, 200);
    assert.equal((await httpJson(base, 'GET', '/api/v1/channels', undefined, tAuth)).status, 401);
  } finally {
    server.close();
    db.close();
  }
});

test('Phase 2 Automations: SSRF-Safe HMAC Webhooks + Retries, XXE-Safe RSS/Atom Poller, and Zero-PII /r/:slug Shortlinks', async () => {
  const receivedWebhooks = [];
  let failWebhookOnce = false;

  const rssXml = `<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0"><channel><title>Omni News</title>
      <item>
        <guid>post-101</guid>
        <title>Launching Zero-Trust MCP</title>
        <link>https://example.com/posts/101</link>
        <description><![CDATA[<p>Deterministic <b>Ed25519</b> publishing.</p>]]></description>
        <pubDate>Thu, 17 Dec 2026 09:00:00 GMT</pubDate>
      </item>
    </channel></rss>`;

  const atomXml = `<?xml version="1.0" encoding="utf-8"?>
    <feed xmlns="http://www.w3.org/2005/Atom"><title>Atom Feed</title>
      <entry>
        <id>urn:atom:202</id>
        <title>Atom Release Note</title>
        <link rel="alternate" href="https://example.com/atom/202"/>
        <summary>Pure Node zero-dep Atom parser.</summary>
        <updated>2026-12-17T10:00:00Z</updated>
      </entry>
    </feed>`;

  const mockFetch = async (url, init = {}) => {
    const u = String(url);
    if (u === 'https://hooks.example.com/omni') {
      receivedWebhooks.push({ url: u, headers: init.headers, body: init.body });
      if (failWebhookOnce) {
        failWebhookOnce = false;
        return new Response('Temporary 503', { status: 503 });
      }
      return new Response('{"received":true}', { status: 200 });
    }
    if (u === 'https://blog.example.com/rss.xml') {
      return new Response(rssXml, { status: 200, headers: { 'Content-Type': 'application/rss+xml' } });
    }
    if (u === 'https://blog.example.com/atom.xml') {
      return new Response(atomXml, { status: 200, headers: { 'Content-Type': 'application/atom+xml' } });
    }
    if (u === 'https://api.dub.co/links') {
      return new Response(JSON.stringify({ shortLink: 'https://dub.sh/omni-test' }), { status: 200 });
    }
    throw new Error(`Unexpected outbound fetch: ${u}`);
  };

  const { db, app, encryptionKey } = makeTestEnv({ fetchImpl: mockFetch, lookupImpl: PUBLIC_DNS_LOOKUP });
  const { server, base } = await startServer(app);
  try {
    const owner = await registerOwner(base, 'auto@example.test');
    const auth = { Authorization: `Bearer ${owner.token}` };

    // 1. XXE rejection check on RSS parser
    assert.throws(() => parseFeedXml('<!DOCTYPE foo [<!ENTITY xxe SYSTEM "file:///etc/passwd">]><rss></rss>'), /DOCTYPE|ENTITY/i);

    // 2. Webhooks SSRF block + CRUD + HMAC-SHA256 verification + JobStore retry!
    for (const ssrfUrl of ['http://hooks.example.com/x', 'https://localhost/hook', 'https://169.254.169.254/latest/meta-data', 'https://127.0.0.1/hook', 'https://service.internal/hook']) {
      const bad = await httpJson(base, 'POST', '/api/webhooks', { workspace_id: owner.workspaceId, name: 'Bad', url: ssrfUrl }, auth);
      assert.equal(bad.status, 400, `SSRF URL should be rejected: ${ssrfUrl}`);
    }

    const wh = await httpJson(base, 'POST', '/api/webhooks', {
      workspace_id: owner.workspaceId,
      name: 'n8n Trigger',
      url: 'https://hooks.example.com/omni',
      events: ['post.published', 'rss.item_imported'],
    }, auth);
    assert.equal(wh.status, 201, wh.text);
    const signingSecret = wh.json.signing_secret;
    assert.ok(signingSecret.startsWith('whsec_'));

    // Secret never leaked on GET
    const whList = await httpJson(base, 'GET', `/api/webhooks?workspace_id=${owner.workspaceId}`, undefined, auth);
    assert.equal(whList.json.webhooks.length, 1);
    assert.equal(whList.json.webhooks[0].secret_enc, undefined);
    assert.equal(whList.json.webhooks[0].signing_secret, undefined);

    // Send test event and verify HMAC-SHA256 signature + tamper rejection
    const whTest = await httpJson(base, 'POST', `/api/webhooks/${wh.json.webhook.id}/test`, {}, auth);
    assert.equal(whTest.status, 200);
    assert.equal(whTest.json.delivery.success, true);
    assert.equal(receivedWebhooks.length, 1);

    const sent = receivedWebhooks[0];
    assert.equal(sent.headers['X-Omni-Event'], 'webhook.test');
    assert.equal(verifyWebhookSignature(signingSecret, sent.headers['X-Omni-Signature-256'], sent.body).valid, true);
    assert.equal(sdkVerifyWebhook(signingSecret, sent.headers['X-Omni-Signature-256'], sent.body).valid, true);
    assert.equal(verifyOmniWebhook(signingSecret, sent.headers['X-Omni-Signature-256'], sent.body), true);
    assert.equal(verifyWebhookSignature(signingSecret, sent.headers['X-Omni-Signature-256'], sent.body + ' ').valid, false);

    // 3. RSS 2.0 + Atom 1.0 Poller + deduplication + webhook delivery job retry!
    const badRss = await httpJson(base, 'POST', '/api/rss-feeds', {
      workspace_id: owner.workspaceId,
      name: 'SSRF Feed',
      url: 'https://169.254.169.254/feed.xml',
    }, auth);
    assert.equal(badRss.status, 400);

    const rssFeed = await httpJson(base, 'POST', '/api/rss-feeds', {
      workspace_id: owner.workspaceId,
      name: 'Omni RSS',
      url: 'https://blog.example.com/rss.xml',
      channel_keys: ['Bluesky'],
      target_status: 'review',
    }, auth);
    assert.equal(rssFeed.status, 201, rssFeed.text);

    const poll1 = await httpJson(base, 'POST', `/api/rss-feeds/${rssFeed.json.feed.id}/poll`, {}, auth);
    assert.equal(poll1.status, 200);
    assert.equal(poll1.json.imported, 1);
    assert.equal(poll1.json.created_post_ids.length, 1);
    const rssPost = db.prepare('SELECT * FROM posts WHERE id = ?').get(poll1.json.created_post_ids[0]);
    assert.equal(rssPost.creation_method, 'rss');
    assert.equal(rssPost.status, 'review');
    assert.ok(rssPost.text.includes('Launching Zero-Trust MCP'));
    assert.ok(rssPost.date, 'RSS post should be scheduled on next open slot');

    // Second poll deduplicates via rss_seen_items -> 0 imported, 1 skipped!
    const poll2 = await httpJson(base, 'POST', `/api/rss-feeds/${rssFeed.json.feed.id}/poll`, {}, auth);
    assert.equal(poll2.json.imported, 0);
    assert.equal(poll2.json.skipped, 1);

    // Atom feed also parses cleanly
    const atomFeed = await httpJson(base, 'POST', '/api/rss-feeds', {
      workspace_id: owner.workspaceId,
      name: 'Omni Atom',
      url: 'https://blog.example.com/atom.xml',
      channel_keys: ['Mastodon'],
      target_status: 'draft',
    }, auth);
    const atomPoll = await httpJson(base, 'POST', `/api/rss-feeds/${atomFeed.json.feed.id}/poll`, {}, auth);
    assert.equal(atomPoll.json.imported, 1);
    assert.equal(atomPoll.json.format, 'atom');

    // Process queued rss.item_imported webhook jobs (1st attempt fails 503 -> retries -> succeeds!)
    failWebhookOnce = true;
    const jobTick1 = await processWorkflowJobs(db, {}, new Date(), { fetchImpl: mockFetch, lookupImpl: PUBLIC_DNS_LOOKUP, key: Buffer.from(encryptionKey, 'hex') });
    assert.ok(jobTick1.processed.some((p) => p.state === 'retry_scheduled'));
    const jobTick2 = await processWorkflowJobs(db, {}, new Date(Date.now() + 60000), { fetchImpl: mockFetch, lookupImpl: PUBLIC_DNS_LOOKUP, key: Buffer.from(encryptionKey, 'hex') });
    assert.ok(jobTick2.processed.some((p) => p.state === 'completed'));

    // DNS rebinding to private IP fails closed during delivery
    const store = createJobStore(db);
    store.enqueue({
      jobType: 'webhook_delivery',
      workspaceId: owner.workspaceId,
      runAtUtc: new Date().toISOString(),
      maxAttempts: 1,
      payload: { webhook_id: wh.json.webhook.id, event_type: 'post.published', data: { post_id: 1 } },
    });
    const rebindTick = await processWorkflowJobs(db, {}, new Date(), {
      fetchImpl: mockFetch,
      lookupImpl: PRIVATE_DNS_LOOKUP,
      key: Buffer.from(encryptionKey, 'hex'),
    });
    assert.ok(rebindTick.processed.some((p) => p.state === 'dead_letter' && /private or reserved IP/i.test(p.detail)));

    // 4. Shortlinks: scheme lock, /r/:slug 302 redirect, zero-PII click tracking & BYOK Dub adapter
    const badLink = await httpJson(base, 'POST', '/api/short-links', {
      workspace_id: owner.workspaceId,
      target_url: 'javascript:alert(1)',
    }, auth);
    assert.equal(badLink.status, 400);

    const sl = await httpJson(base, 'POST', '/api/short-links', {
      workspace_id: owner.workspaceId,
      target_url: 'https://example.com/product?ref=omni',
      slug: 'launch26',
    }, auth);
    assert.equal(sl.status, 201, sl.text);
    assert.equal(sl.json.short_link.slug, 'launch26');

    const redir = await httpJson(base, 'GET', '/r/launch26', undefined, {
      'User-Agent': 'Mozilla/5.0 SecretBrowser/9.9',
      Referer: 'https://bsky.app/profile/omni',
      'CF-IPCountry': 'PK',
    });
    assert.equal(redir.status, 302);
    assert.equal(redir.headers.get('location'), 'https://example.com/product?ref=omni');
    assert.equal(redir.headers.get('referrer-policy'), 'no-referrer');

    const stats = await httpJson(base, 'GET', `/api/short-links/${sl.json.short_link.id}/stats`, undefined, auth);
    assert.equal(stats.status, 200);
    assert.equal(stats.json.clicks_count, 1);
    assert.equal(stats.json.recent_clicks.length, 1);
    assert.equal(stats.json.recent_clicks[0].country, 'PK');
    assert.ok(/^[0-9a-f]{16}$/.test(stats.json.recent_clicks[0].user_agent_hash));
    assert.ok(!JSON.stringify(stats.json).includes('SecretBrowser'));

    // BYOK Dub shortener adapter
    const dubLink = await httpJson(base, 'POST', '/api/short-links', {
      workspace_id: owner.workspaceId,
      target_url: 'https://example.com/dub-target',
      provider: 'dub',
      provider_api_key: 'dub_test_key_123',
    }, auth);
    assert.equal(dubLink.status, 201, dubLink.text);
    assert.equal(dubLink.json.short_link.external_short_url, 'https://dub.sh/omni-test');
  } finally {
    server.close();
    db.close();
  }
});

test('Phase 2 Developer Ecosystem: omni CLI, @omnisocial/sdk, n8n node, SKILL.md & 1-Command Docker', async () => {
  const { db, app } = makeTestEnv();
  const { server, base } = await startServer(app);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-cli-'));
  try {
    const owner = await registerOwner(base, 'dev@example.test');
    const auth = { Authorization: `Bearer ${owner.token}` };
    const keyRes = await httpJson(base, 'POST', '/api/api-keys', {
      workspace_id: owner.workspaceId,
      name: 'CLI & SDK Key',
      scopes: ['*'],
    }, auth);
    const apiKey = keyRes.json.secret;
    const cfgFile = path.join(tmpDir, 'config.json');

    // 1. CLI smoke commands
    const helpRes = await runCli(['--help'], { configFile: cfgFile });
    assert.equal(helpRes.exitCode, 0);
    assert.ok(helpRes.stdout.includes('channels:list'));

    const cfgRes = await runCli(['mcp:config', '--client', 'http', '--url', base], { configFile: cfgFile });
    assert.equal(cfgRes.exitCode, 0);
    assert.ok(JSON.parse(cfgRes.stdout).mcpServers.omnisocial.url.endsWith('/api/mcp'));

    const loginRes = await runCli(['auth:login', '--url', base, '--api-key', apiKey], { configFile: cfgFile });
    assert.equal(loginRes.exitCode, 0);

    const chRes = await runCli(['channels:list'], { configFile: cfgFile });
    assert.equal(chRes.exitCode, 0, chRes.stderr);
    assert.ok(JSON.parse(chRes.stdout).count >= 27);

    const postRes = await runCli(['posts:create', '--platform', 'Bluesky', '--text', 'Created via omni CLI', '--status', 'draft'], { configFile: cfgFile });
    assert.equal(postRes.exitCode, 0, postRes.stderr);
    const cliPost = JSON.parse(postRes.stdout).post;
    assert.ok(cliPost.id > 0);

    const slotRes = await runCli(['slots:next', '--platform', 'Bluesky', '--timezone', 'UTC'], { configFile: cfgFile });
    assert.equal(slotRes.exitCode, 0, slotRes.stderr);
    assert.equal(JSON.parse(slotRes.stdout).found, true);

    const slRes = await runCli(['shortlinks:create', '--url', 'https://example.com/cli', '--slug', 'cli-slug'], { configFile: cfgFile });
    assert.equal(slRes.exitCode, 0, slRes.stderr);
    assert.equal(JSON.parse(slRes.stdout).short_link.slug, 'cli-slug');

    const trustRes = await runCli(['trust:status'], { configFile: cfgFile });
    assert.equal(trustRes.exitCode, 0, trustRes.stderr);
    assert.equal(JSON.parse(trustRes.stdout).chain.valid, true);

    const verEvRes = await runCli(['trust:verify-evidence'], { configFile: cfgFile });
    assert.equal(verEvRes.exitCode, 0, verEvRes.stderr);
    assert.equal(JSON.parse(verEvRes.stdout).valid, true);

    // 2. @omnisocial/sdk end-to-end
    const sdk = new OmniSocialClient({ baseUrl: base, apiKey, workspaceId: owner.workspaceId });
    const sdkChannels = await sdk.listChannels();
    assert.ok(sdkChannels.count >= 27);
    const sdkPost = await sdk.createPost({ platform: 'Mastodon', text: 'Created via @omnisocial/sdk', status: 'draft' });
    assert.ok(sdkPost.post.id > 0);
    const sdkMcp = await sdk.callMcpTool('get_post', { id: sdkPost.post.id });
    assert.equal(sdkMcp.result.id, sdkPost.post.id);
    const sdkChain = await sdk.verifyEvidenceChain();
    assert.equal(sdkChain.valid, true);

    // 3. n8n-nodes-omnisocial executor
    const node = new N8nOmniNode();
    const n8nOut = await node.execute({
      getCredentials: async () => ({ baseUrl: base, apiKey }),
      getInputData: () => [{ json: { platform: 'Bluesky', text: 'Created via n8n node', status: 'draft' } }],
      getNodeParameter: (name, _i, def) => (name === 'resource' ? 'post' : name === 'operation' ? 'create' : def),
    });
    assert.equal(n8nOut[0][0].json.ok, true);
    assert.ok(n8nOut[0][0].json.post.id > 0);

    // 4. Portable Agent Skill + 1-Command Docker files present & hardened
    const skillMd = fs.readFileSync(path.join(ROOT, 'packages/agent-skill/SKILL.md'), 'utf8');
    assert.ok(skillMd.includes('get_platform_schema') && skillMd.includes('evidence_ledger'));

    const dockerfile = fs.readFileSync(path.join(ROOT, 'Dockerfile'), 'utf8');
    assert.ok(dockerfile.includes('FROM node:22-alpine') && dockerfile.includes('start-container.js') && dockerfile.includes('HEALTHCHECK'));

    const compose = fs.readFileSync(path.join(ROOT, 'docker-compose.yml'), 'utf8');
    assert.ok(compose.includes('omni_data:/data') && compose.includes('DATABASE_PATH: /data/omnisocial.sqlite'));
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    server.close();
    db.close();
  }
});
