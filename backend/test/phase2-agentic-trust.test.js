'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const { openDb, MIGRATIONS } = require('../src/db');
const {
  canonicalJson,
  sha256Hex,
  generateAgentKeypair,
  signBytes,
  verifyBytes,
  getSystemRootSigner,
  listAlgorithms,
  registerAlgorithm,
  ROOT_SIGNER_SETTING_KEY,
} = require('../src/crypto-signer');
const { createEvidenceLedger, GENESIS_HASH } = require('../src/evidence-ledger');
const {
  createAgentTrustEngine,
  createIdentityProof,
} = require('../src/agent-trust');
const { historicalDb } = require('./historical-db-fixture');

const VERIFY_CLI_PATH = path.resolve(__dirname, '..', 'scripts', 'verify-evidence-chain.cjs');

function seedWorkspaceFixture(db) {
  db.prepare(
    "INSERT INTO users (email, password_hash, name) VALUES ('owner@ws1.invalid', 'hash', 'Owner One')"
  ).run(); // id = 1
  db.prepare(
    "INSERT INTO users (email, password_hash, name) VALUES ('admin@ws1.invalid', 'hash', 'Admin One')"
  ).run(); // id = 2
  db.prepare(
    "INSERT INTO users (email, password_hash, name) VALUES ('editor@ws1.invalid', 'hash', 'Editor One')"
  ).run(); // id = 3
  db.prepare(
    "INSERT INTO users (email, password_hash, name) VALUES ('viewer@ws1.invalid', 'hash', 'Viewer One')"
  ).run(); // id = 4
  db.prepare(
    "INSERT INTO users (email, password_hash, name) VALUES ('owner@ws2.invalid', 'hash', 'Owner Two')"
  ).run(); // id = 5

  db.prepare("INSERT INTO workspaces (name, owner_id) VALUES ('Workspace Alpha', 1)").run(); // id = 1
  db.prepare("INSERT INTO workspaces (name, owner_id) VALUES ('Workspace Beta', 5)").run(); // id = 2

  db.prepare(
    "INSERT INTO workspace_members (workspace_id, user_id, email, role, status) VALUES (1, 1, 'owner@ws1.invalid', 'owner', 'active')"
  ).run();
  db.prepare(
    "INSERT INTO workspace_members (workspace_id, user_id, email, role, status) VALUES (1, 2, 'admin@ws1.invalid', 'admin', 'active')"
  ).run();
  db.prepare(
    "INSERT INTO workspace_members (workspace_id, user_id, email, role, status) VALUES (1, 3, 'editor@ws1.invalid', 'editor', 'active')"
  ).run();
  db.prepare(
    "INSERT INTO workspace_members (workspace_id, user_id, email, role, status) VALUES (1, 4, 'viewer@ws1.invalid', 'viewer', 'active')"
  ).run();
  db.prepare(
    "INSERT INTO workspace_members (workspace_id, user_id, email, role, status) VALUES (2, 5, 'owner@ws2.invalid', 'owner', 'active')"
  ).run();
}

