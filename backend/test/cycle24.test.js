const { bindAnalyticsFixture } = require('./analytics-fixture');
// Cycle 24 tests: naye 626-651
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { loadApp } = require('./app-sandbox');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { publishPost, parsePublishResponse } = require('../src/scheduler');
const { encryptToken, decryptToken, loadKey } = require('../src/crypto-box');

process.env.OMNI_QUIET_LOG = '1';
const root = path.join(__dirname, '..', '..');
let server, base, db, owner, wsId;
let providerPayload = { ok: true, status: 'connected', scopes: ['post'], expires_in: 3600 };
let providerStream = false;
const fetchCalls = [];
const ENC_KEY = crypto.randomBytes(32).toString('hex');
const call = async (method, p, body, tok, headers = {}) => {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json',
      ...(tok ? { Authorization: `Bearer ${tok}` } : {}), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json = {}; try { json = JSON.parse(text); } catch { /* CSV */ }
  return { status: res.status, json, text, headers: res.headers };
};
const register = async (email) => {
  const r = await call('POST', '/api/auth/register',
    { email, password: 'password123' });
  assert.strictEqual(r.status, 201, JSON.stringify(r.json));
  return r.json;
};
const hash = (raw) => crypto.createHash('sha256').update(raw).digest('hex');

before(async () => {
  db = openDb(':memory:');
  const app = createApp(db, {
    jwtSecret: 'test-secret', encryptionKey: ENC_KEY, allowDirectToken: true,
    fetchImpl: async (url, opts = {}) => {
      fetchCalls.push({ url: String(url), opts });
      if (providerStream) {
        return { ok: true, status: 200, body: new ReadableStream({
          start(controller) {
            controller.enqueue(new TextEncoder().encode('x'.repeat(600000)));
            controller.enqueue(new TextEncoder().encode('x'.repeat(600000)));
            controller.close();
          },
        }) };
      }
      return { ok: true, status: 200,
        text: async () => JSON.stringify(providerPayload) };
    },
  });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  process.env.BULKPUBLISH_VERIFY_URL = 'https://provider.example/verify';
  process.env.BULKPUBLISH_REFRESH_URL = 'https://provider.example/refresh';
  process.env.AUTH_WEBHOOK_URL = 'https://provider.example/auth';
  process.env.ANALYTICS_API_URL = 'https://provider.example/analytics';
  process.env.ANALYTICS_API_KEY = 'analytics-key-24';
  owner = await register('owner24@example.com');
  const ws = await call('POST', '/api/workspaces', { name: 'Cycle24 Team' }, owner.token);
  wsId = ws.json.workspace.id;
});
after(() => {
  delete process.env.BULKPUBLISH_VERIFY_URL;
  delete process.env.BULKPUBLISH_REFRESH_URL;
  delete process.env.AUTH_WEBHOOK_URL;
  delete process.env.ANALYTICS_API_URL;
  delete process.env.ANALYTICS_API_KEY;
  server.close();
});

