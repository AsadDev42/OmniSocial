'use strict';
/* Pretends to be Meta, Google Ads, TikTok and LinkedIn. It never uses the network.
   It keeps campaigns the way they do and it notes any request that would let an ad run. */
const crypto = require('node:crypto');
const assert = require('node:assert/strict');

const json = (body, status = 200, headers = {}) => new Response(body === null ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });
const DAY = 86400000;
const PLACES = [
  { name: 'Lahore', region: 'Punjab', country: 'Pakistan', code: 'PK', type: 'city', key: '101' }, { name: 'Karachi', region: 'Sindh', country: 'Pakistan', code: 'PK', type: 'city', key: '102' },
  { name: 'Lahore', region: 'Virginia', country: 'United States', code: 'US', type: 'city', key: '103' }, { name: 'Pakistan', region: '', country: 'Pakistan', code: 'PK', type: 'country', key: '104' },
  { name: 'Springfield', region: 'Illinois', country: 'United States', code: 'US', type: 'city', key: '105' }, { name: 'Springfield', region: 'Ohio', country: 'United States', code: 'US', type: 'city', key: '106' },
];

function fakeAdPlatforms({ now = Date.now } = {}) {
  const fake = { calls: [], started: [], plans: [], campaigns: { meta: [], google: [], tiktok: [], linkedin: [] }, parts: [], keys: new Map() };
  let nextId = 1000;
  const id = () => String(++nextId);
  const logins = {}, tokens = new Map(), codes = new Map();
  const account = { meta: '777001', google: '5550001111', tiktok: '7100000000000000001', linkedin: '512345678' };
  Object.assign(fake, { account, accounts: { meta: [{}], google: [{}], tiktok: [{}], linkedin: [{}] }, meta: { pages: [{ id: '901', name: 'Test Bakery' }], pixels: [], instagram: [] } });

  const mint = (platform, kind, life) => { const t = `${platform}-${kind}-${crypto.randomBytes(9).toString('hex')}`; tokens.set(t, { platform, kind, until: now() + life }); return t; };
  const valid = (t, platform, ...kinds) => { const x = tokens.get(t); return Boolean(x && x.platform === platform && kinds.includes(x.kind) && x.until > now()); };
  /** The person says yes on the page of the platform. Returns where the browser goes next. */
  fake.approve = (address, more = {}) => {
    const u = new URL(address), q = u.searchParams, back = new URL(q.get('redirect_uri'));
    const platform = { 'www.facebook.com': 'meta', 'accounts.google.com': 'google', 'business-api.tiktok.com': 'tiktok', 'www.linkedin.com': 'linkedin' }[u.hostname];
    assert.ok(platform, 'a known login page: ' + u.hostname);
    logins[platform] = Object.fromEntries(q);
    const code = `code-${platform}-${crypto.randomBytes(8).toString('hex')}`;
    codes.set(code, { platform, redirect: q.get('redirect_uri'), challenge: q.get('code_challenge') });
    back.searchParams.set('state', q.get('state'));
    if (more.deny) back.searchParams.set('error', 'access_denied');
    else back.searchParams.set(platform === 'tiktok' ? 'auth_code' : 'code', code);
    return back.href;
  };
  fake.logins = logins;
  /** The platform forgets every login of a kind, as after a changed password. */
  fake.forget = (platform, ...kinds) => { for (const [t, x] of tokens) if (x.platform === platform && (!kinds.length || kinds.includes(x.kind))) tokens.delete(t); };
  const takeCode = (code, platform) => { const c = codes.get(code); codes.delete(code); return c && c.platform === platform ? c : null; };
  let traps = [];
  /** Answers one request differently. reply 'lost': it is done, but the answer never arrives. */
  fake.trap = (match, reply) => traps.push({ match, reply });
  const add = (platform, c) => { fake.campaigns[platform].push(c); return c.id; };
  const on = (platform, what) => fake.started.push(`${platform}: ${what}`);
  const day = (back) => new Date(now() - back * DAY).toISOString().slice(0, 10);
  fake.day = day;

  const handlers = {
    'graph.facebook.com'(c) {
      const p = c.path.replace('/v27.0', ''), err = (code, message, more) => json({ error: { code, message, ...more } }, 400);
      assert.ok(c.path.startsWith('/v27.0/'), 'the checked version');
      if (p === '/oauth/access_token') {
        assert.equal(c.body.client_secret, 'meta-secret-value');
        if (c.body.grant_type === 'fb_exchange_token') return valid(c.body.fb_exchange_token, 'meta', 'short', 'long') ? json({ access_token: mint('meta', 'long', 60 * DAY), expires_in: 60 * 86400 }) : err(190, 'Session has expired');
        const code = takeCode(c.body.code, 'meta');
        return code && code.redirect === c.body.redirect_uri ? json({ access_token: mint('meta', 'short', 3600000), expires_in: 3600 }) : err(100, 'This authorization code has been used');
      }
      const token = c.headers.authorization?.slice(7);
      if (!valid(token, 'meta', 'long', 'short')) return err(190, 'Error validating access token: ' + token);
      assert.equal(c.query.appsecret_proof, crypto.createHmac('sha256', 'meta-secret-value').update(token).digest('hex'));
      const act = /^\/act_(\d+)(\/\w+)?$/.exec(p), mine = fake.accounts.meta.map((a, i) => ({ id: 'act_' + (Number(account.meta) + i), account_id: String(Number(account.meta) + i), name: 'Bakery ads ' + (i + 1), currency: 'PKR', timezone_name: 'Asia/Karachi', account_status: 1, funding_source: '55', ...a }));
      if (p === '/me/adaccounts') return json({ data: mine });
      if (p === '/search') return json({ data: PLACES.filter((x) => x.name.toLowerCase().startsWith(c.query.q.toLowerCase())).map((x) => (x.type === 'country' ? { key: x.code, name: x.name, type: 'country', country_code: x.code, country_name: x.name } : { key: x.key, name: x.name, type: x.type, country_code: x.code, country_name: x.country, region: x.region })) });
      if (c.method === 'GET') {
        assert.ok(act && mine.some((a) => a.account_id === act[1]), 'own account: ' + p);
        const list = fake.campaigns.meta.filter((x) => x.account === act[1]);
        if (!act[2]) return json(mine.find((a) => a.account_id === act[1]));
        if (act[2] === '/promote_pages') return json({ data: fake.meta.pages });
        if (act[2] === '/adspixels') return json({ data: fake.meta.pixels });
        if (act[2] === '/instagram_accounts') return json({ data: fake.meta.instagram });
        // Two pages, so reading on is tested as well.
        if (act[2] === '/campaigns') return c.query.after ? json({ data: list.slice(1) }) : json({ data: list.slice(0, 1), ...(list.length > 1 ? { paging: { cursors: { after: 'p2' }, next: 'https://example.invalid/next?access_token=x' } } : {}) });
        if (act[2] === '/insights') {
          const one = (x, share) => ({ campaign_id: x.id, spend: String(100 * share), impressions: String(1000 * share), reach: String(share === 1 ? 700 : 900), inline_link_clicks: String(10 * share), results: [{ indicator: 'actions:onsite_conversion.lead_grouped', values: [{ value: String(2 * share) }] }] });
          return json({ data: list.filter((x) => x.runs).flatMap((x) => (c.query.time_increment ? [{ ...one(x, 1), date_start: day(1), date_stop: day(1) }, { ...one(x, 1), date_start: day(2), date_stop: day(2) }] : [one(x, 2)])) });
        }
      }
      assert.equal(c.method, 'POST');
      if (c.headers['x-client-idempotent-key'] && fake.keys.has(c.headers['x-client-idempotent-key'])) return json({ id: fake.keys.get(c.headers['x-client-idempotent-key']) });
      let made;
      if (!act) {
        const x = fake.campaigns.meta.find((y) => '/' + y.id === p);
        if (!x) return err(100, 'Unsupported post request');
        if (c.body.status === 'ACTIVE' || Object.keys(c.body).length !== 1) on('meta', JSON.stringify(c.body));
        x.status = x.effective_status = c.body.status;
        return json({ success: true });
      }
      if (act[2] === '/adimages') return json({ images: { bytes: { hash: 'hash' + c.body.bytes.length } } });
      if (['/campaigns', '/adsets', '/ads'].includes(act[2]) && c.body.status !== 'PAUSED') on('meta', p);
      if (act[2] === '/campaigns') made = add('meta', { id: id(), account: act[1], name: c.body.name, objective: c.body.objective, status: c.body.status, effective_status: c.body.status, special: c.body.special_ad_categories });
      else { made = id(); fake.parts.push({ id: made, kind: act[2].slice(1), body: c.body }); }
      if (c.headers['x-client-idempotent-key']) fake.keys.set(c.headers['x-client-idempotent-key'], made);
      return json({ id: made });
    },
    'oauth2.googleapis.com'(c) {
      assert.equal(c.body.client_secret, 'google-secret-value');
      if (c.body.grant_type === 'refresh_token') return valid(c.body.refresh_token, 'google', 'refresh') ? json({ access_token: mint('google', 'access', 3600000), expires_in: 3599 }) : json({ error: 'invalid_grant', error_description: 'Token has been expired or revoked.' }, 400);
      const code = takeCode(c.body.code, 'google');
      if (!code || code.redirect !== c.body.redirect_uri || crypto.createHash('sha256').update(c.body.code_verifier || '').digest('base64url') !== code.challenge) return json({ error: 'invalid_grant' }, 400);
      return json({ access_token: mint('google', 'access', 3600000), expires_in: 3599, refresh_token: mint('google', 'refresh', 400 * DAY) });
    },
    'googleads.googleapis.com'(c) {
      const fail = (status, kind, code, message) => json({ error: { code: status, message: 'Request contains an invalid argument.', details: [{ '@type': 'GoogleAdsFailure', errors: [{ errorCode: { [kind]: code }, message }] }] } }, status);
      if (!valid(c.headers.authorization?.slice(7), 'google', 'access')) return json({ error: { code: 401, message: 'Request had invalid authentication credentials.' } }, 401);
      const p = c.path.replace('/v26', ''), mine = fake.accounts.google.map((a, i) => ({ id: String(Number(account.google) + i), descriptiveName: 'Bakery search', currencyCode: 'PKR', timeZone: 'Asia/Karachi', manager: false, status: 'ENABLED', ...a }));
      if (p === '/customers:listAccessibleCustomers') return mine.length ? json({ resourceNames: mine.map((a) => 'customers/' + a.id) }) : fail(401, 'authenticationError', 'NOT_ADS_USER', 'User has no Ads account');
      const [, customer, what] = /^\/customers\/(\d+)\/(.+)$/.exec(p), list = fake.campaigns.google;
      if (what === 'googleAds:search') {
        const q = c.body.query;
        if (/FROM customer$/.test(q)) return json({ results: [{ customer: mine.find((a) => a.id === customer) }] });
        if (/FROM customer_client/.test(q)) { assert.equal(c.headers['login-customer-id'], customer); return json({ results: [{ customerClient: { id: '5559990000', descriptiveName: 'Client shop', currencyCode: 'PKR', timeZone: 'Asia/Karachi', status: 'ENABLED' } }] }); }
        if (/FROM geo_target_constant/.test(q)) { const name = /name = '([^']+)'/.exec(q)[1]; return json({ results: PLACES.filter((x) => x.name === name).map((x) => ({ geoTargetConstant: { resourceName: 'geoTargetConstants/' + x.key, name: x.name, canonicalName: [x.name, x.region, x.type === 'country' ? '' : x.country].filter(Boolean).join(','), countryCode: x.code, targetType: x.type === 'country' ? 'Country' : 'City' } })) }); }
        if (/segments\.date/.test(q)) return json({ results: list.filter((x) => x.runs).map((x) => ({ campaign: { id: x.id }, segments: { date: day(1) }, metrics: { costMicros: '250500000', impressions: '400', clicks: '20', conversions: 1.5 } })) });
        const named = /campaign\.name = '((?:[^'\\]|\\.)+)'/.exec(q);
        return json({ results: list.filter((x) => !named || x.name === named[1].replace(/\\(.)/g, '$1')).map((x) => ({ campaign: { id: x.id, name: x.name, status: x.status, advertisingChannelType: 'SEARCH' }, campaignBudget: { amountMicros: x.budget } })) });
      }
      if (what === 'campaigns:mutate') { const u = c.body.operations[0].update; if (u.status !== 'PAUSED') on('google', JSON.stringify(u)); list.find((x) => u.resourceName.endsWith('/' + x.id)).status = u.status; return json({ results: [{ resourceName: u.resourceName }] }); }
      assert.equal(what, 'googleAds:mutate');
      const ops = c.body.mutateOperations, of = (k) => ops.filter((o) => o[k]).map((o) => o[k].create), camp = of('campaignOperation')[0];
      for (const x of [camp, ...of('adGroupOperation'), ...of('adGroupAdOperation')]) if (x.status !== 'PAUSED') on('google', JSON.stringify(x));
      if (list.some((x) => x.name === camp.name)) return fail(400, 'campaignError', 'DUPLICATE_CAMPAIGN_NAME', 'A campaign with this name exists');
      fake.plans.push(c.body);
      const made = add('google', { id: id(), name: camp.name, status: camp.status, budget: of('campaignBudgetOperation')[0].amountMicros });
      return json({ mutateOperationResponses: [{ campaignBudgetResult: { resourceName: 'customers/1/campaignBudgets/9' } }, { campaignResult: { resourceName: `customers/${customer}/campaigns/${made}` } }] });
    },
    'business-api.tiktok.com'(c) {
      const ok = (data) => json({ code: 0, message: 'OK', data }), err = (code, message) => json({ code, message, data: {} }), p = c.path.replace('/open_api', '');
      if (p.startsWith('/v2.0/oauth2/')) {
        assert.equal(c.body.secret, 'tiktok-secret-value');
        const pair = () => ok({ access_token: mint('tiktok', 'access', DAY), expires_in: 86399, refresh_token: mint('tiktok', 'refresh', 365 * DAY), refresh_token_expires_in: 31535999, advertiser_ids: [account.tiktok] });
        if (p.includes('/refresh_token/')) { if (!valid(c.body.refresh_token, 'tiktok', 'refresh')) return err(40107, 'Refresh token is invalid'); tokens.delete(c.body.refresh_token); return pair(); }
        return takeCode(c.body.auth_code, 'tiktok') ? pair() : err(40110, 'Auth code is expired');
      }
      if (!valid(c.headers['access-token'], 'tiktok', 'access')) return err(40105, 'Access token is incorrect or has been revoked');
      const mine = fake.accounts.tiktok.map((a) => ({ advertiser_id: account.tiktok, name: 'Bakery clips', currency: 'PKR', timezone: 'Etc/GMT-5', display_timezone: 'Asia/Karachi', status: 'STATUS_ENABLE', ...a })), list = fake.campaigns.tiktok, page_info = { page: 1, total_page: 1 };
      if (p === '/v1.3/oauth2/advertiser/get/') return ok({ list: mine.map((a) => ({ advertiser_id: a.advertiser_id, advertiser_name: a.name })) });
      if (p === '/v1.3/advertiser/info/') return ok({ list: mine.filter((a) => JSON.parse(c.query.advertiser_ids).includes(a.advertiser_id)) });
      if (p === '/v1.3/campaign/get/') { const f = c.query.filtering ? JSON.parse(c.query.filtering).campaign_name : ''; return ok({ list: list.filter((x) => x.campaign_name.includes(f)), page_info }); }
      if (p === '/v2.0/report/integrated/get/') {
        const dims = JSON.parse(c.query.dimensions), days = (Date.parse(c.query.end_date) - Date.parse(c.query.start_date)) / DAY + 1;
        if (dims.includes('stat_time_day')) assert.ok(days <= 30, 'at most 30 days: ' + days);
        const hit = c.query.start_date <= day(1) && c.query.end_date >= day(1);
        return ok({ list: list.filter((x) => x.runs && hit).map((x) => ({ dimensions: { campaign_id: x.campaign_id, ...(dims.includes('stat_time_day') ? { stat_time_day: day(1) + ' 00:00:00' } : {}) }, metrics: { spend: '80.25', impressions: '5000', reach: '3000', clicks: '60', conversion: '4' } })), page_info });
      }
      if (/\/campaign\/create\/$/.test(p)) {
        if (c.body.operation_status !== 'DISABLE') on('tiktok', JSON.stringify(c.body));
        fake.plans.push(c.body);
        if (p.includes('smart_plus')) { const old = list.find((x) => x.request_id === c.body.request_id); if (old) return ok({ campaign_id: old.campaign_id }); }
        const x = { ...c.body, campaign_id: id(), campaign_automation_type: p.includes('smart_plus') ? 'UPGRADED_SMART_PLUS' : 'MANUAL' };
        list.push(x); return ok({ campaign_id: x.campaign_id });
      }
      if (/\/campaign\/status\/update\/$/.test(p)) { if (c.body.operation_status !== 'DISABLE') on('tiktok', JSON.stringify(c.body)); for (const x of list) if (c.body.campaign_ids.includes(x.campaign_id)) { assert.equal(p.includes('smart_plus'), x.campaign_automation_type === 'UPGRADED_SMART_PLUS'); x.operation_status = c.body.operation_status; } return ok({}); }
      throw new Error('TikTok has no ' + p);
    },
    'www.linkedin.com'(c) {
      assert.equal(c.body.client_secret, 'linkedin-secret-value');
      const code = takeCode(c.body.code, 'linkedin');
      return code && code.redirect === c.body.redirect_uri ? json({ access_token: mint('linkedin', 'access', 60 * DAY), expires_in: 5184000 }) : json({ error: 'invalid_grant', error_description: 'The code is wrong' }, 400);
    },
    'api.linkedin.com'(c) {
      if (!valid(c.headers.authorization?.slice(7), 'linkedin', 'access')) return json({ status: 401, code: 'REVOKED_ACCESS_TOKEN', message: 'The token has been revoked' }, 401);
      assert.equal(c.headers['linkedin-version'], '202611');
      const p = c.path.replace('/rest', ''), mine = fake.accounts.linkedin.map((a) => ({ id: Number(account.linkedin), name: 'Bakery B2B', currency: 'USD', status: 'ACTIVE', servingStatuses: ['RUNNABLE'], ...a })), list = fake.campaigns.linkedin;
      const one = new RegExp(`^/adAccounts/${account.linkedin}/(adCampaigns|adCampaignGroups)(?:/(\\d+))?$`).exec(p);
      if (p === '/adAccounts') return json({ elements: mine });
      if (p === '/adAccounts/' + account.linkedin) return json(mine[0]);
      if (p === '/adTargetingEntities') return json({ elements: PLACES.filter((x) => x.name === c.query.query).map((x) => ({ urn: 'urn:li:geo:' + x.key, name: [x.name, x.region, x.type === 'country' ? '' : x.country].filter(Boolean).join(', ') })) });
      if (p === '/adAnalytics') { const d = day(1).split('-').map(Number), daily = c.query.timeGranularity === 'DAILY'; return json({ elements: list.filter((x) => x.runs).map((x) => ({ pivotValues: ['urn:li:sponsoredCampaign:' + x.id], dateRange: { start: { year: d[0], month: d[1], day: d[2] } }, costInLocalCurrency: '12.5', impressions: 300, clicks: 6, approximateMemberReach: daily ? 200 : 210 })) }); }
      assert.ok(one, 'LinkedIn has no ' + p);
      if (c.method === 'GET') return json({ elements: one[1] === 'adCampaigns' ? list : fake.parts.filter((x) => x.kind === 'group').map((x) => x.body) });
      if (one[2]) { const set = c.body.patch.$set; assert.equal(c.headers['x-restli-method'], 'PARTIAL_UPDATE'); if (set.status !== 'PAUSED') on('linkedin', JSON.stringify(set)); list.find((x) => String(x.id) === one[2]).status = set.status; return json(null, 204); }
      if (c.body.status !== 'DRAFT') on('linkedin', JSON.stringify(c.body));
      const made = id();
      if (one[1] === 'adCampaigns') list.push({ ...c.body, id: Number(made) }); else fake.parts.push({ id: made, kind: 'group', body: { ...c.body, id: Number(made) } });
      return json(null, 201, { 'x-restli-id': made });
    },
  };
  fake.fetchImpl = async (address, init = {}) => {
    const u = new URL(address), headers = Object.fromEntries(Object.entries(init.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
    assert.equal(u.protocol, 'https:'); assert.equal(init.redirect, 'error'); assert.ok(init.signal, 'every request has an end');
    let body = null;
    if (init.body) body = headers['content-type'].includes('json') ? JSON.parse(init.body) : Object.fromEntries([...new URLSearchParams(init.body)].map(([k, v]) => { try { return [k, /^[[{]|^(?:true|false)$/.test(v) ? JSON.parse(v) : v]; } catch { return [k, v]; } }));
    const call = { host: u.hostname, method: init.method || 'GET', path: u.pathname, query: Object.fromEntries(u.searchParams), headers, body };
    fake.calls.push(call);
    const handler = handlers[u.hostname];
    if (!handler) throw new Error('Not a known platform: ' + u.hostname);
    const trap = traps.find((x) => x.match(call));
    if (trap) traps = traps.filter((x) => x !== trap);
    if (trap && trap.reply === 'lost') { await handler(call); throw new TypeError('fetch failed'); }
    if (trap && trap.reply === 'down') throw new TypeError('fetch failed');
    return trap ? json(trap.reply.body, trap.reply.status || 200) : handler(call);
  };
  return fake;
}

module.exports = { fakeAdPlatforms };
