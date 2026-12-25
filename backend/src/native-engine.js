// OmniSocial native engine (2026-12-19) — Asad's own publish/analytics/inbox
// system. NO BulkPublish, no third-party publisher: every adapter below calls
// the platform's own official API with the connected account's token.
//
// Honest rules (never fake):
//  - No connected account/token  -> { ok:false, code:"not_connected" }
//  - Platform has no public API   -> { ok:false, code:"manual_route", manual:true }
//    (Facebook Group, Snapchat, Medium) — UI shows copy-post instructions.
//  - API exists but not for this op (e.g. WhatsApp inbox is webhook-only,
//    LinkedIn DM API is not public) -> { ok:false, code:"no_api" }
//  - API error -> { ok:false, code:"api_error", status, message } (token redacted)
//  - Analytics are fetched live from the platform on every call (automated,
//    never manual entry); failures are reported per platform, not hidden.
//
// Accounts map (object or Map), keyed by platform name ("Facebook Page") or
// slug ("facebook_page"): { token, handle, id, ...platformExtras }
//   Facebook Page : { token, id:pageId }
//   Instagram     : { token, id:igBusinessUserId }
//   Threads       : { token, id:threadsUserId }
//   LinkedIn *    : { token, id:personOrOrganizationId }
//   X             : { token:userOAuth2Token, id:userId, handle }
//   Bluesky       : { handle, token:appPassword } or { accessJwt, did, handle }
//   Mastodon      : { token, instanceUrl, handle }
//   Telegram      : { token:botToken, chatId|channelId }
//   Discord       : { token:botToken, channelId, guildId }
//   Pinterest     : { token, boardId }
//   Reddit        : { token, subreddit, handle, userAgent }
//   Dev.to        : { token:apiKey, handle }
//   Hashnode      : { token, publicationId, handle }
//   WordPress     : { siteUrl, username, token:appPassword }
//   WhatsApp      : { token, phoneNumberId, wabaId, defaultRecipient }
//   YouTube       : { token, channelId }   TikTok: { token }
//   Blogger       : { token, blogId }      Google Business: { token, accountId, locationId }
//   Twitch        : { token, clientId, id:broadcasterId }
// Env vars (see ENV_FALLBACK) fill any field the account object omits.
// Per-request override: if req.user.accounts is present it merges over the
// accounts given to createNativeDeps().
"use strict";

const dns = require("node:dns");
const { validatePublicHttpsUrl, verifyPublicDnsHost } = require("./direct-publishers");

const MAX_VIDEO_BYTES = 1024 * 1024 * 1024; // the same limit as the media library
const VIDEO_TIMEOUT_MS = 10 * 60 * 1000;

const PLATFORMS = [
  "Instagram", "Facebook Page", "Facebook Group", "LinkedIn Profile", "LinkedIn Page",
  "YouTube", "TikTok", "X", "Threads", "Pinterest", "Snapchat", "WhatsApp Business",
  "Telegram", "Discord", "Reddit", "Google Business Profile", "Bluesky", "Mastodon",
  "Tumblr", "WordPress", "Medium", "Dev.to", "Hashnode", "Twitch", "Blogger",
];

const MANUAL = {
  "Facebook Group": "Meta removed the Groups publishing API. Copy the caption and post manually in the group.",
  "Snapchat": "Snapchat has no public organic posting API. Post manually in the Snapchat app.",
  "Medium": "Medium closed integration tokens to new apps. Import/paste the story manually on medium.com.",
};

// platform -> { field: ENV_VAR } fallback when the account object omits it.
const ENV_FALLBACK = {
  "Facebook Page": { token: "FACEBOOK_PAGE_TOKEN", id: "FACEBOOK_PAGE_ID" },
  "Instagram": { token: "INSTAGRAM_TOKEN", id: "INSTAGRAM_USER_ID" },
  "Threads": { token: "THREADS_TOKEN", id: "THREADS_USER_ID" },
  "LinkedIn Profile": { token: "LINKEDIN_TOKEN", id: "LINKEDIN_PERSON_ID" },
  "LinkedIn Page": { token: "LINKEDIN_TOKEN", id: "LINKEDIN_ORGANIZATION_ID" },
  "X": { token: "X_ACCESS_TOKEN", id: "X_USER_ID", handle: "X_HANDLE" },
  "Bluesky": { token: "BLUESKY_APP_PASSWORD", handle: "BLUESKY_HANDLE" },
  "Mastodon": { token: "MASTODON_TOKEN", instanceUrl: "MASTODON_INSTANCE_URL", handle: "MASTODON_HANDLE" },
  "Telegram": { token: "TELEGRAM_BOT_TOKEN", chatId: "TELEGRAM_CHAT_ID" },
  "Discord": { token: "DISCORD_BOT_TOKEN", channelId: "DISCORD_CHANNEL_ID", guildId: "DISCORD_GUILD_ID" },
  "Pinterest": { token: "PINTEREST_TOKEN", boardId: "PINTEREST_BOARD_ID" },
  "Reddit": { token: "REDDIT_TOKEN", subreddit: "REDDIT_SUBREDDIT", handle: "REDDIT_USERNAME" },
  "Dev.to": { token: "DEVTO_API_KEY", handle: "DEVTO_USERNAME" },
  "Hashnode": { token: "HASHNODE_TOKEN", publicationId: "HASHNODE_PUBLICATION_ID", handle: "HASHNODE_USERNAME" },
  "WordPress": { token: "WORDPRESS_APP_PASSWORD", siteUrl: "WORDPRESS_SITE_URL", username: "WORDPRESS_USERNAME" },
  "WhatsApp Business": { token: "WHATSAPP_TOKEN", phoneNumberId: "WHATSAPP_PHONE_NUMBER_ID", wabaId: "WHATSAPP_WABA_ID" },
  "YouTube": { token: "YOUTUBE_TOKEN", channelId: "YOUTUBE_CHANNEL_ID" },
  "TikTok": { token: "TIKTOK_TOKEN" },
  "Blogger": { token: "BLOGGER_TOKEN", blogId: "BLOGGER_BLOG_ID" },
  "Google Business Profile": { token: "GOOGLE_BUSINESS_TOKEN", accountId: "GOOGLE_BUSINESS_ACCOUNT_ID", locationId: "GOOGLE_BUSINESS_LOCATION_ID" },
  "Twitch": { token: "TWITCH_TOKEN", clientId: "TWITCH_CLIENT_ID", id: "TWITCH_BROADCASTER_ID" },
};
// Shared Meta token fallback for the Meta family.
const META_TOKEN_PLATFORMS = ["Facebook Page", "Instagram", "WhatsApp Business"];

