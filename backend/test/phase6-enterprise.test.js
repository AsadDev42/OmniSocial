'use strict';

// Self-contained Phase 6 Enterprise Backend Test Suite
// Uses temp SQLite + ENTERPRISE_MIGRATION_SQL + mocked fetchImpl/lookupImpl/SMTP socket.

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once, EventEmitter } = require('node:events');
const express = require('express');

const { openDb } = require('../src/db');
const { hashPassword, signToken, verifyToken } = require('../src/auth');
const { encryptToken, loadKey } = require('../src/crypto-box');
const { ensureWorkspace } = require('../src/connect-team');

const {
  ENTERPRISE_MIGRATION_SQL,
  applyEnterpriseMigration,
  createEnterpriseRouter,
} = require('../src/enterprise-routes');

const {
  verifyPkceS256,
  discoverOidcProvider,
} = require('../src/oauth-login');

const {
  createNotification,
  formatDigestEmail,
  createMailTransport,
  signAwsSigV4,
} = require('../src/notifications-mailer');

const {
  getWorkspaceEntitlements,
  checkWorkspaceEntitlement,
  createStripeSignatureHeader,
  verifyStripeSignature,
} = require('../src/billing-live');

const PUBLIC_DNS_LOOKUP = async () => [{ address: '93.184.216.34', family: 4 }];
const PRIVATE_DNS_LOOKUP = async () => [{ address: '169.254.169.254', family: 4 }];

function createTempEnterpriseEnv({ env = {}, fetchImpl, lookupImpl = PUBLIC_DNS_LOOKUP, now } = {}) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-p6-test-'));
  const dbPath = path.join(tmpDir, 'phase6.db');
  const db = openDb(dbPath);
  applyEnterpriseMigration(db);
  // Verify idempotency of ENTERPRISE_MIGRATION_SQL
  db.exec(ENTERPRISE_MIGRATION_SQL);

  const jwtSecret = crypto.randomBytes(32).toString('hex');
  const encryptionKey = loadKey(crypto.randomBytes(32).toString('hex'));

  const envObj = { ...env };
  const app = express();
  app.use(createEnterpriseRouter(db, {
    jwtSecret,
    encryptionKey,
    env: () => envObj,
    fetchImpl,
    lookupImpl,
    now,
  }));

  const cleanup = () => {
    try { db.close(); } catch { /* ignore */ }
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* ignore */ }
  };

  return { db, app, jwtSecret, encryptionKey, env: envObj, dbPath, cleanup };
}

async function startServer(app) {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  return {
    server,
    base,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

function seedUser(db, { email, name = 'Test User', password = 'StrongPassword!123456' }) {
  const info = db.prepare(
    `INSERT INTO users (email, password_hash, name, email_verified_at)
     VALUES (?, ?, ?, datetime('now'))`
  ).run(email.toLowerCase(), hashPassword(password), name);
  const userId = Number(info.lastInsertRowid);
  const ws = ensureWorkspace(db, userId);
  return { userId, email: email.toLowerCase(), name, workspaceId: ws.id };
}

function makeAuthHeader(userId, jwtSecret, tv = 0) {
  return { Authorization: `Bearer ${signToken({ sub: userId, tv }, jwtSecret)}` };
}

async function httpReq(base, method, reqPath, { body, rawBody, headers = {} } = {}) {
  const reqHeaders = { ...headers };
  let payload;
  if (rawBody !== undefined) {
    payload = rawBody;
    if (!reqHeaders['Content-Type']) reqHeaders['Content-Type'] = 'application/json';
  } else if (body !== undefined) {
    payload = typeof body === 'string' ? body : JSON.stringify(body);
    if (!reqHeaders['Content-Type']) reqHeaders['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${base}${reqPath}`, {
    method,
    headers: reqHeaders,
    body: payload,
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = null; }
  return { status: res.status, headers: res.headers, text, json };
}

function mockJsonResponse(status, obj) {
  const body = JSON.stringify(obj);
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => body,
    json: async () => JSON.parse(body),
  };
}

function signRs256Jwt(payload, privateKey, kid = 'oidc-key-1') {
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid }), 'utf8').toString('base64url');
  const claims = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.sign('sha256', Buffer.from(`${header}.${claims}`, 'utf8'), privateKey).toString('base64url');
  return `${header}.${claims}.${sig}`;
}

// ===========================================================================
// 1. OIDC / SSO Login: PKCE S256, Nonce, State CSRF/Replay, Discovery & SSRF
// ===========================================================================

