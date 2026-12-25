'use strict';

// ADR-001: Durable SQLite WAL Job Leasing & Workflow Orchestrator Store
// Uses BEGIN IMMEDIATE transactions over workflow_jobs, workflow_dead_letters,
// and channel_rate_locks with zero external runtime dependencies.

const { rollbackIfActive } = require('./sqlite-transactions');

const MAX_PAYLOAD_BYTES = 262144; // 256 KiB cap on job payload JSON
const DEFAULT_MAX_ATTEMPTS = 5;
const DEFAULT_LEASE_MS = 60000;
const VALID_STATES = new Set([
  'pending',
  'leased',
  'completed',
  'failed',
  'verify_hold',
  'dead_letter',
  'cancelled',
]);

function toIsoUtc(value, fallback = new Date()) {
  if (value === undefined || value === null || value === '') {
    return (fallback instanceof Date ? fallback : new Date(fallback)).toISOString();
  }
  const d = value instanceof Date ? value : new Date(value);
  if (!Number.isFinite(d.getTime())) {
    throw new Error(`Invalid UTC timestamp: ${String(value)}`);
  }
  return d.toISOString();
}

function parseJsonSafe(raw, fallback = {}) {
  if (raw === null || raw === undefined || raw === '') return fallback;
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function serializePayload(payload) {
  let str;
  if (payload === undefined || payload === null) {
    str = '{}';
  } else if (typeof payload === 'string') {
    JSON.parse(payload); // ensure valid JSON
    str = payload;
  } else {
    str = JSON.stringify(payload);
  }
  if (Buffer.byteLength(str, 'utf8') > MAX_PAYLOAD_BYTES) {
    throw new Error(`Job payload exceeds ${MAX_PAYLOAD_BYTES} bytes.`);
  }
  return str;
}

function hydrateJob(row) {
  if (!row) return null;
  return {
    id: row.id,
    job_type: row.job_type,
    workspace_id: row.workspace_id ?? null,
    user_id: row.user_id ?? null,
    channel_key: row.channel_key || '',
    run_at_utc: row.run_at_utc,
    lease_owner: row.lease_owner ?? null,
    lease_until: row.lease_until ?? null,
    attempt: row.attempt,
    max_attempts: row.max_attempts,
    idempotency_key: row.idempotency_key ?? null,
    state: row.state,
    verify_hold: Boolean(row.verify_hold),
    payload_json: row.payload_json,
    payload: parseJsonSafe(row.payload_json, {}),
    result_json: row.result_json ?? null,
    result: row.result_json ? parseJsonSafe(row.result_json, null) : null,
    last_error: row.last_error || '',
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function hydrateDeadLetter(row) {
  if (!row) return null;
  return {
    id: row.id,
    original_job_id: row.original_job_id ?? null,
    job_type: row.job_type,
    workspace_id: row.workspace_id ?? null,
    user_id: row.user_id ?? null,
    channel_key: row.channel_key || '',
    idempotency_key: row.idempotency_key ?? null,
    attempt: row.attempt,
    max_attempts: row.max_attempts,
    payload_json: row.payload_json,
    payload: parseJsonSafe(row.payload_json, {}),
    last_error: row.last_error || '',
    failed_at_utc: row.failed_at_utc,
    created_at: row.created_at,
  };
}

function createJobStore(db) {
  if (!db || typeof db.prepare !== 'function' || typeof db.exec !== 'function') {
    throw new TypeError('createJobStore requires an open SQLite database instance.');
  }

  function withImmediateTx(fn) {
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

  function insertDeadLetterRow(jobRow, errorMsg, failedAtIso) {
    const info = db.prepare(
      `INSERT INTO workflow_dead_letters (
         original_job_id, job_type, workspace_id, user_id, channel_key,
         idempotency_key, attempt, max_attempts, payload_json, last_error,
         failed_at_utc, created_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      jobRow.id,
      jobRow.job_type,
      jobRow.workspace_id ?? null,
      jobRow.user_id ?? null,
      jobRow.channel_key || '',
      jobRow.idempotency_key ?? null,
      jobRow.attempt,
      jobRow.max_attempts,
      jobRow.payload_json || '{}',
      String(errorMsg || jobRow.last_error || '').slice(0, 2000),
      failedAtIso,
      failedAtIso
    );
    return db.prepare('SELECT * FROM workflow_dead_letters WHERE id = ?').get(Number(info.lastInsertRowid));
  }

  function enqueue({
    jobType,
    workspaceId = null,
    userId = null,
    channelKey = '',
    runAtUtc,
    idempotencyKey = null,
    maxAttempts = DEFAULT_MAX_ATTEMPTS,
    payload = {},
  } = {}) {
    if (typeof jobType !== 'string' || !jobType.trim() || jobType.trim().length > 80) {
      throw new Error('jobType must be a non-empty string (<= 80 chars).');
    }
    const cleanType = jobType.trim();
    const cleanChannel = typeof channelKey === 'string' ? channelKey.trim().slice(0, 200) : '';
    const cleanIdem = idempotencyKey !== undefined && idempotencyKey !== null && String(idempotencyKey).trim() !== ''
      ? String(idempotencyKey).trim().slice(0, 200)
      : null;
    const attempts = Number.isInteger(maxAttempts) && maxAttempts >= 1 && maxAttempts <= 100
      ? maxAttempts
      : DEFAULT_MAX_ATTEMPTS;
    const runAt = toIsoUtc(runAtUtc);
    const payloadJson = serializePayload(payload);
    const nowIso = new Date().toISOString();
    const wsId = Number.isInteger(workspaceId) && workspaceId > 0 ? workspaceId : null;
    const uId = Number.isInteger(userId) && userId > 0 ? userId : null;

    return withImmediateTx(() => {
      if (cleanIdem) {
        const existing = db.prepare('SELECT * FROM workflow_jobs WHERE idempotency_key = ?').get(cleanIdem);
        if (existing) {
          return { ...hydrateJob(existing), created: false, deduplicated: true };
        }
      }
      const info = db.prepare(
        `INSERT INTO workflow_jobs (
           job_type, workspace_id, user_id, channel_key, run_at_utc,
           attempt, max_attempts, idempotency_key, state, verify_hold,
           payload_json, last_error, created_at, updated_at
         ) VALUES (?, ?, ?, ?, ?, 0, ?, ?, 'pending', 0, ?, '', ?, ?)`
      ).run(cleanType, wsId, uId, cleanChannel, runAt, attempts, cleanIdem, payloadJson, nowIso, nowIso);
      const inserted = db.prepare('SELECT * FROM workflow_jobs WHERE id = ?').get(Number(info.lastInsertRowid));
      return { ...hydrateJob(inserted), created: true, deduplicated: false };
    });
  }

  function claimDue({
    workerId,
    limit = 10,
    leaseMs = DEFAULT_LEASE_MS,
    nowIso,
    jobTypes = null,
  } = {}) {
    if (typeof workerId !== 'string' || !workerId.trim()) {
      throw new Error('workerId is required to claim due jobs.');
    }
    const cleanWorker = workerId.trim().slice(0, 128);
    const maxBatch = Number.isInteger(limit) && limit >= 1 ? Math.min(200, limit) : 10;
    const leaseDuration = Number.isFinite(Number(leaseMs)) && Number(leaseMs) >= 100
      ? Math.min(3600000, Math.floor(Number(leaseMs)))
      : DEFAULT_LEASE_MS;
    const now = toIsoUtc(nowIso);
    const leaseUntil = new Date(Date.parse(now) + leaseDuration).toISOString();
    const filteredTypes = Array.isArray(jobTypes)
      ? jobTypes.map((t) => String(t || '').trim()).filter(Boolean)
      : null;

    return withImmediateTx(() => {
      const clauses = [
        "j.state = 'pending'",
        'j.verify_hold = 0',
        'j.run_at_utc <= ?',
        `(j.channel_key = '' OR NOT EXISTS (
           SELECT 1 FROM channel_rate_locks l
           WHERE l.channel_key = j.channel_key AND l.lock_until_utc > ?
         ))`,
      ];
      const params = [now, now];
      if (filteredTypes && filteredTypes.length > 0) {
        clauses.push(`j.job_type IN (${filteredTypes.map(() => '?').join(',')})`);
        params.push(...filteredTypes);
      }
      const candidates = db.prepare(
        `SELECT j.id FROM workflow_jobs j
         WHERE ${clauses.join(' AND ')}
         ORDER BY j.run_at_utc ASC, j.id ASC
         LIMIT ?`
      ).all(...params, maxBatch);

      if (!candidates.length) return [];

      const claimStmt = db.prepare(
        `UPDATE workflow_jobs
         SET state = 'leased',
             lease_owner = ?,
             lease_until = ?,
             attempt = attempt + 1,
             updated_at = ?
         WHERE id = ? AND state = 'pending' AND verify_hold = 0`
      );
      const readStmt = db.prepare('SELECT * FROM workflow_jobs WHERE id = ?');
      const claimed = [];
      for (const cand of candidates) {
        const res = claimStmt.run(cleanWorker, leaseUntil, now, cand.id);
        if (res.changes > 0) {
          claimed.push(hydrateJob(readStmt.get(cand.id)));
        }
      }
      return claimed;
    });
  }

  function extendLease(id, workerId, leaseMs = DEFAULT_LEASE_MS, nowIso) {
    const cleanWorker = typeof workerId === 'string' ? workerId.trim() : '';
    if (!Number.isInteger(Number(id)) || !cleanWorker) {
      return { ok: false, job: null };
    }
    const now = toIsoUtc(nowIso);
    const leaseDuration = Number.isFinite(Number(leaseMs)) && Number(leaseMs) >= 100
      ? Math.min(3600000, Math.floor(Number(leaseMs)))
      : DEFAULT_LEASE_MS;
    const leaseUntil = new Date(Date.parse(now) + leaseDuration).toISOString();

    return withImmediateTx(() => {
      const upd = db.prepare(
        `UPDATE workflow_jobs
         SET lease_until = ?, updated_at = ?
         WHERE id = ? AND state = 'leased' AND lease_owner = ?`
      ).run(leaseUntil, now, Number(id), cleanWorker);
      if (!upd.changes) return { ok: false, job: null };
      const row = db.prepare('SELECT * FROM workflow_jobs WHERE id = ?').get(Number(id));
      return { ok: true, job: hydrateJob(row) };
    });
  }

  function complete(id, workerId, result = null, nowIso) {
    const cleanWorker = typeof workerId === 'string' ? workerId.trim() : '';
    if (!Number.isInteger(Number(id)) || !cleanWorker) {
      return { ok: false, job: null };
    }
    const now = toIsoUtc(nowIso);
    const resultJson = result === undefined || result === null
      ? null
      : (typeof result === 'string' ? result : JSON.stringify(result));

    return withImmediateTx(() => {
      const upd = db.prepare(
        `UPDATE workflow_jobs
         SET state = 'completed',
             lease_owner = NULL,
             lease_until = NULL,
             verify_hold = 0,
             result_json = ?,
             last_error = '',
             updated_at = ?
         WHERE id = ? AND state = 'leased' AND lease_owner = ?`
      ).run(resultJson, now, Number(id), cleanWorker);
      if (!upd.changes) return { ok: false, job: null };
      const row = db.prepare('SELECT * FROM workflow_jobs WHERE id = ?').get(Number(id));
      return { ok: true, job: hydrateJob(row) };
    });
  }

  function deferThreadItem(id, workerId, { attempt, nextRunAtUtc, reason, nowIso } = {}) {
    const now = toIsoUtc(nowIso);
    const nextRunAt = toIsoUtc(nextRunAtUtc);
    const updated = db.prepare(`
      UPDATE workflow_jobs SET state = 'pending', lease_owner = NULL, lease_until = NULL,
        attempt = attempt - 1, run_at_utc = ?, last_error = ?, updated_at = ?
      WHERE id = ? AND job_type = 'delayed_thread_item' AND state = 'leased' AND lease_owner = ?
        AND verify_hold = 0 AND attempt = ? AND attempt > 0
    `).run(nextRunAt, String(reason || '').slice(0, 2000), now, id, workerId, attempt);
    return { ok: updated.changes > 0 };
  }

  function markThreadDispatchStarted(id, workerId, { attempt, reason, nowIso } = {}) {
    const now = toIsoUtc(nowIso);
    const updated = db.prepare(`
      UPDATE workflow_jobs SET verify_hold = 1, last_error = ?, updated_at = ?
      WHERE id = ? AND job_type = 'delayed_thread_item' AND state = 'leased' AND lease_owner = ?
        AND verify_hold = 0 AND attempt = ?
    `).run(String(reason || '').slice(0, 2000), now, id, workerId, attempt);
    return { ok: updated.changes > 0 };
  }

  // Written down before something goes out. If the server stops while it waits for the answer,
  // the job waits for a person and is not sent a second time.
  function markDispatchStarted(id, workerId, { reason = '', nowIso } = {}) {
    const updated = db.prepare(`
      UPDATE workflow_jobs SET verify_hold = 1, last_error = ?, updated_at = ?
      WHERE id = ? AND state = 'leased' AND lease_owner = ? AND verify_hold = 0
    `).run(String(reason || '').slice(0, 2000), toIsoUtc(nowIso), Number(id), String(workerId || '').trim());
    return { ok: updated.changes > 0 };
  }

  function scheduleRetry(id, workerId, { nextRunAtUtc, error = '', nowIso } = {}) {
    const cleanWorker = typeof workerId === 'string' ? workerId.trim() : '';
    if (!Number.isInteger(Number(id)) || !cleanWorker) {
      return { ok: false, deadLettered: false, job: null, deadLetter: null };
    }
    const now = toIsoUtc(nowIso);
    const errText = String(error || '').slice(0, 2000);

    return withImmediateTx(() => {
      const row = db.prepare(
        `SELECT * FROM workflow_jobs WHERE id = ? AND state = 'leased' AND lease_owner = ?`
      ).get(Number(id), cleanWorker);
      if (!row) return { ok: false, deadLettered: false, job: null, deadLetter: null };

      if (row.attempt >= row.max_attempts) {
        const dlqRow = insertDeadLetterRow(row, errText || 'max_attempts_exhausted', now);
        db.prepare(
          `UPDATE workflow_jobs
           SET state = 'dead_letter',
               lease_owner = NULL,
               lease_until = NULL,
               verify_hold = 0,
               last_error = ?,
               updated_at = ?
           WHERE id = ?`
        ).run(errText || 'max_attempts_exhausted', now, row.id);
        const updated = db.prepare('SELECT * FROM workflow_jobs WHERE id = ?').get(row.id);
        return {
          ok: true,
          deadLettered: true,
          job: hydrateJob(updated),
          deadLetter: hydrateDeadLetter(dlqRow),
        };
      }

      const backoffMs = Math.min(3600000, 5000 * Math.pow(2, Math.max(0, row.attempt - 1)));
      const nextRun = nextRunAtUtc
        ? toIsoUtc(nextRunAtUtc)
        : new Date(Date.parse(now) + backoffMs).toISOString();

      db.prepare(
        `UPDATE workflow_jobs
         SET state = 'pending',
             lease_owner = NULL,
             lease_until = NULL,
             verify_hold = 0,
             run_at_utc = ?,
             last_error = ?,
             updated_at = ?
         WHERE id = ?`
      ).run(nextRun, errText, now, row.id);
      const updated = db.prepare('SELECT * FROM workflow_jobs WHERE id = ?').get(row.id);
      return { ok: true, deadLettered: false, job: hydrateJob(updated), deadLetter: null };
    });
  }

  function holdForVerification(id, workerId, { reason = '', verifyAfterUtc = null, nowIso } = {}) {
    const cleanWorker = typeof workerId === 'string' ? workerId.trim() : '';
    if (!Number.isInteger(Number(id)) || !cleanWorker) {
      return { ok: false, job: null };
    }
    const now = toIsoUtc(nowIso);
    const reasonText = String(reason || 'delivery-verification-required').slice(0, 2000);
    const nextVerifyAt = verifyAfterUtc ? toIsoUtc(verifyAfterUtc) : null;

    return withImmediateTx(() => {
      const upd = db.prepare(
        `UPDATE workflow_jobs
         SET state = 'verify_hold',
             verify_hold = 1,
             lease_owner = NULL,
             lease_until = NULL,
             last_error = ?,
             run_at_utc = COALESCE(?, run_at_utc),
             updated_at = ?
         WHERE id = ? AND state = 'leased' AND lease_owner = ?`
      ).run(reasonText, nextVerifyAt, now, Number(id), cleanWorker);
      if (!upd.changes) return { ok: false, job: null };
      const row = db.prepare('SELECT * FROM workflow_jobs WHERE id = ?').get(Number(id));
      return { ok: true, job: hydrateJob(row) };
    });
  }

  function resolveVerification(id, { state = 'completed', result = null, error = '', nowIso } = {}) {
    if (!Number.isInteger(Number(id)) || !['completed', 'dead_letter', 'pending'].includes(state)) {
      return { ok: false, job: null, deadLetter: null };
    }
    const now = toIsoUtc(nowIso);
    const errText = String(error || '').slice(0, 2000);
    const resultJson = result === undefined || result === null
      ? null
      : (typeof result === 'string' ? result : JSON.stringify(result));

    return withImmediateTx(() => {
      const row = db.prepare("SELECT * FROM workflow_jobs WHERE id = ? AND state = 'verify_hold'").get(Number(id));
      if (!row) return { ok: false, job: null, deadLetter: null };
      let dlqRow = null;
      if (state === 'dead_letter') {
        dlqRow = insertDeadLetterRow(row, errText || row.last_error || 'verification_failed', now);
      }
      db.prepare(
        `UPDATE workflow_jobs
         SET state = ?,
             verify_hold = 0,
             lease_owner = NULL,
             lease_until = NULL,
             result_json = COALESCE(?, result_json),
             last_error = ?,
             updated_at = ?
         WHERE id = ?`
      ).run(state, resultJson, state === 'completed' ? '' : errText, now, row.id);
      const updated = db.prepare('SELECT * FROM workflow_jobs WHERE id = ?').get(row.id);
      return { ok: true, job: hydrateJob(updated), deadLetter: hydrateDeadLetter(dlqRow) };
    });
  }

  function moveToDeadLetter(id, workerId, error = '', nowIso) {
    if (!Number.isInteger(Number(id))) {
      return { ok: false, job: null, deadLetter: null };
    }
    const cleanWorker = workerId !== undefined && workerId !== null ? String(workerId).trim() : null;
    const now = toIsoUtc(nowIso);
    const errText = String(error || 'moved_to_dead_letter').slice(0, 2000);

    return withImmediateTx(() => {
      const row = cleanWorker
        ? db.prepare(
            `SELECT * FROM workflow_jobs
             WHERE id = ? AND ((state = 'leased' AND lease_owner = ?) OR state IN ('pending','failed','verify_hold'))`
          ).get(Number(id), cleanWorker)
        : db.prepare(
            `SELECT * FROM workflow_jobs WHERE id = ? AND state IN ('pending','leased','failed','verify_hold')`
          ).get(Number(id));
      if (!row) return { ok: false, job: null, deadLetter: null };

      const dlqRow = insertDeadLetterRow(row, errText, now);
      db.prepare(
        `UPDATE workflow_jobs
         SET state = 'dead_letter',
             lease_owner = NULL,
             lease_until = NULL,
             last_error = ?,
             updated_at = ?
         WHERE id = ?`
      ).run(errText, now, row.id);
      const updated = db.prepare('SELECT * FROM workflow_jobs WHERE id = ?').get(row.id);
      return { ok: true, job: hydrateJob(updated), deadLetter: hydrateDeadLetter(dlqRow) };
    });
  }

  function reclaimExpiredLeases(nowIso) {
    const now = toIsoUtc(nowIso);
    return withImmediateTx(() => {
      const expired = db.prepare(
        `SELECT * FROM workflow_jobs
         WHERE state = 'leased' AND lease_until IS NOT NULL AND lease_until <= ?
         ORDER BY id ASC`
      ).all(now);
      let reclaimed = 0;
      let deadLettered = 0;
      let held = 0;

      for (const row of expired) {
        if (row.verify_hold) {
          db.prepare(
            `UPDATE workflow_jobs
             SET state = 'verify_hold', lease_owner = NULL, lease_until = NULL, updated_at = ?
             WHERE id = ? AND state = 'leased'`
          ).run(now, row.id);
          held += 1;
        } else if (row.attempt >= row.max_attempts) {
          const reason = row.last_error || 'lease_expired_max_attempts';
          insertDeadLetterRow(row, reason, now);
          db.prepare(
            `UPDATE workflow_jobs
             SET state = 'dead_letter', lease_owner = NULL, lease_until = NULL, last_error = ?, updated_at = ?
             WHERE id = ? AND state = 'leased'`
          ).run(reason, now, row.id);
          deadLettered += 1;
        } else {
          db.prepare(
            `UPDATE workflow_jobs
             SET state = 'pending',
                 lease_owner = NULL,
                 lease_until = NULL,
                 last_error = CASE WHEN last_error = '' THEN 'lease_expired_reclaimed' ELSE last_error END,
                 updated_at = ?
             WHERE id = ? AND state = 'leased'`
          ).run(now, row.id);
          reclaimed += 1;
        }
      }
      return { reclaimed, deadLettered, held, total: reclaimed + deadLettered + held };
    });
  }

  function acquireChannelLock(channelKey, lockUntilUtc, owner, nowIso) {
    if (typeof channelKey !== 'string' || !channelKey.trim()) {
      throw new Error('channelKey is required.');
    }
    if (typeof owner !== 'string' || !owner.trim()) {
      throw new Error('owner is required.');
    }
    const cleanKey = channelKey.trim().slice(0, 200);
    const cleanOwner = owner.trim().slice(0, 128);
    const now = toIsoUtc(nowIso);
    const lockUntil = toIsoUtc(lockUntilUtc);

    return withImmediateTx(() => {
      const existing = db.prepare('SELECT * FROM channel_rate_locks WHERE channel_key = ?').get(cleanKey);
      if (existing && existing.lock_until_utc > now && existing.owner !== cleanOwner) {
        return { acquired: false, lock: { ...existing } };
      }
      db.prepare(
        `INSERT INTO channel_rate_locks (channel_key, lock_until_utc, owner, updated_at)
         VALUES (?, ?, ?, ?)
         ON CONFLICT(channel_key) DO UPDATE SET
           lock_until_utc = excluded.lock_until_utc,
           owner = excluded.owner,
           updated_at = excluded.updated_at`
      ).run(cleanKey, lockUntil, cleanOwner, now);
      const saved = db.prepare('SELECT * FROM channel_rate_locks WHERE channel_key = ?').get(cleanKey);
      return { acquired: true, lock: { ...saved } };
    });
  }

  function releaseChannelLock(channelKey, owner) {
    if (typeof channelKey !== 'string' || !channelKey.trim()) return { released: false };
    const cleanKey = channelKey.trim();
    return withImmediateTx(() => {
      const res = owner
        ? db.prepare('DELETE FROM channel_rate_locks WHERE channel_key = ? AND owner = ?').run(cleanKey, String(owner).trim())
        : db.prepare('DELETE FROM channel_rate_locks WHERE channel_key = ?').run(cleanKey);
      return { released: res.changes > 0 };
    });
  }

  function listJobs(filters = {}) {
    const where = [];
    const params = [];
    if (filters.workspaceId !== undefined && filters.workspaceId !== null) {
      where.push('workspace_id = ?');
      params.push(Number(filters.workspaceId));
    }
    if (filters.userId !== undefined && filters.userId !== null) {
      where.push('user_id = ?');
      params.push(Number(filters.userId));
    }
    if (filters.state && VALID_STATES.has(String(filters.state))) {
      where.push('state = ?');
      params.push(String(filters.state));
    }
    if (filters.jobType && typeof filters.jobType === 'string' && filters.jobType.trim()) {
      where.push('job_type = ?');
      params.push(filters.jobType.trim());
    }
    if (filters.channelKey && typeof filters.channelKey === 'string' && filters.channelKey.trim()) {
      where.push('channel_key = ?');
      params.push(filters.channelKey.trim());
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const limit = Number.isInteger(filters.limit) && filters.limit >= 1 ? Math.min(500, filters.limit) : 100;
    const offset = Number.isInteger(filters.offset) && filters.offset >= 0 ? filters.offset : 0;
    const total = db.prepare(`SELECT COUNT(*) AS c FROM workflow_jobs ${whereSql}`).get(...params).c;
    const rows = db.prepare(
      `SELECT * FROM workflow_jobs ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`
    ).all(...params, limit, offset);
    return {
      jobs: rows.map(hydrateJob),
      total,
      limit,
      offset,
    };
  }

  function listDeadLetters(workspaceId, { limit = 100, offset = 0 } = {}) {
    const cleanLimit = Number.isInteger(limit) && limit >= 1 ? Math.min(500, limit) : 100;
    const cleanOffset = Number.isInteger(offset) && offset >= 0 ? offset : 0;
    const hasWs = workspaceId !== undefined && workspaceId !== null;
    const whereSql = hasWs ? 'WHERE workspace_id = ?' : '';
    const params = hasWs ? [Number(workspaceId)] : [];
    const total = db.prepare(`SELECT COUNT(*) AS c FROM workflow_dead_letters ${whereSql}`).get(...params).c;
    const rows = db.prepare(
      `SELECT * FROM workflow_dead_letters ${whereSql} ORDER BY id DESC LIMIT ? OFFSET ?`
    ).all(...params, cleanLimit, cleanOffset);
    return {
      dead_letters: rows.map(hydrateDeadLetter),
      total,
      limit: cleanLimit,
      offset: cleanOffset,
    };
  }

  return {
    enqueue,
    claimDue,
    extendLease,
    complete,
    scheduleRetry,
    deferThreadItem,
    markThreadDispatchStarted,
    markDispatchStarted,
    holdForVerification,
    resolveVerification,
    moveToDeadLetter,
    reclaimExpiredLeases,
    acquireChannelLock,
    releaseChannelLock,
    listJobs,
    listDeadLetters,
  };
}

module.exports = {
  createJobStore,
  VALID_STATES,
  MAX_PAYLOAD_BYTES,
  DEFAULT_LEASE_MS,
  DEFAULT_MAX_ATTEMPTS,
};
