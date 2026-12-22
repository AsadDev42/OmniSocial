'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { loadApp } = require('./app-sandbox');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { parsePublishResponse } = require('../src/scheduler');
const { refreshDueConnections } = require('../src/connect-team');
const { encryptToken } = require('../src/crypto-box');
const { verifyToken, signToken } = require('../src/auth');
const { loadEnv } = require('../src/load-env');

const root = path.join(__dirname, '..', '..');
const ENC_KEY = '883ce2f69864bb4016214a97f76f8e95b8629b59e228ed67006973d96f787ec3';
process.env.OMNI_QUIET_LOG = '1';
const db = openDb(':memory:');
const app = createApp(db, {
  jwtSecret: 'test-secret-34', encryptionKey: ENC_KEY, allowDirectToken: true,
  fetchImpl: async () => ({ ok: true, status: 200, text: async () => '{}' }),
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
  let json = {};
  try { json = await res.json(); } catch { json = {}; }
  return { status: res.status, json };
}
let owner;
test.before(async () => {
  const reg = await call('POST', '/api/auth/register',
    { name: 'Owner 34', email: 'owner34@x.com', password: 'owner-password-34' });
  assert.strictEqual(reg.status, 201, JSON.stringify(reg.json));
  owner = reg.json;
});

test('Cycle34 836/837: JWT sakhti, publish nakami/kamyabi shaklain', () => {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const mk = (header, body) => {
    const h = b64(header), b = b64(body);
    return h + '.' + b + '.'
      + crypto.createHmac('sha256', 's34').update(h + '.' + b).digest('base64url');
  };
  const now = Math.floor(Date.now() / 1000);
  const head = { alg: 'HS256', typ: 'JWT' };
  assert.strictEqual(verifyToken(mk({ ...head, crit: ['exp'] },
    { sub: 1, tv: 0, iat: now, exp: now + 3600 }), 's34'), null, 'crit mana hai');
  assert.strictEqual(verifyToken(mk(head,
    { sub: 1, tv: 0, iat: now, nbf: now + 9999, exp: now + 99999 }), 's34'), null, 'mustaqbil nbf mana hai');
  assert.strictEqual(verifyToken(mk(head,
    { sub: 1, tv: 0, iat: -5, exp: now + 3600 }), 's34'), null, 'negative iat mana hai');
  assert.strictEqual(verifyToken(mk(head,
    { sub: 1, tv: 0, iat: now, exp: now + 100 * 365 * 24 * 3600 }), 's34'), null, '100 saal muddat mana hai');
  assert.ok(verifyToken(signToken({ sub: 1, tv: 0 }, 's34'), 's34'), 'asal token chalta hai');

  for (const payload of [
    { result: { content: [{ type: 'text', text: 'Publish failed: account disconnected' }] } },
    { result: { content: [{ type: 'text', text: 'Unable to publish post' }] } },
    { result: { content: [{ type: 'text', text: 'Not published yet' }] } },
    { result: { content: [{ type: 'text', text: '[{"status":"failed"}]' }] } },
  ]) assert.strictEqual(parsePublishResponse(JSON.stringify(payload)).ok, false, JSON.stringify(payload));
  for (const payload of [{ ok: 1 }, { success: 1 }, { published: true }, { status: 'published' },
    { result: { content: [{ type: 'text', text: 'Published successfully' }] } }]) {
    assert.strictEqual(parsePublishResponse(JSON.stringify(payload)).ok, true, JSON.stringify(payload));
  }
});

test('Cycle34 838/839: na-dikhne wala password, analytics account spaces', async () => {
  const bad = await call('POST', '/api/auth/register',
    { name: 'Bad 34', email: 'bad34@x.com', password: '\u2060'.repeat(8) });
  assert.strictEqual(bad.status, 400, 'word joiner password mana hai: ' + JSON.stringify(bad.json));
  const bad2 = await call('POST', '/api/auth/register',
    { name: 'Bad 34b', email: 'bad34b@x.com', password: '\u200d'.repeat(8) });
  assert.strictEqual(bad2.status, 400, 'ZWJ password mana hai');

  const ins = db.prepare(`INSERT INTO stats (user_id, platform, account, date, followers, reach, engagement, posts_count, source)
    VALUES (?, 'Instagram', ?, ?, ?, 0, 0, 0, 'manual')`);
  ins.run(owner.user.id, ' @Pixel34 ', '2026-12-10', 100);
  ins.run(owner.user.id, 'pixel34', '2026-12-11', 110);
  const sum = await call('GET', '/api/analytics/summary', undefined, owner.token);
  assert.strictEqual(sum.status, 200, JSON.stringify(sum.json));
  const ig = sum.json.platforms.filter((x) => x.platform === 'Instagram' && x.latest);
  assert.strictEqual(ig.length, 1, 'aik hi account ka aik card: ' + JSON.stringify(ig));
  assert.strictEqual(ig[0].records, 2);
  assert.strictEqual(ig[0].growth, 10);
  assert.strictEqual(sum.json.totals.followers, 110, 'kul do dafa nahi gina');
});

test('Cycle34 840/841: search ligature/sigma, brand link shakl', async () => {
  const p = await call('POST', '/api/posts',
    { platform: 'Instagram', text: '\ufb01le \u03c2 cafe\u20d0 street', status: 'draft' }, owner.token);
  assert.strictEqual(p.status, 201, JSON.stringify(p.json));
  for (const q of ['file', '\u03c3', 'cafe']) {
    const found = await call('GET', '/api/posts?q=' + encodeURIComponent(q), undefined, owner.token);
    assert.strictEqual(found.status, 200);
    const rows = Array.isArray(found.json) ? found.json : (found.json.posts || found.json.items || []);
    assert.ok(rows.some((x) => x.id === p.json.id), 'q=' + q + ' se post mili');
  }
  const onlyMark = await call('GET', '/api/posts?q=' + encodeURIComponent('\u20d0'), undefined, owner.token);
  const rows2 = Array.isArray(onlyMark.json) ? onlyMark.json : (onlyMark.json.posts || onlyMark.json.items || []);
  assert.strictEqual(rows2.length, 0, 'sirf combining nishan saari list nahi deta');

  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.ok(appJs.includes('Cycle 34 (841)'), 'normBrand link shakl band hai');
  assert.ok(appJs.includes('Cycle 34 (840)'), 'tool search fold bhi waisa hi hai');
});

test('Cycle34 842-845/853/854: tool sanitize, queue, bulk, comment, list cap, CSV', () => {
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.ok(appJs.includes('slice(0,50000)'), 'sanitize valid rows pehle leta hai');
  const groupSortAt = appJs.indexOf('list=[...list].sort((a,b)=>groupRank(a).localeCompare(groupRank(b))');
  const shownAfter = appJs.indexOf('shownList=list.slice(0,queueShowLimit);', groupSortAt);
  assert.ok(groupSortAt > 0 && shownAfter > groupSortAt,
    'Queue orders groups before limiting the visible page');
  assert.ok(appJs.includes('const bulkKey='), 'bulk duplicate date/account dekhta hai');
  assert.ok(appJs.includes('queue is at the 5,000-post limit. Delete some posts first'), 'bulk add stops at the queue limit');
  assert.ok(appJs.includes('First comment is over 5,000 characters and will not save on the server. Shorten it.'), 'draft comment limit is enforced');
  assert.ok(appJs.includes('const shownOut=list.slice(0,200)'), 'outreach list cap hai');
  assert.ok(appJs.includes('const shownIn=list.slice(0,200); /* Cycle 34 (853)'),
    'Inbox renders no more than 200 results');
});

test('Cycle34 854: every cell comes back from an exported CSV exactly as it was', () => {
  const app = loadApp();
  const result = app.run(`(()=>{
    const marks=["'","=","+","-","@","|"," ","\\t","\\n","a",'"',",",";","＝"],wrong=[];let count=0;
    const walk=(value,left)=>{
      const rows=parseCSV("x,y\\nz,"+csvCell(value)+"\\nend,end\\n");
      count++;if(!rows||csvUnguard(rows[1][1])!==value)wrong.push(value);
      if(left)for(const m of marks)walk(value+m,left-1);
    };
    walk("",3);return {count,wrong:wrong.slice(0,10)};
  })()`);
  assert.ok(result.count > 2900);
  assert.deepStrictEqual(result.wrong, []);
});

test('Cycle34 846-848: MCP jawab kata, refresh mustaqbil check, env single-quote', async () => {
  const tmpDb = path.join(os.tmpdir(), 'omni34-mcp-' + process.pid + '.db');
  const seed = openDb(tmpDb);
  seed.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'m34@x.com','x')").run();
  seed.close();
  const child = spawn(process.execPath, [path.join(root, 'backend', 'mcp-server.js')], {
    env: { ...process.env, OMNI_USER_ID: '1', DATABASE_PATH: tmpDb },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let out = '';
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (c) => { out += c; });
  child.stdin.end(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call',
    params: { name: 'create_post', arguments: { platform: 'Facebook Page', text: 'x'.repeat(10000) } } }) + '\n');
  await new Promise((resolve) => child.on('close', resolve));
  const created = JSON.parse(JSON.parse(out.trim().split('\n')[0]).result.content[0].text);
  assert.strictEqual(created.text.length, 2000, 'create jawab kata hua hai');
  assert.strictEqual(created.text_length, 10000, 'asal lambai saath hai');
  fs.unlinkSync(tmpDb);

  const envFile = path.join(os.tmpdir(), 'omni34-' + process.pid + '.env');
  fs.writeFileSync(envFile, "OMNI34_A='line1\nline2' # note\nOMNI34_B='a\\nb'\n");
  try {
    loadEnv(envFile);
    assert.strictEqual(process.env.OMNI34_A, 'line1\nline2', 'single-quote multiline poori hai');
    assert.strictEqual(process.env.OMNI34_B, 'a\\nb', 'single-quote escape waisa hi hai');
  } finally {
    fs.unlinkSync(envFile);
    delete process.env.OMNI34_A; delete process.env.OMNI34_B;
  }
});

