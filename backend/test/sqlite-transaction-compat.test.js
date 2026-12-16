const { DatabaseSync } = require('node:sqlite');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { rollbackIfActive } = require('../src/sqlite-transactions');

test('rollback cleanup can work without a runtime transaction state getter', () => {
  const db = new DatabaseSync(':memory:');
  try {
    const olderRuntime={exec: db.exec.bind(db)};
    db.exec('CREATE TABLE item (value TEXT)');
    db.exec("BEGIN; INSERT INTO item VALUES ('aborted')");
    rollbackIfActive(olderRuntime);
    assert.equal(db.prepare('SELECT count(*) AS n FROM item').get().n,0);
    rollbackIfActive(olderRuntime);
    db.exec("BEGIN; INSERT INTO item VALUES ('kept'); COMMIT");
    rollbackIfActive(db);
    assert.equal(db.prepare('SELECT value FROM item').get().value,'kept');
    const unrelated = Object.assign(new Error('disk I/O error'), {code:'ERR_SQLITE_ERROR'});
    assert.throws(()=>rollbackIfActive({exec(){throw unrelated;}}),e=>e===unrelated);
  } finally {db.close();}
});
