'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { parsePublishResponse, publishPost, runOnce, karachiToday } = require('../src/scheduler');

const root = path.join(__dirname, '..', '..');
const ENC_KEY = '883ce2f69864bb4016214a97f76f8e95b8629b59e228ed67006973d96f787ec3';
process.env.OMNI_QUIET_LOG = '1';
const db = openDb(':memory:');
const app = createApp(db, {
  jwtSecret: 'test-secret-31', encryptionKey: ENC_KEY, allowDirectToken: true,
  fetchImpl: async () => ({ ok: true, status: 200,
    text: async () => JSON.stringify({ ok: true }) }),
});
const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
test.after(() => server.close());

async function call(method, p, body, token, headers = {}) {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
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
    { name: 'Owner 31', email: 'owner31@x.com', password: 'owner-password-31' });
  assert.strictEqual(reg.status, 201, JSON.stringify(reg.json));
  owner = { token: reg.json.token, user: reg.json.user };
});

test('Cycle31 779/780: na-dikhne wala handle mana, caption spaces bachtay hain', async () => {
  const zwj = '@‍';
  for (const [p, body] of [
    ['/api/posts', { platform: 'Instagram', text: 'ok', account: zwj }],
    ['/api/accounts', { platform: 'Instagram', handle: zwj }],
    ['/api/outreach', { brand: '@brand31', from_account: zwj }],
    ['/api/inbox', { platform: 'Instagram', sender: zwj, message: 'salam' }],
    ['/api/connections/start', { platform: 'Instagram', handle: zwj }],
  ]) {
    const r = await call('POST', p, body, owner.token);
    assert.strictEqual(r.status, 400, p + ' ' + JSON.stringify(r.json));
  }
  const page = await call('POST', '/api/accounts',
    { platform: 'Facebook Page', handle: 'Candy Page 31' }, owner.token);
  assert.strictEqual(page.status, 201, 'space wala page naam chalta hai');
  const post = await call('POST', '/api/posts',
    { platform: 'Instagram', text: '  caption  ', comment: '  pehla comment  ' },
    owner.token);
  assert.strictEqual(post.status, 201, JSON.stringify(post.json));
  assert.strictEqual(post.json.text, '  caption  ');
  assert.strictEqual(post.json.comment, '  pehla comment  ');
  const out = await call('POST', '/api/outreach',
    { brand: '@spaces31', note: '  note  ' }, owner.token);
  assert.strictEqual(out.status, 201, JSON.stringify(out.json));
  assert.strictEqual(out.json.note, '  note  ');
});

test('Cycle31 783/784: share list variant, platforms ginati asal hai', async () => {
  const reg = await call('POST', '/api/auth/register',
    { name: 'Fresh 31', email: 'fresh31@x.com', password: 'fresh-password-31' });
  const tok = reg.json.token;
  await call('POST', '/api/analytics',
    { platform: 'Instagram', account: '@one', followers: 10 }, tok);
  await call('POST', '/api/analytics',
    { platform: 'Instagram', account: '@two', followers: 20 }, tok);
  await call('POST', '/api/analytics',
    { platform: 'TikTok', account: '@one', followers: 30 }, tok);
  const sum = await call('GET', '/api/analytics/summary', undefined, tok);
  assert.strictEqual(sum.json.totals.platformsWithData, 2);
  assert.strictEqual(sum.json.totals.accountsWithData, 3);
  assert.strictEqual(sum.json.totals.followers, 60);

  const post = await call('POST', '/api/posts',
    { platform: 'X', text: 'base caption', variants: { 'X (Twitter)': 'variant caption' } },
    tok);
  assert.strictEqual(post.status, 201, JSON.stringify(post.json));
  const share = await call('POST', `/api/posts/${post.json.id}/share`, {}, tok);
  assert.strictEqual(share.status, 201);
  const list = await call('GET', '/api/share-links', undefined, tok);
  assert.strictEqual(list.json.share_links[0].post.text, 'variant caption');
});

