'use strict';

// Asks a platform which account(s) an approval belongs to. Without this every account of a platform
// was saved under one invented name, so a second account replaced the first one.

const TIMEOUT_MS = 12000;
const MAX_BYTES = 1024 * 1024;
const text = (v, max = 120) => (typeof v === 'string' || Number.isSafeInteger(v) ? String(v) : '')
  .replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '').trim().slice(0, max);
const at = (v) => { const s = text(v, 119).replace(/^@+/, ''); return s ? '@' + s : ''; };
/* LinkedIn retires each monthly version after about a year, so use a recent month instead of a fixed one. */
const linkedinVersion = () => { const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - 2); return d.toISOString().slice(0, 7).replace('-', ''); };

async function getJson(url, { fetchImpl, headers = {}, method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetchImpl(url, {
      method, redirect: 'error', signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Accept: 'application/json', 'User-Agent': 'OmniSocial/1.0', ...headers },
      ...(body !== undefined ? { body } : {}),
    });
  } catch { return null; }
  if (!res || !res.ok) return null;
  try {
    const raw = await res.text();
    if (raw.length > MAX_BYTES) return null;
    const data = JSON.parse(raw);
    return data && typeof data === 'object' ? data : null;
  } catch { return null; }
}
const bearer = (token) => ({ Authorization: `Bearer ${token}` });
const one = (id, handle, name) => (text(id, 200) && handle ? [{ id: text(id, 200), handle, name: text(name) || null }] : []);

const SINGLE = {
  threads: async (c) => { const d = await getJson('https://graph.threads.net/v1.0/me?fields=id,username,name', c); return one(d?.id, at(d?.username), d?.name); },
  linkedin: async (c) => { const d = await getJson('https://api.linkedin.com/v2/userinfo', c); return one(d?.sub, text(d?.name), d?.name); },
  x: async (c) => { const d = (await getJson('https://api.x.com/2/users/me', c))?.data; return one(d?.id, at(d?.username), d?.name); },
  pinterest: async (c) => { const d = await getJson('https://api.pinterest.com/v5/user_account', c); return one(d?.id || d?.username, at(d?.username), d?.business_name); },
  reddit: async (c) => { const d = await getJson('https://oauth.reddit.com/api/v1/me', c); return one(d?.id, d?.name ? 'u/' + text(d.name, 118) : '', d?.name); },
  tiktok: async (c) => { const d = (await getJson('https://open.tiktokapis.com/v2/user/info/?fields=open_id,display_name', c))?.data?.user; return one(d?.open_id, text(d?.display_name), d?.display_name); },
  'tiktok-business': async (c) => {
    if (!c.accountId) return [];
    const q = new URLSearchParams({ business_id: c.accountId, fields: '["username","display_name"]' });
    const d = (await getJson('https://business-api.tiktok.com/open_api/v1.3/business/get/?' + q, { ...c, headers: { 'Access-Token': c.accessToken } }))?.data;
    return one(c.accountId, at(d?.username) || text(d?.display_name), d?.display_name);
  },
  dribbble: async (c) => { const d = await getJson('https://api.dribbble.com/v2/user', c); return one(d?.id, at(d?.login), d?.name); },
  twitch: async (c) => { const d = (await getJson('https://api.twitch.tv/helix/users', { ...c, headers: { ...c.headers, 'Client-Id': c.clientId } }))?.data?.[0]; return one(d?.id, at(d?.login), d?.display_name); },
  kick: async (c) => { const d = (await getJson('https://api.kick.com/public/v1/users', c))?.data?.[0]; return one(d?.user_id, at(d?.name), d?.name); },
  whop: async (c) => { const d = await getJson('https://api.whop.com/api/v5/me', c); return one(d?.id, at(d?.username), d?.name); },
  vk: async (c) => {
    const d = (await getJson('https://id.vk.com/oauth2/user_info', { fetchImpl: c.fetchImpl, method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: c.clientId, access_token: c.accessToken }).toString() }))?.user;
    return one(d?.user_id, [text(d?.first_name, 58), text(d?.last_name, 58)].filter(Boolean).join(' '), '');
  },
};

const MULTI = {
  youtube: async (c) => {
    const d = await getJson('https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true&maxResults=50', c);
    return (Array.isArray(d?.items) ? d.items : []).flatMap((i) => one(i?.id, at(i?.snippet?.customUrl) || text(i?.snippet?.title), i?.snippet?.title));
  },
  'linkedin-page': async (c) => {
    const headers = { ...c.headers, 'LinkedIn-Version': linkedinVersion(), 'X-Restli-Protocol-Version': '2.0.0' };
    const acl = await getJson('https://api.linkedin.com/rest/organizationAcls?q=roleAssignee&role=ADMINISTRATOR&state=APPROVED&count=100', { ...c, headers });
    const ids = [...new Set((Array.isArray(acl?.elements) ? acl.elements : [])
      .map((e) => /^urn:li:organization:([1-9]\d{0,29})$/.exec(String(e?.organization || e?.organizationTarget || ''))?.[1]).filter(Boolean))].slice(0, 100);
    if (!ids.length) return [];
    const names = (await getJson(`https://api.linkedin.com/rest/organizations?ids=List(${ids.join(',')})`, { ...c, headers }))?.results || {};
    return ids.flatMap((id) => one(id, text(names[id]?.localizedName) || `LinkedIn Page ${id}`, names[id]?.localizedName));
  },
};

/* The adapters of these two already list the places an approval covers, as { ok, locations | blogs }. */
async function fromAdapter(adapter, ctx) {
  const run = adapter?.fetchLocations || adapter?.fetchBlogs;
  if (typeof run !== 'function') return [];
  let out = null;
  try { out = await run({ accessToken: ctx.accessToken, fetchImpl: ctx.fetchImpl }); } catch { return []; }
  const list = Array.isArray(out) ? out : out?.ok ? out.locations || out.blogs || [] : [];
  return list.flatMap((p) => one(p?.id, text(p?.title || p?.name), p?.title || p?.name));
}

/* Two places can share a name (two shops of one brand). The handle is the key of a row, so make it unique. */
function uniqueHandles(list) {
  const seen = new Map();
  for (const a of list) { const k = a.handle.toLowerCase(); seen.set(k, (seen.get(k) || 0) + 1); }
  return list.map((a) => (seen.get(a.handle.toLowerCase()) > 1
    ? { ...a, handle: `${a.handle.slice(0, 108)} (${a.id.slice(-6)})` } : a));
}

const canIdentify = (provider) => Object.hasOwn(SINGLE, provider) || Object.hasOwn(MULTI, provider) || provider === 'gbp' || provider === 'tumblr';

async function fetchOAuthAccounts(provider, { accessToken, clientId = '', accountId = '', adapter = null, fetchImpl = globalThis.fetch } = {}) {
  const ctx = { accessToken, clientId, accountId, fetchImpl, headers: bearer(accessToken) };
  const run = Object.hasOwn(SINGLE, provider) ? SINGLE[provider] : Object.hasOwn(MULTI, provider) ? MULTI[provider] : null;
  const list = run ? await run(ctx) : await fromAdapter(adapter, ctx);
  return uniqueHandles([...new Map(list.map((a) => [a.id, a])).values()].slice(0, 100));
}

module.exports = { fetchOAuthAccounts, canIdentify, linkedinVersion };
