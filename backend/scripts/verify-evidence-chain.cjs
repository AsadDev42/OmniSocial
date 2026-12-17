#!/usr/bin/env node
'use strict';

// Standalone zero-dependency offline compliance verifier for OmniSocial Evidence Ledger bundles.
// Uses ONLY Node built-ins (node:fs, node:crypto) so third-party auditors can verify
// exported bundles completely offline without trusting or connecting to OmniSocial.
//
// Usage:
//   node backend/scripts/verify-evidence-chain.cjs <bundle.json>
// Exit codes:
//   0 - Evidence chain is 100% intact (hashes, sequence continuity, and signatures valid)
//   1 - Verification failed (tamper detected, sequence gap, unknown key, or invalid signature)

const fs = require('node:fs');
const crypto = require('node:crypto');

const GENESIS_HASH = '0'.repeat(64);
const B64URL_RE = /^[A-Za-z0-9_-]+$/;

function normalizeValue(value) {
  if (value === null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'bigint') return value.toString();
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'boolean' || typeof value === 'string') return value;
  if (Array.isArray(value)) {
    return value.map((item) => (item === undefined || typeof item === 'function' || typeof item === 'symbol'
      ? null
      : normalizeValue(item)));
  }
  if (typeof value === 'object') {
    if (typeof value.toJSON === 'function') return normalizeValue(value.toJSON());
    const sorted = {};
    for (const k of Object.keys(value).sort()) {
      const v = value[k];
      if (v === undefined || typeof v === 'function' || typeof v === 'symbol') continue;
      sorted[k] = normalizeValue(v);
    }
    return sorted;
  }
  return null;
}

function canonicalJson(obj) {
  return JSON.stringify(normalizeValue(obj));
}

