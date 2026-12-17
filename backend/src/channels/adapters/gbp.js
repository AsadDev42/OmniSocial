'use strict';

// OmniSocial Channel Adapter: Google Business Profile (PZ-013)
// OAuth2 + multiAdd location picker (`fetchLocations`), STANDARD / EVENT / OFFER
// local posts, CTA button + URL, event dates/times, offer coupon/redeem URL/terms,
// max 1 image (no video), 1,500 char summary cap, location & post analytics.
// Zero external npm dependencies; native fetch with injectable fetchImpl,
// SSRF guard, bounded response reads, and strict secret redaction.

const dns = require('node:dns');
const {
  countGraphemes,
  validatePublicHttpsUrl,
  verifyPublicDnsHost,
} = require('../../direct-publishers');

const MAX_RESPONSE_BYTES = 1024 * 1024;
const DEFAULT_TIMEOUT_MS = 15000;
const MIN_TIMEOUT_MS = 100;
const MAX_TIMEOUT_MS = 60000;

const GBP_MAX_CHARS = 1500;
const GBP_MAX_MEDIA = 1;

const GBP_TOPIC_TYPES = Object.freeze(['STANDARD', 'EVENT', 'OFFER']);
const GBP_CTA_TYPES = Object.freeze([
  'NONE',
  'BOOK',
  'ORDER',
  'SHOP',
  'LEARN_MORE',
  'SIGN_UP',
  'GET_OFFER',
  'CALL',
]);

const VIDEO_EXT_RE = /\.(?:mp4|mov|m4v|webm|avi|mkv)(?:$|[?#])/i;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^(\d{2}):(\d{2})(?::(\d{2}))?$/;
const LOCATION_NAME_RE = /^accounts\/[A-Za-z0-9_-]{1,64}\/locations\/[A-Za-z0-9_-]{1,64}$/;
const SHORT_LOC_RE = /^locations\/[A-Za-z0-9_-]{1,64}$/;
const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/;
const VISIBLE_CHAR_RE = /[^\s\p{M}\u00AD\u180E\u200B-\u200F\u202A-\u202E\u2060\u2066-\u206F\u2800\u3164\uFE0E\uFE0F\uFEFF\uFFA0\uFFF0-\uFFF8\u{E0000}-\u{E007F}]/u;

function clampTimeout(ms) {
  if (typeof ms === 'number' && Number.isFinite(ms)) {
    return Math.min(MAX_TIMEOUT_MS, Math.max(MIN_TIMEOUT_MS, Math.trunc(ms)));
  }
  return DEFAULT_TIMEOUT_MS;
}

function redactSecrets(text, secrets = []) {
  let out = String(text ?? '');
  const ordered = [...new Set(secrets.filter((s) => typeof s === 'string' && s.length >= 4))]
    .sort((a, b) => b.length - a.length);
  for (const s of ordered) {
    if (out.includes(s)) out = out.split(s).join('[redacted]');
  }
  out = out.replace(/(Bearer\s+)[A-Za-z0-9._~+/-]+=*/gi, '$1[redacted]');
  return out;
}

function parseJsonSafe(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function readResponseTextCapped(res, maxBytes = MAX_RESPONSE_BYTES) {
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
          const err = new Error('Upstream response exceeded 1 MiB limit.');
          err.code = 'response_too_large';
          throw err;
        }
        chunks.push(Buffer.from(value));
      }
    } finally {
      reader.releaseLock();
    }
    return Buffer.concat(chunks).toString('utf8');
  }
  if (res && typeof res.text === 'function') {
    const text = String(await res.text());
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      const err = new Error('Upstream response exceeded 1 MiB limit.');
      err.code = 'response_too_large';
      throw err;
    }
    return text;
  }
  if (res && typeof res.json === 'function') {
    const text = JSON.stringify(await res.json());
    if (Buffer.byteLength(text, 'utf8') > maxBytes) {
      const err = new Error('Upstream response exceeded 1 MiB limit.');
      err.code = 'response_too_large';
      throw err;
    }
    return text;
  }
  return '';
}

