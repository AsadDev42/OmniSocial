'use strict';

/* Comments on the newest posts of a connected Facebook Page or Instagram professional account:
   read them, and answer, like, hide or delete one. Only official Graph API calls, and only when a person presses a button.
   Facebook Page: pages_read_engagement to read, pages_manage_engagement to act.
   Instagram Login: instagram_business_manage_comments for both. Instagram has no call for liking a comment. */

const crypto = require('node:crypto');
const { decryptToken, encryptToken } = require('./crypto-box');
const { memberRole, parseExpiry } = require('./connect-team');

const FB = 'https://graph.facebook.com/v21.0/';
const IG = 'https://graph.instagram.com/v27.0/';
const ROLES = ['editor', 'admin', 'owner'];
const ROW_ID = /^[1-9]\d{0,14}$/;
const NUMERIC = /^[1-9]\d{0,79}$/;
const OBJECT_ID = /^[1-9]\d{0,79}(?:_[1-9]\d{0,79})?$/;
const TOKEN = /^[A-Za-z0-9._~-]{10,2048}$/;
const REQUEST_ID = /^[A-Za-z0-9_-]{16,128}$/;
const BAD_TEXT = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u;
const MAX_BYTES = 1024 * 1024;
const POSTS = 10;
const COMMENTS = 20;
const TIMEOUT_MS = 12000;
const REMEMBER_MS = 15 * 60 * 1000;
const TEXT_MAX = { page: 8000, instagram: 2200 };
const NAME = { page: 'Facebook', instagram: 'Instagram' };

const PAGE_FIELDS = 'id,message,created_time,permalink_url,full_picture,shares,reactions.limit(0).summary(total_count),'
  + 'comments.limit(' + COMMENTS + ').order(reverse_chronological).filter(toplevel).summary(total_count)'
  + '{id,message,created_time,from{id,name},like_count,user_likes,is_hidden,comments.limit(5){id,message,created_time,from{id}}}';
const INSTAGRAM_FIELDS = 'id,owner{id},caption,media_type,timestamp,permalink,media_url,thumbnail_url,like_count,comments_count,'
  + 'comments.limit(' + COMMENTS + '){id,text,timestamp,username,like_count,hidden,replies{id,text,timestamp,username}}';

const fail = (status, code, message) => Object.assign(new Error(message), { status, code });

function kindOf(row) {
  if (row.platform === 'Facebook Page' && row.provider === 'facebook') return 'page';
  if (row.platform === 'Instagram' && row.provider === 'instagram-standalone') return 'instagram';
  return '';
}

/* Why this connection cannot be read, in words the owner can act on. Empty when it can. */
function issue(row, now) {
  const kind = kindOf(row);
  if (!kind) return row.platform === 'Instagram'
    ? 'Connect this account with Instagram Login to load its comments.'
    : 'Connect this Page with Facebook to load its comments.';
  if (row.disabled) return 'This account is switched off in Accounts.';
  if (row.status !== 'connected' || !row.access_token_enc || !NUMERIC.test(row.external_account_id || '')) return 'Connect this account again.';
  if (!['admin', 'owner'].includes(row.connection_role)) return 'A workspace owner or admin must connect this account again.';
  if (row.token_expires_at || kind === 'instagram') {
    const expiry = parseExpiry(row.token_expires_at);
    if (!expiry || expiry <= now) return 'The permission for this account has expired. Connect it again.';
  }
  const scopes = new Set(String(row.scopes || '').split(/[\s,]+/));
  const need = kind === 'page' ? ['pages_read_engagement'] : ['instagram_business_basic', 'instagram_business_manage_comments'];
  return need.every(s => scopes.has(s)) ? '' : 'Connect this account again and allow it to read and manage comments.';
}

function abilities(row) {
  if (kindOf(row) === 'instagram') return ['reply', 'comment', 'hide', 'delete'];
  return /(?:^|[\s,])pages_manage_engagement(?:$|[\s,])/.test(row.scopes || '') ? ['reply', 'comment', 'like', 'hide', 'delete'] : [];
}

