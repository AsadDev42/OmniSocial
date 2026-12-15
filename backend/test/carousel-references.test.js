const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { MIGRATIONS, openDb } = require('../src/db');
const { createApp } = require('../src/app');

const png = { id: 'm1', name: 'Opening', kind: 'image', url: 'https://media.example.invalid/opening.png' };
const webm = { id: 'm2', name: 'End', kind: 'video', url: 'https://media.example.invalid/end.webm' };
const password = 'synthetic-password123';
const dto = (revision, items) => ({ version: 1, revision, items });

test('last additive migration reopens old scalar rows unchanged and is idempotent', t => {
  const folder = mkdtempSync(path.join(tmpdir(), 'omni-references-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const file = path.join(folder, 'fixture.sqlite');
  const fixture = openDb(file);
  fixture.prepare("INSERT INTO users (email,password_hash,name) VALUES ('fixture@example.invalid','fixture','Fixture')").run();
  const id = fixture.prepare("INSERT INTO posts (user_id,text,platform,media) VALUES (1,'Legacy','Instagram','https://media.example.invalid/legacy.png')").run().lastInsertRowid;
  const oldRecord = fixture.prepare('SELECT * FROM posts WHERE id=?').get(id);
  fixture.exec(`DROP TRIGGER keep_carousel_references_with_draft;
    DROP TABLE post_carousel_references; PRAGMA user_version = ${MIGRATIONS.length - 1};`);
  fixture.close();
  for (let n = 0; n < 2; n++) {
    const restored = openDb(file);
    assert.deepEqual(restored.prepare('SELECT * FROM posts WHERE id=?').get(id), oldRecord);
    assert.equal(restored.prepare('SELECT COUNT(*) AS n FROM post_carousel_references').get().n, 0);
    restored.close();
  }
});

test('team carousel reference order and revision round-trip without affecting scalar snapshots', async t => {
  const folder = mkdtempSync(path.join(tmpdir(), 'omni-reference-roundtrip-'));
  const file = path.join(folder, 'fixture.sqlite');
  const db = openDb(file);
  const server = await new Promise(resolve => {
    const created = createApp(db, { jwtSecret: 'test-secret' })
      .listen(0, '127.0.0.1', () => resolve(created));
  });
  t.after(() => { server.close(); db.close(); rmSync(folder, { recursive: true, force: true }); });
  const fetchLocal = globalThis.fetch.bind(globalThis);
  const outside = t.mock.method(globalThis, 'fetch', async () => { throw new Error('Unexpected outbound call'); });
  const request = async (method, url, body, token, headers = {}) => {
    const response = await fetchLocal('http://127.0.0.1:' + server.address().port + url, {
      method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...headers },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: response.status === 204 ? null : await response.json(), headers: response.headers };
  };
  const accounts = {};
  for (const name of ['owner', 'viewer', 'outsider']) {
    const email = name + '@example.invalid';
    const newUser = await request('POST', '/api/auth/register', { name, email, password });
    assert.equal(newUser.status, 201, JSON.stringify(newUser.body));
    accounts[name] = { token: newUser.body.token, id: db.prepare('SELECT id FROM users WHERE email=?').get(email).id, email };
  }
  const owner = accounts.owner.token;
  const secondLogin = await request('POST', '/api/auth/login', { email: accounts.owner.email, password });
  assert.equal(secondLogin.status, 200);
  const second = secondLogin.body.token;
  const workspace = db.prepare('SELECT id FROM workspaces WHERE owner_id=?').get(accounts.owner.id).id;
  db.prepare("INSERT INTO workspace_members (workspace_id,user_id,email,role,status) VALUES (?,?,?,'viewer','active')").run(workspace, accounts.viewer.id, accounts.viewer.email);
  const newPost = await request('POST', '/api/posts', {
    workspace_id: workspace, platform: 'Instagram', account: '@sample', text: 'Carousel fixture',
    media: 'https://media.example.invalid/legacy.png', status: 'draft', post_type: 'carousel',
    date: '2090-12-12', time: '12:30', timezone: 'UTC',
  }, owner);
  assert.equal(newPost.status, 201, JSON.stringify(newPost.body));
  const post = '/api/posts/' + newPost.body.id;
  const endpoint = post + '/carousel-references';
  const initial = await request('GET', endpoint, undefined, owner);
  assert.equal(initial.status, 200);
  assert.deepEqual(initial.body, dto(0, []));
  assert.equal(initial.headers.get('cache-control'), 'no-store');
  assert.equal((await request('OPTIONS', endpoint, undefined, undefined, {
    'Origin': 'https://asaddev42.github.io', 'Access-Control-Request-Method': 'PUT',
  })).status, 204);
  assert.equal((await request('GET', endpoint)).status, 401);
  assert.equal((await request('GET', endpoint, undefined, accounts.outsider.token)).status, 404);
  assert.equal((await request('PUT', endpoint, dto(0,[png,webm]), accounts.outsider.token)).status, 404);
  assert.equal((await request('PUT', endpoint, dto(0,[png,webm]), accounts.viewer.token)).status, 403);
  for (const items of [[png], [png,png], [png,{...webm, url:'http://media.example.invalid/file'}],
    [png,{...webm, url:'https://media.example.invalid/file?secret=123'}],
    [png,{...webm, url:'https://127.0.0.1/file'}],
    [png,{...webm, kind:'document'}]]) {
    assert.equal((await request('PUT', endpoint, dto(0, items), owner)).status, 400);
  }
  assert.equal((await request('GET', endpoint, undefined, owner)).body.revision, 0);
  const first = await request('PUT', endpoint, dto(0, [png, webm]), owner);
  assert.deepEqual(first.body, dto(1, [png, webm]));
  assert.deepEqual((await request('GET', endpoint, undefined, second)).body, first.body);
  assert.deepEqual((await request('GET', endpoint, undefined, accounts.viewer.token)).body, first.body);

  const updates = await Promise.all([
    request('PUT', endpoint, dto(1, [webm, png]), owner),
    request('PUT', endpoint, dto(1, [png, {...webm, name: 'Changed'}]), second),
  ]);
  assert.deepEqual(updates.map(r => r.status).sort(), [200,409]);
  const revision = updates.find(r => r.status === 200).body;
  assert.deepEqual((await request('GET', endpoint, undefined, owner)).body, revision);
  assert.equal(revision.revision, 2);
  const reopened = openDb(file);
  try {
    const saved = reopened.prepare('SELECT revision,references_json FROM post_carousel_references WHERE post_id = ?').get(newPost.body.id);
    assert.deepEqual(dto(saved.revision, JSON.parse(saved.references_json)), revision);
  } finally { reopened.close(); }
  assert.equal((await request('PUT', post, { text:'Legacy edit left media alone', status:'review' }, owner)).status, 200);
  assert.equal((await request('PUT', post, { status:'ready' }, owner)).status, 409);
  assert.equal((await request('PUT', post, { media:'https://media.example.invalid/replacement.png' }, owner)).status, 409);
  assert.equal((await request('PUT', post, { workspace_id:null }, owner)).status, 409);
  assert.equal((await request('PUT', post, { post_type:'post' }, owner)).status, 409);
  assert.equal((await request('PUT', post, { account:'@different' }, owner)).status, 409);
  assert.equal((await request('POST', post + '/review-decision', { decision:'approve' }, owner)).status, 409);
  const share = await request('POST', post + '/share', { days: 14 }, owner);
  assert.equal(share.status, 201, JSON.stringify(share.body));
  const publicPath = '/api/share/' + share.body.token;
  const preview = await request('GET', publicPath);
  assert.equal(preview.status, 200);
  assert.equal(preview.body.may_change_status, false);
  assert.doesNotMatch(JSON.stringify(preview.body), /opening\.png|end\.webm/);
  const decision = await request('POST', publicPath + '/comment', { decision:'approve' });
  assert.equal(decision.status, 201);
  assert.equal(decision.body.approved_applied, false);
  assert.equal(decision.body.post_status, 'review');
  assert.equal(decision.body.due_immediately, false);
  assert.match(decision.body.note, /status is unchanged/);
  assert.equal((await request('POST', post + '/repeat', { action:'draft', date:'2090-12-19' }, owner)).status, 409);
  assert.equal((await request('DELETE', post, undefined, owner)).status, 409);
  const old = (await request('GET', '/api/posts', undefined, owner)).body.posts.find(p => p.id === newPost.body.id);
  assert.equal(old.media, newPost.body.media);
  assert.equal(old.status, 'review');
  assert.ok(!('references_json' in old));
  const snapshot = await request('GET', '/api/sync', undefined, owner);
  assert.equal(snapshot.status, 200);
  assert.doesNotMatch(JSON.stringify(snapshot.body), /opening\.png|end\.webm/);
  const backwardCompatiblePush = await request('POST', '/api/sync', {
    base_version: snapshot.body.sync_version, posts: [{ text: 'Old client scalar only', platform: 'Instagram', media: png.url }],
  }, owner);
  assert.equal(backwardCompatiblePush.status, 200, JSON.stringify(backwardCompatiblePush.body));
  assert.deepEqual((await request('GET', endpoint, undefined, second)).body, revision);

  assert.equal((await request('PUT', endpoint, dto(1, []), owner)).status, 409);
  assert.deepEqual((await request('PUT', endpoint, dto(2, []), owner)).body, dto(3, []));
  assert.equal((await request('DELETE', post, undefined, owner)).status, 200);
  assert.equal((await request('GET', endpoint, undefined, second)).status, 404);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM post_carousel_references').get().n, 0);
  assert.equal(outside.mock.callCount(), 0);
});
