'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { runOnce } = require('../src/scheduler');
const M = require('../src/mail-notices');
const { fakeSmtp } = require('./fake-smtp');

const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR;
const FUNNELS = `
  CREATE TABLE IF NOT EXISTS funnel_sites (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, project_id TEXT NOT NULL,
    name TEXT NOT NULL, slug TEXT NOT NULL UNIQUE, version TEXT NOT NULL, online INTEGER NOT NULL DEFAULT 0, forms TEXT NOT NULL DEFAULT '[]', updated_at TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS funnel_leads (id INTEGER PRIMARY KEY AUTOINCREMENT, site_id INTEGER NOT NULL REFERENCES funnel_sites(id) ON DELETE CASCADE, page TEXT NOT NULL DEFAULT '',
    form TEXT NOT NULL, fields TEXT NOT NULL, source TEXT NOT NULL DEFAULT '', medium TEXT NOT NULL DEFAULT '', campaign TEXT NOT NULL DEFAULT '', variant TEXT NOT NULL DEFAULT 'A', created_at TEXT NOT NULL);`;

/* A server with a fake mail account and its own clock. Everybody here is at example.com. */
async function setup(t, { env: extra = {}, file = ':memory:' } = {}) {
  const smtp = await fakeSmtp(), db = openDb(file), w = { smtp, db, now: Date.parse('2026-12-23T10:00:00Z') };
  const env = w.env = { SMTP_HOST: '127.0.0.1', SMTP_PORT: String(smtp.port), SMTP_USER: 'hello@example.com', SMTP_PASS: 'fake-word', COMPANY_EMAIL: 'OmniSocial <hello@example.com>',
    OMNI_PUBLIC_ORIGIN: 'https://social.example.com', OMNI_APP_URL: 'https://app.example.com/', ...extra };
  const server = http.createServer(createApp(db, { jwtSecret: 'test-secret-0123456789abcdef', env, now: () => w.now }));
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  w.base = `http://127.0.0.1:${server.address().port}`;
  t.after(async () => { server.closeAllConnections(); await new Promise((done) => server.close(done)); await smtp.close(); if (db.isOpen !== false) db.close(); });
  w.call = async (method, url, { token, body, type = 'application/json' } = {}) => {
    const res = await fetch(w.base + url, { method, headers: { ...(token ? { authorization: `Bearer ${token}` } : {}), ...(body !== undefined ? { 'content-type': type } : {}) },
      body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
    const text = await res.text();
    let json = null; try { json = JSON.parse(text); } catch { /* a page */ }
    return { status: res.status, text, json, headers: res.headers };
  };
  w.user = async (email, name = 'Asma', checked = true) => {
    const r = await w.call('POST', '/api/auth/register', { body: { email, password: 'Password123!', name } });
    assert.equal(r.status, 201, r.text);
    const id = db.prepare('SELECT id FROM users WHERE email = ?').get(email).id;
    if (checked) db.prepare("UPDATE users SET email_verified_at = datetime('now') WHERE id = ?").run(id);
    return { id, email, token: r.json.token, ws: db.prepare('SELECT MIN(id) id FROM workspaces WHERE owner_id = ?').get(id).id };
  };
  w.set = async (u, body) => { const r = await w.call('PUT', '/api/mail/settings', { token: u.token, body: { workspace_id: u.ws, ...body } }); assert.equal(r.status, 200, r.text); return r.json; };
  w.tick = (minutes = 0) => { w.now += minutes * MIN; return M.tick(db, { env, now: new Date(w.now) }); };
  w.join = (u, member, role = 'editor') => db.prepare("INSERT INTO workspace_members (workspace_id, user_id, email, role, status, accepted_at) VALUES (?, ?, ?, ?, 'active', datetime('now'))").run(u.ws, member.id, member.email, role);
  w.page = (u, name = 'Spring offer') => { db.exec(FUNNELS); const n = db.prepare('SELECT COUNT(*) c FROM funnel_sites').get().c + 1;
    return Number(db.prepare("INSERT INTO funnel_sites (user_id, project_id, name, slug, version, updated_at) VALUES (?, ?, ?, ?, 'v', '')").run(u.id, `p${n}`, name, `s${n}`).lastInsertRowid); };
  w.lead = (site, name, at = w.now) => db.prepare("INSERT INTO funnel_leads (site_id, page, form, fields, created_at) VALUES (?, 'index', 'f', ?, ?)")
    .run(site, JSON.stringify(name === null ? [{ name: 'email', type: 'email', label: 'Email', value: 'someone@example.com' }] : [{ name: 'name', type: 'text', label: 'Name', value: name }, { name: 'email', type: 'email', label: 'Email', value: 'someone@example.com' }]), new Date(at).toISOString());
  w.post = (u, over = {}) => { const p = { workspace_id: null, author_id: u.id, platform: 'Instagram', account: '@shop', text: 'Winter sale starts today', status: 'draft', date: '2026-12-23', time: '09:00', ...over };
    return Number(db.prepare(`INSERT INTO posts (user_id, ${Object.keys(p).join(', ')}) VALUES (?, ${Object.keys(p).map(() => '?').join(', ')})`).run(u.id, ...Object.values(p)).lastInsertRowid); };
  w.key = (email) => db.prepare('SELECT * FROM mail_people WHERE email = ?').get(email);
  return w;
}
const to = (w) => w.smtp.mails.map((m) => m.to);

test('a new lead gives one mail with the name, the page and a link to the app, and only once', async (t) => {
  const w = await setup(t), u = await w.user('owner@example.com'), site = w.page(u);
  w.lead(site, 'Too early', w.now - HOUR);
  await w.set(u, { kinds: { lead: true }, brand: 'North Studio', color: 'teal' });
  await w.tick(1);
  assert.equal(w.smtp.mails.length, 0, 'a lead from before is not mailed');
  w.lead(site, 'Sara Khan');
  w.lead(site, null);
  await w.tick(1); await w.tick(1); await w.tick(60);
  assert.deepEqual(w.smtp.mails.map((m) => m.subject), ['New lead: Sara Khan, Spring offer', 'New lead: Somebody without a name, Spring offer']);
  const [mail] = w.smtp.mails;
  assert.equal(mail.to, 'owner@example.com');
  assert.match(mail.text, /Name: Sara Khan\nPage: Spring offer\nTime: 23 Dec, 15:01/);
  assert.match(mail.text, /Open the lead: https:\/\/app\.example\.com\/#sites/);
  assert.match(mail.html, /North Studio/);
  assert.match(mail.html, /background:#0f766e/);
  assert.doesNotMatch(mail.html, /<img|url\(|<script|<link/i);
  assert.match(mail.html, /prefers-color-scheme:dark/);
  assert.doesNotMatch(mail.text + mail.html, /someone@example\.com/, 'the other answers stay in the app');
  assert.equal(w.db.prepare("SELECT COUNT(*) n FROM mail_outbox WHERE html != '' OR text != ''").get().n, 0, 'the words are deleted after sending');
  assert.equal(w.db.prepare("SELECT COUNT(*) n FROM mail_events WHERE data != '{}'").get().n, 0);
});

test('leads can be collected: one mail an hour, and many leads at once never become many mails', async (t) => {
  const w = await setup(t), u = await w.user('owner@example.com'), site = w.page(u);
  await w.set(u, { kinds: { lead: true }, lead_mode: 'hour' });
  w.lead(site, 'One'); await w.tick(1);
  w.lead(site, 'Two'); await w.tick(10);
  w.lead(site, 'Three'); await w.tick(10);
  assert.equal(w.smtp.mails.length, 1);
  await w.tick(41);
  assert.equal(w.smtp.mails.length, 2);
  assert.equal(w.smtp.mails[1].subject, '2 new leads from Spring offer');
  assert.match(w.smtp.mails[1].text, /- Three\n {2}Spring offer, .*\n- Two/);
  await w.set(u, { lead_mode: 'each' });
  w.now += 2 * HOUR;
  for (let i = 0; i < 30; i++) w.lead(site, `Lead ${i}`);
  await w.tick(1);
  assert.equal(w.smtp.mails.length, 3);
  assert.equal(w.smtp.mails[2].subject, '30 new leads from Spring offer');
  assert.match(w.smtp.mails[2].text, /And 10 more in OmniSocial/);
});

test('text from a lead stays text: no HTML, no extra header', async (t) => {
  const w = await setup(t), u = await w.user('owner@example.com'), site = w.page(u, 'Offer\r\nBcc: page@example.com');
  await w.set(u, { kinds: { lead: true } });
  w.lead(site, '<img src=x onerror=alert(1)>"\r\nBcc: other@example.com\r\n\r\n<b>hi</b>\u2028\u202Etxt');
  w.lead(site, 'سارہ خان، '.repeat(20));
  await w.tick(1);
  assert.deepEqual(to(w), ['owner@example.com', 'owner@example.com']);
  for (const m of w.smtp.mails) {
    assert.deepEqual(Object.keys(m.headers).sort(), ['auto-submitted', 'content-type', 'date', 'from', 'list-unsubscribe', 'list-unsubscribe-post', 'message-id', 'mime-version', 'subject', 'to']);
    assert.ok(Object.values(m.headers).every((v) => v.length === 1));
    assert.ok(m.raw.split('\r\n').every((line) => line.length < 990));
  }
  const [bad, urdu] = w.smtp.mails;
  assert.doesNotMatch(bad.html, /<img|<b>|onerror=alert\(1\)>/);
  assert.match(bad.html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(bad.subject, /[\r\n\u202E\u2028]/);
  assert.match(urdu.subject, /^New lead: سارہ خان/);
});

test('without a mail account nothing is sent and the missing keys are named', async (t) => {
  const w = await setup(t, { env: { SMTP_HOST: '', SMTP_USER: '', SMTP_PASS: '', COMPANY_EMAIL: '', OMNI_PUBLIC_ORIGIN: '' } }), u = await w.user('owner@example.com');
  const r = await w.call('GET', `/api/mail/settings?workspace_id=${u.ws}`, { token: u.token });
  assert.deepEqual(r.json.account.missing, ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'COMPANY_EMAIL', 'OMNI_PUBLIC_ORIGIN']);
  assert.equal(r.json.account.ready, false);
  assert.equal((await w.call('PUT', '/api/mail/settings', { token: u.token, body: { workspace_id: u.ws, kinds: { lead: true } } })).json.code, 'no_account');
  assert.equal((await w.call('POST', '/api/mail/test', { token: u.token, body: { workspace_id: u.ws } })).json.code, 'no_account');
  assert.deepEqual(await w.tick(1), []);
  assert.equal(M.account({ SMTP_HOST: 'm.example.com', SMTP_USER: 'a@example.com', OMNI_PUBLIC_ORIGIN: 'https://s.example.com' }).missing.join(), 'SMTP_PASS');
  assert.equal(M.account({ SMTP_HOST: 'm.example.com', COMPANY_EMAIL: 'a@example.com', OMNI_PUBLIC_ORIGIN: 'http://s.example.com' }).missing.join(), 'OMNI_PUBLIC_ORIGIN', 'links in a mail need https');
  assert.doesNotMatch(JSON.stringify(M.account({ SMTP_HOST: 'm.example.com', SMTP_PASS: 'secret-word' })), /secret-word/);
});

test('only the owner can see and change the e-mails, and nobody without a login', async (t) => {
  const w = await setup(t), u = await w.user('owner@example.com'), admin = await w.user('admin@example.com');
  w.join(u, admin, 'admin');
  for (const [method, url, body] of [['GET', `/api/mail/settings?workspace_id=${u.ws}`], ['PUT', '/api/mail/settings', { workspace_id: u.ws, kinds: { lead: true } }], ['POST', '/api/mail/people', { workspace_id: u.ws, email: 'x@example.com' }],
    ['POST', '/api/mail/test', { workspace_id: u.ws }], ['POST', '/api/mail/report/send', { workspace_id: u.ws }], ['GET', `/api/mail/report/preview?workspace_id=${u.ws}`]]) {
    assert.equal((await w.call(method, url, { body })).status, 401, url);
    assert.equal((await w.call(method, url, { body, token: admin.token })).status, 403, url);
  }
  assert.equal(w.smtp.mails.length, 0);
  assert.equal((await w.call('PUT', '/api/mail/settings', { token: u.token, body: { workspace_id: u.ws, to: 'x@example.com' } })).status, 400);
  for (const path of ['/api/mail/settings', '/api/mail/report/preview', '/api/mail/people/4', '/api/mail/people/4/ask', '/api/mail/report/send']) {
    const method = { '/api/mail/settings': 'PUT', '/api/mail/report/preview': 'GET', '/api/mail/people/4': 'DELETE' }[path] || 'POST';
    const res = await fetch(w.base + path, { method: 'OPTIONS', headers: { origin: 'http://localhost:3000', 'access-control-request-method': method, 'access-control-request-headers': 'authorization, content-type' } });
    assert.equal(res.status, 204, path);
  }
});

test('an address the server has not checked must confirm first, then the waiting mail comes', async (t) => {
  const w = await setup(t), u = await w.user('owner@example.com', 'Asma', false), site = w.page(u);
  let s = await w.set(u, { kinds: { lead: true } });
  assert.equal(s.people[0].state, 'new');
  w.lead(site, 'Sara'); await w.tick(1);
  assert.equal(w.smtp.mails.length, 0);
  const r = await w.call('POST', '/api/mail/test', { token: u.token, body: { workspace_id: u.ws } });
  assert.deepEqual([r.json.result.state, r.json.result.confirm, r.json.people[0].state], ['sent', true, 'asked']);
  const link = new URL(/https:\/\/social\.example\.com\/mail\/confirm\/[a-f0-9]+/.exec(w.smtp.mails[0].text)[0]).pathname;
  assert.match((await w.call('GET', link)).text, /<button class="main">Confirm</);
  await w.tick(1);
  assert.equal(w.smtp.mails.length, 1, 'opening the page is not a yes');
  assert.equal((await w.call('POST', link)).status, 200);
  await w.tick(1);
  assert.equal(w.smtp.mails[1].subject, 'New lead: Sara, Spring offer');
  assert.equal((await w.call('POST', `${link.slice(0, -1)}${link.endsWith('0') ? '1' : '0'}`)).status, 404);
  // A new sign-in address is a new address.
  w.db.prepare("UPDATE users SET email = 'new@example.com' WHERE id = ?").run(u.id);
  w.lead(site, 'Bilal'); await w.tick(1);
  assert.equal(w.smtp.mails.length, 2);
});

test('a client address gets the report only after the person confirmed, and asking has a limit', async (t) => {
  const w = await setup(t), u = await w.user('owner@example.com');
  const add = (email) => w.call('POST', '/api/mail/people', { token: u.token, body: { workspace_id: u.ws, email } });
  for (const bad of ['', 'nope', 'a@b', 'a@example.com\r\nBcc: b@example.com', 'a@example.com, b@example.com', '<a@example.com>', 'a b@example.com']) assert.equal((await add(bad)).status, 400, bad);
  assert.equal((await add('owner@example.com')).status, 409);
  await w.set(u, { brand: 'Buy at www.example.com', time_zone: 'Europe/Berlin' });
  assert.equal((await add('Client@Example.com')).json.result.state, 'sent');
  assert.equal(w.smtp.mails[0].to, 'client@example.com');
  assert.doesNotMatch(w.smtp.mails[0].subject + w.smtp.mails[0].text, /www\.example\.com/, 'a workspace name cannot carry a link to a stranger');
  assert.equal((await add('client@example.com')).status, 409);
  const id = w.key('client@example.com').id;
  w.post(u, { status: 'posted', date: '2026-12-22' });
  let sent = await w.call('POST', '/api/mail/report/send', { token: u.token, body: { workspace_id: u.ws } });
  assert.deepEqual(sent.json.results.map((r) => r.email), ['owner@example.com']);
  await w.call('POST', new URL(/https:\S+\/mail\/confirm\/\S+/.exec(w.smtp.mails[0].text)[0]).pathname);
  sent = await w.call('POST', '/api/mail/report/send', { token: u.token, body: { workspace_id: u.ws } });
  assert.deepEqual(sent.json.results.map((r) => [r.email, r.state]), [['owner@example.com', 'sent'], ['client@example.com', 'sent']]);
  const mail = w.smtp.mails.at(-1);
  assert.doesNotMatch(mail.text, /app\.example\.com/, 'a client has no login, so no button');
  assert.equal((await w.call('PUT', `/api/mail/people/${id}`, { token: u.token, body: { workspace_id: u.ws, notices: true } })).status, 400);
  // Three questions a day to one address, also when the workspace is another one.
  const v = await w.user('second@example.com');
  for (const [who, expected] of [[v, 200], [await w.user('third@example.com'), 200], [await w.user('fourth@example.com'), 429]]) {
    assert.equal((await w.call('POST', '/api/mail/people', { token: who.token, body: { workspace_id: who.ws, email: 'client@example.com' } })).status, expected);
  }
});

test('the stop link works without a login, for one kind or for all, and by one click in the mail program', async (t) => {
  const w = await setup(t), u = await w.user('owner@example.com'), site = w.page(u);
  await w.set(u, { kinds: { lead: true, review: true } });
  w.lead(site, 'Sara'); await w.tick(1);
  const mail = w.smtp.mails[0], link = new URL(/<(.*)>/.exec(mail.headers['list-unsubscribe'][0])[1]).pathname;
  assert.equal(mail.headers['list-unsubscribe-post'][0], 'List-Unsubscribe=One-Click');
  assert.ok(mail.text.includes(link) && mail.html.includes(link));
  const page = await w.call('GET', link);
  assert.match(page.text, /Stop mails about new leads/);
  assert.match(page.headers.get('content-security-policy'), /default-src 'none'/);
  w.lead(site, 'Still on'); await w.tick(1);
  assert.equal(w.smtp.mails.length, 2, 'a program that only opens the link stops nothing');
  assert.equal((await w.call('POST', link, { body: 'List-Unsubscribe=One-Click', type: 'application/x-www-form-urlencoded' })).status, 200);
  w.lead(site, 'Bilal'); await w.tick(1);
  assert.equal(w.smtp.mails.length, 2);
  assert.deepEqual((await w.call('GET', `/api/mail/settings?workspace_id=${u.ws}`, { token: u.token })).json.people[0].stopped, ['lead']);
  await w.call('POST', link.replace('/stop/', '/start/'));
  w.lead(site, 'Hina'); await w.tick(1);
  assert.equal(w.smtp.mails[2].subject, 'New lead: Hina, Spring offer');
  await w.call('POST', link.replace(/lead$/, 'all'));
  assert.equal((await w.call('POST', '/api/mail/test', { token: u.token, body: { workspace_id: u.ws } })).json.code, 'stopped');
  assert.equal((await w.call('POST', '/api/mail/start', { token: u.token, body: { workspace_id: u.ws } })).json.people[0].state, 'ok');
  assert.equal((await w.call('POST', '/mail/stop/abc/lead')).status, 404);
  assert.equal((await w.call('POST', link.replace(/lead$/, 'constructor'))).status, 404);
});

test('a client who said never again is not asked again, also after being removed from the list', async (t) => {
  const w = await setup(t), u = await w.user('owner@example.com'), body = { workspace_id: u.ws, email: 'client@example.com' };
  await w.call('POST', '/api/mail/people', { token: u.token, body });
  const row = w.key('client@example.com');
  await w.call('POST', `/mail/stop/${row.stop_key}/all`);
  assert.equal((await w.call('DELETE', `/api/mail/people/${row.id}`, { token: u.token, body: { workspace_id: u.ws } })).json.people.length, 1);
  assert.equal((await w.call('POST', '/api/mail/people', { token: u.token, body })).status, 409);
  assert.equal(w.smtp.mails.length, 1);
});

test('a refused address does not stop the others', async (t) => {
  const w = await setup(t), u = await w.user('owner@example.com'), bad = await w.user('bad@example.com'), good = await w.user('good@example.com'), site = w.page(u);
  w.join(u, bad); w.join(u, good);
  let s = await w.set(u, { kinds: { lead: true } });
  for (const p of s.people.filter((x) => !x.me)) await w.call('PUT', `/api/mail/people/${p.id}`, { token: u.token, body: { workspace_id: u.ws, notices: true } });
  w.smtp.refuse.set('bad@example.com', '550 no such user');
  for (let i = 0; i < 4; i++) { w.lead(site, `Lead ${i}`); await w.tick(1); }
  assert.deepEqual(to(w).filter((x) => x === 'good@example.com').length, 4);
  assert.deepEqual(to(w).filter((x) => x === 'owner@example.com').length, 4);
  assert.equal(w.db.prepare("SELECT COUNT(*) n FROM mail_outbox WHERE email = 'bad@example.com' AND state = 'refused'").get().n, 3, 'after three refusals the address rests');
  s = await w.set(u, {});
  assert.equal(s.people.find((p) => p.email === 'bad@example.com').state, 'refused');
});

test('a mail account that fails keeps the mails, and they go out once it works', async (t) => {
  const w = await setup(t), u = await w.user('owner@example.com'), site = w.page(u);
  await w.set(u, { kinds: { lead: true } });
  w.smtp.badLogin = true;
  w.lead(site, 'One'); w.lead(site, 'Two');
  await w.tick(1);
  assert.equal(w.smtp.tries, 1, 'the second mail does not knock on a closed door');
  const s = await w.set(u, {});
  assert.match(s.recent[1].error, /did not take the mail/);
  assert.doesNotMatch(JSON.stringify(w.db.prepare('SELECT * FROM mail_outbox').all()), new RegExp(Buffer.from('fake-word').toString('base64')));
  w.smtp.badLogin = false;
  await w.tick(5); await w.tick(5);
  assert.deepEqual(w.smtp.mails.map((m) => m.subject), ['New lead: One, Spring offer', 'New lead: Two, Spring offer']);
});

test('no mail twice: after a broken line, after a crash, and with two servers on one database', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-mail-')), file = path.join(dir, 'a.db');
  const w = await setup(t, { file }), u = await w.user('owner@example.com'), site = w.page(u);
  await w.set(u, { kinds: { lead: true } });
  const second = openDb(file);
  t.after(() => second.close());
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  for (let i = 0; i < 5; i++) w.lead(site, `Lead ${i}`);
  w.now += MIN;
  await Promise.all([M.tick(w.db, { env: w.env, now: new Date(w.now) }), M.tick(second, { env: w.env, now: new Date(w.now) })]);
  assert.equal(new Set(w.smtp.mails.map((m) => m.subject)).size, 5);
  assert.equal(w.smtp.mails.length, 5);
  // The server stops while sending: the row stays claimed.
  w.now += 2 * HOUR; w.lead(site, 'Crash'); w.now += MIN;
  const hang = M.tick(w.db, { env: w.env, now: new Date(w.now), mailer: () => new Promise(() => {}) });
  await new Promise((done) => setTimeout(done, 20));
  assert.equal(second.prepare("SELECT COUNT(*) n FROM mail_outbox WHERE state = 'sending'").get().n, 1);
  for (const minutes of [1, 15, 60]) { w.now += minutes * MIN; await M.tick(second, { env: w.env, now: new Date(w.now) }); }
  assert.equal(w.smtp.mails.length, 5);
  assert.equal(second.prepare("SELECT state FROM mail_outbox ORDER BY id DESC LIMIT 1").get().state, 'unknown');
  void hang;
  // The line breaks after the whole mail went over: it arrived, so it is not sent again.
  w.smtp.breakAfterData = true; w.lead(site, 'Broken line');
  for (const minutes of [1, 15, 60]) { w.now += minutes * MIN; await M.tick(second, { env: w.env, now: new Date(w.now) }); }
  assert.equal(w.smtp.mails.length, 6);
});

test('posts that need a hand, logins that end, approvals and client answers', async (t) => {
  const w = await setup(t), u = await w.user('owner@example.com'), writer = await w.user('writer@example.com', 'Omar');
  w.join(u, writer);
  await w.set(u, { kinds: { post: true, login: true, approval: true, review: true }, time_zone: 'Asia/Karachi' });
  const at = () => new Date(w.now).toISOString().replace('T', ' ').slice(0, 23), queue = (post, state, detail) => w.db.prepare("INSERT INTO publish_queue (user_id, post_id, due_at, state, detail, processed_at) VALUES (?, ?, '', ?, ?, ?)").run(u.id, post, state, detail, at());
  w.now += MIN;
  queue(w.post(u, { status: 'ready' }), 'failed', 'The token is not valid.');
  queue(w.post(u, { status: 'ready', platform: 'TikTok', text: 'Behind the scenes' }), 'copy_paste', 'No publishing API key is configured. Publish manually.');
  const link = (platform, handle, days, extra = {}) => { const c = { workspace_id: u.ws, platform, handle, status: 'connected', token_expires_at: new Date(w.now + days * DAY).toISOString(), connected_at: at(), ...extra };
    return w.db.prepare(`INSERT INTO social_connections (${Object.keys(c).join(', ')}) VALUES (${Object.keys(c).map(() => '?').join(', ')})`).run(...Object.values(c)); };
  link('Instagram', '@shop', 5); link('Facebook Page', 'Shop', 30); link('YouTube', '@tv', 1, { refresh_token_enc: 'x' }); link('Threads', '@old', 90, { status: 'reconnect_needed' });
  const review = w.post(u, { workspace_id: u.ws, author_id: writer.id, status: 'review', text: 'New arrivals', updated_at: at() });
  w.post(u, { workspace_id: u.ws, author_id: u.id, status: 'review', text: 'My own post', updated_at: at() });
  const share = Number(w.db.prepare("INSERT INTO share_links (post_id, user_id, token_hash, expires_at) VALUES (?, ?, 'h', '2027-01-01')").run(review, u.id).lastInsertRowid);
  w.db.prepare("INSERT INTO share_comments (share_id, name, body, decision, created_at) VALUES (?, 'Lena <b>', 'Please use the <i>red</i> one', 'changes', ?)").run(share, at());
  await w.tick(1);
  const by = Object.fromEntries(w.smtp.mails.map((m) => [m.subject, m]));
  assert.deepEqual(Object.keys(by).sort(), ['2 accounts must be connected again', '2 posts need you', 'Lena <b> asked for changes', 'Waiting for approval: Instagram @shop'].sort());
  assert.match(by['2 posts need you'].text, /- Winter sale starts today\n {2}Instagram @shop, 23 Dec, 09:00\n {2}The token is not valid\./);
  assert.match(by['2 accounts must be connected again'].text, /Instagram @shop\n {2}The login ends on 28 Dec, 15:01/);
  assert.match(by['2 accounts must be connected again'].text, /Threads @old\n {2}The login has ended/);
  assert.doesNotMatch(by['2 accounts must be connected again'].text, /YouTube|Facebook/);
  assert.match(by['Waiting for approval: Instagram @shop'].text, /New arrivals[\s\S]*Sent by Omar/);
  assert.doesNotMatch(by['Waiting for approval: Instagram @shop'].text, /My own post/);
  assert.match(by['Lena <b> asked for changes'].text, /“Please use the <i>red<\/i> one”/);
  assert.doesNotMatch(by['Lena <b> asked for changes'].html, /<i>red|Lena <b>/);
  await w.tick(20); await w.tick(24 * 60);
  assert.equal(w.smtp.mails.length, 4, 'each thing is told once');
  w.db.prepare("UPDATE posts SET status = 'draft' WHERE id = ?").run(review); await w.tick(20);
  w.db.prepare("UPDATE posts SET status = 'review', updated_at = ? WHERE id = ?").run(at(), review); await w.tick(20);
  assert.equal(w.smtp.mails.length, 5, 'a post that comes back to review is a new question');
});

test('the report goes out at the chosen time of the chosen time zone, once, and moves on', async (t) => {
  const w = await setup(t), u = await w.user('owner@example.com');
  w.post(u, { status: 'posted', date: '2026-12-22', result_reach: 1200, result_saves: 14, result_clicks: 9 });
  let s = await w.set(u, { brand: 'North Studio', time_zone: 'Europe/Berlin', report: { on: true, cadence: 'weekly', weekday: 5, time: '08:30' } });
  assert.equal(s.report.next_at, '2026-12-25T07:30:00.000Z');
  w.now = Date.parse('2026-12-25T07:29:00Z'); await w.tick();
  assert.equal(w.smtp.mails.length, 0);
  await Promise.all([w.tick(1), w.tick()]); await w.tick(1);
  assert.equal(w.smtp.mails.length, 1);
  const mail = w.smtp.mails[0];
  assert.equal(mail.subject, 'North Studio: weekly report, 19 Dec to 25 Dec 2026');
  assert.match(mail.text, /In the last 7 days you published 1 post \(0 in the 7 days before\)\./);
  assert.match(mail.text, /Winter sale starts today \(Instagram\): Date 22 Dec, Reach 1,200, Saves 14, Clicks 9/);
  s = await w.set(u, {});
  assert.equal(s.report.next_at, '2027-01-01T07:30:00.000Z');
  assert.equal(s.report.last.count, 1);
  assert.equal((await w.set(u, { report: { cadence: 'monthly', monthday: 28, time: '09:00' } })).report.next_at, '2026-12-28T08:00:00.000Z');
  // Two weeks without a server give one report, not two.
  w.now = Date.parse('2027-03-01T00:00:00Z'); await w.tick(); await w.tick(1);
  assert.equal(w.smtp.mails.length, 1, 'nothing was posted for two months, so there is nothing to report');
  assert.equal((await w.set(u, {})).report.last.reason, 'empty');
  assert.equal((await w.set(u, { report: { on: false } })).report.next_at, null);
  for (const report of [{ weekday: 9 }, { monthday: 31 }, { time: '25:00' }, { cadence: 'daily' }, { to: 'x@example.com' }]) assert.equal((await w.call('PUT', '/api/mail/settings', { token: u.token, body: { workspace_id: u.ws, report } })).status, 400);
});

test('summer time does not move the clock of the report', () => {
  const r = { cadence: 'weekly', weekday: 7, time: '09:00' };
  assert.equal(M.nextReportAt(r, 'Europe/Berlin', Date.parse('2027-03-22T00:00:00Z')), '2027-03-28T07:00:00.000Z');
  assert.equal(M.nextReportAt(r, 'Europe/Berlin', Date.parse('2027-03-15T00:00:00Z')), '2027-03-21T08:00:00.000Z');
  assert.equal(M.nextReportAt(r, 'Asia/Karachi', Date.parse('2027-03-21T04:00:00Z')), '2027-03-28T04:00:00.000Z');
});

test('the scheduler sends them, and a workspace that was deleted takes its mails along', async (t) => {
  const w = await setup(t), u = await w.user('owner@example.com'), site = w.page(u);
  await w.set(u, { kinds: { lead: true } });
  w.lead(site, 'Sara');
  await runOnce(w.db, w.env, new Date(w.now + MIN), {});
  assert.equal(w.smtp.mails.length, 1);
  const own = (await w.call('GET', '/api/auth/export', { token: u.token })).json;
  assert.equal(own.mail_addresses[0].email, 'owner@example.com');
  assert.equal((await w.call('DELETE', '/api/auth/me', { token: u.token, body: { password: 'Password123!' } })).status, 200);
  for (const table of ['mail_settings', 'mail_people', 'mail_events', 'mail_outbox']) assert.equal(w.db.prepare(`SELECT COUNT(*) n FROM ${table}`).get().n, 0, table);
});

test('the older report route follows the same rules', async (t) => {
  const w = await setup(t), u = await w.user('owner@example.com'), admin = await w.user('admin@example.com');
  w.join(u, admin, 'admin');
  w.post(u, { status: 'posted', date: new Date().toISOString().slice(0, 10) });
  const plan = (who, email) => w.call('POST', '/api/complete/reports/schedule', { token: who.token, body: { workspaceId: u.ws, email, cadence: 'weekly' } });
  assert.equal((await plan(u, 'stranger@example.com')).json.code, 'address_not_confirmed');
  assert.equal((await plan(admin, 'admin@example.com')).json.code, 'owner_only');
  assert.equal((await plan(u, 'owner@example.com')).status, 200);
  w.db.prepare("UPDATE complete_report_schedules SET next_run_at = '2026-01-01T00:00:00.000Z'").run();
  w.db.prepare("INSERT INTO complete_report_schedules (id, workspace_id, email, enabled, next_run_at, data, created_at, updated_at) SELECT 'old1', workspace_id, 'stranger@example.com', 1, next_run_at, data, created_at, updated_at FROM complete_report_schedules").run();
  const mail = await M.dispatchOld(w.db, u.ws, { env: w.env });
  assert.deepEqual(mail.map((m) => [m.email, m.sent, m.code]).sort(), [['owner@example.com', true, undefined], ['stranger@example.com', false, 'address_not_confirmed']]);
  assert.deepEqual(await M.dispatchOld(w.db, u.ws, { env: w.env }), []);
  assert.deepEqual(to(w), ['owner@example.com']);
});
