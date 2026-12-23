'use strict';

/* How a post is sent to each platform for an account that was connected by the platform's own login.
   Every driver works in the same steps:
     prepare  everything that is not public yet (upload, containers). May ask to wait and is called again later.
     commit   the one call that makes the post public. It is never repeated after an unclear answer.
     confirm  only asks the platform what happened. It never sends anything.
     link, comment
   ctx.p is the saved progress, so a slow video or a restart goes on where it stopped.
   The calls follow the official documentation, see docs/AUTOPOST.md for the pages and the dates. */

const { parseTweet } = require('../../vendor/x-text.js');
const { linkedinVersion } = require('./oauth-identity');

const MB = 1024 * 1024;
const GRAPH = 'v27.0'; // v21.0 stops on 21 January 2027
const MAX_ANSWER = 2 * MB;

class PublishError extends Error {
  /* said: the platform's own words. again: a later try can work. after: seconds to wait.
     unclear: the platform may have done it, nobody can tell from this answer. */
  constructor(code, said = '', { again = false, after = 0, unclear = false, status = 0, step = '' } = {}) {
    super(said || code);
    this.name = 'PublishError';
    Object.assign(this, { code, said: String(said || ''), again, after, unclear, status, step });
  }
}

const isImage = (f) => f.kind === 'image';
const isVideo = (f) => f.kind === 'video';
const enc = encodeURIComponent;
const str = (v) => (v === undefined || v === null ? '' : String(v));
const okId = (v) => (/^[A-Za-z0-9_:.~-]{1,200}$/.test(str(v)) ? str(v) : '');

function parseJson(text) { try { return text ? JSON.parse(text) : {}; } catch { return null; } }

async function readAnswer(res) {
  if (!res.body || typeof res.body.getReader !== 'function') return str(await res.text()).slice(0, MAX_ANSWER);
  const reader = res.body.getReader(), parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_ANSWER) { await reader.cancel().catch(() => {}); throw new PublishError('unclear_answer', 'The answer was too large.', { unclear: true }); }
    parts.push(Buffer.from(value));
  }
  return Buffer.concat(parts).toString('utf8');
}

/* The token goes only to the platform's own hosts, and never in the address. */
function hostAllowed(url, hosts) {
  let u;
  try { u = new URL(url); } catch { return false; }
  return u.protocol === 'https:' && !u.username && !u.password
    && hosts.some((h) => u.hostname === h || (h.startsWith('.') && u.hostname.endsWith(h)));
}

