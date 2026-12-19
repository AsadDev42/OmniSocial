'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { refreshConnection } = require('../src/connect-team');
const { publishPost } = require('../src/scheduler');
const { loadKey, encryptToken } = require('../src/crypto-box');

const root = path.join(__dirname, '..', '..');
const ENC_KEY = '883ce2f69864bb4016214a97f76f8e95b8629b59e228ed67006973d96f787ec3';
process.env.OMNI_QUIET_LOG = '1';
process.env.ANALYTICS_API_URL = 'https://provider.example/analytics';
process.env.ANALYTICS_API_KEY = 'test-key';
const karachiToday = () => new Intl.DateTimeFormat('en-CA',
  { timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit' })
  .format(new Date());
const db = openDb(':memory:');
let refreshPayload = { ok: true, platforms: [] };
const app = createApp(db, {
  jwtSecret: 'test-secret-28', encryptionKey: ENC_KEY, allowDirectToken: true,
  fetchImpl: async (url) => {
    if (String(url).includes('/analytics')) {
      return { ok: true, status: 200, text: async () => JSON.stringify(refreshPayload) };
    }
    return { ok: true, status: 200, text: async () => JSON.stringify({ ok: true }) };
  },
});
const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
test.after(() => server.close());

async function call(method, p, body, token) {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json = {};
  try { json = JSON.parse(text); } catch { json = { raw: text }; }
  return { status: res.status, json };
}
let owner;
test.before(async () => {
  const reg = await call('POST', '/api/auth/register',
    { name: 'Owner 28', email: 'owner28@x.com', password: 'owner-password-28' });
  assert.strictEqual(reg.status, 201, JSON.stringify(reg.json));
  owner = { token: reg.json.token, user: reg.json.user };
});

test('Cycle28 712/713: POST anjaan query, hazaaron nishan wala grapheme', async () => {
  for (const [p, body, token] of [
    ['/api/auth/login?x=1', { email: 'owner28@x.com', password: 'owner-password-28' }],
    ['/api/sync?x=1', {}, owner.token],
    ['/api/analytics/refresh?x=1', {}, owner.token],
    ['/api/connections/start?workspace_id=999',
      { platform: 'Instagram', handle: '@q28', provider: 'manual' }, owner.token],
    ['/api/workspaces?x=1', { name: 'Q28' }, owner.token],
  ]) {
    const r = await call('POST', p, body, token);
    assert.strictEqual(r.status, 400, p + ' par anjaan query mana hai: ' + JSON.stringify(r.json));
  }
  const huge = 'a' + '́'.repeat(5000);
  const post = await call('POST', '/api/posts',
    { platform: 'Instagram', account: huge, text: 'grapheme28' }, owner.token);
  assert.strictEqual(post.status, 400, 'aik grapheme mein 5000 nishan had paar nahi karte');
  const reg = await call('POST', '/api/auth/register',
    { name: 'Huge 28', email: 'huge28@x.com', password: 'Aa1!' + '́'.repeat(5000) });
  assert.strictEqual(reg.status, 400, 'password bhi asal lambai se bandha hai');
});

test('Cycle28 714/715/716: analytics khali record, outreach/inbox tareekh', async () => {
  refreshPayload = { ok: true, platforms: [
    { platform: 'Instagram', account: '@dup28' },
    { platform: 'Instagram', account: '@dup28', followers: 10 },
  ] };
  const refresh = await call('POST', '/api/analytics/refresh', {}, owner.token);
  assert.strictEqual(refresh.status, 200, JSON.stringify(refresh.json));
  assert.strictEqual(refresh.json.saved.length, 1,
    'khali duplicate asal record ko nahi rokta: ' + JSON.stringify(refresh.json));
  const empty = await call('POST', '/api/analytics',
    { platform: 'TikTok', account: '@zero28' }, owner.token);
  assert.strictEqual(empty.status, 400, 'number baghair analytics 0 latest nahi banta');
  const outreach = await call('POST', '/api/outreach', { brand: '@nodate28' }, owner.token);
  assert.strictEqual(outreach.status, 201, JSON.stringify(outreach.json));
  assert.strictEqual(outreach.json.date, karachiToday(), 'outreach tareekh aaj lagti hai');
  assert.strictEqual(outreach.json.status_date, karachiToday());
  assert.strictEqual(JSON.parse(outreach.json.status_dates).sent, karachiToday());
  const inbox = await call('POST', '/api/inbox', { message: 'hi28' }, owner.token);
  assert.strictEqual(inbox.status, 201, JSON.stringify(inbox.json));
  assert.strictEqual(inbox.json.received_at, karachiToday(), 'inbox tareekh aaj lagti hai');
});

test('Cycle28 717/718: retry sach note, share approve wajah', async () => {
  const post = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'retry28', status: 'ready',
      date: karachiToday(), time: '09:00' }, owner.token);
  assert.strictEqual(post.status, 201, JSON.stringify(post.json));
  db.prepare(`INSERT INTO publish_queue(user_id,post_id,due_at,state,detail,processed_at)
    VALUES(?,?,?,'published','ok',datetime('now'))`)
    .run(owner.user.id, post.json.id, karachiToday() + ' 09:00');
  const retry = await call('POST', `/api/queue/${post.json.id}/retry`, {}, owner.token);
  assert.strictEqual(retry.status, 200, JSON.stringify(retry.json));
  assert.ok(retry.json.note.includes('pehle publish ho chuki'),
    'publish shuda par scheduler ka jhoota wada nahi: ' + retry.json.note);
  const draft = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'nodate share28', status: 'draft' }, owner.token);
  const share = await call('POST', `/api/posts/${draft.json.id}/share`, {}, owner.token);
  const approve = await call('POST', `/api/share/${share.json.token}/comment`,
    { name: 'Client', decision: 'approve' });
  assert.strictEqual(approve.status, 201, JSON.stringify(approve.json));
  assert.strictEqual(approve.json.approved_applied, false);
  assert.ok(approve.json.note.includes('date nahi'),
    'approve na lagne ki wajah ati hai: ' + approve.json.note);
});

