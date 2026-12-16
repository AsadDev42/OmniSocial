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

module.exports = { rollbackIfActive };
