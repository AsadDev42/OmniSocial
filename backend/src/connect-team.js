const { rollbackIfActive } = require('./sqlite-transactions');
const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
// Social connections (aik baar connect, marzi se disconnect) + Team workspaces
// Usool:
// - OAuth token kabhi frontend ko wapis nahi jata, database mein AES-256-GCM encrypted hai
// - BulkPublish mode mein asal OAuth token BulkPublish ke paas rehta hai, hum sirf
//   provider reference (external account id) save karte hain, token humaray paas ata hi nahi
// - Disconnect par token foran delete, status disconnected, audit log mein entry
// - Token expire ho to refresh hook chalta hai; refresh na ho sakay to sirf usi
//   account par reconnect_needed lagta hai, baqi accounts chaltay rehtay hain
const crypto = require('crypto');
const dns = require('node:dns');
const { bulkpublishPlatform, directPublishPlatform, karachiNowString } = require('./scheduler');
const { encryptToken, decryptToken, hashState } = require('./crypto-box');
const {
  DIRECT_PUBLISH_CAPABILITIES,
  SUPPORTED_DIRECT_PLATFORMS,
  validateDirectPublishConfig,
  verifyPublicDnsHost,
} = require('./direct-publishers');
const {
  PLATFORM_NAMES,
  getChannelSpec,
  getCatalogPayload,
  normalizeChannelId,
  normalizePlatformName,
} = require('./channels/registry');
const { testNostrConnection, decodeNsec } = require('./channels/adapters/nostr');
const { syncInfo, syncSupported } = require('./connection-sync');
const { closeShareSets } = require('./share-sets');

const PLATFORMS = PLATFORM_NAMES;
// Cycle 39 (940): @instagram / instagram.com platform hai aur
// profile link se asal handle nikalta hai, sirf maloom host se
const normPlatform39 = (v) => {
  const dom = { 'instagram.com': 'instagram', 'facebook.com': 'facebook',
    'fb.com': 'fb', 'linkedin.com': 'linkedin', 'youtube.com': 'youtube',
    'youtu.be': 'youtube', 'tiktok.com': 'tiktok', 'x.com': 'x',
    'twitter.com': 'twitter', 'threads.net': 'threads',
    'pinterest.com': 'pinterest', 'snapchat.com': 'snapchat',
    'whatsapp.com': 'whatsapp', 'telegram.org': 'telegram', 't.me': 'telegram',
    'discord.com': 'discord', 'reddit.com': 'reddit', 'bsky.app': 'bluesky',
    'mastodon.social': 'mastodon', 'tumblr.com': 'tumblr' };
  let pre = String(v || '').trim().toLowerCase().replace(/^@+/, '').replace(/\.+$/, '');
  pre = pre.replace(/^https?:\/\//, '').replace(/^www\./, ''); // Cycle 40 (962)
  if (Object.hasOwn(dom, pre.split('/')[0])) pre = pre.split('/')[0];
  if (Object.hasOwn(dom, pre)) pre = dom[pre];
  return pre.replace(/[()]/g, ' ').replace(/[\s\-_/]+/g, ' ').trim();
};
const ROLES = ['owner', 'admin', 'editor', 'viewer'];
const ROLE_RANK = { viewer: 1, editor: 2, admin: 3, owner: 4 };
const PROVIDERS = ['bulkpublish', 'upload-post', 'manual'];
// Env naam ka saaf usool (issue 76): upload-post -> UPLOAD_POST_*
// Cycle 8 (240): jis URL par key/token jata hai wo https ho (localhost
// test ke liye chalta hai), http par secret saaf safar nahi karta
const secretUrlOk = (url) => {
  try { const u = new URL(url);
    // Cycle 12 (333): password wala URL secret bhejne ke liye nahi chalta
    return !u.username && !u.password
      && (u.protocol === 'https:'
        || (u.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname))); // Cycle 30 (769): IPv6 localhost bhi local hai
  } catch { return false; }
};
// Cycle 10 (275): rastay/body wala id '0x1' ya true se record 1 nahi khulta
const strictId = (v) => {
  if (typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 1000000000) return v;
  if (typeof v === 'string' && /^\d+$/.test(v)) {
    const n = Number(v);
    if (n >= 1 && n <= 1000000000) return n;
  }
  return null;
};
// Cycle 11 (302): provider ka jawab be-had bara ho to pehle had check
// Cycle 22 (594): handle/naam ki had grapheme par hai, emoji
// do character nahi gina jata (baqi API jaisa hisaab)
const gCount = (s) => {
  if (String(s).length > 1920) return 999; // Cycle 28 (713)
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter
    ? new Intl.Segmenter('ur', { granularity: 'grapheme' }) : null;
  return seg ? [...seg.segment(String(s))].length : [...String(s)].length;
};
async function readJsonCapped(res) {
  // Cycle 24 (631): asal jawab stream mein had tak parha jata hai,
  // poora bara jawab pehle memory mein nahi ata
  if (res && res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader(); const chunks = []; let total = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > 1000000) {
          await reader.cancel().catch(() => {});
          throw new Error('The provider response is too large');
        }
        chunks.push(Buffer.from(value));
      }
    } finally { reader.releaseLock(); }
    try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return {}; }
  }
  if (res && typeof res.text === 'function') {
    const txt = await res.text();
    if (txt.length > 1000000) throw new Error('The provider response is too large');
    try { return JSON.parse(txt); } catch { return {}; }
  }
  return res.json().catch(() => ({}));
}
const providerEnv = (provider, suffix, env = process.env) =>
  env[`${String(provider).toUpperCase().replace(/-/g, '_')}_${suffix}`] || '';

