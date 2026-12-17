'use strict';

// Zero-Trust Agentic Identity, Multi-Hop Delegation Verifier, Penalty-Based Trust Scorer,
// and Fail-Closed Action/Publish Gate (<50ms p99).
const crypto = require('node:crypto');
const {
  canonicalJson,
  sha256Hex,
  generateAgentKeypair,
  signBytes,
  verifyBytes,
  getSystemRootSigner,
  resolveSignerEncryptionKey,
  isSupportedAlgorithm,
} = require('./crypto-signer');
const { encryptToken, decryptToken } = require('./crypto-box');
const { createEvidenceLedger } = require('./evidence-ledger');
const { rollbackIfActive } = require('./sqlite-transactions');

const VALID_AGENT_TYPES = Object.freeze([
  'mcp_client',
  'cli',
  'api_key',
  'orchestrator',
  'subagent',
  'voice_agent',
]);

const VALID_TRUST_EVENT_TYPES = Object.freeze([
  'outcome_achieved',
  'outcome_failed',
  'hitl_rejected',
  'chain_tamper',
  'scope_escalation',
  'revoked_replay',
  'key_rotated',
]);

const EVENT_WEIGHTS = Object.freeze({
  outcome_achieved: 0.0,
  outcome_failed: -0.4,
  hitl_rejected: -0.4,
  chain_tamper: -0.5,
  scope_escalation: -0.5,
  revoked_replay: -0.5,
  key_rotated: 0.0,
});

// Scopes strictly forbidden to 'editor' and 'viewer' roles, and hard-capped off 'voice_agent'.
const ELEVATED_PUBLISH_SCOPES = Object.freeze(new Set([
  'post.approve',
  'post.ready',
  'post.publish',
  'ads.spend',
  'outreach.send',
  'trust.admin',
  'workspace.admin',
  'api_key.manage',
  'oauth.manage',
]));

const AUTONOMOUS_PUBLISH_SCOPES = Object.freeze(new Set([
  'post.ready',
  'post.publish',
]));

const MAX_LONG_LIVED_TTL_DAYS = 90;
const MAX_SUBAGENT_TTL_MINUTES = 15;
const PROOF_MAX_SKEW_MS = 5 * 60 * 1000;
const MAX_NONCE_CACHE = 4096;

function safeJsonParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function normalizeStringArray(arr) {
  if (!Array.isArray(arr)) return [];
  const out = [];
  const seen = new Set();
  for (const item of arr) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out.sort();
}

function normalizeChannel(ch) {
  return String(ch || '').trim().toLowerCase();
}

function scopeCovers(grantedScopes, requiredScope) {
  if (!requiredScope || typeof requiredScope !== 'string') return false;
  const req = requiredScope.trim();
  if (!req || !Array.isArray(grantedScopes) || !grantedScopes.length) return false;
  for (const g of grantedScopes) {
    if (g === '*') return true;
    if (g === req) return true;
    if (g.endsWith('.*')) {
      const prefix = g.slice(0, -1); // e.g., 'post.'
      if (req.startsWith(prefix)) return true;
    }
  }
  return false;
}

function isSubscope(parentScopes, childScopes) {
  if (!Array.isArray(parentScopes) || !parentScopes.length) return false;
  if (!Array.isArray(childScopes) || !childScopes.length) return false;
  for (const child of childScopes) {
    if (child === '*') {
      if (!parentScopes.includes('*')) return false;
      continue;
    }
    if (child.endsWith('.*')) {
      if (!parentScopes.includes('*') && !parentScopes.includes(child)) return false;
      continue;
    }
    if (!scopeCovers(parentScopes, child)) return false;
  }
  return true;
}

function channelMatchesConstraint(constraint, channelKey) {
  const c = normalizeChannel(constraint);
  const k = normalizeChannel(channelKey);
  if (!c || !k) return false;
  if (c === '*') return true;
  if (c === k) return true;
  // Platform-only constraint (e.g. "bluesky") matches "bluesky:@handle"
  if (!c.includes(':') && k.startsWith(`${c}:`)) return true;
  return false;
}

function isChannelAllowed(constraints, channelKey) {
  if (!Array.isArray(constraints) || constraints.length === 0 || constraints.includes('*')) {
    return true;
  }
  if (!channelKey || typeof channelKey !== 'string' || !channelKey.trim()) {
    return false;
  }
  return constraints.some((c) => channelMatchesConstraint(c, channelKey));
}

function isSubChannels(parentChannels, childChannels) {
  const parentUnrestricted = !Array.isArray(parentChannels)
    || parentChannels.length === 0
    || parentChannels.includes('*');
  const childUnrestricted = !Array.isArray(childChannels)
    || childChannels.length === 0
    || childChannels.includes('*');

  if (parentUnrestricted) return true;
  if (childUnrestricted) return false; // Escalation: widening restricted parent to unrestricted
  return childChannels.every((ch) => parentChannels.some((p) => channelMatchesConstraint(p, ch)));
}

function getLiveWorkspaceRole(db, workspaceId, userId) {
  if (workspaceId === null || workspaceId === undefined || userId === null || userId === undefined) {
    return null;
  }
  const ws = db.prepare('SELECT id, owner_id FROM workspaces WHERE id = ?').get(workspaceId);
  if (!ws) return null;
  if (Number(ws.owner_id) === Number(userId)) return 'owner';
  const member = db.prepare(
    `SELECT role FROM workspace_members
     WHERE workspace_id = ? AND user_id = ? AND status = 'active'`
  ).get(workspaceId, userId);
  return member ? member.role : null;
}

function isScopeAllowedForRole(role, scope) {
  if (!role || typeof scope !== 'string' || !scope.trim()) return false;
  const s = scope.trim();
  if (role === 'owner' || role === 'admin') return true;
  if (role === 'editor') {
    if (s === '*' || s === 'post.*' || s === 'ads.*' || s === 'trust.*' || s === 'workspace.*') {
      return false;
    }
    return !ELEVATED_PUBLISH_SCOPES.has(s);
  }
  if (role === 'viewer') {
    if (s === '*' || s.endsWith('.*')) return false;
    return s.endsWith('.read');
  }
  return false;
}

function trustLevelForScore(score) {
  if (score >= 0.9) return 'HIGH';
  if (score >= 0.5) return 'MODERATE';
  if (score > 0.0) return 'LOW';
  return 'NONE';
}

function buildAttestationPayload({
  agent_id,
  workspace_id,
  owner_user_id,
  agent_type,
  alg,
  key_id,
  public_key_pem,
  scopes,
  channel_constraints,
  issuer,
  issued_at,
  expires_at,
}) {
  return canonicalJson({
    agent_id,
    agent_type,
    alg,
    channel_constraints,
    expires_at,
    issued_at,
    issuer,
    key_id,
    owner_user_id: owner_user_id === undefined ? null : owner_user_id,
    public_key_pem,
    scopes,
    workspace_id: Number(workspace_id),
  });
}

function buildDelegationPayload({
  workspace_id,
  delegator_id,
  delegatee_id,
  root_user_id,
  scopes,
  channel_constraints,
  parent_link_hash,
  alg,
  issued_at,
  expires_at,
}) {
  return canonicalJson({
    alg,
    channel_constraints,
    delegatee_id,
    delegator_id,
    expires_at,
    issued_at,
    parent_link_hash: parent_link_hash || null,
    root_user_id: Number(root_user_id),
    scopes,
    workspace_id: Number(workspace_id),
  });
}

function buildIdentityProofPayload({
  workspaceId,
  agentId,
  actionType,
  intent,
  nonce,
  timestamp,
}) {
  return canonicalJson({
    action_type: String(actionType || ''),
    agent_id: String(agentId || ''),
    intent_hash: sha256Hex(canonicalJson(intent === undefined || intent === null ? {} : intent)),
    nonce: String(nonce || ''),
    timestamp: String(timestamp || ''),
    workspace_id: Number(workspaceId),
  });
}

/**
 * Helper for agents, CLI, MCP clients, and tests to generate a valid signed identityProof
 * for verifyAndGateAction().
 */
function createIdentityProof({
  alg = 'Ed25519',
  privateKeyPem,
  keyId = null,
  workspaceId,
  agentId,
  actionType,
  intent = {},
  nonce = null,
  timestamp = null,
}) {
  const resolvedNonce = nonce || crypto.randomBytes(16).toString('hex');
  const resolvedTs = timestamp || new Date().toISOString();
  const payload = buildIdentityProofPayload({
    workspaceId,
    agentId,
    actionType,
    intent,
    nonce: resolvedNonce,
    timestamp: resolvedTs,
  });
  const signature = signBytes(alg, privateKeyPem, Buffer.from(sha256Hex(payload), 'utf8'));
  return {
    alg,
    keyId,
    nonce: resolvedNonce,
    timestamp: resolvedTs,
    signature,
  };
}

function sanitizeAgentRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    workspace_id: row.workspace_id,
    owner_user_id: row.owner_user_id,
    name: row.name,
    agent_type: row.agent_type,
    alg: row.alg,
    public_key_pem: row.public_key_pem,
    key_id: row.key_id,
    has_server_managed_key: Boolean(row.private_key_enc),
    retiring_key_id: row.retiring_key_id || null,
    retiring_expires_at: row.retiring_expires_at || null,
    scopes: safeJsonParse(row.scopes_json, []),
    channel_constraints: safeJsonParse(row.channel_constraints_json, []),
    autonomous_publish_opt_in: Boolean(row.autonomous_publish_opt_in),
    issuer: row.issuer,
    issuer_signature: row.issuer_signature,
    issued_at: row.issued_at,
    expires_at: row.expires_at,
    revoked_at: row.revoked_at || null,
    revocation_reason: row.revocation_reason || null,
    last_verified_at: row.last_verified_at || null,
    created_at: row.created_at,
  };
}

function normalizeDelegationLink(link) {
  if (!link || typeof link !== 'object') return null;
  return {
    id: link.id || null,
    workspace_id: Number(link.workspace_id ?? link.workspaceId),
    delegator_id: String(link.delegator_id ?? link.delegatorId ?? '').trim(),
    delegatee_id: String(link.delegatee_id ?? link.delegateeId ?? '').trim(),
    root_user_id: Number(link.root_user_id ?? link.rootUserId),
    scopes: normalizeStringArray(
      Array.isArray(link.scopes) ? link.scopes : safeJsonParse(link.scopes_json, [])
    ),
    channel_constraints: normalizeStringArray(
      Array.isArray(link.channel_constraints ?? link.channelConstraints)
        ? (link.channel_constraints ?? link.channelConstraints)
        : safeJsonParse(link.channel_constraints_json, [])
    ),
    parent_link_hash: (link.parent_link_hash ?? link.parentLinkHash) || null,
    link_hash: link.link_hash ?? link.linkHash ?? null,
    alg: String(link.alg || 'Ed25519').trim(),
    signature: String(link.signature || '').trim(),
    issued_at: String(link.issued_at ?? link.issuedAt ?? '').trim(),
    expires_at: String(link.expires_at ?? link.expiresAt ?? '').trim(),
    revoked_at: link.revoked_at ?? link.revokedAt ?? null,
  };
}

