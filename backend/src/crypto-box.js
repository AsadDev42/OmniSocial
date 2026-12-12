// Token encryption at rest: AES-256-GCM, key sirf .env se (TOKEN_ENCRYPTION_KEY)
// Key 32 bytes ho: hex (64 chars) ya base64. Banao:
//   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
// Key na ho to JWT_SECRET se derive hoti hai taake purani deploy na tootay,
// lekin asal deploy par TOKEN_ENCRYPTION_KEY lazmi set karo aur kabhi badlo mat:
// key badli to puranay tokens decrypt nahi honge aur accounts reconnect mangenge.
const crypto = require('crypto');

function loadKey(explicit, fallbackSecret) {
  const raw = explicit || process.env.TOKEN_ENCRYPTION_KEY || '';
  if (raw) {
    const buf = /^[0-9a-fA-F]{64}$/.test(raw.trim())
      ? Buffer.from(raw.trim(), 'hex')
      : Buffer.from(raw.trim(), 'base64');
    if (buf.length !== 32) throw new Error('TOKEN_ENCRYPTION_KEY 32 bytes ki ho (64 hex chars)');
    return buf;
  }
  // Issue 88: asal deploy (production) par alag key lazmi hai
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Production mein TOKEN_ENCRYPTION_KEY lazmi hai, JWT secret se key nahi banegi');
  }
  if (!fallbackSecret) throw new Error('TOKEN_ENCRYPTION_KEY set karo (.env dekho)');
  return crypto.scryptSync(String(fallbackSecret), 'omnisocial-token-box-v1', 32);
}

function encryptToken(plain, key) {
  if (!plain) return null;
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const data = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  return ['v1', iv.toString('base64url'), cipher.getAuthTag().toString('base64url'), data.toString('base64url')].join('.');
}

function decryptToken(stored, key) {
  if (!stored) return null;
  const parts = String(stored).split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') return null;
  try {
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(parts[1], 'base64url'));
    decipher.setAuthTag(Buffer.from(parts[2], 'base64url'));
    return Buffer.concat([decipher.update(Buffer.from(parts[3], 'base64url')), decipher.final()]).toString('utf8');
  } catch { return null; }
}

const hashState = (state) => crypto.createHash('sha256').update(String(state)).digest('hex');

// Issue 88: key badalna ho to purana token purani key se khol kar nayi se band karo
function rotateToken(stored, oldKey, newKey) {
  if (!stored) return null;
  const plain = decryptToken(stored, oldKey);
  if (plain === null) return null;
  return encryptToken(plain, newKey);
}

module.exports = { loadKey, encryptToken, decryptToken, hashState, rotateToken };