const slug = (p) => String(p || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");
const PLATFORM_BY_SLUG = Object.fromEntries(PLATFORMS.map((p) => [slug(p), p]));
const canonical = (p) => PLATFORMS.includes(p) ? p : (PLATFORM_BY_SLUG[slug(p)] || null);
const num = (v) => (v == null || v === "" || Number.isNaN(Number(v)) ? null : Number(v));
const isVideo = (u) => /\.(mp4|mov|webm|m4v)(\?|$)/i.test(String(u || ""));

function textOf(post) { return String(post?.text ?? post?.content ?? post?.caption ?? post?.body ?? ""); }
function titleOf(post) {
  if (post?.title) return String(post.title);
  const first = textOf(post).split("\n")[0].trim();
  return (first || "Untitled").slice(0, 120);
}
function mediaOf(post) {
  const m = post?.mediaUrls || post?.media || post?.images || (post?.mediaUrl ? [post.mediaUrl] : []) || [];
  return (Array.isArray(m) ? m : [m]).map((x) => (typeof x === "string" ? x : x?.url)).filter(Boolean);
}
function linkOf(post) { return post?.link || post?.url || null; }

class ApiError extends Error {
  constructor(status, message, data) { super(message); this.status = status; this.data = data; }
}

function createNativeDeps(opts = {}) {
  const baseAccounts = opts.accounts || {};
  const env = opts.env || process.env;
  // The tokens in env are the server owner's own accounts, not everybody's.
  const mayUseEnv = opts.mayUseEnv || (() => true);
  const fetchFn = opts.fetchFn || globalThis.fetch;
  const lookupImpl = opts.lookupImpl || (opts.fetchFn ? null : dns.promises.lookup);
  const timeoutMs = opts.timeoutMs ?? 20000;
  const graphVersion = opts.graphVersion || env.META_GRAPH_VERSION || "v21.0";
  const GRAPH = `https://graph.facebook.com/${graphVersion}`;
  const bskySessions = new Map(); // handle -> {accessJwt, did}

  // ---- account resolution ----
  function accountFor(platform, user) {
    const name = canonical(platform);
    if (!name) return null;
    const pick = (src) => {
      if (!src) return undefined;
      if (src instanceof Map) return src.get(name) ?? src.get(slug(name));
      return src[name] ?? src[slug(name)];
    };
    const merged = { ...(pick(baseAccounts) || {}), ...(pick(user?.accounts) || {}) };
    const own = mayUseEnv(user);
    for (const [field, envKey] of Object.entries(ENV_FALLBACK[name] || {})) {
      if (own && merged[field] == null && env[envKey]) merged[field] = env[envKey];
    }
    if (own && !merged.token && META_TOKEN_PLATFORMS.includes(name) && env.META_ACCESS_TOKEN) {
      merged.token = env.META_ACCESS_TOKEN;
    }
    // Aliases callers commonly use.
    merged.id = merged.id ?? merged.pageId ?? merged.igUserId ?? merged.userId ?? merged.authorId;
    merged.chatId = merged.chatId ?? merged.channelId ?? merged.telegramChatId;
    merged.phoneNumberId = merged.phoneNumberId ?? merged.phone_number_id;
    return merged;
  }
  const hasCreds = (a) => !!(a && (a.token || a.accessJwt || (a.username && a.token)));
  function needAccount(platform, user, extraFields = []) {
    const a = accountFor(platform, user);
    if (!hasCreds(a)) return { error: { ok: false, platform, code: "not_connected",
      message: `${platform} is not connected. Connect the account first — nothing was sent.` } };
    for (const f of extraFields) {
      if (a[f] == null || a[f] === "") return { error: { ok: false, platform, code: "not_connected",
        message: `${platform} account is missing "${f}". Reconnect the account so OmniSocial can store it.` } };
    }
    return { account: a };
  }
  const manualResult = (platform) => ({ ok: false, platform, code: "manual_route", manual: true,
    message: MANUAL[platform] });
  const noApi = (platform, message) => ({ ok: false, platform, code: "no_api", message });

  // ---- HTTP (SSRF-guarded + redirect:error) ----
  async function http(url, { method = "GET", headers = {}, body, form, rawBody } = {}, account) {
    if (typeof fetchFn !== "function") throw new ApiError(0, "No fetch implementation available");
    const v = validatePublicHttpsUrl(url, { label: "Upstream API URL" });
    if (!v.ok) throw new ApiError(400, v.error);
    if (lookupImpl) {
      const dnsCheck = await verifyPublicDnsHost(v.url, lookupImpl);
      if (!dnsCheck.ok) throw new ApiError(400, dnsCheck.error);
    }
    const init = { method, headers: { ...headers }, redirect: "error" };
    if (form) {
      init.body = new URLSearchParams(form).toString();
      init.headers["content-type"] = "application/x-www-form-urlencoded";
    } else if (rawBody !== undefined) {
      init.body = rawBody;
    } else if (body !== undefined) {
      init.body = JSON.stringify(body);
      init.headers["content-type"] = init.headers["content-type"] || "application/json";
    }
    if (timeoutMs > 0 && typeof AbortSignal !== "undefined" && AbortSignal.timeout) {
      try { init.signal = AbortSignal.timeout(timeoutMs); } catch { /* older runtime */ }
    }
    let res;
    try { res = await fetchFn(url, init); }
    catch (e) { throw new ApiError(0, `Network error: ${e?.message || e}`); }
    let data = null, text = "";
    try { text = await res.text(); } catch { /* empty body */ }
    if (text) { try { data = JSON.parse(text); } catch { data = null; } }
    const status = res.status ?? (res.ok ? 200 : 0);
    if (status < 200 || status >= 300) {
      let msg = data?.error?.message || data?.error?.error_user_msg || data?.message ||
        data?.title || data?.detail || (typeof data?.error === "string" ? data.error : null) ||
        text.slice(0, 300) || `HTTP ${status}`;
      if (account?.token) msg = String(msg).split(account.token).join("[redacted]");
      throw new ApiError(status, String(msg).slice(0, 500), data);
    }
    return { status, data, headers: res.headers };
  }
  // A video link comes from the user. Every address on the way is checked, redirects too, and the size has a limit.
  async function downloadVideo(link) {
    const tooLarge = () => new ApiError(400, "The video is larger than 1 GB.");
    let url = link, res;
    for (let hop = 0; ; hop++) {
      const v = validatePublicHttpsUrl(url, { label: "Video link" });
      if (!v.ok) throw new ApiError(400, v.error);
      if (lookupImpl) {
        const dnsCheck = await verifyPublicDnsHost(v.url, lookupImpl);
        if (!dnsCheck.ok) throw new ApiError(400, dnsCheck.error);
      }
      try { res = await fetchFn(url, { redirect: "manual", signal: AbortSignal.timeout(VIDEO_TIMEOUT_MS) }); }
      catch (e) { throw new ApiError(0, `Network error: ${e?.message || e}`); }
      const next = res.status >= 300 && res.status < 400 && res.headers?.get("location");
      if (!next) break;
      await res.body?.cancel?.().catch(() => {});
      if (hop >= 3) throw new ApiError(400, "The video link redirects too many times.");
      try { url = new URL(next, url).href; } catch { throw new ApiError(400, "The video link redirects to an address that does not work."); }
    }
    if (!res.ok) throw new ApiError(res.status || 0, `Could not download video from media URL (HTTP ${res.status})`);
    if (Number(res.headers?.get?.("content-length")) > MAX_VIDEO_BYTES) { await res.body?.cancel?.().catch(() => {}); throw tooLarge(); }
    if (!res.body?.getReader) {
      const whole = Buffer.from(await res.arrayBuffer());
      if (whole.length > MAX_VIDEO_BYTES) throw tooLarge();
      return whole;
    }
    const parts = [];
    let size = 0;
    for await (const part of res.body) {
      size += part.length;
      if (size > MAX_VIDEO_BYTES) throw tooLarge();
      parts.push(part);
    }
    return Buffer.concat(parts);
  }
  const bearer = (a) => ({ authorization: `Bearer ${a.token}` });
  const qs = (obj) => "?" + new URLSearchParams(
    Object.fromEntries(Object.entries(obj).filter(([, v]) => v != null && v !== ""))).toString();

  // Wrap an adapter so it never throws to the router; errors stay honest.
  async function run(platform, fn) {
    try { return await fn(); }
    catch (e) {
      if (e instanceof ApiError) return { ok: false, platform, code: "api_error", status: e.status, message: e.message };
      return { ok: false, platform, code: "error", message: String(e?.message || e).slice(0, 500) };
    }
  }

  // ---- Bluesky session (app password -> JWT, cached) ----
  async function bskySession(a) {
    if (a.accessJwt && a.did) return { accessJwt: a.accessJwt, did: a.did };
    if (a.handle && bskySessions.has(a.handle)) return bskySessions.get(a.handle);
    const { data } = await http("https://bsky.social/xrpc/com.atproto.server.createSession", {
      method: "POST", body: { identifier: a.handle, password: a.token } }, a);
    const s = { accessJwt: data.accessJwt, did: data.did, handle: data.handle };
    if (a.handle) bskySessions.set(a.handle, s);
    return s;
  }
  const BSKY = "https://bsky.social/xrpc";
  const bskyAuth = (s) => ({ authorization: `Bearer ${s.accessJwt}` });

  // ================= PUBLISH =================
  const publishers = {
    async "Facebook Page"(a, post) {
      const media = mediaOf(post)[0];
      const path = media && !isVideo(media) ? "photos" : "feed";
      const body = path === "photos"
        ? { url: media, caption: textOf(post) }
        : { message: textOf(post), ...(linkOf(post) ? { link: linkOf(post) } : {}) };
      const { data } = await http(`${GRAPH}/${a.id}/${path}`, { method: "POST", headers: bearer(a), body }, a);
      const id = data.post_id || data.id;
      return { ok: true, id, url: id ? `https://www.facebook.com/${id}` : null };
    },
    async "Instagram"(a, post) {
      const media = mediaOf(post)[0];
      if (!media) return { ok: false, code: "media_required",
        message: "Instagram API publishing requires an image or video URL; text-only posts are not supported by Meta." };
      const container = isVideo(media)
        ? { media_type: "REELS", video_url: media, caption: textOf(post) }
        : { image_url: media, caption: textOf(post) };
      const c = await http(`${GRAPH}/${a.id}/media`, { method: "POST", headers: bearer(a), body: container }, a);
      const p = await http(`${GRAPH}/${a.id}/media_publish`,
        { method: "POST", headers: bearer(a), body: { creation_id: c.data.id } }, a);
      return { ok: true, id: p.data.id, note: isVideo(media) ? "Reel container created; Meta processes video asynchronously — publish may need a status poll if it returns an error." : undefined };
    },
    async "Threads"(a, post) {
      const media = mediaOf(post)[0];
      const body = media
        ? (isVideo(media) ? { media_type: "VIDEO", video_url: media, text: textOf(post) }
                          : { media_type: "IMAGE", image_url: media, text: textOf(post) })
        : { media_type: "TEXT", text: textOf(post) };
      const c = await http(`https://graph.threads.net/v1.0/${a.id}/threads`,
        { method: "POST", headers: bearer(a), body }, a);
      const p = await http(`https://graph.threads.net/v1.0/${a.id}/threads_publish`,
        { method: "POST", headers: bearer(a), body: { creation_id: c.data.id } }, a);
      return { ok: true, id: p.data.id };
    },
    async "LinkedIn Profile"(a, post) { return linkedinPublish(a, post, `urn:li:person:${a.id}`); },
    async "LinkedIn Page"(a, post) { return linkedinPublish(a, post, `urn:li:organization:${a.id}`); },
    async "X"(a, post) {
      const body = { text: textOf(post) };
      const { data } = await http("https://api.x.com/2/tweets", { method: "POST", headers: bearer(a), body }, a);
      const id = data?.data?.id;
      return { ok: true, id, url: id && a.handle ? `https://x.com/${a.handle.replace(/^@/, "")}/status/${id}` : null,
        ...(mediaOf(post).length ? { warning: "Media was not attached: X media upload needs the chunked upload flow; text published only." } : {}) };
    },
    async "Bluesky"(a, post) {
      const s = await bskySession(a);
      const record = { $type: "app.bsky.feed.post", text: textOf(post), createdAt: new Date().toISOString() };
      if (linkOf(post)) record.embed = { $type: "app.bsky.embed.external",
        external: { uri: linkOf(post), title: titleOf(post), description: textOf(post).slice(0, 200) } };
      const { data } = await http(`${BSKY}/com.atproto.repo.createRecord`,
        { method: "POST", headers: bskyAuth(s),
          body: { repo: s.did, collection: "app.bsky.feed.post", record } }, a);
      const rkey = String(data.uri || "").split("/").pop();
      return { ok: true, id: data.uri, cid: data.cid,
        url: rkey && (a.handle || s.handle) ? `https://bsky.app/profile/${a.handle || s.handle}/post/${rkey}` : null,
        ...(mediaOf(post).length ? { warning: "Image embed not attached in this build; text/link published." } : {}) };
    },
    async "Mastodon"(a, post) {
      const base = (a.instanceUrl || "https://mastodon.social").replace(/\/$/, "");
      const { data } = await http(`${base}/api/v1/statuses`, { method: "POST", headers: bearer(a),
        body: { status: textOf(post), visibility: post.visibility || "public" } }, a);
      return { ok: true, id: data.id, url: data.url || null };
    },
    async "Telegram"(a, post) {
      const chatId = post.chatId || a.chatId || (a.handle ? (a.handle.startsWith("@") ? a.handle : "@" + a.handle) : null);
      if (!chatId) return { ok: false, code: "not_connected",
        message: "Telegram account needs chatId/channelId (bot must be admin of that channel/group)." };
      const media = mediaOf(post)[0];
      const method = media && !isVideo(media) ? "sendPhoto" : media ? "sendVideo" : "sendMessage";
      const body = method === "sendMessage"
        ? { chat_id: chatId, text: textOf(post) }
        : { chat_id: chatId, [method === "sendPhoto" ? "photo" : "video"]: media, caption: textOf(post) };
      const { data } = await http(`https://api.telegram.org/bot${a.token}/${method}`,
        { method: "POST", body }, a);
      if (data.ok === false) throw new ApiError(400, data.description || "Telegram API error", data);
      return { ok: true, id: data.result?.message_id, chatId: data.result?.chat?.id };
    },
    async "Discord"(a, post) {
      const channelId = post.channelId || a.channelId;
      if (!channelId) return { ok: false, code: "not_connected",
        message: "Discord account needs channelId (bot must be in that server/channel)." };
      const media = mediaOf(post)[0];
      const body = { content: textOf(post).slice(0, 2000) };
      if (media || linkOf(post)) body.embeds = [{ ...(linkOf(post) ? { url: linkOf(post) } : {}),
        ...(media && !isVideo(media) ? { image: { url: media } } : {}) }];
      const { data } = await http(`https://discord.com/api/v10/channels/${channelId}/messages`,
        { method: "POST", headers: { authorization: `Bot ${a.token}` }, body }, a);
      return { ok: true, id: data.id, channelId: data.channel_id };
    },
    async "Pinterest"(a, post) {
      const media = mediaOf(post)[0];
      const boardId = post.boardId || a.boardId;
      if (!boardId) return { ok: false, code: "not_connected", message: "Pinterest account needs boardId." };
      if (!media) return { ok: false, code: "media_required", message: "Pinterest pins require an image/video URL." };
      const { data } = await http("https://api.pinterest.com/v5/pins", { method: "POST", headers: bearer(a),
        body: { board_id: boardId, title: titleOf(post).slice(0, 100), description: textOf(post).slice(0, 800),
          ...(linkOf(post) ? { link: linkOf(post) } : {}),
          media_source: { source_type: "image_url", url: media } } }, a);
      return { ok: true, id: data.id, url: data.id ? `https://www.pinterest.com/pin/${data.id}/` : null };
    },
    async "Reddit"(a, post) {
      const sr = (post.subreddit || a.subreddit || "").replace(/^r\//, "");
      if (!sr) return { ok: false, code: "not_connected", message: "Reddit account needs a target subreddit." };
      const form = { sr, title: titleOf(post).slice(0, 300), api_type: "json",
        kind: linkOf(post) ? "link" : "self",
        ...(linkOf(post) ? { url: linkOf(post) } : { text: textOf(post) }) };
      const { data } = await http("https://oauth.reddit.com/api/submit", { method: "POST", form,
        headers: { ...bearer(a), "user-agent": a.userAgent || env.REDDIT_USER_AGENT || "OmniSocial/1.0 (native publisher)" } }, a);
      const errors = data?.json?.errors;
      if (errors?.length) throw new ApiError(400, errors.map((e) => e.join(": ")).join("; "), data);
      return { ok: true, id: data?.json?.data?.id, url: data?.json?.data?.url || null };
    },
    async "Dev.to"(a, post) {
      const { data } = await http("https://dev.to/api/articles", { method: "POST",
        headers: { "api-key": a.token },
        body: { article: { title: titleOf(post), body_markdown: post.markdown || textOf(post),
          published: post.published !== false, tags: post.tags || [],
          ...(mediaOf(post)[0] ? { main_image: mediaOf(post)[0] } : {}) } } }, a);
      return { ok: true, id: data.id, url: data.url || null };
    },
    async "Hashnode"(a, post) {
      if (!a.publicationId) return { ok: false, code: "not_connected", message: "Hashnode account needs publicationId." };
      const { data } = await http("https://gql.hashnode.com", { method: "POST",
        headers: { authorization: a.token },
        body: { query: "mutation Publish($input: PublishPostInput!) { publishPost(input: $input) { post { id slug url } } }",
          variables: { input: { title: titleOf(post), contentMarkdown: post.markdown || textOf(post),
            publicationId: a.publicationId, ...(post.tags?.length ? { tags: post.tags } : {}) } } } }, a);
      if (data.errors?.length) throw new ApiError(400, data.errors.map((e) => e.message).join("; "), data);
      const p = data.data?.publishPost?.post;
      return { ok: true, id: p?.id, url: p?.url || null };
    },
    async "WordPress"(a, post) {
      if (!a.siteUrl || !a.username) return { ok: false, code: "not_connected",
        message: "WordPress account needs siteUrl + username + application password." };
      const site = a.siteUrl.replace(/\/$/, "");
      const { data } = await http(`${site}/wp-json/wp/v2/posts`, { method: "POST",
        headers: { authorization: "Basic " + Buffer.from(`${a.username}:${a.token}`).toString("base64") },
        body: { title: titleOf(post), content: post.html || textOf(post),
          status: post.published === false ? "draft" : "publish" } }, a);
      return { ok: true, id: data.id, url: data.link || null };
    },
    async "WhatsApp Business"(a, post) {
      // WhatsApp has no feed post: "publish" = send to a recipient (or template broadcast target).
      const to = post.to || post.recipient || a.defaultRecipient;
      if (!to && !post.template) return { ok: false, code: "recipient_required",
        message: "WhatsApp has no public feed. Give a recipient number (post.to) or a template to send." };
      return whatsappSend(a, to, post);
    },
    async "YouTube"(a, post) {
      const media = mediaOf(post).find(isVideo) || mediaOf(post)[0];
      if (!media) return { ok: false, code: "media_required", message: "YouTube publishing requires a video URL to upload." };
      // Fetch the video bytes, then multipart upload (fine for typical Shorts/clips).
      const bytes = await downloadVideo(media);
      const meta = { snippet: { title: titleOf(post).slice(0, 100), description: textOf(post),
          tags: post.tags || [], categoryId: post.categoryId || "22" },
        status: { privacyStatus: post.privacy || "public", selfDeclaredMadeForKids: false } };
      const boundary = "omnisocial_" + Date.now();
      const rawBody = Buffer.concat([
        Buffer.from(`--${boundary}\r\ncontent-type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${boundary}\r\ncontent-type: video/*\r\n\r\n`),
        bytes, Buffer.from(`\r\n--${boundary}--`)]);
      const { data } = await http("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=multipart&part=snippet,status",
        { method: "POST", headers: { ...bearer(a), "content-type": `multipart/related; boundary=${boundary}` }, rawBody }, a);
      return { ok: true, id: data.id, url: data.id ? `https://youtu.be/${data.id}` : null };
    },
    async "TikTok"(a, post) {
      const media = mediaOf(post).find(isVideo);
      if (!media) return { ok: false, code: "media_required", message: "TikTok publishing requires a video URL (PULL_FROM_URL)." };
      const { data } = await http("https://open.tiktokapis.com/v2/post/publish/video/init/", {
        method: "POST", headers: bearer(a),
        body: { post_info: { title: textOf(post).slice(0, 2200), privacy_level: post.privacy || "PUBLIC_TO_EVERYONE" },
          source_info: { source: "PULL_FROM_URL", video_url: media } } }, a);
      if (data.error && data.error.code !== "ok") throw new ApiError(400, data.error.message || data.error.code, data);
      return { ok: true, id: data.data?.publish_id, status: "processing",
        note: "TikTok accepted the video for processing; unaudited apps post private-only until TikTok audit passes." };
    },
    async "Blogger"(a, post) {
      if (!a.blogId) return { ok: false, code: "not_connected", message: "Blogger account needs blogId." };
      const { data } = await http(`https://www.googleapis.com/blogger/v3/blogs/${a.blogId}/posts`,
        { method: "POST", headers: bearer(a),
          body: { title: titleOf(post), content: post.html || textOf(post), labels: post.tags || [] } }, a);
      return { ok: true, id: data.id, url: data.url || null };
    },
    async "Google Business Profile"(a, post) {
      if (!a.accountId || !a.locationId) return { ok: false, code: "not_connected",
        message: "Google Business account needs accountId + locationId." };
      const media = mediaOf(post)[0];
      const { data } = await http(
        `https://mybusiness.googleapis.com/v4/accounts/${a.accountId}/locations/${a.locationId}/localPosts`,
        { method: "POST", headers: bearer(a),
          body: { languageCode: post.language || "en", summary: textOf(post).slice(0, 1500), topicType: "STANDARD",
            ...(media ? { media: [{ mediaFormat: isVideo(media) ? "VIDEO" : "PHOTO", sourceUrl: media }] } : {}),
            ...(linkOf(post) ? { callToAction: { actionType: "LEARN_MORE", url: linkOf(post) } } : {}) } }, a);
      return { ok: true, id: data.name, url: data.searchUrl || null };
    },
    // Twitch is live-streaming, not posts; Tumblr needs OAuth 1.0a signing.
    async "Twitch"() { return noApi("Twitch", "Twitch has no post-publishing API (live streaming only). Analytics are available."); },
    async "Tumblr"() { return noApi("Tumblr", "Tumblr publishing needs OAuth 1.0a request signing, not yet in the native engine."); },
  };
  async function linkedinPublish(a, post, author) {
    const body = { author, commentary: textOf(post), visibility: "PUBLIC",
      distribution: { feedDistribution: "MAIN_FEED", targetEntities: [], thirdPartyDistributionChannels: [] },
      lifecycleState: "PUBLISHED", isReshareDisabledByAuthor: false };
    if (linkOf(post)) body.content = { article: { source: linkOf(post), title: titleOf(post) } };
    const { data, headers } = await http("https://api.linkedin.com/rest/posts", { method: "POST",
      headers: { ...bearer(a), "linkedin-version": env.LINKEDIN_VERSION || "202405",
        "x-restli-protocol-version": "2.0.0" }, body }, a);
    const id = headers?.get?.("x-restli-id") || data?.id || null;
    return { ok: true, id, url: id ? `https://www.linkedin.com/feed/update/${id}/` : null,
      ...(mediaOf(post).length && !linkOf(post) ? { warning: "Media not attached: LinkedIn image/video needs the separate upload registration flow." } : {}) };
  }
  async function whatsappSend(a, to, post) {
    if (!a.phoneNumberId) return { ok: false, code: "not_connected",
      message: "WhatsApp account needs phoneNumberId (Meta WhatsApp Business API)." };
    const body = post.template
      ? { messaging_product: "whatsapp", to, type: "template",
          template: { name: post.template.name, language: { code: post.template.language || "en_US" },
            ...(post.template.components ? { components: post.template.components } : {}) } }
      : { messaging_product: "whatsapp", to, type: "text", text: { body: textOf(post) } };
    const { data } = await http(`${GRAPH}/${a.phoneNumberId}/messages`,
      { method: "POST", headers: bearer(a), body }, a);
    return { ok: true, id: data.messages?.[0]?.id, to };
  }

  const PUBLISH_NEEDS_ID = ["Facebook Page", "Instagram", "Threads", "LinkedIn Profile", "LinkedIn Page"];

  async function publishOne(user, platform, post) {
    const name = canonical(platform);
    if (!name) return { ok: false, platform, code: "unknown_platform", message: `Unknown platform: ${platform}` };
    if (MANUAL[name]) return manualResult(name);
    const { account, error } = needAccount(name, user, PUBLISH_NEEDS_ID.includes(name) ? ["id"] : []);
    if (error) return error;
    const fn = publishers[name];
    if (!fn) return noApi(name, `${name} publishing is not implemented in the native engine yet.`);
    const merged = { ...post, ...(post.platformOptions?.[name] || post.platformOptions?.[slug(name)] || {}) };
    const out = await run(name, () => fn(account, merged));
    return { platform: name, ...out };
  }

  // publishPost(post) or publishPost(platform, post); publishNow(user, post) for complete-routes.
  async function publishPost(a1, a2) {
    const post = a2 ? { ...a2, platforms: [a1] } : (a1 || {});
    const user = post.user || null;
    const targets = post.platforms || (post.platform ? [post.platform] : []);
    if (!targets.length) return { ok: false, code: "bad_request",
      message: "post.platforms (array) or post.platform is required", results: [] };
    const results = await Promise.all(targets.map((p) => publishOne(user, p, post)));
    const published = results.filter((r) => r.ok).length;
    return { ok: published > 0, published, failed: results.length - published,
      manual: results.filter((r) => r.code === "manual_route").map((r) => r.platform), results };
  }
  async function publishNow(user, post) {
    return publishPost({ ...(post || {}), user });
  }

  // ================= ANALYTICS (live fetch, automated) =================
  const analytics = {
    async "Facebook Page"(a) {
      const { data } = await http(`${GRAPH}/${a.id}` + qs({ fields: "name,fan_count,followers_count" }),
        { headers: bearer(a) }, a);
      return { name: data.name, followers: num(data.followers_count ?? data.fan_count), likes: num(data.fan_count) };
    },
    async "Instagram"(a) {
      const { data } = await http(`${GRAPH}/${a.id}` +
        qs({ fields: "username,followers_count,follows_count,media_count" }), { headers: bearer(a) }, a);
      return { handle: data.username, followers: num(data.followers_count),
        following: num(data.follows_count), posts: num(data.media_count) };
    },
    async "Threads"(a) {
      const { data } = await http(`https://graph.threads.net/v1.0/${a.id}/threads_insights` +
        qs({ metric: "views,likes,replies,reposts,quotes,followers_count" }), { headers: bearer(a) }, a);
      const m = {};
      for (const row of data.data || []) m[row.name] = num(row.total_value?.value ?? row.values?.[0]?.value);
      return { views: m.views ?? null, likes: m.likes ?? null, replies: m.replies ?? null,
        followers: m.followers_count ?? null };
    },
    async "LinkedIn Page"(a) {
      const { data } = await http(
        `https://api.linkedin.com/rest/organizationalEntityFollowerStatistics?q=organizationalEntity&organizationalEntity=${encodeURIComponent("urn:li:organization:" + a.id)}`,
        { headers: { ...bearer(a), "linkedin-version": env.LINKEDIN_VERSION || "202405" } }, a);
      const el = data.elements?.[0]?.followerCounts || {};
      return { followers: num((el.organicFollowerCount || 0) + (el.paidFollowerCount || 0)) || null,
        organicFollowers: num(el.organicFollowerCount), paidFollowers: num(el.paidFollowerCount) };
    },
    async "LinkedIn Profile"(a) {
      // LinkedIn does not expose personal-profile follower analytics via public API.
      const { data } = await http("https://api.linkedin.com/v2/userinfo", { headers: bearer(a) }, a);
      return { name: data.name, followers: null,
        note: "LinkedIn public API does not provide personal profile follower/analytics counts." };
    },
    async "X"(a) {
      const path = a.id ? `users/${a.id}` : "users/me";
      const { data } = await http(`https://api.x.com/2/${path}` + qs({ "user.fields": "public_metrics,username" }),
        { headers: bearer(a) }, a);
      const m = data.data?.public_metrics || {};
      return { handle: data.data?.username, followers: num(m.followers_count),
        following: num(m.following_count), posts: num(m.tweet_count), listed: num(m.listed_count) };
    },
    async "Bluesky"(a) {
      const actor = a.handle || a.did;
      const { data } = await http(`${BSKY}/app.bsky.actor.getProfile` + qs({ actor }), {}, a);
      return { handle: data.handle, followers: num(data.followersCount),
        following: num(data.followsCount), posts: num(data.postsCount) };
    },
    async "Mastodon"(a) {
      const base = (a.instanceUrl || "https://mastodon.social").replace(/\/$/, "");
      const { data } = await http(`${base}/api/v1/accounts/verify_credentials`, { headers: bearer(a) }, a);
      return { handle: data.acct, followers: num(data.followers_count),
        following: num(data.following_count), posts: num(data.statuses_count) };
    },
    async "Telegram"(a) {
      const chatId = a.chatId || (a.handle ? "@" + a.handle.replace(/^@/, "") : null);
      if (!chatId) return { followers: null, note: "Set chatId/channelId to fetch member count." };
      const { data } = await http(`https://api.telegram.org/bot${a.token}/getChatMemberCount` + qs({ chat_id: chatId }), {}, a);
      if (data.ok === false) throw new ApiError(400, data.description || "Telegram API error", data);
      return { followers: num(data.result), members: num(data.result) };
    },
    async "Discord"(a) {
      if (!a.guildId) return { followers: null, note: "Set guildId to fetch approximate member count." };
      const { data } = await http(`https://discord.com/api/v10/guilds/${a.guildId}?with_counts=true`,
        { headers: { authorization: `Bot ${a.token}` } }, a);
      return { name: data.name, followers: num(data.approximate_member_count),
        members: num(data.approximate_member_count), online: num(data.approximate_presence_count) };
    },
    async "Pinterest"(a) {
      const end = new Date(), start = new Date(Date.now() - 29 * 864e5);
      const fmt = (d) => d.toISOString().slice(0, 10);
      const { data } = await http("https://api.pinterest.com/v5/user_account/analytics" +
        qs({ start_date: fmt(start), end_date: fmt(end) }), { headers: bearer(a) }, a);
      const m = data.all?.summary_metrics || {};
      return { impressions: num(m.IMPRESSION), saves: num(m.SAVE), clicks: num(m.OUTBOUND_CLICK),
        periodDays: 30 };
    },
    async "Reddit"(a) {
      const { data } = await http("https://oauth.reddit.com/api/v1/me",
        { headers: { ...bearer(a), "user-agent": a.userAgent || env.REDDIT_USER_AGENT || "OmniSocial/1.0" } }, a);
      return { handle: data.name, followers: num(data.subreddit?.subscribers),
        karma: num((data.link_karma || 0) + (data.comment_karma || 0)),
        postKarma: num(data.link_karma), commentKarma: num(data.comment_karma) };
    },
    async "Dev.to"(a) {
      const { data } = await http("https://dev.to/api/articles/me/published?per_page=100",
        { headers: { "api-key": a.token } }, a);
      const rows = Array.isArray(data) ? data : [];
      return { posts: rows.length,
        views: rows.reduce((s, r) => s + (r.page_views_count || 0), 0),
        reactions: rows.reduce((s, r) => s + (r.positive_reactions_count || 0), 0),
        comments: rows.reduce((s, r) => s + (r.comments_count || 0), 0),
        note: "Totals over latest 100 published articles (Dev.to has no follower-count API)." };
    },
    async "Hashnode"(a) {
      const { data } = await http("https://gql.hashnode.com", { method: "POST",
        headers: { authorization: a.token },
        body: { query: "query { me { username followersCount followingsCount } }" } }, a);
      if (data.errors?.length) throw new ApiError(400, data.errors.map((e) => e.message).join("; "), data);
      const me = data.data?.me || {};
      return { handle: me.username, followers: num(me.followersCount), following: num(me.followingsCount) };
    },
    async "WordPress"(a) {
      if (!a.siteUrl) return { followers: null, note: "Set siteUrl to fetch site stats." };
      const site = a.siteUrl.replace(/\/$/, "");
      const headers = a.username && a.token
        ? { authorization: "Basic " + Buffer.from(`${a.username}:${a.token}`).toString("base64") } : {};
      const { headers: h } = await http(`${site}/wp-json/wp/v2/posts?per_page=1`, { headers }, a);
      return { posts: num(h?.get?.("x-wp-total")), followers: null,
        note: "Self-hosted WordPress exposes post counts via REST; follower/view stats need Jetpack." };
    },
    async "WhatsApp Business"(a) {
      if (!a.phoneNumberId) return { followers: null, note: "Set phoneNumberId for number quality status." };
      const { data } = await http(`${GRAPH}/${a.phoneNumberId}` +
        qs({ fields: "display_phone_number,quality_rating,messaging_limit_tier" }), { headers: bearer(a) }, a);
      return { phone: data.display_phone_number, qualityRating: data.quality_rating,
        messagingLimitTier: data.messaging_limit_tier, followers: null,
        note: "WhatsApp has no follower analytics; showing number health from Meta API." };
    },
    async "YouTube"(a) {
      const { data } = await http("https://www.googleapis.com/youtube/v3/channels" +
        qs({ part: "statistics,snippet", ...(a.channelId ? { id: a.channelId } : { mine: "true" }) }),
        { headers: bearer(a) }, a);
      const ch = data.items?.[0];
      if (!ch) throw new ApiError(404, "YouTube channel not found for this token");
      return { name: ch.snippet?.title, followers: num(ch.statistics?.subscriberCount),
        views: num(ch.statistics?.viewCount), posts: num(ch.statistics?.videoCount) };
    },
    async "TikTok"(a) {
      const { data } = await http("https://open.tiktokapis.com/v2/user/info/" +
        qs({ fields: "display_name,follower_count,following_count,likes_count,video_count" }),
        { headers: bearer(a) }, a);
      if (data.error && data.error.code !== "ok") throw new ApiError(400, data.error.message || data.error.code, data);
      const u = data.data?.user || {};
      return { name: u.display_name, followers: num(u.follower_count), following: num(u.following_count),
        likes: num(u.likes_count), posts: num(u.video_count) };
    },
    async "Twitch"(a) {
      if (!a.clientId || !a.id) return { followers: null, note: "Set clientId + broadcaster id for follower count." };
      const { data } = await http("https://api.twitch.tv/helix/channels/followers" + qs({ broadcaster_id: a.id }),
        { headers: { ...bearer(a), "client-id": a.clientId } }, a);
      return { followers: num(data.total) };
    },
    async "Blogger"(a) {
      if (!a.blogId) return { followers: null, note: "Set blogId for blog stats." };
      const { data } = await http(`https://www.googleapis.com/blogger/v3/blogs/${a.blogId}`,
        { headers: bearer(a) }, a);
      return { name: data.name, posts: num(data.posts?.totalItems), followers: null };
    },
    async "Google Business Profile"(a) {
      if (!a.accountId || !a.locationId) return { followers: null, note: "Set accountId + locationId." };
      const end = new Date(), start = new Date(Date.now() - 29 * 864e5);
      const d = (x) => ({ year: x.getUTCFullYear(), month: x.getUTCMonth() + 1, day: x.getUTCDate() });
      const { data } = await http(
        `https://businessprofileperformance.googleapis.com/v1/locations/${a.locationId}:fetchMultiDailyMetricsTimeSeries` +
        qs({ dailyMetrics: "BUSINESS_IMPRESSIONS_DESKTOP_MAPS", "dailyRange.start_date.year": d(start).year,
          "dailyRange.start_date.month": d(start).month, "dailyRange.start_date.day": d(start).day,
          "dailyRange.end_date.year": d(end).year, "dailyRange.end_date.month": d(end).month,
          "dailyRange.end_date.day": d(end).day }), { headers: bearer(a) }, a);
      let views = 0;
      for (const s of data.multiDailyMetricTimeSeries || [])
        for (const ts of s.dailyMetricTimeSeries || [])
          for (const v of ts.timeSeries?.datedValues || []) views += Number(v.value || 0);
      return { views, periodDays: 30, followers: null };
    },
  };

  async function analyticsOne(user, platform) {
    const name = canonical(platform);
    if (!name) return { connected: false, ok: false, code: "unknown_platform" };
    if (MANUAL[name]) return { connected: false, ok: false, code: "manual_route", manual: true, message: MANUAL[name] };
    const { account, error } = needAccount(name, user);
    if (error) return { connected: false, ok: false, code: error.code, message: error.message };
    const fn = analytics[name];
    if (!fn) return { connected: true, ok: false, code: "no_api",
      message: `${name} has no analytics API in the native engine yet.` };
    const fetchedAt = new Date().toISOString();
    const out = await run(name, async () => ({ ok: true, metrics: await fn(account) }));
    return { connected: true, fetchedAt, source: "live", ...out };
  }

  // Returns a map platform -> entry, exactly what complete-routes expects.
  async function fetchAnalyticsAll(user = null, platforms = null) {
    const targets = platforms?.length ? platforms.map(canonical).filter(Boolean) : PLATFORMS;
    const entries = await Promise.all(targets.map(async (p) => [p, await analyticsOne(user, p)]));
    return Object.fromEntries(entries);
  }
  const fetchAnalytics = (user) => fetchAnalyticsAll(user || null);

  // ================= INBOX / DM =================
  const inboxFetchers = {
    async "Facebook Page"(a) {
      const { data } = await http(`${GRAPH}/${a.id}/conversations` +
        qs({ fields: "participants,updated_time,messages.limit(1){message,from,created_time}", limit: 25 }),
        { headers: bearer(a) }, a);
      return (data.data || []).map((c) => ({ id: c.id,
        from: c.participants?.data?.find((p) => String(p.id) !== String(a.id))?.name || null,
        text: c.messages?.data?.[0]?.message || "", at: c.updated_time }));
    },
    async "Instagram"(a) {
      const { data } = await http(`${GRAPH}/${a.id}/conversations` +
        qs({ platform: "instagram", fields: "participants,updated_time,messages.limit(1){message,from,created_time}", limit: 25 }),
        { headers: bearer(a) }, a);
      return (data.data || []).map((c) => ({ id: c.id,
        from: c.participants?.data?.[0]?.username || c.participants?.data?.[0]?.name || null,
        text: c.messages?.data?.[0]?.message || "", at: c.updated_time }));
    },
    async "X"(a) {
      const { data } = await http("https://api.x.com/2/dm_events" +
        qs({ "dm_event_fields": "text,created_at,sender_id,dm_conversation_id", max_results: 50 }),
        { headers: bearer(a) }, a);
      return (data.data || []).map((e) => ({ id: e.dm_conversation_id, messageId: e.id,
        from: e.sender_id, text: e.text || "", at: e.created_at,
        note: "Reply with threadId = recipient user id (X DM API, paid tier)." }));
    },
    async "Bluesky"(a) {
      const s = await bskySession(a);
      const { data } = await http(`${BSKY}/chat.bsky.convo.listConvos?limit=50`,
        { headers: { ...bskyAuth(s), "atproto-proxy": "did:web:api.bsky.chat#bsky_chat" } }, a);
      return (data.convos || []).map((c) => ({ id: c.id,
        from: c.members?.find((m) => m.did !== s.did)?.handle || null,
        text: c.lastMessage?.text || "", at: c.lastMessage?.sentAt || null, unread: c.unreadCount }));
    },
    async "Mastodon"(a) {
      const base = (a.instanceUrl || "https://mastodon.social").replace(/\/$/, "");
      const { data } = await http(`${base}/api/v1/conversations?limit=40`, { headers: bearer(a) }, a);
      return (Array.isArray(data) ? data : []).map((c) => ({ id: c.id,
        from: c.accounts?.[0]?.acct || null,
        text: stripHtml(c.last_status?.content || ""), at: c.last_status?.created_at,
        replyHandle: c.accounts?.[0]?.acct ? "@" + c.accounts[0].acct : null,
        note: "Reply with threadId = replyHandle (direct-visibility status)." }));
    },
    async "Telegram"(a) {
      const { data } = await http(`https://api.telegram.org/bot${a.token}/getUpdates?limit=50`, {}, a);
      if (data.ok === false) throw new ApiError(400, data.description || "Telegram API error", data);
      return (data.result || []).filter((u) => u.message).map((u) => ({
        id: String(u.message.chat.id), messageId: u.message.message_id,
        from: u.message.from?.username || u.message.from?.first_name || null,
        text: u.message.text || u.message.caption || "",
        at: u.message.date ? new Date(u.message.date * 1000).toISOString() : null,
        note: "Bot API only returns recent updates, not full chat history." }));
    },
    async "Discord"(a) {
      // Bots cannot list a user's DMs; surface recent messages from the configured channel.
      if (!a.channelId) return [];
      const { data } = await http(`https://discord.com/api/v10/channels/${a.channelId}/messages?limit=50`,
        { headers: { authorization: `Bot ${a.token}` } }, a);
      return (Array.isArray(data) ? data : []).filter((m) => !m.author?.bot).map((m) => ({
        id: m.author?.id, messageId: m.id, from: m.author?.username, text: m.content, at: m.timestamp,
        note: "Channel messages (Discord bots cannot list user DMs). Reply with threadId = author user id to DM them." }));
    },
    async "Reddit"(a) {
      const { data } = await http("https://oauth.reddit.com/message/inbox?limit=50",
        { headers: { ...bearer(a), "user-agent": a.userAgent || env.REDDIT_USER_AGENT || "OmniSocial/1.0" } }, a);
      return (data.data?.children || []).map(({ data: m }) => ({ id: m.author, messageId: m.name,
        from: m.author, subject: m.subject, text: m.body || "", at: m.created_utc ? new Date(m.created_utc * 1000).toISOString() : null,
        kind: m.was_comment ? "comment" : "message" }));
    },
  };
  const INBOX_NO_API = {
    "WhatsApp Business": "The WhatsApp inbox comes from the Meta webhook or QR session (the complete-routes webhook receiver stores it); there is no fetch API.",
    "LinkedIn Profile": "LinkedIn DM API is not public.",
    "LinkedIn Page": "LinkedIn DM API is not public.",
    "Threads": "Threads API has no DM endpoints.",
    "TikTok": "TikTok DM API is not public for third-party tools.",
    "Pinterest": "Pinterest has no DM API.",
    "YouTube": "YouTube has no DM API (comments are supported).",
  };

  async function fetchInbox(user, platform = null) {
    const targets = platform ? [canonical(platform)].filter(Boolean) : PLATFORMS; // sab platforms, no_api bhi saaf
    const perPlatform = await Promise.all(targets.map(async (p) => {
      if (MANUAL[p]) return [{ platform: p, ...manualResult(p) }];
      if (!inboxFetchers[p]) return [{ platform: p, ...noApi(p, INBOX_NO_API[p] || `${p} inbox is not available via API.`) }];
      const { account, error } = needAccount(p, user, p === "Facebook Page" || p === "Instagram" ? ["id"] : []);
      if (error) return [{ platform: p, ...error }];
      const out = await run(p, async () => ({ ok: true, threads: await inboxFetchers[p](account) }));
      if (!out.ok) return [{ platform: p, ...out }];
      return out.threads.map((t) => ({ platform: p, ok: true, ...t }));
    }));
    return perPlatform.flat();
  }

  const dmSenders = {
    async "Facebook Page"(a, threadId, text) {
      const { data } = await http(`${GRAPH}/me/messages`, { method: "POST", headers: bearer(a),
        body: { recipient: { id: threadId }, message: { text }, messaging_type: "RESPONSE" } }, a);
      return { ok: true, id: data.message_id, threadId };
    },
    async "Instagram"(a, threadId, text) {
      const { data } = await http(`${GRAPH}/${a.id}/messages`, { method: "POST", headers: bearer(a),
        body: { recipient: { id: threadId }, message: { text } } }, a);
      return { ok: true, id: data.message_id, threadId };
    },
    async "WhatsApp Business"(a, threadId, text) {
      return { ...(await whatsappSend(a, threadId, { text })), threadId };
    },
    async "X"(a, threadId, text) {
      const { data } = await http(`https://api.x.com/2/dm_conversations/with/${threadId}/messages`,
        { method: "POST", headers: bearer(a), body: { text } }, a);
      return { ok: true, id: data.data?.dm_event_id, threadId };
    },
    async "Bluesky"(a, threadId, text) {
      const s = await bskySession(a);
      const { data } = await http(`${BSKY}/chat.bsky.convo.sendMessage`, { method: "POST",
        headers: { ...bskyAuth(s), "atproto-proxy": "did:web:api.bsky.chat#bsky_chat" },
        body: { convoId: threadId, message: { text } } }, a);
      return { ok: true, id: data.id, threadId };
    },
    async "Mastodon"(a, threadId, text) {
      const base = (a.instanceUrl || "https://mastodon.social").replace(/\/$/, "");
      const handle = threadId.startsWith("@") ? threadId : "@" + threadId;
      const { data } = await http(`${base}/api/v1/statuses`, { method: "POST", headers: bearer(a),
        body: { status: `${handle} ${text}`, visibility: "direct" } }, a);
      return { ok: true, id: data.id, threadId };
    },
    async "Telegram"(a, threadId, text) {
      const { data } = await http(`https://api.telegram.org/bot${a.token}/sendMessage`,
        { method: "POST", body: { chat_id: threadId, text } }, a);
      if (data.ok === false) throw new ApiError(400, data.description || "Telegram API error", data);
      return { ok: true, id: data.result?.message_id, threadId };
    },
    async "Discord"(a, threadId, text) {
      const ch = await http("https://discord.com/api/v10/users/@me/channels", { method: "POST",
        headers: { authorization: `Bot ${a.token}` }, body: { recipient_id: threadId } }, a);
      const { data } = await http(`https://discord.com/api/v10/channels/${ch.data.id}/messages`,
        { method: "POST", headers: { authorization: `Bot ${a.token}` }, body: { content: text.slice(0, 2000) } }, a);
      return { ok: true, id: data.id, threadId };
    },
    async "Reddit"(a, threadId, text) {
      const { data } = await http("https://oauth.reddit.com/api/compose", { method: "POST",
        headers: { ...bearer(a), "user-agent": a.userAgent || env.REDDIT_USER_AGENT || "OmniSocial/1.0" },
        form: { to: threadId, subject: "Reply from OmniSocial", text, api_type: "json" } }, a);
      const errors = data?.json?.errors;
      if (errors?.length) throw new ApiError(400, errors.map((e) => e.join(": ")).join("; "), data);
      return { ok: true, threadId };
    },
  };

  async function sendDm(user, platform, threadId, text) {
    const name = canonical(platform);
    if (!name) return { ok: false, platform, code: "unknown_platform" };
    if (MANUAL[name]) return manualResult(name);
    if (!dmSenders[name]) return { platform: name, ...noApi(name, INBOX_NO_API[name] || `${name} DM sending is not available via API.`) };
    const { account, error } = needAccount(name, user, name === "Instagram" ? ["id"] : []);
    if (error) return error;
    return { platform: name, ...(await run(name, () => dmSenders[name](account, String(threadId), String(text)))) };
  }

  // ================= COMMENTS =================
  function stripHtml(s) { return String(s).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(); }
  const commentFetchers = {
    async "Facebook Page"(a) {
      const posts = await http(`${GRAPH}/${a.id}/posts` + qs({ fields: "id,message,created_time", limit: 10 }),
        { headers: bearer(a) }, a);
      const out = [];
      for (const p of (posts.data.data || []).slice(0, 5)) {
        const { data } = await http(`${GRAPH}/${p.id}/comments` +
          qs({ fields: "id,message,from,created_time", limit: 50 }), { headers: bearer(a) }, a);
        for (const c of data.data || []) out.push({ id: c.id, postId: p.id,
          from: c.from?.name || null, text: c.message || "", at: c.created_time });
      }
      return out;
    },
    async "Instagram"(a) {
      const media = await http(`${GRAPH}/${a.id}/media` + qs({ fields: "id,caption,timestamp", limit: 10 }),
        { headers: bearer(a) }, a);
      const out = [];
      for (const m of (media.data.data || []).slice(0, 5)) {
        const { data } = await http(`${GRAPH}/${m.id}/comments` +
          qs({ fields: "id,text,username,timestamp", limit: 50 }), { headers: bearer(a) }, a);
        for (const c of data.data || []) out.push({ id: c.id, postId: m.id,
          from: c.username || null, text: c.text || "", at: c.timestamp });
      }
      return out;
    },
    async "YouTube"(a) {
      const params = a.channelId
        ? { part: "snippet", allThreadsRelatedToChannelId: a.channelId, maxResults: 50, order: "time" }
        : null;
      if (!params) return [];
      const { data } = await http("https://www.googleapis.com/youtube/v3/commentThreads" + qs(params),
        { headers: bearer(a) }, a);
      return (data.items || []).map((t) => {
        const c = t.snippet?.topLevelComment;
        return { id: c?.id, threadId: t.id, postId: t.snippet?.videoId,
          from: c?.snippet?.authorDisplayName || null,
          text: c?.snippet?.textOriginal || c?.snippet?.textDisplay || "",
          at: c?.snippet?.publishedAt, likes: num(c?.snippet?.likeCount) };
      });
    },
    async "X"(a) {
      if (!a.id) return [];
      const { data } = await http(`https://api.x.com/2/users/${a.id}/mentions` +
        qs({ max_results: 50, "tweet.fields": "created_at,author_id,public_metrics" }), { headers: bearer(a) }, a);
      return (data.data || []).map((t) => ({ id: t.id, from: t.author_id, text: t.text,
        at: t.created_at, likes: num(t.public_metrics?.like_count) }));
    },
    async "Bluesky"(a) {
      const s = await bskySession(a);
      const { data } = await http(`${BSKY}/app.bsky.notification.listNotifications?limit=50`,
        { headers: bskyAuth(s) }, a);
      return (data.notifications || []).filter((n) => ["reply", "mention", "quote"].includes(n.reason))
        .map((n) => ({ id: `${n.uri}::${n.cid}`, uri: n.uri, cid: n.cid,
          from: n.author?.handle || null, text: n.record?.text || "", at: n.indexedAt, kind: n.reason }));
    },
    async "Mastodon"(a) {
      const base = (a.instanceUrl || "https://mastodon.social").replace(/\/$/, "");
      const { data } = await http(`${base}/api/v1/notifications?limit=40&types[]=mention&types[]=favourite`,
        { headers: bearer(a) }, a);
      return (Array.isArray(data) ? data : []).filter((n) => n.status).map((n) => ({
        id: n.status.id, from: n.account?.acct || null,
        text: stripHtml(n.status.content || ""), at: n.created_at, kind: n.type }));
    },
    async "Telegram"(a) {
      // Channel comments live in the linked discussion group; bot updates surface them.
      const { data } = await http(`https://api.telegram.org/bot${a.token}/getUpdates?limit=50`, {}, a);
      if (data.ok === false) throw new ApiError(400, data.description || "Telegram API error", data);
      return (data.result || []).filter((u) => u.message && ["group", "supergroup"].includes(u.message.chat?.type))
        .map((u) => ({ id: `${u.message.chat.id}:${u.message.message_id}`,
          from: u.message.from?.username || u.message.from?.first_name || null,
          text: u.message.text || u.message.caption || "",
          at: u.message.date ? new Date(u.message.date * 1000).toISOString() : null }));
    },
    async "Discord"(a) {
      if (!a.channelId) return [];
      const { data } = await http(`https://discord.com/api/v10/channels/${a.channelId}/messages?limit=50`,
        { headers: { authorization: `Bot ${a.token}` } }, a);
      return (Array.isArray(data) ? data : []).filter((m) => !m.author?.bot).map((m) => ({
        id: `${a.channelId}:${m.id}`, from: m.author?.username, text: m.content, at: m.timestamp }));
    },
    async "Reddit"(a) {
      const { data } = await http("https://oauth.reddit.com/message/inbox?limit=50",
        { headers: { ...bearer(a), "user-agent": a.userAgent || env.REDDIT_USER_AGENT || "OmniSocial/1.0" } }, a);
      return (data.data?.children || []).filter(({ data: m }) => m.was_comment)
        .map(({ data: m }) => ({ id: m.name, from: m.author, text: m.body || "",
          at: m.created_utc ? new Date(m.created_utc * 1000).toISOString() : null }));
    },
    async "Dev.to"(a) {
      const mine = await http("https://dev.to/api/articles/me/published?per_page=5",
        { headers: { "api-key": a.token } }, a);
      const out = [];
      for (const art of (Array.isArray(mine.data) ? mine.data : []).slice(0, 5)) {
        const { data } = await http(`https://dev.to/api/comments?a_id=${art.id}`,
          { headers: { "api-key": a.token } }, a);
        for (const c of Array.isArray(data) ? data : []) out.push({ id: c.id_code || c.id,
          postId: art.id, from: c.user?.username || null, text: stripHtml(c.body_html || "") });
      }
      return out;
    },
    async "WordPress"(a) {
      if (!a.siteUrl) return [];
      const site = a.siteUrl.replace(/\/$/, "");
      const headers = a.username && a.token
        ? { authorization: "Basic " + Buffer.from(`${a.username}:${a.token}`).toString("base64") } : {};
      const { data } = await http(`${site}/wp-json/wp/v2/comments?per_page=50&status=approve`, { headers }, a);
      return (Array.isArray(data) ? data : []).map((c) => ({ id: `${c.post}:${c.id}`, postId: c.post,
        from: c.author_name || null, text: stripHtml(c.content?.rendered || ""), at: c.date }));
    },
    async "Threads"(a) {
      const media = await http(`https://graph.threads.net/v1.0/${a.id}/threads` +
        qs({ fields: "id,text,timestamp", limit: 10 }), { headers: bearer(a) }, a);
      const out = [];
      for (const m of (media.data.data || []).slice(0, 5)) {
        const { data } = await http(`https://graph.threads.net/v1.0/${m.id}/replies` +
          qs({ fields: "id,text,username,timestamp", limit: 50 }), { headers: bearer(a) }, a);
        for (const c of data.data || []) out.push({ id: c.id, postId: m.id,
          from: c.username || null, text: c.text || "", at: c.timestamp });
      }
      return out;
    },
  };
  const commentRepliers = {
    async "Facebook Page"(a, commentId, text) {
      const { data } = await http(`${GRAPH}/${commentId}/comments`,
        { method: "POST", headers: bearer(a), body: { message: text } }, a);
      return { ok: true, id: data.id };
    },
    async "Instagram"(a, commentId, text) {
      const { data } = await http(`${GRAPH}/${commentId}/replies`,
        { method: "POST", headers: bearer(a), body: { message: text } }, a);
      return { ok: true, id: data.id };
    },
    async "YouTube"(a, commentId, text) {
      const { data } = await http("https://www.googleapis.com/youtube/v3/comments?part=snippet",
        { method: "POST", headers: bearer(a),
          body: { snippet: { parentId: commentId, textOriginal: text } } }, a);
      return { ok: true, id: data.id };
    },
    async "X"(a, commentId, text) {
      const { data } = await http("https://api.x.com/2/tweets", { method: "POST", headers: bearer(a),
        body: { text, reply: { in_reply_to_tweet_id: commentId } } }, a);
      return { ok: true, id: data.data?.id };
    },
    async "Bluesky"(a, commentId, text) {
      // commentId from fetchComments is "uri::cid" (reply needs both refs).
      const [uri, cid] = String(commentId).split("::");
      if (!uri || !cid) return { ok: false, code: "bad_request",
        message: "Bluesky reply needs commentId in uri::cid form (as returned by fetchComments)." };
      const s = await bskySession(a);
      const ref = { uri, cid };
      const { data } = await http(`${BSKY}/com.atproto.repo.createRecord`, { method: "POST",
        headers: bskyAuth(s), body: { repo: s.did, collection: "app.bsky.feed.post",
          record: { $type: "app.bsky.feed.post", text, createdAt: new Date().toISOString(),
            reply: { root: ref, parent: ref } } } }, a);
      return { ok: true, id: data.uri };
    },
    async "Mastodon"(a, commentId, text) {
      const base = (a.instanceUrl || "https://mastodon.social").replace(/\/$/, "");
      const { data } = await http(`${base}/api/v1/statuses`, { method: "POST", headers: bearer(a),
        body: { status: text, in_reply_to_id: commentId, visibility: "public" } }, a);
      return { ok: true, id: data.id, url: data.url || null };
    },
    async "Telegram"(a, commentId, text) {
      const [chatId, messageId] = String(commentId).split(":");
      if (!chatId || !messageId) return { ok: false, code: "bad_request",
        message: "Telegram reply needs commentId in chatId:messageId form (as returned by fetchComments)." };
      const { data } = await http(`https://api.telegram.org/bot${a.token}/sendMessage`, { method: "POST",
        body: { chat_id: chatId, text, reply_to_message_id: Number(messageId) } }, a);
      if (data.ok === false) throw new ApiError(400, data.description || "Telegram API error", data);
      return { ok: true, id: data.result?.message_id };
    },
    async "Discord"(a, commentId, text) {
      const [channelId, messageId] = String(commentId).includes(":")
        ? String(commentId).split(":") : [a.channelId, String(commentId)];
      const { data } = await http(`https://discord.com/api/v10/channels/${channelId}/messages`,
        { method: "POST", headers: { authorization: `Bot ${a.token}` },
          body: { content: text.slice(0, 2000), message_reference: { message_id: messageId } } }, a);
      return { ok: true, id: data.id };
    },
    async "Reddit"(a, commentId, text) {
      const { data } = await http("https://oauth.reddit.com/api/comment", { method: "POST",
        headers: { ...bearer(a), "user-agent": a.userAgent || env.REDDIT_USER_AGENT || "OmniSocial/1.0" },
        form: { thing_id: commentId, text, api_type: "json" } }, a);
      const errors = data?.json?.errors;
      if (errors?.length) throw new ApiError(400, errors.map((e) => e.join(": ")).join("; "), data);
      return { ok: true, id: data?.json?.data?.things?.[0]?.data?.id };
    },
    async "WordPress"(a, commentId, text) {
      const [postId, parentId] = String(commentId).split(":");
      if (!a.siteUrl || !postId || !parentId) return { ok: false, code: "bad_request",
        message: "WordPress reply needs siteUrl and commentId in postId:commentId form." };
      const site = a.siteUrl.replace(/\/$/, "");
      const { data } = await http(`${site}/wp-json/wp/v2/comments`, { method: "POST",
        headers: { authorization: "Basic " + Buffer.from(`${a.username}:${a.token}`).toString("base64") },
        body: { post: Number(postId), parent: Number(parentId), content: text } }, a);
      return { ok: true, id: data.id };
    },
    async "Threads"(a, commentId, text) {
      // Threads reply = new container with reply_to_id, then publish.
      const c = await http(`https://graph.threads.net/v1.0/${a.id}/threads`, { method: "POST",
        headers: bearer(a), body: { media_type: "TEXT", text, reply_to_id: commentId } }, a);
      const p = await http(`https://graph.threads.net/v1.0/${a.id}/threads_publish`, { method: "POST",
        headers: bearer(a), body: { creation_id: c.data.id } }, a);
      return { ok: true, id: p.data.id };
    },
  };
  const COMMENT_NO_API = {
    "LinkedIn Profile": "LinkedIn comments API requires partner access; not public.",
    "LinkedIn Page": "LinkedIn comments API requires partner access; not public.",
    "TikTok": "TikTok comment API requires special approval; not generally available.",
    "Pinterest": "Pinterest has no comments API.",
    "WhatsApp Business": "WhatsApp has no comments; use DM.",
    "Dev.to": "Dev.to API can read comments but has no comment-create endpoint.",
    "Hashnode": "Hashnode comment reply is not implemented in the native engine yet.",
    "Google Business Profile": "Google reviews reply uses the reviews API, not comments; not implemented yet.",
    "Twitch": "Twitch chat is live-only; no comments API.",
    "Blogger": "Blogger comment reply is not implemented in the native engine yet.",
    "Tumblr": "Tumblr needs OAuth 1.0a signing; not in the native engine yet.",
  };

  async function fetchComments(user, platform = null) {
    const targets = platform ? [canonical(platform)].filter(Boolean) : PLATFORMS; // sab platforms, no_api bhi saaf
    const perPlatform = await Promise.all(targets.map(async (p) => {
      if (MANUAL[p]) return [{ platform: p, ...manualResult(p) }];
      if (!commentFetchers[p]) return [{ platform: p, ...noApi(p, COMMENT_NO_API[p] || `${p} comments are not available via API.`) }];
      const needsId = ["Facebook Page", "Instagram", "Threads"].includes(p) ? ["id"] : [];
      const { account, error } = needAccount(p, user, needsId);
      if (error) return [{ platform: p, ...error }];
      const out = await run(p, async () => ({ ok: true, comments: await commentFetchers[p](account) }));
      if (!out.ok) return [{ platform: p, ...out }];
      return out.comments.map((c) => ({ platform: p, ok: true, ...c }));
    }));
    return perPlatform.flat();
  }

  async function replyComment(user, platform, commentId, text) {
    const name = canonical(platform);
    if (!name) return { ok: false, platform, code: "unknown_platform" };
    if (MANUAL[name]) return manualResult(name);
    if (!commentRepliers[name]) return { platform: name, ...noApi(name, COMMENT_NO_API[name] || `${name} comment reply is not available via API.`) };
    const { account, error } = needAccount(name, user, name === "Threads" ? ["id"] : []);
    if (error) return error;
    return { platform: name, ...(await run(name, () => commentRepliers[name](account, commentId, String(text)))) };
  }

  // ================= COMPETITORS (public profile lookup) =================
  async function competitorOne(user, platform, handle) {
    const name = canonical(platform);
    const clean = String(handle || "").replace(/^@/, "");
    if (!name || !clean) return { ok: false, platform, handle, code: "bad_request" };
    if (MANUAL[name]) return { ...manualResult(name), handle: clean };
    const a = accountFor(name, user);
    const out = await run(name, async () => {
      switch (name) {
        case "Bluesky": {
          const { data } = await http(`${BSKY}/app.bsky.actor.getProfile` + qs({ actor: clean }), {}, a);
          const feed = await http(`${BSKY}/app.bsky.feed.getAuthorFeed` + qs({ actor: clean, limit: 10 }), {}, a)
            .catch(() => ({ data: { feed: [] } }));
          return { competitor: { name: data.displayName || data.handle, handle: data.handle,
              reach: num(data.followersCount), posts: num(data.postsCount) },
            content: (feed.data.feed || []).map(({ post: p }) => ({ platform: name, handle: clean,
              text: p.record?.text || "", engagement: (p.likeCount || 0) + (p.repostCount || 0) + (p.replyCount || 0),
              url: `https://bsky.app/profile/${clean}/post/${String(p.uri).split("/").pop()}` })) };
        }
        case "Mastodon": {
          const base = (a?.instanceUrl || "https://mastodon.social").replace(/\/$/, "");
          const { data } = await http(`${base}/api/v1/accounts/lookup` + qs({ acct: clean }),
            { headers: a?.token ? bearer(a) : {} }, a);
          return { competitor: { name: data.display_name || data.acct, handle: data.acct,
            reach: num(data.followers_count), posts: num(data.statuses_count) }, content: [] };
        }
        case "X": {
          if (!a?.token) return { error: needAccount(name, user).error };
          const { data } = await http(`https://api.x.com/2/users/by/username/${encodeURIComponent(clean)}` +
            qs({ "user.fields": "public_metrics" }), { headers: bearer(a) }, a);
          return { competitor: { name: data.data?.name, handle: data.data?.username,
            reach: num(data.data?.public_metrics?.followers_count),
            posts: num(data.data?.public_metrics?.tweet_count) }, content: [] };
        }
        case "Instagram": {
          const { account, error } = needAccount(name, user, ["id"]);
          if (error) return { error };
          const { data } = await http(`${GRAPH}/${account.id}` + qs({
            fields: `business_discovery.username(${clean}){username,followers_count,media_count,media.limit(10){caption,like_count,comments_count,permalink}}` }),
            { headers: bearer(account) }, account);
          const bd = data.business_discovery || {};
          return { competitor: { name: bd.username, handle: bd.username,
              reach: num(bd.followers_count), posts: num(bd.media_count) },
            content: (bd.media?.data || []).map((m) => ({ platform: name, handle: clean,
              text: m.caption || "", engagement: (m.like_count || 0) + (m.comments_count || 0), url: m.permalink })) };
        }
        case "YouTube": {
          if (!a?.token) return { error: needAccount(name, user).error };
          const { data } = await http("https://www.googleapis.com/youtube/v3/channels" +
            qs({ part: "statistics,snippet", forHandle: "@" + clean }), { headers: bearer(a) }, a);
          const ch = data.items?.[0];
          if (!ch) throw new ApiError(404, `YouTube channel @${clean} not found`);
          return { competitor: { name: ch.snippet?.title, handle: clean,
            reach: num(ch.statistics?.subscriberCount), posts: num(ch.statistics?.videoCount) }, content: [] };
        }
        case "Reddit": {
          if (!a?.token) return { error: needAccount(name, user).error };
          const { data } = await http(`https://oauth.reddit.com/user/${encodeURIComponent(clean)}/about`,
            { headers: { ...bearer(a), "user-agent": a.userAgent || "OmniSocial/1.0" } }, a);
          const d = data.data || {};
          return { competitor: { name: d.name, handle: d.name, reach: num(d.subreddit?.subscribers),
            karma: num((d.link_karma || 0) + (d.comment_karma || 0)) }, content: [] };
        }
        case "Dev.to": {
          const { data } = await http("https://dev.to/api/users/by_username" + qs({ url: clean }), {}, a);
          return { competitor: { name: data.name, handle: data.username, reach: null,
            note: "Dev.to public API does not expose follower counts." }, content: [] };
        }
        default:
          return { error: noApi(name, `${name} competitor lookup is not available via public API in the native engine.`) };
      }
    });
    if (out.error) return { platform: name, handle: clean, ...out.error };
    if (!out.competitor) return { platform: name, handle: clean, ...out };
    return { ok: true, platform: name, ...out };
  }

  // fetchCompetitors(user, { platform, handles[] } | { competitors:[{platform,handle}] })
  async function fetchCompetitors(user, body = {}) {
    const list = Array.isArray(body.competitors) && body.competitors.length
      ? body.competitors.map((c) => ({ platform: c.platform || body.platform, handle: c.handle || c.name }))
      : (body.handles || []).map((h) => ({ platform: body.platform, handle: h }));
    if (!list.length) return { competitors: [], content: [], errors: [],
      note: "Pass {platform, handles:[...]} — competitors are fetched live from public profile APIs." };
    const rows = await Promise.all(list.map((c) => competitorOne(user, c.platform, c.handle)));
    return {
      competitors: rows.filter((r) => r.ok).map((r) => ({ platform: r.platform, ...r.competitor })),
      content: rows.flatMap((r) => r.content || []),
      errors: rows.filter((r) => !r.ok).map((r) => ({ platform: r.platform, handle: r.handle, code: r.code, message: r.message })),
    };
  }

  // ================= COVERAGE (honest capability map) =================
  // Dawa sach (chunk B): jo "live/native" likha hai wahi asal code karta hai.
  // Partial analytics (live fetch hai magar follower/audience metrics nahi)
  // analyticsNote se saaf hai; WhatsApp inbox fetch API nahi, webhook/QR
  // store se ata hai, is liye "webhook_only" — "native" ka jhoota dawa nahi.
  const ANALYTICS_PARTIAL = {
    "LinkedIn Profile": "Partial: the public API only returns the profile (userinfo), with no follower or analytics counts.",
    "WordPress": "Partial: post count only (REST); views and followers need Jetpack.",
    "WhatsApp Business": "Partial: number health (quality rating, messaging tier); no follower analytics.",
    "Blogger": "Partial: blog and post count only; views and followers are not in the API.",
  };
  const COVERAGE_NOTES = {
    "Twitch": "Publish unsupported: it is live streaming, with no post-publishing API. Analytics is live.",
    "Tumblr": "Publish/analytics unsupported: OAuth 1.0a signing is not in the native engine yet.",
    "WhatsApp Business": "Inbox webhook_only: incoming messages reach the store from the Meta webhook or QR session; there is no fetch API. DM send is native.",
  };
  function coverage(user = null) {
    return PLATFORMS.map((p) => {
      const a = accountFor(p, user);
      const note = MANUAL[p] || COVERAGE_NOTES[p] || null;
      return { platform: p,
        connected: !MANUAL[p] && hasCreds(a),
        publish: MANUAL[p] ? "manual_route"
          : (publishers[p] && !["Twitch", "Tumblr"].includes(p)) ? "native" : "unsupported",
        analytics: MANUAL[p] ? "manual_route" : analytics[p] ? "live" : "unsupported",
        ...(ANALYTICS_PARTIAL[p] ? { analyticsPartial: true, analyticsNote: ANALYTICS_PARTIAL[p] } : {}),
        inbox: MANUAL[p] ? "manual_route"
          : p === "WhatsApp Business" ? "webhook_only"
          : inboxFetchers[p] ? "native" : "no_api",
        dmSend: MANUAL[p] ? "manual_route" : dmSenders[p] ? "native" : "no_api",
        comments: MANUAL[p] ? "manual_route" : commentFetchers[p] ? "native" : "no_api",
        commentReply: MANUAL[p] ? "manual_route" : commentRepliers[p] ? "native" : "no_api",
        ...(note ? { note } : {}) };
    });
  }

  async function sendWhatsApp(user, to, textOrTemplate) {
    const { account, error } = needAccount("WhatsApp Business", user);
    if (error) return error;
    const post = typeof textOrTemplate === "string" ? { text: textOrTemplate } : (textOrTemplate || {});
    return { platform: "WhatsApp Business", ...(await run("WhatsApp Business", () => whatsappSend(account, to, post))) };
  }

  return {
    // deps expected by complete-routes.js
    publishNow, fetchAnalytics, fetchInbox, sendDm, fetchComments, replyComment, fetchCompetitors,
    // extras
    publishPost, publishOne, fetchAnalyticsAll, analyticsOne, sendWhatsApp,
    coverage, accountFor: (p, user) => { const a = accountFor(p, user); const { token, accessJwt, ...safe } = a || {}; return safe; },
    PLATFORMS, MANUAL_PLATFORMS: Object.keys(MANUAL),
  };
}

module.exports = { createNativeDeps, PLATFORMS, MANUAL_PLATFORMS: Object.keys(MANUAL), ENV_FALLBACK };
