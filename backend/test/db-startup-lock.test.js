'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { once } = require('node:events');
const { Worker } = require('node:worker_threads');
const { DatabaseSync } = require('node:sqlite');
const { openDb, MIGRATIONS } = require('../src/db');

test('database startup waits for an exclusive lock before enabling WAL', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-startup-lock-'));
  const file = path.join(dir, 'fixture.sqlite');
  let db;
  let worker;
  t.after(async () => {
    if (worker) await worker.terminate();
    if (db) db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const seed = new DatabaseSync(file);
  try { seed.exec('CREATE TABLE startup_fixture(id INTEGER)'); } finally { seed.close(); }
  worker = new Worker(`
    const { parentPort, workerData } = require('node:worker_threads');
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(workerData);
    try {
      db.exec('BEGIN EXCLUSIVE');
      parentPort.postMessage('locked');
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 250);
      db.exec('COMMIT');
    } finally { db.close(); }
  `, { eval: true, workerData: file });
  const finished = once(worker, 'exit');
  assert.deepEqual(await once(worker, 'message'), ['locked']);
  db = openDb(file);
  assert.equal(db.prepare('PRAGMA journal_mode').get().journal_mode, 'wal');
  assert.equal(db.prepare('PRAGMA busy_timeout').get().timeout, 5000);
  assert.equal(db.prepare('PRAGMA user_version').get().user_version, MIGRATIONS.length);
  assert.equal(db.prepare('PRAGMA foreign_keys').get().foreign_keys, 1);
  assert.deepEqual(await finished, [0]);
});