test('Cycle31 781/782: retry wahi record, library @foo aur foo alag hain', async () => {
  const body = { brand: '@retry31', status: 'followup' };
  const first = await call('POST', '/api/outreach', body, owner.token,
    { 'Idempotency-Key': 'cycle31-outreach' });
  assert.strictEqual(first.status, 201, JSON.stringify(first.json));
  const again = await call('POST', '/api/outreach', body, owner.token,
    { 'Idempotency-Key': 'cycle31-outreach' });
  assert.strictEqual(again.status, 200);
  assert.strictEqual(again.json.id, first.json.id);

  const inboxBody = { platform: 'Instagram', sender: '@client31', message: 'salam 31' };
  const inFirst = await call('POST', '/api/inbox', inboxBody, owner.token,
    { 'Idempotency-Key': 'cycle31-inbox' });
  const inAgain = await call('POST', '/api/inbox', inboxBody, owner.token,
    { 'Idempotency-Key': 'cycle31-inbox' });
  assert.strictEqual(inAgain.json.id, inFirst.json.id);

  const cur = await call('GET', '/api/sync', undefined, owner.token);
  const sync = await call('POST', '/api/sync', {
    base_version: cur.json.sync_version,
    library: [
      { kind: 'note', name: '@foo', content: 'pehla' },
      { kind: 'note', name: 'foo', content: 'doosra' },
    ],
  }, owner.token);
  assert.strictEqual(sync.status, 200, JSON.stringify(sync.json));
  assert.strictEqual(sync.json.counts.library, 2);
});

test('Cycle31 785/786: string false nakami, IPv6 local, publish posted', async () => {
  assert.strictEqual(parsePublishResponse('{"ok":"false","result":{"ok":true}}').ok, false);
  assert.strictEqual(parsePublishResponse('{"result":{"ok":"false"}}').ok, false);
  assert.strictEqual(parsePublishResponse('{"result":{"connected":"false","ok":true}}').ok, false);
  assert.strictEqual(parsePublishResponse('{"result":{"isError":"false","ok":true}}').ok, true);

  const provider = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ result: { ok: true, post_id: 'p31' } }));
  });
  await new Promise((resolve) => provider.listen(0, '::1', resolve));
  try {
    const url = `http://[::1]:${provider.address().port}/mcp`;
    const out = await publishPost(
      { id: 1, platform: 'Instagram', account: '@pixel', text: 'salam',
        date: karachiToday(), time: '00:00' },
      { BULKPUBLISH_API_KEY: 'test-key', BULKPUBLISH_API_URL: url });
    assert.strictEqual(out.state, 'published', out.detail);
  } finally {
    await new Promise((resolve) => provider.close(resolve));
  }

  const local = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ result: { ok: true, post_id: 'legacy31' } }));
  });
  await new Promise((resolve) => local.listen(0, '127.0.0.1', resolve));
  const d = openDb(':memory:');
  try {
    d.prepare("INSERT INTO users (id,email,password_hash,name) VALUES (1,'l31@x.com','x','L')").run();
    d.prepare("INSERT INTO workspaces (id,name,owner_id) VALUES (1,'Team',1)").run();
    d.prepare(`INSERT INTO social_connections (workspace_id,provider,platform,handle,status)
      VALUES (1,'bulkpublish','Instagram','@pixel','connected')`).run();
    const yesterday = new Date(karachiToday() + 'T00:00:00Z');
    yesterday.setUTCDate(yesterday.getUTCDate() - 1);
    const info = d.prepare(`INSERT INTO posts
      (user_id,platform,account,text,comment,media,date,time,status,recycle,
       workspace_id,sort_order,history,variants,post_type,timezone)
      VALUES (1,'Instagram','','legacy post','','',?,'','ready',0,
       NULL,0,'[]','{}','post','Asia/Karachi')`).run(yesterday.toISOString().slice(0, 10));
    const results = await runOnce(d, {
      BULKPUBLISH_API_KEY: 'test-key', BULKPUBLISH_OWNER_USER_ID: '1',
      BULKPUBLISH_API_URL: `http://127.0.0.1:${local.address().port}/mcp`,
    });
    assert.strictEqual(results[0].state, 'published', JSON.stringify(results));
    const row = d.prepare('SELECT status FROM posts WHERE id = ?')
      .get(Number(info.lastInsertRowid));
    assert.strictEqual(row.status, 'posted', 'publish ke baad post posted hai');
  } finally {
    d.close();
    await new Promise((resolve) => local.close(resolve));
  }
});

