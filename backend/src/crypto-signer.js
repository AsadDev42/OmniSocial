'use strict';

// Algorithm-agile cryptographic identity & signing module (pure Node node:crypto).
// Key separation: Ed25519 / ECDSA-P256 asymmetric signing ONLY (never mixed with
// AES-256-GCM token encryption in crypto-box.js or HMAC-SHA256 JWT sessions in auth.js).
const crypto = require('node:crypto');
const { loadKey, encryptToken, decryptToken } = require('./crypto-box');
const { rollbackIfActive } = require('./sqlite-transactions');

const ROOT_SIGNER_SETTING_KEY = 'omni_system_root_signer_v1';
const B64URL_RE = /^[A-Za-z0-9_-]+$/;

function normalizeValue(value) {
  if (value === null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'bigint') return value.toString();
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'boolean' || typeof value === 'string') return value;
  if (Array.isArray(value)) {
    return value.map((item) => (item === undefined || typeof item === 'function' || typeof item === 'symbol'
      ? null
      : normalizeValue(item)));
  }
  if (typeof value === 'object') {
    if (typeof value.toJSON === 'function') {
      return normalizeValue(value.toJSON());
    }
    const sorted = {};
    const keys = Object.keys(value).sort();
    for (const k of keys) {
      const v = value[k];
      if (v === undefined || typeof v === 'function' || typeof v === 'symbol') continue;
      sorted[k] = normalizeValue(v);
    }
    return sorted;
  }
  return null;
}

/**
 * Deterministic canonical JSON serialization with lexicographically sorted object keys
 * and compact separators. Must match backend/scripts/verify-evidence-chain.cjs.
 */
function canonicalJson(obj) {
  return JSON.stringify(normalizeValue(obj));
}

function toBuffer(strOrBuf) {
  if (Buffer.isBuffer(strOrBuf)) return strOrBuf;
  if (strOrBuf instanceof Uint8Array) return Buffer.from(strOrBuf.buffer, strOrBuf.byteOffset, strOrBuf.byteLength);
  if (typeof strOrBuf === 'string') return Buffer.from(strOrBuf, 'utf8');
  throw new TypeError('Expected string, Buffer, or Uint8Array');
}

function sha256Hex(strOrBuf) {
  return crypto.createHash('sha256').update(toBuffer(strOrBuf)).digest('hex');
}

function makeKeyId(alg, publicKeyPem) {
  const slug = String(alg).toLowerCase().replace(/[^a-z0-9]+/g, '');
  const fp = sha256Hex(String(publicKeyPem).trim()).slice(0, 16);
  return `kid_${slug}_${fp}`;
}

function isCanonicalBase64Url(sig) {
  if (typeof sig !== 'string' || !sig.length || !B64URL_RE.test(sig)) return false;
  try {
    const buf = Buffer.from(sig, 'base64url');
    return buf.length > 0 && buf.toString('base64url') === sig;
  } catch {
    return false;
  }
}

// Pluggable algorithm registry designed for seamless post-quantum migration
// (Ed25519 -> ECDSA-P256 interop -> future hybrid Ed25519+ML-DSA-65 / NIST FIPS 204/205).
const ALGORITHM_REGISTRY = new Map([
  ['Ed25519', Object.freeze({
    name: 'Ed25519',
    status: 'active',
    pqReady: false,
    hybridPqSlot: 'Ed25519+ML-DSA-65',
    generateKeypair() {
      const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519', {
        publicKeyEncoding: { type: 'spki', format: 'pem' },
        privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      });
      return { publicKeyPem: publicKey, privateKeyPem: privateKey };
    },
    sign(privateKeyPem, bytesBuf) {
      const keyObj = crypto.createPrivateKey(privateKeyPem);
      if (keyObj.asymmetricKeyType !== 'ed25519') {
        throw new Error('Ed25519 signing requires an ed25519 private key.');
      }
      return crypto.sign(null, bytesBuf, keyObj).toString('base64url');
    },
    verify(publicKeyPem, sigBuf, bytesBuf) {
      const keyObj = crypto.createPublicKey(publicKeyPem);
      if (keyObj.asymmetricKeyType !== 'ed25519') return false;
      return crypto.verify(null, bytesBuf, keyObj, sigBuf);
    },
  })],
  ['ECDSA-P256', Object.freeze({
    name: 'ECDSA-P256',
    status: 'active',
    pqReady: false,
    hybridPqSlot: 'ECDSA-P256+ML-DSA-65',
    generateKeypair() {
      const { publicKey, privateKey } = crypto.generateKeyPairSync('ec', {
        namedCurve: 'prime256v1',
        publicKeyEncoding: { type: 'spki', format: 'pem' },
        privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
      });
      return { publicKeyPem: publicKey, privateKeyPem: privateKey };
    },
    sign(privateKeyPem, bytesBuf) {
      const keyObj = crypto.createPrivateKey(privateKeyPem);
      if (keyObj.asymmetricKeyType !== 'ec' || !keyObj.asymmetricKeyDetails || keyObj.asymmetricKeyDetails.namedCurve !== 'prime256v1') {
        throw new Error('ECDSA-P256 signing requires a prime256v1 EC private key.');
      }
      return crypto.sign('sha256', bytesBuf, keyObj).toString('base64url');
    },
    verify(publicKeyPem, sigBuf, bytesBuf) {
      const keyObj = crypto.createPublicKey(publicKeyPem);
      if (keyObj.asymmetricKeyType !== 'ec' || !keyObj.asymmetricKeyDetails || keyObj.asymmetricKeyDetails.namedCurve !== 'prime256v1') {
        return false;
      }
      return crypto.verify('sha256', bytesBuf, keyObj, sigBuf);
    },
  })],
  ['Ed25519+ML-DSA-65', Object.freeze({
    name: 'Ed25519+ML-DSA-65',
    status: 'hybrid_pq_ready',
    pqReady: true,
    fipsStandard: 'FIPS-204',
    generateKeypair() {
      throw new Error('Algorithm Ed25519+ML-DSA-65 is a reserved PQ-hybrid slot; register a FIPS-204 provider via registerAlgorithm() to activate.');
    },
    sign() {
      throw new Error('Algorithm Ed25519+ML-DSA-65 provider not registered.');
    },
    verify() {
      return false;
    },
  })],
]);