// Cycle 23 (607): audit ki katayi grapheme par hai, emoji aadha nahi kat-ta
const sliceGraphemes = (t, n) => { // Cycle 33 (819): lazy katai
  const s = String(t || '');
  if (n <= 0) return '';
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter
    ? new Intl.Segmenter('ur', { granularity: 'grapheme' }) : null;
  if (!seg) return [...s].slice(0, n).join('');
  let out = '', c = 0;
  for (const part of seg.segment(s)) { if (c++ >= n) break; out += part.segment; }
  return out;
};
// Cycle 23 (597): invite email par bhi local/domain tukron ki asal had
const emailShapeOk = (email) => {
  if (typeof email !== 'string' || email.length > 254) return false;
  if (!/^[A-Za-z0-9!#$%&'*+\/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+\/=?^_`{|}~-]+)*@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/.test(email)) return false;
  const at = email.lastIndexOf('@');
  const labels = email.slice(at + 1).split('.');
  const tld = labels[labels.length - 1]; // Cycle 37 (899): asal TLD lazmi hai
  return at <= 64 && labels.every((x) => x.length <= 63)
    && (/^[A-Za-z]{2,63}$/.test(tld) || /^xn--[A-Za-z0-9-]{2,59}$/i.test(tld));
};
// Cycle 32 (802/803): "false" string bhi nakami hai, sirf boolean
// false dekhna kaafi nahi. Asal contract 70 par confirm hoga.
const providerFalseLike = (v) => v === false || v === 0 // Cycle 33 (816)
  || (typeof v === 'string'
    && ['false', 'no', '0', 'failed', 'failure', 'error', 'rejected'].includes(v.trim().toLowerCase()));
// Cycle 23 (605): provider haalat ayi hai to sirf pehchani kamyabi
// wali haalat chalti hai; anjaan haalat connected/refreshed nahi hai.
// Haalat na ho to purani ok wali shakl waisi hi chalti hai (70 khula hai).
const providerStatusOk = (raw) => {
  if (raw === undefined || raw === null || raw === '') return true;
  if (typeof raw !== 'string') return false;
  const s = raw.trim().toLowerCase().replace(/[\s-]+/g, '_');
  return ['', 'connected', 'active', 'success', 'succeeded', 'ok', 'verified',
    'refreshed', 'complete', 'completed', 'done', 'live', 'ready'].includes(s);
};
// Cycle 23 (606): provider pehchan saaf hai — adhoora/scientific
// number pehchan nahi, aur handle khud pehchan ban kar save nahi hota
const cleanExternalId = (raw, handle = '') => {
  if (raw === undefined || raw === null || raw === '') return '';
  if (typeof raw === 'number') {
    return Number.isSafeInteger(raw) && raw > 0 ? String(raw) : null;
  }
  if (typeof raw !== 'string') return null;
  const s = raw.trim();
  if (!s) return '';
  if (s.length > 200 || badChars(s)) return null; // Cycle 27 (697): control/bidi pehchan nahi hai
  if (!hasVisible(s.replace(/^@+/, ''))) return null; // Cycle 34 (851): sirf @/ZWJ pehchan nahi hai
  if (/^\d*\.\d+$/.test(s) || /^\d+(\.\d+)?[eE][+-]?\d+$/.test(s)) return null;
  const norm = (x) => String(x || '').trim().replace(/^@+/, '').normalize('NFC').toLowerCase(); // Cycle 26 (676)
  if (handle && norm(s) === norm(handle)) return '';
  return s;
};
// Cycle 23 (606): scopes saaf list mein rehte hain, duplicate aur
// khali tukray nahi
const cleanScopes = (raw) => {
  if (raw === undefined || raw === null) return '';
  // Cycle 34 (851): nested array/object String() se scope nahi banta
  if (typeof raw !== 'string'
      && !(Array.isArray(raw) && raw.every((x) => typeof x === 'string'))) return null;
  const parts = Array.isArray(raw) ? raw.flatMap((x) => x.split(/[\s,]+/))
    : raw.split(/[\s,]+/);
  const out = [...new Set(parts.map((x) => x.trim()).filter(Boolean))].join(' ');
  return out.length <= 500 && !badChars(out) ? out : null; // Cycle 27 (697)
};
// Cycle 23 (602): list par anjaan query chup chaap ignore nahi hoti
// Cycle 37 (900): '__proto__' query keys mein nahi ata, asal URL bhi dekho
const queryKeysOk = (req, allowed) => {
  const url = String((req && (req.originalUrl || req.url)) || '');
  const q = url.indexOf('?');
  const raw = q < 0 ? [] : url.slice(q + 1).split('&').filter(Boolean).map((part) => {
    let k = part.split('=')[0];
    try { k = decodeURIComponent(k.replace(/\+/g, ' ')); } catch { /* waisi hi */ }
    return k.split('[')[0];
  });
  return [...Object.keys(req.query || {}), ...raw].every((k) => allowed.includes(k));
};
// Cycle 25 (656/662): naam/handle mein control/bidi harf nahi,
// aur typo wala body field chup chaap ignore nahi hota
const badChars = (s) => /[\u0000-\u001F\u007F-\u009F\u061C\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\u206A-\u206F\uFEFF\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u.test(String(s));
const hasVisible = (s) => /[^\s\p{M}\u00AD\u180E\u200C\u200D\u2800\u3164\uFE0E\uFE0F\uFFA0\u206A-\u206F\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u.test(String(s || '')); // Cycle 30 (753)
const unknownBody = (body, allowed) => !body || typeof body !== 'object' || Array.isArray(body)
  || Object.keys(body).some((k) => !allowed.includes(k));
const validInviteRevision = v => v===null || (typeof v==='string'
  && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(v));
const badQuery = (res) => res.status(400)
  .json({ error: 'The query has an unknown filter, use a valid name' });

function audit(db, workspaceId, actorId, action, target, detail = '') {
  db.prepare('INSERT INTO audit_log (workspace_id, actor_user_id, action, target, detail) VALUES (?, ?, ?, ?, ?)')
    .run(workspaceId || null, actorId || null, action, sliceGraphemes(target, 200), sliceGraphemes(detail, 500));
}

// Har user ka aik personal workspace, pehli dafa khud ban jata hai
function ensureWorkspace(db, userId) {
  // Cycle 11 (308): personal workspace wohi hai jis ka owner khud ho.
  // Pehle sab se pehla workspace milta tha, doosri team mein invite
  // honay par connections wahan ja sakti theen.
  const existing = db.prepare(
    `SELECT w.* FROM workspaces w JOIN workspace_members m ON m.workspace_id = w.id
     WHERE m.user_id = ? AND m.status = 'active' AND w.owner_id = ?
     ORDER BY w.id LIMIT 1`
  ).get(userId, userId);
  if (existing) return existing;
  db.exec('SAVEPOINT ensure_ws');
  let workspaceId;
  try {
    const user = db.prepare('SELECT email, name FROM users WHERE id = ?').get(userId);
    const who = user && !badChars(user.name) ? sliceGraphemes(String(user.name || '').trim(), 60) : '';
    const teamName = hasVisible(who) ? `${who}'s team` : 'My workspace';
    const info = db.prepare('INSERT INTO workspaces (name, owner_id) VALUES (?, ?)')
      .run(teamName, userId);
    workspaceId = Number(info.lastInsertRowid);
    db.prepare(
      `INSERT INTO workspace_members (workspace_id, user_id, email, role, status, accepted_at)
       VALUES (?, ?, ?, 'owner', 'active', datetime('now'))`
    ).run(workspaceId, userId, user ? user.email : '');
    audit(db, workspaceId, userId, 'workspace.created', teamName);
    db.exec('RELEASE ensure_ws');
  } catch (e) {
    try { db.exec('ROLLBACK TO ensure_ws'); db.exec('RELEASE ensure_ws'); } catch { /* ignore */ }
    throw e;
  }
  return db.prepare('SELECT * FROM workspaces WHERE id = ?').get(workspaceId);
}

function memberRole(db, workspaceId, userId) {
  // Cycle 14 (378): true/[1]/'0x1' Number() se workspace 1 nahi khulta
  const id = strictId(workspaceId);
  if (!id) return null;
  const row = db.prepare(
    `SELECT role FROM workspace_members WHERE workspace_id = ? AND user_id = ? AND status = 'active'`
  ).get(id, userId);
  return row ? row.role : null;
}

// Cycle 5: expiry kabhi 'YYYY-MM-DD HH:MM:SS' (UTC) kabhi ISO '...Z' ati hai;
// dono ko asal waqt mein badlo, ghalat string par null (expire nahi mana jata)
function parseExpiry(value) {
  if (!value) return null;
  const raw = String(value).trim();
  // Cycle 27 (699): 2026-02-30 asal tareekh nahi hai. Date usay
  // 2 March bana deta tha, expiry chup chaap aagay barh jati thi.
  const dm = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/.exec(raw);
  if (!dm) return null;
  const check = new Date(Date.UTC(2000, +dm[2] - 1, +dm[3])); check.setUTCFullYear(+dm[1]); // Cycle 29 (732)
  if (check.getUTCFullYear() !== +dm[1] || check.getUTCMonth() !== +dm[2] - 1
      || check.getUTCDate() !== +dm[3]
      || (dm[4] !== undefined && (+dm[4] > 23 || +dm[5] > 59 || +(dm[6] || 0) > 59))) return null;
  // Cycle 21 (553): sirf tareekh (2026-12-20) bhi asal expiry hai,
  // us din ke UTC aghaz par; '2026-12-20Z' bana kar kharab nahi hoti
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(raw) ? raw + 'T23:59:59Z' // Cycle 33 (826): sirf tareekh wali expiry us din ke akhir tak hai, subah hi reconnect nahi mangti
    : raw.replace(' ', 'T') + (/Z$|[+-]\d{2}:?\d{2}$/.test(raw) ? '' : 'Z');
  const d = new Date(normalized);
  return isNaN(d) ? null : d;
}
// Cycle 34 (851): fractional expiry kat kar guzri hui nahi banti,
// aglay second par round hoti hai
const expiryString = (d) => new Date(Math.ceil(d.getTime() / 1000) * 1000)
  .toISOString().slice(0, 19).replace('T', ' ');
const expiryState = (row) => {
  const exp = parseExpiry(row.token_expires_at);
  if (!exp || row.status !== 'connected') return null;
  const ms = exp - new Date();
  if (ms <= 0) return 'expired';
  if (ms <= 7 * 24 * 3600 * 1000) return 'expiring_soon';
  return 'ok';
};

const { loginReady } = require('./channels/auto-publish');
const publishingEligible = row => loginReady(row) || ((row.provider === 'bulkpublish' && !!bulkpublishPlatform(row.platform))
  || (row.provider === 'direct' && !!directPublishPlatform(row.platform) && !!row.access_token_enc))
  && row.status === 'connected' && !row.disabled && (!row.token_expires_at || parseExpiry(row.token_expires_at) > new Date());
const connectionWithPolicy = `SELECT c.*, COALESCE(q.paused,0) AS paused, COALESCE(q.revision,0) AS revision,
    q.resume_after FROM social_connections c LEFT JOIN channel_publishing q ON q.connection_id = c.id`;
const parseExtraSettings = (raw) => {
  if (!raw) return {};
  if (typeof raw === 'object' && !Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(String(raw));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
};
const publicConnection = (row) => ({
  ...(row.paused && !publishingEligible(row) ? { publishing_pause_retained: true } : {}),
  ...(publishingEligible(row) && Number.isSafeInteger(row.revision) ? {
    publishing_queue: { paused: Boolean(row.paused), revision: row.revision, resume_after: row.resume_after }
  } : {}),
  id: row.id,
  workspace_id: row.workspace_id,
  provider: row.provider,
  platform: row.platform,
  handle: row.handle,
  custom_name: row.custom_name ?? null,
  disabled: Boolean(row.disabled),
  customer_id: row.customer_id ?? null,
  extra_settings: parseExtraSettings(row.extra_settings),
  status: row.status,
  scopes: row.scopes,
  token_expires_at: row.token_expires_at,
  has_token: !!row.access_token_enc,
  connected_at: row.connected_at,
  last_checked_at: row.last_checked_at,
  last_refreshed_at: row.last_refreshed_at,
  updated_at: row.updated_at,
  pending_reconnect: Boolean(row.state_hash) && row.status === 'connected'
    && Boolean(row.state_expires_at && row.state_expires_at > new Date().toISOString().slice(0, 19).replace('T', ' ')),
  expiry_state: expiryState(row),
  // Sach: BulkPublish mode mein token provider ke paas hai, expiry
  // bhi wahi sambhalta hai. Yahan se refresh tabhi ho sakta hai jab
  // refresh token hamaray paas encrypted save ho (direct token mode).
  refresh_supported: Boolean(row.refresh_token_enc),
  expiry_managed_by: row.refresh_token_enc ? 'omnisocial' : 'provider',
});

// Expiry check: token guzar gaya aur refresh token nahi, to reconnect_needed
function markExpired(db, row) {
  if (row.status !== 'connected' || !row.token_expires_at) return row;
  const exp = parseExpiry(row.token_expires_at);
  // Cycle 18 (483): kharab expiry wala account connected nahi dikhta,
  // us ki asal haalat confirm hi nahi ho sakti
  if (!exp) {
    db.prepare(`UPDATE social_connections SET status = 'reconnect_needed', updated_at = datetime('now') WHERE id = ? AND status = 'connected'`).run(row.id);
    audit(db, row.workspace_id, row.connected_by, 'connection.expired', `${row.platform} ${row.handle}`, 'Token expiry was invalid');
    return { ...row, status: 'reconnect_needed' };
  }
  if (exp > new Date()) return row;
  if (row.refresh_token_enc) return row; // refresh hook sambhal lega
  db.prepare(`UPDATE social_connections SET status = 'reconnect_needed', updated_at = datetime('now') WHERE id = ? AND status = 'connected'`).run(row.id);
  audit(db, row.workspace_id, row.connected_by, 'connection.expired', `${row.platform} ${row.handle}`, 'Token expired and there was no refresh token');
  return { ...row, status: 'reconnect_needed' };
}

// Refresh hook: expiry se pehle ya expire honay par provider se naya token.
// Provider ka refresh endpoint env se ata hai (BULKPUBLISH_REFRESH_URL waghera),
// code mein koi provider URL hardcode nahi. Endpoint na ho ya fail ho to
// sirf yehi account reconnect_needed hota hai.
/* Accounts connected by logging in on the platform have their own refresh address and app keys in the vault.
   Loaded on use, because the vault itself needs this file. */
async function refreshVaultConnection(db, row, { key, fetchImpl, env, actor }) {
  const { refreshOAuthConnection } = require('./channels/oauth-vault');
  const { getAdaptersMap } = require('./channels/registry');
  let out;
  try {
    out = await refreshOAuthConnection(db, row.workspace_id, row.id, {
      encryptionKey: key, fetchImpl, env, actorUserId: actor, adapters: getAdaptersMap(),
    });
  } catch (err) { out = { ok: false, code: err && err.code }; }
  if (out.ok) return { ok: true, refreshed: true, status: 'connected' };
  const now = db.prepare('SELECT status, token_expires_at FROM social_connections WHERE id = ?').get(row.id);
  const exp = now && parseExpiry(now.token_expires_at);
  if (now && now.status === 'connected' && now.token_expires_at && (!exp || exp <= new Date())) {
    db.prepare(`UPDATE social_connections SET status = 'reconnect_needed', last_checked_at = datetime('now'), updated_at = datetime('now')
      WHERE id = ? AND status = 'connected' AND token_expires_at IS ?`).run(row.id, now.token_expires_at);
    audit(db, row.workspace_id, actor, 'connection.reconnect_needed', `${row.platform} ${row.handle}`, 'The login expired and could not be renewed');
    now.status = 'reconnect_needed';
  } else if (now && now.status === 'connected') {
    // Try again in an hour, not every minute.
    db.prepare("UPDATE social_connections SET last_checked_at = datetime('now') WHERE id = ?").run(row.id);
  }
  const status = now ? now.status : 'disconnected';
  return { ok: false, refreshed: false, status, code: out.code,
    note: status === 'reconnect_needed' ? 'The login expired and could not be renewed. Connect the account again.'
      : out.code === 'OAUTH_APP_NOT_CONFIGURED' ? 'Not renewed: the app ID and secret for this platform are missing. The account works until its login expires.'
        : 'Not renewed. The account stays connected until its login expires.' };
}
function isVaultProvider(provider) {
  const { OAUTH_PROVIDERS } = require('./channels/oauth-vault');
  return Object.hasOwn(OAUTH_PROVIDERS, String(provider || ''));
}

async function refreshConnection(db, row, { key, fetchImpl = fetch, env = process.env, actorUserId } = {}) {
  const actor = actorUserId ?? row.connected_by ?? null;
  if (isVaultProvider(row.provider)) return refreshVaultConnection(db, row, { key, fetchImpl, env, actor });
  const startSnap = row.access_token_enc === undefined || row.token_expires_at === undefined || row.refresh_token_enc === undefined
    ? db.prepare('SELECT refresh_token_enc, access_token_enc, token_expires_at FROM social_connections WHERE id = ?').get(row.id)
    : null;
  const snapRefresh = row.refresh_token_enc !== undefined ? row.refresh_token_enc : (startSnap?.refresh_token_enc ?? null);
  const snapAccess = row.access_token_enc !== undefined ? row.access_token_enc : (startSnap?.access_token_enc ?? null);
  const snapExpires = row.token_expires_at !== undefined ? row.token_expires_at : (startSnap?.token_expires_at ?? null);
  const refreshToken = decryptToken(row.refresh_token_enc, key);
  const rawUrl = providerEnv(row.provider, 'REFRESH_URL', env) || env.TOKEN_REFRESH_URL || '';
  const url = rawUrl && secretUrlOk(rawUrl) ? rawUrl : '';
  if (!refreshToken || !url) {
    const expAt = parseExpiry(row.token_expires_at);
    if ((expAt && expAt <= new Date()) || (row.token_expires_at && !expAt)) {
      const upd = db.prepare(`UPDATE social_connections SET status = 'reconnect_needed', last_checked_at = datetime('now'), updated_at = datetime('now')
        WHERE id = ? AND status = ? AND refresh_token_enc IS ? AND access_token_enc IS ? AND token_expires_at IS ?`)
        .run(row.id, row.status, snapRefresh, snapAccess, snapExpires);
      if (upd.changes) {
        audit(db, row.workspace_id, actor, 'connection.reconnect_needed', `${row.platform} ${row.handle}`, 'No refresh route found');
      }
      return { ok: false, refreshed: false, status: 'reconnect_needed',
        note: 'The token has expired and there is no refresh route, reconnect the account' };
    }
    // Sach: refresh hua hi nahi, to "valid hai" wali tasalli nahi di
    // jati. BulkPublish mode mein token/expiry provider ke paas hai,
    // asal haal wahi bata sakta hai.
    if (!refreshToken) {
      return { ok: false, refreshed: false, status: row.status,
        expiry_managed_by: 'provider',
        note: 'Not refreshed: in this mode the token is held by the provider (BulkPublish), '
          + 'and OmniSocial has no refresh token at all. Expiry and reconnecting are handled by the provider, '
          + 'and whether the account is connected there is the real status. '
          + 'This side cannot confirm that the token is still valid.' };
    }
    return { ok: false, refreshed: false, status: row.status,
      note: expAt
        ? `Not refreshed: no refresh endpoint is set (set ${String(row.provider).toUpperCase().replace(/-/g, '_')}_REFRESH_URL or TOKEN_REFRESH_URL). The saved expiry is ${row.token_expires_at}, after which the account must be reconnected.`
        : 'Not refreshed: no refresh endpoint is set and no token expiry is saved, so the token cannot be confirmed as valid.' };
  }
  try {
    const res = await fetchImpl(url, {
      method: 'POST',
      redirect: 'error', // Cycle 24 (630): refresh token redirect par nahi jata
      signal: AbortSignal.timeout(15000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ grant_type: 'refresh_token', refresh_token: refreshToken, platform: row.platform }),
    });
    const data = await readJsonCapped(res);
    // Cycle 28 (719): refresh par bhi pehchan/platform/scopes ki
    // wahi jaanch hai jo connect par hai, purani pehchan chup
    // chaap naye account par nahi lagti.
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new Error('The provider response is not in a valid format');
    }
    if (data.handle !== undefined && data.handle !== null
        && (typeof data.handle !== 'string'
          || data.handle.trim().normalize('NFC').toLowerCase().replace(/^@+/, '')
            !== String(row.handle).trim().normalize('NFC').toLowerCase().replace(/^@+/, ''))) {
      throw new Error('The provider sent a token for a different account');
    }
    if (data.platform !== undefined && data.platform !== null) {
      const aliases = { facebook: 'Facebook Page', linkedin: 'LinkedIn Profile',
        x: 'X (Twitter)', twitter: 'X (Twitter)', telegram: 'Telegram Channel',
        whatsapp: 'WhatsApp Business', googlebusiness: 'Google Business Profile',
        'google business': 'Google Business Profile', ig: 'Instagram', insta: 'Instagram', fb: 'Facebook Page', yt: 'YouTube', tt: 'TikTok', li: 'LinkedIn Profile', 'x twitter': 'X (Twitter)', 'you tube': 'YouTube', 'tik tok': 'TikTok', 'whats app': 'WhatsApp Business', 'linked in': 'LinkedIn Profile' }; // Cycle 38 (918)
      const rawP = typeof data.platform === 'string' ? normPlatform39(data.platform) : ''; // Cycle 38 (918) + Cycle 39 (940)
      const plat = PLATFORMS.find((x) => x.toLowerCase().replace(/[()]/g, ' ').replace(/[\s\-_/]+/g, ' ').trim() === rawP)
        || (Object.hasOwn(aliases, rawP) ? aliases[rawP] : null);
      if (plat !== row.platform) throw new Error('The provider sent a token for a different platform');
    }
    let refreshScopes = row.scopes || '';
    if (data.scopes !== undefined && data.scopes !== null) {
      const scopesOk = (typeof data.scopes === 'string' && data.scopes.length <= 500)
        || (Array.isArray(data.scopes) && data.scopes.every((x) => typeof x === 'string')
          && data.scopes.join(' ').length <= 500);
      const cleaned = scopesOk ? cleanScopes(data.scopes) : null;
      if (cleaned === null) throw new Error('The provider did not send scopes in a valid format');
      refreshScopes = cleaned;
    }
    let refreshExternalId = row.external_account_id || '';
    const rawRefreshExt = data.external_account_id ?? data.account_id;
    if (rawRefreshExt !== undefined && rawRefreshExt !== null && rawRefreshExt !== '') {
      const cleanedExt = cleanExternalId(rawRefreshExt, row.handle);
      if (cleanedExt === null
          || (refreshExternalId && cleanedExt && cleanedExt !== refreshExternalId)) {
        throw new Error('The provider sent the identity of a different account');
      }
      if (cleanedExt) refreshExternalId = cleanedExt;
    }
    // Cycle 19 (512): status failed/disconnected ya khali token par connected nahi lagta
    if (!res.ok || providerFalseLike(data.ok) || providerFalseLike(data.connected)
        || providerFalseLike(data.success) // Cycle 32 (803)
        || !providerStatusOk(data.status) // Cycle 23 (605)
        || typeof data.access_token !== 'string' || !data.access_token.trim()) {
      throw new Error(`Provider response: ${res.status}`);
    }
    data.access_token = data.access_token.trim(); // Cycle 28 (719)
    if (typeof data.refresh_token === 'string') data.refresh_token = data.refresh_token.trim();
    // Cycle 18 (483): refresh par bhi token ki wahi had hai jo connect par hai
    if (data.access_token.length > 8192
        || (typeof data.refresh_token === 'string' && data.refresh_token.length > 8192)) {
      throw new Error('The provider sent an oversized token');
    }
    // Cycle 6 (204): ghalat expires_in par purani expiry rehti hai,
    // connection be-wajah reconnect par nahi jata
    // Cycle 21 (552): expires_in sirf asal number hai; string/true
    // Number() se expiry nahi banti, kharab token_expires_at bhi
    // chup chaap purani expiry par nahi chorta
    const secs = typeof data.expires_in === 'number' ? data.expires_in : NaN;
    if (data.expires_in !== undefined && data.expires_in !== null
        && !(Number.isFinite(secs) && secs > 0 && secs <= 10 * 365 * 24 * 3600)) {
      throw new Error('The provider did not send expires_in as a valid number');
    }
    // Cycle 20 (529): provider token_expires_at bheje to wahi expiry hai,
    // purani expiry par atka nahi rehta
    const providerExp = data.token_expires_at ? parseExpiry(data.token_expires_at) : null;
    // Cycle 27 (700): expires_in ki 10 saal wali had token_expires_at
    // par bhi hai, saal 9999 wali expiry connected nahi rakhti.
    if (providerExp && providerExp.getTime() > Date.now() + 10 * 365 * 24 * 3600 * 1000) {
      throw new Error('The provider sent a token expiry too far in the future');
    }
    if (data.token_expires_at && !providerExp) {
      throw new Error('The provider did not send the token expiry as a valid date');
    }
    const expiresAt = Number.isFinite(secs) && secs > 0 && secs <= 10 * 365 * 24 * 3600
      ? expiryString(new Date(Date.now() + secs * 1000)) // Cycle 34 (851)
      : providerExp ? expiryString(providerExp)
      : row.token_expires_at;
    // Cycle 15 (403): naya token bhi guzri hui expiry ke saath aye to
    // account connected nahi rehta aur scheduler har minute provider
    // ko nahi maarta, reconnect saaf mangta hai
    const newExp = parseExpiry(expiresAt);
    if (newExp && newExp <= new Date()) {
      const expUpd = db.prepare(`UPDATE social_connections SET status = 'reconnect_needed',
        last_checked_at = datetime('now'), updated_at = datetime('now')
        WHERE id = ? AND status = ? AND refresh_token_enc IS ? AND access_token_enc IS ? AND token_expires_at IS ?`)
        .run(row.id, row.status, snapRefresh, snapAccess, snapExpires);
      if (expUpd.changes) {
        audit(db, row.workspace_id, actor, 'connection.reconnect_needed',
          `${row.platform} ${row.handle}`, 'The expiry was still in the past after refresh');
      }
      return { ok: false, status: 'reconnect_needed',
        note: 'The provider sent an expiry in the past, reconnect the account' };
    }
    // Cycle 10 (276): refresh chaltay hue disconnect ho jaye to naya
    // token wapis zinda nahi hota. Update sirf tab jab haal aur purana
    // refresh/access token aur expiry waisi hi ho jaisi refresh shuru honay par thi.
    const upd = db.prepare(
      `UPDATE social_connections SET access_token_enc = ?, refresh_token_enc = COALESCE(?, refresh_token_enc),
       token_expires_at = ?, scopes = ?, external_account_id = ?, status = 'connected', last_refreshed_at = datetime('now'),
       last_checked_at = datetime('now'), updated_at = datetime('now')
       WHERE id = ? AND status = ? AND refresh_token_enc IS ? AND access_token_enc IS ? AND token_expires_at IS ?`
    ).run(encryptToken(data.access_token, key),
      typeof data.refresh_token === 'string' && data.refresh_token
        ? encryptToken(data.refresh_token, key) : null,
      expiresAt ?? null, refreshScopes, refreshExternalId, row.id, row.status, snapRefresh, snapAccess, snapExpires); // Cycle 28 (719)
    if (!upd.changes) {
      const cur = db.prepare('SELECT status FROM social_connections WHERE id = ?').get(row.id);
      return { ok: false, status: cur ? cur.status : 'disconnected',
        note: 'The connection changed in the meantime, so the new token was not saved' };
    }
    audit(db, row.workspace_id, actor, 'connection.refreshed', `${row.platform} ${row.handle}`);
    return { ok: true, refreshed: true, status: 'connected' };
  } catch (e) {
    // Cycle 9 (256): token abhi valid ho aur provider aik dafa jawab na
    // de to account reconnect par nahi jata, connected rehta hai.
    // last_checked_at lagta hai taake scheduler har minute dobara na maray.
    const expAt = parseExpiry(row.token_expires_at);
    const stillValid = expAt && expAt > new Date();
    if (stillValid) {
      const validUpd = db.prepare(`UPDATE social_connections SET last_checked_at = datetime('now'), updated_at = datetime('now')
        WHERE id = ? AND status = ? AND refresh_token_enc IS ? AND access_token_enc IS ? AND token_expires_at IS ?`)
        .run(row.id, row.status, snapRefresh, snapAccess, snapExpires);
      if (validUpd.changes) {
        audit(db, row.workspace_id, actor, 'connection.refresh_failed', `${row.platform} ${row.handle}`, e.message + ' (the saved expiry has not passed yet, so it stays connected)');
      }
      return { ok: false, refreshed: false, status: 'connected', note: 'Not refreshed. The saved expiry has not passed yet, so the account stays connected, but the provider did not confirm it.' };
    }
    const failUpd = db.prepare(`UPDATE social_connections SET status = 'reconnect_needed', last_checked_at = datetime('now'), updated_at = datetime('now')
      WHERE id = ? AND status = ? AND refresh_token_enc IS ? AND access_token_enc IS ? AND token_expires_at IS ?`)
      .run(row.id, row.status, snapRefresh, snapAccess, snapExpires);
    if (failUpd.changes) {
      audit(db, row.workspace_id, actor, 'connection.refresh_failed', `${row.platform} ${row.handle}`, e.message);
    }
    return { ok: false, status: 'reconnect_needed' };
  }
}

// Scheduler se chalta hai: jin tokens ki expiry qareeb hai, pehle hi refresh kar do
async function refreshDueConnections(db, opts = {}) {
  // Cycle 6 (203): expiry ISO 'T...Z' shakal mein string compare se
  // choot jati thi, ab asal waqt mein badal kar jaanch hoti hai
  const soon = Date.now() + 24 * 3600 * 1000;
  const rows = db.prepare(
    `SELECT * FROM social_connections WHERE status = 'connected' AND refresh_token_enc IS NOT NULL
     AND token_expires_at IS NOT NULL`
  ).all().filter((r) => {
    const e = parseExpiry(r.token_expires_at);
    if (e && e.getTime() > soon) return false;
    // Cycle 9 (256): fail honay ke baad 1 ghanta ruk kar dobara try,
    // har minute provider ko nahi marna (malformed expiry par bhi backoff)
    if ((!e || e.getTime() > Date.now()) && r.last_checked_at) {
      const checked = parseExpiry(r.last_checked_at);
      // Cycle 34 (847): mustaqbil ka last_checked_at refresh nahi rokta
      if (checked && checked.getTime() <= Date.now() + 60000
          && Date.now() - checked.getTime() < 3600 * 1000) return false;
    }
    return true;
  });
  // Cycle 33 (827): aik round mein 50 se zyada refresh nahi.
  // Har refresh 15 second tak ja sakta hai; hazaaron account aik
  // round mein scheduler ko ghanton rok detay thay. Sab se pehle
  // expire honay walay pehle atay hain, baqi aglay round mein.
  rows.forEach((r) => { const e = parseExpiry(r.token_expires_at); r._expMs = e ? e.getTime() : 0; }); // Cycle 34 (847)
  rows.sort((a, b) => a._expMs - b._expMs);
  const results = [];
  for (const row of rows.slice(0, 50)) results.push({ id: row.id, ...(await refreshConnection(db, row, opts)) });
  return results;
}

// Team sharing ka sach: workspace mein sirf posts aur social
// connections share hotay hain. Outreach, analytics, inbox, accounts,
// library aur bio-links har user ke personal hain (in tables mein
// workspace_id hai hi nahi). API jawab mein ye saaf ata hai taake
// koi ye na samjhay ke team ko outreach/analytics bhi dikh raha hai.
const SHARING_SACH = {
  shared: ['posts', 'connections'],
  personal_only: ['outreach', 'analytics', 'inbox', 'accounts', 'library', 'bio-links'],
  note: 'In a team workspace, only workspace posts and social connections are shared. '
    + 'Outreach, analytics, inbox, accounts, library and bio-links are personal to each user and are not visible to the team.',
};

function redactDirectSecrets(text, secrets = []) {
  let out = String(text ?? '');
  const ordered = [...new Set(secrets.filter((s) => typeof s === 'string' && s.length >= 4))]
    .sort((a, b) => b.length - a.length);
  for (const secret of ordered) {
    if (out.includes(secret)) {
      out = out.split(secret).join('[redacted]');
    }
  }
  return out;
}

function extractDirectSecrets(slug, cfg) {
  if (!cfg || typeof cfg !== 'object') return [];
  const secrets = [];
  const add = (v) => { if (typeof v === 'string' && v.length >= 4) secrets.push(v); };
  add(cfg.appPassword);
  add(cfg.accessToken);
  add(cfg.botToken);
  add(cfg.webhookUrl);
  add(cfg.webhookToken);
  add(cfg.apiKey);
  add(cfg.password);
  add(cfg.jwt);
  add(cfg.nsec);
  add(cfg.privateKey);
  if (slug === 'nostr' && (cfg.nsec || cfg.privateKey)) {
    const dec = decodeNsec(cfg.nsec || cfg.privateKey);
    if (dec.ok) {
      add(dec.nsec);
      add(dec.privKeyHex);
    }
  }
  if (slug === 'wordpress' && cfg.username && cfg.appPassword) {
    add(Buffer.from(`${cfg.username}:${cfg.appPassword}`, 'utf8').toString('base64'));
  }
  if (slug === 'listmonk' && cfg.username && cfg.password) {
    add(Buffer.from(`${cfg.username}:${cfg.password}`, 'utf8').toString('base64'));
  }
  if (slug === 'slack' && cfg.workspaceId && cfg.channelId && cfg.webhookToken) {
    add(`${cfg.workspaceId}/${cfg.channelId}/${cfg.webhookToken}`);
  }
  return secrets;
}

function normalizeDirectConfigInput(slug, rawConfig) {
  if (!rawConfig || typeof rawConfig !== 'object' || Array.isArray(rawConfig)) return rawConfig;
  const cfg = { ...rawConfig };
  const coerceInt = (key) => {
    if (typeof cfg[key] === 'string') {
      const trimmed = cfg[key].trim();
      if (trimmed === '') delete cfg[key];
      else if (/^\d+$/.test(trimmed)) cfg[key] = Number(trimmed);
    }
  };
  const coerceBool = (key) => {
    if (typeof cfg[key] === 'string') {
      const low = cfg[key].trim().toLowerCase();
      if (low === 'true') cfg[key] = true;
      else if (low === 'false') cfg[key] = false;
      else if (low === '') delete cfg[key];
    }
  };
  if (slug === 'mastodon') coerceInt('maxChars');
  if (slug === 'telegram') coerceBool('disableWebPagePreview');
  if (slug === 'devto') coerceBool('published');
  if (slug === 'slack') { coerceBool('unfurlLinks'); coerceBool('unfurl_links'); }
  if (slug === 'lemmy') {
    coerceInt('communityId');
    coerceInt('community_id');
    coerceInt('languageId');
    coerceInt('language_id');
    coerceBool('nsfw');
  }
  if (slug === 'listmonk') {
    coerceInt('templateId');
    coerceInt('template_id');
    if (typeof cfg.listIds === 'string') {
      const trimmed = cfg.listIds.trim();
      if (trimmed === '') delete cfg.listIds;
      else cfg.listIds = trimmed.split(',').map((s) => s.trim()).filter(Boolean);
    }
  }
  if (slug === 'nostr') {
    if (cfg.privateKey !== undefined && cfg.nsec === undefined) {
      cfg.nsec = cfg.privateKey;
      delete cfg.privateKey;
    }
    if (typeof cfg.relays === 'string') {
      const trimmed = cfg.relays.trim();
      if (trimmed === '') delete cfg.relays;
      else cfg.relays = trimmed.split(/[,\n]+/).map((s) => s.trim()).filter(Boolean);
    }
  }
  return cfg;
}

function safeDirectConfigSummary(platform, accessTokenEnc, key) {
  const spec = getChannelSpec(platform);
  if (!spec || !spec.directSupported || !accessTokenEnc || !key) return {};
  let parsed;
  try {
    parsed = JSON.parse(decryptToken(accessTokenEnc, key));
  } catch {
    return {};
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
  const summary = {};
  for (const field of spec.directFields) {
    if (field.secret) continue;
    if (Object.hasOwn(parsed, field.key) && parsed[field.key] !== undefined && parsed[field.key] !== null && parsed[field.key] !== '') {
      summary[field.key] = parsed[field.key];
    }
  }
  if (spec.id === 'nostr') {
    if (typeof parsed.npub === 'string' && parsed.npub) summary.npub = parsed.npub;
    if (typeof parsed.pubkey === 'string' && parsed.pubkey) summary.pubkey = parsed.pubkey;
  }
  return summary;
}

async function readTextCapped(res, maxBytes = 1024 * 1024) {
  if (res && res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > maxBytes) {
          await reader.cancel().catch(() => {});
          throw new Error('Upstream response exceeded 1 MiB limit.');
        }
        chunks.push(Buffer.from(value));
      }
    } finally {
      reader.releaseLock();
    }
    return Buffer.concat(chunks).toString('utf8');
  }
  if (res && typeof res.text === 'function') {
    const txt = String(await res.text());
    if (Buffer.byteLength(txt, 'utf8') > maxBytes) throw new Error('Upstream response exceeded 1 MiB limit.');
    return txt;
  }
  if (res && typeof res.json === 'function') {
    const txt = JSON.stringify(await res.json());
    if (Buffer.byteLength(txt, 'utf8') > maxBytes) throw new Error('Upstream response exceeded 1 MiB limit.');
    return txt;
  }
  return '';
}

async function testDirectConnection(platform, rawConfig, { fetchImpl = globalThis.fetch, lookupImpl, wsFactory, transport, timeoutMs = 15000 } = {}) {
  const validation = validateDirectPublishConfig(platform, rawConfig);
  if (!validation.ok) {
    return { ok: false, code: validation.code || 'invalid_config', error: validation.error };
  }
  const slug = validation.platform;
  const cfg = validation.normalized;
  if (slug === 'nostr') {
    return testNostrConnection(cfg, { wsFactory, transport, lookupImpl, timeoutMs });
  }
  const secrets = extractDirectSecrets(slug, cfg);

  let url;
  let method = 'GET';
  let headers = { Accept: 'application/json' };
  let body;

  switch (slug) {
    case 'bluesky':
      url = `${cfg.serviceUrl}/xrpc/com.atproto.server.createSession`;
      method = 'POST';
      headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
      body = JSON.stringify({ identifier: cfg.identifier, password: cfg.appPassword });
      break;
    case 'mastodon':
      url = `${cfg.instanceUrl}/api/v1/accounts/verify_credentials`;
      headers = { Authorization: `Bearer ${cfg.accessToken}`, Accept: 'application/json' };
      break;
    case 'telegram':
      url = `https://api.telegram.org/bot${cfg.botToken}/getMe`;
      break;
    case 'discord': {
      const parsed = new URL(cfg.webhookUrl);
      url = `${parsed.origin}/api/webhooks/${cfg.webhookId}/${cfg.webhookToken}`;
      break;
    }
    case 'wordpress': {
      const b64 = Buffer.from(`${cfg.username}:${cfg.appPassword}`, 'utf8').toString('base64');
      url = `${cfg.siteUrl}/wp-json/wp/v2/users/me`;
      headers = { Authorization: `Basic ${b64}`, Accept: 'application/json' };
      break;
    }
    case 'devto':
      url = 'https://dev.to/api/users/me';
      headers = { 'api-key': cfg.apiKey, Accept: 'application/vnd.forem.api-v1+json' };
      break;
    case 'hashnode':
      url = 'https://gql.hashnode.com/';
      method = 'POST';
      headers = { Authorization: cfg.accessToken, 'Content-Type': 'application/json', Accept: 'application/json' };
      body = JSON.stringify({ query: 'query { me { id username } }' });
      break;
    case 'listmonk': {
      const b64 = Buffer.from(`${cfg.username}:${cfg.password}`, 'utf8').toString('base64');
      url = `${cfg.instanceUrl}/api/lists`;
      headers = { Authorization: `Basic ${b64}`, Accept: 'application/json' };
      break;
    }
    case 'slack':
      url = cfg.webhookUrl;
      method = 'POST';
      headers = { 'Content-Type': 'application/json', Accept: 'application/json, text/plain' };
      body = JSON.stringify({});
      break;
    case 'lemmy':
      url = `${cfg.instanceUrl}/api/v3/site`;
      headers = { Authorization: `Bearer ${cfg.jwt}`, Accept: 'application/json' };
      break;
    default:
      return { ok: false, code: 'unsupported_platform', error: `Direct connection test is not supported for ${platform}.` };
  }

  const effectiveLookup = typeof lookupImpl === 'function'
    ? lookupImpl
    : (fetchImpl === globalThis.fetch ? (host, opts) => dns.promises.lookup(host, opts) : null);
  if (effectiveLookup) {
    const dnsCheck = await verifyPublicDnsHost(url, effectiveLookup);
    if (!dnsCheck.ok) {
      return {
        ok: false,
        code: 'ssrf_blocked',
        error: `Outbound test blocked by SSRF guard: ${redactDirectSecrets(dnsCheck.error, secrets)}`,
      };
    }
  }

  try {
    const res = await fetchImpl(url, {
      method,
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs),
      headers,
      ...(body !== undefined ? { body } : {}),
    });
    const rawText = await readTextCapped(res);
    let data = null;
    try { data = JSON.parse(rawText); } catch { data = null; }
    if (slug === 'bluesky' && data && typeof data.accessJwt === 'string') {
      secrets.push(data.accessJwt);
    }
    const safeText = redactDirectSecrets(rawText, secrets);
    const status = Number(res && res.status) || 0;

    if (slug === 'slack') {
      const slackValid = (res.ok && (safeText.trim() === 'ok' || (data && data.ok === true)))
        || (status === 400 && /no_text|missing_text/i.test(safeText));
      if (slackValid) {
        return { ok: true, detail: 'Slack webhook verified without posting a message.' };
      }
      return {
        ok: false,
        code: status === 401 || status === 403 ? 'auth_error' : 'upstream_error',
        error: `Slack webhook test failed (HTTP ${status})${safeText ? `: ${sliceGraphemes(safeText, 200)}` : ''}`,
      };
    }

    if (!res.ok) {
      const msg = (data && (data.message || data.error_description || data.error || data.description)) || safeText;
      return {
        ok: false,
        code: status === 401 || status === 403 ? 'auth_error' : 'upstream_error',
        error: `${validation.capability.label} test failed (HTTP ${status})${msg ? `: ${sliceGraphemes(redactDirectSecrets(msg, secrets), 200)}` : ''}`,
      };
    }

    if (slug === 'bluesky') {
      if (data && typeof data.did === 'string' && data.did.startsWith('did:') && data.accessJwt) {
        return { ok: true, detail: `Verified Bluesky session for ${data.handle || cfg.identifier}.` };
      }
      return { ok: false, code: 'invalid_response', error: 'Bluesky did not return a valid DID session.' };
    }
    if (slug === 'mastodon') {
      if (data && (data.id || data.username || data.acct)) {
        return { ok: true, detail: `Verified Mastodon account @${data.acct || data.username || data.id}.` };
      }
      return { ok: false, code: 'invalid_response', error: 'Mastodon did not confirm account credentials.' };
    }
    if (slug === 'telegram') {
      if (data && data.ok === true && data.result && data.result.id) {
        return { ok: true, detail: `Verified Telegram bot @${data.result.username || data.result.id}.` };
      }
      const desc = data && data.description ? redactDirectSecrets(data.description, secrets) : 'Invalid response';
      return { ok: false, code: 'auth_error', error: `Telegram bot check failed: ${sliceGraphemes(desc, 200)}` };
    }
    if (slug === 'discord') {
      if (data && String(data.id || '') === String(cfg.webhookId)) {
        return { ok: true, detail: `Verified Discord webhook${data.name ? ` (${data.name})` : ''}.` };
      }
      return { ok: false, code: 'invalid_response', error: 'Discord webhook check did not confirm matching webhook ID.' };
    }
    if (slug === 'wordpress') {
      if (data && Number.isSafeInteger(Number(data.id)) && Number(data.id) > 0) {
        return { ok: true, detail: `Verified WordPress user ${data.name || data.slug || cfg.username}.` };
      }
      return { ok: false, code: 'invalid_response', error: 'WordPress did not confirm authenticated user.' };
    }
    if (slug === 'devto') {
      if (data && (data.id || data.username)) {
        return { ok: true, detail: `Verified Dev.to account @${data.username || data.id}.` };
      }
      return { ok: false, code: 'invalid_response', error: 'Dev.to did not confirm authenticated user.' };
    }
    if (slug === 'hashnode') {
      const gqlErrs = data && Array.isArray(data.errors) ? data.errors : [];
      if (gqlErrs.length) {
        const msg = redactDirectSecrets(gqlErrs[0]?.message || 'GraphQL error', secrets);
        return { ok: false, code: 'auth_error', error: `Hashnode verification failed: ${sliceGraphemes(msg, 200)}` };
      }
      if (data && data.data && data.data.me && data.data.me.id) {
        return { ok: true, detail: `Verified Hashnode account @${data.data.me.username || data.data.me.id}.` };
      }
      return { ok: false, code: 'invalid_response', error: 'Hashnode did not confirm authenticated user.' };
    }
    if (slug === 'listmonk') {
      if (data && typeof data === 'object' && (data.data !== undefined || Array.isArray(data.results))) {
        return { ok: true, detail: 'Verified Listmonk API credentials.' };
      }
      return { ok: false, code: 'invalid_response', error: 'Listmonk did not return a valid API payload.' };
    }
    if (slug === 'lemmy') {
      if (data && (data.my_user || data.site_view)) {
        return { ok: true, detail: 'Verified Lemmy API v3 credentials.' };
      }
      return { ok: false, code: 'invalid_response', error: 'Lemmy did not confirm API v3 session.' };
    }
    return { ok: true, detail: `${validation.capability.label} connection verified.` };
  } catch (err) {
    const timedOut = Boolean(err && (err.name === 'TimeoutError' || err.name === 'AbortError'));
    const safeMsg = redactDirectSecrets((err && err.message) || 'Network error', secrets);
    return {
      ok: false,
      code: timedOut ? 'timeout' : 'network_error',
      error: timedOut
        ? `${validation.capability.label} connection test timed out.`
        : `${validation.capability.label} connection test failed: ${sliceGraphemes(safeMsg, 200)}`,
    };
  }
}

