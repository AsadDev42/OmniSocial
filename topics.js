/* Topics: a list of posts with its own days and times. While a topic runs, the next 14 days are filled with normal posts,
   so Queue, Calendar and Analytics need nothing new. Such a post has topicId, topicSlot ("2026-12-25 09:00") and topicItem.
   Saved in "sm-topics": [{id, name, color, targets: [{platform, account}], slots: {0..6: ["09:00"]}, loop, paused, done, items}]
     item: {id, texts (1 to 5), files, used, turn}. used: how often it was planned, so the next text is texts[used % texts.length].
     turn: the round it is in. The next post is the one with the lowest turn, the first in the list when several are equal.
     done: the times that were filled already, so a planned post that a person deletes does not come back. */
const OmniTopicRules = (() => {
  "use strict";
  const DAYS = 14, APART = 30, ONCE = /^(X\b|Twitter|Pinterest)/;
  const same = s => String(s || "").normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
  const handle = s => String(s || "").trim().replace(/^@+/, "").normalize("NFC").toLowerCase();
  const plus = (ds, n) => { const d = new Date(ds + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
  const apart = (a, b) => Math.abs(Date.parse(a + "T12:00:00Z") - Date.parse(b + "T12:00:00Z")) / 864e5;
  const where = (a, b) => a.platform === b.platform && handle(a.account) === handle(b.account);
  const rounds = t => Math.max(1, ...t.items.map(i => i.turn || 0));
  const waiting = t => t.loop ? t.items : t.items.filter(i => (i.turn || 0) < rounds(t));
  /* The posts in the order in which they come next */
  const nextUp = t => waiting(t).map((x, i) => [x, i]).sort((a, b) => (a[0].turn || 0) - (b[0].turn || 0) || a[1] - b[1]).map(x => x[0]);
  /* The round a new post starts in: it comes in this round, not several times in a row to catch up */
  const newTurn = t => !t.items.length ? 0 : t.loop ? Math.min(...t.items.map(i => i.turn || 0)) : rounds(t) - 1;

  /* Fills the free times. env: today, past(date, time), posts (all posts), limit(platform), text(post) as it goes out.
     Gives {topic: the changed copy, add: [{platform, account, text, files, date, time, topicId, topicSlot, topicItem}], left: {busy, repeat, long}} */
  function fill(topic, env) {
    const t = structuredClone(topic), add = [], left = { busy: 0, repeat: 0, long: 0 }, text = env.text || (p => p.text), limit = env.limit || (() => 70000);
    t.done = Object.fromEntries(Object.entries(t.done || {}).filter(([k]) => k.slice(0, 10) >= env.today));
    if (t.paused || !t.items.length || !t.targets.length) return { topic: t, add, left };
    for (let n = 0; n < (env.days || DAYS); n++) {
      const date = plus(env.today, n);
      for (const time of [...new Set(t.slots[new Date(date + "T12:00:00Z").getUTCDay()] || [])].sort()) {
        const key = date + " " + time; if (t.done[key] || env.past(date, time)) continue;
        const all = [...env.posts, ...add];
        if (all.some(p => p.topicId === t.id && p.topicSlot === key)) { t.done[key] = 1; continue; }
        const free = t.targets.filter(x => !all.some(p => p.date === date && p.time === time && where(p, x)));
        if (!free.length) { left.busy++; continue; }
        const ready = nextUp(t); if (!ready.length) return { topic: t, add, left };
        let hit = null, long = 0;
        for (const item of ready) {
          const texts = item.texts, at = (item.used || 0) % texts.length, order = texts.map((x, i) => texts[(at + i) % texts.length]);
          const go = free.flatMap(x => {
            /* These two do not allow the same text again and again: another text of the post, or nothing */
            const said = ONCE.test(x.platform) ? order.find(s => !all.some(p => p.date && where(p, x) && apart(p.date, date) < APART && same(text(p)) === same(s))) : order[0];
            if (said === undefined) return [];
            if ([...said].length > limit(x.platform)) { long++; return []; }
            return [{ platform: x.platform, account: x.account || "", text: said, files: item.files || [], date, time, topicId: t.id, topicSlot: key, topicItem: item.id, ...(item.comment || item.media || item.opts || item.dm ? { more: item } : {}) }];
          });
          if (go.length) { hit = { item, go }; break; }
        }
        if (!hit) { long ? left.long++ : left.repeat++; continue; }
        add.push(...hit.go); hit.item.used = (hit.item.used || 0) + 1; hit.item.turn = (hit.item.turn || 0) + 1; t.done[key] = 1;
      }
    }
    return { topic: t, add, left };
  }

  /* Takes planned posts back, as if they had not been planned: a time counts only when none of its posts was touched by a person. */
  function takeBack(topic, planned, touched) {
    const t = structuredClone(topic), slots = new Map(), out = [];
    planned.forEach(p => slots.set(p.topicSlot, [...(slots.get(p.topicSlot) || []), p]));
    for (const [key, list] of slots) {
      if (list.some(p => touched(p, t))) continue;
      out.push(...list); if (t.done) delete t.done[key];
      const item = t.items.find(i => i.id === list[0].topicItem); if (item) { item.used = Math.max(0, (item.used || 0) - 1); item.turn = Math.max(0, (item.turn || 0) - 1); }
    }
    return { topic: t, out };
  }
  return { DAYS, APART, ONCE, same, where, fill, takeBack, nextUp, newTurn, rounds };
})();
if (typeof module === "object" && module.exports) module.exports = OmniTopicRules;
else (() => {
  "use strict";
  const R = OmniTopicRules, KEY = "sm-topics", MOST = 50, ITEMS = 200, TEXTS = 5;
  const COLORS = [["violet", "Violet"], ["blue", "Blue"], ["green", "Green"], ["amber", "Amber"], ["red", "Red"], ["grey", "Grey"]];
  const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], DAY_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v), copy = v => JSON.parse(JSON.stringify(v)), $ = (s, el = document) => el.querySelector(s);
  const newId = () => "t" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), tz = () => homeTz();
  const ICON = { grip: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><circle cx="9" cy="6" r="1.5"/><circle cx="15" cy="6" r="1.5"/><circle cx="9" cy="12" r="1.5"/><circle cx="15" cy="12" r="1.5"/><circle cx="9" cy="18" r="1.5"/><circle cx="15" cy="18" r="1.5"/></svg>',
    x: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>' };

  /* What else belongs to a post: first comment, link to a picture, the choices for its platform, Comment to DM. only what is there */
  function moreOf(p) {
    const { opts, dm } = OmniPostParts.clean({ opts: p.opts, dm: p.dm }), comment = _str(p.comment, 5000), media = dataMediaOk(p.media) ? p.media.trim() : safeUrl(p.media);
    return { ...(hasVisible(comment) ? { comment } : {}), ...(media ? { media, ...(p.post_type && p.post_type !== "post" ? { post_type: p.post_type } : {}) } : {}), ...(opts && Object.keys(opts).length ? { opts } : {}), ...(dm ? { dm } : {}) };
  }

  /* ---------- the list ---------- */
  /* Fields from a newer version stay as they are */
  function clean(v) {
    const seen = new Set();
    return (Array.isArray(v) ? v : []).filter(t => isObj(t) && /^[\w-]{3,80}$/.test(String(t.id || "")) && !seen.has(t.id) && seen.add(t.id)).slice(0, MOST).map(t => ({
      ...t, name: _str(t.name, 80).trim() || "Topic", color: COLORS.some(c => c[0] === t.color) ? t.color : "violet", loop: t.loop !== false, paused: t.paused !== false,
      targets: (Array.isArray(t.targets) ? t.targets : []).filter(x => isObj(x) && resolvePlatform(x.platform)).slice(0, 60).map(x => ({ platform: resolvePlatform(x.platform), account: _str(x.account, 120) })),
      slots: Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map(d => [d, [...new Set((Array.isArray(t.slots?.[d]) ? t.slots[d] : []).filter(validTime))].sort().slice(0, 24)]).filter(x => x[1].length)),
      done: isObj(t.done) ? t.done : {},
      items: (Array.isArray(t.items) ? t.items : []).filter(i => isObj(i) && i.id && Array.isArray(i.texts)).slice(0, ITEMS).map(i => ({ ...i, comment: undefined, media: undefined, post_type: undefined, opts: undefined, dm: undefined, ...moreOf(i), id: String(i.id), texts: i.texts.map(x => _str(x, 70000)).filter(hasVisible).slice(0, TEXTS), files: OmniPostParts.cleanFiles(i.files), used: Math.max(0, Math.floor(+i.used || 0)), turn: Math.max(0, Math.floor(+i.turn || 0)) })).filter(i => i.texts.length)
    }));
  }
  let topics = clean(store.get(KEY, [])), openId = "", view = null, extraTimes = [], filling = false;
  const find = id => topics.find(t => t.id === id);
  const save = () => store.set(KEY, topics);
  const load = () => { topics = clean(store.get(KEY, [])); paint(); };

  /* ---------- posts of a topic ---------- */
  const ours = id => posts.filter(p => p.topicId === id && !p.workspace_id);
  const ahead = id => ours(id).filter(p => p.status !== "posted" && p.date && postDueMs(p) > Date.now()).sort((a, b) => postDueMs(a) - postDueMs(b));
  const touched = (p, t) => { const i = t.items.find(x => x.id === p.topicItem); return !i || !i.texts.includes(p.text) || p.date + " " + p.time !== p.topicSlot || !["ready", "review"].includes(p.status) || p.assignee || isHeldPost(p) || postDueMs(p) < Date.now() + 120000; };
  const env = t => ({ today: todayInTz(tz()), past: (date, time) => postDueMs({ date, time, timezone: tz() }) < Date.now() + 300000, posts, text: effectiveVariant, limit: name => LIMITS[name] || 70000 });
  const asPost = ({ more = {}, ...a }, n = 0) => { const o = more.opts?.[a.platform], comment = more.comment || "", type = a.files.length > 1 ? "carousel" : a.files[0]?.kind === "video" ? "video" : a.files.length ? "post" : more.post_type || "post";
    return sanitizePosts([{ ...a, id: uid(), order: nextOrder() + (n || 0), comment: charCount(comment) > (LIMITS[a.platform] || 5000) ? "" : comment, media: more.media || "", opts: o ? { [a.platform]: o } : undefined, dm: more.dm, status: needsReview(null, "ready") ? "review" : "ready", recycle: 0, post_type: OmniPostParts.typeFor(a.platform, o, type), timezone: tz(), variants: {}, history: [] }])[0]; };

  /* Plans the topic again: planned posts that nobody touched follow every change, the others stay. changed: the topic as it should be. */
  function plan(changed, was = changed) {
    if (changed.paused) return { topic: changed, posts, left: {}, fresh: 0 }; /* what was kept when it was paused stays */
    const old = ahead(changed.id).filter(p => p.topicSlot), back = R.takeBack(was, old, p => touched(p, was)), out = new Set(back.out.map(p => p.id));
    /* the counts go back in the changed topic too */
    const next = structuredClone(changed); next.done = back.topic.done;
    next.items.forEach(i => { const b = back.topic.items.find(x => x.id === i.id), a = was.items.find(x => x.id === i.id); if (a && b) { i.used = Math.max(0, i.used - (a.used - b.used)); i.turn = Math.max(0, i.turn - (a.turn - b.turn)); } });
    const rest = posts.filter(p => !out.has(p.id)), made = R.fill(next, { ...env(next), posts: rest }), room = Math.max(0, 5000 - rest.length), add = [];
    /* The same time and account keeps its post, so the server gets a change and not a new post */
    for (const a of made.add.slice(0, room)) {
      const p = back.out.find(x => out.has(x.id) && x.topicSlot === a.topicSlot && R.where(x, a));
      if (p) { out.delete(p.id); if (p.text !== a.text || JSON.stringify(p.files || []) !== JSON.stringify(a.files) || p.topicItem !== a.topicItem) { const n = asPost(a); add.push({ ...p, text: n.text, variants: {}, files: n.files, post_type: n.post_type, topicItem: a.topicItem, ...(p.topicItem === a.topicItem ? {} : { comment: n.comment, media: n.media, opts: n.opts, dm: n.dm }) }); out.add(p.id); } }
      else { const n = asPost(a, add.length); if (n) { addHistory(n, "Planned by the topic " + next.name); add.push(n); } }
    }
    const replaced = new Set(add.map(p => p.id));
    return { topic: made.topic, posts: [...posts.filter(p => !out.has(p.id) || replaced.has(p.id)).map(p => add.find(a => a.id === p.id) || p), ...add.filter(a => !posts.some(p => p.id === a.id))], left: made.left, fresh: add.filter(a => !posts.some(p => p.id === a.id)).length };
  }
  /* Saves topics and posts together, or neither. Gives a function that puts both back. */
  function commit(nextTopics, nextPosts) {
    const t0 = topics, p0 = posts, ids = new Set([...topics, ...nextTopics].map(t => t.id)), mine = p => ids.has(p.topicId), had = p0.filter(mine).map(copy), before = copy(t0);
    topics = nextTopics; posts = nextPosts;
    if (!store.set("sm-posts", posts)) { topics = t0; posts = p0; return null; }
    if (!save()) { topics = t0; posts = p0; store.set("sm-posts", posts); return null; }
    after();
    return () => { topics = clean(before); posts = [...posts.filter(p => !mine(p)), ...had]; store.set("sm-posts", posts); save(); after(); };
  }
  function after() { refreshPostViews(); if (document.getElementById("s-calendar").classList.contains("active")) renderCal(); renderNavCounts(); paint(); }
  const swap = t => topics.map(x => x.id === t.id ? t : x);
  /* Every change of a topic goes through here. say: words for the message, with Undo. */
  function change(id, fn, say) {
    const was = find(id); if (!was) return false;
    const t = structuredClone(was); fn(t);
    const r = plan(t, was), undo = commit(swap(r.topic), r.posts);
    if (undo && say) toast(typeof say === "function" ? say(r) : say, undo);
    return !!undo;
  }
  /* Two devices can fill the same time before they hear from each other: keep one post */
  function dropDoubles() {
    const seen = new Map(), out = new Set();
    for (const p of posts) { if (!p.topicId || !p.topicSlot || p.workspace_id || p.status === "posted") continue;
      const k = [p.topicId, p.topicSlot, p.platform, String(p.account || "").toLowerCase()].join("|"), o = seen.get(k), t = find(p.topicId);
      if (!o) { seen.set(k, p); continue; }
      const lose = (+p.server_id || Infinity) < (+o.server_id || Infinity) ? o : p; if (!t || touched(lose, t)) continue;
      out.add(lose.id); if (lose === o) seen.set(k, p); }
    if (out.size) { posts = posts.filter(p => !out.has(p.id)); store.set("sm-posts", posts); }
    return out.size;
  }
  /* The next 14 days, for every topic that runs */
  function fillAll() {
    if (filling) return 0; filling = true;
    try {
      topics = clean(store.get(KEY, [])); let list = topics, all = posts, n = 0; const gone = dropDoubles(); all = posts;
      for (const t of topics) { if (t.paused) continue; const r = R.fill(t, { ...env(t), posts: all }), add = r.add.slice(0, Math.max(0, 5000 - all.length)).map(asPost).filter(Boolean);
        if (r.add.length > add.length) continue; /* the queue is full */
        add.forEach(p => addHistory(p, "Planned by the topic " + t.name)); n += add.length; all = [...all, ...add]; if (add.length) list = list.map(x => x.id === t.id ? r.topic : x); }
      if (n) commit(list, all); else if (gone) after();
      return n;
    } finally { filling = false; }
  }
  /* When data of other devices is on its way, look at that first */
  async function morning() { if (!topics.some(t => !t.paused)) return; if (window.OmniSync?.on()) await Promise.race([window.OmniSync.run(), new Promise(r => setTimeout(r, 10000))]).catch(() => {}); fillAll(); }

  /* ---------- words ---------- */
  const colorDot = c => `<i class="tp-dot tp-${esc(c)}" aria-hidden="true"></i>`;
  const slotCount = t => Object.values(t.slots).reduce((n, x) => n + x.length, 0);
  const missing = t => [!t.targets.length && "choose an account", !slotCount(t) && "choose a day and a time", !t.items.length && "add a post"].filter(Boolean);
  const finished = t => !t.paused && !t.loop && t.items.length && !R.nextUp(t).length;
  const stateOf = t => t.paused ? ["", missing(t).length || !Object.keys(t.done).length && !t.ran ? "Not started" : "Paused"] : finished(t) ? ["posted", ahead(t.id).length ? "Last posts planned" : "Finished"] : ["ready", "Running"];
  const daysText = t => weekOrderOf().filter(d => t.slots[d]).map(d => DAY[d] + " " + t.slots[d].map(clockText).join(", ")).join("; ");
  const weekOrderOf = () => [0, 1, 2, 3, 4, 5, 6].map(i => (i + weekStartDay()) % 7);
  const andList = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1);
  const accName = x => x.platform + (x.account ? " " + x.account : "");
  const until = t => { const l = ahead(t.id).at(-1); return l ? dayShort(l.date) : ""; };
  function doubles(items) { const m = new Map(); items.forEach(i => i.texts.forEach(x => { const k = R.same(x); m.set(k, (m.get(k) || 0) + 1); })); return [...m.values()].filter(n => n > 1).length; }
  /* What a person should know about this topic now */
  function hints(t) {
    const out = [], once = t.targets.filter(x => R.ONCE.test(x.platform)), hand = t.targets.filter(x => !autoPosts(x.platform, x.account)), needs = [...new Set(t.targets.filter(x => t.items.some(i => missingMedia({ platform: x.platform, files: i.files, media: i.media, status: "ready" }))).map(x => x.platform))];
    if (needs.length) out.push(["warn", `${andList(needs)} ${needs.length === 1 ? "needs" : "need"} a photo or a video, and some posts here have none.`]);
    if (doubles(t.items)) out.push(["warn", "The same text is here more than once. Repeated posts reach fewer people."]);
    const long = t.targets.filter(x => t.items.some(i => [...i.texts, i.comment || ""].some(s => charCount(s) > (LIMITS[x.platform] || 70000)))).map(x => x.platform);
    if (long.length) out.push(["warn", `Some texts are too long for ${andList([...new Set(long)])}. They are left out there.`]);
    if (once.length) out.push(["", `${andList([...new Set(once.map(x => x.platform))])}: the same text waits 30 days. Add more texts to avoid a gap.`]);
    if (!t.paused) { const l = R.fill(t, env(t)).left; if (l.busy) out.push(["", `${plural(l.busy, "time is", "times are")} taken by another post of the same account, so nothing is planned there.`]); if (l.repeat) out.push(["", `${plural(l.repeat, "time stays", "times stay")} empty, because the same text would come too soon.`]); }
    if (hand.length) out.push(["", hand.length === t.targets.length ? "These accounts are not connected. The posts wait in Queue and you post them by hand." : `${andList(hand.map(accName))} ${hand.length === 1 ? "is" : "are"} not connected. Those posts wait in Queue and you post them by hand.`]);
    return out;
  }

  /* ---------- the page inside Queue ---------- */
  function show(id = "") {
    openId = id; extraTimes = []; const sec = document.getElementById("s-queue");
    if (!sec.classList.contains("active")) openSection("queue");
    if (!view) { view = document.createElement("div"); view.id = "topics-view"; view.tabIndex = -1; view.setAttribute("role", "region"); view.setAttribute("aria-label", "Topics"); sec.append(view); view.addEventListener("click", onClick); view.addEventListener("change", onChange); view.addEventListener("pointerdown", onDrag); view.addEventListener("keydown", onKey); }
    sec.classList.add("tp-on"); view.hidden = false; paint(); view.focus({ preventScroll: true }); window.scrollTo(0, 0);
  }
  function hide() { document.getElementById("s-queue").classList.remove("tp-on"); if (view) view.hidden = true; openId = ""; document.getElementById("topics-open")?.focus({ preventScroll: true }); }
  const shown = () => !!view && !view.hidden && document.getElementById("s-queue").classList.contains("active");
  function paint() {
    const b = document.getElementById("topics-open"); if (b) { const n = topics.filter(t => !t.paused && !finished(t)).length; b.textContent = n ? "Topics, " + n + " running" : "Topics"; }
    if (!view || view.hidden) return;
    if (openId && !find(openId)) openId = "";
    const key = document.activeElement?.closest?.("#topics-view [data-fk]")?.dataset.fk;
    view.innerHTML = openId ? onePage(find(openId)) : listPage();
    if (key) view.querySelector(`[data-fk="${CSS.escape(key)}"]`)?.focus({ preventScroll: true });
  }
  const backBtn = (act, label) => `<button type="button" class="plain tp-back" data-tp="${act}">${ICON.back}${label}</button>`;
  function listPage() {
    return `${backBtn("close", "Queue")}<div class="tp-head"><div><h2 class="tp-title">Topics</h2><p class="sub">A list of posts with its own days and times, such as Tips on Monday.</p></div>${topics.length ? '<button type="button" class="btn" data-tp="new" data-fk="new">New topic</button>' : ""}</div>
      ${topics.length ? `<div class="list">${topics.map(t => { const [cls, word] = stateOf(t), next = ahead(t.id)[0], id = esc(t.id);
        return `<div class="item tp-card"><button type="button" class="tp-open" data-tp="open" data-id="${id}" data-fk="open-${id}"><span class="tp-name">${colorDot(t.color)}<b dir="auto">${esc(t.name)}</b><span class="badge ${cls || "closed"}">${word}</span></span>
          <span class="tp-sum">${esc([plural(t.items.length, "post", "posts"), daysText(t) || "No times yet", next ? "Next: " + whenShort(next) : ""].filter(Boolean).join(". "))}</span></button>
          <div class="acts">${finished(t) ? "" : `<button type="button" class="ghost" data-tp="${t.paused ? "start" : "pause"}" data-id="${id}" data-fk="run-${id}" aria-label="${t.paused ? "Start" : "Pause"} ${esc(t.name)}">${t.paused ? "Start" : "Pause"}</button>`}</div></div>`; }).join("")}</div>`
      : `<div class="empty"><b>No topics yet</b><span>Make one, choose its days and times, and add posts. They are then planned for you.</span><button type="button" class="btn" data-tp="new" data-fk="new">New topic</button></div>`}
      <p class="hintline tp-honest">${honest()}</p>`;
  }
  const honest = () => "Topics are planned 14 days ahead, each time you open OmniSocial.";
  const timeRows = t => { const all = new Map(); Object.entries(t.slots).forEach(([d, l]) => l.forEach(x => all.set(x, [...(all.get(x) || []), +d]))); extraTimes.forEach(x => all.has(x) || all.set(x, [])); return [...all].sort((a, b) => a[0].localeCompare(b[0])); };
  function onePage(t) {
    const id = esc(t.id), [cls, word] = stateOf(t), plans = ahead(t.id), gaps = missing(t), next = R.nextUp(t)[0], end = finished(t);
    const rows = timeRows(t).map(([time, days]) => `<div class="tp-time" data-time="${time}"><input type="time" value="${time}" data-tp-time data-fk="time-${time}" aria-label="Time"><div class="tp-days" role="group" aria-label="Days at ${esc(clockText(time))}">${weekOrderOf().map(d => `<button type="button" aria-pressed="${days.includes(d)}" data-tp="day" data-day="${d}" data-fk="day-${time}-${d}" aria-label="${DAY_LONG[d]}">${DAY[d]}</button>`).join("")}</div><button type="button" class="ghost icon-more" data-tp="time-off" aria-label="Remove ${esc(clockText(time))}">${ICON.x}</button></div>`).join("");
    const items = t.items.map((i, n) => { const text = i.texts[i.used % i.texts.length], tag = [i.texts.length > 1 ? plural(i.texts.length, "text", "texts") : "", i.used ? "planned " + (i.used === 1 ? "once" : i.used + " times") : "", t.items.length > 1 && next === i && !end ? "comes next" : ""].filter(Boolean).join(", "), name = esc(sliceChars(text.replace(/\s+/g, " "), 40));
      return `<li class="tp-item" data-item="${esc(i.id)}"><button type="button" class="tp-grip" data-fk="grip-${esc(i.id)}" aria-label="Move post ${n + 1}, ${name}. Use the up and down arrow keys">${ICON.grip}</button>${postShot({ platform: t.targets[0]?.platform || "", files: i.files }, "s")}<button type="button" class="tp-text" data-tp="item" data-fk="item-${esc(i.id)}" aria-label="Edit post ${n + 1}, ${name}"><span dir="auto">${esc(sliceChars(text, 240))}</span>${tag ? `<small>${esc(tag)}</small>` : ""}</button><button type="button" class="ghost icon-more" data-tp="item-off" aria-label="Remove post ${n + 1}, ${name}">${ICON.x}</button></li>`; }).join("");
    return `${backBtn("list", "All topics")}<div class="tp-head"><div><h2 class="tp-title">${colorDot(t.color)}<span dir="auto">${esc(t.name)}</span><span class="badge ${cls || "closed"}">${word}</span></h2>
        <p class="sub" role="status">${gaps.length ? (t.paused ? "To start, " : "To go on, ") + andList(gaps) + "." : t.paused ? plans.length ? plural(plans.length, "planned post stays", "planned posts stay") + " in Queue. Nothing new is planned." : "Press Start to plan the next 14 days." : plans.length ? plural(plans.length, "post is", "posts are") + " planned until " + esc(until(t)) + "." : end ? "Every post was used once." : "Nothing fits in the next 14 days."}</p></div>
        <div class="acts">${end ? `<button type="button" class="btn" data-tp="again" data-id="${id}" data-fk="run-${id}">Use them again</button>` : t.paused ? `<button type="button" class="btn" data-tp="start" data-id="${id}" data-fk="run-${id}">Start</button>` : `<button type="button" class="ghost" data-tp="pause" data-id="${id}" data-fk="run-${id}">Pause</button>`}<button type="button" class="ghost" data-tp="edit" data-fk="edit">Edit</button><button type="button" class="ghost danger" data-tp="delete" data-fk="delete">Delete</button></div></div>
      <div class="tp-accs">${t.targets.map(x => `<span>${platChip(x.platform)}${esc(x.account || x.platform)}</span>`).join("") || '<button type="button" class="plain" data-tp="edit">Choose accounts</button>'}</div>
      ${t.items.length || !t.paused ? hints(t).map(h => `<p class="hintline tp-hint${h[0] ? " is-warn" : ""}">${esc(h[1])}</p>`).join("") : ""}
      <section class="tp-part" aria-labelledby="tp-h-time"><h3 id="tp-h-time">Days and times</h3>${rows || '<p class="sub">No times yet. Add one and press the days.</p>'}<button type="button" class="ghost" data-tp="time" data-fk="time">Add a time</button><p class="hintline">Times are in ${esc(tz().split("/").pop().replace(/_/g, " "))} time.</p></section>
      <section class="tp-part" aria-labelledby="tp-h-posts"><h3 id="tp-h-posts">Posts${t.items.length ? ` <span>${t.items.length}</span>` : ""}</h3>${items ? `<ol class="tp-items">${items}</ol>` : '<p class="sub">No posts yet. Write one, or take what you already have.</p>'}
        <div class="acts tp-add"><button type="button" class="${t.items.length ? "ghost" : "btn"}" data-tp="write" data-fk="write">Write a post</button><button type="button" class="ghost" data-tp="drafts" data-fk="drafts">From drafts</button><button type="button" class="ghost" data-tp="library" data-fk="library">From Library</button></div></section>
      <fieldset class="tp-part tp-end"><legend>After the last post</legend><label><input type="radio" name="tp-loop" value="1" data-fk="loop1"${t.loop ? " checked" : ""}><span>Start again<small>Each post uses its next text in the next round</small></span></label><label><input type="radio" name="tp-loop" value="0" data-fk="loop0"${t.loop ? "" : " checked"}><span>Stop at the end<small>Each post is used once</small></span></label></fieldset>
      ${plans.length ? `<section class="tp-part" aria-labelledby="tp-h-plan"><h3 id="tp-h-plan">Planned</h3><ul class="tp-plan">${plans.slice(0, 5).map(p => `<li><button type="button" data-tp="post" data-id="${numId(p.id)}"><b>${esc(whenShort(p))}</b><span>${esc(p.platform)}</span><span class="tp-cut" dir="auto">${esc(sliceChars(effectiveVariant(p), 120))}</span></button></li>`).join("")}</ul>${plans.length > 5 ? `<button type="button" class="plain" data-tp="close">All ${plans.length} are in Queue</button>` : ""}</section>` : ""}
      <p class="hintline tp-honest">${honest()}</p>`;
  }

  /* ---------- windows ---------- */
  function form(t, then) {
    const key = x => x.platform + "|" + String(x.account || "").trim().replace(/^@+/, "").toLowerCase(), had = new Set((t?.targets || []).map(key)), rows = new Map();
    accRows().filter(r => LIMITS[r.plat] && r.plat !== "WhatsApp Business").forEach(r => { const x = { platform: r.plat, account: r.ph ? "" : r.p.user }; if (!r.ph) rows.set(key(x), x); });
    (t?.targets || []).forEach(x => rows.has(key(x)) || rows.set(key(x), x));
    const list = [...rows.values()];
    postDialog({ title: t ? "Edit topic" : "New topic", okLabel: t ? "Save" : "Make topic", body: `<label class="flabel" for="tp-f-name">Name</label><input id="tp-f-name" dir="auto" autocomplete="off" placeholder="For example: Editing tips" value="${esc(t?.name || "")}">
        <fieldset class="tp-colors"><legend class="flabel">Colour</legend>${COLORS.map(([k, l]) => `<label title="${l}"><input type="radio" name="tp-color" value="${k}" aria-label="${l}"${(t?.color || COLORS[topics.length % COLORS.length][0]) === k ? " checked" : ""}><i class="tp-dot tp-${k}" aria-hidden="true"></i></label>`).join("")}</fieldset>
        <fieldset class="tp-pick"><legend class="flabel">Post to</legend>${list.map((x, i) => `<label><input type="checkbox" data-i="${i}"${had.has(key(x)) ? " checked" : ""}>${platChip(x.platform)}<span><b dir="auto">${esc(x.account || x.platform)}</b><small>${esc(x.account ? x.platform : "")}</small></span></label>`).join("") || '<p class="hintline">You have no accounts yet. Add one on the Accounts page, then choose it here.</p>'}</fieldset>`,
      wire: d => d.classList.add("tp-dlg"),
      onOk: d => {
        const name = _clean($("#tp-f-name", d).value).trim(), color = $("[name=tp-color]:checked", d).value, targets = [...d.querySelectorAll(".tp-pick input:checked")].map(b => copy(list[+b.dataset.i]));
        if (!hasVisible(name) || charCount(name) > 60) { $("#tp-f-name", d).focus(); return "Give the topic a name of up to 60 characters."; }
        if (topics.some(x => x.id !== t?.id && R.same(x.name) === R.same(name))) { $("#tp-f-name", d).focus(); return "You already have a topic with this name."; }
        if (list.length && !targets.length) return "Choose at least one account.";
        if (t) { change(t.id, x => Object.assign(x, { name, color, targets }), "Topic saved"); return true; }
        const made = make(name, { color, targets }); if (!made) return false; then ? then(made.id) : show(made.id); return true;
      } });
  }
  function make(name, more = {}) {
    if (topics.length >= MOST) { toast("You can have up to " + MOST + " topics. Delete one first"); return null; }
    const t = { id: newId(), name, color: COLORS[topics.length % COLORS.length][0], targets: [], slots: {}, loop: true, paused: true, done: {}, items: [], ...more };
    topics = [...topics, t]; if (!save()) { topics = topics.filter(x => x !== t); return null; } paint(); return t;
  }
  const newItem = (t, texts, files = [], from = {}) => ({ id: newId(), texts, files: OmniPostParts.cleanFiles(files), ...moreOf(from), used: 0, turn: R.newTurn(t) });
  function addItems(id, list, say, more) {
    const t = find(id); if (!t || !list.length) return false;
    if (t.items.length + list.length > ITEMS) { toast("A topic holds up to " + ITEMS + " posts"); return false; }
    const had = new Set(t.items.flatMap(i => i.texts.map(R.same))), twice = list.filter(x => x.texts.some(s => had.has(R.same(s)))).length;
    return change(id, x => { x.items.push(...list.map(i => newItem(x, i.texts, i.files, i.p))); more?.(x); }, say || (plural(list.length, "post", "posts") + " added" + (twice ? ". " + (twice === list.length && twice === 1 ? "This text was" : twice + " of these texts were") + " in the topic already" : "")));
  }
  function itemForm(id, itemId) {
    const t = find(id), it = t?.items.find(i => i.id === itemId); if (!t) return;
    let files = copy(it?.files || []); const lim = Math.min(...(t.targets.length ? t.targets.map(x => LIMITS[x.platform] || 70000) : [70000])), who = t.targets.find(x => (LIMITS[x.platform] || 70000) === lim)?.platform;
    const area = (v, n) => `<div class="tp-one"><label class="flabel" for="tp-t${n}">${n ? "Text " + (n + 1) : "Text"}</label><textarea id="tp-t${n}" rows="4" dir="auto">${esc(v)}</textarea><p class="hintline" data-count></p></div>`;
    postDialog({ title: it ? "Edit post" : "Write a post", okLabel: it ? "Save" : "Add post", body: `<div id="tp-texts">${(it?.texts || [""]).map(area).join("")}</div><button type="button" class="ghost" data-more>Add another text</button><p class="hintline">Up to five texts. Each round uses the next one, so people do not read the same words twice.</p>
        <div class="tp-files" id="tp-files"></div><label class="ghost tp-photo">Add a photo<input type="file" accept="image/*" multiple class="sr-only" id="tp-file"></label><p class="hintline">For a video, write a draft with it in Write a post and add that draft here.</p>`,
      wire: d => {
        d.classList.add("tp-dlg");
        const count = () => d.querySelectorAll(".tp-one").forEach(o => { const n = charCount($("textarea", o).value), p = $("[data-count]", o), over = who && n > lim; p.textContent = over ? `${n} characters. ${who} takes ${lim}, so this text is left out there.` : ""; p.classList.toggle("over", !!over); }), more = $("[data-more]", d);
        const pics = () => { $("#tp-files", d).innerHTML = files.map((f, i) => `<span>${postShot({ platform: "", files: [f] }, "s")}<button type="button" class="ghost icon-more" data-drop="${i}" aria-label="Remove ${esc(f.name)}">${ICON.x}</button></span>`).join(""); };
        d.addEventListener("input", count); count(); pics(); more.hidden = d.querySelectorAll(".tp-one").length >= TEXTS;
        d.addEventListener("click", e => { if (e.target.closest("[data-more]")) { const n = d.querySelectorAll(".tp-one").length; $("#tp-texts", d).insertAdjacentHTML("beforeend", area("", n)); more.hidden = n + 1 >= TEXTS; $("#tp-t" + n, d).focus(); } const b = e.target.closest("[data-drop]"); if (b) { files.splice(+b.dataset.drop, 1); pics(); $("#tp-file", d).focus(); } });
        $("#tp-file", d).addEventListener("change", async e => { const err = $(".field-error", d); err.textContent = ""; for (const f of [...e.target.files]) { if (files.length >= 10) { err.textContent = "A post holds up to 10 photos."; break; } try { files.push({ ...await OmniMedia.savePicture(f), kind: "image" }); } catch (x) { err.textContent = x.message; } } e.target.value = ""; pics(); });
      },
      onOk: d => {
        const texts = [...d.querySelectorAll(".tp-one textarea")].map(x => _clean(x.value).trim()).filter(hasVisible);
        if (!texts.length) { $("#tp-t0", d).focus(); return "Write a text."; }
        if (new Set(texts.map(R.same)).size < texts.length) return "Two of these texts are the same. Change one or leave it out.";
        if (it) return change(id, x => Object.assign(x.items.find(i => i.id === itemId) || {}, { texts, files }), "Post saved") || false;
        return addItems(id, [{ texts, files }]) || false;
      } });
  }
  /* Posts from drafts or captions from the Library */
  function pick(id, from) {
    const t = find(id), lib = from === "library";
    const list = lib ? customItems.filter(x => libTypeOf(x) === "caption").map(x => ({ title: x.name, text: x.content, files: [] }))
      : posts.filter(p => p.status === "draft" && !p.workspace_id && !p.topicId).map(p => ({ id: p.id, title: accName(p), text: effectiveVariant(p), files: p.files || [], p }));
    if (!list.length) return postDialog({ title: lib ? "Captions from Library" : "Your drafts", body: `<p class="sub">${lib ? "There are no captions in Library. Save one there, or write a post here." : "There are no drafts in Queue. Write a post here."}</p><button type="button" class="btn" data-write>Write a post</button>`, wire: d => $("[data-write]", d).addEventListener("click", () => { d.close(); itemForm(id); }) });
    postDialog({ title: lib ? "Captions from Library" : "Your drafts", okLabel: "Add", body: `<fieldset class="tp-pick tp-many"><legend class="sr-only">Choose posts</legend>${list.slice(0, 200).map((x, i) => `<label><input type="checkbox" data-i="${i}">${lib ? "" : postShot(x.p, "s")}<span><b dir="auto">${esc(sliceChars(x.text.replace(/\s+/g, " "), 110))}</b><small dir="auto">${esc(x.title)}</small></span></label>`).join("")}</fieldset>${lib ? "" : '<label class="tp-check"><input type="checkbox" id="tp-gone" checked><span>Take these drafts out of Queue<small>Their text and files move into the topic</small></span></label>'}`,
      wire: d => { d.classList.add("tp-dlg"); const paintOk = () => { const n = d.querySelectorAll("[data-i]:checked").length; $('[type="submit"]', d).textContent = n ? "Add " + plural(n, "post", "posts") : "Add"; }; d.addEventListener("change", paintOk); },
      onOk: d => { const got = [...d.querySelectorAll("[data-i]:checked")].map(b => list[+b.dataset.i]); if (!got.length) return "Choose at least one.";
        return moveIn(id, got, !lib && $("#tp-gone", d).checked) || false; } });
  }
  function moveIn(id, got, takeOut) {
    const t = find(id); if (t.items.length + got.length > ITEMS) { toast("A topic holds up to " + ITEMS + " posts"); return false; }
    if (!takeOut) return addItems(id, got.map(x => ({ texts: [x.text], files: x.files, p: x.p })));
    const gone = new Set(got.map(x => x.id)), kept = posts.filter(p => gone.has(p.id)), next = structuredClone(t); next.items.push(...got.map(x => newItem(next, [x.text], x.files, x.p)));
    const r = plan(next, t), undo = commit(swap(r.topic), r.posts.filter(p => !gone.has(p.id))); if (!undo) return false;
    kept.forEach(p => selectedPosts.delete(p.id));
    toast(plural(got.length, "post", "posts") + " moved into " + t.name, () => { undo(); posts = [...posts, ...kept.filter(p => !posts.some(x => x.id === p.id))]; if (store.set("sm-posts", posts)) after(); }); return true;
  }
  /* From the menu of a post */
  function fromPost(postId) {
    const p = posts.find(x => x.id === postId); if (!p) return;
    const moves = +p.recycle > 0, done = id => { const t = find(id); if (!t) return;
      const files = p.files || [], text = effectiveVariant(p), next = structuredClone(t); next.items.push(newItem(next, [text], files, p)); const has = next.targets.some(x => p.account ? R.where(x, p) : x.platform === p.platform); if (!next.targets.length) next.targets.push({ platform: p.platform, account: p.account || "" });
      const r = plan(next, t), rec = p.recycle, undo = commit(swap(r.topic), r.posts.map(x => x.id === p.id && moves ? { ...x, recycle: 0 } : x)); if (!undo) return;
      toast((moves ? "Moved to " : "Added to ") + t.name + (moves ? ". This post no longer repeats by itself" : "") + (has || !t.targets.length ? "" : ". The topic does not post to " + accName(p)), () => { undo(); if (moves) { const q = posts.find(x => x.id === p.id); if (q) { q.recycle = rec; if (store.set("sm-posts", posts)) after(); } } }); };
    if (!topics.length) return form(null, id => { done(id); show(id); });
    postDialog({ id: postId, title: moves ? "Move to a topic" : "Add to a topic", okLabel: moves ? "Move" : "Add", body: postLine(p) + `<fieldset class="tp-pick"><legend class="sr-only">Topic</legend>${topics.map((t, i) => `<label><input type="radio" name="tp-to" value="${esc(t.id)}"${i ? "" : " checked"}>${colorDot(t.color)}<span><b dir="auto">${esc(t.name)}</b><small>${esc(plural(t.items.length, "post", "posts"))}</small></span></label>`).join("")}<label><input type="radio" name="tp-to" value=""><i class="tp-dot" aria-hidden="true"></i><span><b>A new topic</b></span></label></fieldset>${moves ? '<p class="hintline">The repeat of this post is switched off. The topic plans it from now on.</p>' : ""}`,
      wire: d => d.classList.add("tp-dlg"), onOk: d => { const to = $("[name=tp-to]:checked", d).value; if (!to) setTimeout(() => form(null, id => { done(id); show(id); }), 0); else done(to); return true; } });
  }

  /* ---------- start, pause, delete ---------- */
  function start(id) {
    const t = find(id), gaps = t && missing(t); if (!t) return;
    if (gaps.length) { if (openId !== id) show(id); return toast("To start, " + andList(gaps)); }
    change(id, x => { x.paused = false; x.ran = true; }, r => { const n = ahead(id).length; return n ? plural(n, "post is", "posts are") + " planned until " + until(find(id)) : "Started. Nothing fits in the next 14 days"; });
  }
  function ask(id, title, words, okLabel, keep, go) {
    const n = ahead(id).length; if (!n) return go(false);
    postDialog({ title, okLabel, body: `<p class="sub">${words}</p><fieldset class="tp-end"><legend class="flabel">${plural(n, "post is", "posts are")} planned until ${esc(until(find(id)))}</legend><label><input type="radio" name="tp-keep" value="1"${keep ? " checked" : ""}><span>Keep them in Queue<small>They go out as planned</small></span></label><label><input type="radio" name="tp-keep" value="0"${keep ? "" : " checked"}><span>Take them out<small>${okLabel === "Pause" ? "They come back when you start again" : "Posts you changed yourself go too"}</small></span></label></fieldset>`,
      wire: d => d.classList.add("tp-dlg"), onOk: d => { go($("[name=tp-keep]:checked", d).value === "0"); return true; } });
  }
  function pause(id) {
    const t = find(id); if (!t) return;
    ask(id, "Pause " + t.name, "Nothing new is planned while the topic is paused.", "Pause", true, out => {
      const was = find(id); if (!was) return; let next = { ...structuredClone(was), paused: true }, list = posts;
      if (out) { const r = R.takeBack(next, ahead(id).filter(p => p.topicSlot), p => touched(p, was)), gone = new Set(r.out.map(p => p.id)); next = r.topic; list = posts.filter(p => !gone.has(p.id)); }
      const n = posts.length - list.length, undo = commit(swap(next), list); if (undo) toast(was.name + " is paused" + (n ? ". " + plural(n, "planned post", "planned posts") + " taken out" : ""), undo); });
  }
  async function remove(id) {
    const t = find(id); if (!t) return;
    const go = out => { const gone = new Set(out ? ahead(id).filter(p => !isHeldPost(p)).map(p => p.id) : []), undo = commit(topics.filter(x => x.id !== id), posts.filter(p => !gone.has(p.id))); if (!undo) return; if (openId === id) { openId = ""; paint(); } view?.focus({ preventScroll: true });
      toast(t.name + " deleted" + (gone.size ? " with " + plural(gone.size, "planned post", "planned posts") : ""), undo); };
    ask(id, "Delete " + t.name, `${plural(t.items.length, "post", "posts")} of this topic ${t.items.length === 1 ? "is" : "are"} deleted with it. Posts that went out stay.`, "Delete", false, go);
  }

  /* ---------- presses ---------- */
  function onClick(e) {
    const b = e.target.closest("[data-tp]"); if (!b) return; const act = b.dataset.tp, id = b.dataset.id || openId, itemId = b.closest("[data-item]")?.dataset.item, time = b.closest("[data-time]")?.dataset.time;
    if (act === "close") return hide(); if (act === "list") return show(); if (act === "open") return show(id); if (act === "new") return form(null);
    if (act === "edit") return form(find(id)); if (act === "start") return start(id); if (act === "pause") return pause(id); if (act === "delete") return void remove(id);
    if (act === "again") return change(id, t => { t.items.forEach(i => { i.turn = 0; }); }, "The posts start again from the first one");
    if (act === "write") return itemForm(id); if (act === "item") return itemForm(id, itemId); if (act === "drafts" || act === "library") return pick(id, act);
    if (act === "post") { const p = posts.find(x => x.id === +b.dataset.id); return p ? editPost(p.id) : paint(); }
    if (act === "item-off") { change(id, t => { t.items = t.items.filter(i => i.id !== itemId); }, "Post removed from the topic"); return view.querySelector(".tp-grip,[data-tp=write]")?.focus({ preventScroll: true }); }
    if (act === "day") { const d = +b.dataset.day, on = b.getAttribute("aria-pressed") === "true"; if (!extraTimes.includes(time)) extraTimes.push(time);
      return change(id, t => { const l = new Set(t.slots[d] || []); on ? l.delete(time) : l.add(time); if (l.size) t.slots[d] = [...l].sort(); else delete t.slots[d]; }); }
    if (act === "time") { const used = new Set(timeRows(find(id)).map(x => x[0])), next = ["09:00", "12:00", "18:00", "20:00", ...Array.from({ length: 24 }, (x, h) => String(h).padStart(2, "0") + ":30")].find(x => !used.has(x)); if (!next || used.size >= 24) return toast("A topic can have up to 24 times"); extraTimes.push(next); paint(); return view.querySelector(`[data-fk="time-${next}"]`)?.focus(); }
    if (act === "time-off") { extraTimes = extraTimes.filter(x => x !== time); const had = Object.values(find(id).slots).some(l => l.includes(time)); if (!had) return paint();
      change(id, t => { for (const d of Object.keys(t.slots)) { t.slots[d] = t.slots[d].filter(x => x !== time); if (!t.slots[d].length) delete t.slots[d]; } }, clockText(time) + " removed"); view.querySelector("[data-tp=time]")?.focus({ preventScroll: true }); }
  }
  function onChange(e) {
    const el = e.target, id = openId;
    if (el.name === "tp-loop") return void change(id, t => { t.loop = el.value === "1"; });
    if (el.matches("[data-tp-time]")) {
      const was = el.closest("[data-time]").dataset.time, now = el.value; if (!validTime(now) || now === was) return paint();
      if (timeRows(find(id)).some(x => x[0] === now)) { toast(clockText(now) + " is in the list already"); return paint(); }
      extraTimes = [...extraTimes.filter(x => x !== was), now]; change(id, t => { for (const d of Object.keys(t.slots)) t.slots[d] = [...new Set(t.slots[d].map(x => x === was ? now : x))].sort(); });
      view.querySelector(`[data-fk="time-${now}"]`)?.focus({ preventScroll: true });
    }
  }
  const reorder = (id, ids) => change(id, t => { t.items.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)); });
  function onKey(e) {
    const g = e.target.closest(".tp-grip"); if (!g || !["ArrowUp", "ArrowDown"].includes(e.key)) return; e.preventDefault();
    const ids = find(openId).items.map(i => i.id), me = g.closest("[data-item]").dataset.item, at = ids.indexOf(me), to = at + (e.key === "ArrowUp" ? -1 : 1); if (to < 0 || to >= ids.length) return;
    ids.splice(at, 1); ids.splice(to, 0, me); reorder(openId, ids); view.querySelector(`[data-fk="grip-${CSS.escape(me)}"]`)?.focus();
  }
  function onDrag(e) {
    const g = e.target.closest(".tp-grip"); if (!g || e.button) return; const li = g.closest("li"), ol = li.parentElement, id = openId, before = [...ol.children]; e.preventDefault(); g.focus({ preventScroll: true });
    li.classList.add("is-held"); /* the page listens: a row that moves in the list loses a captured pointer */
    const move = x => { const over = [...ol.children].find(o => { const r = o.getBoundingClientRect(); return o !== li && x.clientY >= r.top && x.clientY <= r.bottom; }); if (over) { const r = over.getBoundingClientRect(); x.clientY < r.top + r.height / 2 ? over.before(li) : over.after(li); } if (x.clientY < 80) scrollBy(0, -12); else if (x.clientY > innerHeight - 80) scrollBy(0, 12); };
    const end = x => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", end); window.removeEventListener("pointercancel", end); li.classList.remove("is-held");
      if (x.type === "pointercancel") return ol.replaceChildren(...before); const ids = [...ol.children].map(o => o.dataset.item); if (ids.join() !== before.map(o => o.dataset.item).join()) reorder(id, ids); };
    window.addEventListener("pointermove", move); window.addEventListener("pointerup", end); window.addEventListener("pointercancel", end);
  }

  /* ---------- from a CSV file: lines with a topic go into it, not into Queue ---------- */
  function fromCSV(items) {
    const before = copy(topics), had = new Set(posts.map(p => p.id)); let n = 0;
    for (const x of items) {
      let t = topics.find(t => R.same(t.name) === R.same(x.topicName));
      if (!t) { if (topics.length >= MOST) continue; t = { id: newId(), name: sliceChars(x.topicName, 60), color: COLORS[topics.length % COLORS.length][0], targets: [], slots: {}, loop: true, paused: true, done: {}, items: [] }; topics = [...topics, t]; }
      if (!t.targets.some(a => R.where(a, x))) t.targets.push({ platform: x.platform, account: x.account || "" });
      if (!t.items.some(i => i.texts.some(s => R.same(s) === R.same(x.text)))) { if (t.items.length >= ITEMS) continue; t.items.push(newItem(t, [x.text], [], x)); }
      n++;
    }
    if (!save()) { topics = before; return null; }
    fillAll(); paint(); return { n, left: items.length - n, undo: () => { posts = posts.filter(p => !p.topicId || p.workspace_id || p.status === "posted" || had.has(p.id)); store.set("sm-posts", posts); topics = before; save(); after(); } };
  }

  /* ---------- places in the app ---------- */
  OmniPostParts.add({ key: "", read: () => null, write: () => {},
    badge: p => { const t = p.topicId && find(p.topicId); return t ? `<span class="tp-badge">${colorDot(t.color)}<span dir="auto">${esc(t.name)}</span></span>` : ""; },
    menu: p => p.workspace_id || p.topicId ? [] : [[+p.recycle > 0 ? "Move to a topic" : "Add to a topic", "topic"]] });
  addEventListener("omni-post-part", e => { if (e.detail.action === "topic") { closeMoreMenus(); fromPost(e.detail.id); } });
  function button() {
    if (document.getElementById("topics-open")) return;
    let row = $("#s-queue>.cdm-live-row"); if (!row) { row = document.createElement("div"); row.className = "cdm-live-row"; document.getElementById("q-chips").after(row); }
    const b = document.createElement("button"); b.type = "button"; b.className = "plain"; b.id = "topics-open"; b.textContent = "Topics"; b.addEventListener("click", () => show()); row.prepend(b); paint();
    /* On a phone that line is far down, so the menu More has it too */
    const menu = document.getElementById("q-more")?.nextElementSibling;
    const add = (words, fn) => { const m = document.createElement("button"); m.type = "button"; m.className = "tp-in-more"; m.setAttribute("role", "menuitem"); m.textContent = words; m.addEventListener("click", () => { closeMoreMenus(); fn(); }); menu.prepend(m); };
    if (menu) { const live = document.getElementById("cdm-live-btn"); if (live) add("Add a live post", () => live.click()); add("Topics", () => show()); }
  }
  /* Pressing Queue in the side bar goes back to the list of posts */
  document.addEventListener("click", e => { if (e.target.closest('nav button[data-s="queue"]') && view && !view.hidden && e.isTrusted) hide(); }, true);
  window.OmniTopics = { show, load, fromCSV, fill: fillAll, on: () => topics.some(t => !t.paused), list: () => topics };
  setTimeout(button, 0); addEventListener("load", button);
  setTimeout(() => void morning(), 2500);
  let day = todayInTz(tz()); const look = () => { if (document.hidden) return; const d = todayInTz(tz()); if (d !== day) { day = d; void morning(); } };
  setInterval(look, 600000); document.addEventListener("visibilitychange", look);
})();
