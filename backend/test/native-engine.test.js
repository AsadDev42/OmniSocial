"use strict";
const test = require("node:test");
const assert = require("node:assert");
const { createNativeDeps, PLATFORMS } = require("../src/native-engine");

// Mock fetch: routes = [[urlSubstring, status, jsonBody, headers?], ...]
// First matching route wins. Records every call.
function mockFetch(routes) {
  const calls = [];
  const fn = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method || "GET", headers: init.headers || {}, body: init.body });
    for (const [match, status, body, headers] of routes) {
      if (String(url).includes(match)) {
        return {
          ok: status >= 200 && status < 300, status,
          text: async () => (typeof body === "string" ? body : JSON.stringify(body ?? {})),
          json: async () => body,
          headers: { get: (k) => (headers || {})[String(k).toLowerCase()] ?? null },
          arrayBuffer: async () => new TextEncoder().encode("fake-video-bytes").buffer,
        };
      }
    }
    return { ok: false, status: 404, text: async () => JSON.stringify({ error: { message: "no mock route" } }),
      json: async () => ({}), headers: { get: () => null },
      arrayBuffer: async () => new ArrayBuffer(0) };
  };
  fn.calls = calls;
  return fn;
}
const bodyOf = (call) => JSON.parse(call.body);

test("manual platforms are honest manual_route, never fake success", async () => {
  const deps = createNativeDeps({ accounts: {}, env: {}, fetchFn: mockFetch([]) });
  const out = await deps.publishPost({ platforms: ["Facebook Group", "Snapchat", "Medium"], text: "hi" });
  assert.strictEqual(out.published, 0);
  assert.deepStrictEqual(out.manual, ["Facebook Group", "Snapchat", "Medium"]);
  for (const r of out.results) { assert.strictEqual(r.ok, false); assert.strictEqual(r.code, "manual_route"); }
});

test("not connected -> not_connected, no network call", async () => {
  const fetchFn = mockFetch([]);
  const deps = createNativeDeps({ accounts: {}, env: {}, fetchFn });
  const out = await deps.publishPost({ platforms: ["X", "Telegram"], text: "hi" });
  assert.ok(out.results.every((r) => r.code === "not_connected"));
  assert.strictEqual(fetchFn.calls.length, 0);
});

test("Facebook Page + Instagram container flow + Threads publish", async () => {
  const fetchFn = mockFetch([
    ["/123/feed", 200, { id: "123_999" }],
    ["/ig1/media_publish", 200, { id: "ig_post_1" }],
    ["/ig1/media", 200, { id: "container_1" }],
    ["/th1/threads_publish", 200, { id: "th_post_1" }],
    ["/th1/threads", 200, { id: "th_container" }],
  ]);
  const deps = createNativeDeps({ env: {}, fetchFn, accounts: {
    "Facebook Page": { token: "fb-token", id: "123" },
    "Instagram": { token: "ig-token", id: "ig1" },
    "Threads": { token: "th-token", id: "th1" },
  } });
  const out = await deps.publishNow({ role: "owner" },
    { platforms: ["Facebook Page", "Instagram", "Threads"], text: "Launch day",
      mediaUrls: ["https://cdn.example.com/a.jpg"] });
  // FB with image goes to /photos (no mock) -> honest api_error; IG/Threads ok.
  const ig = out.results.find((r) => r.platform === "Instagram");
  const th = out.results.find((r) => r.platform === "Threads");
  assert.strictEqual(ig.ok, true); assert.strictEqual(ig.id, "ig_post_1");
  assert.strictEqual(th.ok, true); assert.strictEqual(th.id, "th_post_1");
  const containerCall = fetchFn.calls.find((c) => c.url.includes("/ig1/media") && !c.url.includes("publish"));
  assert.strictEqual(bodyOf(containerCall).image_url, "https://cdn.example.com/a.jpg");
  assert.strictEqual(containerCall.headers.authorization, "Bearer ig-token");
});

test("Instagram text-only is media_required, not faked", async () => {
  const deps = createNativeDeps({ env: {}, fetchFn: mockFetch([]),
    accounts: { Instagram: { token: "t", id: "ig1" } } });
  const out = await deps.publishPost({ platforms: ["Instagram"], text: "only text" });
  assert.strictEqual(out.results[0].code, "media_required");
});