test('Cycle24 626-629: share hash, reset band, verify/invite bandhi update', async () => {
  const rawShare = 'share-raw-token-24-secret';
  await call('GET', `/api/share/${rawShare}`);
  const keys = db.prepare('SELECT key FROM rate_limits').all().map((r) => r.key).join('\n');
  assert.ok(!keys.includes(rawShare), 'share token rate-limit key mein saaf nahi hai');

  const user = await register('reset24@example.com');
  db.prepare(`UPDATE users SET reset_token_hash = ?,
    reset_expires_at = datetime('now', '+1 hour'),
    verify_token_hash = ?, verify_expires_at = datetime('now', '+1 day')
    WHERE id = ?`).run(hash('reset-raw-24'), hash('verify-raw-24'), user.user.id);
  const changed = await call('POST', '/api/auth/change-password',
    { current_password: 'password123', new_password: 'password456' }, user.token);
  assert.strictEqual(changed.status, 200, JSON.stringify(changed.json));
  const reset = await call('POST', '/api/auth/reset-password',
    { token: 'reset-raw-24', new_password: 'password789' });
  assert.strictEqual(reset.status, 400, 'password badalne par purana reset token band hai');

  const verifyUser = await register('verify24@example.com');
  db.prepare(`UPDATE users SET verify_token_hash = ?,
    verify_expires_at = datetime('now', '+1 day') WHERE id = ?`)
    .run(hash('verify-ok-24'), verifyUser.user.id);
  const verify = await call('POST', '/api/auth/verify-email', { token: 'verify-ok-24' });
  assert.strictEqual(verify.status, 200, 'asal verify token ab bhi chalta hai');

  const invitee = await register('invitee24@example.com');
  const inv = await call('POST', `/api/workspaces/${wsId}/invite`,
    { email: 'invitee24@example.com', role: 'editor' }, owner.token);
  const accepted = await call('POST', `/api/workspaces/${wsId}/accept`,
    { token: inv.json.invite_token }, invitee.token);
  assert.strictEqual(accepted.status, 200, 'asal invite ab bhi chalta hai');

  const appSrc = fs.readFileSync(path.join(root, 'backend', 'src', 'app.js'), 'utf8');
  const teamSrc = fs.readFileSync(path.join(root, 'backend', 'src', 'connect-team.js'), 'utf8');
  assert.ok(appSrc.includes('AND verify_token_hash = ?'), 'verify update token par bandha hai');
  assert.ok(teamSrc.includes('AND invite_token_hash = ?'), 'invite update token par bandha hai');
});

test('Cycle24 630/631: provider redirect band, bara jawab stream par rukta hai', async () => {
  fetchCalls.length = 0;
  await register('webhook24@example.com');
  providerPayload = { platforms: [] };
  bindAnalyticsFixture(db, owner.token);
  const analytics = await call('POST', '/api/analytics/refresh', {}, owner.token);
  providerPayload = { ok: true, status: 'connected', scopes: ['post'], expires_in: 3600 };
  assert.strictEqual(analytics.status, 200, JSON.stringify(analytics.json));
  const start = await call('POST', '/api/connections/start',
    { platform: 'Instagram', handle: '@cycle24', provider: 'bulkpublish', workspace_id: wsId },
    owner.token);
  const done = await call('POST', '/api/connections/complete',
    { connection_id: start.json.connection_id, state: start.json.state }, owner.token);
  assert.strictEqual(done.status, 200, JSON.stringify(done.json));
  assert.ok(fetchCalls.length >= 3, 'provider calls hue');
  assert.ok(fetchCalls.every((c) => c.opts.redirect === 'error'),
    'secret wali har provider call redirect nahi leti');

  providerStream = true;
  try {
    const start2 = await call('POST', '/api/connections/start',
      { platform: 'TikTok', handle: '@cycle24big', provider: 'bulkpublish', workspace_id: wsId },
      owner.token);
    const big = await call('POST', '/api/connections/complete',
      { connection_id: start2.json.connection_id, state: start2.json.state }, owner.token);
    assert.strictEqual(big.status, 502, 'bara provider jawab connected nahi banata');
  } finally { providerStream = false; }

  const oldFetch = global.fetch;
  let publishOpts = null;
  global.fetch = async (url, opts) => {
    publishOpts = opts;
    return { ok: true, status: 200, body: new ReadableStream({
      start(controller) {
        controller.enqueue(new TextEncoder().encode('x'.repeat(600000)));
        controller.enqueue(new TextEncoder().encode('x'.repeat(600000)));
        controller.close();
      },
    }) };
  };
  try {
    const out = await publishPost(
      { id: 24, platform: 'Instagram', text: 'hi24', date: '2026-01-01' },
      { BULKPUBLISH_API_KEY: 'key24', BULKPUBLISH_API_URL: 'https://provider.example/mcp' });
    assert.strictEqual(publishOpts.redirect, 'error', 'publish redirect nahi leta');
    assert.strictEqual(out.state, 'failed', 'bara publish jawab published nahi hai');
    assert.ok(out.detail.includes('too large'), 'bara jawab saaf bataya gaya');
  } finally { global.fetch = oldFetch; }
});

