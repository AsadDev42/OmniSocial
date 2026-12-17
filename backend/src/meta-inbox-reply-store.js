'use strict';

const { createHmac, randomUUID } = require('node:crypto');
const { rollbackIfActive } = require('./sqlite-transactions');

const INVALID_TEXT = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u;
function failure(code, message) { return Object.assign(new Error(message), { code }); }

// The future handler must independently authorize and prove the exact Page,
// thread, recipient and reply window. Neither this store nor its tests call Meta.
function createMetaInboxReplyStore(db, { key, now = () => new Date() } = {}) {
  if (!Buffer.isBuffer(key) || key.length !== 32 || typeof now !== 'function') {
    throw failure('META_REPLY_JOURNAL_CONFIGURATION', 'The reply journal requires a stable server key.');
  }
  const secret = createHmac('sha256', key).update('omnisocial:meta-reply-journal:v1').digest();
  const digest = (kind, ...parts) => createHmac('sha256', secret)
    .update(JSON.stringify([kind, ...parts])).digest('hex');
  const keyTag = digest('key-tag');
  const clock = () => new Date(now()).toISOString();
  const savedKey = db.prepare('SELECT key_tag FROM meta_inbox_reply_attempts LIMIT 1');
  const findRequest = db.prepare(`SELECT id, intent_digest, state, created_at, updated_at
    FROM meta_inbox_reply_attempts WHERE workspace_id=? AND actor_user_id=? AND request_digest=?`);
  const findPending = db.prepare(`SELECT 1 FROM meta_inbox_reply_attempts WHERE workspace_id=? AND intent_digest=?
    AND state IN ('dispatching','unconfirmed') LIMIT 1`);
  const insert = db.prepare(`INSERT INTO meta_inbox_reply_attempts
    (id, workspace_id, actor_user_id, key_tag, request_digest, intent_digest, state, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, 'dispatching', ?, ?)`);
  const finish = db.prepare(`UPDATE meta_inbox_reply_attempts SET state=?, receipt_digest=?, updated_at=?
    WHERE id=? AND state='dispatching'`);

  function bytes(input = {}) {
    const { workspaceId, actorUserId, pageId, threadId, text, idempotencyKey } = input;
    if (![workspaceId, actorUserId].every(n => Number.isSafeInteger(n) && n > 0) ||
        typeof pageId !== 'string' || !/^[1-9]\d{0,79}$/.test(pageId) ||
        typeof threadId !== 'string' || !/^[A-Za-z0-9_-][A-Za-z0-9._=-]{0,239}$/.test(threadId) ||
        typeof text !== 'string' || !text.trim() || Buffer.byteLength(text) > 16000 || INVALID_TEXT.test(text) ||
        typeof idempotencyKey !== 'string' || !/^[A-Za-z0-9._:-]{8,128}$/.test(idempotencyKey)) {
      throw failure('META_REPLY_JOURNAL_INPUT', 'Expected a validated reply and request ID.');
    }
    return { workspaceId, actorUserId, request: digest('request', workspaceId, actorUserId, idempotencyKey),
      // Independent of actor, local connection ID or token revision.
      intent: digest('intent', 'facebook-page-messenger', workspaceId, pageId, threadId, text) };
  }
  function checkKey() {
    const saved = savedKey.get();
    if (saved && saved.key_tag !== keyTag) {
      throw failure('META_REPLY_JOURNAL_KEY_CHANGED', 'Reply safety checks are unavailable. Check the server journal key.');
    }
  }
  function safe(id, state, createdAt, updatedAt) { return Object.freeze({ id, state, createdAt, updatedAt }); }
  function existing({ workspaceId, actorUserId, request, intent }) {
    const row = findRequest.get(workspaceId, actorUserId, request);
    if (!row) return null;
    if (row.intent_digest !== intent) return { kind: 'conflict' };
    return { kind: 'replay', attempt: safe(row.id, row.state === 'dispatching' ? 'unconfirmed' : row.state,
      row.created_at, row.updated_at) };
  }
  function transaction(run) {
    // No savepoint fallback: never return a claim that an outer rollback could erase.
    db.exec('BEGIN IMMEDIATE');
    try {
      const value = run();
      db.exec('COMMIT');
      return value;
    } catch (error) {
      rollbackIfActive(db);
      throw error;
    }
  }
  function lookup(input) {
    const scope = bytes(input);
    checkKey();
    return existing(scope);
  }
  function claim(input) {
    const scope = bytes(input);
    return transaction(() => {
      checkKey();
      const found = existing(scope);
      if (found) return found;
      if (findPending.get(scope.workspaceId, scope.intent)) return { kind: 'blocked' };
      const id = randomUUID();
      const createdAt = clock();
      insert.run(id, scope.workspaceId, scope.actorUserId, keyTag, scope.request, scope.intent, createdAt, createdAt);
      // Only the original caller can record an outcome; no restart API can reopen a dispatch.
      const complete = ({ state, providerMessageId } = {}) => {
        if (!['accepted', 'rejected', 'unconfirmed'].includes(state) ||
            (state === 'accepted' ? (typeof providerMessageId !== 'string' || !providerMessageId.trim() ||
              Buffer.byteLength(providerMessageId) > 512 || INVALID_TEXT.test(providerMessageId)) : providerMessageId !== undefined)) {
          throw failure('META_REPLY_JOURNAL_OUTCOME', 'Expected a validated reply outcome.');
        }
        return transaction(() => {
          const updatedAt = clock();
          const receipt = state === 'accepted' ? digest('receipt', id, providerMessageId) : null;
          if (finish.run(state, receipt, updatedAt, id).changes !== 1) {
            throw failure('META_REPLY_JOURNAL_FINALIZED', 'This reply attempt already has an outcome.');
          }
          return safe(id, state, createdAt, updatedAt);
        });
      };
      return { kind: 'claimed', attempt: safe(id, 'dispatching', createdAt, createdAt), complete };
    });
  }
  return Object.freeze({ claim, lookup });
}

module.exports = { createMetaInboxReplyStore };