test("LinkedIn page, X, Mastodon, Telegram, Discord publish shapes", async () => {
  const fetchFn = mockFetch([
    ["api.linkedin.com/rest/posts", 201, {}, { "x-restli-id": "urn:li:share:42" }],
    ["api.x.com/2/tweets", 201, { data: { id: "tweet1" } }],
    ["mastodon.example/api/v1/statuses", 200, { id: "m1", url: "https://mastodon.example/@a/m1" }],
    ["api.telegram.org/botTG/sendMessage", 200, { ok: true, result: { message_id: 7, chat: { id: -100 } } }],
    ["discord.com/api/v10/channels/chan1/messages", 200, { id: "d1", channel_id: "chan1" }],
  ]);
  const deps = createNativeDeps({ env: {}, fetchFn, accounts: {
    "LinkedIn Page": { token: "li", id: "999" },
    "X": { token: "x", handle: "asad" },
    "Mastodon": { token: "ma", instanceUrl: "https://mastodon.example" },
    "Telegram": { token: "TG", chatId: "@mychannel" },
    "Discord": { token: "DC", channelId: "chan1" },
  } });
  const out = await deps.publishPost({
    platforms: ["LinkedIn Page", "X", "Mastodon", "Telegram", "Discord"], text: "Hello world" });
  assert.strictEqual(out.published, 5, JSON.stringify(out.results));
  const li = fetchFn.calls.find((c) => c.url.includes("linkedin"));
  assert.strictEqual(bodyOf(li).author, "urn:li:organization:999");
  assert.strictEqual(out.results[0].id, "urn:li:share:42");
  const dc = fetchFn.calls.find((c) => c.url.includes("discord"));
  assert.strictEqual(dc.headers.authorization, "Bot DC");
});

test("Bluesky: app-password session then createRecord", async () => {
  const fetchFn = mockFetch([
    ["createSession", 200, { accessJwt: "jwt1", did: "did:plc:abc", handle: "asad.bsky.social" }],
    ["createRecord", 200, { uri: "at://did:plc:abc/app.bsky.feed.post/xyz", cid: "cid1" }],
  ]);
  const deps = createNativeDeps({ env: {}, fetchFn,
    accounts: { Bluesky: { handle: "asad.bsky.social", token: "app-pass" } } });
  const out = await deps.publishPost({ platforms: ["Bluesky"], text: "salam" });
  assert.strictEqual(out.results[0].ok, true);
  assert.strictEqual(out.results[0].url, "https://bsky.app/profile/asad.bsky.social/post/xyz");
  const rec = fetchFn.calls.find((c) => c.url.includes("createRecord"));
  assert.strictEqual(rec.headers.authorization, "Bearer jwt1");
  assert.strictEqual(bodyOf(rec).repo, "did:plc:abc");
});

test("Pinterest, Reddit, Dev.to, Hashnode, WordPress publish", async () => {
  const fetchFn = mockFetch([
    ["api.pinterest.com/v5/pins", 201, { id: "pin1" }],
    ["oauth.reddit.com/api/submit", 200, { json: { errors: [], data: { id: "r1", url: "https://reddit.com/r/test/r1" } } }],
    ["dev.to/api/articles", 201, { id: 5, url: "https://dev.to/a/b" }],
    ["gql.hashnode.com", 200, { data: { publishPost: { post: { id: "h1", url: "https://blog.example/p" } } } }],
    ["example.com/wp-json/wp/v2/posts", 201, { id: 11, link: "https://example.com/hello" }],
  ]);
  const deps = createNativeDeps({ env: {}, fetchFn, accounts: {
    "Pinterest": { token: "p", boardId: "b1" },
    "Reddit": { token: "r", subreddit: "test" },
    "Dev.to": { token: "devkey" },
    "Hashnode": { token: "hn", publicationId: "pub1" },
    "WordPress": { siteUrl: "https://example.com", username: "asad", token: "app pw" },
  } });
  const out = await deps.publishPost({
    platforms: ["Pinterest", "Reddit", "Dev.to", "Hashnode", "WordPress"],
    title: "Hello", text: "Body text", mediaUrls: ["https://cdn.example.com/i.png"] });
  assert.strictEqual(out.published, 5, JSON.stringify(out.results));
  const wp = fetchFn.calls.find((c) => c.url.includes("wp-json"));
  assert.ok(wp.headers.authorization.startsWith("Basic "));
  const reddit = fetchFn.calls.find((c) => c.url.includes("reddit"));
  assert.ok(reddit.body.includes("sr=test"));
});

