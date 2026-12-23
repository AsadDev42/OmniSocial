'use strict';
// "Make main owner" on the My team page (team.js) against the real server: who sees it, what is asked first,
// what is sent, and what happens when the team changed in the meantime.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { once } = require('node:events');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { signToken } = require('../src/auth');
const { loadKey, encryptToken } = require('../src/crypto-box');
const { runOnce } = require('../src/scheduler');

const source = fs.readFileSync(path.join(__dirname, '../../team.js'), 'utf8').replace(/\r\n/g, '\n');
const cut = (from, to) => { const a = source.indexOf(from), b = source.indexOf(to, a); assert.ok(a >= 0 && b > a, from); return source.slice(a, b); };
const code = cut('  const ROLE = {', '  const online = ') + cut('  const facts = p =>', '\n\n') + '\n' + cut('  function personMenu(p) {', '\n  /* ---------- People') + cut('  /* ---------- main owner ---------- */', '  function edit(id) {');
const secret = 'main-owner-fixture-secret';
const PEOPLE = { sara: 1, omar: 2, lena: 3 }; // sara made the team, omar is an owner too, lena is an admin

async function studio(t) {
  const db = openDb(':memory:');
  for (const [name, id] of Object.entries(PEOPLE)) db.prepare('INSERT INTO users(id,email,password_hash,name) VALUES(?,?,?,?)').run(id, `${name}@example.invalid`, 'fixture', name);
  db.exec("INSERT INTO workspaces(id,owner_id,name) VALUES(1,1,'Studio')");
  for (const [name, id] of Object.entries(PEOPLE))
    db.prepare('INSERT INTO workspace_members(id,workspace_id,user_id,email,role,status) VALUES(?,1,?,?,?,?)').run(id + 10, id, `${name}@example.invalid`, name === 'lena' ? 'admin' : 'owner', 'active');
  const server = createApp(db, { jwtSecret: secret, corsOrigins: ['https://app.example.invalid'] }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => { server.closeAllConnections(); await new Promise(r => server.close(r)); db.close(); });
  const call = async (who, at, opts = {}) => {
    const r = await fetch(`http://127.0.0.1:${server.address().port}${at}`, { method: opts.method || 'GET', body: opts.body, headers: { Authorization: 'Bearer ' + signToken({ sub: PEOPLE[who], tv: 0 }, secret), 'content-type': 'application/json' } });
    const body = await r.json(); if (!r.ok) throw new Error(body.error); return body;
  };
  return { db, call, main: () => db.prepare('SELECT owner_id FROM workspaces WHERE id=1').get().owner_id, role: name => db.prepare('SELECT role FROM workspace_members WHERE user_id=?').get(PEOPLE[name]).role };
}

/* The team page in the browser of one person. answer: what they press in the question. */
async function browser(s, who, { answer = true, connections = [], meanwhile } = {}) {
  const b = { asked: [], toasts: [], sent: [] };
  const beFetch = (at, opts) => { if (opts?.method) b.sent.push([opts.method, at, JSON.parse(opts.body)]); return s.call(who, at, opts); };
  const page = new Function('beFetch', 'askConfirm', 'toast', 'connections', 'who', `"use strict";
    let workspaceId = 1, teamInfo = {}, teamMembers = [], myRole = "";
    const online = () => teamInfo.id === workspaceId, canManage = () => ["owner", "admin"].includes(myRole), twin = m => m.name === who ? "me" : "";
    const people = () => teamMembers.map(m => ({ id: m.name, me: m.name === who, name: m.name, role: m.role, login: m })), person = id => people().find(p => p.id === id) || null;
    async function loadTeam() { const d = await beFetch("/api/workspaces/1/members"); teamMembers = d.members; myRole = d.role; teamInfo = { id: d.workspace.id, name: d.workspace.name, owner: d.workspace.owner_id, owners: d.owner_count }; }
    ${code}
    return { loadTeam, handOver, menu: id => personMenu(person(id)).filter(Boolean).map(x => x.t), facts: id => facts(person(id)), leave: () => { workspaceId = 2; } };`)(
    beFetch, async (text, o) => { b.asked.push([text, o.okLabel]); await meanwhile?.(page); return answer; }, text => b.toasts.push(text), connections, who);
  await page.loadTeam();
  return Object.assign(b, page);
}

test('only the main owner sees the action, and only on another owner', async t => {
  const s = await studio(t), sara = await browser(s, 'sara'), omar = await browser(s, 'omar'), lena = await browser(s, 'lena');
  assert.ok(sara.menu('omar').includes('Make main owner'));
  assert.ok(sara.menu('omar').includes('Change role'));
  assert.ok(!sara.menu('lena').includes('Make main owner'));
  assert.ok(!omar.menu('sara').includes('Make main owner'));
  assert.ok(!omar.menu('sara').includes('Change role'), 'the server refuses this for the main owner, so it is not offered');
  assert.ok(omar.menu('lena').includes('Change role'));
  assert.ok(!lena.menu('sara').some(x => /role|main/i.test(x)));
  assert.deepEqual(sara.facts('sara'), ['You', 'Main owner']);
  assert.deepEqual(lena.facts('omar'), ['Owner']);
  s.db.prepare("UPDATE workspace_members SET role='admin' WHERE user_id=2").run(); await lena.loadTeam();
  assert.deepEqual(lena.facts('sara'), ['Owner'], 'with one owner there is nothing to tell apart');
});

