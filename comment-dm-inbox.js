/* The Comments page: one card for each post with its comments, the answers to them, and Comment to DM.
   With an account connected on the server, Like, Reply, Hide and Delete go to the platform. Without it the text is copied
   and the post is opened. A DM is never sent from here: the owner sends it and then marks it. */
(() => {
  "use strict";
  const parts = window.OmniPostParts;
  if (!parts || typeof inbox === "undefined") return;
  const DAYS = 7; // Meta allows a private reply for 7 days after the comment
  const $ = id => document.getElementById(id);
  let onlyPost = 0; /* the Queue can open the comments of one post */

  const fold = v => searchFold(String(v || "")).replace(/\s+/g, " ").trim();
  const who = v => fold(v).replace(/^@+/, "");
  const dayGap = ds => Math.round((Date.parse(karachiDate() + "T00:00:00Z") - Date.parse(ds + "T00:00:00Z")) / 864e5);
  const isComment = x => x.kind === "comment" && parts.DM_PLATFORMS.includes(x.platform);
  /* A name with a space is not a username, so it is written without the @. */
  const message = (rule, sender) => {
    const name = String(sender || "").trim().replace(/^@+/, ""), text = parts.dmText(rule, sender);
    return /\s/.test(name) ? text.split("@" + name).join(name) : text;
  };

  /* Posts that have a rule, ready to be compared with a comment. */
  function rulePosts() {
    return posts.filter(p => p.dm && parts.DM_PLATFORMS.includes(p.platform)).map(p => ({ post: p, rule: parts.cleanDm(p.dm), account: who(p.account), text: fold(effectiveVariant(p)) }))
      .filter(r => r.rule)
      .sort((a, b) => b.rule.on - a.rule.on || (b.post.status === "posted") - (a.post.status === "posted") || String(b.post.date || "").localeCompare(String(a.post.date || "")));
  }
  const sameAccount = (x, r) => { const a = who(x.account); return !a || !r.account || a === r.account; };
  /* The post picked by the owner wins. An older comment has only the first words of the post, so those are compared. */
  function ruleFor(x, rules) {
    if (x.post_id) {
      const own = rules.find(r => r.post.id === x.post_id);
      if (own) return own.post.platform === x.platform ? own : null;
      if (posts.some(p => p.id === x.post_id)) return null;
    }
    const words = fold(x.post).replace(/(?:…|\.\.\.)$/, "").trim();
    if (!words) return null;
    return rules.find(r => r.post.platform === x.platform && sameAccount(x, r)
      && (r.text === words || (words.length >= 8 && r.text.startsWith(words)) || (r.text.length >= 8 && words.startsWith(r.text)))) || null;
  }

  /* state: waiting, closed (window over), done, covered (same person already got it), again (a newer comment is
     waiting), aside (the owner closed the comment), stopped (asked not to be contacted), suggest (the word fits a post this comment is not linked to) */
  function build() {
    let find = null; /* Contacts are read once, and only when somebody waits */
    const stopped = x => { if (!find) find = window.OmniContacts?.createFinder?.() || (() => null); return !!(String(x.sender || "").trim() && find(inboxPerson(x))?.optedOut); };
    const rules = rulePosts(), byRow = new Map(), byPost = new Map(rules.map(r => [r.post.id, { ...r, people: new Map() }]));
    if (rules.length) inbox.filter(isComment).forEach(x => {
      const r = ruleFor(x, rules);
      if (!r) {
        if (x.dm_sent) byRow.set(x.id, { state: "done", row: x });
        else if (!x.post && !x.post_id) {
          const fits = rules.find(o => o.rule.match === "word" && o.post.platform === x.platform && sameAccount(x, o) && parts.matches(o.rule, x.message));
          if (fits) byRow.set(x.id, { state: "suggest", row: x, post: fits.post, rule: fits.rule, word: parts.matches(fits.rule, x.message) });
        }
        return;
      }
      const word = parts.matches(r.rule, x.message);
      if (!word && !x.dm_sent) return;
      const people = byPost.get(r.post.id).people, key = who(x.sender) || "row:" + x.id;
      const info = { row: x, post: r.post, rule: r.rule, word };
      byRow.set(x.id, info);
      if (!people.has(key)) people.set(key, []);
      people.get(key).push(info);
    });
    else inbox.forEach(x => { if (x.dm_sent && isComment(x)) byRow.set(x.id, { state: "done", row: x }); });
    byPost.forEach(p => {
      p.asked = p.done = p.waiting = p.late = p.aside = 0;
      p.people.forEach(list => {
        p.asked++;
        const sent = list.find(i => i.row.dm_sent);
        const open = list.filter(i => i.row.status !== "closed").sort((a, b) => String(b.row.received_at || "").localeCompare(String(a.row.received_at || "")));
        const first = sent ? null : open[0], no = !!first && stopped(first.row);
        list.forEach(i => {
          i.age = dayGap(i.row.received_at || karachiDate());
          if (i.row.dm_sent) i.state = "done";
          else if (sent) { i.state = "covered"; i.other = sent.row; }
          else if (no) i.state = "stopped";
          else if (i.age > DAYS) i.state = "closed";
          else if (i.row.status === "closed") i.state = "aside";
          else if (i !== first) { i.state = "again"; i.other = first.row; }
          else i.state = "waiting";
        });
        if (sent) p.done++;
        else if (list.some(i => i.state === "waiting")) p.waiting++;
        else if (list.some(i => i.state === "aside" || i.state === "stopped")) p.aside++;
        else p.late++;
      });
    });
    return { byRow, posts: [...byPost.values()], waiting: [...byRow.values()].filter(i => i.state === "waiting").length };
  }

  /* The Queue asks for every post it draws, so the comments are read once for each time something is drawn. */
  let drawn = null;
  const now = () => { if (!drawn) { drawn = build(); queueMicrotask(() => { drawn = null; }); } return drawn; };
  /* A rule can have several public answers. For an answer by hand each comment gets one of them, always the same one. */
  const publicText = i => { const list = parts.replyList(i.rule.reply); return message({ ...i.rule, message: list.length ? list[i.row.id % list.length] : "", link: "" }, i.row.sender); };
  const publicReply = x => { const i = now().byRow.get(x.id); return i && i.rule && i.rule.reply && i.word ? { text: publicText(i), from: "the public reply of this post's Comment to DM" } : null; };
  window.OmniCommentDmInbox = {
    waiting: id => now().posts.find(p => p.post.id === id)?.waiting || 0,
    asked: (ids, from, to) => now().posts.filter(p => ids.has(p.post.id)).reduce((n, p) => n
      + [...p.people.values()].filter(list => list.some(i => (!from || i.row.received_at >= from) && i.row.received_at <= to)).length, 0),
    setFilter(on) { if ($("cm-filter")) $("cm-filter").value = on ? "dm" : ""; onlyPost = 0; },
    publicReply
  };

  /* ---------- What is kept about the posts themselves (sm-comment-posts) ----------
     A post: { id, platform, account, text, url, photo, video, at, likes, shares, total, post_id, conn, ws, ref, own: [], gone: [], draft }
     An account: { id: "acc:12", conn, ws, platform, account, can: [], loaded }
     own holds comments written by the owner under the post, gone the comments deleted here so a reload does not bring them back. */
  const KEY = "sm-comment-posts", PER_CARD = 3, CARDS = 12;
  const PICTURES = ["Facebook Page", "Facebook Group", "LinkedIn Profile", "LinkedIn Page", "X (Twitter)", "Threads", "Reddit", "Bluesky", "Mastodon"]; /* a comment there can hold a picture */
  const str = (v, n) => typeof v === "string" ? v.slice(0, n) : "", num = v => Number.isSafeInteger(v) && v >= 0 ? v : null;
  const isoTime = v => { const ms = typeof v === "string" ? Date.parse(v) : NaN; return ms > 0 && ms <= Date.now() + 300000 ? new Date(ms).toISOString() : ""; };
  function cleanRecs(list) {
    const seen = new Set();
    return (Array.isArray(list) ? list : []).filter(r => r && typeof r.id === "string" && r.id && r.id.length <= 200 && !seen.has(r.id) && seen.add(r.id)).slice(0, 400).map(r => r.id.startsWith("acc:")
      ? { id: r.id, conn: numId(r.conn), ws: numId(r.ws), platform: str(r.platform, 40), account: str(r.account, 120), can: (Array.isArray(r.can) ? r.can : []).filter(c => ["reply", "comment", "like", "hide", "delete"].includes(c)), loaded: isoTime(r.loaded) }
      : { id: r.id, platform: str(r.platform, 40), account: str(r.account, 120), text: str(r.text, 2200), url: safeUrl(str(r.url, 500)), photo: safeUrl(str(r.photo, 2000)), video: r.video === true, at: isoTime(r.at),
        likes: num(r.likes), shares: num(r.shares), total: num(r.total), post_id: numId(r.post_id), conn: numId(r.conn), ws: numId(r.ws), ref: str(r.ref, 1200), draft: str(r.draft, 5000),
        gone: (Array.isArray(r.gone) ? r.gone : []).filter(g => typeof g === "string" && g.length <= 170).slice(-200),
        own: (Array.isArray(r.own) ? r.own : []).filter(o => o && numId(o.id) && hasVisible(str(o.text, 5000))).slice(-50).map(o => ({ id: numId(o.id), text: str(o.text, 5000), at: isoTime(o.at) || new Date().toISOString(), account: str(o.account, 120), sent: replySent(o.sent), photo: replyPhoto(o.photo) })) });
  }
  let recs = cleanRecs(store.get(KEY, []));
  const saveRecs = () => store.set(KEY, recs);
  const rec = id => recs.find(r => r.id === id);
  window.addEventListener("storage", e => { if (e.key === KEY || e.key === null) { recs = cleanRecs(store.get(KEY, [])); render(); } });

  /* ---------- Connected accounts ---------- */
  const signedIn = () => !!(backend.token && workspaceId);
  const account = conn => signedIn() ? recs.find(r => r.id === "acc:" + conn && r.ws === workspaceId) : null;
  const canDo = (x, action) => !!(x.remote && x.remote.ref && account(x.remote.conn)?.can.includes(action));
  const canPost = r => !!(r && r.ref && r.ws === workspaceId && account(r.conn)?.can.includes("comment"));
  const base = () => "/api/workspaces/" + workspaceId + "/post-comments/accounts";
  const act = (conn, body) => beFetch(base() + "/" + conn + "/actions", { method: "POST", body: JSON.stringify(body) });
  const requestId = () => (crypto.randomUUID ? crypto.randomUUID() : "r" + Date.now().toString(36) + Math.random().toString(36).slice(2).padEnd(16, "0")).replace(/[^A-Za-z0-9_-]/g, "");

  /* ---------- Small pieces ---------- */
  const svg = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="${/^M12 5v/.test(d) ? 3.4 : 1.8}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
  const ICO = { more: "M12 5v.01M12 12v.01M12 19v.01", out: "M14 5h5v5M19 5l-8 8M18 14v4a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4", smile: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01",
    photo: "M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.5 9h.01", saved: "M6 4h12v16l-6-4-6 4z", ai: "M10 4l1.8 4.7L16.5 10.5l-4.7 1.8L10 17l-1.8-4.7L3.5 10.5l4.7-1.8zM18 14l.9 2.1L21 17l-2.1.9L18 20l-.9-2.1L15 17l2.1-.9z" };
  const tint = name => { let h = 0; for (const c of String(name || "").toLowerCase()) h = (h * 31 + c.codePointAt(0)) >>> 0; return h % 6 + 1; };
  const face = typeof faceChip === "function" ? faceChip : (name, platform, size) => `<span class="v-ava ${size || ""}">${avaChip(name || platform || "?").replace("<span ", `<span data-tint="${tint(String(name || "").replace(/^@/, ""))}" `)}${platform ? platChip(platform) : ""}</span>`;
  /* data-cm: what a press does. data-k: the same button after the page was drawn again. */
  const press = (what, ref, label, cls, more) => `<button type="button" class="${cls}" data-cm="${what}" data-ref="${esc(ref)}" data-k="${esc(what + ":" + ref)}"${more || ""}>${label}</button>`;
  const dayText = d => { const t = karachiDate(); return !d ? "" : d === t ? "today" : d === addDaysISO(t, -1) ? "yesterday" : d === addDaysISO(t, 1) ? "tomorrow" : +d.slice(8, 10) + " " + MONTHS_SHORT[+d.slice(5, 7) - 1] + (d.slice(0, 4) === t.slice(0, 4) ? "" : " " + d.slice(0, 4)); };
  const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit", hour12: false });
  const dayOf = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi", year: "numeric", month: "2-digit", day: "2-digit" });
  const big = t => t.charAt(0).toUpperCase() + t.slice(1);
  const fullTime = iso => { const d = new Date(iso); return big(dayText(dayOf.format(d))) + ", " + clock.format(d); };
  function age(at, day) {
    if (!at) return big(dayText(day));
    const m = Math.floor((Date.now() - Date.parse(at)) / 60000);
    return m < 1 ? "Now" : m < 60 ? m + "m" : m < 1440 ? Math.floor(m / 60) + "h" : m < 10080 ? Math.floor(m / 1440) + "d" : big(dayText(dayOf.format(new Date(at))));
  }
  const when = (at, day) => `<time datetime="${esc(at || day)}" title="${esc(at ? fullTime(at) : big(dayText(day)))}">${esc(age(at, day))}</time>`;
  const sortKey = x => x.at || (x.received_at || "") + "T00:00:00";
  const hiddenHere = x => !!(x.hidden || x.remote?.hidden), who2 = x => x.sender || "Unknown sender";
  const answers = x => [..._arr(x.earlier), ...(x.reply ? [{ text: x.reply, at: x.reply_at, sent: x.reply_sent, photo: x.reply_photo, last: true }] : [])];

  /* ---------- Posts and their comments ---------- */
  const live = p => p.status === "posted" || !!p.live_url;
  let found = new Map(); /* the words of a post are looked up once for each drawing */
  function localPost(x) {
    const own = x.post_id && posts.find(p => p.id === x.post_id); if (own) return own;
    if (!x.post) return null;
    const k = x.platform + "|" + x.post;
    if (!found.has(k)) { const p = postByWords(x.platform, x.post); found.set(k, p && live(p) ? p : null); }
    return found.get(k);
  }
  function cardKey(x) {
    const r = x.remote && x.remote.post ? rec(x.remote.post) : null, p = localPost(x) || (r && r.post_id && posts.find(q => q.id === r.post_id));
    if (p) return "p:" + p.id;
    if (r) return r.id;
    return x.post ? "w:" + sliceChars(x.platform + "|" + normHandle(x.account) + "|" + fold(x.post), 180) : "none";
  }
  function cardOf(key) {
    if (key === "none") return { key, none: true, own: [], platform: "", account: "", text: "", url: "" };
    const post = key.startsWith("p:") ? posts.find(p => p.id === +key.slice(2)) : null;
    const r = post ? recs.find(q => q.post_id === post.id && !q.id.startsWith("p:")) : rec(key), mine = post ? rec(key) : r;
    const first = inbox.find(x => x.kind === "comment" && cardKey(x) === key);
    const platform = post?.platform || r?.platform || mine?.platform || first?.platform || "";
    const info = post ? now().posts.find(p => p.post.id === post.id) : null;
    return { key, post, r, mine, platform, info, account: r?.account || (post && post.account) || first?.account || mine?.account || defaultAccountFor(platform),
      text: post ? String(effectiveVariant(post) || "").trim() : r?.text || first?.post || mine?.text || "", url: safeUrl(post?.live_url || r?.url || ""),
      day: post ? post.date : r?.at ? dayOf.format(new Date(r.at)) : "", time: post ? post.time : r?.at ? clock.format(new Date(r.at)) : "",
      own: [...(r && r !== mine ? r.own : []), ...(mine ? mine.own : [])] };
  }
  /* The record a new comment of the owner goes to. */
  function ownRec(card) {
    let r = card.r || card.mine;
    if (!r) { r = { ...cleanRecs([{ id: card.key }])[0], platform: card.platform, account: card.account, text: sliceChars(card.text, 300), post_id: card.post ? card.post.id : 0 }; recs.push(r); }
    return r;
  }

  /* ---------- Filters ---------- */
  const accounts = new Set(); /* "platform|name" of the chosen accounts */
  const accKey = (platform, name) => platform + "|" + normHandle(name);
  const pick = { from: "", to: "" };
  let quick = ""; /* "" all, "open" not answered, "mine" given to me */
  let cardsShown = CARDS, openCards = new Set(), ownOpen = "", ownPhoto = null, replyPic = null;
  const state = () => $("cm-filter")?.value || "", words = () => searchFold(($("cm-search")?.value || "").trim());
  function fits(x, all, f, q, key) {
    if (f === "closed" ? !(hiddenHere(x) || x.status === "closed") : hiddenHere(x) && !q) return false;
    if (f === "new" || f === "replied") { if (x.status !== f) return false; }
    else if (f === "dm") { if (all.byRow.get(x.id)?.state !== "waiting") return false; }
    else if (f === "later" && !x.follow_up) return false;
    if (quick === "open" && (x.reply || x.status === "closed") || quick === "mine" && !isMine(x)) return false;
    if (inboxPlat.comment && x.platform !== inboxPlat.comment) return false;
    if (accounts.size && !accounts.has(accKey(x.platform, x.account))) return false;
    if (pick.from && x.received_at < pick.from || pick.to && x.received_at > pick.to) return false;
    if (onlyPost && key !== "p:" + onlyPost) return false;
    if (!q) return true;
    const p = localPost(x), who = personOf(x);
    return searchFold([x.platform, x.account, x.sender, x.message, x.reply, x.post || "", p ? postTitle(p) : "", x.note || "", who, x.received_at || ""].join(" ")).includes(q);
  }
  const mine = () => inbox.filter(x => x.kind === "comment");
  /* My team knows who has a comment: "me", or somebody from the list. Its name for a row, "" when nobody has it. */
  const hasIt = x => window.OmniTeam?.personOf("cm", x.id, x) || "", personOf = x => { const id = hasIt(x); return id && window.OmniTeam.nameOf(id); };
  const isMine = x => { const id = hasIt(x); return !!id && (id === "me" || id === myId()); };
  /* The name I also have in the list: the person with the signed-in e-mail, or the one chosen once. That choice belongs to the person (sm-me). */
  const myId = () => { const mail = String(backend.token && backend.email || "").toLowerCase(), id = appPrefs().member; return (mail && members.find(m => String(m.email || "").toLowerCase() === mail) || members.find(m => m.id === id))?.id || ""; };
  const narrowed = () => !!(quick || state() || words() || inboxPlat.comment || accounts.size || pick.from || pick.to || onlyPost);

  /* ---------- Drawing ---------- */
  function thumb(c) {
    const files = c.post ? parts.media(c.post) : "", media = c.post && /^(?:https?:|data:image\/)/.test(c.post.media || "") ? c.post.media : "", src = files ? "" : /^data:image\//.test(media) ? media : safeUrl(media) || c.r?.photo || c.mine?.photo || "";
    return `<span class="v-thumb cm-thumb${files || src ? "" : " no-pic"}"${files ? "" : ' aria-hidden="true"'}>${files || (src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async">` : "")}<span class="cm-thumb-plat">${platChip(c.platform)}</span>${(c.r || c.mine)?.video ? '<span class="cm-play"></span>' : ""}</span>`;
  }
  const more = (id, items) => `<span class="acts cm-acts"><button type="button" class="ghost icon-more" aria-haspopup="menu" aria-expanded="false" aria-label="More for ${esc(id.label)}" data-k="more:${esc(id.ref)}" data-act="toggleMore" data-ev="click" data-args='["$this",0]'>${svg(ICO.more)}</button><span class="more-menu" role="menu" hidden>${items.map(i => i === "-" ? '<span class="cm-sep" role="separator"></span>'
    : `<button type="button" role="menuitem"${i[2] ? ` class="danger"` : ""} data-cm="${i[0]}" data-ref="${esc(id.ref)}">${esc(i[1])}</button>`).join("")}</span></span>`;

  function dmLine(x, i, all) {
    if (!i || !i.state) return "";
    const id = x.id, site = siteName(x.platform), line = (text, acts) => `<div class="cm-dm" data-state="${i.state}"><span>${esc(text)}</span>${acts ? `<span class="cm-dm-acts">${acts}</span>` : ""}</div>`;
    if (i.state === "waiting") {
      const left = DAYS - i.age, wrote = i.word === "any" ? "Gets the DM of this post" : "Wrote “" + i.word + "” and waits for the DM";
      return line(wrote + ", " + (left > 0 ? plural(left, "day", "days") + " left" : "last day"), press("dm-open", id, "Copy and open " + esc(site), "ghost small") + press("dm-sent", id, "Mark as sent", "plain small"));
    }
    if (i.state === "stopped") return line("Asked you not to write to them", "");
    if (i.state === "done") return line("DM sent " + dayText(x.dm_sent) + ", marked by you", "");
    if (i.state === "covered") return line("Already got the DM of this post on " + big(dayText(i.other.dm_sent)), "");
    if (i.state === "again") return line("Asked again. The DM is ready on the newer comment", "");
    if (i.state === "closed") return line("Asked for the DM, but the " + DAYS + " days for a private reply are over", press("dm-ask", id, "Write a public reply", "ghost small"));
    if (i.state === "suggest") return line("“" + i.word + "” is a Comment to DM word of “" + sliceChars(postTitle(i.post), 48).trim() + "”", press("dm-link", id, "It is on that post", "ghost small"));
    return "";
  }
  function answerHTML(x, r, n, card) {
    const id = x.id, last = r.last, site = siteName(x.platform), where = r.sent === true ? "On " + site : r.sent ? "Not confirmed, check " + site : "Saved here, not marked as sent";
    const menu = [["copy-reply", "Copy"], ...(last && r.sent !== true ? [["reply-sent", "Mark as sent"]] : []), ...(last && r.sent !== true ? [["edit-reply", "Edit"]] : []), ...(last ? ["-", ["drop-reply", "Remove", 1]] : [])];
    return `<div class="cm-c cm-mine">${face(x.account || card.account || "You", "", "s")}<div class="cm-c-main"><div class="cm-bub"><b>${esc(x.account || card.account || "You")}</b><p>${esc(r.text)}</p>${r.photo ? `<img class="cm-pic-sent" src="${esc(r.photo)}" alt="Picture of this reply">` : ""}</div>
      <div class="cm-line">${r.at ? when("", r.at) : ""}<span class="cm-where"${r.sent === true ? ' data-on' : ""}>${esc(where)}</span>${more({ ref: id + ":" + n, label: "your reply" }, menu)}</div></div></div>`;
  }
  const REACT_PAST = { like: "Liked", love: "Loved", heart: "Hearted", fav: "Favorited", up: "Upvoted", down: "Downvoted", dislike: "Disliked" };
  function commentHTML(x, all, card) {
    const id = x.id, i = all.byRow.get(id), site = siteName(x.platform), person = personOf(x), today = karachiDate(), name = who2(x), draft = x.draft && x.editing === undefined && inboxOpen.comment !== id;
    const reacted = reactionLabel(x.platform, x.reaction, "comment"), likeOn = !!x.reaction, realLike = canDo(x, "like"), first = (PLATFORM_REACTIONS[x.platform] || [["like", "Like"]])[0], likeName = likeOn ? REACT_PAST[x.reaction] || reacted : first[1];
    const likeHelp = (likeOn ? "Take the like back on " : "Like it on ") + site;
    const gone = hiddenHere(x), reach = canDo(x, "hide"), del = canDo(x, "delete");
    const contact = String(x.sender || "").trim() ? inboxContact(x) : null, stop = !!contact?.optedOut;
    const menu = [...(stop ? [] : [[i && i.state === "waiting" ? "dm-open" : "dm", "Copy a DM and open " + site]]), ...(!stop && i && i.rule && i.state !== "suggest" ? [["dm-copy", "Copy the DM of the post"]] : []), ...(x.dm_sent ? [["dm-undo", "DM not sent yet"]] : i && i.state === "closed" ? [["dm-sent", "DM was sent in time"]] : []),
      ...(String(x.sender || "").trim() ? [["contact", contact ? "Open in Contacts" : "Save contact"]] : []), "-",
      ["assign", "Assign"], ["note", "Note and reminder"], ...(x.follow_up ? [["reminded", "Reminder done"]] : []), "-",
      x.status === "closed" ? ["reopen", "Reopen"] : ["done", "Mark done"], x.status === "new" ? ["read", "Mark read"] : ["unread", "Mark unread"], ["place", "Change post or account"], ...(!realLike || (PLATFORM_REACTIONS[x.platform] || []).length > 1 ? [["react", "Note a reaction"]] : []), "-",
      ...(x.remote?.hidden ? (reach ? [["unhide-there", "Show on " + site + " again"]] : []) : reach ? [["hide-there", "Hide on " + site]] : []), ...(x.remote?.hidden ? [] : [x.hidden ? ["unhide", "Show in this list"] : ["hide", "Hide from this list"]]),
      ["delete", del ? "Delete on " + siteName(x.platform) : "Delete from this list", 1]];
    const facts = [likeOn && !realLike ? `<span class="cm-fact">Noted here: ${esc(reacted || first[1])}</span>` : "", x.status === "closed" ? '<span class="cm-fact">Marked as done</span>' : "", x.remote?.hidden ? `<span class="cm-fact">Hidden on ${esc(site)}</span>` : x.hidden ? '<span class="cm-fact">Hidden from this list</span>' : "",
      person ? `<span class="cm-fact">Assigned to ${hasIt(x) === "me" ? "you" : esc(person)}</span>` : "", x.follow_up ? `<span class="cm-fact${x.follow_up <= today ? " late" : ""}">Reminder ${esc(dayText(x.follow_up))}</span>` : "", draft ? `<span class="cm-fact">Draft: ${esc(sliceChars(x.draft.replace(/\s+/g, " "), 60))}</span>` : ""].filter(Boolean).join("");
    return `<article class="cm-c${x.status === "new" ? " is-new" : ""}${gone ? " is-hidden" : ""}" data-id="${id}" tabindex="-1" aria-label="Comment by ${esc(name)}">${face(name, card.none ? x.platform : "", "s")}<div class="cm-c-main">
      <div class="cm-bub"><b>${esc(name)}</b>${x.status === "new" ? '<span class="cm-dot" role="img" aria-label="Unread"></span>' : ""}<p>${esc(x.message)}</p></div>
      <div class="cm-line">${when(x.at, x.received_at)}${!realLike ? (x.likes ? `<span class="cm-likes">${plural(x.likes, "like", "likes")}</span>` : "") : press("like", id, esc(likeName) + (x.likes ? ` <span class="cm-n" data-alive="count" data-alive-key="cm-likes-${id}">${x.likes}</span>` : ""), "cm-act", ` aria-pressed="${likeOn}" title="${esc(likeHelp)}"`)}${press("reply", id, "Reply", "cm-act", ` aria-label="Reply to ${esc(name)}"`)}${card.none ? press("place", id, "Choose the post", "cm-act") : ""}${more({ ref: id, label: "the comment by " + name }, menu)}</div>
      ${facts ? `<div class="cm-facts">${facts}</div>` : ""}${x.note ? `<p class="cm-note"><b>Note</b> ${esc(x.note)}</p>` : ""}${dmLine(x, i, all)}
      ${answers(x).map((r, n) => answerHTML(x, r, n, card)).join("")}${inboxOpen.comment === id ? composeHTML(card, x) : ""}</div></article>`;
  }
  const ownHTML = (o, c) => `<div class="cm-c cm-own">${face(o.account || c.account, "", "s")}<div class="cm-c-main"><div class="cm-bub"><b>${esc(o.account || c.account)}</b><p>${esc(o.text)}</p>${o.photo ? `<img class="cm-pic-sent" src="${esc(o.photo)}" alt="Picture of this comment">` : ""}</div>
    <div class="cm-line">${when(o.at)}<span class="cm-where"${o.sent === true ? " data-on" : ""}>${esc(o.sent === true ? "On " + siteName(c.platform) : o.sent ? "Not confirmed, check " + siteName(c.platform) : "Saved here")}</span>${more({ ref: c.key + "#" + o.id, label: "your comment" }, [["copy-own", "Copy"], "-", ["drop-own", "Remove from this list", 1]])}</div></div></div>`;

  /* One writing box at a time: under a comment, or at the end of a card for a comment of your own. */
  const openText = c => c.url ? "open post" : inboxLink(c.platform, "comment") ? "open " + siteName(c.platform) : "";
  function sendInfo(card, x) {
    const pic = x ? replyPic : ownPhoto, there = x ? canDo(x, "reply") && x.editing === undefined : canPost(card.r), direct = there && !pic, site = siteName(card.platform), noun = x ? "reply" : "comment", open = openText(card);
    return { direct, noun, label: direct ? (x ? "Reply" : "Comment") + " on " + site : open ? "Copy " + noun + " and " + open : "Copy " + noun,
      hint: direct ? "Ctrl and Enter sends it" : pic && there ? "Add the picture on " + site + " yourself" : "Paste it on " + site + " to send" };
  }
  function composeHTML(card, x) {
    const c = card.none ? { ...card, platform: x.platform, account: x.account || defaultAccountFor(x.platform), url: "" } : card, me = (x && x.account) || c.account, name = x ? who2(x) : "", s = sendInfo(c, x), pic = x ? replyPic : ownPhoto, ref = x ? x.id : c.key;
    const tool = (what, label, icon, extra) => `<button type="button" class="icon-btn" data-cm="${what}" data-ref="${esc(ref)}" data-k="${what}:box" aria-label="${label}" title="${label}"${extra || ""}>${svg(ICO[icon])}</button>`;
    return `<div class="cm-compose" data-ref="${esc(ref)}">${x && x.editing !== undefined ? `<p class="cm-editing">Changing your saved reply</p>` : ""}
      <textarea id="${x ? "chat-reply-comment" : "cm-own-text"}" rows="3" autocomplete="off" ${x ? `data-chat-id="${x.id}" data-chat-kind="comment"` : `data-own="${esc(c.key)}"`} aria-label="${esc(x ? "Reply to " + name : "Comment as " + me)}" aria-describedby="${x ? "chat-state-comment" : "cm-own-state"}" placeholder="${esc(x ? "Reply to " + name + " as " + me : "Comment as " + me)}"></textarea>
      ${pic ? `<div class="cm-pic"><img src="${esc(pic)}" alt="Chosen picture">${press("no-pic", ref, "Remove picture", "plain small")}</div>` : ""}
      <p class="cm-state" id="${x ? "chat-state-comment" : "cm-own-state"}" role="status"></p>
      <div class="cm-tools"><span class="cm-pop-host">${tool("emoji", "Emoji", "smile", ' aria-expanded="false"')}<span class="cm-pop cm-emoji" role="group" aria-label="Emoji" hidden></span></span>${PICTURES.includes(c.platform) ? tool("picture", "Add a picture", "photo") : ""}
        ${x ? `<span class="cm-pop-host">${tool("saved", "Saved replies", "saved", ' aria-expanded="false"')}<span class="cm-pop cm-saved" role="group" aria-label="Saved replies" hidden></span></span><button type="button" class="ghost small cm-ai" id="chat-ai-comment" data-cm="ai" data-ref="${x.id}" data-k="ai:box">${svg(ICO.ai)}<span>Reply with AI</span></button>` : answerable(c) ? press("ai-next", c.key, svg(ICO.ai) + "<span>Answer the newest with AI</span>", "ghost small cm-ai") : ""}
        <span class="cm-send">${press("cancel", ref, "Cancel", "plain small")}<button type="button" class="btn small" data-cm="${x ? "send" : "send-own"}" data-ref="${esc(ref)}" data-k="send:box">${esc(s.label)}</button></span></div>
      <p class="cm-hint">${esc(s.hint)}</p></div>`;
  }
  const answerable = c => mine().filter(x => !x.reply && !hiddenHere(x) && x.status !== "closed" && cardKey(x) === c.key).sort((a, b) => sortKey(b).localeCompare(sortKey(a)))[0];

  function cardHTML(c, rows, all, plain) {
    const open = openCards.has(c.key) || rows.findIndex(x => x.id === inboxOpen.comment) >= PER_CARD, list = plain ? [...rows, ...c.own.map(o => ({ own: o, at: o.at }))].sort((a, b) => sortKey(b).localeCompare(sortKey(a))) : rows, shown = open ? list : list.slice(0, PER_CARD), rest = list.length - shown.length;
    const n = (v, one, many) => v === null || v === undefined ? "" : `<span>${plural(v, one, many)}</span>`, r = c.r || c.mine, date = [big(dayText(c.day)), c.time].filter(Boolean).join(", "), rule = c.info?.rule;
    const view = c.url ? `<a class="cm-view" href="${esc(c.url)}" target="_blank" rel="noopener noreferrer" data-k="view:${esc(c.key)}">View post ${svg(ICO.out)}</a>` : c.post ? press("view", c.post.id, "View post", "cm-view") : "";
    const head = c.none ? `<div class="cm-card-head"><div class="cm-who"><b>Comments without a post</b><span>Choose the post each comment belongs to</span></div></div>`
      : `<div class="cm-card-head">${face(c.account, c.platform)}<div class="cm-who"><b>${esc(c.account || c.platform)}</b><span>${esc(date || c.platform)}</span></div>${view}</div>
        <div class="cm-post">${thumb(c)}<p>${esc(sliceChars(c.text, 400)) || "Post without words"}</p></div>
        ${rule ? `<div class="cm-rule"><span><b>Comment to DM</b> ${esc(rule.on ? (rule.match === "any" ? "Any comment" : rule.words) : "Turned off")}. ${c.info.asked} asked, ${c.info.done} sent${c.info.waiting ? ", " + c.info.waiting + " waiting" : ""}</span><button type="button" class="plain small" data-post-part="comment-dm" data-post-ref="${numId(c.post.id)}" data-k="rule:${c.key}">Edit rule</button></div>` : ""}`;
    const foot = [rest > 0 ? press("more", c.key, "View " + plural(rest, "more comment", "more comments"), "plain small") : open && list.length > PER_CARD ? press("less", c.key, "Show fewer", "plain small") : "",
      rows.some(x => x.status === "new") ? press("read-card", c.key, "Mark these read", "plain small") : "",
      r && !c.none && (r.likes !== null || r.shares !== null || r.total !== null) ? `<span class="cm-nums">${n(r.likes, "like", "likes")}${n(r.shares, "share", "shares")}${n(r.total, "comment on " + siteName(c.platform), "comments on " + siteName(c.platform))}</span>` : ""].join("");
    return `<section class="v-sheet cm-card" data-key="${esc(c.key)}" aria-label="${esc(c.none ? "Comments without a post" : "Post: " + sliceChars(c.text || c.platform, 80))}">${head}<div class="cm-comments">${shown.map(x => x.own ? ownHTML(x.own, c) : commentHTML(x, all, c)).join("")}</div>${foot ? `<div class="cm-foot">${foot}</div>` : ""}
      ${c.none ? "" : ownOpen === c.key ? composeHTML(c) : `<div class="cm-own-row">${face(c.account, "", "s")}${press("own", c.key, "Comment as " + esc(c.account), "cm-field")}</div>`}</section>`;
  }

  function paintRail(list) {
    const btn = (name, label, icon) => { const rows = name ? list.filter(x => x.platform === name) : list, fresh = rows.filter(x => x.status === "new").length, on = inboxPlat.comment === name;
      return `<button type="button" class="cm-plat${on ? " on" : ""}${rows.length ? "" : " idle"}" aria-pressed="${on}" data-cm="platform" data-ref="${esc(name)}" data-k="platform:${esc(name)}"><span class="cm-plat-ico" aria-hidden="true">${icon}</span><span class="cm-plat-name">${esc(label)}</span>${fresh ? `<span class="cm-n" data-alive="count" data-alive-key="cm-new-${esc(name || "all")}" aria-label="${fresh} unread">${fresh}</span>` : ""}</button>`; };
    const all = '<svg class="plat-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>';
    const names = inboxRailPlatforms("comment").filter(n => !/WhatsApp|Telegram|Discord/.test(n) || list.some(x => x.platform === n)), has = n => list.some(x => x.platform === n) ? 0 : 1;
    names.sort((a, b) => has(a) - has(b));
    $("cm-rail").classList.toggle("is-off", !list.length); // nothing to choose from yet
    put($("cm-rail"), btn("", "All", all) + names.map(n => btn(n, n, platChip(n))).join(""));
    /* On a phone the platforms are a list in the filter sheet */
    const sel = $("cm-plat-pick"); put(sel, '<option value="">All platforms</option>' + names.map(n => { const k = list.filter(x => x.platform === n).length; return `<option value="${esc(n)}">${esc(n)}${k ? " (" + k + ")" : ""}</option>`; }).join("")); if (sel) sel.value = inboxPlat.comment;
  }
  let allAccounts = false;
  function paintAccounts(list) {
    const seen = new Map();
    list.filter(x => x.account && (!inboxPlat.comment || x.platform === inboxPlat.comment)).forEach(x => { const k = accKey(x.platform, x.account); if (!seen.has(k)) seen.set(k, x); });
    [...accounts].forEach(k => { if (!seen.has(k)) accounts.delete(k); });
    const rows = [...seen], shown = allAccounts ? rows : rows.slice(0, 5), box = $("cm-accts");
    box.hidden = rows.length < 2; $("cm-accts-l").hidden = box.hidden;
    put(box, box.hidden ? "" : shown.map(([k, x]) => `<button type="button" class="cm-acct" aria-pressed="${accounts.has(k)}" data-cm="account" data-ref="${esc(k)}" data-k="account:${esc(k)}" aria-label="${esc(x.account + ", " + x.platform)}" title="${esc(x.account + ", " + x.platform)}">${face(x.account, x.platform, "s")}<span class="cm-acct-name">${esc(x.account)}</span></button>`).join("")
      + (rows.length > 5 ? press("accounts", "", allAccounts ? "Fewer" : "+" + (rows.length - 5), "plain small", ` aria-label="${allAccounts ? "Show fewer accounts" : "Show " + (rows.length - 5) + " more accounts"}"`) : ""));
    box.classList.toggle("has-pick", accounts.size > 0);
  }
  const put = (el, html) => { if (el && el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; } };
  function paintBar(list, shown) {
    const waits = list.filter(x => !hiddenHere(x) && !x.reply && x.status !== "closed").length;
    $("cm-seg").querySelectorAll("button").forEach(b => { const v = b.dataset.ref; b.setAttribute("aria-pressed", String(quick === v)); b.hidden = v === "mine" && !members.length && quick !== "mine" && !list.some(isMine); if (v === "open") put(b, "Not answered" + (waits ? ` <span class="cm-n" data-alive="count" data-alive-key="cm-waits">${waits}</span>` : "")); });
    const f = $("cm-filter"), later = f.querySelector('[value="later"]'); later.hidden = later.disabled = f.value !== "later" && !list.some(x => x.follow_up);
    const d = $("cm-dates"), on = pick.from || pick.to; d.textContent = !on ? "Any date" : pick.from && pick.to ? (pick.from === pick.to ? big(dayText(pick.from)) : big(dayText(pick.from)) + " to " + dayText(pick.to)) : pick.from ? "From " + dayText(pick.from) : "Until " + dayText(pick.to);
    d.classList.toggle("on", !!on); $("cm-from").value = pick.from; $("cm-to").value = pick.to; $("cm-from").max = $("cm-to").max = karachiDate();
    const n = [state(), accounts.size, on, window.innerWidth <= 760 && inboxPlat.comment].filter(Boolean).length; $("cm-filters-ok").textContent = "Show " + plural(shown.length, "comment", "comments"); $("cm-more").textContent = n ? "Filter, " + n + " on" : "Filter"; $("cm-more").classList.toggle("on", n > 0);
    const fresh = list.filter(x => x.status === "new" && !hiddenHere(x)).length;
    const text = !list.length ? "" : narrowed() ? shown.length + " of " + plural(list.length, "comment", "comments") : plural(shown.length, "comment", "comments") + (fresh ? ", " + fresh + " unread" : ""); if ($("cm-count").textContent !== text) $("cm-count").textContent = text;
    const p = onlyPost && posts.find(q => q.id === onlyPost);
    put($("cm-chips"), (p ? `<span class="cm-only">On “${esc(sliceChars(postTitle(p), 40).trim())}”</span>` : "") + (narrowed() && list.length ? press("clear", "", "Clear filters", "plain small") : ""));
    const last = recs.filter(r => r.id.startsWith("acc:") && r.ws === workspaceId && r.loaded).map(r => r.loaded).sort().pop();
    $("cm-loaded").textContent = busy ? "Loading" : last && signedIn() ? "Loaded " + (dayOf.format(new Date(last)) === karachiDate() ? clock.format(new Date(last)) : fullTime(last)) : "";
    sec.querySelectorAll(".cm-bar,.cm-count-row").forEach(e => { e.hidden = !list.length; });
    $("cm-read-all").disabled = !shown.some(x => x.status === "new"); $("cm-refresh").disabled = busy; $("cm-refresh").hidden = !signedIn();
  }
  function emptyHTML(list) {
    const f = state(), box = (title, text, acts) => `<div class="empty"><b>${title}</b>${text}<div class="cm-empty-acts">${acts}</div></div>`;
    if (!list.length) return signedIn() ? box("No comments yet", "Load them from Instagram and Facebook, or log one by hand", '<button type="button" class="btn small" data-cm="load" data-ref="" data-k="load:">Load comments</button><button type="button" class="ghost small" data-act="toggleInboxLog" data-ev="click" data-args=\'["comment"]\'>Log comment</button>')
      : box("No comments yet", "Log one by hand, or sign in to load them", '<button type="button" class="btn small" data-act="toggleInboxLog" data-ev="click" data-args=\'["comment"]\'>Log comment</button><button type="button" class="ghost small" data-act="openSettings" data-ev="click" data-args="[true]">Sign in to load</button>');
    if (f === "dm") return rulePosts().some(r => r.rule.on) ? box("Nobody waits for a DM", "A person who comments the word of a post appears here", press("clear", "", "Show all comments", "ghost small"))
      : box("Comment to DM is off", "People comment a word on your post, and their DM waits here. Turn it on while you write a post", '<button type="button" class="btn small" data-dm-act="write">Write a post</button><button type="button" class="ghost small" data-dm-act="queue">Open Queue</button>');
    if (quick === "open" && !f && !words()) return box("Every comment is answered", "A new comment appears here until you answer it or mark it as done", press("clear", "", "Show all comments", "ghost small"));
    if (quick === "mine" && !f && !words()) return box("Nothing is given to you", "Open the menu of a comment and choose Assign", press("clear", "", "Show all comments", "ghost small") + (members.length ? press("i-am", "", "I have another name in the team", "ghost small") : ""));
    return box(onlyPost && !f && !words() ? "No comments on this post yet" : "No comment matches", "Change the filters or show everything", press("clear", "", "Show all comments", "ghost small"));
  }

  let wantFocus = "";
  function render() {
    const list = $("cm-list"); if (!list) return;
    found = new Map(); drawn = null;
    const every = mine(), all = now(), f = state(), q = words(), plain = !quick && !f && !q && !pick.from && !pick.to;
    if (inboxOpen.comment != null && !every.some(x => x.id === inboxOpen.comment)) inboxOpen.comment = null;
    const groups = new Map(), shown = [];
    every.forEach(x => { const key = cardKey(x); if (x.id !== inboxOpen.comment && !fits(x, all, f, q, key)) return; if (x.id !== inboxOpen.comment || fits(x, all, f, q, key)) shown.push(x); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(x); });
    if (ownOpen && !groups.has(ownOpen)) ownOpen = "";
    const cards = [...groups].map(([key, rows]) => { rows.sort((a, b) => sortKey(b).localeCompare(sortKey(a))); const c = cardOf(key); return { c, rows, last: [sortKey(rows[0]), ...(plain ? c.own.map(o => o.at) : [])].sort().pop() }; }).sort((a, b) => b.last.localeCompare(a.last));
    const at = cards.findIndex(g => g.rows.some(x => x.id === inboxOpen.comment)); if (at >= cardsShown) cardsShown = at + 1;
    paintRail(every); paintAccounts(every); paintBar(every, shown);

    /* Only the cards that changed are drawn again, so a picture never blinks and the text being written stays. */
    const a = document.activeElement, sec = $("s-comments"), held = sec.contains(a) ? { k: a.dataset.k || "", id: a.closest("[data-id]")?.dataset.id, box: a.matches("textarea[data-chat-id],textarea[data-own]") ? [a.id, a.selectionStart, a.selectionEnd] : null, card: a.closest(".cm-card")?.dataset.key } : null;
    const old = new Map([...list.children].map(n => [n.dataset.key, n])), next = cards.slice(0, cardsShown).map(g => {
      const html = cardHTML(g.c, g.rows, all, plain), was = old.get(g.c.key); if (was && was.cmHtml === html) return was;
      const t = document.createElement("template"); t.innerHTML = html; const n = t.content.firstElementChild; n.cmHtml = html; return n; });
    const extra = !next.length ? emptyHTML(every) : cards.length > cardsShown ? `<div class="cm-rest">${press("cards", "", "Show " + plural(Math.min(CARDS, cards.length - cardsShown), "more post", "more posts"), "ghost")}</div>` : "";
    if (extra) { const was = old.get("extra"); if (was && was.cmHtml === extra) next.push(was); else { const t = document.createElement("template"); t.innerHTML = extra; const n = t.content.firstElementChild; n.cmHtml = extra; n.dataset.key = "extra"; next.push(n); } }
    [...list.children].forEach(n => { if (!next.includes(n)) n.remove(); });
    next.forEach((n, i) => { if (list.children[i] !== n) list.insertBefore(n, list.children[i] || null); });
    fillBox();
    const first = list.querySelector(".cm-c[data-id]"); list.querySelectorAll('.cm-c[tabindex="0"]').forEach(n => { n.tabIndex = -1; }); if (first) first.tabIndex = 0;
    if (wantFocus) { const el = sec.querySelector(wantFocus); wantFocus = ""; el?.focus({ preventScroll: true }); return; }
    if (!held || sec.contains(document.activeElement)) return;
    /* The pressed button was drawn again: the focus goes to its new copy, or to the comment it belongs to. */
    if (held.box) { const t = $(held.box[0]); if (t) { t.focus({ preventScroll: true }); t.setSelectionRange(held.box[1], held.box[2]); return; } }
    const same = held.k && [...sec.querySelectorAll("[data-k]")].find(b => b.dataset.k === held.k && b.checkVisibility());
    (same || held.id && list.querySelector('[data-id="' + held.id + '"]') || list.querySelector(".cm-c[data-id]") || $("cm-search"))?.focus({ preventScroll: true });
  }
  /* The words of a box are put in after drawing, so typing never draws the card again. */
  function fillBox() {
    const t = $("chat-reply-comment") || $("cm-own-text"); if (!t || t.dataset.filled) return;
    const x = t.dataset.chatId && inbox.find(y => y.id === +t.dataset.chatId);
    t.value = x ? x.draft || "" : draftRec(t.dataset.own)?.draft || ""; t.dataset.filled = "1"; grow(t);
  }
  const draftRec = key => { const c = cardOf(key); return c.r || c.mine; };
  const grow = t => { t.style.setProperty("height", "auto"); t.style.setProperty("height", Math.min(280, Math.max(76, t.scrollHeight + 2)) + "px"); };

  /* ---------- Changing a comment ---------- */
  const copyOf = x => JSON.parse(JSON.stringify(x)), putBack = (x, was) => { Object.keys(x).forEach(k => { if (!(k in was)) delete x[k]; }); Object.assign(x, JSON.parse(JSON.stringify(was))); };
  const after = () => { render(); renderNavCounts(); };
  function change(x, fn, msg, undo) {
    const was = copyOf(x); fn(x);
    if (!store.set("sm-inbox", inbox)) { putBack(x, was); render(); return false; }
    after();
    if (msg) toast(msg, undo ? () => { if (!inbox.includes(x)) return; const kept = x.draft; putBack(x, was); if (kept && !x.draft) x.draft = kept; if (store.set("sm-inbox", inbox)) after(); } : undefined);
    return true;
  }
  const seen = x => { if (x.status === "new") x.status = "read"; };
  function openBox(id, focus) {
    flushInboxDraft(); const x = inbox.find(y => y.id === id); if (!x) return;
    if (inboxOpen.comment !== id) replyPic = null;
    ownOpen = ""; ownPhoto = null; inboxOpen.comment = id;
    if (x.status === "new") { x.status = "read"; if (!store.set("sm-inbox", inbox)) x.status = "new"; else renderNavCounts(); }
    if (focus) wantFocus = "#chat-reply-comment";
    render();
  }
  function open(id) {
    const x = inbox.find(y => y.id === id); if (!x) return;
    if (!fits(x, now(), state(), words(), cardKey(x))) { inboxPlat.comment = ""; resetInboxFilters("comment"); }
    if (hiddenHere(x) && $("cm-filter")) $("cm-filter").value = "closed";
    openBox(id, true);
    const el = document.querySelector('#cm-list [data-id="' + numId(id) + '"]'); el?.scrollIntoView({ block: "center", behavior: "instant" });
  }
  function closeBox() {
    flushInboxDraft(); const id = inboxOpen.comment, key = ownOpen, x = inbox.find(y => y.id === id);
    if (x && x.editing !== undefined) { if (x.editing) x.draft = x.editing; else delete x.draft; delete x.editing; store.set("sm-inbox", inbox); }
    inboxOpen.comment = null; ownOpen = ""; replyPic = ownPhoto = null;
    wantFocus = id != null ? `[data-k="reply:${id}"]` : key ? `[data-k="own:${CSS.escape(key)}"]` : ""; render();
  }
  const setState = (id, text) => { const el = $(id); if (el) el.textContent = text; };
  const checkText = (t, noun) => !hasVisible(t.value) ? "Write your " + noun + " first" : charCount(preserveText(t.value)) > 5000 ? "Keep the " + noun + " within 5,000 characters" : hasBadChars(t.value) ? "The " + noun + " contains hidden control characters. Paste plain text" : "";
  let sending = null; /* the request id stays the same while the same words are tried again, so nothing is sent twice */
  function requestFor(key) { if (!sending || sending.key !== key) sending = { key, id: requestId() }; return sending.id; }
  const waitBtn = on => { const b = document.querySelector('#cm-list [data-k="send:box"]'); if (b) { b.disabled = on; if (on) { b.dataset.was = b.textContent; b.textContent = "Sending"; } else if (b.dataset.was) b.textContent = b.dataset.was; } };

  async function sendReply(id, openAfter) {
    const x = inbox.find(y => y.id === id), t = $("chat-reply-comment"); if (!x || !t || +t.dataset.chatId !== id) return;
    const wrong = checkText(t, "reply"); if (wrong) { t.focus(); return setState("chat-state-comment", wrong); }
    const text = t.value, key = cardKey(x), card = key === "none" ? { platform: x.platform, url: "" } : cardOf(key), site = siteName(x.platform), info = sendInfo(card, x), photo = replyPic;
    let sent = false;
    if (info.direct) {
      if (document.activeElement === t) t.blur(); waitBtn(true); setState("chat-state-comment", "");
      try { const out = await act(x.remote.conn, { action: "reply", ref: x.remote.ref, text: preserveText(text), request_id: requestFor(id + "\n" + text) }); sent = out && out.state === "sent" ? true : "check"; }
      catch (e) { waitBtn(false); t.focus(); return setState("chat-state-comment", "Not sent. " + (e.message || "Try again.")); }
      sending = null;
    }
    if (!inbox.includes(x)) return;
    if (!keepInboxReply(x, text, { sent, photo })) return;
    inboxOpen.comment = null; replyPic = null; wantFocus = `[data-k="reply:${id}"]`; after();
    if (sent === true) return toast("Your reply is on " + site);
    if (sent) return toast(site + " did not confirm it. Check the post before you send it again.");
    const url = openAfter ? card.url || inboxLink(x.platform, "comment") : "", msg = "Copied. Paste it on " + site + (photo ? " and add the picture there" : " to send it");
    if (url) copyAndOpen(x.reply, url, msg); else copyText(x.reply, msg);
  }
  async function sendOwn(key) {
    const t = $("cm-own-text"); if (!t || t.dataset.own !== key) return;
    const wrong = checkText(t, "comment"); if (wrong) { t.focus(); return setState("cm-own-state", wrong); }
    const text = preserveText(t.value), card = cardOf(key), site = siteName(card.platform), info = sendInfo(card, null), photo = ownPhoto;
    let sent = false;
    if (info.direct) {
      waitBtn(true); setState("cm-own-state", "");
      try { const out = await act(card.r.conn, { action: "comment", ref: card.r.ref, text, request_id: requestFor(key + "\n" + text) }); sent = out && out.state === "sent" ? true : "check"; }
      catch (e) { waitBtn(false); t.focus(); return setState("cm-own-state", "Not sent. " + (e.message || "Try again.")); }
      sending = null;
    }
    const r = ownRec(card), was = JSON.stringify(recs);
    r.own = [...r.own, { id: uid(), text, at: new Date().toISOString(), account: card.account, sent, photo: photo || "" }].slice(-50); r.draft = "";
    if (!saveRecs()) { recs = cleanRecs(JSON.parse(was)); if (sent === true) { waitBtn(false); toast("Your comment is on " + site + ", but this browser could not save it here. Do not send it again."); } return; }
    ownOpen = ""; ownPhoto = null; openCards.add(key); wantFocus = `[data-k="own:${CSS.escape(key)}"]`; render();
    if (sent === true) return toast("Your comment is on " + site);
    if (sent) return toast(site + " did not confirm it. Check the post before you send it again.");
    const url = card.url || inboxLink(card.platform, "comment"), msg = "Copied. Paste it on " + site + (photo ? " and add the picture there" : " to send it");
    if (url) copyAndOpen(text, url, msg); else copyText(text, msg);
  }

  /* Like, hide and delete on the platform. The list changes only after the platform said yes. */
  async function there(x, action, fn, done) {
    try { await act(x.remote.conn, { action, ref: x.remote.ref }); }
    catch (e) {
      if (e.code === "COMMENT_GONE" && action === "delete") return remove(x, siteName(x.platform) + " does not have it anymore. Removed from this list");
      return toast(e.message || "This did not work. Try again.");
    }
    if (!inbox.includes(x)) return;
    if (fn(x) !== false) toast(done);
  }
  const holdLike = new Set(), deleting = new Set();
  async function like(x) {
    const site = siteName(x.platform), first = (PLATFORM_REACTIONS[x.platform] || [["like", "Like"]])[0], on = !x.reaction;
    const set = y => { y.reaction = on ? first[0] : ""; seen(y); if (y.likes !== undefined || canDo(y, "like")) { y.likes = Math.max(0, (y.likes || 0) + (canDo(y, "like") ? on ? 1 : -1 : 0)); if (!y.likes) delete y.likes; } };
    if (!canDo(x, "like")) return change(x, y => { y.reaction = on ? first[0] : ""; seen(y); }, on ? "Noted here. Like it on " + site + " too" : "Removed here");
    if (holdLike.has(x.id)) return; holdLike.add(x.id);
    await there(x, on ? "like" : "unlike", y => change(y, set), on ? "Liked on " + site : "Like removed on " + site); holdLike.delete(x.id);
  }
  function remove(x, msg) {
    const at = inbox.indexOf(x); if (at < 0) return;
    const r = x.remote && x.remote.post ? rec(x.remote.post) : null, next = document.querySelector('#cm-list [data-id="' + x.id + '"]')?.nextElementSibling?.dataset.id;
    inbox.splice(at, 1);
    if (!store.set("sm-inbox", inbox)) { inbox.splice(at, 0, x); return; }
    if (r) { r.gone = [...r.gone, x.remote.id].slice(-200); saveRecs(); }
    if (inboxOpen.comment === x.id) inboxOpen.comment = null;
    if (next) wantFocus = `#cm-list [data-id="${next}"]`;
    after();
    toast(msg, canDo(x, "delete") ? undefined : () => { inbox.splice(Math.min(at, inbox.length), 0, x); if (!store.set("sm-inbox", inbox)) { inbox.splice(inbox.indexOf(x), 1); return; } if (r) { r.gone = r.gone.filter(g => g !== x.remote.id); saveRecs(); } wantFocus = `#cm-list [data-id="${x.id}"]`; after(); });
  }
  async function askDelete(x) {
    const site = siteName(x.platform); if (!canDo(x, "delete")) return remove(x, "Comment deleted from this list");
    if (!(await askConfirm("Delete this comment on " + site + "? This cannot be undone.", { okLabel: "Delete on " + site }))) return;
    if (deleting.has(x.id)) return; deleting.add(x.id);
    try { await there(x, "delete", y => { remove(y, "Deleted on " + site); return false; }); } finally { deleting.delete(x.id); }
  }

  /* ---------- Forms in a dialog ---------- */
  function personal(x, field) {
    const dlg = postDialog({ id: "cm", title: "Note and reminder", okLabel: "Save",
      body: `<label class="flabel" for="cm-f-note">Note for your team</label><textarea id="cm-f-note" rows="3" maxlength="1000">${esc(x.note || "")}</textarea>
        <label class="flabel" for="cm-f-remind">Remind me on</label><input id="cm-f-remind" type="date" min="${karachiDate()}" value="${esc(x.follow_up || "")}"><p class="hintline">The bell shows it on that day</p>`,
      onOk: d => {
        const note = d.querySelector("#cm-f-note").value.trim(), day = d.querySelector("#cm-f-remind").value;
        if (hasBadChars(note)) return "The note contains hidden control characters. Paste plain text";
        if (day && !validDate(day)) return "Choose a full date";
        if (day && day < karachiDate() && day !== x.follow_up) return "Choose today or a later day";
        wantFocus = `[data-k="more:${x.id}"]`;
        return change(x, y => { [["note", note], ["follow_up", day]].forEach(([k, v]) => { if (v) y[k] = v; else delete y[k]; }); seen(y); }, "Saved") ? undefined : "This could not be saved";
      } });
    dlg.querySelector({ note: "#cm-f-note", remind: "#cm-f-remind" }[field]).focus();
  }
  function place(x) {
    const accts = ["", ...accountsForPlatform(x.platform)]; if (x.account && !accts.includes(x.account)) accts.push(x.account);
    const p = localPost(x), named = x.post && !p;
    postDialog({ id: "cm", title: "Post and account", okLabel: "Save",
      body: `<label class="flabel" for="cm-f-post">Which post is this comment on</label><select id="cm-f-post"><option value="">Not sure yet</option>${inboxPostOptions(x.platform, p ? p.id : 0)}<option value="other"${named ? " selected" : ""}>Another post</option></select>
        <div id="cm-f-other-wrap"${named ? "" : " hidden"}><label class="flabel" for="cm-f-other">First words of the post</label><input id="cm-f-other" autocomplete="off" maxlength="120" value="${esc(named ? x.post : "")}"></div>
        <label class="flabel" for="cm-f-account">Your account</label><select id="cm-f-account">${accts.map(a => `<option value="${esc(a)}"${a === x.account ? " selected" : ""}>${a ? esc(a) : "Not set"}</option>`).join("")}</select>`,
      wire: d => { const s = d.querySelector("#cm-f-post"), o = d.querySelector("#cm-f-other-wrap"); s.addEventListener("change", () => { o.hidden = s.value !== "other"; if (!o.hidden) o.querySelector("input").focus(); }); },
      onOk: d => {
        const v = d.querySelector("#cm-f-post").value, typed = d.querySelector("#cm-f-other").value.trim(), chosen = posts.find(q => String(q.id) === v) || (v === "other" ? postByWords(x.platform, typed) : null), title = chosen ? postTitle(chosen) : v === "other" ? typed : "";
        if (v === "other" && !hasVisible(typed)) return "Write the first words of the post";
        if (charCount(title) > 120 || hasBadChars(title)) return "Keep the name of the post within 120 plain characters";
        wantFocus = `[data-k="more:${x.id}"]`;
        return change(x, y => { y.post = title; if (chosen) y.post_id = chosen.id; else delete y.post_id; if (y.remote && !chosen && !title) y.remote.post = ""; y.account = d.querySelector("#cm-f-account").value; seen(y); }, title ? "Moved to the card of the post" : "Saved", true) ? undefined : "This could not be saved";
      } });
  }
  function react(x) {
    postDialog({ id: "cm", title: "Note a reaction", okLabel: "",
      body: `<p class="hintline">It is only noted here. Choose it on ${esc(siteName(x.platform))} yourself</p><div class="cm-reacts">${(PLATFORM_REACTIONS[x.platform] || [["like", "Like"]]).map(r => `<button type="button" class="ghost" data-r="${r[0]}" aria-pressed="${x.reaction === r[0]}"><span aria-hidden="true">${REACTION_EMOJI[r[0]] || ""}</span> ${esc(r[1])}</button>`).join("")}</div>`,
      wire: d => d.addEventListener("click", e => { const b = e.target.closest("[data-r]"); if (!b) return; d.close(); wantFocus = `[data-k="more:${x.id}"]`; change(x, y => { y.reaction = y.reaction === b.dataset.r ? "" : b.dataset.r; seen(y); }, x.reaction === b.dataset.r ? "Reaction removed here" : "Noted here"); }) });
  }

  /* ---------- Loading from the connected accounts ---------- */
  let busy = false;
  function take(data, acc) {
    let fresh = 0;
    const kind = acc.platform === "Instagram" ? "ig:" : "fb:", rows = [], byId = new Map(inbox.filter(x => x.remote && x.remote.conn === acc.conn).map(x => [x.remote.id, x]));
    (Array.isArray(data.posts) ? data.posts : []).forEach(p => {
      if (!p || !/^\d{1,80}(_\d{1,80})?$/.test(p.id || "")) return;
      const id = kind + p.id, text = str(p.text, 2200).trim(), line = sliceChars(text.split("\n")[0], 120).trim(), url = safeUrl(str(p.url, 500));
      const same = u => safeUrl(u || "").replace(/^https?:\/\/(www\.)?/, "").replace(/[/?#]+$/, ""), local = posts.find(q => url && q.live_url && same(q.live_url) === same(url)) || (line.length >= 8 ? postByWords(acc.platform, line) : null);
      let r = rec(id); if (!r) { r = cleanRecs([{ id }])[0]; recs.push(r); }
      Object.assign(r, { platform: acc.platform, account: acc.account, text, url, photo: safeUrl(str(p.picture, 2000)), video: p.video === true, at: isoTime(p.at), likes: num(p.likes), shares: num(p.shares), total: num(p.total), conn: acc.conn, ws: workspaceId, ref: str(p.ref, 1200), post_id: local ? local.id : r.post_id && posts.some(q => q.id === r.post_id) ? r.post_id : 0 });
      (Array.isArray(p.comments) ? p.comments : []).forEach(c => {
        if (!c || !/^\d{1,80}(_\d{1,80})?$/.test(c.id || "") || !hasVisible(str(c.text, 5000)) || r.gone.includes(c.id)) return;
        const at = isoTime(c.at) || new Date().toISOString(), day = dayOf.format(new Date(at)), said = (Array.isArray(c.answers) ? c.answers : []).filter(a => a && hasVisible(str(a.text, 5000))).map(a => ({ text: str(a.text, 5000), at: isoTime(a.at) ? dayOf.format(new Date(a.at)) : "", sent: true }));
        const remote = { conn: acc.conn, id: c.id, post: id, ref: str(c.ref, 1200), ...(c.hidden === true ? { hidden: true } : {}) };
        let x = byId.get(c.id) || inbox.find(y => y.kind === "comment" && !y.remote && y.platform === acc.platform && y.message === c.text && who(y.sender) === who(c.sender));
        if (!x) {
          const last = said.pop();
          x = sanitizeInbox([{ id: uid(), kind: "comment", platform: acc.platform, account: acc.account, sender: str(c.sender, 120), message: c.text, post: local ? postTitle(local) : line, post_id: local ? local.id : 0, received_at: day, at, remote, likes: num(c.likes) || 0,
            reaction: c.liked === true ? "like" : "", status: last ? "replied" : Date.now() - Date.parse(at) > 7 * 864e5 ? "read" : "new", ...(last ? { reply: last.text, reply_at: last.at, reply_sent: true, earlier: said } : {}) }])[0];
          if (x) { rows.push(x); if (x.status === "new") fresh++; } return;
        }
        x.remote = remote; x.at = at; x.received_at = day; if (num(c.likes)) x.likes = c.likes; else delete x.likes;
        if (c.liked === true && !x.reaction) x.reaction = "like";
        said.forEach(a => { /* an answer written on the platform joins the ones kept here */
          if (x.reply === a.text) x.reply_sent = true;
          else { const e = _arr(x.earlier).find(b => b.text === a.text); if (e) e.sent = true; else if (!x.reply) { x.reply = a.text; x.reply_at = a.at; x.reply_sent = true; if (x.status !== "closed") x.status = "replied"; } else x.earlier = [..._arr(x.earlier), a].slice(-20); } });
      });
    });
    inbox.unshift(...rows.slice(0, Math.max(0, 5000 - inbox.length)));
    return fresh;
  }
  async function load() {
    if (busy) return;
    const stop = text => toast(text);
    if (!backend.token) return openSettings(true);
    if (!workspaceId) return stop("Choose an online team first. Its connected accounts are loaded here.");
    if (manualInboxBlock()) return stop("First confirm in Settings that the data in this browser is yours.");
    const ws = workspaceId, epoch = authEpoch; busy = true; render();
    const wasInbox = JSON.stringify(inbox), wasRecs = JSON.stringify(recs), notes = []; let fresh = 0, done = 0;
    try {
      const list = await beFetch(base(), { quietRead: true, cache: "no-store" }), rows = (Array.isArray(list.accounts) ? list.accounts : []).filter(a => a && numId(a.connection_id));
      const ready = rows.filter(a => a.state === "ready");
      rows.filter(a => a.state !== "ready").forEach(a => notes.push((a.account || a.platform) + ": " + str(a.reason, 200)));
      for (const a of ready) {
        try {
          const data = await beFetch(base() + "/" + a.connection_id + "/latest", { quietRead: true, cache: "no-store" });
          if (ws !== workspaceId || epoch !== authEpoch) return;
          const acc = cleanRecs([{ id: "acc:" + a.connection_id, conn: a.connection_id, ws, platform: a.platform, account: data.account || a.account, can: data.can, loaded: data.loaded_at }])[0];
          recs = [...recs.filter(r => r.id !== acc.id), acc]; fresh += take(data, acc); done++;
        } catch (e) { if (ws !== workspaceId || epoch !== authEpoch) return; notes.push((a.account || a.platform) + ": " + (e.message || "could not be loaded")); }
      }
      if (done && (!store.set("sm-inbox", inbox) || !saveRecs())) { inbox.splice(0, inbox.length, ...sanitizeInbox(JSON.parse(wasInbox))); recs = cleanRecs(JSON.parse(wasRecs)); store.set("sm-inbox", inbox); notes.unshift("This browser could not save the comments."); done = 0; }
      toast(done ? fresh ? plural(fresh, "new comment", "new comments") : "No new comments" : notes.length ? "Nothing was loaded" : "No Instagram or Facebook account is connected on your server yet");
      if (!done && !notes.length) showSources(true);
    } catch (e) { notes.push(e.status === 404 ? "This server cannot load comments yet. Update it first." : e.message || "Your server did not answer. Try again."); toast("Nothing was loaded"); }
    finally { busy = false; paintNotes(notes); after(); }
  }
  function paintNotes(notes) {
    let box = $("cm-load-notes"); if (!notes.length) return void box?.remove();
    if (!box) { box = document.createElement("ul"); box.id = "cm-load-notes"; box.className = "cm-load-notes"; box.setAttribute("role", "status"); $("cm-list").before(box); }
    box.replaceChildren(...notes.slice(0, 6).map(n => { const li = document.createElement("li"); li.textContent = n; return li; }));
  }
  function showSources(on) { if (on) jumpInboxSources("comment"); else $("cm-sources")?.close(); }
  /* The filter is a sheet on a phone and a row of fields on a wide screen */
  function showFilters(on) { const p = $("cm-filters"), b = $("cm-more"), was = p.classList.contains("phone-sheet"); if (was === on) return; menuOnTop(p, on); b.setAttribute("aria-expanded", String(on)); (on ? p.querySelector(".acc-pop-x") : b).focus({ preventScroll: true }); }

  /* ---------- Emoji, saved replies, picture ---------- */
  const EMOJI = "👍 ❤️ 🔥 👏 🙌 🙏 😊 😍 😂 🎉 ✨ 💯 ✅ 👀 💡 🎬 🎥 📸 🎧 🚀 📈 📅 📩 👇 👉 ⭐ 💜 🤝 😅 🥳 😎 🤔".split(" ");
  const box = () => $("chat-reply-comment") || $("cm-own-text");
  function insert(text) {
    const t = box(); if (!t) return;
    t.setRangeText(text, t.selectionStart, t.selectionEnd, "end"); t.dispatchEvent(new Event("input", { bubbles: true })); t.focus({ preventScroll: true });
  }
  const closePops = keep => document.querySelectorAll("#s-comments .cm-pop:not([hidden])").forEach(p => { if (p === keep) return; p.hidden = true; p.parentElement.querySelector("[aria-expanded]")?.setAttribute("aria-expanded", "false"); });
  function togglePop(btn, fill) {
    const p = btn.parentElement.querySelector(".cm-pop"), on = p.hidden; closePops();
    if (!on) return; if (fill) p.innerHTML = fill();
    p.hidden = false; btn.setAttribute("aria-expanded", "true"); if (!matchMedia("(pointer:coarse)").matches || p.querySelector("button")?.matches(":first-child")) p.querySelector("button,input")?.focus({ preventScroll: true }); p.scrollIntoView({ block: "nearest" });
  }
  function choosePicture() {
    const f = document.createElement("input"); f.type = "file"; f.accept = "image/png,image/jpeg,image/webp"; f.id = "cm-pick-file"; f.hidden = true; document.body.append(f);
    f.addEventListener("cancel", () => f.remove());
    f.addEventListener("change", async () => {
      const file = f.files[0]; f.remove(); if (!file) return;
      try {
        const bmp = await createImageBitmap(file), scale = Math.min(1, 320 / Math.max(bmp.width, bmp.height)), c = document.createElement("canvas"); c.width = Math.max(1, Math.round(bmp.width * scale)); c.height = Math.max(1, Math.round(bmp.height * scale));
        c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height); bmp.close(); const src = replyPhoto(c.toDataURL("image/jpeg", .72)); if (!src) throw Error("size");
        if (inboxOpen.comment != null) replyPic = src; else if (ownOpen) ownPhoto = src; else return;
        if (box()) wantFocus = "#" + box().id; render();
      } catch { toast("This picture cannot be read. Choose a JPG, PNG or WebP file."); }
    });
    f.click();
  }
  const savedHTML = x => { const own = publicReply(x), list = [...(own ? [{ label: "Public reply of the post", text: own.text }] : []), ...quickReplies("comment")];
    return list.map(r => `<button type="button" data-cm="use-saved" data-text="${esc(r.text)}"><b>${esc(r.label)}</b>${r.label === r.text ? "" : `<span>${esc(sliceChars(r.text, 90))}</span>`}</button>`).join("") + `<span class="cm-saved-end">${box()?.value.trim() ? '<button type="button" data-cm="keep-saved"><b>Save my text as a reply</b></button>' : ""}<button type="button" data-cm="edit-saved"><b>Edit saved replies</b></button></span>`; };

  /* ---------- Presses ---------- */
  const dmOpen = (x, i) => { const handle = /^@?([A-Za-z0-9._]{1,30})$/.exec(String(x.sender || "").trim()), url = x.platform === "Instagram" && handle ? "https://www.instagram.com/" + handle[1] + "/" : inboxLink(x.platform, "dm"), site = siteName(x.platform);
    const p = localPost(x), title = x.post || (p ? postTitle(p) : ""), text = i ? message(i.rule, x.sender) : "Hi " + (x.sender || "there") + ", thanks for your comment" + (title ? ' on "' + title + '"' : "") + ". ";
    copyAndOpen(text, url, i ? "DM copied. Send it on " + site + ", then mark it here." : "Start of a DM copied. Paste it on " + site + "."); };
  function startReply(id, text) { openBox(id, true); const x = inbox.find(y => y.id === id), t = $("chat-reply-comment"); if (!t) return; const before = t.value; setInboxDraftText("comment", text); if (before.trim() && before !== text) setInboxState("comment", "Your earlier words were replaced.", () => setInboxDraftText("comment", before)); return x; }
  const ON_COMMENT = {
    like, place, react, note: x => personal(x, "note"), assign: x => window.OmniTeam?.choose("cm", x.id), remind: x => personal(x, "remind"), delete: askDelete, contact: x => openInboxContact(x.id),
    reply: x => { if (inboxOpen.comment === x.id) closeBox(); else openBox(x.id, true); }, send: x => sendReply(x.id, true), ai: x => writeInboxReplyAi(x.id, "comment"),
    reminded: x => change(x, y => { delete y.follow_up; }, "Reminder done", true), done: x => change(x, y => { y.status = "closed"; }, "Marked done", true), reopen: x => change(x, y => { y.status = y.reply ? "replied" : "read"; }, "Open again", true),
    read: x => change(x, y => { y.status = "read"; }, "Marked read", true), unread: x => { if (inboxOpen.comment === x.id) inboxOpen.comment = null; change(x, y => { y.status = "new"; }, "Marked unread", true); },
    hide: x => change(x, y => { y.hidden = karachiDate(); seen(y); }, "Hidden from this list. People still see it on " + siteName(x.platform), true), unhide: x => change(x, y => { delete y.hidden; }, "Back in the list", true),
    "hide-there": x => there(x, "hide", y => change(y, z => { z.remote.hidden = true; seen(z); }), "Hidden on " + siteName(x.platform)), "unhide-there": x => there(x, "unhide", y => change(y, z => { delete z.remote.hidden; }), "Shown on " + siteName(x.platform) + " again"),
    "reply-sent": x => change(x, y => { y.reply_sent = true; }, "Marked as sent", true),
    "copy-reply": (x, i, n) => copyText(answers(x)[n]?.text || x.reply, "Reply copied"), "edit-reply": x => { editInboxReply(x.id, "comment"); openBox(x.id, true); const t = $("chat-reply-comment"); if (t) { t.value = x.draft || ""; grow(t); t.setSelectionRange(t.value.length, t.value.length); } }, "drop-reply": x => clearInboxReply(x.id),
    dm: x => dmOpen(x), "dm-open": dmOpen, "dm-copy": (x, i) => i && i.rule && copyText(message(i.rule, x.sender), "DM copied"),
    "dm-sent": x => change(x, y => { y.dm_sent = karachiDate(); seen(y); }, "Marked as sent by you", true), "dm-undo": x => change(x, y => { delete y.dm_sent; }, "Marked as not sent yet", true),
    "dm-link": (x, i) => i && i.post && change(x, y => { y.post = postTitle(i.post); y.post_id = i.post.id; seen(y); }, "Moved to the card of the post", true),
    "dm-ask": x => startReply(x.id, "Hi " + (String(x.sender || "").trim() || "there") + ", please send us a message and we will share it with you there.")
  };
  function chooseMe() {
    postDialog({ id: "cm", title: "Which person are you", okLabel: "Save", body: `<label class="flabel" for="cm-f-me">Your name in the team</label><select id="cm-f-me">${members.map(m => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join("")}</select><p class="hintline">Mine then shows the comments given to you</p>`,
      onOk: d => { if (!setAppPrefs({ member: d.querySelector("#cm-f-me").value })) return "This could not be saved"; quick = "mine"; render(); } });
  }
  function readAll(rows) {
    if (!rows.length) return;
    rows.forEach(x => { x.status = "read"; }); if (!store.set("sm-inbox", inbox)) { rows.forEach(x => { x.status = "new"; }); return; }
    after(); toast(plural(rows.length, "comment", "comments") + " marked read", () => { rows.forEach(x => { if (x.status === "read") x.status = "new"; }); if (store.set("sm-inbox", inbox)) after(); });
  }
  const freshShown = key => { const all = now(), f = state(), q = words(); return mine().filter(x => { const k = cardKey(x); return x.status === "new" && (!key || k === key) && fits(x, all, f, q, k); }); };

  /* ---------- The shared list of saved replies ---------- */
  function editReplies() {
    const rows = allSavedReplies(), where = r => REPLY_PLACES.filter(p => r.in.includes(p[0])).map(p => p[1]).join(", ") || "Nowhere yet";
    let next = null;
    const dlg = postDialog({ id: "cm", title: "Saved replies", okLabel: "New reply",
      body: `<p class="hintline">One list for Messages, Comments and WhatsApp</p>${rows.length ? `<ul class="cm-replies">${rows.map(r => `<li><div><b>${esc(r.title)}</b><p>${esc(r.body)}</p><span>${esc(where(r))}</span></div><button type="button" class="ghost small" data-r-edit="${esc(r.id)}" aria-label="Edit ${esc(r.title)}">Edit</button><button type="button" class="plain small" data-r-drop="${esc(r.id)}" aria-label="Delete ${esc(r.title)}">Delete</button></li>`).join("")}</ul>` : '<p>Write a reply once and use it in the places you tick.</p>'}`,
      wire: d => { d.classList.add("cm-replies-dialog"); d.querySelector("[data-close]").textContent = "Close"; d.addEventListener("click", e => {
        const edit = e.target.closest("[data-r-edit]"), drop = e.target.closest("[data-r-drop]"); if (!edit && !drop) return;
        const r = rows.find(x => x.id === (edit || drop).dataset[edit ? "rEdit" : "rDrop"]); if (!r) return;
        d.close(); if (edit) return editReply(r);
        const was = ["sm-saved-replies", "sm-wa-saved-replies"].map(k => [k, store.get(k, null)]), done = keepSavedReply(r, true); if (done !== true) return toast(done || "This could not be saved");
        toast("Saved reply deleted", () => { was.forEach(([k, v]) => { if (v) store.set(k, v); else localStorage.removeItem(k); }); window.OmniWhatsAppInbox?.reloadSavedReplies?.(); }); editReplies(); }); },
      onOk: () => { next = true; } });
    dlg.addEventListener("close", () => { if (next) editReply(null); });
  }
  function editReply(r, text) {
    const old = r || { id: "sr-" + uid(), title: "", body: text || "", in: ["dm", "comment", "whatsapp"] };
    postDialog({ id: "cm", title: r ? "Edit saved reply" : "New saved reply", okLabel: "Save",
      body: `<label class="flabel" for="cm-r-title">Name</label><input id="cm-r-title" autocomplete="off" maxlength="80" value="${esc(old.title)}"><label class="flabel" for="cm-r-body">Text</label><textarea id="cm-r-body" rows="4" maxlength="2000">${esc(old.body)}</textarea>
        <fieldset class="cm-places"><legend class="flabel">Use it in</legend>${REPLY_PLACES.map(p => `<label><input type="checkbox" value="${p[0]}"${old.in.includes(p[0]) ? " checked" : ""}><span>${p[1]}</span></label>`).join("")}</fieldset>`,
      onOk: d => {
        const title = d.querySelector("#cm-r-title").value.trim(), body = d.querySelector("#cm-r-body").value.trim(), places = [...d.querySelectorAll(".cm-places input:checked")].map(i => i.value);
        if (!hasVisible(title)) return "Give the reply a name"; if (!hasVisible(body)) return "Write the text of the reply";
        if (hasBadChars(title) || hasBadChars(body)) return "The text contains hidden control characters. Paste plain text";
        if (!places.length) return "Tick at least one place";
        const done = keepSavedReply({ id: old.id, title, body, in: places }); if (done !== true) return done || "This could not be saved";
        toast("Saved reply kept for " + REPLY_PLACES.filter(p => places.includes(p[0])).map(p => p[1]).join(", ")); wantFocus = "#chat-reply-comment"; render(); setTimeout(() => $("chat-reply-comment")?.focus({ preventScroll: true }), 0);
      } });
  }

  const ON_PAGE = {
    "i-am"() { chooseMe(); }, quick(ref) { quick = ref; cardsShown = CARDS; render(); }, "read-card"(ref) { readAll(freshShown(ref)); },
    "edit-saved"() { closePops(); editReplies(); }, "keep-saved"() { const t = box()?.value.trim(); closePops(); if (t) editReply(null, t); },
    platform(ref) { inboxPlat.comment = inboxPlat.comment === ref ? "" : ref; cardsShown = CARDS; render(); }, account(ref) { if (accounts.has(ref)) accounts.delete(ref); else accounts.add(ref); cardsShown = CARDS; render(); }, accounts() { allAccounts = !allAccounts; render(); },
    clear() { clearInboxFilters("comment"); }, load, "filters-close"() { showFilters(false); }, more(ref) { const c = document.querySelector(`.cm-card[data-key="${CSS.escape(ref)}"]`), n = c ? c.querySelectorAll(".cm-c[data-id]").length : 0; openCards.add(ref); render(); document.querySelector(`.cm-card[data-key="${CSS.escape(ref)}"]`)?.querySelectorAll(".cm-c[data-id]")[n]?.focus({ preventScroll: true }); },
    less(ref) { openCards.delete(ref); render(); }, cards() { cardsShown += CARDS; render(); }, view(ref) { openNotif({ go: "queue", ref: +ref, read: true }); },
    own(ref) { flushInboxDraft(); inboxOpen.comment = null; replyPic = ownPhoto = null; ownOpen = ref; wantFocus = "#cm-own-text"; render(); document.querySelector("#cm-list .cm-compose")?.scrollIntoView({ block: "nearest" }); },
    "send-own": sendOwn, cancel: closeBox, picture: choosePicture, "no-pic"() { replyPic = ownPhoto = null; if (box()) wantFocus = "#" + box().id; render(); }, "ai-next"(ref) { const x = answerable(cardOf(ref)); if (x) { openBox(x.id, true); writeInboxReplyAi(x.id, "comment"); } },
    emoji(ref, b) { togglePop(b, () => EMOJI.map(e => `<button type="button" data-cm="use-emoji" data-text="${e}" aria-label="Add ${e}">${e}</button>`).join("")); }, saved(ref, b) { const x = inbox.find(y => y.id === +ref); if (x) togglePop(b, () => savedHTML(x)); },
    "use-emoji"(ref, b) { insert(b.dataset.text); }, "use-saved"(ref, b) { closePops(); insertInboxQuickReply("comment", b.dataset.text); grow(box()); },
    "copy-own"(ref) { const o = ownOf(ref); if (o) copyText(o.o.text, "Comment copied"); },
    "drop-own"(ref) { const h = ownOf(ref); if (!h) return; const was = h.r.own; h.r.own = was.filter(o => o !== h.o); if (!saveRecs()) { h.r.own = was; return; } render(); toast("Removed from this list", () => { h.r.own = was; if (saveRecs()) render(); }); }
  };
  const ownOf = ref => { const id = +ref.slice(ref.lastIndexOf("#") + 1); for (const r of recs) { const o = r.own && r.own.find(q => q.id === id); if (o) return { r, o }; } return null; };

  const sec = $("s-comments");
  sec.addEventListener("click", e => {
    const b = e.target.closest("[data-cm]");
    if (!b) return;
    const what = b.dataset.cm, ref = b.dataset.ref || "", [id, n] = ref.split(":").map(Number);
    if (Object.hasOwn(ON_COMMENT, what)) { const x = inbox.find(y => y.id === id); if (x) ON_COMMENT[what](x, now().byRow.get(id), n || 0); }
    else if (Object.hasOwn(ON_PAGE, what)) ON_PAGE[what](ref, b);
  });
  document.addEventListener("click", e => { const host = e.target instanceof Element && e.target.closest("#s-comments .cm-pop-host"); closePops(host && host.querySelector(".cm-pop")); });
  document.addEventListener("click", e => { /* buttons of this feature on other pages */
    const b = e.target instanceof Element && e.target.closest("[data-dm-act]"); if (!b) return;
    if (b.dataset.dmAct === "write") return openSection("composer");
    if (b.dataset.dmAct === "queue") return openSection("queue");
    if (b.dataset.dmAct === "waiting") { openSection("comments"); clearInboxFilters("comment"); $("cm-filter").value = "dm"; onlyPost = Number(b.dataset.dmId) || 0; render(); $("cm-filter").focus({ preventScroll: true }); }
  });
  $("cm-more").addEventListener("click", () => showFilters(true));
  $("cm-filters").addEventListener("sheet-close", () => showFilters(false));
  $("cm-plat-pick").addEventListener("change", e => { inboxPlat.comment = e.target.value; cardsShown = CARDS; render(); });
  window.addEventListener("resize", () => { if (window.innerWidth > 760) showFilters(false); });
  window.addEventListener("popstate", () => showFilters(false));
  $("cm-dates").addEventListener("click", e => togglePop(e.currentTarget));
  ["from", "to"].forEach(k => $("cm-" + k).addEventListener("change", e => { const v = e.target.value; pick[k] = validDate(v) ? v : ""; if (pick.from && pick.to && pick.from > pick.to) pick[k === "from" ? "to" : "from"] = pick[k]; cardsShown = CARDS; render(); }));
  $("cm-dates-clear").addEventListener("click", () => { pick.from = pick.to = ""; closePops(); render(); $("cm-dates").focus({ preventScroll: true }); });
  $("cm-refresh").addEventListener("click", load);
  $("cm-read-all").addEventListener("click", () => readAll(freshShown("")));
  sec.addEventListener("input", e => {
    const t = e.target; if (!t.matches("textarea[data-chat-id],textarea[data-own]")) return;
    grow(t);
    if (t.dataset.own) { const r = ownRec(cardOf(t.dataset.own)); r.draft = t.value; clearTimeout(ownTimer); ownTimer = setTimeout(saveOwnDraft, 400); return; }
    const x = inbox.find(y => y.id === +t.dataset.chatId); if (!x) return;
    if (t.value) x.draft = t.value; else delete x.draft;
    clearTimeout(inboxDraftTimer); inboxDraftTimer = setTimeout(flushInboxDraft, 400);
  });
  let ownTimer = 0;
  const saveOwnDraft = () => { if (!ownTimer) return; clearTimeout(ownTimer); ownTimer = 0; recs = recs.filter(r => r.id.startsWith("acc:") || r.draft || r.own.length || r.ref || r.photo || r.url || r.total !== null || r.gone.length); saveRecs(); };
  window.addEventListener("pagehide", saveOwnDraft);
  sec.addEventListener("keydown", e => {
    const t = e.target;
    if (e.key === "Escape") {
      if ($("cm-filters").classList.contains("phone-sheet")) { e.preventDefault(); e.stopPropagation(); return showFilters(false); }
      const pop = sec.querySelector(".cm-pop:not([hidden])");
      if (pop) { const b = pop.parentElement.querySelector("[aria-expanded]"); closePops(); b?.focus({ preventScroll: true }); e.preventDefault(); return e.stopPropagation(); }
      if (t.closest(".cm-compose") && !sec.querySelector(".more-menu:not([hidden])")) { e.preventDefault(); e.stopPropagation(); return closeBox(); }
      return;
    }
    if (t.matches("textarea[data-chat-id],textarea[data-own]")) {
      if (e.key !== "Enter" || e.shiftKey || e.isComposing) return;
      const b = sec.querySelector('[data-k="send:box"]'), strong = e.ctrlKey || e.metaKey; if (!b || b.disabled) return;
      if (!strong) return; /* Enter is a new line. Ctrl and Enter presses the main button */
      e.preventDefault(); return t.dataset.own ? sendOwn(t.dataset.own) : sendReply(+t.dataset.chatId, true);
    }
    if (!t.matches(".cm-c[data-id]") || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Enter") { e.preventDefault(); return openBox(+t.dataset.id, true); }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
    const rows = [...sec.querySelectorAll("#cm-list .cm-c[data-id]")], i = rows.indexOf(t), next = rows[e.key === "Home" ? 0 : e.key === "End" ? rows.length - 1 : i + (e.key === "ArrowDown" ? 1 : -1)];
    e.preventDefault(); if (next) { next.focus({ preventScroll: true }); next.scrollIntoView({ block: "nearest" }); }
  });
  /* A picture that is gone leaves the mark of the platform. */
  sec.addEventListener("error", e => { const t = e.target; if (t.matches?.(".cm-thumb img")) { t.closest(".cm-thumb").classList.add("no-pic"); t.remove(); } }, true);
  /* A rule may have been changed in a dialog that was opened from here. */
  document.addEventListener("close", () => { if (document.querySelector("#s-comments.active")) setTimeout(render, 0); }, true);
  window.addEventListener("omni:inbox-context-change", () => render());
  setInterval(() => { if (!document.hidden && document.querySelector("#s-comments.active") && !sec.querySelector(".more-menu:not([hidden]),.cm-pop:not([hidden])")) render(); }, 60000);

  window.OmniComments = { render, open, load, showSources, editReplies, myId, resetFilters() { accounts.clear(); quick = ""; pick.from = pick.to = ""; onlyPost = 0; cardsShown = CARDS; } };
  if (document.querySelector("#s-comments.active")) render();
  else if (document.querySelector("#s-queue.active")) renderPosts();
})();
