'use strict';
/* MCP servers of ad platforms, used from the Ads page (which ones: mcp-places.js).
   A person logs in at the platform and says there what this app may do. The login stays on this server, encrypted.
   Which tools exist is asked from the platform for every login, so the page offers what the platform gives and nothing else.
   Money: OmniSocial never takes, pays or moves money. Ads are paid by the advertiser at the platform.
   Whatever can spend or cannot be undone needs an admin and a clear yes. */
const crypto = require('node:crypto');
const { lookup } = require('node:dns/promises');
const { encryptToken, decryptToken, hashState } = require('./crypto-box');
const { generatePkcePair } = require('./oauth-login');
const { verifyPublicDnsHost } = require('./direct-publishers');
const { memberRole, audit } = require('./connect-team');
const { AdsError } = require('./ad-platforms');
const { PLACES, knownOf, describe, careOf, groupsOf } = require('./mcp-places');

const PROTOCOL = '2025-06-18', CLIENT = { name: 'OmniSocial', version: '1' };
const MINUTE = 60000, DAY = 24 * 60 * MINUTE;
const STATE_TTL = 15 * MINUTE, LIST_TTL = 10 * MINUTE;
const MAX_ANSWER = 6 * 1024 * 1024, MAX_ARGS = 200000, MAX_PAGES = 20, MAX_OWN = 2000;

function ensureMcpTables(db) {
  db.exec(`
CREATE TABLE IF NOT EXISTS mcp_states (
  state_hash TEXT PRIMARY KEY, workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, place TEXT NOT NULL, redirect_uri TEXT NOT NULL, return_url TEXT NOT NULL,
  secret_enc TEXT NOT NULL, expires_at INTEGER NOT NULL, used_at INTEGER);
CREATE TABLE IF NOT EXISTS mcp_logins (
  id INTEGER PRIMARY KEY, workspace_id INTEGER NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE, place TEXT NOT NULL,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, server TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','expired')),
  access_token_enc TEXT, refresh_token_enc TEXT, access_expires_at INTEGER, refresh_expires_at INTEGER, created_at INTEGER NOT NULL,
  UNIQUE (workspace_id, place));`);
  // refresh_token_enc holds what a new access token needs: the refresh token, the client and the address, as JSON.
}

