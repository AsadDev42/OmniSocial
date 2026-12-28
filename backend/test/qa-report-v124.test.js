'use strict';
// Faults found by the v124 QA report that were real. Each test fails on the code before the fix.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..', '..');
const read = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\r\n/g, '\n');
const { pinnedFetch, safeFetch, publicLookup } = require('../src/pinned-fetch');

const listen = (server) => new Promise((done) => server.listen(0, '127.0.0.1', () => done(server.address().port)));

test('a name that turns private at connect time is refused, and nothing reaches the server', async () => {
  let hits = 0;
  const server = http.createServer((req, res) => { hits += 1; res.end('secret'); });
  const port = await listen(server);
  try {
    const resolve = (host, options, callback) => callback(null, [{ address: '127.0.0.1', family: 4 }]);
    await assert.rejects(pinnedFetch(`http://rebind.example.com:${port}/`, {}, { resolve }), { code: 'SSRF_BLOCKED' });
    await assert.rejects(pinnedFetch(`http://127.0.0.1:${port}/`), { code: 'SSRF_BLOCKED' });
    await assert.rejects(pinnedFetch(`http://[::1]:${port}/`), { code: 'SSRF_BLOCKED' });
    assert.equal(hits, 0);
  } finally { server.close(); }
});

test('one private address among public ones is enough to refuse the name', () => {
  const mixed = (host, options, callback) => callback(null, [{ address: '93.184.216.34', family: 4 }, { address: '10.0.0.5', family: 4 }]);
  publicLookup(mixed)('mixed.example.com', { all: true }, (err) => assert.equal(err.code, 'SSRF_BLOCKED'));
  const open = (host, options, callback) => callback(null, [{ address: '93.184.216.34', family: 4 }]);
  publicLookup(open)('open.example.com', {}, (err, address, family) => { assert.equal(err, null); assert.equal(address, '93.184.216.34'); assert.equal(family, 4); });
});

// The checks above refuse this machine, so the transport is tried with an address that only looks public to them.
async function overLocal(handler, run) {
  const server = http.createServer(handler);
  const port = await listen(server), request = http.request;
  http.request = (url, options, callback) => request(url, { ...options, lookup: (host, o, cb) => (o.all ? cb(null, [{ address: '127.0.0.1', family: 4 }]) : cb(null, '127.0.0.1', 4)) }, callback);
  try { await run(`http://pub.example.com:${port}/`); } finally { http.request = request; server.closeAllConnections(); server.close(); }
}
test('an answer that switches the protocol fails at once instead of waiting forever', async () => {
  const server = net.createServer((socket) => { socket.on('error', () => {}); socket.once('data', () => socket.write('HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: x\r\n\r\n')); });
  const port = await listen(server), request = http.request;
  http.request = (url, options, callback) => request(`http://127.0.0.1:${port}/`, { ...options, lookup: undefined }, callback);
  try { await assert.rejects(pinnedFetch('http://pub.example.com/', { signal: AbortSignal.timeout(3000) }), /could not be reached/); }
  finally { http.request = request; server.close(); }
});
test('compressed answers are read, redirects are refused, and a timeout keeps its name', async () => {
  await overLocal((req, res) => { res.setHeader('Content-Encoding', 'gzip'); res.end(require('node:zlib').gzipSync('<rss>ok</rss>')); },
    async (url) => assert.equal(await (await pinnedFetch(url)).text(), '<rss>ok</rss>'));
  await overLocal((req, res) => { res.writeHead(302, { Location: 'http://127.0.0.1/' }); res.end(); }, async (url) => {
    await assert.rejects(pinnedFetch(url, { redirect: 'error' }));
    const kept = await pinnedFetch(url, { redirect: 'manual' });
    assert.equal(kept.status, 302); await kept.body.cancel();
  });
  await overLocal((req, res) => { let got = ''; req.on('data', (c) => { got += c; }); req.on('end', () => res.end(`${req.method} ${got}`)); },
    async (url) => assert.equal(await (await pinnedFetch(url, { method: 'POST', body: 'a=1' })).text(), 'POST a=1'));
  await overLocal(() => {}, async (url) => assert.rejects(pinnedFetch(url, { signal: AbortSignal.timeout(100) }), { name: 'TimeoutError' }));
});

