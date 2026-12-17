'use strict';

const crypto = require('node:crypto');
const { decryptToken, encryptToken } = require('./crypto-box');
const { memberRole, parseExpiry } = require('./connect-team');
const { createMetaInboxReplyStore } = require('./meta-inbox-reply-store');

const FB_GRAPH = 'https://graph.facebook.com/v21.0/';
const IG_GRAPH = 'https://graph.instagram.com/v27.0/';
const LINKED_IG_GRAPH = 'https://graph.facebook.com/v27.0/';
const IG_SCOPES = ['instagram_business_basic', 'instagram_business_manage_messages'];
const LINKED_IG_SCOPES = ['instagram_basic','instagram_manage_messages','pages_manage_metadata','pages_messaging'];
const IG_COMMENT_SCOPES = ['instagram_business_basic', 'instagram_business_manage_comments'];
const IG_COMMENTS_MODE = 'ig-owned-comments';
const IG_MEDIA_TYPES = { IMAGE: 'Photo', VIDEO: 'Video', CAROUSEL_ALBUM: 'Carousel' };
const IG_HISTORY_CAP = 20;
const IG_MESSAGE_FANOUT = 4;
const IG_DETAIL_MAX_BYTES = 32 * 1024;
const IG_HISTORY_NOTICE = 'Instagram provides details for the 20 newest messages only. Inactive message requests may not appear.';
const PAGE_SCOPES = ['pages_manage_metadata', 'pages_read_engagement', 'pages_messaging'];
const READ_ROLES = ['editor', 'admin', 'owner'];
const POSITIVE_ID = /^[1-9]\d{0,14}$/;
const PAGE_ID = /^[1-9]\d{0,79}$/;
const MESSENGER_MESSAGE_ID = /^[A-Za-z0-9_-][A-Za-z0-9._=$-]{0,239}$/;
const GRAPH_ID = /^[A-Za-z0-9_-][A-Za-z0-9._=-]{0,239}$/;
const TOKEN = /^[A-Za-z0-9._~-]{10,2048}$/;
const CIPHER = /^v1\.[A-Za-z0-9_-]{16}\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]+$/;
const MAX_BYTES = 256 * 1024;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 25;
const STANDARD_WINDOW_MS = 24 * 60 * 60 * 1000;
const INVALID_REPLY = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u;
const REFERENCE_MS = 15 * 60 * 1000;

function err(status, code, message) {
  return Object.assign(new Error(message), { status, code });
}
function isNativeInstagram(row) {
  return row.platform === 'Instagram' && row.provider === 'instagram-standalone';
}

function isLinkedInstagram(row) {
  return row.platform === 'Instagram' && row.provider === 'instagram';
}

function linkedPage(row) {
  let meta;
  try { meta = JSON.parse(row.extra_settings || '{}'); } catch { return null; }
  const id = meta?.meta_page_id;
  return typeof id === 'string' && PAGE_ID.test(id) && meta?.meta_page_messaging === true ? id : null;
}

function historyMeta(row) {
  if (isLinkedInstagram(row)) return {
    mode:'instagram_facebook_login', history_limit:IG_HISTORY_CAP,
    history_notice:'This read-only Inbox shows up to 20 Instagram message details. Open Instagram for older history.',
  };
  return isNativeInstagram(row) ? {
    mode: 'instagram_login', history_limit: IG_HISTORY_CAP, history_notice: IG_HISTORY_NOTICE,
  } : {};
}

function linkedSetupInstruction() {
  return 'Reconnect this professional account through Facebook Login and select the exact Facebook Page with Instagram Inbox access.';
}