test('OIDC SSO validates PKCE S256, nonce, single-use state, JWS signature, and blocks replay/tamper', async () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const pubJwk = { ...publicKey.export({ format: 'jwk' }), kid: 'oidc-key-1', use: 'sig', alg: 'RS256' };

  const issuer = 'https://idp.example.com/auth';
  const clientId = 'omni_oidc_client_123';
  const clientSecret = 'omni_oidc_secret_xyz';
  let capturedChallenge = '';
  let capturedNonce = '';
  let overrideNonce = null;

  const mockFetch = async (url, init = {}) => {
    if (url === `${issuer}/.well-known/openid-configuration`) {
      return mockJsonResponse(200, {
        issuer,
        authorization_endpoint: `${issuer}/authorize`,
        token_endpoint: `${issuer}/token`,
        userinfo_endpoint: `${issuer}/userinfo`,
        jwks_uri: `${issuer}/jwks`,
        code_challenge_methods_supported: ['S256'],
      });
    }
    if (url === `${issuer}/jwks`) {
      return mockJsonResponse(200, { keys: [pubJwk] });
    }
    if (url === `${issuer}/token`) {
      const form = new URLSearchParams(String(init.body || ''));
      const verifier = form.get('code_verifier');
      assert.ok(verifyPkceS256(verifier, capturedChallenge), 'Token endpoint must receive valid PKCE S256 verifier');
      assert.equal(form.get('client_id'), clientId);
      assert.equal(form.get('client_secret'), clientSecret);

      const nowSec = Math.floor(Date.now() / 1000);
      const idToken = signRs256Jwt({
        iss: issuer,
        sub: 'oidc-user-42',
        aud: clientId,
        exp: nowSec + 600,
        iat: nowSec,
        nonce: overrideNonce !== null ? overrideNonce : capturedNonce,
        email: 'sso.operator@example.com',
        email_verified: true,
        name: 'SSO Operator',
      }, privateKey);
      return mockJsonResponse(200, {
        access_token: 'idp_access_tok',
        token_type: 'Bearer',
        id_token: idToken,
      });
    }
    throw new Error(`Unexpected fetch URL: ${url}`);
  };

  let clockMs = Date.now();
  const ctx = createTempEnterpriseEnv({
    env: {
      OMNI_OIDC_ISSUER: issuer,
      OMNI_OIDC_CLIENT_ID: clientId,
      OMNI_OIDC_CLIENT_SECRET: clientSecret,
      OMNI_OAUTH_REDIRECT_BASE: 'https://app.example.com',
      OMNI_OAUTH_GITHUB_CLIENT_ID: 'gh_cid',
      OMNI_OAUTH_GITHUB_CLIENT_SECRET: 'gh_csec',
    },
    fetchImpl: mockFetch,
    now: () => new Date(clockMs),
  });
  const srv = await startServer(ctx.app);

  try {
    // 1. Provider list exposes configuration status without secrets
    const provRes = await httpReq(srv.base, 'GET', '/api/auth/sso/providers');
    assert.equal(provRes.status, 200);
    assert.equal(provRes.json.ok, true);
    assert.ok(!provRes.text.includes(clientSecret));
    const oidcMeta = provRes.json.providers.find((p) => p.provider === 'oidc');
    assert.equal(oidcMeta.configured, true);
    assert.equal(oidcMeta.supports_pkce, true);

    // 2. Start OIDC login -> verify PKCE S256 + state + nonce in authorization URL
    const start1 = await httpReq(srv.base, 'POST', '/api/auth/sso/oidc/start', {
      body: { return_to: '/#queue' },
    });
    assert.equal(start1.status, 200, start1.text);
    const authUrl1 = new URL(start1.json.authorization_url);
    assert.equal(authUrl1.origin + authUrl1.pathname, `${issuer}/authorize`);
    assert.equal(authUrl1.searchParams.get('code_challenge_method'), 'S256');
    capturedChallenge = authUrl1.searchParams.get('code_challenge');
    capturedNonce = authUrl1.searchParams.get('nonce');
    assert.ok(capturedChallenge && capturedChallenge.length >= 43);
    assert.ok(capturedNonce && capturedNonce.length >= 20);

    // 3. Complete valid OIDC callback -> provisions user and issues valid OmniSocial JWT
    const cb1 = await httpReq(srv.base, 'POST', '/api/auth/sso/oidc/callback', {
      body: { code: 'auth_code_1', state: start1.json.state },
    });
    assert.equal(cb1.status, 200, cb1.text);
    assert.equal(cb1.json.ok, true);
    assert.equal(cb1.json.created, true);
    assert.equal(cb1.json.return_to, '/#queue');
    assert.equal(cb1.json.user.email, 'sso.operator@example.com');
    const decoded = verifyToken(cb1.json.token, ctx.jwtSecret);
    assert.ok(decoded && decoded.sub === cb1.json.user.id);

    // 4. Replaying the same state MUST be blocked
    const replay = await httpReq(srv.base, 'POST', '/api/auth/sso/oidc/callback', {
      body: { code: 'auth_code_1', state: start1.json.state },
    });
    assert.equal(replay.status, 400);
    assert.equal(replay.json.code, 'STATE_REPLAYED');

    // 5. Unknown/forged CSRF state MUST be blocked
    const forged = await httpReq(srv.base, 'POST', '/api/auth/sso/oidc/callback', {
      body: { code: 'auth_code_2', state: 'forged_csrf_state_token' },
    });
    assert.equal(forged.status, 400);
    assert.equal(forged.json.code, 'INVALID_STATE');

    // 6. Mismatched OIDC nonce in ID token MUST fail closed
    const start2 = await httpReq(srv.base, 'POST', '/api/auth/sso/oidc/start', { body: {} });
    const authUrl2 = new URL(start2.json.authorization_url);
    capturedChallenge = authUrl2.searchParams.get('code_challenge');
    capturedNonce = authUrl2.searchParams.get('nonce');
    overrideNonce = 'wrong_tampered_nonce';
    const badNonce = await httpReq(srv.base, 'POST', '/api/auth/sso/oidc/callback', {
      body: { code: 'auth_code_3', state: start2.json.state },
    });
    assert.equal(badNonce.status, 401);
    assert.equal(badNonce.json.code, 'OIDC_NONCE_MISMATCH');
    overrideNonce = null;

    // 7. Expired OIDC state MUST be rejected
    const start3 = await httpReq(srv.base, 'POST', '/api/auth/sso/oidc/start', { body: {} });
    clockMs += 11 * 60 * 1000; // advance past 10m TTL
    const expired = await httpReq(srv.base, 'POST', '/api/auth/sso/oidc/callback', {
      body: { code: 'auth_code_4', state: start3.json.state },
    });
    assert.equal(expired.status, 400);
    assert.equal(expired.json.code, 'STATE_EXPIRED');
  } finally {
    await srv.close();
    ctx.cleanup();
  }
});

test('OIDC discovery blocks private/metadata SSRF targets and GitHub SSO fetches primary verified email', async () => {
  let fetchCalled = false;
  await assert.rejects(
    () => discoverOidcProvider('https://169.254.169.254/latest', {
      fetchImpl: async () => { fetchCalled = true; return mockJsonResponse(200, {}); },
      lookupImpl: PUBLIC_DNS_LOOKUP,
    }),
    (err) => err.code === 'SSRF_BLOCKED'
  );
  assert.equal(fetchCalled, false, 'SSRF blocked host must never invoke fetchImpl');

  await assert.rejects(
    () => discoverOidcProvider('https://evil.example.com', {
      fetchImpl: async () => { fetchCalled = true; return mockJsonResponse(200, {}); },
      lookupImpl: PRIVATE_DNS_LOOKUP,
    }),
    (err) => err.code === 'SSRF_BLOCKED'
  );
  assert.equal(fetchCalled, false, 'DNS rebinding to 169.254.169.254 must never invoke fetchImpl');

  // GitHub SSO happy path + Apple form_post parsing check
  const ghFetch = async (url) => {
    if (url === 'https://github.com/login/oauth/access_token') {
      return mockJsonResponse(200, { access_token: 'gho_mock_token', token_type: 'bearer' });
    }
    if (url === 'https://api.github.com/user') {
      return mockJsonResponse(200, { id: 9001, login: 'octodev', name: 'Octo Dev', email: null });
    }
    if (url === 'https://api.github.com/user/emails') {
      return mockJsonResponse(200, [
        { email: 'unverified@example.com', primary: false, verified: false },
        { email: 'octodev@example.com', primary: true, verified: true },
      ]);
    }
    throw new Error(`Unexpected URL: ${url}`);
  };

  const ctx = createTempEnterpriseEnv({
    env: {
      OMNI_OAUTH_GITHUB_CLIENT_ID: 'gh_client',
      OMNI_OAUTH_GITHUB_CLIENT_SECRET: 'gh_secret',
      OMNI_OAUTH_REDIRECT_BASE: 'https://app.example.com',
    },
    fetchImpl: ghFetch,
  });
  const srv = await startServer(ctx.app);
  try {
    const start = await httpReq(srv.base, 'POST', '/api/auth/sso/github/start', { body: {} });
    assert.equal(start.status, 200);
    const cb = await httpReq(srv.base, 'POST', '/api/auth/sso/github/callback', {
      body: { code: 'gh_code_1', state: start.json.state },
    });
    assert.equal(cb.status, 200, cb.text);
    assert.equal(cb.json.user.email, 'octodev@example.com');
    assert.equal(cb.json.provider, 'github');
  } finally {
    await srv.close();
    ctx.cleanup();
  }
});

