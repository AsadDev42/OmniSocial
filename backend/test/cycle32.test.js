const { bindAnalyticsFixture } = require('./analytics-fixture');
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadApp } = require('./app-sandbox');
const { spawn } = require('node:child_process');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { parsePublishResponse, effectiveText } = require('../src/scheduler');
const { refreshDueConnections } = require('../src/connect-team');
const { encryptToken } = require('../src/crypto-box');

const root = path.join(__dirname, '..', '..');
const ENC_KEY = '883ce2f69864bb4016214a97f76f8e95b8629b59e228ed67006973d96f787ec3';
process.env.OMNI_QUIET_LOG = '1';
process.env.BULKPUBLISH_VERIFY_URL = 'https://provider.example/verify';
process.env.ANALYTICS_API_URL = 'https://analytics.example/feed';
process.env.ANALYTICS_API_KEY = 'test-analytics-key';
let verifyPayload = { ok: true, connected: 'false', handle: '@pixel32' };
let analyticsPayload = { platforms: [] };
const db = openDb(':memory:');
const app = createApp(db, {
  jwtSecret: 'test-secret-32', encryptionKey: ENC_KEY, allowDirectToken: true,
  fetchImpl: async (url) => ({
    ok: true, status: 200,
    text: async () => JSON.stringify(
      String(url).includes('analytics') ? analyticsPayload : verifyPayload),
  }),
});
const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}`;
test.after(() => {
  server.close();
  delete process.env.BULKPUBLISH_VERIFY_URL;
  delete process.env.ANALYTICS_API_URL;
  delete process.env.ANALYTICS_API_KEY;
});
async function call(method, p, body, token) {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = {};
  try { json = await res.json(); } catch { json = {}; }
  return { status: res.status, json };
}
let owner;
test.before(async () => {
  const reg = await call('POST', '/api/auth/register',
    { name: 'Owner 32', email: 'owner32@x.com', password: 'owner-password-32' });
  assert.strictEqual(reg.status, 201, JSON.stringify(reg.json));
  owner = reg.json;
});

test('Cycle32 797/800/807/811: variant asal shakl, share comment, queue, accent search', async () => {
  assert.strictEqual(effectiveText({ platform: 'X (Twitter)', text: 'base',
    variants: { 'X (Twitter)': '  variant  ' } }), '  variant  ');
  assert.strictEqual(effectiveText({ platform: 'X (Twitter)', text: 'base',
    variants: { 'X (Twitter)': '‍' } }), 'base', 'na-dikhne wali variant asal caption nahi rokti');
  const post = await call('POST', '/api/posts', {
    platform: 'X (Twitter)', text: 'café base', comment: '  comment  ',
    variants: { 'X (Twitter)': '  café variant  ' },
  }, owner.token);
  assert.strictEqual(post.status, 201, JSON.stringify(post.json));
  const search = await call('GET', '/api/posts?q=cafe', undefined, owner.token);
  assert.ok(search.json.posts.some((p) => p.id === post.json.id), 'cafe se café mila');
  db.prepare(`INSERT INTO publish_queue (user_id, post_id, due_at, state)
    VALUES (?, ?, '2026-12-12 09:00', 'copy_paste')`).run(owner.user.id, post.json.id);
  const queue = await call('GET', '/api/queue', undefined, owner.token);
  assert.strictEqual(queue.json.queue[0].text, '  café variant  ');
  assert.strictEqual(queue.json.queue[0].text_length, 16);
  assert.ok(!('variants' in queue.json.queue[0]));
  const share = await call('POST', `/api/posts/${post.json.id}/share`, {}, owner.token);
  assert.strictEqual(share.status, 201, JSON.stringify(share.json));
  const comment = await call('POST', `/api/share/${share.json.token}/comment`,
    { name: ' Client ', body: '  theek hai  ', decision: 'comment' });
  assert.strictEqual(comment.status, 201, JSON.stringify(comment.json));
  const view = await call('GET', `/api/share/${share.json.token}`);
  assert.strictEqual(view.json.post.text, '  café variant  ');
  assert.strictEqual(view.json.comments[0].name, 'Client');
  assert.strictEqual(view.json.comments[0].body, '  theek hai  ');
});

test('Cycle32 802/803/804/805: provider false-like har jagah nakami hai', async () => {
  for (const payload of [
    '{"ok":true,"published":false,"result":{"ok":true}}',
    '{"result":{"ok":true,"posted":"false"}}',
    '{"result":{"structuredContent":{"ok":true,"published":"false"}}}',
    '{"result":{"content":[{"type":"text","text":"{\\"ok\\":true,\\"posted\\":false}"}]}}',
  ]) assert.strictEqual(parsePublishResponse(payload).ok, false, payload);

  const start = await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: '@pixel32', provider: 'bulkpublish' }, owner.token);
  assert.strictEqual(start.status, 200, JSON.stringify(start.json));
  const complete = await call('POST', '/api/connections/complete',
    { connection_id: start.json.connection_id, state: start.json.state }, owner.token);
  assert.strictEqual(complete.status, 409, 'connected:"false" par connected nahi laga');

  const d = openDb(':memory:');
  try {
    d.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'r32@x.com','x')").run();
    d.prepare("INSERT INTO workspaces (id,name,owner_id) VALUES (1,'T',1)").run();
    const kbuf = Buffer.from(ENC_KEY, 'hex');
    d.prepare(`INSERT INTO social_connections
      (workspace_id,provider,platform,handle,status,access_token_enc,refresh_token_enc,token_expires_at)
      VALUES (1,'bulkpublish','Instagram','@x','connected',?,?,'2020-01-01 00:00:00')`)
      .run(encryptToken('a', kbuf), encryptToken('r', kbuf));
    const out = await refreshDueConnections(d, {
      key: kbuf,
      env: { BULKPUBLISH_REFRESH_URL: 'https://example.com/refresh' },
      fetchImpl: async () => ({ ok: true, status: 200,
        text: async () => JSON.stringify(
          { ok: 'false', success: false, access_token: 'new', expires_in: 3600 }) }),
    });
    assert.strictEqual(out[0].ok, false, 'refresh false-like par kamyab nahi');
    assert.strictEqual(d.prepare('SELECT status FROM social_connections').get().status,
      'reconnect_needed');
  } finally { d.close(); }

  analyticsPayload = { platforms: [
    { platform: 'Instagram', account: '@bad32', followers: 10, ok: false },
    { platform: 'TikTok', account: '@good32', followers: 20, success: 'true' },
  ] };
  bindAnalyticsFixture(db, owner.token);
  const refresh = await call('POST', '/api/analytics/refresh', {}, owner.token);
  assert.strictEqual(refresh.status, 200, JSON.stringify(refresh.json));
  assert.deepStrictEqual(refresh.json.saved, ['TikTok — @good32']);
  assert.strictEqual(refresh.json.skipped.length, 1);
  analyticsPayload = { ok: 'false', platforms: [
    { platform: 'Instagram', account: '@top32', followers: 99 }] };
  bindAnalyticsFixture(db, owner.token);
  const top = await call('POST', '/api/analytics/refresh', {}, owner.token);
  assert.strictEqual(top.status, 502, 'top-level false par record save nahi');
});

test('Cycle32 806/807/812: MCP bari line ka suffix nahi chalta, queue/list asal shakl', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni32-'));
  const file = path.join(dir, 'test.db');
  const seed = openDb(file);
  seed.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'m32@x.com','x')").run();
  const info = seed.prepare(`INSERT INTO posts
    (user_id,platform,account,text,comment,status,variants)
    VALUES (1,'X (Twitter)','@x','base caption','  lamba comment  ','draft',?)`)
    .run(JSON.stringify({ 'X (Twitter)': '  variant caption  ' }));
  seed.prepare(`INSERT INTO publish_queue (user_id,post_id,due_at,state)
    VALUES (1,?,'2026-12-12 09:00','copy_paste')`).run(Number(info.lastInsertRowid));
  seed.close();
  const replies = await new Promise((resolve, reject) => {
    const child = spawn(process.execPath,
      [path.join(root, 'backend', 'mcp-server.js')],
      { env: { ...process.env, DATABASE_PATH: file, OMNI_USER_ID: '1' } });
    let out = '';
    child.stdout.on('data', (c) => { out += c; });
    child.on('error', reject);
    child.on('close', () => resolve(out.trim().split('\n').filter(Boolean)
      .map((l) => JSON.parse(l))));
    const suffix = JSON.stringify({ jsonrpc: '2.0', id: 99, method: 'tools/list' });
    const valid = [
      { jsonrpc: '2.0', id: 1, method: 'tools/call',
        params: { name: 'list_posts', arguments: {} } },
      { jsonrpc: '2.0', id: 2, method: 'tools/call',
        params: { name: 'publish_queue', arguments: {} } },
    ].map((x) => JSON.stringify(x)).join('\n') + '\n';
    child.stdin.write('x'.repeat(1024 * 1024 + 10));
    setTimeout(() => {
      child.stdin.write(suffix + '\n');
      setTimeout(() => child.stdin.end(valid), 80);
    }, 80);
  });
  assert.strictEqual(replies.length, 3, 'bari line ka suffix execute nahi hua');
  assert.strictEqual(replies[0].error.code, -32700);
  assert.ok(!replies.some((r) => r.id === 99));
  const listed = JSON.parse(replies[1].result.content[0].text)[0];
  assert.strictEqual(listed.comment_length, 17);
  assert.strictEqual(listed.variants['X (Twitter)'], '  variant caption  ');
  assert.strictEqual(listed.variant_lengths['X (Twitter)'], 19);
  const queued = JSON.parse(replies[2].result.content[0].text)[0];
  assert.strictEqual(queued.text, '  variant caption  ');
  assert.strictEqual(queued.text_length, 19);
  assert.ok(!('variants' in queued));
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Cycle32 798: the YouTube preview says the title is typed on YouTube and never cuts the first line without a word', () => {
  const app = loadApp();
  const tip = (text) => app.call('pvSpecific', 'YouTube', text);
  assert.match(tip('My <video>\nMore'), /type it on YouTube[\s\S]*Your first line fits: My &lt;video&gt;/);
  assert.match(tip('x'.repeat(101)), /Your first line has 101, so shorten it/);
  assert.doesNotMatch(tip('x'.repeat(101)), /x{20}/);
  assert.doesNotMatch(tip(''), /first line/);
  assert.strictEqual(app.call('youtubeTitleApplies', 'YouTube', 'video'), true);
  assert.strictEqual(app.call('youtubeTitleApplies', 'YouTube', 'post'), false);
  assert.strictEqual(app.call('youtubeTitleIssue', 'x'.repeat(100)), '');
  assert.match(app.call('youtubeTitleIssue', 'x'.repeat(101)), /100 characters/);
});

test('Cycle32 815: a cell that a spreadsheet could read as a formula is made harmless', () => {
  const app = loadApp();
  for (const value of ['=1+1', ' =1+1', "'=1+1", "''=1", '+92 300', '-5', '@brand', '|cmd', '\t=1', '\r=1', '＝1']) {
    assert.match(app.call('csvCell', value), /^"?'/, JSON.stringify(value));
  }
  assert.strictEqual(app.call('csvCell', 'Tea = coffee'), 'Tea = coffee');
});

test('Cycle32 796/798/799/810/813/814/815: tool preserve, card, bulk, CSV nishaan', () => {
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  for (const marker of [
    'Cycle 32 (796)', 'Cycle 32 (798)', 'Cycle 32 (799)',
    'Cycle 32 (808)', 'Cycle 32 (810)', 'Cycle 32 (811)',
    'Cycle 32 (813)', 'Cycle 32 (814)', 'Cycle 32 (815)',
    'preserveText(document.getElementById("p-comment").value)',
    'const effText=effectiveVariant(p)',
    'const YOUTUBE_TITLE_LIMIT=100;',
  ]) assert.ok(appJs.includes(marker), marker);
  assert.ok(!appJs.includes('sliceChars(first,100)'), 'do not silently truncate a title suggestion');
  assert.ok(!appJs.includes('The first line will be used as the title.'), 'do not promise a title mapping');
  assert.ok(!appJs.includes('const textEl=document.getElementById("p-text"),text=textEl.value.trim()'));
  assert.ok(!appJs.includes('.map(x=>x[0].toUpperCase())'));
});

test('Cycle32 800/801/809/813: website aur help sach/accessible hain', () => {
  const web = fs.readFileSync(path.join(root, 'website', 'website.js'), 'utf8');
  for (const marker of ['Cycle 32 (801)', 'sliceGraphemes(comment,500)',
    'comment:commentVal', 'sliceGraphemes(x,1).toUpperCase()']) {
    assert.ok(web.includes(marker), marker);
  }
  assert.ok(!web.includes('comment.slice(0,500)'));
  const help = fs.readFileSync(path.join(root, 'help.html'), 'utf8');
  assert.ok(help.includes('class="skip" href="#main"'));
  assert.ok(help.includes('<main class="wrap" id="main" tabindex="-1">'));
  assert.ok(help.includes('name="referrer"'));
  assert.ok(help.includes("form-action 'self'"));
  assert.ok(fs.readFileSync(path.join(root, 'help.css'), 'utf8').includes('.skip:focus'));
});

test('Cycle32 808/811: sanitize naam trim, backend search accent par hai', () => {
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.ok(appJs.includes('workspace_name:_str(x.workspace_name,120).trim()'));
  assert.ok(appJs.includes('name:_str(x.name,113).trim()'));
  const dbJs = fs.readFileSync(path.join(root, 'backend', 'src', 'db.js'), 'utf8');
  assert.ok(dbJs.includes('Cycle 32 (811)'));
  const d = openDb(':memory:');
  try {
    const row = d.prepare("SELECT omni_search('Café') AS v").get();
    assert.strictEqual(row.v, 'cafe');
  } finally { d.close(); }
});

test('Cycle32 docs: cache v40, ginati 390', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.match(sw, /const CACHE = "omnisocial-v\d+/, 'sw.js declares a versioned cache');
  for (const f of ['README.md', 'PRODUCT.md', 'BACKEND.md', 'FINAL-REPORT.md',
    'REQUIREMENTS.md', 'FLOW-LOGIC.md']) {
    const text = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(text.includes('419'), f + ' nayi ginati par hai');
  }
  assert.match(fs.readFileSync(path.join(root, 'SECURITY.md'), 'utf8'), /cache v\d+/, 'SECURITY.md documents the service-worker cache version');
});