function createAgentTrustEngine(db, options = {}) {
  if (!db) throw new Error('Database instance is required for createAgentTrustEngine(db, options).');
  const rootSigner = options.signer || getSystemRootSigner(db, options);
  const nowFn = typeof options.now === 'function' ? options.now : () => new Date();
  const ledger = options.ledger || createEvidenceLedger(db, rootSigner, { now: nowFn });
  const encKey = resolveSignerEncryptionKey(options);

  // Bounded replay-protection nonce map: `${workspaceId}:${agentId}:${nonce}` -> expiresAtMs
  const seenNonces = new Map();

  function rememberNonce(cacheKey, nowMs) {
    if (seenNonces.size >= MAX_NONCE_CACHE) {
      for (const [k, exp] of seenNonces.entries()) {
        if (exp <= nowMs) seenNonces.delete(k);
        if (seenNonces.size < MAX_NONCE_CACHE * 0.75) break;
      }
      if (seenNonces.size >= MAX_NONCE_CACHE) {
        const firstKey = seenNonces.keys().next().value;
        if (firstKey) seenNonces.delete(firstKey);
      }
    }
    const existingExp = seenNonces.get(cacheKey);
    if (existingExp && existingExp > nowMs) {
      return false; // Replay detected!
    }
    seenNonces.set(cacheKey, nowMs + PROOF_MAX_SKEW_MS);
    return true;
  }

  function chainScopeFor(workspaceId) {
    return `ws:${Number(workspaceId)}`;
  }

  function runAtomic(fn) {
    const inTx = typeof db.isTransaction === 'boolean' && db.isTransaction;
    if (inTx) {
      db.exec('SAVEPOINT omni_trust_tx');
      try {
        const out = fn();
        db.exec('RELEASE SAVEPOINT omni_trust_tx');
        return out;
      } catch (err) {
        try { db.exec('ROLLBACK TO SAVEPOINT omni_trust_tx'); } catch { /* ignore */ }
        try { db.exec('RELEASE SAVEPOINT omni_trust_tx'); } catch { /* ignore */ }
        throw err;
      }
    }
    db.exec('BEGIN IMMEDIATE');
    try {
      const out = fn();
      db.exec('COMMIT');
      return out;
    } catch (err) {
      rollbackIfActive(db);
      throw err;
    }
  }

  function verifyIssuerAttestation(row) {
    const payload = buildAttestationPayload({
      agent_id: row.id,
      workspace_id: row.workspace_id,
      owner_user_id: row.owner_user_id,
      agent_type: row.agent_type,
      alg: row.alg,
      key_id: row.key_id,
      public_key_pem: row.public_key_pem,
      scopes: safeJsonParse(row.scopes_json, []),
      channel_constraints: safeJsonParse(row.channel_constraints_json, []),
      issuer: row.issuer,
      issued_at: row.issued_at,
      expires_at: row.expires_at,
    });
    return rootSigner.verify(row.issuer_signature, Buffer.from(sha256Hex(payload), 'utf8'));
  }

  function issueAgentIdentity({
    workspaceId,
    ownerUserId,
    name,
    agentType = 'api_key',
    scopes = [],
    channelConstraints = [],
    ttlDays,
    ttlMinutes,
    alg = 'Ed25519',
    serverManaged = false,
    autonomousPublishOptIn = false,
    traceId = null,
  }) {
    const wsId = Number(workspaceId);
    if (!Number.isInteger(wsId) || wsId <= 0) {
      throw new Error('Valid workspaceId is required.');
    }
    const cleanName = typeof name === 'string' ? name.trim() : '';
    if (!cleanName || cleanName.length > 120) {
      throw new Error('Agent name must be 1-120 characters.');
    }
    if (!VALID_AGENT_TYPES.includes(agentType)) {
      throw new Error(`Invalid agentType: ${agentType}`);
    }
    if (!isSupportedAlgorithm(alg)) {
      throw new Error(`Unsupported signing algorithm: ${alg}`);
    }

    const ownerRole = getLiveWorkspaceRole(db, wsId, ownerUserId);
    if (!ownerRole) {
      throw new Error('Owner user is not an active member of this workspace.');
    }

    const cleanScopes = normalizeStringArray(scopes);
    if (cleanScopes.length === 0) {
      throw new Error('At least one scope is required.');
    }
    for (const s of cleanScopes) {
      if (!isScopeAllowedForRole(ownerRole, s)) {
        throw new Error(`Scope "${s}" exceeds workspace role ceiling "${ownerRole}".`);
      }
      if (agentType === 'voice_agent' && ELEVATED_PUBLISH_SCOPES.has(s)) {
        throw new Error(`Scope "${s}" is forbidden for voice_agent principals.`);
      }
    }

    const cleanChannels = normalizeStringArray(channelConstraints);

    // Enforce TTL ceilings: 15m max for ephemeral subagents, 90d max for long-lived principals.
    let ttlMs;
    if (agentType === 'subagent') {
      if (ttlDays !== undefined && ttlDays !== null && Number(ttlDays) * 1440 > MAX_SUBAGENT_TTL_MINUTES) {
        throw new Error(`Ephemeral subagent TTL cannot exceed ${MAX_SUBAGENT_TTL_MINUTES} minutes.`);
      }
      const mins = ttlMinutes !== undefined && ttlMinutes !== null
        ? Number(ttlMinutes)
        : (ttlDays !== undefined && ttlDays !== null ? Number(ttlDays) * 1440 : MAX_SUBAGENT_TTL_MINUTES);
      if (!Number.isFinite(mins) || mins <= 0 || mins > MAX_SUBAGENT_TTL_MINUTES) {
        throw new Error(`Ephemeral subagent TTL must be between 1 and ${MAX_SUBAGENT_TTL_MINUTES} minutes.`);
      }
      ttlMs = Math.round(mins * 60 * 1000);
    } else {
      const days = ttlDays !== undefined && ttlDays !== null
        ? Number(ttlDays)
        : (ttlMinutes !== undefined && ttlMinutes !== null ? Number(ttlMinutes) / 1440 : 30);
      if (!Number.isFinite(days) || days <= 0 || days > MAX_LONG_LIVED_TTL_DAYS) {
        throw new Error(`Agent credential TTL must be between 0 and ${MAX_LONG_LIVED_TTL_DAYS} days.`);
      }
      ttlMs = Math.round(days * 86400 * 1000);
    }

    const keypair = generateAgentKeypair(alg);
    const nowDate = nowFn();
    const issuedAt = nowDate.toISOString();
    const expiresAt = new Date(nowDate.getTime() + ttlMs).toISOString();
    const id = `agt_${agentType.replace(/[^a-z0-9]/g, '')}_ws${wsId}_${crypto.randomBytes(6).toString('hex')}`;
    const issuer = `${rootSigner.issuer}:ws${wsId}`;

    const attestationPayload = buildAttestationPayload({
      agent_id: id,
      workspace_id: wsId,
      owner_user_id: Number(ownerUserId),
      agent_type: agentType,
      alg: keypair.alg,
      key_id: keypair.keyId,
      public_key_pem: keypair.publicKeyPem,
      scopes: cleanScopes,
      channel_constraints: cleanChannels,
      issuer,
      issued_at: issuedAt,
      expires_at: expiresAt,
    });
    const issuerSignature = rootSigner.sign(Buffer.from(sha256Hex(attestationPayload), 'utf8'));
    const privateKeyEnc = serverManaged ? encryptToken(keypair.privateKeyPem, encKey) : null;
    const autoOptIn = autonomousPublishOptIn ? 1 : 0;

    runAtomic(() => {
      db.prepare(
        `INSERT INTO agent_identities (
           id, workspace_id, owner_user_id, name, agent_type, alg,
           public_key_pem, key_id, private_key_enc, scopes_json,
           channel_constraints_json, autonomous_publish_opt_in,
           issuer, issuer_signature, issued_at, expires_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        wsId,
        Number(ownerUserId),
        cleanName,
        agentType,
        keypair.alg,
        keypair.publicKeyPem,
        keypair.keyId,
        privateKeyEnc,
        canonicalJson(cleanScopes),
        canonicalJson(cleanChannels),
        autoOptIn,
        issuer,
        issuerSignature,
        issuedAt,
        expiresAt
      );

      ledger.appendRecord({
        chainScope: chainScopeFor(wsId),
        traceId: traceId || `trc_${crypto.randomBytes(8).toString('hex')}`,
        agentId: id,
        actionType: 'identity.issued',
        intent: {
          agent_id: id,
          agent_type: agentType,
          alg: keypair.alg,
          key_id: keypair.keyId,
          scopes: cleanScopes,
          channel_constraints: cleanChannels,
          expires_at: expiresAt,
          server_managed: Boolean(serverManaged),
        },
        authorizationProofHash: sha256Hex(issuerSignature),
        decision: 'ALLOW',
        outcome: { issued_by_user_id: Number(ownerUserId), owner_role: ownerRole },
      });
    });

    const row = db.prepare('SELECT * FROM agent_identities WHERE id = ? AND workspace_id = ?').get(id, wsId);
    const agent = sanitizeAgentRow(row);
    agent.trust = computeTrustScore(wsId, id);

    return {
      agent,
      privateKeyPem: serverManaged ? null : keypair.privateKeyPem,
      attestation: {
        issuer,
        issuerKeyId: rootSigner.keyId,
        issuerSignature,
        verified: true,
      },
    };
  }

  function getAgentIdentity(workspaceId, agentId) {
    const wsId = Number(workspaceId);
    const row = db.prepare(
      'SELECT * FROM agent_identities WHERE workspace_id = ? AND id = ?'
    ).get(wsId, String(agentId || ''));
    if (!row) return null;
    const agent = sanitizeAgentRow(row);
    agent.trust = computeTrustScore(wsId, agent.id);
    return agent;
  }

  function listAgentIdentities(workspaceId, { includeRevoked = true } = {}) {
    const wsId = Number(workspaceId);
    const sql = includeRevoked
      ? 'SELECT * FROM agent_identities WHERE workspace_id = ? ORDER BY created_at DESC, id ASC'
      : 'SELECT * FROM agent_identities WHERE workspace_id = ? AND revoked_at IS NULL ORDER BY created_at DESC, id ASC';
    const rows = db.prepare(sql).all(wsId);
    return rows.map((row) => {
      const agent = sanitizeAgentRow(row);
      agent.trust = computeTrustScore(wsId, agent.id);
      return agent;
    });
  }

  function rotateAgentIdentity(workspaceId, agentId, optionsRot = {}) {
    const wsId = Number(workspaceId);
    const row = db.prepare(
      'SELECT * FROM agent_identities WHERE workspace_id = ? AND id = ?'
    ).get(wsId, String(agentId || ''));
    if (!row) throw new Error('Agent identity not found in workspace.');
    if (row.revoked_at) throw new Error('Cannot rotate a revoked agent identity.');

    const nextAlg = optionsRot.alg || row.alg;
    if (!isSupportedAlgorithm(nextAlg)) {
      throw new Error(`Unsupported signing algorithm: ${nextAlg}`);
    }

    const ttlMs = row.agent_type === 'subagent'
      ? Math.min(MAX_SUBAGENT_TTL_MINUTES, Number(optionsRot.ttlMinutes || MAX_SUBAGENT_TTL_MINUTES)) * 60 * 1000
      : Math.min(MAX_LONG_LIVED_TTL_DAYS, Number(optionsRot.ttlDays || 30)) * 86400 * 1000;

    if (!Number.isFinite(ttlMs) || ttlMs <= 0) {
      throw new Error('Invalid TTL for credential rotation.');
    }

    const graceSec = Number.isFinite(Number(optionsRot.graceWindowSeconds))
      ? Math.max(0, Math.min(86400, Number(optionsRot.graceWindowSeconds)))
      : 3600;

    const nowDate = nowFn();
    const issuedAt = nowDate.toISOString();
    const expiresAt = new Date(nowDate.getTime() + ttlMs).toISOString();
    const retiringExpiresAt = new Date(nowDate.getTime() + graceSec * 1000).toISOString();

    const keypair = generateAgentKeypair(nextAlg);
    const scopes = safeJsonParse(row.scopes_json, []);
    const channels = safeJsonParse(row.channel_constraints_json, []);
    const serverManaged = optionsRot.serverManaged !== undefined
      ? Boolean(optionsRot.serverManaged)
      : Boolean(row.private_key_enc);
    const privateKeyEnc = serverManaged ? encryptToken(keypair.privateKeyPem, encKey) : null;

    const attestationPayload = buildAttestationPayload({
      agent_id: row.id,
      workspace_id: wsId,
      owner_user_id: row.owner_user_id,
      agent_type: row.agent_type,
      alg: keypair.alg,
      key_id: keypair.keyId,
      public_key_pem: keypair.publicKeyPem,
      scopes,
      channel_constraints: channels,
      issuer: row.issuer,
      issued_at: issuedAt,
      expires_at: expiresAt,
    });
    const issuerSignature = rootSigner.sign(Buffer.from(sha256Hex(attestationPayload), 'utf8'));
    const traceId = optionsRot.traceId || `trc_${crypto.randomBytes(8).toString('hex')}`;

    runAtomic(() => {
      db.prepare(
        `UPDATE agent_identities
         SET alg = ?,
             public_key_pem = ?,
             key_id = ?,
             private_key_enc = ?,
             retiring_public_key_pem = ?,
             retiring_key_id = ?,
             retiring_alg = ?,
             retiring_expires_at = ?,
             issuer_signature = ?,
             issued_at = ?,
             expires_at = ?,
             last_verified_at = ?
         WHERE workspace_id = ? AND id = ?`
      ).run(
        keypair.alg,
        keypair.publicKeyPem,
        keypair.keyId,
        privateKeyEnc,
        row.public_key_pem,
        row.key_id,
        row.alg,
        retiringExpiresAt,
        issuerSignature,
        issuedAt,
        expiresAt,
        issuedAt,
        wsId,
        row.id
      );

      recordTrustEvent(wsId, row.id, 'key_rotated', {
        old_key_id: row.key_id,
        new_key_id: keypair.keyId,
        old_alg: row.alg,
        new_alg: keypair.alg,
      }, traceId);

      ledger.appendRecord({
        chainScope: chainScopeFor(wsId),
        traceId,
        agentId: row.id,
        actionType: 'identity.rotated',
        intent: {
          agent_id: row.id,
          old_key_id: row.key_id,
          new_key_id: keypair.keyId,
          old_alg: row.alg,
          new_alg: keypair.alg,
          retiring_expires_at: retiringExpiresAt,
        },
        authorizationProofHash: sha256Hex(issuerSignature),
        decision: 'ALLOW',
        outcome: { expires_at: expiresAt },
      });
    });

    const updated = getAgentIdentity(wsId, row.id);
    return {
      agent: updated,
      privateKeyPem: serverManaged ? null : keypair.privateKeyPem,
      retiredKeyId: row.key_id,
      retiringExpiresAt,
    };
  }

  function revokeAgentIdentity(workspaceId, agentId, reason = 'manual_revocation', traceId = null) {
    const wsId = Number(workspaceId);
    const id = String(agentId || '').trim();
    const row = db.prepare(
      'SELECT * FROM agent_identities WHERE workspace_id = ? AND id = ?'
    ).get(wsId, id);
    if (!row) throw new Error('Agent identity not found in workspace.');

    const revokedAt = nowFn().toISOString();
    const cleanReason = String(reason || 'manual_revocation').slice(0, 240);
    const resolvedTraceId = traceId || `trc_${crypto.randomBytes(8).toString('hex')}`;
    const revokedDelegationIds = [];

    runAtomic(() => {
      if (!row.revoked_at) {
        db.prepare(
          `UPDATE agent_identities
           SET revoked_at = ?, revocation_reason = ?
           WHERE workspace_id = ? AND id = ?`
        ).run(revokedAt, cleanReason, wsId, id);
      }

      // BFS propagation across ALL descendant delegation links & sub-delegated chains in this workspace.
      const allActiveLinks = db.prepare(
        `SELECT id, delegator_id, delegatee_id, parent_link_hash, link_hash
         FROM agent_delegations
         WHERE workspace_id = ? AND revoked_at IS NULL`
      ).all(wsId);

      const impactedHashes = new Set();
      const impactedAgents = new Set([id]);
      const toRevokeIds = new Set();

      let changed = true;
      while (changed) {
        changed = false;
        for (const link of allActiveLinks) {
          if (toRevokeIds.has(link.id)) continue;
          const directlyTouched = impactedAgents.has(link.delegator_id) || impactedAgents.has(link.delegatee_id);
          const childOfImpacted = link.parent_link_hash && impactedHashes.has(link.parent_link_hash);
          if (directlyTouched || childOfImpacted) {
            toRevokeIds.add(link.id);
            impactedHashes.add(link.link_hash);
            if (link.delegatee_id) impactedAgents.add(link.delegatee_id);
            changed = true;
          }
        }
      }

      const revokeStmt = db.prepare(
        'UPDATE agent_delegations SET revoked_at = ? WHERE workspace_id = ? AND id = ? AND revoked_at IS NULL'
      );
      for (const delId of toRevokeIds) {
        const res = revokeStmt.run(revokedAt, wsId, delId);
        if (res.changes > 0) revokedDelegationIds.push(delId);
      }

      ledger.appendRecord({
        chainScope: chainScopeFor(wsId),
        traceId: resolvedTraceId,
        agentId: id,
        actionType: 'identity.revoked',
        intent: {
          agent_id: id,
          reason: cleanReason,
          propagated_delegations: revokedDelegationIds,
        },
        authorizationProofHash: sha256Hex(`${wsId}:${id}:${revokedAt}`),
        decision: 'ALLOW',
        outcome: {
          revoked_at: revokedAt,
          revoked_delegations_count: revokedDelegationIds.length,
        },
      });
    });

    return {
      ok: true,
      workspaceId: wsId,
      agentId: id,
      revokedAt,
      reason: cleanReason,
      revokedDelegationsCount: revokedDelegationIds.length,
      revokedDelegationIds,
    };
  }

  function createDelegationLink({
    workspaceId,
    delegatorId,
    delegateeId,
    rootUserId,
    delegatorPrivateKeyPem = null,
    scopes = [],
    channelConstraints = [],
    parentLinkHash = null,
    expiresAt,
    alg = null,
    traceId = null,
  }) {
    const wsId = Number(workspaceId);
    const rootUid = Number(rootUserId);
    const delegator = String(delegatorId || '').trim();
    const delegatee = String(delegateeId || '').trim();

    if (!Number.isInteger(wsId) || wsId <= 0) throw new Error('Valid workspaceId is required.');
    if (!delegator || !delegatee) throw new Error('delegatorId and delegateeId are required.');
    if (!Number.isInteger(rootUid) || rootUid <= 0) throw new Error('Valid rootUserId is required.');

    const cleanScopes = normalizeStringArray(scopes);
    if (!cleanScopes.length) throw new Error('Delegation requires at least one scope.');
    const cleanChannels = normalizeStringArray(channelConstraints);

    // Live RBAC ceiling on root user
    const liveRole = getLiveWorkspaceRole(db, wsId, rootUid);
    if (!liveRole) throw new Error('root_user_not_workspace_member');
    for (const s of cleanScopes) {
      if (!isScopeAllowedForRole(liveRole, s)) {
        throw new Error(`rbac_ceiling_exceeded: role "${liveRole}" cannot delegate "${s}".`);
      }
    }

    // Validate delegatee exists and is active in workspace
    const delegateeRow = db.prepare(
      'SELECT * FROM agent_identities WHERE workspace_id = ? AND id = ?'
    ).get(wsId, delegatee);
    if (!delegateeRow) throw new Error('Delegatee agent identity not found in workspace.');
    if (delegateeRow.revoked_at) throw new Error('Cannot delegate to a revoked agent.');

    const nowDate = nowFn();
    const nowMs = nowDate.getTime();
    const issuedAtIso = nowDate.toISOString();
    const expiresAtMs = expiresAt ? Date.parse(expiresAt) : nowMs + 15 * 60 * 1000;
    if (!Number.isFinite(expiresAtMs) || expiresAtMs <= nowMs) {
      throw new Error('Delegation expiresAt must be a valid future ISO timestamp.');
    }
    const expiresAtIso = new Date(expiresAtMs).toISOString();

    // If parentLinkHash is present, verify parent exists, is active, and enforce monotonic attenuation
    if (parentLinkHash) {
      const parent = db.prepare(
        'SELECT * FROM agent_delegations WHERE workspace_id = ? AND link_hash = ?'
      ).get(wsId, String(parentLinkHash));
      if (!parent) throw new Error('Parent delegation link not found.');
      if (parent.revoked_at) throw new Error('Parent delegation link is revoked.');
      if (Date.parse(parent.expires_at) <= nowMs) throw new Error('Parent delegation link is expired.');
      if (parent.delegatee_id !== delegator) {
        throw new Error('broken_delegation_continuity: delegator must be parent delegatee.');
      }
      if (Number(parent.root_user_id) !== rootUid) {
        throw new Error('root_user_mismatch: child link must retain rootUserId.');
      }
      const parentScopes = safeJsonParse(parent.scopes_json, []);
      const parentChannels = safeJsonParse(parent.channel_constraints_json, []);
      if (!isSubscope(parentScopes, cleanScopes)) {
        throw new Error('scope_escalation: child scopes must be a subset of parent scopes.');
      }
      if (!isSubChannels(parentChannels, cleanChannels)) {
        throw new Error('channel_escalation: child channels must be a subset of parent channels.');
      }
      if (expiresAtMs > Date.parse(parent.expires_at)) {
        throw new Error('expiry_escalation: child expiresAt cannot exceed parent expiresAt.');
      }
    }

    // Resolve delegator identity & signing key
    const delegatorAgent = db.prepare(
      'SELECT * FROM agent_identities WHERE workspace_id = ? AND id = ?'
    ).get(wsId, delegator);

    let effectiveAlg;
    let verifyPubKeyPem;
    let signFn;

    if (delegatorAgent) {
      if (delegatorAgent.revoked_at) throw new Error('Delegator agent is revoked.');
      if (Date.parse(delegatorAgent.expires_at) <= nowMs) throw new Error('Delegator agent credential is expired.');

      const delegatorScopes = safeJsonParse(delegatorAgent.scopes_json, []);
      const delegatorChannels = safeJsonParse(delegatorAgent.channel_constraints_json, []);
      if (!isSubscope(delegatorScopes, cleanScopes)) {
        throw new Error('scope_escalation: delegated scopes exceed delegator agent scopes.');
      }
      if (!isSubChannels(delegatorChannels, cleanChannels)) {
        throw new Error('channel_escalation: delegated channels exceed delegator agent constraints.');
      }
      if (expiresAtMs > Date.parse(delegatorAgent.expires_at)) {
        throw new Error('expiry_escalation: delegation expiresAt exceeds delegator agent expiry.');
      }

      effectiveAlg = alg || delegatorAgent.alg;
      verifyPubKeyPem = delegatorAgent.public_key_pem;
      let signingPrivPem = delegatorPrivateKeyPem;
      if (!signingPrivPem && delegatorAgent.private_key_enc) {
        signingPrivPem = decryptToken(delegatorAgent.private_key_enc, encKey);
      }
      if (!signingPrivPem) {
        throw new Error('delegatorPrivateKeyPem is required to sign agent delegation.');
      }
      signFn = (buf) => signBytes(effectiveAlg, signingPrivPem, buf);
    } else if (
      delegator === `user:${rootUid}`
      || delegator === `human:${rootUid}`
      || delegator === String(rootUid)
    ) {
      effectiveAlg = alg || rootSigner.alg;
      verifyPubKeyPem = rootSigner.publicKeyPem;
      signFn = (buf) => rootSigner.sign(buf);
    } else {
      throw new Error('Unknown delegatorId: must be an active agent in workspace or root human principal.');
    }

    const payload = buildDelegationPayload({
      workspace_id: wsId,
      delegator_id: delegator,
      delegatee_id: delegatee,
      root_user_id: rootUid,
      scopes: cleanScopes,
      channel_constraints: cleanChannels,
      parent_link_hash: parentLinkHash || null,
      alg: effectiveAlg,
      issued_at: issuedAtIso,
      expires_at: expiresAtIso,
    });
    const linkHash = sha256Hex(payload);
    const signature = signFn(Buffer.from(linkHash, 'utf8'));

    // Self-check that the signature actually matches the registered delegator public key!
    if (!verifyBytes(effectiveAlg, verifyPubKeyPem, signature, Buffer.from(linkHash, 'utf8'))) {
      throw new Error('invalid_signature: delegatorPrivateKeyPem does not match registered delegator public key.');
    }

    const id = `del_ws${wsId}_${crypto.randomBytes(6).toString('hex')}`;
    const resolvedTraceId = traceId || `trc_${crypto.randomBytes(8).toString('hex')}`;

    runAtomic(() => {
      db.prepare(
        `INSERT INTO agent_delegations (
           id, workspace_id, delegator_id, delegatee_id, root_user_id,
           scopes_json, channel_constraints_json, parent_link_hash, link_hash,
           alg, signature, issued_at, expires_at
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        id,
        wsId,
        delegator,
        delegatee,
        rootUid,
        canonicalJson(cleanScopes),
        canonicalJson(cleanChannels),
        parentLinkHash || null,
        linkHash,
        effectiveAlg,
        signature,
        issuedAtIso,
        expiresAtIso
      );

      ledger.appendRecord({
        chainScope: chainScopeFor(wsId),
        traceId: resolvedTraceId,
        agentId: delegator,
        actionType: 'delegation.created',
        intent: {
          delegation_id: id,
          delegator_id: delegator,
          delegatee_id: delegatee,
          root_user_id: rootUid,
          scopes: cleanScopes,
          channel_constraints: cleanChannels,
          parent_link_hash: parentLinkHash || null,
          link_hash: linkHash,
          expires_at: expiresAtIso,
        },
        authorizationProofHash: linkHash,
        decision: 'ALLOW',
        outcome: { alg: effectiveAlg },
      });
    });

    return {
      id,
      workspace_id: wsId,
      delegator_id: delegator,
      delegatee_id: delegatee,
      root_user_id: rootUid,
      scopes: cleanScopes,
      channel_constraints: cleanChannels,
      parent_link_hash: parentLinkHash || null,
      link_hash: linkHash,
      alg: effectiveAlg,
      signature,
      issued_at: issuedAtIso,
      expires_at: expiresAtIso,
      revoked_at: null,
    };
  }

  function listDelegations(workspaceId, { includeRevoked = true, agentId = null } = {}) {
    const wsId = Number(workspaceId);
    const where = ['workspace_id = ?'];
    const params = [wsId];
    if (!includeRevoked) where.push('revoked_at IS NULL');
    if (agentId) {
      where.push('(delegator_id = ? OR delegatee_id = ?)');
      params.push(String(agentId), String(agentId));
    }
    const rows = db.prepare(
      `SELECT * FROM agent_delegations WHERE ${where.join(' AND ')} ORDER BY created_at DESC, id ASC`
    ).all(...params);
    return rows.map((r) => normalizeDelegationLink(r));
  }

  function verifyDelegationChain(workspaceId, rawChain) {
    const wsId = Number(workspaceId);
    if (!Array.isArray(rawChain) || rawChain.length === 0) {
      return {
        valid: false,
        chainLength: 0,
        failurePoint: 0,
        reason: 'empty_delegation_chain',
      };
    }

    const nowMs = nowFn().getTime();
    let prevLink = null;
    let prevLinkHash = null;
    let prevExpiresAtMs = null;
    let rootUid = null;
    let rootRole = null;

    for (let i = 0; i < rawChain.length; i++) {
      let item = rawChain[i];
      if (typeof item === 'string') {
        item = db.prepare(
          'SELECT * FROM agent_delegations WHERE workspace_id = ? AND (link_hash = ? OR id = ?)'
        ).get(wsId, item, item);
        if (!item) {
          return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'delegation_link_not_found' };
        }
      }
      const link = normalizeDelegationLink(item);
      if (!link || !link.delegator_id || !link.delegatee_id) {
        return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'malformed_delegation_link' };
      }

      if (link.workspace_id !== wsId) {
        return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'cross_tenant_delegation' };
      }

      if (!link.scopes.length) {
        return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'empty_scopes' };
      }

      // Check 2 (part A): parent_link_hash & continuity
      if (i === 0) {
        if (link.parent_link_hash) {
          return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'truncated_delegation_chain' };
        }
        rootUid = link.root_user_id;
      } else {
        if (link.parent_link_hash !== prevLinkHash) {
          return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'broken_parent_link_hash' };
        }
        if (link.delegator_id !== prevLink.delegatee_id) {
          return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'broken_delegation_continuity' };
        }
        if (link.root_user_id !== rootUid) {
          return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'root_user_mismatch' };
        }
      }

      // Check 5: temporal validity & monotonic expiry
      const issuedAtMs = Date.parse(link.issued_at);
      const expiresAtMs = Date.parse(link.expires_at);
      if (!Number.isFinite(issuedAtMs) || !Number.isFinite(expiresAtMs)) {
        return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'invalid_timestamp' };
      }
      if (nowMs >= expiresAtMs) {
        return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'expired_delegation' };
      }
      if (issuedAtMs > nowMs + 60_000) {
        return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'future_delegation' };
      }
      if (i > 0 && expiresAtMs > prevExpiresAtMs) {
        return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'expiry_escalation' };
      }

      // Check 3: monotonic scope & channel attenuation
      if (i > 0) {
        if (!isSubscope(prevLink.scopes, link.scopes)) {
          return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'scope_escalation' };
        }
        if (!isSubChannels(prevLink.channel_constraints, link.channel_constraints)) {
          return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'channel_escalation' };
        }
      }

      // Check 4: live workspace_members.role ceiling on root_user_id
      const liveRole = getLiveWorkspaceRole(db, wsId, link.root_user_id);
      if (!liveRole) {
        return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'root_user_not_workspace_member' };
      }
      for (const s of link.scopes) {
        if (!isScopeAllowedForRole(liveRole, s)) {
          return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'rbac_ceiling_exceeded' };
        }
      }
      rootRole = liveRole;

      // Recompute canonical link hash
      const payload = buildDelegationPayload(link);
      const expectedLinkHash = sha256Hex(payload);
      if (link.link_hash && link.link_hash !== expectedLinkHash) {
        return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'link_hash_mismatch' };
      }

      // Check 6 (part A): link revocation in DB or object
      if (link.revoked_at) {
        return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'revoked_delegation' };
      }
      const dbLink = db.prepare(
        'SELECT revoked_at FROM agent_delegations WHERE workspace_id = ? AND link_hash = ?'
      ).get(wsId, expectedLinkHash);
      if (dbLink && dbLink.revoked_at) {
        return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'revoked_delegation' };
      }

      // Check 1 & Check 6 (part B): delegator signature & ancestor revocation/expiry
      const delegatorAgent = db.prepare(
        'SELECT * FROM agent_identities WHERE workspace_id = ? AND id = ?'
      ).get(wsId, link.delegator_id);

      let sigValid = false;
      if (delegatorAgent) {
        if (delegatorAgent.revoked_at) {
          return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'revoked_ancestor_agent' };
        }
        if (nowMs >= Date.parse(delegatorAgent.expires_at)) {
          return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'expired_ancestor_agent' };
        }
        const delAgentScopes = safeJsonParse(delegatorAgent.scopes_json, []);
        const delAgentChannels = safeJsonParse(delegatorAgent.channel_constraints_json, []);
        if (!isSubscope(delAgentScopes, link.scopes)) {
          return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'scope_escalation' };
        }
        if (!isSubChannels(delAgentChannels, link.channel_constraints)) {
          return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'channel_escalation' };
        }
        const msgBuf = Buffer.from(expectedLinkHash, 'utf8');
        sigValid = verifyBytes(link.alg, delegatorAgent.public_key_pem, link.signature, msgBuf);
        if (
          !sigValid
          && delegatorAgent.retiring_public_key_pem
          && delegatorAgent.retiring_expires_at
          && nowMs < Date.parse(delegatorAgent.retiring_expires_at)
        ) {
          sigValid = verifyBytes(
            delegatorAgent.retiring_alg || link.alg,
            delegatorAgent.retiring_public_key_pem,
            link.signature,
            msgBuf
          );
        }
      } else if (
        link.delegator_id === `user:${link.root_user_id}`
        || link.delegator_id === `human:${link.root_user_id}`
        || link.delegator_id === String(link.root_user_id)
      ) {
        sigValid = verifyBytes(link.alg, rootSigner.publicKeyPem, link.signature, Buffer.from(expectedLinkHash, 'utf8'));
      } else {
        return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'unknown_delegator' };
      }

      if (!sigValid) {
        return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'invalid_signature' };
      }

      // Verify delegatee exists and is not revoked/expired
      const delegateeAgent = db.prepare(
        'SELECT revoked_at, expires_at FROM agent_identities WHERE workspace_id = ? AND id = ?'
      ).get(wsId, link.delegatee_id);
      if (!delegateeAgent) {
        return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'unknown_delegatee' };
      }
      if (delegateeAgent.revoked_at) {
        return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'revoked_delegatee_agent' };
      }
      if (nowMs >= Date.parse(delegateeAgent.expires_at)) {
        return { valid: false, chainLength: rawChain.length, failurePoint: i, reason: 'expired_delegatee_agent' };
      }

      prevLink = link;
      prevLinkHash = expectedLinkHash;
      prevExpiresAtMs = expiresAtMs;
    }

    return {
      valid: true,
      chainLength: rawChain.length,
      rootUserId: rootUid,
      rootRole,
      leafAgentId: prevLink.delegatee_id,
      effectiveScopes: prevLink.scopes,
      effectiveChannels: prevLink.channel_constraints,
      expiresAt: prevLink.expires_at,
      headLinkHash: prevLinkHash,
      failurePoint: null,
      reason: null,
    };
  }

  function recordTrustEvent(workspaceId, agentId, eventType, detail = {}, traceId = '') {
    const wsId = Number(workspaceId);
    if (!Number.isInteger(wsId) || wsId <= 0) throw new Error('Valid workspaceId is required.');
    if (!VALID_TRUST_EVENT_TYPES.includes(eventType)) {
      throw new Error(`Invalid trust event_type: ${eventType}`);
    }
    const weight = EVENT_WEIGHTS[eventType];
    const detailJson = canonicalJson(detail && typeof detail === 'object' ? detail : { value: detail });
    const createdAt = nowFn().toISOString();
    const info = db.prepare(
      `INSERT INTO agent_trust_events (workspace_id, agent_id, event_type, weight, trace_id, detail_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(wsId, String(agentId), eventType, weight, String(traceId || ''), detailJson, createdAt);

    return {
      id: Number(info.lastInsertRowid),
      workspace_id: wsId,
      agent_id: String(agentId),
      event_type: eventType,
      weight,
      trace_id: String(traceId || ''),
      detail: JSON.parse(detailJson),
      created_at: createdAt,
    };
  }

  function computeTrustScore(workspaceId, agentId, { verifyLedger = false } = {}) {
    const wsId = Number(workspaceId);
    const id = String(agentId || '').trim();
    const agent = db.prepare(
      'SELECT * FROM agent_identities WHERE workspace_id = ? AND id = ?'
    ).get(wsId, id);

    if (!agent) {
      return {
        workspaceId: wsId,
        agentId: id,
        score: 0.0,
        level: 'NONE',
        breakdown: {
          base: 1.0,
          exists: false,
          revoked: false,
          chainTamperPenalty: 0,
          outcomeFailurePenalty: 0,
          stalenessPenalty: 0,
          securityViolationPenalty: 0,
          outcomes: { achieved: 0, failed: 0, total: 0, failureRate: 0 },
          credentialAgeDays: 0,
          inactiveDays: 0,
        },
      };
    }

    if (agent.revoked_at) {
      return {
        workspaceId: wsId,
        agentId: id,
        score: 0.0,
        level: 'NONE',
        breakdown: {
          base: 1.0,
          exists: true,
          revoked: true,
          revocationReason: agent.revocation_reason || 'revoked',
          chainTamperPenalty: 0,
          outcomeFailurePenalty: 0,
          stalenessPenalty: 0,
          securityViolationPenalty: 0,
          outcomes: { achieved: 0, failed: 0, total: 0, failureRate: 0 },
          credentialAgeDays: 0,
          inactiveDays: 0,
        },
      };
    }

    // Strict tenant isolation: aggregate ONLY events for (workspaceId, agentId)
    const rows = db.prepare(
      `SELECT event_type, COUNT(*) AS cnt
       FROM agent_trust_events
       WHERE workspace_id = ? AND agent_id = ?
       GROUP BY event_type`
    ).all(wsId, id);

    const counts = {};
    for (const r of rows) counts[r.event_type] = Number(r.cnt);

    // 1. Chain integrity penalty (-0.50)
    let chainTampered = (counts.chain_tamper || 0) > 0;
    if (!chainTampered && verifyLedger) {
      const v = ledger.verifyChain(chainScopeFor(wsId));
      if (!v.valid) chainTampered = true;
    }
    const chainTamperPenalty = chainTampered ? 0.5 : 0.0;

    // 2. Verified outcome failure rate (up to -0.40)
    const achieved = counts.outcome_achieved || 0;
    const failed = (counts.outcome_failed || 0) + (counts.hitl_rejected || 0);
    const total = achieved + failed;
    const failureRate = total > 0 ? failed / total : 0;
    const outcomeFailurePenalty = total > 0 ? Math.round(failureRate * 0.4 * 10000) / 10000 : 0.0;

    // 3. Credential age > 90d or inactivity > 30d (-0.10)
    const nowMs = nowFn().getTime();
    const issuedMs = Date.parse(agent.issued_at);
    const lastActiveMs = Date.parse(agent.last_verified_at || agent.issued_at);
    const credentialAgeDays = Number.isFinite(issuedMs) ? Math.max(0, (nowMs - issuedMs) / 86400000) : 0;
    const inactiveDays = Number.isFinite(lastActiveMs) ? Math.max(0, (nowMs - lastActiveMs) / 86400000) : 0;
    const stalenessPenalty = (credentialAgeDays > 90 || inactiveDays > 30) ? 0.1 : 0.0;

    // 4. Scope escalation or revoked-key replay (-0.50 per confirmed violation, capped at 1.0)
    const securityViolations = (counts.scope_escalation || 0) + (counts.revoked_replay || 0);
    const securityViolationPenalty = securityViolations > 0
      ? Math.min(1.0, securityViolations * 0.5)
      : 0.0;

    const rawScore = 1.0 - chainTamperPenalty - outcomeFailurePenalty - stalenessPenalty - securityViolationPenalty;
    const score = Math.max(0.0, Math.min(1.0, Math.round(rawScore * 10000) / 10000));
    const level = trustLevelForScore(score);

    return {
      workspaceId: wsId,
      agentId: id,
      score,
      level,
      breakdown: {
        base: 1.0,
        exists: true,
        revoked: false,
        chainTamperPenalty,
        outcomeFailurePenalty,
        stalenessPenalty,
        securityViolationPenalty,
        outcomes: {
          achieved,
          failed,
          total,
          failureRate: Math.round(failureRate * 10000) / 10000,
        },
        credentialAgeDays: Math.round(credentialAgeDays * 100) / 100,
        inactiveDays: Math.round(inactiveDays * 100) / 100,
      },
    };
  }

  function recordTraceSpan(span = {}) {
    const traceId = String(span.traceId || span.trace_id || `trc_${crypto.randomBytes(8).toString('hex')}`);
    const spanId = String(span.spanId || span.span_id || `spn_${crypto.randomBytes(8).toString('hex')}`);
    const parentSpanId = span.parentSpanId ?? span.parent_span_id ?? null;
    const workspaceId = span.workspaceId ?? span.workspace_id ?? null;
    const agentId = String(span.agentId || span.agent_id || 'unknown');
    const step = String(span.step ?? '');
    const model = String(span.model ?? '');
    const inputTokens = Math.max(0, Math.floor(Number(span.inputTokens ?? span.input_tokens ?? 0) || 0));
    const outputTokens = Math.max(0, Math.floor(Number(span.outputTokens ?? span.output_tokens ?? 0) || 0));
    const totalCostUsd = Math.max(0, Number(span.totalCostUsd ?? span.total_cost_usd ?? 0) || 0);
    const latencyMs = Math.max(0, Math.floor(Number(span.latencyMs ?? span.latency_ms ?? 0) || 0));
    const inputHash = String(span.inputHash ?? span.input_hash ?? '');
    const confidence = span.confidence === null || span.confidence === undefined ? null : Number(span.confidence);
    const toolsCalled = Array.isArray(span.toolsCalled ?? span.tools_called)
      ? (span.toolsCalled ?? span.tools_called)
      : [];
    const errors = Array.isArray(span.errors) ? span.errors : [];
    const status = String(span.status || 'ok');
    const startedAt = String(span.startedAt || span.started_at || nowFn().toISOString());
    const completedAt = span.completedAt || span.completed_at || nowFn().toISOString();

    const info = db.prepare(
      `INSERT INTO agent_trace_spans (
         trace_id, span_id, parent_span_id, workspace_id, agent_id, step, model,
         input_tokens, output_tokens, total_cost_usd, latency_ms, input_hash,
         confidence, tools_called_json, errors_json, status, started_at, completed_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      traceId,
      spanId,
      parentSpanId,
      workspaceId === null ? null : Number(workspaceId),
      agentId,
      step,
      model,
      inputTokens,
      outputTokens,
      totalCostUsd,
      latencyMs,
      inputHash,
      confidence,
      canonicalJson(toolsCalled),
      canonicalJson(errors),
      status,
      startedAt,
      completedAt
    );

    return {
      id: Number(info.lastInsertRowid),
      trace_id: traceId,
      span_id: spanId,
      parent_span_id: parentSpanId,
      workspace_id: workspaceId === null ? null : Number(workspaceId),
      agent_id: agentId,
      step,
      model,
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      total_cost_usd: totalCostUsd,
      latency_ms: latencyMs,
      input_hash: inputHash,
      confidence,
      tools_called: toolsCalled,
      errors,
      status,
      started_at: startedAt,
      completed_at: completedAt,
    };
  }

  function listTraceSpans(workspaceId, { limit = 50, offset = 0, traceId = null, agentId = null } = {}) {
    const wsId = Number(workspaceId);
    const safeLimit = Math.max(1, Math.min(500, Number(limit) || 50));
    const safeOffset = Math.max(0, Number(offset) || 0);
    const where = ['workspace_id = ?'];
    const params = [wsId];
    if (traceId) {
      where.push('trace_id = ?');
      params.push(String(traceId));
    }
    if (agentId) {
      where.push('agent_id = ?');
      params.push(String(agentId));
    }
    const whereSql = where.join(' AND ');
    const total = Number(db.prepare(`SELECT COUNT(*) AS c FROM agent_trace_spans WHERE ${whereSql}`).get(...params).c);
    const rows = db.prepare(
      `SELECT * FROM agent_trace_spans WHERE ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`
    ).all(...params, safeLimit, safeOffset);

    return {
      workspaceId: wsId,
      spans: rows.map((r) => ({
        id: r.id,
        trace_id: r.trace_id,
        span_id: r.span_id,
        parent_span_id: r.parent_span_id,
        workspace_id: r.workspace_id,
        agent_id: r.agent_id,
        step: r.step,
        model: r.model,
        input_tokens: r.input_tokens,
        output_tokens: r.output_tokens,
        total_cost_usd: r.total_cost_usd,
        latency_ms: r.latency_ms,
        input_hash: r.input_hash,
        confidence: r.confidence,
        tools_called: safeJsonParse(r.tools_called_json, []),
        errors: safeJsonParse(r.errors_json, []),
        status: r.status,
        started_at: r.started_at,
        completed_at: r.completed_at,
      })),
      total,
      limit: safeLimit,
      offset: safeOffset,
    };
  }

  function verifyAgentIdentityProof(agentRow, { workspaceId, actionType, intent, identityProof, requiredScope }, nowMs) {
    if (!identityProof || typeof identityProof !== 'object') {
      return { valid: false, reason: 'missing_identity_proof', proofHash: sha256Hex('missing_identity_proof') };
    }

    // Server-managed API-key / OAuth2 bridge mode for non-elevated scopes (or explicitly bridged calls)
    if (identityProof.mode === 'server_bridge') {
      if (!agentRow.private_key_enc) {
        return { valid: false, reason: 'server_bridge_not_enabled', proofHash: sha256Hex('server_bridge_not_enabled') };
      }
      if (ELEVATED_PUBLISH_SCOPES.has(requiredScope) && identityProof.allowElevatedBridge !== true) {
        return { valid: false, reason: 'elevated_scope_requires_client_signature', proofHash: sha256Hex('elevated_sig_required') };
      }
      const privPem = decryptToken(agentRow.private_key_enc, encKey);
      if (!privPem) {
        return { valid: false, reason: 'server_bridge_key_decrypt_failed', proofHash: sha256Hex('decrypt_failed') };
      }
      const nonce = identityProof.nonce || crypto.randomBytes(16).toString('hex');
      const timestamp = nowFn().toISOString();
      const payload = buildIdentityProofPayload({
        workspaceId,
        agentId: agentRow.id,
        actionType,
        intent,
        nonce,
        timestamp,
      });
      const sig = signBytes(agentRow.alg, privPem, Buffer.from(sha256Hex(payload), 'utf8'));
      const ok = verifyBytes(agentRow.alg, agentRow.public_key_pem, sig, Buffer.from(sha256Hex(payload), 'utf8'));
      return {
        valid: ok,
        reason: ok ? null : 'server_bridge_sig_failed',
        proofHash: sha256Hex(`${payload}:${sig}`),
      };
    }

    // Standard zero-trust cryptographic client proof
    const { signature, nonce, timestamp } = identityProof;
    if (typeof signature !== 'string' || !signature || typeof nonce !== 'string' || !nonce || typeof timestamp !== 'string' || !timestamp) {
      return { valid: false, reason: 'malformed_identity_proof', proofHash: sha256Hex('malformed_identity_proof') };
    }
    const tsMs = Date.parse(timestamp);
    if (!Number.isFinite(tsMs) || Math.abs(nowMs - tsMs) > PROOF_MAX_SKEW_MS) {
      return { valid: false, reason: 'identity_proof_timestamp_out_of_window', proofHash: sha256Hex(`${nonce}:${timestamp}`) };
    }

    const payload = buildIdentityProofPayload({
      workspaceId,
      agentId: agentRow.id,
      actionType,
      intent,
      nonce,
      timestamp,
    });
    const digestBuf = Buffer.from(sha256Hex(payload), 'utf8');
    const proofHash = sha256Hex(`${payload}:${signature}`);

    let ok = verifyBytes(agentRow.alg, agentRow.public_key_pem, signature, digestBuf);
    if (
      !ok
      && agentRow.retiring_public_key_pem
      && agentRow.retiring_expires_at
      && nowMs < Date.parse(agentRow.retiring_expires_at)
    ) {
      ok = verifyBytes(agentRow.retiring_alg || agentRow.alg, agentRow.retiring_public_key_pem, signature, digestBuf);
    }

    if (!ok) {
      return { valid: false, reason: 'invalid_identity_signature', proofHash };
    }

    const nonceKey = `${workspaceId}:${agentRow.id}:${nonce}`;
    if (!rememberNonce(nonceKey, nowMs)) {
      return { valid: false, reason: 'replayed_identity_nonce', proofHash };
    }

    return { valid: true, reason: null, proofHash };
  }

  /**
   * Fail-closed <50ms Action & Publish Gate.
   * Verifies: (1) identity & signature, (2) expiry & revocation, (3) scope/channel/RBAC ceiling,
   * (4) penalty trust threshold, (5) full multi-hop delegation chain, (6) atomic pre-dispatch
   * evidence_ledger commit. Any failure appends a signed DENY record and blocks execution.
   */
  function verifyAndGateAction({
    workspaceId,
    agentId,
    actionType,
    requiredScope,
    channelKey = null,
    intent = {},
    identityProof = null,
    delegationChain = null,
    traceId = null,
    autonomousOptIn = undefined,
    verifyLedger = false,
  }) {
    const wsId = Number(workspaceId);
    const id = String(agentId || '').trim();
    const act = String(actionType || '').trim() || 'agent.action';
    const scope = String(requiredScope || '').trim();
    const resolvedTraceId = String(traceId || `trc_${crypto.randomBytes(8).toString('hex')}`);
    const nowDate = nowFn();
    const nowMs = nowDate.getTime();
    const chainScope = Number.isInteger(wsId) && wsId > 0 ? chainScopeFor(wsId) : 'ws:0';

    const checks = {
      identity_valid: false,
      credential_current: false,
      scope_sufficient: false,
      trust_above_threshold: false,
      delegation_chain_valid: false,
      evidence_committed: false,
    };

    let reason = null;
    let proofHash = sha256Hex(`${wsId}:${id}:${act}:${resolvedTraceId}`);
    let delegationResult = null;
    let trust = computeTrustScore(wsId, id, { verifyLedger });

    const finishDeny = (denyReason) => {
      let denyRecord = null;
      try {
        denyRecord = ledger.appendRecord({
          chainScope,
          traceId: resolvedTraceId,
          agentId: id || 'unknown',
          actionType: act.endsWith('.deny') ? act : `${act}.deny`,
          intent: {
            action_type: act,
            required_scope: scope,
            channel_key: channelKey || null,
            payload: intent,
          },
          authorizationProofHash: proofHash,
          decision: 'DENY',
          outcome: {
            reason: denyReason,
            checks,
            trust_score: trust.score,
            trust_level: trust.level,
          },
        });
      } catch {
        // Best-effort DENY logging; still fail-closed!
      }
      return {
        authorized: false,
        decision: 'DENY',
        reason: denyReason,
        checks,
        trust,
        delegation: delegationResult,
        traceId: resolvedTraceId,
        evidenceRecord: denyRecord,
      };
    };

    if (!Number.isInteger(wsId) || wsId <= 0 || !id || !scope) {
      return finishDeny('invalid_gate_request');
    }

    // Load agent strictly scoped to workspaceId
    const agentRow = db.prepare(
      'SELECT * FROM agent_identities WHERE workspace_id = ? AND id = ?'
    ).get(wsId, id);

    if (!agentRow) {
      return finishDeny('unknown_agent');
    }

    // Verify issuer attestation integrity on stored identity
    if (!verifyIssuerAttestation(agentRow)) {
      recordTrustEvent(wsId, id, 'chain_tamper', { source: 'agent_identity_attestation' }, resolvedTraceId);
      trust = computeTrustScore(wsId, id);
      return finishDeny('invalid_issuer_attestation');
    }

    // 1. Cryptographic identity proof check
    const proofRes = verifyAgentIdentityProof(
      agentRow,
      { workspaceId: wsId, actionType: act, intent, identityProof, requiredScope: scope },
      nowMs
    );
    proofHash = proofRes.proofHash;
    checks.identity_valid = proofRes.valid;
    if (!checks.identity_valid) {
      reason = proofRes.reason;
    }

    // 2. Credential revocation & expiry check
    if (agentRow.revoked_at) {
      checks.credential_current = false;
      recordTrustEvent(wsId, id, 'revoked_replay', { actionType: act, requiredScope: scope }, resolvedTraceId);
      trust = computeTrustScore(wsId, id);
      if (!reason) reason = 'agent_revoked';
    } else if (nowMs >= Date.parse(agentRow.expires_at)) {
      checks.credential_current = false;
      if (!reason) reason = 'credential_expired';
    } else {
      checks.credential_current = true;
    }

    // 3. Scope, channel constraint, and live RBAC ceiling check
    const agentScopes = safeJsonParse(agentRow.scopes_json, []);
    const agentChannels = safeJsonParse(agentRow.channel_constraints_json, []);
    const ownerRole = getLiveWorkspaceRole(db, wsId, agentRow.owner_user_id);
    const hasScope = scopeCovers(agentScopes, scope);
    const hasChannel = isChannelAllowed(agentChannels, channelKey);
    const roleAllows = isScopeAllowedForRole(ownerRole, scope);
    const voiceBlocked = agentRow.agent_type === 'voice_agent' && ELEVATED_PUBLISH_SCOPES.has(scope);

    if (hasScope && hasChannel && roleAllows && !voiceBlocked) {
      checks.scope_sufficient = true;
    } else {
      checks.scope_sufficient = false;
      if (!hasScope || !hasChannel) {
        recordTrustEvent(wsId, id, 'scope_escalation', {
          actionType: act,
          requiredScope: scope,
          channelKey: channelKey || null,
        }, resolvedTraceId);
        trust = computeTrustScore(wsId, id);
      }
      if (!reason) {
        if (voiceBlocked) reason = 'voice_agent_publish_forbidden';
        else if (!roleAllows) reason = 'rbac_ceiling_exceeded';
        else if (!hasScope) reason = 'scope_insufficient';
        else reason = 'channel_not_allowed';
      }
    }

    // 4. Penalty trust score threshold
    const isReadOnly = scope.endsWith('.read');
    const isAutonomousPublish = AUTONOMOUS_PUBLISH_SCOPES.has(scope);
    const requiredThreshold = isAutonomousPublish ? 0.9 : (isReadOnly ? 0.01 : 0.5);

    if (isAutonomousPublish && autonomousOptIn === false) {
      checks.trust_above_threshold = false;
      if (!reason) reason = 'autonomous_publish_not_opted_in';
    } else if (trust.score >= requiredThreshold) {
      checks.trust_above_threshold = true;
    } else {
      checks.trust_above_threshold = false;
      if (!reason) {
        reason = isAutonomousPublish
          ? 'trust_below_autonomous_threshold'
          : 'trust_below_threshold';
      }
    }

    // 5. Multi-hop delegation chain verification (if delegated)
    if (delegationChain !== null && delegationChain !== undefined) {
      delegationResult = verifyDelegationChain(wsId, delegationChain);
      if (!delegationResult.valid) {
        checks.delegation_chain_valid = false;
        if (delegationResult.reason === 'scope_escalation' || delegationResult.reason === 'channel_escalation') {
          recordTrustEvent(wsId, id, 'scope_escalation', {
            source: 'delegation_chain',
            reason: delegationResult.reason,
          }, resolvedTraceId);
          trust = computeTrustScore(wsId, id);
        } else if (String(delegationResult.reason || '').includes('revoked')) {
          recordTrustEvent(wsId, id, 'revoked_replay', {
            source: 'delegation_chain',
            reason: delegationResult.reason,
          }, resolvedTraceId);
          trust = computeTrustScore(wsId, id);
        }
        if (!reason) reason = delegationResult.reason;
      } else if (delegationResult.leafAgentId !== id) {
        checks.delegation_chain_valid = false;
        if (!reason) reason = 'delegation_leaf_mismatch';
      } else if (!scopeCovers(delegationResult.effectiveScopes, scope)) {
        checks.delegation_chain_valid = false;
        recordTrustEvent(wsId, id, 'scope_escalation', {
          source: 'delegation_effective_scope',
          requiredScope: scope,
        }, resolvedTraceId);
        trust = computeTrustScore(wsId, id);
        if (!reason) reason = 'delegation_scope_insufficient';
      } else if (!isChannelAllowed(delegationResult.effectiveChannels, channelKey)) {
        checks.delegation_chain_valid = false;
        recordTrustEvent(wsId, id, 'scope_escalation', {
          source: 'delegation_effective_channel',
          channelKey: channelKey || null,
        }, resolvedTraceId);
        trust = computeTrustScore(wsId, id);
        if (!reason) reason = 'delegation_channel_not_allowed';
      } else {
        checks.delegation_chain_valid = true;
        proofHash = sha256Hex(`${proofHash}:${delegationResult.headLinkHash}`);
      }
    } else {
      checks.delegation_chain_valid = true;
    }

    // Fail-closed: ALL 5 pre-checks MUST pass before committing intent
    const preChecksPassed = checks.identity_valid
      && checks.credential_current
      && checks.scope_sufficient
      && checks.trust_above_threshold
      && checks.delegation_chain_valid;

    if (!preChecksPassed) {
      return finishDeny(reason || 'authorization_denied');
    }

    // 6. Fail-closed atomic pre-dispatch *.intent commit to evidence_ledger
    let intentRecord;
    try {
      intentRecord = ledger.appendRecord({
        chainScope,
        traceId: resolvedTraceId,
        agentId: id,
        actionType: act.endsWith('.intent') ? act : `${act}.intent`,
        intent: {
          action_type: act,
          required_scope: scope,
          channel_key: channelKey || null,
          payload: intent,
        },
        authorizationProofHash: proofHash,
        decision: 'ALLOW',
        outcome: null,
      });
      checks.evidence_committed = true;
    } catch (err) {
      checks.evidence_committed = false;
      return {
        authorized: false,
        decision: 'DENY',
        reason: 'evidence_ledger_write_failed',
        error: err && err.message ? err.message : String(err),
        checks,
        trust,
        delegation: delegationResult,
        traceId: resolvedTraceId,
        evidenceRecord: null,
      };
    }

    // Update last_verified_at timestamp for activity freshness tracking
    try {
      db.prepare(
        'UPDATE agent_identities SET last_verified_at = ? WHERE workspace_id = ? AND id = ?'
      ).run(nowDate.toISOString(), wsId, id);
    } catch {
      // Non-fatal metadata update after committed evidence
    }

    return {
      authorized: true,
      decision: 'ALLOW',
      reason: null,
      checks,
      trust,
      delegation: delegationResult,
      traceId: resolvedTraceId,
      evidenceRecord: intentRecord,
    };
  }

  function recordActionOutcome({
    workspaceId,
    agentId,
    actionType,
    intentRecordHash,
    outcome = {},
    achieved = true,
    traceId = null,
  }) {
    const wsId = Number(workspaceId);
    const id = String(agentId || '').trim();
    const act = String(actionType || 'agent.action').trim();
    const resolvedTraceId = String(traceId || `trc_${crypto.randomBytes(8).toString('hex')}`);

    const evidenceRecord = ledger.appendRecord({
      chainScope: chainScopeFor(wsId),
      traceId: resolvedTraceId,
      agentId: id,
      actionType: act.endsWith('.outcome') ? act : `${act}.outcome`,
      intent: { intent_record_hash: intentRecordHash || null },
      authorizationProofHash: intentRecordHash || sha256Hex(`${wsId}:${id}:${resolvedTraceId}`),
      decision: achieved ? 'SUCCEEDED' : 'FAILED',
      outcome,
    });

    const trustEvent = recordTrustEvent(
      wsId,
      id,
      achieved ? 'outcome_achieved' : 'outcome_failed',
      { action_type: act, intent_record_hash: intentRecordHash || null },
      resolvedTraceId
    );

    return {
      evidenceRecord,
      trustEvent,
      trust: computeTrustScore(wsId, id),
    };
  }

  return Object.freeze({
    signer: rootSigner,
    ledger,
    issueAgentIdentity,
    getAgentIdentity,
    listAgentIdentities,
    rotateAgentIdentity,
    revokeAgentIdentity,
    createDelegationLink,
    listDelegations,
    verifyDelegationChain,
    computeTrustScore,
    recordTrustEvent,
    recordTraceSpan,
    listTraceSpans,
    verifyAndGateAction,
    recordActionOutcome,
  });
}

module.exports = {
  VALID_AGENT_TYPES,
  VALID_TRUST_EVENT_TYPES,
  ELEVATED_PUBLISH_SCOPES,
  AUTONOMOUS_PUBLISH_SCOPES,
  MAX_LONG_LIVED_TTL_DAYS,
  MAX_SUBAGENT_TTL_MINUTES,
  scopeCovers,
  isSubscope,
  isChannelAllowed,
  isSubChannels,
  getLiveWorkspaceRole,
  isScopeAllowedForRole,
  trustLevelForScore,
  buildIdentityProofPayload,
  createIdentityProof,
  createAgentTrustEngine,
};
