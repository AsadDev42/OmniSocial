'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { openDb, MIGRATIONS } = require('../src/db');
const { createApp } = require('../src/app');
const { loadKey } = require('../src/crypto-box');
const { createJobStore } = require('../src/job-store');
const {
  runOnce,
  processWorkflowJobs,
  startScheduler,
  publishGuard,
  karachiToday,
  VERIFY_DELIVERY_PREFIX,
} = require('../src/scheduler');
const {
  getPublicKey,
  signSchnorr,
  verifySchnorr,
  decodeNsec,
  verifyNoteEvent,
  publishNostr,
  validateNostrRelayUrl,
} = require('../src/channels/adapters/nostr');
const { historicalDb } = require('./historical-db-fixture');

process.env.OMNI_QUIET_LOG = '1';

const TEST_NSEC = 'nsec1vl029mgpspedva04g90vltkh6fvh240zqtv9k0t9af8935ke9laqsnlfe5';
const TEST_NPUB = 'npub10elfcs4fr0l0r8af98jlmgdh9c8tcxjvz9qkw038js35mp4dma8qzvjptg';
const TEST_PRIV_HEX = '67dea2ed018072d675f5415ecfaed7d2597555e202d85b3d65ea4e58d2d92ffa';

function createMockWsFactory({ accepted = true, rejectMessage = 'blocked', receivedEvents = [] } = {}) {
  return (url) => {
    const listeners = { open: [], message: [], error: [], close: [] };
    const ws = {
      url,
      addEventListener(type, fn) {
        if (listeners[type]) listeners[type].push(fn);
      },
      send(raw) {
        const msg = JSON.parse(raw);
        if (msg[0] === 'EVENT') {
          receivedEvents.push({ url, event: msg[1] });
          setImmediate(() => {
            const reply = JSON.stringify(['OK', msg[1].id, accepted, accepted ? '' : rejectMessage]);
            for (const fn of listeners.message) fn({ data: reply });
          });
        }
      },
      close() {
        // closed cleanly
      },
    };
    setImmediate(() => {
      for (const fn of listeners.open) fn({});
    });
    return ws;
  };
}