function classifyHttpStatus(status) {
  if (status === 401 || status === 403) return 'auth_error';
  if (status === 429) return 'rate_limited';
  if (status === 400 || status === 422) return 'validation_error';
  return 'upstream_error';
}

function resolvePostMeta(post) {
  if (!post || typeof post !== 'object') return {};
  const raw = post.platform_meta !== undefined ? post.platform_meta : post.platformMeta;
  if (!raw) return {};
  if (typeof raw === 'string') {
    const parsed = parseJsonSafe(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  }
  return typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
}

function resolveAuth(ctx) {
  const src = ctx && typeof ctx === 'object' ? ctx : {};
  const creds = (src.credentials && typeof src.credentials === 'object' ? src.credentials : null)
    || (src.config && typeof src.config === 'object' ? src.config : null)
    || (src.connection && typeof src.connection === 'object' ? src.connection : null)
    || {};
  const accessToken = [src.accessToken, src.token, creds.accessToken, creds.token]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  const refreshToken = [src.refreshToken, creds.refreshToken]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  const clientSecret = [src.clientSecret, creds.clientSecret]
    .find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  const locationName = [
    src.locationName,
    src.location_name,
    src.accountId,
    src.externalId,
    creds.locationName,
    creds.location_name,
    creds.accountId,
    creds.externalId,
  ].find((v) => typeof v === 'string' && v.trim().length > 0)?.trim() || '';
  return {
    accessToken,
    refreshToken,
    clientSecret,
    locationName,
    fetchImpl: typeof src.fetchImpl === 'function' ? src.fetchImpl : globalThis.fetch,
    lookupImpl: typeof src.lookupImpl === 'function' ? src.lookupImpl : null,
    timeoutMs: clampTimeout(src.timeoutMs),
    onBeforeSend: typeof src.onBeforeSend === 'function' ? src.onBeforeSend : null,
    secrets: [accessToken, refreshToken, clientSecret].filter(Boolean),
  };
}

function parseIsoDate(raw) {
  if (typeof raw !== 'string') return null;
  const m = DATE_RE.exec(raw.trim());
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) return null;
  return { year, month, day, ts: dt.getTime() };
}

function parseTimeOfDay(raw) {
  if (raw === undefined || raw === null || raw === '') return { ok: true, value: null };
  if (typeof raw !== 'string') return { ok: false, error: 'Event time must be formatted as HH:MM.' };
  const m = TIME_RE.exec(raw.trim());
  if (!m) return { ok: false, error: 'Event time must be formatted as HH:MM (24-hour).' };
  const hours = Number(m[1]);
  const minutes = Number(m[2]);
  const seconds = m[3] ? Number(m[3]) : 0;
  if (hours > 23 || minutes > 59 || seconds > 59) {
    return { ok: false, error: 'Event time hours/minutes out of range.' };
  }
  return { ok: true, value: { hours, minutes, seconds } };
}

