'use strict';
/* Stands in for the MCP servers of Meta, TikTok and a company of its own. Answers as their public documents describe. */
const crypto = require('node:crypto');
const s256 = (v) => crypto.createHash('sha256').update(v).digest('base64url');
const json = (body, status = 200, headers = {}) => new Response(body === null ? null : JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });
const str = (d, more = {}) => ({ type: 'string', description: d, ...more });
const obj = (properties, required = []) => ({ type: 'object', properties, required });
const read = { readOnlyHint: true };

const META = [
  { name: 'ads_get_ad_accounts', description: 'Lists ad accounts.', annotations: read, inputSchema: obj({}) },
  { name: 'ads_get_ad_entities', description: 'Campaigns with their numbers.', annotations: read, inputSchema: obj({ ad_account_id: str('The ad account'), level: str('What to list', { enum: ['campaign', 'adset', 'ad'], default: 'campaign' }), date_preset: str('Days', { enum: ['last_7d', 'last_30d'] }), limit: { type: 'integer', description: 'How many' } }, ['ad_account_id']) },
  { name: 'ads_create_campaign', description: 'Makes a paused campaign.', annotations: { readOnlyHint: false }, inputSchema: obj({ ad_account_id: str('The ad account'), name: str('Name'), objective: str('Goal', { enum: ['OUTCOME_TRAFFIC', 'OUTCOME_LEADS'] }), special_ad_categories: { type: 'array', items: { type: 'string', enum: ['HOUSING', 'CREDIT'] } }, promoted_object: { type: 'object', description: 'What is promoted' }, daily_budget: { type: 'integer', description: 'In cents' } }, ['ad_account_id', 'name', 'objective']) },
  { name: 'ads_update_entity', description: 'Changes something.', annotations: { readOnlyHint: false }, inputSchema: obj({ entity_id: str('Id'), name: str('Name'), daily_budget: { type: 'integer' } }, ['entity_id']) },
  { name: 'ads_activate_entity', description: 'Switches it on.', annotations: { readOnlyHint: false }, inputSchema: obj({ entity_id: str('Id') }, ['entity_id']) },
  { name: 'ads_delete_custom_audience', description: 'Deletes.', annotations: { destructiveHint: true }, inputSchema: obj({ audience_id: str('Id') }, ['audience_id']) },
  { name: 'ads_update_custom_audience_users', description: 'People.', annotations: { readOnlyHint: false }, inputSchema: obj({ audience_id: str('Id'), data: { type: 'array', items: { type: 'string' } } }) },
  { name: 'ads_get_ad_preview', description: 'Preview.', annotations: read, inputSchema: obj({ ad_id: str('Id') }) },
  { name: 'ads_brand_new_thing', description: 'New at Meta.', inputSchema: obj({}) },
];
const TIKTOK = [
  { name: 'auth_advertiser_get', description: 'Ad accounts.', annotations: read, inputSchema: obj({}) },
  { name: 'campaign_get', description: 'Campaigns.', annotations: read, inputSchema: obj({ advertiser_id: str('Ad account'), page_size: { type: 'integer' } }, ['advertiser_id']) },
  { name: 'campaign_create', description: 'New campaign.', annotations: { readOnlyHint: false }, inputSchema: obj({ advertiser_id: str('Ad account'), campaign_name: str('Name'), operation_status: str('Runs at once unless it is DISABLE', { enum: ['ENABLE', 'DISABLE'] }) }, ['advertiser_id', 'campaign_name']) },
  { name: 'bc_transfer', description: 'Moves money.', inputSchema: obj({ amount: { type: 'number' } }) },
  { name: 'comment_list_get', description: 'Comments.', annotations: read, inputSchema: obj({ advertiser_id: str('Ad account') }, ['advertiser_id']) },
];
const OWN = [
  { name: 'list_accessible_customers', description: 'Accounts.', annotations: read, inputSchema: obj({}) },
  { name: 'mutate_labels', description: 'Labels.', inputSchema: obj({ validate_only: { type: 'boolean' } }) },
  { name: 'make_payment', description: 'Pays.', inputSchema: obj({}) },
];

