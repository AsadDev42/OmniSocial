'use strict';
/* The addresses under /api/ads. Everything belongs to the team of the signed-in person. */
const { KEYS, ensureAdTables, platformsOf, startLogin, returnAddress, finishLogin, listAccounts, accountRow, selectAccount, removeAccount, removeLogin,
  syncAccount, listCampaigns, createCampaign, pauseCampaign } = require('./ad-accounts');
const { AdsError, NAMES } = require('./ad-platforms');
const mcp = require('./ads-mcp');
const { PLACES } = require('./mcp-places');

const STATUS = { not_configured: 503, expired: 409, needs_review: 409, needs_payment: 409, rate_limited: 429, provider: 502, invalid: 400, login: 400, busy: 409, blocked: 400, missing: 404, role: 403, confirm: 409 };
const LOCAL = ['localhost', '127.0.0.1', '[::1]'];

function registerAdAccounts(app, db, { requireAuth, resolveWorkspaceFor, rateLimit, limitKey, encryptionKey, env = process.env, fetchImpl, lookupImpl, now }) {
  ensureAdTables(db);
  mcp.ensureMcpTables(db);
  const ctx = { db, key: encryptionKey, env, fetchImpl, lookupImpl, now };
  const limit = (name, max, minutes) => rateLimit(`ads-${name}`, max, minutes * 60000, limitKey);
  const fail = (res, code, message, care) => res.status(STATUS[code] || 500).json({ error: message, code, message, ...(care ? { care } : {}) });
  const route = (work) => async (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    try { await work(req, res); } catch (e) {
      if (!(e instanceof AdsError)) return next(e);
      if (!res.headersSent) fail(res, e.code, e.message, e.care);
    }
  };
  const inTeam = (role, work) => route(async (req, res) => { const team = resolveWorkspaceFor(req, res, role); if (team) await work(req, res, team.ws.id, team.role); });
  const platformOf = (req) => { if (!Object.hasOwn(KEYS, req.params.platform)) throw new AdsError('missing', 'This ad platform is not known.'); return req.params.platform; };
  const isManager = (role) => role === 'admin' || role === 'owner';

  const origin = (req) => `${req.protocol}://${req.get('host')}`;
  const callback = (req, platform) => {
    const fixed = String(env.OMNI_OAUTH_REDIRECT_BASE || '').trim().replace(/\/+$/, '');
    return `${/^https?:\/\/[^\s?#]+$/i.test(fixed) ? fixed : origin(req)}/api/ads/callback/${platform}`;
  };
  // Only this app may be the place a person returns to.
  const returnUrl = (req, res, value) => {
    let url; try { url = new URL(String(value || '')); } catch { return ''; }
    const allowed = [origin(req), res.get('Access-Control-Allow-Origin') === req.get('origin') ? req.get('origin') : null];
    const safe = url.protocol === 'https:' || (url.protocol === 'http:' && LOCAL.includes(url.hostname));
    return safe && allowed.includes(url.origin) && !url.search && !url.username && /(?:\/|\/index\.html)$/.test(url.pathname) && url.hash === '#campaigns' ? url.origin + url.pathname : '';
  };

  app.get('/api/ads/platforms', requireAuth, inTeam('viewer', (req, res, ws, role) => {
    res.json({ platforms: platformsOf(env).map((p) => ({ ...p, redirect_uri: isManager(role) ? callback(req, p.id) : '' })), can_connect: isManager(role) });
  }));

  app.post('/api/ads/connect/:platform', requireAuth, limit('connect', 20, 15), inTeam('admin', (req, res, workspaceId) => {
    const platform = platformOf(req), back = returnUrl(req, res, req.body?.return_url);
    if (!back) throw new AdsError('login', 'The login has to start on the Ads page of this app.');
    res.json({ url: startLogin(ctx, { platform, workspaceId, userId: req.userId, redirectUri: callback(req, platform), returnUrl: back }) });
  }));

  /* The platform sends the browser here. This address knows no person, so it only hands the answer back to the app.
     The app closes the login with the session of the person who started it: a login link sent to someone else ends nowhere. */
  app.get('/api/ads/callback/:platform', limit('callback', 60, 15), route((req, res) => {
    const platform = platformOf(req), q = req.query, text = (v) => (typeof v === 'string' ? v : ''), state = text(q.state), back = returnAddress(ctx, platform, state);
    res.set('Referrer-Policy', 'no-referrer');
    if (!back) {
      res.set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
      return res.status(400).type('html').send(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Login not finished</title><h1>The login with ${NAMES[platform]} is not finished</h1><p>It took too long or was already used. Close this page, go back to OmniSocial and press Connect again.</p></html>`);
    }
    const code = text(q.code) || text(q.auth_code), said = new URLSearchParams({ ads_login: platform, state, ...(code && !q.error ? { code } : { error: '1' }) });
    return res.redirect(302, `${back}#campaigns?${said}`);
  }));
  app.post('/api/ads/callback/:platform', requireAuth, limit('finish', 30, 15), route(async (req, res) => {
    res.json(await finishLogin(ctx, { platform: platformOf(req), state: req.body?.state, code: req.body?.code, userId: req.userId }));
  }));

  /* ---------- MCP servers of the platforms ---------- */
  // Each platform has its own return address, so an answer meant for one can never be used for another.
  const mcpBack = (req, place) => callback(req, 'x').replace(/callback\/x$/, `mcp/callback/${place}`);
  const placeOf = (req) => { if (!Object.hasOwn(PLACES, req.params.place)) throw new AdsError('missing', 'This platform is not known.'); return req.params.place; };
  app.get('/api/ads/mcp', requireAuth, inTeam('viewer', (req, res, ws, role) => {
    res.json({ places: mcp.statusOf(ctx, ws).map((p) => ({ ...p, redirect_uri: isManager(role) ? mcpBack(req, p.id) : '', server: isManager(role) ? p.server : '' })), role, can_connect: isManager(role) });
  }));
  app.post('/api/ads/mcp/:place/connect', requireAuth, limit('mcp-connect', 20, 15), inTeam('admin', async (req, res, workspaceId) => {
    const place = placeOf(req), back = returnUrl(req, res, req.body?.return_url);
    if (!back) throw new AdsError('login', 'The login has to start on the Ads page of this app.');
    res.json(await mcp.startLogin(ctx, { place, address: req.body?.address, workspaceId, userId: req.userId, redirectUri: mcpBack(req, place), returnUrl: back }));
  }));
  // As with the other logins: this address knows no person and only hands the answer back to the app.
  app.get('/api/ads/mcp/callback/:place', limit('callback', 60, 15), route((req, res) => {
    const text = (v) => (typeof v === 'string' ? v : ''), place = placeOf(req), state = text(req.query.state), code = text(req.query.code), back = mcp.returnAddress(ctx, place, state);
    res.set('Referrer-Policy', 'no-referrer');
    if (!back) {
      res.set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
      return res.status(400).type('html').send('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Login not finished</title><h1>The login is not finished</h1><p>Go back to OmniSocial and press Connect again.</p></html>');
    }
    return res.redirect(302, `${back}#campaigns?${new URLSearchParams({ mcp_login: place, state, ...(code && !req.query.error ? { code } : { error: '1' }) })}`);
  }));
  app.post('/api/ads/mcp/callback/:place', requireAuth, limit('finish', 30, 15), route(async (req, res) => {
    res.json(await mcp.finishLogin(ctx, { place: placeOf(req), state: req.body?.state, code: req.body?.code, userId: req.userId }));
  }));
  app.delete('/api/ads/mcp/:place', requireAuth, inTeam('admin', async (req, res, ws) => { await mcp.removeLogin(ctx, ws, placeOf(req), req.userId); res.json({ ok: true }); }));
  app.get('/api/ads/mcp/:place/tools', requireAuth, limit('mcp-tools', 60, 10), inTeam('viewer', async (req, res, ws) => { res.json(await mcp.showTools(ctx, ws, placeOf(req), req.query.anew === '1')); }));
  app.post('/api/ads/mcp/:place/call', requireAuth, limit('mcp-call', 120, 10), inTeam('viewer', async (req, res, ws, role) => {
    const b = req.body || {};
    res.json(await mcp.callTool(ctx, { workspaceId: ws, place: placeOf(req), userId: req.userId, role, name: b.tool, args: b.args, confirm: b.confirm }));
  }));

  app.get('/api/ads/accounts', requireAuth, inTeam('viewer', (req, res, ws, role) => { res.json(listAccounts(ctx, ws, isManager(role))); }));
  app.post('/api/ads/accounts/:id/select', requireAuth, limit('select', 60, 10), inTeam('admin', (req, res, ws) => {
    const { selected, page_id: page } = req.body || {};
    if (selected !== undefined && typeof selected !== 'boolean') throw new AdsError('invalid', 'Say whether the account is chosen.');
    res.json({ account: selectAccount(ctx, ws, req.params.id, { selected, page_id: page }) });
  }));
  app.delete('/api/ads/accounts/:id', requireAuth, inTeam('admin', (req, res, ws) => { removeAccount(ctx, ws, req.userId, req.params.id); res.json({ ok: true }); }));
  app.delete('/api/ads/logins/:id', requireAuth, inTeam('admin', (req, res, ws) => { removeLogin(ctx, ws, req.userId, req.params.id); res.json({ ok: true }); }));
  app.post('/api/ads/accounts/:id/sync', requireAuth, limit('sync', 20, 10), inTeam('editor', async (req, res, ws) => {
    res.json({ account: await syncAccount(ctx, accountRow(ctx, ws, req.params.id)) });
  }));

  app.get('/api/ads/campaigns', requireAuth, inTeam('viewer', (req, res, ws) => {
    const { account, from, to } = req.query;
    res.json(listCampaigns(ctx, ws, { account, from, to }));
  }));
  app.post('/api/ads/campaigns', requireAuth, limit('create', 30, 10), inTeam('editor', async (req, res, ws) => {
    const b = req.body || {};
    res.status(201).json(await createCampaign(ctx, { workspaceId: ws, userId: req.userId, accountId: b.account_id, localId: b.local_id, key: b.idempotency_key, campaign: b.campaign }));
  }));
  // The money rule: the only change to a campaign is switching it off.
  app.patch('/api/ads/campaigns/:id', requireAuth, limit('pause', 60, 10), inTeam('editor', async (req, res, ws) => {
    const b = req.body || {};
    if (b.status !== 'paused' || Object.keys(b).some((k) => !['status', 'workspace_id'].includes(k))) throw new AdsError('blocked', 'OmniSocial can only switch a campaign off. Switch it on or change its budget in the platform itself.');
    res.json(await pauseCampaign(ctx, { workspaceId: ws, userId: req.userId, id: req.params.id }));
  }));
}

module.exports = { registerAdAccounts };