const words = (value, max, token) => typeof value !== 'string' ? ''
  : [...value.replaceAll(token, '[redacted]').replace(/\r\n?/g, '\n').replace(new RegExp(BAD_TEXT.source, 'gu'), '')].slice(0, max).join('');
const whole = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
const when = value => {
  const at = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) ? new Date(value) : null;
  return at && Number.isFinite(at.getTime()) ? at.toISOString() : null;
};
function link(value, hosts, max, token) {
  if (typeof value !== 'string' || value.length > max || value.includes(token)) return '';
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password
      && hosts.some(h => url.hostname === h || url.hostname.endsWith('.' + h)) ? url.href : '';
  } catch { return ''; }
}

async function readJson(response) {
  if (!response?.body?.getReader) return null;
  const reader = response.body.getReader(), chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) { await reader.cancel().catch(() => {}); return null; }
      chunks.push(Buffer.from(value));
    }
  } finally { reader.releaseLock(); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return null; }
}

function registerMetaComments(app, db, {
  requireAuth, resolveWorkspaceFor, encryptionKey, fetchImpl = globalThis.fetch, now = () => new Date(), readLimit, actLimit,
}) {
  const base = '/api/workspaces/:workspaceId/post-comments/accounts';
  const refKey = crypto.createHmac('sha256', encryptionKey).update('omnisocial:post-comments:v1').digest();
  const select = `SELECT c.*, m.role AS connection_role FROM social_connections c
    LEFT JOIN workspace_members m ON m.workspace_id=c.workspace_id AND m.user_id=c.connected_by AND m.status='active'
    WHERE c.workspace_id=? AND c.platform IN ('Facebook Page','Instagram')`;
  const one = db.prepare(select + ' AND c.id=?');
  const all = db.prepare(select + ' ORDER BY c.id LIMIT 100');
  const clock = () => new Date(typeof now === 'function' ? now() : now);
  const state = row => JSON.stringify([row.external_account_id, row.access_token_enc, row.scopes, row.status, row.disabled, row.connection_role]);

  /* A reference is made here and only works for the same workspace, connection and account. It stays valid, so an
     older comment can still be answered later. */
  const pack = (scope, kind, id) => encryptToken(JSON.stringify([kind, scope.workspaceId, scope.row.id, scope.account, id]), refKey);
  function unpack(ref, scope, kind) {
    let value = null;
    if (typeof ref === 'string' && ref.length <= 1200) { try { value = JSON.parse(decryptToken(ref, refKey)); } catch { /* not ours */ } }
    if (!Array.isArray(value) || value[0] !== kind || value[1] !== scope.workspaceId || value[2] !== scope.row.id
        || value[3] !== scope.account || !OBJECT_ID.test(value[4] || '')) {
      throw fail(400, 'COMMENT_REF', 'This comment does not belong to the connected account. Load the comments again.');
    }
    return value[4];
  }

  function scopeOf(req, workspaceId) {
    const row = ROW_ID.test(req.params.connectionId) ? one.get(workspaceId, Number(req.params.connectionId)) : null;
    if (!row) throw fail(404, 'COMMENT_ACCOUNT', 'This account is not connected in this workspace.');
    const why = issue(row, clock());
    if (why) throw fail(409, 'COMMENT_SETUP', why);
    const token = decryptToken(row.access_token_enc, encryptionKey);
    if (!token || !TOKEN.test(token)) throw fail(409, 'COMMENT_SETUP', 'Connect this account again.');
    return { workspaceId, row, token, kind: kindOf(row), account: row.external_account_id, userId: req.userId, tokenVersion: req.tokenVersion, seen: state(row) };
  }
  /* Nothing is written after access was taken away or the connection was changed. */
  function recheck(scope) {
    const user = db.prepare('SELECT token_version FROM users WHERE id=?').get(scope.userId);
    if (!user || user.token_version !== scope.tokenVersion || !ROLES.includes(memberRole(db, scope.workspaceId, scope.userId)))
      throw fail(403, 'COMMENT_ACCESS', 'Your access to this workspace changed. Sign in again.');
    const row = one.get(scope.workspaceId, scope.row.id);
    if (!row || state(row) !== scope.seen) throw fail(409, 'COMMENT_ACCOUNT', 'The connection changed meanwhile. Try again.');
  }

  function refused(scope, status, error) {
    const code = Number(error?.code), site = NAME[scope.kind];
    if (status === 429 || [4, 17, 32, 613, 80001, 80002, 80006].includes(code)) return fail(429, 'COMMENT_LIMIT', site + ' asks to wait a moment. Try again in a few minutes.');
    if (code === 100 && Number(error?.error_subcode) === 33 || status === 404) return fail(410, 'COMMENT_GONE', 'This is not on ' + site + ' anymore, or the account has no access to it.');
    if ([10, 190, 200, 230, 283].includes(code) || status === 401 || status === 403) return fail(409, 'COMMENT_SETUP', site + ' refused this. Connect the account again and allow it to manage comments.');
    return fail(502, 'COMMENT_UPSTREAM', site + ' did not accept this. Try again later.');
  }
  async function graph(scope, method, path, params) {
    recheck(scope);
    const url = new URL((scope.kind === 'page' ? FB : IG) + path), read = method === 'GET';
    if (read) for (const [k, v] of Object.entries(params || {})) url.searchParams.set(k, String(v));
    let response, body;
    try {
      response = await fetchImpl(url.toString(), { method, redirect: 'error', signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { Authorization: 'Bearer ' + scope.token, Accept: 'application/json', ...(read || !params ? {} : { 'Content-Type': 'application/json' }) },
        ...(read || !params ? {} : { body: JSON.stringify(params) }) });
      body = await readJson(response);
    } catch {
      throw Object.assign(fail(502, 'COMMENT_UPSTREAM', NAME[scope.kind] + ' did not answer. Try again later.'), { unsure: true });
    }
    if (!response.ok || body?.error) throw Object.assign(refused(scope, response.status, body?.error), { unsure: response.status >= 500 && !body?.error });
    if (!body || typeof body !== 'object') throw Object.assign(fail(502, 'COMMENT_UPSTREAM', NAME[scope.kind] + ' sent an answer that cannot be read.'), { unsure: true });
    return body;
  }
  /* The saved token must still belong to the account it was saved for. */
  async function identify(scope) {
    const raw = await graph(scope, 'GET', 'me', { fields: scope.kind === 'page' ? 'id,name' : 'id,user_id,username' });
    const me = Array.isArray(raw.data) ? raw.data[0] : raw, id = String((scope.kind === 'page' ? me?.id : me?.user_id) || '');
    if (id !== scope.account) throw fail(409, 'COMMENT_SETUP', 'The saved permission belongs to another account. Connect this account again.');
    return words(scope.kind === 'page' ? me.name : me.username, 120, scope.token);
  }

  function pageRow(scope, p) {
    if (!OBJECT_ID.test(p?.id || '')) return null;
    const comments = (Array.isArray(p.comments?.data) ? p.comments.data : []).filter(c => OBJECT_ID.test(c?.id || '') && c.from?.id !== scope.account).map(c => ({
      id: c.id, ref: pack(scope, 'comment', c.id), sender: words(c.from?.name, 120, scope.token).trim(), text: words(c.message, 5000, scope.token),
      at: when(c.created_time), likes: whole(c.like_count), liked: c.user_likes === true, hidden: c.is_hidden === true,
      answers: (Array.isArray(c.comments?.data) ? c.comments.data : []).filter(a => a?.from?.id === scope.account)
        .map(a => ({ text: words(a.message, 5000, scope.token), at: when(a.created_time) })).filter(a => a.text.trim()),
    }));
    return { id: p.id, ref: pack(scope, 'post', p.id), text: words(p.message, 2000, scope.token), at: when(p.created_time),
      url: link(p.permalink_url, ['facebook.com'], 500, scope.token), picture: link(p.full_picture, ['fbcdn.net', 'facebook.com'], 2000, scope.token), video: false,
      likes: whole(p.reactions?.summary?.total_count), shares: p.shares ? whole(p.shares.count) : 0, total: whole(p.comments?.summary?.total_count), comments };
  }
  function instagramRow(scope, p, own) {
    const id = String(p?.id || '');
    if (!OBJECT_ID.test(id) || String(p.owner?.id || '') !== scope.account) return null;
    const mine = name => own && String(name || '').toLowerCase() === own.toLowerCase();
    const comments = (Array.isArray(p.comments?.data) ? p.comments.data : []).filter(c => OBJECT_ID.test(String(c?.id || '')) && !mine(c.username)).map(c => ({
      id: String(c.id), ref: pack(scope, 'comment', String(c.id)), sender: words(c.username, 120, scope.token).trim(), text: words(c.text, 5000, scope.token),
      at: when(c.timestamp), likes: whole(c.like_count), liked: false, hidden: c.hidden === true,
      answers: (Array.isArray(c.replies?.data) ? c.replies.data : []).filter(a => mine(a?.username))
        .map(a => ({ text: words(a.text, 5000, scope.token), at: when(a.timestamp) })).filter(a => a.text.trim()),
    }));
    const video = p.media_type === 'VIDEO';
    return { id, ref: pack(scope, 'post', id), text: words(p.caption, 2200, scope.token), at: when(p.timestamp),
      url: link(p.permalink, ['instagram.com'], 500, scope.token), picture: link(video ? p.thumbnail_url : p.media_url, ['cdninstagram.com', 'fbcdn.net'], 2000, scope.token), video,
      likes: whole(p.like_count), shares: null, total: whole(p.comments_count), comments };
  }

  /* The same button pressed twice, or sent again after a lost answer, never writes twice. */
  const done = new Map();
  function remembered(key) {
    const t = Date.now();
    for (const [k, v] of done) if (v.until <= t) done.delete(k);
    while (done.size > 2000) done.delete(done.keys().next().value);
    return done.get(key);
  }

  const handle = (limit, fn) => [requireAuth, ...(limit ? [limit] : []), async (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    try {
      if (Object.keys(req.query).length) throw fail(400, 'COMMENT_INPUT', 'This address takes no filters.');
      if (!ROW_ID.test(req.params.workspaceId)) throw fail(404, 'COMMENT_WORKSPACE', 'Workspace not found.');
      const ctx = resolveWorkspaceFor(req, res, 'editor', req.params.workspaceId);
      if (ctx) await fn(req, res, ctx.ws.id);
    } catch (error) {
      const known = typeof error?.code === 'string' && error.code.startsWith('COMMENT_');
      res.status(known ? error.status : 500).json(known ? { code: error.code, error: error.message } : { code: 'COMMENT_FAILED', error: 'The comments could not be handled. Try again.' });
    }
  }];

  app.get(base, ...handle(null, (req, res, workspaceId) => {
    res.json({ workspace_id: workspaceId, accounts: all.all(workspaceId).map(row => {
      const why = issue(row, clock());
      return { connection_id: row.id, platform: row.platform, account: words(row.handle || row.custom_name || '', 120, '\u0000').trim(),
        state: why ? 'setup_required' : 'ready', reason: why, can: why ? [] : abilities(row) };
    }) });
  }));

  app.get(base + '/:connectionId/latest', ...handle(readLimit, async (req, res, workspaceId) => {
    const scope = scopeOf(req, workspaceId), own = await identify(scope), page = scope.kind === 'page';
    const data = await graph(scope, 'GET', scope.account + (page ? '/published_posts' : '/media'), { fields: page ? PAGE_FIELDS : INSTAGRAM_FIELDS, limit: POSTS });
    if (!Array.isArray(data.data) || data.data.length > POSTS) throw fail(502, 'COMMENT_UPSTREAM', NAME[scope.kind] + ' sent an answer that cannot be read.');
    recheck(scope);
    res.json({ workspace_id: workspaceId, connection_id: scope.row.id, platform: scope.row.platform, account: words(scope.row.handle || own, 120, scope.token), can: abilities(scope.row),
      loaded_at: clock().toISOString(), posts: data.data.map(p => page ? pageRow(scope, p) : instagramRow(scope, p, own)).filter(Boolean) });
  }));

  app.post(base + '/:connectionId/actions', ...handle(actLimit, async (req, res, workspaceId) => {
    const input = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const { action, ref } = input, writes = action === 'reply' || action === 'comment';
    if (!['reply', 'comment', 'like', 'unlike', 'hide', 'unhide', 'delete'].includes(action)
        || Object.keys(input).some(k => !(writes ? ['action', 'ref', 'text', 'request_id'] : ['action', 'ref']).includes(k)))
      throw fail(400, 'COMMENT_INPUT', 'This action is not known.');
    const scope = scopeOf(req, workspaceId), site = NAME[scope.kind];
    if (!abilities(scope.row).includes(action.replace(/^un/, ''))) throw fail(409, 'COMMENT_SETUP', action === 'like' || action === 'unlike'
      ? site + ' does not let an app like a comment for this account.' : 'Connect this account again and allow it to manage comments.');
    const id = unpack(ref, scope, action === 'comment' ? 'post' : 'comment');
    if (!writes) {
      await identify(scope);
      const result = action === 'delete' ? await graph(scope, 'DELETE', id)
        : action === 'like' || action === 'unlike' ? await graph(scope, action === 'like' ? 'POST' : 'DELETE', id + '/likes')
        : await graph(scope, 'POST', id, scope.kind === 'page' ? { is_hidden: action === 'hide' } : { hide: action === 'hide' });
      if (result.success !== true) throw fail(502, 'COMMENT_UPSTREAM', site + ' did not confirm this. Check it there.');
      return res.json({ state: 'done', action });
    }
    const { text, request_id: requestId } = input;
    if (typeof text !== 'string' || !text.trim() || !text.isWellFormed() || BAD_TEXT.test(text) || typeof requestId !== 'string' || !REQUEST_ID.test(requestId))
      throw fail(400, 'COMMENT_INPUT', 'Write some plain text first.');
    if ([...text].length > TEXT_MAX[scope.kind]) throw fail(400, 'COMMENT_INPUT', site + ' allows ' + TEXT_MAX[scope.kind] + ' characters in a comment.');
    const key = scope.userId + ':' + workspaceId + ':' + requestId, intent = JSON.stringify([scope.row.id, action, id, text]), before = remembered(key);
    if (before) {
      if (before.intent !== intent) throw fail(409, 'COMMENT_INPUT', 'This request was already used for another text.');
      const out = await before.result;
      return res.status(out.status).json(out.body);
    }
    const send = (async () => {
      await identify(scope);
      try {
        const made = await graph(scope, 'POST', id + (scope.kind === 'instagram' && action === 'reply' ? '/replies' : '/comments'), { message: text });
        if (!OBJECT_ID.test(String(made.id || ''))) return { status: 202, body: { state: 'unconfirmed' } };
        return { status: 200, body: { state: 'sent', id: String(made.id) } };
      } catch (error) {
        if (error.unsure) return { status: 202, body: { state: 'unconfirmed' } };
        throw error;
      }
    })();
    done.set(key, { intent, result: send, until: Date.now() + REMEMBER_MS });
    try {
      const out = await send;
      res.status(out.status).json(out.body);
    } catch (error) { done.delete(key); throw error; } // refused, so the same text may be tried again
  }));
}

module.exports = { registerMetaComments };