const nowOf = (ctx) => (ctx.now ? new Date(ctx.now()).getTime() : Date.now());
const nameOf = (place) => (place === 'other' ? 'The MCP server' : PLACES[place].name);
const say = {
  down: (p) => `${nameOf(p)} did not answer. Try again in a few minutes.`,
  unsure: (p) => `${nameOf(p)} did not answer in time. It may still have been done. Look there before you try again.`,
  expired: (p) => `The login for ${p === 'other' ? 'the MCP server' : nameOf(p)} has ended. Connect it again.`,
  review: (p) => (p === 'meta' ? 'Meta did not allow this. The login has no right for it, or the app still needs its review.' : `${nameOf(p)} did not allow this. The login has no right for it.`),
  busy: (p) => `${nameOf(p)} gets too many questions right now. Try again later.`,
};
const plainText = (v, max, secrets = []) => {
  let s = String(v ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').trim();
  for (const x of secrets) if (x) s = s.split(x).join('[hidden]');
  return s.length > max ? s.slice(0, max - 1).trimEnd() + '…' : s;
};

/* ---------- Setup ---------- */
function appOf(env) {
  const own = String(env.OMNI_META_MCP_APP_ID || '').trim();
  // The App ID of the ad accounts login can be the same app. Its secret belongs to it and to no other.
  const id = own || String(env.OMNI_ADS_META_APP_ID || '').trim();
  const secret = String((own ? env.OMNI_META_MCP_APP_SECRET : env.OMNI_ADS_META_APP_SECRET) || '').trim();
  return /^\d{5,25}$/.test(id) ? { id, secret } : null;
}
function needApp(env) {
  const app = appOf(env);
  if (!app) throw new AdsError('not_configured', 'The login for Meta is not set up on this server yet. Missing: OMNI_META_MCP_APP_ID.');
  return app;
}

/* ---------- The only ways out ---------- */
async function send(ctx, address, { method = 'POST', headers, body, timeout = 20000 }) {
  const url = new URL(address);
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error('unsafe address');
  const host = await verifyPublicDnsHost(address, ctx.lookupImpl || lookup);
  if (!host.ok) throw new Error('unsafe address');
  const res = await (ctx.fetchImpl || fetch)(address, { method, redirect: 'error', signal: AbortSignal.timeout(timeout), headers, ...(body === undefined ? {} : { body }) });
  if (Number(res.headers.get('content-length')) > MAX_ANSWER) { await res.body?.cancel().catch(() => {}); throw new Error('too large'); }
  const parts = []; let size = 0;
  if (res.body) for await (const chunk of res.body) { size += chunk.byteLength; if (size > MAX_ANSWER) throw new Error('too large'); parts.push(chunk); }
  return { status: res.status, headers: res.headers, text: Buffer.concat(parts, size).toString('utf8') };
}
async function askToken(ctx, place, address, fields, basic) {
  const said = (code) => Object.assign(new AdsError('login', `${nameOf(place)} did not finish the login. Press Connect again.`), { refused: true, said: code });
  let res, data = null;
  try {
    res = await send(ctx, address, { headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded', ...(basic ? { Authorization: `Basic ${Buffer.from(basic.map(encodeURIComponent).join(':')).toString('base64')}` } : {}) }, body: new URLSearchParams(fields).toString() });
    data = JSON.parse(res.text);
  } catch { throw new AdsError('provider', say.down(place)); }
  if (res.status >= 500 || res.status === 429) throw new AdsError('provider', say.down(place));
  if (res.status >= 400 || typeof data?.access_token !== 'string' || !data.access_token) throw said(typeof data?.error === 'string' ? data.error : '');
  const until = (v) => (Number(v) > 0 ? nowOf(ctx) + Number(v) * 1000 : null);
  return { access: data.access_token, refresh: typeof data.refresh_token === 'string' ? data.refresh_token : null, expires: until(data.expires_in), refreshExpires: until(data.refresh_token_expires_in) };
}

/* ---------- Finding the login of a server (MCP authorization, RFC 9728, 8414 and 7591) ---------- */
const httpsUrl = (v) => { try { const u = new URL(String(v)); return u.protocol === 'https:' && !u.username && !u.password && !u.hash ? u : null; } catch { return null; } };
/** The address an admin entered for a server of their own. */
function ownAddress(value) {
  const u = String(value || '').length <= MAX_OWN ? httpsUrl(String(value || '').trim()) : null;
  if (!u || u.search) throw new AdsError('invalid', 'Enter the address of the MCP server. It starts with https://');
  return u.href.replace(/\/$/, '');
}
async function readJson(ctx, address) {
  if (!httpsUrl(address)) return null;
  try { const res = await send(ctx, address, { method: 'GET', headers: { Accept: 'application/json', 'MCP-Protocol-Version': PROTOCOL } }); const j = res.status === 200 ? JSON.parse(res.text) : null; return j && typeof j === 'object' && !Array.isArray(j) ? j : null; } catch { return null; }
}
async function loginOfServer(ctx, place, server, issuer) {
  const u = new URL(server), path = u.pathname.replace(/\/$/, ''), scopes = [];
  let resource = server;
  if (!issuer) {
    let hello;
    try { hello = await send(ctx, server, { headers: { Accept: 'application/json, text/event-stream', 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: PROTOCOL, capabilities: {}, clientInfo: CLIENT } }) }); }
    catch { throw new AdsError('provider', 'There is no MCP server at this address, or it cannot be reached.'); }
    if (hello.status !== 401 && hello.status !== 403) {
      let ok = false; try { ok = Boolean(answerIn(hello.text, hello.headers.get('content-type'), 1)?.result?.protocolVersion); } catch { /* not MCP */ }
      if (!ok) throw new AdsError('provider', 'There is no MCP server at this address, or it cannot be reached.');
      return { open: true };
    }
    const told = /resource_metadata="([^"]+)"/i.exec(hello.headers.get('www-authenticate') || '')?.[1];
    let about = null;
    for (const a of [told, `${u.origin}/.well-known/oauth-protected-resource${path}`, `${u.origin}/.well-known/oauth-protected-resource`]) if (a && (about = await readJson(ctx, a))) break;
    // What it says has to be about this server, or a login for another one could be asked.
    if (about?.resource) { const r = httpsUrl(about.resource); if (!r || r.origin !== u.origin) throw new AdsError('login', 'This server names another server for its login. Nothing was connected.'); resource = about.resource; }
    issuer = Array.isArray(about?.authorization_servers) && httpsUrl(about.authorization_servers[0]) ? about.authorization_servers[0] : u.origin;
    if (Array.isArray(about?.scopes_supported)) scopes.push(...about.scopes_supported);
  }
  const iss = new URL(issuer), ip = iss.pathname.replace(/\/$/, '');
  let m = null;
  for (const a of [`${iss.origin}/.well-known/oauth-authorization-server${ip}`, `${iss.origin}/.well-known/openid-configuration${ip}`, `${iss.origin}${ip}/.well-known/openid-configuration`, `${iss.origin}${ip}/.well-known/oauth-authorization-server`]) {
    m = await readJson(ctx, a);
    if (m && String(m.issuer).replace(/\/$/, '') === String(issuer).replace(/\/$/, '')) break;
    m = null;
  }
  if (!m || !httpsUrl(m.authorization_endpoint) || !httpsUrl(m.token_endpoint) || !(m.code_challenge_methods_supported || []).includes('S256')) throw new AdsError('login', `${nameOf(place)} has no login that this app can use.`);
  if (!httpsUrl(m.registration_endpoint)) throw new AdsError('login', `${nameOf(place)} does not let new apps connect by themselves.`);
  if (!scopes.length && Array.isArray(m.scopes_supported) && place === 'tiktok') scopes.push(...m.scopes_supported);
  return { login: m.authorization_endpoint, token: m.token_endpoint, register: m.registration_endpoint, revoke: httpsUrl(m.revocation_endpoint) ? m.revocation_endpoint : '', methods: m.token_endpoint_auth_methods_supported || [], resource, scope: scopes.filter((x) => typeof x === 'string' && /^[\x21\x23-\x5b\x5d-\x7e]{1,200}$/.test(x)).join(' ') };
}
async function registerApp(ctx, place, found, redirectUri) {
  const method = !found.methods.length || found.methods.includes('none') ? 'none' : found.methods.includes('client_secret_post') ? 'client_secret_post' : 'client_secret_basic';
  let res, data = null;
  try {
    res = await send(ctx, found.register, { headers: { Accept: 'application/json', 'Content-Type': 'application/json' }, body: JSON.stringify({ client_name: 'OmniSocial', redirect_uris: [redirectUri], grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: method, ...(found.scope ? { scope: found.scope } : {}) }) });
    data = JSON.parse(res.text);
  } catch { throw new AdsError('provider', say.down(place)); }
  if (res.status >= 400 || typeof data?.client_id !== 'string' || !data.client_id || data.client_id.length > 2048) {
    const why = plainText(data?.error_description, 200);
    throw new AdsError('login', `${nameOf(place)} did not accept this app.${why ? ` It says: ${why}` : ''}`);
  }
  return { id: data.client_id, secret: typeof data.client_secret === 'string' ? data.client_secret : '', basic: (data.token_endpoint_auth_method || method) === 'client_secret_basic' };
}
/** The client's part of a question to the token address. */
const asClient = (c) => (c.secret && c.basic ? [{}, [c.id, c.secret]] : [{ client_id: c.id, ...(c.secret ? { client_secret: c.secret } : {}) }, null]);

