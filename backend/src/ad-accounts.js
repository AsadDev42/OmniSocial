'use strict';
/* Ad accounts of a workspace: login, accounts, campaigns and numbers.
   What each platform is asked is in ad-platforms.js, and so is the rule that nothing here can switch an ad on. */
const crypto = require('node:crypto');
const { encryptToken, decryptToken, hashState } = require('./crypto-box');
const { generatePkcePair } = require('./oauth-login');
const { memberRole, audit } = require('./connect-team');
const { rollbackIfActive } = require('./sqlite-transactions');
const { PROVIDERS, NAMES, SAY, AdsError, invalid, digest, todayIn, addDays } = require('./ad-platforms');

const PLATFORMS = Object.keys(PROVIDERS);
const KEYS = {
  meta: ['OMNI_ADS_META_APP_ID', 'OMNI_ADS_META_APP_SECRET'],
  google: ['OMNI_ADS_GOOGLE_CLIENT_ID', 'OMNI_ADS_GOOGLE_CLIENT_SECRET'],
  tiktok: ['OMNI_ADS_TIKTOK_APP_ID', 'OMNI_ADS_TIKTOK_APP_SECRET'],
  linkedin: ['OMNI_ADS_LINKEDIN_CLIENT_ID', 'OMNI_ADS_LINKEDIN_CLIENT_SECRET'],
};
const MINUTE = 60000, HOUR = 60 * MINUTE, DAY = 24 * HOUR;
const STATE_TTL = 15 * MINUTE;
const FIRST_DAYS = 90, NEXT_DAYS = 30;
const JOB_TTL = 3 * MINUTE;

const TABLES = `
CREATE TABLE IF NOT EXISTS ad_login_states (
  state_hash TEXT PRIMARY KEY, workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, platform TEXT NOT NULL,
  redirect_uri TEXT NOT NULL, return_url TEXT NOT NULL, verifier_enc TEXT, expires_at INTEGER NOT NULL, used_at INTEGER);
CREATE TABLE IF NOT EXISTS ad_logins (
  id INTEGER PRIMARY KEY, workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, platform TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','expired')),
  access_token_enc TEXT, refresh_token_enc TEXT, access_expires_at INTEGER, refresh_expires_at INTEGER,
  renewed_at INTEGER, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS ad_accounts (
  id INTEGER PRIMARY KEY, workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  login_id INTEGER REFERENCES ad_logins(id) ON DELETE SET NULL, platform TEXT NOT NULL, external_id TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '', currency TEXT NOT NULL DEFAULT '', timezone TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','needs_payment','disabled')),
  manager_id TEXT NOT NULL DEFAULT '', pages TEXT NOT NULL DEFAULT '[]', page_id TEXT NOT NULL DEFAULT '',
  selected INTEGER NOT NULL DEFAULT 0, last_sync_at INTEGER, next_sync_at INTEGER, last_error TEXT NOT NULL DEFAULT '',
  UNIQUE (workspace_id, platform, external_id));
CREATE INDEX IF NOT EXISTS idx_ad_accounts_due ON ad_accounts (selected, next_sync_at);
CREATE TABLE IF NOT EXISTS ad_campaigns (
  id INTEGER PRIMARY KEY, account_id INTEGER NOT NULL REFERENCES ad_accounts(id) ON DELETE CASCADE, external_id TEXT NOT NULL,
  local_id TEXT NOT NULL DEFAULT '', name TEXT NOT NULL DEFAULT '', objective TEXT NOT NULL DEFAULT '', status TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT '', daily_budget REAL, result_label TEXT NOT NULL DEFAULT '', reach INTEGER, updated_at INTEGER NOT NULL,
  UNIQUE (account_id, external_id));
CREATE TABLE IF NOT EXISTS ad_campaign_days (
  campaign_id INTEGER NOT NULL REFERENCES ad_campaigns(id) ON DELETE CASCADE, day TEXT NOT NULL,
  spend REAL NOT NULL, impressions INTEGER NOT NULL, reach INTEGER, clicks INTEGER NOT NULL, results REAL NOT NULL,
  PRIMARY KEY (campaign_id, day)) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS ad_campaign_jobs (
  id INTEGER PRIMARY KEY, workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  account_id INTEGER NOT NULL REFERENCES ad_accounts(id) ON DELETE CASCADE, idempotency_key TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'new' CHECK (state IN ('new','working','failed','done')), started_at INTEGER, round INTEGER NOT NULL DEFAULT 1,
  steps TEXT NOT NULL DEFAULT '{}', result TEXT, UNIQUE (workspace_id, idempotency_key));`;
const prepared = new WeakSet();
function ensureAdTables(db) { if (!prepared.has(db)) { db.exec(TABLES); prepared.add(db); } }