async function gbpFetchJson(auth, url, { method = 'GET', body } = {}) {
  const checked = validatePublicHttpsUrl(url, { label: 'Google Business Profile API URL', maxLength: 2048 });
  if (!checked.ok) return { ok: false, code: 'ssrf_blocked', detail: checked.error };
  const effectiveLookup = auth.lookupImpl
    || (auth.fetchImpl === globalThis.fetch ? (host, opts) => dns.promises.lookup(host, opts) : null);
  if (effectiveLookup) {
    const dnsCheck = await verifyPublicDnsHost(checked.url, effectiveLookup);
    if (!dnsCheck.ok) {
      return { ok: false, code: 'ssrf_blocked', detail: `Outbound request blocked by SSRF guard: ${dnsCheck.error}` };
    }
  }
  if (auth.onBeforeSend && method !== 'GET') {
    await auth.onBeforeSend({ url: checked.url, method });
  }
  try {
    const init = {
      method,
      redirect: 'error',
      signal: AbortSignal.timeout(auth.timeoutMs),
      headers: {
        Authorization: `Bearer ${auth.accessToken}`,
        Accept: 'application/json',
      },
    };
    if (body !== undefined) {
      init.headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
    const res = await auth.fetchImpl(checked.url, init);
    const rawText = await readResponseTextCapped(res, MAX_RESPONSE_BYTES);
    const safeText = redactSecrets(rawText, auth.secrets);
    const data = parseJsonSafe(rawText);
    if (!res || !res.ok) {
      const msg = data?.error?.message || data?.error_description || safeText.slice(0, 240) || `HTTP ${res ? res.status : 0}`;
      return {
        ok: false,
        code: classifyHttpStatus(Number(res && res.status) || 0),
        status: Number(res && res.status) || 0,
        detail: `Google Business Profile API error (${res ? res.status : 0}): ${redactSecrets(msg, auth.secrets)}`,
      };
    }
    return { ok: true, status: Number(res.status) || 200, data, rawText: safeText };
  } catch (err) {
    if (err && err.code === 'response_too_large') {
      return { ok: false, code: 'invalid_response', detail: 'Google Business Profile response exceeded 1 MiB limit.' };
    }
    const timedOut = Boolean(err && (err.name === 'TimeoutError' || err.name === 'AbortError'));
    const safeMsg = redactSecrets((err && err.message) || 'Network error', auth.secrets);
    return {
      ok: false,
      code: timedOut ? 'timeout' : 'network_error',
      detail: timedOut ? `Google Business Profile request timed out after ${auth.timeoutMs}ms.` : `Google Business Profile request failed: ${safeMsg.slice(0, 240)}`,
    };
  }
}

function validatePost(post) {
  const errors = [];
  if (!post || typeof post !== 'object' || Array.isArray(post)) {
    return { ok: false, errors: ['Post object is required.'], error: 'Post object is required.' };
  }

  const meta = resolvePostMeta(post);
  const text = typeof post.text === 'string' ? post.text : '';
  if (!VISIBLE_CHAR_RE.test(text)) {
    errors.push('Google Business Profile post summary cannot be empty.');
  } else {
    const len = countGraphemes(text);
    if (len > GBP_MAX_CHARS) {
      errors.push(`Google Business Profile post exceeds ${GBP_MAX_CHARS} characters (${len}).`);
    }
  }

  const rawTopic = meta.topicType !== undefined ? meta.topicType : meta.topic_type;
  const topicType = rawTopic !== undefined && rawTopic !== null && rawTopic !== ''
    ? String(rawTopic).trim().toUpperCase()
    : 'STANDARD';
  if (!GBP_TOPIC_TYPES.includes(topicType)) {
    errors.push(`platform_meta.topicType must be one of: ${GBP_TOPIC_TYPES.join(', ')}.`);
  }

  const rawCtaType = meta.callToActionType !== undefined ? meta.callToActionType : meta.cta_type;
  const ctaType = rawCtaType !== undefined && rawCtaType !== null && rawCtaType !== ''
    ? String(rawCtaType).trim().toUpperCase()
    : 'NONE';
  if (!GBP_CTA_TYPES.includes(ctaType)) {
    errors.push(`platform_meta.callToActionType must be one of: ${GBP_CTA_TYPES.join(', ')}.`);
  }
  const rawCtaUrl = meta.callToActionUrl !== undefined ? meta.callToActionUrl : meta.cta_url;
  let ctaUrl = '';
  if (ctaType !== 'NONE' && ctaType !== 'CALL') {
    const uCheck = validatePublicHttpsUrl(rawCtaUrl, { label: 'platform_meta.callToActionUrl' });
    if (!uCheck.ok) errors.push(uCheck.error);
    else ctaUrl = uCheck.url;
  } else if (rawCtaUrl !== undefined && rawCtaUrl !== null && rawCtaUrl !== '') {
    const uCheck = validatePublicHttpsUrl(rawCtaUrl, { label: 'platform_meta.callToActionUrl' });
    if (!uCheck.ok) errors.push(uCheck.error);
    else ctaUrl = uCheck.url;
  }

  // Media validation: max 1 image, no video
  const mediaUrls = [];
  if (Array.isArray(post.mediaUrls)) {
    for (const u of post.mediaUrls) {
      if (typeof u === 'string' && u.trim()) mediaUrls.push(u.trim());
    }
  }
  const single = typeof post.mediaUrl === 'string' && post.mediaUrl.trim()
    ? post.mediaUrl.trim()
    : (typeof post.media === 'string' && post.media.trim() ? post.media.trim() : '');
  if (single && !mediaUrls.includes(single)) mediaUrls.push(single);

  if (mediaUrls.length > GBP_MAX_MEDIA) {
    errors.push(`Google Business Profile supports at most ${GBP_MAX_MEDIA} image per post.`);
  }
  let imageUrl = '';
  if (mediaUrls.length === 1) {
    const mime = String(post.mediaType || post.mediaMime || '').toLowerCase();
    if (mime.startsWith('video/') || VIDEO_EXT_RE.test(mediaUrls[0])) {
      errors.push('Google Business Profile local posts support images only (video attachments are not supported).');
    } else {
      const mCheck = validatePublicHttpsUrl(mediaUrls[0], { label: 'GBP media URL' });
      if (!mCheck.ok) errors.push(mCheck.error);
      else imageUrl = mCheck.url;
    }
  }

  // Event & Offer DTO validation
  let event = null;
  let offer = null;
  const rawEventTitle = meta.eventTitle !== undefined ? meta.eventTitle : meta.event_title;
  const rawStartDate = meta.eventStartDate !== undefined ? meta.eventStartDate : meta.event_start_date;
  const rawEndDate = meta.eventEndDate !== undefined ? meta.eventEndDate : meta.event_end_date;
  const rawStartTime = meta.eventStartTime !== undefined ? meta.eventStartTime : meta.event_start_time;
  const rawEndTime = meta.eventEndTime !== undefined ? meta.eventEndTime : meta.event_end_time;

  if (topicType === 'EVENT') {
    const title = typeof rawEventTitle === 'string' ? rawEventTitle.trim() : '';
    if (!title || CONTROL_CHARS_RE.test(title) || countGraphemes(title) > 58) {
      errors.push('platform_meta.eventTitle is required (1-58 chars) when topicType is EVENT.');
    }
    const sd = parseIsoDate(rawStartDate);
    const ed = parseIsoDate(rawEndDate);
    if (!sd) errors.push('platform_meta.eventStartDate (YYYY-MM-DD) is required when topicType is EVENT.');
    if (!ed) errors.push('platform_meta.eventEndDate (YYYY-MM-DD) is required when topicType is EVENT.');
    if (sd && ed && ed.ts < sd.ts) {
      errors.push('platform_meta.eventEndDate must be on or after eventStartDate.');
    }
    const st = parseTimeOfDay(rawStartTime);
    const et = parseTimeOfDay(rawEndTime);
    if (!st.ok) errors.push(st.error);
    if (!et.ok) errors.push(et.error);
    if (sd && ed && st.ok && et.ok) {
      event = {
        title,
        schedule: {
          startDate: { year: sd.year, month: sd.month, day: sd.day },
          endDate: { year: ed.year, month: ed.month, day: ed.day },
          ...(st.value ? { startTime: st.value } : {}),
          ...(et.value ? { endTime: et.value } : {}),
        },
      };
    }
  }

  if (topicType === 'OFFER') {
    const couponCode = typeof (meta.offerCouponCode ?? meta.offer_coupon_code) === 'string'
      ? String(meta.offerCouponCode ?? meta.offer_coupon_code).trim()
      : '';
    if (couponCode && (CONTROL_CHARS_RE.test(couponCode) || countGraphemes(couponCode) > 58)) {
      errors.push('platform_meta.offerCouponCode must be <= 58 characters without control characters.');
    }
    const rawRedeem = meta.offerRedeemUrl !== undefined ? meta.offerRedeemUrl : meta.offer_redeem_url;
    let redeemUrl = '';
    if (rawRedeem !== undefined && rawRedeem !== null && rawRedeem !== '') {
      const rCheck = validatePublicHttpsUrl(rawRedeem, { label: 'platform_meta.offerRedeemUrl' });
      if (!rCheck.ok) errors.push(rCheck.error);
      else redeemUrl = rCheck.url;
    }
    const terms = typeof (meta.offerTerms ?? meta.offer_terms) === 'string'
      ? String(meta.offerTerms ?? meta.offer_terms).trim()
      : '';
    if (terms && countGraphemes(terms) > 5000) {
      errors.push('platform_meta.offerTerms exceeds 5,000 characters.');
    }
    offer = {
      ...(couponCode ? { couponCode } : {}),
      ...(redeemUrl ? { redeemOnlineUrl: redeemUrl } : {}),
      ...(terms ? { termsConditions: terms } : {}),
    };
    // Optional validity window on OFFER posts
    if (rawEventTitle || rawStartDate || rawEndDate) {
      const sd = parseIsoDate(rawStartDate);
      const ed = parseIsoDate(rawEndDate);
      if (rawStartDate && !sd) errors.push('platform_meta.eventStartDate must be YYYY-MM-DD.');
      if (rawEndDate && !ed) errors.push('platform_meta.eventEndDate must be YYYY-MM-DD.');
      if (sd && ed && ed.ts < sd.ts) errors.push('platform_meta.eventEndDate must be on or after eventStartDate.');
      if (sd && ed) {
        event = {
          title: typeof rawEventTitle === 'string' && rawEventTitle.trim() ? rawEventTitle.trim() : 'Special Offer',
          schedule: {
            startDate: { year: sd.year, month: sd.month, day: sd.day },
            endDate: { year: ed.year, month: ed.month, day: ed.day },
          },
        };
      }
    }
  }

  const languageCode = typeof meta.languageCode === 'string' && /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})?$/.test(meta.languageCode.trim())
    ? meta.languageCode.trim()
    : 'en-US';

  if (errors.length) {
    return { ok: false, errors, error: errors[0] };
  }

  return {
    ok: true,
    errors: [],
    normalized: {
      summary: text,
      topicType,
      ctaType,
      ctaUrl,
      imageUrl,
      event,
      offer,
      languageCode,
      locationName: typeof (meta.locationName ?? meta.location_name) === 'string'
        ? String(meta.locationName ?? meta.location_name).trim()
        : '',
    },
  };
}

