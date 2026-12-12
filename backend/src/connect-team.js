// Social connections (aik baar connect, marzi se disconnect) + Team workspaces
// Usool:
// - OAuth token kabhi frontend ko wapis nahi jata, database mein AES-256-GCM encrypted hai
// - BulkPublish mode mein asal OAuth token BulkPublish ke paas rehta hai, hum sirf
//   provider reference (external account id) save karte hain, token humaray paas ata hi nahi
// - Disconnect par token foran delete, status disconnected, audit log mein entry
// - Token expire ho to refresh hook chalta hai; refresh na ho sakay to sirf usi
//   account par reconnect_needed lagta hai, baqi accounts chaltay rehtay hain
const crypto = require('crypto');
const { encryptToken, decryptToken, hashState } = require('./crypto-box');

const PLATFORMS = ["Instagram", "Facebook Page", "Facebook Group", "LinkedIn Profile", "LinkedIn Page", "YouTube", "TikTok", "X (Twitter)", "Threads", "Pinterest", "Snapchat", "WhatsApp Business", "Telegram Channel", "Discord", "Reddit", "Google Business Profile", "Bluesky", "Mastodon", "Tumblr"];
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
      && (u.protocol === 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname)); // Cycle 30 (769): IPv6 localhost bhi local hai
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
const badQuery = (res) => res.status(400)
  .json({ error: 'Unknown filter in the query. Check the filter name' });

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
  const user = db.prepare('SELECT email, name FROM users WHERE id = ?').get(userId);
  const info = db.prepare('INSERT INTO workspaces (name, owner_id) VALUES (?, ?)')
    .run('My team', userId);
  const workspaceId = Number(info.lastInsertRowid);
  db.prepare(
    `INSERT INTO workspace_members (workspace_id, user_id, email, role, status, accepted_at)
     VALUES (?, ?, ?, 'owner', 'active', datetime('now'))`
  ).run(workspaceId, userId, user ? user.email : '');
  audit(db, workspaceId, userId, 'workspace.created', 'My team');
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

