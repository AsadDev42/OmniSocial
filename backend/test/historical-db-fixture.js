// Real older schema for migration tests. Reversing selected changes on a fresh
// database leaves later tables behind and is not a valid historical fixture.
const { DatabaseSync } = require('node:sqlite');
const { MIGRATIONS, normalizeHandle, normalizeSearchText } = require('../src/db');

function historicalDb(file, version) {
  if (!Number.isInteger(version) || version < 1 || version >= MIGRATIONS.length) {
    throw new RangeError('Historical schema version expected');
  }
  const db = new DatabaseSync(file);
  try {
    db.function('omni_norm', { deterministic: true }, normalizeHandle);
    db.function('omni_search', { deterministic: true }, normalizeSearchText);
    db.exec('PRAGMA foreign_keys=ON');
    for (let i = 0; i < version; i++) {
      db.exec('BEGIN');
      db.exec(MIGRATIONS[i]);
      db.exec(`PRAGMA user_version=${i+1}`);
      db.exec('COMMIT');
    }
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

module.exports = { historicalDb };