async function publish(ctx, post) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, state: 'failed', platform: 'gbp', code: 'auth_error', detail: 'Google Business Profile OAuth2 accessToken is required.' };
  }

  const check = validatePost(post);
  if (!check.ok) {
    return { ok: false, state: 'failed', platform: 'gbp', code: 'invalid_post', detail: check.error, errors: check.errors };
  }

  const norm = check.normalized;
  const locationName = norm.locationName || auth.locationName;
  if (!LOCATION_NAME_RE.test(locationName)) {
    return {
      ok: false,
      state: 'failed',
      platform: 'gbp',
      code: 'invalid_config',
      detail: 'Valid GBP locationName ("accounts/<id>/locations/<id>") is required.',
    };
  }

  const body = {
    languageCode: norm.languageCode,
    summary: norm.summary,
    topicType: norm.topicType,
  };
  if (norm.ctaType && norm.ctaType !== 'NONE') {
    body.callToAction = {
      actionType: norm.ctaType,
      ...(norm.ctaUrl ? { url: norm.ctaUrl } : {}),
    };
  }
  if (norm.event) {
    body.event = norm.event;
  }
  if (norm.offer && Object.keys(norm.offer).length > 0) {
    body.offer = norm.offer;
  }
  if (norm.imageUrl) {
    body.media = [{ mediaFormat: 'PHOTO', sourceUrl: norm.imageUrl }];
  }

  const url = `https://mybusiness.googleapis.com/v4/${locationName}/localPosts`;
  const res = await gbpFetchJson(auth, url, { method: 'POST', body });
  if (!res.ok) {
    return { ok: false, state: 'failed', platform: 'gbp', code: res.code, detail: res.detail };
  }

  const postName = String(res.data?.name || '').trim();
  const postUrl = typeof res.data?.searchUrl === 'string' ? res.data.searchUrl : '';
  if (!postName) {
    return { ok: false, state: 'failed', platform: 'gbp', code: 'invalid_response', detail: 'GBP API did not return a localPost resource name.' };
  }

  return {
    ok: true,
    state: 'published',
    platform: 'gbp',
    provider: 'oauth2:gbp',
    provider_post_id: postName,
    provider_post_url: postUrl,
    detail: `Published Google Business Profile ${norm.topicType} post | provider_post_id: ${postName}`,
    receipt: {
      name: postName,
      location_name: locationName,
      topic_type: norm.topicType,
      search_url: postUrl || null,
    },
  };
}