test('addresses that carry an IPv4 address inside are not public', () => {
  const { isPrivateOrSpecialIp } = require('../src/direct-publishers');
  for (const ip of ['2002:7f00:1::', '64:ff9b:1::a9fe:a9fe', '2001:0:1::1']) assert.equal(isPrivateOrSpecialIp(ip), true, ip);
  assert.equal(isPrivateOrSpecialIp('2606:4700:4700::1111'), false);
});

test('only the built-in fetch is replaced', () => {
  const own = async () => new Response('x');
  assert.equal(safeFetch(own), own);
  assert.equal(safeFetch(undefined), pinnedFetch);
});

const segment = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
test('a token signed with the shared secret is refused when the provider publishes its keys', async () => {
  const { verifyOidcIdToken } = require('../src/oauth-login');
  const now = Math.floor(Date.now() / 1000);
  const body = `${segment({ alg: 'HS256', typ: 'JWT' })}.${segment({ iss: 'https://id.example.com', aud: 'client', sub: '1', exp: now + 600, iat: now })}`;
  const token = `${body}.${crypto.createHmac('sha256', 'shared').update(body).digest('base64url')}`;
  const out = await verifyOidcIdToken(token, {
    expectedIssuer: 'https://id.example.com', expectedAudience: 'client', clientSecret: 'shared', jwksUri: 'https://id.example.com/keys',
    fetchImpl: async () => { throw new Error('must not be asked'); },
  });
  assert.deepEqual([out.valid, out.reason], [false, 'disallowed_alg']);
});

