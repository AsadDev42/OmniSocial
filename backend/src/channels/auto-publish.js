'use strict';

/* Sends the posts of accounts that were connected by the platform's own login.
   auto-publish-drivers.js knows each platform. This file knows the rules that are the same for all of them:
   which login to use and how to renew it, the files, when to try again, and above all that one post goes out once.
   The public call is written down before it is made. When its answer never comes, the post is put on hold and is
   not sent again: only the platform's own answer or a person can settle it. */

const { driverFor, PublishError, isImage, isVideo } = require('./auto-publish-drivers');
const { contentRevision, isContentRevision } = require('../publish-delivery-receipts');
const { validatePublicHttpsUrl, verifyPublicDnsHost } = require('../direct-publishers');
const { encryptToken, decryptToken } = require('../crypto-box');

const scheduler = () => require('../scheduler');
const vault = () => require('./oauth-vault');

const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR, MB = 1024 * 1024;
const PAUSES = [2, 10, 30, 120, 360].map((m) => m * MIN); // between two tries
const ASK_AGAIN = [1, 5, 15, 60, 360].map((m) => m * MIN); // between two questions about an unclear delivery
const MAX_TRIES = 6;
const SLOW_MS = 3 * HOUR; // a platform that needs longer for a file has lost it
const LEASE_MS = 10 * MIN;
const UPLOAD_MS = 90000; // then the next round goes on, so one large video does not stop the others
const PUBLIC_BASES = ['MEDIA_PUBLIC_BASE_URL', 'OMNI_OAUTH_REDIRECT_BASE', 'PUBLIC_ORIGIN', 'OMNI_PUBLIC_ORIGIN'];

const iso = (ms) => new Date(ms).toISOString();
const ms = (d) => (d instanceof Date ? d.getTime() : d ? new Date(d).getTime() : Date.now());
const parse = (raw, fallback) => {
  if (raw && typeof raw === 'object') return raw;
  try { const v = JSON.parse(raw || ''); return v && typeof v === 'object' ? v : fallback; } catch { return fallback; }
};
function expiryMs(value) {
  const v = String(value || '').trim();
  if (!v) return Infinity;
  const at = Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(v) ? v + 'T23:59:59Z' : v.replace(' ', 'T') + (/Z$|[+-]\d{2}:?\d{2}$/.test(v) ? '' : 'Z'));
  return Number.isFinite(at) ? at : 0;
}

/* ---------- Words the pages can show ---------- */
const WORDS = {
  login_ended: ['The login of this account has ended.', 'Connect the account again, then send the post again from Queue.'],
  permission_missing: ['This account did not allow OmniSocial to post.', 'Connect the account again and allow posting, then send the post again from Queue.'],
  limit_reached: ['{p} takes no more posts from this account today.', 'Wait a day, then send the post again from Queue.'],
  media_refused: ['{p} did not take the photo or video.', 'Use another file, then save the post.'],
  media_missing: ['A photo or video of this post is missing.', 'Add the file again, then save the post.'],
  no_public_address: ['{p} fetches the file from this server, and the server has no public https address.', 'Set MEDIA_PUBLIC_BASE_URL on the server, or use a public link to the file.'],
  text_too_long: ['The text is too long for {p}.', 'Shorten the text, then save the post.'],
  text_refused: ['{p} did not take the text.', 'Change the text, then save the post.'],
  duplicate: ['{p} already has a post with the same text.', 'Change the text, or mark this post as posted.'],
  setup_missing: ['Something is missing for {p}.', 'Open the post and fill it in.'],
  platform_down: ['{p} had a problem on its side.', 'Send the post again from Queue later.'],
  no_answer: ['{p} did not answer in time.', 'Send the post again from Queue later.'],
  not_reached: ['OmniSocial could not reach {p}.', 'Check the internet connection of the server, then send the post again from Queue.'],
  not_ready: ['{p} was still working on the file.', 'Send the post again from Queue later.'],
  too_slow: ['{p} did not finish the file in time.', 'Use a smaller file, or send the post again from Queue later.'],
  unclear_answer: ['{p} gave an answer OmniSocial could not read.', 'Send the post again from Queue later.'],
  refused: ['{p} did not take the post.', 'Read what it says, change the post, then send the post again from Queue.'],
  server_error: ['Something went wrong on the OmniSocial server.', 'Send the post again from Queue later.'],
  not_supported: ['OmniSocial cannot post to {p} by itself.', 'Post this one by hand.'],
  unknown_outcome: ['Nobody can tell yet whether this post went out.', 'Look at the account first, then say what you found. It is not sent again by itself.'],
};
function explain(err, label, secrets = []) {
  const known = err instanceof PublishError && WORDS[err.code] ? err.code : 'server_error';
  const said = vault().redactSecrets(err instanceof PublishError ? err.said : '', secrets).replace(/\s+/g, ' ').trim().slice(0, 300);
  const [reason, help] = WORDS[known].map((t) => t.replaceAll('{p}', label));
  return { code: known, reason: reason + (said ? ` ${label} says: "${said.replace(/"/g, "'")}"` : ''), help: (err && err.step) || help };
}
const plain = (code, label, step) => explain(new PublishError(code, '', { step }), label);

/* ---------- The account ---------- */
const LONG = { // logins without a refresh key: the login itself is made longer while it still works
  'instagram-standalone': { url: 'https://graph.instagram.com/refresh_access_token', grant: 'ig_refresh_token' },
  threads: { url: 'https://graph.threads.net/refresh_access_token', grant: 'th_refresh_token',
    first: { url: 'https://graph.threads.net/access_token', grant: 'th_exchange_token' } },
};
/* A new Threads login works for one hour, then it has to be exchanged for one of 60 days. */
function isShort(row) {
  if (!LONG[row.provider] || !LONG[row.provider].first || row.last_refreshed_at) return false;
  const from = expiryMs(row.connected_at || row.updated_at);
  return !row.token_expires_at || expiryMs(row.token_expires_at) - from <= 2 * HOUR;
}
const renewable = (row, now) => Boolean(LONG[row.provider] ? expiryMs(row.token_expires_at) > now : row.refresh_token_enc);
const granted = (row) => new Set(vault().parseScopeList(row.scopes));
/* An empty list means the platform never told us. The platform itself then decides. */
const lacks = (row, wanted) => { const have = granted(row); return have.size > 0 && (wanted || []).some((s) => !have.has(s)); };

/* What stops this account from posting now, or null. */
function accountProblem(row, now = Date.now()) {
  const driver = driverFor(row.provider);
  if (!driver) return plain('not_supported', row.platform);
  if (row.disabled) return { code: 'disabled', reason: 'This account is turned off.', help: 'Turn it on in Accounts.' };
  if (row.status !== 'connected' || !row.access_token_enc) return plain('login_ended', driver.label);
  if (expiryMs(row.token_expires_at) <= now && !renewable(row, now)) return plain('login_ended', driver.label);
  if (lacks(row, driver.scopes[row.provider])) return plain('permission_missing', driver.label);
  return null;
}

/* A login that works and may post. Pausing and resuming its posts makes sense only then. */
const loginReady = (row) => Boolean(driverFor(row.provider)) && !accountProblem(row);

const same = (v) => String(v || '').trim().normalize('NFC').toLowerCase().replace(/^@+/, '');
const COLUMNS = `c.*, COALESCE(q.revision,0) AS queue_revision, COALESCE(q.paused,0) AS paused`;
/* The same rules as for accounts connected with a key: a team post uses its own workspace, and only a login
   that an active owner or admin of that workspace made. */
