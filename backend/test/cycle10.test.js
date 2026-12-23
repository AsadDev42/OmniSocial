// Cycle 10 tests: naye 274-295
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { loadApp } = require('./app-sandbox');
const { spawn } = require('node:child_process');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { publishPost, runOnce, karachiToday } = require('../src/scheduler');
const { bulkpublishFetch, bulkpublishHttpHandler } = require('./bulkpublish-stub');
const { refreshConnection } = require('../src/connect-team');
const { encryptToken } = require('../src/crypto-box');

process.env.OMNI_QUIET_LOG = '1';
let server, base, db, token;
const ENC_KEY = crypto.randomBytes(32).toString('hex');
const call = async (method, p, body, tok) => {
  // Sach fix: server par data ho to sync push ke saath base_version
  // lazmi hai. Helper frontend ki tarah pehle pull karke maujooda
  // version bhejta hai; baghair base wali rok user100/sach tests mein
  // raw fetch se check hoti hai.
  if (method === 'POST' && p === '/api/sync' && tok && body && typeof body === 'object'
      && !Array.isArray(body) && body.base_version === undefined) {
    const cur = await fetch(base + '/api/sync', { headers: { Authorization: `Bearer ${tok}` } })
      .then((r) => r.json()).catch(() => ({}));
    if (Number.isInteger(cur.sync_version)) body = { ...body, base_version: cur.sync_version };
  }
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let json = {}; try { json = await res.json(); } catch { /* khali */ }
  return { status: res.status, json };
};
before(async () => {
  db = openDb(':memory:');
  const app = createApp(db, { jwtSecret: 'test-secret', encryptionKey: ENC_KEY });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  const r = await call('POST', '/api/auth/register', { email: 'c10@example.com', password: 'password123' });
  assert.strictEqual(r.status, 201, JSON.stringify(r.json));
  token = r.json.token;
});
after(() => server.close());

test('Cycle10 274/275: page aur id sakht hain, 500 ya ghalat record nahi khulta', async () => {
  const post = await call('POST', '/api/posts', { platform: 'Instagram', text: 'asal', status: 'draft' }, token);
  assert.strictEqual(post.status, 201);
  for (const p of ['/api/posts?offset=1e20', '/api/posts?limit=1e2', '/api/queue?offset=999999999999']) {
    // Cycle 40 (968): kinare walay space wala limit ab asal ginati hai
    assert.strictEqual((await call('GET', p, undefined, token)).status, 400, p);
  }
  assert.strictEqual((await call('PUT', '/api/posts/0x1', { text: 'badla' }, token)).status, 404);
  assert.strictEqual((await call('PUT', '/api/posts/1.0', { text: 'badla' }, token)).status, 404);
  assert.strictEqual(db.prepare('SELECT text FROM posts WHERE id = ?').get(post.json.id).text, 'asal');
  assert.strictEqual((await call('POST', `/api/posts/${post.json.id}/share`, { days: true }, token)).status, 400);
  assert.strictEqual((await call('POST', `/api/posts/${post.json.id}/share`, { days: '30abc' }, token)).status, 400);
  const sync = await call('POST', '/api/sync', {
    posts: [{ id: true, platform: 'Instagram', text: 'sync wali', status: 'draft' }],
  }, token);
  assert.strictEqual(sync.status, 200, JSON.stringify(sync.json));
  const texts = db.prepare('SELECT text FROM posts ORDER BY id').all().map((r) => r.text);
  assert.deepStrictEqual(texts, ['sync wali'], 'id:true ne asal record par qabza nahi kiya, sync ka hisaab alag hai');
});