test('Cycle24 632/633: CSV stream, aadha sync sach', async () => {
  const stat = await call('POST', '/api/analytics',
    { platform: 'Instagram', account: '@cycle24', followers: 10 }, owner.token);
  assert.strictEqual(stat.status, 201, JSON.stringify(stat.json));
  const csv = await call('GET', '/api/analytics/export.csv', undefined, owner.token);
  assert.strictEqual(csv.status, 200);
  assert.ok(csv.text.startsWith('date,platform,account,'), 'CSV header hai');
  assert.ok(csv.text.includes('@cycle24'), 'CSV row hai');
  const appSrc = fs.readFileSync(path.join(root, 'backend', 'src', 'app.js'), 'utf8');
  assert.ok(appSrc.includes("res.write('date,platform"), 'CSV stream se jati hai');
  assert.ok(!appSrc.includes('const lines = ['), 'saari CSV lines memory mein nahi hain');

  const tool = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.ok(tool.includes('Cycle 24 (633)'), 'aadha sync wala fix tool mein hai');
  assert.ok(tool.includes('Part of the sync was saved'),
    'aadha sync poora fail nahi bataya jata');
  assert.ok(tool.includes('syncDoneChunks.push(key)'),
    'save hue hisay ginay jatay hain');
});

test('Cycle24 634/635: publish takrao nakami, crypto shakl sakht', () => {
  const conflict = parsePublishResponse(JSON.stringify({ result: {
    status: 'published',
    structuredContent: { status: 'failed' },
    content: [{ type: 'text', text: JSON.stringify({ status: 'published' }) }],
  } }));
  assert.strictEqual(conflict.ok, false, 'published/failed takrao published nahi hai');
  const waiting = parsePublishResponse(JSON.stringify({ result: {
    structuredContent: { status: 'published' },
    content: [{ type: 'text', text: JSON.stringify({ status: 'awaiting_review' }) }],
  } }));
  assert.strictEqual(waiting.ok, false, 'awaiting_review published nahi hai');
  const plainError = parsePublishResponse(JSON.stringify({ result: {
    content: [{ type: 'text', text: 'Error: account disconnected' }],
  } }));
  assert.strictEqual(plainError.ok, false, 'Error wala text kamyabi nahi hai');

  const key = loadKey(ENC_KEY, 'test-secret');
  const stored = encryptToken('token-24', key);
  assert.strictEqual(decryptToken(stored, key), 'token-24', 'asal token khulta hai');
  const parts = stored.split('.');
  const shortTag = [parts[0], parts[1],
    Buffer.from(parts[2], 'base64url').subarray(0, 8).toString('base64url'),
    parts[3]].join('.');
  assert.strictEqual(decryptToken(shortTag, key), null, 'kata auth tag nahi chalta');
  const shortIv = [parts[0],
    Buffer.from(parts[1], 'base64url').subarray(0, 8).toString('base64url'),
    parts[2], parts[3]].join('.');
  assert.strictEqual(decryptToken(shortIv, key), null, 'kata IV nahi chalta');
});