/* ---------- Login ---------- */
async function startLogin(ctx, { place, address, workspaceId, userId, redirectUri, returnUrl }) {
  const p = PLACES[place], server = p.own ? ownAddress(address) : p.server;
  let found, client;
  if (p.app) {
    const app = needApp(ctx.env);
    found = { login: p.login, token: p.token, revoke: '', resource: p.server, scope: p.scope }; client = { id: app.id, secret: app.secret };
  } else {
    found = await loginOfServer(ctx, place, server, p.issuer);
    if (found.open) { keep(ctx, { workspaceId, userId, place, server, access: '', renew: null, expires: null, refreshExpires: null }); return { connected: true }; }
    client = await registerApp(ctx, place, found, redirectUri);
  }
  const now = nowOf(ctx), pkce = generatePkcePair(), state = `omni_mcp_${crypto.randomBytes(32).toString('base64url')}`;
  ctx.db.prepare('DELETE FROM mcp_states WHERE expires_at < ?').run(now - DAY);
  ctx.db.prepare('INSERT INTO mcp_states (state_hash, workspace_id, user_id, place, redirect_uri, return_url, secret_enc, expires_at) VALUES (?,?,?,?,?,?,?,?)')
    .run(hashState(state), workspaceId, userId, place, redirectUri, returnUrl, encryptToken(JSON.stringify({ verifier: pkce.codeVerifier, server, client, token: found.token, revoke: found.revoke, resource: found.resource }), ctx.key), now + STATE_TTL);
  const u = new URL(found.login);
  for (const [k, v] of Object.entries({ client_id: client.id, redirect_uri: redirectUri, response_type: 'code', state, ...(found.scope ? { scope: found.scope } : {}), code_challenge: pkce.codeChallenge, code_challenge_method: 'S256', resource: found.resource })) u.searchParams.set(k, v);
  return { url: u.href };
}
const stateRow = (ctx, place, state) => { const r = typeof state === 'string' && /^omni_mcp_[A-Za-z0-9_-]{40,60}$/.test(state) ? ctx.db.prepare('SELECT * FROM mcp_states WHERE state_hash = ?').get(hashState(state)) : null; return r && r.place === place ? r : null; };
function returnAddress(ctx, place, state) { const r = stateRow(ctx, place, state); return r && !r.used_at && r.expires_at > nowOf(ctx) ? r.return_url : ''; }
async function finishLogin(ctx, { place, state, code, userId }) {
  const { db } = ctx, now = nowOf(ctx), row = stateRow(ctx, place, state), again = (why) => new AdsError('login', `${why} Press Connect again.`);
  if (!row || row.user_id !== userId) throw again('This login does not belong to you or was not started here.');
  if (row.expires_at <= now) throw again('This login took too long.');
  if (typeof code !== 'string' || !code || code.length > 4000) throw again(`${nameOf(place)} did not finish the login.`);
  if (!db.prepare('UPDATE mcp_states SET used_at = ? WHERE state_hash = ? AND used_at IS NULL').run(now, row.state_hash).changes) throw again('This login was already used.');
  if (!['admin', 'owner'].includes(memberRole(db, row.workspace_id, userId))) throw new AdsError('login', 'Only an admin of this team can connect it.');
  const s = JSON.parse(decryptToken(row.secret_enc, ctx.key)), [fields, basic] = asClient(s.client);
  let t = await askToken(ctx, place, s.token, { ...fields, grant_type: 'authorization_code', code, redirect_uri: row.redirect_uri, code_verifier: s.verifier, resource: s.resource }, basic);
  // With the secret Meta gives a login of about 60 days instead of a few hours.
  if (place === 'meta' && s.client.secret && t.expires && t.expires - now < 7 * DAY) t = await askToken(ctx, place, s.token, { ...fields, grant_type: 'fb_exchange_token', fb_exchange_token: t.access }).catch(() => t);
  db.prepare('DELETE FROM mcp_states WHERE state_hash = ?').run(row.state_hash);
  keep(ctx, { workspaceId: row.workspace_id, userId, place, server: s.server, access: t.access, renew: t.refresh ? { refresh: t.refresh, client: s.client, token: s.token, revoke: s.revoke, resource: s.resource } : null, expires: t.expires, refreshExpires: t.refreshExpires });
  return { ok: true, workspace_id: row.workspace_id };
}
function keep(ctx, { workspaceId, userId, place, server, access, renew, expires, refreshExpires }) {
  ctx.db.prepare(`INSERT INTO mcp_logins (workspace_id, user_id, place, server, status, access_token_enc, refresh_token_enc, access_expires_at, refresh_expires_at, created_at) VALUES (?,?,?,?,'active',?,?,?,?,?)
    ON CONFLICT (workspace_id, place) DO UPDATE SET user_id = excluded.user_id, server = excluded.server, status = 'active', access_token_enc = excluded.access_token_enc, refresh_token_enc = excluded.refresh_token_enc,
    access_expires_at = excluded.access_expires_at, refresh_expires_at = excluded.refresh_expires_at, created_at = excluded.created_at`)
    .run(workspaceId, userId, place, server, access ? encryptToken(access, ctx.key) : null, renew ? encryptToken(JSON.stringify(renew), ctx.key) : null, expires, refreshExpires, nowOf(ctx));
  forget(ctx, workspaceId, place);
  audit(ctx.db, workspaceId, userId, 'ads.connected', `${PLACES[place].name} MCP`);
}
const loginOf = (ctx, ws, place) => ctx.db.prepare('SELECT * FROM mcp_logins WHERE workspace_id = ? AND place = ?').get(ws, place);
const past = (ctx, t) => Boolean(t && t <= nowOf(ctx));
const isOver = (ctx, l) => l.status !== 'active' || (past(ctx, l.access_expires_at) && (!l.refresh_token_enc || past(ctx, l.refresh_expires_at)));
function statusOf(ctx, ws) {
  return Object.entries(PLACES).map(([id, p]) => {
    const l = loginOf(ctx, ws, id), who = l && ctx.db.prepare('SELECT name FROM users WHERE id = ?').get(l.user_id), end = l && (l.refresh_token_enc ? l.refresh_expires_at : l.access_expires_at);
    return { id, name: p.name, own: Boolean(p.own), ready: !p.app || Boolean(appOf(ctx.env)), state: !l ? 'none' : isOver(ctx, l) ? 'expired' : 'active', by: who?.name || '', server: p.own && l ? l.server : '', expires_at: end ? new Date(end).toISOString() : null, groups: groupsOf(id) };
  });
}
function endLogin(ctx, l) {
  ctx.db.prepare("UPDATE mcp_logins SET status = 'expired', access_token_enc = NULL, refresh_token_enc = NULL WHERE id = ? AND access_token_enc IS ?").run(l.id, l.access_token_enc);
  forget(ctx, l.workspace_id, l.place);
  return new AdsError('expired', say.expired(l.place));
}
async function removeLogin(ctx, ws, place, userId) {
  const l = loginOf(ctx, ws, place);
  if (!l) return;
  ctx.db.prepare('DELETE FROM mcp_logins WHERE id = ?').run(l.id);
  forget(ctx, ws, place);
  audit(ctx.db, ws, userId, 'ads.removed', `${PLACES[place].name} MCP`);
  // The platform is told too, where it can be told. If it does not hear it, the login still ends there by itself.
  const r = l.refresh_token_enc ? JSON.parse(decryptToken(l.refresh_token_enc, ctx.key) || 'null') : null;
  if (r?.revoke) { const [fields, basic] = asClient(r.client); await send(ctx, r.revoke, { timeout: 8000, headers: { 'Content-Type': 'application/x-www-form-urlencoded', ...(basic ? { Authorization: `Basic ${Buffer.from(basic.map(encodeURIComponent).join(':')).toString('base64')}` } : {}) }, body: new URLSearchParams({ ...fields, token: r.refresh }).toString() }).catch(() => {}); }
}
/* A new access token before the old one ends. Two questions at once share it, because a refresh token may work only once. */
const renewing = new Map();
function renewed(ctx, l) {
  const key = `${l.id}:${l.refresh_token_enc}`;
  if (!renewing.has(key)) renewing.set(key, (async () => {
    const r = JSON.parse(decryptToken(l.refresh_token_enc, ctx.key) || 'null');
    if (!r) throw endLogin(ctx, l);
    const [fields, basic] = asClient(r.client);
    let t;
    try { t = await askToken(ctx, l.place, r.token, { ...fields, grant_type: 'refresh_token', refresh_token: r.refresh, ...(l.place === 'tiktok' ? {} : { resource: r.resource }) }, basic); }
    catch (e) { if (e.refused) throw endLogin(ctx, l); throw e; }
    ctx.db.prepare('UPDATE mcp_logins SET access_token_enc = ?, refresh_token_enc = ?, access_expires_at = ?, refresh_expires_at = COALESCE(?, refresh_expires_at) WHERE id = ? AND refresh_token_enc = ?')
      .run(encryptToken(t.access, ctx.key), encryptToken(JSON.stringify({ ...r, refresh: t.refresh || r.refresh }), ctx.key), t.expires, t.refreshExpires, l.id, l.refresh_token_enc);
  })().finally(() => renewing.delete(key)));
  return renewing.get(key);
}