function sha256Hex(strOrBuf) {
  const buf = Buffer.isBuffer(strOrBuf)
    ? strOrBuf
    : (strOrBuf instanceof Uint8Array
      ? Buffer.from(strOrBuf.buffer, strOrBuf.byteOffset, strOrBuf.byteLength)
      : Buffer.from(String(strOrBuf), 'utf8'));
  return crypto.createHash('sha256').update(buf).digest('hex');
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

function verifyBytes(alg, publicKeyPem, signatureB64Url, bytes) {
  try {
    if (typeof publicKeyPem !== 'string' || !publicKeyPem.includes('BEGIN')) return false;
    if (!isCanonicalBase64Url(signatureB64Url)) return false;
    const sigBuf = Buffer.from(signatureB64Url, 'base64url');
    const dataBuf = Buffer.isBuffer(bytes) ? bytes : Buffer.from(String(bytes), 'utf8');
    const keyObj = crypto.createPublicKey(publicKeyPem);
    if (alg === 'Ed25519') {
      if (keyObj.asymmetricKeyType !== 'ed25519') return false;
      return crypto.verify(null, dataBuf, keyObj, sigBuf);
    }
    if (alg === 'ECDSA-P256') {
      if (keyObj.asymmetricKeyType !== 'ec' || !keyObj.asymmetricKeyDetails || keyObj.asymmetricKeyDetails.namedCurve !== 'prime256v1') {
        return false;
      }
      return crypto.verify('sha256', dataBuf, keyObj, sigBuf);
    }
    return false;
  } catch {
    return false;
  }
}

function buildCanonicalRecordPayload(rec) {
  return canonicalJson({
    action_type: rec.action_type,
    agent_id: rec.agent_id,
    alg: rec.alg,
    authorization_proof_hash: rec.authorization_proof_hash,
    chain_scope: rec.chain_scope,
    chain_seq: Number(rec.chain_seq),
    decision: rec.decision,
    intent: rec.intent,
    key_id: rec.key_id,
    outcome: rec.outcome === undefined ? null : rec.outcome,
    prev_record_hash: rec.prev_record_hash,
    timestamp_utc: rec.timestamp_utc,
    trace_id: rec.trace_id,
  });
}

function verifyBundle(bundle) {
  if (!bundle || typeof bundle !== 'object') {
    return { valid: false, chain_seq: null, reason: 'invalid_bundle_object', message: 'Bundle must be a JSON object.' };
  }
  if (!Array.isArray(bundle.records)) {
    return { valid: false, chain_seq: null, reason: 'missing_records_array', message: 'Bundle is missing records array.' };
  }
  if (!bundle.public_keys || typeof bundle.public_keys !== 'object' || Array.isArray(bundle.public_keys)) {
    return { valid: false, chain_seq: null, reason: 'missing_public_keys', message: 'Bundle is missing public_keys registry.' };
  }
  if (bundle.genesis_hash && bundle.genesis_hash !== GENESIS_HASH) {
    return {
      valid: false,
      chain_seq: 1,
      reason: 'invalid_genesis_hash',
      message: `Genesis hash mismatch: expected ${GENESIS_HASH}.`,
    };
  }
  if (bundle.record_count !== undefined && Number(bundle.record_count) !== bundle.records.length) {
    return {
      valid: false,
      chain_seq: null,
      reason: 'record_count_mismatch',
      message: `Declared record_count (${bundle.record_count}) does not match records.length (${bundle.records.length}).`,
    };
  }

  const expectedScope = typeof bundle.chain_scope === 'string' && bundle.chain_scope.trim()
    ? bundle.chain_scope.trim()
    : null;

  let expectedPrevHash = GENESIS_HASH;
  const algorithmsSeen = new Set();

  for (let i = 0; i < bundle.records.length; i++) {
    const rec = bundle.records[i];
    const expectedSeq = i + 1;

    if (!rec || typeof rec !== 'object') {
      return {
        valid: false,
        chain_seq: expectedSeq,
        reason: 'malformed_record',
        message: `Record at index ${i} is not an object.`,
      };
    }

    const actualSeq = Number(rec.chain_seq);
    if (!Number.isInteger(actualSeq) || actualSeq !== expectedSeq) {
      return {
        valid: false,
        chain_seq: Number.isInteger(actualSeq) ? actualSeq : expectedSeq,
        expected_seq: expectedSeq,
        reason: 'sequence_gap_or_mismatch',
        message: `Sequence discontinuity at index ${i}: expected chain_seq ${expectedSeq}, found ${rec.chain_seq}.`,
      };
    }

    if (expectedScope && rec.chain_scope !== expectedScope) {
      return {
        valid: false,
        chain_seq: expectedSeq,
        reason: 'chain_scope_mismatch',
        message: `Record chain_seq ${expectedSeq} belongs to "${rec.chain_scope}", expected "${expectedScope}".`,
      };
    }

    if (rec.prev_record_hash !== expectedPrevHash) {
      return {
        valid: false,
        chain_seq: expectedSeq,
        reason: 'prev_record_hash_mismatch',
        message: `Broken hash link at chain_seq ${expectedSeq}: prev_record_hash does not match predecessor.`,
      };
    }

    const canonical = buildCanonicalRecordPayload(rec);
    const recomputedHash = sha256Hex(canonical);
    if (recomputedHash !== rec.record_hash) {
      return {
        valid: false,
        chain_seq: expectedSeq,
        reason: 'record_hash_mismatch',
        message: `Tamper detected at chain_seq ${expectedSeq}: recomputed SHA-256 does not match record_hash.`,
      };
    }

    const keyEntry = bundle.public_keys[rec.key_id];
    const pubKeyPem = typeof keyEntry === 'string'
      ? keyEntry
      : (keyEntry && (keyEntry.public_key_pem || keyEntry.publicKeyPem));
    if (!pubKeyPem) {
      return {
        valid: false,
        chain_seq: expectedSeq,
        reason: 'unknown_signing_key',
        message: `Signing key "${rec.key_id}" referenced at chain_seq ${expectedSeq} is missing from public_keys.`,
      };
    }

    if (keyEntry && typeof keyEntry === 'object' && keyEntry.alg && keyEntry.alg !== rec.alg) {
      return {
        valid: false,
        chain_seq: expectedSeq,
        reason: 'algorithm_mismatch',
        message: `Record chain_seq ${expectedSeq} claims alg "${rec.alg}" but key "${rec.key_id}" is "${keyEntry.alg}".`,
      };
    }

    const sigOk = verifyBytes(rec.alg, pubKeyPem, rec.signature, Buffer.from(rec.record_hash, 'utf8'));
    if (!sigOk) {
      return {
        valid: false,
        chain_seq: expectedSeq,
        reason: 'invalid_signature',
        message: `Cryptographic signature verification failed at chain_seq ${expectedSeq} (${rec.alg}, key ${rec.key_id}).`,
      };
    }

    algorithmsSeen.add(rec.alg);
    expectedPrevHash = rec.record_hash;
  }

  if (bundle.head_hash !== undefined && bundle.head_hash !== expectedPrevHash) {
    return {
      valid: false,
      chain_seq: bundle.records.length,
      reason: 'head_hash_mismatch',
      message: `Bundle head_hash (${bundle.head_hash}) does not match computed chain head (${expectedPrevHash}).`,
    };
  }

  return {
    valid: true,
    chain_scope: expectedScope,
    verified_count: bundle.records.length,
    head_seq: bundle.records.length,
    head_hash: expectedPrevHash,
    algorithms: [...algorithmsSeen],
    chain_seq: null,
    reason: null,
    message: `Evidence chain verified intact (${bundle.records.length} record(s)).`,
  };
}

function main(argv) {
  const args = argv.slice(2).filter((a) => a !== '--json');
  if (args.length < 1) {
    process.stderr.write(JSON.stringify({
      valid: false,
      chain_seq: null,
      reason: 'usage_error',
      message: 'Usage: node backend/scripts/verify-evidence-chain.cjs <bundle.json>',
    }) + '\n');
    return 1;
  }

  const filePath = args[0];
  let raw;
  try {
    raw = fs.readFileSync(filePath, 'utf8');
  } catch (err) {
    process.stderr.write(JSON.stringify({
      valid: false,
      chain_seq: null,
      reason: 'file_read_error',
      message: `Cannot read bundle file "${filePath}": ${err.message}`,
    }) + '\n');
    return 1;
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch (err) {
    process.stderr.write(JSON.stringify({
      valid: false,
      chain_seq: null,
      reason: 'invalid_json',
      message: `Bundle file is not valid JSON: ${err.message}`,
    }) + '\n');
    return 1;
  }

  const result = verifyBundle(parsed);
  const out = JSON.stringify(result, null, 2) + '\n';
  if (result.valid) {
    process.stdout.write(out);
    return 0;
  }
  process.stderr.write(out);
  return 1;
}

if (require.main === module) {
  process.exitCode = main(process.argv);
} else {
  module.exports = {
    GENESIS_HASH,
    canonicalJson,
    sha256Hex,
    verifyBytes,
    buildCanonicalRecordPayload,
    verifyBundle,
    main,
  };
}
