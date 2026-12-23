'use strict';
/* What the server asks Meta, Google, TikTok and LinkedIn about ads, one block per platform.
   Money rule: send() is the only way out. It lets through the few writes listed in WRITES, and none of
   them can switch an ad on. A budget can only be set on something new that is switched off. */
const crypto = require('node:crypto');
const { isDeepStrictEqual } = require('node:util');
const { verifyPublicDnsHost } = require('./direct-publishers');

const TIMEOUT_MS = 20000;
const MAX_BYTES = 8 * 1024 * 1024;
const MAX_PAGES = 40;
const DAY_MS = 86400000;
const VERSION = { meta: 'v27.0', google: 'v26', tiktok: 'v1.3', tiktokNew: 'v2.0', linkedin: '202611' };
const NAMES = { meta: 'Meta', google: 'Google', tiktok: 'TikTok', linkedin: 'LinkedIn' };

/* ---------- Errors: always one plain sentence and a code the page knows ---------- */
class AdsError extends Error {
  constructor(code, message, more = {}) { super(message); this.name = 'AdsError'; this.code = code; Object.assign(this, more); }
}
const SAY = {
  expired: (p) => `The login for ${NAMES[p]} has expired. Connect it again.`,
  rate_limited: (p) => `${NAMES[p]} gets too many questions right now. Try again in an hour.`,
  down: (p) => `${NAMES[p]} did not answer. Nothing was changed here. Try again in a few minutes.`,
  meta: 'Meta did not allow this. The app still needs its review for ads, or this person may not manage this ad account or Page.',
  google: 'Google did not allow this. The Google Cloud project has test access only. Ask for Explorer access on the Google Ads API page of the project.',
  tiktok: 'TikTok did not allow this. The app is not approved for this yet, or this person may not manage the ad account.',
  linkedin: 'LinkedIn did not allow this. The app needs the Advertising API, and this ad account has to be added to it in the LinkedIn developer page.',
};
const review = (p) => new AdsError('needs_review', SAY[p]);
const quote = (text, secrets = []) => {
  let s = String(text || '').replace(/[\u0000-\u001f\u007f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim();
  for (const x of secrets) if (x) s = s.split(x).join('[hidden]');
  return s.length > 240 ? s.slice(0, 239).trimEnd() + '…' : s;
};
const refused = (p, text, secrets) => new AdsError('provider', quote(text, secrets) ? `${NAMES[p]} says: ${quote(text, secrets)}` : SAY.down(p));

/* ---------- The money rule ---------- */
const OFF = new Set(['PAUSED', 'DISABLE', 'DRAFT']);
const V = VERSION;
const each = (value, visit) => {
  if (Array.isArray(value)) value.forEach((v) => each(v, visit));
  else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) { visit(k, v); each(v, visit); }
};
const pathOf = (text) => new RegExp(`^${text}$`);
const isOffGoogle = (body) => Array.isArray(body.mutateOperations) && body.mutateOperations.every((op) => {
  const [[kind, act]] = Object.entries(op);
  const made = act && act.create;
  return made && Object.keys(act).length === 1 && Object.keys(op).length === 1
    && (!/^(?:campaign|adGroup|adGroupAd)Operation$/.test(kind) || made.status === 'PAUSED');
});
const WRITES = {
  meta: [
    { path: pathOf(`/${V.meta}/act_\\d+/(?:campaigns|adsets|ads)`), make: (b) => b.status === 'PAUSED' },
    { path: pathOf(`/${V.meta}/act_\\d+/(?:adimages|adcreatives)`), part: true },
    { path: pathOf(`/${V.meta}/\\d+`), off: (b) => isDeepStrictEqual(b, { status: 'PAUSED' }) },
  ],
  google: [
    { path: pathOf(`/${V.google}/customers/\\d+/googleAds:search`), part: true },
    { path: pathOf(`/${V.google}/customers/\\d+/googleAds:mutate`), make: isOffGoogle },
    { path: pathOf(`/${V.google}/customers/\\d+/campaigns:mutate`),
      off: (b) => b.operations?.length === 1 && isDeepStrictEqual(b.operations[0], { update: { resourceName: b.operations[0].update?.resourceName, status: 'PAUSED' }, updateMask: 'status' }) },
  ],
  tiktok: [
    { path: pathOf(`/open_api/${V.tiktok}/(?:smart_plus/)?campaign/create/`), make: (b) => b.operation_status === 'DISABLE' },
    { path: pathOf(`/open_api/${V.tiktok}/(?:smart_plus/)?campaign/status/update/`),
      off: (b) => Object.keys(b).every((k) => ['advertiser_id', 'campaign_ids', 'operation_status'].includes(k)) && b.operation_status === 'DISABLE' },
  ],
  linkedin: [
    { path: pathOf('/rest/adAccounts/\\d+/(?:adCampaignGroups|adCampaigns)'), make: (b) => b.status === 'DRAFT' },
    { path: pathOf('/rest/adAccounts/\\d+/adCampaigns/\\d+'), off: (b) => isDeepStrictEqual(b, { patch: { $set: { status: 'PAUSED' } } }) },
  ],
};
const LOGIN_PATHS = {
  meta: pathOf(`/${V.meta}/oauth/access_token`), google: pathOf('/token'),
  tiktok: pathOf(`/open_api/${V.tiktokNew}/oauth2/(?:access_token|refresh_token)/`), linkedin: pathOf('/oauth/v2/accessToken'),
};
const HOSTS = {
  meta: ['graph.facebook.com'], google: ['googleads.googleapis.com', 'oauth2.googleapis.com'],
  tiktok: ['business-api.tiktok.com'], linkedin: ['api.linkedin.com', 'www.linkedin.com'],
};
function guard(platform, method, url, body) {
  const stop = (why) => { throw new AdsError('blocked', `OmniSocial does not send this. ${why}`); };
  if (url.protocol !== 'https:' || url.port || url.username || !HOSTS[platform]?.includes(url.hostname)) stop('The address is not known.');
  if (method === 'GET') {
    // Meta also takes writes as a GET with ?method=post.
    if (url.searchParams.has('method') || url.searchParams.has('status')) stop('A question may not change anything.');
    return;
  }
  if (method !== 'POST') stop('Only new things and switching off are possible.');
  if (LOGIN_PATHS[platform].test(url.pathname)) return;
  const rule = WRITES[platform].find((r) => r.path.test(url.pathname));
  if (!rule || !body || typeof body !== 'object') stop('Only new things and switching off are possible.');
  each(body, (key, value) => {
    if (/status$/i.test(key) && !OFF.has(value)) stop('Ads are only switched on in the platform itself.');
    if (/auto_?adjust|scale_?budget|budget_?schedule|rebalance/i.test(key)) stop('A budget is never raised by itself.');
    if (/budget_?sharing/i.test(key) && value !== false) stop('A budget is never moved by itself.');
    if (/budget|spend_?cap/i.test(key) && !rule.make) stop('A budget is only set on a new campaign that is switched off.');
  });
  if (rule.make && !rule.make(body)) stop('A new campaign has to be switched off.');
  if (rule.off && !rule.off(body)) stop('Only switching off is possible here.');
}

/* ---------- The only way out ---------- */
async function readJson(res) {
  if (Number(res.headers.get('content-length')) > MAX_BYTES) { await res.body?.cancel().catch(() => {}); throw new Error('too large'); }
  if (!res.body) return null;
  const reader = res.body.getReader(), parts = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) { await reader.cancel().catch(() => {}); throw new Error('too large'); }
    parts.push(value);
  }
  const text = Buffer.concat(parts, size).toString('utf8');
  return text.trim() ? JSON.parse(text) : null;
}
const flat = (body) => new URLSearchParams(Object.entries(body).filter(([, v]) => v !== undefined)
  .map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));

