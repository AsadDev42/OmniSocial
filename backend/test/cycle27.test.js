// Cycle 27 tests: naye 692-711
const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { parseExpiry } = require('../src/connect-team');
const { parsePublishResponse, duePosts } = require('../src/scheduler');

process.env.OMNI_QUIET_LOG = '1';
const root = path.join(__dirname, '..', '..');
let server, base, db, owner;
const call = async (method, p, body, tok) => {
  const res = await fetch(base + p, {
    method,
    headers: { 'Content-Type': 'application/json',
      ...(tok ? { Authorization: `Bearer ${tok}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json = {}; try { json = JSON.parse(text); } catch { /* ignore */ }
  return { status: res.status, json, text };
};
// Aaj ka din jis timezone mein abhi 23:59 nahi aya, wahan mustaqbil
// wala waqt hamesha ban sakta hai (test ghari par nahi rukta).
const futureToday = () => {
  for (const tz of ['Asia/Karachi', 'America/Los_Angeles', 'UTC']) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
      timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', hourCycle: 'h23',
    }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    if (+parts.hour <= 22) {
      return { date: `${parts.year}-${parts.month}-${parts.day}`, time: '23:59', timezone: tz };
    }
  }
  return { date: '2999-01-01', time: '23:59', timezone: 'UTC' };
};
before(async () => {
  db = openDb(':memory:');
  const app = createApp(db, {
    jwtSecret: 'test-secret', allowDirectToken: true,
    fetchImpl: async () => ({
      ok: true, status: 200,
      json: async () => ({ ok: true, status: 'connected',
        handle: '@A\u0308BC27', external_account_id: 'ext-27' }),
      text: async () => JSON.stringify({ ok: true, status: 'connected',
        handle: '@A\u0308BC27', external_account_id: 'ext-27' }),
    }),
  });
  await new Promise((resolve) => { server = app.listen(0, resolve); });
  base = `http://127.0.0.1:${server.address().port}`;
  const r = await call('POST', '/api/auth/register',
    { email: 'owner27@example.com', password: 'password123' });
  assert.strictEqual(r.status, 201, JSON.stringify(r.json));
  owner = r.json;
});
after(() => server.close());

test('Cycle27 692/706/707: posted mustaqbil waqt, sender @, outreach tartib', async () => {
  const f = futureToday();
  const posted = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'waqt se pehle posted', status: 'posted', ...f },
    owner.token);
  assert.strictEqual(posted.status, 400, 'aaj aagay ka waqt posted nahi hota');
  const sender = await call('POST', '/api/inbox',
    { platform: 'Instagram', sender: '@', message: 'hi' }, owner.token);
  assert.strictEqual(sender.status, 400, 'sirf @ sender nahi hai');
  const chrono = await call('POST', '/api/outreach',
    { brand: '@chrono27', date: '2026-12-01', status: 'followup',
      status_date: '2026-12-10',
      status_dates: { sent: '2026-12-01', followup: '2026-12-10', replied: '2026-12-05' } },
    owner.token);
  assert.strictEqual(chrono.status, 400, 'jawab follow-up se pehle nahi');
});

test('Cycle27 693/694/695: summary ginati NFC, sync NFC duplicate, bio path case', async () => {
  // 366 record decomposed account par: ginati 365 par nahi rukti
  const ins = db.prepare(`INSERT INTO stats (user_id, date, platform, account, followers)
    VALUES (?, ?, 'Instagram', ?, ?)`);
  const start = Date.UTC(2020, 0, 1);
  for (let i = 0; i < 366; i++) {
    const d = new Date(start + i * 86400000).toISOString().slice(0, 10);
    ins.run(owner.user.id, d, 'A\u0308BC27', i);
  }
  const sum = await call('GET', '/api/analytics/summary?platform=Instagram',
    undefined, owner.token);
  const ig = sum.json.platforms.find((p) => p.latest);
  assert.strictEqual(ig.records, 366, 'kul ginati NFC milan par hai');
  const sync = await call('GET', '/api/sync', undefined, owner.token);
  const dup = await call('POST', '/api/sync',
    { base_version: sync.json.sync_version,
      outreach: [{ brand: '@ÄBC27' }, { brand: '@A\u0308BC27' }] }, owner.token);
  assert.strictEqual(dup.status, 400, 'Ä ki do shaklain duplicate brand hain');
  const bio = await call('POST', '/api/sync',
    { base_version: sync.json.sync_version,
      bio: [{ name: 'A', url: 'https://example.com/Path' },
        { name: 'B', url: 'https://example.com/path' }] }, owner.token);
  assert.strictEqual(bio.status, 200, JSON.stringify(bio.json));
  assert.strictEqual(bio.json.counts.bio, 2, 'path case walay do alag link hain');
});

test('Cycle27 697/699/700: provider handle NFC, kharab expiry, expiry had', async () => {
  assert.strictEqual(parseExpiry('2026-02-30'), null, '30 Feb asal tareekh nahi');
  assert.strictEqual(parseExpiry('2026-02-30T00:00:00Z'), null);
  assert.ok(parseExpiry('2026-02-28'), 'asal tareekh chalti hai');
  process.env.BULKPUBLISH_VERIFY_URL = 'https://example.com/verify';
  try {
    const start = await call('POST', '/api/connections/start',
      { platform: 'Instagram', handle: '@ÄBC27', provider: 'bulkpublish' }, owner.token);
    assert.strictEqual(start.status, 200, JSON.stringify(start.json));
    const done = await call('POST', '/api/connections/complete',
      { connection_id: start.json.connection_id, state: start.json.state }, owner.token);
    assert.strictEqual(done.status, 200, JSON.stringify(done.json));
    assert.strictEqual(done.json.connection.status, 'connected',
      'provider handle ki doosri shakl wahi account hai');
  } finally { delete process.env.BULKPUBLISH_VERIFY_URL; }
  const start2 = await call('POST', '/api/connections/start',
    { platform: 'TikTok', handle: '@cap27', provider: 'manual' }, owner.token);
  const far = await call('POST', '/api/connections/complete',
    { connection_id: start2.json.connection_id, state: start2.json.state,
      access_token: 'tok27', token_expires_at: '9999-01-01 00:00:00' }, owner.token);
  assert.strictEqual(far.status, 400, 'saal 9999 wali expiry connected nahi lagati');
  const badExt = await call('POST', '/api/connections/complete',
    { connection_id: start2.json.connection_id, state: start2.json.state,
      access_token: 'tok27', external_account_id: '1.5' }, owner.token);
  assert.strictEqual(badExt.status, 400, 'kharab external id chup chaap khali nahi hota');
});

test('Cycle27 698/708: anjaan query/body, share approve foran due', async () => {
  for (const p of ['/health?foo=1', '/api/auth/me?foo=1', '/api/auth/export?foo=1']) {
    const r = await call('GET', p, undefined, owner.token);
    assert.strictEqual(r.status, 400, p + ' par anjaan query mana hai');
  }
  const post = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'purani draft', status: 'draft',
      date: '2020-01-01', time: '09:00' }, owner.token);
  assert.strictEqual(post.status, 201, JSON.stringify(post.json));
  const share = await call('POST', `/api/posts/${post.json.id}/share`, {}, owner.token);
  assert.strictEqual(share.status, 201, JSON.stringify(share.json));
  const approve = await call('POST', `/api/share/${share.json.token}/comment`,
    { name: 'Client', decision: 'approve' });
  assert.strictEqual(approve.status, 201, JSON.stringify(approve.json));
  assert.strictEqual(approve.json.due_immediately, true,
    'guzra waqt approve par foran due saaf ata hai');
  assert.ok(approve.json.note.includes('foran due'), 'note bhi ata hai');
});