async function bootServer(t, db, opts = {}) {
  const encryptionKey = opts.encryptionKey || crypto.randomBytes(32).toString('hex');
  const jwtSecret = 'phase1-test-jwt-secret-key-at-least-32-chars';
  const app = createApp(db, {
    jwtSecret,
    encryptionKey,
    ...opts,
  });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const req = async (method, relPath, body, token, extraHeaders = {}) => {
    const res = await fetch(base + relPath, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...extraHeaders,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const text = await res.text();
    let json = {};
    try { json = JSON.parse(text); } catch { /* non-json */ }
    return { status: res.status, json, text, headers: res.headers };
  };
  return { base, req, encryptionKey, jwtSecret };
}

test('Phase 1 Migration #32: upgrades cleanly from v31 with guarded pre-existing columns and creates all 10 tables', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omni-p1-mig-'));
  try {
    const file = path.join(dir, 'v31.sqlite');
    const old = historicalDb(file, 31);
    assert.equal(old.prepare('PRAGMA user_version').get().user_version, 31);
    old.prepare("INSERT INTO users (email, password_hash, name) VALUES ('p1mig@example.invalid', 'hash', 'Mig')").run();
    old.prepare("INSERT INTO posts (user_id, platform, text, status) VALUES (1, 'Nostr', 'Pre-v32 post', 'draft')").run();
    // Pre-add one column on each table to verify guarded ALTER TABLE idempotency
    old.exec('ALTER TABLE social_connections ADD COLUMN custom_name TEXT');
    old.exec('ALTER TABLE posts ADD COLUMN signature_id TEXT');
    old.close();

    const upgraded = openDb(file);
    assert.ok(upgraded.prepare('PRAGMA user_version').get().user_version >= 32);
    assert.equal(upgraded.prepare('PRAGMA user_version').get().user_version, MIGRATIONS.length);
    assert.ok(MIGRATIONS.length >= 32);

    const tables = new Set(
      upgraded.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all().map((r) => r.name)
    );
    for (const tbl of [
      'workflow_jobs',
      'workflow_dead_letters',
      'channel_rate_locks',
      'customers',
      'channel_sets',
      'signatures',
      'tags',
      'post_tags',
      'channel_time_slots',
      'post_inline_comments',
    ]) {
      assert.ok(tables.has(tbl), `Missing Phase 1 table: ${tbl}`);
    }

    const connCols = new Set(upgraded.prepare('PRAGMA table_info(social_connections)').all().map((c) => c.name));
    for (const col of ['custom_name', 'disabled', 'customer_id', 'extra_settings', 'bot_profile_json']) {
      assert.ok(connCols.has(col), `Missing social_connections.${col}`);
    }

    const postCols = new Set(upgraded.prepare('PRAGMA table_info(posts)').all().map((c) => c.name));
    for (const col of ['signature_id', 'customer_id', 'release_id', 'automation_id', 'repeat_every_days', 'thread_delay_minutes']) {
      assert.ok(postCols.has(col), `Missing posts.${col}`);
    }

    const row = upgraded.prepare('SELECT text, repeat_every_days, thread_delay_minutes FROM posts WHERE id = 1').get();
    assert.equal(row.text, 'Pre-v32 post');
    assert.equal(row.repeat_every_days, null);
    assert.equal(row.thread_delay_minutes, 0);
    upgraded.close();
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('Phase 1 JobStore (ADR-001): idempotency, leasing, extendLease, expiry reclaim, retries, dead letters, verify_hold, and channel rate locks', (t) => {
  const db = openDb(':memory:');
  t.after(() => db.close());

  db.prepare("INSERT INTO users (email, password_hash, name) VALUES ('js@example.invalid', 'h', 'JS')").run();
  db.prepare("INSERT INTO workspaces (name, owner_id) VALUES ('WS1', 1)").run();

  const store = createJobStore(db);
  const t0 = '2026-12-17T10:00:00.000Z';
  const t1 = '2026-12-17T10:00:30.000Z';
  const t2 = '2026-12-17T10:02:00.000Z';

  // 1. Idempotency deduplication
  const first = store.enqueue({
    jobType: 'delayed_thread_item',
    workspaceId: 1,
    channelKey: 'Nostr:@alice',
    runAtUtc: t0,
    idempotencyKey: 'idem-thread-1',
    maxAttempts: 3,
    payload: { step: 1 },
  });
  assert.equal(first.created, true);
  assert.equal(first.deduplicated, false);

  const dup = store.enqueue({
    jobType: 'delayed_thread_item',
    workspaceId: 1,
    channelKey: 'Nostr:@alice',
    runAtUtc: t0,
    idempotencyKey: 'idem-thread-1',
    maxAttempts: 3,
    payload: { step: 999 },
  });
  assert.equal(dup.created, false);
  assert.equal(dup.deduplicated, true);
  assert.equal(dup.id, first.id);
  assert.deepEqual(dup.payload, { step: 1 });

  // 2. Claim, extend lease, wrong worker rejected, then lease expiry reclaim
  const claimedA = store.claimDue({ workerId: 'worker-a', limit: 5, leaseMs: 60000, nowIso: t0 });
  assert.equal(claimedA.length, 1);
  assert.equal(claimedA[0].attempt, 1);
  assert.equal(claimedA[0].lease_owner, 'worker-a');

  // Cannot double-claim while leased
  assert.equal(store.claimDue({ workerId: 'worker-b', limit: 5, leaseMs: 60000, nowIso: t1 }).length, 0);

  // Wrong worker cannot extend or complete
  assert.equal(store.extendLease(first.id, 'worker-b', 60000, t1).ok, false);
  assert.equal(store.complete(first.id, 'worker-b', { ok: true }, t1).ok, false);

  // Right worker extends lease
  const ext = store.extendLease(first.id, 'worker-a', 45000, t1);
  assert.equal(ext.ok, true);
  assert.equal(ext.job.lease_until, '2026-12-17T10:01:15.000Z');

  // Simulate crash past lease_until -> reclaimExpiredLeases returns job to pending
  const rec = store.reclaimExpiredLeases(t2);
  assert.equal(rec.reclaimed, 1);
  assert.equal(rec.deadLettered, 0);

  // Worker B claims reclaimed job (attempt 2), schedules retry, then exhausts attempt 3 -> dead letter
  const claimedB = store.claimDue({ workerId: 'worker-b', limit: 5, leaseMs: 60000, nowIso: t2 });
  assert.equal(claimedB.length, 1);
  assert.equal(claimedB[0].attempt, 2);

  const retryRes = store.scheduleRetry(first.id, 'worker-b', {
    nextRunAtUtc: '2026-12-17T10:03:00.000Z',
    error: 'Relay 503',
    nowIso: t2,
  });
  assert.equal(retryRes.ok, true);
  assert.equal(retryRes.deadLettered, false);
  assert.equal(retryRes.job.state, 'pending');

  // Not due before 10:03
  assert.equal(store.claimDue({ workerId: 'worker-b', nowIso: '2026-12-17T10:02:59.000Z' }).length, 0);

  // Attempt 3 fails -> automatically dead-lettered!
  const claimed3 = store.claimDue({ workerId: 'worker-c', nowIso: '2026-12-17T10:03:00.000Z' });
  assert.equal(claimed3.length, 1);
  assert.equal(claimed3[0].attempt, 3);
  const exhausted = store.scheduleRetry(first.id, 'worker-c', { error: 'Permanent failure', nowIso: '2026-12-17T10:03:01.000Z' });
  assert.equal(exhausted.ok, true);
  assert.equal(exhausted.deadLettered, true);
  assert.equal(exhausted.job.state, 'dead_letter');
  assert.equal(exhausted.deadLetter.original_job_id, first.id);

  // 3. Verification hold prevents duplicate claim
  const holdJob = store.enqueue({
    jobType: 'verify_delivery',
    workspaceId: 1,
    channelKey: 'Bluesky:@studio',
    runAtUtc: t0,
    payload: { post_id: 42 },
  });
  const claimedHold = store.claimDue({ workerId: 'worker-v', nowIso: t0 });
  assert.equal(claimedHold.length, 1);
  const held = store.holdForVerification(holdJob.id, 'worker-v', {
    reason: `${VERIFY_DELIVERY_PREFIX} timeout`,
    verifyAfterUtc: '2026-12-17T10:05:00.000Z',
    nowIso: t0,
  });
  assert.equal(held.ok, true);
  assert.equal(held.job.state, 'verify_hold');
  assert.equal(held.job.verify_hold, true);
  // Must NOT be claimed even past verifyAfterUtc
  assert.equal(store.claimDue({ workerId: 'worker-v2', nowIso: '2026-12-17T12:00:00.000Z' }).length, 0);
  // Explicit verification resolution completes cleanly
  const resolved = store.resolveVerification(holdJob.id, { state: 'completed', result: { verified: true }, nowIso: '2026-12-17T10:06:00.000Z' });
  assert.equal(resolved.ok, true);
  assert.equal(resolved.job.state, 'completed');

  // 4. Channel rate locks block claiming for that channel until lock expires
  const lock1 = store.acquireChannelLock('Mastodon:@brand', '2026-12-17T11:00:00.000Z', 'worker-1', '2026-12-17T10:50:00.000Z');
  assert.equal(lock1.acquired, true);
  const lockConflict = store.acquireChannelLock('Mastodon:@brand', '2026-12-17T11:05:00.000Z', 'worker-2', '2026-12-17T10:55:00.000Z');
  assert.equal(lockConflict.acquired, false);

  const lockedJob = store.enqueue({
    jobType: 'delayed_thread_item',
    workspaceId: 1,
    channelKey: 'Mastodon:@brand',
    runAtUtc: '2026-12-17T10:51:00.000Z',
    payload: { msg: 'paced' },
  });
  assert.equal(store.claimDue({ workerId: 'worker-2', nowIso: '2026-12-17T10:55:00.000Z' }).length, 0);
  // Once lock expires at 11:00, job becomes claimable and completes
  const afterUnlock = store.claimDue({ workerId: 'worker-2', nowIso: '2026-12-17T11:00:01.000Z' });
  assert.equal(afterUnlock.length, 1);
  assert.equal(afterUnlock[0].id, lockedJob.id);
  const done = store.complete(lockedJob.id, 'worker-2', { delivered: true }, '2026-12-17T11:00:02.000Z');
  assert.equal(done.ok, true);
  assert.equal(done.job.state, 'completed');

  // 5. Explicit moveToDeadLetter + listJobs + listDeadLetters
  const dlqTarget = store.enqueue({ jobType: 'custom_fail', workspaceId: 1, runAtUtc: t0, payload: { bad: true } });
  const movedDlq = store.moveToDeadLetter(dlqTarget.id, null, 'Poison payload', t0);
  assert.equal(movedDlq.ok, true);

  const listedJobs = store.listJobs({ workspaceId: 1 });
  assert.equal(listedJobs.total, 4);
  const listedDlq = store.listDeadLetters(1);
  assert.equal(listedDlq.total, 2);
});

test('Phase 1 Nostr Adapter (PZ-019): official BIP-340 Schnorr vectors, Bech32 nsec1, SSRF guard, 100k chars & NIP-10 threads', async () => {
  // Official BIP-340 test vectors #0..#3 (from bitcoin/bips/bip-0340/test-vectors.csv)
  const officialVectors = [
    {
      sk: '0000000000000000000000000000000000000000000000000000000000000003',
      pk: 'F9308A019258C31049344F85F89D5229B531C845836F99B08601F113BCE036F9',
      aux: '0000000000000000000000000000000000000000000000000000000000000000',
      msg: '0000000000000000000000000000000000000000000000000000000000000000',
      sig: 'E907831F80848D1069A5371B402410364BDF1C5F8307B0084C55F1CE2DCA821525F66A4A85EA8B71E482A74F382D2CE5EBEEE8FDB2172F477DF4900D310536C0',
    },
    {
      sk: 'B7E151628AED2A6ABF7158809CF4F3C762E7160F38B4DA56A784D9045190CFEF',
      pk: 'DFF1D77F2A671C5F36183726DB2341BE58FEAE1DA2DECED843240F7B502BA659',
      aux: '0000000000000000000000000000000000000000000000000000000000000001',
      msg: '243F6A8885A308D313198A2E03707344A4093822299F31D0082EFA98EC4E6C89',
      sig: '6896BD60EEAE296DB48A229FF71DFE071BDE413E6D43F917DC8DCF8C78DE33418906D11AC976ABCCB20B091292BFF4EA897EFCB639EA871CFA95F6DE339E4B0A',
    },
    {
      sk: 'C90FDAA22168C234C4C6628B80DC1CD129024E088A67CC74020BBEA63B14E5C9',
      pk: 'DD308AFEC5777E13121FA72B9CC1B7CC0139715309B086C960E18FD969774EB8',
      aux: 'C87AA53824B4D7AE2EB035A2B5BBBCCC080E76CDC6D1692C4B0B62D798E6D906',
      msg: '7E2D58D8B3BCDF1ABADEC7829054F90DDA9805AAB56C77333024B9D0A508B75C',
      sig: '5831AAEED7B44BB74E5EAB94BA9D4294C49BCF2A60728D8B4C200F50DD313C1BAB745879A5AD954A72C45A91C3A51D3C7ADEA98D82F8481E0E1E03674A6F3FB7',
    },
    {
      sk: '0B432B2677937381AEF05BB02A66ECD012773062CF3FA2549E44F58ED2401710',
      pk: '25D1DFF95105F5253C4022F628A996AD3A0D95FBF21D468A1B33F8C160D8F517',
      aux: 'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
      msg: 'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFF',
      sig: '7EB0509757E246F19449885651611CB965ECC1A187DD51B64FDA1EDC9637D5EC97582B9CB13DB3933705B32BA982AF5AF25FD78881EBB32771FC5922EFC66EA3',
    },
  ];
  for (let i = 0; i < officialVectors.length; i++) {
    const v = officialVectors[i];
    assert.equal(getPublicKey(v.sk).toString('hex').toUpperCase(), v.pk, `BIP-340 pubkey vector ${i}`);
    const sig = signSchnorr(v.msg, v.sk, v.aux).toString('hex').toUpperCase();
    assert.equal(sig, v.sig, `BIP-340 signature vector ${i}`);
    assert.equal(verifySchnorr(sig, v.msg, v.pk), true, `BIP-340 verify vector ${i}`);
    // Tampered signature must fail
    const badSig = (sig[0] === '0' ? '1' : '0') + sig.slice(1);
    assert.equal(verifySchnorr(badSig, v.msg, v.pk), false, `BIP-340 tampered sig vector ${i}`);
  }
  // Negative BIP-340 vector: pubkey x >= p
  assert.equal(
    verifySchnorr(
      officialVectors[0].sig,
      officialVectors[0].msg,
      'FFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEFFFFFC30'
    ),
    false
  );

  // Official NIP-19 Bech32 nsec1 -> npub1 decoding + tamper rejection
  const dec = decodeNsec(TEST_NSEC);
  assert.equal(dec.ok, true);
  assert.equal(dec.privKeyHex, TEST_PRIV_HEX);
  assert.equal(dec.npub, TEST_NPUB);
  assert.equal(decodeNsec(TEST_NSEC.slice(0, -1) + 'a').ok, false, 'Tampered Bech32 checksum must fail');

  // SSRF relay rejection
  for (const badRelay of [
    'ws://relay.damus.io',
    'https://relay.damus.io',
    'wss://127.0.0.1',
    'wss://localhost',
    'wss://169.254.169.254',
    'wss://relay.internal',
    'wss://user:pass@relay.damus.io',
    'wss://relay.damus.io:8080',
  ]) {
    assert.equal(validateNostrRelayUrl(badRelay).ok, false, `Relay ${badRelay} must be rejected`);
  }
  assert.equal(validateNostrRelayUrl('wss://relay.damus.io').ok, true);

  // Publish NIP-01 root note + 2-part thread with NIP-10 e/p tags using mock WebSocket
  const receivedEvents = [];
  const wsFactory = createMockWsFactory({ accepted: true, receivedEvents });
  const result = await publishNostr({
    post: {
      text: 'Root Nostr announcement #omnisocial',
      thread_items: ['Follow-up part 2', 'Follow-up part 3'],
      thread_delay_minutes: 0,
      platform_meta: { hashtags: ['omnisocial', 'nostr'], content_warning: 'none' },
    },
    cfg: {
      nsec: TEST_NSEC,
      relays: ['wss://relay.damus.io', 'wss://nos.lol'],
    },
    wsFactory,
    lookupImpl: async () => [{ address: '93.184.216.34', family: 4 }],
  });
  assert.equal(result.ok, true, result.detail);
  assert.equal(result.state, 'published');
  assert.equal(result.platform, 'nostr');
  assert.equal(result.receipt.relays_accepted.length, 2);
  assert.equal(result.receipt.thread_event_ids.length, 2);
  assert.ok(result.provider_post_url.startsWith('https://njump.me/note1'));

  // Every signed event must pass cryptographic NIP-01 + BIP-340 verification
  assert.equal(verifyNoteEvent(result.receipt.event), true);
  assert.equal(result.receipt.thread_events.length, 2);
  for (const ev of result.receipt.thread_events) {
    assert.equal(verifyNoteEvent(ev), true);
  }
  // Verify NIP-10 e/p tags on part 2 and part 3
  const part2Tags = result.receipt.thread_events[0].tags;
  const part3Tags = result.receipt.thread_events[1].tags;
  assert.ok(part2Tags.some((tg) => tg[0] === 'e' && tg[1] === result.receipt.event.id && tg[3] === 'root'));
  assert.ok(part2Tags.some((tg) => tg[0] === 'p' && tg[1] === dec.pubkeyHex));
  assert.ok(part3Tags.some((tg) => tg[0] === 'e' && tg[1] === result.receipt.event.id && tg[3] === 'root'));
  assert.ok(part3Tags.some((tg) => tg[0] === 'e' && tg[1] === result.receipt.thread_events[0].id && tg[3] === 'reply'));

  // DNS-rebinding SSRF guard blocks before any socket opens
  let socketOpened = false;
  const ssrfRes = await publishNostr({
    post: { text: 'Should not send' },
    cfg: { nsec: TEST_NSEC, relays: ['wss://relay.damus.io'] },
    wsFactory: () => { socketOpened = true; return {}; },
    lookupImpl: async () => [{ address: '10.0.0.5', family: 4 }],
  });
  assert.equal(ssrfRes.ok, false);
  assert.equal(ssrfRes.code, 'ssrf_blocked');
  assert.equal(socketOpened, false);

  // Length guard (>100,000 chars rejected; 100,000 accepted)
  const tooLong = await publishNostr({
    post: { text: 'a'.repeat(100001) },
    cfg: { nsec: TEST_NSEC, relays: ['wss://relay.damus.io'] },
    wsFactory,
  });
  assert.equal(tooLong.ok, false);
  assert.equal(tooLong.code, 'caption_too_long');
});

test('Delayed thread worker sends no standalone, unbound or retargeted item', async (t) => {
  const db = openDb(':memory:');
  t.after(() => db.close());
  const { req, encryptionKey, jwtSecret } = await bootServer(t, db);
  const tokenKey = loadKey(encryptionKey, jwtSecret);
  const reg = (await req('POST', '/api/auth/register', {
    email: 'delay-guard@example.invalid', password: 'StrongPassword123!', name: 'Thread guard',
  })).json;
  const wsId = (await req('GET', '/api/workspaces', undefined, reg.token)).json.workspaces[0].id;
  const platforms = [
    { platform: 'Bluesky', handle: '@fixture.bsky.social', config: { identifier: 'fixture.bsky.social', appPassword: 'abcd-efgh-ijkl-mnop' } },
    { platform: 'Nostr', handle: '@fixture_nostr', config: { nsec: TEST_NSEC, relays: 'wss://relay.damus.io' } },
  ];
  const rootIds = {};
  for (const item of platforms) {
    const conn = await req('POST', '/api/connections/direct', {
      workspace_id: wsId, platform: item.platform.toLowerCase(), handle: item.handle, config: item.config,
    }, reg.token);
    assert.equal(conn.status, 201, conn.text);
    rootIds[item.platform] = Number(db.prepare(
      "INSERT INTO posts(user_id,workspace_id,platform,account,text,status) VALUES(?,?,?,?,?,'posted')"
    ).run(reg.user.id, wsId, item.platform, item.handle, 'Synthetic root').lastInsertRowid);
  }

  const store = createJobStore(db);
  const nowIso = '2026-12-17T12:00:00.000Z';
  const add = (item, patch = {}) => store.enqueue({
    jobType: 'delayed_thread_item', workspaceId: wsId, userId: reg.user.id,
    channelKey: item.platform + ':' + item.handle, runAtUtc: nowIso,
    payload: {
      post_id: rootIds[item.platform], text: 'This is a reply, never a standalone post',
      root_provider_post_id: 'a'.repeat(64), platform: item.platform,
      account: item.handle, workspace_id: wsId, user_id: reg.user.id, ...patch,
    },
  }).id;
  const cases = [
    [add(platforms[0]), /does not support automatic delayed replies/i],
    [add(platforms[1], { root_provider_post_id: null }), /original Nostr post ID/i],
    [add(platforms[1], { root_provider_post_id: 'bad-id' }), /original Nostr post ID/i],
    [add(platforms[1], { account: '@old_account' }), /destination changed/i],
    [add(platforms[1], { workspace_id: null }), /destination changed/i],
  ];
  let outboundFetches = 0;
  let outboundWebSockets = 0;
  const result = await processWorkflowJobs(db, {}, new Date(nowIso), {
    tokenKey,
    fetchImpl: async () => {
      outboundFetches++;
      throw new Error('Synthetic transport: an unbound reply must not attempt dispatch');
    },
    wsFactory: () => {
      outboundWebSockets++;
      throw new Error('Synthetic transport: an unbound reply must not attempt dispatch');
    },
  });
  assert.equal(outboundFetches, 0, 'No standalone direct publishing attempt');
  assert.equal(outboundWebSockets, 0, 'No unbound Nostr attempt');
  assert.equal(result.processed.length, cases.length);
  const saved = new Map(store.listJobs({ workspaceId: wsId }).jobs.map(job => [job.id, job]));
  for (const [id, reason] of cases) {
    const job = saved.get(id);
    assert.equal(job.state, 'completed');
    assert.equal(job.result.state, 'copy_paste');
    assert.match(job.result.detail, /no reply was sent/i);
    assert.match(job.result.detail, reason);
    assert.equal(job.payload.text, 'This is a reply, never a standalone post');
  }
});

test('Phase 1 Scheduler: delayed thread items, recurring requeue to next open slot, verify_delivery hold, and OMNI_SCHEDULER_MODE=off', async (t) => {
  const db = openDb(':memory:');
  t.after(() => db.close());

  const sentEvents = [];
  const wsFactory = createMockWsFactory({ accepted: true, receivedEvents: sentEvents });
  const { req, encryptionKey, jwtSecret } = await bootServer(t, db, { wsFactory });
  const tokenKey = loadKey(encryptionKey, jwtSecret);

  const reg = (await req('POST', '/api/auth/register', { email: 'p1-sched@example.invalid', password: 'StrongPassword123!', name: 'Sched' })).json;
  const wsId = (await req('GET', '/api/workspaces', undefined, reg.token)).json.workspaces[0].id;

  // Connect Nostr direct channel + verify secret redaction & test probe
  const connRes = await req('POST', '/api/connections/direct', {
    workspace_id: wsId,
    platform: 'nostr',
    handle: '@nostr_author',
    config: { nsec: TEST_NSEC, relays: 'wss://relay.damus.io' },
  }, reg.token);
  assert.equal(connRes.status, 201, connRes.text);
  assert.ok(!connRes.text.includes(TEST_NSEC));
  assert.ok(!connRes.text.includes(TEST_PRIV_HEX));
  assert.equal(connRes.json.connection.config_summary.npub, TEST_NPUB);

  const probeRes = await req('POST', `/api/connections/direct/${connRes.json.connection.id}/test`, {}, reg.token);
  assert.equal(probeRes.status, 200, probeRes.text);
  assert.equal(probeRes.json.tested, true);

  // Configure channel time slots (every day at 14:00 UTC)
  const slotsRes = await req('PUT', `/api/channel-slots/${encodeURIComponent('Nostr:@nostr_author')}`, {
    workspace_id: wsId,
    slots: [0, 1, 2, 3, 4, 5, 6].map((d) => ({ day_of_week: d, time_hhmm: '14:00', timezone: 'UTC', enabled: true })),
  }, reg.token);
  assert.equal(slotsRes.status, 200, slotsRes.text);

  // Create due Nostr post with 2 delayed thread items (5m delay) + recurring every 7 days
  const baseNow = new Date('2026-12-17T08:00:00.000Z');
  const postRes = await req('POST', '/api/posts', {
    workspace_id: wsId,
    platform: 'Nostr',
    account: '@nostr_author',
    text: 'Main scheduled Nostr post',
    thread_items: ['Delayed follow-up #1', 'Delayed follow-up #2'],
    thread_delay_minutes: 5,
    repeat_every_days: 7,
    date: karachiToday(baseNow),
    time: '00:05',
    timezone: 'Asia/Karachi',
    status: 'ready',
  }, reg.token);
  assert.equal(postRes.status, 201, postRes.text);

  // Tick 1 at baseNow: publishes root note, enqueues 2 delayed_thread_item (+5m, +10m) & runs recurring_requeue!
  const tick1 = await runOnce(db, {}, baseNow, { tokenKey, wsFactory });
  assert.equal(tick1.length, 1);
  assert.equal(tick1[0].state, 'published');
  assert.equal(sentEvents.length, 1, 'Delayed thread items must NOT send immediately');

  const store = createJobStore(db);
  const allJobsAfterTick1 = store.listJobs({ workspaceId: wsId }).jobs;
  const threadJobs = allJobsAfterTick1.filter((j) => j.job_type === 'delayed_thread_item');
  const recurJobs = allJobsAfterTick1.filter((j) => j.job_type === 'recurring_requeue');
  assert.equal(threadJobs.length, 2);
  assert.ok(threadJobs.every((j) => j.state === 'pending'));
  assert.equal(recurJobs.length, 1);
  assert.equal(recurJobs[0].state, 'completed');
  assert.equal(recurJobs[0].result.created, true);
  assert.equal(recurJobs[0].result.time, '14:00');
  assert.ok(recurJobs[0].result.date >= '2026-12-24');

  // Cloned recurring draft exists in posts
  const cloned = db.prepare('SELECT * FROM posts WHERE id = ?').get(recurJobs[0].result.cloned_post_id);
  assert.equal(cloned.status, 'draft');
  assert.equal(cloned.repeat_every_days, 7);
  assert.equal(cloned.thread_delay_minutes, 5);

  // Tick 2 at +6 minutes: first delayed thread item dispatches via Nostr NIP-10 reply; second stays pending
  const plus6m = new Date(baseNow.getTime() + 6 * 60000);
  const wf2 = await processWorkflowJobs(db, {}, plus6m, { tokenKey, wsFactory });
  assert.equal(wf2.processed.length, 1);
  assert.equal(wf2.processed[0].state, 'published');
  assert.equal(sentEvents.length, 2);
  assert.equal(sentEvents[1].event.content, 'Delayed follow-up #1');
  assert.ok(sentEvents[1].event.tags.some((tg) => tg[0] === 'e' && tg[1] === sentEvents[0].event.id && tg[3] === 'root'));

  // Tick 3 at +11 minutes: second delayed thread item dispatches
  const plus11m = new Date(baseNow.getTime() + 11 * 60000);
  const wf3 = await processWorkflowJobs(db, {}, plus11m, { tokenKey, wsFactory });
  assert.equal(wf3.processed.length, 1);
  assert.equal(wf3.processed[0].state, 'published');
  assert.equal(sentEvents.length, 3);
  assert.equal(sentEvents[2].event.content, 'Delayed follow-up #2');
  assert.ok(sentEvents[2].event.tags.some((tag) => tag[0] === 'e' && tag[1] === sentEvents[0].event.id && tag[3] === 'root'));
  assert.ok(sentEvents[2].event.tags.some((tag) => tag[0] === 'e' && tag[1] === sentEvents[1].event.id && tag[3] === 'reply'));


  // verify_delivery job enters non-duplicating verify_hold
  const vJob = store.enqueue({
    jobType: 'verify_delivery',
    workspaceId: wsId,
    runAtUtc: plus11m.toISOString(),
    payload: { post_id: postRes.json.id },
  });
  const wfV = await processWorkflowJobs(db, {}, plus11m, { tokenKey });
  assert.equal(wfV.processed[0].state, 'verify_hold');
  const storedV = store.listJobs({ workspaceId: wsId, state: 'verify_hold' }).jobs.find((j) => j.id === vJob.id);
  assert.ok(storedV && storedV.last_error.startsWith(VERIFY_DELIVERY_PREFIX));

  // startScheduler honors OMNI_SCHEDULER_MODE=off
  const offHandle = startScheduler(db, 60000, { env: { OMNI_SCHEDULER_MODE: 'off' } });
  assert.equal(offHandle.mode, 'off');
  await offHandle.stop();
});

test('Phase 1 Agency, Composer, Slots, Channel Lifecycle, Streaks, Reschedule Safeguard, Inline Share Comments & Diagnostics API', async (t) => {
  const db = openDb(':memory:');
  t.after(() => db.close());

  const wsFactory = createMockWsFactory({ accepted: true });
  const { req, encryptionKey, jwtSecret } = await bootServer(t, db, { wsFactory });
  const tokenKey = loadKey(encryptionKey, jwtSecret);

  // CORS OPTIONS preflight covers PATCH & all Phase 1 endpoints
  const origin = 'http://localhost:3000';
  for (const [p, m] of [
    ['/api/customers', 'POST'],
    ['/api/customers/cust_1', 'PATCH'],
    ['/api/channel-sets', 'POST'],
    ['/api/signatures', 'POST'],
    ['/api/tags', 'POST'],
    ['/api/channel-slots/bluesky', 'PUT'],
    ['/api/slots/find-next', 'POST'],
    ['/api/connections/direct/1', 'PATCH'],
    ['/api/posts/streak', 'GET'],
    ['/api/posts/1/reschedule', 'PATCH'],
    ['/api/share/tok/comments', 'POST'],
    ['/api/workflow-jobs', 'GET'],
    ['/api/workflow-jobs/dead-letters', 'GET'],
  ]) {
    const pre = await req('OPTIONS', p, undefined, null, {
      Origin: origin,
      'Access-Control-Request-Method': m,
      'Access-Control-Request-Headers': 'content-type, authorization',
    });
    assert.equal(pre.status, 204, `OPTIONS ${m} ${p} failed (${pre.status})`);
  }

  // Register owner, editor, viewer in workspace
  const owner = (await req('POST', '/api/auth/register', { email: 'p1-owner@example.invalid', password: 'StrongPassword123!', name: 'Owner' })).json;
  const editor = (await req('POST', '/api/auth/register', { email: 'p1-editor@example.invalid', password: 'StrongPassword123!', name: 'Editor' })).json;
  const viewer = (await req('POST', '/api/auth/register', { email: 'p1-viewer@example.invalid', password: 'StrongPassword123!', name: 'Viewer' })).json;
  const wsId = (await req('GET', '/api/workspaces', undefined, owner.token)).json.workspaces[0].id;
  for (const [u, role] of [[editor, 'editor'], [viewer, 'viewer']]) {
    const inv = await req('POST', `/api/workspaces/${wsId}/invite`, { email: u.user.email, role }, owner.token);
    await req('POST', `/api/workspaces/${wsId}/accept`, { token: inv.json.invite_token }, u.token);
  }

  // 1. Customers / Client Groups CRUD + RBAC
  assert.equal((await req('POST', '/api/customers', { workspace_id: wsId, name: 'Blocked' }, editor.token)).status, 403);
  const custCreate = await req('POST', '/api/customers', { workspace_id: wsId, name: 'Acme Corp', color: '#2563eb', notes: 'Retainer client' }, owner.token);
  assert.equal(custCreate.status, 201, custCreate.text);
  const custId = custCreate.json.customer.id;
  assert.equal((await req('GET', `/api/customers?workspace_id=${wsId}`, undefined, viewer.token)).json.customers.length, 1);
  const custPatch = await req('PATCH', `/api/customers/${custId}`, { name: 'Acme Holdings', color: '#10b981' }, owner.token);
  assert.equal(custPatch.status, 200);
  assert.equal(custPatch.json.customer.name, 'Acme Holdings');

  // 2. Direct Connection Lifecycle PATCH (custom_name, disabled, customer_id, extra_settings) + disabled guard
  const bskyConn = await req('POST', '/api/connections/direct', {
    workspace_id: wsId,
    platform: 'bluesky',
    handle: '@acme.bsky.social',
    config: { identifier: 'acme.bsky.social', appPassword: 'abcd-efgh-ijkl-mnop' },
  }, owner.token);
  assert.equal(bskyConn.status, 201);
  const connId = bskyConn.json.connection.id;

  assert.equal((await req('PATCH', `/api/connections/direct/${connId}`, { custom_name: 'No' }, editor.token)).status, 403);
  const patchConn = await req('PATCH', `/api/connections/direct/${connId}`, {
    custom_name: 'Acme Main Bluesky',
    disabled: true,
    customer_id: custId,
    extra_settings: { auto_alt: true },
  }, owner.token);
  assert.equal(patchConn.status, 200, patchConn.text);
  assert.equal(patchConn.json.connection.custom_name, 'Acme Main Bluesky');
  assert.equal(patchConn.json.connection.disabled, true);
  assert.equal(patchConn.json.connection.customer_id, custId);
  assert.deepEqual(patchConn.json.connection.extra_settings, { auto_alt: true });

  // Disabled direct connection must be blocked by publishGuard
  const guardDisabled = publishGuard(db, {
    user_id: owner.user.id,
    workspace_id: wsId,
    platform: 'Bluesky',
    account: '@acme.bsky.social',
  }, {}, { tokenKey });
  assert.equal(guardDisabled.ok, false);
  assert.match(guardDisabled.detail, /disabled/i);

  // Re-enable connection
  const reEnable = await req('PATCH', `/api/connections/direct/${connId}`, { disabled: false }, owner.token);
  assert.equal(reEnable.status, 200);
  assert.equal(reEnable.json.connection.disabled, false);

  // 3. Channel Sets CRUD
  const csetRes = await req('POST', '/api/channel-sets', {
    workspace_id: wsId,
    name: 'Launch Pack',
    description: 'Core direct channels',
    channels: [{ platform: 'Bluesky', account: '@acme.bsky.social', connection_id: connId }, 'Nostr'],
  }, editor.token);
  assert.equal(csetRes.status, 201, csetRes.text);
  const csetId = csetRes.json.channel_set.id;
  assert.equal((await req('PATCH', `/api/channel-sets/${csetId}`, { name: 'Launch Pack v2' }, editor.token)).json.channel_set.name, 'Launch Pack v2');
  assert.equal((await req('GET', `/api/channel-sets?workspace_id=${wsId}`, undefined, viewer.token)).json.channel_sets.length, 1);

  // 4. Signatures CRUD + single is_default invariant
  const sig1 = await req('POST', '/api/signatures', {
    workspace_id: wsId, name: 'Default Footer', content: '— Sent from Acme', auto_add: true, is_default: true,
  }, editor.token);
  assert.equal(sig1.status, 201);
  const sig2 = await req('POST', '/api/signatures', {
    workspace_id: wsId, name: 'Promo Footer', content: 'Visit acme.example', auto_add: false, is_default: true,
  }, editor.token);
  assert.equal(sig2.status, 201);
  const sigList = (await req('GET', `/api/signatures?workspace_id=${wsId}`, undefined, viewer.token)).json.signatures;
  assert.equal(sigList.filter((s) => s.is_default).length, 1);
  assert.equal(sigList.find((s) => s.id === sig2.json.signature.id).is_default, true);

  // 5. Color Tags CRUD + post_tags association & filtering
  const tag1 = (await req('POST', '/api/tags', { workspace_id: wsId, name: 'Launch', color: '#6938dc' }, editor.token)).json.tag;
  const tag2 = (await req('POST', '/api/tags', { workspace_id: wsId, name: 'Evergreen', color: '#16a34a' }, editor.token)).json.tag;
  assert.equal((await req('PATCH', `/api/tags/${tag1.id}`, { color: '#ef4444' }, editor.token)).json.tag.color, '#ef4444');

  // 6. Channel Time Slots & find-next (skipping occupied slot!)
  const putSlots = await req('PUT', `/api/channel-slots/${encodeURIComponent('Bluesky:@acme.bsky.social')}`, {
    workspace_id: wsId,
    slots: [
      { day_of_week: 4, time_hhmm: '10:00', timezone: 'UTC', enabled: true },
      { day_of_week: 4, time_hhmm: '16:00', timezone: 'UTC', enabled: true },
    ],
  }, editor.token);
  assert.equal(putSlots.status, 200);
  assert.equal(putSlots.json.slots.length, 2);

  // Occupy Thursday 2026-12-24 10:00 UTC with a post
  const occPost = await req('POST', '/api/posts', {
    workspace_id: wsId,
    platform: 'Bluesky',
    account: '@acme.bsky.social',
    text: 'Occupied 10:00 slot',
    date: '2026-12-24',
    time: '10:00',
    timezone: 'UTC',
    status: 'ready',
    post_group_id: 'grp_launch_1',
    signature_id: sig2.json.signature.id,
    customer_id: custId,
    repeat_every_days: 14,
    thread_delay_minutes: 15,
    thread_items: ['Reply A', 'Reply B'],
    alt_texts: ['Banner alt'],
    tag_ids: [tag1.id, tag2.id],
  }, owner.token);
  assert.equal(occPost.status, 201, occPost.text);
  assert.deepEqual(occPost.json.tag_ids.sort(), [tag1.id, tag2.id].sort());
  assert.equal(occPost.json.repeat_every_days, 14);
  assert.equal(occPost.json.thread_delay_minutes, 15);
  assert.equal(occPost.json.customer_id, custId);

  // Validation guards: >25 thread_items, repeat_every_days > 30, thread_delay_minutes > 120
  assert.equal((await req('POST', '/api/posts', { platform: 'Bluesky', text: 'x', thread_items: Array(26).fill('a') }, owner.token)).status, 400);
  assert.equal((await req('POST', '/api/posts', { platform: 'Bluesky', text: 'x', repeat_every_days: 31 }, owner.token)).status, 400);
  assert.equal((await req('POST', '/api/posts', { platform: 'Bluesky', text: 'x', thread_delay_minutes: 121 }, owner.token)).status, 400);

  // Filter GET /api/posts by customer_id and tag_id
  const byCust = await req('GET', `/api/posts?customer_id=${custId}`, undefined, owner.token);
  assert.equal(byCust.json.posts.length, 1);
  const byTag = await req('GET', `/api/posts?tag_id=${tag1.id}`, undefined, owner.token);
  assert.equal(byTag.json.posts.length, 1);

  // find-next from Thursday 2026-12-24 09:00 UTC must skip occupied 10:00 and pick 16:00!
  const nextSlot = await req('POST', '/api/slots/find-next', {
    workspace_id: wsId,
    channel_key: 'Bluesky:@acme.bsky.social',
    platform: 'Bluesky',
    account: '@acme.bsky.social',
    timezone: 'UTC',
    from_utc: '2026-12-24T09:00:00.000Z',
  }, viewer.token);
  assert.equal(nextSlot.status, 200, nextSlot.text);
  assert.equal(nextSlot.json.found, true);
  assert.equal(nextSlot.json.source, 'channel_slots');
  assert.equal(nextSlot.json.date, '2026-12-24');
  assert.equal(nextSlot.json.time, '16:00');

  // 7. Team Calendar Drag-Drop Reschedule + Published-Post Safeguard (PZ-044)
  const movedReady = await req('PATCH', `/api/posts/${occPost.json.id}/reschedule`, {
    date: '2026-12-25',
    time: '11:30',
    timezone: 'UTC',
  }, owner.token);
  assert.equal(movedReady.status, 200, movedReady.text);
  assert.equal(movedReady.json.post.date, '2026-12-25');
  assert.equal(movedReady.json.post.time, '11:30');

  // Create published posts for Streak (PZ-067) + Published-Post Safeguard (PZ-044)
  const todayUtc = new Date().toISOString().slice(0, 10);
  const yestUtc = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const twoDaysAgoUtc = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);
  let postedId;
  for (const d of [twoDaysAgoUtc, yestUtc, todayUtc]) {
    const p = await req('POST', '/api/posts', {
      workspace_id: wsId,
      platform: 'Bluesky',
      account: '@acme.bsky.social',
      text: `Published on ${d}`,
      date: d,
      time: '00:01',
      timezone: 'UTC',
      status: 'posted',
    }, owner.token);
    assert.equal(p.status, 201, p.text);
    postedId = p.json.id;
  }

  // Safeguard: rescheduling a posted post MUST return 409 POST_ALREADY_PUBLISHED (even for owner!)
  const blockedResched = await req('PATCH', `/api/posts/${postedId}/reschedule`, {
    date: '2026-12-29',
    time: '10:00',
  }, owner.token);
  assert.equal(blockedResched.status, 409);
  assert.equal(blockedResched.json.code, 'POST_ALREADY_PUBLISHED');

  // Streak endpoint reports 3-day current & longest streak
  const streakRes = await req('GET', `/api/posts/streak?workspace_id=${wsId}&timezone=UTC`, undefined, viewer.token);
  assert.equal(streakRes.status, 200, streakRes.text);
  assert.equal(streakRes.json.current_streak, 3);
  assert.equal(streakRes.json.longest_streak, 3);
  assert.equal(streakRes.json.total_posted, 3);
  assert.equal(streakRes.json.posted_today, true);

  // 8. Inline Text-Anchored Client Review Comments (PZ-112) preserving SHA-256 review_binding
  const reviewPost = (await req('POST', '/api/posts', {
    workspace_id: wsId,
    platform: 'Bluesky',
    account: '@acme.bsky.social',
    text: 'Ship fast with durable SQLite queues and Nostr publishing.',
    date: '2026-12-28',
    time: '12:00',
    timezone: 'UTC',
    status: 'review',
  }, owner.token)).json;

  const shareRes = await req('POST', `/api/posts/${reviewPost.id}/share`, { days: 7, feedback_only: true }, owner.token);
  assert.equal(shareRes.status, 201);
  const shareToken = shareRes.json.token;

  const inlineRoot = await req('POST', `/api/share/${shareToken}/comments`, {
    anchor_start: 15,
    anchor_end: 36,
    quote_text: 'durable SQLite queues',
    author_name: 'Client Jane',
    body: 'Can we mention zero Redis overhead too?',
  });
  assert.equal(inlineRoot.status, 201, inlineRoot.text);
  assert.equal(inlineRoot.json.comment.anchor_start, 15);
  assert.equal(inlineRoot.json.comment.anchor_end, 36);

  const inlineReply = await req('POST', `/api/share/${shareToken}/comments`, {
    anchor_start: 15,
    anchor_end: 36,
    parent_comment_id: inlineRoot.json.comment.id,
    author_name: 'Agency PM',
    body: 'Great suggestion — adding in v2!',
  });
  assert.equal(inlineReply.status, 201, inlineReply.text);
  assert.equal(inlineReply.json.comment.parent_comment_id, inlineRoot.json.comment.id);

  const inlineList = await req('GET', `/api/share/${shareToken}/comments`);
  assert.equal(inlineList.status, 200);
  assert.equal(inlineList.json.comments.length, 2);

  // Existing SHA-256 review_binding approval lock remains intact: editing post invalidates share link with 409 review_changed!
  await req('PUT', `/api/posts/${reviewPost.id}`, { text: 'Edited caption after share link created.' }, owner.token);
  const staleInline = await req('GET', `/api/share/${shareToken}/comments`);
  assert.equal(staleInline.status, 409);
  assert.equal(staleInline.json.code, 'review_changed');

  // 9. Workflow Jobs Diagnostics (Admin/Owner only)
  const store = createJobStore(db);
  const diagJob = store.enqueue({ jobType: 'delayed_thread_item', workspaceId: wsId, runAtUtc: '2026-12-30T10:00:00.000Z', payload: { test: 1 } });
  store.moveToDeadLetter(diagJob.id, null, 'Diag error', '2026-12-30T10:00:00.000Z');

  assert.equal((await req('GET', `/api/workflow-jobs?workspace_id=${wsId}`, undefined, editor.token)).status, 403);
  assert.equal((await req('GET', `/api/workflow-jobs/dead-letters?workspace_id=${wsId}`, undefined, viewer.token)).status, 403);
  const jobsDiag = await req('GET', `/api/workflow-jobs?workspace_id=${wsId}`, undefined, owner.token);
  assert.equal(jobsDiag.status, 200);
  assert.equal(jobsDiag.json.total, 1);
  const dlqDiag = await req('GET', `/api/workflow-jobs/dead-letters?workspace_id=${wsId}`, undefined, owner.token);
  assert.equal(dlqDiag.status, 200);
  assert.equal(dlqDiag.json.total, 1);

  // 10. Clean deletion cascades customer_id / signature_id cleanly
  assert.equal((await req('DELETE', `/api/customers/${custId}`, undefined, owner.token)).status, 200);
  const connAfterCustDel = db.prepare('SELECT customer_id FROM social_connections WHERE id = ?').get(connId);
  assert.equal(connAfterCustDel.customer_id, null);
  assert.equal((await req('DELETE', `/api/channel-sets/${csetId}`, undefined, editor.token)).status, 200);
  assert.equal((await req('DELETE', `/api/signatures/${sig2.json.signature.id}`, undefined, editor.token)).status, 200);
  assert.equal((await req('DELETE', `/api/tags/${tag1.id}`, undefined, editor.token)).status, 200);
});
