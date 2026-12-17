'use strict';

// Pure-Node NIP-01 Nostr Direct Publishing Adapter (PZ-019 — 11th $0 Direct Channel)
// Zero external npm dependencies:
//   - Audited pure-JS BIP-340 Schnorr signing & verification over secp256k1 BigInt
//   - Node built-in node:crypto SHA-256 tagged hashes
//   - BIP-173 Bech32 codec for nsec1 / npub1 / note1
//   - SSRF-guarded wss:// relay validation + injectable wsFactory / transport

const crypto = require('node:crypto');
const dns = require('node:dns');
const net = require('node:net');

const NOSTR_MAX_CHARS = 100000;
const NOSTR_MAX_RELAYS = 10;
const DEFAULT_NOSTR_RELAYS = Object.freeze([
  'wss://relay.damus.io',
  'wss://nos.lol',
]);

// ============================================================================
// secp256k1 & BIP-340 Schnorr Signatures (BigInt + node:crypto SHA-256)
// ============================================================================

const SECP_P = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEFFFFFC2Fn;
const SECP_N = 0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141n;
const SECP_GX = 0x79BE667EF9DCBBAC55A06295CE870B07029BFCDB2DCE28D959F2815B16F81798n;
const SECP_GY = 0x483ADA7726A3C4655DA4FBFC0E1108A8FD17B448A68554199C47D08FFB10D4B8n;
const SQRT_EXP = (SECP_P + 1n) >> 2n;

const TAG_HASH_CACHE = new Map();

function mod(a, m = SECP_P) {
  const r = a % m;
  return r >= 0n ? r : r + m;
}

function powMod(base, exp, m = SECP_P) {
  let result = 1n;
  let b = mod(base, m);
  let e = exp;
  while (e > 0n) {
    if ((e & 1n) === 1n) result = (result * b) % m;
    b = (b * b) % m;
    e >>= 1n;
  }
  return result;
}

function invMod(a, m = SECP_P) {
  let t = 0n;
  let newT = 1n;
  let r = m;
  let newR = mod(a, m);
  if (newR === 0n) throw new Error('Modular inverse of 0 does not exist.');
  while (newR !== 0n) {
    const q = r / newR;
    [t, newT] = [newT, t - q * newT];
    [r, newR] = [newR, r - q * newR];
  }
  if (r !== 1n) throw new Error('Value is not invertible modulo m.');
  return t < 0n ? t + m : t;
}

function sha256(...buffers) {
  const h = crypto.createHash('sha256');
  for (const b of buffers) {
    h.update(Buffer.isBuffer(b) ? b : Buffer.from(b));
  }
  return h.digest();
}

function taggedHash(tag, ...buffers) {
  let tagDigest = TAG_HASH_CACHE.get(tag);
  if (!tagDigest) {
    tagDigest = sha256(Buffer.from(tag, 'utf8'));
    TAG_HASH_CACHE.set(tag, tagDigest);
  }
  return sha256(tagDigest, tagDigest, ...buffers);
}

function bytesToBigInt(bytes) {
  if (!bytes || bytes.length === 0) return 0n;
  return BigInt('0x' + Buffer.from(bytes).toString('hex'));
}

function bigIntToBytes32(num) {
  if (num < 0n) throw new Error('Expected non-negative BigInt.');
  const hex = num.toString(16).padStart(64, '0');
  if (hex.length > 64) throw new Error('BigInt exceeds 32 bytes.');
  return Buffer.from(hex, 'hex');
}

function xorBytes32(a, b) {
  const out = Buffer.alloc(32);
  for (let i = 0; i < 32; i++) out[i] = a[i] ^ b[i];
  return out;
}

// Jacobian projective arithmetic on secp256k1 (a = 0, b = 7)
function doubleJacobian(p) {
  if (!p || p.Z === 0n || p.Y === 0n) return null;
  const A = mod(p.X * p.X);
  const B = mod(p.Y * p.Y);
  const C = mod(B * B);
  const xPlusB = mod(p.X + B);
  const D = mod(2n * (mod(xPlusB * xPlusB) - A - C));
  const E = mod(3n * A);
  const F = mod(E * E);
  const X3 = mod(F - 2n * D);
  const Y3 = mod(E * (D - X3) - 8n * C);
  const Z3 = mod(2n * p.Y * p.Z);
  return { X: X3, Y: Y3, Z: Z3 };
}

function addJacobian(p1, p2) {
  if (!p1 || p1.Z === 0n) return p2;
  if (!p2 || p2.Z === 0n) return p1;
  const Z1Z1 = mod(p1.Z * p1.Z);
  const Z2Z2 = mod(p2.Z * p2.Z);
  const U1 = mod(p1.X * Z2Z2);
  const U2 = mod(p2.X * Z1Z1);
  const S1 = mod(p1.Y * p2.Z * Z2Z2);
  const S2 = mod(p2.Y * p1.Z * Z1Z1);
  if (U1 === U2) {
    if (S1 === S2) return doubleJacobian(p1);
    return null; // infinity
  }
  const H = mod(U2 - U1);
  const twoH = mod(2n * H);
  const I = mod(twoH * twoH);
  const J = mod(H * I);
  const r = mod(2n * (S2 - S1));
  const V = mod(U1 * I);
  const X3 = mod(r * r - J - 2n * V);
  const Y3 = mod(r * (V - X3) - 2n * S1 * J);
  const zSum = mod(p1.Z + p2.Z);
  const Z3 = mod((mod(zSum * zSum) - Z1Z1 - Z2Z2) * H);
  return { X: X3, Y: Y3, Z: Z3 };
}

function toAffine(p) {
  if (!p || p.Z === 0n) return null;
  const zInv = invMod(p.Z, SECP_P);
  const zInv2 = mod(zInv * zInv);
  const zInv3 = mod(zInv2 * zInv);
  return {
    x: mod(p.X * zInv2),
    y: mod(p.Y * zInv3),
  };
}