async function fetchLocations(ctx) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, platform: 'gbp', code: 'auth_error', detail: 'Google Business Profile OAuth2 accessToken is required.' };
  }

  const acctRes = await gbpFetchJson(auth, 'https://mybusinessaccountmanagement.googleapis.com/v1/accounts', { method: 'GET' });
  if (!acctRes.ok) {
    return { ok: false, platform: 'gbp', code: acctRes.code, detail: acctRes.detail };
  }

  const accounts = Array.isArray(acctRes.data?.accounts) ? acctRes.data.accounts : [];
  const locations = [];

  for (const acct of accounts) {
    const accountName = String(acct.name || '').trim();
    if (!/^accounts\/[A-Za-z0-9_-]{1,64}$/.test(accountName)) continue;
    const locUrl = `https://mybusinessbusinessinformation.googleapis.com/v1/${accountName}/locations?readMask=name,title,storeCode,websiteUri,metadata`;
    const locRes = await gbpFetchJson(auth, locUrl, { method: 'GET' });
    if (!locRes.ok) {
      return { ok: false, platform: 'gbp', code: locRes.code, detail: locRes.detail };
    }
    const list = Array.isArray(locRes.data?.locations) ? locRes.data.locations : [];
    for (const loc of list) {
      const rawLocName = String(loc.name || '').trim();
      const fullName = rawLocName.startsWith('accounts/')
        ? rawLocName
        : `${accountName}/${rawLocName}`;
      locations.push({
        id: fullName,
        locationName: fullName,
        accountName,
        accountDisplayName: String(acct.accountName || ''),
        title: String(loc.title || loc.storeCode || fullName),
        storeCode: typeof loc.storeCode === 'string' ? loc.storeCode : null,
        websiteUri: typeof loc.websiteUri === 'string' ? loc.websiteUri : null,
        mapsUri: typeof loc.metadata?.mapsUri === 'string' ? loc.metadata.mapsUri : null,
      });
    }
  }

  return { ok: true, platform: 'gbp', multiAdd: true, locations };
}

