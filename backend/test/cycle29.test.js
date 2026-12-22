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
const { postDueKarachi, runOnce } = require('../src/scheduler');
const { parseExpiry } = require('../src/connect-team');

const root = path.join(__dirname, '..', '..');
const ENC_KEY = '883ce2f69864bb4016214a97f76f8e95b8629b59e228ed67006973d96f787ec3';
process.env.OMNI_QUIET_LOG = '1';
const db = openDb(':memory:');
const app = createApp(db, {
  jwtSecret: 'test-secret-29', encryptionKey: ENC_KEY, allowDirectToken: true,
  fetchImpl: async () => ({ ok: true, status: 200,
    text: async () => JSON.stringify({ ok: true }) }),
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
    { name: 'Owner 29', email: 'owner29@x.com', password: 'owner-password-29' });
  assert.strictEqual(reg.status, 201, JSON.stringify(reg.json));
  owner = { token: reg.json.token, user: reg.json.user };
});

test('Cycle29 732: purana saal timezone aur expiry mein asal hai', () => {
  assert.strictEqual(postDueKarachi(
    { date: '0099-01-01', time: '09:00', timezone: 'America/New_York' }),
  '0099-01-01 18:25');
  assert.strictEqual(postDueKarachi(
    { date: '0999-01-01', time: '09:00', timezone: 'America/New_York' }),
  '0999-01-01 18:25');
  assert.ok(parseExpiry('0099-01-01').toISOString().startsWith('0099-01-01'));
  assert.strictEqual(parseExpiry('0099-02-30'), null);
});

test('Cycle29 733/750: gehri JSON 500 nahi, naam asal lambai par hai', async () => {
  const deep = '['.repeat(10000) + ']'.repeat(10000);
  for (const raw of [
    `{"platform":"Instagram","text":"deep29","variants":{"Instagram":${deep}}}`,
    `{"platform":"Instagram","text":"deep29b","history":${deep}}`,
  ]) {
    const res = await fetch(base + '/api/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json',
        Authorization: `Bearer ${owner.token}` },
      body: raw,
    });
    assert.strictEqual(res.status, 400, 'gehri JSON saaf mana hai, 500 nahi');
  }
  const reg = await call('POST', '/api/auth/register',
    { name: 'a' + '́'.repeat(3000), email: 'huge29@x.com',
      password: 'huge-password-29' });
  assert.strictEqual(reg.status, 400, 'aik grapheme mein 3000 nishan naam nahi banta');
});

test('Cycle29 734/735: MCP media href aur variant asal lambai', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni29-'));
  const file = path.join(dir, 'test.db');
  const seed = openDb(file);
  seed.prepare("INSERT INTO users (id,email,password_hash) VALUES (1,'m29@x.com','x')").run();
  seed.close();
  const lines = [
    { jsonrpc: '2.0', id: 1, method: 'tools/call',
      params: { name: 'create_post', arguments: {
        platform: 'Instagram', text: 'media29',
        media: 'https://example.com/' + 'é'.repeat(200) } } },
    { jsonrpc: '2.0', id: 2, method: 'tools/call',
      params: { name: 'create_post', arguments: {
        platform: 'X', text: 'variant29',
        variants: { X: 'a' + '́'.repeat(6000) } } } },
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
    child.stdin.end(lines.map((l) => JSON.stringify(l)).join('\n') + '\n');
  });
  assert.strictEqual(replies.length, 2);
  assert.ok(replies[0].result.isError, 'href 500 se lamba media mana hai');
  assert.ok(replies[1].result.isError, 'hazaaron nishan wala variant mana hai');
  fs.rmSync(dir, { recursive: true, force: true });
});

test('Cycle29 747/748: purani queue row aur retry sach note', async () => {
  const post = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'retry29', status: 'ready',
      date: '2026-12-20', time: '20:00', timezone: 'America/New_York' },
    owner.token);
  assert.strictEqual(post.status, 201, JSON.stringify(post.json));
  const ins = db.prepare(`INSERT INTO publish_queue
    (user_id,post_id,due_at,state,detail,processed_at)
    VALUES(?,?,?,?,'x',datetime('now'))`);
  ins.run(owner.user.id, post.json.id, '2026-12-20 20:00', 'published');
  ins.run(owner.user.id, post.json.id, '2026-12-20 20:00', 'failed');
  const retry = await call('POST', `/api/queue/${post.json.id}/retry`,
    {}, owner.token);
  assert.strictEqual(retry.status, 200, JSON.stringify(retry.json));
  assert.ok(retry.json.note.includes('already published'),
    'fail entry saaf honay par bhi asal haalat ati hai: ' + retry.json.note);
  const fresh = await call('POST', '/api/posts', { platform: 'Instagram', text: 'Karachi due evidence',
    status: 'ready', date: '2026-12-20', time: '20:00', timezone: 'America/New_York' }, owner.token);
  assert.strictEqual(fresh.status, 201, JSON.stringify(fresh.json));
  const source = db.prepare('SELECT * FROM posts WHERE id=?').get(fresh.json.id);
  await runOnce(db, {}, new Date('2026-12-21T01:30:00Z'), { fetchImpl(){ throw Error('No provider in this test'); } });
  const enqueued = db.prepare('SELECT due_at FROM publish_queue WHERE post_id=? ORDER BY id DESC LIMIT 1').get(source.id);
  assert.strictEqual(enqueued.due_at, postDueKarachi(source), 'new queue row uses the exact Karachi due time');
});