function scalarMul(scalar, baseAffine = { x: SECP_GX, y: SECP_GY }) {
  let k = mod(scalar, SECP_N);
  if (k === 0n) return null;
  let result = null;
  let addend = { X: baseAffine.x, Y: baseAffine.y, Z: 1n };
  while (k > 0n) {
    if ((k & 1n) === 1n) {
      result = addJacobian(result, addend);
    }
    addend = doubleJacobian(addend);
    k >>= 1n;
  }
  return toAffine(result);
}

function liftX(x) {
  if (x < 0n || x >= SECP_P) return null;
  const c = mod(powMod(x, 3n, SECP_P) + 7n, SECP_P);
  const y = powMod(c, SQRT_EXP, SECP_P);
  if (mod(y * y, SECP_P) !== c) return null;
  return { x, y: (y & 1n) === 0n ? y : SECP_P - y };
}

function toBuffer32(input, label) {
  if (Buffer.isBuffer(input)) {
    if (input.length !== 32) throw new Error(`${label} must be 32 bytes.`);
    return input;
  }
  if (input instanceof Uint8Array) {
    if (input.length !== 32) throw new Error(`${label} must be 32 bytes.`);
    return Buffer.from(input);
  }
  if (typeof input === 'string' && /^[0-9a-fA-F]{64}$/.test(input)) {
    return Buffer.from(input, 'hex');
  }
  throw new Error(`${label} must be 32 bytes or 64-char hex.`);
}

function getPublicKey(privKeyInput) {
  const privBuf = toBuffer32(privKeyInput, 'Private key');
  const d0 = bytesToBigInt(privBuf);
  if (d0 < 1n || d0 >= SECP_N) {
    throw new Error('Private key scalar out of secp256k1 range.');
  }
  const P = scalarMul(d0);
  if (!P) throw new Error('Failed to derive secp256k1 public key.');
  return bigIntToBytes32(P.x);
}

function signSchnorr(msgInput, privKeyInput, auxRandInput = crypto.randomBytes(32)) {
  const msg = toBuffer32(msgInput, 'Message');
  const privBuf = toBuffer32(privKeyInput, 'Private key');
  const auxRand = toBuffer32(auxRandInput, 'Auxiliary randomness');

  const d0 = bytesToBigInt(privBuf);
  if (d0 < 1n || d0 >= SECP_N) {
    throw new Error('Private key scalar out of secp256k1 range.');
  }
  const P = scalarMul(d0);
  if (!P) throw new Error('Invalid private key point.');
  const d = (P.y & 1n) === 0n ? d0 : SECP_N - d0;
  const pxBytes = bigIntToBytes32(P.x);

  const t = xorBytes32(bigIntToBytes32(d), taggedHash('BIP0340/aux', auxRand));
  const rand = taggedHash('BIP0340/nonce', t, pxBytes, msg);
  const k0 = bytesToBigInt(rand) % SECP_N;
  if (k0 === 0n) {
    throw new Error('Derived nonce k0 is zero; retry with fresh aux randomness.');
  }
  const R = scalarMul(k0);
  if (!R) throw new Error('Invalid nonce point R.');
  const k = (R.y & 1n) === 0n ? k0 : SECP_N - k0;
  const rxBytes = bigIntToBytes32(R.x);

  const e = bytesToBigInt(taggedHash('BIP0340/challenge', rxBytes, pxBytes, msg)) % SECP_N;
  const s = (k + e * d) % SECP_N;
  const sig = Buffer.concat([rxBytes, bigIntToBytes32(s)]);

  if (!verifySchnorr(sig, msg, pxBytes)) {
    throw new Error('BIP-340 self-verification failed.');
  }
  return sig;
}

function verifySchnorr(sigInput, msgInput, pubkeyInput) {
  try {
    const sig = Buffer.isBuffer(sigInput)
      ? sigInput
      : (sigInput instanceof Uint8Array
        ? Buffer.from(sigInput)
        : (typeof sigInput === 'string' && /^[0-9a-fA-F]{128}$/.test(sigInput) ? Buffer.from(sigInput, 'hex') : null));
    if (!sig || sig.length !== 64) return false;
    const msg = toBuffer32(msgInput, 'Message');
    const pub = toBuffer32(pubkeyInput, 'Public key');

    const P = liftX(bytesToBigInt(pub));
    if (!P) return false;

    const rBytes = sig.subarray(0, 32);
    const sBytes = sig.subarray(32, 64);
    const r = bytesToBigInt(rBytes);
    const s = bytesToBigInt(sBytes);
    if (r >= SECP_P || s >= SECP_N) return false;

    const e = bytesToBigInt(taggedHash('BIP0340/challenge', rBytes, pub, msg)) % SECP_N;
    const sG = scalarMul(s);
    const negEP = scalarMul(mod(SECP_N - e, SECP_N), P);
    const R = toAffine(addJacobian(
      sG ? { X: sG.x, Y: sG.y, Z: 1n } : null,
      negEP ? { X: negEP.x, Y: negEP.y, Z: 1n } : null
    ));
    if (!R || (R.y & 1n) !== 0n || R.x !== r) return false;
    return true;
  } catch {
    return false;
  }
}

// ============================================================================
// BIP-173 Bech32 Codec (nsec1 / npub1 / note1)
// ============================================================================

const BECH32_CHARSET = 'qpzry9x8gf2tvdw0s3jn54khce6mua7l';
const BECH32_CHAR_MAP = Object.create(null);
for (let i = 0; i < BECH32_CHARSET.length; i++) {
  BECH32_CHAR_MAP[BECH32_CHARSET[i]] = i;
}
const BECH32_GEN = [0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3];

function bech32Polymod(values) {
  let chk = 1;
  for (const v of values) {
    const top = chk >>> 25;
    chk = ((chk & 0x1ffffff) << 5) ^ v;
    for (let i = 0; i < 5; i++) {
      if ((top >>> i) & 1) chk ^= BECH32_GEN[i];
    }
  }
  return chk >>> 0;
}

function bech32HrpExpand(hrp) {
  const out = [];
  for (let i = 0; i < hrp.length; i++) out.push(hrp.charCodeAt(i) >>> 5);
  out.push(0);
  for (let i = 0; i < hrp.length; i++) out.push(hrp.charCodeAt(i) & 31);
  return out;
}