const publicConnection = (row) => ({
  id: row.id,
  workspace_id: row.workspace_id,
  provider: row.provider,
  platform: row.platform,
  handle: row.handle,
  status: row.status,
  scopes: row.scopes,
  token_expires_at: row.token_expires_at,
  has_token: !!row.access_token_enc,
  connected_at: row.connected_at,
  last_checked_at: row.last_checked_at,
  last_refreshed_at: row.last_refreshed_at,
  updated_at: row.updated_at,
  pending_reconnect: Boolean(row.state_hash) && row.status === 'connected',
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
async function refreshConnection(db, row, { key, fetchImpl = fetch, env = process.env } = {}) {
  const refreshToken = decryptToken(row.refresh_token_enc, key);
  const rawUrl = providerEnv(row.provider, 'REFRESH_URL', env) || env.TOKEN_REFRESH_URL || '';
  const url = rawUrl && secretUrlOk(rawUrl) ? rawUrl : '';
  if (!refreshToken || !url) {
    const expAt = parseExpiry(row.token_expires_at);
    if (expAt && expAt <= new Date()) {
      db.prepare(`UPDATE social_connections SET status = 'reconnect_needed', updated_at = datetime('now') WHERE id = ? AND status = ? AND refresh_token_enc IS ?`).run(row.id, row.status, row.refresh_token_enc);
      audit(db, row.workspace_id, row.connected_by, 'connection.reconnect_needed', `${row.platform} ${row.handle}`, 'Refresh route not found');
      return { ok: false, refreshed: false, status: 'reconnect_needed',
        note: 'The token has expired and there is no way to refresh it. Connect again' };
    }
    // Sach: refresh hua hi nahi, to "valid hai" wali tasalli nahi di
    // jati. BulkPublish mode mein token/expiry provider ke paas hai,
    // asal haal wahi bata sakta hai.
    if (!refreshToken) {
      return { ok: false, refreshed: false, status: row.status,
        expiry_managed_by: 'provider',
        note: 'Refresh did not run: in this mode the token is held by the provider (BulkPublish), '
          + 'and OmniSocial has no refresh token. Expiry and reconnect are handled by the provider, '
          + 'so whether the account is connected there is the real status. '
          + 'OmniSocial cannot confirm that the token is valid.' };
    }
    return { ok: false, refreshed: false, status: row.status,
      note: expAt
        ? `Refresh did not run: no refresh endpoint is set (set ${String(row.provider).toUpperCase().replace(/-/g, '_')}_REFRESH_URL or TOKEN_REFRESH_URL). The saved expiry is ${row.token_expires_at}. Connect again after that.`
        : 'Refresh did not run: no refresh endpoint is set and no token expiry is saved, so OmniSocial cannot confirm that the token is valid.' };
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
      throw new Error('The provider response was not in the expected format');
    }
    if (data.handle !== undefined && data.handle !== null
        && (typeof data.handle !== 'string'
          || data.handle.trim().normalize('NFC').toLowerCase().replace(/^@+/, '')
            !== String(row.handle).trim().normalize('NFC').toLowerCase().replace(/^@+/, ''))) {
      throw new Error('The provider returned a token for a different account');
    }
    if (data.platform !== undefined && data.platform !== null) {
      const aliases = { facebook: 'Facebook Page', linkedin: 'LinkedIn Profile',
        x: 'X (Twitter)', twitter: 'X (Twitter)', telegram: 'Telegram Channel',
        whatsapp: 'WhatsApp Business', googlebusiness: 'Google Business Profile',
        'google business': 'Google Business Profile', ig: 'Instagram', insta: 'Instagram', fb: 'Facebook Page', yt: 'YouTube', tt: 'TikTok', li: 'LinkedIn Profile', 'x twitter': 'X (Twitter)', 'you tube': 'YouTube', 'tik tok': 'TikTok', 'whats app': 'WhatsApp Business', 'linked in': 'LinkedIn Profile' }; // Cycle 38 (918)
      const rawP = typeof data.platform === 'string' ? normPlatform39(data.platform) : ''; // Cycle 38 (918) + Cycle 39 (940)
      const plat = PLATFORMS.find((x) => x.toLowerCase().replace(/[()]/g, ' ').replace(/[\s\-_/]+/g, ' ').trim() === rawP)
        || (Object.hasOwn(aliases, rawP) ? aliases[rawP] : null);
      if (plat !== row.platform) throw new Error('The provider returned a token for a different platform');
    }
    let refreshScopes = row.scopes || '';
    if (data.scopes !== undefined && data.scopes !== null) {
      const scopesOk = (typeof data.scopes === 'string' && data.scopes.length <= 500)
        || (Array.isArray(data.scopes) && data.scopes.every((x) => typeof x === 'string')
          && data.scopes.join(' ').length <= 500);
      const cleaned = scopesOk ? cleanScopes(data.scopes) : null;
      if (cleaned === null) throw new Error('The provider returned scopes in an unexpected format');
      refreshScopes = cleaned;
    }
    let refreshExternalId = row.external_account_id || '';
    const rawRefreshExt = data.external_account_id ?? data.account_id;
    if (rawRefreshExt !== undefined && rawRefreshExt !== null && rawRefreshExt !== '') {
      const cleanedExt = cleanExternalId(rawRefreshExt, row.handle);
      if (cleanedExt === null
          || (refreshExternalId && cleanedExt && cleanedExt !== refreshExternalId)) {
        throw new Error('The provider returned the identity of a different account');
      }
      if (cleanedExt) refreshExternalId = cleanedExt;
    }
    // Cycle 19 (512): status failed/disconnected ya khali token par connected nahi lagta
    if (!res.ok || providerFalseLike(data.ok) || providerFalseLike(data.connected)
        || providerFalseLike(data.success) // Cycle 32 (803)
        || !providerStatusOk(data.status) // Cycle 23 (605)
        || typeof data.access_token !== 'string' || !data.access_token.trim()) {
      throw new Error(`Provider responded with: ${res.status}`);
    }
    data.access_token = data.access_token.trim(); // Cycle 28 (719)
    if (typeof data.refresh_token === 'string') data.refresh_token = data.refresh_token.trim();
    // Cycle 18 (483): refresh par bhi token ki wahi had hai jo connect par hai
    if (data.access_token.length > 8192
        || (typeof data.refresh_token === 'string' && data.refresh_token.length > 8192)) {
      throw new Error('The provider returned an oversized token');
    }
    // Cycle 6 (204): ghalat expires_in par purani expiry rehti hai,
    // connection be-wajah reconnect par nahi jata
    // Cycle 21 (552): expires_in sirf asal number hai; string/true
    // Number() se expiry nahi banti, kharab token_expires_at bhi
    // chup chaap purani expiry par nahi chorta
    const secs = typeof data.expires_in === 'number' ? data.expires_in : NaN;
    if (data.expires_in !== undefined && data.expires_in !== null
        && !(Number.isFinite(secs) && secs > 0 && secs <= 10 * 365 * 24 * 3600)) {
      throw new Error('The provider did not return a valid number for expires_in');
    }
    // Cycle 20 (529): provider token_expires_at bheje to wahi expiry hai,
    // purani expiry par atka nahi rehta
    const providerExp = data.token_expires_at ? parseExpiry(data.token_expires_at) : null;
    // Cycle 27 (700): expires_in ki 10 saal wali had token_expires_at
    // par bhi hai, saal 9999 wali expiry connected nahi rakhti.
    if (providerExp && providerExp.getTime() > Date.now() + 10 * 365 * 24 * 3600 * 1000) {
      throw new Error('The provider returned a token expiry too far in the future');
    }
    if (data.token_expires_at && !providerExp) {
      throw new Error('The provider returned a token expiry that is not a valid date');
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
      db.prepare(`UPDATE social_connections SET status = 'reconnect_needed',
        last_checked_at = datetime('now'), updated_at = datetime('now')
        WHERE id = ? AND status = ? AND refresh_token_enc IS ?`)
        .run(row.id, row.status, row.refresh_token_enc);
      audit(db, row.workspace_id, row.connected_by, 'connection.reconnect_needed',
        `${row.platform} ${row.handle}`, 'The refreshed token is already expired');
      return { ok: false, status: 'reconnect_needed',
        note: 'The provider returned an expiry in the past. Connect again' };
    }
    // Cycle 10 (276): refresh chaltay hue disconnect ho jaye to naya
    // token wapis zinda nahi hota. Update sirf tab jab haal aur purana
    // refresh token waisa hi ho jaisa refresh shuru honay par tha.
    const upd = db.prepare(
      `UPDATE social_connections SET access_token_enc = ?, refresh_token_enc = COALESCE(?, refresh_token_enc),
       token_expires_at = ?, scopes = ?, external_account_id = ?, status = 'connected', last_refreshed_at = datetime('now'),
       last_checked_at = datetime('now'), updated_at = datetime('now')
       WHERE id = ? AND status = ? AND refresh_token_enc IS ?`
    ).run(encryptToken(data.access_token, key),
      typeof data.refresh_token === 'string' && data.refresh_token
        ? encryptToken(data.refresh_token, key) : null,
      expiresAt, refreshScopes, refreshExternalId, row.id, row.status, row.refresh_token_enc); // Cycle 28 (719)
    if (!upd.changes) {
      const cur = db.prepare('SELECT status FROM social_connections WHERE id = ?').get(row.id);
      return { ok: false, status: cur ? cur.status : 'disconnected',
        note: 'The connection changed during the refresh, so the new token was not saved' };
    }
    audit(db, row.workspace_id, row.connected_by, 'connection.refreshed', `${row.platform} ${row.handle}`);
    return { ok: true, refreshed: true, status: 'connected' };
  } catch (e) {
    // Cycle 9 (256): token abhi valid ho aur provider aik dafa jawab na
    // de to account reconnect par nahi jata, connected rehta hai.
    // last_checked_at lagta hai taake scheduler har minute dobara na maray.
    const expAt = parseExpiry(row.token_expires_at);
    const stillValid = expAt && expAt > new Date();
    if (stillValid) {
      db.prepare(`UPDATE social_connections SET last_checked_at = datetime('now'), updated_at = datetime('now') WHERE id = ? AND status = ? AND refresh_token_enc IS ?`).run(row.id, row.status, row.refresh_token_enc);
      audit(db, row.workspace_id, row.connected_by, 'connection.refresh_failed', `${row.platform} ${row.handle}`, e.message + ' (the saved expiry has not passed yet, so the account stayed connected)');
      return { ok: false, refreshed: false, status: 'connected', note: 'Refresh did not run. The saved expiry has not passed yet, so the account is kept as connected, but the provider has not confirmed it.' };
    }
    db.prepare(`UPDATE social_connections SET status = 'reconnect_needed', last_checked_at = datetime('now'), updated_at = datetime('now') WHERE id = ? AND status = ? AND refresh_token_enc IS ?`).run(row.id, row.status, row.refresh_token_enc);
    audit(db, row.workspace_id, row.connected_by, 'connection.refresh_failed', `${row.platform} ${row.handle}`, e.message);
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
    if (!e) return true; // Cycle 18 (483): kharab expiry refresh/reconnect par jati hai
    if (e.getTime() > soon) return false;
    // Cycle 9 (256): fail honay ke baad 1 ghanta ruk kar dobara try,
    // har minute provider ko nahi marna (expire ho chuka ho to foran)
    if (e.getTime() > Date.now() && r.last_checked_at) {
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
  note: 'Only workspace posts and social connections are shared in a team or workspace. '
    + 'Outreach, analytics, inbox, accounts, library and bio-links are personal to each user and are not visible to the team.',
};

function registerConnectTeam(app, db, { requireAuth, key, fetchImpl, allowDirectToken } = {}) {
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
      return res.status(400).json({ error: 'limit must be 1 to 1000 and offset 0 to 1000000000' });
    }
    const total = db.prepare('SELECT COUNT(*) c FROM social_connections WHERE workspace_id = ?')
      .get(ctx.ws.id).c;
    const rows = db.prepare('SELECT * FROM social_connections WHERE workspace_id = ? ORDER BY platform, handle, id LIMIT ? OFFSET ?')
      .all(ctx.ws.id, Number(rawLimit), Number(rawOffset))
      .map((r) => publicConnection(markExpired(db, r)));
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
      return res.status(400).json({ error: 'Account handle must be 120 characters or fewer' });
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
    if (!PLATFORMS.includes(platform)) return res.status(400).json({ error: 'Platform is invalid' });
    if (!PROVIDERS.includes(provider)) return res.status(400).json({ error: 'Provider is invalid (bulkpublish, upload-post or manual)' });
    // Cycle 31 (779): @ ke peeche sirf ZWJ wala handle asal account
    // nahi hai. Space wala page naam asal hai, wo chalta hai.
    if (!handle.trim() || /^@+$/.test(handle) || badChars(handle)
        || !hasVisible(handle.replace(/^@+/, ''))) return res.status(400).json({ error: 'Account handle must be a real username, not only @ or unusual characters' }); // Cycle 25 (656/667)
    // Cycle 15 (422): poora profile link handle ki jagah likh dene se
    // connection aisi pehchan par banta tha jo post ke account se
    // kabhi milti hi nahi thi, publish hamesha copy-paste rehta tha
    if (/:\/\//.test(handle) || /\.(com|net|org|io|social)\//i.test(handle)
        || /^@?www\./i.test(handle.trim())) { // Cycle 36 (887)
      return res.status(400).json({ error: 'Handle must be a username, not a full profile link. For example @pixel_2tech' });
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
      return res.status(400).json({ error: 'Handle must be a plain username. Handles with ?, # or / are not allowed. For example @pixel_2tech' });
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
          error: `This account is already connected through ${existing.provider}. To change the provider, disconnect first, then connect through ${provider}.`,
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
  app.post('/api/connections/complete', requireAuth, async (req, res) => {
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
      return res.status(400).json({ error: 'The connect details are too long. Start the connection again' });
    }
    // Cycle 19 (513): khali/space wala token connected nahi lagata,
    // aur refresh token akela direct nahi liya jata
    for (const f of ['external_account_id', 'access_token', 'refresh_token', 'scopes']) {
      if (typeof req.body[f] === 'string') req.body[f] = req.body[f].trim();
    }
    if (req.body.refresh_token && !req.body.access_token) {
      return res.status(400).json({ error: 'A refresh token alone cannot connect an account. Connect on the provider, then use the verify route', status: row.status });
    }
    if (!req.body.state || hashState(req.body.state) !== row.state_hash) {
      return res.status(400).json({ error: 'State did not match. Start the connection again' });
    }
    // Cycle 20 (528): expiry hi na ho to purana state hamesha nahi chalta
    if (!row.state_expires_at || row.state_expires_at <= new Date().toISOString().slice(0, 19).replace('T', ' ')) {
      return res.status(400).json({ error: 'The connect session timed out (30 minutes). Start the connection again' });
    }
    // Cycle 27 (697): kharab external id/scopes chup chaap khali
    // nahi hotay, connected account adhoori pehchan par nahi lagta.
    if (req.body.external_account_id
        && cleanExternalId(req.body.external_account_id, row.handle) === null) {
      return res.status(400).json({ error: 'external_account_id is in an invalid format', status: row.status });
    }
    if (req.body.scopes && cleanScopes(req.body.scopes) === null) {
      return res.status(400).json({ error: 'scopes are in an invalid format', status: row.status });
    }
    // Issue 89: direct token browser se hota hua server nahi ayega. Default
    // band hai; sirf apnay server par jaan boojh kar ALLOW_DIRECT_TOKEN=1 ho
    // tab khulta hai. Aam rasta provider verify (server se server) hai.
    if ((req.body.access_token || req.body.refresh_token)
        && !(allowDirectToken || process.env.ALLOW_DIRECT_TOKEN === '1')) {
      return res.status(400).json({
        error: 'Tokens are not accepted directly from the browser. Connect on the provider and use the verify route. The token stays with the provider.',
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
            error: 'The provider returned the account details in an invalid format, so the account was not marked connected.',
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
          || providerFalseLike(vdata.connected) // Cycle 33 (834): ok:'true' bhi asal tasdeeq hai
            || providerFalseLike(vdata.success) // Cycle 32 (802)
            || !providerStatusOk(vdata.status) // Cycle 23 (605)
            || !handleOk || !platformOk) { // Cycle 19 (512)
          audit(db, row.workspace_id, req.userId, 'connection.unverified', `${row.platform} ${row.handle}`,
            'The provider did not confirm the account');
          return res.status(409).json({
            error: 'The provider did not confirm this account as connected. Connect on the provider first, then try again here.',
            status: row.status,
          });
        }
        // Cycle 13 (349): provider object/array bheje to
        // '[object Object]' pehchan ban kar save nahi hoti
        const rawExt = vdata.external_account_id ?? vdata.account_id ?? '';
        const cleanedExt = cleanExternalId(rawExt, row.handle); // Cycle 23 (606)
        if (cleanedExt === null) {
          return res.status(409).json({
            error: 'The provider returned the account identity in an invalid format, so the account was not marked connected.',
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
            error: 'The provider did not return a valid number for the token expiry, so the account was not marked connected.',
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
              error: 'The provider did not return a valid date for the token expiry, so the account was not marked connected.',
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
            error: 'The provider returned scopes in an invalid format, so the account was not marked connected.',
            status: row.status,
          });
        }
        if (rawScopes !== undefined && rawScopes !== null && cleanScopes(rawScopes) === null) {
          return res.status(409).json({
            error: 'The provider returned scopes in an invalid format, so the account was not marked connected.',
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
      if (!parsed) return res.status(400).json({ error: 'token_expires_at is not a real date' });
      expiresAt = expiryString(parsed); // Cycle 34 (851)
    }
    // Cycle 27 (700): expiry 10 saal se aagay ho to connected nahi
    // lagta, expires_in wali had har rastay par aik hai.
    if (expiresAt && parseExpiry(expiresAt)
        && parseExpiry(expiresAt).getTime() > Date.now() + 10 * 365 * 24 * 3600 * 1000) {
      return res.status(400).json({
        error: 'The token expiry is too far in the future, so the account was not marked connected. Connect again on the provider, then try again.',
        status: row.status,
      });
    }
    // Cycle 15 (402): guzri hui expiry par 'connected' lag jata tha,
    // phir pehli list par hi reconnect ban jata tha. Saaf mana hai.
    if (expiresAt && parseExpiry(expiresAt) <= new Date()) {
      return res.status(400).json({
        error: 'The token has already expired, so the account was not marked connected. Connect again on the provider, then try again.',
        status: row.status,
      });
    }
    db.prepare(
      `UPDATE social_connections SET status = 'connected', state_hash = NULL, state_expires_at = NULL,
       external_account_id = ?, access_token_enc = ?, refresh_token_enc = ?,
       token_expires_at = ?, scopes = ?, connected_at = datetime('now'),
       last_checked_at = datetime('now'), updated_at = datetime('now')
       WHERE id = ? AND state_hash = ?`
    ).run(
      // Cycle 18 (482): pehchan provider ki di hui, ya wo jo client ne
      // bheji aur provider ne verify mein confirm ki. Handle pehchan
      // ban kar save nahi hota.
      verifiedExternalId || cleanExternalId(req.body.external_account_id, row.handle) || '',
      req.body.access_token ? encryptToken(req.body.access_token, key) : null,
      req.body.refresh_token ? encryptToken(req.body.refresh_token, key) : null,
      expiresAt, req.body.access_token ? (cleanScopes(req.body.scopes) || '') : verifiedScopes, id, row.state_hash // Cycle 18 (482), Cycle 23 (606)
    );
    // Cycle 4 (181): do complete aik saath ayen to sirf pehla jeet-ta hai
    if (!db.prepare('SELECT changes() c').get().c) {
      return res.status(409).json({ error: 'This connection is already complete. Start a new one', status: row.status });
    }
    audit(db, row.workspace_id, req.userId, 'connection.connected', `${row.platform} ${row.handle}`,
      req.body.access_token ? 'Direct token encrypted save' : 'Provider reference saved. The token stays with the provider');
    res.json({ connection: publicConnection(db.prepare('SELECT * FROM social_connections WHERE id = ?').get(id)) });
  });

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
    res.json({ ok: true, connection: publicConnection(db.prepare('SELECT * FROM social_connections WHERE id = ?').get(row.id)) });
  });

  app.post('/api/connections/:id/refresh', requireAuth, async (req, res) => {
    if (!queryKeysOk(req, []) || unknownBody(req.body, [])) return badQuery(res); // Cycle 27 (698)
    const row = ownConnection(req, res);
    if (!row) return;
    if (row.status === 'disconnected') return res.status(400).json({ error: 'This account is disconnected. Connect it first' });
    // Cycle 16 (445): pending connect refresh se connected nahi banta
    if (row.status === 'pending') return res.status(400).json({ error: 'The connection is incomplete. Finish connecting first' });
    const result = await refreshConnection(db, row, { key, fetchImpl });
    res.json({ ...result, connection: publicConnection(db.prepare('SELECT * FROM social_connections WHERE id = ?').get(row.id)) });
  });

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
      return res.status(400).json({ error: 'limit must be 1 to 1000 and offset 0 to 1000000000' });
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
    res.json({ workspaces: rows, total, limit: Number(rawLimit),
      offset: Number(rawOffset), sharing: SHARING_SACH });
  });

  app.post('/api/workspaces', requireAuth, (req, res) => {
    if (!queryKeysOk(req, [])) return badQuery(res); // Cycle 28 (712)
    if (unknownBody(req.body, ['name'])) return res.status(400).json({ error: 'Unknown field. Send only name' }); // Cycle 25 (662)
    if (typeof req.body.name !== 'string') return res.status(400).json({ error: 'Enter a workspace name' });
    // Cycle 12 (341): lamba naam chup chaap nahi kat-ta
    if (gCount(req.body.name.trim()) > 120) return res.status(400).json({ error: 'Workspace name must be 120 characters or fewer' }); // Cycle 22 (594)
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
    if (unknownBody(req.body, ['name'])) return res.status(400).json({ error: 'Unknown field. Send only name' }); // Cycle 25 (662)
    const ctx = workspaceFor(req, res, 'owner');
    if (!ctx) return;
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name || gCount(name) > 120 || badChars(name) || !hasVisible(name)) return res.status(400).json({ error: 'Workspace name must be 1 to 120 characters without unusual characters' }); // Cycle 22 (594) + Cycle 25 (656) + Cycle 30 (753)
    db.prepare('UPDATE workspaces SET name = ? WHERE id = ?').run(name, ctx.ws.id);
    audit(db, ctx.ws.id, req.userId, 'workspace.renamed', name);
    res.json({ ok: true, workspace: { id: ctx.ws.id, name } });
  });

  app.delete('/api/workspaces/:id', requireAuth, (req, res) => {
    if (!queryKeysOk(req, []) || unknownBody(req.body, [])) return badQuery(res); // Cycle 27 (698)
    const ctx = workspaceFor(req, res, 'owner');
    if (!ctx) return;
    const mine = db.prepare('SELECT COUNT(*) c FROM workspaces WHERE owner_id = ?').get(req.userId).c;
    if (mine <= 1) return res.status(400).json({ error: 'The last workspace cannot be deleted. Create another one first' });
    db.exec('SAVEPOINT ws_delete');
    try {
      db.prepare('DELETE FROM workspace_members WHERE workspace_id = ?').run(ctx.ws.id);
      // Cycle 15 (400): team ki ready post workspace urtay hi personal
      // ready ban jati thi aur purana share link bhi chalta rehta tha
      // (editor ka link ab approve bhi kar sakta tha). Ready wapis
      // draft, approval saaf, share link band. Posts rehti hain.
      db.prepare(`UPDATE share_links SET revoked = 1 WHERE post_id IN
        (SELECT id FROM posts WHERE workspace_id = ?)`).run(ctx.ws.id);
      // Cycle 18 (497): team posts ki publish line bhi saath jati hai
      db.prepare(`DELETE FROM publish_queue WHERE post_id IN
        (SELECT id FROM posts WHERE workspace_id = ?)`).run(ctx.ws.id);
      db.prepare(`UPDATE posts SET workspace_id = NULL, approved_by = NULL,
        status = CASE WHEN status = 'ready' THEN 'draft' ELSE status END
        WHERE workspace_id = ?`).run(ctx.ws.id);
      db.prepare('DELETE FROM workspaces WHERE id = ?').run(ctx.ws.id);
      db.exec('RELEASE ws_delete');
    } catch (e) { db.exec('ROLLBACK TO ws_delete'); db.exec('RELEASE ws_delete'); throw e; }
    res.json({ ok: true, deleted: true });
  });

  app.post('/api/workspaces/:id/leave', requireAuth, (req, res) => {
    if (!queryKeysOk(req, []) || unknownBody(req.body, [])) return badQuery(res); // Cycle 27 (698)
    const ctx = workspaceFor(req, res, 'viewer');
    if (!ctx) return;
    if (ctx.role === 'owner') {
      const owners = db.prepare(
        `SELECT COUNT(*) c FROM workspace_members WHERE workspace_id = ? AND role = 'owner' AND status = 'active'`
      ).get(ctx.ws.id).c;
      if (owners <= 1) return res.status(400).json({ error: 'You are the last owner. Make someone else an owner first, or delete the workspace' });
    }
    // Cycle 16 (446): janay walay ke share link bhi band hotay hain
    db.prepare(`UPDATE share_links SET revoked = 1 WHERE user_id = ?
      AND post_id IN (SELECT id FROM posts WHERE workspace_id = ?)`).run(req.userId, ctx.ws.id);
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
    res.json({ ok: true, left: true });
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
      return res.status(400).json({ error: 'limit must be 1 to 1000 and offset 0 to 1000000000' });
    }
    const totalMembers = db.prepare('SELECT COUNT(*) c FROM workspace_members WHERE workspace_id = ?')
      .get(ctx.ws.id).c;
    let members = db.prepare(
      `SELECT m.id, m.user_id, m.email, m.role, m.status, m.created_at, m.accepted_at, m.invite_expires_at, u.name
       FROM workspace_members m LEFT JOIN users u ON u.id = m.user_id
       WHERE m.workspace_id = ? ORDER BY CASE m.role WHEN 'owner' THEN 0 WHEN 'admin' THEN 1 WHEN 'editor' THEN 2 ELSE 3 END, m.id
       LIMIT ? OFFSET ?`
    ).all(ctx.ws.id, Number(rawLimit), Number(rawOffset));
    // Cycle 7 (221): viewer/editor ko sab ki email nahi dikhti, sirf
    // admin/owner (jo invite/manage karte hain) poori email dekhte hain.
    // Apni email hamesha apni dikhti hai.
    if (!['admin', 'owner'].includes(ctx.role)) {
      members = members.map((m) => (m.user_id === req.userId ? m : {
        ...m,
        email: m.email ? m.email.replace(/^[^@]+/, '•••') : m.email,
      }));
    }
    res.json({ workspace: { id: ctx.ws.id, name: ctx.ws.name, owner_id: ctx.ws.owner_id }, role: ctx.role, members, total: totalMembers, limit: Number(rawLimit), offset: Number(rawOffset), sharing: SHARING_SACH }); // Cycle 22 (595)
  });

  // Invite by email. Email bhejne ki service lagi nahi hai, is liye invite token
  // aik baar jawab mein milta hai jo owner khud bhej de. Database mein sirf hash hai.
  app.post('/api/workspaces/:id/invite', requireAuth, (req, res) => {
    if (!queryKeysOk(req, [])) return badQuery(res); // Cycle 28 (712)
    if (unknownBody(req.body, ['email', 'role'])) return res.status(400).json({ error: 'Unknown field' }); // Cycle 25 (662)
    const ctx = workspaceFor(req, res, 'admin');
    if (!ctx) return;
    if (typeof req.body.email !== 'string' || req.body.email.trim().length > 254) return res.status(400).json({ error: 'Email is invalid' });
    const email = req.body.email.trim().toLowerCase();
    // Cycle 23 (604): role asal text ho, ['editor'] jaisi list nahi
    const role = req.body.role === undefined ? 'editor'
      : (typeof req.body.role === 'string' ? req.body.role.trim().toLowerCase() : req.body.role); // Cycle 38 (926)
    if (!emailShapeOk(email)) return res.status(400).json({ error: 'Email is invalid' }); // Cycle 20 (545), Cycle 23 (597)
    if (!ROLES.includes(role) || role === 'owner') return res.status(400).json({ error: 'Role must be admin, editor or viewer' });
    if (ctx.role === 'admin' && role === 'admin') return res.status(403).json({ error: 'An admin cannot make another admin. Only the owner can' });
    const existing = db.prepare('SELECT * FROM workspace_members WHERE workspace_id = ? AND email = ?').get(ctx.ws.id, email);
    if (existing && existing.status === 'active') return res.status(409).json({ error: 'This person is already in the team' });
    // Cycle 11 (307): admin dobara invite karke invite hue admin/owner
    // ka role neeche nahi kar sakta
    if (ctx.role === 'admin' && existing && ['admin', 'owner'].includes(existing.role)) {
      return res.status(403).json({ error: 'An admin cannot change another admin invite. Only the owner can' });
    }
    const invitedUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    const token = crypto.randomBytes(24).toString('base64url');
    if (existing) {
      db.prepare(
        `UPDATE workspace_members SET role = ?, status = 'invited', invite_token_hash = ?,
         invite_expires_at = datetime('now', '+7 days'),
         invited_by = ?, user_id = ? WHERE id = ?`
      ).run(role, hashState(token), req.userId, invitedUser ? invitedUser.id : null, existing.id);
    } else {
      db.prepare(
        `INSERT INTO workspace_members (workspace_id, user_id, email, role, status, invite_token_hash, invite_expires_at, invited_by)
         VALUES (?, ?, ?, ?, 'invited', ?, datetime('now', '+7 days'), ?)`
      ).run(ctx.ws.id, invitedUser ? invitedUser.id : null, email, role, hashState(token), req.userId);
    }
    audit(db, ctx.ws.id, req.userId, 'team.invited', email, role);
    res.status(201).json({
      ok: true, email, role, status: 'invited', invite_token: token,
      invite_expires_at: db.prepare('SELECT invite_expires_at FROM workspace_members WHERE workspace_id = ? AND email = ?').get(ctx.ws.id, email).invite_expires_at,
      note: 'Send this token to the invitee. They log in and enter it in the Team section to join. The token will not be shown again and expires in 7 days.',
    });
  });

  app.post('/api/workspaces/:id/accept', requireAuth, (req, res) => {
    if (!queryKeysOk(req, [])) return badQuery(res); // Cycle 28 (712)
    if (unknownBody(req.body, ['token'])) return res.status(400).json({ error: 'Unknown field. Send only token' }); // Cycle 25 (662)
    const user = db.prepare('SELECT email FROM users WHERE id = ?').get(req.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const acceptWsId = strictId(req.params.id);
    const member = acceptWsId ? db.prepare(
      `SELECT * FROM workspace_members WHERE workspace_id = ? AND email = ? AND status = 'invited'`
    ).get(acceptWsId, user.email) : null;
    if (!member || typeof req.body.token !== 'string' || req.body.token.length > 200
        || hashState(req.body.token.trim()) !== member.invite_token_hash) { // Cycle 15 (419) + Cycle 36 (883): copy-paste spaces invite nahi tor-tay
      return res.status(400).json({ error: 'The invite token is invalid or the invite is not for this email' });
    }
    // Cycle 21 (550): expiry hi na ho (purani row) to invite hamesha
    // nahi chalta, naya invite lazmi hai
    if (!member.invite_expires_at || member.invite_expires_at <= new Date().toISOString().slice(0, 19).replace('T', ' ')) {
      return res.status(400).json({ error: 'The invite has expired (7 days). Ask the owner for a new invite' });
    }
    // Cycle 24 (629): beech mein invite dobara ban gaya ho (naya
    // token/role) to purana token usay active nahi karta
    const updInvite = db.prepare(
      `UPDATE workspace_members SET user_id = ?, status = 'active', invite_token_hash = NULL, invite_expires_at = NULL,
       accepted_at = datetime('now')
       WHERE id = ? AND status = 'invited' AND invite_token_hash = ?
         AND invite_expires_at > ?`
    ).run(req.userId, member.id, member.invite_token_hash,
      new Date().toISOString().slice(0, 19).replace('T', ' '));
    if (!updInvite.changes) {
      return res.status(400).json({ error: 'The invite token is invalid or the invite is not for this email' });
    }
    audit(db, member.workspace_id, req.userId, 'team.joined', user.email, member.role);
    res.json({ ok: true, role: member.role });
  });

  app.put('/api/workspaces/:id/members/:memberId', requireAuth, (req, res) => {
    if (!queryKeysOk(req, [])) return badQuery(res); // Cycle 28 (712)
    if (unknownBody(req.body, ['role'])) return res.status(400).json({ error: 'Unknown field. Send only role' }); // Cycle 25 (662)
    const ctx = workspaceFor(req, res, 'owner');
    if (!ctx) return;
    const role = typeof req.body.role === 'string' ? req.body.role.trim().toLowerCase() : req.body.role; // Cycle 23 (604) + Cycle 38 (926)
    if (typeof role !== 'string' || !ROLES.includes(role)) return res.status(400).json({ error: 'Role is invalid' });
    const member = db.prepare('SELECT * FROM workspace_members WHERE id = ? AND workspace_id = ?')
      .get(strictId(req.params.memberId) || -1, ctx.ws.id);
    if (!member) return res.status(404).json({ error: 'Member not found' });
    // Cycle 5: invite wala banda owner nahi banta jab tak join na kar le,
    // warna workspace ka owner_id puranay owner par atka rehta tha
    if (role === 'owner' && member.status !== 'active') {
      return res.status(400).json({ error: 'The invited person must join first. Then they can become an owner' });
    }
    if (member.role === 'owner' && role !== 'owner') {
      const owners = db.prepare(
        `SELECT COUNT(*) c FROM workspace_members WHERE workspace_id = ? AND role = 'owner' AND status = 'active'`
      ).get(ctx.ws.id).c;
      if (owners <= 1) return res.status(400).json({ error: 'The last owner cannot be demoted. Make someone else an owner first' });
    }
    db.prepare('UPDATE workspace_members SET role = ? WHERE id = ?').run(role, member.id);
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
      db.prepare(`UPDATE share_links SET revoked = 1 WHERE user_id = ?
        AND post_id IN (SELECT id FROM posts WHERE workspace_id = ?)`).run(member.user_id, ctx.ws.id);
    }
    // Cycle 6 (205): owner neeche jaye aur owner_id usi par tha to
    // baqi owner par le jao, scheduler guard puranay ko na dekhe
    if (member.role === 'owner' && role !== 'owner' && ctx.ws.owner_id === member.user_id) {
      const nextOwner = db.prepare(
        `SELECT user_id FROM workspace_members WHERE workspace_id = ? AND role = 'owner' AND status = 'active' AND user_id IS NOT NULL ORDER BY id LIMIT 1`
      ).get(ctx.ws.id);
      if (nextOwner) db.prepare('UPDATE workspaces SET owner_id = ? WHERE id = ?').run(nextOwner.user_id, ctx.ws.id);
    }
    // Cycle 4 (176): naya owner bane to workspace ka owner_id bhi wahi ho,
    // warna scheduler/BulkPublish guard puranay owner ko dekhta rehta hai.
    if (role === 'owner' && member.user_id) {
      db.prepare('UPDATE workspaces SET owner_id = ? WHERE id = ?').run(member.user_id, ctx.ws.id);
    }
    audit(db, ctx.ws.id, req.userId, 'team.role_changed', member.email, `${member.role} to ${role}`);
    res.json({ ok: true, member: { id: member.id, email: member.email, role } });
  });

  app.delete('/api/workspaces/:id/members/:memberId', requireAuth, (req, res) => {
    if (!queryKeysOk(req, []) || unknownBody(req.body, [])) return badQuery(res); // Cycle 27 (698)
    const ctx = workspaceFor(req, res, 'admin');
    if (!ctx) return;
    const member = db.prepare('SELECT * FROM workspace_members WHERE id = ? AND workspace_id = ?')
      .get(strictId(req.params.memberId) || -1, ctx.ws.id);
    if (!member) return res.status(404).json({ error: 'Member not found' });
    if (member.role === 'owner') return res.status(400).json({ error: 'The owner cannot be removed from the team' });
    if (ctx.role === 'admin' && member.role === 'admin') {
      return res.status(403).json({ error: 'An admin cannot remove another admin. Only the owner can' });
    }
    if (member.user_id) db.prepare(`UPDATE share_links SET revoked = 1 WHERE user_id = ?
      AND post_id IN (SELECT id FROM posts WHERE workspace_id = ?)`).run(member.user_id, ctx.ws.id); // Cycle 16 (446)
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
      return res.status(400).json({ error: 'limit must be 1 to 500 and offset 0 to 1000000000' });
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
  registerConnectTeam, ensureWorkspace, memberRole, audit, secretUrlOk,
  refreshConnection, refreshDueConnections, publicConnection, parseExpiry, expiryState, markExpired, // Cycle 18 (483) PLATFORMS, ROLES, ROLE_RANK, PROVIDERS, providerEnv,
};