test("WhatsApp send via Meta API + recipient_required honesty", async () => {
  const fetchFn = mockFetch([["/phone1/messages", 200, { messages: [{ id: "wamid.1" }] }]]);
  const deps = createNativeDeps({ env: {}, fetchFn,
    accounts: { "WhatsApp Business": { token: "wa", phoneNumberId: "phone1" } } });
  const noTo = await deps.publishPost({ platforms: ["WhatsApp Business"], text: "hi" });
  assert.strictEqual(noTo.results[0].code, "recipient_required");
  const sent = await deps.sendWhatsApp(null, "923001234567", "Salam, order ready hai");
  assert.strictEqual(sent.ok, true); assert.strictEqual(sent.id, "wamid.1");
  assert.strictEqual(bodyOf(fetchFn.calls[0]).messaging_product, "whatsapp");
  const dm = await deps.sendDm(null, "WhatsApp Business", "923001234567", "reply");
  assert.strictEqual(dm.ok, true);
});

test("env fallback fills token/id when account map is empty", async () => {
  const fetchFn = mockFetch([["api.telegram.org/botENVTOK/sendMessage", 200,
    { ok: true, result: { message_id: 1, chat: { id: 5 } } }]]);
  const deps = createNativeDeps({ accounts: {}, fetchFn,
    env: { TELEGRAM_BOT_TOKEN: "ENVTOK", TELEGRAM_CHAT_ID: "@chan" } });
  const out = await deps.publishPost({ platforms: ["Telegram"], text: "env works" });
  assert.strictEqual(out.results[0].ok, true);
});

test("per-user accounts merge over base accounts", async () => {
  const fetchFn = mockFetch([["api.x.com/2/tweets", 201, { data: { id: "t9" } }]]);
  const deps = createNativeDeps({ accounts: {}, env: {}, fetchFn });
  const out = await deps.publishNow({ accounts: { X: { token: "user-x", handle: "u" } } },
    { platforms: ["X"], text: "from user account" });
  assert.strictEqual(out.results[0].ok, true);
  assert.strictEqual(fetchFn.calls[0].headers.authorization, "Bearer user-x");
});

test("API error is honest api_error and token is redacted", async () => {
  const fetchFn = mockFetch([["api.x.com/2/tweets", 401,
    { error: { message: "bad token SECRET123 rejected" } }]]);
  const deps = createNativeDeps({ env: {}, fetchFn, accounts: { X: { token: "SECRET123" } } });
  const out = await deps.publishPost({ platforms: ["X"], text: "hi" });
  assert.strictEqual(out.results[0].code, "api_error");
  assert.strictEqual(out.results[0].status, 401);
  assert.ok(!out.results[0].message.includes("SECRET123"));
});

test("analytics: live fetch map, manual + not-connected honest", async () => {
  const fetchFn = mockFetch([
    ["graph.facebook.com/v21.0/ig1?", 200, { username: "asad", followers_count: 1200, follows_count: 10, media_count: 33 }],
    ["app.bsky.actor.getProfile", 200, { handle: "a.bsky.social", followersCount: 55, followsCount: 5, postsCount: 9 }],
    ["youtube/v3/channels", 200, { items: [{ snippet: { title: "Chan" },
      statistics: { subscriberCount: "800", viewCount: "9000", videoCount: "12" } }] }],
  ]);
  const deps = createNativeDeps({ env: {}, fetchFn, accounts: {
    "Instagram": { token: "ig", id: "ig1" },
    "Bluesky": { handle: "a.bsky.social", token: "pw" },
    "YouTube": { token: "yt", channelId: "UC1" },
  } });
  const all = await deps.fetchAnalytics({ role: "owner" });
  assert.strictEqual(Object.keys(all).length, PLATFORMS.length);
  assert.strictEqual(all["Instagram"].metrics.followers, 1200);
  assert.strictEqual(all["Instagram"].source, "live");
  assert.strictEqual(all["Bluesky"].metrics.followers, 55);
  assert.strictEqual(all["YouTube"].metrics.followers, 800);
  assert.strictEqual(all["Snapchat"].code, "manual_route");
  assert.strictEqual(all["X"].connected, false);
  assert.strictEqual(all["X"].code, "not_connected");
});