function convertBits(data, fromBits, toBits, pad) {
  let acc = 0;
  let bits = 0;
  const maxv = (1 << toBits) - 1;
  const out = [];
  for (const value of data) {
    if (value < 0 || (value >>> fromBits) !== 0) return null;
    acc = (acc << fromBits) | value;
    bits += fromBits;
    while (bits >= toBits) {
      bits -= toBits;
      out.push((acc >>> bits) & maxv);
    }
  }
  if (pad) {
    if (bits > 0) out.push((acc << (toBits - bits)) & maxv);
  } else if (bits >= fromBits || ((acc << (toBits - bits)) & maxv) !== 0) {
    return null;
  }
  return out;
}

function bech32Encode(hrp, bytes) {
  const cleanHrp = String(hrp || '').toLowerCase();
  if (!cleanHrp || cleanHrp.length > 83) throw new Error('Invalid Bech32 HRP.');
  const words = convertBits(bytes, 8, 5, true);
  if (!words) throw new Error('Failed to convert bytes to Bech32 words.');
  const values = [...bech32HrpExpand(cleanHrp), ...words, 0, 0, 0, 0, 0, 0];
  const modVal = bech32Polymod(values) ^ 1;
  const checksum = [];
  for (let i = 0; i < 6; i++) {
    checksum.push((modVal >>> (5 * (5 - i))) & 31);
  }
  return `${cleanHrp}1${[...words, ...checksum].map((w) => BECH32_CHARSET[w]).join('')}`;
}

function bech32Decode(raw) {
  if (typeof raw !== 'string') return null;
  const str = raw.trim();
  if (str.length < 8 || str.length > 256) return null;
  let hasLower = false;
  let hasUpper = false;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    if (c < 33 || c > 126) return null;
    if (c >= 97 && c <= 122) hasLower = true;
    if (c >= 65 && c <= 90) hasUpper = true;
  }
  if (hasLower && hasUpper) return null;
  const lower = str.toLowerCase();
  const sep = lower.lastIndexOf('1');
  if (sep < 1 || sep + 7 > lower.length) return null;
  const hrp = lower.slice(0, sep);
  const dataPart = lower.slice(sep + 1);
  const words = [];
  for (let i = 0; i < dataPart.length; i++) {
    const ch = dataPart[i];
    if (!Object.prototype.hasOwnProperty.call(BECH32_CHAR_MAP, ch)) return null;
    words.push(BECH32_CHAR_MAP[ch]);
  }
  if (bech32Polymod([...bech32HrpExpand(hrp), ...words]) !== 1) return null;
  const payloadWords = words.slice(0, -6);
  const bytes = convertBits(payloadWords, 5, 8, false);
  if (!bytes) return null;
  return { hrp, bytes: Buffer.from(bytes) };
}

function decodeNsec(rawKey) {
  if (typeof rawKey !== 'string' || !rawKey.trim()) {
    return { ok: false, error: 'Nostr nsec private key is required.' };
  }
  const trimmed = rawKey.trim();
  let privKeyBytes = null;
  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    privKeyBytes = Buffer.from(trimmed.toLowerCase(), 'hex');
  } else if (/^nsec1/i.test(trimmed)) {
    const decoded = bech32Decode(trimmed);
    if (!decoded || decoded.hrp !== 'nsec' || decoded.bytes.length !== 32) {
      return { ok: false, error: 'Nostr nsec key has an invalid Bech32 encoding or checksum.' };
    }
    privKeyBytes = decoded.bytes;
  } else {
    return { ok: false, error: 'Nostr private key must be a valid Bech32 nsec1... key or 64-character hex scalar.' };
  }

  const scalar = bytesToBigInt(privKeyBytes);
  if (scalar < 1n || scalar >= SECP_N) {
    return { ok: false, error: 'Nostr private key scalar is out of valid secp256k1 range.' };
  }

  const pubkeyBytes = getPublicKey(privKeyBytes);
  const pubkeyHex = pubkeyBytes.toString('hex');
  const npub = bech32Encode('npub', pubkeyBytes);
  const nsec = bech32Encode('nsec', privKeyBytes);

  return {
    ok: true,
    privKeyBytes,
    privKeyHex: privKeyBytes.toString('hex'),
    nsec,
    pubkeyBytes,
    pubkeyHex,
    npub,
  };
}

function encodeNpub(pubkeyInput) {
  return bech32Encode('npub', toBuffer32(pubkeyInput, 'Public key'));
}

function encodeNote(eventIdInput) {
  return bech32Encode('note', toBuffer32(eventIdInput, 'Event ID'));
}

// ============================================================================
// SSRF-Safe Relay URL Validation & Config Validation
// ============================================================================

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F-\u009F]/;
const VISIBLE_CHAR_RE = /[^\s\p{M}\u00AD\u180E\u200B-\u200F\u202A-\u202E\u2060\u2066-\u206F\u2800\u3164\uFE0E\uFE0F\uFEFF\uFFA0\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u;
const BLOCKED_HOST_SUFFIXES = [
  '.localhost',
  '.local',
  '.internal',
  '.localdomain',
  '.home.arpa',
  '.lan',
  '.intranet',
  '.corp',
];
const BLOCKED_EXACT_HOSTS = new Set([
  'localhost',
  'localhost.',
  'metadata.google.internal',
  'metadata.goog',
  'metadata',
  'instance-data',
]);

function isBlockedRelayHostname(hostname) {
  const lower = String(hostname || '').toLowerCase();
  if (!lower || lower.endsWith('.')) return true;
  if (BLOCKED_EXACT_HOSTS.has(lower)) return true;
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(lower) || lower.startsWith('[') || lower.includes(':')) return true;
  if (BLOCKED_HOST_SUFFIXES.some((s) => lower.endsWith(s))) return true;
  const labels = lower.split('.');
  if (labels.length < 2) return true;
  for (const label of labels) {
    if (!label || label.length > 63 || !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)) return true;
  }
  const tld = labels[labels.length - 1];
  return !(/^[a-z]{2,63}$/.test(tld) || /^xn--[a-z0-9-]{2,59}$/.test(tld));
}