test('Cycle28 719: refresh pehchan/scopes jaanch, token saaf', async () => {
  const ws = db.prepare('SELECT id FROM workspaces WHERE owner_id = ?').get(owner.user.id);
  const ins = db.prepare(`INSERT INTO social_connections
    (workspace_id, provider, platform, handle, status, connected_by,
     refresh_token_enc, scopes, external_account_id)
    VALUES(?, 'bulkpublish', 'Instagram', '@ref28', 'connected', ?, ?, 'old.scope', 'ext-28')`);
  const key = loadKey(ENC_KEY);
  const id = Number(ins.run(ws.id, owner.user.id, encryptToken('refresh28', key)).lastInsertRowid);
  const row = () => db.prepare('SELECT * FROM social_connections WHERE id = ?').get(id);
  const run = (payload) => refreshConnection(db, row(), { key,
    env: { BULKPUBLISH_REFRESH_URL: 'https://provider.example/refresh' },
    fetchImpl: async () => ({ ok: true, status: 200,
      text: async () => JSON.stringify(payload) }) });
  const wrong = await run({ access_token: 'tok', external_account_id: 'doosra-28' });
  assert.strictEqual(wrong.ok, false, 'doosray account ki pehchan refresh par nahi lagti');
  const wrongHandle = await run({ access_token: 'tok', handle: '@koiaur28' });
  assert.strictEqual(wrongHandle.ok, false, 'doosra handle refresh par nahi lagta');
  const good = await run({ access_token: '  tok28  ', scopes: ['posts.write', 'analytics.read'],
    external_account_id: 'ext-28', handle: '@ref28', platform: 'Instagram' });
  assert.strictEqual(good.ok, true, JSON.stringify(good));
  assert.strictEqual(row().scopes, 'posts.write analytics.read', 'naye scopes save hotay hain');
});