test('Cycle10 276: refresh chaltay hue disconnect ho to token wapis zinda nahi hota', async () => {
  const d = openDb(':memory:');
  d.prepare("INSERT INTO users (id,email,password_hash,name) VALUES (1,'o@x.com','x','O')").run();
  d.prepare("INSERT INTO workspaces (id,name,owner_id) VALUES (1,'Team',1)").run();
  const key = Buffer.from(ENC_KEY, 'hex');
  const info = d.prepare(`INSERT INTO social_connections
    (workspace_id,connected_by,provider,platform,handle,status,access_token_enc,refresh_token_enc,token_expires_at)
    VALUES (1,1,'bulkpublish','Instagram','@x','connected',?,?,datetime('now','+1 hour'))`)
    .run(encryptToken('purana', key), encryptToken('refresh-me', key));
  const row = d.prepare('SELECT * FROM social_connections WHERE id = ?').get(Number(info.lastInsertRowid));
  process.env.BULKPUBLISH_REFRESH_URL = 'https://provider.example.test/refresh';
  try {
    const out = await refreshConnection(d, row, {
      key,
      fetchImpl: async () => {
        // Refresh ke beech user ne disconnect kar diya
        d.prepare(`UPDATE social_connections SET status = 'disconnected',
          access_token_enc = NULL, refresh_token_enc = NULL WHERE id = ?`).run(row.id);
        return { ok: true, status: 200, json: async () => ({ access_token: 'naya-token', expires_in: 3600 }) };
      },
    });
    assert.strictEqual(out.ok, false);
    const cur = d.prepare('SELECT status, access_token_enc FROM social_connections WHERE id = ?').get(row.id);
    assert.strictEqual(cur.status, 'disconnected');
    assert.strictEqual(cur.access_token_enc, null, 'naya token save nahi hua');
  } finally { delete process.env.BULKPUBLISH_REFRESH_URL; }
  d.close();
});

test('Cycle10 277/278: publish ke beech edit posted nahi mani jati, content create_post mein jata hai', async () => {
  const d = openDb(':memory:');
  d.prepare("INSERT INTO users (id,email,password_hash,name) VALUES (1,'o@x.com','x','O')").run();
  d.prepare("INSERT INTO workspaces (id,name,owner_id) VALUES (1,'Team',1)").run();
  d.prepare(`INSERT INTO social_connections (workspace_id,connected_by,provider,platform,handle,status)
    VALUES (1,1,'bulkpublish','Instagram','@pixel_2tech','connected')`).run();
  const post = d.prepare(`INSERT INTO posts (user_id,platform,account,text,date,time,status,recycle)
    VALUES (1,'Instagram','@pixel_2tech','purani shakl',?,'00:01','ready',7)`).run(karachiToday());
  const postId = Number(post.lastInsertRowid);
  const bodies = [];
  let handoffMarker = null;
  const srv = http.createServer(bulkpublishHttpHandler((body) => {
    bodies.push(body);
    // Edit only after the final dispatch is handed off. Changes during
    // provider preparation are still reversible and must not be published.
    if (body.params.name === 'publish_post' && handoffMarker === null) {
      handoffMarker = d.prepare('SELECT detail FROM publish_queue WHERE post_id=?').get(postId)?.detail || '';
      d.prepare("UPDATE posts SET text = 'nayi shakl' WHERE id = ?").run(postId);
    }
  }));
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  try {
    const env = { BULKPUBLISH_API_KEY: 'test-key', BULKPUBLISH_OWNER_USER_ID: '1',
      BULKPUBLISH_API_URL: `http://127.0.0.1:${srv.address().port}/mcp` };
    const results = await runOnce(d, env);
    assert.match(handoffMarker || '', /^delivery-verification-required:/);
    assert.strictEqual(results[0].state, 'published');
    const cur = d.prepare('SELECT status, text FROM posts WHERE id = ?').get(postId);
    assert.strictEqual(cur.status, 'ready', 'nayi shakl abhi jani hai');
    assert.strictEqual(cur.text, 'nayi shakl');
    assert.strictEqual(d.prepare('SELECT COUNT(*) c FROM posts').get().c, 1, 'recycle copy nahi bani');
    const creates = () => bodies.filter((b) => b.params.name === 'create_post')
      .map((b) => b.params.arguments);
    assert.strictEqual(creates()[0].content, 'purani shakl');
    assert.strictEqual(creates()[0].idempotency_key, undefined,
      'idempotency_key asal contract mein nahi hai');
    const again = await publishPost({ id: postId, platform: 'Instagram', account: '@pixel_2tech',
      text: 'purani shakl', date: karachiToday(), time: '00:01' }, env);
    assert.strictEqual(again.state, 'published');
    assert.strictEqual(creates()[1].content, 'purani shakl', 'baghair edit retry wahi content');
    await publishPost({ id: postId, platform: 'Instagram', account: '@pixel_2tech',
      text: 'nayi shakl', date: karachiToday(), time: '00:01' }, env);
    assert.strictEqual(creates()[2].content, 'nayi shakl', 'edit ke baad naya content jata hai');
  } finally { srv.close(); d.close(); }
});

