'use strict';

// Append-only, trigger-immutable SHA-256 hash-chained & asymmetrically signed Evidence Ledger.
// Fail-closed: if the SQLite WAL commit fails, callers MUST abort consequential side effects.
const {
  canonicalJson,
  sha256Hex,
  verifyBytes,
  getSystemRootSigner,
} = require('./crypto-signer');
const { rollbackIfActive } = require('./sqlite-transactions');

const GENESIS_HASH = '0'.repeat(64);
const BUNDLE_VERSION = 'omnisocial-evidence-bundle/v1';

function cloneJsonValue(value, fallback) {
  if (value === undefined) return fallback;
  return JSON.parse(canonicalJson(value));
}

function buildCanonicalRecordPayload({
  chain_scope,
  chain_seq,
  trace_id,
  agent_id,
  action_type,
  intent,
  authorization_proof_hash,
  decision,
  outcome,
  prev_record_hash,
  alg,
  key_id,
  timestamp_utc,
}) {
  return canonicalJson({
    action_type,
    agent_id,
    alg,
    authorization_proof_hash,
    chain_scope,
    chain_seq,
    decision,
    intent,
    key_id,
    outcome: outcome === undefined ? null : outcome,
    prev_record_hash,
    timestamp_utc,
    trace_id,
  });
}

function hydrateRow(row) {
  return {
    seq: row.seq,
    chain_scope: row.chain_scope,
    chain_seq: row.chain_seq,
    trace_id: row.trace_id,
    agent_id: row.agent_id,
    action_type: row.action_type,
    intent: JSON.parse(row.intent_json),
    authorization_proof_hash: row.authorization_proof_hash,
    decision: row.decision,
    outcome: row.outcome_json === null || row.outcome_json === undefined ? null : JSON.parse(row.outcome_json),
    prev_record_hash: row.prev_record_hash,
    record_hash: row.record_hash,
    alg: row.alg,
    key_id: row.key_id,
    signature: row.signature,
    timestamp_utc: row.timestamp_utc,
  };
}