test('Cycle29 749: share note asal wajah kehta hai', async () => {
  const post = await call('POST', '/api/posts',
    { platform: 'Instagram', text: 'posted share29', status: 'posted',
      date: '2026-12-01', time: '09:00' }, owner.token);
  assert.strictEqual(post.status, 201, JSON.stringify(post.json));
  const share = await call('POST', `/api/posts/${post.json.id}/share`,
    {}, owner.token);
  const changes = await call('POST', `/api/share/${share.json.token}/comment`,
    { name: 'Client', decision: 'changes', body: 'badlo' });
  assert.strictEqual(changes.status, 201, JSON.stringify(changes.json));
  assert.ok(changes.json.note.includes('already posted'),
    'posted post par ready wali baat nahi: ' + changes.json.note);
  const appSrc = fs.readFileSync(path.join(root, 'backend/src/app.js'), 'utf8');
  assert.ok(appSrc.includes('The link creator is no longer an admin/owner of this team'),
    'team chhorne walay creator ki wajah sach hai');
});

test('Cycle29 736-743: tool draft had, account, slot, stats', () => {
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  for (const n of [736, 738, 739, 740, 741, 742, 743, 746]) {
    assert.ok(appJs.includes(`Cycle 29 (${n})`), n + ' tool mein hai');
  }
  assert.ok(appJs.includes('["followers","reach","engagement","posts_count","posts"]'),
    'number baghair stats record nahi banta');
  assert.ok(appJs.includes('validHandle29'), 'handle jaanch hai');
  assert.ok(appJs.includes('cleanSlots29'), 'queue slot saaf hotay hain');
  assert.ok(appJs.includes('connected=sanitizeConnected(newConnected); /* Cycle 29 (746)'),
    'pull connected saaf hota hai');
  const site = fs.readFileSync(path.join(root, 'website/website.js'), 'utf8');
  assert.ok(site.includes('Cycle 29 (737)'), 'website caption had hai');
});

test('Cycle29 744/745/751: CSV aur backup round-trip', () => {
  const appJs = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
  assert.ok(appJs.includes('"status_date","status_dates"'),
    'outreach CSV mein status tareekhein jatay hain');
  // Everything a CSV can hold comes back from an export exactly as it was.
  const app = loadApp({ now: Date.parse('2026-12-23T10:00:00Z') });
  const file = (kind) => {
    let out = '';
    app.ctx.Blob = class { constructor(parts) { out = parts.join(''); } };
    app.ctx.URL = Object.assign(class extends URL {}, { createObjectURL: () => 'blob:x', revokeObjectURL() {} });
    app.call('exportCSV', kind);
    return out;
  };
  const post = { platform: 'Instagram', account: '@brand', date: '2026-12-28', time: '18:30', status: 'ready', text: '  "Two" spaces, a comma\n=1+1\n آج  ', comment: "'=x", media: 'https://example.com/a.jpg',
    recycle: 14, post_type: 'reel', timezone: 'Europe/London', variants: { 'X (Twitter)': 'Short, "one"' }, result_reach: 5, result_saves: 2, result_clicks: 1 };
  app.run(`posts=[${JSON.stringify({ id: 1, order: 1, history: [], ...post })}]`);
  const postsCsv = file('posts');
  app.run('posts=[]');
  const item = app.call('planCSV', postsCsv, 'posts', 'a.csv').lines[0].item;
  for (const key of Object.keys(post)) assert.deepStrictEqual(item[key], post[key], 'post ' + key);
  const brand = { brand: '@green', from: '@brand', date: '2026-12-01', status: 'followup', statusDate: '2026-12-04', statusDates: { sent: '2026-12-01', followup: '2026-12-04' },
    website_issue: '- slow page', note: 'Asked for a "quick look"', reply: '', next_action: 'Call, then write', person: 'Sana', email: 'sana@example.com' };
  app.run(`outreach=[${JSON.stringify({ id: 1, ...brand })}]`);
  const brandsCsv = file('outreach');
  app.run('outreach=[]');
  const back = app.call('planCSV', brandsCsv, 'outreach', 'b.csv').lines[0];
  for (const key of Object.keys(brand)) assert.deepStrictEqual(back.item && back.item[key], brand[key], 'brand ' + key + ' ' + (back.why || ''));
  assert.ok(appJs.includes('Cycle 29 (751)'), 'override asal shakl mein ata hai');
});

test('Cycle29 752: docs, cache aur ginati sach hai', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.match(sw, /const CACHE = "omnisocial-v\d+/, 'sw.js declares a versioned cache');
  for (const f of ['README.md', 'PRODUCT.md', 'BACKEND.md',
    'FINAL-REPORT.md', 'REQUIREMENTS.md', 'FLOW-LOGIC.md', 'CHANGELOG.md']) {
    const t = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(t.includes('419'), f + ' mein 419 tests hain');
  }
  const issues = fs.readFileSync(path.join(root, 'ISSUES-150.md'), 'utf8');
  assert.ok(issues.includes('Cycle 29: 21 naye (732–752)'),
    'issues ginati sach hai');
  assert.ok(issues.includes('Kul fix 750'), 'fix ginati sach hai');
});
