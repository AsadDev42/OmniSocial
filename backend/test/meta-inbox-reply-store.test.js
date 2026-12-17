'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Worker } = require('node:worker_threads');
const { openDb, MIGRATIONS } = require('../src/db');
const { ensureWorkspace } = require('../src/connect-team');
const { createMetaInboxReplyStore } = require('../src/meta-inbox-reply-store');
const { historicalDb } = require('./historical-db-fixture');

const key = Buffer.alloc(32, 13);
const journal = (db, k = key) => createMetaInboxReplyStore(db, { key: k });
const addUser = (db, label) => Number(db.prepare('INSERT INTO users(email,password_hash,name) VALUES(?,?,?)')
  .run(label + '@example.invalid', 'fixture', label).lastInsertRowid);
function scope(db, label = 'owner') {
  const actorUserId = addUser(db, label);
  return { workspaceId: ensureWorkspace(db, actorUserId).id, actorUserId, pageId: '101010101010',
    threadId: 'fixture-thread-789', text: 'Fixture reply not retained in plaintext.', idempotencyKey: 'fixture-reply-111' };
}

test('crashed attempts remain blocked across restart, fresh keys, second editors and Page relinks', t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'meta-journal-restart-'));
  const file = path.join(dir, 'fixture.sqlite');
  let db;
  let reopened;
  t.after(() => {
    try { if (db) db.close(); } finally {
      try { if (reopened) reopened.close(); } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }
  });
  db = openDb(file);
  const input = scope(db);
  const editor = addUser(db, 'editor');
  const addConnection = handle => db.prepare(`INSERT INTO social_connections
    (workspace_id,platform,provider,handle,external_account_id,access_token_enc)
    VALUES(?,'Facebook Page','facebook',?,?, 'fake original credential')`).run(input.workspaceId, handle, input.pageId);
  const original = Number(addConnection('original').lastInsertRowid);
  const first = journal(db).claim(input);
  assert.equal(first.kind, 'claimed');
  assert.equal(first.attempt.state, 'dispatching');
  db.close();
  db = null;

  reopened = openDb(file);
  const next = journal(reopened);
  reopened.prepare('DELETE FROM social_connections WHERE id=?').run(original);
  const relinked = reopened.prepare(`INSERT INTO social_connections
    (workspace_id,platform,provider,handle,external_account_id,access_token_enc)
    VALUES(?,'Facebook Page','facebook','replacement',?,'other fake credential')`).run(input.workspaceId, input.pageId);
  assert.notEqual(Number(relinked.lastInsertRowid), original);

  const replay = next.lookup(input);
  assert.equal(replay.kind, 'replay');
  assert.equal(replay.attempt.state, 'unconfirmed');
  assert.equal(replay.attempt.id, first.attempt.id);
  assert.equal(replay.complete, undefined);
  assert.deepEqual(next.claim({ ...input, text: 'Edited reply' }), { kind: 'conflict' });
  assert.deepEqual(next.claim({ ...input, idempotencyKey: 'fresh-request-id' }), { kind: 'blocked' });
  assert.deepEqual(next.claim({ ...input, actorUserId: editor, idempotencyKey: 'editor-request' }), { kind: 'blocked' });
  assert.equal(reopened.prepare('SELECT COUNT(*) AS n FROM meta_inbox_reply_attempts').get().n, 1);
  assert.throws(() => journal(reopened, Buffer.alloc(32, 14)).claim({ ...input, idempotencyKey: 'bad-server-key' }),
    { code: 'META_REPLY_JOURNAL_KEY_CHANGED' });
});