function isPrivateOrSpecialIpv4(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return true;
  const [a, b, c] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
  if (a === 192 && b === 168) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a === 198 && b === 51 && c === 100) return true;
  if (a === 203 && b === 0 && c === 113) return true;
  if (a >= 224) return true;
  return false;
}

function isPrivateOrSpecialIpLocal(rawIp) {
  const ip = String(rawIp || '').trim().replace(/^\[|\]$/g, '').split('%')[0];
  const ver = net.isIP(ip);
  if (ver === 4) return isPrivateOrSpecialIpv4(ip);
  if (ver !== 6) return true;
  const lower = ip.toLowerCase();
  if (lower === '::' || lower === '::1' || lower.startsWith('fc') || lower.startsWith('fd')
      || lower.startsWith('fe8') || lower.startsWith('fe9') || lower.startsWith('fea') || lower.startsWith('feb')
      || lower.startsWith('ff') || lower.startsWith('2001:db8:')) {
    return true;
  }
  const v4Match = /::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(lower);
  if (v4Match) return isPrivateOrSpecialIpv4(v4Match[1]);
  return false;
}

function validateNostrRelayUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    return { ok: false, error: 'Relay URL must be a non-empty wss:// string.' };
  }
  const value = rawUrl.trim();
  if (value.length > 256) {
    return { ok: false, error: 'Nostr relay URL exceeds 256 characters.' };
  }
  if (CONTROL_CHARS_RE.test(value) || value.includes('\\') || /\s/.test(value)) {
    return { ok: false, error: 'Nostr relay URL contains disallowed whitespace, backslashes, or control characters.' };
  }
  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return { ok: false, error: `Nostr relay URL "${value}" is invalid.` };
  }
  if (parsed.protocol !== 'wss:') {
    return { ok: false, error: `Nostr relay URL "${value}" must use wss://.` };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Nostr relay URL must not embed credentials.' };
  }
  if (parsed.port && parsed.port !== '443') {
    return { ok: false, error: 'Nostr relay URL must use the standard wss port (443).' };
  }
  if (isBlockedRelayHostname(parsed.hostname)) {
    return { ok: false, error: `Nostr relay host "${parsed.hostname}" is not an allowed public wss:// hostname.` };
  }
  if (parsed.hash) {
    return { ok: false, error: 'Nostr relay URL must not contain URL fragments.' };
  }
  const normalized = parsed.pathname === '/' && !parsed.search
    ? `wss://${parsed.hostname}`
    : parsed.href;
  return { ok: true, url: normalized, hostname: parsed.hostname };
}

function validateNostrRelays(rawRelays) {
  if (rawRelays === undefined || rawRelays === null || rawRelays === '') {
    return { ok: true, relays: [...DEFAULT_NOSTR_RELAYS] };
  }
  let list;
  if (typeof rawRelays === 'string') {
    list = rawRelays.split(/[,\n]+/).map((s) => s.trim()).filter(Boolean);
    if (list.length === 0) {
      return { ok: true, relays: [...DEFAULT_NOSTR_RELAYS] };
    }
  } else if (Array.isArray(rawRelays)) {
    list = rawRelays;
    if (list.length === 0) {
      return { ok: true, relays: [...DEFAULT_NOSTR_RELAYS] };
    }
  } else {
    return { ok: false, error: 'Nostr relays must be a comma-separated string or array of wss:// URLs.' };
  }
  if (list.length > NOSTR_MAX_RELAYS) {
    return { ok: false, error: `Nostr supports at most ${NOSTR_MAX_RELAYS} relays.` };
  }
  const seen = new Set();
  const normalized = [];
  for (const item of list) {
    const checked = validateNostrRelayUrl(item);
    if (!checked.ok) return { ok: false, error: checked.error };
    if (!seen.has(checked.url)) {
      seen.add(checked.url);
      normalized.push(checked.url);
    }
  }
  return { ok: true, relays: normalized };
}

async function verifyRelayDns(relayUrl, lookupImpl) {
  let parsed;
  try {
    parsed = new URL(relayUrl);
  } catch {
    return { ok: false, error: 'Invalid relay URL.' };
  }
  if (isBlockedRelayHostname(parsed.hostname)) {
    return { ok: false, error: `Blocked non-public relay host "${parsed.hostname}".` };
  }
  if (typeof lookupImpl !== 'function') return { ok: true };
  let records;
  try {
    records = await lookupImpl(parsed.hostname, { all: true });
  } catch {
    return { ok: false, error: `Could not resolve public DNS for relay "${parsed.hostname}".` };
  }
  const list = Array.isArray(records) ? records : (records ? [records] : []);
  if (!list.length) {
    return { ok: false, error: `No DNS records resolved for relay "${parsed.hostname}".` };
  }
  for (const entry of list) {
    const addr = typeof entry === 'string' ? entry : entry && entry.address;
    if (!addr || isPrivateOrSpecialIpLocal(addr)) {
      return { ok: false, error: `Relay host "${parsed.hostname}" resolved to a private or reserved IP address.` };
    }
  }
  return { ok: true };
}

function validateNostrConfig(config) {
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    return { ok: false, code: 'invalid_config', error: 'Nostr config must be an object.', errors: ['Nostr config must be an object.'] };
  }
  const rawKey = config.nsec !== undefined ? config.nsec : config.privateKey;
  const decoded = decodeNsec(rawKey);
  if (!decoded.ok) {
    return { ok: false, code: 'invalid_config', error: decoded.error, errors: [decoded.error] };
  }
  const relaysRes = validateNostrRelays(config.relays);
  if (!relaysRes.ok) {
    return { ok: false, code: 'invalid_config', error: relaysRes.error, errors: [relaysRes.error] };
  }
  return {
    ok: true,
    normalized: {
      nsec: decoded.nsec,
      relays: relaysRes.relays,
      pubkey: decoded.pubkeyHex,
      npub: decoded.npub,
    },
  };
}