function formatGbpDate(d) {
  const yyyy = d.getUTCFullYear();
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

async function fetchAccountAnalytics(ctx, days = 30) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, platform: 'gbp', code: 'auth_error', detail: 'Google Business Profile OAuth2 accessToken is required.' };
  }
  const rawLoc = auth.locationName;
  let shortLoc = '';
  if (LOCATION_NAME_RE.test(rawLoc)) {
    shortLoc = `locations/${rawLoc.split('/').pop()}`;
  } else if (SHORT_LOC_RE.test(rawLoc)) {
    shortLoc = rawLoc;
  } else {
    return { ok: false, platform: 'gbp', code: 'invalid_config', detail: 'Valid GBP locationName is required for location analytics.' };
  }

  const periodDays = Number.isInteger(days) && days > 0 ? Math.min(days, 365) : 30;
  const end = new Date();
  const start = new Date(end.getTime() - (periodDays - 1) * 86400000);
  const metrics = [
    'BUSINESS_IMPRESSIONS_DESKTOP_MAPS',
    'BUSINESS_IMPRESSIONS_MOBILE_MAPS',
    'BUSINESS_IMPRESSIONS_DESKTOP_SEARCH',
    'BUSINESS_IMPRESSIONS_MOBILE_SEARCH',
    'WEBSITE_CLICKS',
    'CALL_CLICKS',
    'BUSINESS_DIRECTION_REQUESTS',
  ];

  const qs = new URLSearchParams();
  for (const m of metrics) qs.append('dailyMetrics', m);
  qs.set('dailyRange.start_date.year', String(start.getUTCFullYear()));
  qs.set('dailyRange.start_date.month', String(start.getUTCMonth() + 1));
  qs.set('dailyRange.start_date.day', String(start.getUTCDate()));
  qs.set('dailyRange.end_date.year', String(end.getUTCFullYear()));
  qs.set('dailyRange.end_date.month', String(end.getUTCMonth() + 1));
  qs.set('dailyRange.end_date.day', String(end.getUTCDate()));

  const url = `https://businessprofileperformance.googleapis.com/v1/${shortLoc}:fetchMultiDailyMetricsTimeSeries?${qs.toString()}`;
  const res = await gbpFetchJson(auth, url, { method: 'GET' });
  if (!res.ok) return { ok: false, platform: 'gbp', code: res.code, detail: res.detail };

  const multi = Array.isArray(res.data?.multiDailyMetricTimeSeries) ? res.data.multiDailyMetricTimeSeries : [];
  const byDate = new Map();
  let impressionsSum = null;
  let websiteClicksSum = null;
  let callClicksSum = null;
  let directionSum = null;

  for (const group of multi) {
    const dailyList = Array.isArray(group.dailyMetricTimeSeries) ? group.dailyMetricTimeSeries : [];
    for (const ts of dailyList) {
      const metricName = ts.dailyMetric;
      const points = Array.isArray(ts.timeSeries?.datedValues) ? ts.timeSeries.datedValues : [];
      for (const pt of points) {
        const val = pt.value !== undefined && pt.value !== null ? Number(pt.value) : null;
        if (val === null || !Number.isFinite(val)) continue;
        const d = pt.date
          ? `${pt.date.year}-${String(pt.date.month).padStart(2, '0')}-${String(pt.date.day).padStart(2, '0')}`
          : formatGbpDate(end);
        const row = byDate.get(d) || { date: d, impressions: 0, websiteClicks: 0, callClicks: 0, directionRequests: 0 };
        if (metricName && metricName.startsWith('BUSINESS_IMPRESSIONS_')) {
          impressionsSum = (impressionsSum ?? 0) + val;
          row.impressions += val;
        } else if (metricName === 'WEBSITE_CLICKS') {
          websiteClicksSum = (websiteClicksSum ?? 0) + val;
          row.websiteClicks += val;
        } else if (metricName === 'CALL_CLICKS') {
          callClicksSum = (callClicksSum ?? 0) + val;
          row.callClicks += val;
        } else if (metricName === 'BUSINESS_DIRECTION_REQUESTS') {
          directionSum = (directionSum ?? 0) + val;
          row.directionRequests += val;
        }
        byDate.set(d, row);
      }
    }
  }

  const clicksTotal = websiteClicksSum === null && callClicksSum === null
    ? null
    : (websiteClicksSum ?? 0) + (callClicksSum ?? 0);

  return {
    ok: true,
    platform: 'gbp',
    periodDays,
    metrics: {
      impressions: impressionsSum,
      websiteClicks: websiteClicksSum,
      callClicks: callClicksSum,
      directionRequests: directionSum,
      clicks: clicksTotal,
      followers: null,
    },
    series: [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date)),
  };
}