test('handing over asks first, keeps both as owners and turns the menu around', async t => {
  const s = await studio(t), no = await browser(s, 'sara', { answer: false });
  await no.handOver('omar');
  assert.equal(no.asked.length, 1); assert.equal(no.sent.length, 0); assert.equal(s.main(), 1);

  const sara = await browser(s, 'sara');
  await sara.handOver('omar');
  assert.match(sara.asked[0][0], /^Make omar the main owner\? Only they can give it back\.$/); assert.equal(sara.asked[0][1], 'Make main owner');
  assert.deepEqual(sara.sent, [['PUT', '/api/workspaces/1/members/12', { role: 'owner', primary: true, from_role: 'owner' }]]);
  assert.equal(s.main(), 2); assert.equal(s.role('sara'), 'owner'); assert.equal(s.role('omar'), 'owner');
  assert.deepEqual(sara.toasts, ['omar is now the main owner. You are still an owner']);
  assert.ok(!sara.menu('omar').includes('Make main owner'));
  const omar = await browser(s, 'omar');
  assert.ok(omar.menu('sara').includes('Make main owner'));
  await omar.handOver('sara'); assert.equal(s.main(), 1);
});

test('the question names what stops going out by itself, only when it applies', async t => {
  const s = await studio(t), ask = async connections => { const b = await browser(s, 'sara', { answer: false, connections }); await b.handOver('omar'); return b.asked[0][0]; };
  assert.doesNotMatch(await ask([{ provider: 'manual' }]), /personal posts|stop/);
  const direct = await ask([{ provider: 'direct' }]);
  assert.match(direct, /Your personal posts stop going out from this team's accounts\.$/); assert.doesNotMatch(direct, /Some accounts/);
  assert.match(await ask([{ provider: 'bulkpublish' }]), /Some accounts may stop posting by themselves\.$/);
});

test('nothing is handed over when the team changed while the question was open', async t => {
  const s = await studio(t);
  const other = await browser(s, 'sara', { meanwhile: page => page.leave() });
  await other.handOver('omar');
  assert.equal(other.sent.length, 0); assert.match(other.toasts[0], /changed in the meantime/);
  const lost = await browser(s, 'sara', { meanwhile: () => s.db.prepare("UPDATE workspace_members SET role='editor' WHERE user_id=2").run() });
  await lost.handOver('omar');
  assert.equal(s.main(), 1); assert.equal(s.role('omar'), 'editor'); assert.match(lost.toasts[0], /could not be changed: .*role changed/);
  assert.ok(!lost.menu('omar').includes('Make main owner'), 'the list was loaded again');
  const omar = await browser(await studio(t), 'omar');
  await omar.handOver('sara'); assert.equal(omar.asked.length + omar.sent.length, 0);
});

test('the activity list says it in the same words', async t => {
  const s = await studio(t); await (await browser(s, 'sara')).handOver('omar');
  const row = (await s.call('sara', '/api/workspaces/1/audit')).audit.find(a => a.action === 'team.role_changed');
  assert.equal(row.detail, 'Made primary owner');
  assert.ok(source.includes('a.detail === "Made primary owner" ? "now the main owner"'));
});

test('what the question says about publishing is what the scheduler does', async t => {
  const s = await studio(t), key = loadKey(require('node:crypto').randomBytes(32).toString('hex'), secret), now = new Date(), due = new Date(now - 60000).toISOString();
  s.db.prepare("INSERT INTO social_connections(workspace_id,connected_by,provider,platform,handle,status,access_token_enc,external_account_id) VALUES(1,1,'direct','Telegram Channel','@studio_north','connected',?,'7')")
    .run(encryptToken(JSON.stringify({ botToken: '123456789:fixture_only_channel_token_12345', chatId: '@studio_north' }), key));
  const add = async (text, ws) => (await s.call('sara', '/api/posts', { method: 'POST', body: JSON.stringify({ platform: 'Telegram Channel', account: '@studio_north', text, date: due.slice(0, 10), time: due.slice(11, 16), timezone: 'UTC', status: 'ready', ...(ws ? { workspace_id: 1 } : {}) }) })).id;
  const sent = [], fetchImpl = async (url, o) => { sent.push(JSON.parse(o.body).text); return new Response(JSON.stringify({ ok: true, result: { message_id: sent.length, chat: { id: 7, username: 'studio_north' } } }), { status: 200, headers: { 'content-type': 'application/json' } }); };
  const tick = () => runOnce(s.db, {}, new Date(), { tokenKey: key, fetchImpl, lookupImpl: async () => [{ address: '149.154.167.220', family: 4 }], processPlugs: false, processAutomations: false, processWorkflows: false, pollRss: false, processDigests: false });
  await add('Personal before'); await add('Team before', true); await tick();
  assert.deepEqual(sent.splice(0).sort(), ['Personal before', 'Team before']);
  await (await browser(s, 'sara')).handOver('omar');
  await add('Personal after'); await add('Team after', true); await tick();
  assert.deepEqual(sent, ['Team after']);
});