// ===========================================================================
// 2. In-App Notifications, Batched Digests & Pluggable Mailers
// ===========================================================================

test('Notifications persist all event types, format XSS-safe batched digests, and support disabled/Resend/SES/SMTP drivers', async () => {
  const sentEmails = [];
  const mockFetch = async (url, init = {}) => {
    sentEmails.push({ url, headers: init.headers, body: JSON.parse(String(init.body || '{}')) });
    return mockJsonResponse(200, { id: 'resend_msg_1', MessageId: 'ses_msg_1' });
  };

  const ctx = createTempEnterpriseEnv({
    env: {
      OMNI_MAIL_DRIVER: 'disabled', // $0 default
      OMNI_MAIL_FROM: 'alerts@omnisocial.example',
      PUBLIC_ORIGIN: 'https://app.omnisocial.example',
    },
    fetchImpl: mockFetch,
  });
  const srv = await startServer(ctx.app);
  try {
    const owner = seedUser(ctx.db, { email: 'owner@example.com', name: 'Owner One' });
    const auth = makeAuthHeader(owner.userId, ctx.jwtSecret);

    // 1. Default disabled driver creates notifications with zero external network calls
    const events = [
      ['post.published', 'Post published on Bluesky', 'Your scheduled update went live.', '/#queue'],
      ['post.failed', 'Publish failed <script>alert(1)</script>', 'Timeout on Mastodon instance', '/#queue'],
      ['approval.requested', 'Client review requested', 'Review draft #42 before Friday', '/#review'],
      ['agent.trust_alert', 'Agent trust score dropped', 'Scope escalation denied for bot-1', '/#team'],
    ];
    for (const [eventType, title, body, link] of events) {
      const r = await createNotification(ctx.db, {
        userId: owner.userId,
        workspaceId: owner.workspaceId,
        eventType,
        title,
        body,
        link,
        env: ctx.env,
        fetchImpl: mockFetch,
      });
      assert.ok(r.notification && r.notification.id.startsWith('ntf_'));
      assert.equal(r.email.delivered, false);
    }
    assert.equal(sentEmails.length, 0, 'Disabled $0 mail driver must make zero outbound calls');

    // 2. REST list, mark-read, and prefs toggle
    const listRes = await httpReq(srv.base, 'GET', '/api/notifications', { headers: auth });
    assert.equal(listRes.status, 200);
    assert.equal(listRes.json.notifications.length, 4);
    assert.equal(listRes.json.unread_count, 4);

    const firstId = listRes.json.notifications[0].id;
    const readOne = await httpReq(srv.base, 'POST', `/api/notifications/${firstId}/read`, { headers: auth });
    assert.equal(readOne.status, 200);
    assert.equal(readOne.json.notification.read, true);

    const prefsRes = await httpReq(srv.base, 'PUT', '/api/notifications/prefs', {
      headers: auth,
      body: { digest_frequency: 'weekly', email_enabled: true, events: { 'post.published': true } },
    });
    assert.equal(prefsRes.status, 200);
    assert.equal(prefsRes.json.prefs.digest_frequency, 'weekly');

    // 3. Switch to Resend driver & send batched digest -> verify formatting, XSS escaping & idempotent inclusion
    ctx.env.OMNI_MAIL_DRIVER = 'resend';
    ctx.env.RESEND_API_KEY = 're_test_key_1234567890';
    const digestRes = await httpReq(srv.base, 'POST', '/api/notifications/digest/send', {
      headers: auth,
      body: {},
    });
    assert.equal(digestRes.status, 200, digestRes.text);
    assert.equal(digestRes.json.delivered, true);
    assert.equal(digestRes.json.driver, 'resend');
    assert.equal(digestRes.json.digest.itemCount, 4);
    assert.equal(digestRes.json.digest.countsByType['post.failed'], 1);
    assert.equal(sentEmails.length, 1);
    assert.equal(sentEmails[0].url, 'https://api.resend.com/emails');
    assert.ok(sentEmails[0].body.html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'), 'Digest HTML must escape scripts');
    assert.ok(!sentEmails[0].body.html.includes('<script>'), 'Raw <script> tag must never appear in digest HTML');
    assert.ok(sentEmails[0].body.text.includes('Publish Failures (1)'));

    // Second digest call must not resend already-included notifications
    const digestRepeat = await httpReq(srv.base, 'POST', '/api/notifications/digest/send', {
      headers: auth,
      body: {},
    });
    assert.equal(digestRepeat.status, 200);
    assert.equal(digestRepeat.json.skipped, true);
    assert.equal(digestRepeat.json.reason, 'no_pending_notifications');
    assert.equal(sentEmails.length, 1);

    // 4. AWS SES SigV4 driver & workspace invite email
    ctx.env.OMNI_MAIL_DRIVER = 'ses';
    ctx.env.AWS_SES_REGION = 'us-west-2';
    ctx.env.AWS_SES_ACCESS_KEY_ID = 'AKIAIOSFODNN7EXAMPLE';
    ctx.env.AWS_SES_SECRET_ACCESS_KEY = 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY';

    const invitee = seedUser(ctx.db, { email: 'teammate@example.com', name: 'Teammate' });
    const inviteRes = await httpReq(srv.base, 'POST', '/api/notifications/invite', {
      headers: auth,
      body: {
        workspace_id: owner.workspaceId,
        email: invitee.email,
        role: 'editor',
        invite_url: 'https://app.omnisocial.example/#invite=abc123',
      },
    });
    assert.equal(inviteRes.status, 201, inviteRes.text);
    assert.equal(inviteRes.json.email.driver, 'ses');
    assert.equal(inviteRes.json.email.delivered, true);
    assert.equal(inviteRes.json.notification.event_type, 'workspace.invited');
    assert.equal(sentEmails.length, 2);
    assert.equal(sentEmails[1].url, 'https://email.us-west-2.amazonaws.com/v2/email/outbound-emails');
    assert.match(sentEmails[1].headers.Authorization, /^AWS4-HMAC-SHA256 Credential=AKIAIOSFODNN7EXAMPLE\/\d{8}\/us-west-2\/ses\/aws4_request/);
    assert.ok(sentEmails[1].headers['X-Amz-Content-Sha256'].length === 64);

    // 5. Pure-Node SMTP driver over mock socket + CRLF injection rejection
    const smtpTranscript = [];
    const smtpTransport = createMailTransport({
      env: {
        OMNI_MAIL_DRIVER: 'smtp',
        OMNI_MAIL_FROM: 'noreply@example.com',
        SMTP_HOST: 'smtp.example.com',
        SMTP_PORT: '587',
        SMTP_USER: 'mailer',
        SMTP_PASS: 'secretpass',
      },
      smtpConnectImpl: () => {
        const sock = new EventEmitter();
        sock.destroyed = false;
        sock.setTimeout = () => {};
        sock.destroy = () => { sock.destroyed = true; };
        let inData = false;
        sock.write = (chunk) => {
          const text = String(chunk);
          smtpTranscript.push(text.trim());
          setImmediate(() => {
            if (inData && text.endsWith('\r\n.\r\n')) {
              inData = false;
              sock.emit('data', Buffer.from('250 2.0.0 OK queued\r\n'));
            } else if (text.startsWith('EHLO')) {
              sock.emit('data', Buffer.from('250-smtp.example.com\r\n250 AUTH PLAIN\r\n'));
            } else if (text.startsWith('AUTH PLAIN')) {
              sock.emit('data', Buffer.from('235 2.7.0 Authenticated\r\n'));
            } else if (text.startsWith('MAIL FROM:') || text.startsWith('RCPT TO:')) {
              sock.emit('data', Buffer.from('250 OK\r\n'));
            } else if (text.startsWith('DATA')) {
              inData = true;
              sock.emit('data', Buffer.from('354 Start mail input\r\n'));
            } else if (text.startsWith('QUIT')) {
              sock.emit('data', Buffer.from('221 Bye\r\n'));
            }
          });
        };
        setImmediate(() => sock.emit('data', Buffer.from('220 smtp.example.com ESMTP ready\r\n')));
        return sock;
      },
    });
    const smtpOut = await smtpTransport.send({
      to: 'recipient@example.com',
      subject: 'SMTP Digest Test',
      text: 'Hello SMTP',
      html: '<p>Hello SMTP</p>',
    });
    assert.equal(smtpOut.delivered, true);
    assert.equal(smtpOut.driver, 'smtp');
    assert.ok(smtpTranscript.some((l) => l.startsWith('AUTH PLAIN ')));

    await assert.rejects(
      () => smtpTransport.send({ to: 'victim@example.com', subject: 'Bad\r\nBcc: evil@example.com', text: 'x', html: 'x' }),
      /disallowed CR\/LF/i
    );
  } finally {
    await srv.close();
    ctx.cleanup();
  }
});

// ===========================================================================
// 3. SuperAdmin Ops, Secret-Redacted Debug Export & System Announcements
// ===========================================================================

test('SuperAdmin gate blocks non-admins, redacts all secrets in post debug export, and manages announcements', async () => {
  const ctx = createTempEnterpriseEnv({
    env: {
      OMNI_SUPERADMIN_EMAILS: 'superadmin@example.com, ops@example.com',
    },
  });
  const srv = await startServer(ctx.app);
  try {
    const admin = seedUser(ctx.db, { email: 'superadmin@example.com', name: 'Super Admin' });
    const regular = seedUser(ctx.db, { email: 'regular@example.com', name: 'Regular User' });
    const adminAuth = makeAuthHeader(admin.userId, ctx.jwtSecret);
    const regularAuth = makeAuthHeader(regular.userId, ctx.jwtSecret);

    // Non-SuperAdmin checks
    const regCap = await httpReq(srv.base, 'GET', '/api/admin/status', { headers: regularAuth });
    assert.equal(regCap.status, 200);
    assert.equal(regCap.json.is_superadmin, false);

    const regOverview = await httpReq(srv.base, 'GET', '/api/admin/overview', { headers: regularAuth });
    assert.equal(regOverview.status, 403);
    assert.equal(regOverview.json.code, 'SUPERADMIN_REQUIRED');

    const regAnnPost = await httpReq(srv.base, 'POST', '/api/announcements', {
      headers: regularAuth,
      body: { title: 'Unauthorized', message: 'Should fail' },
    });
    assert.equal(regAnnPost.status, 403);

    // Seed a post + encrypted connection tokens + secret-laden queue failure detail
    const rawAccessToken = 'omni_secret_oauth_access_token_999999';
    const rawRefreshToken = 'omni_secret_oauth_refresh_token_888888';
    const encAccess = encryptToken(rawAccessToken, ctx.encryptionKey);
    const encRefresh = encryptToken(rawRefreshToken, ctx.encryptionKey);
    const fakeBearer = 'Bearer sk_live_supersecretkey987654321';
    const fakeJwt = signToken({ sub: regular.userId, tv: 0 }, ctx.jwtSecret);

    ctx.db.prepare(
      `INSERT INTO social_connections (
         workspace_id, connected_by, provider, platform, handle, external_account_id,
         status, access_token_enc, refresh_token_enc, state_hash
       ) VALUES (?, ?, 'direct', 'Bluesky', '@brand.bsky.social', 'did:plc:123', 'connected', ?, ?, 'deadbeef1234')`
    ).run(regular.workspaceId, regular.userId, encAccess, encRefresh);

    const postInfo = ctx.db.prepare(
      `INSERT INTO posts (user_id, workspace_id, platform, account, text, status, platform_meta)
       VALUES (?, ?, 'Bluesky', '@brand.bsky.social', 'Launch day post', 'ready', ?)`
    ).run(
      regular.userId,
      regular.workspaceId,
      JSON.stringify({ api_key: 're_secret_1234567890abcdef', webhook_secret: 'whsec_1234567890abcdef', safe_field: 'ok' })
    );
    const postId = Number(postInfo.lastInsertRowid);

    ctx.db.prepare(
      `INSERT INTO publish_queue (user_id, post_id, due_at, state, detail)
       VALUES (?, ?, '2026-12-17 10:00', 'failed', ?)`
    ).run(regular.userId, postId, `Upstream rejected ${fakeBearer} and token ${fakeJwt} with key nsec1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqq`);

    // Non-SuperAdmin cannot export debug JSON
    const regDebug = await httpReq(srv.base, 'GET', `/api/admin/posts/${postId}/debug`, { headers: regularAuth });
    assert.equal(regDebug.status, 403);

    // SuperAdmin capability + overview + secret-redacted debug export
    const admCap = await httpReq(srv.base, 'GET', '/api/admin/status', { headers: adminAuth });
    assert.equal(admCap.status, 200);
    assert.equal(admCap.json.is_superadmin, true);

    const overview = await httpReq(srv.base, 'GET', '/api/admin/overview', { headers: adminAuth });
    assert.equal(overview.status, 200);
    assert.equal(overview.json.totals.users, 2);
    assert.equal(overview.json.totals.posts, 1);
    assert.equal(overview.json.publish_queue_by_state.failed, 1);
    assert.ok(!overview.text.includes('sk_live_supersecretkey987654321'), 'Overview recent_failures must redact secrets');

    const dbg = await httpReq(srv.base, 'GET', `/api/admin/posts/${postId}/debug`, { headers: adminAuth });
    assert.equal(dbg.status, 200, dbg.text);
    assert.equal(dbg.json.redaction_applied, true);
    assert.equal(dbg.json.post.id, postId);
    assert.equal(dbg.json.connections.length, 1);
    assert.equal(dbg.json.connections[0].access_token_enc, undefined);
    assert.equal(dbg.json.connections[0].refresh_token_enc, undefined);
    assert.equal(dbg.json.author.password_hash, undefined);

    // Ensure ZERO secrets leaked anywhere in the debug JSON
    for (const secret of [
      rawAccessToken,
      rawRefreshToken,
      encAccess,
      encRefresh,
      'sk_live_supersecretkey987654321',
      fakeJwt,
      're_secret_1234567890abcdef',
      'whsec_1234567890abcdef',
      'nsec1qqqqqqqqqqqqqqqqqqqqqqqqqqqqqq',
    ]) {
      assert.ok(!dbg.text.includes(secret), `Debug export leaked secret: ${secret.slice(0, 12)}...`);
    }
    assert.ok(dbg.text.includes('[REDACTED]'));
    assert.ok(dbg.text.includes('safe_field'));

    // Announcements CRUD
    const ann1 = await httpReq(srv.base, 'POST', '/api/announcements', {
      headers: adminAuth,
      body: { title: 'Maintenance Window', message: 'Scheduled backup at 03:00 UTC', severity: 'warning' },
    });
    assert.equal(ann1.status, 201);
    const ann2 = await httpReq(srv.base, 'POST', '/api/announcements', {
      headers: adminAuth,
      body: { title: 'Draft Notice', message: 'Hidden announcement', severity: 'info', active: false },
    });
    assert.equal(ann2.status, 201);

    const publicAnn = await httpReq(srv.base, 'GET', '/api/announcements?include_inactive=1', { headers: regularAuth });
    assert.equal(publicAnn.status, 200);
    assert.equal(publicAnn.json.announcements.length, 1);
    assert.equal(publicAnn.json.announcements[0].title, 'Maintenance Window');

    const adminAnn = await httpReq(srv.base, 'GET', '/api/announcements?include_inactive=1', { headers: adminAuth });
    assert.equal(adminAnn.status, 200);
    assert.equal(adminAnn.json.announcements.length, 2);

    const delAnn = await httpReq(srv.base, 'DELETE', `/api/announcements/${ann1.json.announcement.id}`, { headers: adminAuth });
    assert.equal(delAnn.status, 200);
    assert.equal(delAnn.json.deleted, true);
  } finally {
    await srv.close();
    ctx.cleanup();
  }
});

// ===========================================================================
// 4. White-Label Tenant Config & Headless Embed JWTs (Frozen brand/* Safe)
// ===========================================================================

test('White-label tenant config persists in SQLite without mutating brand/* and embed JWTs enforce flag & key isolation', async () => {
  const brandFile = path.resolve(__dirname, '../../brand/omnisocial.svg');
  const brandHashBefore = fs.existsSync(brandFile)
    ? crypto.createHash('sha256').update(fs.readFileSync(brandFile)).digest('hex')
    : null;

  const ctx = createTempEnterpriseEnv({ env: {} });
  const srv = await startServer(ctx.app);
  try {
    const owner = seedUser(ctx.db, { email: 'agency@example.com', name: 'Agency Owner' });
    const other = seedUser(ctx.db, { email: 'other@example.com', name: 'Other Owner' });
    const ownerAuth = makeAuthHeader(owner.userId, ctx.jwtSecret);
    const otherAuth = makeAuthHeader(other.userId, ctx.jwtSecret);

    // 1. Default branding
    const defBrand = await httpReq(srv.base, 'GET', `/api/enterprise/branding?workspace_id=${owner.workspaceId}`, {
      headers: ownerAuth,
    });
    assert.equal(defBrand.status, 200);
    assert.equal(defBrand.json.branding.brand_name, 'OmniSocial');
    assert.equal(defBrand.json.branding.hide_powered_by, false);
    assert.equal(defBrand.json.branding.frozen_brand_assets_untouched, true);
    assert.equal(defBrand.json.embed_enabled, false);

    // 2. Update white-label config
    const updBrand = await httpReq(srv.base, 'PUT', '/api/enterprise/branding', {
      headers: ownerAuth,
      body: {
        workspace_id: owner.workspaceId,
        brand_name: 'Acme Studio',
        support_url: 'https://support.acme.example/help',
        custom_domain: 'social.acme.example',
        hide_powered_by: true,
        accent_color: '#1f6feb',
        embed_allowed_origins: ['https://portal.acme.example'],
      },
    });
    assert.equal(updBrand.status, 200, updBrand.text);
    assert.equal(updBrand.json.branding.brand_name, 'Acme Studio');
    assert.equal(updBrand.json.branding.hide_powered_by, true);
    assert.equal(updBrand.json.branding.custom_domain, 'social.acme.example');

    // Duplicate custom domain on another workspace MUST return 409
    const dupDomain = await httpReq(srv.base, 'PUT', '/api/enterprise/branding', {
      headers: otherAuth,
      body: { workspace_id: other.workspaceId, custom_domain: 'social.acme.example' },
    });
    assert.equal(dupDomain.status, 409);

    // Public custom domain resolver
    const resolved = await httpReq(srv.base, 'GET', '/api/enterprise/branding/resolve?domain=social.acme.example');
    assert.equal(resolved.status, 200);
    assert.equal(resolved.json.branding.brand_name, 'Acme Studio');
    assert.equal(resolved.json.branding.support_url, 'https://support.acme.example/help');

    // 3. Embed token fails closed when OMNI_ENTERPRISE_EMBED !== '1'
    const embedDisabled = await httpReq(srv.base, 'POST', '/api/enterprise/embed/token', {
      headers: ownerAuth,
      body: { workspace_id: owner.workspaceId, origin: 'https://portal.acme.example' },
    });
    assert.equal(embedDisabled.status, 403);
    assert.equal(embedDisabled.json.code, 'ENTERPRISE_EMBED_DISABLED');

    // 4. Enable OMNI_ENTERPRISE_EMBED=1 -> enforce origin allowlist & domain-separated JWT
    ctx.env.OMNI_ENTERPRISE_EMBED = '1';

    const badOrigin = await httpReq(srv.base, 'POST', '/api/enterprise/embed/token', {
      headers: ownerAuth,
      body: { workspace_id: owner.workspaceId, origin: 'https://evil.example' },
    });
    assert.equal(badOrigin.status, 403);
    assert.equal(badOrigin.json.code, 'EMBED_ORIGIN_NOT_ALLOWED');

    const issued = await httpReq(srv.base, 'POST', '/api/enterprise/embed/token', {
      headers: ownerAuth,
      body: {
        workspace_id: owner.workspaceId,
        scopes: ['embed.composer', 'embed.calendar'],
        ttl_seconds: 600,
        origin: 'https://portal.acme.example',
        external_user_id: 'client_user_77',
      },
    });
    assert.equal(issued.status, 201, issued.text);
    assert.ok(issued.json.token);

    // Embed token MUST NOT be accepted as a regular user session JWT!
    assert.equal(verifyToken(issued.json.token, ctx.jwtSecret), null, 'Embed token must be rejected by auth.verifyToken()');

    // Verify embed token succeeds for matching workspace/scope/origin and fails for wrong workspace/scope
    const okVerify = await httpReq(srv.base, 'POST', '/api/enterprise/embed/verify', {
      body: {
        token: issued.json.token,
        workspace_id: owner.workspaceId,
        required_scope: 'embed.composer',
        origin: 'https://portal.acme.example',
      },
    });
    assert.equal(okVerify.status, 200);
    assert.equal(okVerify.json.valid, true);
    assert.equal(okVerify.json.claims.external_user_id, 'client_user_77');

    const wrongWs = await httpReq(srv.base, 'POST', '/api/enterprise/embed/verify', {
      body: { token: issued.json.token, workspace_id: other.workspaceId },
    });
    assert.equal(wrongWs.status, 401);
    assert.equal(wrongWs.json.reason, 'workspace_mismatch');

    // Verify frozen brand/* file was NOT touched
    if (brandHashBefore) {
      const brandHashAfter = crypto.createHash('sha256').update(fs.readFileSync(brandFile)).digest('hex');
      assert.equal(brandHashAfter, brandHashBefore, 'brand/omnisocial.svg must remain completely untouched');
    }
  } finally {
    await srv.close();
    ctx.cleanup();
  }
});

// ===========================================================================
// 5. Hard $0 Self-Hosted Default & Opt-In Stripe / RevenueCat Billing Webhooks
// ===========================================================================

test('Billing enforces hard $0 unlimited self-hosted default when unset, and Stripe HMAC-SHA256 + replay idempotency + RevenueCat when enabled', async () => {
  let nowSec = 1765965600; // deterministic clock
  const stripeSecret = 'whsec_test_stripe_live_secret_0123456789';
  const rcBearer = 'rc_webhook_secret_token_9876543210';

  const ctx = createTempEnterpriseEnv({
    env: {
      STRIPE_WEBHOOK_SECRET: stripeSecret,
      REVENUECAT_WEBHOOK_AUTH_TOKEN: rcBearer,
    },
    now: () => new Date(nowSec * 1000),
  });
  const srv = await startServer(ctx.app);

  try {
    const owner = seedUser(ctx.db, { email: 'founder@example.com', name: 'Founder' });
    const auth = makeAuthHeader(owner.userId, ctx.jwtSecret);

    // 1. HARD $0 SELF-HOSTED DEFAULT when OMNI_SAAS_BILLING is unset
    const directEnt = getWorkspaceEntitlements(ctx.db, owner.workspaceId, ctx.env);
    assert.equal(directEnt.plan, 'self_hosted_unlimited');
    assert.equal(directEnt.unlimited, true);
    assert.equal(directEnt.priceMonthlyUsd, 0);

    const highUsageCheck = checkWorkspaceEntitlement(ctx.db, owner.workspaceId, 'channels', 9999, ctx.env);
    assert.equal(highUsageCheck.allowed, true);
    assert.equal(highUsageCheck.unlimited, true);

    const apiEnt = await httpReq(srv.base, 'GET', `/api/billing/entitlements?workspace_id=${owner.workspaceId}`, {
      headers: auth,
    });
    assert.equal(apiEnt.status, 200);
    assert.equal(apiEnt.json.plan, 'self_hosted_unlimited');
    assert.equal(apiEnt.json.unlimited, true);
    assert.equal(apiEnt.json.priceMonthlyUsd, 0);

    // Webhooks fail closed with 403 when OMNI_SAAS_BILLING !== '1'
    const disabledWebhook = await httpReq(srv.base, 'POST', '/api/billing/webhooks/stripe', {
      rawBody: JSON.stringify({ id: 'evt_disabled', type: 'checkout.session.completed' }),
      headers: { 'Stripe-Signature': createStripeSignatureHeader('{}', stripeSecret, nowSec) },
    });
    assert.equal(disabledWebhook.status, 403);
    assert.equal(disabledWebhook.json.code, 'SAAS_BILLING_DISABLED');

    // 2. Enable OMNI_SAAS_BILLING=1 -> enforces Free plan limits until subscribed
    ctx.env.OMNI_SAAS_BILLING = '1';
    const freeEnt = getWorkspaceEntitlements(ctx.db, owner.workspaceId, ctx.env);
    assert.equal(freeEnt.plan, 'free');
    assert.equal(freeEnt.unlimited, false);
    assert.equal(freeEnt.limits.channels, 3);
    assert.equal(checkWorkspaceEntitlement(ctx.db, owner.workspaceId, 'channels', 3, ctx.env).allowed, false);
    assert.equal(checkWorkspaceEntitlement(ctx.db, owner.workspaceId, 'sso', 0, ctx.env).allowed, false);

    // 3. Stripe HMAC-SHA256 verification: invalid signature & stale timestamp MUST fail
    const checkoutPayload = JSON.stringify({
      id: 'evt_checkout_001',
      type: 'checkout.session.completed',
      data: {
        object: {
          id: 'cs_live_123',
          customer: 'cus_live_123',
          subscription: 'sub_live_123',
          metadata: { workspace_id: String(owner.workspaceId), plan: 'team' },
        },
      },
    });

    const badSig = await httpReq(srv.base, 'POST', '/api/billing/webhooks/stripe', {
      rawBody: checkoutPayload,
      headers: { 'Stripe-Signature': createStripeSignatureHeader(checkoutPayload, 'whsec_wrong_secret', nowSec) },
    });
    assert.equal(badSig.status, 400);
    assert.equal(badSig.json.code, 'STRIPE_SIGNATURE_MISMATCH');

    const staleSig = await httpReq(srv.base, 'POST', '/api/billing/webhooks/stripe', {
      rawBody: checkoutPayload,
      headers: { 'Stripe-Signature': createStripeSignatureHeader(checkoutPayload, stripeSecret, nowSec - 600) },
    });
    assert.equal(staleSig.status, 400);
    assert.equal(staleSig.json.code, 'STRIPE_TIMESTAMP_OUTSIDE_TOLERANCE');

    // Direct unit check on verifyStripeSignature
    const sigCheck = verifyStripeSignature(
      checkoutPayload,
      createStripeSignatureHeader(checkoutPayload, stripeSecret, nowSec),
      stripeSecret,
      { nowSec }
    );
    assert.equal(sigCheck.valid, true);

    // 4. Valid signed Stripe checkout.session.completed upgrades workspace to Team
    const validSig = createStripeSignatureHeader(checkoutPayload, stripeSecret, nowSec);
    const okHook = await httpReq(srv.base, 'POST', '/api/billing/webhooks/stripe', {
      rawBody: checkoutPayload,
      headers: { 'Stripe-Signature': validSig },
    });
    assert.equal(okHook.status, 200, okHook.text);
    assert.equal(okHook.json.ok, true);
    assert.equal(okHook.json.idempotent_replay, false);
    assert.equal(okHook.json.applied, true);

    const teamEnt = getWorkspaceEntitlements(ctx.db, owner.workspaceId, ctx.env);
    assert.equal(teamEnt.plan, 'team');
    assert.equal(teamEnt.priceMonthlyUsd, 99);
    assert.equal(teamEnt.limits.channels, 100);
    assert.equal(teamEnt.limits.sso, true);
    assert.equal(checkWorkspaceEntitlement(ctx.db, owner.workspaceId, 'sso', 0, ctx.env).allowed, true);

    // 5. Replaying the exact same Stripe event.id MUST be idempotent
    const replayHook = await httpReq(srv.base, 'POST', '/api/billing/webhooks/stripe', {
      rawBody: checkoutPayload,
      headers: { 'Stripe-Signature': validSig },
    });
    assert.equal(replayHook.status, 200);
    assert.equal(replayHook.json.idempotent_replay, true);
    const eventCount = ctx.db.prepare('SELECT COUNT(*) AS c FROM stripe_webhook_events WHERE event_id = ?')
      .get('evt_checkout_001').c;
    assert.equal(eventCount, 1);

    // 6. Stripe cancellation downgrades back to free
    const cancelPayload = JSON.stringify({
      id: 'evt_cancel_002',
      type: 'customer.subscription.deleted',
      data: { object: { id: 'sub_live_123', customer: 'cus_live_123' } },
    });
    const cancelRes = await httpReq(srv.base, 'POST', '/api/billing/webhooks/stripe', {
      rawBody: cancelPayload,
      headers: { 'Stripe-Signature': createStripeSignatureHeader(cancelPayload, stripeSecret, nowSec) },
    });
    assert.equal(cancelRes.status, 200);
    const postCancel = getWorkspaceEntitlements(ctx.db, owner.workspaceId, ctx.env);
    assert.equal(postCancel.plan, 'free');
    assert.equal(postCancel.status, 'canceled');
    assert.equal(postCancel.priceMonthlyUsd, 0);

    // 7. RevenueCat mobile webhook bearer check + purchase + replay idempotency
    const rcBody = {
      event: {
        id: 'rc_evt_001',
        type: 'INITIAL_PURCHASE',
        app_user_id: `ws_${owner.workspaceId}`,
        entitlement_ids: ['pro'],
        product_id: 'omni_pro_monthly',
        store: 'APP_STORE',
        expiration_at_ms: (nowSec + 30 * 86400) * 1000,
      },
    };
    const rcBad = await httpReq(srv.base, 'POST', '/api/billing/webhooks/revenuecat', {
      body: rcBody,
      headers: { Authorization: 'Bearer wrong_token' },
    });
    assert.equal(rcBad.status, 401);
    assert.equal(rcBad.json.code, 'REVENUECAT_UNAUTHORIZED');

    const rcOk = await httpReq(srv.base, 'POST', '/api/billing/webhooks/revenuecat', {
      body: rcBody,
      headers: { Authorization: `Bearer ${rcBearer}` },
    });
    assert.equal(rcOk.status, 200, rcOk.text);
    assert.equal(rcOk.json.idempotent_replay, false);
    assert.equal(rcOk.json.applied, true);

    const proEnt = getWorkspaceEntitlements(ctx.db, owner.workspaceId, ctx.env);
    assert.equal(proEnt.plan, 'pro');
    assert.equal(proEnt.provider, 'revenuecat');
    assert.equal(proEnt.priceMonthlyUsd, 39);
    assert.equal(proEnt.limits.whiteLabel, true);

    const rcReplay = await httpReq(srv.base, 'POST', '/api/billing/webhooks/revenuecat', {
      body: rcBody,
      headers: { Authorization: `Bearer ${rcBearer}` },
    });
    assert.equal(rcReplay.status, 200);
    assert.equal(rcReplay.json.idempotent_replay, true);

    // Quick sanity check on AWS SigV4 helper determinism
    const sigHeaders = signAwsSigV4({
      method: 'POST',
      url: 'https://email.us-east-1.amazonaws.com/v2/email/outbound-emails',
      region: 'us-east-1',
      accessKeyId: 'AKIAEXAMPLE',
      secretAccessKey: 'SECRETEXAMPLE',
      body: '{"test":true}',
      date: new Date('2026-12-17T00:00:00Z'),
    });
    assert.equal(sigHeaders['X-Amz-Date'], '20261217T000000Z');
  } finally {
    await srv.close();
    ctx.cleanup();
  }
});

// ===========================================================================
// 6. Google & Apple form_post SSO + Malicious Discovery SSRF + Unverified Email
// ===========================================================================

test('Google and Apple form_post SSO flows verify RS256 ID tokens, reject unverified emails, and block private discovered endpoints', async () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const pubJwk = { ...publicKey.export({ format: 'jwk' }), kid: 'social-k1', use: 'sig', alg: 'RS256' };

  // Malicious discovery returning a private token_endpoint must fail SSRF check
  await assert.rejects(
    () => discoverOidcProvider('https://malicious-idp.example.com', {
      fetchImpl: async () => mockJsonResponse(200, {
        issuer: 'https://malicious-idp.example.com',
        authorization_endpoint: 'https://malicious-idp.example.com/auth',
        token_endpoint: 'https://127.0.0.1/internal-token',
      }),
      lookupImpl: PUBLIC_DNS_LOOKUP,
    }),
    (err) => err.code === 'SSRF_BLOCKED'
  );

  let latestNonce = '';
  let nextEmailVerified = true;
  const socialFetch = async (url) => {
    if (url === 'https://www.googleapis.com/oauth2/v3/certs' || url === 'https://appleid.apple.com/auth/keys') {
      return mockJsonResponse(200, { keys: [pubJwk] });
    }
    const nowSec = Math.floor(Date.now() / 1000);
    if (url === 'https://oauth2.googleapis.com/token') {
      return mockJsonResponse(200, {
        access_token: 'g_tok',
        id_token: signRs256Jwt({
          iss: 'https://accounts.google.com',
          sub: 'google-sub-1',
          aud: 'google_cid',
          exp: nowSec + 600,
          iat: nowSec,
          nonce: latestNonce,
          email: 'creator@gmail.example',
          email_verified: nextEmailVerified,
          name: 'Google Creator',
        }, privateKey, 'social-k1'),
      });
    }
    if (url === 'https://appleid.apple.com/auth/token') {
      return mockJsonResponse(200, {
        access_token: 'a_tok',
        id_token: signRs256Jwt({
          iss: 'https://appleid.apple.com',
          sub: 'apple-sub-1',
          aud: 'com.omnisocial.web',
          exp: nowSec + 600,
          iat: nowSec,
          nonce: latestNonce,
          email: 'apple.user@privaterelay.example',
          email_verified: 'true',
        }, privateKey, 'social-k1'),
      });
    }
    throw new Error(`Unexpected social SSO URL: ${url}`);
  };

  const ctx = createTempEnterpriseEnv({
    env: {
      OMNI_OAUTH_GOOGLE_CLIENT_ID: 'google_cid',
      OMNI_OAUTH_GOOGLE_CLIENT_SECRET: 'google_sec',
      OMNI_OAUTH_APPLE_CLIENT_ID: 'com.omnisocial.web',
      OMNI_OAUTH_APPLE_CLIENT_SECRET: 'apple_client_jwt',
      OMNI_OAUTH_REDIRECT_BASE: 'https://app.example.com',
    },
    fetchImpl: socialFetch,
  });
  const srv = await startServer(ctx.app);
  try {
    // 1. Google unverified email MUST be rejected with 403
    const gStart1 = await httpReq(srv.base, 'POST', '/api/auth/sso/google/start', { body: {} });
    latestNonce = new URL(gStart1.json.authorization_url).searchParams.get('nonce');
    nextEmailVerified = false;
    const gUnverified = await httpReq(srv.base, 'POST', '/api/auth/sso/google/callback', {
      body: { code: 'g_code_1', state: gStart1.json.state },
    });
    assert.equal(gUnverified.status, 403);
    assert.equal(gUnverified.json.code, 'EMAIL_NOT_VERIFIED');

    // 2. Google verified email succeeds
    const gStart2 = await httpReq(srv.base, 'POST', '/api/auth/sso/google/start', { body: {} });
    latestNonce = new URL(gStart2.json.authorization_url).searchParams.get('nonce');
    nextEmailVerified = true;
    const gOk = await httpReq(srv.base, 'POST', '/api/auth/sso/google/callback', {
      body: { code: 'g_code_2', state: gStart2.json.state },
    });
    assert.equal(gOk.status, 200, gOk.text);
    assert.equal(gOk.json.provider, 'google');
    assert.equal(gOk.json.user.email, 'creator@gmail.example');

    // 3. Apple form_post (application/x-www-form-urlencoded) callback succeeds
    const aStart = await httpReq(srv.base, 'POST', '/api/auth/sso/apple/start', { body: {} });
    const aAuthUrl = new URL(aStart.json.authorization_url);
    assert.equal(aAuthUrl.searchParams.get('response_mode'), 'form_post');
    latestNonce = aAuthUrl.searchParams.get('nonce');

    const aCb = await httpReq(srv.base, 'POST', '/api/auth/sso/apple/callback', {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ code: 'apple_code_1', state: aStart.json.state }).toString(),
    });
    assert.equal(aCb.status, 200, aCb.text);
    assert.equal(aCb.json.provider, 'apple');
    assert.equal(aCb.json.user.email, 'apple.user@privaterelay.example');
  } finally {
    await srv.close();
    ctx.cleanup();
  }
});

