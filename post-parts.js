/* Extra parts of a post that live in their own files (Comment to DM, photos and videos, the choices for each platform).
   app.js keeps, saves and restores these values; each part draws its own controls.

   A part: { key, read(), write(value|null), check?(platforms) -> "" or an error, badge?(post) -> html,
             media?(post) -> html, menu?(post) -> [[label, action]] }
   key is the field on the post: post.dm, post.files or post.opts. Menu clicks arrive as a "omni-post-part" event. */
(() => {
  "use strict";
  const parts = [];
  const line = (v, n) => typeof v === "string" ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u202A-\u202E\u2066-\u2069]/g, "").trim().slice(0, n) : "";
  const webLink = v => {
    try { const u = new URL(line(v, 500)); return /^https?:$/.test(u.protocol) && !u.username && !u.password ? u.href.slice(0, 500) : ""; }
    catch { return ""; }
  };

  /* Comment to DM: a person comments, and gets one message with the link.
     { on, match: "any"|"word", words: "GUIDE, LINK", message, link, reply, siteId } */
  const DM_PLATFORMS = ["Instagram", "Facebook Page"]; // the only two where Meta lets an app message a commenter
  const wordList = v => [...new Set(String(v || "").split(/[,\n]/).map(w => w.trim()).filter(Boolean).map(w => w.slice(0, 40)))].slice(0, 10);
  /* Up to 5 public answers, one on each line. The server picks one by chance for each comment. */
  const replyList = v => [...new Set((Array.isArray(v) ? v.join("\n") : String(v || "")).split(/\r?\n/).map(t => line(t, 300)).filter(Boolean))].slice(0, 5);
  function cleanDm(v) {
    if (typeof v === "string") { try { v = JSON.parse(v); } catch { return null; } }
    if (!v || typeof v !== "object" || Array.isArray(v)) return null;
    const rule = { on: v.on !== false, match: v.match === "any" ? "any" : "word", words: wordList(v.words).join(", "),
      message: line(v.message, 900), link: webLink(v.link), reply: replyList(v.reply).join("\n"), siteId: line(v.siteId, 80) };
    return rule.message || rule.link ? rule : null;
  }
  const UNSPACED = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u;
  /* Whole words only, any case: "guide" matches "GUIDE please!", not "guidelines". */
  function matches(rule, text) {
    const r = cleanDm(rule), t = String(text || "").normalize("NFC");
    if (!r || !r.on || !t.trim()) return "";
    if (r.match === "any") return "any";
    return wordList(r.words).find(w => hasWord(t, w)) || "";
  }
  /* The same rule as containsWholeWord on the server. Languages written without spaces use the browser's own word breaks. */
  function hasWord(text, word) {
    const clean = v => String(v || "").normalize("NFC").replace(/[\uFE00-\uFE0F\u20E3]+/g, " "), t = clean(text), w = clean(word).trim();
    if (!w) return false;
    const edge = "[^\\p{L}\\p{N}\\p{M}]", literal = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp("(?:^|" + edge + ")" + literal + "(?:$|" + edge + ")", "iu").test(t)) return true;
    if (!UNSPACED.test(w) || !Intl.Segmenter) return false;
    const edges = new Set([t.length]);
    for (const part of new Intl.Segmenter(undefined, { granularity: "word" }).segment(t)) edges.add(part.index);
    for (const at of t.matchAll(new RegExp(literal, "giu"))) if (edges.has(at.index) && edges.has(at.index + at[0].length)) return true;
    return false;
  }
  /* The message exactly as the person receives it. {{username}} is the name both here and on the server. */
  function dmText(rule, username) {
    const r = cleanDm(rule); if (!r) return "";
    const who = line(username, 80).replace(/^@+/, "");
    const body = r.message.replace(/\{\{\s*username\s*\}\}/gi, who ? (/\s/.test(who) ? who : "@" + who) : "there");
    return r.link && !body.includes(r.link) ? (body ? body + "\n\n" : "") + r.link : body;
  }

  /* Photos and videos: only their description is kept on the post. The files are in IndexedDB. */
  function cleanFiles(v) {
    if (typeof v === "string") { try { v = JSON.parse(v); } catch { return []; } }
    const num = n => Number.isFinite(+n) && +n > 0 ? Math.round(+n) : 0;
    return (Array.isArray(v) ? v : []).filter(f => f && typeof f === "object" && /^[A-Za-z0-9_-]{6,80}$/.test(f.id || "")).slice(0, 10)
      .map(f => ({ id: f.id, name: line(f.name, 160) || "File", kind: f.kind === "video" ? "video" : "image", mime: line(f.mime, 80), size: num(f.size), w: num(f.w), h: num(f.h), ...(line(f.alt, 1000) ? { alt: line(f.alt, 1000) } : {}), ...(f.kind === "video" && +f.cover > 0 && +f.cover < 36000 ? { cover: Math.round(+f.cover * 10) / 10 } : {}),
        ...(/^med_[a-f0-9]{18}$/.test(f.asset || "") ? { asset: f.asset, asset_at: line(f.asset_at, 320) } : {}), // its copy in the media library of the server, and which server and team that is
        ...(typeof f.from === "string" && f.from !== f.id && /^[A-Za-z0-9_-]{6,80}$/.test(f.from) ? { from: f.from } : {}), /* from: the photo as it was before the logo was put on it */
        ...(typeof f.full === "string" && f.full !== f.id && /^[A-Za-z0-9_-]{6,80}$/.test(f.full) ? { full: f.full, ...(Array.isArray(f.cut) && f.cut.length === 2 && f.cut.every(n => +n >= 0 && +n <= 1) ? { cut: f.cut.map(Number) } : {}) } : {}) })); /* full: the photo as it was before it was cropped */
  }

  /* What each platform lets a person choose for one post, kept in post.opts[platform].
     k name, l label, t kind of field, of choices [value, label, value on the server], max length, many how many,
     need the message when it is missing, when {field: [values]} shows it only then, m its name on the server. */
  const AS = { k: "as", l: "Post this as", t: "pick", of: [["feed", "Feed post"], ["reel", "Reel"], ["story", "Story"]] };
  const NOT_STORY = { as: ["", "feed", "reel"] };
  const title = (max, need, more) => ({ k: "title", l: "Title", t: "text", max, need, m: "title", first: true, ...more });
  const tags = (many, max) => ({ k: "tags", l: "Tags", t: "names", many, max, m: "tags" });
  const insta = (names, as) => [{ ...AS, m: as, of: as === "placement" ? AS.of : [["feed", "Feed post", "post"], ["reel", "Reel"], ["story", "Story"]] },
    { k: "with", l: "Invite collaborators", t: "names", many: 3, max: 30, m: "collaborators", when: NOT_STORY, at: true, hint: "Up to 3 Instagram names. Each of them has to accept." },
    { k: "place", l: "Place", t: "text", max: 160, m: "location", when: NOT_STORY },
    { k: "reelOnly", l: "Keep the Reel out of the feed", t: "on", m: "share_to_feed", off: true, when: { as: ["reel"] } }];
  const tiktok = more => [{ k: "who", l: "Who can see it", t: "pick", m: "privacy_level", of: [["", "Choose in TikTok"], ["all", "Everyone", "PUBLIC_TO_EVERYONE"], ["friends", "Friends", "MUTUAL_FOLLOW_FRIENDS"], ...(more ? [["followers", "Followers", "FOLLOWER_OF_CREATOR"]] : []), ["me", "Only me", "SELF_ONLY"]] },
    { k: "label", l: "Paid content label", t: "pick", of: [["", "Not needed"], ["own", "Promotes my own brand"], ["paid", "Paid partnership"]] },
    { k: "noComment", l: "No comments", t: "on", m: "disable_comment" }, { k: "noDuet", l: "No Duet", t: "on", m: "disable_duet" }, { k: "noStitch", l: "No Stitch", t: "on", m: "disable_stitch" },
    { k: "ai", l: "Label as made with AI", t: "on", ...(more ? { m: "video_made_with_ai" } : {}) }];
  const LINKED = [{ k: "poll", l: "Poll", t: "poll" }, { k: "doc", l: "Document", t: "file", accept: ".pdf,.doc,.docx,.ppt,.pptx", hint: "PDF, Word or PowerPoint, up to 100 MB and 300 pages. LinkedIn shows it as pages to swipe." },
    { k: "docTitle", l: "Title of the document", t: "text", max: 200, m: "carousel_title", when: { doc: true } }];
  const replies = (of, m) => ({ k: "who", l: "Who can reply", t: "pick", m, of });
  const thread = max => ({ k: "thread", l: "Thread", t: "thread", max });
  const EVENT = { kind: ["event", "offer"] };
  const OPTIONS = {
    "Instagram": insta(3, "placement"), "Instagram Standalone": insta(3, "post_type"),
    "Facebook Page": [AS],
    "LinkedIn Profile": [{ k: "who", l: "Who can see it", t: "pick", m: "visibility", of: [["", "Anyone", "PUBLIC"], ["connections", "Connections only", "CONNECTIONS"]] }, ...LINKED],
    "LinkedIn Page": LINKED,
    "YouTube": [title(100, "YouTube needs a title."), { k: "as", l: "Post this as", t: "pick", of: [["video", "Video"], ["short", "Short"]] },
      { k: "who", l: "Who can see it", t: "pick", m: "privacy", of: [["", "Public", "public"], ["unlisted", "Unlisted", "unlisted"], ["private", "Private", "private"]] },
      { k: "kids", l: "Made for kids", t: "pick", m: "made_for_kids", of: [["", "Answer in YouTube"], ["no", "No", false], ["yes", "Yes", true]] },
      tags(30, 64), { k: "thumb", l: "Thumbnail", t: "file", accept: "image/jpeg,image/png", hint: "JPG or PNG, 1280 x 720." }],
    "TikTok": tiktok(false), "TikTok Business": tiktok(true),
    "X (Twitter)": [replies([["", "Everyone", "everyone"], ["following", "Accounts I follow", "following"], ["mentioned", "Only people I mention", "mentionedUsers"]], "reply_settings"), thread(280)],
    "Threads": [replies([["", "Everyone", "everyone"], ["following", "Accounts I follow", "accounts_you_follow"], ["mentioned", "Only people I mention", "mentioned_only"]], "reply_control"),
      { k: "topic", l: "Topic", t: "text", max: 50, m: "topic_tag", bad: /[.&]/g, hint: "One topic, without a full stop or &." }, thread(500)],
    "Pinterest": [{ k: "board", l: "Board", t: "text", max: 128, need: "Choose the board for this Pin.", seen: true, hint: "The name of the board, as it is written on Pinterest." }, title(100), { k: "link", l: "Link", t: "url", m: "link" }],
    "Google Business Profile": [{ k: "kind", l: "Type of post", t: "pick", m: "topic_type", of: [["", "Update", "STANDARD"], ["event", "Event", "EVENT"], ["offer", "Offer", "OFFER"]] },
      { k: "title", l: "Name of the event or offer", t: "text", max: 58, need: "Give the event or offer a name.", when: EVENT },
      { k: "from", l: "Starts", t: "date", need: "Choose the first day.", when: EVENT }, { k: "to", l: "Ends", t: "date", need: "Choose the last day.", when: EVENT },
      { k: "code", l: "Offer code", t: "text", max: 58, when: { kind: ["offer"] } }, { k: "terms", l: "Terms of the offer", t: "text", max: 500, when: { kind: ["offer"] } },
      { k: "button", l: "Button", t: "pick", m: "cta_type", when: { kind: ["", "event"] }, of: [["", "No button"], ["BOOK", "Book", "BOOK"], ["ORDER", "Order online", "ORDER"], ["SHOP", "Buy", "SHOP"], ["LEARN_MORE", "Learn more", "LEARN_MORE"], ["SIGN_UP", "Sign up", "SIGN_UP"], ["CALL", "Call now", "CALL"]] },
      { k: "link", l: "Link of the button", t: "url", m: "cta_url", need: "Add the link the button opens.", when: { kind: ["", "event"], button: ["BOOK", "ORDER", "SHOP", "LEARN_MORE", "SIGN_UP"] } },
      { k: "redeem", l: "Link to use the offer", t: "url", when: { kind: ["offer"] } }],
    "Telegram Channel": [{ k: "silent", l: "Send without sound", t: "on", m: "disable_notification" }, { k: "noPreview", l: "Hide the link preview", t: "on", m: "disable_web_page_preview" }],
    "Discord": [{ k: "silent", l: "Send without a notification", t: "on", m: "suppress_notifications" }],
    "Reddit": [{ k: "sub", l: "Community", t: "text", max: 64, need: "Choose the community, for example r/smallbusiness.", seen: true, m: "subreddit" }, title(300, "Reddit needs a title."), { k: "nsfw", l: "18+", t: "on", m: "nsfw" }, { k: "spoiler", l: "Spoiler", t: "on", m: "spoiler" }],
    "WordPress": [title(500, "WordPress needs a title.")], "Dev.to": [title(128, "Dev.to needs a title."), tags(4, 30)], "Hashnode": [title(250, "Hashnode needs a title."), tags(5, 40)],
    "Medium": [title(100, "Medium needs a title."), tags(5, 25)], "Tumblr": [title(256), tags(30, 64)], "Listmonk": [title(256, "The email needs a subject.", { l: "Subject", m: "subject" })],
    "Lemmy": [title(200, "Lemmy needs a title."), { k: "nsfw", l: "18+", t: "on", m: "nsfw" }], "Dribbble": [title(255, "Dribbble needs a title.")],
    "Mastodon": [{ k: "warning", l: "Content warning", t: "text", max: 500, m: "spoiler_text", hint: "Hides the post behind these words." }]
  };
  const POLL_DAYS = [[1, "1 day"], [3, "3 days"], [7, "1 week"], [14, "2 weeks"]];
  const optShown = (f, o) => !f.when || Object.entries(f.when).every(([k, v]) => v === true ? !!o[k] : v.includes(o[k] || ""));
  function cleanOption(f, v) {
    if (f.t === "on") return v === true || undefined;
    if (f.t === "pick") return f.of.some(c => c[0] && c[0] === v) ? v : undefined;
    if (f.t === "text") return (f.bad ? line(v, f.max).replace(f.bad, "") : line(v, f.max)) || undefined;
    if (f.t === "url") return webLink(v) || undefined;
    if (f.t === "date") return /^\d{4}-\d\d-\d\d$/.test(v || "") ? v : undefined;
    if (f.t === "names") { const list = [...new Set((Array.isArray(v) ? v : String(v || "").split(/[,\n]/)).map(x => line(x, f.max).replace(f.at ? /^@+|\s+/g : /^#+/, "")).filter(Boolean))].slice(0, f.many); return list.length ? list : undefined; }
    if (f.t === "thread") { const list = (Array.isArray(v) ? v : []).filter(x => typeof x === "string").map(x => x.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u202A-\u202E\u2066-\u2069]/g, "").slice(0, 10000)).slice(0, 24); return list.some(x => x.trim()) ? list : undefined; }
    if (f.t === "file") return v && typeof v === "object" && /^[A-Za-z0-9_-]{6,80}$/.test(v.id || "") ? { id: v.id, name: line(v.name, 160) || "File", size: +v.size > 0 ? Math.round(+v.size) : 0, mime: line(v.mime, 120) } : undefined;
    if (f.t === "poll") { if (!v || typeof v !== "object") return undefined; const a = (Array.isArray(v.a) ? v.a : []).slice(0, 4).map(x => line(x, 30)), days = +v.days; return { q: line(v.q, 140), a, days: POLL_DAYS.some(d => d[0] === days) ? days : 7 }; }
  }
  function cleanOpts(v) {
    if (typeof v === "string") { try { v = JSON.parse(v); } catch { return null; } }
    if (!v || typeof v !== "object" || Array.isArray(v)) return null;
    const out = {};
    for (const [name, fields] of Object.entries(OPTIONS)) {
      const from = Object.hasOwn(v, name) && v[name]; if (!from || typeof from !== "object") continue;
      const o = {}; for (const f of fields) { const x = cleanOption(f, from[f.k]); if (x !== undefined) o[f.k] = x; }
      if (Object.keys(o).length) out[name] = o;
    }
    return Object.keys(out).length ? out : null;
  }
  const optsOf = post => (post && post.opts && post.opts[post.platform]) || {};
  /* The choices of one platform in words: [[label, value]]. Used in Queue, when a post is copied, and in Post now. */
  function optLines(platform, o) {
    const out = [];
    for (const f of OPTIONS[platform] || []) {
      const v = o && o[f.k]; if (v === undefined || !optShown(f, o)) continue;
      if (f.t === "on") out.push([f.l, ""]);
      else if (f.t === "pick") out.push([f.l, f.of.find(c => c[0] === v)[1]]);
      else if (f.t === "names") out.push([f.l, v.map(x => (f.at ? "@" : "") + x).join(", ")]);
      else if (f.t === "file") out.push([f.l, v.name]);
      else if (f.t === "poll") { if (v.q || v.a.some(Boolean)) out.push(["Poll", v.q + "\n" + v.a.filter(Boolean).map(x => "- " + x).join("\n") + "\nOpen for " + POLL_DAYS.find(d => d[0] === v.days)[1]]); }
      else if (f.t === "thread") v.filter(x => x.trim()).forEach((x, i) => out.push(["Post " + (i + 2) + " of the thread", x]));
      else out.push([f.l, v]);
    }
    return out;
  }
  const atClock = s => Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + String(Math.round(s % 60 * 10) / 10);
  /* Alt texts and video covers have to be set in the app of the platform too, so they are part of the copied text. */
  const fileLines = post => { const list = cleanFiles(post && post.files); return list.flatMap((f, i) => { const n = list.length > 1 ? " " + (i + 1) : "";
    return [...(f.cover ? [["Cover of video" + n, "the picture at " + atClock(f.cover)]] : []), ...(f.alt ? [["Alt text" + (n ? " of picture" + n : ""), f.alt]] : [])]; }); };
  const optText = post => [...optLines(post.platform, optsOf(post)), ...fileLines(post)].map(([l, v]) => l + (v ? ": " + v : "")).join("\n");
  /* Short, for one line in a list. */
  const optShort = post => { const o = optsOf(post), out = [];
    for (const f of OPTIONS[post.platform] || []) { const v = o[f.k]; if (v === undefined || !optShown(f, o)) continue;
      out.push(f.t === "on" ? f.l : f.t === "pick" ? (["as", "kind"].includes(f.k) ? "" : f.l + ": ") + f.of.find(c => c[0] === v)[1] : f.t === "names" ? (f.at ? "with " : f.l + ": ") + v.map(x => (f.at ? "@" : "") + x).join(", ")
        : f.t === "poll" ? "Poll" : f.t === "thread" ? "Thread of " + (v.filter(x => x.trim()).length + 1) : f.t === "file" ? f.l + ": " + v.name : f.l + ": " + v); }
    return out.join(", "); };
  /* Missing answers, only asked for when a post is about to be planned: [[field, message]]. */
  function optMissing(platform, o = {}) {
    const out = [];
    for (const f of OPTIONS[platform] || []) {
      if (!optShown(f, o)) continue; const v = o[f.k];
      if (f.need && !v) out.push([f.k, f.need]);
      if (f.t === "poll" && v && (!v.q || v.a.filter(Boolean).length < 2)) out.push([f.k, "A poll needs a question and at least 2 answers."]);
    }
    if (o.from && o.to && o.to < o.from) out.push(["to", "The last day is before the first day."]);
    if (/^TikTok/.test(platform) && o.label === "paid" && o.who === "me") out.push(["who", "TikTok does not allow a paid partnership that only you can see."]);
    return out;
  }
  /* platform_meta for the server: only names the server knows. */
  function optMeta(platform, o) {
    const out = {};
    for (const f of OPTIONS[platform] || []) { const v = o && o[f.k]; if (!f.m || v === undefined || !optShown(f, o)) continue;
      const x = f.t === "on" ? !f.off : f.t === "pick" ? f.of.find(c => c[0] === v)[2] ?? v : f.k === "sub" ? v.replace(/^\/?r\//i, "") : v; out[f.m] = x; }
    if (o && /^TikTok/.test(platform)) { if (o.label === "paid") out.brand_content_toggle = true; if (o.label === "own" && platform === "TikTok Business") out.brand_organic_toggle = true; }
    if (o && platform === "Pinterest" && /^\d+$/.test(o.board || "")) out.board_id = o.board;
    if (platform === "TikTok Business") delete out.title;
    return out;
  }
  /* The same way back, for a post that comes from the server. */
  function optsFromMeta(platform, meta) {
    if (typeof meta === "string") { try { meta = JSON.parse(meta); } catch { return null; } }
    if (!meta || typeof meta !== "object") return null; const o = {};
    for (const f of OPTIONS[platform] || []) { const v = f.m && meta[f.m]; if (v === undefined || v === null || !f.m) continue;
      if (f.t === "on") { if (v === !f.off) o[f.k] = true; } else if (f.t === "pick") { const c = f.of.find(c => (c[2] ?? c[0]) === v); if (c && c[0]) o[f.k] = c[0]; } else o[f.k] = v; }
    if (/^TikTok/.test(platform)) { if (meta.brand_content_toggle) o.label = "paid"; else if (meta.brand_organic_toggle) o.label = "own"; }
    if (platform === "Pinterest" && meta.board_id) o.board = meta.board_id;
    return cleanOpts({ [platform]: o });
  }
  /* A post pulled from the server: its own names win, what the server cannot keep stays from the copy in this browser. */
  function optsMerged(platform, meta, old) {
    const mine = (cleanOpts(old) || {})[platform] || {}, theirs = (optsFromMeta(platform, meta) || {})[platform];
    if (!theirs) return cleanOpts({ [platform]: mine });
    const keep = Object.fromEntries((OPTIONS[platform] || []).filter(f => !f.m && mine[f.k] !== undefined).map(f => [f.k, mine[f.k]]));
    return cleanOpts({ [platform]: { ...keep, ...theirs } });
  }
  /* Reel, Story or Short chosen for a platform decides the type of its own copy of the post. */
  const typeFor = (platform, o, type) => { const as = o && o.as; if (as === "reel" || as === "short") return "reel"; if (as === "story") return "story"; if (as === "video") return "video";
    return as === "feed" && ["reel", "story"].includes(type) ? "post" : type || "post"; };
  const optFiles = post => { const o = optsOf(post); return (OPTIONS[post.platform] || []).filter(f => f.t === "file" && o[f.k]).map(f => o[f.k]); };

  const isEmpty = v => !!v && typeof v === "object" && !Array.isArray(v) && !Object.keys(v).length;
  const each = (fn, fallback) => parts.map(p => { try { return fn(p); } catch (e) { console.error("Post part " + p.key, e); return fallback; } });
  window.OmniPostParts = {
    add(part) { parts.push(part); window.dispatchEvent(new CustomEvent("omni-post-parts-changed")); },
    DM_PLATFORMS, cleanDm, matches, dmText, wordList, replyList, cleanFiles,
    OPTIONS, POLL_DAYS, cleanOpts, optShown, optsOf, optLines, optText, optShort, optMissing, optMeta, optsFromMeta, optsMerged, optFiles, typeFor,
    /* what app.js calls */
    clean: x => { const dm = cleanDm(x.dm), files = cleanFiles(x.files), opts = cleanOpts(x.opts), topic = /^[\w-]{3,80}$/.test(x.topicId || "") ? { topicId: x.topicId, topicSlot: line(x.topicSlot, 16), topicItem: line(x.topicItem, 80) } : {}; return { ...topic, ...(dm ? { dm } : {}), ...(files.length ? { files } : {}), ...(opts ? { opts } : isEmpty(x.opts) ? { opts: {} } : {}) }; },
    read: () => Object.fromEntries(each(p => [p.key, p.read() || null], ["", null]).filter(e => e[0])),
    write: source => { each(p => p.write((source && source[p.key]) || null)); },
    check: platforms => each(p => p.check ? p.check(platforms) : "", "").find(Boolean) || "",
    filled: source => ["dm", "files", "opts"].some(k => { const v = source && source[k]; return Array.isArray(v) ? v.length : !!v && !isEmpty(v); }),
    badges: post => each(p => p.badge ? p.badge(post) : "", "").join(""),
    media: post => each(p => p.media ? p.media(post) : "", "").join(""),
    /* One small picture for a post: its first photo or video, otherwise its platform on a light tint. size: "s" 40, "" 56, "l" 72. */
    tile(post, size) {
      const pic = each(p => p.tile ? p.tile(post) : "", "").find(Boolean) || "", name = String(post.platform || "").split(",")[0].trim();
      return `<span class="v-thumb ${size || ""}${pic ? "" : " no-pic"}" aria-hidden="true"${pic ? "" : ` data-dyn="--v-p:${esc(platColor(name))}"`}>${pic || platIcon(name)}</span>`;
    },
    menu: post => each(p => p.menu ? p.menu(post) : [], []).flat()
  };
  document.addEventListener("click", e => {
    const b = e.target instanceof Element && e.target.closest("[data-post-part]");
    if (b) window.dispatchEvent(new CustomEvent("omni-post-part", { detail: { action: b.dataset.postPart, id: Number(b.dataset.postRef), button: b } }));
  });
})();