function resolveLoginConnection(db, post, env = process.env, opts = {}) {
  let rows = [];
  if (post.workspace_id) {
    rows = db.prepare(`SELECT ${COLUMNS} FROM social_connections c
      JOIN workspace_members m ON m.workspace_id = c.workspace_id AND m.user_id = c.connected_by
        AND m.status = 'active' AND m.role IN ('owner','admin')
      LEFT JOIN channel_publishing q ON q.connection_id = c.id
      WHERE c.workspace_id = ? AND c.platform = ? AND c.status IN ('connected','reconnect_needed') ORDER BY c.id`).all(post.workspace_id, post.platform);
  } else if (post.user_id) {
    rows = db.prepare(`SELECT ${COLUMNS} FROM social_connections c JOIN workspaces w ON w.id = c.workspace_id
      LEFT JOIN channel_publishing q ON q.connection_id = c.id
      WHERE w.owner_id = ? AND c.connected_by = ? AND c.platform = ? AND c.status IN ('connected','reconnect_needed') ORDER BY c.id`)
      .all(post.user_id, post.user_id, post.platform);
  }
  rows = rows.filter((r) => driverFor(r.provider));
  if (post.account) rows = rows.filter((r) => same(r.handle) === same(post.account));
  if (!rows.length) return null;
  const no = (w) => ({ ok: false, loginError: true, detail: `${w.reason} ${w.help}`, ...w });
  const now = ms(opts.now), good = rows.filter((r) => !accountProblem(r, now));
  if (!good.length) return no(accountProblem(rows[0], now));
  if (!post.account && new Set(rows.map((r) => same(r.handle))).size > 1) {
    return no({ code: 'choose_account', reason: `Several ${post.platform} accounts are connected.`, help: 'Choose the account on the post.' });
  }
  // Instagram can be connected with both of its logins. That is one account. Two ids of the same login are two accounts.
  if (new Set(good.map((r) => r.external_account_id || r.id)).size > 1 && new Set(good.map((r) => r.provider)).size === 1) {
    return no({ code: 'choose_account', reason: `This ${post.platform} name belongs to two connected accounts.`, help: 'Disconnect the one you do not need.' });
  }
  const hold = scheduler().publishingHoldLookup(db)(post);
  if (hold) {
    const paused = hold === 'paused';
    return { ok: false, loginError: true, hold, code: paused ? 'paused' : 'missed',
      reason: paused ? 'Publishing is paused for this channel.' : 'This slot was missed.', help: paused ? 'Resume it in Accounts.' : 'Set a future time in Edit.',
      detail: paused ? 'Publishing is paused for this channel.' : 'This slot was missed. Set a future time in Edit.' };
  }
  if (!keyOf(env, opts)) return no({ code: 'setup_missing', reason: 'The server cannot open the saved login.', help: 'Set JWT_SECRET on the server.' });
  return { ok: true, mode: 'login', connection: good[0] };
}

function keyOf(env, opts = {}) {
  if (opts.key || opts.tokenKey) return opts.key || opts.tokenKey;
  const secret = env && (env.TOKEN_ENCRYPTION_KEY || env.TOKEN_SECRET), fallback = env && env.JWT_SECRET;
  if (!secret && !fallback) return null;
  try { return require('../crypto-box').loadKey(secret || null, fallback || null); } catch { return null; }
}

/* ---------- Renewing the login ---------- */
const readConnection = (db, id) => db.prepare('SELECT * FROM social_connections WHERE id = ?').get(id);
const stamp = (at) => iso(at).slice(0, 19).replace('T', ' ');