async function fetchPostAnalytics(ctx, releaseId) {
  const auth = resolveAuth(ctx);
  if (!auth.accessToken) {
    return { ok: false, platform: 'gbp', code: 'auth_error', detail: 'Google Business Profile OAuth2 accessToken is required.' };
  }
  const cleanRelease = String(releaseId || '').trim();
  const locationName = auth.locationName;
  if (!LOCATION_NAME_RE.test(locationName)) {
    return { ok: false, platform: 'gbp', code: 'invalid_config', detail: 'Valid GBP locationName is required for post analytics.' };
  }
  if (!cleanRelease || CONTROL_CHARS_RE.test(cleanRelease)) {
    return { ok: false, platform: 'gbp', code: 'invalid_post', detail: 'Valid GBP localPost resource name is required.' };
  }

  const fullPostName = cleanRelease.startsWith('accounts/')
    ? cleanRelease
    : `${locationName}/localPosts/${cleanRelease}`;

  const url = `https://mybusiness.googleapis.com/v4/${locationName}/localPosts:reportInsights`;
  const res = await gbpFetchJson(auth, url, {
    method: 'POST',
    body: {
      localPostNames: [fullPostName],
      basicRequest: {
        metricRequests: [{ metric: 'ALL', options: ['AGGREGATED_TOTAL'] }],
      },
    },
  });
  if (!res.ok) return { ok: false, platform: 'gbp', code: res.code, detail: res.detail };

  const entry = Array.isArray(res.data?.localPostMetrics) ? res.data.localPostMetrics[0] : null;
  const metricValues = Array.isArray(entry?.metricValues) ? entry.metricValues : [];

  let views = null;
  let clicks = null;
  for (const mv of metricValues) {
    const val = mv?.totalValue?.value !== undefined ? Number(mv.totalValue.value) : null;
    if (val === null || !Number.isFinite(val)) continue;
    if (mv.metric === 'LOCAL_POST_VIEWS_SEARCH') views = val;
    if (mv.metric === 'LOCAL_POST_ACTIONS_CALL_TO_ACTION') clicks = val;
  }

  const engagementRate = views !== null && views > 0 && clicks !== null
    ? Number(((clicks / views) * 100).toFixed(2))
    : null;

  return {
    ok: true,
    platform: 'gbp',
    releaseId: fullPostName,
    metrics: {
      impressions: views,
      views,
      clicks,
      likes: null,
      comments: null,
      shares: null,
      engagementRate,
    },
  };
}