// ===========================================================================
// 7. Instant Notifications, Read-All, Console Driver & Stripe Past-Due Recovery
// ===========================================================================

test('Instant digest frequency sends immediately via console driver, read-all clears unread count, and Stripe invoice failure/recovery toggles entitlements', async () => {
  const nowSec = 1765969200;
  const stripeSecret = 'whsec_test_stripe_recovery_012345';
  const ctx = createTempEnterpriseEnv({
    env: {
      OMNI_MAIL_DRIVER: 'console',
      OMNI_SAAS_BILLING: '1',
      STRIPE_WEBHOOK_SECRET: stripeSecret,
    },
    now: () => new Date(nowSec * 1000),
  });
  const srv = await startServer(ctx.app);
  try {
    const owner = seedUser(ctx.db, { email: 'instant@example.com', name: 'Instant User' });
    const auth = makeAuthHeader(owner.userId, ctx.jwtSecret);

    // Switch prefs to instant
    const pref = await httpReq(srv.base, 'PUT', '/api/notifications/prefs', {
      headers: auth,
      body: { digest_frequency: 'instant', email_enabled: true },
    });
    assert.equal(pref.status, 200);

    // Create 2 notifications -> instant mode marks emailed_at & digest_included_at automatically
    const silentLogger = { info: () => {} };
    const consoleMailer = createMailTransport({ env: ctx.env, logger: silentLogger });
    const n1 = await createNotification(ctx.db, {
      userId: owner.userId,
      workspaceId: owner.workspaceId,
      eventType: 'post.published',
      title: 'Instant Post 1',
      mailer: consoleMailer,
      env: ctx.env,
    });
    assert.equal(n1.email.delivered, true);
    assert.equal(n1.email.driver, 'console');
    assert.ok(n1.notification.emailed_at);

    await createNotification(ctx.db, {
      userId: owner.userId,
      workspaceId: owner.workspaceId,
      eventType: 'approval.requested',
      title: 'Instant Review 2',
      mailer: consoleMailer,
      env: ctx.env,
    });

    const readAll = await httpReq(srv.base, 'POST', '/api/notifications/read-all', { headers: auth });
    assert.equal(readAll.status, 200);
    assert.equal(readAll.json.updated, 2);

    const afterList = await httpReq(srv.base, 'GET', '/api/notifications', { headers: auth });
    assert.equal(afterList.json.unread_count, 0);

    // Stripe subscription created -> invoice.payment_failed -> past_due -> invoice.paid -> active
    const subCreated = JSON.stringify({
      id: 'evt_sub_1',
      type: 'customer.subscription.created',
      data: {
        object: {
          id: 'sub_rec_1',
          object: 'subscription',
          customer: 'cus_rec_1',
          status: 'active',
          metadata: { workspace_id: String(owner.workspaceId), plan: 'pro' },
        },
      },
    });
    const r1 = await httpReq(srv.base, 'POST', '/api/billing/webhooks/stripe', {
      rawBody: subCreated,
      headers: { 'Stripe-Signature': createStripeSignatureHeader(subCreated, stripeSecret, nowSec) },
    });
    assert.equal(r1.status, 200);
    assert.equal(getWorkspaceEntitlements(ctx.db, owner.workspaceId, ctx.env).plan, 'pro');

    const invFail = JSON.stringify({
      id: 'evt_inv_fail_2',
      type: 'invoice.payment_failed',
      data: { object: { id: 'in_1', customer: 'cus_rec_1', subscription: 'sub_rec_1' } },
    });
    const r2 = await httpReq(srv.base, 'POST', '/api/billing/webhooks/stripe', {
      rawBody: invFail,
      headers: { 'Stripe-Signature': createStripeSignatureHeader(invFail, stripeSecret, nowSec) },
    });
    assert.equal(r2.status, 200);
    const pastDueEnt = getWorkspaceEntitlements(ctx.db, owner.workspaceId, ctx.env);
    assert.equal(pastDueEnt.status, 'past_due');
    assert.equal(pastDueEnt.plan, 'free');

    const invPaid = JSON.stringify({
      id: 'evt_inv_paid_3',
      type: 'invoice.paid',
      data: { object: { id: 'in_2', customer: 'cus_rec_1', subscription: 'sub_rec_1' } },
    });
    const r3 = await httpReq(srv.base, 'POST', '/api/billing/webhooks/stripe', {
      rawBody: invPaid,
      headers: { 'Stripe-Signature': createStripeSignatureHeader(invPaid, stripeSecret, nowSec) },
    });
    assert.equal(r3.status, 200);
    const restoredEnt = getWorkspaceEntitlements(ctx.db, owner.workspaceId, ctx.env);
    assert.equal(restoredEnt.status, 'active');
    assert.equal(restoredEnt.plan, 'pro');
  } finally {
    await srv.close();
    ctx.cleanup();
  }
});