function fakeMcp({ now = Date.now } = {}) {
  const P = {
    meta: { server: 'https://mcp.facebook.com/ads', tools: META, token: 'https://graph.facebook.com/v27.0/oauth/access_token', sse: true, session: true, life: 5000 },
    tiktok: { server: 'https://business-api.tiktok.com/open_mcp/tt-ads-mcp-flat', tools: TIKTOK, issuer: 'https://business-api.tiktok.com/open_mcp/tt-ads-mcp-flat/oauth', token: 'https://business-api.tiktok.com/open_mcp/tt-ads-mcp-flat/oauth/token', login: 'https://business-api.tiktok.com/portal/mcp-tt4b-authorize', life: 86399, refresh: true },
    own: { server: 'https://mcp.company.example/mcp', tools: OWN, issuer: 'https://mcp.company.example', token: 'https://mcp.company.example/token', login: 'https://mcp.company.example/authorize', life: 3600, refresh: true, secret: true },
  };
  for (const p of Object.values(P)) Object.assign(p, { clients: new Map(), codes: new Map(), access: new Map(), refreshes: new Map(), sessions: new Set() });
  const fake = { P, calls: [], done: [], mode: {}, lookupImpl: async () => [{ address: '93.184.216.34', family: 4 }] };
  const give = (id, p) => {
    const a = `${id}-access-${crypto.randomBytes(9).toString('hex')}`; p.access.set(a, now() + p.life * 1000);
    if (!p.refresh) return { access_token: a, expires_in: p.life, token_type: 'bearer' };
    const r = `${id}-refresh-${crypto.randomBytes(9).toString('hex')}`; p.refreshes.set(r, true);
    return { access_token: a, refresh_token: r, expires_in: p.life, refresh_token_expires_in: 30 * 86400, token_type: 'bearer' };
  };
  /** The person says yes on the login page. Gives the address the browser is sent back to. */
  fake.approve = (address) => {
    const u = new URL(address), q = u.searchParams, id = u.hostname === 'www.facebook.com' ? 'meta' : u.hostname.includes('tiktok') ? 'tiktok' : 'own', p = P[id], client = id === 'meta' ? { redirect_uris: [q.get('redirect_uri')] } : p.clients.get(q.get('client_id'));
    if (!client || !client.redirect_uris.includes(q.get('redirect_uri')) || q.get('code_challenge_method') !== 'S256' || q.get('resource') !== p.server) throw new Error('login page refused: ' + address);
    const code = crypto.randomBytes(9).toString('hex'), back = new URL(q.get('redirect_uri'));
    p.codes.set(code, { challenge: q.get('code_challenge'), client: q.get('client_id'), back: back.href });
    back.searchParams.set('code', code); back.searchParams.set('state', q.get('state'));
    return back.href;
  };
  const answerTool = (id, name, args) => {
    const data = (d) => ({ content: [{ type: 'text', text: JSON.stringify(d) }] });
    if (name === 'ads_get_ad_accounts') return data({ data: [{ id: 'act_101', name: 'Bakery Lahore', currency: 'PKR', account_status: 1 }, { id: 'act_102', name: 'Bakery Karachi', currency: 'PKR', account_status: 1 }] });
    if (name === 'ads_get_ad_entities') return data({ data: [{ id: '2301', name: 'Eid offer', status: 'PAUSED', objective: 'OUTCOME_LEADS', insights: { spend: '1520.50', impressions: '48211', clicks: '903' } }, { id: '2302', name: 'Cake week', status: 'ACTIVE', objective: 'OUTCOME_TRAFFIC', insights: { spend: '310.00', impressions: '9120', clicks: '122' } }] });
    if (name === 'ads_get_ad_preview') return { content: [{ type: 'image', mimeType: 'image/png', data: 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' }, { type: 'resource_link', uri: 'https://www.facebook.com/ads/preview/1', name: 'Open the preview' }, { type: 'resource_link', uri: 'javascript:alert(1)', name: 'bad' }] };
    if (name === 'auth_advertiser_get') return data({ code: 0, message: 'OK', data: { list: [{ advertiser_id: '7001', advertiser_name: 'Bakery TikTok' }] } });
    if (name === 'campaign_get') return data({ code: 0, data: { list: [{ campaign_id: '9001', campaign_name: 'Launch', operation_status: 'DISABLE', budget: 50 }] } });
    if (args.name === 'echo my token') return { content: [{ type: 'text', text: 'You sent ' + fake.lastToken }] };
    if (args.name === 'refuse') return { isError: true, content: [{ type: 'text', text: 'The objective does not fit.' }] };
    return data({ id: '777', success: true });
  };
  fake.fetchImpl = async (address, init = {}) => {
    const url = String(address), method = init.method || 'GET', headers = new Headers(init.headers), body = init.body || '';
    fake.calls.push({ url, method, headers, body });
    for (const [id, p] of Object.entries(P)) {
      const o = new URL(p.server);
      if (url === p.server) {
        if (fake.mode[id] === 'down') return json({}, 503);
        const m = JSON.parse(body), token = (headers.get('authorization') || '').replace('Bearer ', '');
        if (!(p.access.get(token) > now())) return json(null, 401, { 'www-authenticate': `Bearer resource_metadata="${o.origin}/.well-known/oauth-protected-resource${o.pathname}"` });
        fake.lastToken = token;
        const reply = (result, more = {}) => {
          const x = { jsonrpc: '2.0', id: m.id, ...(result.error ? result : { result }) };
          return p.sse ? new Response(`event: message\ndata: {"jsonrpc":"2.0","method":"notifications/progress"}\n\nevent: message\ndata: ${JSON.stringify(x)}\n\n`, { status: 200, headers: { 'content-type': 'text/event-stream', ...more } }) : json(x, 200, more);
        };
        if (m.method === 'initialize') { const sid = crypto.randomUUID(); p.sessions.add(sid); return reply({ protocolVersion: '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: id, version: '1' } }, p.session ? { 'mcp-session-id': sid } : {}); }
        if (p.session && !p.sessions.has(headers.get('mcp-session-id'))) return json({ error: 'session' }, 404);
        if (!('id' in m)) return new Response(null, { status: 202 });
        if (m.method === 'tools/list') { const at = Number(m.params.cursor || 0); return reply({ tools: p.tools.slice(at, at + 3), ...(at + 3 < p.tools.length ? { nextCursor: String(at + 3) } : {}) }); }
        if (m.method === 'tools/call') {
          if (!p.tools.some((t) => t.name === m.params.name)) return reply({ error: { code: -32602, message: 'Unknown tool' } });
          fake.done.push({ id, name: m.params.name, args: m.params.arguments });
          if (fake.mode[id] === 'lost') throw new Error('socket hang up');
          return reply(answerTool(id, m.params.name, m.params.arguments));
        }
        return reply({ error: { code: -32601, message: 'No such method' } });
      }
      if (url === p.token) {
        const f = new URLSearchParams(body), c = f.get('client_id') || Buffer.from((headers.get('authorization') || '').replace('Basic ', ''), 'base64').toString().split(':')[0], no = json({ error: 'invalid_grant' }, 400);
        if (p.secret && f.get('client_secret') !== 'own-secret-value') return no;
        if (f.get('grant_type') === 'authorization_code') {
          const k = p.codes.get(f.get('code')); p.codes.delete(f.get('code'));
          return k && k.client === c && k.back === f.get('redirect_uri') && k.challenge === s256(f.get('code_verifier') || '') ? json(give(id, p)) : no;
        }
        if (f.get('grant_type') === 'fb_exchange_token') return p.access.has(f.get('fb_exchange_token')) && f.get('client_secret') === 'meta-secret-value' ? json({ access_token: give(id, { ...p, life: 5184000 }).access_token, expires_in: 5184000 }) : no;
        if (f.get('grant_type') === 'refresh_token') { const r = f.get('refresh_token'); if (!p.refreshes.has(r)) return no; p.refreshes.delete(r); return json(give(id, p)); }
        return no;
      }
      if (!p.issuer) continue;
      const iss = new URL(p.issuer), ip = iss.pathname.replace(/\/$/, '');
      if (url === `${o.origin}/.well-known/oauth-protected-resource${o.pathname}`) return json({ resource: fake.mode.wrongResource || p.server, authorization_servers: [p.issuer], scopes_supported: ['mcp:all'] });
      if (url === `${iss.origin}${ip}/.well-known/openid-configuration`) return json({ issuer: p.issuer, authorization_endpoint: p.login, token_endpoint: p.token, registration_endpoint: p.token.replace(/token$/, 'register'), revocation_endpoint: p.token.replace(/token$/, 'revoke'), code_challenge_methods_supported: ['S256'], token_endpoint_auth_methods_supported: [p.secret ? 'client_secret_post' : 'none'], scopes_supported: ['mcp:tt4b'] });
      if (url === p.token.replace(/token$/, 'register')) { const r = JSON.parse(body), cid = `client-${p.clients.size + 1}`; p.clients.set(cid, r); return json({ ...r, client_id: cid, ...(p.secret ? { client_secret: 'own-secret-value' } : {}) }, 201); }
      if (url === p.token.replace(/token$/, 'revoke')) { p.refreshes.delete(new URLSearchParams(body).get('token')); return json({}); }
    }
    return json({ error: 'nothing here' }, 404);
  };
  return fake;
}
module.exports = { fakeMcp };
