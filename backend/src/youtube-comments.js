'use strict';

const PATH = '/api/comments/youtube';
const VIDEO_ENDPOINT = 'https://youtube.googleapis.com/youtube/v3/videos';
const COMMENTS_ENDPOINT = 'https://youtube.googleapis.com/youtube/v3/commentThreads';
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const COMMENT_ID = /^[A-Za-z0-9_.-]{1,256}$/;
const PAGE_SIZE = 25;
const MAX_BYTES = 2 * 1024 * 1024;
const TIMEOUT_MS = 8000;

const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function config(env) {
  if (env.OMNI_YOUTUBE_COMMENTS_ENABLED !== '1') return null;
  const key = String(env.OMNI_YOUTUBE_COMMENTS_KEY || '').trim();
  const id = String(env.OMNI_YOUTUBE_COMMENTS_USER_ID || '').trim();
  const videos = String(env.OMNI_YOUTUBE_COMMENTS_VIDEO_IDS || '').split(',').map(value => value.trim());
  if (!/^[A-Za-z0-9_-]{8,200}$/.test(key) || !/^[1-9]\d{0,14}$/.test(id)
      || videos.length > 25 || !videos.every(value => VIDEO_ID.test(value))) return null;
  return { key, userId: Number(id), videos: new Set(videos) };
}

async function boundedJson(response) {
  if (!/^application\/json(?:;|$)/i.test(response.headers.get('content-type') || '')
      || Number(response.headers.get('content-length')) > MAX_BYTES || !response.body) {
    await response.body?.cancel().catch(() => {});
    throw new Error('Unexpected provider response');
  }
  const reader = response.body.getReader();
  let bytes = 0;
  const data = [];
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > MAX_BYTES) throw new Error('Provider response too large');
      data.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  return JSON.parse(Buffer.concat(data, bytes).toString('utf8'));
}

function providerError(status, response) {
  const errors = (Array.isArray(response?.error?.errors) ? response.error.errors : []);
  const has = (...reasons) => errors.some(row => reasons.includes(row?.reason));
  if (has('commentsDisabled')) return [403, 'youtube_comments_disabled', 'Comments are disabled for this video on YouTube.'];
  if (status === 429 || has('quotaExceeded', 'dailyLimitExceeded', 'rateLimitExceeded', 'userRateLimitExceeded'))
    return [429, 'youtube_comments_quota', 'YouTube’s comments quota or rate limit was reached. Try again later.'];
  if (status === 404 || has('videoNotFound'))
    return [404, 'youtube_video_unavailable', 'YouTube could not find this public video.'];
  if (status === 401 || status === 403)
    return [503, 'youtube_comments_setup', 'YouTube did not accept this server’s comments access.'];
  return [502, 'youtube_comments_upstream', 'YouTube comments could not be read. Try again or open the video on YouTube.'];
}

function commentsPage(data, videoId) {
  if (!Array.isArray(data?.items) || data.items.length > PAGE_SIZE
      || (data.nextPageToken !== undefined && typeof data.nextPageToken !== 'string')
      || Object.hasOwn(data, 'error')) throw new Error('Invalid comments page');
  const seen = new Set();
  return data.items.map(item => {
    const thread = item?.snippet;
    const comment = thread?.topLevelComment;
    const detail = comment?.snippet;
    if (thread?.videoId !== videoId || detail?.videoId !== videoId
        || typeof comment.id !== 'string' || !COMMENT_ID.test(comment.id) || seen.has(comment.id)
        || typeof detail.authorDisplayName !== 'string' || detail.authorDisplayName.length > 1000
        || typeof detail.textDisplay !== 'string' || detail.textDisplay.length > 20000
        || typeof detail.publishedAt !== 'string' || !Number.isFinite(Date.parse(detail.publishedAt))
        || !Number.isSafeInteger(thread.totalReplyCount) || thread.totalReplyCount < 0) {
      throw new Error('Invalid or mismatched comment');
    }
    seen.add(comment.id);
    return {
      id: comment.id,
      author: detail.authorDisplayName,
      text: detail.textDisplay,
      published_at: detail.publishedAt,
      reply_count: thread.totalReplyCount,
    };
  });
}