/* A valid bot token is not enough: the bot must be in the channel, or every post to it fails later. */
async function telegramChannelProblem(cfg, fetchImpl) {
  const botId = String(cfg.botToken).split(':')[0];
  let data = null;
  try {
    const res = await fetchImpl(`https://api.telegram.org/bot${cfg.botToken}/getChatMember?${new URLSearchParams({ chat_id: String(cfg.chatId), user_id: botId })}`,
      { redirect: 'error', signal: AbortSignal.timeout(15000), headers: { Accept: 'application/json' } });
    data = JSON.parse(await readTextCapped(res));
  } catch { return 'Telegram did not answer when asked about the channel. Try again.'; }
  if (/chat not found/i.test(String(data?.description || ''))) return 'Telegram cannot find this channel. Check the @username or chat ID, and add the bot to the channel.';
  if (!data?.ok || ['left', 'kicked'].includes(data.result?.status)) return 'The bot is not an admin of this channel. Add it as an admin in Telegram, then try again.';
  return null;
}

function registerConnectTeam(app, db, { requireAuth, key, fetchImpl, lookupImpl, wsFactory, transport, allowDirectToken, autoState } = {}) {
  const workspaceFor = (req, res, minRole = 'viewer') => {
    // Cycle 6 (206): rasta wala id pehle, body/query usay badal nahi sakte
    // Cycle 8 (233): ghalat id (abc/0) par chup chaap personal workspace
    // nahi khulta, saaf 404 ata hai
    const rawId = req.params.id || req.body?.workspace_id || req.query.workspace_id;
    // Cycle 9 (257): true/[1]/'0x1' Number() se 1 ban jatay thay, ghalat
    // type wala id workspace 1 khol deta tha. Sirf asal integer ya digits.
    const idOk = (typeof rawId === 'number' && Number.isInteger(rawId) && rawId >= 1)
      || (typeof rawId === 'string' && /^\d+$/.test(rawId.trim()) && Number(rawId) >= 1);
    if (rawId !== undefined && rawId !== null && rawId !== '' && !idOk) {
      res.status(404).json({ error: 'Workspace not found' }); return null;
    }
    const workspaceId = Number(rawId) || null;
    const ws = workspaceId
      ? db.prepare('SELECT * FROM workspaces WHERE id = ?').get(workspaceId)
      : ensureWorkspace(db, req.userId);
    if (!ws) { res.status(404).json({ error: 'Workspace not found' }); return null; }
    const role = memberRole(db, ws.id, req.userId);
    if (!role || ROLE_RANK[role] < ROLE_RANK[minRole]) {
      res.status(403).json({ error: 'You do not have permission to do this in this workspace' });
      return null;
    }
    return { ws, role };
  };

  // ---------- Connections ----------
  const withSync = (row) => ({ ...publicConnection(row), sync: syncInfo(db, row) });
  app.get('/api/connections', requireAuth, (req, res) => {
    if (!queryKeysOk(req, ['workspace_id', 'limit', 'offset'])) return badQuery(res); // Cycle 23 (602)
    const ctx = workspaceFor(req, res);
    if (!ctx) return;
    // Cycle 22 (595): list had mein hai, total ke saath
    const rawLimit = req.query.limit === undefined ? '1000' : req.query.limit;
    const rawOffset = req.query.offset === undefined ? '0' : req.query.offset;
    if (typeof rawLimit !== 'string' || typeof rawOffset !== 'string'
        || !/^\d+$/.test(rawLimit) || !/^\d+$/.test(rawOffset)
        || Number(rawLimit) < 1 || Number(rawLimit) > 1000
        || Number(rawOffset) > 1000000000) {
      return res.status(400).json({ error: 'limit must be 1-1000 and offset must be 0 to 1000000000' });
    }
    const total = db.prepare('SELECT COUNT(*) c FROM social_connections WHERE workspace_id = ?')
      .get(ctx.ws.id).c;
    const rows = db.prepare(connectionWithPolicy + ' WHERE c.workspace_id = ? ORDER BY c.platform, c.handle, c.id LIMIT ? OFFSET ?')
      .all(ctx.ws.id, Number(rawLimit), Number(rawOffset))
      .map((r) => markExpired(db, r))
      .map((r) => ({ ...withSync(r), ...(autoState ? { auto_publish: autoState(r) } : {}) }));
    res.json({ workspace_id: ctx.ws.id, role: ctx.role, connections: rows,
      total, limit: Number(rawLimit), offset: Number(rawOffset) });
  });

  // Step 1: connect shuru karo. Jawab mein provider ka connect page aur aik state
  // milta hai. Asad wahan aik baar OAuth approve karta hai, bas.
  app.post('/api/connections/start', requireAuth, (req, res) => {
    if (!queryKeysOk(req, [])) return badQuery(res); // Cycle 28 (712)
    if (unknownBody(req.body, ['platform', 'handle', 'provider', 'workspace_id'])) return res.status(400).json({ error: 'Unknown field' }); // Cycle 25 (662)
    const ctx = workspaceFor(req, res, 'admin');
    if (!ctx) return;
    // Cycle 9 (258): object/array String() se '[object Object]' handle ban
    // jata tha. Type sakht hai, jaisay baqi API par hai.
    if ((req.body.platform !== undefined && typeof req.body.platform !== 'string')
        || (req.body.handle !== undefined && typeof req.body.handle !== 'string')
        || (req.body.provider !== undefined && typeof req.body.provider !== 'string')) {
      return res.status(400).json({ error: 'Platform, handle and provider must be text' });
    }
    // Cycle 20 (544): posts API ki tarah alias/chhota naam bhi chalta hai
    const rawPlatform = normPlatform39(req.body.platform || ''); // Cycle 37 (898) + Cycle 38 (918) + Cycle 39 (940)
    const ALIASES20 = { facebook: 'Facebook Page', fb: 'Facebook Page', linkedin: 'LinkedIn Profile', li: 'LinkedIn Profile',
      'linkedin profile': 'LinkedIn Profile', 'linkedin page': 'LinkedIn Page', 'facebook page': 'Facebook Page',
      'facebook group': 'Facebook Group', instagram: 'Instagram', ig: 'Instagram', insta: 'Instagram',
      youtube: 'YouTube', yt: 'YouTube', tiktok: 'TikTok', tt: 'TikTok',
      x: 'X (Twitter)', twitter: 'X (Twitter)', 'x (twitter)': 'X (Twitter)', threads: 'Threads',
      pinterest: 'Pinterest', snapchat: 'Snapchat', telegram: 'Telegram Channel', 'telegram channel': 'Telegram Channel',
      whatsapp: 'WhatsApp Business', 'whatsapp business': 'WhatsApp Business', discord: 'Discord', reddit: 'Reddit',
      googlebusiness: 'Google Business Profile', 'google business': 'Google Business Profile',
      'google business profile': 'Google Business Profile', 'x twitter': 'X (Twitter)', 'you tube': 'YouTube', 'tik tok': 'TikTok', 'whats app': 'WhatsApp Business', 'whats app business': 'WhatsApp Business', 'linked in': 'LinkedIn Profile', 'linked in profile': 'LinkedIn Profile', 'linked in page': 'LinkedIn Page', 'face book': 'Facebook Page', 'face book page': 'Facebook Page', 'face book group': 'Facebook Group', 'fb page': 'Facebook Page', 'fb group': 'Facebook Group', 'li profile': 'LinkedIn Profile', 'li page': 'LinkedIn Page', bluesky: 'Bluesky', mastodon: 'Mastodon', tumblr: 'Tumblr' }; // Cycle 21 (551) + Cycle 37 (897)
    const platform = PLATFORMS.find((x) => x.toLowerCase().replace(/[()]/g, ' ').replace(/[\s\-_/]+/g, ' ').trim() === rawPlatform.toLowerCase())
      || (Object.hasOwn(ALIASES20, rawPlatform.toLowerCase()) ? ALIASES20[rawPlatform.toLowerCase()] : rawPlatform); // Cycle 25 (653)
    // Cycle 12 (341): lamba handle chup chaap kat kar doosra account
    // nahi banta, saaf mana hai
    if (gCount(String(req.body.handle || '').trim()) > 120) { // Cycle 22 (594)
      return res.status(400).json({ error: 'Keep the account handle within 120 characters' });
    }
    // Cycle 40 (957): @@handle aik @ hai, profile link se handle nikalta hai
    let handle = String(req.body.handle || '').trim();
    const prof40 = /^(?:https?:\/\/)?(?:www\.)?(?:instagram\.com|facebook\.com|fb\.com|linkedin\.com|youtube\.com|tiktok\.com|x\.com|twitter\.com|threads\.net|pinterest\.com|snapchat\.com|telegram\.org|t\.me|discord\.com|tumblr\.com)\/(?:in\/|company\/|channel\/|c\/)?@?([A-Za-z0-9._-]{1,60})\/?(?:[?#].*)?$/i.exec(handle)
      || /^(?:https?:\/\/)?(?:www\.)?reddit\.com\/(u\/[A-Za-z0-9_-]{1,60})\/?(?:[?#].*)?$/i.exec(handle)
      || /^(?:https?:\/\/)?(?:www\.)?bsky\.app\/profile\/@?([A-Za-z0-9._-]{1,60})\/?(?:[?#].*)?$/i.exec(handle);
    if (prof40) handle = prof40[1].startsWith('u/') ? prof40[1] : '@' + prof40[1];
    else handle = handle.replace(/^@{2,}(?=\S)/, '@');
    const providerRaw = String(req.body.provider || 'bulkpublish').trim().toLowerCase()
      .replace(/[\s_]+/g, '-'); // Cycle 20 (544) + Cycle 38 (926)
    const provider = { 'bulk-publish': 'bulkpublish', bulkpublish: 'bulkpublish',
      'upload-post': 'upload-post', uploadpost: 'upload-post', manual: 'manual' }[providerRaw] || providerRaw;
    if (!PLATFORMS.includes(platform)) return res.status(400).json({ error: 'Invalid platform' });
    if (!PROVIDERS.includes(provider)) return res.status(400).json({ error: 'Invalid provider (bulkpublish, upload-post or manual)' });
    // Cycle 31 (779): @ ke peeche sirf ZWJ wala handle asal account
    // nahi hai. Space wala page naam asal hai, wo chalta hai.
    if (!handle.trim() || /^@+$/.test(handle) || badChars(handle)
        || !hasVisible(handle.replace(/^@+/, ''))) return res.status(400).json({ error: 'Enter a real username as the account handle, not just @ or unusual characters' }); // Cycle 25 (656/667)
    // Cycle 15 (422): poora profile link handle ki jagah likh dene se
    // connection aisi pehchan par banta tha jo post ke account se
    // kabhi milti hi nahi thi, publish hamesha copy-paste rehta tha
    if (/:\/\//.test(handle) || /\.(com|net|org|io|social)\//i.test(handle)
        || /^@?www\./i.test(handle.trim())) { // Cycle 36 (887)
      return res.status(400).json({ error: 'Enter only the username as the handle, not a full profile link. For example @pixel_2tech' });
    }
    // Cycle 26 (672): '?', '#' ya beech wala '/' handle nahi hai,
    // profile link aur publish milan dono toot jatay thay.
    // Reddit wala 'u/naam' asal shakl hai, wo chalta hai.
    // Cycle 37 (901): ajeeb punctuation wala handle asal nahi hai,
    // space wala page naam chalta hai
    if (/[?#\\:<>{}|`"]/.test(handle)
        || (handle.includes('/') && !/^u\/[^/]+$/i.test(handle))
        || ((handle.replace(/^@+/, '').match(/@/g) || []).length > 1)
        || (!/\s/.test(handle) && /[;&=%()\[\]*!~^,]/.test(handle))) { // Cycle 36 (887)
      return res.status(400).json({ error: 'Enter only the username as the handle; a handle containing ?, # or / is not allowed. For example @pixel_2tech' });
    }
    const state = crypto.randomBytes(24).toString('base64url');
    // Cycle 14 (377): '@handle' aur 'handle' aik hi connection hai,
    // doosri row ban kar guard ko kai account nahi dikhati
    const existing = db.prepare(
      `SELECT * FROM social_connections WHERE workspace_id = ? AND platform = ?
       AND omni_norm(handle) = omni_norm(?) ORDER BY id LIMIT 1`
    ).get(ctx.ws.id, platform, handle);
    let id;
    if (existing) {
      id = existing.id;
      // Cycle 12 (326): chalta connection doosray provider par le
      // jane se purana token/external id naye provider ke naam lag
      // jata tha aur status connected hi rehta tha. Provider badalna
      // hai to pehle disconnect karo, phir naye provider se connect.
      if (existing.status === 'connected' && existing.provider !== provider) {
        return res.status(409).json({
          error: `This account is already connected through ${existing.provider}. To change the provider, disconnect it first, then connect through ${provider}.`,
        });
      }
      // Issue 161: chalta hua connection dobara connect shuru karne par
      // pending nahi hota; purana connected haal mehfooz rehta hai jab tak
      // naya connect mukammal na ho jaye (beech mein cancel ho to purana chalega).
      // Cycle 17 (465): provider badlay to puranay provider ka token/pehchan
      // naye ke naam nahi rehta, connect adhoora reh jaye tab bhi nahi
      if (existing.provider !== provider && existing.status !== 'connected') {
        db.prepare(`UPDATE social_connections SET access_token_enc = NULL,
          refresh_token_enc = NULL, external_account_id = '', scopes = '',
          token_expires_at = NULL, connected_at = NULL WHERE id = ?`).run(id);
      }
      db.prepare(
        `UPDATE social_connections SET provider = ?,
         status = CASE WHEN status = 'connected' THEN 'connected' ELSE 'pending' END,
         state_hash = ?, state_expires_at = datetime('now', '+30 minutes'),
         connected_by = ?, updated_at = datetime('now') WHERE id = ?`
      ).run(provider, hashState(state), req.userId, id);
    } else {
      const info = db.prepare(
        `INSERT INTO social_connections (workspace_id, connected_by, provider, platform, handle, status, state_hash, state_expires_at)
         VALUES (?, ?, ?, ?, ?, 'pending', ?, datetime('now', '+30 minutes'))`
      ).run(ctx.ws.id, req.userId, provider, platform, handle, hashState(state));
      id = Number(info.lastInsertRowid);
    }
    audit(db, ctx.ws.id, req.userId, 'connection.started', `${platform} ${handle}`);
    const envConnectUrl = providerEnv(provider, 'CONNECT_URL');
    // Cycle 19 (511): env wala connect link javascript/http/password
    // wala ho to frontend ko nahi jata, asal provider page lagta hai
    const connectUrl = (envConnectUrl && secretUrlOk(envConnectUrl)) ? envConnectUrl
      : (provider === 'bulkpublish' ? 'https://app.bulkpublish.com' : provider === 'upload-post' ? 'https://www.upload-post.com' : '');
    res.json({ connection_id: id, workspace_id: ctx.ws.id, platform, handle, provider, connect_url: connectUrl, state });
  });

  // Step 2: OAuth approve honay ke baad connection save. Do tareeqay:
  // (a) provider reference: token provider (BulkPublish) ke paas rehta hai,
  //     hum sirf external_account_id save karte hain
  // (b) direct token: access/refresh token encrypted save hota hai, kabhi wapis nahi jata
  const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
  const sessionStillActive = (req) => {
    if (req.tokenVersion === undefined) return true;
    const u = db.prepare('SELECT token_version FROM users WHERE id = ?').get(req.userId);
    return Boolean(u && u.token_version === req.tokenVersion);
  };
  app.post('/api/connections/complete', requireAuth, asyncRoute(async (req, res) => {
    if (!queryKeysOk(req, [])) return badQuery(res); // Cycle 28 (712)
    if (unknownBody(req.body, ['connection_id', 'state', 'external_account_id', 'access_token', 'refresh_token', 'scopes', 'expires_in', 'token_expires_at' /* client expiry jaan boojh kar ignore hoti hai, provider wali lagti hai */])) return res.status(400).json({ error: 'Unknown field' }); // Cycle 25 (662)
    const id = strictId(req.body.connection_id);
    const row = id ? db.prepare('SELECT * FROM social_connections WHERE id = ?').get(id) : null;
    if (!row) return res.status(404).json({ error: 'Connection not found' });
    const role = memberRole(db, row.workspace_id, req.userId);
    if (!role || ROLE_RANK[role] < ROLE_RANK.admin) {
      return res.status(403).json({ error: 'You do not have permission to connect' });
    }
    // Cycle 9 (258): complete par bhi type sakht, object token/scopes
    // '[object Object]' ban kar save nahi hotay
    for (const f of ['state', 'external_account_id', 'access_token', 'refresh_token', 'scopes']) {
      if (req.body[f] !== undefined && req.body[f] !== null && typeof req.body[f] !== 'string') {
        return res.status(400).json({ error: `${f} must be sent as text` });
      }
    }
    // Cycle 13 (349): lambi value chup chaap kat kar doosri pehchan
    // nahi banti, aur be-had bara token encrypted save nahi hota
    if (String(req.body.external_account_id || '').length > 200
        || String(req.body.scopes || '').length > 500
        || String(req.body.access_token || '').length > 8192
        || String(req.body.refresh_token || '').length > 8192
        || String(req.body.state || '').length > 200) {
      return res.status(400).json({ error: 'The connection data is too long, start again' });
    }
    // Cycle 19 (513): khali/space wala token connected nahi lagata,
    // aur refresh token akela direct nahi liya jata
    for (const f of ['external_account_id', 'access_token', 'refresh_token', 'scopes']) {
      if (typeof req.body[f] === 'string') req.body[f] = req.body[f].trim();
    }
    if (req.body.refresh_token && !req.body.access_token) {
      return res.status(400).json({ error: 'A refresh token alone cannot connect an account; connect at the provider and use the verify route', status: row.status });
    }
    if (!req.body.state || hashState(req.body.state) !== row.state_hash) {
      return res.status(400).json({ error: 'State does not match, start the connection again' });
    }
    // Cycle 20 (528): expiry hi na ho to purana state hamesha nahi chalta
    if (!row.state_expires_at || row.state_expires_at <= new Date().toISOString().slice(0, 19).replace('T', ' ')) {
      return res.status(400).json({ error: 'The connection time limit (30 minutes) has passed, start again' });
    }
    // Cycle 27 (697): kharab external id/scopes chup chaap khali
    // nahi hotay, connected account adhoori pehchan par nahi lagta.
    if (req.body.external_account_id
        && cleanExternalId(req.body.external_account_id, row.handle) === null) {
      return res.status(400).json({ error: 'external_account_id is not in a valid format', status: row.status });
    }
    if (req.body.scopes && cleanScopes(req.body.scopes) === null) {
      return res.status(400).json({ error: 'scopes are not in a valid format', status: row.status });
    }
    // Issue 89: direct token browser se hota hua server nahi ayega. Default
    // band hai; sirf apnay server par jaan boojh kar ALLOW_DIRECT_TOKEN=1 ho
    // tab khulta hai. Aam rasta provider verify (server se server) hai.
    if ((req.body.access_token || req.body.refresh_token)
        && !(allowDirectToken || process.env.ALLOW_DIRECT_TOKEN === '1')) {
      return res.status(400).json({
        error: 'Direct tokens are not accepted from the browser. Connect at the provider and use the verify route; the token stays with the provider.',
        status: row.status,
      });
    }
    // Issue 51: sirf OK dabane se connected nahi lagta. Ya direct token aye
    // (encrypted save hota hai), ya provider ka verify endpoint server se
    // confirm kare ke ye account asal mein connect hai. Dono na hon to
    // connection pending rehta hai, jhoota connected nahi lagta.
    let verifiedExternalId = '';
    let verifiedScopes = ''; // Cycle 18 (482)
    let verifiedExpiresAt = null; // Cycle 19 (513)
    if (!req.body.access_token) {
      const verifyUrlRaw = providerEnv(row.provider, 'VERIFY_URL');
      const verifyUrl = verifyUrlRaw && secretUrlOk(verifyUrlRaw) ? verifyUrlRaw : '';
      if (!verifyUrl) {
        audit(db, row.workspace_id, req.userId, 'connection.unverified', `${row.platform} ${row.handle}`,
          'No provider verify route is set, so the account was not marked connected');
        return res.status(409).json({
          error: 'The connection could not be confirmed with the provider. In the backend .env, set '
            + `${String(row.provider).toUpperCase().replace(/-/g, '_')}_VERIFY_URL. `
            + 'Until then it stays pending, not connected.',
          status: row.status,
        });
      }
      const bpApiKey = providerEnv('bulkpublish', 'API_KEY');
      const rawBpOwner = String(process.env.BULKPUBLISH_OWNER_USER_ID || '').trim();
      const bpOwnerId = /^\d+$/.test(rawBpOwner) && Number(rawBpOwner) >= 1 && Number(rawBpOwner) <= 1000000000
        ? Number(rawBpOwner) : null;
      if (row.provider === 'bulkpublish' && (bpOwnerId !== null || bpApiKey)) {
        const wsRow = db.prepare('SELECT owner_id FROM workspaces WHERE id = ?').get(row.workspace_id);
        if (!bpOwnerId || req.userId !== bpOwnerId || !wsRow || wsRow.owner_id !== bpOwnerId) {
          audit(db, row.workspace_id, req.userId, 'connection.unverified', `${row.platform} ${row.handle}`,
            'BulkPublish key owner check failed');
          return res.status(403).json({
            error: 'Only the BulkPublish key owner can verify BulkPublish connections in their own workspace.',
            status: row.status,
          });
        }
      }
      try {
        const doFetch = fetchImpl || fetch;
        const vr = await doFetch(verifyUrl, {
          method: 'POST',
          redirect: 'error', // Cycle 24 (630): provider key redirect par nahi jati
          headers: { 'Content-Type': 'application/json',
            // Cycle 6 (202): har provider ko usi ki key jati hai,
            // BulkPublish ki key doosray provider ko kabhi nahi
            ...(providerEnv(row.provider, 'API_KEY') ? { Authorization: `Bearer ${providerEnv(row.provider, 'API_KEY')}` } : {}) },
          signal: AbortSignal.timeout(15000),
          body: JSON.stringify({ platform: row.platform, handle: row.handle,
            external_account_id: cleanExternalId(req.body.external_account_id, row.handle) || '' }), // Cycle 23 (606)
        });
        const vdata = await readJsonCapped(vr);
        // Cycle 28 (719): provider jawab object ho, handle/platform text hon
        if (!vdata || typeof vdata !== 'object' || Array.isArray(vdata)
            || (vdata.handle !== undefined && vdata.handle !== null && typeof vdata.handle !== 'string')
            || (vdata.platform !== undefined && vdata.platform !== null && typeof vdata.platform !== 'string')) {
          return res.status(409).json({
            error: 'The provider did not send the account details in a valid format, so the account was not marked connected.',
            status: row.status,
          });
        }
        const handleOk = !vdata.handle
          || String(vdata.handle).trim().normalize('NFC').toLowerCase().replace(/^@+/, '') === String(row.handle).trim().normalize('NFC').toLowerCase().replace(/^@+/, ''); // Cycle 27 (697)
        // Cycle 7 (222): provider doosray platform ka account confirm
        // kare to connected nahi lagta
        // Cycle 21 (551): provider alias (facebook/googlebusiness)
        // bheje to wahi asal platform hai, doosra platform nahi
        const providerPlatform = (() => {
          const raw = normPlatform39(vdata.platform || ''); // Cycle 38 (918) + Cycle 39 (940)
          const aliases = { facebook: 'Facebook Page', linkedin: 'LinkedIn Profile',
            x: 'X (Twitter)', twitter: 'X (Twitter)', telegram: 'Telegram Channel',
            whatsapp: 'WhatsApp Business', googlebusiness: 'Google Business Profile',
            'google business': 'Google Business Profile', ig: 'Instagram', insta: 'Instagram', fb: 'Facebook Page', yt: 'YouTube', tt: 'TikTok', li: 'LinkedIn Profile', 'x twitter': 'X (Twitter)', 'you tube': 'YouTube', 'tik tok': 'TikTok', 'whats app': 'WhatsApp Business', 'linked in': 'LinkedIn Profile' }; // Cycle 38 (918)
          return PLATFORMS.find((x) => x.toLowerCase().replace(/[()]/g, ' ').replace(/[\s\-_/]+/g, ' ').trim() === raw) || (Object.hasOwn(aliases, raw) ? aliases[raw] : vdata.platform); // Cycle 25 (653)
        })();
        const platformOk = !vdata.platform || providerPlatform === row.platform;
        const trueLike35 = (v) => v === true || v === 1
          || (typeof v === 'string' && v.trim().toLowerCase() === 'true');
        // Cycle 35 (863): connected:1, success:true ya status
        // connected bhi waisi hi tasdeeq hai jaisi ok wali hai
        if (!vr.ok || !(trueLike35(vdata.ok) || trueLike35(vdata.connected)
          || trueLike35(vdata.success)
          || ['connected', 'active', 'verified', 'live'].includes(
            String(vdata.status || '').trim().toLowerCase()))
          || providerFalseLike(vdata.ok)
          || providerFalseLike(vdata.connected) // Cycle 33 (834): ok:'true' bhi asal tasdeeq hai
            || providerFalseLike(vdata.success) // Cycle 32 (802)
            || !providerStatusOk(vdata.status) // Cycle 23 (605)
            || !handleOk || !platformOk) { // Cycle 19 (512)
          audit(db, row.workspace_id, req.userId, 'connection.unverified', `${row.platform} ${row.handle}`,
            'The provider did not confirm the account');
          return res.status(409).json({
            error: 'The provider did not confirm this account as connected. Connect it at the provider first, then try again here.',
            status: row.status,
          });
        }
        // Cycle 13 (349): provider object/array bheje to
        // '[object Object]' pehchan ban kar save nahi hoti
        const rawExt = vdata.external_account_id ?? vdata.account_id ?? '';
        const cleanedExt = cleanExternalId(rawExt, row.handle); // Cycle 23 (606)
        if (cleanedExt === null) {
          return res.status(409).json({
            error: 'The provider did not send the account identity in a valid format, so the account was not marked connected.',
            status: row.status,
          });
        }
        verifiedExternalId = cleanedExt;
        // Cycle 18 (482): scopes bhi provider se atay hain, client ke
        // likhay hue scopes connected account par nahi lagtay
        // Cycle 19 (513): expiry provider se ati hai, client ki likhi nahi
        // Cycle 22 (577): expires_in string/true chup chaap ghayab
        // nahi hota, kharab expiry par connected nahi lagta
        if (vdata.expires_in !== undefined && vdata.expires_in !== null
            && !(typeof vdata.expires_in === 'number' && Number.isFinite(vdata.expires_in)
              && vdata.expires_in > 0 && vdata.expires_in <= 10 * 365 * 24 * 3600)) {
          return res.status(409).json({
            error: 'The provider did not send the token expiry as a valid number, so the account was not marked connected.',
            status: row.status,
          });
        }
        if (typeof vdata.expires_in === 'number' && Number.isFinite(vdata.expires_in)
            && vdata.expires_in > 0 && vdata.expires_in <= 10 * 365 * 24 * 3600) {
          verifiedExpiresAt = expiryString(new Date(Date.now() + vdata.expires_in * 1000)); // Cycle 34 (851)
        } else if (vdata.token_expires_at) {
          const parsedExp = parseExpiry(vdata.token_expires_at);
          // Cycle 21 (552): kharab expiry chup chaap ghayab nahi hoti
          if (!parsedExp) {
            return res.status(409).json({
              error: 'The provider did not send the token expiry as a valid date, so the account was not marked connected.',
              status: row.status,
            });
          }
          verifiedExpiresAt = expiryString(parsedExp); // Cycle 34 (851)
        }
        const rawScopes = vdata.scopes;
        // Cycle 22 (577): kharab scopes chup chaap khali nahi hotay
        if (rawScopes !== undefined && rawScopes !== null
            && !(typeof rawScopes === 'string' && rawScopes.length <= 500)
            && !(Array.isArray(rawScopes) && rawScopes.every((x) => typeof x === 'string')
              && rawScopes.join(' ').length <= 500)) {
          return res.status(409).json({
            error: 'The provider did not send scopes in a valid format, so the account was not marked connected.',
            status: row.status,
          });
        }
        if (rawScopes !== undefined && rawScopes !== null && cleanScopes(rawScopes) === null) {
          return res.status(409).json({
            error: 'The provider did not send scopes in a valid format, so the account was not marked connected.',
            status: row.status,
          });
        } // Cycle 27 (697)
        verifiedScopes = cleanScopes(rawScopes) || ''; // Cycle 23 (606)
      } catch (e) {
        return res.status(502).json({ error: 'Could not reach the provider verify route, so the account was not marked connected. Try again.' });
      }
    }
    // (verifiedExternalId verify walay rastay se ata hai)
    // Cycle 5: expires_in number ho aur token_expires_at asal tareekh ho,
    // warna ghalat expiry connection ko foran expire dikha deti thi
    let expiresAt = verifiedExpiresAt;
    if (!req.body.access_token && (req.body.expires_in !== undefined || req.body.token_expires_at)) {
      // Cycle 19 (513): verify walay rastay par client expiry nahi lagata
      expiresAt = verifiedExpiresAt;
    } else if (req.body.expires_in !== undefined && req.body.expires_in !== null && req.body.expires_in !== '') {
      const secs = req.body.expires_in;
      if (typeof secs !== 'number' || !Number.isFinite(secs) || secs <= 0 || secs > 10 * 365 * 24 * 3600) {
        return res.status(400).json({ error: 'expires_in is not a valid number' });
      }
      expiresAt = expiryString(new Date(Date.now() + secs * 1000)); // Cycle 34 (851)
    } else if (req.body.token_expires_at) {
      const parsed = parseExpiry(req.body.token_expires_at);
      if (!parsed) return res.status(400).json({ error: 'token_expires_at is not a valid date' });
      expiresAt = expiryString(parsed); // Cycle 34 (851)
    }
    // Cycle 27 (700): expiry 10 saal se aagay ho to connected nahi
    // lagta, expires_in wali had har rastay par aik hai.
    if (expiresAt && parseExpiry(expiresAt)
        && parseExpiry(expiresAt).getTime() > Date.now() + 10 * 365 * 24 * 3600 * 1000) {
      return res.status(400).json({
        error: 'The token expiry is too far in the future, so the account was not marked connected. Reconnect at the provider and try again.',
        status: row.status,
      });
    }
    // Cycle 15 (402): guzri hui expiry par 'connected' lag jata tha,
    // phir pehli list par hi reconnect ban jata tha. Saaf mana hai.
    if (expiresAt && parseExpiry(expiresAt) <= new Date()) {
      return res.status(400).json({
        error: 'The token has already expired, so the account was not marked connected. Reconnect at the provider and try again.',
        status: row.status,
      });
    }
    if (!sessionStillActive(req)) {
      return res.status(401).json({ error: 'Your session has ended, log in again' });
    }
    const postFetchRole = memberRole(db, row.workspace_id, req.userId);
    if (!postFetchRole || ROLE_RANK[postFetchRole] < ROLE_RANK.admin) {
      return res.status(403).json({ error: 'You do not have permission to connect' });
    }
    if (row.provider === 'bulkpublish') {
      const bpOwner = String(process.env.BULKPUBLISH_OWNER_USER_ID || '').trim();
      const wsOwner = db.prepare('SELECT owner_id FROM workspaces WHERE id = ?').get(row.workspace_id);
      if (bpOwner && (!wsOwner || String(wsOwner.owner_id) !== bpOwner || String(req.userId) !== bpOwner)) {
        return res.status(403).json({ error: 'BulkPublish connection requires the configured workspace owner.' });
      }
    }
    const nowStr = new Date().toISOString().slice(0, 19).replace('T', ' ');
    const completeUpd = db.prepare(
      `UPDATE social_connections SET status = 'connected', connected_by = ?, state_hash = NULL, state_expires_at = NULL,
       external_account_id = ?, access_token_enc = ?, refresh_token_enc = ?,
       token_expires_at = ?, scopes = ?, connected_at = datetime('now'),
       last_checked_at = datetime('now'), updated_at = datetime('now')
       WHERE id = ? AND state_hash = ? AND state_expires_at IS NOT NULL AND state_expires_at > ?`
    ).run(
      req.userId,
      // Cycle 18 (482): pehchan provider ki di hui, ya wo jo client ne
      // bheji aur provider ne verify mein confirm ki. Handle pehchan
      // ban kar save nahi hota.
      verifiedExternalId || cleanExternalId(req.body.external_account_id, row.handle) || '',
      req.body.access_token ? encryptToken(req.body.access_token, key) : null,
      req.body.refresh_token ? encryptToken(req.body.refresh_token, key) : null,
      expiresAt, req.body.access_token ? (cleanScopes(req.body.scopes) || '') : verifiedScopes, id, row.state_hash, nowStr // Cycle 18 (482), Cycle 23 (606)
    );
    // Cycle 4 (181): do complete aik saath ayen to sirf pehla jeet-ta hai
    if (!completeUpd.changes) {
      const latest = db.prepare('SELECT status, state_expires_at FROM social_connections WHERE id = ?').get(id);
      if (!latest) return res.status(404).json({ error: 'Connection not found' });
      if (latest.state_expires_at && latest.state_expires_at <= nowStr) {
        return res.status(400).json({ error: 'The connection time limit (30 minutes) has passed, start again', status: latest.status });
      }
      return res.status(409).json({ error: 'This connection is already complete, start again', status: latest.status });
    }
    audit(db, row.workspace_id, req.userId, 'connection.connected', `${row.platform} ${row.handle}`,
      req.body.access_token ? 'Direct token encrypted save' : 'Provider reference saved, token stays with the provider');
    res.json({ connection: publicConnection(db.prepare(connectionWithPolicy + ' WHERE c.id = ?').get(id)) });
  }));

  const ownConnection = (req, res, minRole = 'admin') => {
    const connId = strictId(req.params.id);
    const row = connId ? db.prepare('SELECT * FROM social_connections WHERE id = ?').get(connId) : null;
    if (!row) { res.status(404).json({ error: 'Connection not found' }); return null; }
    const role = memberRole(db, row.workspace_id, req.userId);
    if (!role || ROLE_RANK[role] < ROLE_RANK[minRole]) {
      res.status(403).json({ error: 'You do not have permission to do this on this connection' });
      return null;
    }
    return row;
  };

  // This pauses our own worker, not a network's independently scheduled posts.
  app.post('/api/connections/:id/publishing', requireAuth, (req, res) => {
    if (!queryKeysOk(req, []) || unknownBody(req.body, ['workspace_id', 'paused', 'revision'])
        || !strictId(req.body.workspace_id) || typeof req.body.paused !== 'boolean'
        || !Number.isSafeInteger(req.body.revision) || req.body.revision < 0)
      return res.status(400).json({ error: 'Choose a workspace, a pause setting and the current queue revision.' });
    db.exec('BEGIN IMMEDIATE');
    try {
      const row = ownConnection(req, res);
      if (!row) { db.exec('ROLLBACK'); return; }
      const { paused, revision } = req.body;
      const current = db.prepare(connectionWithPolicy + ' WHERE c.id = ?').get(row.id);
      if (row.workspace_id !== strictId(req.body.workspace_id) || !publishingEligible(current)
          || revision !== current.revision || Boolean(current.paused) === paused) {
        db.exec('ROLLBACK');
        return res.status(409).json({ error: 'The connection or its queue has changed. Refresh Connections before trying again.' });
      }
      // Do not catch up missed posts on resume, including the current minute.
      const cutoff = paused ? current.resume_after : karachiNowString();
      db.prepare(`INSERT INTO channel_publishing (connection_id, paused, revision, resume_after)
        VALUES (?, ?, ?, ?) ON CONFLICT(connection_id) DO UPDATE SET
        paused=excluded.paused, revision=excluded.revision, resume_after=excluded.resume_after`)
        .run(row.id, Number(paused), revision + 1, cutoff);
      audit(db, row.workspace_id, req.userId, paused ? 'publishing.paused' : 'publishing.resumed',
        `${row.platform} ${row.handle}`, paused ? 'Stop new submissions' : 'Only slots after ' + cutoff + ' Asia/Karachi');
      const connection = publicConnection(db.prepare(connectionWithPolicy + ' WHERE c.id = ?').get(row.id));
      db.exec('COMMIT');
      res.json({ connection });
    } catch (error) {
      rollbackIfActive(db);
      throw error;
    }
  });

  // "Sync posts and numbers": while this is off, the server reads nothing from the platform for this account.
  // Scheduled posts and messages do not depend on it.
  app.post('/api/connections/:id/sync', requireAuth, (req, res) => {
    if (!queryKeysOk(req, []) || unknownBody(req.body, ['workspace_id', 'on']) || typeof req.body.on !== 'boolean'
        || (req.body.workspace_id !== undefined && !strictId(req.body.workspace_id))) {
      return res.status(400).json({ error: 'Send on as true or false' });
    }
    const row = ownConnection(req, res);
    if (!row) return;
    if (req.body.workspace_id !== undefined && row.workspace_id !== strictId(req.body.workspace_id)) return res.status(404).json({ error: 'Connection not found' });
    if (!['connected', 'reconnect_needed'].includes(row.status)) return res.status(409).json({ error: 'Connect this account first' });
    if (!syncSupported(row)) return res.status(409).json({ code: 'SYNC_UNSUPPORTED', error: `OmniSocial cannot read posts and numbers of this ${row.platform} account` });
    if (Boolean(row.sync_paused) === req.body.on) {
      db.prepare('UPDATE social_connections SET sync_paused = ? WHERE id = ?').run(req.body.on ? 0 : 1, row.id);
      audit(db, row.workspace_id, req.userId, req.body.on ? 'connection.sync_on' : 'connection.sync_off', `${row.platform} ${row.handle}`);
    }
    res.json({ connection: withSync(db.prepare(connectionWithPolicy + ' WHERE c.id = ?').get(row.id)) });
  });

  // Public static channel catalog (26 Phase-0 channels; zero secrets)
  app.get('/api/channels/catalog', (req, res) => {
    if (!queryKeysOk(req, [])) return badQuery(res);
    res.json({
      ok: true,
      version: 1,
      platforms: getCatalogPayload(),
    });
  });

  app.get('/api/connections/direct/capabilities', requireAuth, (req, res) => {
    if (!queryKeysOk(req, [])) return badQuery(res);
    res.json({
      supported_platforms: [...SUPPORTED_DIRECT_PLATFORMS],
      capabilities: DIRECT_PUBLISH_CAPABILITIES,
    });
  });

  const publicDirectConnection = (row) => ({
    ...publicConnection(row),
    channel_id: normalizeChannelId(row.platform),
    config_summary: safeDirectConfigSummary(row.platform, row.access_token_enc, key),
  });

  app.get('/api/connections/direct', requireAuth, (req, res) => {
    if (!queryKeysOk(req, ['workspace_id', 'limit', 'offset'])) return badQuery(res);
    const ctx = workspaceFor(req, res, 'viewer');
    if (!ctx) return;
    const rawLimit = req.query.limit === undefined ? '1000' : req.query.limit;
    const rawOffset = req.query.offset === undefined ? '0' : req.query.offset;
    if (typeof rawLimit !== 'string' || typeof rawOffset !== 'string'
        || !/^\d+$/.test(rawLimit) || !/^\d+$/.test(rawOffset)
        || Number(rawLimit) < 1 || Number(rawLimit) > 1000
        || Number(rawOffset) > 1000000000) {
      return res.status(400).json({ error: 'limit must be 1-1000 and offset must be 0 to 1000000000' });
    }
    const total = db.prepare(
      `SELECT COUNT(*) c FROM social_connections WHERE workspace_id = ? AND provider = 'direct' AND status != 'disconnected'`
    ).get(ctx.ws.id).c;
    const rows = db.prepare(
      connectionWithPolicy + ` WHERE c.workspace_id = ? AND c.provider = 'direct' AND c.status != 'disconnected' ORDER BY c.platform, c.handle, c.id LIMIT ? OFFSET ?`
    ).all(ctx.ws.id, Number(rawLimit), Number(rawOffset))
      .map((r) => publicDirectConnection(markExpired(db, r)));
    res.json({
      ok: true,
      workspace_id: ctx.ws.id,
      role: ctx.role,
      connections: rows,
      total,
      limit: Number(rawLimit),
      offset: Number(rawOffset),
    });
  });

  app.post('/api/connections/direct', requireAuth, asyncRoute(async (req, res) => {
    if (!queryKeysOk(req, [])) return badQuery(res);
    if (unknownBody(req.body, ['platform', 'handle', 'config', 'workspace_id', 'check'])
        || (req.body.check !== undefined && typeof req.body.check !== 'boolean')) {
      return res.status(400).json({ error: 'Unknown field' });
    }
    const ctx = workspaceFor(req, res, 'admin');
    if (!ctx) return;
    if (typeof req.body.platform !== 'string' || typeof req.body.handle !== 'string'
        || !req.body.config || typeof req.body.config !== 'object' || Array.isArray(req.body.config)) {
      return res.status(400).json({ error: 'Platform, handle, and direct config object are required.' });
    }
    const spec = getChannelSpec(req.body.platform);
    const directSlug = directPublishPlatform(req.body.platform) || (spec && spec.directSupported ? spec.id : null);
    const platform = (spec && spec.name) || normalizePlatformName(req.body.platform) || '';
    if (!directSlug || !platform || !directPublishPlatform(platform)) {
      const cap = spec && spec.reason ? ` ${spec.reason}` : '';
      return res.status(400).json({ error: `Direct zero-audit publishing is not supported for ${req.body.platform}.${cap}` });
    }
    const handle = String(req.body.handle || '').trim();
    if (!handle || gCount(handle) > 120 || badChars(handle) || /[?#\/]/.test(handle) || !hasVisible(handle.replace(/^@+/, ''))) {
      return res.status(400).json({ error: 'Enter only the username as the account; a handle containing ?, # or / is not allowed' });
    }
    const normalizedInput = normalizeDirectConfigInput(directSlug, req.body.config);
    const validation = validateDirectPublishConfig(platform, normalizedInput);
    if (!validation.ok) {
      const inputSecrets = extractDirectSecrets(directSlug, normalizedInput);
      return res.status(400).json({
        error: redactDirectSecrets(validation.error, inputSecrets),
        code: validation.code,
        errors: (validation.errors || []).map((e) => redactDirectSecrets(e, inputSecrets)),
      });
    }
    if (!key) return res.status(500).json({ error: 'Encryption key is not configured on this server.' });
    let detail = '';
    if (req.body.check) {
      // Ask the platform first, so nothing is shown as connected with a key it refuses.
      const tested = await testDirectConnection(platform, validation.normalized, {
        fetchImpl: fetchImpl || globalThis.fetch, lookupImpl, wsFactory, transport,
      });
      const problem = tested.ok && directSlug === 'telegram'
        ? await telegramChannelProblem(validation.normalized, fetchImpl || globalThis.fetch) : null;
      if (!sessionStillActive(req)) return res.status(401).json({ error: 'Your session has ended, log in again' });
      const roleNow = memberRole(db, ctx.ws.id, req.userId);
      if (!roleNow || ROLE_RANK[roleNow] < ROLE_RANK.admin) {
        return res.status(403).json({ error: 'You do not have permission to do this in this workspace' });
      }
      if (!tested.ok || problem) {
        return res.status(422).json({ ok: false, code: problem ? 'channel_not_ready' : tested.code || 'upstream_error', error: problem || tested.error });
      }
      detail = tested.detail || '';
    }
    const encrypted = encryptToken(JSON.stringify(validation.normalized), key);
    let existing = null;
    let connId;
    db.exec('BEGIN IMMEDIATE');
    try {
      const anyRow = db.prepare(
        `SELECT id, provider, status FROM social_connections WHERE workspace_id = ? AND platform = ? AND omni_norm(handle) = omni_norm(?) ORDER BY id LIMIT 1`
      ).get(ctx.ws.id, platform, handle);
      if (anyRow && anyRow.provider !== 'direct' && anyRow.status === 'connected') {
        db.exec('ROLLBACK');
        return res.status(409).json({
          error: `This account is already connected via ${anyRow.provider}. Disconnect it first before switching to direct publishing.`,
        });
      }
      existing = anyRow && anyRow.provider === 'direct' ? anyRow : null;
      if (anyRow) {
        db.prepare(
          `UPDATE social_connections SET handle = ?, provider = 'direct', status = 'connected', access_token_enc = ?, refresh_token_enc = NULL,
           state_hash = NULL, state_expires_at = NULL, token_expires_at = NULL, scopes = 'direct',
           connected_by = ?, connected_at = datetime('now'), updated_at = datetime('now') WHERE id = ?`
        ).run(handle, encrypted, req.userId, anyRow.id);
        connId = anyRow.id;
      } else {
        const info = db.prepare(
          `INSERT INTO social_connections (workspace_id, platform, handle, provider, status, access_token_enc, scopes, connected_by, connected_at, updated_at)
           VALUES (?, ?, ?, 'direct', 'connected', ?, 'direct', ?, datetime('now'), datetime('now'))`
        ).run(ctx.ws.id, platform, handle, encrypted, req.userId);
        connId = Number(info.lastInsertRowid);
      }
      audit(db, ctx.ws.id, req.userId, 'connection.connected', `${platform} ${handle}`, 'Direct zero-audit channel connected');
      db.exec('COMMIT');
    } catch (txErr) {
      rollbackIfActive(db);
      throw txErr;
    }
    const saved = db.prepare(connectionWithPolicy + ' WHERE c.id = ?').get(connId);
    res.status(existing ? 200 : 201).json({ ok: true, ...(detail ? { checked: true, detail } : {}), connection: publicDirectConnection(saved) });
  }));

  app.patch('/api/connections/direct/:id', requireAuth, (req, res) => {
    if (!queryKeysOk(req, [])) return badQuery(res);
    if (unknownBody(req.body, ['custom_name', 'disabled', 'customer_id', 'extra_settings'])) {
      return res.status(400).json({ error: 'Only custom_name, disabled, customer_id, and extra_settings can be updated.' });
    }
    const row = ownConnection(req, res, 'admin');
    if (!row) return;
    if (row.provider !== 'direct') {
      return res.status(404).json({ error: 'Direct connection not found.' });
    }
    const updates = [];
    const params = [];

    if (Object.hasOwn(req.body, 'custom_name')) {
      const rawName = req.body.custom_name;
      if (rawName === null || rawName === '') {
        updates.push('custom_name = ?');
        params.push(null);
      } else if (typeof rawName !== 'string' || gCount(rawName.trim()) > 120 || badChars(rawName) || !hasVisible(rawName)) {
        return res.status(400).json({ error: 'custom_name must be a visible string of 1-120 characters or null.' });
      } else {
        updates.push('custom_name = ?');
        params.push(rawName.trim());
      }
    }

    if (Object.hasOwn(req.body, 'disabled')) {
      if (typeof req.body.disabled !== 'boolean') {
        return res.status(400).json({ error: 'disabled must be a boolean.' });
      }
      updates.push('disabled = ?');
      params.push(req.body.disabled ? 1 : 0);
    }

    if (Object.hasOwn(req.body, 'customer_id')) {
      const rawCust = req.body.customer_id;
      if (rawCust === null || rawCust === '') {
        updates.push('customer_id = ?');
        params.push(null);
      } else if (typeof rawCust !== 'string' || rawCust.trim().length > 64 || badChars(rawCust)) {
        return res.status(400).json({ error: 'customer_id must be a valid customer identifier or null.' });
      } else {
        const custId = rawCust.trim();
        const custRow = db.prepare('SELECT id FROM customers WHERE id = ? AND workspace_id = ?').get(custId, row.workspace_id);
        if (!custRow) {
          return res.status(400).json({ error: 'Selected customer group was not found in this workspace.' });
        }
        updates.push('customer_id = ?');
        params.push(custId);
      }
    }

    if (Object.hasOwn(req.body, 'extra_settings')) {
      const rawExtra = req.body.extra_settings;
      if (rawExtra === null) {
        updates.push('extra_settings = ?');
        params.push('{}');
      } else if (!rawExtra || typeof rawExtra !== 'object' || Array.isArray(rawExtra)) {
        return res.status(400).json({ error: 'extra_settings must be a JSON object.' });
      } else {
        if (Object.keys(rawExtra).some((k) => ['__proto__', 'constructor', 'prototype'].includes(k))) {
          return res.status(400).json({ error: 'extra_settings contains a forbidden key.' });
        }
        const serialized = JSON.stringify(rawExtra);
        if (Buffer.byteLength(serialized, 'utf8') > 8192) {
          return res.status(400).json({ error: 'extra_settings exceeds 8KB limit.' });
        }
        updates.push('extra_settings = ?');
        params.push(serialized);
      }
    }

    if (!updates.length) {
      return res.status(400).json({ error: 'Provide at least one field to update.' });
    }

    updates.push("updated_at = datetime('now')");
    db.exec('BEGIN IMMEDIATE');
    try {
      db.prepare(`UPDATE social_connections SET ${updates.join(', ')} WHERE id = ? AND provider = 'direct'`)
        .run(...params, row.id);
      audit(db, row.workspace_id, req.userId, 'connection.updated', `${row.platform} ${row.handle}`, 'Direct channel lifecycle settings updated');
      db.exec('COMMIT');
    } catch (err) {
      rollbackIfActive(db);
      throw err;
    }
    const updated = db.prepare(connectionWithPolicy + ' WHERE c.id = ?').get(row.id);
    res.json({ ok: true, connection: publicDirectConnection(updated) });
  });

  app.post('/api/connections/direct/:id/test', requireAuth, asyncRoute(async (req, res) => {
    if (!queryKeysOk(req, []) || unknownBody(req.body, [])) return badQuery(res);
    const row = ownConnection(req, res, 'admin');
    if (!row) return;
    if (row.provider !== 'direct') {
      return res.status(404).json({ error: 'Direct connection not found.' });
    }
    if (row.status !== 'connected' || !row.access_token_enc) {
      return res.status(400).json({ ok: false, tested: false, error: 'This direct connection is disconnected. Reconnect it before testing.' });
    }
    if (!key) return res.status(500).json({ ok: false, tested: false, error: 'Encryption key is not configured on this server.' });
    let config;
    try {
      config = JSON.parse(decryptToken(row.access_token_enc, key));
    } catch {
      return res.status(500).json({ ok: false, tested: false, error: 'Could not decrypt saved credentials. Reconnect the channel.' });
    }
    const result = await testDirectConnection(row.platform, config, {
      fetchImpl: fetchImpl || globalThis.fetch,
      lookupImpl,
      wsFactory,
      transport,
    });
    if (!sessionStillActive(req)) {
      return res.status(401).json({ error: 'Your session has ended, log in again' });
    }
    const postRole = memberRole(db, row.workspace_id, req.userId);
    if (!postRole || ROLE_RANK[postRole] < ROLE_RANK.admin) {
      return res.status(403).json({ error: 'You do not have permission to do this on this connection' });
    }
    if (!result.ok) {
      audit(db, row.workspace_id, req.userId, 'connection.test_failed', `${row.platform} ${row.handle}`, result.error || 'Direct test failed');
      const statusCode = result.code === 'ssrf_blocked' || result.code === 'invalid_config' ? 400 : 502;
      return res.status(statusCode).json({
        ok: false,
        tested: false,
        code: result.code || 'upstream_error',
        error: result.error,
      });
    }
    db.prepare(`UPDATE social_connections SET last_checked_at = datetime('now'), updated_at = datetime('now') WHERE id = ? AND provider = 'direct'`)
      .run(row.id);
    audit(db, row.workspace_id, req.userId, 'connection.tested', `${row.platform} ${row.handle}`, result.detail || 'Direct channel verified');
    const updated = db.prepare(connectionWithPolicy + ' WHERE c.id = ?').get(row.id);
    if (!updated) return res.status(404).json({ error: 'Direct connection not found.' });
    res.json({
      ok: true,
      tested: true,
      detail: result.detail,
      connection: publicDirectConnection(updated),
    });
  }));

  app.delete('/api/connections/direct/:id', requireAuth, (req, res) => {
    if (!queryKeysOk(req, []) || unknownBody(req.body, [])) return badQuery(res);
    const row = ownConnection(req, res, 'admin');
    if (!row) return;
    if (row.provider !== 'direct') {
      return res.status(404).json({ error: 'Direct connection not found.' });
    }
    db.prepare(
      `UPDATE social_connections SET status = 'disconnected', access_token_enc = NULL,
       refresh_token_enc = NULL, external_account_id = '', state_hash = NULL, state_expires_at = NULL,
       token_expires_at = NULL, scopes = '', connected_at = NULL,
       updated_at = datetime('now') WHERE id = ? AND provider = 'direct'`
    ).run(row.id);
    audit(db, row.workspace_id, req.userId, 'connection.disconnected', `${row.platform} ${row.handle}`, 'Direct credentials deleted');
    const updated = db.prepare(connectionWithPolicy + ' WHERE c.id = ?').get(row.id);
    res.json({ ok: true, disconnected: true, connection: publicDirectConnection(updated) });
  });

  // Marzi se disconnect, kabhi bhi: token foran delete, status foran badal jata hai
  app.delete('/api/connections/:id', requireAuth, (req, res) => {
    if (!queryKeysOk(req, []) || unknownBody(req.body, [])) return badQuery(res); // Cycle 27 (698)
    const row = ownConnection(req, res);
    if (!row) return;
    db.prepare(
      // Cycle 17 (464): disconnect par scopes/connect tareekh bhi saaf hoti hai
      `UPDATE social_connections SET status = 'disconnected', access_token_enc = NULL,
       refresh_token_enc = NULL, external_account_id = '', state_hash = NULL, state_expires_at = NULL,
       token_expires_at = NULL, scopes = '', connected_at = NULL,
       updated_at = datetime('now') WHERE id = ?`
    ).run(row.id);
    audit(db, row.workspace_id, req.userId, 'connection.disconnected', `${row.platform} ${row.handle}`, 'Token deleted');
    res.json({ ok: true, connection: publicConnection(db.prepare(connectionWithPolicy + ' WHERE c.id = ?').get(row.id)) });
  });

  app.post('/api/connections/:id/refresh', requireAuth, asyncRoute(async (req, res) => {
    if (!queryKeysOk(req, []) || unknownBody(req.body, [])) return badQuery(res); // Cycle 27 (698)
    const row = ownConnection(req, res);
    if (!row) return;
    if (row.status === 'disconnected') return res.status(400).json({ error: 'This account is disconnected, connect it first' });
    // Cycle 16 (445): pending connect refresh se connected nahi banta
    if (row.status === 'pending') return res.status(400).json({ error: 'The connection is incomplete, finish connecting first' });
    const result = await refreshConnection(db, row, { key, fetchImpl });
    if (!sessionStillActive(req)) {
      return res.status(401).json({ error: 'Your session has ended, log in again' });
    }
    const postRefreshRole = memberRole(db, row.workspace_id, req.userId);
    if (!postRefreshRole || ROLE_RANK[postRefreshRole] < ROLE_RANK.admin) {
      return res.status(403).json({ error: 'You do not have permission to do this on this connection' });
    }
    const refreshedRow = db.prepare(connectionWithPolicy + ' WHERE c.id = ?').get(row.id);
    if (!refreshedRow) return res.status(404).json({ error: 'Connection not found' });
    res.json({ ...result, connection: publicConnection(refreshedRow) });
  }));

  // ---------- Workspaces aur team ----------
  app.get('/api/workspaces', requireAuth, (req, res) => {
    if (!queryKeysOk(req, ['limit', 'offset'])) return badQuery(res); // Cycle 23 (602)
    // Cycle 23 (603): workspaces list bhi had mein hai, total ke saath
    const rawLimit = req.query.limit === undefined ? '1000' : req.query.limit;
    const rawOffset = req.query.offset === undefined ? '0' : req.query.offset;
    if (typeof rawLimit !== 'string' || typeof rawOffset !== 'string'
        || !/^\d+$/.test(rawLimit) || !/^\d+$/.test(rawOffset)
        || Number(rawLimit) < 1 || Number(rawLimit) > 1000
        || Number(rawOffset) > 1000000000) {
      return res.status(400).json({ error: 'limit must be 1-1000 and offset must be 0 to 1000000000' });
    }
    ensureWorkspace(db, req.userId);
    const total = db.prepare(
      `SELECT COUNT(*) c FROM workspaces w
       JOIN workspace_members m ON m.workspace_id = w.id
       WHERE m.user_id = ? AND m.status = 'active'`).get(req.userId).c;
    const rows = db.prepare(
      `SELECT w.id, w.name, w.owner_id, m.role FROM workspaces w
       JOIN workspace_members m ON m.workspace_id = w.id
       WHERE m.user_id = ? AND m.status = 'active' ORDER BY w.id LIMIT ? OFFSET ?`
    ).all(req.userId, Number(rawLimit), Number(rawOffset));
    const assignment_members = rows.length ? db.prepare(`SELECT m.id,m.workspace_id,m.role,
      CASE WHEN m.user_id=? THEN 1 ELSE 0 END AS is_me,
      COALESCE(NULLIF(TRIM(u.name),''),'Member #'||m.id) AS name
      FROM workspace_members m JOIN users u ON u.id=m.user_id
      WHERE m.status='active' AND m.role IN ('owner','admin','editor')
      AND m.workspace_id IN (${rows.map(()=>'?').join(',')})
      ORDER BY name,m.id`).all(req.userId,...rows.map(w=>w.id)) : [];
    res.json({ workspaces: rows, assignment_members, total, limit: Number(rawLimit),
      offset: Number(rawOffset), sharing: SHARING_SACH });
  });

  app.post('/api/workspaces', requireAuth, (req, res) => {
    if (!queryKeysOk(req, [])) return badQuery(res); // Cycle 28 (712)
    if (unknownBody(req.body, ['name'])) return res.status(400).json({ error: 'Unknown field, send only name' }); // Cycle 25 (662)
    if (typeof req.body.name !== 'string') return res.status(400).json({ error: 'Enter a workspace name' });
    // Cycle 12 (341): lamba naam chup chaap nahi kat-ta
    if (gCount(req.body.name.trim()) > 120) return res.status(400).json({ error: 'Keep the workspace name within 120 characters' }); // Cycle 22 (594)
    const name = req.body.name.trim();
    if (!name || badChars(name) || !hasVisible(name)) return res.status(400).json({ error: 'Enter a clean workspace name without unusual characters' }); // Cycle 25 (656) + Cycle 30 (753)
    // Cycle 4 (180): workspace + owner member + audit aik saath, adhoora nahi
    let id;
    db.exec('SAVEPOINT ws_create');
    try {
      const info = db.prepare('INSERT INTO workspaces (name, owner_id) VALUES (?, ?)').run(name, req.userId);
      id = Number(info.lastInsertRowid);
      const user = db.prepare('SELECT email FROM users WHERE id = ?').get(req.userId);
      db.prepare(
        `INSERT INTO workspace_members (workspace_id, user_id, email, role, status, accepted_at)
         VALUES (?, ?, ?, 'owner', 'active', datetime('now'))`
      ).run(id, req.userId, user.email);
      audit(db, id, req.userId, 'workspace.created', name);
      db.exec('RELEASE ws_create');
    } catch (e) { db.exec('ROLLBACK TO ws_create'); db.exec('RELEASE ws_create'); throw e; }
    res.status(201).json({ workspace: { id, name, owner_id: req.userId, role: 'owner' } });
  });


  // Basic: workspace rename/delete/leave — pehle ye tha hi nahi, banda phansa rehta tha
  app.put('/api/workspaces/:id', requireAuth, (req, res) => {
    if (!queryKeysOk(req, [])) return badQuery(res); // Cycle 28 (712)
    if (unknownBody(req.body, ['name'])) return res.status(400).json({ error: 'Unknown field, send only name' }); // Cycle 25 (662)
    const ctx = workspaceFor(req, res, 'owner');
    if (!ctx) return;
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name || gCount(name) > 120 || badChars(name) || !hasVisible(name)) return res.status(400).json({ error: 'The workspace name must be 1-120 characters with no unusual characters' }); // Cycle 22 (594) + Cycle 25 (656) + Cycle 30 (753)
    db.prepare('UPDATE workspaces SET name = ? WHERE id = ?').run(name, ctx.ws.id);
    audit(db, ctx.ws.id, req.userId, 'workspace.renamed', name);
    res.json({ ok: true, workspace: { id: ctx.ws.id, name } });
  });

  app.delete('/api/workspaces/:id', requireAuth, (req, res) => {
    if (!queryKeysOk(req, []) || unknownBody(req.body, [])) return badQuery(res); // Cycle 27 (698)
    const ctx = workspaceFor(req, res, 'owner');
    if (!ctx) return;
    if (ctx.ws.owner_id !== req.userId) {
      return res.status(403).json({ error: 'Only the primary owner can delete this workspace.' });
    }
    const mine = db.prepare('SELECT COUNT(*) c FROM workspaces WHERE owner_id = ?').get(req.userId).c;
    if (mine <= 1) return res.status(400).json({ error: 'The last workspace cannot be deleted, create another one first' });
    db.exec('SAVEPOINT ws_delete');
    try {
      db.prepare('DELETE FROM workspace_members WHERE workspace_id = ?').run(ctx.ws.id);
      // Cycle 15 (400): team ki ready post workspace urtay hi personal
      // ready ban jati thi aur purana share link bhi chalta rehta tha
      // (editor ka link ab approve bhi kar sakta tha). Ready wapis
      // draft, approval saaf, share link band. Posts rehti hain.
      db.prepare(`UPDATE share_links SET revoked=1 WHERE review_scope=?
        OR (review_scope IS NULL AND post_id IN (SELECT id FROM posts WHERE workspace_id=?))`)
        .run(`w:${ctx.ws.id}`,ctx.ws.id);
      closeShareSets(db, ctx.ws.id);
      // Cycle 18 (497): team posts ki publish line bhi saath jati hai
      db.prepare(`DELETE FROM publish_queue WHERE post_id IN
        (SELECT id FROM posts WHERE workspace_id = ?)`).run(ctx.ws.id);
      // The retained drafts are new to each original owner's Personal sync
      // dataset. Advance their revisions in this savepoint, otherwise an old
      // device can wipe the retained drafts with a still-valid revision.
      db.prepare(`UPDATE users SET sync_version = sync_version + 1
        WHERE id IN (SELECT DISTINCT user_id FROM posts WHERE workspace_id = ?)`).run(ctx.ws.id);
      db.prepare('UPDATE posts SET team_video_asset_id = NULL WHERE workspace_id = ? AND team_video_asset_id IS NOT NULL')
        .run(ctx.ws.id);
      db.prepare(`UPDATE posts SET workspace_id = NULL, approved_by = NULL,
        status = CASE WHEN status = 'ready' THEN 'draft' ELSE status END
        WHERE workspace_id = ?`).run(ctx.ws.id);
      db.prepare('DELETE FROM whatsapp_thread_meta WHERE workspace_id = ?').run(ctx.ws.id);
      db.prepare('DELETE FROM workspaces WHERE id = ?').run(ctx.ws.id);
      db.exec('RELEASE ws_delete');
    } catch (e) { db.exec('ROLLBACK TO ws_delete'); db.exec('RELEASE ws_delete'); throw e; }
    res.json({ ok: true, deleted: true });
  });

  const revokeIssuedWorkspaceShares = (userId, workspaceId) => { closeShareSets(db, workspaceId, userId); return db.prepare(`UPDATE share_links SET revoked=1
    WHERE user_id=? AND (review_scope=? OR (review_scope IS NULL AND post_id IN
      (SELECT id FROM posts WHERE workspace_id=?)))`).run(userId,`w:${workspaceId}`,workspaceId); };

  app.post('/api/workspaces/:id/leave', requireAuth, (req, res) => {
    if (!queryKeysOk(req, []) || unknownBody(req.body, [])) return badQuery(res); // Cycle 27 (698)
    db.exec('BEGIN IMMEDIATE');
    try {
      const ctx = workspaceFor(req, res, 'viewer');
      if (!ctx) return;
      if (ctx.role === 'owner') {
        const owners = db.prepare(
          `SELECT COUNT(*) c FROM workspace_members WHERE workspace_id = ? AND role = 'owner' AND status = 'active'`
        ).get(ctx.ws.id).c;
        if (owners <= 1) return res.status(400).json({ error: 'You are the only owner. Promote another owner before leaving.' });
      }
      // Cycle 16 (446): janay walay ke share link bhi band hotay hain
      revokeIssuedWorkspaceShares(req.userId, ctx.ws.id);
      // Cycle 17 (450/451): owner jaye to owner_id baqi owner par, aur us ke
      // connect kiye account team ke paas chaltay nahi rehtay
      if (ctx.ws.owner_id === req.userId) {
        const nextOwner = db.prepare(
          `SELECT user_id FROM workspace_members WHERE workspace_id = ? AND role = 'owner'
           AND status = 'active' AND user_id IS NOT NULL AND user_id != ? ORDER BY id LIMIT 1`)
          .get(ctx.ws.id, req.userId);
        if (nextOwner) db.prepare('UPDATE workspaces SET owner_id = ? WHERE id = ?')
          .run(nextOwner.user_id, ctx.ws.id);
      }
      db.prepare(`UPDATE social_connections SET status = 'disconnected', access_token_enc = NULL,
        refresh_token_enc = NULL, external_account_id = '', state_hash = NULL,
        state_expires_at = NULL, token_expires_at = NULL, scopes = '', connected_at = NULL
        WHERE workspace_id = ? AND connected_by = ?`).run(ctx.ws.id, req.userId);
      db.prepare('DELETE FROM workspace_members WHERE workspace_id = ? AND user_id = ?').run(ctx.ws.id, req.userId);
      audit(db, ctx.ws.id, req.userId, 'team.left', ctx.ws.name);
      db.exec('COMMIT');
      res.json({ ok: true, left: true });
    } finally { rollbackIfActive(db); }
  });

  app.get('/api/workspaces/:id/members', requireAuth, (req, res) => {
    if (!queryKeysOk(req, ['limit', 'offset'])) return badQuery(res); // Cycle 23 (602)
    const ctx = workspaceFor(req, res);
    if (!ctx) return;
    // Cycle 22 (595): members list bhi had mein hai, total ke saath
    const rawLimit = req.query.limit === undefined ? '1000' : req.query.limit;
    const rawOffset = req.query.offset === undefined ? '0' : req.query.offset;
    if (typeof rawLimit !== 'string' || typeof rawOffset !== 'string'
        || !/^\d+$/.test(rawLimit) || !/^\d+$/.test(rawOffset)
        || Number(rawLimit) < 1 || Number(rawLimit) > 1000
        || Number(rawOffset) > 1000000000) {
      return res.status(400).json({ error: 'limit must be 1-1000 and offset must be 0 to 1000000000' });
    }
    const totalMembers = db.prepare('SELECT COUNT(*) c FROM workspace_members WHERE workspace_id = ?')
      .get(ctx.ws.id).c;
    let members = db.prepare(
      `SELECT m.id, m.user_id, m.email, m.role, m.status, m.created_at, m.accepted_at, m.invite_expires_at, m.invite_revision, u.name
       FROM workspace_members m LEFT JOIN users u ON u.id = m.user_id
       WHERE m.workspace_id = ? ORDER BY CASE m.role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 WHEN 'editor' THEN 2 ELSE 3 END, m.id
       LIMIT ? OFFSET ?`
    ).all(ctx.ws.id, Number(rawLimit), Number(rawOffset));
    // Cycle 7 (221): viewer/editor ko sab ki email nahi dikhti, sirf
    // admin/owner (jo invite/manage karte hain) poori email dekhte hain.
    // Apni email hamesha apni dikhti hai.
    if (!['admin', 'owner'].includes(ctx.role)) {
      members = members.map((m) => (m.user_id === req.userId ? m : {
        ...m, invite_revision: undefined,
        email: m.email ? m.email.replace(/^[^@]+/, '•••') : m.email,
      }));
    }
    const owner_count = db.prepare("SELECT COUNT(*) n FROM workspace_members WHERE workspace_id=? AND status='active' AND role='owner'").get(ctx.ws.id).n;
    res.json({ workspace: { id: ctx.ws.id, name: ctx.ws.name, owner_id: ctx.ws.owner_id, required_approvals:ctx.ws.requires_two_reviewers ? 2 : 0 }, role: ctx.role, members, owner_count, total: totalMembers, limit: Number(rawLimit), offset: Number(rawOffset), sharing: SHARING_SACH }); // Cycle 22 (595)
  });

  // Invite by email. Email bhejne ki service lagi nahi hai, is liye invite token
  // aik baar jawab mein milta hai jo owner khud bhej de. Database mein sirf hash hai.
  app.post('/api/workspaces/:id/invite', requireAuth, (req, res) => {
    if (!queryKeysOk(req, [])) return badQuery(res); // Cycle 28 (712)
    if (unknownBody(req.body, ['email', 'role', 'replace', 'revision'])
        || (req.body.replace!==undefined && typeof req.body.replace!=='boolean')
        || (Object.hasOwn(req.body, 'revision') && (req.body.replace!==true || !validInviteRevision(req.body.revision)))) {
      return res.status(400).json({ error: 'Choose a valid invitation and role.' });
    } // Cycle 25 (662)
    const ctx = workspaceFor(req, res, 'admin');
    if (!ctx) return;
    if (typeof req.body.email !== 'string' || req.body.email.trim().length > 254) return res.status(400).json({ error: 'Enter a valid email address.' });
    const email = req.body.email.trim().toLowerCase();
    // Cycle 23 (604): role asal text ho, ['editor'] jaisi list nahi
    const role = req.body.role === undefined ? 'editor'
      : (typeof req.body.role === 'string' ? req.body.role.trim().toLowerCase() : req.body.role); // Cycle 38 (926)
    if (!emailShapeOk(email)) return res.status(400).json({ error: 'Enter a valid email address.' }); // Cycle 20 (545), Cycle 23 (597)
    if (!ROLES.includes(role) || role === 'owner') return res.status(400).json({ error: 'Choose Admin, Editor or Viewer.' });
    if (ctx.role === 'admin' && role === 'admin') return res.status(403).json({ error: 'Only an owner can invite an admin.' });
    const existing = db.prepare('SELECT * FROM workspace_members WHERE workspace_id = ? AND email = ?').get(ctx.ws.id, email);
    if (existing && existing.status === 'active') return res.status(409).json({ error: 'This email is already an active member of this workspace.' });
    // Cycle 11 (307): admin dobara invite karke invite hue admin/owner
    // ka role neeche nahi kar sakta
    if (ctx.role === 'admin' && existing && ['admin', 'owner'].includes(existing.role)) {
      return res.status(403).json({ error: 'Only an owner can replace an admin invitation.' });
    }
    if (existing && req.body.replace===false) return res.status(409).json({ error:'A pending invitation already exists. Replace its link from the member list.' });
    if (!existing && req.body.replace===true) return res.status(409).json({ error:'The invitation is no longer pending. Refresh the member list.' });
    if (Object.hasOwn(req.body,'revision') && existing?.invite_revision!==req.body.revision)
      return res.status(409).json({code:'invite_changed',error:'This invitation was changed. Refresh Team before replacing the link.'});
    const revision=crypto.randomUUID();
    const invitedUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    const token = crypto.randomBytes(24).toString('base64url');
    const wrote = existing ? db.prepare(
        `UPDATE workspace_members SET role = ?, invite_token_hash = ?,
         invite_expires_at = datetime('now', '+7 days'), invite_revision = ?,
         invited_by = ?, user_id = ? WHERE id = ? AND workspace_id = ? AND status = 'invited'
           AND invite_revision IS ? AND role = ?`
      ).run(role, hashState(token), revision, req.userId, invitedUser ? invitedUser.id : null, existing.id,
        ctx.ws.id, existing.invite_revision, existing.role)
      : db.prepare(
        `INSERT INTO workspace_members (workspace_id, user_id, email, role, status, invite_token_hash, invite_expires_at, invite_revision, invited_by)
         VALUES (?, ?, ?, ?, 'invited', ?, datetime('now', '+7 days'), ?, ?)
         ON CONFLICT(workspace_id,email) DO NOTHING`
      ).run(ctx.ws.id, invitedUser ? invitedUser.id : null, email, role, hashState(token), revision, req.userId);
    if (!wrote.changes) return res.status(409).json({code:'invite_changed',error:'This invitation was used or changed. Refresh Team before trying again.'});
    audit(db, ctx.ws.id, req.userId, 'team.invited', email, role);
    res.set("Cache-Control","no-store").status(201).json({
      ok: true, invite_revision:revision, email, role, status: 'invited', invite_token: token,
      invite_expires_at: db.prepare('SELECT invite_expires_at FROM workspace_members WHERE workspace_id = ? AND email = ?').get(ctx.ws.id, email).invite_expires_at,
      note: 'No email was sent. Share the link with the intended recipient. The link expires in seven days.',
    });
  });

  app.post('/api/workspaces/:id/accept', requireAuth, (req, res) => {
    if (!queryKeysOk(req, [])) return badQuery(res); // Cycle 28 (712)
    if (unknownBody(req.body, ['token'])) return res.status(400).json({ error: 'Unknown field, send only token' }); // Cycle 25 (662)
    const user = db.prepare('SELECT email FROM users WHERE id = ?').get(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const acceptWsId = strictId(req.params.id);
    const member = acceptWsId ? db.prepare(
      `SELECT * FROM workspace_members WHERE workspace_id = ? AND email = ? AND status = 'invited'`
    ).get(acceptWsId, user.email) : null;
    if (!member || typeof req.body.token !== 'string' || req.body.token.length > 200
        || hashState(req.body.token.trim()) !== member.invite_token_hash) { // Cycle 15 (419) + Cycle 36 (883): copy-paste spaces invite nahi tor-tay
      return res.status(400).json({ error: 'This invitation cannot be used with the signed-in email. It may also have been replaced, canceled or used.' });
    }
    // Cycle 21 (550): expiry hi na ho (purani row) to invite hamesha
    // nahi chalta, naya invite lazmi hai
    if (!member.invite_expires_at || member.invite_expires_at <= new Date().toISOString().slice(0, 19).replace('T', ' ')) {
      return res.status(400).json({ error: 'This invitation expired. Ask a workspace owner or admin for a new link.' });
    }
    // Cycle 24 (629): beech mein invite dobara ban gaya ho (naya
    // token/role) to purana token usay active nahi karta
    const updInvite = db.prepare(
      `UPDATE workspace_members SET user_id = ?, status = 'active', invite_token_hash = NULL, invite_expires_at = NULL, invite_revision = NULL,
       accepted_at = datetime('now')
       WHERE id = ? AND status = 'invited' AND invite_token_hash = ?
         AND invite_expires_at > ?`
    ).run(req.userId, member.id, member.invite_token_hash,
      new Date().toISOString().slice(0, 19).replace('T', ' '));
    if (!updInvite.changes) {
      return res.status(400).json({ error: 'This invitation cannot be used with the signed-in email. It may also have been replaced, canceled or used.' });
    }
    audit(db, member.workspace_id, req.userId, 'team.joined', user.email, member.role);
    res.json({ ok: true, role: member.role, workspace_id:member.workspace_id });
  });

  app.put('/api/workspaces/:id/members/:memberId', requireAuth, (req, res) => {
    if (!queryKeysOk(req, [])) return badQuery(res); // Cycle 28 (712)
    if (unknownBody(req.body, ['role','primary','from_role']) || (req.body.primary!==undefined && typeof req.body.primary!=='boolean')) return res.status(400).json({ error: 'Unknown field, send only role' }); // Cycle 25 (662)
    const role = typeof req.body.role === 'string' ? req.body.role.trim().toLowerCase() : req.body.role; // Cycle 23 (604) + Cycle 38 (926)
    if (typeof role !== 'string' || !ROLES.includes(role) || (req.body.primary===true && role!=='owner'))
      return res.status(400).json({ error: 'Choose a valid workspace role.' });
    db.exec('BEGIN IMMEDIATE');
    try {
      const ctx = workspaceFor(req, res, 'owner');
      if (!ctx) return;
      const member = db.prepare('SELECT * FROM workspace_members WHERE id = ? AND workspace_id = ?')
        .get(strictId(req.params.memberId) || -1, ctx.ws.id);
      if (!member) return res.status(404).json({ error: 'Workspace member not found.' });
      const isPrimary = ctx.ws.owner_id === req.userId;
      if (!isPrimary && (req.body.primary === true
          || (role === 'owner' && req.body.primary !== false)
          || (member.user_id && member.user_id === ctx.ws.owner_id))) {
        return res.status(403).json({ error: 'Only the primary owner can transfer primary ownership or change the primary owner’s role.' });
      }
      if (req.body.from_role!==undefined && req.body.from_role!==member.role)
        return res.status(409).json({error:'This member’s role changed. Refresh before making another change.'});
      // Cycle 5: invite wala banda owner nahi banta jab tak join na kar le,
      // warna workspace ka owner_id puranay owner par atka rehta tha
      if (role === 'owner' && member.status !== 'active') {
        return res.status(400).json({ error: 'The member must accept their invitation before becoming an owner.' });
      }
      if (member.role === 'owner' && role !== 'owner') {
        const owners = db.prepare(
          `SELECT COUNT(*) c FROM workspace_members WHERE workspace_id = ? AND role = 'owner' AND status = 'active'`
        ).get(ctx.ws.id).c;
        if (owners <= 1) return res.status(400).json({ error: 'Promote another owner before changing the only owner’s role.' });
      }
      if (member.status === 'invited' && role !== member.role) {
        const nextRev = crypto.randomUUID();
        db.prepare('UPDATE workspace_members SET role = ?, invite_revision = ? WHERE id = ?')
          .run(role, nextRev, member.id);
      } else {
        db.prepare('UPDATE workspace_members SET role = ? WHERE id = ?').run(role, member.id);
      }
      // Cycle 18 (496): admin se neeche janay walay ke connect kiye
      // account aur viewer banay walay ke share link chaltay nahi rehtay
      if (member.user_id && ROLE_RANK[role] < ROLE_RANK.admin
          && ROLE_RANK[member.role] >= ROLE_RANK.admin) {
        db.prepare(`UPDATE social_connections SET status = 'disconnected',
          access_token_enc = NULL, refresh_token_enc = NULL, external_account_id = '',
          state_hash = NULL, state_expires_at = NULL, token_expires_at = NULL,
          scopes = '', connected_at = NULL
          WHERE workspace_id = ? AND connected_by = ?`).run(ctx.ws.id, member.user_id);
      }
      if (member.user_id && role === 'viewer' && member.role !== 'viewer') {
        revokeIssuedWorkspaceShares(member.user_id, ctx.ws.id);
      }
      // Cycle 6 (205): owner neeche jaye aur owner_id usi par tha to
      // baqi owner par le jao, scheduler guard puranay ko na dekhe
      if (member.role === 'owner' && role !== 'owner' && ctx.ws.owner_id === member.user_id) {
        const nextOwner = db.prepare(
          `SELECT user_id FROM workspace_members WHERE workspace_id = ? AND role = 'owner' AND status = 'active' AND user_id IS NOT NULL ORDER BY id LIMIT 1`
        ).get(ctx.ws.id);
        if (nextOwner) db.prepare('UPDATE workspaces SET owner_id = ? WHERE id = ?').run(nextOwner.user_id, ctx.ws.id);
      }
      // Legacy clients omit primary and historically transfer it. New clients
      // choose co-owner or primary owner explicitly instead of conflating them.
      if (isPrimary && role === 'owner' && member.user_id && req.body.primary!==false) {
        db.prepare('UPDATE workspaces SET owner_id = ? WHERE id = ?').run(member.user_id, ctx.ws.id);
      }
      audit(db, ctx.ws.id, req.userId, 'team.role_changed', member.email,
        req.body.primary===true?'Made primary owner':`${member.role} to ${role}`);
      const owner_id=db.prepare('SELECT owner_id FROM workspaces WHERE id=?').get(ctx.ws.id).owner_id;
      db.exec('COMMIT');
      res.json({ ok: true, owner_id, member: { id: member.id, email: member.email, role } });
    } finally { rollbackIfActive(db); }
  });

  app.delete('/api/workspaces/:id/invitations/:memberId', requireAuth, (req, res) => {
    const memberId = strictId(req.params.memberId), revision = req.body?.revision;
    if (!memberId || !queryKeysOk(req, []) || unknownBody(req.body, ['revision'])
        || !Object.hasOwn(req.body, 'revision')
        || !validInviteRevision(revision)) return badQuery(res);
    db.exec('BEGIN IMMEDIATE');
    try {
      const ctx = workspaceFor(req, res, 'admin');
      if (!ctx) return;
      const member = db.prepare('SELECT email, role, status, invite_revision FROM workspace_members WHERE workspace_id=? AND id=?')
        .get(ctx.ws.id, memberId);
      if (!member) return res.status(404).json({ error: 'Workspace invitation not found.' });
      if (member.role==='owner' || (ctx.role==='admin' && member.role==='admin')) {
        return res.status(403).json({ error: 'Only an owner can cancel an admin invitation.' });
      }
      if (member.status!=='invited' || member.invite_revision!==revision) {
        return res.status(409).json({ code: 'invite_changed', error: 'This invitation was used or changed. Refresh Team to review the latest state.' });
      }
      const removed=db.prepare("DELETE FROM workspace_members WHERE workspace_id=? AND id=? AND status='invited' AND invite_revision IS ?")
        .run(ctx.ws.id, memberId, revision);
      if (!removed.changes) return res.status(409).json({code:'invite_changed',error:'The invitation is no longer current.'});
      audit(db, ctx.ws.id, req.userId, 'team.invite_canceled', member.email, member.role);
      db.exec('COMMIT');
      res.json({ok:true});
    } finally {
      rollbackIfActive(db);
    }
  });

  app.delete('/api/workspaces/:id/members/:memberId', requireAuth, (req, res) => {
    if (!queryKeysOk(req, []) || unknownBody(req.body, [])) return badQuery(res); // Cycle 27 (698)
    const ctx = workspaceFor(req, res, 'admin');
    if (!ctx) return;
    const member = db.prepare('SELECT * FROM workspace_members WHERE id = ? AND workspace_id = ?')
      .get(strictId(req.params.memberId) || -1, ctx.ws.id);
    if (!member) return res.status(404).json({ error: 'Workspace member not found.' });
    if (member.status === 'invited') {
      return res.status(409).json({ code: 'invite_cancel_required', error: 'Use invitation cancellation with its current revision to cancel a pending invitation.' });
    }
    if (member.user_id && member.user_id === ctx.ws.owner_id && ctx.ws.owner_id !== req.userId) {
      return res.status(403).json({ error: 'Only the primary owner can change or remove the primary owner.' });
    }
    if (member.role === 'owner') return res.status(400).json({ error: 'An owner must change roles or leave voluntarily.' });
    if (ctx.role === 'admin' && member.role === 'admin') {
      return res.status(403).json({ error: 'Only an owner can remove another admin.' });
    }
    if (member.user_id) revokeIssuedWorkspaceShares(member.user_id, ctx.ws.id); // Cycle 16 (446)
    // Cycle 17 (451): nikale gaye member ke account bhi band hotay hain
    if (member.user_id) db.prepare(`UPDATE social_connections SET status = 'disconnected',
      access_token_enc = NULL, refresh_token_enc = NULL, external_account_id = '',
      state_hash = NULL, state_expires_at = NULL, token_expires_at = NULL, scopes = '',
      connected_at = NULL WHERE workspace_id = ? AND connected_by = ?`)
      .run(ctx.ws.id, member.user_id);
    db.prepare('DELETE FROM workspace_members WHERE id = ?').run(member.id);
    audit(db, ctx.ws.id, req.userId, 'team.removed', member.email, member.role);
    res.json({ ok: true });
  });

  app.get('/api/workspaces/:id/audit', requireAuth, (req, res) => {
    if (!queryKeysOk(req, ['limit', 'offset'])) return badQuery(res); // Cycle 23 (602)
    const ctx = workspaceFor(req, res, 'admin');
    if (!ctx) return;
    const rawLimit = req.query.limit === undefined ? '200' : req.query.limit;
    const rawOffset = req.query.offset === undefined ? '0' : req.query.offset;
    if (typeof rawLimit !== 'string' || typeof rawOffset !== 'string'
        || !/^\d+$/.test(rawLimit) || !/^\d+$/.test(rawOffset)
        || Number(rawLimit) < 1 || Number(rawLimit) > 500 || Number(rawOffset) > 1000000000) {
      return res.status(400).json({ error: 'limit must be 1-500 and offset must be 0 to 1000000000' });
    }
    const limit = Number(rawLimit), offset = Number(rawOffset);
    const total = db.prepare('SELECT COUNT(*) c FROM audit_log WHERE workspace_id = ?').get(ctx.ws.id).c;
    const rows = db.prepare(
      `SELECT a.id, a.action, a.target, a.detail, a.created_at, u.email AS actor_email
       FROM audit_log a LEFT JOIN users u ON u.id = a.actor_user_id
       WHERE a.workspace_id = ? ORDER BY a.id DESC LIMIT ? OFFSET ?`
    ).all(ctx.ws.id, limit, offset);
    res.json({ audit: rows, total, limit, offset });
  });
}

module.exports = {
  registerConnectTeam, ensureWorkspace, memberRole, audit, secretUrlOk, testDirectConnection,
  refreshConnection, refreshDueConnections, publicConnection, parseExpiry, expiryState, markExpired, // Cycle 18 (483) PLATFORMS, ROLES, ROLE_RANK, PROVIDERS, providerEnv,
};
