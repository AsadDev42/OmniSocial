// Token encryption key badalna (issue 88):
//   OLD_TOKEN_ENCRYPTION_KEY=... TOKEN_ENCRYPTION_KEY=<nayi> node src/rotate-keys.js
// Har connection ka access/refresh token purani key se khul kar nayi key se
// band hota hai. Koi bhi token na khulay to poora transaction rollback hota hai
// taake mixed-key database kabhi na bane.
const fs = require('node:fs');
const { openDb } = require('./db');
const { loadKey, rotateToken } = require('./crypto-box');
const { rollbackIfActive } = require('./sqlite-transactions');

function rotateAll(db, oldKey, newKey) {
  let rotated = 0; let failed = 0;
  db.exec('BEGIN IMMEDIATE');
  try {
    // Logins of ad accounts are kept in their own table, which only exists once the server used it.
    const tables = [['social_connections', ", updated_at = datetime('now')"], ['ad_logins', ''], ['mcp_logins', '']]
      .filter(([name]) => db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(name));
    for (const [table, more] of tables) {
      const rows = db.prepare(
        `SELECT id, access_token_enc, refresh_token_enc FROM ${table} WHERE access_token_enc IS NOT NULL OR refresh_token_enc IS NOT NULL`
      ).all();
      for (const row of rows) {
        const access = rotateToken(row.access_token_enc, oldKey, newKey);
        const refresh = rotateToken(row.refresh_token_enc, oldKey, newKey);
        if ((row.access_token_enc && access === null)
          || (row.refresh_token_enc && refresh === null)) { failed++; continue; }
        if (row.access_token_enc || row.refresh_token_enc) {
          const upd = db.prepare(`UPDATE ${table} SET access_token_enc = ?, refresh_token_enc = ?${more}
            WHERE id = ? AND access_token_enc IS ? AND refresh_token_enc IS ?`)
            .run(access, refresh, row.id, row.access_token_enc, row.refresh_token_enc);
          if (upd.changes) rotated++;
        }
      }
    }
    if (failed > 0) {
      rollbackIfActive(db);
      return { rotated: 0, failed, rolledBack: true };
    }
    db.exec('COMMIT');
  } catch (e) { rollbackIfActive(db); throw e; }
  return { rotated, failed, rolledBack: false };
}

if (require.main === module) {
  require('./load-env').loadEnv(); // Cycle 12 (327)
  const oldRaw = process.env.OLD_TOKEN_ENCRYPTION_KEY || '';
  const newRaw = process.env.TOKEN_ENCRYPTION_KEY || '';
  if (!oldRaw || !newRaw) {
    console.error('Set both OLD_TOKEN_ENCRYPTION_KEY and TOKEN_ENCRYPTION_KEY (the new, different key)');
    process.exit(1);
  }
  // Cycle 20 (531): wahi key hex aur base64 mein alag likhi ho tab
  // bhi wahi key hai, rotate ka jhoota kaam nahi hota
  const oldKey = loadKey(oldRaw), newKey = loadKey(newRaw);
  if (oldKey.equals(newKey)) {
    console.error('Set both OLD_TOKEN_ENCRYPTION_KEY and TOKEN_ENCRYPTION_KEY (the new, different key)');
    process.exit(1);
  }
  if (process.env.DATABASE_PATH && process.env.DATABASE_PATH !== ':memory:' && !fs.existsSync(process.env.DATABASE_PATH)) {
    console.error(`DATABASE_PATH not found: ${process.env.DATABASE_PATH}`);
    process.exit(1);
  }
  const db = openDb();
  try {
    const { rotated, failed, rolledBack } = rotateAll(db, oldKey, newKey);
    if (rolledBack) {
      console.error(`Rotation rolled back: ${failed} connection(s) could not be decrypted with OLD_TOKEN_ENCRYPTION_KEY.`);
      process.exit(1);
    }
    console.log(`Key rotated: ${rotated} connections rotated, ${failed} could not be decrypted (they will need to reconnect)`);
  } finally {
    try { db.close(); } catch { /* already closed */ }
  }
}

module.exports = { rotateAll };