test('Cycle28 720/721: channel connection ke handle se chunta hai, MCP due tartib', async () => {
  const creates = [];
  const srv = http.createServer((req, res) => {
    let buf = '';
    req.on('data', (c) => { buf += c; });
    req.on('end', () => {
      const body = JSON.parse(buf);
      const name = body.params.name;
      if (name === 'create_post') creates.push(body.params.arguments);
      const obj = name === 'list_channels'
        ? [{ channelId: 31, platform: 'instagram', handle: '@a28' },
           { channelId: 32, platform: 'instagram', handle: '@b28' }]
        : name === 'create_post' ? { id: 555, status: 'draft' }
        : { id: 555, status: 'published' };
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ jsonrpc: '2.0', id: body.id,
        result: { content: [{ type: 'text', text: JSON.stringify(obj) }] } }));
    });
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  try {
    const post = { id: 28, user_id: 1, workspace_id: 5, platform: 'Instagram',
      account: '', text: 'same28', comment: '', media: '', media_type: '',
      date: '2020-01-01', time: '09:00', timezone: 'Asia/Karachi', variants: '{}' };
    const env = { BULKPUBLISH_API_URL: `http://127.0.0.1:${srv.address().port}`,
      BULKPUBLISH_API_KEY: 'k' };
    await publishPost(post, env, { connection: { id: 1, handle: '@a28' } });
    await publishPost(post, env, { connection: { id: 2, handle: '@b28' } });
    assert.strictEqual(creates.length, 2);
    assert.deepStrictEqual(creates[0].channels, [{ channelId: 31, platform: 'instagram' }]);
    assert.deepStrictEqual(creates[1].channels, [{ channelId: 32, platform: 'instagram' }],
      'connection badlay to channel bhi badalta hai, ghalat account par nahi jati');
  } finally { srv.close(); }

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni28-'));
  const file = path.join(dir, 'test.db');
  const seed = openDb(file);
  seed.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'m28@x.com','x')").run();
  const ins = seed.prepare(`INSERT INTO posts(user_id,platform,text,status,date,time,timezone)
    VALUES(1,'Instagram',?,'ready',?,?,?)`);
  ins.run('ny28', '2020-01-01', '20:00', 'America/New_York');
  ins.run('khi28', '2020-01-02', '05:00', 'Asia/Karachi');
  seed.close();
  const replies = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(root, 'backend', 'mcp-server.js')],
      { env: { ...process.env, DATABASE_PATH: file, OMNI_USER_ID: '1' } });
    let out = '';
    child.stdout.on('data', (c) => { out += c; });
    child.on('error', reject);
    child.on('close', () => resolve(out.trim().split('\n').filter(Boolean)
      .map((l) => JSON.parse(l))));
    child.stdin.end(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call',
      params: { name: 'list_posts', arguments: { limit: 2 } } }) + '\n');
  });
  const listed = JSON.parse(replies[0].result.content[0].text);
  assert.deepStrictEqual(listed.map((p) => p.text), ['khi28', 'ny28'],
    'MCP tartib asal due waqt par hai');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Cycle28 722-728: tool nishaan', () => {
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  for (const n of [722, 723, 724, 725, 726, 727, 728, 730]) {
    assert.ok(appJs.includes(`Cycle 28 (${n})`), n + ' tool mein hai');
  }
  assert.ok(appJs.includes('charCount(text)>70000'), 'caption server had par rukta hai');
  assert.ok(appJs.includes('sliceChars(cm,Math.min(5000,LIMITS[k]))'),
    'copy mein pehla comment had par kat-ta hai');
  assert.ok(appJs.includes('b.length%4!==1'), 'adhoori base64 mana hai');
  const site = fs.readFileSync(path.join(root, 'website', 'website.js'), 'utf8');
  assert.ok(site.includes('mu.href.length<=500'), 'website asal href lambai check karti hai');
});

test('Cycle28 729: docs jhoota OAuth dawa nahi kartay', () => {
  for (const f of ['MCP-CONNECT.md', 'MCP-SETUP.md']) {
    const text = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(!text.includes('official OAuth'), f + ' mein jhoota dawa nahi');
    assert.ok(text.includes('connect screen'), f + ' sach wali baat kehta hai');
  }
  // PRODUCT.md own-system copy hai: approval screen, third-party nahi
  const product = fs.readFileSync(path.join(root, 'PRODUCT.md'), 'utf8');
  assert.ok(!product.includes('official OAuth'), 'PRODUCT.md mein jhoota dawa nahi');
  assert.ok(product.includes("each platform's approval screen"),
    'PRODUCT.md sach wali baat kehta hai');
});

test('Cycle28 731: cache version sach, docs ginati', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(/omnisocial-v(?:4[1-9]|[5-9][0-9]|[0-9]{3,})/.test(sw), 'cache v41 ya aagay hai');
  for (const f of ['README.md', 'BACKEND.md', 'FINAL-REPORT.md',
    'REQUIREMENTS.md', 'CHANGELOG.md']) {
    const text = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(text.includes('419 tests') || text.includes('419/419'),
      f + ' nayi ginati par hai');
  }
  const sec = fs.readFileSync(path.join(root, 'SECURITY.md'), 'utf8');
  assert.ok(/cache v(?:4[1-9]|[5-9][0-9]|[0-9]{3,})/.test(sec), 'SECURITY cache version sach kehta hai');
  const issues = fs.readFileSync(path.join(root, 'ISSUES-150.md'), 'utf8');
  assert.ok(issues.includes('Cycle 28: 20 naye (712–731)'), 'issues ginati sach hai');
  assert.ok(issues.includes('Kul fix 729'), 'fix ginati sach hai');
});