function registerAlgorithm(name, spec) {
  if (typeof name !== 'string' || !name.trim()) throw new Error('Algorithm name is required.');
  if (!spec || typeof spec.generateKeypair !== 'function' || typeof spec.sign !== 'function' || typeof spec.verify !== 'function') {
    throw new Error('Algorithm spec must provide generateKeypair, sign, and verify functions.');
  }
  const entry = Object.freeze({
    name: name.trim(),
    status: spec.status || 'active',
    pqReady: Boolean(spec.pqReady),
    fipsStandard: spec.fipsStandard || null,
    generateKeypair: spec.generateKeypair,
    sign: spec.sign,
    verify: spec.verify,
  });
  ALGORITHM_REGISTRY.set(entry.name, entry);
  return entry;
}

function listAlgorithms() {
  return [...ALGORITHM_REGISTRY.values()].map((a) => ({
    name: a.name,
    status: a.status,
    pqReady: Boolean(a.pqReady),
    fipsStandard: a.fipsStandard || null,
    hybridPqSlot: a.hybridPqSlot || null,
  }));
}

function isSupportedAlgorithm(alg) {
  const entry = ALGORITHM_REGISTRY.get(alg);
  return Boolean(entry && entry.status === 'active');
}

function generateAgentKeypair(alg = 'Ed25519') {
  const entry = ALGORITHM_REGISTRY.get(alg);
  if (!entry || entry.status !== 'active') {
    throw new Error(`Unsupported or inactive signing algorithm: ${alg}`);
  }
  const { publicKeyPem, privateKeyPem } = entry.generateKeypair();
  const keyId = makeKeyId(entry.name, publicKeyPem);
  const publicKeyFingerprint = sha256Hex(publicKeyPem.trim());
  return {
    alg: entry.name,
    keyId,
    publicKeyPem,
    privateKeyPem,
    publicKeyFingerprint,
  };
}

function signBytes(alg, privateKeyPem, bytes) {
  const entry = ALGORITHM_REGISTRY.get(alg);
  if (!entry || entry.status !== 'active') {
    throw new Error(`Unsupported or inactive signing algorithm: ${alg}`);
  }
  if (typeof privateKeyPem !== 'string' || !privateKeyPem.includes('BEGIN')) {
    throw new Error('Invalid privateKeyPem provided for signing.');
  }
  const buf = toBuffer(bytes);
  return entry.sign(privateKeyPem, buf);
}

function verifyBytes(alg, publicKeyPem, signatureB64Url, bytes) {
  try {
    const entry = ALGORITHM_REGISTRY.get(alg);
    if (!entry || entry.status !== 'active') return false;
    if (typeof publicKeyPem !== 'string' || !publicKeyPem.includes('BEGIN')) return false;
    if (!isCanonicalBase64Url(signatureB64Url)) return false;
    const sigBuf = Buffer.from(signatureB64Url, 'base64url');
    const bytesBuf = toBuffer(bytes);
    return Boolean(entry.verify(publicKeyPem, sigBuf, bytesBuf));
  } catch {
    return false;
  }
}

function resolveSignerEncryptionKey(options = {}) {
  if (Buffer.isBuffer(options.encryptionKey) && options.encryptionKey.length === 32) {
    return options.encryptionKey;
  }
  const explicit = typeof options.encryptionKey === 'string' && options.encryptionKey.trim()
    ? options.encryptionKey.trim()
    : undefined;
  const fallback = options.jwtSecret || process.env.JWT_SECRET || 'omnisocial-local-dev-root-signer-v1';
  return loadKey(explicit, fallback);
}