/* ---------- Talking MCP ---------- */
const kept = new WeakMap(); // per database: what was asked a moment ago for each team and platform
const keptOf = (ctx, ws, place) => { const k = `${ws}:${place}`; if (!kept.has(ctx.db)) kept.set(ctx.db, new Map()); const m = kept.get(ctx.db); if (!m.has(k)) m.set(k, { session: undefined, tools: null, at: 0, running: new Set() }); return m.get(k); };
function forget(ctx, ws, place) { kept.get(ctx.db)?.delete(`${ws}:${place}`); }

// An answer is one JSON object, or a stream of events with the answer in one of them.
function answerIn(text, type, id) {
  const mine = (x) => (Array.isArray(x) ? x : [x]).find((m) => m && m.id === id && ('result' in m || 'error' in m));
  if (!/event-stream/i.test(type || '')) return text.trim() ? mine(JSON.parse(text)) : null;
  for (const block of text.split(/\r?\n\r?\n/)) {
    const data = block.split(/\r?\n/).filter((l) => l.startsWith('data:')).map((l) => l.slice(5).replace(/^ /, '')).join('\n');
    if (!data) continue;
    let m; try { m = mine(JSON.parse(data)); } catch { continue; }
    if (m) return m;
  }
  return null;
}
let nextId = 0;
async function rpc(ctx, login, token, session, method, params, { notify = false, write = false } = {}) {
  const id = ++nextId, { place } = login, lost = () => new AdsError('provider', (write ? say.unsure : say.down)(place));
  let res, msg = null;
  try {
    res = await send(ctx, login.server, {
      timeout: method === 'tools/call' ? 90000 : 20000,
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), Accept: 'application/json, text/event-stream', 'Content-Type': 'application/json', ...(method === 'initialize' ? {} : { 'MCP-Protocol-Version': PROTOCOL }), ...(session ? { 'Mcp-Session-Id': session } : {}) },
      body: JSON.stringify({ jsonrpc: '2.0', ...(notify ? {} : { id }), method, ...(params ? { params } : {}) }),
    });
    if (!notify && res.status < 500) try { msg = answerIn(res.text, res.headers.get('content-type'), id); } catch { msg = null; }
  } catch { throw lost(); }
  if (res.status === 401) throw Object.assign(new AdsError('expired', say.expired(place)), { refusedToken: true });
  if (res.status === 404 && session) throw Object.assign(new AdsError('provider', say.down(place)), { newSession: true });
  if (res.status === 403) throw new AdsError('needs_review', say.review(place));
  if (res.status === 429) throw new AdsError('rate_limited', say.busy(place));
  if (notify) return { headers: res.headers };
  if (res.status >= 500 || !msg) throw lost();
  if (msg.error) {
    const why = plainText(msg.error.message, 300, [token]);
    throw Object.assign(new AdsError('provider', why ? `${nameOf(place)} says: ${why}` : say.down(place)), { rpcCode: Number(msg.error.code) });
  }
  return { result: msg.result || {}, headers: res.headers };
}
async function withLogin(ctx, ws, place, work) {
  const fresh = async (force) => {
    let l = loginOf(ctx, ws, place);
    if (!l) throw new AdsError('missing', `${PLACES[place].name} is not connected yet.`);
    if (isOver(ctx, l)) throw new AdsError('expired', say.expired(place));
    if (l.refresh_token_enc && (force || (l.access_expires_at && l.access_expires_at - nowOf(ctx) < 2 * MINUTE))) {
      try { await renewed(ctx, l); } catch (e) { if (force || e.code === 'expired' || past(ctx, l.access_expires_at)) throw e; } // the old one still works for a moment
      l = loginOf(ctx, ws, place);
      if (!l || isOver(ctx, l)) throw new AdsError('expired', say.expired(place));
    }
    const token = l.access_token_enc ? decryptToken(l.access_token_enc, ctx.key) : '';
    if (l.access_token_enc && !token) throw endLogin(ctx, l);
    return { l, token };
  };
  const go = async ({ l, token }) => {
    const mem = keptOf(ctx, ws, place);
    if (mem.session === undefined) {
      try {
        const hello = await rpc(ctx, l, token, null, 'initialize', { protocolVersion: PROTOCOL, capabilities: {}, clientInfo: CLIENT });
        const got = hello.headers.get('mcp-session-id');
        mem.session = got && /^[\x21-\x7e]{1,500}$/.test(got) ? got : null;
        await rpc(ctx, l, token, mem.session, 'notifications/initialized', null, { notify: true });
      } catch (e) { if (e.rpcCode !== -32601) throw e; mem.session = null; } // some servers also answer without a greeting
    }
    return work((method, params, more) => rpc(ctx, l, token, mem.session, method, params, more), token);
  };
  // A refused token or a forgotten session means that nothing was done, so asking once more is safe.
  const now = await fresh();
  try { return await go(now); } catch (e) {
    if (e.refusedToken) { if (!now.l.refresh_token_enc) throw endLogin(ctx, now.l); forget(ctx, ws, place); return go(await fresh(true)); }
    if (!e.newSession) throw e;
    keptOf(ctx, ws, place).session = undefined; return go(now);
  }
}
async function listTools(ctx, ws, place, anew = false) {
  const mem = keptOf(ctx, ws, place), login = loginOf(ctx, ws, place);
  if (!anew && mem.tools && nowOf(ctx) - mem.at < LIST_TTL && login && !isOver(ctx, login)) return mem.tools;
  const tools = await withLogin(ctx, ws, place, async (ask) => {
    const all = new Map(), seen = new Set();
    for (let cursor, i = 0; i < MAX_PAGES; i++) {
      const { result } = await ask('tools/list', cursor ? { cursor } : {});
      for (const t of Array.isArray(result.tools) ? result.tools : []) if (t && /^[A-Za-z0-9_.-]{1,128}$/.test(t.name || '')) all.set(t.name, t);
      cursor = typeof result.nextCursor === 'string' ? result.nextCursor : '';
      if (!cursor || seen.has(cursor)) break;
      seen.add(cursor);
    }
    return [...all.values()];
  });
  Object.assign(keptOf(ctx, ws, place), { tools, at: nowOf(ctx) });
  return tools;
}
async function showTools(ctx, ws, place, anew) {
  const live = await listTools(ctx, ws, place, anew), { GROUPS, TOOLS } = knownOf(place), have = new Set(live.map((t) => t.name)), order = [...TOOLS.keys()];
  const at = (n) => (order.indexOf(n) + 1 || 1e6), rows = live.map((t) => ({ ...describe(place, t), t })), short = (t) => ({ label: t.label, group: t.group });
  const more = { id: 'more', name: GROUPS.length ? 'More' : 'Tools', about: GROUPS.length ? `New at ${PLACES[place].name}.` : 'What this server can do.' };
  return {
    groups: [...GROUPS, more].filter((g) => rows.some((t) => t.group === g.id && t.care !== 'm')),
    tools: rows.filter((r) => r.care !== 'm').map(({ t, ...r }) => ({ ...r, about: plainText(t.description, 1500), input: t.inputSchema && typeof t.inputSchema === 'object' ? t.inputSchema : { type: 'object' } })).sort((a, b) => at(a.name) - at(b.name)),
    missing: [...TOOLS.values()].filter((t) => !have.has(t.name) && t.care !== 'm').map(short), // the platform has these, but not for this login
    outside: rows.filter((r) => r.care === 'm').map(short), // these move money and are only done at the platform
  };
}