/* ---------- Setup ---------- */
const clean = (v, max) => [...String(v ?? '').replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, max).join('');
const missingKeys = (platform, env) => KEYS[platform].filter((k) => !String(env[k] || '').trim());
function appOf(platform, env) {
  const missing = missingKeys(platform, env);
  if (missing.length) throw new AdsError('not_configured', `The login for ${NAMES[platform]} is not set up on this server yet. Missing: ${missing.join(', ')}.`);
  const [id, secret] = KEYS[platform].map((k) => String(env[k]).trim()), own = String(env.OMNI_ADS_TIKTOK_AUTH_URL || '').trim();
  return { id, secret, manager: String(env.OMNI_ADS_GOOGLE_LOGIN_CUSTOMER_ID || ''), authUrl: platform === 'tiktok' && /^https:\/\/(?:[a-z0-9-]+\.)*tiktok\.com\//.test(own) ? own.split(/[?#]/)[0] : '' };
}
const platformsOf = (env) => PLATFORMS.map((id) => {
  const missing = missingKeys(id, env);
  return { id, name: NAMES[id], ready: !missing.length, missing, canRead: true, canCreate: PROVIDERS[id].canCreate, note: PROVIDERS[id].note, consent: PROVIDERS[id].consent || '' };
});
const nowOf = (ctx) => (ctx.now ? new Date(ctx.now()).getTime() : Date.now());
const netOf = (ctx) => ({ fetchImpl: ctx.fetchImpl, lookupImpl: ctx.lookupImpl, now: nowOf(ctx) });
function inTransaction(db, work) {
  db.exec('BEGIN IMMEDIATE');
  try { const out = work(); db.exec('COMMIT'); return out; } catch (e) { rollbackIfActive(db); throw e; }
}

/* ---------- Login ---------- */
function startLogin(ctx, { platform, workspaceId, userId, redirectUri, returnUrl }) {
  const { db } = ctx, now = nowOf(ctx), app = appOf(platform, ctx.env), provider = PROVIDERS[platform];
  const state = `omni_ad_${crypto.randomBytes(32).toString('base64url')}`, pkce = provider.pkce ? generatePkcePair() : null;
  db.prepare('DELETE FROM ad_login_states WHERE expires_at < ?').run(now - DAY);
  db.prepare('INSERT INTO ad_login_states (state_hash, workspace_id, user_id, platform, redirect_uri, return_url, verifier_enc, expires_at) VALUES (?,?,?,?,?,?,?,?)')
    .run(hashState(state), workspaceId, userId, platform, redirectUri, returnUrl, pkce ? encryptToken(pkce.codeVerifier, ctx.key) : null, now + STATE_TTL);
  return provider.loginUrl({ app, redirectUri, state, challenge: pkce && pkce.codeChallenge });
}
const stateRow = (ctx, state) => (typeof state === 'string' && /^omni_ad_[A-Za-z0-9_-]{40,60}$/.test(state)
  ? ctx.db.prepare('SELECT * FROM ad_login_states WHERE state_hash = ?').get(hashState(state)) : null);
// Where the browser goes back to. The login itself is only closed by the signed-in person who started it.
function returnAddress(ctx, platform, state) {
  const row = stateRow(ctx, state);
  return row && row.platform === platform && !row.used_at && row.expires_at > nowOf(ctx) ? row.return_url : '';
}
async function finishLogin(ctx, { platform, state, code, userId }) {
  const { db } = ctx, now = nowOf(ctx), row = stateRow(ctx, state), again = (why) => new AdsError('login', `${why} Press Connect again.`);
  if (!row || row.platform !== platform || row.user_id !== userId) throw again('This login does not belong to you or was not started here.');
  if (row.used_at) throw again('This login was already used.');
  if (row.expires_at <= now) throw again('This login took too long.');
  if (typeof code !== 'string' || !code || code.length > 4000) throw again(`${NAMES[platform]} did not finish the login.`);
  if (!db.prepare('UPDATE ad_login_states SET used_at = ? WHERE state_hash = ? AND used_at IS NULL').run(now, row.state_hash).changes) throw again('This login was already used.');
  if (!['admin', 'owner'].includes(memberRole(db, row.workspace_id, userId))) throw new AdsError('login', 'Only an admin of this team can connect an ad account.');
  const app = appOf(platform, ctx.env), provider = PROVIDERS[platform], net = netOf(ctx);
  const t = await provider.exchange(net, app, { code, redirectUri: row.redirect_uri, verifier: decryptToken(row.verifier_enc, ctx.key) }).catch((e) => {
    throw e.code === 'expired' ? again(`${NAMES[platform]} did not finish the login.`) : e;
  });
  const list = await provider.accounts({ net, app, token: t.access, now });
  return inTransaction(db, () => {
    const login = Number(db.prepare('INSERT INTO ad_logins (workspace_id, user_id, platform, access_token_enc, refresh_token_enc, access_expires_at, refresh_expires_at, renewed_at, created_at) VALUES (?,?,?,?,?,?,?,?,?)')
      .run(row.workspace_id, userId, platform, encryptToken(t.access, ctx.key), encryptToken(t.refresh, ctx.key), t.accessExpires, t.refreshExpires, now, now).lastInsertRowid);
    for (const a of list.slice(0, 500)) {
      if (!/^[A-Za-z0-9_-]{1,64}$/.test(a.external_id)) continue;
      db.prepare(`INSERT INTO ad_accounts (workspace_id, login_id, platform, external_id, name, currency, timezone, status, manager_id) VALUES (?,?,?,?,?,?,?,?,?)
        ON CONFLICT (workspace_id, platform, external_id) DO UPDATE SET login_id = excluded.login_id, name = excluded.name, currency = excluded.currency,
        timezone = excluded.timezone, status = excluded.status, manager_id = excluded.manager_id, last_error = '', next_sync_at = NULL`)
        .run(row.workspace_id, login, platform, ...accountColumns(a), String(a.manager_id || ''));
    }
    db.prepare('DELETE FROM ad_logins WHERE workspace_id = ? AND platform = ? AND id <> ? AND NOT EXISTS (SELECT 1 FROM ad_accounts a WHERE a.login_id = ad_logins.id)').run(row.workspace_id, platform, login);
    const mine = db.prepare('SELECT id, selected FROM ad_accounts WHERE workspace_id = ? AND platform = ?').all(row.workspace_id, platform);
    if (mine.length === 1 && !mine[0].selected) db.prepare('UPDATE ad_accounts SET selected = 1 WHERE id = ?').run(mine[0].id);
    audit(db, row.workspace_id, userId, 'ads.connected', NAMES[platform], `${list.length} ad accounts`);
    return { platform, accounts: list.length, workspace_id: row.workspace_id };
  });
}
const accountColumns = (a) => [a.external_id, clean(a.name, 120) || a.external_id, /^[A-Z]{3}$/.test(a.currency || '') ? a.currency : '', clean(a.timezone, 60), a.status];

/* ---------- Using a login ---------- */
const running = new WeakMap();
// The same work asked twice at the same moment is done once.
function once(db, key, work) {
  if (!running.has(db)) running.set(db, new Map());
  const map = running.get(db);
  if (!map.has(key)) map.set(key, Promise.resolve().then(work).finally(() => map.delete(key)));
  return map.get(key);
}
function endLogin(ctx, login) {
  ctx.db.prepare("UPDATE ad_logins SET status = 'expired', access_token_enc = NULL, refresh_token_enc = NULL WHERE id = ?").run(login.id);
  return new AdsError('expired', SAY.expired(login.platform));
}
const loginOf = (ctx, id) => (id ? ctx.db.prepare('SELECT * FROM ad_logins WHERE id = ?').get(id) : null);
async function tokenOf(ctx, id, platform, force) {
  const login = loginOf(ctx, id), now = nowOf(ctx), app = appOf(platform, ctx.env), provider = PROVIDERS[platform];
  if (!login || login.status === 'expired') throw new AdsError('expired', SAY.expired(platform));
  const access = decryptToken(login.access_token_enc, ctx.key), refresh = decryptToken(login.refresh_token_enc, ctx.key);
  if (!access) throw endLogin(ctx, login);
  const left = login.access_expires_at ? login.access_expires_at - now : Infinity;
  if (!force && left > (provider.renewEarly || 5 * MINUTE)) return access;
  if (!force && left > 5 * MINUTE && now - (login.renewed_at || 0) < DAY) return access;
  if (!(platform === 'meta' ? left > 0 && !force : refresh)) { if (left > 0 && !force) return access; throw endLogin(ctx, login); }
  return once(ctx.db, `login-${id}`, async () => {
    let t;
    try { t = await provider.renew(netOf(ctx), app, { access, refresh }); } catch (e) {
      if (e.code === 'expired') throw endLogin(ctx, login);
      if (left <= MINUTE || force) throw e;
      ctx.db.prepare('UPDATE ad_logins SET renewed_at = ? WHERE id = ?').run(now, id);
      return access;
    }
    const saved = ctx.db.prepare('UPDATE ad_logins SET access_token_enc = ?, refresh_token_enc = ?, access_expires_at = ?, refresh_expires_at = COALESCE(?, refresh_expires_at), renewed_at = ? WHERE id = ? AND access_token_enc = ?')
      .run(encryptToken(t.access, ctx.key), encryptToken(t.refresh || refresh, ctx.key), t.accessExpires, t.refreshExpires, now, id, login.access_token_enc);
    // Another server renewed it first: its login is the valid one.
    return saved.changes ? t.access : decryptToken(loginOf(ctx, id)?.access_token_enc, ctx.key) || t.access;
  });
}
const shaped = (a) => { let pages = []; try { pages = JSON.parse(a.pages); } catch { /* none */ } return { ...a, pages: Array.isArray(pages) ? pages : [] }; };
async function useLogin(ctx, account, work, more = {}) {
  const run = async (force) => work({ net: netOf(ctx), app: appOf(account.platform, ctx.env), token: await tokenOf(ctx, account.login_id, account.platform, force), account: shaped(account), now: nowOf(ctx), ...more });
  try { return await run(false); } catch (e) {
    if (e.code !== 'expired') throw e;
    const login = loginOf(ctx, account.login_id);
    if (!login || login.status === 'expired') throw e;
    if (!login.refresh_token_enc) throw endLogin(ctx, login);
    // The platform ended the short login early. The long one may still work.
    try { return await run(true); } catch (e2) { throw e2.code === 'expired' ? endLogin(ctx, login) : e2; }
  }
}

/* ---------- Accounts ---------- */
const iso = (ms) => (ms ? new Date(ms).toISOString() : null);
const isOver = (l, now) => !l || l.status === 'expired' || Boolean(l.refresh_token_enc ? l.refresh_expires_at && l.refresh_expires_at <= now : l.access_expires_at && l.access_expires_at <= now);
const seeAccount = (a, login, now) => ({
  id: a.id, platform: a.platform, external_id: a.external_id, name: a.name, currency: a.currency, timezone: a.timezone,
  status: isOver(login, now) ? 'expired' : a.status, expires_at: iso(login ? (login.refresh_token_enc ? login.refresh_expires_at : login.access_expires_at) : null),
  last_sync_at: iso(a.last_sync_at), last_error: a.last_error, selected: Boolean(a.selected),
  pages: shaped(a).pages, page_id: a.page_id, manage_url: PROVIDERS[a.platform].manageUrl(a),
});
function listAccounts(ctx, workspaceId, all) {
  const now = nowOf(ctx), logins = ctx.db.prepare('SELECT * FROM ad_logins WHERE workspace_id = ? ORDER BY id').all(workspaceId), byId = new Map(logins.map((l) => [l.id, l]));
  const rows = ctx.db.prepare('SELECT * FROM ad_accounts WHERE workspace_id = ? ORDER BY platform, selected DESC, name COLLATE NOCASE, id').all(workspaceId);
  return {
    accounts: rows.filter((a) => all || a.selected).map((a) => seeAccount(a, byId.get(a.login_id), now)),
    logins: logins.map((l) => ({ id: l.id, platform: l.platform, status: isOver(l, now) ? 'expired' : 'active', accounts: rows.filter((a) => a.login_id === l.id).length })),
  };
}
function accountRow(ctx, workspaceId, id) {
  const row = /^\d{1,15}$/.test(String(id)) ? ctx.db.prepare('SELECT * FROM ad_accounts WHERE id = ? AND workspace_id = ?').get(Number(id), workspaceId) : null;
  if (!row) throw new AdsError('missing', 'This ad account is not connected here.');
  return row;
}
const oneAccount = (ctx, a) => seeAccount(accountRow(ctx, a.workspace_id, a.id), loginOf(ctx, a.login_id), nowOf(ctx));
function selectAccount(ctx, workspaceId, id, { selected, page_id: page }) {
  const a = accountRow(ctx, workspaceId, id);
  if (page !== undefined && !shaped(a).pages.some((p) => p.id === String(page))) throw invalid('Choose one of the Pages in the list.');
  inTransaction(ctx.db, () => {
    // One account per platform, so a campaign never lands in the wrong one.
    if (selected === true) ctx.db.prepare('UPDATE ad_accounts SET selected = (id = ?) WHERE workspace_id = ? AND platform = ?').run(a.id, workspaceId, a.platform);
    if (selected === false) ctx.db.prepare('UPDATE ad_accounts SET selected = 0 WHERE id = ?').run(a.id);
    if (page !== undefined) ctx.db.prepare('UPDATE ad_accounts SET page_id = ? WHERE id = ?').run(String(page), a.id);
  });
  return oneAccount(ctx, a);
}
function removeAccount(ctx, workspaceId, userId, id) {
  const a = accountRow(ctx, workspaceId, id);
  inTransaction(ctx.db, () => {
    ctx.db.prepare('DELETE FROM ad_accounts WHERE id = ?').run(a.id);
    ctx.db.prepare('DELETE FROM ad_logins WHERE id = ? AND NOT EXISTS (SELECT 1 FROM ad_accounts WHERE login_id = ad_logins.id)').run(a.login_id);
    audit(ctx.db, workspaceId, userId, 'ads.removed', `${NAMES[a.platform]} ${a.name}`);
  });
}
function removeLogin(ctx, workspaceId, userId, id) {
  const l = loginOf(ctx, Number(id));
  if (!l || l.workspace_id !== workspaceId) throw new AdsError('missing', 'This login is not connected here.');
  inTransaction(ctx.db, () => {
    ctx.db.prepare('DELETE FROM ad_accounts WHERE login_id = ?').run(l.id);
    ctx.db.prepare('DELETE FROM ad_logins WHERE id = ?').run(l.id);
    audit(ctx.db, workspaceId, userId, 'ads.removed', NAMES[l.platform]);
  });
}

/* ---------- Reading ---------- */
const syncAccount = (ctx, account) => once(ctx.db, `sync-${account.id}`, async () => {
  const { db } = ctx, now = nowOf(ctx), today = todayIn(account.timezone, now);
  const from = addDays(today, 1 - (account.last_sync_at ? NEXT_DAYS : FIRST_DAYS));
  try {
    const got = await useLogin(ctx, account, (c) => PROVIDERS[account.platform].read(c, { from, to: today }));
    inTransaction(db, () => saveRead(db, account, got, { from, to: today, now }));
  } catch (e) {
    const wait = e.code === 'rate_limited' ? 2 * HOUR : e.code === 'expired' || e.code === 'needs_review' ? DAY : HOUR;
    db.prepare('UPDATE ad_accounts SET last_error = ?, next_sync_at = ? WHERE id = ?').run(e instanceof AdsError ? e.message : SAY.down(account.platform), now + wait, account.id);
    throw e;
  }
  return oneAccount(ctx, account);
});
function saveRead(db, account, got, { from, to, now }) {
  if (got.account) db.prepare('UPDATE ad_accounts SET name = ?, currency = ?, timezone = ?, status = ? WHERE id = ?').run(...accountColumns(got.account).slice(1), account.id);
  if (got.pages) db.prepare("UPDATE ad_accounts SET pages = ?, page_id = CASE WHEN ? = 1 THEN ? WHEN instr(?, '\"' || page_id || '\"') > 0 THEN page_id ELSE '' END WHERE id = ?")
    .run(JSON.stringify(got.pages), got.pages.length, got.pages[0]?.id || '', JSON.stringify(got.pages.map((p) => p.id)), account.id);
  const put = db.prepare(`INSERT INTO ad_campaigns (account_id, external_id, name, objective, status, kind, daily_budget, result_label, reach, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT (account_id, external_id) DO UPDATE SET name = excluded.name, objective = excluded.objective, status = excluded.status, kind = excluded.kind,
    daily_budget = excluded.daily_budget, result_label = CASE WHEN excluded.result_label = '' THEN result_label ELSE excluded.result_label END, reach = COALESCE(excluded.reach, reach), updated_at = excluded.updated_at`);
  for (const r of got.campaigns) put.run(account.id, r.external_id, clean(r.name, 300) || 'Campaign without a name', clean(r.objective, 60), r.status, r.kind || '', r.daily_budget, r.result_label || '', got.reach[r.external_id] ?? null, now);
  if (!got.cut) db.prepare("UPDATE ad_campaigns SET status = 'removed' WHERE account_id = ? AND updated_at < ?").run(account.id, now);
  const ids = new Map(db.prepare('SELECT id, external_id FROM ad_campaigns WHERE account_id = ?').all(account.id).map((r) => [r.external_id, r.id]));
  db.prepare('DELETE FROM ad_campaign_days WHERE day >= ? AND day <= ? AND campaign_id IN (SELECT id FROM ad_campaigns WHERE account_id = ?)').run(from, to, account.id);
  const day = db.prepare('INSERT OR REPLACE INTO ad_campaign_days (campaign_id, day, spend, impressions, reach, clicks, results) VALUES (?,?,?,?,?,?,?)');
  for (const d of got.days) if (ids.has(d.external_id) && /^\d{4}-\d{2}-\d{2}$/.test(d.day)) day.run(ids.get(d.external_id), d.day, d.spend, Math.round(d.impressions), d.reach, Math.round(d.clicks), d.results);
  db.prepare("UPDATE ad_accounts SET last_sync_at = ?, next_sync_at = ?, last_error = '' WHERE id = ?").run(now, now + 6 * HOUR, account.id);
}
function listCampaigns(ctx, workspaceId, { account, from, to }) {
  if (account) accountRow(ctx, workspaceId, account);
  const day = (v, or) => { if (v === undefined || v === '') return or; if (!/^\d{4}-\d{2}-\d{2}$/.test(String(v)) || Number.isNaN(Date.parse(v))) throw invalid('Write a date as 2026-12-31.'); return String(v); };
  const a = day(from, '0000-01-01'), b = day(to, '9999-12-31'), whole = !from && !to;
  const rows = ctx.db.prepare(`SELECT c.*, a.currency, a.last_sync_at, COALESCE(SUM(d.spend), 0) spend, COALESCE(SUM(d.impressions), 0) impressions, COALESCE(SUM(d.clicks), 0) clicks,
      COALESCE(SUM(d.results), 0) results, MAX(d.reach) day_reach FROM ad_campaigns c JOIN ad_accounts a ON a.id = c.account_id
      LEFT JOIN ad_campaign_days d ON d.campaign_id = c.id AND d.day BETWEEN ? AND ?
      WHERE a.workspace_id = ? AND (a.id = ? OR (? IS NULL AND a.selected = 1)) AND c.status <> 'removed' GROUP BY c.id ORDER BY spend DESC, c.id DESC LIMIT 2000`)
    .all(a, b, workspaceId, account ? Number(account) : null, account ? 1 : null);
  const synced = ctx.db.prepare('SELECT MIN(last_sync_at) t FROM ad_accounts WHERE workspace_id = ? AND (id = ? OR (? IS NULL AND selected = 1)) AND last_sync_at IS NOT NULL').get(workspaceId, account ? Number(account) : null, account ? 1 : null).t;
  const cents = (v) => Math.round(v * 100) / 100;
  return {
    campaigns: rows.map((r) => ({
      id: r.id, external_id: r.external_id, account_id: r.account_id, local_id: r.local_id, name: r.name, objective: r.objective, status: r.status, daily_budget: r.daily_budget,
      // The same person on two days is one person, so reach cannot be added up. It is known for one day and for the whole time.
      spend: cents(r.spend), impressions: r.impressions, reach: whole ? r.reach : a === b ? r.day_reach || 0 : null, clicks: r.clicks, results: cents(r.results), result_label: r.result_label, currency: r.currency, updated_at: iso(r.updated_at),
    })),
    loaded_at: iso(synced),
  };
}
// Called by the scheduler. A few accounts at a time, each every six hours.
async function syncDueAdAccounts(db, { key, env = process.env, fetchImpl, lookupImpl, now, limit = 3 } = {}) {
  if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'ad_accounts'").get()) return 0;
  const ctx = { db, key, env, fetchImpl, lookupImpl, now }, time = nowOf(ctx);
  const due = db.prepare(`SELECT a.* FROM ad_accounts a JOIN ad_logins l ON l.id = a.login_id WHERE a.selected = 1 AND l.status = 'active' AND COALESCE(a.next_sync_at, 0) <= ? ORDER BY COALESCE(a.next_sync_at, 0) LIMIT ?`).all(time, limit);
  let done = 0;
  for (const a of due) {
    if (missingKeys(a.platform, env).length) continue;
    db.prepare('UPDATE ad_accounts SET next_sync_at = ? WHERE id = ?').run(time + HOUR, a.id);
    try { await syncAccount(ctx, a); done += 1; } catch { /* the account shows what went wrong */ }
  }
  return done;
}

/* ---------- Creating, always switched off ---------- */
const GOALS = ['leads', 'messages', 'traffic', 'awareness', 'sales'];
const lines = (v, re) => String(v || '').split(re).map((x) => clean(x, 200)).filter(Boolean);
function webAddress(v, only = /^https?:$/) { try { const u = new URL(String(v || '')); return only.test(u.protocol) && !u.username && u.hostname.includes('.') ? u.href : ''; } catch { return ''; } }
function cleanPlan(raw, account, now) {
  const c = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null;
  if (!c) throw invalid('The campaign is missing.');
  const today = todayIn(account.timezone, now), day = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) && !Number.isNaN(Date.parse(v)) ? String(v) : ''), budget = Math.round(Number(c.budget) * 100) / 100;
  if (!GOALS.includes(c.goal)) throw invalid('Choose what the campaign is for.');
  if (!(budget > 0) || budget > 1e9) throw invalid('Add a budget.');
  // 5000 rupees must never become 5000 dollars.
  if (c.currency !== account.currency) throw invalid(`The plan counts in ${clean(c.currency, 3) || 'no currency'} and this ad account pays in ${account.currency || 'another currency'}. Change the currency of the plan first.`);
  const start = day(c.startDate) > today ? day(c.startDate) : today, end = day(c.endDate);
  if (end && end < start) throw invalid(end < today ? 'The end date is in the past.' : 'The end date is before the start date.');
  if (c.budgetType === 'total' && !end) throw invalid('A total budget needs an end date.');
  const years = (String(c.ages || '').match(/\d{1,3}/g) || []).map(Number);
  if (years.length && Math.max(...years) < 18) throw invalid('Ads made here are for people from 18 years.');
  const n = years.map((x) => Math.min(65, Math.max(18, x))), upTo = n.length === 1 && /under|below|up to|until|max|younger/i.test(c.ages);
  const ads = (Array.isArray(c.ads) ? c.ads : []).filter((a) => a && a.off !== true).slice(0, 10).map((a, i) => {
    const data = /^data:image\/(?:png|jpeg|webp|gif);base64,([A-Za-z0-9+/=]+)$/.exec(typeof a.src === 'string' ? a.src : '');
    return {
      id: String(a.id || i).replace(/[^\w-]/g, '').slice(0, 40) || String(i), name: clean(a.name, 100) || `Ad ${i + 1}`, copy: String(a.copy || '').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 5000), headline: clean(a.headline, 255), cta: String(a.cta || ''),
      headlines: [a.headline, ...String(a.more || '').split(/\n/)].map((x) => clean(x, 200)).filter(Boolean), descriptions: [a.copy, ...String(a.moreText || '').split(/\n/)].map((x) => clean(x, 1000)).filter(Boolean),
      video: a.kind === 'video', image: data ? { bytes: data[1] } : webAddress(a.src, /^https:$/) ? { url: webAddress(a.src, /^https:$/) } : null, link: webAddress(c.links?.[a.id]) || webAddress(c.destinationUrl),
      // A Facebook post that is there already, as Meta writes it: page_post.
      post: /^\d{1,25}_\d{5,25}$/.test(String(a.post || '')) ? String(a.post) : '',
    };
  });
  return {
    name: clean(c.name, 200) || 'Campaign', goal: c.goal, budget, budgetType: c.budgetType === 'total' ? 'total' : 'daily', start, end, ads,
    places: lines(c.places, /[,;\n]/).slice(0, 10), keywords: [...new Set(lines(c.keywords, /[,;\n]/).map((k) => k.toLowerCase()))].slice(0, 50), audience: clean(c.audience, 500),
    ages: { min: upTo || !n.length ? 18 : Math.min(...n), max: upTo ? n[0] : n.length > 1 ? Math.max(...n) : 65 },
    category: ['housing', 'jobs', 'finance', 'politics'].includes(c.category) ? c.category : '', chatApp: ['WhatsApp', 'Instagram', 'Messenger'].includes(c.chatApp) ? c.chatApp : 'WhatsApp', notPolitical: c.not_political === true,
  };
}
async function createCampaign(ctx, { workspaceId, userId, accountId, localId, key, campaign }) {
  const { db } = ctx, now = nowOf(ctx), account = accountRow(ctx, workspaceId, accountId), provider = PROVIDERS[account.platform];
  if (typeof key !== 'string' || !/^[\w:.-]{8,200}$/.test(key)) throw invalid('The request has no key against doubles.');
  if (isOver(loginOf(ctx, account.login_id), now)) throw new AdsError('expired', SAY.expired(account.platform));
  if (account.status === 'needs_payment') throw new AdsError('needs_payment', `${account.name} has no working payment method. Add one at ${NAMES[account.platform]} first.`);
  if (account.status !== 'active') throw new AdsError('provider', `${NAMES[account.platform]} has switched ${account.name} off. Look there for the reason.`);
  const plan = cleanPlan(campaign, account, now), planHash = digest({ ...plan, start: plan.start > todayIn(account.timezone, now) ? plan.start : '', notPolitical: '' });

  db.prepare('INSERT OR IGNORE INTO ad_campaign_jobs (workspace_id, account_id, idempotency_key) VALUES (?,?,?)').run(workspaceId, account.id, key);
  const jobOf = () => db.prepare('SELECT * FROM ad_campaign_jobs WHERE workspace_id = ? AND idempotency_key = ?').get(workspaceId, key);
  let job = jobOf();
  if (job.account_id !== account.id) throw invalid('This key was used for another ad account.');
  if (job.state === 'done') {
    const { plan_hash: was, ...old } = JSON.parse(job.result), there = db.prepare('SELECT status FROM ad_campaigns WHERE account_id = ? AND external_id = ?').get(account.id, old.external_id);
    if (there && there.status !== 'removed') return { ...old, repeated: true, notes: was === planHash ? old.notes : ['This campaign was already made, before you changed the plan. Change it there as well, or copy the plan to make a new one.'] };
    // It was deleted at the platform, so this is a new start.
    db.prepare("UPDATE ad_campaign_jobs SET state = 'new', steps = '{}', result = NULL, round = round + 1 WHERE id = ? AND state = 'done'").run(job.id);
  }
  if (!db.prepare("UPDATE ad_campaign_jobs SET state = 'working', started_at = ? WHERE id = ? AND (state IN ('new','failed') OR (state = 'working' AND started_at < ?))").run(now, job.id, now - JOB_TTL).changes)
    throw new AdsError('busy', 'This campaign is being made right now. Look again in a minute.');
  job = jobOf();
  let steps = JSON.parse(job.steps);
  const save = () => db.prepare('UPDATE ad_campaign_jobs SET steps = ?, started_at = ? WHERE id = ?').run(JSON.stringify(steps), nowOf(ctx), job.id);
  const jobKey = `${job.id}-${job.round}-${digest(key).slice(0, 16)}`;
  const replaced = new Set();
  const step = async (name, body, run, find) => {
    const hash = digest(body), old = steps[name]?.hash === hash ? steps[name] : null;
    if (old?.id) return old.id;
    if (steps[name]?.id) replaced.add(name);
    let id = old?.open && find ? await find() : null;
    if (!id) {
      steps[name] = { hash, open: true }; save();
      try { id = await run(`omni-${digest(`${jobKey}-${steps.basis?.hash || ''}-${name}-${hash}`).slice(0, 48)}`); } catch (e) { if (!e.unsure) { delete steps[name]; save(); } throw e; }
    }
    steps[name] = { hash, id }; save();
    return id;
  };
  // A changed budget or audience needs a new campaign, because this file cannot change an old one.
  const basis = (body) => { const hash = digest(body), changed = Boolean(steps.basis && steps.basis.hash !== hash && steps.campaign?.id); if (changed) steps = {}; steps.basis = { hash }; return changed; };
  let made;
  try { made = await useLogin(ctx, account, (c) => provider.create(c), { plan, step, basis, replaced, jobKey }); } catch (e) {
    db.prepare("UPDATE ad_campaign_jobs SET state = 'failed' WHERE id = ?").run(job.id);
    if (e instanceof AdsError && steps.campaign?.id) throw new AdsError(e.code, `${e.message} A part of the campaign is already there, switched off. Try again to finish it.`);
    throw e;
  }
  const result = { external_id: made.external_id, manage_url: provider.manageUrl(account, made.external_id), status: 'paused', switch_on: made.switch_on, notes: made.notes };
  inTransaction(db, () => {
    db.prepare(`INSERT INTO ad_campaigns (account_id, external_id, local_id, name, objective, status, kind, daily_budget, updated_at) VALUES (?,?,?,?,?,?,?,?,?)
      ON CONFLICT (account_id, external_id) DO UPDATE SET local_id = excluded.local_id`)
      .run(account.id, made.external_id, clean(localId, 100), plan.name, made.objective, made.status || 'paused', made.kind || '', plan.budgetType === 'daily' ? plan.budget : null, nowOf(ctx));
    db.prepare("UPDATE ad_campaign_jobs SET state = 'done', result = ? WHERE id = ?").run(JSON.stringify({ ...result, plan_hash: planHash }), job.id);
    audit(db, workspaceId, userId, 'ads.campaign_created', `${NAMES[account.platform]} ${account.name}`, `${plan.name}, switched off`);
  });
  return result;
}
async function pauseCampaign(ctx, { workspaceId, userId, id }) {
  const row = /^\d{1,15}$/.test(String(id)) ? ctx.db.prepare('SELECT c.* FROM ad_campaigns c JOIN ad_accounts a ON a.id = c.account_id WHERE c.id = ? AND a.workspace_id = ?').get(Number(id), workspaceId) : null;
  if (!row) throw new AdsError('missing', 'This campaign is not known here.');
  const account = accountRow(ctx, workspaceId, row.account_id);
  // A draft cannot run and cannot be paused. Everything else is sent, even when it looks paused here.
  if (row.status === 'draft') await syncAccount(ctx, account);
  if (ctx.db.prepare('SELECT status FROM ad_campaigns WHERE id = ?').get(row.id).status === 'draft') return { id: row.id, status: 'draft' };
  await useLogin(ctx, account, (c) => PROVIDERS[account.platform].pause(c, row));
  ctx.db.prepare("UPDATE ad_campaigns SET status = 'paused' WHERE id = ?").run(row.id);
  audit(ctx.db, workspaceId, userId, 'ads.campaign_paused', `${NAMES[account.platform]} ${account.name}`, row.name);
  return { id: row.id, status: 'paused' };
}

module.exports = {
  PLATFORMS, KEYS, ensureAdTables, platformsOf, startLogin, returnAddress, finishLogin, listAccounts, accountRow, selectAccount, removeAccount, removeLogin,
  syncAccount, syncDueAdAccounts, listCampaigns, createCampaign, pauseCampaign, cleanPlan,
};