test("inbox: Meta + Telegram + Bluesky threads; WhatsApp webhook honesty", async () => {
  const fetchFn = mockFetch([
    ["/123/conversations", 200, { data: [{ id: "conv1", updated_time: "2026-12-19T00:00:00Z",
      participants: { data: [{ id: "999", name: "Customer" }, { id: "123", name: "Page" }] },
      messages: { data: [{ message: "price?" }] } }] }],
    ["api.telegram.org/botTG/getUpdates", 200, { ok: true, result: [
      { message: { chat: { id: 42, type: "private" }, message_id: 3, from: { username: "buyer" },
        text: "salam", date: 1766100000 } }] }],
    ["createSession", 200, { accessJwt: "jwt", did: "did:plc:me" }],
    ["chat.bsky.convo.listConvos", 200, { convos: [{ id: "convo1", unreadCount: 2,
      members: [{ did: "did:plc:me", handle: "me" }, { did: "did:plc:other", handle: "other.bsky.social" }],
      lastMessage: { text: "hey", sentAt: "2026-12-19T01:00:00Z" } }] }],
  ]);
  const deps = createNativeDeps({ env: {}, fetchFn, accounts: {
    "Facebook Page": { token: "fb", id: "123" },
    "Telegram": { token: "TG", chatId: "@c" },
    "Bluesky": { handle: "me.bsky.social", token: "pw" },
    "WhatsApp Business": { token: "wa", phoneNumberId: "p1" },
  } });
  const threads = await deps.fetchInbox(null, null);
  const fb = threads.find((t) => t.platform === "Facebook Page");
  assert.strictEqual(fb.from, "Customer"); assert.strictEqual(fb.text, "price?");
  assert.ok(threads.some((t) => t.platform === "Telegram" && t.id === "42"));
  assert.ok(threads.some((t) => t.platform === "Bluesky" && t.from === "other.bsky.social"));
  const wa = await deps.fetchInbox(null, "WhatsApp Business");
  assert.strictEqual(wa[0].code, "no_api");
  assert.ok(/webhook/i.test(wa[0].message));
});

test("sendDm: Discord opens DM channel, Mastodon direct status, LinkedIn no_api", async () => {
  const fetchFn = mockFetch([
    ["discord.com/api/v10/users/@me/channels", 200, { id: "dmchan" }],
    ["discord.com/api/v10/channels/dmchan/messages", 200, { id: "m1" }],
    ["mastodon.example/api/v1/statuses", 200, { id: "s1" }],
  ]);
  const deps = createNativeDeps({ env: {}, fetchFn, accounts: {
    "Discord": { token: "DC", channelId: "c1" },
    "Mastodon": { token: "ma", instanceUrl: "https://mastodon.example" },
    "LinkedIn Profile": { token: "li", id: "1" },
  } });
  assert.strictEqual((await deps.sendDm(null, "Discord", "user42", "hi")).ok, true);
  const ma = await deps.sendDm(null, "Mastodon", "friend@mastodon.example", "salam");
  assert.strictEqual(ma.ok, true);
  const statusCall = fetchFn.calls.find((c) => c.url.includes("mastodon.example"));
  assert.strictEqual(bodyOf(statusCall).visibility, "direct");
  const li = await deps.sendDm(null, "LinkedIn Profile", "x", "hi");
  assert.strictEqual(li.code, "no_api");
});

test("comments: YouTube fetch + reply, Bluesky uri::cid reply, Dev.to reply no_api", async () => {
  const fetchFn = mockFetch([
    ["youtube/v3/commentThreads", 200, { items: [{ id: "thread1",
      snippet: { videoId: "vid1", topLevelComment: { id: "comment1",
        snippet: { authorDisplayName: "Viewer", textOriginal: "great video",
          publishedAt: "2026-12-19T00:00:00Z", likeCount: 4 } } } }] }],
    ["youtube/v3/comments?part=snippet", 200, { id: "reply1" }],
    ["createSession", 200, { accessJwt: "jwt", did: "did:plc:me" }],
    ["listNotifications", 200, { notifications: [
      { uri: "at://did:plc:x/app.bsky.feed.post/1", cid: "cidX", reason: "reply",
        author: { handle: "fan.bsky.social" }, record: { text: "nice!" }, indexedAt: "2026-12-19T00:00:00Z" },
      { uri: "at://did:plc:y/app.bsky.feed.like/1", cid: "cidY", reason: "like",
        author: { handle: "liker" }, record: {}, indexedAt: "2026-12-19T00:00:00Z" }] }],
    ["createRecord", 200, { uri: "at://did:plc:me/app.bsky.feed.post/r1", cid: "cidR" }],
  ]);
  const deps = createNativeDeps({ env: {}, fetchFn, accounts: {
    "YouTube": { token: "yt", channelId: "UC1" },
    "Bluesky": { handle: "me.bsky.social", token: "pw" },
    "Dev.to": { token: "devkey" },
  } });
  const yt = await deps.fetchComments(null, "YouTube");
  assert.strictEqual(yt[0].text, "great video"); assert.strictEqual(yt[0].id, "comment1");
  const reply = await deps.replyComment(null, "YouTube", "comment1", "thanks!");
  assert.strictEqual(reply.ok, true);
  const bs = await deps.fetchComments(null, "Bluesky");
  assert.strictEqual(bs.length, 1); // like filtered out
  assert.strictEqual(bs[0].id, "at://did:plc:x/app.bsky.feed.post/1::cidX");
  const bsReply = await deps.replyComment(null, "Bluesky", bs[0].id, "shukriya");
  assert.strictEqual(bsReply.ok, true);
  const devReply = await deps.replyComment(null, "Dev.to", "abc", "hi");
  assert.strictEqual(devReply.code, "no_api");
});