function redactNostrSecrets(text, secrets = []) {
  let out = String(text ?? '');
  const ordered = [...new Set(secrets.filter((s) => typeof s === 'string' && s.length >= 4))]
    .sort((a, b) => b.length - a.length);
  for (const s of ordered) {
    if (out.includes(s)) out = out.split(s).join('[redacted]');
  }
  return out;
}

// ============================================================================
// NIP-01 Event Construction, Verification & Relay Transport
// ============================================================================

function computeEventId(event) {
  const serialized = JSON.stringify([
    0,
    event.pubkey,
    event.created_at,
    event.kind,
    event.tags,
    event.content,
  ]);
  return sha256(Buffer.from(serialized, 'utf8')).toString('hex');
}

function buildSignedNoteEvent({
  privKeyBytes,
  content,
  tags = [],
  createdAt,
  auxRand,
}) {
  const pubkeyBytes = getPublicKey(privKeyBytes);
  const pubkey = pubkeyBytes.toString('hex');
  const created_at = Number.isInteger(createdAt) ? createdAt : Math.floor(Date.now() / 1000);
  const cleanTags = Array.isArray(tags)
    ? tags.map((t) => (Array.isArray(t) ? t.map((v) => String(v)) : [])).filter((t) => t.length > 0)
    : [];
  const unsigned = {
    pubkey,
    created_at,
    kind: 1,
    tags: cleanTags,
    content: String(content ?? ''),
  };
  const id = computeEventId(unsigned);
  const sig = signSchnorr(Buffer.from(id, 'hex'), privKeyBytes, auxRand).toString('hex');
  return { id, ...unsigned, sig };
}

function verifyNoteEvent(event) {
  if (!event || typeof event !== 'object') return false;
  if (typeof event.id !== 'string' || !/^[0-9a-f]{64}$/.test(event.id)) return false;
  if (typeof event.pubkey !== 'string' || !/^[0-9a-f]{64}$/.test(event.pubkey)) return false;
  if (typeof event.sig !== 'string' || !/^[0-9a-f]{128}$/.test(event.sig)) return false;
  if (!Number.isInteger(event.created_at) || !Number.isInteger(event.kind)) return false;
  if (!Array.isArray(event.tags) || typeof event.content !== 'string') return false;
  if (computeEventId(event) !== event.id) return false;
  return verifySchnorr(event.sig, event.id, event.pubkey);
}

function attachWsHandlers(ws, handlers) {
  if (typeof ws.addEventListener === 'function') {
    ws.addEventListener('open', handlers.onOpen);
    ws.addEventListener('message', (evt) => handlers.onMessage(evt && evt.data !== undefined ? evt.data : evt));
    ws.addEventListener('error', (evt) => handlers.onError(evt && evt.error ? evt.error : evt));
    ws.addEventListener('close', handlers.onClose);
    return;
  }
  if (typeof ws.on === 'function') {
    ws.on('open', handlers.onOpen);
    ws.on('message', (data) => handlers.onMessage(data));
    ws.on('error', (err) => handlers.onError(err));
    ws.on('close', handlers.onClose);
    return;
  }
  ws.onopen = handlers.onOpen;
  ws.onmessage = (evt) => handlers.onMessage(evt && evt.data !== undefined ? evt.data : evt);
  ws.onerror = (evt) => handlers.onError(evt && evt.error ? evt.error : evt);
  ws.onclose = handlers.onClose;
}

function sendEventOverWebSocket(relayUrl, event, { wsFactory, timeoutMs = 15000 } = {}) {
  return new Promise((resolve) => {
    let settled = false;
    let ws = null;
    const finish = (outcome) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { if (ws && typeof ws.close === 'function') ws.close(); } catch { /* ignore */ }
      resolve(outcome);
    };
    const timer = setTimeout(() => {
      finish({ relay: relayUrl, ok: false, error: `Relay timeout after ${timeoutMs}ms` });
    }, timeoutMs);
    if (typeof timer.unref === 'function') timer.unref();

    try {
      const factory = typeof wsFactory === 'function'
        ? wsFactory
        : (url) => {
            if (typeof globalThis.WebSocket !== 'function') {
              throw new Error('WebSocket runtime is unavailable in this Node process.');
            }
            return new globalThis.WebSocket(url);
          };
      ws = factory(relayUrl);
    } catch (err) {
      finish({ relay: relayUrl, ok: false, error: err && err.message ? err.message : 'Failed to open WebSocket' });
      return;
    }

    attachWsHandlers(ws, {
      onOpen: () => {
        try {
          ws.send(JSON.stringify(['EVENT', event]));
        } catch (err) {
          finish({ relay: relayUrl, ok: false, error: err && err.message ? err.message : 'Send failed' });
        }
      },
      onMessage: (rawData) => {
        const text = Buffer.isBuffer(rawData) ? rawData.toString('utf8') : String(rawData || '');
        let parsed;
        try { parsed = JSON.parse(text); } catch { return; }
        if (Array.isArray(parsed) && parsed[0] === 'OK' && parsed[1] === event.id) {
          finish({
            relay: relayUrl,
            ok: Boolean(parsed[2]),
            message: typeof parsed[3] === 'string' ? parsed[3] : '',
          });
        } else if (Array.isArray(parsed) && parsed[0] === 'NOTICE') {
          // Wait for OK unless relay immediately closes; remember notice only if needed
        }
      },
      onError: (err) => {
        finish({ relay: relayUrl, ok: false, error: (err && err.message) || 'Relay socket error' });
      },
      onClose: () => {
        finish({ relay: relayUrl, ok: false, error: 'Relay closed before confirming OK receipt.' });
      },
    });
  });
}