function runVerifyCli(bundleObj) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-evidence-cli-'));
  const file = path.join(dir, 'bundle.json');
  fs.writeFileSync(file, JSON.stringify(bundleObj, null, 2), 'utf8');
  try {
    const res = spawnSync(process.execPath, [VERIFY_CLI_PATH, file], {
      encoding: 'utf8',
    });
    const combined = (res.stdout || res.stderr || '').trim();
    let json = null;
    try { json = JSON.parse(combined); } catch { /* non-json */ }
    return { status: res.status, stdout: res.stdout, stderr: res.stderr, json };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('Phase 2 Migration #33: upgrades cleanly from v32 creating all Phase 2 tables and immutability triggers', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-p2-mig-'));
  try {
    const file = path.join(dir, 'v32.sqlite');
    const old = historicalDb(file, 32);
    assert.equal(old.prepare('PRAGMA user_version').get().user_version, 32);
    old.prepare("INSERT INTO users (email, password_hash, name) VALUES ('mig33@example.invalid', 'hash', 'Mig33')").run();
    old.prepare("INSERT INTO posts (user_id, platform, text, status) VALUES (1, 'Bluesky', 'Pre-v33 post', 'draft')").run();
    old.close();

    const upgraded = openDb(file);
    try {
      assert.match(MIGRATIONS[32], /CREATE TABLE IF NOT EXISTS evidence_ledger/i);
      assert.equal(upgraded.prepare('PRAGMA user_version').get().user_version, MIGRATIONS.length);

      const tables = new Set(
        upgraded.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((r) => r.name)
      );
      for (const tbl of [
        'app_settings',
        'agent_identities',
        'agent_delegations',
        'evidence_ledger',
        'agent_trust_events',
        'agent_trace_spans',
        'api_keys',
        'oauth_apps',
        'oauth_tokens',
        'oauth_self_hosted_relays',
        'rss_feeds',
        'rss_seen_items',
        'webhooks',
        'webhook_deliveries',
        'short_links',
        'short_link_clicks',
      ]) {
        assert.ok(tables.has(tbl), `Missing Phase 2 table: ${tbl}`);
      }

      const triggers = new Set(
        upgraded.prepare("SELECT name FROM sqlite_master WHERE type = 'trigger'").all().map((r) => r.name)
      );
      assert.ok(triggers.has('trg_evidence_ledger_no_update'), 'Missing UPDATE immutability trigger');
      assert.ok(triggers.has('trg_evidence_ledger_no_delete'), 'Missing DELETE immutability trigger');

      const preserved = upgraded.prepare('SELECT text FROM posts WHERE id = 1').get();
      assert.equal(preserved.text, 'Pre-v33 post');
    } finally {
      upgraded.close();
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('SQLite immutability triggers block UPDATE and DELETE on evidence_ledger', () => {
  const db = openDb(':memory:');
  const signer = getSystemRootSigner(db);
  const ledger = createEvidenceLedger(db, signer);

  const rec = ledger.appendRecord({
    chainScope: 'ws:1',
    traceId: 'trc_immut_1',
    agentId: 'agt_test',
    actionType: 'post.publish.intent',
    intent: { postId: 42, platform: 'Bluesky' },
    authorizationProofHash: sha256Hex('proof-1'),
    decision: 'ALLOW',
  });
  assert.equal(rec.chain_seq, 1);
  assert.equal(rec.prev_record_hash, GENESIS_HASH);

  assert.throws(
    () => db.prepare("UPDATE evidence_ledger SET decision = 'DENY' WHERE seq = ?").run(rec.seq),
    /evidence_ledger_immutable/
  );
  assert.throws(
    () => db.prepare('DELETE FROM evidence_ledger WHERE seq = ?').run(rec.seq),
    /evidence_ledger_immutable/
  );

  const check = ledger.verifyChain('ws:1');
  assert.equal(check.valid, true);
  assert.equal(check.totalCount, 1);
  db.close();
});

test('Algorithm agility (Ed25519 + ECDSA-P256 + hybrid PQ registry) and encrypted root signer persistence', () => {
  // Deterministic canonical JSON
  assert.equal(
    canonicalJson({ z: 1, a: { d: 4, b: 2 }, arr: [{ y: 1, x: 0 }] }),
    canonicalJson({ a: { b: 2, d: 4 }, arr: [{ x: 0, y: 1 }], z: 1 })
  );

  // Algorithm registry exposes Ed25519, ECDSA-P256, and hybrid_pq_ready slot
  const algs = listAlgorithms();
  assert.ok(algs.some((a) => a.name === 'Ed25519' && a.status === 'active'));
  assert.ok(algs.some((a) => a.name === 'ECDSA-P256' && a.status === 'active'));
  assert.ok(algs.some((a) => a.name === 'Ed25519+ML-DSA-65' && a.status === 'hybrid_pq_ready' && a.pqReady === true));

  // Sign & verify both Ed25519 and ECDSA-P256; reject cross-alg & 1-bit flip
  for (const alg of ['Ed25519', 'ECDSA-P256']) {
    const kp = generateAgentKeypair(alg);
    const msg = Buffer.from(`omni-payload-${alg}`, 'utf8');
    const sig = signBytes(alg, kp.privateKeyPem, msg);
    assert.equal(verifyBytes(alg, kp.publicKeyPem, sig, msg), true);
    assert.equal(verifyBytes(alg, kp.publicKeyPem, sig, Buffer.from('tampered', 'utf8')), false);
    const flipped = (sig[0] === 'A' ? 'B' : 'A') + sig.slice(1);
    assert.equal(verifyBytes(alg, kp.publicKeyPem, flipped, msg), false);
    const otherAlg = alg === 'Ed25519' ? 'ECDSA-P256' : 'Ed25519';
    assert.equal(verifyBytes(otherAlg, kp.publicKeyPem, sig, msg), false);
  }

  // Register custom PQ test provider via algorithm registry interface
  registerAlgorithm('TEST-PQ-MOCK', {
    status: 'active',
    pqReady: true,
    fipsStandard: 'FIPS-204-TEST',
    generateKeypair: () => generateAgentKeypair('Ed25519'),
    sign: (priv, buf) => signBytes('Ed25519', priv, buf),
    verify: (pub, sigBuf, buf) => verifyBytes('Ed25519', pub, sigBuf.toString('base64url'), buf),
  });
  const pqKp = generateAgentKeypair('TEST-PQ-MOCK');
  const pqSig = signBytes('TEST-PQ-MOCK', pqKp.privateKeyPem, 'pq-msg');
  assert.equal(verifyBytes('TEST-PQ-MOCK', pqKp.publicKeyPem, pqSig, 'pq-msg'), true);

  // Root signer persistence encrypted at rest via crypto-box.js & private key never exposed
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-root-signer-'));
  try {
    const file = path.join(dir, 'root.sqlite');
    const encKey = crypto.randomBytes(32).toString('hex');
    const db1 = openDb(file);
    const root1 = getSystemRootSigner(db1, { encryptionKey: encKey });
    assert.equal(root1.alg, 'Ed25519');
    assert.equal(JSON.stringify(root1).includes('PRIVATE KEY'), false);
    assert.equal(Object.prototype.hasOwnProperty.call(root1, 'privateKeyPem'), false);

    // Raw DB row must contain encrypted ciphertext (v1....), NEVER plaintext PEM
    const rawRow = db1.prepare('SELECT value FROM app_settings WHERE key = ?').get(ROOT_SIGNER_SETTING_KEY);
    assert.ok(rawRow && rawRow.value.includes('v1.'));
    assert.equal(rawRow.value.includes('BEGIN PRIVATE KEY'), false);
    db1.close();

    // Reopen DB: root signer loads the exact same keyId & publicKeyPem
    const db2 = openDb(file);
    const root2 = getSystemRootSigner(db2, { encryptionKey: encKey });
    assert.equal(root2.keyId, root1.keyId);
    assert.equal(root2.publicKeyPem, root1.publicKeyPem);
    const testSig = root1.sign('reopened-check');
    assert.equal(root2.verify(testSig, 'reopened-check'), true);
    db2.close();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('1-byte tamper breaks verifyChain AND standalone offline verify-evidence-chain.cjs CLI (mixed Ed25519 + ECDSA-P256)', () => {
  const db = openDb(':memory:');
  const rootSigner = getSystemRootSigner(db);
  const ledger = createEvidenceLedger(db, rootSigner);

  // Create an ECDSA-P256 custom record signer to test mixed-algorithm chain integrity
  const ecdsaKp = generateAgentKeypair('ECDSA-P256');
  const ecdsaSigner = {
    alg: 'ECDSA-P256',
    keyId: ecdsaKp.keyId,
    publicKeyPem: ecdsaKp.publicKeyPem,
    issuer: 'ecdsa-interop-agent',
    sign: (buf) => signBytes('ECDSA-P256', ecdsaKp.privateKeyPem, buf),
  };

  const callerIntent = { postId: 101, text: 'Launch announcement' };
  const callerOutcome = { externalId: 'at://did:plc:abc/post/1' };

  ledger.appendRecord({
    chainScope: 'ws:1',
    traceId: 'trc_1',
    agentId: 'agt_1',
    actionType: 'post.draft.intent',
    intent: callerIntent,
    authorizationProofHash: sha256Hex('p1'),
    decision: 'ALLOW',
    outcome: callerOutcome,
  });

  // Mutating caller objects after append must NOT corrupt ledger
  callerIntent.text = 'MUTATED_AFTER_APPEND';
  callerOutcome.externalId = 'MUTATED_OUTCOME';

  ledger.appendRecord({
    chainScope: 'ws:1',
    traceId: 'trc_2',
    agentId: 'agt_ecdsa',
    actionType: 'post.publish.intent',
    intent: { postId: 102, channel: 'Bluesky:@brand' },
    authorizationProofHash: sha256Hex('p2'),
    decision: 'ALLOW',
    signer: ecdsaSigner,
  });

  ledger.appendRecord({
    chainScope: 'ws:1',
    traceId: 'trc_3',
    agentId: 'agt_1',
    actionType: 'post.publish.outcome',
    intent: { postId: 102 },
    authorizationProofHash: sha256Hex('p3'),
    decision: 'SUCCEEDED',
    outcome: { posted: true },
  });

  assert.equal(ledger.verifyChain('ws:1').valid, true);

  // Export compliance bundle & verify offline via CLI
  const bundle = ledger.exportComplianceBundle('ws:1');
  assert.equal(bundle.record_count, 3);
  assert.ok(bundle.public_keys[rootSigner.keyId]);
  assert.ok(bundle.public_keys[ecdsaKp.keyId]);

  const okCli = runVerifyCli(bundle);
  assert.equal(okCli.status, 0, `Expected CLI exit 0, got ${okCli.status}: ${okCli.stderr}`);
  assert.equal(okCli.json.valid, true);
  assert.equal(okCli.json.verified_count, 3);
  assert.deepEqual(okCli.json.algorithms.sort(), ['ECDSA-P256', 'Ed25519']);

  // Tamper A: 1-byte payload modification at chain_seq 2
  const tamperIntent = structuredClone(bundle);
  tamperIntent.records[1].intent.postId = 103;
  const cliTamperA = runVerifyCli(tamperIntent);
  assert.equal(cliTamperA.status, 1);
  assert.equal(cliTamperA.json.valid, false);
  assert.equal(cliTamperA.json.chain_seq, 2);
  assert.equal(cliTamperA.json.reason, 'record_hash_mismatch');

  // Tamper B: 1-byte signature corruption at chain_seq 3
  const tamperSig = structuredClone(bundle);
  const origSig = tamperSig.records[2].signature;
  tamperSig.records[2].signature = (origSig[0] === 'A' ? 'B' : 'A') + origSig.slice(1);
  const cliTamperB = runVerifyCli(tamperSig);
  assert.equal(cliTamperB.status, 1);
  assert.equal(cliTamperB.json.valid, false);
  assert.equal(cliTamperB.json.chain_seq, 3);
  assert.equal(cliTamperB.json.reason, 'invalid_signature');

  // Tamper C: Missing sequence entry (drop chain_seq 2 -> gap 1 to 3)
  const tamperGap = structuredClone(bundle);
  tamperGap.records.splice(1, 1);
  tamperGap.record_count = tamperGap.records.length;
  const cliTamperC = runVerifyCli(tamperGap);
  assert.equal(cliTamperC.status, 1);
  assert.equal(cliTamperC.json.valid, false);
  assert.equal(cliTamperC.json.chain_seq, 3);
  assert.equal(cliTamperC.json.reason, 'sequence_gap_or_mismatch');

  // Tamper D: Simulate privileged offline DB file tampering (drop trigger, flip 1 byte in DB)
  db.exec('DROP TRIGGER trg_evidence_ledger_no_update');
  db.prepare(
    `UPDATE evidence_ledger
     SET intent_json = replace(intent_json, '102', '109')
     WHERE chain_scope = 'ws:1' AND chain_seq = 2`
  ).run();
  const dbTamperCheck = ledger.verifyChain('ws:1');
  assert.equal(dbTamperCheck.valid, false);
  assert.equal(dbTamperCheck.failedAtSeq, 2);
  assert.equal(dbTamperCheck.reason, 'record_hash_mismatch');

  db.close();
});

test('Identity lifecycle: TTL caps, voice_agent caps, zero-downtime rotation across algorithms, and revocation propagation', () => {
  const db = openDb(':memory:');
  seedWorkspaceFixture(db);
  let nowMs = Date.parse('2026-12-17T10:00:00.000Z');
  const now = () => new Date(nowMs);

  const signer = getSystemRootSigner(db);
  const ledger = createEvidenceLedger(db, signer, { now });
  const engine = createAgentTrustEngine(db, { ledger, signer, now });

  // TTL enforcement: >90d rejected for long-lived, >15m rejected for ephemeral subagent
  assert.throws(() => engine.issueAgentIdentity({
    workspaceId: 1, ownerUserId: 1, name: 'TooLong', agentType: 'mcp_client',
    scopes: ['post.draft'], ttlDays: 91,
  }), /90 days/);
  assert.throws(() => engine.issueAgentIdentity({
    workspaceId: 1, ownerUserId: 1, name: 'SubTooLong', agentType: 'subagent',
    scopes: ['post.draft'], ttlMinutes: 20,
  }), /15 minutes/);

  // Voice agent cannot be issued publish/spend scopes
  assert.throws(() => engine.issueAgentIdentity({
    workspaceId: 1, ownerUserId: 1, name: 'VoiceBot', agentType: 'voice_agent',
    scopes: ['post.draft', 'post.publish'], ttlDays: 7,
  }), /forbidden for voice_agent/);

  // Editor cannot mint an agent with post.publish / post.ready / post.approve / ads.spend
  for (const forbidden of ['post.publish', 'post.ready', 'post.approve', 'ads.spend']) {
    assert.throws(() => engine.issueAgentIdentity({
      workspaceId: 1, ownerUserId: 3, name: 'EscAgent', agentType: 'cli',
      scopes: [forbidden], ttlDays: 7,
    }), /exceeds workspace role ceiling/);
  }

  // Issue Ed25519 agent and rotate to ECDSA-P256 with 1-hour grace window
  const issued = engine.issueAgentIdentity({
    workspaceId: 1, ownerUserId: 1, name: 'RotateBot', agentType: 'mcp_client',
    scopes: ['post.draft', 'post.review'], channelConstraints: ['Bluesky:@brand'], ttlDays: 30, alg: 'Ed25519',
  });
  assert.ok(issued.privateKeyPem.includes('BEGIN PRIVATE KEY'));
  assert.equal(engine.getAgentIdentity(1, issued.agent.id).private_key_enc, undefined);

  const rotated = engine.rotateAgentIdentity(1, issued.agent.id, {
    alg: 'ECDSA-P256', ttlDays: 30, graceWindowSeconds: 3600,
  });
  assert.equal(rotated.agent.alg, 'ECDSA-P256');
  assert.equal(rotated.retiredKeyId, issued.agent.key_id);

  // Both retiring Ed25519 key and new ECDSA-P256 key work during the grace window
  const oldProof = createIdentityProof({
    alg: 'Ed25519', privateKeyPem: issued.privateKeyPem, workspaceId: 1,
    agentId: issued.agent.id, actionType: 'post.draft', intent: { step: 1 },
    timestamp: now().toISOString(),
  });
  const resOld = engine.verifyAndGateAction({
    workspaceId: 1, agentId: issued.agent.id, actionType: 'post.draft',
    requiredScope: 'post.draft', channelKey: 'Bluesky:@brand',
    intent: { step: 1 }, identityProof: oldProof,
  });
  assert.equal(resOld.authorized, true);

  const newProof = createIdentityProof({
    alg: 'ECDSA-P256', privateKeyPem: rotated.privateKeyPem, workspaceId: 1,
    agentId: issued.agent.id, actionType: 'post.draft', intent: { step: 2 },
    timestamp: now().toISOString(),
  });
  const resNew = engine.verifyAndGateAction({
    workspaceId: 1, agentId: issued.agent.id, actionType: 'post.draft',
    requiredScope: 'post.draft', channelKey: 'Bluesky:@brand',
    intent: { step: 2 }, identityProof: newProof,
  });
  assert.equal(resNew.authorized, true);

  // After grace window expires, old key fails closed while new key continues working
  nowMs += 3601 * 1000;
  const expiredOldProof = createIdentityProof({
    alg: 'Ed25519', privateKeyPem: issued.privateKeyPem, workspaceId: 1,
    agentId: issued.agent.id, actionType: 'post.draft', intent: { step: 3 },
    timestamp: now().toISOString(),
  });
  const resOldAfter = engine.verifyAndGateAction({
    workspaceId: 1, agentId: issued.agent.id, actionType: 'post.draft',
    requiredScope: 'post.draft', channelKey: 'Bluesky:@brand',
    intent: { step: 3 }, identityProof: expiredOldProof,
  });
  assert.equal(resOldAfter.authorized, false);
  assert.equal(resOldAfter.reason, 'invalid_identity_signature');

  assert.equal(ledger.verifyChain('ws:1').valid, true);
  db.close();
});

test('Multi-hop delegation verification: 100% fail-closed across forged sig, scope/channel escalation, expiry, RBAC demotion, and revoked ancestors', () => {
  const db = openDb(':memory:');
  seedWorkspaceFixture(db);
  let nowMs = Date.parse('2026-12-17T12:00:00.000Z');
  const now = () => new Date(nowMs);

  const signer = getSystemRootSigner(db);
  const ledger = createEvidenceLedger(db, signer, { now });
  const engine = createAgentTrustEngine(db, { ledger, signer, now });

  // Issue 3-agent hierarchy: Orchestrator -> Planner -> Publisher
  const orch = engine.issueAgentIdentity({
    workspaceId: 1, ownerUserId: 1, name: 'Orchestrator', agentType: 'orchestrator',
    scopes: ['post.draft', 'post.review', 'post.publish'],
    channelConstraints: ['Bluesky:@brand', 'Mastodon:@brand'],
    ttlDays: 30,
  });
  const planner = engine.issueAgentIdentity({
    workspaceId: 1, ownerUserId: 1, name: 'Planner', agentType: 'subagent',
    scopes: ['post.draft', 'post.publish'],
    channelConstraints: ['Bluesky:@brand', 'Mastodon:@brand'],
    ttlMinutes: 15,
  });
  const pubSub = engine.issueAgentIdentity({
    workspaceId: 1, ownerUserId: 1, name: 'BlueskyPub', agentType: 'subagent',
    scopes: ['post.publish'],
    channelConstraints: ['Bluesky:@brand'],
    ttlMinutes: 15,
    alg: 'ECDSA-P256',
  });

  // Hop 0: Admin (user 2) -> Orchestrator
  const hop0 = engine.createDelegationLink({
    workspaceId: 1,
    delegatorId: 'user:2',
    delegateeId: orch.agent.id,
    rootUserId: 2,
    scopes: ['post.draft', 'post.publish'],
    channelConstraints: ['Bluesky:@brand', 'Mastodon:@brand'],
    expiresAt: new Date(nowMs + 12 * 60 * 1000).toISOString(),
  });

  // Hop 1: Orchestrator -> Planner (attenuated expiry)
  const hop1 = engine.createDelegationLink({
    workspaceId: 1,
    delegatorId: orch.agent.id,
    delegateeId: planner.agent.id,
    rootUserId: 2,
    delegatorPrivateKeyPem: orch.privateKeyPem,
    scopes: ['post.draft', 'post.publish'],
    channelConstraints: ['Bluesky:@brand'],
    parentLinkHash: hop0.link_hash,
    expiresAt: new Date(nowMs + 10 * 60 * 1000).toISOString(),
  });

  // Hop 2: Planner -> BlueskyPub (attenuated scope & expiry)
  const hop2 = engine.createDelegationLink({
    workspaceId: 1,
    delegatorId: planner.agent.id,
    delegateeId: pubSub.agent.id,
    rootUserId: 2,
    delegatorPrivateKeyPem: planner.privateKeyPem,
    scopes: ['post.publish'],
    channelConstraints: ['Bluesky:@brand'],
    parentLinkHash: hop1.link_hash,
    expiresAt: new Date(nowMs + 8 * 60 * 1000).toISOString(),
  });

  const validChain = [hop0, hop1, hop2];
  const verifyOk = engine.verifyDelegationChain(1, validChain);
  assert.equal(verifyOk.valid, true);
  assert.equal(verifyOk.chainLength, 3);
  assert.equal(verifyOk.leafAgentId, pubSub.agent.id);
  assert.deepEqual(verifyOk.effectiveScopes, ['post.publish']);

  // Valid 3-hop gate execution succeeds on allowed channel
  const okProof = createIdentityProof({
    alg: 'ECDSA-P256', privateKeyPem: pubSub.privateKeyPem, workspaceId: 1,
    agentId: pubSub.agent.id, actionType: 'post.publish', intent: { postId: 7 },
    timestamp: now().toISOString(),
  });
  const okGate = engine.verifyAndGateAction({
    workspaceId: 1, agentId: pubSub.agent.id, actionType: 'post.publish',
    requiredScope: 'post.publish', channelKey: 'Bluesky:@brand',
    intent: { postId: 7 }, identityProof: okProof, delegationChain: validChain,
  });
  assert.equal(okGate.authorized, true);
  assert.equal(okGate.checks.delegation_chain_valid, true);
  assert.equal(okGate.checks.evidence_committed, true);

  // Attack 1: Editor delegating post.publish / post.ready / post.approve / ads.spend -> REJECTED
  for (const s of ['post.publish', 'post.ready', 'post.approve', 'ads.spend']) {
    assert.throws(() => engine.createDelegationLink({
      workspaceId: 1, delegatorId: 'user:3', delegateeId: orch.agent.id, rootUserId: 3,
      scopes: [s], expiresAt: new Date(nowMs + 5 * 60 * 1000).toISOString(),
    }), /rbac_ceiling_exceeded/);
  }

  // Attack 2: Monotonic attenuation rejection on creation (scope, channel, expiry escalation)
  assert.throws(() => engine.createDelegationLink({
    workspaceId: 1, delegatorId: planner.agent.id, delegateeId: pubSub.agent.id, rootUserId: 2,
    delegatorPrivateKeyPem: planner.privateKeyPem,
    scopes: ['post.publish', 'post.approve'],
    channelConstraints: ['Bluesky:@brand'],
    parentLinkHash: hop1.link_hash,
    expiresAt: new Date(nowMs + 8 * 60 * 1000).toISOString(),
  }), /scope_escalation/);

  assert.throws(() => engine.createDelegationLink({
    workspaceId: 1, delegatorId: planner.agent.id, delegateeId: pubSub.agent.id, rootUserId: 2,
    delegatorPrivateKeyPem: planner.privateKeyPem,
    scopes: ['post.publish'],
    channelConstraints: ['Mastodon:@brand'], // parent narrowed to Bluesky:@brand only!
    parentLinkHash: hop1.link_hash,
    expiresAt: new Date(nowMs + 8 * 60 * 1000).toISOString(),
  }), /channel_escalation/);

  assert.throws(() => engine.createDelegationLink({
    workspaceId: 1, delegatorId: planner.agent.id, delegateeId: pubSub.agent.id, rootUserId: 2,
    delegatorPrivateKeyPem: planner.privateKeyPem,
    scopes: ['post.publish'],
    channelConstraints: ['Bluesky:@brand'],
    parentLinkHash: hop1.link_hash,
    expiresAt: new Date(nowMs + 11 * 60 * 1000).toISOString(), // exceeds hop1 10m!
  }), /expiry_escalation/);

  // Attack 3: Forged signature on hop1 fails closed
  const forgedChain = structuredClone(validChain);
  forgedChain[1].signature = (forgedChain[1].signature[0] === 'A' ? 'B' : 'A') + forgedChain[1].signature.slice(1);
  const forgedRes = engine.verifyDelegationChain(1, forgedChain);
  assert.equal(forgedRes.valid, false);
  assert.equal(forgedRes.failurePoint, 1);
  assert.equal(forgedRes.reason, 'invalid_signature');

  // Attack 4: Forged scope escalation inside chain object fails closed
  const escChain = structuredClone(validChain);
  escChain[2].scopes = ['post.publish', 'post.approve'];
  delete escChain[2].link_hash;
  const escRes = engine.verifyDelegationChain(1, escChain);
  assert.equal(escRes.valid, false);
  assert.equal(escRes.failurePoint, 2);
  assert.equal(escRes.reason, 'scope_escalation');

  // Attack 5: Truncated subchain hiding root fails closed
  const truncRes = engine.verifyDelegationChain(1, [hop1, hop2]);
  assert.equal(truncRes.valid, false);
  assert.equal(truncRes.reason, 'truncated_delegation_chain');

  // Attack 6: Cross-tenant presentation fails closed
  const crossTenantRes = engine.verifyDelegationChain(2, validChain);
  assert.equal(crossTenantRes.valid, false);
  assert.equal(crossTenantRes.reason, 'cross_tenant_delegation');

  // Attack 7: Live RBAC demotion (Admin user 2 demoted to editor) immediately invalidates existing publish chain!
  db.prepare("UPDATE workspace_members SET role = 'editor' WHERE workspace_id = 1 AND user_id = 2").run();
  const demotedRes = engine.verifyDelegationChain(1, validChain);
  assert.equal(demotedRes.valid, false);
  assert.equal(demotedRes.reason, 'rbac_ceiling_exceeded');
  const demotedProof = createIdentityProof({
    alg: 'ECDSA-P256', privateKeyPem: pubSub.privateKeyPem, workspaceId: 1,
    agentId: pubSub.agent.id, actionType: 'post.publish', intent: { postId: 8 },
    timestamp: now().toISOString(),
  });
  const demotedGate = engine.verifyAndGateAction({
    workspaceId: 1, agentId: pubSub.agent.id, actionType: 'post.publish',
    requiredScope: 'post.publish', channelKey: 'Bluesky:@brand',
    intent: { postId: 8 }, identityProof: demotedProof, delegationChain: validChain,
  });
  assert.equal(demotedGate.authorized, false);
  assert.equal(demotedGate.reason, 'rbac_ceiling_exceeded');
  assert.equal(demotedGate.evidenceRecord.decision, 'DENY');

  // Restore Admin role to test expiry & revocation propagation cleanly
  db.prepare("UPDATE workspace_members SET role = 'admin' WHERE workspace_id = 1 AND user_id = 2").run();
  assert.equal(engine.verifyDelegationChain(1, validChain).valid, true);

  // Attack 8: Expired delegation link fails closed
  nowMs += 9 * 60 * 1000; // past hop2's 8m expiry
  const expiredRes = engine.verifyDelegationChain(1, validChain);
  assert.equal(expiredRes.valid, false);
  assert.equal(expiredRes.failurePoint, 2);
  assert.equal(expiredRes.reason, 'expired_delegation');

  // Rewind clock to active window, then revoke Orchestrator (hop 0 delegatee / hop 1 delegator) -> propagates to ALL 3 links!
  nowMs -= 8 * 60 * 1000;
  const rev = engine.revokeAgentIdentity(1, orch.agent.id, 'suspected_key_compromise');
  assert.equal(rev.ok, true);
  assert.equal(rev.revokedDelegationsCount, 3);
  const revCheck = engine.verifyDelegationChain(1, validChain);
  assert.equal(revCheck.valid, false);
  assert.match(revCheck.reason, /revoked/);

  const revProof = createIdentityProof({
    alg: 'ECDSA-P256', privateKeyPem: pubSub.privateKeyPem, workspaceId: 1,
    agentId: pubSub.agent.id, actionType: 'post.publish', intent: { postId: 9 },
    timestamp: now().toISOString(),
  });
  const revGate = engine.verifyAndGateAction({
    workspaceId: 1, agentId: pubSub.agent.id, actionType: 'post.publish',
    requiredScope: 'post.publish', channelKey: 'Bluesky:@brand',
    intent: { postId: 9 }, identityProof: revProof, delegationChain: validChain,
  });
  assert.equal(revGate.authorized, false);
  assert.equal(revGate.checks.delegation_chain_valid, false);

  assert.equal(ledger.verifyChain('ws:1').valid, true);
  db.close();
});

test('Penalty trust score math, autonomous publish threshold (>=0.90), write threshold (>=0.50), fail-closed ledger, and multi-tenant isolation', () => {
  const db = openDb(':memory:');
  seedWorkspaceFixture(db);
  let nowMs = Date.parse('2026-12-17T08:00:00.000Z');
  const now = () => new Date(nowMs);

  const signer = getSystemRootSigner(db);
  const ledger = createEvidenceLedger(db, signer, { now });
  const engine = createAgentTrustEngine(db, { ledger, signer, now });

  // Tenant 1 Agent A & Tenant 2 Agent B
  const agentA = engine.issueAgentIdentity({
    workspaceId: 1, ownerUserId: 1, name: 'Tenant1Bot', agentType: 'mcp_client',
    scopes: ['post.read', 'post.draft', 'post.publish'], ttlDays: 90,
  });
  const agentB = engine.issueAgentIdentity({
    workspaceId: 2, ownerUserId: 5, name: 'Tenant2Bot', agentType: 'mcp_client',
    scopes: ['post.read', 'post.draft', 'post.publish'], ttlDays: 90,
  });

  // Both start at 1.0 (HIGH)
  assert.equal(engine.computeTrustScore(1, agentA.agent.id).score, 1.0);
  assert.equal(engine.computeTrustScore(1, agentA.agent.id).level, 'HIGH');
  assert.equal(engine.computeTrustScore(2, agentB.agent.id).score, 1.0);

  // Cross-tenant lookup returns NONE (0.0) and gate fails closed
  assert.equal(engine.computeTrustScore(2, agentA.agent.id).score, 0.0);
  assert.equal(engine.computeTrustScore(2, agentA.agent.id).level, 'NONE');
  const crossGate = engine.verifyAndGateAction({
    workspaceId: 2, agentId: agentA.agent.id, actionType: 'post.draft',
    requiredScope: 'post.draft', intent: { postId: 1 },
    identityProof: createIdentityProof({
      privateKeyPem: agentA.privateKeyPem, workspaceId: 2, agentId: agentA.agent.id,
      actionType: 'post.draft', intent: { postId: 1 }, timestamp: now().toISOString(),
    }),
  });
  assert.equal(crossGate.authorized, false);
  assert.equal(crossGate.reason, 'unknown_agent');

  // 2 achieved + 2 failed outcomes => 50% failure rate => -0.20 => 0.80 (MODERATE)
  engine.recordTrustEvent(1, agentA.agent.id, 'outcome_achieved', { postId: 1 }, 'trc_o1');
  engine.recordTrustEvent(1, agentA.agent.id, 'outcome_achieved', { postId: 2 }, 'trc_o2');
  engine.recordTrustEvent(1, agentA.agent.id, 'outcome_failed', { postId: 3 }, 'trc_o3');
  engine.recordTrustEvent(1, agentA.agent.id, 'hitl_rejected', { postId: 4 }, 'trc_o4');

  const tMod = engine.computeTrustScore(1, agentA.agent.id);
  assert.equal(tMod.score, 0.8);
  assert.equal(tMod.level, 'MODERATE');

  // At 0.80 (MODERATE): post.draft ALLOWED (>=0.50), autonomous post.publish DENIED (<0.90)!
  const draftOk = engine.verifyAndGateAction({
    workspaceId: 1, agentId: agentA.agent.id, actionType: 'post.draft',
    requiredScope: 'post.draft', intent: { text: 'Draft' },
    identityProof: createIdentityProof({
      privateKeyPem: agentA.privateKeyPem, workspaceId: 1, agentId: agentA.agent.id,
      actionType: 'post.draft', intent: { text: 'Draft' }, timestamp: now().toISOString(),
    }),
  });
  assert.equal(draftOk.authorized, true);

  // Replayed nonce fails closed!
  const replayProof = createIdentityProof({
    privateKeyPem: agentA.privateKeyPem, workspaceId: 1, agentId: agentA.agent.id,
    actionType: 'post.draft', intent: { text: 'ReplayTest' }, nonce: 'fixed-nonce-1',
    timestamp: now().toISOString(),
  });
  assert.equal(engine.verifyAndGateAction({
    workspaceId: 1, agentId: agentA.agent.id, actionType: 'post.draft',
    requiredScope: 'post.draft', intent: { text: 'ReplayTest' }, identityProof: replayProof,
  }).authorized, true);
  const replayRes = engine.verifyAndGateAction({
    workspaceId: 1, agentId: agentA.agent.id, actionType: 'post.draft',
    requiredScope: 'post.draft', intent: { text: 'ReplayTest' }, identityProof: replayProof,
  });
  assert.equal(replayRes.authorized, false);
  assert.equal(replayRes.reason, 'replayed_identity_nonce');

  const pubDenied = engine.verifyAndGateAction({
    workspaceId: 1, agentId: agentA.agent.id, actionType: 'post.publish',
    requiredScope: 'post.publish', intent: { postId: 99 },
    identityProof: createIdentityProof({
      privateKeyPem: agentA.privateKeyPem, workspaceId: 1, agentId: agentA.agent.id,
      actionType: 'post.publish', intent: { postId: 99 }, timestamp: now().toISOString(),
    }),
  });
  assert.equal(pubDenied.authorized, false);
  assert.equal(pubDenied.reason, 'trust_below_autonomous_threshold');
  assert.equal(pubDenied.evidenceRecord.decision, 'DENY');

  // Advance clock 31 days inactive -> additional -0.10 decay => 0.70 (MODERATE)
  nowMs += 31 * 86400 * 1000;
  const tStale = engine.computeTrustScore(1, agentA.agent.id);
  assert.equal(tStale.score, 0.7);
  assert.equal(tStale.breakdown.stalenessPenalty, 0.1);

  // Chain tamper penalty (-0.50) -> drops to 0.20 (LOW) -> ALL writes DENIED (<0.50)!
  engine.recordTrustEvent(1, agentA.agent.id, 'chain_tamper', { seq: 1 }, 'trc_tamper');
  const tLow = engine.computeTrustScore(1, agentA.agent.id);
  assert.equal(tLow.score, 0.2);
  assert.equal(tLow.level, 'LOW');

  const writeDenied = engine.verifyAndGateAction({
    workspaceId: 1, agentId: agentA.agent.id, actionType: 'post.draft',
    requiredScope: 'post.draft', intent: { text: 'Blocked write' },
    identityProof: createIdentityProof({
      privateKeyPem: agentA.privateKeyPem, workspaceId: 1, agentId: agentA.agent.id,
      actionType: 'post.draft', intent: { text: 'Blocked write' }, timestamp: now().toISOString(),
    }),
  });
  assert.equal(writeDenied.authorized, false);
  assert.equal(writeDenied.reason, 'trust_below_threshold');

  // Tenant 2 Agent B stays completely isolated at 1.0 (HIGH) once refreshed, zero cross-tenant leakage
  const tB = engine.computeTrustScore(2, agentB.agent.id);
  assert.equal(tB.breakdown.outcomeFailurePenalty, 0);
  assert.equal(tB.breakdown.chainTamperPenalty, 0);
  assert.equal(tB.breakdown.securityViolationPenalty, 0);

  // Server-managed API-key bridge: allows non-elevated write, blocks elevated publish without client sig
  const bridged = engine.issueAgentIdentity({
    workspaceId: 2, ownerUserId: 5, name: 'BridgedKey', agentType: 'api_key',
    scopes: ['post.draft', 'post.publish'], ttlDays: 30, serverManaged: true,
  });
  assert.equal(bridged.privateKeyPem, null);
  assert.equal(bridged.agent.has_server_managed_key, true);

  const bridgeDraft = engine.verifyAndGateAction({
    workspaceId: 2, agentId: bridged.agent.id, actionType: 'post.draft',
    requiredScope: 'post.draft', intent: { text: 'API draft' },
    identityProof: { mode: 'server_bridge' },
  });
  assert.equal(bridgeDraft.authorized, true);

  const bridgePub = engine.verifyAndGateAction({
    workspaceId: 2, agentId: bridged.agent.id, actionType: 'post.publish',
    requiredScope: 'post.publish', intent: { postId: 5 },
    identityProof: { mode: 'server_bridge' },
  });
  assert.equal(bridgePub.authorized, false);
  assert.equal(bridgePub.reason, 'elevated_scope_requires_client_signature');

  // Fail-closed when evidence_ledger commit fails
  const brokenLedger = {
    appendRecord() { throw new Error('disk_full_simulated'); },
    verifyChain: () => ({ valid: true }),
  };
  const failClosedEngine = createAgentTrustEngine(db, { ledger: brokenLedger, signer, now });
  const failClosedRes = failClosedEngine.verifyAndGateAction({
    workspaceId: 2, agentId: bridged.agent.id, actionType: 'post.draft',
    requiredScope: 'post.draft', intent: { text: 'Must fail closed' },
    identityProof: { mode: 'server_bridge' },
  });
  assert.equal(failClosedRes.authorized, false);
  assert.equal(failClosedRes.reason, 'evidence_ledger_write_failed');
  assert.equal(failClosedRes.checks.evidence_committed, false);

  // Record outcome & trace span helpers
  const outRes = engine.recordActionOutcome({
    workspaceId: 2,
    agentId: bridged.agent.id,
    actionType: 'post.draft',
    intentRecordHash: bridgeDraft.evidenceRecord.record_hash,
    outcome: { post_id: 55 },
    achieved: true,
    traceId: bridgeDraft.traceId,
  });
  assert.equal(outRes.evidenceRecord.decision, 'SUCCEEDED');

  const span = engine.recordTraceSpan({
    traceId: bridgeDraft.traceId,
    workspaceId: 2,
    agentId: bridged.agent.id,
    step: 'create_post',
    model: 'ollama/llama3.2',
    inputTokens: 400,
    outputTokens: 120,
    latencyMs: 8,
    confidence: 0.94,
    toolsCalled: ['get_platform_schema', 'create_post'],
    status: 'ok',
  });
  assert.equal(span.workspace_id, 2);
  const listedSpans = engine.listTraceSpans(2, { traceId: bridgeDraft.traceId });
  assert.equal(listedSpans.total, 1);
  assert.equal(listedSpans.spans[0].span_id, span.span_id);
  assert.equal(engine.listTraceSpans(1, { traceId: bridgeDraft.traceId }).total, 0);

  assert.equal(ledger.verifyChain('ws:1').valid, true);
  assert.equal(ledger.verifyChain('ws:2').valid, true);
  db.close();
});

test('Performance gate: <50ms p99 fail-closed gate latency benchmark across 100 real Ed25519 + SQLite WAL calls', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-p2-bench-'));
  let db = null;
  try {
    db = openDb(path.join(dir, 'bench.sqlite'));
    seedWorkspaceFixture(db);
    const signer = getSystemRootSigner(db);
    const ledger = createEvidenceLedger(db, signer);
    const engine = createAgentTrustEngine(db, { ledger, signer });

    const { agent, privateKeyPem } = engine.issueAgentIdentity({
      workspaceId: 1, ownerUserId: 1, name: 'BenchBot', agentType: 'mcp_client',
      scopes: ['post.draft', 'post.publish'], channelConstraints: ['Bluesky:@bench'], ttlDays: 30,
    });

    const durationsMs = [];
    for (let i = 0; i < 100; i++) {
      const intent = { postId: i + 1, channel: 'Bluesky:@bench' };
      const proof = createIdentityProof({
        alg: 'Ed25519',
        privateKeyPem,
        workspaceId: 1,
        agentId: agent.id,
        actionType: 'post.publish',
        intent,
      });

      const t0 = process.hrtime.bigint();
      const gate = engine.verifyAndGateAction({
        workspaceId: 1,
        agentId: agent.id,
        actionType: 'post.publish',
        requiredScope: 'post.publish',
        channelKey: 'Bluesky:@bench',
        intent,
        identityProof: proof,
      });
      const elapsedMs = Number(process.hrtime.bigint() - t0) / 1e6;
      assert.equal(gate.authorized, true, `Call ${i} should be authorized`);
      durationsMs.push(elapsedMs);
    }

    durationsMs.sort((a, b) => a - b);
    const p50 = durationsMs[49];
    const p95 = durationsMs[94];
    const p99 = durationsMs[98];
    const max = durationsMs[99];
    const p99BudgetMs = (process.platform === 'win32' && process.env.CI) ? 250 : 50;

    assert.ok(p99 < p99BudgetMs, `Expected p99 gate latency < ${p99BudgetMs}ms, got p99=${p99.toFixed(2)}ms (p50=${p50.toFixed(2)}ms, p95=${p95.toFixed(2)}ms, max=${max.toFixed(2)}ms)`);

    // Verify all 101 records (1 issuance + 100 intents) intact in chain
    const chain = ledger.verifyChain('ws:1');
    assert.equal(chain.valid, true);
    assert.equal(chain.totalCount, 101);
  } finally {
    if (db) { try { db.close(); } catch { /* ignore */ } }
    try { fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }); } catch { /* ignore */ }
  }
});