test("competitors: Bluesky public profile + content, unknown platform honest", async () => {
  const fetchFn = mockFetch([
    ["app.bsky.actor.getProfile", 200, { handle: "rival.bsky.social", displayName: "Rival",
      followersCount: 5000, postsCount: 100 }],
    ["app.bsky.feed.getAuthorFeed", 200, { feed: [{ post: {
      uri: "at://did:plc:r/app.bsky.feed.post/p1", record: { text: "viral" },
      likeCount: 10, repostCount: 2, replyCount: 3 } }] }],
  ]);
  const deps = createNativeDeps({ accounts: {}, env: {}, fetchFn });
  const out = await deps.fetchCompetitors(null, { platform: "Bluesky", handles: ["rival.bsky.social"] });
  assert.strictEqual(out.competitors[0].reach, 5000);
  assert.strictEqual(out.content[0].engagement, 15);
  const snap = await deps.fetchCompetitors(null, { platform: "Snapchat", handles: ["x"] });
  assert.strictEqual(snap.errors[0].code, "manual_route");
});

test("coverage map: native/manual/no_api per platform, connected flag", () => {
  const deps = createNativeDeps({ env: {}, fetchFn: mockFetch([]),
    accounts: { X: { token: "x" }, Telegram: { token: "t", chatId: "@c" } } });
  const cov = Object.fromEntries(deps.coverage().map((c) => [c.platform, c]));
  assert.strictEqual(Object.keys(cov).length, 25);
  assert.strictEqual(cov["X"].publish, "native"); assert.strictEqual(cov["X"].connected, true);
  assert.strictEqual(cov["Facebook Group"].publish, "manual_route");
  assert.strictEqual(cov["WhatsApp Business"].inbox, "webhook_only"); // fetch API nahi, webhook/QR store
  assert.strictEqual(cov["WhatsApp Business"].dmSend, "native");
  assert.strictEqual(cov["YouTube"].comments, "native");
  assert.strictEqual(cov["Twitch"].publish, "unsupported"); // live-only, honest no_api at runtime
  assert.strictEqual(cov["Twitch"].analytics, "live");
});

test("slug platform keys + slug targets work", async () => {
  const fetchFn = mockFetch([["api.x.com/2/tweets", 201, { data: { id: "t1" } }]]);
  const deps = createNativeDeps({ env: {}, fetchFn, accounts: { x: { token: "tok" } } });
  const out = await deps.publishPost({ platforms: ["x"], text: "slug ok" });
  assert.strictEqual(out.results[0].platform, "X");
  assert.strictEqual(out.results[0].ok, true);
});

test("deps object exposes every complete-routes dependency", () => {
  const deps = createNativeDeps({ accounts: {}, env: {}, fetchFn: mockFetch([]) });
  for (const k of ["publishNow", "fetchAnalytics", "fetchInbox", "sendDm",
    "fetchComments", "replyComment", "fetchCompetitors", "publishPost", "fetchAnalyticsAll"]) {
    assert.strictEqual(typeof deps[k], "function", k);
  }
  // accountFor must never leak tokens
  const deps2 = createNativeDeps({ env: {}, fetchFn: mockFetch([]), accounts: { X: { token: "SECRET", handle: "h" } } });
  assert.ok(!JSON.stringify(deps2.accountFor("X")).includes("SECRET"));
});