test('terminal statuses are truthful and storage contains only digests and non-content metadata', t => {
  const db = openDb(':memory:');
  t.after(() => db.close());
  const input = scope(db), store = journal(db);
  assert.equal(store.lookup(input), null);
  const first = store.claim(input);
  assert.throws(() => first.complete({ state: 'accepted' }), { code: 'META_REPLY_JOURNAL_OUTCOME' });
  const providerMessageId = 'fixture-provider-receipt-081';
  const receipt = first.complete({ state: 'accepted', providerMessageId });
  assert.deepEqual(store.claim(input), { kind: 'replay', attempt: receipt });
  assert.throws(() => first.complete({ state: 'rejected' }), { code: 'META_REPLY_JOURNAL_FINALIZED' });
  const rejection = store.claim({ ...input, idempotencyKey: 'confirmed-rejected' });
  assert.equal(rejection.complete({ state: 'rejected' }).state, 'rejected');
  const unresolved = store.claim({ ...input, idempotencyKey: 'outcome-unconfirmed' });
  assert.equal(unresolved.complete({ state: 'unconfirmed' }).state, 'unconfirmed');
  assert.deepEqual(store.claim({ ...input, idempotencyKey: 'attempt-after-unknown' }), { kind: 'blocked' });
  for (const [field, value] of [['pageId','202020202020'],['threadId','fixture-other-thread'],['text','Different reply']]) {
    assert.equal(store.claim({ ...input, [field]: value, idempotencyKey: 'changed-' + field }).kind, 'claimed');
  }
  assert.equal(store.claim(scope(db, 'other-ws')).kind, 'claimed');
  const rows = JSON.stringify(db.prepare('SELECT * FROM meta_inbox_reply_attempts').all());
  for (const raw of [input.text, input.pageId, input.threadId, input.idempotencyKey, providerMessageId]) assert.ok(!rows.includes(raw));
});

test('do not issue a dispatch claim that an outer transaction could roll back', t => {
  const db = openDb(':memory:');
  t.after(() => db.close());
  const input = scope(db), store = journal(db);
  db.exec('BEGIN');
  assert.throws(() => store.claim(input), /cannot start a transaction within a transaction/);
  db.exec('ROLLBACK');
  assert.equal(store.lookup(input), null);
  assert.equal(store.claim(input).kind, 'claimed');
});

test('v35 upgrade and two simultaneous workers reserve at most one exact unresolved reply', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'meta-journal-race-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'prior.sqlite');
  const old = historicalDb(file, 35);
  const input = scope(old);
  assert.equal(old.prepare("SELECT 1 FROM sqlite_master WHERE name='meta_inbox_reply_attempts'").get(), undefined);
  old.close();
  const current = openDb(file);
  assert.equal(current.prepare('PRAGMA user_version').get().user_version, MIGRATIONS.length);
  assert.equal(current.prepare('SELECT id FROM workspaces WHERE id=?').get(input.workspaceId).id, input.workspaceId);
  current.close();

  const start = new Int32Array(new SharedArrayBuffer(4));
  const code = `
    const { parentPort,workerData: data } = require('node:worker_threads');
    const db = require(data.dbModule).openDb(data.file);
    const store = require(data.storeModule).createMetaInboxReplyStore(db, { key: Buffer.alloc(32,13) });
    parentPort.postMessage('ready');
    if (Atomics.wait(new Int32Array(data.start),0,0,10000) === 'timed-out') throw new Error('Worker barrier timeout');
    try { parentPort.postMessage(store.claim(data.input).kind); } finally { db.close(); }
  `;
  let ready = 0;
  const results = await Promise.all(['parallel-111','parallel-222'].map(idempotencyKey => new Promise((resolve, reject) => {
    const worker = new Worker(code, { eval: true, workerData: { file, start: start.buffer, input: { ...input, idempotencyKey },
      dbModule: require.resolve('../src/db'), storeModule: require.resolve('../src/meta-inbox-reply-store') } });
    let result;
    worker.on('message', value => {
      if (value !== 'ready') { result = value; return; }
      if (++ready === 2) { Atomics.store(start, 0, 1); Atomics.notify(start, 0, 2); }
    });
    worker.on('error', reject);
    worker.on('exit', status => status === 0 && result ? resolve(result) : reject(new Error('Worker did not finish')));
  })));
  assert.deepEqual(results.sort(), ['blocked','claimed']);
});
