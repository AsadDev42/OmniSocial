'use strict';
/* The record store behind "contacts, sites, campaigns and the rest on every device": /api/workspaces/:id/records. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { secretIn, KINDS } = require('../src/sync-records');

const secret = 'synthetic-record-session-only-for-local-test', password = 'synthetic-fixture-password';
async function start(t, limits) {
  const db = openDb(':memory:');
  const server = createApp(db, { jwtSecret: secret, registrationOpen: true, syncRecordLimits: limits,
    fetchImpl: async () => { throw new Error('No outside calls in this test'); } }).listen(0, '127.0.0.1');
  await new Promise((ok) => server.once('listening', ok));
  t.after(async () => { await new Promise((ok) => server.close(ok)); db.close(); });
  const base = 'http://127.0.0.1:' + server.address().port;
  const call = async (method, path, token, body, headers = {}) => {
    const r = await fetch(base + path, { method, headers: { ...(token ? { authorization: 'Bearer ' + token } : {}), ...(body ? { 'content-type': 'application/json' } : {}), ...headers }, body: body && JSON.stringify(body) });
    return { status: r.status, headers: r.headers, data: await r.json().catch(() => null) };
  };
  const person = async (name) => {
    const r = await call('POST', '/api/auth/register', null, { email: name + '@example.invalid', password, name });
    assert.equal(r.status, 201);
    const token = r.data.token, ws = (await call('GET', '/api/workspaces', token)).data.workspaces[0].id;
    return { name, token, ws, email: name + '@example.invalid',
      pull: async (since = 0, id = ws, q = '') => (await call('GET', `/api/workspaces/${id}/records?since=${since}${q}`, token)),
      push: async (records, id = ws) => (await call('POST', `/api/workspaces/${id}/records`, token, { records })) };
  };
  const join = async (owner, who, role) => {
    const inv = await call('POST', `/api/workspaces/${owner.ws}/invite`, owner.token, { email: who.email, role, replace: false });
    assert.equal(inv.status, 201);
    assert.equal((await call('POST', `/api/workspaces/${owner.ws}/accept`, who.token, { token: inv.data.invite_token })).status, 200);
  };
  return { db, call, person, join };
}
const contact = (id, name, more = {}) => ({ kind: 'contact', id, data: { id, name, ...more } });

test('announced in /health and allowed for other origins', async (t) => {
  const was = process.env.CORS_ORIGINS; process.env.CORS_ORIGINS = 'http://app.example.test';
  t.after(() => { if (was === undefined) delete process.env.CORS_ORIGINS; else process.env.CORS_ORIGINS = was; });
  const { call } = await start(t);
  assert.equal((await call('GET', '/health')).data.record_sync_schema, 1);
  for (const method of ['GET', 'POST']) {
    const r = await call('OPTIONS', '/api/workspaces/1/records', null, null, { origin: 'http://app.example.test', 'access-control-request-method': method });
    assert.equal(r.status, 204, method);
  }
  assert.equal((await call('OPTIONS', '/api/workspaces/1/records', null, null, { origin: 'http://app.example.test', 'access-control-request-method': 'DELETE' })).status, 405);
  assert.equal((await call('GET', '/api/workspaces/1/records')).status, 401);
  assert.equal((await call('POST', '/api/workspaces/1/records', null, { records: [] })).status, 401);
});

test('create, change, delete and "everything since revision n" in pages', async (t) => {
  const { person } = await start(t);
  const a = await person('first');
  const made = await a.push([contact('c1', 'Ada'), contact('c2', 'Bo'), { kind: 'site', id: 's1', data: { id: 's1', pages: [] } }]);
  assert.equal(made.status, 200);
  assert.deepEqual(made.data.results.map((r) => r.ok), [true, true, true]);
  const all = (await a.pull()).data;
  assert.equal(all.records.length, 3); assert.equal(all.more, false); assert.equal(all.role, 'owner'); assert.equal(all.members, 1);
  assert.ok(Number.isInteger(all.sync_version)); assert.ok(all.next <= all.head);
  assert.equal(all.records[0].by in all.people, true);
  // pages
  const seen = []; let since = 0;
  for (let i = 0; i < 5; i++) { const p = (await a.pull(since, a.ws, '&limit=1')).data; seen.push(...p.records.map((r) => r.id)); since = p.next; if (!p.more) break; }
  assert.deepEqual(seen, ['c1', 'c2', 's1']);
  assert.deepEqual((await a.pull(since)).data.records, []);
  // change, then delete with a marker
  const rev = made.data.results[0].rev;
  const changed = (await a.push([{ ...contact('c1', 'Ada L'), base: rev }])).data.results[0];
  assert.ok(changed.rev > rev);
  const gone = (await a.push([{ kind: 'contact', id: 'c1', base: changed.rev, deleted: true }])).data.results[0];
  assert.equal(gone.ok, true);
  const later = (await a.pull(since)).data.records;
  assert.equal(later.length, 1); assert.equal(later[0].deleted, true); assert.equal(later[0].data, null);
  // and back again
  assert.equal((await a.push([{ ...contact('c1', 'Ada L'), base: gone.rev }])).data.results[0].ok, true);
});

test('compare and set: a change based on an old revision is not written', async (t) => {
  const { person } = await start(t);
  const a = await person('first');
  const { rev } = (await a.push([contact('c1', 'Ada')])).data.results[0];
  assert.equal((await a.push([{ ...contact('c1', 'From device one'), base: rev }])).data.results[0].ok, true);
  const late = (await a.push([{ ...contact('c1', 'From device two'), base: rev }, contact('c9', 'Fine')])).data.results;
  assert.equal(late[0].conflict, true); assert.equal(late[0].current.data.name, 'From device one');
  assert.equal(late[1].ok, true, 'the other records of the same request are saved');
  assert.equal((await a.push([contact('c1', 'No base')])).data.results[0].conflict, true);
  assert.equal((await a.push([{ ...contact('nope', 'x'), base: 12 }])).data.results[0].conflict, true);
  // the same content again is not a new revision
  const now = (await a.pull()).data.records.find((r) => r.id === 'c1');
  assert.equal((await a.push([{ ...contact('c1', 'From device one'), base: rev }])).data.results[0].rev, now.rev);
});

test('nothing of one workspace reaches another', async (t) => {
  const { person, call } = await start(t);
  const a = await person('first'), b = await person('second');
  await a.push([contact('c1', 'Private to first'), { kind: 'post-more', id: '7', data: { assignee: 'x' } }]);
  assert.equal((await b.pull(0, a.ws)).status, 404);
  assert.equal((await b.push([contact('c1', 'Broke in')], a.ws)).status, 404);
  assert.deepEqual((await b.pull()).data.records, []);
  assert.equal((await b.push([contact('c1', 'Same id, own workspace')])).data.results[0].ok, true);
  assert.equal((await a.pull()).data.records.find((r) => r.id === 'c1').data.name, 'Private to first');
  for (const bad of ['0', 'abc', '1%20', '999999']) assert.equal((await call('GET', `/api/workspaces/${bad}/records`, a.token)).status, 404, bad);
});

test('roles: viewers read, editors write, personal records stay personal', async (t) => {
  const { person, join, call, db } = await start(t);
  const owner = await person('owner'), editor = await person('editor'), viewer = await person('viewer');
  await join(owner, editor, 'editor'); await join(owner, viewer, 'viewer');
  await owner.push([contact('c1', 'Ada'), { kind: 'wa-chat', id: 'w1', data: { id: 'w1', messages: [] } }, { kind: 'prefs', id: '1', data: { reportBrand: 'Mine' } }]);
  const seen = (await viewer.pull(0, owner.ws)).data;
  assert.deepEqual(seen.records.map((r) => r.kind), ['contact'], 'a viewer sees neither customer chats nor private settings');
  assert.equal(seen.role, 'viewer');
  assert.equal((await viewer.push([contact('c2', 'x')], owner.ws)).data.results[0].code, 'read_only');
  assert.equal((await viewer.push([{ kind: 'prefs', id: '1', data: { reportBrand: 'Viewer' } }], owner.ws)).data.results[0].ok, true);
  const ed = (await editor.pull(0, owner.ws)).data;
  assert.deepEqual(ed.records.map((r) => r.kind).sort(), ['contact', 'wa-chat']);
  assert.equal(ed.members, 3);
  const { rev } = ed.records.find((r) => r.kind === 'contact');
  assert.equal((await editor.push([{ ...contact('c1', 'Ada E'), base: rev }], owner.ws)).data.results[0].ok, true);
  assert.equal((await owner.pull()).data.records.find((r) => r.kind === 'prefs').data.reportBrand, 'Mine');
  // out of the team: no access any more
  const member = db.prepare('SELECT id FROM workspace_members WHERE workspace_id = ? AND email = ?').get(owner.ws, editor.email);
  assert.ok([200, 204].includes((await call('DELETE', `/api/workspaces/${owner.ws}/members/${member.id}`, owner.token)).status));
  assert.equal((await editor.pull(0, owner.ws)).status, 404);
});

test('unknown kinds, bad shapes, secrets and limits are refused one by one', async (t) => {
  const { person } = await start(t, { recordBytes: 400, records: 3, push: 4 });
  const a = await person('first');
  const code = async (r) => (await a.push([r])).data.results[0].code;
  assert.equal(await code({ kind: 'constructor', id: '1', data: {} }), 'unknown_kind');
  assert.equal(await code({ kind: 'contact', id: '', data: {} }), 'invalid');
  assert.equal(await code({ kind: 'contact', id: 'a\nb', data: {} }), 'invalid');
  assert.equal(await code({ kind: 'contact', id: '1', data: [] }), 'invalid');
  assert.equal(await code({ kind: 'contact', id: '1', data: {}, extra: 1 }), 'invalid');
  assert.equal(await code({ kind: 'contact', id: '1', data: {}, base: -1 }), 'invalid');
  assert.equal(await code(contact('c1', 'x'.repeat(500))), 'too_big');
  assert.equal(await code({ kind: 'voice', id: '1', data: { llm: { api_key: 'abc' } } }), 'looks_secret');
  assert.equal(await code({ kind: 'prefs', id: '1', data: { accessToken: 'abc' } }), 'looks_secret');
  assert.equal((await a.push([1, 2, 3, 4, 5])).status, 400);
  assert.equal((await a.push([])).status, 400);
  const r = (await a.push([contact('1', 'a'), contact('2', 'b'), contact('3', 'c'), contact('4', 'd')])).data.results;
  assert.deepEqual(r.map((x) => x.code || 'ok'), ['ok', 'ok', 'ok', 'full']);
  assert.equal((await a.push([{ kind: 'contact', id: '1', base: r[0].rev, deleted: true }, contact('4', 'd')])).data.results[1].ok, true, 'a deletion makes room');
  assert.equal((await a.pull('x')).status, 400);
  assert.equal((await a.pull(0, a.ws, '&other=1')).status, 400);
});

test('what counts as a secret', () => {
  const key = (...parts) => parts.join('');
  for (const bad of [{ token: 'a' }, { a: [{ clientSecret: 'x' }] }, { 'x-api-key': 'k' }, { refresh_token: 'r' }, { wa: { 'private key': 'k' } },
    { note: 'use ' + key('sk-', 'abcdefghijklmnopqrstuvwx') }, { note: key('ghp_', 'a'.repeat(36)) }, { note: key('eyJ', 'a'.repeat(12), '.eyJ', 'b'.repeat(12), '.', 'c'.repeat(12)) }])
    assert.ok(secretIn(bad), JSON.stringify(bad));
  for (const fine of [{ name: 'Token sale', tags: ['secret santa'] }, { password: '' }, { password: true }, { maxTokens: 40 }, { keywords: 'price', monkey: 'x' }, { note: 'My password is on the wall' }, { slug: 'sk-short' }])
    assert.equal(secretIn(fine), '', JSON.stringify(fine));
});

test('account export and deletion include the records', async (t) => {
  const { person, join, call, db } = await start(t);
  const owner = await person('owner'), mate = await person('mate');
  await join(owner, mate, 'viewer');
  await owner.push([contact('c1', 'Ada'), { kind: 'goal', id: '1', data: { value: 5 } }, { kind: 'wa-chat', id: 'w', data: {} }]);
  const mine = (await call('GET', '/api/auth/export', owner.token)).data.synced_records;
  assert.deepEqual(mine.map((r) => r.kind), ['contact', 'goal', 'wa-chat']);
  assert.deepEqual((await call('GET', '/api/auth/export', mate.token)).data.synced_records.map((r) => r.kind), ['contact']);
  assert.equal((await call('DELETE', '/api/auth/me', owner.token, { password })).status, 200);
  assert.deepEqual(db.prepare('SELECT kind, updated_by FROM sync_records').all().map((r) => ({ ...r })), [{ kind: 'contact', updated_by: null }, { kind: 'wa-chat', updated_by: null }],
    'the team keeps the shared records, the private ones are gone');
  assert.equal((await call('DELETE', '/api/auth/me', mate.token, { password })).status, 200);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM sync_records').get().n, 0);
});

test('the app and the server know the same kinds', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../sync-records.js'), 'utf8');
  const app = [...src.matchAll(/^\s*\{ kind: "([a-z-]+)"/gm)].map((m) => m[1]);
  assert.deepEqual([...new Set(app)].sort(), Object.keys(KINDS).sort());
});