function setupIssue(row, now, operation) {
  const instagram = isNativeInstagram(row);
  const comments = operation === IG_COMMENTS_MODE;
  if (comments && !instagram) return 'Owned post comments need a professional account connected with native Instagram Login.';
  if (isLinkedInstagram(row)) {
    if (row.disabled) return 'Enable this linked Instagram connection in Connections before reading messages.';
    if (!['admin','owner'].includes(row.connection_role)) return 'A workspace owner or admin must reconnect this linked Instagram account.';
    if (row.status !== 'connected' || !linkedPage(row) || !PAGE_ID.test(row.external_account_id || '') ||
        !row.access_token_enc) return linkedSetupInstruction();
    if (row.token_expires_at) {
      const expiry=parseExpiry(row.token_expires_at);
      if (!expiry || expiry <= now) return 'This linked Instagram authorization expired. ' + linkedSetupInstruction();
    }
    const scopes=new Set(String(row.scopes || '').split(/[\s,]+/));
    if (!LINKED_IG_SCOPES.every(scope=>scopes.has(scope))) return linkedSetupInstruction();
    return '';
  }
  if (row.platform === 'Instagram' && !instagram) {
    return 'Connect this professional account through Instagram Login or Facebook Login. Publishing-only providers cannot read Instagram messages.';
  }
  if (!instagram && row.provider !== 'facebook') return 'Connect this Page with native Facebook OAuth. Publishing-only providers cannot read Messenger.';
  if (row.status !== 'connected') return instagram
    ? 'Reconnect the professional account with Instagram Login.'
    : 'Reconnect this Facebook Page before reading Messenger.';
  if (row.disabled) return instagram ? 'Enable this Instagram Login connection in Connections.' : 'Enable this connection in Connections before reading Messenger.';
  if (!['admin', 'owner'].includes(row.connection_role)) return instagram
    ? 'A workspace owner or admin must reconnect this Instagram account.'
    : 'A workspace owner or admin must reconnect this Page.';
  if (!PAGE_ID.test(row.external_account_id || '') || !row.access_token_enc) return instagram
    ? 'Reconnect with Instagram Login so this workspace can verify the exact professional account.'
    : 'Reconnect and select the exact Facebook Page, not a personal Facebook account.';
  if (row.token_expires_at || instagram) {
    const expiry = parseExpiry(row.token_expires_at);
    if (!expiry || expiry <= now) return instagram
      ? 'The Instagram Login authorization expired or its expiry is unknown. Reconnect it in Connections.'
      : 'This Page authorization expired. Reconnect the account in Connections.';
  }
  const scopes = new Set(String(row.scopes || '').split(/[\s,]+/));
  if (!(instagram ? (comments ? IG_COMMENT_SCOPES : IG_SCOPES) : PAGE_SCOPES).every(scope => scopes.has(scope))) return instagram
    ? comments
      ? 'Reconnect with Instagram Login and grant Instagram Basic and Manage Comments.'
      : 'Reconnect with Instagram Login and grant Instagram Basic and Manage Messages.'
    : 'Reconnect this Page with Messenger access, including messaging, Page metadata, and engagement permissions.';
  return '';
}

function nativeTokenIssue(row) {
  if (isLinkedInstagram(row)) return linkedSetupInstruction();
  return isNativeInstagram(row)
    ? 'Reconnect this professional account. A native Instagram Login token is required.'
    : 'Reconnect this Page. A native Page token is required.';
}

function instagramTime(value) {
  const iso = time(value);
  if (iso) return iso;
  // Meta's examples include ISO dates and Unix timestamps.
  if (!(typeof value === 'number' || typeof value === 'string') || !/^\d{10}(?:\d{3})?$/.test(String(value))) return null;
  const stamp = Number(value) * (String(value).length === 10 ? 1000 : 1);
  return new Date(stamp).toISOString();
}

function cleanText(value, max, token = '') {
  if (typeof value !== 'string') return '';
  const text = token ? value.replaceAll(token, '[redacted]') : value;
  return [...text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u202A-\u202E\u2066-\u2069]/g, '')]
    .slice(0, max).join('');
}

function validGraphId(value, token) {
  return typeof value === 'string' && GRAPH_ID.test(value) && !value.includes(token);
}

// Messenger message IDs are evidence/receipts, never URL path segments.
function validMessengerMessageId(value, token) {
  return typeof value === 'string' && MESSENGER_MESSAGE_ID.test(value) && !value.includes(token);
}

function instagramId(value, token) {
  const id = typeof value === 'string' || Number.isSafeInteger(value) ? String(value) : '';
  return PAGE_ID.test(id) && !id.includes(token) ? id : '';
}

function instagramPermalink(value, token) {
  if (typeof value !== 'string' || value.length > 200 || value.includes(token)) return undefined;
  if (!/^https:\/\/(?:www\.)?instagram\.com\/(?:p|reel|tv)\/[A-Za-z0-9_-]{1,80}\/?$/.test(value)) return undefined;
  return value;
}

function time(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:?\d{2})$/.test(value)) return null;
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) ? parsed.toISOString() : null;
}

async function jsonCapped(response, maxBytes = MAX_BYTES) {
  if (!response?.body?.getReader) throw err(502, 'META_RESPONSE_INVALID', 'Meta returned an unreadable response. Try again.');
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        throw err(502, 'META_RESPONSE_TOO_LARGE', 'Meta returned more data than this inbox can safely display. Try a smaller page.');
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw err(502, 'META_RESPONSE_INVALID', 'Meta returned an unreadable response. Try again.'); }
}

function correlation(row) {
  return crypto.createHash('sha256').update(JSON.stringify([
    row.id, row.workspace_id, row.platform, row.provider, row.external_account_id,
    row.connected_by, row.connection_role, row.connected_at, row.status,
    row.disabled, row.scopes, row.token_expires_at, row.access_token_enc,
    ...(isLinkedInstagram(row) ? [linkedPage(row)] : []),
  ])).digest('hex');
}