function probeRelayOverWebSocket(relayUrl, { wsFactory, timeoutMs = 10000 } = {}) {
  return new Promise((resolve) => {
    let settled = false;
    let ws = null;
    const finish = (outcome) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { if (ws && typeof ws.close === 'function') ws.close(); } catch { /* ignore */ }
      resolve(outcome);
    };
    const timer = setTimeout(() => {
      finish({ relay: relayUrl, ok: false, error: `Relay probe timeout after ${timeoutMs}ms` });
    }, timeoutMs);
    if (typeof timer.unref === 'function') timer.unref();

    try {
      const factory = typeof wsFactory === 'function'
        ? wsFactory
        : (url) => {
            if (typeof globalThis.WebSocket !== 'function') {
              throw new Error('WebSocket runtime is unavailable in this Node process.');
            }
            return new globalThis.WebSocket(url);
          };
      ws = factory(relayUrl);
    } catch (err) {
      finish({ relay: relayUrl, ok: false, error: err && err.message ? err.message : 'Failed to open WebSocket' });
      return;
    }

    attachWsHandlers(ws, {
      onOpen: () => {
        try {
          if (typeof ws.send === 'function') {
            ws.send(JSON.stringify(['CLOSE', 'omnisocial-probe']));
          }
        } catch { /* handshake already succeeded */ }
        finish({ relay: relayUrl, ok: true });
      },
      onMessage: () => {},
      onError: (err) => {
        finish({ relay: relayUrl, ok: false, error: (err && err.message) || 'Relay socket error' });
      },
      onClose: () => {
        finish({ relay: relayUrl, ok: false, error: 'Relay closed before WebSocket handshake completed.' });
      },
    });
  });
}

async function dispatchEventToRelays(relays, event, { wsFactory, transport, timeoutMs = 15000 } = {}) {
  const results = await Promise.all(
    relays.map(async (relayUrl) => {
      if (typeof transport === 'function') {
        try {
          const out = await transport(relayUrl, event, { timeoutMs });
          return {
            relay: relayUrl,
            ok: Boolean(out && out.ok),
            message: out && out.message ? String(out.message) : '',
            error: out && out.error ? String(out.error) : '',
          };
        } catch (err) {
          return { relay: relayUrl, ok: false, error: (err && err.message) || 'Transport error' };
        }
      }
      return sendEventOverWebSocket(relayUrl, event, { wsFactory, timeoutMs });
    })
  );
  const accepted = results.filter((r) => r.ok).map((r) => r.relay);
  const rejected = results.filter((r) => !r.ok).map((r) => ({
    relay: r.relay,
    reason: r.message || r.error || 'rejected',
  }));
  return { accepted, rejected, results };
}

function parseThreadItemsList(raw) {
  if (!raw) return [];
  let list = raw;
  if (typeof raw === 'string') {
    try { list = JSON.parse(raw); } catch { return []; }
  }
  if (!Array.isArray(list)) return [];
  const out = [];
  for (const item of list) {
    if (typeof item === 'string' && VISIBLE_CHAR_RE.test(item)) {
      out.push({ text: item });
    } else if (item && typeof item === 'object' && typeof item.text === 'string' && VISIBLE_CHAR_RE.test(item.text)) {
      out.push({
        text: item.text,
        media: typeof item.media === 'string' ? item.media.trim() : '',
      });
    }
  }
  return out;
}

function resolvePostMeta(post) {
  if (!post || typeof post !== 'object') return {};
  const raw = post.platform_meta !== undefined ? post.platform_meta : post.platformMeta;
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }
  return typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
}

async function publishNostrThreadItem({
  text,
  media = '',
  rootEventId,
  parentEventId,
  config,
  relaysOverride,
  lookupImpl,
  wsFactory,
  transport,
  timeoutMs = 15000,
  now = new Date(),
  onBeforeSend,
} = {}) {
  const cfgCheck = validateNostrConfig(config);
  if (!cfgCheck.ok) {
    return { ok: false, state: 'failed', platform: 'nostr', code: 'invalid_config', detail: cfgCheck.error };
  }
  const decoded = decodeNsec(cfgCheck.normalized.nsec);
  const secrets = [cfgCheck.normalized.nsec, decoded.privKeyHex, config?.nsec, config?.privateKey].filter(Boolean);

  if (typeof text !== 'string' || !VISIBLE_CHAR_RE.test(text)) {
    return { ok: false, state: 'failed', platform: 'nostr', code: 'caption_empty', detail: 'Nostr reply text is required.' };
  }
  const bodyContent = media && /^https:\/\//i.test(String(media).trim())
    ? `${text.trim()}\n\n${String(media).trim()}`
    : text;
  if ([...bodyContent].length > NOSTR_MAX_CHARS) {
    return { ok: false, state: 'failed', platform: 'nostr', code: 'caption_too_long', detail: `Nostr note exceeds ${NOSTR_MAX_CHARS} characters.` };
  }
  if (!rootEventId || !/^[0-9a-f]{64}$/i.test(String(rootEventId))) {
    return { ok: false, state: 'failed', platform: 'nostr', code: 'invalid_post', detail: 'Valid 64-char hex rootEventId is required for Nostr thread replies.' };
  }

  let relays = cfgCheck.normalized.relays;
  if (relaysOverride !== undefined) {
    const rCheck = validateNostrRelays(relaysOverride);
    if (!rCheck.ok) {
      return { ok: false, state: 'failed', platform: 'nostr', code: 'invalid_post', detail: rCheck.error };
    }
    relays = rCheck.relays;
  }

  const effectiveLookup = typeof lookupImpl === 'function'
    ? lookupImpl
    : (!wsFactory && !transport ? (host, opts) => dns.promises.lookup(host, opts) : null);
  if (effectiveLookup) {
    for (const relay of relays) {
      const dnsCheck = await verifyRelayDns(relay, effectiveLookup);
      if (!dnsCheck.ok) {
        return {
          ok: false,
          state: 'failed',
          platform: 'nostr',
          code: 'ssrf_blocked',
          detail: `Nostr relay blocked by SSRF guard: ${redactNostrSecrets(dnsCheck.error, secrets)}`,
        };
      }
    }
  }

  const primaryRelay = relays[0] || '';
  const rootHex = String(rootEventId).toLowerCase();
  const parentHex = parentEventId && /^[0-9a-f]{64}$/i.test(String(parentEventId))
    ? String(parentEventId).toLowerCase()
    : rootHex;

  const tags = [
    ['e', rootHex, primaryRelay, 'root'],
  ];
  if (parentHex !== rootHex) {
    tags.push(['e', parentHex, primaryRelay, 'reply']);
  }
  tags.push(['p', decoded.pubkeyHex]);

  const createdAt = Math.floor((now instanceof Date ? now : new Date(now)).getTime() / 1000);
  const event = buildSignedNoteEvent({
    privKeyBytes: decoded.privKeyBytes,
    content: bodyContent,
    tags,
    createdAt,
  });

  if (typeof onBeforeSend === 'function') onBeforeSend();
  const dispatch = await dispatchEventToRelays(relays, event, { wsFactory, transport, timeoutMs });
  if (dispatch.accepted.length === 0) {
    const firstReason = dispatch.rejected[0] ? dispatch.rejected[0].reason : 'no relays accepted event';
    return {
      ok: false,
      state: 'failed',
      platform: 'nostr',
      code: 'upstream_error',
      detail: `Nostr thread reply rejected by all relays: ${redactNostrSecrets(firstReason, secrets)}`,
      relays_rejected: dispatch.rejected,
    };
  }
  const noteId = encodeNote(event.id);
  const postUrl = `https://njump.me/${noteId}`;
  return {
    ok: true,
    state: 'published',
    platform: 'nostr',
    provider: 'direct:nostr',
    provider_post_id: event.id,
    provider_post_url: postUrl,
    detail: `Published Nostr thread reply to ${dispatch.accepted.length}/${relays.length} relay(s) | provider_post_id: ${event.id} | provider_post_url: ${postUrl}`,
    receipt: {
      event_id: event.id,
      note_id: noteId,
      pubkey: decoded.pubkeyHex,
      npub: decoded.npub,
      relays_accepted: dispatch.accepted,
      relays_rejected: dispatch.rejected,
      event,
    },
  };
}