function wrapSigner({ alg, keyId, publicKeyPem, privateKeyPem, issuer }) {
  const priv = privateKeyPem;
  return Object.freeze({
    alg,
    keyId,
    issuer,
    publicKeyPem,
    sign(bytes) {
      return signBytes(alg, priv, bytes);
    },
    verify(signatureB64Url, bytes) {
      return verifyBytes(alg, publicKeyPem, signatureB64Url, bytes);
    },
    toPublicJSON() {
      return {
        alg,
        key_id: keyId,
        issuer,
        public_key_pem: publicKeyPem,
      };
    },
  });
}

function runAtomic(db, fn) {
  const inTx = typeof db.isTransaction === 'boolean' && db.isTransaction;
  if (inTx) {
    db.exec('SAVEPOINT omni_root_signer_init');
    try {
      const result = fn();
      db.exec('RELEASE SAVEPOINT omni_root_signer_init');
      return result;
    } catch (err) {
      try { db.exec('ROLLBACK TO SAVEPOINT omni_root_signer_init'); } catch { /* ignore */ }
      try { db.exec('RELEASE SAVEPOINT omni_root_signer_init'); } catch { /* ignore */ }
      throw err;
    }
  }
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    rollbackIfActive(db);
    throw err;
  }
}

/**
 * Returns the stable database/system root Ed25519 issuer signer.
 * Private key is encrypted at rest via AES-256-GCM (crypto-box.js) in app_settings
 * and held strictly inside a closure (never exposed on serialized properties or logs).
 */
function getSystemRootSigner(db, options = {}) {
  if (!db) throw new Error('Database instance is required for getSystemRootSigner(db).');
  const issuer = options.issuer || 'omnisocial-identity-root';
  const envPriv = process.env.OMNI_ROOT_SIGNER_PRIVATE_KEY_PEM;
  if (envPriv && envPriv.includes('BEGIN')) {
    const pubObj = crypto.createPublicKey(envPriv);
    const alg = pubObj.asymmetricKeyType === 'ec' ? 'ECDSA-P256' : 'Ed25519';
    const publicKeyPem = pubObj.export({ type: 'spki', format: 'pem' }).toString();
    const keyId = makeKeyId(alg, publicKeyPem);
    return wrapSigner({ alg, keyId, publicKeyPem, privateKeyPem: envPriv, issuer });
  }

  const encKey = resolveSignerEncryptionKey(options);

  const readExisting = () => {
    const row = db.prepare('SELECT value FROM app_settings WHERE key = ?').get(ROOT_SIGNER_SETTING_KEY);
    if (!row || !row.value) return null;
    const parsed = JSON.parse(row.value);
    const privateKeyPem = decryptToken(parsed.private_key_enc, encKey);
    if (!privateKeyPem) {
      throw new Error('Failed to decrypt system root signing key; check TOKEN_ENCRYPTION_KEY.');
    }
    const probe = Buffer.from('omnisocial-root-signer-self-check', 'utf8');
    const sig = signBytes(parsed.alg, privateKeyPem, probe);
    if (!verifyBytes(parsed.alg, parsed.public_key_pem, sig, probe)) {
      throw new Error('System root signing key integrity check failed.');
    }
    return wrapSigner({
      alg: parsed.alg,
      keyId: parsed.key_id,
      publicKeyPem: parsed.public_key_pem,
      privateKeyPem,
      issuer: parsed.issuer || issuer,
    });
  };

  const existing = readExisting();
  if (existing) return existing;

  return runAtomic(db, () => {
    const inside = readExisting();
    if (inside) return inside;
    const kp = generateAgentKeypair('Ed25519');
    const stored = JSON.stringify({
      alg: kp.alg,
      key_id: kp.keyId,
      issuer,
      public_key_pem: kp.publicKeyPem,
      private_key_enc: encryptToken(kp.privateKeyPem, encKey),
      created_at: new Date().toISOString(),
    });
    db.prepare(
      `INSERT INTO app_settings (key, value, updated_at)
       VALUES (?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`
    ).run(ROOT_SIGNER_SETTING_KEY, stored);
    return wrapSigner({
      alg: kp.alg,
      keyId: kp.keyId,
      publicKeyPem: kp.publicKeyPem,
      privateKeyPem: kp.privateKeyPem,
      issuer,
    });
  });
}

module.exports = {
  ROOT_SIGNER_SETTING_KEY,
  canonicalJson,
  sha256Hex,
  makeKeyId,
  isCanonicalBase64Url,
  registerAlgorithm,
  listAlgorithms,
  isSupportedAlgorithm,
  generateAgentKeypair,
  signBytes,
  verifyBytes,
  getSystemRootSigner,
  resolveSignerEncryptionKey,
};