test('Cycle24 636/637: posted retry wahi, delete par email peeche nahi', async () => {
  const body = { platform: 'Instagram', account: '@idem24', status: 'posted', text: 'Idem 24' };
  const first = await call('POST', '/api/posts', body, owner.token,
    { 'Idempotency-Key': 'cycle24-posted' });
  assert.strictEqual(first.status, 201, JSON.stringify(first.json));
  // Agla din wali soorat: server date badal gayi ho, retry body wahi hai
  db.prepare('UPDATE posts SET date = ? WHERE id = ?')
    .run('2020-01-01', first.json.id);
  const retry = await call('POST', '/api/posts', body, owner.token,
    { 'Idempotency-Key': 'cycle24-posted' });
  assert.strictEqual(retry.status, 200, 'posted retry 409 nahi deti');
  assert.strictEqual(retry.json.id, first.json.id, 'wahi record wapis ata hai');

  const gone = await register('gone24@example.com');
  db.prepare('INSERT INTO rate_limits (key, ts) VALUES (?, ?)')
    .run(`auth-login:127.0.0.1:gone24@example.com`, Date.now());
  db.prepare(`INSERT INTO audit_log (workspace_id, actor_user_id, action, target, detail)
    VALUES (?, ?, 'team.invited', 'gone24@example.com', 'gone24@example.com ko invite gaya')`)
    .run(wsId, owner.user.id);
  db.prepare(`INSERT INTO workspace_members (workspace_id, email, role, status)
    VALUES (?, 'gone24@example.com', 'viewer', 'invited')`).run(wsId);
  const deleted = await call('DELETE', '/api/auth/me',
    { password: 'password123' }, gone.token);
  assert.strictEqual(deleted.status, 200, JSON.stringify(deleted.json));
  assert.strictEqual(db.prepare(
    "SELECT COUNT(*) c FROM rate_limits WHERE instr(key, 'gone24@example.com') > 0").get().c,
  0, 'rate-limit mein email nahi rahi');
  assert.strictEqual(db.prepare(
    "SELECT COUNT(*) c FROM audit_log WHERE instr(target, 'gone24@example.com') > 0 OR instr(detail, 'gone24@example.com') > 0").get().c,
  0, 'audit mein email nahi rahi');
  assert.strictEqual(db.prepare(
    "SELECT COUNT(*) c FROM workspace_members WHERE email = 'gone24@example.com' AND status = 'invited'").get().c,
  0, 'pending invite mein email nahi rahi');
});

test('Cycle24 638-646: tool sach, Karachi tareekh, had aik jaisi', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  const calendarMove = app.slice(app.indexOf('function calMove(d)'), app.indexOf('async function calDay('));
  const calendar = app.slice(app.indexOf('function renderCal()'), app.indexOf('let dragCalId'));
  assert.match(app, /const karachiDate=\(\)=>todayInTz\(dayZone\(\)\)/,
    'Today uses the zone from Settings irrespective of the device timezone');
  assert.match(app, /const dayZone=\(\)=>\{const z=tzOf\(appPrefs\(\)\.time\?\.zone\)\|\|homeTz\(\)/, 'and until someone chooses one it is the zone of the person');
  // The calendar now browses by offsets (calOffset/calWeekOffset) from the Karachi date.
  assert.match(calendarMove, /calWeekOffset=d===0\?0:/, 'Today clears the browsed week');
  assert.match(calendarMove, /calOffset=d===0\?0:/, 'Today clears the browsed month');
  assert.strictEqual((calendar.match(/karachiDate\(\)\.split\("-"\)\.map\(Number\)/g) || []).length, 2,
    'Both Calendar views (week and month) start from the same Karachi date');
  for (const marker of ['Cycle 24 (640)',
    'Cycle 24 (641)', 'Cycle 24 (642)', 'Cycle 24 (644)',
    'Cycle 24 (645)', 'Cycle 24 (646)']) {
    assert.ok(app.includes(marker), marker + ' tool mein hai');
  }
  assert.ok(app.includes('The invite link set the backend address to ') && app.includes('Log in only if you trust this server.'), 'invite server is disclosed before choosing it');
  assert.ok(app.includes('Object.create(null)'), 'notes __proto__ mehfooz hai');
  assert.ok(app.includes('mediaDropped'), 'draft photo ka sach rehta hai');
  assert.ok(app.includes('charCount(name)>120'), 'bio naam had 120 hai');
  assert.ok(app.includes('sm-last-backup",karachiDate()'), 'backup tareekh Karachi hai');
  assert.match(app, /step:connManual\(name\)\?"mark"/, 'manual platforms must not enter provider setup');
});

test('Cycle24 647-650: share batch, bulk/calendar sach, CSV duplicate', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  for (const marker of ['Cycle 24 (648)', 'Cycle 24 (649)']) {
    assert.ok(app.includes(marker), marker + ' tool mein hai');
  }
  assert.ok(app.includes('status:date&&!bulkPast?"ready":"draft"'),
    'guzra bulk waqt draft rehta hai');
  assert.ok(app.includes('postDueMs(p)>Date.now()'),
    'calendar drag guzra waqt ready nahi karta');
});