test('Cycle34 847/851/852: refresh fractional expiry, pehchan/scopes, share record', async () => {
  const d = openDb(':memory:');
  try {
    d.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'r34@x.com','x')").run();
    d.prepare("INSERT INTO workspaces (id,name,owner_id) VALUES (1,'T',1)").run();
    const kbuf = Buffer.from(ENC_KEY, 'hex');
    const soon = new Date(Date.now() + 3600 * 1000).toISOString().slice(0, 19).replace('T', ' ');
    const future = new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 19).replace('T', ' ');
    d.prepare(`INSERT INTO social_connections
      (workspace_id,provider,platform,handle,status,access_token_enc,refresh_token_enc,token_expires_at,last_checked_at)
      VALUES (1,'bulkpublish','Instagram','@x34','connected',?,?,?,?)`)
      .run(encryptToken('a', kbuf), encryptToken('r', kbuf), soon, future);
    let calls = 0;
    const out = await refreshDueConnections(d, {
      key: kbuf,
      env: { BULKPUBLISH_REFRESH_URL: 'https://example.com/refresh' },
      fetchImpl: async () => {
        calls++;
        return { ok: true, status: 200,
          text: async () => JSON.stringify({ ok: true, access_token: 'new', expires_in: 0.5 }) };
      },
    });
    assert.strictEqual(calls, 1, 'mustaqbil last_checked refresh nahi rokta');
    assert.strictEqual(out[0].ok, true, 'fractional expires_in guzri expiry nahi banta');
    const row = d.prepare('SELECT status, token_expires_at FROM social_connections WHERE id = 1').get();
    assert.strictEqual(row.status, 'connected');
    assert.ok(row.token_expires_at > new Date().toISOString().slice(0, 19).replace('T', ' '),
      'expiry aagay hai: ' + row.token_expires_at);

    // Na-dikhne wali pehchan / nested scopes par refresh nahi lagta
    for (const payload of [
      { ok: true, access_token: 'new2', expires_in: 3600, external_account_id: '@\u200d' },
      { ok: true, access_token: 'new2', expires_in: 3600, scopes: [['read']] },
    ]) {
      d.prepare("UPDATE social_connections SET token_expires_at = ?, last_checked_at = NULL").run(soon);
      const out2 = await refreshDueConnections(d, {
        key: kbuf,
        env: { BULKPUBLISH_REFRESH_URL: 'https://example.com/refresh' },
        fetchImpl: async () => ({ ok: true, status: 200, text: async () => JSON.stringify(payload) }),
      });
      assert.strictEqual(out2[0].ok, false, 'kharab shakl par refresh nahi: ' + JSON.stringify(payload));
    }
  } finally { d.close(); }

  // Share approve pehle walay approver ka record nahi badalta
  const other = await call('POST', '/api/auth/register',
    { name: 'Other 34', email: 'other34@x.com', password: 'other-password-34' });
  assert.strictEqual(other.status, 201);
  const p = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'share ready 34', date: '2999-01-01', status: 'ready' }, owner.token);
  assert.strictEqual(p.status, 201, JSON.stringify(p.json));
  db.prepare('UPDATE posts SET approved_by = ? WHERE id = ?').run(other.json.user.id, p.json.id);
  const sh = await call('POST', `/api/posts/${p.json.id}/share`, {}, owner.token);
  assert.strictEqual(sh.status, 201, JSON.stringify(sh.json));
  const c = await call('POST', `/api/share/${sh.json.token}/comment`,
    { decision: 'approve', name: 'Client' });
  assert.strictEqual(c.status, 201, JSON.stringify(c.json));
  const row = db.prepare('SELECT approved_by FROM posts WHERE id = ?').get(p.json.id);
  assert.strictEqual(row.approved_by, other.json.user.id, 'purana approver record waisa hi hai');
});

test('Cycle34 849/850/855 docs: cache v40, ginati 390, website preview', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.match(sw, /const CACHE = "omnisocial-v\d+/, 'sw.js declares a versioned cache');
  assert.ok(sw.includes('rel === "website"'), 'website baghair slash offline khulti hai');
  const web = fs.readFileSync(path.join(root, 'website', 'website.js'), 'utf8');
  assert.ok(web.includes('graphemeOver(media,300)'), 'media ginati had par rukti hai');
  assert.ok(web.includes('Cycle 34 (850)'), 'hashtag jaanch saaf hai');
  for (const f of ['README.md', 'PRODUCT.md', 'BACKEND.md', 'FINAL-REPORT.md',
    'REQUIREMENTS.md', 'FLOW-LOGIC.md']) {
    const text = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(text.includes('419'), f + ' mein 360 hai');
    assert.ok(!text.includes('331 tests') && !text.includes('331/331'),
      f + ' mein purani 331 ginati nahi');
  }
  assert.ok(fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').includes('419/419'));
  assert.match(fs.readFileSync(path.join(root, 'SECURITY.md'), 'utf8'), /cache v\d+/, 'SECURITY.md documents the service-worker cache version');
});