test('Cycle27 696/692: MCP variant wali asal shakl, posted mustaqbil waqt', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni27-'));
  const file = path.join(dir, 'test.db');
  const seed = openDb(file);
  seed.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'m27@x.com','x')").run();
  seed.close();
  const f = futureToday();
  const run = (msgs) => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(root, 'backend', 'mcp-server.js')],
      { env: { ...process.env, DATABASE_PATH: file, OMNI_USER_ID: '1' } });
    let out = '';
    child.stdout.on('data', (c) => { out += c; });
    child.on('error', reject);
    child.on('close', () => resolve(out.trim().split('\n').filter(Boolean)
      .map((l) => JSON.parse(l))));
    child.stdin.end(msgs.map((m) => JSON.stringify(m)).join('\n') + '\n');
  });
  const replies = await run([
    { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'create_post',
      arguments: { platform: 'X (Twitter)', text: 'x'.repeat(500), status: 'ready',
        date: '2999-01-01', variants: { 'X (Twitter)': 'chhoti shakl' } } } },
    { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'create_post',
      arguments: { platform: 'Instagram', text: 'waqt se pehle', status: 'posted', ...f } } },
  ]);
  assert.ok(!replies[0].result.isError, replies[0].result.content[0].text);
  assert.strictEqual(replies[1].result.isError, true, 'MCP posted mustaqbil waqt mana hai');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Cycle27 701/702: scheduler tartib asal waqt, provider id saaf', () => {
  const d2 = openDb(':memory:');
  d2.prepare("INSERT INTO users(id,email,password_hash) VALUES(1,'s27@x.com','x')").run();
  const ins = d2.prepare(`INSERT INTO posts(user_id,platform,text,status,date,time,timezone)
    VALUES(1,'Instagram',?,'ready',?,?,?)`);
  ins.run('ny', '2020-01-01', '20:00', 'America/New_York');
  ins.run('khi', '2020-01-02', '05:00', 'Asia/Karachi');
  const due = duePosts(d2, {}, new Date('2020-01-03T00:00:00Z'));
  assert.deepStrictEqual(due.map((p) => p.text), ['khi', 'ny'],
    'pehle asal due wali post jati hai');
  const bad = parsePublishResponse(JSON.stringify(
    { result: { status: 'published', post_id: 'x\nfake: y' } }));
  assert.strictEqual(bad.provider_post_id, undefined,
    'newline wali pehchan detail mein nahi jati');
  const good = parsePublishResponse(JSON.stringify(
    { result: { status: 'published', post_id: 'abc-123' } }));
  assert.strictEqual(good.provider_post_id, 'abc-123');
});