test('a WhatsApp session id cannot lead to another address of the service', async () => {
  const src = read('backend/src/whatsapp-automation.js');
  assert.ok(!/\/session\/\$\{encodeURIComponent/.test(src), 'every session id passes the check');
});

test('a mail server without encryption never gets the login', async () => {
  // The address is this machine under another name, so the check for "same machine" does not apply.
  const { createMailer } = require('../src/mailer');
  const lines = [];
  const server = net.createServer((socket) => {
    socket.write('220 fake ESMTP\r\n');
    socket.on('error', () => {});
    socket.on('data', (chunk) => { lines.push(String(chunk)); socket.write('250-fake\r\n250-X-NOT-STARTTLS\r\n250 AUTH LOGIN\r\n'); });
  });
  const port = await listen(server);
  const connect = net.connect;
  net.connect = (...args) => connect({ host: '127.0.0.1', port });
  try {
    const mailer = createMailer({ SMTP_HOST: 'mail.example.com', SMTP_PORT: String(port), SMTP_USER: 'hi@example.com', SMTP_PASS: 'secret', SMTP_FROM: 'hi@example.com', SMTP_TIMEOUT_MS: '4000' });
    await assert.rejects(mailer({ to: 'you@example.com', subject: 'Hi', text: 'Hi' }), { code: 'mailer_no_tls' });
    assert.ok(!lines.join('').includes('AUTH'), 'no login was tried');
  } finally { net.connect = connect; server.close(); }
});

test('a logo address with a backslash is refused', () => {
  const src = read('backend/src/enterprise-api.js'), at = src.indexOf('function validateLogoUrl(');
  const validateLogoUrl = new Function('CONTROL_CHARS_RE', `${src.slice(at, src.indexOf('\n}\n', at) + 3)}return validateLogoUrl;`)(/[\x00-\x1f]/);
  assert.equal(validateLogoUrl('/\\evil.example.com/x.png').ok, false);
  assert.equal(validateLogoUrl('/logo.png').ok, true);
});

const threadSplitter = () => {
  const src = read('website/tools/tools.js');
  const cut = (name) => { const at = src.indexOf(`  function ${name}(`); return src.slice(at, src.indexOf('\n  }\n', at) + 5); };
  return new Function(`${cut('getGraphemes')}${cut('splitIntoThread')}return splitIntoThread;`)();
};
test('the thread tool cuts after sentences and keeps addresses and numbers whole', () => {
  const split = threadSplitter();
  const one = 'This is the first sentence and it is long enough. ', two = 'See example.com/page or version 4.5 for the rest of it.';
  assert.deepEqual(split(one + two, 80), [`${one.trim()}\n1/2`, `${two}\n2/2`]);
  assert.ok(split('word '.repeat(60), 80).every((part) => part.length <= 80));
});

test('an amount with a decimal comma keeps its value', () => {
  const src = read('funnel-flow.js'), at = src.indexOf('const moneyOf = '), moneyOf = new Function(`${src.slice(at, src.indexOf('\n  };', at) + 5)}return moneyOf;`)();
  const cases = { '250,50': 250.5, '1,500': 1500, '1.500,50': 1500.5, '1,234.56': 1234.56, '$99': 99, '12,34,567': 1234567, '': null, abc: undefined };
  for (const [text, value] of Object.entries(cases)) assert.equal(moneyOf(text), value, text);
});

test('the forced update refreshes every script and style the app keeps offline', () => {
  const kept = [...read('sw.js').matchAll(/"\.\/([^"?]+\.(?:js|css))(?:\?[^"]*)?"/g)].map((m) => m[1]).filter((f) => !f.startsWith('website/'));
  const update = read('update-check.js');
  const missing = ['shadcn.css', 'site-preview.css', 'page-chrome.css', 'page-chrome.js', 'help.css', 'vendor/fflate/fflate-0.8.4.min.js'].filter((f) => kept.includes(f) && !update.includes(`bust("${f}"`));
  assert.deepEqual(missing, []);
});

test('an editor cannot claim a public app, and an admin still sees it and can end its access', async () => {
  const { openDb } = require('../src/db'), { createApp } = require('../src/app'), { computePkceS256 } = require('../src/oauth-provider');
  const db = openDb(':memory:');
  const server = createApp(db, { jwtSecret: crypto.randomBytes(32).toString('hex'), encryptionKey: crypto.randomBytes(32).toString('hex'), registrationOpen: true, schedulerMode: 'off' }).listen(0, '127.0.0.1');
  await new Promise((done) => server.once('listening', done));
  const call = async (method, url, body, token) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${url}`, { method, headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body && JSON.stringify(body) });
    return { status: res.status, json: await res.json().catch(() => null) };
  };
  const join = async (email) => (await call('POST', '/api/auth/register', { email, password: 'StrongPassword!123456', name: 'Someone' })).json.token;
  try {
    const owner = await join('owner@example.test'), editor = await join('editor@example.test');
    const ws = (await call('GET', '/api/workspaces', null, owner)).json.workspaces[0].id;
    db.prepare("INSERT INTO workspace_members (workspace_id, user_id, email, role, status) SELECT ?, id, email, 'editor', 'active' FROM users WHERE email='editor@example.test'").run(ws);
    const app = (await call('POST', '/api/oauth/register', { client_name: 'Client', redirect_uris: ['http://127.0.0.1:49999/cb'], scope: 'mcp.read post.read' })).json;
    const verifier = crypto.randomBytes(32).toString('base64url');
    const grant = await call('POST', '/api/oauth/authorize', { client_id: app.client_id, redirect_uri: 'http://127.0.0.1:49999/cb', response_type: 'code', code_challenge: computePkceS256(verifier), code_challenge_method: 'S256', scope: 'mcp.read post.read', workspace_id: ws }, editor);
    assert.equal(grant.status, 200, JSON.stringify(grant.json));
    const swap = () => call('POST', '/api/oauth/token', { grant_type: 'authorization_code', client_id: app.client_id, client_secret: app.client_secret, code: grant.json.code, redirect_uri: 'http://127.0.0.1:49999/cb', code_verifier: verifier });
    const twice = await Promise.all([swap(), swap()]);
    assert.deepEqual(twice.map((r) => r.status).sort(), [200, 400]);
    const row = db.prepare('SELECT id, workspace_id FROM oauth_apps WHERE client_id=?').get(app.client_id);
    assert.equal(row.workspace_id, null);
    const list = await call('GET', `/api/oauth/apps?workspace_id=${ws}`, null, owner);
    assert.deepEqual(list.json.apps.map((a) => a.client_id), [app.client_id]);
    assert.equal((await call('DELETE', `/api/oauth/apps/${row.id}`, null, editor)).status, 403);
    assert.equal((await call('DELETE', `/api/oauth/apps/${row.id}`, null, owner)).status, 200);
    assert.equal(db.prepare('SELECT COUNT(*) c FROM oauth_tokens WHERE client_id=? AND revoked_at IS NULL').get(app.client_id).c, 0);
  } finally { server.closeAllConnections(); server.close(); db.close(); }
});