async function publishNostr({
  post,
  cfg,
  lookupImpl,
  onBeforeSend,
  timeoutMs = 15000,
  now = new Date(),
  wsFactory,
  transport,
} = {}) {
  const cfgCheck = validateNostrConfig(cfg);
  if (!cfgCheck.ok) {
    return { ok: false, state: 'failed', platform: 'nostr', code: 'invalid_config', detail: cfgCheck.error };
  }
  const decoded = decodeNsec(cfgCheck.normalized.nsec);
  const secrets = [cfgCheck.normalized.nsec, decoded.privKeyHex, cfg?.nsec, cfg?.privateKey].filter(Boolean);

  const rawText = typeof post.text === 'string' ? post.text : '';
  if (!VISIBLE_CHAR_RE.test(rawText)) {
    return { ok: false, state: 'failed', platform: 'nostr', code: 'caption_empty', detail: 'Nostr note text cannot be empty. No event was sent.' };
  }

  let content = rawText;
  if (post.media && typeof post.media === 'string' && post.media.trim()) {
    const m = post.media.trim();
    if (!/^https:\/\//i.test(m)) {
      return { ok: false, state: 'failed', platform: 'nostr', code: 'invalid_post', detail: 'Nostr media attachment must be an https:// URL. No event was sent.' };
    }
    if (!content.includes(m)) content = `${content.trimEnd()}\n\n${m}`;
  }

  const charCount = [...content].length;
  if (charCount > NOSTR_MAX_CHARS) {
    return {
      ok: false,
      state: 'failed',
      platform: 'nostr',
      code: 'caption_too_long',
      detail: `Nostr note exceeds ${NOSTR_MAX_CHARS} characters (${charCount}). No event was sent.`,
    };
  }

  const meta = resolvePostMeta(post);
  let relays = cfgCheck.normalized.relays;
  if (meta.relays !== undefined) {
    const rCheck = validateNostrRelays(meta.relays);
    if (!rCheck.ok) {
      return { ok: false, state: 'failed', platform: 'nostr', code: 'invalid_post', detail: rCheck.error };
    }
    relays = rCheck.relays;
  }

  const tags = [];
  if (Array.isArray(meta.hashtags)) {
    for (const h of meta.hashtags.slice(0, 20)) {
      if (typeof h === 'string' && h.trim()) {
        tags.push(['t', h.trim().replace(/^#+/, '').toLowerCase()]);
      }
    }
  }
  if (typeof meta.content_warning === 'string' && meta.content_warning.trim()) {
    tags.push(['content-warning', meta.content_warning.trim()]);
  }
  if (typeof meta.reply_to === 'string' && meta.reply_to.trim()) {
    const replyHex = meta.reply_to.trim().toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(replyHex)) {
      return { ok: false, state: 'failed', platform: 'nostr', code: 'invalid_post', detail: 'platform_meta.reply_to must be a 64-character hex Nostr event ID.' };
    }
    tags.push(['e', replyHex, relays[0] || '', 'reply']);
  }

  // SSRF check every target relay before any socket opens
  const effectiveLookup = typeof lookupImpl === 'function'
    ? lookupImpl
    : (!wsFactory && !transport ? (host, opts) => dns.promises.lookup(host, opts) : null);
  if (effectiveLookup) {
    for (const relay of relays) {
      const dnsCheck = await verifyRelayDns(relay, effectiveLookup);
      if (!dnsCheck.ok) {
        return {
          ok: false,
          state: 'failed',
          platform: 'nostr',
          code: 'ssrf_blocked',
          detail: `Nostr relay blocked by SSRF guard: ${redactNostrSecrets(dnsCheck.error, secrets)}`,
        };
      }
    }
  }

  const baseTs = Math.floor((now instanceof Date ? now : new Date(now)).getTime() / 1000);
  const rootEvent = buildSignedNoteEvent({
    privKeyBytes: decoded.privKeyBytes,
    content,
    tags,
    createdAt: baseTs,
  });

  if (typeof onBeforeSend === 'function') onBeforeSend();
  const rootDispatch = await dispatchEventToRelays(relays, rootEvent, { wsFactory, transport, timeoutMs });
  if (rootDispatch.accepted.length === 0) {
    const firstReason = rootDispatch.rejected[0] ? rootDispatch.rejected[0].reason : 'no relays accepted event';
    return {
      ok: false,
      state: 'failed',
      platform: 'nostr',
      code: 'upstream_error',
      detail: `Nostr publish failed on all relays: ${redactNostrSecrets(firstReason, secrets)}`,
      relays_rejected: rootDispatch.rejected,
    };
  }

  // Immediate thread follow-ups when thread_delay_minutes is 0 (delayed ones are handled by scheduler JobStore)
  const delayMins = Number(post.thread_delay_minutes || 0);
  const threadItems = delayMins > 0 ? [] : parseThreadItemsList(post.thread_items);
  const threadEventIds = [];
  const threadEvents = [];
  let prevId = rootEvent.id;

  for (let i = 0; i < threadItems.length; i++) {
    const item = threadItems[i];
    const itemContent = item.media && /^https:\/\//i.test(item.media) && !item.text.includes(item.media)
      ? `${item.text.trimEnd()}\n\n${item.media}`
      : item.text;
    const replyTags = [
      ['e', rootEvent.id, relays[0] || '', 'root'],
    ];
    if (prevId !== rootEvent.id) {
      replyTags.push(['e', prevId, relays[0] || '', 'reply']);
    }
    replyTags.push(['p', decoded.pubkeyHex]);

    const replyEvent = buildSignedNoteEvent({
      privKeyBytes: decoded.privKeyBytes,
      content: itemContent,
      tags: replyTags,
      createdAt: baseTs + i + 1,
    });
    const replyDispatch = await dispatchEventToRelays(relays, replyEvent, { wsFactory, transport, timeoutMs });
    if (replyDispatch.accepted.length > 0) {
      threadEventIds.push(replyEvent.id);
      threadEvents.push(replyEvent);
      prevId = replyEvent.id;
    }
  }

  const noteId = encodeNote(rootEvent.id);
  const postUrl = `https://njump.me/${noteId}`;

  return {
    ok: true,
    state: 'published',
    platform: 'nostr',
    provider: 'direct:nostr',
    provider_post_id: rootEvent.id,
    provider_post_url: postUrl,
    detail: `Published directly to Nostr (${rootDispatch.accepted.length}/${relays.length} relays)${threadEventIds.length ? ` + ${threadEventIds.length} thread reply(ies)` : ''} | provider_post_id: ${rootEvent.id} | provider_post_url: ${postUrl}`,
    receipt: {
      event_id: rootEvent.id,
      note_id: noteId,
      pubkey: decoded.pubkeyHex,
      npub: decoded.npub,
      relays_accepted: rootDispatch.accepted,
      relays_rejected: rootDispatch.rejected,
      thread_event_ids: threadEventIds,
      event: rootEvent,
      thread_events: threadEvents,
    },
  };
}

async function testNostrConnection(rawConfig, {
  wsFactory,
  transport,
  lookupImpl,
  timeoutMs = 10000,
} = {}) {
  const cfgCheck = validateNostrConfig(rawConfig);
  if (!cfgCheck.ok) {
    return { ok: false, code: 'invalid_config', error: cfgCheck.error };
  }
  const decoded = decodeNsec(cfgCheck.normalized.nsec);
  const secrets = [cfgCheck.normalized.nsec, decoded.privKeyHex, rawConfig?.nsec, rawConfig?.privateKey].filter(Boolean);
  const relays = cfgCheck.normalized.relays;

  const effectiveLookup = typeof lookupImpl === 'function'
    ? lookupImpl
    : (!wsFactory && !transport ? (host, opts) => dns.promises.lookup(host, opts) : null);
  if (effectiveLookup) {
    for (const relay of relays) {
      const dnsCheck = await verifyRelayDns(relay, effectiveLookup);
      if (!dnsCheck.ok) {
        return {
          ok: false,
          code: 'ssrf_blocked',
          error: `Outbound test blocked by SSRF guard: ${redactNostrSecrets(dnsCheck.error, secrets)}`,
        };
      }
    }
  }

  const probes = await Promise.all(
    relays.map(async (relayUrl) => {
      if (typeof transport === 'function') {
        try {
          const out = await transport(relayUrl, null, { probe: true, timeoutMs });
          return { relay: relayUrl, ok: Boolean(out && out.ok), error: out && out.error ? String(out.error) : '' };
        } catch (err) {
          return { relay: relayUrl, ok: false, error: (err && err.message) || 'Transport error' };
        }
      }
      return probeRelayOverWebSocket(relayUrl, { wsFactory, timeoutMs });
    })
  );

  const reachable = probes.filter((p) => p.ok).map((p) => p.relay);
  if (!reachable.length) {
    const firstErr = probes[0] ? probes[0].error : 'Unable to connect to any Nostr relay.';
    return {
      ok: false,
      code: 'network_error',
      error: `Nostr relay connection test failed: ${redactNostrSecrets(firstErr, secrets)}`,
    };
  }
  return {
    ok: true,
    detail: `Verified Nostr key (${decoded.npub.slice(0, 16)}...) and connected to ${reachable.length}/${relays.length} relay(s).`,
    npub: decoded.npub,
    pubkey: decoded.pubkeyHex,
    relays_reachable: reachable,
  };
}

module.exports = {
  NOSTR_MAX_CHARS,
  NOSTR_MAX_RELAYS,
  DEFAULT_NOSTR_RELAYS,
  SECP_P,
  SECP_N,
  SECP_GX,
  SECP_GY,
  taggedHash,
  getPublicKey,
  signSchnorr,
  verifySchnorr,
  bech32Encode,
  bech32Decode,
  decodeNsec,
  encodeNpub,
  encodeNote,
  validateNostrRelayUrl,
  validateNostrRelays,
  validateNostrConfig,
  verifyRelayDns,
  computeEventId,
  buildSignedNoteEvent,
  verifyNoteEvent,
  publishNostr,
  publishNostrThreadItem,
  testNostrConnection,
};
