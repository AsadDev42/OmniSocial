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
    // Cycle 12 (342): ghalat type ya base64 mein chhupa kachra
    // chup chaap doosri key nahi banata
    if (typeof raw !== 'string') throw new Error('TOKEN_ENCRYPTION_KEY must be text (64 hex characters)');
    const clean = raw.trim();
    const isHex = /^[0-9a-fA-F]{64}$/.test(clean);
    // Cycle 26 (679): base64 baghair '=' wali shakl bhi chalti hai
    // (docs base64 kehtay hain, '+'/'/' wali key ruk jati thi)
    const isB64 = /^[A-Za-z0-9+/]{43}=$/.test(clean) || /^[A-Za-z0-9+/_-]{43}$/.test(clean);
    if (!isHex && !isB64) throw new Error('TOKEN_ENCRYPTION_KEY must be 32 bytes (64 hex characters)');
    const buf = isHex ? Buffer.from(clean, 'hex') : Buffer.from(clean, 'base64url');
    if (buf.length !== 32) throw new Error('TOKEN_ENCRYPTION_KEY must be 32 bytes (64 hex characters)');
    // Cycle 35 (861): base64 ke aakhri harf ke fazool bits badal
    // kar wahi key doosri shakl mein nahi ati
    if (!isHex && buf.toString('base64url')
        !== clean.replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')) {
      throw new Error('TOKEN_ENCRYPTION_KEY must be 32 bytes (64 hex characters)');
    }
    // Cycle 26 (679): saari zero ya aik hi byte dohrati key asal
    // secret nahi hai, andaza lagana asaan hai
    if (new Set(buf).size < 8) throw new Error('TOKEN_ENCRYPTION_KEY is too weak. Generate a random 32-byte key');
    return buf;
  }
  // Issue 88: asal deploy (production) par alag key lazmi hai
  if (process.env.NODE_ENV === 'production') {
    throw new Error('TOKEN_ENCRYPTION_KEY is required in production. A key will not be derived from the JWT secret');
  }
  if (!fallbackSecret) throw new Error('Set TOKEN_ENCRYPTION_KEY (see .env)');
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
    // Cycle 24 (635): IV 12 aur auth tag 16 bytes ka ho, ciphertext
    // khali na ho, aur har hisa asal base64url shakl mein ho. Kata
    // hua tag tamper jaanch kamzor nahi karta.
    const iv = Buffer.from(parts[1], 'base64url');
    const tag = Buffer.from(parts[2], 'base64url');
    const data = Buffer.from(parts[3], 'base64url');
    if (iv.length !== 12 || tag.length !== 16 || !data.length
        || iv.toString('base64url') !== parts[1]
        || tag.toString('base64url') !== parts[2]
        || data.toString('base64url') !== parts[3]) return null;
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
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