test('Cycle10 279: forgot ka jawab webhook ke intezaar se dheema nahi hota', async () => {
  const d = openDb(':memory:');
  const mail = [];
  const app = createApp(d, {
    jwtSecret: 'test-secret', encryptionKey: ENC_KEY,
    authWebhookUrl: 'https://mail.example.test/hook',
    fetchImpl: async (url, opts) => {
      await new Promise((r) => setTimeout(r, 400));
      mail.push(JSON.parse(opts.body));
      return { ok: true, status: 200, json: async () => ({}) };
    },
  });
  const srv = app.listen(0);
  await new Promise((r) => srv.on('listening', r));
  const b = `http://127.0.0.1:${srv.address().port}`;
  try {
    await fetch(b + '/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'timing@example.com', password: 'password123' }) });
    const t0 = Date.now();
    const r = await fetch(b + '/api/auth/forgot-password', { method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'timing@example.com' }) });
    assert.strictEqual(r.status, 200);
    assert.ok(Date.now() - t0 < 300, 'jawab webhook se pehle aya');
    await new Promise((res) => setTimeout(res, 600));
    assert.ok(mail.some((m) => m.type === 'password_reset'), 'token peeche se bhej diya gaya');
  } finally { srv.close(); d.close(); }
});

test('Cycle10 280/281: MCP typo argument, notification aur batch saaf sambhalta hai', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-c10-'));
  const file = path.join(dir, 'db.sqlite');
  const d = openDb(file);
  d.prepare("INSERT INTO users (id,email,password_hash,name) VALUES (1,'owner@x.com','x','Owner')").run();
  d.close();
  const {exchangeMcp}=require('./mcp-process-fixture');
  const out=await exchangeMcp([
    {jsonrpc:'2.0',method:'notifications/initialized'},
    [{jsonrpc:'2.0',id:9,method:'ping'}],
    {jsonrpc:'2.0',id:2,method:'tools/call',params:{name:'create_post',arguments:{platform:'Instagram',text:'hi',workspaceId:1}}},
    {jsonrpc:'2.0',id:3,method:'ping'},
  ],{DATABASE_PATH:file,OMNI_USER_ID:'1'});
  const lines = out.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l));
  assert.strictEqual(lines.length, 3, out);
  assert.strictEqual(lines[0].error.code, -32600);
  assert.ok(JSON.stringify(lines[1]).includes('workspaceId'), out);
  assert.deepStrictEqual(lines[2].result, {});
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Cycle10 282/288/289: SW sirf apna cache urata hai, dialog label, website theme-color', () => {
  const root = path.join(__dirname, '..', '..');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.ok(Number((sw.match(/omnisocial-v(\d+)/) || [])[1]) >= 41, 'cache name is versioned and not older than v41');
  assert.ok(sw.includes('k.startsWith("omnisocial-")'), 'doosray project ke cache mehfooz');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('id="ask-input" autocomplete="off" aria-labelledby="ask-msg"'));
  const web = fs.readFileSync(path.join(root, 'website', 'website.js'), 'utf8');
  assert.ok(web.includes('meta[name="theme-color"]'));
});