async function triggerTool(ctx, method) {
  switch (method) {
    case 'fetchLocations':
    case 'getLocations':
      return fetchLocations(ctx);
    default:
      return { ok: false, platform: 'gbp', code: 'unsupported_tool', detail: `Unsupported GBP tool "${method}".` };
  }
}

const gbpAdapter = Object.freeze({
  id: 'gbp',
  name: 'Google Business Profile',
  label: 'Google Business Profile',
  tier: 2,
  authMode: 'oauth2',
  editorMode: 'plain',
  maxChars: GBP_MAX_CHARS,
  limits: Object.freeze({
    maxChars: GBP_MAX_CHARS,
    maxMedia: GBP_MAX_MEDIA,
    supportsVideo: false,
  }),
  requiredScopes: Object.freeze([
    'https://www.googleapis.com/auth/business.manage',
  ]),
  oauthConfig: Object.freeze({
    authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
    tokenUrl: 'https://oauth2.googleapis.com/token',
    revokeUrl: 'https://oauth2.googleapis.com/revoke',
    pkce: true,
    codeChallengeMethod: 'S256',
    multiAdd: true,
    accessType: 'offline',
    prompt: 'consent',
  }),
  platformMetaSchema: Object.freeze({
    type: 'object',
    additionalProperties: false,
    properties: {
      topicType: { type: 'string', enum: [...GBP_TOPIC_TYPES], title: 'Post Type' },
      callToActionType: { type: 'string', enum: [...GBP_CTA_TYPES], title: 'Call to Action' },
      callToActionUrl: { type: 'string', format: 'uri', maxLength: 2048, title: 'CTA URL' },
      eventTitle: { type: 'string', maxLength: 58, title: 'Event Title' },
      eventStartDate: { type: 'string', maxLength: 10, title: 'Event Start Date (YYYY-MM-DD)' },
      eventEndDate: { type: 'string', maxLength: 10, title: 'Event End Date (YYYY-MM-DD)' },
      eventStartTime: { type: 'string', maxLength: 8, title: 'Event Start Time (HH:MM)' },
      eventEndTime: { type: 'string', maxLength: 8, title: 'Event End Time (HH:MM)' },
      offerCouponCode: { type: 'string', maxLength: 58, title: 'Offer Coupon Code' },
      offerRedeemUrl: { type: 'string', format: 'uri', maxLength: 2048, title: 'Offer Redeem URL' },
      offerTerms: { type: 'string', maxLength: 5000, title: 'Offer Terms & Conditions' },
      languageCode: { type: 'string', maxLength: 16, title: 'Language Code (e.g. en-US)' },
      locationName: { type: 'string', maxLength: 160, title: 'GBP Location Resource Name' },
    },
  }),
  validatePost,
  publish,
  fetchLocations,
  triggerTool,
  fetchAccountAnalytics,
  fetchPostAnalytics,
});

module.exports = gbpAdapter;