async function makeLonger(db, row, { key, env, fetchImpl, now }) {
  const way = LONG[row.provider], short = isShort(row), step = short ? way.first : way;
  const token = decryptToken(row.access_token_enc, key);
  if (!token) return { ok: false };
  const url = new URL(step.url);
  url.searchParams.set('grant_type', step.grant);
  if (short) {
    const app = vault().resolveOAuthCredentials(db, row.workspace_id, row.provider, { encryptionKey: key, env });
    if (!app) return { ok: false };
    url.searchParams.set('client_secret', app.clientSecret);
  }
  // Meta reads the login from the address here. The address is never logged or shown.
  url.searchParams.set('access_token', token);
  let res, data;
  try {
    res = await fetchImpl(url.toString(), { method: 'GET', redirect: 'error', headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
    data = JSON.parse((await res.text()).slice(0, 65536));
  } catch { return { ok: false, passing: !res || res.status >= 500 }; }
  const next = data && data.access_token, seconds = Number(data && data.expires_in);
  if (!res.ok || typeof next !== 'string' || next.length < 10 || next.length > 8192 || !(seconds > 0)) return { ok: false, passing: res.status >= 500 || res.status === 429 };
  db.prepare(`UPDATE social_connections SET access_token_enc = ?, token_expires_at = ?, last_refreshed_at = ?, last_checked_at = ?, updated_at = ?
    WHERE id = ? AND status = 'connected' AND access_token_enc IS ?`)
    .run(encryptToken(next, key), stamp(now + Math.min(seconds, 90 * 86400) * 1000), stamp(now), stamp(now), stamp(now), row.id, row.access_token_enc);
  return { ok: true };
}

async function renewLogin(db, row, { key, env, fetchImpl, now }) {
  if (LONG[row.provider]) return makeLonger(db, row, { key, env, fetchImpl, now });
  if (!row.refresh_token_enc) return { ok: false };
  let status = 0; // 0: no answer at all
  const watched = async (...args) => { const res = await fetchImpl(...args); status = res.status; return res; };
  let out;
  try {
    out = await vault().refreshOAuthConnection(db, row.workspace_id, row.id, {
      encryptionKey: key, env, fetchImpl: watched, now: new Date(now), adapters: require('./registry').getAdaptersMap(),
    });
  } catch { out = { ok: false }; }
  if (out.ok) return { ok: true };
  const passing = out.code === 'CONCURRENT_STATE_CHANGE' || (out.code === 'REFRESH_FAILED' && (status === 0 || status === 429 || status >= 500));
  // A platform that is down says nothing about the login. Keep the account and try again later.
  if (passing) db.prepare("UPDATE social_connections SET status = 'connected' WHERE id = ? AND status = 'reconnect_needed' AND access_token_enc IS ? AND refresh_token_enc IS ?")
    .run(row.id, row.access_token_enc, row.refresh_token_enc);
  return { ok: false, passing, code: out.code };
}

/* The login to use for this post, renewed when it is near its end. */
async function freshLogin(db, id, { key, env, fetchImpl, now, force = false }) {
  let row = readConnection(db, id);
  if (!row || row.status === 'disconnected') throw new PublishError('login_ended');
  const left = expiryMs(row.token_expires_at) - now;
  let answer = null;
  if (force || isShort(row) || left < (LONG[row.provider] ? 7 * DAY : 10 * MIN)) {
    const before = row.access_token_enc;
    if (renewable(row, now) || isShort(row)) answer = await renewLogin(db, row, { key, env, fetchImpl, now });
    row = readConnection(db, id);
    if (!row) throw new PublishError('login_ended');
    // Another worker may have renewed it first. Its login is as good as ours.
    if (row.access_token_enc !== before && row.status === 'connected') answer = { ok: true };
    if (!answer || !answer.ok) {
      if (answer && answer.passing && (force || left <= 0)) throw new PublishError('platform_down', '', { again: true });
      if (answer && answer.code === 'OAUTH_APP_NOT_CONFIGURED' && left <= 0) throw new PublishError('setup_missing', '', { step: 'The login has to be renewed, and the server no longer has the app ID and secret of this platform. Set them again.' });
      if (force || left <= 0) throw new PublishError('login_ended');
    }
  }
  const token = row.status === 'connected' ? decryptToken(row.access_token_enc, key) : null;
  if (!token) throw new PublishError('login_ended');
  return { row, token };
}

/* Logins of 60 days are renewed in time, also when nothing is planned for the account. */
async function renewLongLogins(db, opts = {}) {
  const env = opts.env || process.env, key = keyOf(env, opts), now = ms(opts.now), fetchImpl = opts.fetchImpl || globalThis.fetch;
  if (!key) return 0;
  const names = Object.keys(LONG);
  const rows = db.prepare(`SELECT * FROM social_connections WHERE status = 'connected' AND disabled = 0 AND access_token_enc IS NOT NULL
    AND provider IN (${names.map(() => '?').join(',')})`).all(...names)
    .filter((r) => {
      const left = expiryMs(r.token_expires_at) - now, ago = now - expiryMs(r.last_checked_at);
      if (left <= 0 || (!isShort(r) && left >= 7 * DAY)) return false;
      return r.last_checked_at === r.connected_at || ago < 0 || ago >= (isShort(r) ? 5 * MIN : 6 * HOUR); // not every minute
    });
  let done = 0;
  for (const row of rows.slice(0, 20)) {
    db.prepare('UPDATE social_connections SET last_checked_at = ? WHERE id = ?').run(stamp(now), row.id);
    const out = await makeLonger(db, row, { key, env, fetchImpl, now });
    if (out.ok) done++;
    else if (!out.passing && isShort(row) && now - expiryMs(row.connected_at) > HOUR) loginEnded(db, row); // its one hour is over
  }
  return done;
}

const loginEnded = (db, row) => db.prepare(`UPDATE social_connections SET status = 'reconnect_needed', updated_at = datetime('now')
  WHERE id = ? AND status = 'connected' AND access_token_enc IS ?`).run(row.id, row.access_token_enc);

/* ---------- Files ---------- */
const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp', tif: 'image/tiff', tiff: 'image/tiff', mp4: 'video/mp4', m4v: 'video/x-m4v', mov: 'video/quicktime', webm: 'video/webm' };
const OWN = /\/api\/media\/(med_[a-f0-9]{18})\/blob(?:[?#]|$)/;
const BROWSER_ONLY = 'The files of this post are only in the browser where you picked them. Open the post there and save it again.';

function assetFor(db, post, id) {
  const row = db.prepare("SELECT * FROM media_assets WHERE id = ? AND status = 'ready'").get(id);
  if (!row) return null;
  const mine = post.workspace_id ? row.workspace_id === post.workspace_id
    : db.prepare('SELECT 1 FROM workspaces WHERE id = ? AND owner_id = ?').get(row.workspace_id, post.user_id);
  return mine ? row : null;
}

/* The files of a post in their order. Never leaves one out: a missing file is an error. */
function filesOf(db, post) {
  const meta = parse(post.platform_meta, {}), alts = parse(post.alt_texts, []);
  const alt = (i, own) => String(own || (Array.isArray(alts) && (typeof alts[i] === 'string' ? alts[i] : alts[i] && alts[i].text))
    || (Array.isArray(meta.alt_texts) && meta.alt_texts[i]) || (i === 0 && meta.alt_text) || '').slice(0, 1000);
  const fromAsset = (id, i, own) => {
    const a = assetFor(db, post, id);
    if (!a) throw new PublishError('media_missing', '', { step: 'A file of this post is no longer in the media library. Add it again, then save the post.' });
    return { asset: a.id, key: a.object_key, variant: '', kind: a.media_kind, mime: a.mime_type, size: a.size_bytes, seconds: (a.duration_ms || 0) / 1000, alt: alt(i, own || a.alt_text) };
  };
  const list = parse(post.media_files, null);
  if (Array.isArray(list) && list.length) {
    return list.map((f, i) => {
      if (!f || !f.asset_id) throw new PublishError('media_missing', '', { step: BROWSER_ONLY });
      return fromAsset(f.asset_id, i, f.alt);
    });
  }
  const url = String(post.media || '').trim();
  if (!url) return [];
  const own = OWN.exec(url);
  if (own) return [fromAsset(own[1], 0)];
  let ext = '';
  try { ext = (/\.([a-z0-9]{2,4})$/i.exec(new URL(url).pathname) || [])[1] || ''; } catch { /* checked below */ }
  const mime = TYPES[ext.toLowerCase()] || '';
  const safe = validatePublicHttpsUrl(url, { label: 'The media link', maxLength: 2000 });
  if (!safe.ok) throw new PublishError('media_refused', '', { step: 'The media link has to be a public https address. Use another link or upload the file.' });
  return [{ url: safe.url, kind: mime.split('/')[0], mime, size: 0, seconds: 0, alt: alt(0) }];
}

/* posts.media_files: the files in their order. asset_id is empty while a file is only in the browser. */
function cleanMediaFiles(raw) {
  if (raw === undefined || raw === null || raw === '') return { value: null };
  let list = raw;
  if (typeof raw === 'string') { try { list = JSON.parse(raw); } catch { list = null; } }
  if (!Array.isArray(list) || list.length > 35) return { error: 'The files of a post are a list of up to 35.' };
  if (!list.length) return { value: null };
  const out = [];
  for (const f of list) {
    const short = (v, most) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, most) : '');
    if (!f || typeof f !== 'object' || (f.asset_id && !/^med_[a-f0-9]{18}$/.test(f.asset_id)) || !['image', 'video'].includes(f.kind)) return { error: 'A file of this post is not from the media library.' };
    out.push({ asset_id: f.asset_id || null, kind: f.kind, name: short(f.name, 200), alt: short(f.alt, 1000) });
  }
  return { value: JSON.stringify(out) };
}
const hasVideoFile = (raw) => parse(raw, []).some((f) => f && f.kind === 'video');

const NOT_A_FILE = 'The media link opens a page, not a file. Upload the file, or use a direct link to it.';
async function openLink(o, url, headers) {
  let at = url;
  for (let hop = 0; hop < 4; hop++) {
    const safe = validatePublicHttpsUrl(at, { label: 'The media link', maxLength: 4000 });
    if (!safe.ok || !(await verifyPublicDnsHost(at, o.lookupImpl)).ok) throw new PublishError('media_refused', '', { step: 'The media link has to be a public https address. Use another link or upload the file.' });
    let res;
    try { res = await o.fetchImpl(at, { headers, redirect: 'manual', signal: AbortSignal.timeout(60000) }); } catch { throw new PublishError('media_missing', '', { again: true, step: 'The media link did not answer. Check the link or upload the file.' }); }
    const to = res.status >= 300 && res.status < 400 && res.headers.get('location');
    if (!to) return { res, url: at };
    if (res.body && res.body.cancel) await res.body.cancel().catch(() => {});
    at = new URL(to, at).toString();
  }
  throw new PublishError('media_refused', '', { step: NOT_A_FILE });
}

/* A link says little about its file, so look before the platform does. */
async function lookAtLink(o, f) {
  const { res, url } = await openLink(o, f.url, { Range: 'bytes=0-0' });
  if (res.body && res.body.cancel) await res.body.cancel().catch(() => {});
  if (res.status !== 200 && res.status !== 206) throw new PublishError('media_missing', '', { again: res.status >= 500, step: 'The media link does not work any more. Check the link or upload the file.' });
  const type = String(res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const mime = /^(image|video)\//.test(type) ? type : type === 'application/octet-stream' || !type ? f.mime : '';
  if (!mime) throw new PublishError('media_refused', '', { step: NOT_A_FILE });
  const total = res.status === 206 ? Number((/\/(\d+)$/.exec(String(res.headers.get('content-range') || '')) || [])[1]) : Number(res.headers.get('content-length'));
  Object.assign(f, { url, mime, kind: mime.split('/')[0], size: total > 0 ? total : 0, parts: res.status === 206 });
}

async function collect(stream, most) {
  const parts = [];
  let size = 0;
  for await (const chunk of stream) {
    size += chunk.length;
    if (size > most) throw new PublishError('media_refused', '', { step: 'The file is too large. Use a smaller one.' });
    parts.push(Buffer.from(chunk));
  }
  return Buffer.concat(parts);
}
async function readBytes(o, f, from, to) {
  const part = from !== undefined;
  if (f.asset) {
    try { return await collect((await o.storage.getStream(f.key, part ? { start: from, end: to } : null)).stream, 256 * MB); } catch (err) {
      if (err instanceof PublishError) throw err;
      throw new PublishError('media_missing', '', { again: err.code !== 'ENOENT', step: 'The file is no longer on the server. Add it again, then save the post.' });
    }
  }
  if (part && !f.parts) throw new PublishError('media_refused', '', { step: 'This link cannot be read in parts. Upload the video to OmniSocial instead.' });
  const { res } = await openLink(o, f.url, part ? { Range: `bytes=${from}-${to}` } : {});
  if (res.status !== (part ? 206 : 200)) throw new PublishError('media_missing', '', { again: true, step: 'The media link did not answer. Check the link or upload the file.' });
  const bytes = await collect(res.body, part ? to - from + 1 : 64 * MB);
  if (part && bytes.length !== to - from + 1) throw new PublishError('media_missing', '', { again: true, step: 'The media link gave only a part of the file. Upload the file instead.' });
  return bytes;
}

/* Photos in a kind the platform does not take are sent as a JPEG copy. The original stays as it is. */
async function jpegCopy(o, f, rules) {
  const tooLarge = rules.imageMb && f.size > rules.imageMb * MB;
  if (!f.asset || !isImage(f) || f.mime === 'image/gif' || (rules.imageTypes.includes(f.mime) && !tooLarge) || !rules.imageTypes.includes('image/jpeg')) return;
  const key = `${f.key}.jpg`;
  let there = await o.storage.stat(key).catch(() => ({ exists: false }));
  if (!there.exists) {
    let bytes;
    try {
      bytes = await require('sharp')(await readBytes(o, f)).rotate().resize({ width: 4096, height: 4096, fit: 'inside', withoutEnlargement: true })
        .flatten({ background: '#ffffff' }).jpeg({ quality: 88 }).toBuffer();
    } catch (err) {
      if (err instanceof PublishError) throw err;
      throw new PublishError('media_refused', '', { step: 'The photo could not be turned into a JPEG. Use a JPEG photo.' });
    }
    await o.storage.put(key, bytes, { contentType: 'image/jpeg', maxBytes: 32 * MB });
    there = { sizeBytes: bytes.length };
  }
  Object.assign(f, { key, mime: 'image/jpeg', size: there.sizeBytes, variant: 'jpg' });
}

function publicBase(env = process.env) {
  for (const name of PUBLIC_BASES) {
    const v = String(env[name] || '').trim().replace(/\/+$/, '');
    if (v && validatePublicHttpsUrl(v).ok) return v;
  }
  return '';
}
const remoteStorage = (storage) => Boolean(storage && storage.driverName === 's3_r2');
function publicAddress(o, f) {
  if (!f.asset) return f.url;
  const base = publicBase(o.env), far = remoteStorage(o.storage);
  if (!base && !far) throw new PublishError('no_public_address');
  const day = { ttlSeconds: DAY / 1000, now: new Date(o.now) };
  return far ? o.storage.signUrl(f.key, day).url : o.storage.signUrl(f.asset, { ...day, variant: f.variant, baseUrl: base }).url;
}

let ownStorage = null;
function storageOf(env, opts = {}) {
  if (opts.mediaStorage) return opts.mediaStorage;
  ownStorage = ownStorage || require('../media-storage').createMediaStorageDriver({ env, signingSecret: env.MEDIA_SIGNING_SECRET || env.JWT_SECRET });
  return ownStorage;
}

/* ---------- Does the post fit ---------- */
const KIND = { reel: 'reels', story: 'stories', carousel: 'carousels', video: 'videos', text: 'text posts' };
const isSet = (v) => !(v === undefined || v === null || v === '' || v === false || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length));
function typeOf(post, meta) {
  const t = String(post.post_type && post.post_type !== 'post' ? post.post_type : meta.post_type || 'post').toLowerCase();
  return { reels: 'reel', stories: 'story', feed: 'post', photo: 'post', short: 'reel' }[t] || t;
}
/* Why this platform would not take the post, or null. Asked before the time comes and again just before sending. */
function misfit(ctx) {
  const { driver, files, text, meta, type } = ctx, r = driver.rules, p = driver.label;
  const no = (code, step) => new PublishError(code, '', { step });
  const images = files.filter(isImage), videos = files.filter(isVideo);
  if (!r.types.includes(type)) return no('not_supported', `OmniSocial cannot send ${KIND[type] || type} to ${p}. Post this one by hand.`);
  const odd = Object.keys(meta).find((k) => isSet(meta[k]) && !driver.options.includes(k));
  if (odd) return no('setup_missing', `The setting "${odd.replace(/_/g, ' ')}" cannot be sent to ${p} from here. Take it off, or post by hand.`);
  if (parse(ctx.post.thread_items, []).length && !(ctx.post.thread_delay_minutes > 0)) return no('not_supported', 'This post has more parts. OmniSocial sends one post at a time, so post the thread by hand.');
  if (r.media === 'needed' && !files.length) return no('media_missing', `Add a photo or video. ${p} does not take text alone.`);
  if (r.media === 'video' && !files.length) return no('media_missing', 'Add a video.');
  if (!files.length && !text.trim()) return no('text_refused', 'Write a text or add a file.');
  if (['reel', 'video'].includes(type) && (videos.length !== 1 || files.length !== 1) && files.every((f) => f.kind)) return no('media_missing', 'Add one video.');
  if (type === 'carousel' && files.length < 2) return no('media_missing', 'A carousel needs two or more files. Add them, or choose Post.');
  if (images.length && !r.images) return no('media_refused', `${p} takes videos only. Add a video.`);
  if (images.length > r.images) return no('media_refused', `${p} takes up to ${r.images} photos. Remove some.`);
  if (videos.length > r.videos) return no('media_refused', `${p} takes ${r.videos === 1 ? 'one video' : `up to ${r.videos} videos`} in a post. Remove some.`);
  if (images.length && videos.length && !r.mixed) return no('media_refused', `${p} does not take photos and videos in one post. Keep one kind.`);
  if (r.mixed && files.length > Math.max(r.images, r.videos)) return no('media_refused', `${p} takes up to ${r.images} files. Remove some.`);
  for (const f of files) {
    const copy = f.asset && isImage(f) && f.mime !== 'image/gif' && (r.imageTypes || []).includes('image/jpeg');
    const types = isVideo(f) ? r.videoTypes : r.imageTypes;
    if (f.mime && !copy && !types.includes(f.mime)) return no('media_refused', isVideo(f) ? `${p} does not take this kind of video. Use an MP4 file.` : `${p} does not take ${f.mime.split('/')[1].toUpperCase()} files. Use a JPEG photo.`);
    const most = isVideo(f) ? r.videoMb : r.imageMb;
    if (most && f.size > most * MB && !copy) return no('media_refused', `${p} takes ${isVideo(f) ? 'videos' : 'photos'} up to ${most} MB. Use a smaller file.`);
    const [least, longest] = (isVideo(f) && (type === 'reel' && r.reelSeconds ? r.reelSeconds : r.videoSeconds)) || [];
    if (f.seconds && longest && (f.seconds > longest + 1 || f.seconds < least - 0.5)) return no('media_refused', `${p} takes videos of ${least} to ${longest} seconds here. This one has ${Math.round(f.seconds)}.`);
    if (f.asset && (r.own === 'address' || (r.own === 'images' && isImage(f))) && !ctx.address) return no('no_public_address');
  }
  const long = driver.textLength ? driver.textLength(text) : [...text].length;
  if (long > r.text) return no('text_too_long', `Shorten the text to ${r.text} characters. It has ${long}.`);
  if (files.length && ctx.scopes && driver.mediaScopes && lacks({ scopes: ctx.scopes }, driver.mediaScopes[ctx.provider])) return no('permission_missing', `Connect the ${p} account again and allow photos and videos.`);
  return driver.check ? driver.check(ctx) : null;
}

function baseContext(db, post, row, o) {
  const driver = driverFor(row.provider), meta = parse(post.platform_meta, {});
  return { driver, provider: row.provider, accountId: String(row.external_account_id || ''), handle: String(row.handle || '').replace(/^@+/, ''), scopes: row.scopes,
    post, meta, text: String(scheduler().effectiveText(post) || ''), type: typeOf(post, meta), files: filesOf(db, post),
    address: Boolean(publicBase(o.env) || remoteStorage(o.storage)) };
}

/* ---------- The answer for the pages ---------- */
function mediaState(driver, address) {
  const r = driver.rules, needs = r.own === 'address' || r.own === 'images';
  return { needed: r.media !== 'allowed', images: r.images, videos: r.videos, text: r.text, types: r.types,
    ok: address || !needs, step: address || !needs ? '' : `${r.own === 'images' ? 'Videos work. For photos: ' : ''}${WORDS.no_public_address[1]}` };
}
const PAUSED = 'Publishing is paused for this account. Resume it in Accounts.';
/* Can this account publish now, and if not, the one step that is missing. */
function accountState(db, row, opts = {}) {
  const env = opts.env || process.env, now = ms(opts.now);
  const driver = driverFor(row.provider), label = driver ? driver.label : row.platform;
  const out = { can_publish: false, how: driver ? 'login' : row.provider === 'direct' ? 'key' : row.provider, code: '', step: '', first_comment: false, comment_step: '', media: null };
  const no = (code, step) => Object.assign(out, { can_publish: false, code, step });
  const paused = () => db.prepare('SELECT 1 FROM channel_publishing WHERE connection_id = ? AND paused = 1').get(row.id);
  if (opts.schedulerMode === 'off') return no('publishing_off', 'Publishing is turned off on this server.');
  if (!driver) {
    if (paused()) return no('paused', PAUSED);
    if (row.status !== 'connected') return no('login_ended', 'Connect the account again.');
    if (row.disabled) return no('disabled', 'Turn the account on in Accounts.');
    if (expiryMs(row.token_expires_at) <= now) return no('login_ended', 'Connect the account again.');
    const { directPublishPlatform, bulkpublishPlatform } = scheduler();
    if (row.provider === 'direct' && directPublishPlatform(row.platform) && row.access_token_enc) return Object.assign(out, { can_publish: true });
    if (row.provider === 'bulkpublish' && bulkpublishPlatform(row.platform)) {
      return env.BULKPUBLISH_API_KEY && Number(env.BULKPUBLISH_OWNER_USER_ID) === row.connected_by ? Object.assign(out, { can_publish: true })
        : no('setup_missing', 'The server has no BulkPublish key for this account.');
    }
    return no('not_supported', `OmniSocial cannot post to ${row.platform} by itself. Post by hand.`);
  }
  const address = Boolean(publicBase(env) || remoteStorage(opts.storage || opts.mediaStorage));
  out.media = mediaState(driver, address);
  const canComment = Boolean(driver.comment) && !lacks(row, driver.commentScopes && driver.commentScopes[row.provider]);
  Object.assign(out, { first_comment: canComment, comment_step: canComment ? '' : commentStep(driver) });
  const bad = accountProblem(row, now);
  if (bad) return no(bad.code, bad.help.replace(', then send the post again from Queue', ''));
  if (paused()) return no('paused', PAUSED);
  const member = db.prepare("SELECT 1 FROM workspace_members WHERE workspace_id = ? AND user_id = ? AND status = 'active' AND role IN ('owner','admin')").get(row.workspace_id, row.connected_by ?? 0);
  if (!member) return no('owner_left', 'The person who connected this account is no longer an owner or admin. Connect the account again.');
  if (!keyOf(env, opts)) return no('setup_missing', 'The server cannot open the saved login. Set JWT_SECRET on the server.');
  if (out.media.needed && !out.media.ok && driver.rules.own === 'address') return no('no_public_address', out.media.step);
  return Object.assign(out, { can_publish: true });
}
const commentStep = (driver) => driver.noComment ? `${driver.noComment} Add it by hand.` : `${driver.label} did not allow comments for this account. Add the first comment by hand.`;

/* The same question for one post: the account, the text, the files and the settings together. */
function postState(db, post, opts = {}) {
  const env = opts.env || process.env, storage = opts.storage || opts.mediaStorage;
  const no = (code, step) => ({ can_publish: false, code, step });
  if (opts.schedulerMode === 'off') return no('publishing_off', 'Publishing is turned off on this server.');
  const guard = scheduler().publishGuard(db, post, env, opts);
  if (!guard.ok) return no(guard.code || guard.hold || 'by_hand', guard.help || guard.detail);
  try {
    if (guard.mode === 'login') {
      const bad = misfit(baseContext(db, post, guard.connection, { env, storage }));
      if (bad) { const w = explain(bad, driverFor(guard.connection.provider).label); return no(w.code, w.help); }
      return { can_publish: true, code: '', step: '' };
    }
    const sent = withMedia(db, post, { ...opts, env, mediaStorage: storage });
    if (sent.problem) return no(sent.problem.code, sent.problem.help);
    const issue = require('../../vendor/post-media').automatedDeliveryIssue(sent.post);
    return issue ? no('media_refused', issue) : { can_publish: true, code: '', step: '' };
  } catch (err) {
    if (!(err instanceof PublishError)) throw err;
    const w = explain(err, post.platform);
    return no(w.code, w.help);
  }
}

/* Accounts connected with a key take one public link. A post with files of our own library gets one, or says why not. */
function withMedia(db, post, opts = {}) {
  if (!parse(post.media_files, []).length) return { post };
  const env = opts.env || process.env;
  try {
    const files = filesOf(db, post);
    if (files.length > 1) throw new PublishError('media_refused', '', { step: `OmniSocial sends one file to ${post.platform}. Post this one by hand.` });
    return { post: { ...post, media: publicAddress({ env, storage: storageOf(env, opts), now: ms(opts.now) }, files[0]) } };
  } catch (err) {
    if (!(err instanceof PublishError)) throw err;
    return { post, problem: explain(err, post.platform) };
  }
}

/* The old rule against carousels and reels is for accounts connected with a key. A login account checks its own rules. */
function deliveryIssue(db, post, env = process.env, opts = {}) {
  const login = resolveLoginConnection(db, post, env, opts);
  return login && login.ok ? '' : require('../../vendor/post-media').automatedDeliveryIssue(post);
}

/* ---------- One run ---------- */
const readRun = (db, postId) => db.prepare('SELECT * FROM auto_publish_runs WHERE post_id = ?').get(postId);
function writeRun(db, postId, values) {
  const cols = Object.keys(values);
  db.prepare(`UPDATE auto_publish_runs SET ${cols.map((c) => `${c} = ?`).join(', ')}, updated_at = ? WHERE post_id = ?`).run(...cols.map((c) => values[c]), new Date().toISOString(), postId);
}
/* Goes on where the last round stopped. A changed post, another account or a press on Retry starts again. */
function openRun(db, post, row, queueId, { key, now }) {
  const revision = contentRevision(post), old = readRun(db, post.id);
  const goesOn = old && isContentRevision(old.revision, post) && old.connection_id === row.id && ['preparing', 'waiting', 'retry'].includes(old.stage);
  let progress = {};
  if (goesOn) {
    progress = parse(old.progress_enc ? decryptToken(old.progress_enc, key) : '', {});
    writeRun(db, post.id, { queue_id: queueId, stage: 'preparing', next_try_at: null });
  } else {
    db.prepare(`INSERT INTO auto_publish_runs (post_id, queue_id, connection_id, provider, revision, stage, started_at, updated_at) VALUES (?, ?, ?, ?, ?, 'preparing', ?, ?)
      ON CONFLICT(post_id) DO UPDATE SET queue_id = excluded.queue_id, connection_id = excluded.connection_id, provider = excluded.provider, revision = excluded.revision,
        stage = 'preparing', progress_enc = NULL, tries = 0, polls = 0, next_try_at = NULL, lease_until = NULL, code = '', reason = '', help = '', started_at = excluded.started_at, sent_at = NULL, updated_at = excluded.updated_at`)
      .run(post.id, queueId, row.id, row.provider, revision, iso(now), iso(now));
  }
  return { progress, run: readRun(db, post.id) };
}

/* Posts that wait for their next try, or that a person has to change first, are not due. */
function notYet(db, post, now = Date.now()) {
  const run = readRun(db, post.id);
  if (!run || !isContentRevision(run.revision, post)) return false;
  if (['waiting', 'retry'].includes(run.stage)) return Boolean(run.next_try_at && Date.parse(run.next_try_at) > ms(now));
  if (run.stage !== 'stopped') return false;
  const row = db.prepare('SELECT state, detail FROM publish_queue WHERE id = ?').get(run.queue_id ?? 0);
  return Boolean(row && row.state === 'failed' && !scheduler().operatorRetryAuthorized(row.detail)); // Retry takes the failed row away
}

function dayRoom(db, ctx, row, now) {
  const { driver } = ctx, most = driver.dailyOf ? driver.dailyOf(ctx) : driver.daily;
  if (!most) return;
  const [where, who] = driver.dailyFor === 'provider' ? ['provider = ?', row.provider] : ['connection_id = ?', row.id];
  const found = db.prepare(`SELECT COUNT(*) AS n, MIN(published_at) AS first FROM publish_results WHERE ${where} AND published_at > ?`).get(who, iso(now - DAY));
  if (found.n >= most) throw new PublishError('limit_reached', '', { again: true, after: Math.max(60, Math.ceil((Date.parse(found.first) + DAY - now) / 1000)) });
}

function makeContext(db, post, login, progress, o) {
  const ctx = { ...baseContext(db, post, login.row, o), token: login.token, fetchImpl: o.fetchImpl, now: () => new Date(o.now), p: progress, sentAt: o.sentAt || iso(o.now) };
  const began = Date.now();
  ctx.save = () => writeRun(db, post.id, { progress_enc: encryptToken(JSON.stringify(ctx.p), o.key) });
  ctx.late = () => Date.now() - began > UPLOAD_MS;
  ctx.publicUrl = async (f) => publicAddress(o, f);
  ctx.read = (f, from, to) => readBytes(o, f, from, to);
  return ctx;
}

const wrap = (err) => (err instanceof PublishError ? err : new PublishError('server_error', '', { again: true }));
/* After the public call only a clear no from the platform means that nothing went out. */
const clearNo = (err) => err instanceof PublishError && !err.unclear && !['platform_down', 'unclear_answer', 'no_answer', 'server_error'].includes(err.code);

/* Sends one post. The caller holds the only claim on it.
   published | failed | waiting (the claim is given back) | sent (accepted, the platform is still working) | skipped */
async function publishLogin(db, post, connection, opts) {
  const o = options(opts), driver = driverFor(connection.provider), label = driver.label, queueId = opts.queueId;
  let { progress, run } = openRun(db, post, connection, queueId, o);
  let login = null, ctx = null;
  const secrets = () => (login ? [login.token] : []);
  const stop = (err0, sent = false) => {
    if (err0 && (err0.postChanged || err0.channelChanged) && !sent) return { state: 'skipped', detail: err0.message };
    const err = wrap(err0), words = explain(err, label, secrets());
    if (!(err0 instanceof PublishError)) console.error('Publishing stopped:', vault().redactSecrets(String(err0 && err0.message), secrets()));
    const tries = run.tries + 1, limit = err.code === 'limit_reached';
    if (err.again && (limit ? o.now - Date.parse(run.started_at) < 2 * DAY : tries < MAX_TRIES)) {
      const pause = Math.max(err.after * 1000, limit ? 0 : PAUSES[Math.min(tries, PAUSES.length) - 1]);
      const next = iso(o.now + pause);
      const help = limit ? 'OmniSocial tries again by itself.' : `OmniSocial tries again by itself, try ${tries + 1} of ${MAX_TRIES}.`;
      writeRun(db, post.id, { stage: 'retry', tries, next_try_at: next, lease_until: null, sent_at: null, code: words.code, reason: words.reason, help });
      return { state: 'waiting', detail: `${words.reason} ${help}`, code: words.code, reason: words.reason, help, next_try_at: next, refused: sent };
    }
    if (err.code === 'login_ended' && login) loginEnded(db, login.row);
    writeRun(db, post.id, { stage: 'stopped', tries, next_try_at: null, lease_until: null, ...words });
    return { state: 'failed', detail: `${words.reason} ${words.help}`, ...words };
  };

  const prepare = async (force) => {
    login = await freshLogin(db, connection.id, { ...o, force });
    ctx = makeContext(db, post, login, progress, o);
    let bad = misfit(ctx);
    if (bad) throw bad;
    for (const f of ctx.files) { if (f.url) await lookAtLink(o, f); await jpegCopy(o, f, driver.rules); }
    bad = misfit(ctx);
    if (bad) throw bad;
    dayRoom(db, ctx, login.row, o.now);
    opts.beforeProviderStep();
    if (driver.room) await driver.room(ctx);
    for (let waited = 0; ;) {
      const answer = await driver.prepare(ctx);
      if (!answer) return null;
      if (answer.wait > 10 || waited >= 25 || answer.why === 'uploading') return answer;
      waited += answer.wait;
      await o.sleep(answer.wait * 1000);
    }
  };
  try {
    let answer;
    try { answer = await prepare(false); } catch (err) {
      // The platform can end a login before its time. Renew it once and go on.
      if (!(err instanceof PublishError) || err.code !== 'login_ended' || !login || !renewable(login.row, o.now)) throw err;
      answer = await prepare(true);
    }
    if (answer) {
      if (o.now - Date.parse(run.started_at) > SLOW_MS) throw new PublishError('too_slow');
      const next = iso(o.now + answer.wait * 1000), reason = answer.why === 'uploading' ? `The file is being sent to ${label}.` : `${label} is still working on the file.`;
      ctx.save();
      writeRun(db, post.id, { stage: 'waiting', polls: run.polls + 1, next_try_at: next, code: answer.why, reason, help: 'Nothing to do. It goes on by itself.' });
      return { state: 'waiting', detail: reason, code: answer.why, reason, help: '', next_try_at: next };
    }
  } catch (err) { return stop(err); }

  // From here on the post can become public, so the claim is written down first.
  const pending = holdText(post, login.row);
  writeRun(db, post.id, { stage: 'sending', sent_at: iso(o.now), lease_until: iso(o.now + LEASE_MS), polls: 0, next_try_at: null });
  ctx.sentAt = iso(o.now);
  try { opts.onDeliveryAttempt(pending); } catch (err) { writeRun(db, post.id, { stage: 'preparing', lease_until: null, sent_at: null }); return stop(err); }
  let out;
  try { out = await driver.commit(ctx); } catch (err) {
    if (clearNo(err)) return stop(err, true);
    return hold(db, post, pending, wrap(err), driver, o);
  }
  if (out.pending) {
    ctx.save();
    const words = working(driver);
    writeRun(db, post.id, { stage: 'confirming', lease_until: null, next_try_at: iso(o.now + 30000), ...words });
    return { state: 'sent', detail: words.reason, ...words };
  }
  if (!out.id) return hold(db, post, pending, new PublishError('unclear_answer'), driver, o);
  ctx.p.live = out.id; ctx.save(); // a restart from here on only has to write it down
  return published(ctx, out.id);
}

const working = (driver) => ({ code: 'processing', reason: `${driver.label} has the post and is still working on it.`, help: 'Nothing to do. OmniSocial asks again by itself.' });
const holdText = (post, row) => `${scheduler().VERIFY_DELIVERY_PREFIX} Check ${post.platform} (${row.handle || 'connected account'}) before submitting this post again.`;
function hold(db, post, pending, err, driver, o) {
  const words = plain('unknown_outcome', driver.label);
  // YouTube, TikTok and Meta can be asked later. The others leave it to a person.
  writeRun(db, post.id, { stage: 'held', lease_until: null, polls: 0, next_try_at: driver.confirm ? iso(o.now + ASK_AGAIN[0]) : null, ...words });
  return { state: 'failed', held: true, detail: `${pending}${err.code === 'no_answer' ? ' (response timeout)' : ' (no confirmed response)'}`, ...words };
}

async function published(ctx, id, url = '') {
  let link = url;
  if (!link && id) { try { link = await ctx.driver.link(ctx, id); } catch { /* the post is live, only its link is not known */ } }
  link = /^https:\/\/[^\s|"<>]{4,900}$/.test(String(link || '')) ? String(link) : '';
  return { state: 'published', provider_post_id: id, provider_post_url: link,
    detail: `Published on ${ctx.driver.label}${id ? ` | provider_post_id: ${id}` : ''}${link ? ` | provider_post_url: ${link}` : ''}` };
}

function options(opts) {
  const env = opts.env || process.env;
  return { env, key: keyOf(env, opts), storage: storageOf(env, opts), fetchImpl: opts.fetchImpl || globalThis.fetch, lookupImpl: opts.lookupImpl || (opts.fetchImpl ? undefined : require('node:dns/promises').lookup),
    now: ms(opts.now), sleep: opts.sleep || ((t) => new Promise((r) => { setTimeout(r, t); })) };
}

/* ---------- What the platform answered ---------- */
/* Written for every attempt of a login account, so the pages can show the link or the reason. */
function saveResult(db, queueId, post, outcome, connection, now = Date.now()) {
  const live = outcome.state === 'published', driver = driverFor(connection && connection.provider);
  const text = live && driver ? String(post.comment || parse(post.platform_meta, {}).first_comment || '').trim() : '';
  let state = 'none', why = '';
  if (text) {
    const can = driver.comment && outcome.provider_post_id && !lacks(connection, driver.commentScopes && driver.commentScopes[connection.provider]);
    [state, why] = can ? ['waiting', ''] : ['by_hand', driver.comment && !outcome.provider_post_id ? `${driver.label} did not name the post. Add the first comment by hand.` : commentStep(driver)];
  }
  db.prepare(`INSERT OR REPLACE INTO publish_results (queue_id, post_id, connection_id, provider, code, reason, help, live_url, provider_post_id, published_at, comment_state, comment_text, comment_reason, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run(queueId, post.id, connection ? connection.id : null, connection ? connection.provider : '', live ? '' : outcome.code || '', live ? '' : outcome.reason || '', live ? '' : outcome.help || '',
      outcome.provider_post_url || '', outcome.provider_post_id || '', live ? iso(ms(now)) : null, state, text, why, iso(ms(now)));
  if (live) writeRun(db, post.id, { stage: 'done', progress_enc: null, lease_until: null, next_try_at: null, code: '', reason: '', help: '' });
}

/* The first comment is sent once. When its answer never comes nobody sends it again. */
async function sendComments(db, opts = {}, onlyQueueId = null) {
  if (!db.prepare("SELECT 1 FROM publish_results WHERE comment_state IN ('waiting','sending') LIMIT 1").get()) return 0;
  const o = options(opts), at = iso(o.now);
  if (!o.key) return 0;
  db.prepare("UPDATE publish_results SET comment_state = 'unknown', comment_reason = ?, updated_at = ? WHERE comment_state = 'sending' AND updated_at < ?")
    .run('OmniSocial was stopped while it added the comment. Look at the post first.', at, iso(o.now - LEASE_MS));
  const rows = db.prepare(`SELECT * FROM publish_results WHERE comment_state = 'waiting' AND (comment_next_at IS NULL OR comment_next_at <= ?)
    ${onlyQueueId ? 'AND queue_id = ?' : ''} ORDER BY queue_id LIMIT 25`).all(...(onlyQueueId ? [at, onlyQueueId] : [at]));
  for (const r of rows) {
    if (!db.prepare("UPDATE publish_results SET comment_state = 'sending', updated_at = ? WHERE queue_id = ? AND comment_state = 'waiting'").run(at, r.queue_id).changes) continue;
    const done = (state, reason = '', more = {}) => {
      const v = { comment_state: state, comment_reason: reason, updated_at: at, ...more }, cols = Object.keys(v);
      db.prepare(`UPDATE publish_results SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE queue_id = ?`).run(...cols.map((c) => v[c]), r.queue_id);
    };
    const driver = driverFor(r.provider);
    let login;
    try {
      login = await freshLogin(db, r.connection_id ?? 0, o);
      const ctx = { driver, provider: r.provider, accountId: String(login.row.external_account_id || ''), handle: login.row.handle, token: login.token, fetchImpl: o.fetchImpl, now: () => new Date(o.now) };
      done('posted', '', { comment_id: (await driver.comment(ctx, r.provider_post_id, r.comment_text)) || '' });
    } catch (err0) {
      const err = wrap(err0), words = explain(err, driver.label, login ? [login.token] : []);
      // Before the login was ready nothing was sent.
      if (login && !clearNo(err)) done('unknown', `${driver.label} did not confirm the first comment. Look at the post before you add it by hand.`);
      else if (err.again && r.comment_tries < 4) done('waiting', words.reason, { comment_tries: r.comment_tries + 1, comment_next_at: iso(o.now + Math.max(err.after * 1000, PAUSES[r.comment_tries])) });
      else done('failed', `${words.reason} Add the first comment by hand.`);
    }
  }
  return rows.length;
}

/* ---------- Posts that were handed over but have no answer yet ---------- */
/* Only asks. A post is finished when the platform says it is live, and given back only when the platform says it has nothing. */
async function settleSent(db, opts = {}, recordPublished) {
  const results = [];
  if (!db.prepare("SELECT 1 FROM auto_publish_runs WHERE stage IN ('sending','confirming','held') LIMIT 1").get()) return results;
  const o = options(opts), at = iso(o.now), like = scheduler().VERIFY_DELIVERY_PREFIX + '%';
  if (!o.key) return results;
  const stillHeld = "state IN ('queued','failed') AND detail LIKE ?";
  const runs = db.prepare(`SELECT r.* FROM auto_publish_runs r JOIN publish_queue q ON q.id = r.queue_id
    WHERE r.stage IN ('sending','confirming','held') AND q.state IN ('queued','failed') AND q.detail LIKE ?
      AND (r.lease_until IS NULL OR r.lease_until <= ?) AND (r.stage = 'sending' OR r.next_try_at <= ?) ORDER BY r.updated_at LIMIT 25`).all(like, at, at);
  for (const run of runs) {
    const won = db.prepare(`UPDATE auto_publish_runs SET lease_until = ?, polls = polls + 1 WHERE post_id = ? AND queue_id = ? AND stage = ? AND polls = ? AND (lease_until IS NULL OR lease_until <= ?)`)
      .run(iso(o.now + LEASE_MS), run.post_id, run.queue_id, run.stage, run.polls, at);
    if (!won.changes) continue;
    const driver = driverFor(run.provider), post = db.prepare('SELECT * FROM posts WHERE id = ?').get(run.post_id);
    const later = (values) => writeRun(db, run.post_id, { lease_until: null, ...values });
    const unknown = () => { // from now on a person can settle it too
      db.prepare(`UPDATE publish_queue SET state = 'failed', processed_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = ? AND state = 'queued' AND detail LIKE ?`).run(run.queue_id, like);
      const asked = run.stage === 'held' ? run.polls + 1 : 0;
      later({ stage: 'held', polls: asked, next_try_at: driver && driver.confirm && asked < ASK_AGAIN.length ? iso(o.now + ASK_AGAIN[asked]) : null, ...plain('unknown_outcome', driver ? driver.label : post.platform) });
    };
    const progress = parse(run.progress_enc ? decryptToken(run.progress_enc, o.key) : '', {});
    let login = null, ctx = null, answer = progress.live ? { state: 'published', id: progress.live } : { state: 'unknown' };
    try {
      login = await freshLogin(db, run.connection_id ?? 0, o);
      ctx = makeContext(db, post, login, progress, { ...o, sentAt: run.sent_at });
      if (!progress.live && driver.confirm) answer = await driver.confirm(ctx);
    } catch { /* no answer this time */ }
    if (answer.state === 'published') {
      const outcome = await published(ctx || { driver }, answer.id || '', answer.url || '');
      const same = isContentRevision(run.revision, db.prepare('SELECT * FROM posts WHERE id = ?').get(run.post_id));
      if (recordPublished(db, post, run.queue_id, outcome, { connection: login ? login.row : readConnection(db, run.connection_id ?? 0), sameRevision: same, onlyHeld: true }).lost) { later({}); continue; } // a person settled it first
      results.push({ postId: post.id, ...outcome });
    } else if (answer.state === 'pending' && o.now - Date.parse(run.sent_at) < SLOW_MS) {
      const wait = Math.min(run.polls + 1, 10) * MIN;
      if (!db.prepare(`UPDATE publish_queue SET state = 'queued', processed_at = NULL WHERE id = ? AND ${stillHeld}`).run(run.queue_id, like).changes) { later({}); continue; }
      later({ stage: 'confirming', next_try_at: iso(o.now + wait), ...working(driver) });
    } else if (answer.state === 'failed') {
      const words = explain(new PublishError(answer.code || 'refused', answer.said), driver.label, [login.token]);
      const moved = db.prepare(`UPDATE publish_queue SET state = 'failed', detail = ?, processed_at = strftime('%Y-%m-%d %H:%M:%f', 'now') WHERE id = ? AND ${stillHeld}`)
        .run(`${words.reason} ${words.help}`, run.queue_id, like);
      if (!moved.changes) { later({}); continue; }
      const outcome = { state: 'failed', detail: `${words.reason} ${words.help}`, ...words };
      later({ stage: 'stopped', next_try_at: null, ...words });
      saveResult(db, run.queue_id, post, outcome, login.row, o.now);
      results.push({ postId: post.id, ...outcome });
    } else if (answer.state === 'not_sent' && run.tries + 1 < MAX_TRIES) {
      // The platform says that it has no post. Only then the claim is given back.
      if (!db.prepare(`DELETE FROM publish_queue WHERE id = ? AND ${stillHeld}`).run(run.queue_id, like).changes) { later({}); continue; }
      ctx.save();
      later({ stage: 'retry', tries: run.tries + 1, polls: 0, sent_at: null, next_try_at: iso(o.now + MIN), code: 'not_ready', reason: `${driver.label} did not get the whole file.`, help: 'OmniSocial goes on by itself.' });
      results.push({ postId: post.id, state: 'waiting', detail: `${driver.label} did not get the whole file.` });
    } else unknown();
  }
  return results;
}

/* ---------- Fields for the Queue page ---------- */
const HELP = [
  [/reconnect|unauthori|credential|token|password|login|HTTP 401|not connected|no .* account is connected/i, 'Connect the account again, then send the post again from Queue.'],
  [/too long|characters|exceeds|caption/i, 'Shorten the text, then save the post.'],
  [/media|image|photo|video|carousel|file/i, 'Use a public link to one file, or post by hand.'],
  [/several|two connections|exact account/i, 'Choose the account on the post.'],
  [/overdue|slot was missed/i, 'Set a new time for the post.'],
];
/* Reason and help for one row of the publishing list, also for rows of older versions and of other ways to publish. */
function rowWords(row, result, detail) {
  if (row.state === 'published' || row.state === 'queued' && !row.held) return { code: '', reason: '', help: '' };
  if (row.held) return plain('unknown_outcome', row.platform);
  if (result && result.reason) return { code: result.code, reason: result.reason, help: result.help };
  const reason = String(detail || '').split(' | ')[0].replace(/ No post was sent\.$/, '').trim().slice(0, 400);
  const help = (HELP.find(([re]) => re.test(reason)) || [])[1] || (row.state === 'copy_paste' ? 'Post this one by hand.' : 'Send the post again from Queue. If it fails again, post it by hand.');
  return { code: row.state === 'copy_paste' ? 'by_hand' : 'refused', reason, help: row.state === 'copy_paste' && /API key is configured/.test(reason) ? 'Connect the account, or post by hand.' : help };
}
/* Rows of accounts connected with a key keep the link in their note. */
const inNote = (row, name) => (row.state === 'published' && (new RegExp(`${name}: ([^\\s|]{1,900})`).exec(row.detail || '') || [])[1]) || '';
const publicResult = (row, r) => ({
  live_url: (r && r.live_url) || (/^https:\/\//.test(inNote(row, 'provider_post_url')) ? inNote(row, 'provider_post_url') : ''),
  provider_post_id: (r && r.provider_post_id) || inNote(row, 'provider_post_id'),
  published_at: row.state === 'published' ? (r && r.published_at) || (row.processed_at ? iso(expiryMs(row.processed_at)) : null) : null,
  first_comment: r && r.comment_state !== 'none' ? { state: r.comment_state, reason: r.comment_reason } : null });

module.exports = {
  resolveLoginConnection, publishLogin, settleSent, sendComments, saveResult, notYet, renewLongLogins, deliveryIssue, withMedia,
  cleanMediaFiles, hasVideoFile, loginReady, accountProblem, accountState, postState, rowWords, publicResult, explain, publicBase, freshLogin, PAUSES, MAX_TRIES,
};
