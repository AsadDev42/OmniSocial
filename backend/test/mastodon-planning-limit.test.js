const { test } = require('node:test');
const assert = require('node:assert/strict');
const { openDb } = require('../src/db');
const { createApp } = require('../src/app');
const { signToken } = require('../src/auth');

test('Mastodon keeps full drafts and reports the existing Ready threshold as an OmniSocial limit', async t => {
  const db = openDb(':memory:');
  db.exec("INSERT INTO users (email,password_hash) VALUES ('mastodon-copy@example.invalid','fixture')");
  const secret = 'synthetic-local-mastodon-fixture';
  const server = await new Promise(resolve => {
    const listener = createApp(db, { jwtSecret: secret }).listen(0, '127.0.0.1', () => resolve(listener));
  });
  t.after(() => { server.closeAllConnections(); server.close(); db.close(); });
  const base = 'http://127.0.0.1:' + server.address().port + '/api/posts';
  const call = async (method, suffix, payload) => {
    const res = await fetch(base + suffix, { method,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + signToken({ sub: 1 }, secret) },
      body: JSON.stringify(payload) });
    return { status: res.status, data: await res.json() };
  };
  const exact = 'a'.repeat(499) + 'e\u0301';
  const over = exact + ' https://sample.example/unshortened';
  const saved = await call('POST', '', {platform:'Mastodon', account:'@test@sample.example', text:over, status:'draft'});
  assert.equal(saved.status, 201, JSON.stringify(saved.data));
  assert.equal(saved.data.text, over);
  const id = saved.data.id;
  const ready = {status:'ready', date:'2030-01-05', time:'10:00', timezone:'UTC'};
  const rejected = await call('PUT', '/' + id, ready);
  assert.equal(rejected.status, 400, JSON.stringify(rejected.data));
  assert.match(rejected.data.error, /OmniSocial uses 500 characters.*Mastodon server/);
  const row = db.prepare('SELECT text,status FROM posts WHERE id=?').get(id);
  assert.equal(row.text, over);
  assert.equal(row.status, 'draft');
  const exactReady = await call('PUT', '/' + id, {...ready, text:exact});
  assert.equal(exactReady.status, 200, JSON.stringify(exactReady.data));
  assert.equal(exactReady.data.status, 'ready');
  assert.equal(exactReady.data.text, exact);
});
