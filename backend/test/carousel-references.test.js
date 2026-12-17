const sharp = require('sharp');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const { MIGRATIONS, openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { historicalDb } = require('./historical-db-fixture');

const png = { id: 'm1', name: 'Opening', kind: 'image', url: 'https://media.example.invalid/opening.png' };
const webm = { id: 'm2', name: 'End', kind: 'video', url: 'https://media.example.invalid/end.webm' };
const password = 'synthetic-password123';
const dto = (revision, items) => ({ version: 1, revision, items });

test('additive Carousel migration reopens old scalar rows unchanged and is idempotent', t => {
  const folder = mkdtempSync(path.join(tmpdir(), 'omni-references-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const file = path.join(folder, 'fixture.sqlite');
  const preCarousel=MIGRATIONS.findIndex(sql => sql.includes('CREATE TABLE post_carousel_references ('));
  assert.ok(preCarousel>0);
  const fixture=historicalDb(file,preCarousel);
  fixture.prepare("INSERT INTO users (email,password_hash,name) VALUES ('fixture@example.invalid','fixture','Fixture')").run();
  const id = fixture.prepare("INSERT INTO posts (user_id,text,platform,media) VALUES (1,'Legacy','Instagram','https://media.example.invalid/legacy.png')").run().lastInsertRowid;
  const oldRecord = fixture.prepare('SELECT * FROM posts WHERE id=?').get(id);
  fixture.close();
  for (let n = 0; n < 2; n++) {
    const restored = openDb(file);
    const migrated = restored.prepare('SELECT * FROM posts WHERE id=?').get(id);
    assert.deepEqual(Object.fromEntries(Object.keys(oldRecord).map(key=>[key,migrated[key]])), {...oldRecord});
    assert.equal(migrated.youtube_title,null,'later optional title is unset for legacy posts');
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
  const reviewVersion=(await request('GET','/api/posts?status=review',undefined,owner))
    .body.posts.find(row=>row.id===newPost.body.id).review_decision_version;
  assert.match(reviewVersion,/^[a-f0-9]{64}$/);
  const deniedReview=await request('POST', post + '/review-decision', { decision:'approve',review_decision_version:reviewVersion }, owner);
  assert.equal(deniedReview.status,409);
  assert.notEqual(deniedReview.body.code,'review_refresh_required');
  const share = await request('POST', post + '/share', { days: 14 }, owner);
  assert.equal(share.status, 201, JSON.stringify(share.body));
  const publicPath = '/api/share/' + share.body.token;
  const preview = await request('GET', publicPath);
  assert.equal(preview.status, 200);
  assert.equal(preview.body.may_change_status, false);
  assert.equal(preview.body.carousel_slides_private, true);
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
  const cleared = await request('PUT', endpoint, dto(2, []), owner);
  const {review_receipt: receipt, ...manifest} = cleared.body;
  assert.deepEqual(manifest, dto(3, []));
  assert.equal(receipt.previous, reviewVersion);
  assert.equal(receipt.post_id, newPost.body.id);
  assert.equal(receipt.workspace_id, workspace);
  assert.notEqual(receipt.current, reviewVersion);
  const freshReview = (await request('GET','/api/posts?status=review',undefined,owner))
    .body.posts.find(row=>row.id===newPost.body.id).review_decision_version;
  assert.equal(receipt.current, freshReview);
  const outdated = await request('POST', post + '/review-decision', {
    decision:'changes', note:'Stale version', review_decision_version:reviewVersion,
  }, owner);
  assert.equal(outdated.body.code, 'review_refresh_required');
  const currentDecision = await request('POST', post + '/review-decision', {
    decision:'changes', note:'Rechecked new manifest', review_decision_version:freshReview,
  },owner);
  assert.equal(currentDecision.body.status,'draft');
  assert.equal((await request('DELETE', post, undefined, owner)).status, 200);
  assert.equal((await request('GET', endpoint, undefined, second)).status, 404);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM post_carousel_references').get().n, 0);
  assert.equal(outside.mock.callCount(), 0);
});

test('private hosted originals reopen byte-for-byte in a second authenticated session', async t => {
  const folder = mkdtempSync(path.join(tmpdir(), 'omni-originals-roundtrip-'));
  const file = path.join(folder, 'fixture.sqlite');
  let db = openDb(file);
  let server;
  const stop = async () => {
    if (!server) return;
    const active = server;
    server = null;
    await new Promise(resolve => active.close(resolve));
    db.close();
  };
  const start = async () => {
    server = await new Promise(resolve => {
      const active = createApp(db, { jwtSecret: 'test-secret' }).listen(0, '127.0.0.1', () => resolve(active));
    });
  };
  await start();
  t.after(async () => { await stop(); rmSync(folder, { recursive: true, force: true }); });
  const fetchLocal = globalThis.fetch.bind(globalThis);
  const outside = t.mock.method(globalThis, 'fetch', async () => { throw new Error('Unexpected outbound call'); });
  const call = (method, url, body, token, headers = {}) => fetchLocal('http://127.0.0.1:' + server.address().port + url, {
    method, body: body === undefined ? undefined : JSON.stringify(body),
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}), ...headers },
  });
  const login = async name => {
    const email = name + '@example.invalid';
    const response = await call('POST', '/api/auth/login', { email, password });
    assert.equal(response.status, 200);
    return (await response.json()).token;
  };
  for (const name of ['owner', 'viewer', 'outsider']) {
    assert.equal((await call('POST', '/api/auth/register', { name, email: name + '@example.invalid', password })).status, 201);
  }
  const owner = await login('owner');
  const outsider = await login('outsider');
  const workspace = db.prepare("SELECT w.id FROM workspaces w JOIN users u ON w.owner_id = u.id WHERE u.email='owner@example.invalid'").get().id;
  db.prepare(`INSERT INTO workspace_members (workspace_id,user_id,email,role,status)
    SELECT ?,id,email,'viewer','active' FROM users WHERE email='viewer@example.invalid'`).run(workspace);
  const created = await call('POST', '/api/posts', {
    workspace_id: workspace, platform: 'Instagram', account: '@fixture', text: 'Originals', status: 'draft', post_type: 'carousel',
    date: '2090-12-12', time: '12:30', timezone: 'UTC',
  }, owner);
  assert.equal(created.status, 201);
  const postId = (await created.json()).id;
  const post = '/api/posts/' + postId;
  const endpoint = post + '/carousel-references';
  const originalPath = endpoint + '/slide-a/original';
  const image = (width, height) => sharp({ create: { width, height, channels: 3, background: '#253687' } });
  const bytes = await image(30, 30).png().toBuffer();
  const uploaded = { id: 'slide-a', name: 'Local original', kind: 'image', original: { content_type: 'image/png', data_base64: bytes.toString('base64') } };
  const saved = { ...uploaded, original: { content_type: 'image/png', size_bytes: bytes.length } };
  for (const original of [saved.original, { ...uploaded.original, content_type: 'image/jpeg' },
    { ...uploaded.original, data_base64: Buffer.alloc(512 * 1024 + 1).toString('base64') }]) {
    assert.equal((await call('PUT', endpoint, dto(0, [{ ...uploaded, original }, webm]), owner)).status, 400);
  }
  for (const invalid of [
    bytes.subarray(0, 40), // ordinary interrupted file: valid PNG header, incomplete image
    await image(4000, 3200).png().toBuffer(), // genuine PNG above the pixel limit
    await image(8193, 20).png().toBuffer(), // genuine PNG above the per-side limit
  ]) {
    const response = await call('PUT', endpoint, dto(0, [
      { ...uploaded, original: { ...uploaded.original, data_base64: invalid.toString('base64') } }, webm,
    ]), owner);
    assert.equal(response.status, 400);
    assert.equal((await response.json()).item_id, 'slide-a');
  }
  assert.deepEqual(await (await call('GET', endpoint, undefined, owner)).json(), dto(0, []));
  assert.equal((await call('PUT', endpoint, dto(0, [uploaded, webm]), outsider)).status, 404);
  const first = await call('PUT', endpoint, dto(0, [uploaded, webm]), owner);
  assert.equal(first.status, 200);
  assert.deepEqual(await first.json(), dto(1, [saved, webm]));
  assert.equal((await call('GET', originalPath, undefined, outsider)).status, 404);
  assert.equal((await call('GET', originalPath)).status, 401);
  assert.equal((await call('OPTIONS', originalPath, undefined, undefined, {
    Origin: 'https://asaddev42.github.io', 'Access-Control-Request-Method': 'GET', 'Access-Control-Request-Headers': 'authorization',
  })).status, 204);

  await stop();
  db = openDb(file);
  await start();
  const second = await login('owner');
  const viewer = await login('viewer');
  assert.deepEqual(await (await call('GET', endpoint, undefined, second)).json(), dto(1, [saved, webm]));
  const reopened = await call('GET', originalPath, undefined, viewer, { Origin: 'https://asaddev42.github.io' });
  assert.equal(reopened.status, 200);
  assert.equal(reopened.headers.get('access-control-allow-origin'), 'https://asaddev42.github.io');
  assert.equal(reopened.headers.get('content-type'), 'image/png');
  assert.equal(reopened.headers.get('cache-control'), 'private, no-store');
  assert.equal(reopened.headers.get('content-disposition'), 'attachment');
  assert.deepEqual(Buffer.from(await reopened.arrayBuffer()), bytes);
  assert.equal((await call('PUT', endpoint, dto(1, []), viewer)).status, 403);
  const reordered = await call('PUT', endpoint, dto(1, [webm, saved]), second);
  assert.equal(reordered.status, 200);
  assert.deepEqual(await reordered.json(), dto(2, [webm, saved]));
  const concurrent = await Promise.all([
    call('PUT', endpoint, dto(2, [saved, webm]), owner),
    call('PUT', endpoint, dto(2, [webm, saved]), second),
  ]);
  assert.deepEqual(concurrent.map(r => r.status).sort(), [200, 409]);
  assert.equal((await call('PUT', post, { status: 'ready' }, owner)).status, 409);
  const share = await (await call('POST', post + '/share', { days: 1 }, owner)).json();
  for (const [endpoint, token] of [['/api/posts', owner], ['/api/sync', owner], ['/api/share/' + share.token, undefined]]) {
    const response = await call('GET', endpoint, undefined, token);
    assert.equal(response.status, 200, await response.clone().text());
    assert.doesNotMatch(await response.text(), /data_base64|slide-a|Local original|size_bytes/);
  }
  assert.equal((await call('PUT', endpoint, dto(3, [png, webm]), owner)).status, 200);
  assert.equal((await call('GET', originalPath, undefined, second)).status, 404);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM post_carousel_originals').get().n, 0);
  const jpeg = await image(45, 24).jpeg().toBuffer();
  const jpegUpload = {
    ...uploaded, original: { content_type: 'image/jpeg', data_base64: jpeg.toString('base64') },
  };
  assert.equal((await call('PUT', endpoint, dto(4, [jpegUpload, webm]), second)).status, 200);
  const jpegDownload = await call('GET', originalPath, undefined, viewer);
  assert.equal(jpegDownload.headers.get('content-type'), 'image/jpeg');
  assert.deepEqual(Buffer.from(await jpegDownload.arrayBuffer()), jpeg);
  assert.equal(outside.mock.callCount(), 0);
});