function createEvidenceLedger(db, signer = null, options = {}) {
  if (!db) throw new Error('Database instance is required for createEvidenceLedger(db, signer).');
  const rootSigner = signer || getSystemRootSigner(db, options);
  const nowFn = typeof options.now === 'function' ? options.now : () => new Date();
  const extraPublicKeys = new Map();

  function registerPublicKey(keyId, { alg, publicKeyPem, issuer = 'registered-agent' }) {
    if (!keyId || !publicKeyPem) return;
    extraPublicKeys.set(keyId, {
      key_id: keyId,
      alg: alg || 'Ed25519',
      public_key_pem: publicKeyPem,
      issuer,
    });
  }

  function loadPublicKeyRegistry() {
    const registry = new Map();
    if (rootSigner && rootSigner.keyId && rootSigner.publicKeyPem) {
      registry.set(rootSigner.keyId, {
        key_id: rootSigner.keyId,
        alg: rootSigner.alg,
        public_key_pem: rootSigner.publicKeyPem,
        issuer: rootSigner.issuer || 'omnisocial-identity-root',
      });
    }
    for (const [k, v] of extraPublicKeys.entries()) {
      registry.set(k, v);
    }
    try {
      const agents = db.prepare(
        `SELECT key_id, alg, public_key_pem, retiring_key_id, retiring_alg, retiring_public_key_pem, issuer
         FROM agent_identities`
      ).all();
      for (const a of agents) {
        if (a.key_id && a.public_key_pem) {
          registry.set(a.key_id, {
            key_id: a.key_id,
            alg: a.alg,
            public_key_pem: a.public_key_pem,
            issuer: a.issuer,
          });
        }
        if (a.retiring_key_id && a.retiring_public_key_pem) {
          registry.set(a.retiring_key_id, {
            key_id: a.retiring_key_id,
            alg: a.retiring_alg || a.alg,
            public_key_pem: a.retiring_public_key_pem,
            issuer: a.issuer,
          });
        }
      }
    } catch {
      // agent_identities table may not exist in isolated unit fixtures
    }
    return registry;
  }

  function runImmediate(fn) {
    const inTx = typeof db.isTransaction === 'boolean' && db.isTransaction;
    if (inTx) {
      db.exec('SAVEPOINT omni_evidence_append');
      try {
        const res = fn();
        db.exec('RELEASE SAVEPOINT omni_evidence_append');
        return res;
      } catch (err) {
        try { db.exec('ROLLBACK TO SAVEPOINT omni_evidence_append'); } catch { /* ignore */ }
        try { db.exec('RELEASE SAVEPOINT omni_evidence_append'); } catch { /* ignore */ }
        throw err;
      }
    }
    db.exec('BEGIN IMMEDIATE');
    try {
      const res = fn();
      db.exec('COMMIT');
      return res;
    } catch (err) {
      rollbackIfActive(db);
      throw err;
    }
  }

  function appendRecord({
    chainScope,
    traceId,
    agentId,
    actionType,
    intent,
    authorizationProofHash,
    decision,
    outcome = null,
    timestampUtc = null,
    signer: recordSigner = null,
  }) {
    if (typeof chainScope !== 'string' || !chainScope.trim()) {
      throw new Error('evidence_ledger: chainScope is required.');
    }
    if (typeof traceId !== 'string' || !traceId.trim()) {
      throw new Error('evidence_ledger: traceId is required.');
    }
    if (typeof agentId !== 'string' || !agentId.trim()) {
      throw new Error('evidence_ledger: agentId is required.');
    }
    if (typeof actionType !== 'string' || !actionType.trim()) {
      throw new Error('evidence_ledger: actionType is required.');
    }
    if (typeof decision !== 'string' || !decision.trim()) {
      throw new Error('evidence_ledger: decision is required.');
    }

    const activeSigner = recordSigner || rootSigner;
    if (!activeSigner || typeof activeSigner.sign !== 'function' || !activeSigner.keyId || !activeSigner.alg) {
      throw new Error('evidence_ledger: valid signer is required.');
    }
    if (activeSigner.publicKeyPem && activeSigner.keyId !== rootSigner.keyId) {
      registerPublicKey(activeSigner.keyId, {
        alg: activeSigner.alg,
        publicKeyPem: activeSigner.publicKeyPem,
        issuer: activeSigner.issuer || 'custom-signer',
      });
    }

    const scope = chainScope.trim();
    const intentSnapshot = cloneJsonValue(intent === null ? {} : intent, {});
    const outcomeSnapshot = outcome === null || outcome === undefined ? null : cloneJsonValue(outcome, null);
    const intentJson = canonicalJson(intentSnapshot);
    const outcomeJson = outcomeSnapshot === null ? null : canonicalJson(outcomeSnapshot);
    const authHash = (typeof authorizationProofHash === 'string' && authorizationProofHash.trim())
      ? authorizationProofHash.trim()
      : sha256Hex('no-authorization-proof');
    const tsUtc = typeof timestampUtc === 'string' && timestampUtc.trim()
      ? timestampUtc.trim()
      : nowFn().toISOString();

    return runImmediate(() => {
      const prev = db.prepare(
        `SELECT chain_seq, record_hash
         FROM evidence_ledger
         WHERE chain_scope = ?
         ORDER BY chain_seq DESC
         LIMIT 1`
      ).get(scope);

      const chainSeq = prev ? Number(prev.chain_seq) + 1 : 1;
      const prevRecordHash = prev ? prev.record_hash : GENESIS_HASH;

      const canonical = buildCanonicalRecordPayload({
        chain_scope: scope,
        chain_seq: chainSeq,
        trace_id: traceId.trim(),
        agent_id: agentId.trim(),
        action_type: actionType.trim(),
        intent: intentSnapshot,
        authorization_proof_hash: authHash,
        decision: decision.trim(),
        outcome: outcomeSnapshot,
        prev_record_hash: prevRecordHash,
        alg: activeSigner.alg,
        key_id: activeSigner.keyId,
        timestamp_utc: tsUtc,
      });

      const recordHash = sha256Hex(canonical);
      const signature = activeSigner.sign(Buffer.from(recordHash, 'utf8'));

      const info = db.prepare(
        `INSERT INTO evidence_ledger (
           chain_scope, chain_seq, trace_id, agent_id, action_type,
           intent_json, authorization_proof_hash, decision, outcome_json,
           prev_record_hash, record_hash, alg, key_id, signature, timestamp_utc
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        scope,
        chainSeq,
        traceId.trim(),
        agentId.trim(),
        actionType.trim(),
        intentJson,
        authHash,
        decision.trim(),
        outcomeJson,
        prevRecordHash,
        recordHash,
        activeSigner.alg,
        activeSigner.keyId,
        signature,
        tsUtc
      );

      return {
        seq: Number(info.lastInsertRowid),
        chain_scope: scope,
        chain_seq: chainSeq,
        trace_id: traceId.trim(),
        agent_id: agentId.trim(),
        action_type: actionType.trim(),
        intent: cloneJsonValue(intentSnapshot, {}),
        authorization_proof_hash: authHash,
        decision: decision.trim(),
        outcome: outcomeSnapshot === null ? null : cloneJsonValue(outcomeSnapshot, null),
        prev_record_hash: prevRecordHash,
        record_hash: recordHash,
        alg: activeSigner.alg,
        key_id: activeSigner.keyId,
        signature,
        timestamp_utc: tsUtc,
      };
    });
  }

  function verifyChain(chainScope) {
    if (typeof chainScope !== 'string' || !chainScope.trim()) {
      return {
        valid: false,
        chainScope: String(chainScope || ''),
        checkedCount: 0,
        totalCount: 0,
        headSeq: 0,
        headHash: GENESIS_HASH,
        failedAtSeq: null,
        reason: 'invalid_chain_scope',
      };
    }
    const scope = chainScope.trim();
    const rows = db.prepare(
      `SELECT seq, chain_scope, chain_seq, trace_id, agent_id, action_type,
              intent_json, authorization_proof_hash, decision, outcome_json,
              prev_record_hash, record_hash, alg, key_id, signature, timestamp_utc
       FROM evidence_ledger
       WHERE chain_scope = ?
       ORDER BY chain_seq ASC, seq ASC`
    ).all(scope);

    const keyRegistry = loadPublicKeyRegistry();
    let expectedPrevHash = GENESIS_HASH;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const expectedSeq = i + 1;

      if (Number(row.chain_seq) !== expectedSeq) {
        return {
          valid: false,
          chainScope: scope,
          checkedCount: i + 1,
          totalCount: rows.length,
          headSeq: i,
          headHash: expectedPrevHash,
          failedAtSeq: Number(row.chain_seq),
          expectedSeq,
          reason: 'sequence_gap_or_mismatch',
        };
      }

      if (row.prev_record_hash !== expectedPrevHash) {
        return {
          valid: false,
          chainScope: scope,
          checkedCount: i + 1,
          totalCount: rows.length,
          headSeq: i,
          headHash: expectedPrevHash,
          failedAtSeq: expectedSeq,
          reason: 'prev_record_hash_mismatch',
        };
      }

      let intentObj;
      let outcomeObj;
      try {
        intentObj = JSON.parse(row.intent_json);
        outcomeObj = row.outcome_json === null || row.outcome_json === undefined
          ? null
          : JSON.parse(row.outcome_json);
      } catch {
        return {
          valid: false,
          chainScope: scope,
          checkedCount: i + 1,
          totalCount: rows.length,
          headSeq: i,
          headHash: expectedPrevHash,
          failedAtSeq: expectedSeq,
          reason: 'corrupted_json_payload',
        };
      }

      const canonical = buildCanonicalRecordPayload({
        chain_scope: row.chain_scope,
        chain_seq: Number(row.chain_seq),
        trace_id: row.trace_id,
        agent_id: row.agent_id,
        action_type: row.action_type,
        intent: intentObj,
        authorization_proof_hash: row.authorization_proof_hash,
        decision: row.decision,
        outcome: outcomeObj,
        prev_record_hash: row.prev_record_hash,
        alg: row.alg,
        key_id: row.key_id,
        timestamp_utc: row.timestamp_utc,
      });

      const computedHash = sha256Hex(canonical);
      if (computedHash !== row.record_hash) {
        return {
          valid: false,
          chainScope: scope,
          checkedCount: i + 1,
          totalCount: rows.length,
          headSeq: i,
          headHash: expectedPrevHash,
          failedAtSeq: expectedSeq,
          reason: 'record_hash_mismatch',
        };
      }

      const keyEntry = keyRegistry.get(row.key_id);
      if (!keyEntry || !keyEntry.public_key_pem) {
        return {
          valid: false,
          chainScope: scope,
          checkedCount: i + 1,
          totalCount: rows.length,
          headSeq: i,
          headHash: expectedPrevHash,
          failedAtSeq: expectedSeq,
          reason: 'unknown_signing_key',
        };
      }

      const sigValid = verifyBytes(
        row.alg,
        keyEntry.public_key_pem,
        row.signature,
        Buffer.from(row.record_hash, 'utf8')
      );
      if (!sigValid) {
        return {
          valid: false,
          chainScope: scope,
          checkedCount: i + 1,
          totalCount: rows.length,
          headSeq: i,
          headHash: expectedPrevHash,
          failedAtSeq: expectedSeq,
          reason: 'invalid_signature',
        };
      }

      expectedPrevHash = row.record_hash;
    }

    return {
      valid: true,
      chainScope: scope,
      checkedCount: rows.length,
      totalCount: rows.length,
      headSeq: rows.length,
      headHash: expectedPrevHash,
      failedAtSeq: null,
      reason: null,
    };
  }

  function exportComplianceBundle(chainScope) {
    const scope = String(chainScope || '').trim();
    const rows = db.prepare(
      `SELECT seq, chain_scope, chain_seq, trace_id, agent_id, action_type,
              intent_json, authorization_proof_hash, decision, outcome_json,
              prev_record_hash, record_hash, alg, key_id, signature, timestamp_utc
       FROM evidence_ledger
       WHERE chain_scope = ?
       ORDER BY chain_seq ASC, seq ASC`
    ).all(scope);

    const keyRegistry = loadPublicKeyRegistry();
    const publicKeys = {};
    if (rootSigner && rootSigner.keyId) {
      publicKeys[rootSigner.keyId] = {
        key_id: rootSigner.keyId,
        alg: rootSigner.alg,
        public_key_pem: rootSigner.publicKeyPem,
        issuer: rootSigner.issuer || 'omnisocial-identity-root',
      };
    }

    const records = rows.map((row) => {
      const keyEntry = keyRegistry.get(row.key_id);
      if (keyEntry && !publicKeys[row.key_id]) {
        publicKeys[row.key_id] = {
          key_id: keyEntry.key_id,
          alg: keyEntry.alg,
          public_key_pem: keyEntry.public_key_pem,
          issuer: keyEntry.issuer,
        };
      }
      return hydrateRow(row);
    });

    const verification = verifyChain(scope);

    return {
      bundle_version: BUNDLE_VERSION,
      exported_at_utc: nowFn().toISOString(),
      chain_scope: scope,
      genesis_hash: GENESIS_HASH,
      record_count: records.length,
      head_hash: records.length ? records[records.length - 1].record_hash : GENESIS_HASH,
      public_keys: publicKeys,
      records,
      integrity_summary: verification,
    };
  }

  function listRecords(chainScope, { limit = 50, offset = 0, agentId, actionType, traceId, order = 'desc' } = {}) {
    const scope = String(chainScope || '').trim();
    const safeLimit = Math.max(1, Math.min(500, Number.isFinite(Number(limit)) ? Math.floor(Number(limit)) : 50));
    const safeOffset = Math.max(0, Number.isFinite(Number(offset)) ? Math.floor(Number(offset)) : 0);
    const dir = String(order).toLowerCase() === 'asc' ? 'ASC' : 'DESC';

    const where = ['chain_scope = ?'];
    const params = [scope];
    if (agentId) {
      where.push('agent_id = ?');
      params.push(String(agentId));
    }
    if (actionType) {
      where.push('action_type = ?');
      params.push(String(actionType));
    }
    if (traceId) {
      where.push('trace_id = ?');
      params.push(String(traceId));
    }

    const whereSql = where.join(' AND ');
    const totalRow = db.prepare(`SELECT COUNT(*) AS c FROM evidence_ledger WHERE ${whereSql}`).get(...params);
    const rows = db.prepare(
      `SELECT seq, chain_scope, chain_seq, trace_id, agent_id, action_type,
              intent_json, authorization_proof_hash, decision, outcome_json,
              prev_record_hash, record_hash, alg, key_id, signature, timestamp_utc
       FROM evidence_ledger
       WHERE ${whereSql}
       ORDER BY chain_seq ${dir}, seq ${dir}
       LIMIT ? OFFSET ?`
    ).all(...params, safeLimit, safeOffset);

    return {
      chainScope: scope,
      records: rows.map(hydrateRow),
      total: Number(totalRow ? totalRow.c : 0),
      limit: safeLimit,
      offset: safeOffset,
    };
  }

  return Object.freeze({
    signer: rootSigner,
    GENESIS_HASH,
    BUNDLE_VERSION,
    registerPublicKey,
    appendRecord,
    verifyChain,
    exportComplianceBundle,
    listRecords,
  });
}

module.exports = {
  GENESIS_HASH,
  BUNDLE_VERSION,
  buildCanonicalRecordPayload,
  createEvidenceLedger,
};