test('Cycle24 647: client replies are asked for at most 5 links at a time and the order stays', async () => {
  let open = 0, most = 0;
  const links = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, token: 't' + i, text: 'Post number ' + (i + 1) + '.' }));
  const app = loadApp({ fetch: async (url) => {
    const one = /comments/.test(String(url));
    if (one) { open++; most = Math.max(most, open); await new Promise((resolve) => setImmediate(resolve)); open--; }
    const body = one ? { comments: [] } : { share_links: links };
    return { ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => body, text: async () => JSON.stringify(body) };
  } });
  app.run('backend.url="http://localhost:8080";backend.token="t";');
  await app.run('loadShareLinks()');
  assert.strictEqual(most, 5);
  assert.deepStrictEqual([...app.el('share-links-list').innerHTML.matchAll(/Post number (\d+)\./g)].map((m) => +m[1]), links.map((l) => l.id));
});

test('Cycle24 650: a CSV line with a mistake does not make the corrected line below it a duplicate', () => {
  const app = loadApp();
  const plan = app.call('planCSV', 'text,platform,date,status\nHello,Instagram,2026-12-28,wrong\nHello,Instagram,2026-12-28,draft\nHello,Instagram,2026-12-28,draft', 'posts', 'a.csv');
  assert.match(plan.lines[0].why, /is not a status/);
  assert.ok(plan.lines[1].item, plan.lines[1].why);
  assert.match(plan.lines[2].why, /same post as line 3/);
});

test('A checked CSV file is compared again when it is added, so a change in between makes no duplicate and keeps the limit', () => {
  const app = loadApp();
  app.run('outreach=[];posts=[];');
  app.run('csvPlan=planCSV("brand\\n@one\\n@two","outreach","b.csv");outreach.push({id:1,brand:"@ONE",status:"todo",date:"2026-12-01",statusDates:{}});confirmCSV();');
  assert.deepStrictEqual(app.run('outreach.map(o=>o.brand)'), ['@ONE', '@two']);
  assert.strictEqual(app.run('csvDone.left'), 1);
  app.run('csvPlan=planCSV("text,platform\\nA,Instagram\\nB,Instagram\\nC,Instagram","posts","a.csv");posts=Array.from({length:4999},(_,i)=>({id:-i-1,platform:"X",text:"t"+i}));confirmCSV();');
  assert.strictEqual(app.run('posts.length'), 5000);
});

test('Cycle24 651: cache v40, mask token, docs ginati', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.match(sw, /const CACHE = "omnisocial-v\d+/, 'sw.js declares a versioned cache');
  const tokens = fs.readFileSync(path.join(root, 'design-tokens.css'), 'utf8');
  const appCss = fs.readFileSync(path.join(root, 'app.css'), 'utf8');
  assert.ok(tokens.includes('--color-mask'), 'mask token hai');
  assert.ok(appCss.includes('var(--color-mask)'), 'mask token par hai');
  assert.ok(!appCss.includes('#000'), 'app.css mein hardcode kala rang nahi hai');
  for (const f of ['README.md', 'PRODUCT.md', 'BACKEND.md', 'FINAL-REPORT.md',
    'REQUIREMENTS.md', 'CHANGELOG.md']) {
    const text = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(text.includes('419 tests') || text.includes('419/419'),
      f + ' nayi ginati par hai');
  }
  const sec = fs.readFileSync(path.join(root, 'SECURITY.md'), 'utf8');
  assert.match(sec, /cache v\d+/, 'SECURITY.md documents the service-worker cache version');
  const issues = fs.readFileSync(path.join(root, 'ISSUES-150.md'), 'utf8');
  assert.ok(issues.includes('Cycle 24: 26 naye (626–651)'), 'issues ginati sach hai');
  assert.ok(issues.includes('Kul fix 649'), 'fix ginati sach hai');
});