const NEED = { r: 'viewer', w: 'editor', l: 'admin', a: 'admin', d: 'admin' }, RANK = { viewer: 0, editor: 1, admin: 2, owner: 3 };
async function callTool(ctx, { workspaceId, place, userId, role, name, args, confirm }) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) throw new AdsError('invalid', 'The fields could not be read.');
  const text = JSON.stringify(args);
  if (text.length > MAX_ARGS) throw new AdsError('invalid', 'This is too much at once. Send less.');
  const tool = (await listTools(ctx, workspaceId, place)).find((t) => t.name === name);
  if (!tool) throw new AdsError('missing', `${nameOf(place)} does not offer this for your login.`);
  const care = careOf(place, tool, args), { label } = describe(place, tool);
  if (care === 'm') throw new AdsError('blocked', `This moves money. Do it at ${nameOf(place)}.`);
  if ((RANK[role] ?? -1) < RANK[NEED[care]]) throw new AdsError('role', care === 'w' ? 'Your role can only look. Ask an admin of your team.' : 'Only an admin of your team can do this.');
  if (place === 'meta' && name === 'ads_update_custom_audience_users' && /[^\s"@]+@[^\s"@]+\.[a-z]{2,}/i.test(text)) throw new AdsError('invalid', 'Meta takes only hashed emails and phone numbers here (SHA-256). Nothing was sent.');
  if (care !== 'r' && confirm !== true) throw new AdsError('confirm', { w: `This changes something at ${place === 'other' ? 'the MCP server' : nameOf(place)}.`, l: 'This can spend money.', a: 'This changes rights or terms.', d: 'This cannot be undone.' }[care], { care });
  const mem = keptOf(ctx, workspaceId, place), key = crypto.createHash('sha256').update(name + '\n' + text).digest('hex');
  if (care !== 'r' && mem.running.has(key)) throw new AdsError('busy', 'This is already being done.');
  if (care !== 'r') mem.running.add(key);
  try {
    // Noted before it is sent: also a change whose answer got lost is in the history of the team.
    if (care !== 'r') audit(ctx.db, workspaceId, userId, 'ads.mcp', `${PLACES[place].name}: ${label}`, name);
    return await withLogin(ctx, workspaceId, place, async (ask, token) => {
      const { result } = await ask('tools/call', { name, arguments: args }, { write: care !== 'r' });
      return { care, ...cleanResult(result, token) };
    });
  } finally { mem.running.delete(key); }
}
function cleanResult(result, token) {
  const parts = Array.isArray(result.content) ? result.content : [], hide = (s) => (token ? String(s).split(token).join('[hidden]') : String(s));
  const texts = parts.filter((p) => p?.type === 'text' && typeof p.text === 'string').map((p) => hide(p.text));
  let data = result.structuredContent && typeof result.structuredContent === 'object' ? JSON.parse(hide(JSON.stringify(result.structuredContent))) : null;
  const notes = [];
  for (const t of texts) { let j = null; if (/^\s*[[{]/.test(t)) try { j = JSON.parse(t); } catch { /* plain words */ } if (j && typeof j === 'object') data = data || j; else if (t.trim()) notes.push(plainText(t, 60000)); }
  return {
    ok: result.isError !== true, notes, data,
    images: parts.filter((p) => p?.type === 'image' && /^image\/(?:png|jpeg|webp|gif)$/.test(p.mimeType || '') && /^[A-Za-z0-9+/=\s]+$/.test(p.data || '')).slice(0, 20).map((p) => `data:${p.mimeType};base64,${p.data.replace(/\s/g, '')}`),
    links: parts.filter((p) => p?.type === 'resource_link' && /^https:\/\//.test(p.uri || '')).slice(0, 50).map((p) => ({ name: plainText(p.title || p.name || p.uri, 120), url: p.uri })),
  };
}

module.exports = { ensureMcpTables, startLogin, returnAddress, finishLogin, statusOf, removeLogin, showTools, callTool };