test('Cycle27 703/704/705/709/710: tool/website nishaan', () => {
  const app = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  for (const marker of ['Cycle 27 (692)', 'Cycle 27 (703)', 'Cycle 27 (704)',
    'Cycle 27 (705)', 'Cycle 27 (706)', 'Cycle 27 (707)', 'Cycle 27 (708)']) {
    assert.ok(app.includes(marker), marker + ' tool mein hai');
  }
  const css = fs.readFileSync(path.join(root, 'app.css'), 'utf8');
  assert.ok(css.includes('animation:none!important'), 'reduced motion par animation band');
  assert.ok(css.includes('forced-colors') && css.includes('outline:2px solid Highlight'),
    'forced colors mein focus nazar ata hai');
  const site = fs.readFileSync(path.join(root, 'website', 'index.html'), 'utf8');
  assert.ok(!site.includes("only through official OAuth"),
    'website jhoota OAuth dawa nahi karti');
  assert.ok(site.includes("Publishing runs through OmniSocial's own backend and native platform connections"), 'sach wali baat likhi hai');
});

test('Cycle27 711: cache version sach, docs ginati', () => {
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
  assert.ok(issues.includes('Cycle 27: 20 naye (692–711)'), 'issues ginati sach hai');
  assert.ok(issues.includes('Kul fix 709'), 'fix ginati sach hai');
});