async function call(ctx, url, { method = 'GET', query, json, form, body, headers = {}, token = true, timeoutMs = 30000, ok = [] } = {}) {
  const driver = ctx.driver;
  if (!hostAllowed(url, driver.hosts)) throw new PublishError('refused', 'The platform gave an address OmniSocial does not trust.');
  const target = new URL(url);
  for (const [k, v] of Object.entries(query || {})) if (v !== undefined && v !== '') target.searchParams.set(k, String(v));
  const head = { Accept: 'application/json', ...(token ? { Authorization: `Bearer ${ctx.token}` } : {}), ...headers };
  let payload = body;
  if (json !== undefined) { head['Content-Type'] = 'application/json'; payload = JSON.stringify(json); }
  if (form) {
    head['Content-Type'] = 'application/x-www-form-urlencoded';
    const data = new URLSearchParams();
    for (const [k, v] of Object.entries(form)) if (v !== undefined && v !== '') data.set(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
    payload = data.toString();
  }
  let res, text;
  try {
    res = await ctx.fetchImpl(target.toString(), { method, headers: head, body: payload, redirect: 'manual', signal: AbortSignal.timeout(timeoutMs) });
    text = await readAnswer(res);
  } catch (err) {
    if (err instanceof PublishError) throw err;
    const slow = err && (err.name === 'TimeoutError' || err.name === 'AbortError');
    // Without a connection nothing was sent. Every other break is unclear.
    const never = ['ECONNREFUSED', 'ENOTFOUND', 'EAI_AGAIN', 'UND_ERR_CONNECT_TIMEOUT'].includes(err && ((err.cause && err.cause.code) || err.code));
    throw new PublishError(slow ? 'no_answer' : 'not_reached', '', { again: true, unclear: !never });
  }
  const answer = { status: res.status, headers: res.headers, data: parseJson(text) };
  if (ok.includes(res.status)) return answer;
  if (res.status < 200 || res.status > 299) {
    const err = driver.fail(answer) || plainFail(answer);
    // After a server error the platform may still have done the work.
    if (res.status >= 500 || res.status === 408) { err.unclear = true; err.again = true; }
    err.status = res.status;
    throw err;
  }
  if (answer.data === null) throw new PublishError('unclear_answer', '', { again: true, unclear: true, status: res.status });
  return answer;
}

const waitHeader = (headers) => {
  const s = Number(headers && headers.get && headers.get('retry-after'));
  return Number.isFinite(s) && s > 0 ? Math.min(86400, Math.ceil(s)) : 0;
};
function plainFail({ status, headers, data }, said = str(data && (data.message || data.detail || data.title))) {
  if (status === 401) return new PublishError('login_ended', said);
  if (status === 403) return new PublishError('permission_missing', said);
  if (status === 429) return new PublishError('limit_reached', said, { again: true, after: waitHeader(headers) || 3600 });
  if (status >= 500 || status === 408) return new PublishError('platform_down', said, { again: true });
  return new PublishError('refused', said || `The platform answered with ${status}.`);
}

/* ---------- Meta: Facebook, Instagram, Threads ---------- */
function metaFail({ status, headers, data }) {
  const e = data && data.error;
  if (!e || typeof e !== 'object') return null;
  const code = Number(e.code), sub = Number(e.error_subcode);
  const said = str(e.error_user_msg || e.message);
  if (code === 190 || code === 102 || [458, 459, 460, 463, 464, 467, 492].includes(sub)) return new PublishError('login_ended', said);
  if (code === 10 || code === 3 || (code >= 200 && code <= 299)) return new PublishError('permission_missing', said);
  if (sub === 2207042 || code === 9 && sub !== 2207027) return new PublishError('limit_reached', said, { again: true, after: 3600 });
  if (sub === 2207027 || code === 9007) return new PublishError('not_ready', said, { again: true, after: 60 });
  if ([4, 17, 32, 613].includes(code) || (code >= 80000 && code <= 80014)) return new PublishError('limit_reached', said, { again: true, after: waitHeader(headers) || 3600 });
  if (code === 506) return new PublishError('duplicate', said);
  if ([324, 352, 382, 389, 6000, 6001, 9004, 36000, 36001, 36003].includes(code) || [2207003, 2207004, 2207005, 2207009, 2207020, 2207023, 2207026, 2207052, 2207057, 2207082].includes(sub)) return new PublishError('media_refused', said);
  if (sub === 2207010) return new PublishError('text_too_long', said);
  if (e.is_transient === true || code === 1 || code === 2 || code === -1 || status >= 500) return new PublishError('platform_down', said, { again: true });
  return new PublishError('refused', said);
}

/* A container is the platform's own copy of the post before it is public. */
async function containerState(ctx, base, id, fields) {
  const { data } = await call(ctx, `${base}/${id}`, { query: { fields } });
  const state = str(data.status_code || data.status).toUpperCase().split(/[\s:]/)[0];
  const said = str(data.error_message || (data.status_code ? data.status : '')).replace(/^\w+:\s*/, '');
  return { state, said };
}

/* Instagram and Threads work the same way: one container for each file, one around them when there are several. */
async function prepareContainers(ctx, { base, account, fields, single, child, parent, text }) {
  const p = ctx.p, start = Date.parse(p.at || '');
  if (!p.at || !Number.isFinite(start) || ctx.now().getTime() - start > 23 * 3600000) { // a container ends after 24 hours
    for (const k of Object.keys(p)) delete p[k];
    p.at = ctx.now().toISOString(); p.items = [];
  }
  const make = async (form) => {
    const { data } = await call(ctx, `${base}/${account}/${ctx.driver.container}`, { method: 'POST', form });
    const id = okId(data.id);
    if (!id) throw new PublishError('unclear_answer', '', { again: true });
    return id;
  };
  const many = ctx.files.length > 1;
  if (!ctx.files.length) { if (!p.id) { p.id = await make(text()); ctx.save(); } }
  for (let i = 0; i < ctx.files.length; i++) {
    if (p.items[i]) continue;
    p.items[i] = { id: await make(await (many ? child(ctx.files[i], i) : single(ctx.files[i]))) };
    ctx.save();
  }
  const finished = async (item) => {
    if (item.ready) return true;
    const { state, said } = await containerState(ctx, base, item.id, fields);
    if (state === 'FINISHED' || state === 'PUBLISHED') { item.ready = true; ctx.save(); return true; }
    if (state === 'ERROR') { p.at = ''; throw new PublishError('media_refused', said); }
    if (state === 'EXPIRED') { p.at = ''; ctx.save(); throw new PublishError('not_ready', said, { again: true, after: 60 }); }
    return false;
  };
  const wait = () => ({ wait: ctx.files.some(isVideo) ? 60 : 5, why: 'processing' });
  let all = true;
  for (const item of p.items) if (!(await finished(item))) all = false;
  if (!all) return wait();
  if (many && !p.id) { p.id = await make(parent(p.items.map((x) => x.id))); ctx.save(); }
  if (!p.id) p.id = p.items[0].id;
  if (!p.ready) {
    const whole = { id: p.id, ready: !many && ctx.files.length > 0 };
    if (!(await finished(whole))) return wait();
    p.ready = true; ctx.save();
  }
  return null;
}

async function quota(ctx, url, fields) {
  let row;
  try { row = (await call(ctx, url, { query: { fields } })).data; } catch (err) {
    if (err.code === 'login_ended' || err.code === 'permission_missing') throw err;
    return; // the platform still checks the limit itself
  }
  row = Array.isArray(row.data) ? row.data[0] : row;
  const used = Number(row && row.quota_usage), total = Number(row && row.config && row.config.quota_total);
  if (Number.isFinite(used) && Number.isFinite(total) && total > 0 && used >= total) {
    throw new PublishError('limit_reached', '', { again: true, after: 3600 });
  }
}

const igBase = (ctx) => `https://${ctx.provider === 'instagram' ? 'graph.facebook.com' : 'graph.instagram.com'}/${GRAPH}`;
const instagram = {
  label: 'Instagram', providers: ['instagram', 'instagram-standalone'], platforms: ['Instagram', 'Instagram Standalone'],
  hosts: ['graph.facebook.com', 'graph.instagram.com'], container: 'media', fail: metaFail, daily: 100,
  scopes: { instagram: ['instagram_basic', 'instagram_content_publish'], 'instagram-standalone': ['instagram_business_basic', 'instagram_business_content_publish'] },
  commentScopes: { instagram: ['instagram_manage_comments'], 'instagram-standalone': ['instagram_business_manage_comments'] },
  options: ['alt_text', 'alt_texts', 'collaborators', 'cover_url', 'first_comment', 'graduation_strategy', 'is_trial_reel', 'location', 'made_with_ai', 'post_type', 'share_to_feed', 'thumb_offset'],
  rules: { text: 2200, media: 'needed', images: 20, videos: 20, mixed: true, imageMb: 8, imageTypes: ['image/jpeg'], videoTypes: ['video/mp4', 'video/quicktime'], videoSeconds: [3, 900], types: ['post', 'reel', 'story', 'carousel', 'video'], own: 'address' },
  check(ctx) {
    if ((ctx.text.match(/#[\p{L}\p{N}_]+/gu) || []).length > 30) return new PublishError('text_refused', '', { step: 'Instagram allows 30 hashtags. Remove some.' });
    if (ctx.type === 'story' && ctx.files.length > 1) return new PublishError('media_refused', '', { step: 'A story takes one photo or video. Make one post for each.' });
    return null;
  },
  room: (ctx) => quota(ctx, `${igBase(ctx)}/${ctx.accountId}/content_publishing_limit`, 'quota_usage,config'),
  prepare(ctx) {
    const m = ctx.meta, caption = ctx.text;
    const shared = {
      ...(Array.isArray(m.collaborators) && m.collaborators.length ? { collaborators: m.collaborators } : {}),
      ...(m.location ? { location_id: m.location } : {}), ...(m.made_with_ai ? { is_ai_generated: true } : {}),
    };
    const still = async (f) => ({ image_url: await ctx.publicUrl(f) });
    return prepareContainers(ctx, {
      base: igBase(ctx), account: ctx.accountId, fields: 'status_code,status',
      single: async (f) => (ctx.type === 'story'
        ? { media_type: 'STORIES', ...(isVideo(f) ? { video_url: await ctx.publicUrl(f) } : await still(f)) }
        : isVideo(f)
          ? { media_type: 'REELS', video_url: await ctx.publicUrl(f), caption, ...shared, share_to_feed: m.share_to_feed !== false,
            ...(m.cover_url ? { cover_url: m.cover_url } : {}), ...(m.thumb_offset ? { thumb_offset: m.thumb_offset } : {}),
            ...(m.is_trial_reel ? { trial_params: { graduation_strategy: m.graduation_strategy || 'MANUAL' } } : {}) }
          : { ...(await still(f)), caption, alt_text: f.alt, ...shared }),
      child: async (f) => ({ is_carousel_item: true, ...(isVideo(f) ? { media_type: 'VIDEO', video_url: await ctx.publicUrl(f) } : { ...(await still(f)), alt_text: f.alt }) }),
      parent: (children) => ({ media_type: 'CAROUSEL', children: children.join(','), caption, ...shared }),
    });
  },
  async commit(ctx) {
    const { data } = await call(ctx, `${igBase(ctx)}/${ctx.accountId}/media_publish`, { method: 'POST', form: { creation_id: ctx.p.id } });
    return { id: okId(data.id) };
  },
  async confirm(ctx) {
    if (!ctx.p.id) return { state: 'unknown' };
    const { state, said } = await containerState(ctx, igBase(ctx), ctx.p.id, 'status_code,status');
    if (state !== 'PUBLISHED') return { state: 'unknown', said };
    // The container does not name the post. The newest post with this caption is it.
    let id = '';
    try {
      const { data } = await call(ctx, `${igBase(ctx)}/${ctx.accountId}/media`, { query: { fields: 'id,caption,timestamp', limit: 10 } });
      const since = Date.parse(ctx.sentAt) - 120000;
      const hit = (Array.isArray(data.data) ? data.data : []).filter((x) => str(x.caption).trim() === ctx.text.trim() && Date.parse(x.timestamp) >= since);
      if (hit.length === 1) id = okId(hit[0].id);
    } catch { /* it is published, only the link is not known */ }
    return { state: 'published', id };
  },
  async link(ctx, id) { return (await call(ctx, `${igBase(ctx)}/${id}`, { query: { fields: 'permalink' } })).data.permalink; },
  async comment(ctx, id, message) { return okId((await call(ctx, `${igBase(ctx)}/${id}/comments`, { method: 'POST', form: { message } })).data.id); },
};

const THREADS = 'https://graph.threads.net/v1.0';
const threads = {
  label: 'Threads', providers: ['threads'], platforms: ['Threads'], hosts: ['graph.threads.net', 'graph.threads.com'], container: 'threads', fail: metaFail, daily: 250,
  scopes: { threads: ['threads_basic', 'threads_content_publish'] }, commentScopes: { threads: ['threads_manage_replies'] },
  options: ['alt_text', 'alt_texts', 'link_attachment', 'quote_post_id', 'reply_control', 'topic_tag', 'first_comment'],
  rules: { text: 500, media: 'allowed', images: 20, videos: 20, mixed: true, imageMb: 8, imageTypes: ['image/jpeg', 'image/png'], videoTypes: ['video/mp4', 'video/quicktime'], videoSeconds: [0, 300], types: ['post', 'text', 'video', 'carousel', 'reel'], own: 'address' },
  room: (ctx) => quota(ctx, `${THREADS}/${ctx.accountId}/threads_publishing_limit`, 'quota_usage,config'),
  prepare(ctx) {
    const m = ctx.meta, text = ctx.text;
    const shared = { ...(m.reply_control ? { reply_control: m.reply_control } : {}), ...(m.topic_tag ? { topic_tag: m.topic_tag } : {}), ...(m.quote_post_id ? { quote_post_id: m.quote_post_id } : {}) };
    const file = async (f) => (isVideo(f) ? { media_type: 'VIDEO', video_url: await ctx.publicUrl(f), alt_text: f.alt } : { media_type: 'IMAGE', image_url: await ctx.publicUrl(f), alt_text: f.alt });
    return prepareContainers(ctx, {
      base: THREADS, account: ctx.accountId, fields: 'status,error_message',
      text: () => ({ media_type: 'TEXT', text, ...shared, ...(m.link_attachment ? { link_attachment: m.link_attachment } : {}) }),
      single: async (f) => ({ ...(await file(f)), text, ...shared }),
      child: async (f) => ({ ...(await file(f)), is_carousel_item: true }),
      parent: (children) => ({ media_type: 'CAROUSEL', children: children.join(','), text, ...shared }),
    });
  },
  async commit(ctx) { return { id: okId((await call(ctx, `${THREADS}/${ctx.accountId}/threads_publish`, { method: 'POST', form: { creation_id: ctx.p.id } })).data.id) }; },
  async confirm(ctx) {
    if (!ctx.p.id) return { state: 'unknown' };
    const { state, said } = await containerState(ctx, THREADS, ctx.p.id, 'status,error_message');
    return state === 'PUBLISHED' ? { state: 'published', id: '' } : { state: 'unknown', said };
  },
  async link(ctx, id) { return (await call(ctx, `${THREADS}/${id}`, { query: { fields: 'permalink' } })).data.permalink; },
  /* The answer is a post of its own: a container first, then one public call. */
  async comment(ctx, id, text) {
    const box = okId((await call(ctx, `${THREADS}/${ctx.accountId}/threads`, { method: 'POST', form: { media_type: 'TEXT', text, reply_to_id: id } })).data.id);
    if (!box) throw new PublishError('unclear_answer');
    return okId((await call(ctx, `${THREADS}/${ctx.accountId}/threads_publish`, { method: 'POST', form: { creation_id: box } })).data.id);
  },
};

const FB = `https://graph.facebook.com/${GRAPH}`;
const fbReel = (ctx) => ctx.type === 'reel';
const facebook = {
  label: 'Facebook', providers: ['facebook'], platforms: ['Facebook Page'], hosts: ['graph.facebook.com', 'rupload.facebook.com'], fail: metaFail,
  dailyOf: (ctx) => (fbReel(ctx) ? 30 : 0),
  scopes: { facebook: ['pages_manage_posts', 'pages_read_engagement'] }, commentScopes: { facebook: ['pages_manage_engagement'] },
  options: ['first_comment', 'link', 'post_type', 'title', 'alt_text', 'alt_texts'],
  rules: { text: 63206, media: 'allowed', images: 10, videos: 1, mixed: false, imageMb: 10, imageTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/bmp', 'image/tiff'], videoTypes: ['video/mp4', 'video/quicktime'], types: ['post', 'text', 'video', 'carousel', 'reel'], reelSeconds: [3, 90], own: 'address' },
  async prepare(ctx) {
    const p = ctx.p;
    if (p.at && ctx.now().getTime() - Date.parse(p.at) > 23 * 3600000) for (const k of Object.keys(p)) delete p[k]; // unpublished photos are kept 24 hours
    p.at = p.at || ctx.now().toISOString();
    if (fbReel(ctx)) {
      if (!p.video) {
        const { data } = await call(ctx, `${FB}/${ctx.accountId}/video_reels`, { method: 'POST', form: { upload_phase: 'start' } });
        if (!okId(data.video_id)) throw new PublishError('unclear_answer', '', { again: true });
        p.video = okId(data.video_id); ctx.save();
      }
      if (!p.uploaded) {
        const { data } = await call(ctx, `https://rupload.facebook.com/video-upload/${GRAPH}/${p.video}`, { method: 'POST', token: false, timeoutMs: 120000,
          headers: { Authorization: `OAuth ${ctx.token}`, file_url: await ctx.publicUrl(ctx.files[0]) } });
        if (data.success !== true) throw new PublishError('media_refused', str(data.message));
        p.uploaded = true; ctx.save();
      }
      const s = (await call(ctx, `${FB}/${p.video}`, { query: { fields: 'status' } })).data.status || {};
      const bad = [s.uploading_phase, s.processing_phase].map((x) => x && (x.error || (Array.isArray(x.errors) && x.errors[0]))).find(Boolean);
      if (['error', 'expired', 'upload_failed'].includes(s.video_status) || bad) { p.at = '1970-01-01T00:00:00.000Z'; ctx.save(); throw new PublishError('media_refused', str(bad && bad.message)); }
      return ['upload_complete', 'processing', 'ready'].includes(s.video_status) ? null : { wait: 15, why: 'processing' };
    }
    if (ctx.files.length > 1) {
      p.photos = p.photos || [];
      for (let i = 0; i < ctx.files.length; i++) {
        if (p.photos[i]) continue;
        const { data } = await call(ctx, `${FB}/${ctx.accountId}/photos`, { method: 'POST', timeoutMs: 60000, form: { url: await ctx.publicUrl(ctx.files[i]), published: false, alt_text_custom: ctx.files[i].alt } });
        if (!okId(data.id)) throw new PublishError('unclear_answer', '', { again: true });
        p.photos[i] = okId(data.id); ctx.save();
      }
    } else if (ctx.files.length) p.url = await ctx.publicUrl(ctx.files[0]);
    return null;
  },
  async commit(ctx) {
    const p = ctx.p, message = ctx.text, at = `${FB}/${ctx.accountId}`;
    if (fbReel(ctx)) {
      const { data } = await call(ctx, `${at}/video_reels`, { method: 'POST', form: { upload_phase: 'finish', video_id: p.video, video_state: 'PUBLISHED', description: message, title: ctx.meta.title } });
      if (data.success !== true) throw new PublishError('unclear_answer', str(data.message), { unclear: true });
      p.watch = p.video; ctx.save();
      return { pending: true };
    }
    if (ctx.files.length > 1) {
      const form = { message };
      p.photos.forEach((id, i) => { form[`attached_media[${i}]`] = { media_fbid: id }; });
      return { id: okId((await call(ctx, `${at}/feed`, { method: 'POST', form })).data.id) };
    }
    const f = ctx.files[0];
    if (!f) return { id: okId((await call(ctx, `${at}/feed`, { method: 'POST', form: { message, link: ctx.meta.link } })).data.id) };
    if (isVideo(f)) {
      p.watch = okId((await call(ctx, `${at}/videos`, { method: 'POST', timeoutMs: 120000, form: { file_url: p.url, description: message, title: ctx.meta.title } })).data.id);
      ctx.save();
      return p.watch ? { pending: true } : { id: '' };
    }
    const { data } = await call(ctx, `${at}/photos`, { method: 'POST', timeoutMs: 60000, form: { url: p.url, caption: message, alt_text_custom: f.alt } });
    return { id: okId(data.post_id || data.id) };
  },
  async confirm(ctx) {
    if (!ctx.p.watch) return { state: 'unknown' };
    const { data } = await call(ctx, `${FB}/${ctx.p.watch}`, { query: { fields: 'status,permalink_url' } });
    const s = data.status || {}, out = s.publishing_phase || {};
    if (['error', 'expired', 'upload_failed'].includes(s.video_status) || out.status === 'error') return { state: 'failed', code: 'media_refused', said: str((out.error && out.error.message) || (s.processing_phase && s.processing_phase.error && s.processing_phase.error.message)) };
    const live = out.publish_status ? out.publish_status === 'published' : s.video_status === 'ready';
    return live ? { state: 'published', id: ctx.p.watch, url: fbUrl(data.permalink_url) } : { state: 'pending' };
  },
  async link(ctx, id) { return fbUrl((await call(ctx, `${FB}/${id}`, { query: { fields: 'permalink_url' } })).data.permalink_url) || `https://www.facebook.com/${id}`; },
  async comment(ctx, id, message) { return okId((await call(ctx, `${FB}/${id}/comments`, { method: 'POST', form: { message } })).data.id); },
};
const fbUrl = (v) => (/^\//.test(str(v)) ? 'https://www.facebook.com' + v : str(v));

/* ---------- LinkedIn ---------- */
const LI = 'https://api.linkedin.com/rest';
const liHead = (ctx) => ({ 'Linkedin-Version': linkedinVersion(), 'X-Restli-Protocol-Version': '2.0.0' });
const liOwner = (ctx) => (/^urn:li:/.test(ctx.accountId) ? ctx.accountId : `urn:li:${ctx.provider === 'linkedin-page' ? 'organization' : 'person'}:${ctx.accountId}`);
/* LinkedIn reads these signs as its own markup. A hashtag keeps its sign. */
const liText = (t) => t.replace(/[|{}@[\]()<>\\*_~]/g, '\\$&').replace(/#(?![\p{L}\p{N}])/gu, '\\#');
const linkedin = {
  label: 'LinkedIn', providers: ['linkedin', 'linkedin-page'], platforms: ['LinkedIn Profile', 'LinkedIn Page'], hosts: ['api.linkedin.com', 'www.linkedin.com', '.linkedin.com'],
  scopes: { linkedin: ['w_member_social'], 'linkedin-page': ['w_organization_social'] },
  options: ['alt_text', 'article_url', 'article_title', 'article_description', 'disable_reshare', 'first_comment', 'visibility', 'post_as_images_carousel'],
  rules: { text: 3000, media: 'allowed', images: 20, videos: 1, mixed: false, imageMb: 8, imageTypes: ['image/jpeg', 'image/png', 'image/gif'], videoTypes: ['video/mp4'], videoSeconds: [3, 1800], videoMb: 500, types: ['post', 'text', 'video', 'carousel'], own: 'server' },
  fail(a) {
    const said = str(a.data && a.data.message);
    if (/duplicate/i.test(said)) return new PublishError('duplicate', said);
    if (/FIELD_LENGTH_TOO_LONG/i.test(said + str(a.data && a.data.code))) return new PublishError('text_too_long', said);
    return plainFail(a, said);
  },
  async prepare(ctx) {
    const p = ctx.p, owner = liOwner(ctx), headers = liHead(ctx);
    if (p.at && ctx.now().getTime() - Date.parse(p.at) > 20 * 3600000) for (const k of Object.keys(p)) delete p[k];
    p.at = p.at || ctx.now().toISOString();
    if (ctx.files.some(isVideo)) {
      const f = ctx.files[0];
      if (!p.video) {
        const { data } = await call(ctx, `${LI}/videos?action=initializeUpload`, { method: 'POST', headers, json: { initializeUploadRequest: { owner, fileSizeBytes: f.size, uploadCaptions: false, uploadThumbnail: false } } });
        const v = data.value || {};
        if (!/^urn:li:video:/.test(str(v.video)) || !Array.isArray(v.uploadInstructions) || !v.uploadInstructions.length) throw new PublishError('unclear_answer', '', { again: true });
        Object.assign(p, { video: v.video, token: str(v.uploadToken), parts: v.uploadInstructions.map((x) => ({ url: x.uploadUrl, from: Number(x.firstByte), to: Number(x.lastByte) })), tags: [] });
        ctx.save();
      }
      for (let i = p.tags.length; i < p.parts.length; i++) {
        const { url, from, to } = p.parts[i];
        const res = await call(ctx, url, { method: 'PUT', token: false, timeoutMs: 120000, headers: { 'Content-Type': 'application/octet-stream' }, body: await ctx.read(f, from, to) });
        const tag = str(res.headers.get('etag')).replace(/^"|"$/g, '');
        if (!tag) throw new PublishError('unclear_answer', '', { again: true });
        p.tags.push(tag); ctx.save();
        if (ctx.late()) return { wait: 1, why: 'uploading' };
      }
      if (!p.done) {
        await call(ctx, `${LI}/videos?action=finalizeUpload`, { method: 'POST', headers, json: { finalizeUploadRequest: { video: p.video, uploadToken: p.token, uploadedPartIds: p.tags } } });
        p.done = true; ctx.save();
      }
      const { data } = await call(ctx, `${LI}/videos/${enc(p.video)}`, { headers });
      if (data.status === 'PROCESSING_FAILED') { p.at = '1970-01-01T00:00:00.000Z'; ctx.save(); throw new PublishError('media_refused', str(data.processingFailureReason)); }
      return data.status === 'AVAILABLE' ? null : { wait: 30, why: 'processing' };
    }
    p.images = p.images || [];
    for (let i = p.images.length; i < ctx.files.length; i++) {
      const { data } = await call(ctx, `${LI}/images?action=initializeUpload`, { method: 'POST', headers, json: { initializeUploadRequest: { owner } } });
      const v = data.value || {};
      if (!/^urn:li:image:/.test(str(v.image)) || !v.uploadUrl) throw new PublishError('unclear_answer', '', { again: true });
      await call(ctx, v.uploadUrl, { method: 'PUT', timeoutMs: 120000, headers: { 'Content-Type': 'application/octet-stream' }, body: await ctx.read(ctx.files[i]) });
      p.images.push(v.image); ctx.save();
    }
    return null;
  },
  async commit(ctx) {
    const p = ctx.p, m = ctx.meta;
    const alt = (f) => (f.alt ? { altText: f.alt } : {});
    const content = p.video ? { media: { id: p.video, ...(m.article_title ? { title: m.article_title } : {}) } }
      : ctx.files.length > 1 ? { multiImage: { images: ctx.files.map((f, i) => ({ id: p.images[i], ...alt(f) })) } }
        : ctx.files.length ? { media: { id: p.images[0], ...alt(ctx.files[0]) } }
          : m.article_url ? { article: { source: m.article_url, title: m.article_title || m.article_url, ...(m.article_description ? { description: m.article_description } : {}) } } : null;
    const res = await call(ctx, `${LI}/posts`, { method: 'POST', headers: liHead(ctx), json: {
      author: liOwner(ctx), commentary: liText(ctx.text), visibility: m.visibility || 'PUBLIC',
      distribution: { feedDistribution: 'MAIN_FEED', targetEntities: [], thirdPartyDistributionChannels: [] },
      ...(content ? { content } : {}), lifecycleState: 'PUBLISHED', isReshareDisabledByAuthor: m.disable_reshare === true,
    } });
    const id = str(res.headers.get('x-restli-id') || res.headers.get('x-linkedin-id'));
    return { id: /^urn:li:[A-Za-z]+:[A-Za-z0-9._:-]{1,128}$/.test(id) ? id : '' };
  },
  link: (ctx, id) => `https://www.linkedin.com/feed/update/${id}/`,
  async comment(ctx, id, text) {
    const res = await call(ctx, `${LI}/socialActions/${enc(id)}/comments`, { method: 'POST', headers: liHead(ctx), json: { actor: liOwner(ctx), object: id, message: { text } } });
    return okId(res.headers.get('x-restli-id') || (res.data && res.data.id));
  },
};

/* ---------- YouTube ---------- */
const YT_PART = 8 * MB; // a multiple of 256 KB
const ytTitle = (ctx) => str(ctx.post.youtube_title || ctx.meta.title || ctx.text.split('\n').find((l) => l.trim())).trim();
const youtube = {
  label: 'YouTube', providers: ['youtube'], platforms: ['YouTube'], hosts: ['www.googleapis.com', 'youtube.googleapis.com'], daily: 100, dailyFor: 'provider',
  scopes: { youtube: ['https://www.googleapis.com/auth/youtube.upload'] }, commentScopes: { youtube: ['https://www.googleapis.com/auth/youtube.force-ssl'] },
  options: ['category_id', 'default_language', 'first_comment', 'is_short', 'made_for_kids', 'made_with_ai', 'privacy', 'tags', 'title'],
  rules: { text: 5000, media: 'video', images: 0, videos: 1, mixed: false, videoTypes: ['video/mp4', 'video/quicktime', 'video/webm', 'video/x-m4v'], types: ['post', 'video', 'reel'], own: 'server' },
  check(ctx) {
    const title = ytTitle(ctx);
    if (!title) return new PublishError('text_refused', '', { step: 'Give the video a title.' });
    if ([...title].length > 100) return new PublishError('text_too_long', '', { step: 'The first line is used as the title and is longer than 100 characters. Fill in the YouTube title.' });
    if (/[<>]/.test(title + ctx.text)) return new PublishError('text_refused', '', { step: 'YouTube does not take < or > in the title or description. Remove them.' });
    return null;
  },
  fail(a) {
    const e = (a.data && a.data.error) || {}, why = str(((e.errors || [])[0] || {}).reason), said = str(e.message).replace(/<[^>]*>/g, '');
    if (['quotaExceeded', 'dailyLimitExceeded', 'uploadLimitExceeded', 'rateLimitExceeded', 'userRateLimitExceeded'].includes(why)) return new PublishError('limit_reached', said, { again: true, after: why.includes('ate') ? 600 : 6 * 3600 });
    if (why === 'youtubeSignupRequired') return new PublishError('setup_missing', said, { step: 'This Google account has no YouTube channel. Create one on YouTube, then connect it again.' });
    if (/^invalid(Title|Description|Tags)$/.test(why)) return new PublishError('text_refused', said);
    if (why === 'insufficientPermissions') return new PublishError('permission_missing', said);
    return plainFail(a, said);
  },
  /* The upload opens a session. A session makes one video at most, so asking it again after a break is safe. */
  async prepare(ctx) {
    const p = ctx.p, f = ctx.files[0], m = ctx.meta;
    if (p.session && p.size !== f.size) for (const k of Object.keys(p)) delete p[k];
    if (!p.session) {
      const res = await call(ctx, 'https://www.googleapis.com/upload/youtube/v3/videos', { method: 'POST', query: { uploadType: 'resumable', part: 'snippet,status' },
        headers: { 'X-Upload-Content-Length': String(f.size), 'X-Upload-Content-Type': f.mime },
        json: { snippet: { title: ytTitle(ctx), description: ctx.text, categoryId: str(m.category_id || '22'), ...(Array.isArray(m.tags) && m.tags.length ? { tags: m.tags } : {}), ...(m.default_language ? { defaultLanguage: m.default_language } : {}) },
          status: { privacyStatus: m.privacy || 'public', selfDeclaredMadeForKids: m.made_for_kids === true, ...(m.made_with_ai ? { containsSyntheticMedia: true } : {}) } } });
      const session = str(res.headers.get('location'));
      if (!hostAllowed(session, this.hosts)) throw new PublishError('unclear_answer', '', { again: true });
      Object.assign(p, { session, size: f.size, sent: 0 }); ctx.save();
    } else { // after a break: how much has arrived
      const now = await this.ask(ctx);
      if (now.done) { p.made = now.id; return null; } // the last part had arrived
      if (now.gone) { for (const k of Object.keys(p)) delete p[k]; ctx.save(); throw new PublishError('not_ready', '', { again: true, after: 60 }); }
      p.sent = now.sent;
    }
    // Everything except the last part. The last part makes the video, so it belongs to commit.
    while (f.size - p.sent > YT_PART) {
      const to = p.sent + YT_PART - 1;
      await call(ctx, p.session, { method: 'PUT', token: false, timeoutMs: 180000, ok: [308], headers: { 'Content-Type': f.mime, 'Content-Range': `bytes ${p.sent}-${to}/${f.size}` }, body: await ctx.read(f, p.sent, to) });
      p.sent = to + 1; ctx.save();
      if (ctx.late()) return { wait: 1, why: 'uploading' };
    }
    return null;
  },
  async ask(ctx) {
    const p = ctx.p;
    const res = await call(ctx, p.session, { method: 'PUT', token: false, ok: [308, 404, 410], headers: { 'Content-Range': `bytes */${p.size}` } });
    if (res.status === 308) { const r = /bytes=0-(\d+)/.exec(str(res.headers.get('range'))); return { sent: r ? Number(r[1]) + 1 : 0 }; }
    if (res.status === 404 || res.status === 410) return { gone: true };
    return { done: true, id: okId(res.data && res.data.id) };
  },
  async commit(ctx) {
    const p = ctx.p, f = ctx.files[0];
    if (p.made) return { id: p.made };
    const res = await call(ctx, p.session, { method: 'PUT', token: false, timeoutMs: 300000, ok: [308], headers: { 'Content-Type': f.mime, 'Content-Range': `bytes ${p.sent}-${f.size - 1}/${f.size}` }, body: await ctx.read(f, p.sent, f.size - 1) });
    if (res.status === 308) return { pending: true };
    return { id: okId(res.data && res.data.id) };
  },
  async confirm(ctx) {
    if (!ctx.p.session) return { state: 'unknown' };
    const now = await this.ask(ctx);
    if (now.done && now.id) return { state: 'published', id: now.id };
    // Not complete: YouTube has made no video, and the same session goes on where it stopped.
    if (!now.done && !now.gone) { ctx.p.sent = now.sent; return { state: 'not_sent' }; }
    return { state: 'unknown' };
  },
  link: (ctx, id) => (ctx.type === 'reel' ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`),
  async comment(ctx, id, text) {
    return okId((await call(ctx, 'https://www.googleapis.com/youtube/v3/commentThreads', { method: 'POST', query: { part: 'snippet' }, json: { snippet: { videoId: id, topLevelComment: { snippet: { textOriginal: text } } } } })).data.id);
  },
};

/* ---------- TikTok ---------- */
const TT = 'https://open.tiktokapis.com/v2/post/publish';
const TT_PART = 32 * MB;
const ttParts = (size) => (size <= 64 * MB ? { part: size, count: 1 } : { part: TT_PART, count: Math.floor(size / TT_PART) });
function tiktokFail(a) {
  const e = (a.data && a.data.error) || {}, code = str(e.code), said = str(e.message);
  if (!code || code === 'ok') return a.status >= 200 && a.status < 300 ? null : plainFail(a, said);
  if (code === 'access_token_invalid') return new PublishError('login_ended', said);
  if (code === 'scope_not_authorized' || code === 'scope_permission_missed') return new PublishError('permission_missing', said);
  if (code === 'rate_limit_exceeded') return new PublishError('limit_reached', said, { again: true, after: 120 });
  if (['spam_risk_too_many_posts', 'reached_active_user_cap', 'spam_risk_too_many_pending_share'].includes(code)) return new PublishError('limit_reached', said, { again: true, after: 6 * 3600 });
  if (code === 'unaudited_client_can_only_post_to_private_accounts') return new PublishError('setup_missing', said, { step: 'TikTok has not reviewed this app yet, so it takes private posts only. Set the privacy to "Only me", or post by hand.' });
  if (code === 'url_ownership_unverified') return new PublishError('setup_missing', said, { step: 'Add the address of the server under URL properties in the TikTok developer app.' });
  if (code === 'privacy_level_option_mismatch') return new PublishError('setup_missing', said, { step: 'This account does not offer the privacy you chose. Choose another one on the post.' });
  if (/^spam_risk/.test(code)) return new PublishError('refused', said);
  return plainFail(a, said || code);
}
async function tt(ctx, path, json) {
  const a = await call(ctx, TT + path, { method: 'POST', json });
  const err = tiktokFail(a);
  if (err) throw err;
  return a.data.data || {};
}
const tiktok = {
  label: 'TikTok', providers: ['tiktok'], platforms: ['TikTok'], hosts: ['open.tiktokapis.com', '.tiktokapis.com'], fail: tiktokFail,
  scopes: { tiktok: ['video.publish'] }, noComment: 'TikTok has no way for an app to add a comment.',
  options: ['auto_add_music', 'brand_content_toggle', 'brand_organic_toggle', 'content_posting_method', 'disable_comment', 'disable_duet', 'disable_stitch', 'photo_cover_index', 'privacy_level', 'title', 'video_cover_timestamp_ms', 'video_made_with_ai'],
  rules: { text: 2200, media: 'needed', images: 35, videos: 1, mixed: false, imageMb: 20, imageTypes: ['image/jpeg', 'image/webp'], videoTypes: ['video/mp4', 'video/quicktime', 'video/webm'], types: ['post', 'video', 'reel', 'carousel'], own: 'images' },
  check(ctx) {
    if (ctx.meta.content_posting_method === 'UPLOAD') return new PublishError('setup_missing', '', { step: 'This post is set to go to the TikTok inbox as a draft. Choose Direct post to let it go out on its own.' });
    return null;
  },
  async prepare(ctx) {
    const p = ctx.p, m = ctx.meta, f = ctx.files[0];
    if (p.at && ctx.now().getTime() - Date.parse(p.at) > 50 * 60000) for (const k of Object.keys(p)) delete p[k]; // an upload address works for one hour
    if (!p.at) {
      const who = await tt(ctx, '/creator_info/query/', {});
      const levels = Array.isArray(who.privacy_level_options) ? who.privacy_level_options : [];
      const level = m.privacy_level || 'PUBLIC_TO_EVERYONE';
      if (!levels.includes(level)) throw new PublishError('setup_missing', '', { step: m.privacy_level ? 'This account does not offer the privacy you chose. Choose another one on the post.' : 'TikTok does not let this app post publicly on this account. Set the privacy to "Only me", or post by hand.' });
      const max = Number(who.max_video_post_duration_sec);
      if (isVideo(f) && max > 0 && f.seconds > max) throw new PublishError('media_refused', '', { step: `This account can post videos up to ${max} seconds. Use a shorter video.` });
      Object.assign(p, { at: ctx.now().toISOString(), level, comment_off: who.comment_disabled === true, duet_off: who.duet_disabled === true, stitch_off: who.stitch_disabled === true }); ctx.save();
    }
    if (!isVideo(f)) { p.urls = []; for (const x of ctx.files) p.urls.push(await ctx.publicUrl(x)); return null; }
    const { part, count } = ttParts(f.size);
    if (!p.upload) {
      const data = await tt(ctx, '/video/init/', {
        post_info: { ...this.info(ctx), title: ctx.text, disable_duet: p.duet_off || m.disable_duet === true, disable_stitch: p.stitch_off || m.disable_stitch === true,
          ...(m.video_cover_timestamp_ms ? { video_cover_timestamp_ms: m.video_cover_timestamp_ms } : {}), ...(m.video_made_with_ai ? { is_aigc: true } : {}) },
        source_info: { source: 'FILE_UPLOAD', video_size: f.size, chunk_size: part, total_chunk_count: count },
      });
      if (!okId(data.publish_id) || !hostAllowed(data.upload_url, this.hosts)) throw new PublishError('unclear_answer', '', { again: true });
      Object.assign(p, { upload: data.upload_url, publish: okId(data.publish_id), part: 0 }); ctx.save();
    }
    while (p.part < count - 1) { // TikTok posts the video when the last part arrives, so that one belongs to commit
      await this.put(ctx, p.part, part, count);
      p.part++; ctx.save();
      if (ctx.late()) return { wait: 1, why: 'uploading' };
    }
    return null;
  },
  info(ctx) {
    const m = ctx.meta;
    return { privacy_level: ctx.p.level, disable_comment: ctx.p.comment_off || m.disable_comment === true, brand_content_toggle: m.brand_content_toggle === true, brand_organic_toggle: m.brand_organic_toggle === true };
  },
  async put(ctx, i, part, count) {
    const f = ctx.files[0], from = i * part, to = i === count - 1 ? f.size - 1 : from + part - 1;
    await call(ctx, ctx.p.upload, { method: 'PUT', token: false, timeoutMs: 300000, headers: { 'Content-Type': f.mime, 'Content-Range': `bytes ${from}-${to}/${f.size}` }, body: await ctx.read(f, from, to) });
  },
  async commit(ctx) {
    const p = ctx.p, f = ctx.files[0], m = ctx.meta;
    if (isVideo(f)) {
      const { part, count } = ttParts(f.size);
      await this.put(ctx, count - 1, part, count);
      return { pending: true };
    }
    const data = await tt(ctx, '/content/init/', { media_type: 'PHOTO', post_mode: 'DIRECT_POST',
      post_info: { ...this.info(ctx), title: str(m.title).slice(0, 90), description: ctx.text, auto_add_music: m.auto_add_music === true },
      source_info: { source: 'PULL_FROM_URL', photo_images: p.urls, photo_cover_index: Number(m.photo_cover_index) || 0 } });
    p.publish = okId(data.publish_id); ctx.save();
    if (!p.publish) throw new PublishError('unclear_answer', '', { unclear: true });
    return { pending: true };
  },
  async confirm(ctx) {
    if (!ctx.p.publish) return { state: 'unknown' };
    const data = await tt(ctx, '/status/fetch/', { publish_id: ctx.p.publish });
    if (data.status === 'FAILED') return { state: 'failed', code: /privacy|spam|banned/.test(str(data.fail_reason)) ? 'refused' : 'media_refused', said: str(data.fail_reason).replace(/_/g, ' ') };
    if (data.status !== 'PUBLISH_COMPLETE') return { state: 'pending' };
    const ids = data.publicaly_available_post_id || data.publicly_available_post_id || [];
    return { state: 'published', id: okId(Array.isArray(ids) ? ids[0] : ids) }; // TikTok names public posts only after its own check
  },
  link: (ctx, id) => (ctx.handle ? `https://www.tiktok.com/@${enc(ctx.handle)}/${isVideo(ctx.files[0] || {}) ? 'video' : 'photo'}/${id}` : ''),
};

/* ---------- X ---------- */
const X = 'https://api.x.com/2';
const xReset = (h) => { const t = Number(h && h.get && h.get('x-rate-limit-reset')); return Number.isFinite(t) && t > 0 ? t * 1000 : 0; };
const x = {
  label: 'X', providers: ['x'], platforms: ['X (Twitter)'], hosts: ['api.x.com', 'api.twitter.com'],
  scopes: { x: ['tweet.write', 'tweet.read', 'users.read'] }, mediaScopes: { x: ['media.write'] },
  options: ['reply_settings', 'community_id', 'first_comment', 'alt_text', 'alt_texts'],
  rules: { text: 280, media: 'allowed', images: 4, videos: 1, mixed: false, imageMb: 5, imageTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'], videoTypes: ['video/mp4', 'video/quicktime'], videoMb: 512, videoSeconds: [0, 1200], types: ['post', 'text', 'video', 'carousel', 'reel'], own: 'server' },
  textLength: (t) => parseTweet(t).weightedLength,
  fail(a) {
    const d = a.data || {}, said = str(d.detail || (d.errors && d.errors[0] && (d.errors[0].message || d.errors[0].detail)) || d.title);
    if (/duplicate content/i.test(said)) return new PublishError('duplicate', said);
    if (a.status === 402 || /credits|SpendCap|usage-capped/i.test(said + str(d.type))) return new PublishError('setup_missing', said, { step: 'The X developer account has no credits left. Add credits there.' });
    if (a.status === 429) { const at = xReset(a.headers); return new PublishError('limit_reached', said, { again: true, after: waitHeader(a.headers) || (at ? Math.max(60, Math.ceil((at - Date.now()) / 1000)) : 900) }); }
    return plainFail(a, said);
  },
  async prepare(ctx) {
    const p = ctx.p;
    if (p.at && ctx.now().getTime() - Date.parse(p.at) > 20 * 3600000) for (const k of Object.keys(p)) delete p[k]; // uploads end after 24 hours
    p.at = p.at || ctx.now().toISOString();
    p.media = p.media || [];
    for (let i = p.media.length; i < ctx.files.length; i++) {
      const f = ctx.files[i];
      if (isImage(f) && f.mime !== 'image/gif') {
        const { data } = await call(ctx, `${X}/media/upload`, { method: 'POST', timeoutMs: 120000, json: { media: (await ctx.read(f)).toString('base64'), media_category: 'tweet_image' } });
        const id = okId(data.data && data.data.id);
        if (!id) throw new PublishError('unclear_answer', '', { again: true });
        p.media.push(id); ctx.save();
        continue;
      }
      const wait = await this.big(ctx, f);
      if (wait) return wait;
      p.media.push(p.big.id); delete p.big; ctx.save();
    }
    return null;
  },
  async big(ctx, f) {
    const p = ctx.p, PART = 3 * MB;
    if (!p.big) {
      const { data } = await call(ctx, `${X}/media/upload/initialize`, { method: 'POST', json: { media_type: f.mime, total_bytes: f.size, media_category: isVideo(f) ? 'tweet_video' : 'tweet_gif' } });
      if (!okId(data.data && data.data.id)) throw new PublishError('unclear_answer', '', { again: true });
      p.big = { id: okId(data.data.id), next: 0 }; ctx.save();
    }
    while (p.big.next * PART < f.size) {
      const from = p.big.next * PART, to = Math.min(f.size, from + PART) - 1;
      await call(ctx, `${X}/media/upload/${p.big.id}/append`, { method: 'POST', timeoutMs: 120000, json: { segment_index: p.big.next, media: (await ctx.read(f, from, to)).toString('base64') } });
      p.big.next++; ctx.save();
      if (ctx.late()) return { wait: 1, why: 'uploading' };
    }
    let info;
    if (!p.big.done) {
      info = (await call(ctx, `${X}/media/upload/${p.big.id}/finalize`, { method: 'POST' })).data.data;
      p.big.done = true; ctx.save();
    } else info = (await call(ctx, `${X}/media/upload`, { query: { command: 'STATUS', media_id: p.big.id } })).data.data;
    const state = info && info.processing_info;
    if (!state || state.state === 'succeeded') return null;
    if (state.state === 'failed') { p.at = '1970-01-01T00:00:00.000Z'; ctx.save(); throw new PublishError('media_refused', str(state.error && (state.error.message || state.error.name))); }
    return { wait: Math.min(120, Math.max(1, Number(state.check_after_secs) || 5)), why: 'processing' };
  },
  async commit(ctx) {
    const m = ctx.meta;
    const { data } = await call(ctx, `${X}/tweets`, { method: 'POST', json: { text: ctx.text, ...(ctx.p.media.length ? { media: { media_ids: ctx.p.media } } : {}),
      ...(m.reply_settings && m.reply_settings !== 'everyone' ? { reply_settings: m.reply_settings } : {}), ...(m.community_id ? { community_id: m.community_id } : {}) } });
    return { id: okId(data.data && data.data.id) };
  },
  link: (ctx, id) => `https://x.com/${enc(ctx.handle || 'i')}/status/${id}`,
  async comment(ctx, id, text) { return okId(((await call(ctx, `${X}/tweets`, { method: 'POST', json: { text, reply: { in_reply_to_tweet_id: id } } })).data.data || {}).id); },
};

/* ---------- Pinterest ---------- */
const PIN = 'https://api.pinterest.com/v5';
const pinterest = {
  label: 'Pinterest', providers: ['pinterest'], platforms: ['Pinterest'], hosts: ['api.pinterest.com', '.amazonaws.com', '.pinterest.com'],
  scopes: { pinterest: ['boards:read', 'pins:read', 'pins:write'] }, noComment: 'Pinterest has no way for an app to add a comment.',
  options: ['alt_text', 'board_id', 'board_section_id', 'dominant_color', 'link', 'title'],
  rules: { text: 800, media: 'needed', images: 5, videos: 1, mixed: false, imageMb: 20, imageTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'], videoTypes: ['video/mp4', 'video/quicktime', 'video/x-m4v'], videoSeconds: [4, 900], videoMb: 200, types: ['post', 'video', 'carousel', 'reel'], own: 'images' },
  check: (ctx) => (/^\d{1,32}$/.test(str(ctx.meta.board_id)) ? null : new PublishError('setup_missing', '', { step: 'Choose the Pinterest board for this post.' })),
  fail(a) {
    const said = str(a.data && a.data.message);
    if (a.status === 404 && /board/i.test(said)) return new PublishError('setup_missing', said, { step: 'The chosen board was not found. Choose another board.' });
    if (a.status === 403 && /PINNER_DATA_ACCESS_DENIED/i.test(said)) return new PublishError('setup_missing', said, { step: 'Pinterest lets this app post for business accounts only. Turn the account into a free business account.' });
    return plainFail(a, said);
  },
  async prepare(ctx) {
    const p = ctx.p, f = ctx.files[0];
    if (!isVideo(f)) { p.urls = []; for (const i of ctx.files) p.urls.push(await ctx.publicUrl(i)); return null; }
    if (!p.media) {
      const { data } = await call(ctx, `${PIN}/media`, { method: 'POST', json: { media_type: 'video' } });
      if (!okId(data.media_id) || !data.upload_url || !data.upload_parameters) throw new PublishError('unclear_answer', '', { again: true });
      const body = new FormData();
      for (const [k, v] of Object.entries(data.upload_parameters)) body.append(k, String(v));
      body.append('file', new Blob([await ctx.read(f)], { type: f.mime }), 'video');
      await call(ctx, data.upload_url, { method: 'POST', token: false, timeoutMs: 300000, body });
      p.media = okId(data.media_id); ctx.save();
    }
    const state = str((await call(ctx, `${PIN}/media/${p.media}`)).data.status);
    if (state === 'failed') { delete p.media; ctx.save(); throw new PublishError('media_refused', ''); }
    return state === 'succeeded' ? null : { wait: 30, why: 'processing' };
  },
  async commit(ctx) {
    const p = ctx.p, m = ctx.meta;
    const source = p.media ? { source_type: 'video_id', media_id: p.media, cover_image_key_frame_time: 1 }
      : p.urls.length > 1 ? { source_type: 'multiple_image_urls', items: p.urls.map((url) => ({ url })) } : { source_type: 'image_url', url: p.urls[0] };
    const { data } = await call(ctx, `${PIN}/pins`, { method: 'POST', json: { board_id: str(m.board_id), description: ctx.text, media_source: source,
      ...(m.title ? { title: m.title } : {}), ...(m.link ? { link: m.link } : {}), ...(m.board_section_id ? { board_section_id: m.board_section_id } : {}), ...(m.dominant_color ? { dominant_color: m.dominant_color } : {}),
      ...(ctx.files[0].alt ? { alt_text: ctx.files[0].alt.slice(0, 500) } : {}) } });
    return { id: okId(data.id) };
  },
  link: (ctx, id) => `https://www.pinterest.com/pin/${id}/`,
};

const DRIVERS = Object.freeze({ facebook, instagram, linkedin, youtube, tiktok, x, threads, pinterest });
const BY_PROVIDER = new Map(Object.values(DRIVERS).flatMap((d) => d.providers.map((p) => [p, d])));
const driverFor = (provider) => BY_PROVIDER.get(String(provider || '')) || null;

module.exports = { PublishError, DRIVERS, driverFor, call, isImage, isVideo, GRAPH, liText };