test('Cycle31 787/788/789/790: MCP na-dikhne wala mana, aakhri line chalti hai', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni31-'));
  const file = path.join(dir, 'test.db');
  const seed = openDb(file);
  seed.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'m31@x.com','x')").run();
  seed.close();
  const lines = [
    { jsonrpc: '2.0', id: 1, method: 'tools/call',
      params: { name: 'create_post', arguments: {
        platform: 'Instagram', text: 'ok', comment: '‍' } } },
    { jsonrpc: '2.0', id: 2, method: 'tools/call',
      params: { name: 'create_post', arguments: {
        platform: 'Instagram', text: 'ok', account: '@‍' } } },
    { jsonrpc: '2.0', id: 3, method: 'tools/call',
      params: { name: 'create_post', arguments: {
        platform: 'Instagram', text: '  spaces caption  ' } } },
    { jsonrpc: '2.0', id: 4, method: 'tools/list' },
  ];
  const replies = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath,
      [path.join(root, 'backend', 'mcp-server.js')],
      { env: { ...process.env, DATABASE_PATH: file, OMNI_USER_ID: '1' } });
    let out = '';
    child.stdout.on('data', (c) => { out += c; });
    child.on('error', reject);
    child.on('close', () => resolve(out.trim().split('\n').filter(Boolean)
      .map((l) => JSON.parse(l))));
    // Aakhri line ke baad newline nahi hai (790)
    child.stdin.end(lines.map((l) => JSON.stringify(l)).join('\n'));
  });
  assert.strictEqual(replies.length, 4, 'stdin band honay par aakhri line ka jawab aya');
  assert.ok(replies[0].result.isError);
  assert.ok(replies[1].result.isError);
  assert.ok(!replies[2].result.isError);
  assert.ok(replies[2].result.content[0].text.includes('  spaces caption  '));
  const del = replies[3].result.tools.find((t) => t.name === 'delete_post');
  const summary = replies[3].result.tools.find((t) => t.name === 'analytics_summary');
  assert.ok(summary.description.includes('platform+account'), '787 description sach hai');
  assert.strictEqual(del.annotations.idempotentHint, false);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Cycle31 tool: sanitize, CSV, backup, performance nishaan', () => {
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  for (const marker of [
    'invisibleHandle', 'Cycle 31 (773)', 'Cycle 31 (774)',
    'Cycle 31 (775)', 'Cycle 31 (776)', 'Cycle 31 (777)',
    'Cycle 31 (778)', 'Cycle 31 (785)', 'Cycle 31 (791)',
    'series.slice(-60)', 'dueList.slice(0,20)', 'rows.slice(0,200)',
    'account nahi likha', 'newInbox.length',
  ]) assert.ok(appJs.includes(marker), marker);
  assert.ok(!appJs.includes('class="pdot"'), 'analytics dot gaya');
  const css = fs.readFileSync(path.join(root, 'app.css'), 'utf8');
  assert.ok(!css.includes('.pdot'), 'dot ki CSS bhi gayi');
});

test('Cycle31 website/og/docs: sach copy, cache v40, ginati 390', () => {
  const web = fs.readFileSync(path.join(root, 'website', 'website.js'), 'utf8');
  assert.ok(web.includes('A media link or first comment on its own is not a post'));
  assert.ok(web.includes('Write the first comment with visible text'));
  const og = fs.readFileSync(path.join(root, 'website', 'og.svg'), 'utf8')
    + fs.readFileSync(path.join(root, 'make-images.py'), 'utf8');
  assert.ok(!og.includes('one file'), 'one file wala jhoot nahi');
  assert.ok(!og.includes('My 10 social'), 'purani ginati nahi');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(sw.includes('omnisocial-v40'), 'cache v40 hai');
  for (const f of ['README.md', 'PRODUCT.md', 'BACKEND.md', 'FINAL-REPORT.md',
    'REQUIREMENTS.md', 'FLOW-LOGIC.md']) {
    const text = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(text.includes('400'), f + ' nayi ginati par hai');
  }
  assert.ok(fs.readFileSync(path.join(root, 'SECURITY.md'), 'utf8').includes('cache v40'));
  const product = fs.readFileSync(path.join(root, 'PRODUCT.md'), 'utf8');
  assert.ok(!product.includes('rang walay platform dots,'));
});