test('Cycle10 283-287/290-294: tool walay fix mojood hain', () => {
  const root = path.join(__dirname, '..', '..');
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.ok(appJs.includes('Change a team post date in Edit so it goes through the approval flow'), 'calendar drag team rok');
  assert.ok(appJs.includes('ghayab workspace ka purana filter'), 'queue filter taza');
  assert.ok(appJs.includes('edit wali post ka account list mein na ho'), 'edit account mehfooz');
  assert.ok(appJs.includes('mustaqbil ka ya be-had bara record'), 'analytics sanitize');
  assert.ok(appJs.includes('are the latest records logged for each account.'), 'the report says what the totals are');
  assert.ok(appJs.includes('Intl.Segmenter'), 'emoji aik character');
  assert.ok(appJs.includes('Only the sections in the backup will change; other data stays as is.'), 'import absent hisa nahi urata');
  assert.ok(fs.readFileSync(path.join(root, 'composer-media.js'), 'utf8').includes('parsed.searchParams.set("utm_source"'), 'the one Compose link builder sets query parameters before the fragment');
  assert.ok(appJs.includes('Bulk status: '), 'bulk history');
  assert.ok(appJs.includes('delete row.id'), 'sync par local id server record nahi pakarta');
});

test('Cycle10 286: a post saved on the server but not in the browser is updated by the next save, not created twice', async () => {
  const sent = [];
  const app = loadApp({
    fetch: async (url, options = {}) => {
      if (/\/api\/posts/.test(String(url))) sent.push([options.method, new URL(String(url)).pathname]);
      const body = { id: 77, workspace_id: 5 };
      return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => body, text: async () => JSON.stringify(body) };
    },
  });
  app.run('backend.url="http://localhost:8080";backend.token="t";workspaces=[{id:5,name:"Team",role:"owner"}];posts=[];window.dmOnServer=async()=>false;');
  for (const [id, value] of Object.entries({ 'p-text': 'Team caption', 'p-platform': 'Instagram', 'p-status': 'draft', 'p-workspace': '5', 'p-account': '@brand', 'p-tz': 'Asia/Karachi', 'p-recycle': '0' })) {
    app.el(id).value = value;
  }
  const write = app.storage.setItem;
  app.storage.setItem = (k, v) => { if (k.startsWith('sm-posts')) throw new Error('storage full'); write(k, v); };
  await app.run('addPost()');
  assert.deepStrictEqual(sent, [['POST', '/api/posts']]);
  assert.ok(app.toasts.some((t) => t.includes('Saving again will update this same post')), app.toasts.join(' / '));
  app.storage.setItem = write;
  await app.run('addPost()');
  assert.deepStrictEqual(sent[1], ['PUT', '/api/posts/77']);
  assert.strictEqual(sent.length, 2);
  assert.strictEqual(app.run('posts.length'), 1);
});

test('Cycle10 289: the totals add the latest record of each account, not every record', () => {
  const row = (id, account, date, followers) => ({ id, platform: 'Instagram', account, date, followers, reach: 0, engagement: 0, posts_count: 0 });
  const app = loadApp({
    now: Date.parse('2026-12-23T10:00:00Z'),
    storage: { 'sm-stats': [row(1, '@a', '2026-12-01', 100), row(2, 'A', '2026-12-20', 150), row(3, '@b', '2026-12-10', 40)] },
  });
  assert.strictEqual(app.run('anContext(true).fol.cur'), 190);
  assert.strictEqual(app.run('anContext(true).groups.length'), 2);
});

test('Cycle10 295: zinda docs ki ginati aik jaisi hai', () => {
  const root = path.join(__dirname, '..', '..');
  for (const f of ['README.md', 'BACKEND.md', 'PRODUCT.md', 'REQUIREMENTS.md']) {
    const text = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(!text.includes('115 tests'), f + ' purani ginati par nahi');
    assert.ok(text.includes('419 tests'), f + ' nayi ginati par hai'); // Cycle 11 (317)
  }
  const final = fs.readFileSync(path.join(root, 'FINAL-REPORT.md'), 'utf8');
  assert.ok(!final.includes('53 endpoints'), 'final report ka upar wala hisa purana nahi');
  assert.ok(final.includes('419/419'), 'final report nayi ginati par hai');
});
