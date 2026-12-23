'use strict';
/* Team approval, delivery check and the shared do-not-contact list: the real screens' code (app.js and its modules)
   against the real server with an in-memory database. No request leaves this machine. */
process.env.OMNI_QUIET_LOG = '1';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { randomBytes } = require('node:crypto');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { signToken } = require('../src/auth');
const { loadKey, encryptToken } = require('../src/crypto-box');
const { runOnce } = require('../src/scheduler');
const { loadApp, ROOT } = require('./app-sandbox');

const PEOPLE = { owner: 1, admin: 2, editor: 3, editor2: 4, viewer: 5, outsider: 6 };
const mail = (who) => `${who}@example.invalid`;

async function studio(t) {
  const db = openDb(':memory:'), secret = 'fixture-only-team-decisions', key = loadKey(randomBytes(32).toString('hex'), secret), sent = [];
  for (const [who, id] of Object.entries(PEOPLE)) db.prepare("INSERT INTO users(id,email,password_hash) VALUES(?,?,'x')").run(id, mail(who));
  db.exec("INSERT INTO workspaces(id,name,owner_id) VALUES(1,'Studio',1)");
  for (const [who, role] of [['owner', 'owner'], ['admin', 'admin'], ['editor', 'editor'], ['editor2', 'editor'], ['viewer', 'viewer']])
    db.prepare("INSERT INTO workspace_members(workspace_id,user_id,email,role,status) VALUES(1,?,?,?,'active')").run(PEOPLE[who], mail(who), role);
  db.prepare("INSERT INTO social_connections(workspace_id,connected_by,provider,platform,handle,status,access_token_enc,external_account_id) VALUES(1,1,'direct','Telegram Channel','@studio','connected',?,'7')")
    .run(encryptToken(JSON.stringify({ botToken: '123456789:fixture_only_channel_token_12345', chatId: '@studio' }), key));
  // The platform takes the post and never answers: that is an unclear delivery.
  const platform = async (_url, init) => { sent.push(JSON.parse(init.body).text); throw Object.assign(new Error('Synthetic timeout'), { name: 'TimeoutError' }); };
  const app = createApp(db, { jwtSecret: secret, fetchImpl: platform });
  const server = await new Promise((ok) => { const s = app.listen(0, '127.0.0.1', () => ok(s)); });
  t.after(async () => { server.closeAllConnections?.(); await new Promise((ok) => server.close(ok)); db.close(); });
  const url = 'http://127.0.0.1:' + server.address().port, token = (who) => signToken({ sub: PEOPLE[who] }, secret);
  const api = async (who, method, at, body) => {
    const r = await fetch(url + at, { method, headers: { Authorization: 'Bearer ' + token(who), 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { status: r.status, body: await r.json() };
  };
  const post = async (who, fields = {}) => {
    const r = await api(who, 'POST', '/api/posts', { platform: 'Telegram Channel', account: '@studio', workspace_id: 1, timezone: 'UTC', date: '2099-02-15', time: '12:00', text: 'First text', status: 'review', ...fields });
    assert.equal(r.status, 201, JSON.stringify(r.body));
    return r.body.id;
  };
  const unclear = async (text) => {
    const now = new Date(), due = new Date(now - 5 * 60000).toISOString();
    const id = await post('owner', { text, status: 'ready', date: due.slice(0, 10), time: due.slice(11, 16) });
    await runOnce(db, {}, now, { tokenKey: key, fetchImpl: platform, lookupImpl: async () => [{ address: '149.154.167.220', family: 4 }], processPlugs: false, processAutomations: false, processWorkflows: false, pollRss: false, processDigests: false });
    return id;
  };
  return { db, url, token, api, post, unclear, sent, row: (id) => db.prepare('SELECT * FROM posts WHERE id=?').get(id) };
}

/* The parts of a dialog these modules use, made from the HTML they write. */
function fakeDialog(options) {
  const parts = [];
  const make = (tag, attrs) => {
    const on = {};
    const el = { tag, id: attrs.id || '', name: attrs.name || '', value: attrs.value || '', dataset: { vote: attrs['data-vote'] }, hidden: 'hidden' in attrs, disabled: 'disabled' in attrs, checked: false, textContent: '', attrs,
      focus() {}, setAttribute(k, v) { attrs[k] = v; }, addEventListener(type, fn) { (on[type] ||= []).push(fn); },
      querySelectorAll: () => parts.filter((x) => x.dataset.vote),
      async fire(type) { for (const fn of on[type] || []) await fn({ key: '', preventDefault() {} }); } };
    parts.push(el); return el;
  };
  for (const [, tag, raw] of options.body.matchAll(/<(\w+)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*>/g))
    make(tag, Object.fromEntries([...raw.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map(([, k, v]) => [k, v ?? ''])));
  const error = make('p', { class: 'field-error' });
  const all = (s) => s.split(',').flatMap((one) => one === '#ta-votes button' || one === '[data-vote]' ? parts.filter((x) => x.dataset.vote)
    : one.startsWith('#') ? parts.filter((x) => x.id === one.slice(1))
      : one.startsWith('[name="dc-found"]') ? parts.filter((x) => x.name === 'dc-found' && (!one.endsWith(':checked') || x.checked)) : one === '.field-error' ? [error] : []);
  const dlg = { title: options.title, body: options.body, error, isConnected: true, classList: { add() {} }, querySelectorAll: all, querySelector: (s) => all(s)[0] || null,
    close() { this.isConnected = false; }, vote: (v) => parts.find((x) => x.dataset.vote === v),
    async save() { const r = await options.onOk(dlg); if (typeof r === 'string') error.textContent = r; else if (r !== false) dlg.close(); return r; } };
  options.wire?.(dlg);
  return dlg;
}

const until = async (check, what) => { for (let i = 0; i < 300; i++) { const v = await check(); if (v) return v; await new Promise((ok) => setTimeout(ok, 10)); } assert.fail('Never happened: ' + what); };

/* One person in one browser. storage: what this browser had saved before. */
function browser(s, who, { storage = {}, network } = {}) {
  const app = loadApp({ fetch: network || fetch, storage: { 'sm-demo-off': '1', 'sm-backend': { url: s.url, email: mail(who), token: s.token(who) }, 'sm-local-owner': s.url + '|' + mail(who), ...storage } });
  const dialogs = [], confirms = [];
  app.ctx.__dialog = (o) => { const d = fakeDialog(o); dialogs.push(d); return d; };
  app.ctx.__ask = (m) => void confirms.push(m);
  app.run('postDialog=(o)=>__dialog(o);{const real=askDialog;askDialog=async(...a)=>{__ask(typeof a[0]==="string"?a[0]:JSON.stringify(a[0]));return real(...a);};}');
  for (const file of ['team-approval.js', 'delivery-check.js', 'outreach-stops.js']) app.run(fs.readFileSync(path.join(ROOT, file), 'utf8'));
  const local = (id) => app.run('posts').find((p) => p.server_id === id);
  return { ...app, dialogs, confirms, local,
    dialog: () => dialogs.filter((d) => d.isConnected).at(-1),
    load: async () => { await app.run('loadWorkspaces()'); await app.run('mergeTeamPosts()'); await app.run('loadPublishQueue()'); },
    card: (id) => app.run(`postHTML(posts.find(p=>p.server_id===${id}),false,true)`),
    press: (action, id) => app.fire('omni-post-part', { detail: { action, id } }),
    stops: () => app.run('outStopRows().map(x=>x.brand)').sort() };
}
const bellTitles = (b) => b.run('notifItems().needs.map(x=>x.title)');
const openReview = async (b, id) => { b.press('team-review', b.local(id).id); const d = await until(() => b.dialog(), 'the review dialog'); await until(() => d.querySelector('#ta-line').textContent, 'the opinions'); return d; };

test('Review: an owner or admin approves, asks for changes, and the note shows on the post', async (t) => {
  const s = await studio(t), first = await s.post('editor'), second = await s.post('editor', { text: 'Second text' }), b = browser(s, 'admin');
  await b.load();
  assert.match(b.card(first), />Review<\/button>/);
  assert.doesNotMatch(b.run(`postHTML(posts[0],false,false)`), /team-review/, 'Today keeps its own look');

  const d = await openReview(b, first);
  assert.match(d.body, /First text/);
  await d.querySelector('#ta-changes').fire('click');
  assert.match(d.error.textContent, /few plain words/);
  assert.equal(s.row(first).status, 'review');
  d.querySelector('#ta-note').value = ' Use the\nnew logo ';
  await d.querySelector('#ta-changes').fire('click');
  assert.equal(s.row(first).status, 'draft');
  assert.match(b.card(first), /Changes asked for: Use the new logo/);

  await (await openReview(b, second)).querySelector('#ta-approve').fire('click');
  assert.equal(s.row(second).status, 'ready');
  assert.equal(s.row(second).approved_by, PEOPLE.admin);
  assert.equal(b.local(second).status, 'ready');
});

test('Review: a text that changed meanwhile is never approved, the new one is shown', async (t) => {
  const s = await studio(t), id = await s.post('editor'), b = browser(s, 'owner');
  await b.load();
  const d = await openReview(b, id);
  assert.equal((await s.api('editor', 'PUT', '/api/posts/' + id, { text: 'Other text' })).status, 200);
  await d.querySelector('#ta-approve').fire('click');
  assert.equal(s.row(id).status, 'review');
  assert.equal(d.isConnected, false);
  assert.match(b.dialog().body, /changed after you opened it[\s\S]*Other text/);
});

test('Review: missing date and past time are asked about first', async (t) => {
  const s = await studio(t), noDate = await s.post('editor', { date: '', time: '' }), past = await s.post('editor', { date: '2020-01-01' }), b = browser(s, 'owner');
  await b.load();
  await (await openReview(b, noDate)).querySelector('#ta-approve').fire('click');
  assert.match(b.confirms.at(-1), /Add a date and a time/);
  assert.equal(s.row(noDate).status, 'review');
  b.dialog().close();
  const d = await openReview(b, past);
  await d.querySelector('#ta-approve').fire('click');
  assert.match(b.confirms.at(-1), /time of this post has passed/);
  assert.equal(s.row(past).status, 'review', 'Cancel approves nothing');
  b.answer(true);
  await d.querySelector('#ta-approve').fire('click');
  assert.equal(s.row(past).status, 'ready');
});

test('Review: an editor gives an opinion, a viewer and the author cannot decide', async (t) => {
  const s = await studio(t), id = await s.post('editor');
  const viewer = browser(s, 'viewer'); await viewer.load();
  assert.doesNotMatch(viewer.card(id), /team-review/);
  const author = browser(s, 'editor'); await author.load();
  const own = await openReview(author, id);
  assert.equal(own.querySelector('#ta-votes').hidden, true);
  assert.equal(own.querySelector('#ta-approve'), null);
  const mate = browser(s, 'editor2'); await mate.load();
  const d = await openReview(mate, id);
  assert.equal(d.querySelector('#ta-approve'), null);
  await d.vote('support').fire('click');
  assert.equal(d.querySelector('#ta-line').textContent, '1 person likes it');
  assert.equal(d.vote('support').attrs['aria-pressed'], 'true');
  assert.equal(s.row(id).status, 'review', 'an opinion decides nothing');
});

test('Two approvals: Ready opens after two people, "Change status" uses the same dialog, and a returned post can be edited', async (t) => {
  const s = await studio(t), id = await s.post('editor');
  assert.equal((await s.api('owner', 'PUT', '/api/workspaces/1/two-person-approval', { enabled: true })).status, 200);
  const b = browser(s, 'admin'); await b.load();
  assert.match(b.card(id), /Needs two approvals/);
  assert.equal(b.run(`OmniTeamApproval.take(${b.local(id).id},"ready")`), true);
  const d = await until(() => b.dialog(), 'the review dialog');
  await until(() => d.querySelector('#ta-line').textContent, 'the approvals');
  assert.equal(d.querySelector('#ta-approve').disabled, true);
  await d.vote('support').fire('click');
  assert.equal(d.querySelector('#ta-approve').disabled, true);
  d.close();
  const mate = browser(s, 'editor2'); await mate.load();
  await (await openReview(mate, id)).vote('support').fire('click');
  const again = await openReview(b, id);
  assert.equal(again.querySelector('#ta-line').textContent, '2 of 2 approvals');
  assert.equal(again.querySelector('#ta-approve').disabled, false);
  await again.querySelector('#ta-approve').fire('click');
  assert.equal(s.row(id).status, 'ready');
  assert.match(b.card(id), /Return to review/);

  b.answer(true);
  b.press('team-reopen', b.local(id).id);
  await until(() => s.row(id).status === 'review' && b.local(id).status === 'review', 'the post is back in review');
  assert.equal((await openReview(b, id)).querySelector('#ta-line').textContent, '0 of 2 approvals');
  const edited = await s.api('editor', 'PUT', '/api/posts/' + id, { text: 'Fixed text' });
  assert.equal(edited.status, 200, JSON.stringify(edited.body));
  await b.load();
  const p = b.local(id);
  assert.equal((await s.api('editor', 'PUT', '/api/posts/' + id, { text: 'Fixed again', history: JSON.stringify(p.history) })).status, 200, 'also with the history the app holds');
  assert.equal((await s.api('editor', 'PUT', '/api/posts/' + id, { history: JSON.stringify([{ at: '2026-01-01', what: 'x', revision: 'not an id' }]) })).status, 400);
});

test('Delivery check: an unclear delivery is held, offers no resend, and records what the person found', async (t) => {
  const s = await studio(t), there = await s.unclear('Post one'), missing = await s.unclear('Post two'), b = browser(s, 'owner');
  await b.load();
  const list = () => b.el('publish-queue').innerHTML;
  assert.equal((list().match(/Not confirmed/g) || []).length, 2);
  assert.equal((list().match(/Check delivery/g) || []).length, 2);
  assert.doesNotMatch(list(), /Requeue|delivery-verification-required/);
  assert.match(b.card(there), /Nobody knows yet if this post went out/);
  const bell = () => bellTitles(b);
  assert.equal(bell().filter((x) => /check if it went out/.test(x)).length, 2, 'the bell asks for a check too');
  assert.ok(!bell().some((x) => /was not published/.test(x)), 'the bell never says "not published" while nobody knows');

  const find = async (id, found, link) => {
    b.press('delivery-check', id);
    const d = await until(() => b.dialog(), 'the delivery dialog');
    if (!found) { await d.save(); return d; }
    const pick = d.querySelectorAll('[name="dc-found"]').find((x) => x.value === found);
    pick.checked = true; await pick.fire('change');
    if (link !== undefined) d.querySelector('#dc-link').value = link;
    await d.save();
    return d;
  };
  const empty = await find(there);
  assert.match(empty.error.textContent, /Choose what you found/); empty.close();
  const bad = await find(there, 'yes', 'http://t.me/studio/1');
  assert.match(bad.error.textContent, /https/); bad.close();
  assert.equal(s.row(there).status, 'ready');
  await find(there, 'yes', 'https://t.me/studio/1');
  assert.equal(s.row(there).status, 'posted');
  assert.equal(b.local(there).status, 'posted');
  await find(missing, 'no');
  assert.equal(s.row(missing).status, 'ready');
  assert.match(list(), /Requeue/, 'only the post that is not there can be sent again');
  assert.doesNotMatch(b.card(missing), /Nobody knows yet/);
  assert.ok(!bell().some((x) => /check if it went out/.test(x)));
  assert.equal(bell().filter((x) => /was not published/.test(x)).length, 1, 'now it is known for one post');
  assert.deepEqual(s.sent, ['Post one', 'Post two'], 'recording never sends');
});

test('Delivery check: an editor sees the hold but cannot settle it', async (t) => {
  const s = await studio(t), id = await s.unclear('Post one'), b = browser(s, 'editor');
  await b.load();
  assert.match(b.el('publish-queue').innerHTML, /Not confirmed/);
  assert.doesNotMatch(b.el('publish-queue').innerHTML, /Check delivery|Requeue/);
  b.press('delivery-check', id);
  await until(() => b.confirms.length, 'the reason');
  assert.match(b.confirms[0], /Only an owner or admin/);
  assert.equal(b.dialog(), undefined);
});

test('Do not contact: both sides are joined, "Allow again" reaches the other device, a stop always wins', async (t) => {
  const s = await studio(t);
  const phone = browser(s, 'owner', { storage: { 'sm-outreach-opt-outs': [{ brand: '@Old Brand', date: '2026-01-02' }] } });
  await phone.run('OmniOutreachStops.sync()');
  const laptop = browser(s, 'owner', { storage: { 'sm-outreach-opt-outs': [{ brand: 'Cafe', date: '2026-01-03' }] } });
  await laptop.run('OmniOutreachStops.sync()');
  assert.deepEqual(laptop.stops(), ['@Old Brand', 'Cafe']);
  await phone.run('OmniOutreachStops.sync()');
  assert.deepEqual(phone.stops(), ['@Old Brand', 'Cafe']);

  laptop.run('setOutreachStop("old brand",false)');
  await laptop.run('OmniOutreachStops.sync()');
  await phone.run('OmniOutreachStops.sync()');
  assert.deepEqual(phone.stops(), ['Cafe'], 'allowed on the laptop, so allowed on the phone');
  phone.run('setOutreachStop("Old Brand",true)');
  await phone.run('OmniOutreachStops.sync()');
  await laptop.run('OmniOutreachStops.sync()');
  assert.deepEqual(laptop.stops(), ['Cafe', 'Old Brand']);
  assert.match(phone.run('OmniOutreachStops.place()'), /with your sign-in/);

  const other = browser(s, 'outsider', { storage: { 'sm-local-owner': s.url + '|' + mail('owner'), 'sm-outreach-opt-outs': [{ brand: 'Private', date: '2026-01-03' }] } });
  await other.run('OmniOutreachStops.sync()');
  assert.equal(s.db.prepare('SELECT COUNT(*) n FROM outreach_opt_outs WHERE user_id=6').get().n, 0, 'data of another account is not sent');
  assert.match(other.run('OmniOutreachStops.place()'), /this browser only/);
});

test('Do not contact: without the server the list still works, and nothing pressed meanwhile is lost', async (t) => {
  const s = await studio(t);
  let online = false, during = null;
  const network = async (...a) => { if (!online) throw new Error('offline'); const r = await fetch(...a); if (during && (!during.on || a[1]?.method === during.on)) { const { act } = during; during = null; act(); } return r; };
  const b = browser(s, 'owner', { network });
  b.run('setOutreachStop("Bakery",true)');
  await b.run('OmniOutreachStops.sync()');
  assert.deepEqual(b.stops(), ['Bakery']);
  assert.match(b.run('OmniOutreachStops.place()'), /not up to date yet/);
  online = true;
  await b.run('OmniOutreachStops.sync()');
  const saved = () => s.db.prepare('SELECT brand_key FROM outreach_opt_outs WHERE user_id=1 ORDER BY brand_key').all().map((x) => x.brand_key);
  assert.deepEqual(saved(), ['bakery']);
  during = { act: () => { b.run('setOutreachStop("Bakery",false)'); b.run('setOutreachStop("Florist",true)'); } };
  await b.run('OmniOutreachStops.sync()');
  assert.deepEqual(b.stops(), ['Florist']);
  assert.deepEqual(saved(), ['florist']);
  // "Allow again" pressed while a new stop is on its way: the older answer of the server must not bring it back.
  during = { on: 'POST', act: () => b.run('setOutreachStop("Florist",false)') };
  b.run('setOutreachStop("Gym",true)');
  await b.run('OmniOutreachStops.sync()');
  assert.deepEqual(b.stops(), ['Gym']);
  assert.deepEqual(saved(), ['gym']);
});

test('The three files are on the page, in the offline list, and break no page rule', () => {
  const page = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  for (const file of ['team-approval.js', 'delivery-check.js', 'outreach-stops.js', 'team-approval.css']) {
    assert.match(page, new RegExp(`"${file.replace('.', '\\.')}\\?v=\\d+"`));
    assert.ok(sw.includes(`"./${file}"`), file + ' works offline');
    assert.doesNotMatch(fs.readFileSync(path.join(ROOT, file), 'utf8'), /\sstyle="|\son\w+="/);
  }
  assert.ok(page.indexOf('contacts-crm.js') < page.indexOf('outreach-stops.js'), 'Contacts is ready when the list arrives');
  assert.ok(Buffer.byteLength(page) < 70000);
});