async function send(net, platform, { method = 'GET', url, body, form = false, headers = {}, secrets = [] }) {
  const target = new URL(url);
  guard(platform, method, target, body);
  const host = await verifyPublicDnsHost(target.href, net.lookupImpl);
  if (!host.ok) throw new AdsError('provider', SAY.down(platform));
  let res, data = null;
  try {
    res = await (net.fetchImpl || fetch)(target.href, {
      method, redirect: 'error', signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { Accept: 'application/json', ...(body ? { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json' } : {}), ...headers },
      body: body ? (form ? flat(body).toString() : JSON.stringify(body)) : undefined,
    });
    data = await readJson(res).catch((e) => { if (res.ok) throw e; return null; });
  } catch {
    // The answer is unknown: a write may have arrived.
    throw new AdsError('provider', SAY.down(platform), { unsure: true });
  }
  const fault = FAULTS[platform](res.status, data, secrets);
  if (fault) throw Object.assign(fault, { unsure: res.status >= 500 });
  return { data: data || {}, headers: res.headers };
}

const FAULTS = {
  meta(status, data, secrets) {
    const e = data && data.error;
    if (status < 400 && !e) return null;
    if (!e || typeof e !== 'object') return new AdsError('provider', SAY.down('meta'));
    const code = Number(e.code), sub = Number(e.error_subcode);
    if (code === 190 || code === 102) return new AdsError('expired', SAY.expired('meta'));
    if ([3, 10].includes(code) || (code >= 200 && code < 300) || sub === 1885183) return review('meta');
    if ([4, 17, 32, 613].includes(code) || (code >= 80000 && code <= 80014)) return new AdsError('rate_limited', SAY.rate_limited('meta'));
    return refused('meta', e.error_user_msg || e.message, secrets);
  },
  google(status, data, secrets) {
    const e = data && data.error;
    if (status < 400 && !e) return null;
    if (e === 'invalid_grant') return new AdsError('expired', SAY.expired('google'));
    if (!e || typeof e !== 'object') return typeof e === 'string' ? refused('google', data.error_description || e, secrets) : new AdsError('provider', SAY.down('google'));
    const list = (Array.isArray(e.details) ? e.details : []).flatMap((d) => (Array.isArray(d?.errors) ? d.errors : []));
    const codes = list.flatMap((x) => Object.values(x?.errorCode || {})).map(String), has = (...all) => all.some((c) => codes.includes(c));
    if (has('NOT_ADS_USER')) return new AdsError('provider', 'This Google login has no Google Ads account.', { empty: true });
    if (has('CLOUD_PROJECT_NOT_APPROVED_FOR_PRODUCTION', 'DEVELOPER_TOKEN_NOT_APPROVED')) return review('google');
    if (has('CUSTOMER_NOT_ENABLED')) return new AdsError('provider', 'This Google Ads account is not active. Finish its setup in Google Ads.', { closed: true });
    if (status === 401) return new AdsError('expired', SAY.expired('google'));
    if (status === 429 || has('RESOURCE_EXHAUSTED', 'RESOURCE_TEMPORARILY_EXHAUSTED')) return new AdsError('rate_limited', SAY.rate_limited('google'));
    if (has('USER_PERMISSION_DENIED')) return new AdsError('provider', 'This Google login may not open this ad account.');
    if (has('DUPLICATE_CAMPAIGN_NAME')) return new AdsError('provider', 'Google Ads already has a campaign with this name. Change the name and try again.');
    return refused('google', list[0]?.message || e.message, secrets);
  },
  tiktok(status, data, secrets) {
    const code = Number(data?.code);
    if (status < 400 && data && code === 0) return null;
    if ([40102, 40103, 40104, 40105, 40106, 40107, 40131].includes(code) || status === 401) return new AdsError('expired', SAY.expired('tiktok'));
    if ([40001, 40118, 40119, 40124, 40125].includes(code)) return review('tiktok');
    if ([40016, 40100, 40133].includes(code) || status === 429) return new AdsError('rate_limited', SAY.rate_limited('tiktok'));
    if (!data || code >= 50000 || !Number.isFinite(code)) return new AdsError('provider', SAY.down('tiktok'));
    return refused('tiktok', data.message, secrets);
  },
  linkedin(status, data, secrets) {
    if (status < 400) return null;
    if (status === 401 || data?.error === 'invalid_grant') return new AdsError('expired', SAY.expired('linkedin'));
    if (status === 403) return review('linkedin');
    if (status === 429) return new AdsError('rate_limited', SAY.rate_limited('linkedin'));
    if (status >= 500 || !data) return new AdsError('provider', SAY.down('linkedin'));
    return refused('linkedin', data.message || data.error_description, secrets);
  },
};

/* ---------- Small helpers ---------- */
const digest = (value) => crypto.createHash('sha256').update(typeof value === 'string' ? value : JSON.stringify(value)).digest('hex');
const at = (net, seconds) => (Number(seconds) > 0 ? net.now + Number(seconds) * 1000 : null);
const count = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const dayText = (ms) => new Date(ms).toISOString().slice(0, 10);
const addDays = (day, n) => dayText(Date.parse(day + 'T00:00:00Z') + n * DAY_MS);
const query = (url, params) => { const u = new URL(url); for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') u.searchParams.set(k, typeof v === 'string' ? v : JSON.stringify(v)); return u.href; };
const invalid = (message) => new AdsError('invalid', message);
// The moment a day starts or ends in the time zone of the ad account.
function momentOf(day, time, zone) {
  const wanted = Date.parse(`${day}T${time}Z`);
  const shown = (ms) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: zone || 'UTC', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(ms).map((x) => [x.type, x.value]));
    return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`);
  };
  let ms = wanted;
  try { for (let i = 0; i < 2; i++) ms += wanted - shown(ms); } catch { return wanted; }
  return ms;
}
const todayIn = (zone, now = Date.now()) => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: zone || 'UTC' }).format(now); } catch { return dayText(now); } };
const homes = new Map();
function homeCountry(zone) {
  if (!homes.has(zone)) {
    let home = '';
    const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    for (const a of AZ) for (const b of AZ) if (!home) try { if (new Intl.Locale('und', { region: a + b }).getTimeZones?.()?.includes(zone)) home = a + b; } catch { /* not a country */ }
    homes.set(zone, home);
  }
  return homes.get(zone);
}

/* Places are written by hand. One name can mean several towns, and a guess would spend money in the wrong one, so then it asks. */
async function findPlaces(platform, plan, account, look) {
  if (!plan.places.length) throw invalid('Write where the people live, for example Lahore or Pakistan.');
  const same = (a, b) => String(a || '').trim().toLowerCase() === String(b || '').trim().toLowerCase();
  const search = async (raw) => {
    const m = /^(.*?)\s*\(([^)]+)\)$/.exec(raw), name = (m ? m[1] : raw).trim(), inside = m ? m[2].trim() : '';
    const hits = (await look(name)).filter((h) => same(h.name, name) && (!inside || [h.country, h.code, h.region].some((x) => same(x, inside))));
    const type = ['country', 'city', 'region'].find((x) => hits.some((h) => h.type === x));
    return hits.length ? { name, hits: hits.filter((h) => h.type === type) } : null;
  };
  const asked = [];
  for (const raw of plan.places) {
    const whole = await search(raw), parts = whole ? [] : raw.split(/\s+(?:and|&)\s+/i);
    if (whole) { asked.push(whole); continue; }
    for (const part of parts) {
      const hit = parts.length > 1 ? await search(part) : null;
      if (!hit) throw invalid(`${NAMES[platform]} does not know the place "${part}". Write a country or a city.`);
      asked.push(hit);
    }
  }
  // Which Lahore: the country in the list, then the home of the ad account, then the country of the other places.
  const sure = asked.filter((x) => x.hits.length === 1).map((x) => x.hits[0]);
  const near = [sure.filter((h) => h.type === 'country').map((h) => h.code), [homeCountry(account.timezone)], sure.map((h) => h.code)];
  const found = asked.map(({ name, hits }) => {
    for (const codes of hits.length > 1 ? near : []) { const mine = hits.filter((h) => codes.includes(h.code)); if (mine.length) { hits = mine; break; } }
    if (hits.length > 1) throw invalid(`There is more than one ${name}. Write which one you mean, for example ${name} (${hits[0].region || hits[0].country}).`);
    return hits[0];
  });
  // "Lahore, Pakistan" means the city, not the whole country.
  const kept = found.filter((h, i) => found.findIndex((x) => x.key === h.key && x.type === h.type) === i && !(h.type === 'country' && found.some((x) => x.type !== 'country' && x.code === h.code)));
  return { list: kept, text: kept.map((h) => (h.type === 'country' ? h.name : `${h.name} (${h.country || h.code})`)).join(', ') };
}
const dateText = (day) => new Date(day + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });

/* ---------- Meta: Marketing API ---------- */
const GRAPH = `https://graph.facebook.com/${V.meta}`;
// Currencies without cents, from Meta's currency page.
const WHOLE = new Set(['CLP', 'COP', 'CRC', 'HUF', 'ISK', 'IDR', 'JPY', 'KRW', 'PYG', 'TWD', 'VND']);
const META_CTA = { 'Learn more': 'LEARN_MORE', 'Book now': 'BOOK_NOW', 'Get offer': 'GET_OFFER', 'Send message': 'LEARN_MORE', 'Sign up': 'SIGN_UP', 'Shop now': 'SHOP_NOW', 'Get quote': 'GET_QUOTE', 'Contact us': 'CONTACT_US', Download: 'DOWNLOAD', 'Apply now': 'APPLY_NOW' };
const META_SPECIAL = { housing: 'HOUSING', jobs: 'EMPLOYMENT', finance: 'FINANCIAL_PRODUCTS_SERVICES' };
const META_RESULT = [[/lead/, 'leads'], [/purchase/, 'purchases'], [/messag/, 'conversations'], [/link_click/, 'link clicks'], [/landing_page/, 'page views'], [/reach/, 'people reached']];
const metaCall = (c, path, { params, body, key } = {}) => send(c.net, 'meta', {
  url: query(GRAPH + path, { ...(params || {}), appsecret_proof: crypto.createHmac('sha256', c.app.secret).update(c.token).digest('hex') }),
  method: body ? 'POST' : 'GET', body, form: true, secrets: [c.token, c.app.secret],
  headers: { Authorization: `Bearer ${c.token}`, ...(key ? { 'X-Client-Idempotent-Key': key } : {}) },
});
async function metaList(c, path, params) {
  const out = [];
  let after;
  for (let page = 0; page < MAX_PAGES; page++) {
    const { data } = await metaCall(c, path, { params: { limit: '200', ...params, after } });
    out.push(...(Array.isArray(data.data) ? data.data : []));
    after = data.paging?.next ? data.paging?.cursors?.after : '';
    if (!after) return out;
  }
  out.cut = true;
  return out;
}
const metaState = (a) => {
  const s = Number(a.account_status);
  if (s === 3 || s === 8 || s === 9 || (s === 2 && Number(a.disable_reason) === 3)) return 'needs_payment';
  if (s !== 1) return 'disabled';
  return a.funding_source && String(a.funding_source) !== '0' ? 'active' : 'needs_payment';
};
const META_ACCOUNT = 'account_id,name,currency,timezone_name,account_status,disable_reason,funding_source';
const metaAccount = (a) => ({ external_id: String(a.account_id || a.id).replace(/^act_/, ''), name: a.name, currency: a.currency, timezone: a.timezone_name, status: metaState(a) });
const metaPages = async (c, id) => (await metaList(c, `/act_${id}/promote_pages`, { fields: 'id,name' })).map((p) => ({ id: String(p.id), name: String(p.name || p.id) })).slice(0, 100);
const metaStatus = (r) => ({ ACTIVE: 'active', PAUSED: 'paused', ARCHIVED: 'ended', DELETED: 'removed' })[r.effective_status] || ({ ACTIVE: 'active', PAUSED: 'paused' })[r.status] || 'ended';
function metaResult(row) {
  const r = (Array.isArray(row.results) ? row.results : [])[0];
  if (!r) return null;
  const n = (Array.isArray(r.values) ? r.values : []).reduce((sum, v) => sum + count(v?.value), 0);
  return { n, label: META_RESULT.find(([re]) => re.test(String(r.indicator || '')))?.[1] || 'results' };
}

const meta = {
  canCreate: true,
  note: 'Makes the campaign, the ad set and the ads with picture, all switched off. A video is added in Ads Manager.',
  scopes: 'ads_read,ads_management,pages_show_list,pages_manage_ads,pages_read_engagement',
  loginUrl: ({ app, redirectUri, state }) => query(`https://www.facebook.com/${V.meta}/dialog/oauth`, { client_id: app.id, redirect_uri: redirectUri, state, response_type: 'code', scope: meta.scopes, auth_type: 'rerequest' }),
  async token(net, app, body) {
    const { data } = await send(net, 'meta', { method: 'POST', url: `${GRAPH}/oauth/access_token`, form: true, body: { client_id: app.id, client_secret: app.secret, ...body }, secrets: [app.secret, body.code, body.fb_exchange_token] });
    if (typeof data.access_token !== 'string') throw new AdsError('provider', SAY.down('meta'));
    return { access: data.access_token, accessExpires: at(net, data.expires_in), refresh: null, refreshExpires: null };
  },
  async exchange(net, app, { code, redirectUri }) {
    const short = await meta.token(net, app, { code, redirect_uri: redirectUri });
    return meta.token(net, app, { grant_type: 'fb_exchange_token', fb_exchange_token: short.access });
  },
  // Meta has no refresh token. A login that still works can be swapped for a newer one, an old one cannot.
  renewEarly: 20 * DAY_MS,
  renew: (net, app, t) => meta.token(net, app, { grant_type: 'fb_exchange_token', fb_exchange_token: t.access }),
  async accounts(c) { return (await metaList(c, '/me/adaccounts', { fields: META_ACCOUNT })).map(metaAccount); },
  async read(c, { from, to }) {
    const act = `/act_${c.account.external_id}`, unit = WHOLE.has(c.account.currency) ? 1 : 100;
    const { data: info } = await metaCall(c, act, { params: { fields: META_ACCOUNT } });
    const list = await metaList(c, `${act}/campaigns`, { fields: 'id,name,objective,status,effective_status,daily_budget,stop_time,adsets.limit(100){daily_budget,effective_status}' });
    const fields = 'campaign_id,spend,impressions,reach,inline_link_clicks,results', range = { since: from, until: to };
    const days = await metaList(c, `${act}/insights`, { level: 'campaign', time_range: range, time_increment: '1', fields });
    const total = await metaList(c, `${act}/insights`, { level: 'campaign', time_range: range, fields });
    const label = Object.fromEntries(total.map((r) => [r.campaign_id, metaResult(r)?.label || '']));
    return {
      cut: list.cut, account: metaAccount(info), pages: await metaPages(c, c.account.external_id).catch(() => null),
      campaigns: list.map((r) => {
        const sets = (r.adsets?.data || []).filter((s) => !/DELETED|ARCHIVED/.test(s.effective_status)).reduce((n, s) => n + count(s.daily_budget), 0);
        const day = count(r.daily_budget) || sets, over = r.stop_time && Date.parse(r.stop_time) < c.now;
        return { external_id: String(r.id), name: r.name, objective: r.objective, status: over ? 'ended' : metaStatus(r), daily_budget: day ? day / unit : null, result_label: label[r.id] || '' };
      }),
      days: days.map((r) => ({ external_id: String(r.campaign_id), day: r.date_start, spend: count(r.spend), impressions: count(r.impressions), reach: count(r.reach), clicks: count(r.inline_link_clicks), results: metaResult(r)?.n || 0 })),
      reach: Object.fromEntries(total.map((r) => [String(r.campaign_id), count(r.reach)])),
    };
  },
  async create(c) {
    const { plan, account } = c, act = `/act_${account.external_id}`, unit = WHOLE.has(account.currency) ? 1 : 100;
    if (plan.category === 'politics') throw invalid('Meta checks who pays for political ads. Make this campaign in Ads Manager.');
    if (['leads', 'traffic', 'sales'].includes(plan.goal) && plan.ads.some((ad) => !ad.link && !ad.post)) throw invalid('Add the address of the page people open.');
    const pages = account.pages.length ? account.pages : await metaPages(c, account.external_id);
    const page = pages.find((p) => p.id === account.page_id) || (pages.length === 1 ? pages[0] : null);
    if (!page) throw invalid(pages.length ? 'Choose the Facebook Page for this ad account first. You find it under Ad accounts.' : 'This login manages no Facebook Page. Meta needs a Page to show an ad.');
    const places = await findPlaces('meta', plan, account, async (name) => (await metaCall(c, '/search', { params: { type: 'adgeolocation', location_types: ['country', 'city', 'region'], q: name, limit: '50' } })).data.data
      .map((h) => ({ key: String(h.key), type: h.type, name: h.name, region: h.region || '', country: h.country_name || h.name, code: h.country_code || h.key })));
    const geo = { countries: places.list.filter((h) => h.type === 'country').map((h) => h.key), cities: places.list.filter((h) => h.type === 'city').map((h) => ({ key: h.key, radius: 25, distance_unit: 'kilometer' })), regions: places.list.filter((h) => h.type === 'region').map((h) => ({ key: h.key })) };
    for (const k of Object.keys(geo)) if (!geo[k].length) delete geo[k];
    const notes = [`Shown in ${places.text}${geo.cities ? ' and 25 km around' : ''}.`], special = META_SPECIAL[plan.category];
    if (special) notes.push('For this kind of ad Meta only allows everyone from 18 years, so the age was not limited.');
    if (plan.audience) notes.push('Meta finds the people itself. Interests can be added in the ad set.');

    let objective = 'OUTCOME_TRAFFIC', goal = 'LINK_CLICKS', where, promoted, app;
    if (plan.goal === 'awareness') [objective, goal, promoted] = ['OUTCOME_AWARENESS', 'REACH', { page_id: page.id }];
    if (plan.goal === 'messages') {
      app = { WhatsApp: 'WHATSAPP', Instagram: 'INSTAGRAM_DIRECT', Messenger: 'MESSENGER' }[plan.chatApp];
      [objective, goal, where, promoted] = ['OUTCOME_ENGAGEMENT', 'CONVERSATIONS', app, { page_id: page.id }];
      if (app === 'WHATSAPP') notes.push('The WhatsApp number that is linked to the Facebook Page gets the messages.');
    }
    if (plan.goal === 'leads' || plan.goal === 'sales') {
      const pixels = await metaList(c, `${act}/adspixels`, { fields: 'id,name,last_fired_time' });
      const pixel = pixels.filter((p) => p.last_fired_time).sort((a, b) => Date.parse(b.last_fired_time) - Date.parse(a.last_fired_time))[0];
      if (pixel) [objective, goal, promoted] = [plan.goal === 'leads' ? 'OUTCOME_LEADS' : 'OUTCOME_SALES', 'OFFSITE_CONVERSIONS', { pixel_id: String(pixel.id), custom_event_type: plan.goal === 'leads' ? 'LEAD' : 'PURCHASE' }];
      else notes.push(`No working Meta pixel was found, so Meta looks for clicks and cannot count ${plan.goal === 'leads' ? 'leads' : 'sales'}.`);
    }
    let instagram = '';
    if (app === 'INSTAGRAM_DIRECT') {
      instagram = String((await metaList(c, `${act}/instagram_accounts`, { fields: 'id' }))[0]?.id || '');
      if (!instagram) throw invalid('This ad account has no Instagram account. Link it in Meta Business Suite first.');
    }
    const campaign = { name: plan.name, objective, status: 'PAUSED', special_ad_categories: special ? [special] : [], special_ad_category_country: special ? [...new Set(places.list.map((h) => h.code))] : undefined, is_adset_budget_sharing_enabled: false };
    const money = Math.round(plan.budget * unit), future = plan.start > todayIn(account.timezone, c.now) ? Math.floor(momentOf(plan.start, '00:00:00', account.timezone) / 1000) : undefined;
    const adset = {
      name: plan.name, status: 'PAUSED', billing_event: 'IMPRESSIONS', optimization_goal: goal, bid_strategy: 'LOWEST_COST_WITHOUT_CAP',
      ...(plan.budgetType === 'total' ? { lifetime_budget: money } : { daily_budget: money }), destination_type: where, promoted_object: promoted,
      targeting: { geo_locations: geo, age_min: special ? 18 : plan.ages.min, age_max: special ? 65 : plan.ages.max, targeting_automation: { advantage_audience: 0 } },
      start_time: future, end_time: plan.end ? Math.floor(momentOf(plan.end, '23:59:59', account.timezone) / 1000) : undefined,
    };
    if (c.basis({ campaign, adset })) notes.push('An earlier try stays in Ads Manager, switched off. You can delete it there.');
    const post = (path, body, key) => metaCall(c, act + path, { body, key }).then(({ data }) => data);
    const id = (d) => { if (!/^\d+$/.test(String(d.id || ''))) throw new AdsError('provider', SAY.down('meta')); return String(d.id); };
    const campaignId = await c.step('campaign', campaign, async (key) => id(await post('/campaigns', campaign, key)));
    const setBody = { ...adset, campaign_id: campaignId };
    const setId = await c.step('adset', setBody, async (key) => id(await post('/adsets', setBody, key)));
    let made = 0;
    for (const ad of plan.ads) {
      const own = ad.post && ad.post.startsWith(`${page.id}_`);
      if (ad.post && !own) { notes.push(`${ad.name} is not included. Its post is not from the Page ${page.name || page.id}. Choose it in Ads Manager with Use existing post.`); continue; }
      if (!own && (ad.video || !ad.image)) { notes.push(`${ad.name} is not included. Add its ${ad.video ? 'video' : 'picture'} in Ads Manager.`); continue; }
      const link = app === 'WHATSAPP' ? 'https://api.whatsapp.com/send' : app === 'INSTAGRAM_DIRECT' ? 'https://www.instagram.com/' : app === 'MESSENGER' ? 'https://fb.com/messenger_doc/' : ad.link || `https://www.facebook.com/${page.id}`;
      const button = app ? { type: { WHATSAPP: 'WHATSAPP_MESSAGE', INSTAGRAM_DIRECT: 'INSTAGRAM_MESSAGE', MESSENGER: 'MESSAGE_PAGE' }[app], value: { app_destination: app } } : { type: META_CTA[ad.cta] || 'LEARN_MORE', value: { link } };
      const picture = own ? {} : ad.image.bytes ? { image_hash: await c.step(`image-${ad.id}`, digest(ad.image.bytes), async () => {
        const got = Object.values((await post('/adimages', { bytes: ad.image.bytes })).images || {})[0]?.hash;
        if (!got) throw new AdsError('provider', SAY.down('meta'));
        return String(got);
      }) } : { picture: ad.image.url };
      const creative = own ? { name: `${plan.name}: ${ad.name}`, object_story_id: ad.post } : { name: `${plan.name}: ${ad.name}`, object_story_spec: { page_id: page.id, ...(instagram ? { instagram_user_id: instagram } : {}), link_data: { message: ad.copy, link, name: ad.headline, ...picture, call_to_action: button } } };
      const creativeId = await c.step(`creative-${ad.id}`, creative, async (key) => id(await post('/adcreatives', creative, key)));
      const adBody = { name: ad.name, adset_id: setId, creative: { creative_id: creativeId }, status: 'PAUSED' };
      await c.step(`ad-${ad.id}`, adBody, async (key) => id(await post('/ads', adBody, key)));
      if (c.replaced.has(`ad-${ad.id}`)) notes.push(`An older version of ${ad.name} is in the campaign too. Delete it in Ads Manager.`);
      made += 1;
    }
    return { external_id: campaignId, objective, notes, switch_on: made ? 'Switch on the campaign, the ad set and the ads in Ads Manager.' : 'Add an ad in Ads Manager, then switch everything on there.' };
  },
  pause: (c, campaign) => metaCall(c, `/${campaign.external_id}`, { body: { status: 'PAUSED' } }),
  manageUrl: (account, id) => `https://adsmanager.facebook.com/adsmanager/manage/campaigns?act=${account.external_id}${id ? `&selected_campaign_ids=${id}` : ''}`,
};

/* ---------- Google Ads API ---------- */
const GADS = `https://googleads.googleapis.com/${V.google}`;
const gql = (text) => `'${String(text).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
const googleCall = (c, path, body, manager = c.account?.manager_id) => send(c.net, 'google', {
  url: GADS + path, method: body ? 'POST' : 'GET', body, secrets: [c.token, c.app.secret],
  headers: { Authorization: `Bearer ${c.token}`, ...(manager ? { 'login-customer-id': manager } : {}) },
});
async function googleRows(c, customer, text, manager) {
  const rows = [];
  let pageToken;
  for (let page = 0; page < MAX_PAGES; page++) {
    const { data } = await googleCall(c, `/customers/${customer}/googleAds:search`, { query: text, ...(pageToken ? { pageToken } : {}) }, manager);
    rows.push(...(Array.isArray(data.results) ? data.results : []));
    pageToken = data.nextPageToken;
    if (!pageToken) return rows;
  }
  rows.cut = true;
  return rows;
}
const googleState = (s) => (s === 'ENABLED' ? 'active' : 'disabled');
const GOOGLE_CUSTOMER = 'SELECT customer.id, customer.descriptive_name, customer.currency_code, customer.time_zone, customer.manager, customer.status FROM customer';
const googleAccount = (x, manager) => ({ external_id: String(x.id), name: x.descriptiveName, currency: x.currencyCode, timezone: x.timeZone, status: googleState(x.status), manager_id: manager || '' });
const google = {
  canCreate: true,
  note: 'Makes a search campaign with one ad group, its texts and search words, all switched off.',
  pkce: true,
  loginUrl: ({ app, redirectUri, state, challenge }) => query('https://accounts.google.com/o/oauth2/v2/auth', { client_id: app.id, redirect_uri: redirectUri, state, response_type: 'code', scope: 'https://www.googleapis.com/auth/adwords', access_type: 'offline', prompt: 'consent', code_challenge: challenge, code_challenge_method: 'S256' }),
  async token(net, app, body) {
    const { data } = await send(net, 'google', { method: 'POST', url: 'https://oauth2.googleapis.com/token', form: true, body: { client_id: app.id, client_secret: app.secret, ...body }, secrets: [app.secret, body.code, body.refresh_token] });
    if (typeof data.access_token !== 'string') throw new AdsError('provider', SAY.down('google'));
    return { access: data.access_token, accessExpires: at(net, data.expires_in), refresh: data.refresh_token || null, refreshExpires: at(net, data.refresh_token_expires_in) };
  },
  exchange: (net, app, { code, redirectUri, verifier }) => google.token(net, app, { grant_type: 'authorization_code', code, redirect_uri: redirectUri, code_verifier: verifier }),
  renew: (net, app, t) => google.token(net, app, { grant_type: 'refresh_token', refresh_token: t.refresh }),
  async accounts(c) {
    let names;
    try { names = (await googleCall(c, '/customers:listAccessibleCustomers')).data.resourceNames || []; } catch (e) { if (e.empty) return []; throw e; }
    const out = new Map(), first = String(c.app.manager || '').replace(/\D/g, '');
    let failure = null, read = 0;
    for (const id of names.map((n) => String(n).split('/')[1]).filter((n) => /^\d+$/.test(n)).slice(0, 30)) {
      try {
        const own = (await googleRows(c, id, GOOGLE_CUSTOMER, first))[0]?.customer;
        read += 1;
        if (!own) continue;
        if (!own.manager) { out.set(String(own.id), googleAccount(own, first)); continue; }
        const rows = await googleRows(c, id, 'SELECT customer_client.id, customer_client.descriptive_name, customer_client.currency_code, customer_client.time_zone, customer_client.status FROM customer_client WHERE customer_client.manager = FALSE', id);
        for (const { customerClient: x } of rows) if (x && !out.has(String(x.id))) out.set(String(x.id), googleAccount(x, id));
      } catch (e) { if (['expired', 'rate_limited'].includes(e.code)) throw e; if (!e.closed) failure = e; }
    }
    if (!read && failure) throw failure;
    return [...out.values()];
  },
  async read(c, { from, to }) {
    const id = c.account.external_id;
    const own = (await googleRows(c, id, GOOGLE_CUSTOMER))[0]?.customer;
    const list = await googleRows(c, id, "SELECT campaign.id, campaign.name, campaign.status, campaign.advertising_channel_type, campaign.end_date_time, campaign_budget.amount_micros FROM campaign WHERE campaign.status != 'REMOVED'");
    const days = await googleRows(c, id, `SELECT campaign.id, segments.date, metrics.cost_micros, metrics.impressions, metrics.clicks, metrics.conversions FROM campaign WHERE segments.date BETWEEN '${from}' AND '${to}'`);
    const today = todayIn(c.account.timezone, c.now);
    return {
      cut: list.cut, account: own ? googleAccount(own, c.account.manager_id) : null,
      campaigns: list.map(({ campaign: r, campaignBudget: b }) => ({
        external_id: String(r.id), name: r.name, objective: r.advertisingChannelType, result_label: 'conversions',
        status: r.endDateTime && r.endDateTime.slice(0, 10) < today ? 'ended' : r.status === 'ENABLED' ? 'active' : 'paused', daily_budget: count(b?.amountMicros) ? count(b.amountMicros) / 1e6 : null,
      })),
      // Google does not say how many different people saw a search ad.
      days: days.map(({ campaign: r, segments: s, metrics: m }) => ({ external_id: String(r.id), day: s.date, spend: count(m?.costMicros) / 1e6, impressions: count(m?.impressions), reach: null, clicks: count(m?.clicks), results: count(m?.conversions) })),
      reach: {},
    };
  },
  async create(c) {
    const { plan, account } = c, cid = account.external_id, res = (kind, n) => `customers/${cid}/${kind}/${n}`;
    if (plan.category === 'politics') throw invalid('Google checks who pays for political ads. Make this campaign in Google Ads.');
    const notes = [], uniq = (list) => list.filter((x, i) => list.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === i);
    const ads = plan.ads.map((ad) => ({ ad, heads: uniq(ad.headlines).slice(0, 15), texts: uniq(ad.descriptions).slice(0, 4) }));
    for (const { ad, heads, texts } of ads) {
      if (heads.length < 3 || texts.length < 2) throw invalid(`Google needs 3 headlines and 2 descriptions in ${ad.name}.`);
      const long = heads.find((h) => [...h].length > 30), wide = texts.find((t) => [...t].length > 90);
      if (long) throw invalid(`A headline can have 30 characters in Google Ads. This one is too long: ${long}`);
      if (wide) throw invalid(`A description can have 90 characters in Google Ads. This one is too long: ${wide}`);
      if (!ad.link) throw invalid('Google needs the address of the page people open.');
    }
    if (!plan.keywords.length) throw invalid('Write what people type into Google.');
    const bad = plan.keywords.find((k) => k.length > 80 || k.split(/\s+/).length > 10);
    if (bad) throw invalid(`A search word can have 10 words and 80 characters. This one is too long: ${bad}`);
    const places = await findPlaces('google', plan, account, async (name) => (await googleRows(c, cid, `SELECT geo_target_constant.resource_name, geo_target_constant.name, geo_target_constant.canonical_name, geo_target_constant.country_code, geo_target_constant.target_type FROM geo_target_constant WHERE geo_target_constant.name = ${gql(name)} AND geo_target_constant.status = 'ENABLED'`))
      .map(({ geoTargetConstant: g }) => { const parts = String(g.canonicalName || '').split(','); return { key: g.resourceName, name: g.name, type: { Country: 'country', City: 'city' }[g.targetType] || 'region', region: parts.length > 2 ? parts[1] : '', country: parts.at(-1) || '', code: g.countryCode }; }));
    notes.push(`Shown in ${places.text}.`, 'Google shows search ads to people of every age.');
    const total = plan.budgetType === 'total', micros = String(Math.round(plan.budget * 100) * 10000);
    const campaign = {
      resourceName: res('campaigns', -2), name: plan.name, status: 'PAUSED', advertisingChannelType: 'SEARCH', campaignBudget: res('campaignBudgets', -1), targetSpend: {},
      networkSettings: { targetGoogleSearch: true, targetSearchNetwork: false, targetContentNetwork: false, targetPartnerSearchNetwork: false },
      geoTargetTypeSetting: { positiveGeoTargetType: 'PRESENCE', negativeGeoTargetType: 'PRESENCE' }, containsEuPoliticalAdvertising: 'DOES_NOT_CONTAIN_EU_POLITICAL_ADVERTISING',
      ...(plan.start > todayIn(account.timezone, c.now) || total ? { startDateTime: `${plan.start > todayIn(account.timezone, c.now) ? plan.start : todayIn(account.timezone, c.now)} 00:00:00` } : {}), ...(plan.end ? { endDateTime: `${plan.end} 23:59:59` } : {}),
    };
    const body = { mutateOperations: [
      { campaignBudgetOperation: { create: { resourceName: res('campaignBudgets', -1), name: `${plan.name} ${digest(c.jobKey).slice(0, 8)}`, deliveryMethod: 'STANDARD', explicitlyShared: false, ...(total ? { period: 'CUSTOM_PERIOD', totalAmountMicros: micros } : { amountMicros: micros }) } } },
      { campaignOperation: { create: campaign } },
      ...places.list.map((h) => ({ campaignCriterionOperation: { create: { campaign: res('campaigns', -2), location: { geoTargetConstant: h.key } } } })),
      { adGroupOperation: { create: { resourceName: res('adGroups', -3), campaign: res('campaigns', -2), name: plan.name, status: 'PAUSED', type: 'SEARCH_STANDARD' } } },
      ...plan.keywords.map((text) => ({ adGroupCriterionOperation: { create: { adGroup: res('adGroups', -3), keyword: { text, matchType: 'PHRASE' } } } })),
      ...ads.map(({ ad, heads, texts }) => ({ adGroupAdOperation: { create: { adGroup: res('adGroups', -3), status: 'PAUSED', ad: { finalUrls: [ad.link], responsiveSearchAd: { headlines: heads.map((text) => ({ text })), descriptions: texts.map((text) => ({ text })) } } } } })),
    ] };
    // One request: everything is made or nothing. The name is unique in Google, so an open try can be found again.
    const id = await c.step('all', body, async () => {
      const { data } = await googleCall(c, `/customers/${cid}/googleAds:mutate`, body);
      const name = (data.mutateOperationResponses || []).map((r) => r.campaignResult?.resourceName).find(Boolean), got = /campaigns\/(\d+)$/.exec(name || '');
      if (!got) throw new AdsError('provider', SAY.down('google'), { unsure: true });
      return got[1];
    }, async () => { const r = (await googleRows(c, cid, `SELECT campaign.id FROM campaign WHERE campaign.name = ${gql(plan.name)} AND campaign.status != 'REMOVED'`))[0]; return r ? String(r.campaign.id) : null; });
    return { external_id: id, objective: 'SEARCH', notes, switch_on: 'Switch on the campaign, the ad group and the ads in Google Ads.' };
  },
  pause: (c, campaign) => googleCall(c, `/customers/${c.account.external_id}/campaigns:mutate`, { operations: [{ update: { resourceName: `customers/${c.account.external_id}/campaigns/${campaign.external_id}`, status: 'PAUSED' }, updateMask: 'status' }] }),
  manageUrl: () => 'https://ads.google.com/aw/campaigns',
};

/* ---------- TikTok API for Business ---------- */
const TT = 'https://business-api.tiktok.com/open_api';
const ttCall = (c, path, { params, body, version = V.tiktok } = {}) => send(c.net, 'tiktok', { url: query(`${TT}/${version}${path}`, params || {}), method: body ? 'POST' : 'GET', body, headers: { 'Access-Token': c.token }, secrets: [c.token, c.app.secret] }).then(({ data }) => data.data || {});
async function ttList(c, path, params, version) {
  const out = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const data = await ttCall(c, path, { params: { ...params, page: String(page), page_size: '1000' }, version });
    out.push(...(Array.isArray(data.list) ? data.list : []));
    if (page >= count(data.page_info?.total_page)) return out;
  }
  out.cut = true;
  return out;
}
const ttAccount = (a) => ({ external_id: String(a.advertiser_id), name: a.name || a.advertiser_name, currency: a.currency, timezone: a.display_timezone || a.timezone, status: a.status === 'STATUS_ENABLE' ? 'active' : 'disabled' });
const ttInfo = async (c, ids) => {
  const out = [];
  for (let i = 0; i < ids.length; i += 50) out.push(...((await ttCall(c, '/advertiser/info/', { params: { advertiser_ids: ids.slice(i, i + 50), fields: ['advertiser_id', 'name', 'currency', 'timezone', 'display_timezone', 'status'] } })).list || []));
  return out.map(ttAccount);
};
const tiktok = {
  canCreate: true,
  note: 'Makes the switched off campaign with its budget. TikTok needs your video and your TikTok profile, so you add the ad group and the ad there.',
  loginUrl: ({ app, redirectUri, state }) => query(app.authUrl || 'https://business-api.tiktok.com/portal/auth', { app_id: app.id, state, redirect_uri: redirectUri }),
  async token(net, app, path, body, token) {
    const { data } = await send(net, 'tiktok', { method: 'POST', url: `${TT}/${V.tiktokNew}/oauth2/${path}/`, body: { app_id: app.id, secret: app.secret, ...body }, headers: token ? { 'Access-Token': token } : {}, secrets: [app.secret, token, body.auth_code, body.refresh_token] });
    const d = data.data || {};
    if (typeof d.access_token !== 'string') throw new AdsError('provider', SAY.down('tiktok'));
    return { access: d.access_token, accessExpires: at(net, d.expires_in), refresh: d.refresh_token || null, refreshExpires: at(net, d.refresh_token_expires_in) };
  },
  exchange: (net, app, { code }) => tiktok.token(net, app, 'access_token', { auth_code: code, is_long_term: false }),
  renew: (net, app, t) => tiktok.token(net, app, 'refresh_token', { refresh_token: t.refresh }, t.access),
  async accounts(c) {
    const list = (await ttCall(c, '/oauth2/advertiser/get/', { params: { app_id: c.app.id, secret: c.app.secret } })).list || [];
    return list.length ? ttInfo(c, list.map((a) => String(a.advertiser_id))) : [];
  },
  async read(c, { from, to }) {
    const id = c.account.external_id, days = [];
    const list = await ttList(c, '/campaign/get/', { advertiser_id: id });
    const ask = { advertiser_ids: [id], report_type: 'BASIC', data_level: 'AUCTION_CAMPAIGN', metrics: ['spend', 'impressions', 'reach', 'clicks', 'conversion'] };
    // Days are given for at most 30 days in one question.
    for (let a = from; a <= to; a = addDays(a, 30)) {
      const b = addDays(a, 29) < to ? addDays(a, 29) : to;
      days.push(...await ttList(c, '/report/integrated/get/', { ...ask, dimensions: ['campaign_id', 'stat_time_day'], start_date: a, end_date: b }, V.tiktokNew));
    }
    const total = await ttList(c, '/report/integrated/get/', { ...ask, dimensions: ['campaign_id'], start_date: from, end_date: to }, V.tiktokNew);
    return {
      cut: list.cut, account: (await ttInfo(c, [id]))[0] || null,
      campaigns: list.map((r) => ({ external_id: String(r.campaign_id), name: r.campaign_name, objective: r.objective_type, result_label: 'conversions', kind: r.campaign_automation_type === 'UPGRADED_SMART_PLUS' ? 'smart_plus' : '',
        status: r.operation_status === 'ENABLE' ? 'active' : 'paused', daily_budget: /DAY|DAILY/.test(r.budget_mode || '') && count(r.budget) ? count(r.budget) : null })),
      days: days.map((r) => ({ external_id: String(r.dimensions?.campaign_id), day: String(r.dimensions?.stat_time_day || '').slice(0, 10), spend: count(r.metrics?.spend), impressions: count(r.metrics?.impressions), reach: count(r.metrics?.reach), clicks: count(r.metrics?.clicks), results: count(r.metrics?.conversion) })),
      reach: Object.fromEntries(total.map((r) => [String(r.dimensions?.campaign_id), count(r.metrics?.reach)])),
    };
  },
  async create(c) {
    const { plan, account } = c, smart = ['leads', 'sales'].includes(plan.goal), name = plan.name.replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '').replace(/\s+/g, ' ').trim() || 'Campaign';
    if (plan.category === 'politics') throw invalid('TikTok does not allow political ads.');
    const objective = { leads: 'LEAD_GENERATION', sales: 'WEB_CONVERSIONS', awareness: 'REACH' }[plan.goal] || 'TRAFFIC';
    const body = {
      advertiser_id: account.external_id, request_id: BigInt('0x' + digest(c.jobKey + JSON.stringify(plan)).slice(0, 15)).toString(), operation_status: 'DISABLE',
      objective_type: objective, ...(objective === 'WEB_CONVERSIONS' ? { sales_destination: 'WEBSITE' } : {}), campaign_name: name,
      budget_mode: plan.budgetType === 'total' ? 'BUDGET_MODE_TOTAL' : 'BUDGET_MODE_DYNAMIC_DAILY_BUDGET', budget: plan.budget, ...(smart ? {} : { budget_optimize_on: true }),
    };
    const id = await c.step('campaign', body, async () => {
      const got = String((await ttCall(c, `${smart ? '/smart_plus' : ''}/campaign/create/`, { body })).campaign_id || '');
      if (!/^\d+$/.test(got)) throw new AdsError('provider', SAY.down('tiktok'), { unsure: true });
      return got;
    }, async () => (await ttList(c, '/campaign/get/', { advertiser_id: account.external_id, filtering: { campaign_name: name } })).find((r) => r.campaign_name === name)?.campaign_id || null);
    const notes = ['People, places, video and text are added in TikTok Ads Manager.'];
    if (plan.budgetType !== 'total') notes.push('TikTok can spend up to a quarter more on one day, but not more than 7 daily budgets in a week.');
    return { external_id: String(id), objective, kind: smart ? 'smart_plus' : '', notes, switch_on: 'Add the ad group and the ad in TikTok Ads Manager, then switch the campaign on there.' };
  },
  pause: (c, campaign) => ttCall(c, `${campaign.kind === 'smart_plus' ? '/smart_plus' : ''}/campaign/status/update/`, { body: { advertiser_id: c.account.external_id, campaign_ids: [campaign.external_id], operation_status: 'DISABLE' } }),
  manageUrl: (account) => `https://ads.tiktok.com/i18n/perf/campaign?aadvid=${account.external_id}`,
};

/* ---------- LinkedIn Advertising API ---------- */
const LI = 'https://api.linkedin.com/rest';
const liCall = (c, path, { body, patch } = {}) => send(c.net, 'linkedin', { url: LI + path, method: body ? 'POST' : 'GET', body, secrets: [c.token, c.app.secret],
  headers: { Authorization: `Bearer ${c.token}`, 'Linkedin-Version': V.linkedin, 'X-Restli-Protocol-Version': '2.0.0', ...(patch ? { 'X-RestLi-Method': 'PARTIAL_UPDATE' } : {}) } });
async function liList(c, path) {
  const out = [];
  let token = '';
  for (let page = 0; page < MAX_PAGES; page++) {
    const { data } = await liCall(c, `${path}${token ? `&pageToken=${encodeURIComponent(token)}` : ''}`);
    out.push(...(Array.isArray(data.elements) ? data.elements : []));
    token = data.metadata?.nextPageToken;
    if (!token) return out;
  }
  out.cut = true;
  return out;
}
const liState = (a) => {
  const s = Array.isArray(a.servingStatuses) ? a.servingStatuses : [];
  if (s.includes('BILLING_HOLD')) return 'needs_payment';
  return a.status === 'ACTIVE' && !s.some((x) => /RESTRICTED|INTERNAL|STOPPED/.test(x)) ? 'active' : 'disabled';
};
// LinkedIn counts its days in UTC.
const liAccount = (a) => ({ external_id: String(a.id), name: a.name, currency: a.currency, timezone: 'UTC', status: liState(a) });
const LI_GOAL = { leads: 'WEBSITE_VISITS', messages: 'WEBSITE_VISITS', traffic: 'WEBSITE_VISITS', sales: 'WEBSITE_VISITS', awareness: 'BRAND_AWARENESS' };
const liResult = (r) => (r.objectiveType === 'LEAD_GENERATION' ? ['oneClickLeads', 'leads'] : r.objectiveType === 'WEBSITE_CONVERSIONS' ? ['externalWebsiteConversions', 'conversions'] : ['clicks', 'clicks']);
const linkedin = {
  canCreate: true,
  note: 'Makes a draft with name, places, dates and budget. LinkedIn builds an ad from a post of your company Page, so you add it there.',
  scopes: 'r_ads rw_ads r_ads_reporting',
  consent: 'I confirm this is not political advertising. None of my ads qualify as political advertising under the law of the targeted countries, including EU law for ads targeted to the EU. Advertisers must comply with LinkedIn\'s policies and regulatory requirements.',
  loginUrl: ({ app, redirectUri, state }) => query('https://www.linkedin.com/oauth/v2/authorization', { response_type: 'code', client_id: app.id, redirect_uri: redirectUri, state, scope: linkedin.scopes }),
  async token(net, app, body) {
    const { data } = await send(net, 'linkedin', { method: 'POST', url: 'https://www.linkedin.com/oauth/v2/accessToken', form: true, body: { client_id: app.id, client_secret: app.secret, ...body }, secrets: [app.secret, body.code, body.refresh_token] });
    if (typeof data.access_token !== 'string') throw new AdsError('provider', SAY.down('linkedin'));
    return { access: data.access_token, accessExpires: at(net, data.expires_in), refresh: data.refresh_token || null, refreshExpires: at(net, data.refresh_token_expires_in) };
  },
  exchange: (net, app, { code, redirectUri }) => linkedin.token(net, app, { grant_type: 'authorization_code', code, redirect_uri: redirectUri }),
  renewEarly: 5 * DAY_MS,
  renew: (net, app, t) => linkedin.token(net, app, { grant_type: 'refresh_token', refresh_token: t.refresh }),
  async accounts(c) { return (await liList(c, '/adAccounts?q=search&pageSize=500')).filter((a) => !/REMOVED|PENDING_DELETION/.test(a.status)).map(liAccount); },
  async read(c, { from, to }) {
    const id = c.account.external_id, part = (d) => { const [y, m, n] = d.split('-').map(Number); return `(year:${y},month:${m},day:${n})`; };
    const { data: info } = await liCall(c, `/adAccounts/${id}`);
    const list = await liList(c, `/adAccounts/${id}/adCampaigns?q=search&pageSize=500`);
    const ask = async (a, b, every) => (await liCall(c, `/adAnalytics?q=analytics&pivot=CAMPAIGN&timeGranularity=${every}&dateRange=(start:${part(a)},end:${part(b)})&accounts=List(${encodeURIComponent(`urn:li:sponsoredAccount:${id}`)})&fields=dateRange,pivotValues,costInLocalCurrency,impressions,clicks,approximateMemberReach,externalWebsiteConversions,oneClickLeads`)).data.elements || [];
    const kinds = Object.fromEntries(list.map((r) => [String(r.id), liResult(r)])), idOf = (r) => String(r.pivotValues?.[0] || '').split(':').pop(), days = [];
    for (let a = from; a <= to; a = addDays(a, 30)) days.push(...await ask(a, addDays(a, 29) < to ? addDays(a, 29) : to, 'DAILY'));
    const day = ({ year, month, day: d } = {}) => `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    return {
      cut: list.cut, account: liAccount({ ...info, id: info.id || id }),
      campaigns: list.map((r) => ({ external_id: String(r.id), name: r.name, objective: r.objectiveType, result_label: kinds[r.id][1],
        status: { ACTIVE: 'active', PAUSED: 'paused', DRAFT: 'draft', REMOVED: 'removed', PENDING_DELETION: 'removed' }[r.status] || 'ended', daily_budget: count(r.dailyBudget?.amount) || null })),
      days: days.map((r) => ({ external_id: idOf(r), day: day(r.dateRange?.start), spend: count(r.costInLocalCurrency), impressions: count(r.impressions), reach: count(r.approximateMemberReach), clicks: count(r.clicks), results: count(r[(kinds[idOf(r)] || ['clicks'])[0]]) })),
      reach: Object.fromEntries((await ask(from, to, 'ALL')).map((r) => [idOf(r), count(r.approximateMemberReach)])),
    };
  },
  async create(c) {
    const { plan, account } = c, base = `/adAccounts/${account.external_id}`, urn = `urn:li:sponsoredAccount:${account.external_id}`;
    if (plan.category === 'politics') throw invalid('LinkedIn does not allow political ads.');
    if (!plan.notPolitical) throw invalid('LinkedIn asks you to confirm that this is not a political ad.');
    if (Buffer.byteLength(plan.name) > 200) throw invalid('The name is too long for LinkedIn. Use fewer than 200 characters.');
    const facet = 'urn:li:adTargetingFacet:locations';
    const places = await findPlaces('linkedin', plan, account, async (name) => ((await liCall(c, `/adTargetingEntities?q=typeahead&queryVersion=QUERY_USES_URNS&facet=${encodeURIComponent(facet)}&query=${encodeURIComponent(name)}&locale=(language:en,country:US)`)).data.elements || [])
      // LinkedIn writes "Lahore, Punjab, Pakistan".
      .map((h) => { const parts = String(h.name).split(',').map((x) => x.trim()); return { key: h.urn, name: parts[0], type: parts.length > 1 ? 'city' : 'country', region: parts.length > 2 ? parts[1] : '', country: parts.at(-1), code: parts.at(-1) }; }));
    const start = Math.max(c.now, momentOf(plan.start || dayText(c.now), '00:00:00', 'UTC')), end = plan.end ? momentOf(addDays(plan.end, 1), '00:00:00', 'UTC') : undefined;
    const group = { account: urn, name: plan.name, status: 'DRAFT', runSchedule: { start, end } };
    const id = (r) => { const got = /(\d+)$/.exec(r.headers.get('x-restli-id') || String(r.data.id || '')); if (!got) throw new AdsError('provider', SAY.down('linkedin'), { unsure: true }); return got[1]; };
    // LinkedIn has no key against doubles, so an open try is looked up by its name first.
    const drafts = (kind) => async () => { const hit = (await liList(c, `${base}/${kind}?q=search&search=(status:(values:List(DRAFT)))&sortOrder=DESCENDING`)).find((r) => r.name === plan.name); return hit ? String(hit.id) : null; };
    const steady = { ...group, runSchedule: { start: plan.start, end } };
    const groupId = await c.step('group', steady, async () => id(await liCall(c, `${base}/adCampaignGroups`, { body: group })), drafts('adCampaignGroups'));
    const amount = { amount: String(plan.budget), currencyCode: account.currency }, reach = plan.goal === 'awareness';
    const body = {
      account: urn, campaignGroup: `urn:li:sponsoredCampaignGroup:${groupId}`, name: plan.name, status: 'DRAFT', type: 'SPONSORED_UPDATES', objectiveType: LI_GOAL[plan.goal],
      costType: 'CPM', optimizationTargetType: reach ? 'MAX_IMPRESSION' : 'MAX_CLICK', unitCost: { amount: '0', currencyCode: account.currency },
      ...(plan.budgetType === 'total' ? { totalBudget: amount, pacingStrategy: 'LIFETIME' } : { dailyBudget: amount }), locale: { country: 'US', language: 'en' },
      runSchedule: { start, end }, offsiteDeliveryEnabled: false, audienceExpansionEnabled: false, politicalIntent: 'NOT_POLITICAL',
      targetingCriteria: { include: { and: [{ or: { [facet]: places.list.map((h) => h.key) } }] } },
    };
    const campaignId = await c.step('campaign', { ...body, runSchedule: steady.runSchedule }, async () => id(await liCall(c, `${base}/adCampaigns`, { body })), drafts('adCampaigns'));
    return { external_id: campaignId, objective: body.objectiveType, status: 'draft', notes: [`Shown in ${places.text}.`, 'It is a draft. Add the ad and the kind of people in Campaign Manager.'], switch_on: 'Finish the draft in Campaign Manager and launch it there.' };
  },
  pause: (c, campaign) => liCall(c, `/adAccounts/${c.account.external_id}/adCampaigns/${campaign.external_id}`, { patch: true, body: { patch: { $set: { status: 'PAUSED' } } } }),
  manageUrl: (account) => `https://www.linkedin.com/campaignmanager/accounts/${account.external_id}/campaigns`,
};

module.exports = { PROVIDERS: { meta, google, tiktok, linkedin }, NAMES, SAY, AdsError, invalid, send, guard, digest, todayIn, addDays, momentOf };