function registerYouTubeComments(app, { requireAuth, limit, env = process.env, fetchImpl = fetch } = {}) {
  const enabled = config(env);
  const fail = (res, status, code, error) => res.status(status).json({ code, error });
  // Express would otherwise forward HEAD to GET and consume provider quota.
  app.head(PATH, requireAuth, (_req, res) => res.set('Allow', 'GET').status(405).end());
  const fetchPage = (url, signal) => fetchImpl(url, {
    method: 'GET',
    headers: { 'Accept': 'application/json', 'X-Goog-Api-Key': enabled.key },
    redirect: 'error',
    signal,
  });
  const failLookup = (res, error) => {
    if (error?.name === 'TimeoutError' || error?.name === 'AbortError')
      return fail(res, 504, 'youtube_comments_timeout', 'YouTube did not respond in time. Try again.');
    return fail(res, 502, 'youtube_comments_upstream', 'YouTube comments could not be read. Try again or open the video on YouTube.');
  };
  const respondProviderFailure = async (res, response) => {
    let body;
    try { body = await boundedJson(response); } catch (err) {
      if (err?.name === 'TimeoutError' || err?.name === 'AbortError') throw err;
      /* status remains usable without a diagnostic body */
    }
    return fail(res, ...providerError(response.status, body));
  };
  app.get(PATH, requireAuth, (req, res, next) => {
    if (!enabled) return fail(res, 503, 'youtube_comments_unavailable', 'YouTube comments are not configured on this server.');
    if (Number(req.userId) !== enabled.userId)
      return fail(res, 403, 'youtube_comments_forbidden', 'This server user does not have access to YouTube comments.');
    const videoId = req.query.video_id;
    if (Object.keys(req.query).length !== 1 || typeof videoId !== 'string' || !VIDEO_ID.test(videoId))
      return fail(res, 400, 'youtube_video_id_required', 'Enter one YouTube video ID, not a URL or a channel.');
    if (!enabled.videos.has(videoId))
      return fail(res, 404, 'youtube_video_not_configured', 'This video is not configured for comments on this server.');
    next();
  }, limit, asyncRoute(async (req, res, next) => {
    // API key + video ID can be more permissive than an operator's allowlist.
    // Verify each video's current public status before requesting comments.
    const videoId = req.query.video_id;
    const url = new URL(VIDEO_ENDPOINT);
    url.search = new URLSearchParams({ id: videoId, part: 'status', fields: 'items(id,status(privacyStatus))' });
    const signal = AbortSignal.timeout(TIMEOUT_MS);
    try {
      const response = await fetchPage(url, signal);
      if (!response.ok) return await respondProviderFailure(res, response);
      const data = await boundedJson(response);
      if (!Array.isArray(data?.items) || data.items.length > 1 || Object.hasOwn(data, 'error')
          || (data.items.length && (data.items[0]?.id !== videoId || typeof data.items[0]?.status?.privacyStatus !== 'string')))
        throw new Error('Invalid video status');
      if (data.items[0]?.status.privacyStatus !== 'public')
        return fail(res, 404, 'youtube_video_unavailable', 'YouTube could not confirm a public video for this ID.');
      res.locals.youtubeCommentsSignal = signal;
      next();
    } catch (error) {
      return failLookup(res, error);
    }
  }), requireAuth, asyncRoute(async (req, res, next) => {
    const videoId = req.query.video_id;
    const url = new URL(COMMENTS_ENDPOINT);
    url.search = new URLSearchParams({
      videoId, part: 'snippet', moderationStatus: 'published', order: 'time', textFormat: 'plainText',
      maxResults: String(PAGE_SIZE),
      fields: 'nextPageToken,items(snippet(videoId,totalReplyCount,topLevelComment(id,snippet(videoId,textDisplay,authorDisplayName,publishedAt))))',
    });
    try {
      const response = await fetchPage(url, res.locals.youtubeCommentsSignal);
      if (!response.ok) return await respondProviderFailure(res, response);
      const data = await boundedJson(response);
      res.locals.youtubeComments = {
        source: 'youtube_data_api',
        scope: 'public_top_level_video_comments',
        video_id: videoId,
        video_url: 'https://www.youtube.com/watch?v=' + videoId,
        fetched_at: new Date().toISOString(),
        more_available: Boolean(data.nextPageToken),
        comments: commentsPage(data, videoId),
      };
      next();
    } catch (error) {
      return failLookup(res, error);
    }
  }), requireAuth, (_req, res) => res.json(res.locals.youtubeComments));
}

module.exports = { registerYouTubeComments };
