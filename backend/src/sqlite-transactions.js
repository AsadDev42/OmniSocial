// DatabaseSync.isTransaction arrived later than the supported Node 22.13 floor.
function rollbackIfActive(db) {
  if (typeof db.isTransaction === 'boolean') {
    if (db.isTransaction) db.exec('ROLLBACK');
    return;
  }
  try {
    db.exec('ROLLBACK');
  } catch (error) {
    if (error.code !== 'ERR_SQLITE_ERROR' || error.message !== 'cannot rollback - no transaction is active') throw error;
  }
}

function runWithSavepoint(db, savepointName, fn) {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(String(savepointName || ''))) {
    throw new Error('Invalid SQLite savepoint name');
  }
  db.exec(`SAVEPOINT ${savepointName}`);
  try {
    const res = fn();
    db.exec(`RELEASE SAVEPOINT ${savepointName}`);
    return res;
  } catch (err) {
    try { db.exec(`ROLLBACK TO SAVEPOINT ${savepointName}`); } catch { /* ignore */ }
    try { db.exec(`RELEASE SAVEPOINT ${savepointName}`); } catch { /* ignore */ }
    throw err;
  }
}

function runImmediate(db, savepointName, fn) {
  if (typeof db.isTransaction === 'boolean' && db.isTransaction) {
    return runWithSavepoint(db, savepointName, fn);
  }
  try {
    db.exec('BEGIN IMMEDIATE');
  } catch (err) {
    // Node 22.13 lacks db.isTransaction; fall back to SAVEPOINT when already inside an outer transaction.
    if (err && err.code === 'ERR_SQLITE_ERROR' && String(err.message || '').includes('cannot start a transaction within a transaction')) {
      return runWithSavepoint(db, savepointName, fn);
    }
    throw err;
  }
  try {
    const res = fn();
    db.exec('COMMIT');
    return res;
  } catch (err) {
    rollbackIfActive(db);
    throw err;
  }
}

module.exports = { rollbackIfActive, runImmediate };
