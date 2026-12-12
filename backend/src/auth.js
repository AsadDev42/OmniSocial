// Password hashing (scrypt) + JWT (HS256), sirf node:crypto, koi extra package nahi
const crypto = require('crypto');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

// Timing attack se bachao: user na milay to login is dummy hash par verify karta
// hai, taake scrypt ka waqt dono sooraton mein aik jaisa lagay
const dummyHash = hashPassword(crypto.randomBytes(24).toString('hex'));

// 100-user test: scryptSync event loop rokta tha, 20 parallel login
// serial queue mein 1 second lete thay. API rastay async walay istemal
// karte hain, sync walay sirf CLI/MCP bootstrap ke liye reh gaye.
const scryptAsync = (password, salt) => new Promise((resolve, reject) => {
  crypto.scrypt(password, salt, 64, (err, key) => (err ? reject(err) : resolve(key)));
});
async function hashPasswordAsync(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = (await scryptAsync(password, salt)).toString('hex');
  return `scrypt:${salt}:${hash}`;
}
async function verifyPasswordAsync(password, stored) {
  const pw = typeof password === 'string' ? password : '';
  const parts = String(stored || '').split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt' || !parts[1] || !parts[2]) {
    await scryptAsync(pw, 'omnisocial-dummy-salt');
    return false;
  }
  const expected = Buffer.from(parts[2], 'hex');
  const actual = await scryptAsync(pw, parts[1]);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function verifyPassword(password, stored) {
  const pw = typeof password === 'string' ? password : '';
  const parts = String(stored || '').split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt' || !parts[1] || !parts[2]) {
    // Kharab stored hash par bhi utna hi scrypt kaam karo, phir false
    crypto.scryptSync(pw, 'omnisocial-dummy-salt', 64);
    return false;
  }
  const expected = Buffer.from(parts[2], 'hex');
  const actual = crypto.scryptSync(pw, parts[1], 64);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

const b64url = (buf) => Buffer.from(buf).toString('base64url');

// Issue 81: token browser mein rehta hai, is liye muddat 7 din se 1 din
function signToken(payload, secret, ttlSeconds = 24 * 3600) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64url(JSON.stringify({ tv: 0, ...payload, iat: now, exp: now + ttlSeconds })); // Cycle 13 (368)
  const sig = crypto.createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${sig}`;
}

function verifyToken(token, secret) {
  const parts = String(token || '').split('.');
  if (parts.length !== 3) return null;
  const expected = crypto.createHmac('sha256', secret).update(`${parts[0]}.${parts[1]}`).digest();
  const actual = Buffer.from(parts[2], 'base64url');
  if (expected.length !== actual.length || !crypto.timingSafeEqual(expected, actual)) return null;
  try {
    // Cycle 8 (241): alg, sub aur exp ki sakht jaanch, sirf signature kaafi nahi
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    if (!header || header.alg !== 'HS256') return null;
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
    // Cycle 13 (368): sub had mein ho aur tv asal number ho, baghair
    // tv wala purana/anjaan token login nahi kholta
    if (!payload || !Number.isInteger(payload.sub) || payload.sub < 1
        || payload.sub > 1000000000
        || !Number.isInteger(payload.tv) || payload.tv < 0) return null;
    if (!Number.isFinite(payload.exp) || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch { return null; }
}

module.exports = { hashPassword, verifyPassword, hashPasswordAsync, verifyPasswordAsync, signToken, verifyToken, dummyHash };
