// Token encryption key badalna (issue 88):
//   OLD_TOKEN_ENCRYPTION_KEY=... TOKEN_ENCRYPTION_KEY=<nayi> node src/rotate-keys.js
// Har connection ka access/refresh token purani key se khul kar nayi key se
// band hota hai. Jo na khulay wo waisa rehta hai aur ginati mein report hota hai.
require('./load-env').loadEnv(); // Cycle 12 (327)
const { openDb } = require('./db');
const { loadKey, rotateToken } = require('./crypto-box');

function rotateAll(db, oldKey, newKey) {
  const rows = db.prepare(
    'SELECT id, access_token_enc, refresh_token_enc FROM social_connections'
  ).all();
  let rotated = 0; let failed = 0;
  db.exec('BEGIN');
  try {
    for (const row of rows) {
      const access = rotateToken(row.access_token_enc, oldKey, newKey);
      const refresh = rotateToken(row.refresh_token_enc, oldKey, newKey);
      if ((row.access_token_enc && access === null)
        || (row.refresh_token_enc && refresh === null)) { failed++; continue; }
      if (row.access_token_enc || row.refresh_token_enc) {
        db.prepare('UPDATE social_connections SET access_token_enc = ?, refresh_token_enc = ? WHERE id = ?')
          .run(access, refresh, row.id);
        rotated++;
      }
    }
    db.exec('COMMIT');
  } catch (e) { db.exec('ROLLBACK'); throw e; }
  return { rotated, failed };
}

if (require.main === module) {
  const oldRaw = process.env.OLD_TOKEN_ENCRYPTION_KEY || '';
  const newRaw = process.env.TOKEN_ENCRYPTION_KEY || '';
  if (!oldRaw || !newRaw) {
    console.error('Set both OLD_TOKEN_ENCRYPTION_KEY and TOKEN_ENCRYPTION_KEY (the new one, which must differ)');
    process.exit(1);
  }
  // Cycle 20 (531): wahi key hex aur base64 mein alag likhi ho tab
  // bhi wahi key hai, rotate ka jhoota kaam nahi hota
  const oldKey = loadKey(oldRaw), newKey = loadKey(newRaw);
  if (oldKey.equals(newKey)) {
    console.error('Set both OLD_TOKEN_ENCRYPTION_KEY and TOKEN_ENCRYPTION_KEY (the new one, which must differ)');
    process.exit(1);
  }
  const db = openDb();
  const { rotated, failed } = rotateAll(db, oldKey, newKey);
  console.log(`Key rotated: ${rotated} connections re-encrypted, ${failed} could not be decrypted (they will need to reconnect)`);
}

module.exports = { rotateAll };