function registerMetaInboxRead(app, db, {
  requireAuth, resolveWorkspaceFor, encryptionKey, fetchImpl = globalThis.fetch, now = () => new Date(),
  replyKey = null, replyLimit, instagramOwnedComments = false,
}) {
  const path = '/api/workspaces/:workspaceId/meta-inbox/accounts';
  const refKey = crypto.createHmac('sha256', encryptionKey).update('omnisocial:meta-inbox-read:v1').digest();
  const baseSelect = "SELECT c.*, m.role AS connection_role FROM social_connections c LEFT JOIN workspace_members m ON m.workspace_id=c.workspace_id AND m.user_id=c.connected_by AND m.status='active' WHERE c.workspace_id=? AND c.platform IN ('Facebook Page','Instagram')";
  const getConnection = db.prepare(baseSelect + ' AND c.id=?');
  const getConnections = db.prepare(baseSelect + ' ORDER BY c.id LIMIT 201');

  const currentTime = () => new Date(typeof now === 'function' ? now() : now);

  function pack(scope, kind, value, thread = '') {
    return encryptToken(JSON.stringify({
      scope: scope.fingerprint, user: scope.userId, kind, value, thread, expiry: Date.now() + REFERENCE_MS,
    }), refKey);
  }

  function unpack(raw, scope, kind, thread = '') {
    let decoded;
    if (typeof raw === 'string' && raw.length <= 1400 && CIPHER.test(raw)) {
      try { decoded = JSON.parse(decryptToken(raw, refKey)); } catch { /* no trusted payload */ }
    }
    if (!decoded || decoded.kind !== kind || decoded.scope !== scope.fingerprint || decoded.user !== scope.userId
        || decoded.thread !== thread || !Number.isFinite(decoded.expiry) || decoded.expiry <= Date.now()
        || typeof decoded.value !== 'string') {
      throw err(400, 'META_REFERENCE_STALE', kind.startsWith('ig-owned-')
        ? 'This post reference does not match the selected Instagram account or has expired. Refresh the post list.'
        : 'This inbox reference does not match the selected account or has expired. Refresh the conversation list.');
    }
    return decoded.value;
  }

  function query(req, allowed) {
    const params = new URL(req.originalUrl, 'http://local.invalid').searchParams;
    const keys = [...params.keys()];
    if (keys.some(key => !allowed.includes(key)) || keys.length !== new Set(keys).size) {
      throw err(400, 'META_QUERY_INVALID', 'Use only the inbox filters shown for this request.');
    }
    const limit = params.get('limit');
    if (limit !== null && (!/^\d{1,2}$/.test(limit) || Number(limit) < 1 || Number(limit) > MAX_LIMIT)) {
      throw err(400, 'META_QUERY_INVALID', 'Choose an inbox page size from 1 to 25.');
    }
    return { limit: limit === null ? DEFAULT_LIMIT : Number(limit), cursor: params.get('cursor') };
  }

  function securityScope(req, res) {
    if (!POSITIVE_ID.test(req.params.workspaceId)) throw err(404, 'META_WORKSPACE_NOT_FOUND', 'Workspace not found.');
    const ctx = resolveWorkspaceFor(req, res, 'editor', req.params.workspaceId);
    return ctx ? ctx.ws.id : null;
  }

  function connectionScope(req, workspaceId, operation) {
    if (!POSITIVE_ID.test(req.params.connectionId)) throw err(404, 'META_CONNECTION_NOT_FOUND', 'Connection not found in this workspace.');
    const row = getConnection.get(workspaceId, Number(req.params.connectionId));
    if (!row) throw err(404, 'META_CONNECTION_NOT_FOUND', 'Connection not found in this workspace.');
    const issue = setupIssue(row, currentTime(), operation);
    if (issue) throw err(409, 'META_SETUP_REQUIRED', issue);
    const token = decryptToken(row.access_token_enc, encryptionKey);
    if (!token || !TOKEN.test(token)) throw err(409, 'META_SETUP_REQUIRED', nativeTokenIssue(row));
    return { workspaceId, row, token, fingerprint: correlation(row), userId: req.userId, tokenVersion: req.tokenVersion, operation };
  }

  function recheck(scope) {
    const user = db.prepare('SELECT token_version FROM users WHERE id=?').get(scope.userId);
    if (!user || user.token_version !== scope.tokenVersion
        || !READ_ROLES.includes(memberRole(db, scope.workspaceId, scope.userId))) {
      throw err(403, 'META_ACCESS_CHANGED', 'Your workspace access changed. Sign in again or return to the workspace list.');
    }
    const current = getConnection.get(scope.workspaceId, scope.row.id);
    if (!current || setupIssue(current, currentTime(), scope.operation) || correlation(current) !== scope.fingerprint) {
      throw err(409, 'META_CONNECTION_CHANGED', scope.row.platform === 'Instagram'
        ? 'The Instagram connection changed. Refresh the account list before trying again.'
        : 'The Page connection changed. Refresh the account list before trying again.');
    }
  }

  async function graph(scope, graphPath, params, signal, maxBytes = MAX_BYTES) {
    recheck(scope);
    const instagram = isNativeInstagram(scope.row);
    const linked = isLinkedInstagram(scope.row);
    const url = new URL((instagram ? IG_GRAPH : linked ? LINKED_IG_GRAPH : FB_GRAPH) + graphPath);
    for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));
    let response;
    try {
      response = await fetchImpl(url.toString(), {
        method: 'GET', headers: { Authorization: 'Bearer ' + scope.token, Accept: 'application/json' },
        redirect: 'error', signal,
      });
      if (response.status === 429) {
        throw err(429, 'META_RATE_LIMITED', 'Meta is limiting inbox reads right now. Wait a moment before refreshing.');
      }
      const body = await jsonCapped(response, maxBytes);
      recheck(scope);
      if (!response.ok || body?.error) {
        const code = Number(body?.error?.code);
        if ([4, 17, 613, 80006].includes(code)) throw err(429, 'META_RATE_LIMITED', 'Meta is limiting inbox reads right now. Wait a moment before refreshing.');
        if ([10, 190, 200, 230].includes(code) || [401, 403].includes(response.status)) {
          throw err(409, 'META_SETUP_REQUIRED', instagram
            ? scope.operation === IG_COMMENTS_MODE
              ? 'Meta refused this comments read. Check Manage Comments permission or reconnect with Instagram Login.'
              : 'Meta refused this Instagram inbox. Reconnect with native Instagram Login and grant Manage Messages.'
            : linked ? 'Meta refused this linked Instagram inbox. Check the linked Page, app approval and granted permissions.'
            : 'Meta refused this Page inbox. Reconnect with a Page token, Messenger access and the right Page permissions.');
        }
        throw err(502, 'META_UPSTREAM_ERROR', 'Meta could not return the inbox. Try refreshing later.');
      }
      return body;
    } catch (error) {
      if (typeof error?.code === 'string' && error.code.startsWith('META_') && Number.isInteger(error.status)) throw error;
      throw err(502, 'META_UPSTREAM_ERROR', 'Meta could not return the inbox. Try refreshing later.');
    }
  }

  async function verifyPage(scope, signal) {
    const identity = await graph(scope, 'me', { fields: 'id' }, signal);
    if (identity?.id !== scope.row.external_account_id) {
      throw err(409, 'META_SETUP_REQUIRED', 'The saved token does not identify this Facebook Page. Reconnect and select that Page.');
    }
  }

  async function verifyInstagram(scope, signal) {
    const fields = scope.operation === IG_COMMENTS_MODE ? 'id,user_id' : 'id,user_id,username';
    const raw = await graph(scope, 'me', { fields }, signal);
    const identity = Array.isArray(raw?.data) ? (raw.data.length === 1 ? raw.data[0] : null) : raw;
    const professionalId = instagramId(identity?.user_id, scope.token);
    if (!professionalId || professionalId !== scope.row.external_account_id) {
      throw err(409, 'META_SETUP_REQUIRED', 'The Instagram token does not identify the selected professional account. Reconnect with Instagram Login.');
    }
    const appScopedId = typeof identity?.id === 'string' || Number.isSafeInteger(identity?.id) ? String(identity.id) : '';
    return PAGE_ID.test(appScopedId) ? appScopedId : '';
  }

  async function verifyLinkedInstagram(scope, signal) {
    const page = linkedPage(scope.row);
    const identity = await graph(scope, 'me', { fields: 'id,instagram_business_account{id}' }, signal);
    if (identity?.id !== page || identity?.instagram_business_account?.id !== scope.row.external_account_id) {
      throw err(409, 'META_SETUP_REQUIRED', 'The Page credential does not identify the saved Page and Instagram account. Reconnect the exact pair.');
    }
    return page;
  }

  function linkedContact(scope, participants) {
    if (participants?.paging?.next || !Array.isArray(participants?.data) || participants.data.length !== 2 ||
        participants.data.filter(p=>p?.id===scope.row.external_account_id).length!==1 ||
        participants.data.some(p=>!validGraphId(p?.id,scope.token))) return null;
    return participants.data.find(p=>p.id!==scope.row.external_account_id);
  }

  async function instagramMessages(scope, thread, limit) {
    const controller = new AbortController();
    const signal = AbortSignal.any([AbortSignal.timeout(10000), controller.signal]);
    try {
      const linked = isLinkedInstagram(scope.row);
      let appScopedId = '';
      if (linked) await verifyLinkedInstagram(scope, signal);
      else appScopedId = await verifyInstagram(scope, signal);
      const envelope = await graph(scope, encodeURIComponent(thread), {
        fields: linked ? 'id,participants{id},messages{id,created_time}' : 'messages',
      }, signal);
      const contact = linked ? linkedContact(scope,envelope?.participants) : null;
      if (envelope?.id !== thread || !Array.isArray(envelope?.messages?.data) || (linked && !contact)) {
        throw err(502, 'META_RESPONSE_INVALID', 'Instagram returned a different conversation or an unexpected history format.');
      }
      const references = envelope.messages.data.map(row => {
        const createdAt = instagramTime(row?.created_time);
        if (!(linked ? validMessengerMessageId(row?.id, scope.token) : validGraphId(row?.id, scope.token)) || !createdAt) {
          throw err(502, 'META_RESPONSE_INVALID', 'Instagram did not provide the message dates needed to identify the most recent history.');
        }
        return { id: row.id, created_at: createdAt };
      });
      references.sort((left, right) => Date.parse(right.created_at) - Date.parse(left.created_at));
      const selected = [...new Set(references.map(row => row.id))].slice(0, limit);
      const ownIds = new Set([scope.row.external_account_id, appScopedId].filter(Boolean));
      const messages = [];
      for (let offset = 0; offset < selected.length; offset += IG_MESSAGE_FANOUT) {
        const batch = await Promise.all(selected.slice(offset, offset + IG_MESSAGE_FANOUT).map(async id => {
          const detail = await graph(scope, encodeURIComponent(id), { fields: 'id,created_time,from,to,message' }, signal, IG_DETAIL_MAX_BYTES);
          if (detail?.id !== id) {
            throw err(502, 'META_RESPONSE_INVALID', 'Instagram returned a different message than this conversation listed.');
          }
          const from = validGraphId(detail.from?.id, scope.token) ? detail.from.id : '';
          if (linked) {
            const own = scope.row.external_account_id;
            const destination = Array.isArray(detail.to?.data) && detail.to.data.length === 1 ? detail.to.data[0]?.id : '';
            if (!((from === own && destination === contact.id) || (from === contact.id && destination === own))) {
              throw err(502,'META_RESPONSE_INVALID','Instagram did not confirm the participants for a message in this conversation.');
            }
          }
          return {
            id, text: cleanText(detail.message, 4000, scope.token),
            direction: !from ? 'unknown' : ownIds.has(from) ? 'outgoing' : 'incoming',
            sender_label: cleanText(detail.from?.username, 120, scope.token), created_at: instagramTime(detail.created_time),
          };
        }));
        messages.push(...batch);
      }
      recheck(scope);
      return messages;
    } catch (error) {
      controller.abort();
      throw error;
    }
  }

  function validatedProviderRows(data, limit) {
    if (!Array.isArray(data?.data) || data.data.length > limit) {
      throw err(502, 'META_RESPONSE_INVALID', 'Meta returned an unexpected inbox format. No partial page was shown.');
    }
    return data.data;
  }

  function nextPage(data, scope, kind, thread, used, nonEmpty) {
    const after = data.paging?.cursors?.after;
    // Never follow Meta's raw next URL, use a bounded provider cursor only.
    const canPage = nonEmpty && typeof data.paging?.next === 'string' && data.paging.next.length > 0
      && typeof after === 'string' && /^[A-Za-z0-9._~+\/=-]{1,512}$/.test(after)
      && after !== used && !after.includes(scope.token);
    return canPage ? pack(scope, kind, after, thread) : null;
  }

  function responsePage(data, scope, kind, thread, used, limit, rows) {
    validatedProviderRows(data, limit);
    if (rows.some(row => !row)) {
      throw err(502, 'META_RESPONSE_INVALID', 'Meta returned an unexpected inbox format. No partial page was shown.');
    }
    return { rows: [...new Map(rows.map(row => [row.id, row])).values()],
      next_cursor: nextPage(data, scope, kind, thread, used, rows.length > 0) };
  }

  function respond(handler) {
    return [requireAuth, async (req, res) => {
      res.set('Cache-Control', 'private, no-store');
      try {
        const workspaceId = securityScope(req, res);
        if (workspaceId) await handler(req, res, workspaceId);
      } catch (error) {
        const known = typeof error?.code === 'string' && error.code.startsWith('META_') && Number.isInteger(error.status);
        res.status(known ? error.status : 500).json(known
          ? { code: error.code, error: error.message }
          : { code: 'META_INBOX_FAILED', error: 'Could not load the connected inbox.' });
      }
    }];
  }

  if (replyKey) {
    const journal = createMetaInboxReplyStore(db, { key: replyKey, now: currentTime });
    const replyPath = path + '/:connectionId/conversations/:threadRef/reply';
    const sendReply = async (req, res, workspaceId) => {
      query(req, []);
      const input = req.body;
      if (!input || typeof input !== 'object' || Array.isArray(input)
          || Object.keys(input).length !== 2 || typeof input.text !== 'string'
          || !input.text.trim() || [...input.text].length > 2000 || !input.text.isWellFormed()
          || INVALID_REPLY.test(input.text) || typeof input.request_id !== 'string'
          || !/^[a-zA-Z0-9_-]{16,128}$/.test(input.request_id)) {
        throw err(400, 'META_REPLY_INPUT', 'Enter up to 2,000 characters and use the original reply request ID.');
      }
      const scope = connectionScope(req, workspaceId);
      if (scope.row.platform !== 'Facebook Page' || scope.row.provider !== 'facebook') {
        throw err(409, 'META_REPLY_MODE', 'Connected replies are only available for eligible Facebook Pages.');
      }
      const thread = unpack(req.params.threadRef, scope, 'open-thread');
      if (!validGraphId(thread, scope.token)) throw err(400, 'META_REFERENCE_STALE', 'Choose a conversation from this account.');
      const key = { workspaceId, actorUserId: scope.userId, pageId: scope.row.external_account_id,
        threadId: thread, text: input.text, idempotencyKey: input.request_id };
      function outcome(attempt) {
        recheck(scope);
        return res.status(attempt.state === 'unconfirmed' ? 202 : 200).json({
          workspace_id: workspaceId, connection_id: scope.row.id, conversation_id: thread,
          attempt_id: attempt.id, state: attempt.state, delivered: null,
        });
      }
      function existing(found) {
        if (found?.kind === 'conflict') throw err(409, 'META_REPLY_KEY_REUSED', 'This request ID belongs to a different reply.');
        if (found?.kind === 'blocked') throw err(409, 'META_REPLY_HELD', 'An identical reply is unconfirmed. Check Messenger before sending again.');
        return found?.kind === 'replay' ? outcome(found.attempt) : null;
      }
      recheck(scope);
      const prior = journal.lookup(key);
      if (prior) return existing(prior);
      const signal = AbortSignal.timeout(10000);
      await verifyPage(scope, signal);
      const identity = await graph(scope, encodeURIComponent(thread), { fields: 'id,participants{id},is_owner' }, signal);
      const participants = identity?.participants?.data;
      if (identity?.id !== thread || identity?.is_owner === false || identity?.participants?.paging?.next
          || !Array.isArray(participants) || participants.length !== 2
          || participants.filter(p => p?.id === key.pageId).length !== 1) {
        throw err(409, 'META_REPLY_THREAD', 'Cannot verify the exact Page and recipient for this conversation.');
      }
      const recipient = participants.find(p => p?.id !== key.pageId)?.id;
      if (typeof recipient !== 'string' || !PAGE_ID.test(recipient))
        throw err(409, 'META_REPLY_THREAD', 'Cannot verify the exact Page-scoped recipient.');
      const history = await graph(scope, encodeURIComponent(thread) + '/messages', {
        fields: 'id,created_time,from{id}', limit: DEFAULT_LIMIT,
      }, signal);
      if (!Array.isArray(history?.data) || history.data.length > DEFAULT_LIMIT)
        throw err(502, 'META_RESPONSE_INVALID', 'Messenger did not return a usable recent message page.');
      const instant = currentTime().getTime();
      let inbound = -Infinity;
      for (const message of history.data) {
        if (message?.from?.id !== recipient || !validMessengerMessageId(message.id, scope.token)) continue;
        const created = time(message.created_time);
        if (!created) continue;
        const day = message.created_time.slice(0, 10);
        const calendarDay = new Date(day + 'T00:00:00Z');
        if (!Number.isFinite(calendarDay.getTime()) || calendarDay.toISOString().slice(0, 10) !== day) continue;
        const stamp = Date.parse(created);
        if (stamp <= instant && stamp > inbound) inbound = stamp;
      }
      function verifyWindow() {
        const age = currentTime().getTime() - inbound;
        if (!(age >= 0 && age < STANDARD_WINDOW_MS))
          throw err(409, 'META_REPLY_WINDOW', 'No verified inbound message is within the 24-hour reply window.');
      }
      verifyWindow();
      recheck(scope);
      const claim = journal.claim(key);
      if (claim.kind !== 'claimed') return existing(claim);
      try {
        recheck(scope);
        verifyWindow();
      } catch (error) {
        claim.complete({ state: 'rejected' }); // No provider request was started.
        throw error;
      }
      let result = { state: 'unconfirmed' };
      try {
        const response = await fetchImpl(FB_GRAPH + key.pageId + '/messages', {
          method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
          headers: { Authorization: 'Bearer ' + scope.token, Accept: 'application/json', 'Content-Type': 'application/json' },
          body: JSON.stringify({ recipient: { id: recipient }, messaging_type: 'RESPONSE', message: { text: input.text } }),
        });
        const receipt = await jsonCapped(response, 16 * 1024);
        if (response.ok && !receipt?.error && receipt?.recipient_id === recipient && validMessengerMessageId(receipt?.message_id, scope.token)) {
          result = { state: 'accepted', providerMessageId: receipt.message_id };
        }
        // Any response without exact acceptance remains held; no automatic retry.
      } catch { /* transport may have failed after handing the message to Meta */ }
      const attempt = claim.complete(result);
      return outcome(attempt);
    };
    const [authenticate, handler] = respond(sendReply);
    app.post(replyPath, authenticate, ...(replyLimit ? [replyLimit] : []), handler);
  }

  if (instagramOwnedComments) {
    const mediaPath = path + '/:connectionId/owned-media';
    app.get(mediaPath, ...respond(async (req, res, workspaceId) => {
      const { limit, cursor } = query(req, ['limit', 'cursor']);
      const scope = connectionScope(req, workspaceId, IG_COMMENTS_MODE);
      const kind = 'ig-owned-media-page';
      const after = cursor === null ? null : unpack(cursor, scope, kind);
      const signal = AbortSignal.timeout(10000);
      await verifyInstagram(scope, signal);
      const professionalId = scope.row.external_account_id;
      const data = await graph(scope, professionalId + '/media', {
        fields: 'id,owner{id},caption,media_type,timestamp,permalink', limit, ...(after ? { after } : {}),
      }, signal);
      const rows = validatedProviderRows(data, limit);
      const media = new Map();
      const unverified = new Set();
      for (const row of rows) {
        const id = instagramId(row?.id, scope.token);
        if (!id) throw err(502, 'META_RESPONSE_INVALID', 'Instagram did not return a usable post list.');
        if (instagramId(row.owner?.id, scope.token) !== professionalId) {
          unverified.add(id);
          continue;
        }
        const mediaType = typeof row.media_type === 'string' && Object.hasOwn(IG_MEDIA_TYPES, row.media_type) ? row.media_type : null;
        const media_key = crypto.createHmac('sha256', refKey)
          .update(JSON.stringify(['ig-owned-media-key', scope.fingerprint, scope.userId, id])).digest('hex');
        media.set(id, {
          media_key, media_ref: pack(scope, 'ig-owned-media-ref', id),
          label: cleanText(row.caption, 160, scope.token).trim() || (mediaType ? IG_MEDIA_TYPES[mediaType] : 'Instagram post'),
          media_type: mediaType, published_at: time(row.timestamp), permalink: instagramPermalink(row.permalink, scope.token),
        });
      }
      for (const id of unverified) media.delete(id);
      recheck(scope);
      res.json({
        workspace_id: workspaceId, connection_id: scope.row.id, media: [...media.values()],
        unverified_media: unverified.size, next_cursor: nextPage(data, scope, kind, '', after, rows.length > 0),
      });
    }));

    app.get(mediaPath + '/:mediaRef/comments', ...respond(async (req, res, workspaceId) => {
      const { limit, cursor } = query(req, ['limit', 'cursor']);
      const scope = connectionScope(req, workspaceId, IG_COMMENTS_MODE);
      const mediaRef = req.params.mediaRef;
      const mediaId = unpack(mediaRef, scope, 'ig-owned-media-ref');
      if (!instagramId(mediaId, scope.token)) {
        throw err(400, 'META_REFERENCE_STALE', 'Choose a post from this Instagram account.');
      }
      const kind = 'ig-owned-comments-page';
      const after = cursor === null ? null : unpack(cursor, scope, kind, mediaId);
      const signal = AbortSignal.timeout(10000);
      await verifyInstagram(scope, signal);
      const owned = await graph(scope, mediaId, { fields: 'id,owner{id}' }, signal, IG_DETAIL_MAX_BYTES);
      if (instagramId(owned?.id, scope.token) !== mediaId
          || instagramId(owned?.owner?.id, scope.token) !== scope.row.external_account_id) {
        throw err(409, 'META_MEDIA_NOT_OWNED', 'Instagram could not confirm ownership of this post. Refresh the post list.');
      }
      const data = await graph(scope, mediaId + '/comments', {
        fields: 'id,text,timestamp,from{username}', limit, ...(after ? { after } : {}),
      }, signal);
      const comments = validatedProviderRows(data, limit).map(row => {
        const id = instagramId(row?.id, scope.token);
        if (!id) return null;
        return {
          id, author_label: cleanText(row.from?.username, 120, scope.token).trim() || 'Instagram user',
          text: cleanText(row.text, 4000, scope.token), created_at: time(row.timestamp),
        };
      });
      const page = responsePage(data, scope, kind, mediaId, after, limit, comments);
      recheck(scope);
      res.json({ workspace_id: workspaceId, connection_id: scope.row.id, media_ref: mediaRef,
        comments: page.rows, next_cursor: page.next_cursor });
    }));
  }

  app.get(path, ...respond((req, res, workspaceId) => {
    query(req, []);
    const rows = getConnections.all(workspaceId);
    const accounts = rows.slice(0, 200).map(row => {
      const issue = setupIssue(row, currentTime());
      const unreadable = !issue && !TOKEN.test(decryptToken(row.access_token_enc, encryptionKey) || '');
      let commentsInfo;
      if (instagramOwnedComments && isNativeInstagram(row)) {
        const reason = setupIssue(row, currentTime(), IG_COMMENTS_MODE)
          || (!TOKEN.test(decryptToken(row.access_token_enc, encryptionKey) || '') ? nativeTokenIssue(row) : '');
        commentsInfo = reason ? { state: 'setup_required', reason } : { state: 'available' };
      }
      return {
        connection_id: row.id, platform: row.platform,
        ...(commentsInfo ? { owned_media_comments: commentsInfo } : {}),
        label: cleanText(row.custom_name || row.handle || row.platform, 120),
        state: issue || unreadable ? 'setup_required' : 'ready',
        reason: issue || (unreadable ? nativeTokenIssue(row) : isNativeInstagram(row)
          ? 'The professional account identity is checked with Instagram before reading.'
          : isLinkedInstagram(row) ? 'The Page and professional account identities are checked with Meta before reading.'
          : 'The Page identity is checked with Meta before reading.'),
        ...historyMeta(row),
      };
    });
    res.json({ workspace_id: workspaceId, accounts, accounts_truncated: rows.length > 200 });
  }));

  app.get(path + '/:connectionId/conversations', ...respond(async (req, res, workspaceId) => {
    const { limit, cursor } = query(req, ['limit', 'cursor']);
    const scope = connectionScope(req, workspaceId);
    const after = cursor === null ? null : unpack(cursor, scope, 'conversation-page');
    const signal = AbortSignal.timeout(10000);
    const instagram = isNativeInstagram(scope.row);
    const linked = isLinkedInstagram(scope.row);
    let identity = scope.row.external_account_id;
    if (linked) identity = await verifyLinkedInstagram(scope, signal);
    else if (instagram) await verifyInstagram(scope, signal);
    else await verifyPage(scope, signal);
    const data = await graph(scope, identity + '/conversations', {
      platform: linked ? 'INSTAGRAM' : instagram ? 'instagram' : 'MESSENGER',
      fields: linked ? 'id,updated_time,participants{id,username}' : instagram ? 'id,updated_time' : 'id,updated_time,participants{id,name}',
      limit, ...(after ? { after } : {}),
    }, signal);
    const threads = Array.isArray(data?.data) && data.data.length <= limit ? data.data.map(row => {
      if (!validGraphId(row?.id, scope.token)) return null;
      const participants = Array.isArray(row.participants?.data) ? row.participants.data.slice(0, 10) : [];
      const other = linked ? linkedContact(scope,row.participants)
        : participants.find(p => validGraphId(p?.id, scope.token) && p.id !== scope.row.external_account_id);
      if (linked && !other) return null;
      return {
        id: row.id, thread_ref: pack(scope, 'open-thread', row.id),
        label: linked ? (cleanText(other?.username,120,scope.token) || 'Instagram conversation')
          : instagram ? 'Instagram conversation' : (cleanText(other?.name, 120, scope.token) || 'Messenger conversation'),
        updated_at: (instagram || linked) ? instagramTime(row.updated_time) : time(row.updated_time),
      };
    }) : [];
    const page = responsePage(data, scope, 'conversation-page', '', after, limit, threads);
    res.json({ workspace_id: workspaceId, connection_id: scope.row.id, platform: scope.row.platform, conversations: page.rows, next_cursor: page.next_cursor, ...historyMeta(scope.row) });
  }));

  app.get(path + '/:connectionId/conversations/:threadRef/messages', ...respond(async (req, res, workspaceId) => {
    const { limit, cursor } = query(req, ['limit', 'cursor']);
    const scope = connectionScope(req, workspaceId);
    const thread = unpack(req.params.threadRef, scope, 'open-thread');
    if (!validGraphId(thread, scope.token)) throw err(400, 'META_REFERENCE_STALE', 'Choose a conversation from this account.');
    if (isNativeInstagram(scope.row) || isLinkedInstagram(scope.row)) {
      if (cursor !== null) throw err(400, 'META_QUERY_INVALID', 'Instagram does not provide older message details for this conversation.');
      const messageLimit = Math.min(limit, IG_HISTORY_CAP);
      const messages = await instagramMessages(scope, thread, messageLimit);
      return res.json({
        workspace_id: workspaceId, connection_id: scope.row.id, platform: scope.row.platform, conversation_id: thread,
        messages, next_cursor: null, message_limit: messageLimit, ...historyMeta(scope.row),
      });
    }
    const after = cursor === null ? null : unpack(cursor, scope, 'message-page', thread);
    const signal = AbortSignal.timeout(10000);
    await verifyPage(scope, signal);
    const data = await graph(scope, encodeURIComponent(thread) + '/messages', {
      fields: 'id,message,created_time,from{id,name}', limit, ...(after ? { after } : {}),
    }, signal);
    const messages = Array.isArray(data?.data) && data.data.length <= limit ? data.data.map(row => {
      if (!validMessengerMessageId(row?.id, scope.token)) return null;
      const sender = validGraphId(row.from?.id, scope.token) ? row.from.id : '';
      return {
        id: row.id, text: cleanText(row.message, 4000, scope.token),
        direction: !sender ? 'unknown' : sender === scope.row.external_account_id ? 'outgoing' : 'incoming',
        sender_label: cleanText(row.from?.name, 120, scope.token), created_at: time(row.created_time),
      };
    }) : [];
    const page = responsePage(data, scope, 'message-page', thread, after, limit, messages);
    res.json({ workspace_id: workspaceId, connection_id: scope.row.id, platform: scope.row.platform, conversation_id: thread, messages: page.rows, next_cursor: page.next_cursor, ...(replyKey ? { reply_available: true } : {}) });
  }));
}

module.exports = { registerMetaInboxRead };
