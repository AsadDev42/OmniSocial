/* Answers for the AI assistant: exact answers from the work saved in this browser, help with the app, and
   caption drafts from a built-in list of patterns. A language model is used only when the person set one up.
   The second half of this file is the AI assistant page itself. */
(() => {
  "use strict";
  const MODEL_WAIT = 45000;
  const cap = s => { const t = String(s || "").trim(); return t ? t[0].toUpperCase() + t.slice(1) : ""; };
  const cut = (t, n) => { const s = String(t || "").replace(/\s+/g, " ").trim(); return s.length > n ? sliceChars(s, n - 1).trim() + "…" : s; };
  const list = (key) => { const v = store.get(key, []); return Array.isArray(v) ? v.filter(x => x && typeof x === "object") : []; };
  const say = ds => validDate(ds) ? new Date(ds + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }) : "no date";
  const words = q => searchFold(q).replace(/[^\p{L}\p{N}@#%+]+/gu, " ").trim().split(" ").filter(Boolean);
  const many = (n, one, more) => fmtNum(n) + " " + (Number(n) === 1 ? one : more);
  /* Small typing slips in the words a question turns on: "folowers", "mesages", "captoin". Names keep their spelling. */
  const TOPIC = "followers follower subscribers messages message comments comment contacts contact customers customer campaigns campaign competitors competitor accounts account connected published overdue scheduled schedule tomorrow engagement analytics performance unread waiting pipeline outreach websites website funnels funnel drafts replies budget calendar caption captions backup instagram facebook linkedin youtube tiktok pinterest whatsapp".split(" ");
  const REAL = new Set("massage massages contests connects connect contacted contract contracts contents writing wanting replied commented messaged followed following followup followups drafted tunnel commend commends".split(" "));
  const SLIP = { suport: "support", leeds: "leads", redy: "ready", reddy: "ready", todey: "today", tday: "today", wich: "which", whch: "which", shud: "should", meny: "many", folow: "follow", tomorow: "tomorrow", tommorow: "tomorrow" };
  const mend = q => String(q).replace(/[\p{L}]+/gu, (w, i) => {
    const s = w.toLowerCase(); if (i && s !== w) return w;
    if (SLIP[s]) return SLIP[s];
    return s.length < 6 || TOPIC.includes(s) || REAL.has(s) ? w : TOPIC.find(t => t[0] === s[0] && typoNear(s, t)) || w;
  });
  const page = (s, find) => find ? { to: "page", s, find } : { to: "page", s };

  /* ---------- Opening the exact place an answer talks about ---------- */
  function flash(el) {
    if (!el) return;
    for (let d = el.closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) d.open = true;
    el.scrollIntoView({ block: "center", behavior: "instant" });
    el.classList.add("as-flash");
    setTimeout(() => el.classList.remove("as-flash"), 1600);
  }
  /* Finds a visible control or heading by its words, so a moved button is still found. */
  function findIn(section, phrase) {
    const root = document.getElementById("s-" + section), want = searchFold(phrase);
    if (!root || !want) return null;
    const all = [...root.querySelectorAll("button,summary,label,h2,h3,h4,legend,.flabel,b")].filter(el => el.checkVisibility() || el.closest("details:not([open])")?.checkVisibility()); /* in a closed menu is fine, on a hidden panel is not */
    const text = el => searchFold((el.getAttribute("aria-label") || "") + " " + el.textContent).replace(/\s+/g, " ").trim();
    return all.find(el => text(el).startsWith(want)) || all.find(el => text(el).includes(want)) || null;
  }
  function open(go) {
    if (!go || typeof go !== "object") return;
    const id = go.id;
    if (go.to === "post") return void editPost(numId(id));
    if (go.to === "chat") { openSection(go.kind === "comment" ? "comments" : "inbox"); return void openInboxChat(inboxId(id), go.kind); }
    if (go.to === "wa") { openSection("whatsapp"); window.OmniWhatsAppHub?.show("chats"); return void setTimeout(() => window.OmniWhatsAppInbox?.openThread?.(id, String(go.draft || "")), 60); }
    if (go.to === "outreach") { openSection("outreach"); return void setTimeout(() => openOutreach(id, "msg"), 60); }
    if (go.to === "camp") { if (window.OmniCampaigns?.openCampaign?.(id) === false) toast("This campaign was deleted"); return; }
    if (go.to === "slot") return void pickSlot(go);
    if (go.to === "idea") return void useInPost({ text: "Idea: " + go.text, platform: go.platform }, "Idea added to Write a post. Change it into your caption");
    if (go.to === "contact") { openSection("contacts"); return void window.OmniContacts?.openContact?.(id); }
    if (go.to === "stage") { openSection("contacts"); const f = document.getElementById("crm-stage-filter"); if (f) { f.value = id; window.OmniContacts?.render?.(); } return; }
    if (go.to === "brand") { openSection("outreach"); const s = document.getElementById("o-search"); if (s) { s.value = String(id || ""); renderOutreach(); } return; }
    if (go.to === "campaign") { openSection("campaigns"); return void window.OmniCampaigns?.openCampaign?.(id); }
    if (go.to === "site") return void window.OmniSites?.openProject?.(id, go.next || "flow");
    if (go.to === "competitor") { openSection("competitors"); return void showCompetitor(numId(id)); }
    if (go.to === "account") return void openAccountRow(id);
    if (go.to === "queue") {
      openSection("queue");
      const q = document.getElementById("q-search"); if (q) q.value = "";
      return void setQueueFilter(["draft", "review", "ready", "posted"].includes(id) ? id : ""); /* late posts are first by date */
    }
    if (go.to === "lib") {
      openSection("library");
      document.querySelector('[data-libtab="' + CSS.escape(go.tab || "sets") + '"]')?.click();
      const s = document.getElementById("lib-search"); if (s) { s.value = String(id || ""); renderLibrary(); }
      return;
    }
    if (go.to === "setting") {
      jumpTo(id); /* opens the Settings page that holds this part */
      return void setTimeout(() => flash(document.getElementById(id)), 80);
    }
    if (go.to === "act") {
      if (id === "backup") return void exportData();
      if (id === "theme") return void document.getElementById("theme-toggle")?.click();
      if (id === "connect") { openSection("accounts"); return void openConnectPop(); }
      if (id === "stat") { openSection("analytics"); return void focusStatForm(go.platform || ""); }
      return;
    }
    if (go.to === "cmd") return void openCmd();
    if (go.to === "page") {
      openSection(go.s);
      if (go.s === "campaigns" && go.tab) window.OmniCampaigns?.selectTab?.(go.tab);
      if (go.find) setTimeout(() => flash(findIn(go.s, go.find)), 80);
    }
  }
  /* Fills the date and time in Write a post and leaves the text there alone */
  function pickSlot(go) {
    openSection("composer");
    if (editId) return void toast("You are editing a post. Finish it first, then choose a time");
    const empty = !draftHasContent(collectComposerDraft()), set = (k, v) => { const el = document.getElementById(k); if (el && v) { el.value = v; el.dispatchEvent(new Event("change", { bubbles: true })); } };
    if (empty && LIMITS[go.platform]) set("p-platform", go.platform);
    set("p-date", go.date); set("p-time", go.time); saveComposerDraft();
    toast("Date set to " + at(go.date, go.time) + ". Write the post, then add it to the queue");
    document.getElementById("p-text")?.focus({ preventScroll: true });
  }
  /* Message ids can be numbers or text, a saved chat keeps them as they were. */
  const inboxId = id => { const x = inbox.find(i => String(i.id) === String(id)); return x ? x.id : id; };

  /* ---------- Reading the user's own data ---------- */
  function platformIn(q) {
    const w = words(q);
    for (let n = 3; n > 0; n--) for (let i = 0; i + n <= w.length; i++) {
      const part = w.slice(i, i + n).join(" ");
      if (n === 1 && (part.length < 2 || part === "li" || part === "tt") && part !== "x") continue;
      const hit = resolvePlatform(part) || (part === "shorts" ? "YouTube" : null);
      if (hit) return hit;
    }
    return null;
  }
  const samePlatform = (a, b) => a === b || (/^LinkedIn/.test(a) && /^LinkedIn/.test(b)) || (/^Facebook/.test(a) && /^Facebook/.test(b));
  const at = (ds, time) => say(ds) + (time ? ", " + clockText(time) : "");
  const postRow = p => ({ t: p.platform + ": " + cut(effectiveVariant(p), 64), s: [STATUS_LABEL[p.status], p.date ? at(p.date, p.time) : "no date"].filter(Boolean).join(" · "), go: { to: "post", id: p.id }, k: "post", id: p.id });
  const byTime = (a, b) => ((a.date || "9999") + (a.time || "")).localeCompare((b.date || "9999") + (b.time || ""));
  const openPosts = () => posts.filter(p => p.status !== "posted");
  const waThreads = () => waChats();
  /* A deal keeps its own currency, and different currencies are never added up. Contacts knows both. */
  const dealSum = cs => window.OmniContacts?.sumText?.(cs.filter(c => Number(c.dealValue) > 0)) || "";
  const spent = (cur, v) => cur + " " + Number(v).toLocaleString("en", v % 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {});
  function waiting() {
    const rows = [];
    inbox.filter(x => (x.status === "new" || x.status === "read") && !x.reply).forEach(x => { const kind = x.kind === "comment" ? "comment" : "dm"; rows.push({
      t: (x.sender || x.platform) + ": " + cut(x.message, 60), s: (kind === "comment" ? "Comment" : "Message") + " · " + x.platform + (x.status === "new" ? " · unread" : " · seen, not answered"),
      n: x.status === "new" ? 0 : 1, kind, at: String(x.received_at || ""), go: { to: "chat", id: x.id, kind }, k: "person", id: x.id }); });
    waThreads().filter(t => t.unread).forEach(t => rows.push({
      t: t.name + ": " + cut(t.inbound?.[t.inbound.length - 1] || "New message", 60), s: "WhatsApp · unread", n: 0, kind: "wa", at: "", go: { to: "wa", id: t.id }, k: "person", id: t.id }));
    return rows.sort((a, b) => a.n - b.n || b.at.localeCompare(a.at));
  }
  const strip = r => ({ t: r.t, s: r.s, go: r.go, k: r.k, id: r.id, kind: r.kind });

  /* The next free posting time for the account of a post, from the times saved in Settings, Queue times. */
  function nextSlot(p, from, taken = []) {
    const zone = p.timezone || store.get("sm-tz", "Asia/Karachi"), first = todayInTz(zone), start = validDate(from) && from > first ? from : first;
    for (let d = 0; d <= 14; d++) {
      const date = addDaysISO(start, d);
      for (const time of slotsFor(date, p)) {
        if (taken.includes(date + time) || postDueMs({ date, time, timezone: zone }) <= Date.now() + 3e5) continue;
        if (!posts.some(x => x.id !== p.id && x.date === date && x.time === time && x.platform === p.platform && (x.account || "") === (p.account || ""))) return { date, time };
      }
    }
    return null;
  }
  /* The same follow-ups as in the notifications: brands, planned WhatsApp messages and contacts. */
  function dueFollows() {
    const rows = outreach.filter(o => outGroup(o) === "due").map(o => ({ t: o.brand, s: (outDueLabel(o) || "Choose what comes next") + (["todo", "replied"].includes(o.status) ? "" : " · First message on " + say(o.date)), day: outreachDueDate(o), go: { to: "outreach", id: o.id }, k: "brand", id: o.id }));
    const later = store.get("sm-wa-tools", null)?.scheduled;
    (Array.isArray(later) ? later : []).forEach(f => { const ms = Date.parse(f && f.at || ""); if (ms <= Date.now()) rows.push({ t: f.name || "WhatsApp chat", s: "WhatsApp: " + cut(f.msg, 60), day: localDate(new Date(ms)), go: { to: "wa", id: f.chat, draft: String(f.msg || "") }, k: "later", id: f.id }); });
    list("sm-contacts").forEach(c => { const f = contactFollowUp(c); if (f && f.day <= localDate()) rows.push({ t: c.name, s: cut(f.note, 60) || "Follow-up from Contacts", day: f.day, go: { to: "contact", id: c.id }, k: "contact", id: c.id }); });
    return rows.sort((a, b) => a.day.localeCompare(b.day));
  }
  const CAMP_STATUS = { draft: "Draft", pending_approval: "Waiting for approval", approved: "Ready to launch", running: "Running", paused: "Paused", finished: "Finished" };
  const lastLog = c => (Array.isArray(c.log) ? c.log : []).map(r => r && r.date).filter(validDate).sort().pop() || "";
  const campRow = c => {
    const r = window.OmniCampaigns?.resultsOf?.(c.id) || {}, cur = String(c.currency || "USD"), bits = [r.spend !== null && r.spend !== undefined && spent(cur, r.spend) + " spent", r.leads !== null && r.leads !== undefined && many(r.leads, "lead", "leads")].filter(Boolean);
    return { t: c.name || "Campaign", s: [CAMP_STATUS[c.status] || "Draft", ...bits, lastLog(c) ? "results up to " + say(lastLog(c)) : ""].filter(Boolean).join(" · "), go: { to: "camp", id: c.id }, k: "camp", id: c.id };
  };
  /* A running campaign without results for three days or more */
  const quietCampaigns = () => list("sm-campaigns").filter(c => c.status === "running" && (!lastLog(c) || daysSince(lastLog(c)) >= 3));
  /* What needs attention now. The start view and the answers read this one list, so they always agree. */
  function desk() {
    const t = karachiDate(), open = openPosts().slice().sort(byTime), wait = waiting();
    return { today: t, late: open.filter(isOverduePost), now: open.filter(p => p.date === t && !isOverduePost(p)), next: open.filter(p => p.date > t),
      people: wait.filter(r => !r.n), seen: wait.filter(r => r.n), follow: dueFollows(), quiet: quietCampaigns() };
  }

  /* ---------- Days and Roman Urdu words in a question ---------- */
  const DAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"], MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
  const UR_WORDS = { aaj: "today", aj: "today", parson: "day after tomorrow", parso: "day after tomorrow", hafta: "week", haftay: "week", hafte: "week", mahina: "month", mahine: "month", mahinay: "month", agla: "next", agle: "next", aglay: "next", agli: "next", pichla: "last", pichle: "last", pichlay: "last", pichli: "last",
    kitne: "how many", kitnay: "how many", kitni: "how many", kitna: "how much", kaun: "who", kon: "who", kis: "who", kisko: "who", kisay: "who", konsa: "which", konsi: "which", konse: "which", kaunsa: "which", kaunsi: "which", kaunse: "which", kab: "when", kahan: "where", kidhar: "where", kyun: "why", kaise: "how to", kaisay: "how to", kese: "how to",
    dikhao: "show", dikhayein: "show", dikha: "show", batao: "show", batayein: "show", bata: "show", jawab: "reply", paigham: "messages", paighaam: "messages", msg: "messages", msgs: "messages", intezar: "waiting", intezaar: "waiting", behtareen: "best", chali: "worked", chala: "worked", gahak: "customers", grahak: "customers", kharcha: "spent", kharch: "spent", paise: "money", paisay: "money",
    hareef: "competitor", khali: "free", khaali: "free", naya: "new", nayi: "new", nai: "new", tasveer: "photo", hatao: "delete", mitao: "delete", bhejo: "send", baqi: "left", waqt: "time", logon: "people", kaam: "work", karna: "do", dobara: "again" };
  function inEnglish(raw) {
    const f = " " + searchFold(raw).replace(/[’']/g, " ").replace(/\s+/g, " ").trim() + " ", past = /\b(tha|thi|thay|the|gaya|gayi|gaye|hua|hui|kiya|lagi|lagaya|posted|published|did|was|were)\b/.test(f);
    const phrases = f.replace(/\b(kis din|kon ?se din)\b/g, "which day").replace(/\bsab se (achi|acha|ache|achay|behtar|zyada)\b/g, "best").replace(/\b(reh|rah) (gayi|gaya|gaye|gayin)\b|\bder se\b/g, "late").replace(/\bkya kar(na|oon|un|u)\b/g, "what should i do").replace(/\bkis waqt\b/g, "what time");
    return phrases.replace(/[\p{L}\p{N}]+/gu, w => w === "kal" ? (past ? "yesterday" : "tomorrow") : UR_WORDS[w] || w);
  }
  const MONTH = "(" + MONTHS.flatMap(m => [m, m.slice(0, 3)]).join("|") + "|sept)", DATE = new RegExp("\\b(\\d{1,2})(?:st|nd|rd|th)? (?:of )?" + MONTH + "\\b|\\b" + MONTH + " (\\d{1,2})(?:st|nd|rd|th)?\\b");
  /* The days a question is about: { from, to, l }, or null */
  function daysIn(e) {
    const t = karachiDate(), one = (d, l) => ({ from: d, to: d, l: l || "on " + say(d) });
    if (/\bday after tomorrow\b/.test(e)) return one(addDaysISO(t, 2));
    if (/\btomorrow\b/.test(e)) return one(addDaysISO(t, 1), "for tomorrow");
    if (/\byesterday\b/.test(e)) return one(addDaysISO(t, -1), "from yesterday");
    let m = /\b(next|coming|last|past) (\d{1,2}) days?\b/.exec(e);
    if (m) { const n = Math.max(1, +m[2]), back = /last|past/.test(m[1]); return back ? { from: addDaysISO(t, 1 - n), to: t, l: "in the last " + n + " days" } : { from: t, to: addDaysISO(t, n - 1), l: "for the next " + n + " days" }; }
    m = DATE.exec(e);
    if (m) {
      const mo = MONTHS.findIndex(x => x.startsWith((m[2] || m[3]).slice(0, 3))), make = y => y + "-" + String(mo + 1).padStart(2, "0") + "-" + String(m[1] || m[4]).padStart(2, "0"); let ds = make(+t.slice(0, 4));
      if (validDate(ds) && daysSince(ds) > 180) ds = make(+t.slice(0, 4) + 1); else if (validDate(ds) && daysSince(ds) < -240) ds = make(+t.slice(0, 4) - 1);
      if (validDate(ds)) return one(ds);
    }
    const wd = DAYS.findIndex(d => new RegExp("\\b" + d + "\\b").test(e));
    if (wd >= 0) { const now = new Date(t + "T12:00:00Z").getUTCDay(), back = /\blast\b/.test(e); return one(addDaysISO(t, back ? -((now - wd + 7) % 7 || 7) : (wd - now + 7) % 7)); }
    if (/\b(last|past) week\b/.test(e)) return { from: addDaysISO(t, -6), to: t, l: "in the last 7 days" };
    if (/\bnext week\b/.test(e)) { const now = new Date(t + "T12:00:00Z").getUTCDay(), from = addDaysISO(t, (weekStartDay() - now + 7) % 7 || 7); return { from, to: addDaysISO(from, 6), l: "from " + say(from) + " to " + say(addDaysISO(from, 6)) }; }
    if (/\bweek\b/.test(e)) return { from: t, to: addDaysISO(t, 6), l: "for the next 7 days" };
    m = /\b(this|next|last) month\b/.exec(e);
    if (m || /\bmonth\b/.test(e)) { const y = +t.slice(0, 4), k = +t.slice(5, 7) - 1 + (!m || m[1] === "this" ? 0 : m[1] === "next" ? 1 : -1), a = new Date(Date.UTC(y, k, 1)), b = new Date(Date.UTC(y, k + 1, 0)); return { from: a.toISOString().slice(0, 10), to: b.toISOString().slice(0, 10), l: "in " + cap(MONTHS[a.getUTCMonth()]) }; }
    return null;
  }

  function followers(q) {
    const want = platformIn(q), sample = anUseSample();
    if (sample) return { text: "I cannot see follower numbers yet, because no record is saved. Add today's number for one account in Analytics and I will track the change from then on.",
      links: [{ l: "Add a follower record", go: { to: "act", id: "stat", platform: want || "" } }] };
    const all = anGroups().filter(g => !want || samePlatform(g.platform, want));
    const groups = all.map(g => { const rows = g.rows.filter(r => Number(r.followers) > 0); return rows.length && { g, rows, last: rows[rows.length - 1] }; }).filter(Boolean).sort((a, b) => b.last.followers - a.last.followers);
    if (!groups.length) return { text: want ? "No follower record is saved for " + want + " yet. Add one and I can answer this." : "No follower record is saved yet.",
      links: [{ l: "Add a follower record", go: { to: "act", id: "stat", platform: want || "" } }] };
    /* The same sum and the same 30 days as the Followers number in Analytics */
    const t = karachiDate(), before = addDaysISO(t, -30), sum = anChange(all, "followers", t, before), sign = n => (n > 0 ? "+" : n < 0 ? "-" : "") + fmtNum(Math.abs(n));
    const one = x => anChange([x.g], "followers", t, before), who = x => x.g.platform + (x.g.account ? " " + x.g.account : "");
    const rows = groups.slice(0, 10).map(x => { const c = one(x);
      return { t: who(x) + ": " + fmtNum(x.last.followers), s: (c.diff === null ? "First record" : c.diff === 0 ? "No change in 30 days" : sign(c.diff) + " in 30 days") + " · saved " + say(x.last.date), go: page("analytics"), k: "acc", p: x.g.platform, n: fmtNum(x.last.followers), l: who(x) }; });
    const oldest = groups.map(x => x.last.date).sort()[0], late = daysSince(oldest) > 7;
    const pts = anSeries(all, "followers", addDaysISO(t, -89), t).map(p => p.v).slice(-24);
    return { text: (groups.length === 1 ? who(groups[0]) + " has " : "You have ") + many(sum.cur, "follower", "followers") + (groups.length === 1 ? "." : " across " + groups.length + " accounts.")
      + (sum.diff === null ? "" : " That is " + (sum.diff === 0 ? "the same as" : fmtNum(Math.abs(sum.diff)) + (sum.diff > 0 ? " more" : " fewer") + " than") + " 30 days ago.")
      + (late ? " The oldest number is from " + say(oldest) + ", so add a new record for today's count." : ""),
      num: { n: fmtNum(sum.cur), l: "followers" + (groups.length > 1 ? " across " + groups.length + " accounts" : "") + (want ? " on " + want : ""), note: late ? "The oldest number is from " + say(oldest) + ", so add a new record for today's count" : "", d: sum.diff === null ? "" : (sum.diff === 0 ? "No change" : sign(sum.diff) + (sum.pct ? " (" + sum.pct + "%)" : "")) + " in 30 days", up: sum.diff > 0 ? 1 : sum.diff < 0 ? -1 : 0, pts },
      rows: groups.length > 1 ? rows : [], links: [{ l: "Add today's number", go: { to: "act", id: "stat", platform: want || groups[0].g.platform } }, { l: "Open Analytics", go: page("analytics") }],
      asks: ["Which posts did best?", "What is due today?"] };
  }

  function today() {
    const d = desk(), parts = [d.now.length ? plural(d.now.length, "post", "posts") + " to publish today" : "no post dated today", d.late.length && plural(d.late.length, "late post", "late posts"),
      d.follow.length && plural(d.follow.length, "follow-up", "follow-ups"), d.people.length && plural(d.people.length, "unread message or comment", "unread messages and comments")].filter(Boolean);
    const rows = [...d.late.slice(0, 3), ...d.now.slice(0, 3)].map(postRow).concat(d.follow.slice(0, 2).map(r => ({ ...strip(r), t: "Follow up " + r.t })));
    if (!d.now.length && !d.late.length && !d.follow.length && !d.people.length) {
      const next = d.next[0];
      return { text: "Nothing is due today." + (next ? " Your next post is on " + say(next.date) + (next.time ? " at " + clockText(next.time) : "") + "." : " No post has a date yet."),
        rows: next ? [postRow(next)] : [], links: [{ l: next ? "Open the calendar" : "Write a post", go: page(next ? "calendar" : "composer") }] };
    }
    return { text: "For today: " + parts.join(", ") + ".", rows,
      links: [(d.late.length || d.now.length) && { l: "Open the queue", go: { to: "queue", id: d.late.length ? "overdue" : "all" } }, d.people.length && { l: "Open messages", go: page("inbox") }].filter(Boolean),
      asks: ["Plan my day", "Who is waiting for a reply?"] };
  }

  function planDay() {
    const d = desk(), steps = [], drafts = posts.filter(p => p.status === "draft"), wait = [...d.people, ...d.seen];
    const add = (t2, s, from, go) => steps.push({ ...(from ? strip(from) : {}), t: (steps.length + 1) + ". " + t2, s, go: go || from.go });
    if (wait.length) add("Answer " + plural(wait.length, "person", "people"), "First: " + wait[0].t, wait[0]);
    if (d.late.length) add("Clear " + plural(d.late.length, "late post", "late posts"), "Publish or give a new date. First: " + d.late[0].platform + ", " + say(d.late[0].date), postRow(d.late[0]), { to: "queue", id: "overdue" });
    d.now.slice(0, 3).forEach(p => add("Publish on " + p.platform + (p.time ? " at " + clockText(p.time) : ""), cut(effectiveVariant(p), 70), postRow(p)));
    if (d.follow.length) add("Follow up " + d.follow.slice(0, 2).map(o => o.t).join(" and ") + (d.follow.length > 2 ? " and " + (d.follow.length - 2) + " more" : ""), d.follow[0].s, d.follow[0]);
    if (d.quiet.length) add("Add results for " + (d.quiet[0].name || "a campaign"), lastLog(d.quiet[0]) ? "Last results are from " + say(lastLog(d.quiet[0])) : "No results are saved yet", campRow(d.quiet[0]));
    if (steps.length < 6 && drafts.length) add("Finish a draft", drafts[0].platform + ": " + cut(drafts[0].text, 60), postRow(drafts[0]));
    if (!steps.length) steps.push({ t: "1. Write one post for this week", s: "Nothing else is waiting", go: page("composer") });
    const week = d.next.filter(p => p.date <= addDaysISO(d.today, 7)).length;
    return { text: (steps.length > 1 ? "Here is an order that clears people first, then posts." : "Nothing is waiting for you today.") + (week ? " " + plural(week, "post is", "posts are") + " planned for the next 7 days." : " Nothing is planned for the next 7 days yet, so leave time to write."),
      steps: true, rows: steps.slice(0, 7), links: [{ l: "Open Today", go: page("dashboard") }] };
  }

  function bestPosts(q) {
    const want = platformIn(q || ""), done = posts.filter(p => p.status === "posted" && (!want || samePlatform(p.platform, want))), num = v => Math.max(0, Number(v) || 0);
    const by = /\bsaves?\b/.test(q || "") ? "result_saves" : /\bclicks?\b/.test(q || "") ? "result_clicks" : "result_reach", name = { result_reach: "reach", result_saves: "saves", result_clicks: "clicks" }[by];
    const rated = done.filter(p => num(p[by]) > 0).sort((a, b) => num(b[by]) - num(a[by]));
    if (!rated.length) return { text: done.length ? plural(done.length, "post is", "posts are") + " marked as posted" + (want ? " on " + want : "") + ", but none has " + name + " saved. Add reach, saves or clicks to a posted post and I can rank them."
        : "No post is marked as posted" + (want ? " on " + want : "") + " yet, so there is nothing to compare.",
      rows: done.slice(-3).map(postRow), links: [{ l: "Open posted posts", go: { to: "queue", id: "posted" } }] };
    const top = rated[0], hook = String(effectiveVariant(top)).split("\n")[0], max = num(top[by]);
    return { text: "Your best post" + (want ? " on " + want : " is on " + top.platform) + (want ? " has " : ", with ") + (by === "result_reach" ? "a reach of " + fmtNum(max) : fmtNum(max) + " " + name) + ". It opens with: " + cut(hook, 90),
      rows: rated.slice(0, 5).map(p => ({ ...postRow(p), s: [num(p.result_reach) && "reach " + fmtNum(p.result_reach), num(p.result_saves) && many(num(p.result_saves), "save", "saves"), num(p.result_clicks) && many(num(p.result_clicks), "click", "clicks")].filter(Boolean).join(" · "), n: fmtNum(num(p[by])), nl: name, w: Math.round(num(p[by]) / max * 100) })),
      links: [{ l: "Open Analytics", go: page("analytics") }], asks: ["When should I post?", "Give me new ideas"] };
  }

  function whenToPost(q) {
    const want = platformIn(q), done = posts.filter(p => p.status === "posted" && p.time && Number(p.result_reach) > 0 && (!want || samePlatform(p.platform, want)));
    const top = done.sort((a, b) => b.result_reach - a.result_reach)[0];
    const defs = PLATFORM_DEFS.filter(d => want ? samePlatform(d.name, want) : ["Instagram", "TikTok", "LinkedIn Profile", "YouTube", "Facebook Page"].includes(d.name));
    return { text: (want ? "For " + want + ", the usual busy time is " + (defs[0]?.bestLabel || "the evening") + "." : "These are the usual busy times for each platform.")
      + (top ? " Your own best result" + (want ? "" : " so far") + " went out at " + clockText(top.time) + " on " + top.platform + "." : " They are general times, not from your own results yet.") + " In Write a post, choose On a date and press Use suggested time to fill it.",
      rows: want ? (top ? [postRow(top)] : []) : defs.map(d => ({ t: d.name, s: d.bestLabel, go: null, k: "acc", p: d.name, l: d.name })), links: [{ l: "Set daily posting times", go: { to: "setting", id: "queue-times-anchor" } }], asks: ["Which time is free next?"] };
  }
  /* The next free times of one platform, by the saved queue times */
  function freeSlots(q) {
    const want = platformIn(q), when = daysIn(q), plat = want || window.OmniSettings?.postDefaults?.()?.platform || openPosts()[0]?.platform || "Instagram", probe = { id: -1, platform: LIMITS[plat] ? plat : "Instagram", account: defaultAccountFor(plat) || "", timezone: store.get("sm-tz", "Asia/Karachi") };
    const out = [], taken = [];
    for (let i = 0; i < 90 && out.length < 3; i++) {
      const s = nextSlot(probe, when && when.from, taken); if (!s || (when && s.date > when.to)) break; taken.push(s.date + s.time);
      if (!posts.some(x => x.platform === probe.platform && x.date === s.date && x.time === s.time)) out.push(s);
    }
    if (!out.length) return { text: "No free time was found for " + probe.platform + (when ? " " + when.l : " in the next 14 days") + ". Add more times in Settings, Queue times.", links: [{ l: "Set daily posting times", go: { to: "setting", id: "queue-times-anchor" } }] };
    return { text: "The next free time for " + probe.platform + " is " + at(out[0].date, out[0].time) + ". It comes from your queue times, without the times that already have " + (/^[AEIO]/.test(probe.platform) ? "an " : "a ") + probe.platform + " post.",
      rows: out.map(s => ({ t: at(s.date, s.time), s: "Free for " + probe.platform, go: { to: "slot", date: s.date, time: s.time, platform: probe.platform }, k: "slot", p: probe.platform })), links: [{ l: "Open the calendar", go: page("calendar") }, { l: "Set daily posting times", go: { to: "setting", id: "queue-times-anchor" } }] };
  }

  function postsAnswer(q) {
    const w = words(q), t = karachiDate(), has = (...a) => a.some(x => w.includes(x)), want = platformIn(q), when = daysIn(q);
    let set = posts, label = "", filter = "all", past = false;
    const state = has("overdue", "late", "missed") ? "overdue" : has("draft", "drafts") ? "draft" : has("review", "approval", "approve") ? "review" : has("ready") ? "ready" : has("posted", "published", "done") ? "posted" : "";
    if (state === "overdue") { set = openPosts().filter(isOverduePost); label = "late"; }
    else if (state) { set = posts.filter(p => p.status === state); label = { draft: "in drafts", review: "in review", ready: "ready to publish", posted: "marked as posted" }[state]; }
    if (state) filter = state;
    if (when) { past = when.to <= t && when.from < t; set = set.filter(p => p.date >= when.from && p.date <= when.to); if (!state && past) set = set.filter(p => p.status === "posted"); else if (!state) set = set.filter(p => p.status !== "posted"); label = (!state && past ? "marked as posted" : label) + (label || (!state && past) ? " " : "") + when.l; }
    else if (!state && has("scheduled", "upcoming", "next", "planned")) { set = openPosts().filter(p => p.date >= t); label = "with a coming date"; }
    if (has("date", "undated") && has("no", "without")) { set = openPosts().filter(p => !p.date); label = "without a date"; }
    if (want) set = set.filter(p => samePlatform(p.platform, want));
    const late = state === "overdue", what = [late ? "late post" : "post", late ? "late posts" : "posts"], where = (want ? " on " + want : "") + (late ? label.replace(/^late/, "") : label ? " " + label : "");
    if (!set.length) return { text: "There are no " + what[1] + where + ".", links: [{ l: "Write a post", go: page("composer") }, { l: "Open the queue", go: { to: "queue", id: "all" } }] };
    const count = s => posts.filter(p => p.status === s && (!want || samePlatform(p.platform, want))).length, sorted = set.slice().sort(byTime);
    if (filter === "posted" || past) sorted.reverse();
    else if (!label) sorted.sort((a, b) => (a.status === "posted") - (b.status === "posted") || (a.status === "posted" ? byTime(b, a) : 0));
    return { text: plural(set.length, ...what) + where + "." + (label ? "" : " " + ["ready", "review", "draft", "posted"].filter(count).map(s => count(s) + " " + STATUS_LABEL[s].toLowerCase()).join(", ") + ".") + (set.length > 6 ? " The first 6 are below." : ""),
      rows: sorted.slice(0, 6).map(postRow), links: [{ l: "Open the queue", go: { to: "queue", id: filter } }, { l: "Open the calendar", go: page("calendar") }] };
  }
  /* "Move the late post to tomorrow": the posts are shown with a button that names the new time. Nothing moves before it is pressed. */
  function moveAnswer(q, about) {
    const when = daysIn(q), want = platformIn(q), late = /\b(late|overdue|missed)\b/.test(q), pool = about ? [about] : openPosts().filter(p => !want || samePlatform(p.platform, want)).filter(p => !late || isOverduePost(p)).sort(byTime);
    const clock = /\b([01]?\d|2[0-3])[:.]([0-5]\d)\b/.exec(q), h12 = /\b(1[0-2]|[1-9]) ?(am|pm)\b/.exec(q);
    const time = clock ? clock[1].padStart(2, "0") + ":" + clock[2] : h12 ? String((+h12[1] % 12) + (h12[2] === "pm" ? 12 : 0)).padStart(2, "0") + ":00" : "";
    const set = (about ? pool : pool.filter(isOverduePost).length && (late || !want) ? pool.filter(isOverduePost) : pool).filter(p => p.status !== "posted").slice(0, 4);
    if (!set.length) return { text: about ? "This post is already posted, so it has no date to change." : "There is no " + (late ? "late " : "") + "post" + (want ? " on " + want : "") + " to move.", links: [{ l: "Open the calendar", go: page("calendar") }] };
    const day = when && when.from >= karachiDate() ? when.from : "", to = p => day && time ? { date: day, time } : day ? nextSlot(p, day) || { date: day, time: p.time || "19:00" } : time ? { date: karachiDate(), time } : null;
    return { text: set.length === 1 ? "Nothing has moved yet. Press the button to give this post the new time." : "Nothing has moved yet. Pick a post and press its button.",
      rows: set.map(p => { const s = to(p); return { ...postRow(p), act: "move", ...(s && postDueMs({ ...s, timezone: p.timezone }) > Date.now() ? { date: s.date, time: s.time } : {}) }; }), links: [{ l: "Open the calendar", go: page("calendar") }] };
  }

  function replies(q) {
    const w = words(q), all = waiting();
    const only = w.some(x => /^comments?$/.test(x)) ? "comment" : w.includes("whatsapp") || w.includes("wa") ? "wa" : w.some(x => /^(dms?|messages?)$/.test(x)) && !w.some(x => /^(who|people|waiting|wait)$/.test(x)) ? "dm" : "";
    const rows = only ? all.filter(r => r.kind === only) : all, name = { comment: "comments", wa: "WhatsApp chats", dm: "messages" }[only];
    const goTo = only === "comment" ? page("comments") : only === "wa" ? page("whatsapp") : page("inbox");
    if (!rows.length) return { text: only ? "No " + name + " are waiting for a reply." : "Nobody is waiting for a reply. Messages, Comments and WhatsApp are clear.", links: [{ l: "Open " + (only === "comment" ? "Comments" : only === "wa" ? "WhatsApp" : "Messages"), go: goTo }] };
    const n = k => rows.filter(r => r.kind === k).length, fresh = rows.filter(r => !r.n).length;
    return { text: plural(rows.length, "person is", "people are") + " waiting for a reply: " + [n("dm") && plural(n("dm"), "message", "messages"), n("comment") && plural(n("comment"), "comment", "comments"), n("wa") && plural(n("wa"), "WhatsApp chat", "WhatsApp chats")].filter(Boolean).join(", ") + ". " + (fresh ? fmtNum(fresh) + " unread, shown first." : "All were seen but not answered."),
      rows: rows.slice(0, 6).map(strip), links: [n("dm") && { l: "Open Messages", go: page("inbox") }, n("comment") && { l: "Open Comments", go: page("comments") }, n("wa") && { l: "Open WhatsApp", go: page("whatsapp") }].filter(Boolean).slice(0, 2) };
  }
  /* "Write a reply to Ali": the person's last message with a suggested answer under it */
  function replyTo(raw) {
    const f = " " + words(raw).join(" ") + " ", all = waiting(), hit = r => { const n = words(r.t.split(":")[0]); return n.length && (f.includes(" " + n.join(" ") + " ") || (n[0].length > 2 && f.includes(" " + n[0] + " "))); };
    const found = all.find(hit), told = words(raw).some(w => /^(first|next|someone|anyone|pehla|pehle)$/.test(w)), r = found || (told ? all[0] : null);
    if (!r) return null;
    return { text: "This is what " + r.t.split(":")[0] + " wrote, and a reply you can change. Nothing is sent from here.", rows: [strip(r)], reply: { kind: r.kind, id: r.id } };
  }

  function followUps() {
    const due = dueFollows();
    if (!due.length) return { text: outreach.length ? "No follow-up is due right now. A new message gets a follow-up on day " + followDays()[0] + " and again on day " + (followDays()[0] + followDays()[1]) + "." : "No follow-up is due. Add a brand in Brand outreach after you write to it, or a follow-up date on a contact, and I will tell you when it is time.",
      links: [{ l: "Open Brand outreach", go: page("outreach") }] };
    return { text: plural(due.length, "follow-up is", "follow-ups are") + " due." + (due.length > 1 ? " Oldest first:" : ""), rows: due.slice(0, 6).map(strip), links: [{ l: "Open Brand outreach", go: page("outreach") }] };
  }
  function brands() {
    if (!outreach.length) return followUps();
    const said = new Map(), due = outreach.filter(o => outGroup(o) === "due").length; outreach.filter(o => !o.archived).forEach(o => said.set(outWord(o), (said.get(outWord(o)) || 0) + 1));
    return { text: plural(outreach.length, "brand", "brands") + " in Brand outreach: " + [...said].map(([w, k]) => k + " " + w.toLowerCase()).join(", ") + ". " + (due ? plural(due, "follow-up is", "follow-ups are") + " due." : "No follow-up is due."),
      rows: [...outreach.filter(isDue), ...outreach.filter(o => o.status === "replied" && !isDue(o))].slice(0, 5).map(o => ({ t: o.brand, s: isDue(o) ? outDueLabel(o) : outWord(o) + (o.next_action ? " · next: " + cut(o.next_action, 60) : ""), go: { to: "outreach", id: o.id }, k: "brand", id: o.id })), links: [{ l: "Open Brand outreach", go: page("outreach") }] };
  }

  const STAGE = nameStages([["lead", "Lead"], ["qualified", "Qualified"], ["proposal", "Proposal"], ["customer", "Customer"], ["lost", "Lost"], ["opted_out", "Opted out"]]);
  const contactRow = c => ({ t: c.name || c.handle || c.phone || "Contact", s: [STAGE.find(s => s[0] === c.stage)?.[1] || "Lead", dealSum([c]), c.channel].filter(Boolean).join(" · "), go: { to: "contact", id: c.id }, k: "contact", id: c.id });
  function contactsAnswer(q) {
    const all = list("sm-contacts");
    if (!all.length) return { text: "No contacts are saved yet. Add one by hand, or save one from a message.", links: [{ l: "Open Contacts", go: page("contacts") }] };
    const w = words(q), pick = STAGE.find(([, l]) => w.some(x => x === l.toLowerCase() || x === l.toLowerCase() + "s"));
    const n = s => all.filter(c => c.stage === s), rich = (a, b) => (Number(b.dealValue) || 0) - (Number(a.dealValue) || 0);
    if (pick) { const cs = n(pick[0]).sort(rich); return { text: plural(cs.length, "contact is", "contacts are") + " in " + pick[1] + (dealSum(cs) ? ", worth " + dealSum(cs) + (/^(lead|qualified|proposal)$/.test(pick[0]) ? " in open deals" : "") : "") + ".",
      rows: cs.slice(0, 6).map(contactRow), links: [{ l: "Open " + pick[1], go: { to: "stage", id: pick[0] } }] }; }
    const live = all.filter(c => ["lead", "qualified", "proposal"].includes(c.stage)).sort(rich);
    return { text: plural(all.length, "contact", "contacts") + " saved: " + STAGE.filter(([s]) => n(s).length).map(([s, l]) => n(s).length + " " + l.toLowerCase() + (n(s).length > 1 && /^(lead|customer|proposal)$/.test(s) ? "s" : "")).join(", ") + "." + (dealSum(live) ? " Open deals add up to " + dealSum(live) + ". The largest ones:" : ""),
      rows: live.slice(0, 5).map(contactRow), links: [{ l: "Open Contacts", go: page("contacts") }], asks: ["Which follow-ups are due?"] };
  }

  function accountsAnswer() {
    const live = !!(backend && backend.token), is = want => PLATFORMS.filter(p => connState({ platform: basePlatform(p.name), handle: p.user }) === want), marked = is("marked"), on = live ? is("connected") : marked;
    const real = PLATFORMS.filter(p => !isPlaceholderHandle(p.user));
    return { text: plural(real.length, "account has", "accounts have") + " a handle saved, and " + (live ? plural(on.length, "is", "are") + " connected through your login." + (marked.length ? " " + plural(marked.length, "more is", "more are") + " only marked as used." : "") : on.length ? plural(on.length, "is", "are") + " marked as used. Marked is a note for you: nothing is connected until you log in to the server." : "none is connected. Without a server login you can still save handles, plan posts and publish them by hand."),
      rows: (on.length ? on : real).slice(0, 6).map(p => ({ t: basePlatform(p.name), s: p.user, go: { to: "account", id: p.name + "|" + p.user }, k: "acc", p: basePlatform(p.name), l: basePlatform(p.name) })), links: [{ l: "Connect an account", go: { to: "act", id: "connect" } }, { l: "Open Accounts", go: page("accounts") }] };
  }
  function competitorsAnswer() {
    if (!competitors.length) return { text: "No competitor is saved yet. Add a name and a handle, then log their followers now and then to see how you compare.", links: [{ l: "Add a competitor", go: page("competitors", "Competitor name") }] };
    const last = c => (Array.isArray(c.log) ? c.log : []).filter(l => l && Number(l.followers) > 0).sort((a, b) => String(a.date).localeCompare(String(b.date))).pop();
    const all = competitors.map(c => ({ c, l: last(c) })).sort((a, b) => (Number(b.l?.followers) || 0) - (Number(a.l?.followers) || 0));
    return { text: plural(competitors.length, "competitor", "competitors") + " saved" + (all[0].l ? ". The largest is " + all[0].c.name + " with " + many(all[0].l.followers, "follower", "followers") + "." : ". None has numbers yet."), rows: all.slice(0, 6).map(({ c, l }) => ({ t: c.name, s: [c.handle, c.platform, l ? "saved " + say(l.date) : "no numbers yet"].filter(Boolean).join(" · "), go: { to: "competitor", id: c.id }, k: "acc", p: c.platform, l: c.name, n: l ? fmtNum(l.followers) : "" })), links: [{ l: "Open Competitors", go: page("competitors") }] };
  }
  function sitesAnswer() {
    const all = window.OmniSites?.listProjects?.() || [];
    return { text: all.length ? plural(all.length, "site or funnel", "sites and funnels") + " saved." : "No site or funnel is saved yet. Start with a template and change the words.",
      rows: all.slice(0, 6).map(p => ({ t: p.name, s: p.kind === "funnel" ? "Funnel" : "Website", go: { to: "site", id: p.id } })), links: [{ l: "Open Sites & Funnels", go: page("sites") }] };
  }
  const campaignStatus = s => CAMP_STATUS[s] || "";
  function campaignsAnswer(q) {
    const all = list("sm-campaigns"), quiet = quietCampaigns();
    if (!all.length) return { text: "No campaign is saved yet. Plan one with a goal, a budget and dates.", links: [{ l: "Open Ads & Campaigns", go: page("campaigns") }] };
    const run = all.filter(c => c.status === "running"), money = /\b(spen[dt]|budget|cost|money|leads?|results?)\b/.test(q || ""), order = [...run, ...all.filter(c => c.status !== "running")], sum = {};
    let leads = 0, any = false;
    all.forEach(c => { const r = window.OmniCampaigns?.resultsOf?.(c.id); if (!r) return; if (r.spend !== null) { const cur = String(c.currency || "USD"); sum[cur] = (sum[cur] || 0) + r.spend; any = true; } if (r.leads !== null) { leads += r.leads; any = true; } });
    const total = Object.entries(sum).map(([c, v]) => spent(c, v)).join(" and ");
    return { text: (money ? any ? (total ? total + " spent" : "No spend saved") + " and " + many(leads, "lead", "leads") + " over all campaigns, from the results you saved." : "No spend or leads are saved yet." : plural(all.length, "campaign", "campaigns") + " saved, " + (run.length ? run.length : "none") + " running.")
      + (quiet.length ? " " + (quiet[0].name || "One campaign") + (lastLog(quiet[0]) ? " has no new results since " + say(lastLog(quiet[0])) + "." : " is running but has no results yet.") : ""),
      rows: order.slice(0, 6).map(campRow), links: [{ l: "Open Ads & Campaigns", go: page("campaigns") }] };
  }
  function results() {
    if (anUseSample()) return { text: "No numbers are saved yet, so I cannot say how things are going. Add followers, reach and engagement for one account, once a week is enough.", links: [{ l: "Add a record", go: { to: "act", id: "stat" } }] };
    const g = anGroups(), t = karachiDate(), before = addDaysISO(t, -30), sum = anChange(g, "reach", t, before), sign = n => (n > 0 ? "+" : n < 0 ? "-" : "") + fmtNum(Math.abs(n));
    if (sum.cur === null) return { text: "Followers are saved, but no reach yet. Add reach and engagement to a record in Analytics.", links: [{ l: "Add a record", go: { to: "act", id: "stat" } }] };
    const rows = g.map(x => { const c = anChange([x], "reach", t, before), last = anAsOf(x, t, "reach"); return last && { v: +last.reach, t: x.platform + (x.account ? " " + x.account : "") + ": reach " + fmtNum(last.reach), s: (c.diff === null ? "First record" : (c.diff ? sign(c.diff) + (c.pct ? " (" + c.pct + "%)" : "") : "No change") + " in 30 days") + " · engagement " + fmtNum(last.engagement || 0), go: page("analytics"), k: "acc", p: x.platform, n: fmtNum(last.reach), l: x.platform + (x.account ? " " + x.account : "") }; }).filter(Boolean).sort((a, b) => b.v - a.v).map(({ v, ...r }) => r);
    return { text: "Weekly reach is " + fmtNum(sum.cur) + " over all accounts" + (sum.diff ? ", " + (sum.diff > 0 ? "up " : "down ") + (sum.pct ? sum.pct + "%" : fmtNum(Math.abs(sum.diff))) + " in 30 days." : "."),
      num: { n: fmtNum(sum.cur), l: "weekly reach over all accounts", d: sum.diff === null ? "" : (sum.diff ? sign(sum.diff) + (sum.pct ? " (" + sum.pct + "%)" : "") : "No change") + " in 30 days", up: sum.diff > 0 ? 1 : sum.diff < 0 ? -1 : 0, pts: anSeries(g, "reach", addDaysISO(t, -89), t).map(p => p.v).slice(-24) },
      rows: rows.slice(0, 6), links: [{ l: "Open Analytics", go: page("analytics") }], asks: ["Which posts did best?", "How many followers do I have?"] };
  }
  function teamAnswer() {
    if (!members.length) return { text: "No team member is saved yet. Add one in My team and you can give them posts.", links: [{ l: "Open My team", go: page("team") }] };
    const of = m => openPosts().filter(p => p.assignee === m.id), free = openPosts().filter(p => !p.assignee || !members.some(m => m.id === p.assignee)).length;
    return { text: plural(members.length, "team member", "team members") + ". " + (free ? plural(free, "open post has", "open posts have") + " nobody assigned." : "Every open post has a person."),
      rows: members.slice(0, 8).map(m => { const ps = of(m), late = ps.filter(isOverduePost).length; return { t: m.name, s: [cap(m.role || ""), ps.length ? plural(ps.length, "open post", "open posts") : "nothing assigned", late ? late + " late" : ""].filter(Boolean).join(" · "), go: page("team"), k: "member", id: m.id }; }), links: [{ l: "Open My team", go: page("team") }] };
  }
  function savedAnswer(q) {
    const kind = /\bhashtags?\b/.test(q) ? "hashtag" : /\bprompts?\b/.test(q) ? "prompt" : /\btemplates?|captions?\b/.test(q) ? "template" : "", set = customItems.filter(x => !kind || x.kind === kind), name = { hashtag: ["hashtag set", "hashtag sets"], prompt: ["prompt", "prompts"], template: ["template", "templates"] }[kind] || ["saved item", "saved items"];
    if (!set.length) return { text: "No " + name[1] + " of your own are saved yet. Library has examples you can copy.", links: [{ l: "Open Library", go: { to: "lib", tab: "sets" } }] };
    return { text: plural(set.length, ...name) + " of your own in Library.", rows: set.slice(-6).reverse().map(x => ({ t: x.name, s: cut(x.content, 90), go: { to: "lib", tab: "sets", id: x.name }, copy: String(x.content || "").slice(0, 4000) })), links: [{ l: "Open Library", go: { to: "lib", tab: "sets" } }] };
  }
  function backupAnswer() {
    let last = ""; try { last = localStorage.getItem("sm-last-backup") || ""; } catch (e) { /* storage can be closed */ }
    return { text: validDate(last) ? "The last backup from this browser was on " + say(last) + ", " + (daysSince(last) ? plural(daysSince(last), "day", "days") + " ago." : "today.") : "No backup was made from this browser yet. Your work is saved only here until you export it or log in.",
      links: [{ l: "Export now", go: { to: "act", id: "backup" } }, { l: "Open Data backup", go: { to: "setting", id: "backup-anchor" } }] };
  }
  const IDEAS = ["Show the messy start and the finished result of one job.", "Answer the question customers ask you most, in under a minute.", "Three things you check before you deliver.", "One mistake you made early, and what you do now.", "A normal day at work, in five short shots.", "Take your best post and tell it again from another side.", "What a client told you after the job was done.", "Compare two options and say which one you would pick."];
  function ideasAnswer(q) {
    const want = platformIn(q), top = posts.filter(p => p.status === "posted" && Number(p.result_reach) > 0).sort((a, b) => b.result_reach - a.result_reach)[0], start = daysSince("2024-01-01") % IDEAS.length, pick = [0, 1, 2, 3].map(i => IDEAS[(start + i * 2 + (i > 1 ? 1 : 0)) % IDEAS.length]);
    return { text: "Four ideas from a built-in list." + (top ? " Your best post so far opens with: " + cut(String(effectiveVariant(top)).split("\n")[0], 80) : "") + " Press one to start a draft.",
      rows: pick.map(t => ({ t, s: "", go: { to: "idea", text: t, platform: want || "" } })), asks: ["Write a caption for a client result", "Which posts did best?"] };
  }

  const NAME_TALK = /^(who|whos|is|are|was|tell|me|my|about|what|whats|did|does|do|say|says|said|message|messages|messaged|reply|replies|replied|answer|write|a|an|to|status|of|the|show|find|open|with|deal|contact|chat|from|for|happened|how|last|latest|and|any|news|s|on|up|follow|kya|kia|hua|hai|ka|ki|ke|ko|kon|kaun|ne|kaha|bola|batao|bataein|likho|likh|do|jawab|baare|bare|mein|main|se|please|pls)$/;
  /* Names of people, brands and sites the question mentions. */
  function lookUp(q) {
    const w = words(q), f = " " + w.join(" ") + " ", rest = w.filter(x => !NAME_TALK.test(x));
    /* A first name alone counts only when the question is about nothing else: "weather in Lahore" is not about Lahore Bridal House. */
    const hit = n => { const k = words(n).join(" "), first = k.split(" ")[0]; return k.length > 2 && (f.includes(" " + k + " ") || (k !== first && first.length > 3 && rest.length > 0 && rest.every(x => k.split(" ").includes(x)) && rest.includes(first))); };
    const rows = [];
    list("sm-contacts").filter(c => hit(c.name)).forEach(c => rows.push({ ...contactRow(c), s: "Contact · " + contactRow(c).s }));
    inbox.filter(x => hit(x.sender)).slice(-4).forEach(x => { const kind = x.kind === "comment" ? "comment" : "dm"; rows.push({ t: x.sender + ": " + cut(x.message, 60), s: (kind === "comment" ? "Comment" : "Message") + " · " + x.platform + " · " + (INBOX_LABEL[x.status] || ""), go: { to: "chat", id: x.id, kind }, k: "person", id: x.id, kind }); });
    waThreads().filter(t => hit(t.name)).forEach(t => rows.push({ t: t.name + ": " + cut(t.inbound?.[t.inbound.length - 1] || "", 60), s: "WhatsApp" + (t.unread ? " · unread" : ""), go: { to: "wa", id: t.id }, k: "person", id: t.id, kind: "wa" }));
    outreach.filter(o => hit(o.brand)).forEach(o => rows.push({ t: o.brand, s: "Brand · " + (outDueLabel(o) || outWord(o)), go: { to: "outreach", id: o.id }, k: "brand", id: o.id }));
    list("sm-campaigns").filter(c => hit(c.name)).forEach(c => rows.push(campRow(c)));
    members.filter(m => hit(m.name)).forEach(m => { const n = openPosts().filter(p => p.assignee === m.id).length; rows.push({ t: m.name, s: "Team" + (m.role ? " · " + cap(m.role) : "") + " · " + (n ? plural(n, "open post", "open posts") : "nothing assigned"), go: page("team"), k: "member", id: m.id }); });
    competitors.filter(c => hit(c.name)).forEach(c => rows.push({ t: c.name, s: "Competitor" + (c.platform ? " · " + c.platform : ""), go: { to: "competitor", id: c.id }, k: "acc", p: c.platform, l: c.name }));
    (window.OmniSites?.listProjects?.() || []).filter(p => hit(p.name)).forEach(p => rows.push({ t: p.name, s: p.kind === "funnel" ? "Funnel" : "Website", go: { to: "site", id: p.id } }));
    return rows.length ? { text: "This is what is saved under that name:", rows: rows.slice(0, 6) } : null;
  }

  /* ---------- Help with the app ---------- */
  /* [question, words that point to it, answer, button, place] */
  const HELP = [
    ["Add a photo or video to a post", "photo image picture video media file upload attach add gallery tasveer post", "Open Write a post and press Photo or video to choose files from this device. You can also drop or paste photos into the text.", "Go to photos and videos", page("composer", "Photo or video")],
    ["Schedule a post", "schedule date time later plan automatic post publish set", "In Write a post, write the caption. Under When, keep Next free time or press On a date to pick the day and time, then press Add to queue. Without a server login the app reminds you and you publish by hand. With a login and a connected account it can publish for you.", "Write a post", page("composer", "On a date")],
    ["Publish a post now", "publish now go live share posting manually copy", "Open the queue, choose the post and copy it to the platform, then mark it as posted. With a server login and a connected account you can publish from here.", "Open the queue", { to: "queue", id: "ready" }],
    ["Connect an account", "connect account link instagram facebook login platform add social youtube tiktok", "Open Accounts and press Connect account. Without a server login you can save the handle, mark the account as used and open the platform. A server login adds real publishing, live numbers and messages.", "Connect an account", { to: "act", id: "connect" }],
    ["Change or remove an account", "edit rename change remove delete account handle username", "Open Accounts, choose the account and press Edit. You can change the name and handle, add a note, or remove it. Remove can be undone.", "Open Accounts", page("accounts")],
    ["Send a DM when someone comments", "comment dm automatic auto reply keyword trigger message commenter comments anything", "Turn on Comment to DM on a post: choose the keyword, or any comment, and write the message. It works while you write a new post and on posts that are already posted. Sending by itself needs a server login and a connected account.", "Set it on a post", page("composer", "comment to dm")],
    ["Delete or copy a post", "delete remove duplicate copy edit post trash undo", "Open the queue and use the menu on the post: edit, copy or delete it. After a delete, press Undo in the small message at the bottom.", "Open the queue", page("queue")],
    ["Make a funnel", "funnel make create build landing step sales page lead", "Open Sites & Funnels, press New project, then New funnel, choose a template and change the words on each step. The Flow tab shows how people move through it.", "Open Sites & Funnels", page("sites", "New funnel")],
    ["Make a website", "website site make create build page web domain", "Open Sites & Funnels, press New project, then New website, then edit each page. You can preview it and download it.", "Open Sites & Funnels", page("sites", "New website")],
    ["Make a backup", "backup export save data download copy file safe", "Open Settings, Backup, and press Export. You get one file with everything in this browser. Do it weekly, because the data lives only here until you log in.", "Export now", { to: "act", id: "backup" }],
    ["Bring back a backup", "import restore bring back backup load file data another computer device move transfer", "Open Settings, Backup, press Import and choose your backup file. It shows what will change before it saves.", "Open Backup", { to: "setting", id: "backup-anchor" }],
    ["Switch workspace", "workspace switch multi client multiple brand change separate", "Use the workspace menu at the top of the side bar to switch, or to add a new workspace. Each workspace keeps its own posts, contacts and messages.", "Open My team", page("team", "Manage workspaces")],
    ["Use dark or light mode", "dark light mode theme colour color night appearance", "Press the sun or moon button at the top, or choose the theme in Settings, Appearance.", "Switch theme", { to: "act", id: "theme" }],
    ["Set my daily posting times", "queue times slots daily posting slot hours", "Open Settings, Queue times, and add the times you post at, for every day or for each weekday. Next free time in Write a post then picks the first free one.", "Open Queue times", { to: "setting", id: "queue-times-anchor" }],
    ["Turn on notifications", "notification notifications alert bell reminder remind mute", "Open Settings, Notifications, and press Turn on alerts. For each kind of news you choose the bell, an alert or a sound.", "Open Notifications", { to: "setting", id: "notifications-anchor" }],
    ["Log in to the server", "login log sign signin server backend register account password online sync", "Open Settings, Server login, enter your server address, email and password. The app works without it, but publishing by itself, live messages and team work need it.", "Open Server login", { to: "setting", id: "backend-anchor" }],
    ["Reply to a message with AI", "reply ai suggest answer message whatsapp dm draft write", "Open the chat and press Reply with AI. It writes a reply you can edit, and nothing is sent until you send it yourself.", "Open Messages", page("inbox")],
    ["Set up a local AI model", "ollama local model ai llm setup own llama", "If you run Ollama on this computer, choose it in Settings, AI replies. Captions and replies are then written by your own model. Nothing leaves your computer.", "Open AI replies", { to: "setting", id: "ai-anchor" }],
    ["Log followers and reach", "log record analytics followers number add enter reach stats manual", "Open Analytics and add a record: platform, date, followers, reach and engagement. Two records are enough to see a change.", "Add a record", { to: "act", id: "stat" }],
    ["Add results to a post", "result results reach saves clicks post add performance", "In the queue, open the menu on a posted post and choose Add results. Reach, saves and clicks then count in Analytics.", "Open posted posts", { to: "queue", id: "posted" }],
    ["Plan an ad campaign", "campaign ads advert budget meta google plan spend", "Open Ads & Campaigns, press New campaign, give it a goal, budget and dates, and link it to a funnel. The app plans and tracks it; you start the ad in the ads manager of the platform.", "Open Ads & Campaigns", page("campaigns")],
    ["Add a contact", "contact lead customer crm add save person new", "Open Contacts and press Add contact, or use Save contact inside a chat. Move the stage as the talk goes on.", "Open Contacts", page("contacts")],
    ["Track a brand I messaged", "brand outreach dm track follow pitch client add", "Open Brand outreach and add the brand. You write the first message there, send it yourself and press that you sent it. The plan then reminds you of each follow-up. The first plan asks on day 3 and day 7, and you can change the days.", "Open Brand outreach", page("outreach")],
    ["Watch a competitor", "competitor rival add track compare spy", "Open Competitors, add the name, handle and platform, then log their followers and posts now and then. The card shows the trend next to your own account.", "Open Competitors", page("competitors")],
    ["Save hashtags or a prompt", "hashtag hashtags set save prompt library reuse template", "Open Library, Hashtags, press New hashtag set and save it with a name. Prompts have their own tab. In Write a post you can add it to the first comment.", "Open Library", { to: "lib", tab: "sets" }],
    ["Make a link in bio list", "bio link links page linkinbio", "Open Library, Link in bio, and add each link. Copy the full list, or make a page from it in Sites & Funnels.", "Open Link in bio", { to: "lib", tab: "bio" }],
    ["Add a team member", "team member add invite staff employee assign role", "Open My team and press Add team member. You can then assign posts to them. Shared logins need the server.", "Open My team", page("team")],
    ["See everything on a calendar", "calendar month week view plan drag move", "Open Calendar for the month or week view. Drag a post to another day to move it.", "Open Calendar", page("calendar")],
    ["Repeat a post", "repeat recycle again evergreen repost", "In Write a post, open Type, team and repeat, then choose under Repeat how many days later it should come back.", "Go to Repeat", page("composer", "Repeat")],
    ["Import posts from a spreadsheet", "csv excel spreadsheet import bulk sheet many posts", "Open Library, Import & export, and choose the file. Lines that cannot be read are skipped and counted.", "Open Import & export", { to: "lib", tab: "csv" }],
    ["Set up WhatsApp", "whatsapp setup number connect business quick replies rules", "Open WhatsApp. Chats, automation and tools work from here, and Setup shows how to add your business number.", "Open WhatsApp", page("whatsapp")],
    ["Find anything fast", "search find shortcut keyboard ctrl quick", "Press Ctrl K, or the search box at the top, and type a name, a word from a post or a setting. Enter opens it.", "Open search", { to: "cmd" }],
    ["Get help or report a problem", "support guide problem bug report broken version email", "Open Settings, Help and version. The guides, the contact address and what is new are there.", "Open Help and version", { to: "setting", id: "st-panel-help" }],
    ["Clear all data", "clear reset delete everything erase wipe data", "Export a backup first. Then open Settings, Privacy and data, and press Clear all data. It asks before it deletes.", "Open Privacy and data", { to: "setting", id: "reset-data-btn" }]
  ];
  const STOP = new Set("how do i to a an the my me can you is are in on of for it and or with what where when which who please tell show want need this that your does did have has from at be will would should could about get use into help app omnisocial kaise kese kaisay karun karoon karna karu krna kro karo hai hain ka ki ke kay ko se say mein main mai ma aur or ya kya kahan kidhar please plz".split(" "));
  const stem = w => w.length > 4 ? w.replace(/(ies)$/, "y").replace(/(ing|ed|s)$/, "") : w;
  const UR = { tasveer: "photo", tasweer: "photo", tareekh: "date", waqt: "time", naya: "new", nayi: "new", banao: "make", banana: "make", banaun: "make", banaon: "make", lagana: "add", lagao: "add", lagaun: "add", jorna: "connect", jorun: "connect", hatana: "remove", badalna: "change", badlun: "change", dalna: "add", daalna: "add", dalun: "add", daalun: "add", mehfooz: "save", dhoondna: "search", jawab: "reply" };
  /* "Make a backup" is about the backup: the verb alone must not choose the topic. */
  const VERBS = new Set(["make", "create", "build", "add", "set", "new", "open", "change", "save"]);
  function helpHits(q) {
    const w = words(q).map(x => UR[x] || x).filter(x => !STOP.has(x)); if (!w.length) return [];
    const count = {}; HELP.forEach(h => new Set(h[1].split(" ").map(stem)).forEach(k => { count[k] = (count[k] || 0) + 1; }));
    return HELP.map(h => {
      const keys = [...new Set(h[1].split(" ").map(stem))], title = new Set(words(h[0]).map(stem));
      let s = 0; w.map(stem).forEach(x => { const k = keys.find(y => y === x) || (x.length > 4 ? keys.find(y => typoNear(x, y)) : null); if (k) s += (3 / Math.sqrt(count[k]) + (title.has(k) ? 0.8 : 0)) * (VERBS.has(k) ? 0.25 : 1); });
      return { h, s: s / Math.sqrt(w.length) };
    }).filter(x => x.s > 0).sort((a, b) => b.s - a.s);
  }
  function helpAnswer(q, min) {
    const hits = helpHits(q); if (!hits.length || hits[0].s < min) return null;
    const h = hits[0].h;
    return { text: h[2], links: [{ l: h[3], go: h[4] }], asks: hits.slice(1, 3).filter(x => x.s > hits[0].s * 0.55).map(x => "How do I " + x.h[0][0].toLowerCase() + x.h[0].slice(1) + "?") };
  }

  /* ---------- Caption drafts ---------- */
  /* Each theme: words that point to it, hashtags, then hooks, bodies and calls to action in English and Roman Urdu. */
  const THEMES = [
    { p: 6, k: /^(wedding|weddings|shadi|shaadi|nikah|barat|baraat|walima|valima|mehndi|mehendi|mayun|bride|bridal|groom|dulha|dulhan|engagement|mangni)$/, tag: "wedding weddingfilm weddingreel bridal weddingday shaadi nikah",
      en: [["Months of planning. One day. This is how it felt.", "The quiet minute before everything starts is our favourite part.", "Ten years from now, this is what you will want to watch.", "The photos show how it looked. The film shows how it felt."],
        ["We kept the small moments in: the nervous laugh, the long hug, the song everyone knew.", "No long speeches, no filler. Only the parts the family talks about at breakfast the next day.", "Every wedding has one moment nobody planned. We always leave the camera running for it."],
        ["Getting married this season? Send us your date and we will tell you if it is free.", "Save this for your own wedding list.", "Tag the couple who needs to see this."]],
      ur: [["Mahinon ki tayyari, aur din pal bhar mein guzar gaya.", "Sab se khoobsurat lamha woh hota hai jo kisi ne plan nahi kiya.", "Das saal baad bhi yehi film dekhne ka dil karega.", "Tasveer batati hai kaisa laga, film batati hai kaisa mehsoos hua."],
        ["Humne chhotay lamhe rakhe: ghabrahat wali hansi, lambi jhappi aur woh gaana jo sab ko yaad hai.", "Na lambi taqreer, na faltu shots. Sirf woh hissa jis ki baat ghar walay agle din karte hain.", "Har shadi mein aik lamha aisa hota hai jo dobara nahi aata. Hamara kaam usay sambhalna hai."],
        ["Is season mein shadi hai? Apni date bhej dein, hum bata denge ke khali hai ya nahi.", "Apni shadi ki list ke liye save kar lein.", "Us couple ko tag karein jise yeh dekhna chahiye."]] },
    { p: 5, k: /^(food|biryani|pizza|burger|cake|cakes|cheesecake|dessert|desserts|bakery|cafe|coffee|chai|restaurant|menu|khana|karahi|bbq|kitchen|chef|recipe|breakfast|lunch|dinner|iftar)$/, tag: "foodie foodreel instafood homemade foodlovers eatlocal",
      en: [["You can almost smell this one.", "Made slowly, gone quickly.", "Order one to share. You will not share it.", "This is the plate people come back for."],
        ["Fresh ingredients, a small batch and enough time to do it properly.", "No shortcuts here. We make it the way we would serve it at home.", "Crisp where it should be, soft where it matters, and served hot."],
        ["Send us a message to order.", "Save this for the weekend.", "Tag the person who always says they are not hungry."]],
      ur: [["Is ki khushbu yahan tak aa rahi hai.", "Banane mein waqt lagta hai, khatam hone mein nahi.", "Mangwayein share karne ke liye. Share hoga nahi.", "Yeh woh plate hai jis ke liye log wapis aate hain."],
        ["Taaza cheezein, chhota batch aur poora waqt.", "Koi shortcut nahi. Waise hi banate hain jaise ghar mein bante hain.", "Garam garam, aur masala bilkul theek."],
        ["Order ke liye message karein.", "Weekend ke liye save kar lein.", "Usay tag karein jo hamesha kehta hai bhook nahi hai."]] },
    { p: 9, k: /^(sale|discount|offer|offers|deal|deals|off|promo|promotion|price|prices|clearance|package|packages|sasta|reayat|riayat)$/, tag: "sale offer limitedoffer deal shopnow", fill: "Add the price and the last date before you post.",
      en: [["If you were waiting for a better price, this is it.", "Same quality, smaller bill.", "Read this before you pay the full price.", "One offer, for a few days only."],
        ["The offer is simple: [your offer]. It ends on [date].", "You get [what is included] for [price], until [date].", "No code and no small print. [Your offer], until [date]."],
        ["Message us the word OFFER and we will hold one for you.", "Save this so you do not miss the last day.", "Send this to someone who asked for it last month."]],
      ur: [["Agar kam price ka intezaar tha to yeh waqt hai.", "Quality wohi, bill chhota.", "Poori price dene se pehle yeh parh lein.", "Aik offer, sirf chand din ke liye."],
        ["Offer seedhi hai: [apni offer]. Aakhri din [date].", "[Kya milega] sirf [price] mein, [date] tak.", "Na code, na chhupi shartein. [Apni offer], [date] tak."],
        ["OFFER likh kar message karein, hum aap ke liye rakh denge.", "Save kar lein taake aakhri din miss na ho.", "Usay bhej dein jis ne pichle mahine poocha tha."]] },
    { p: 1, k: /^(launch|launching|launched|new|naya|nayi|nai|collection|arrival|arrivals|introducing|opening|release|product|products)$/, tag: "newlaunch newarrival nowavailable launchday comingsoon",
      en: [["It is finally here.", "We kept this one quiet until it was ready.", "You asked for it. We made it properly.", "First look, before everyone else."],
        ["We tested it, changed it and tested it again, so you do not have to guess.", "It does one job and does it well. Swipe or watch to see how.", "Made for people who want it to work on the first day."],
        ["Message us for the price and the details.", "Comment NEW and we will send you the link.", "Follow us to see what comes next."]],
      ur: [["Aakhir kar aa gaya.", "Jab tak tayyar nahi hua, humne bataya nahi.", "Aap ne kaha tha, humne dil se banaya.", "Pehli jhalak, sab se pehle aap ke liye."],
        ["Humne test kiya, badla, phir test kiya, taake aap ko andaza na lagana pare.", "Aik kaam karta hai aur achay se karta hai. Dekhein kaise.", "Un logon ke liye jo chahte hain ke cheez pehle din se chale."],
        ["Price aur details ke liye message karein.", "Comment mein NEW likhein, link bhej denge.", "Aglay update ke liye follow kar lein."]] },
    { p: 7, k: /^(client|clients|result|results|testimonial|review|reviews|before|after|transformation|case|project|portfolio)$/, tag: "clientwork beforeandafter results casestudy portfolio",
      en: [["Look at the first second, then the last one.", "The brief was one line. This is what came out of it.", "Before and after, with nothing hidden.", "This is what changed, step by step."],
        ["The problem was [the problem]. We changed [what you changed]. The result: [the result].", "We started with what was already working and fixed only what was not.", "The hard part was not the design. It was deciding what to leave out."],
        ["Want the same for your brand? Send us a message.", "Which version do you like more? Tell us below.", "Save this for your next project."]], fill: "Fill the brackets with what really happened.",
      ur: [["Pehla second dekhein, phir aakhri.", "Brief sirf aik line ka tha. Nateeja yeh hai.", "Pehle aur baad, bina kuch chhupaye.", "Kya badla, step by step dekhein."],
        ["Masla tha [masla]. Humne badla [kya badla]. Nateeja: [nateeja].", "Jo pehle se kaam kar raha tha usay rehne diya, sirf baqi theek kiya.", "Mushkil design nahi tha. Mushkil yeh tha ke kya nikalna hai."],
        ["Apne brand ke liye bhi chahiye? Message karein.", "Konsa version behtar laga? Neechay batayein.", "Aglay project ke liye save kar lein."]] },
    { p: 2, k: /^(tip|tips|tutorial|how|guide|steps|mistake|mistakes|hacks?|learn|lesson|lessons|tareeqa|seekhein|editing|edit)$/, tag: "tips howto tutorial learnontiktok quicktips",
      en: [["Most people skip step two.", "Three steps, and you can start today.", "I wish someone had told me this earlier.", "Stop doing this first. The rest gets easier."],
        ["1. [first step]\n2. [second step]\n3. [third step]", "Do it once slowly. The second time takes half as long.", "The part that matters is [the key detail]. Everything else is a bonus."],
        ["Save this and try it tonight.", "Send it to someone who is still doing it the hard way.", "Which step is new to you? Tell me below."]], fill: "Fill the brackets with your own steps.",
      ur: [["Zyada log step two chhor detay hain.", "Teen steps, aur aap aaj se shuru kar saktay hain.", "Kaash yeh baat mujhe pehle kisi ne batayi hoti.", "Pehle yeh karna band karein. Baqi khud aasan ho jayega."],
        ["1. [pehla step]\n2. [doosra step]\n3. [teesra step]", "Aik dafa aaram se karein. Doosri dafa aadha waqt lagega.", "Asal baat hai [ahem point]. Baqi sab bonus hai."],
        ["Save kar lein aur aaj raat try karein.", "Usay bhejein jo abhi tak mushkil tareeqay se kar raha hai.", "Konsa step naya tha? Neechay batayein."]] },
    { p: 7, k: /^(behind|scenes|bts|studio|workshop|making|process|routine|setup|office|team)$/, tag: "behindthescenes bts process studiolife smallbusiness",
      en: [["This is the part you usually do not see.", "The finished version took minutes to watch and days to make.", "It never looks this tidy in real life.", "A normal day here, without the filter."],
        ["Cables, coffee and three versions nobody will ever see.", "We plan for one hour so the work itself goes smoothly.", "Every clean result has a messy table behind it."],
        ["Want to see more of this side? Tell us below.", "Follow us for the parts we usually cut.", "Ask us anything about how it is made."]],
      ur: [["Yeh woh hissa hai jo aam tor par dikhta nahi.", "Dekhne mein chand minute, banane mein kai din.", "Asal zindagi mein yeh itna saaf nahi hota.", "Yahan ka aik aam din, bina filter ke."],
        ["Taarein, chai aur teen version jo koi nahi dekhega.", "Aik ghanta planning, taake kaam aaram se ho.", "Har saaf nateejay ke peechay aik bikhri hui table hoti hai."],
        ["Aisa aur dekhna hai? Neechay batayein.", "Jo hissa hum kaat detay hain, us ke liye follow karein.", "Kaise banta hai, jo poochna ho poochein."]] },
    { p: 5, k: /^(property|house|home|apartment|flat|plot|villa|realestate|estate|rent|ghar|makaan|makan|housing|interior)$/, tag: "realestate property hometour newhome interiordesign", fill: "Fill in the size, the area and the price.",
      en: [["Walk through this one with us.", "Light in every room, and a kitchen you will actually use.", "Scroll slowly. The last room is the best one.", "If you have been looking for a while, look at this."],
        ["[Size], [number] bedrooms, in [area]. Ready to visit this week.", "Close to schools and shops, on a street that stays quiet at night.", "Asking price: [price]. Papers are ready to check."],
        ["Message us to book a visit.", "Save this and compare it with your list.", "Know someone who is moving? Send it to them."]],
      ur: [["Chalein, yeh ghar saath dekhte hain.", "Har kamray mein roshni, aur kitchen jo waqai kaam aaye.", "Aaram se dekhein. Aakhri kamra sab se acha hai.", "Kaafi waqt se dhoond rahe hain? Yeh dekhein."],
        ["[Size], [kitne] bedrooms, [area] mein. Isi haftay visit ho sakta hai.", "School aur market qareeb, aur gali raat ko pur sukoon.", "Demand: [price]. Kaghzaat check ke liye tayyar hain."],
        ["Visit ke liye message karein.", "Save karein aur apni list se compare karein.", "Koi shift ho raha hai? Usay bhej dein."]] },
    { p: 4, k: /^(gym|fitness|workout|training|exercise|yoga|diet|weight|muscle|health|running)$/, tag: "fitness workout gymlife healthyhabits training",
      en: [["You do not need more time. You need a smaller plan.", "Day one is the heavy one.", "Slow reps, honest progress.", "Nobody feels ready. Start anyway."],
        ["Three moves, three rounds, done in under half an hour.", "Get the form right first. The weight comes after.", "Miss a day, not a week. That is the whole trick."],
        ["Save this for your next session.", "Message us to book a trial class.", "Tag the friend who keeps saying tomorrow."]],
      ur: [["Zyada waqt nahi chahiye, chhota plan chahiye.", "Sab se bhaari pehla din hota hai.", "Aahista reps, sachi progress.", "Tayyar koi mehsoos nahi karta. Phir bhi shuru karein."],
        ["Teen exercise, teen round, aadhay ghantay se kam.", "Pehle form theek karein, weight baad mein.", "Aik din miss ho jaye, hafta nahi. Bas yehi baat hai."],
        ["Aglay session ke liye save kar lein.", "Trial class ke liye message karein.", "Us dost ko tag karein jo roz kal kehta hai."]] },
    { p: 4, k: /^(fashion|clothes|clothing|dress|dresses|kapray|kapre|lawn|kurta|suit|suits|abaya|jewellery|jewelry|shoes|bag|bags|makeup|beauty|salon|skincare|hair|nails|parlour|parlor|facial)$/, tag: "style ootd fashionreel beauty newcollection",
      en: [["The kind of thing you reach for twice a week.", "Simple from far, detailed up close.", "One look, three ways to wear it.", "Look at the finish, not the filter."],
        ["Soft on the skin, neat at the edges and easy to look after.", "Made for long days, not only for photos.", "Pick your colour first. The rest is easy."],
        ["Message us for sizes and price.", "Save the look you would wear first.", "Which one is yours: one, two or three?"]],
      ur: [["Woh cheez jo haftay mein do dafa pehnne ka dil kare.", "Door se simple, qareeb se detail.", "Aik look, teen andaaz.", "Filter nahi, finishing dekhein."],
        ["Naram, saaf silai aur sambhalna aasan.", "Sirf tasveer ke liye nahi, lambay din ke liye bhi.", "Pehle colour pasand karein. Baqi aasan hai."],
        ["Size aur price ke liye message karein.", "Jo pehle pehnna hai usay save kar lein.", "Aap ka konsa hai: one, two ya three?"]] },
    { p: 4, k: /^(travel|trip|tour|hunza|skardu|swat|murree|naran|mountains|beach|holiday|vacation|hotel|safar|northern)$/, tag: "travel travelreel explore wanderlust roadtrip",
      en: [["Some places do not need music.", "The road was long. Nobody complained.", "Put this one on the list.", "We stopped for five minutes and stayed for two hours."],
        ["Go early, carry a jacket and keep one day with no plan.", "The best view was not on the map. A tea seller told us about it.", "Phones down for a while, then one video to remember it."],
        ["Save this for your next trip.", "Who are you taking with you? Tag them.", "Message us for dates and the full plan."]],
      ur: [["Kuch jaghon ko gaanay ki zaroorat nahi hoti.", "Rasta lamba tha, shikayat kisi ne nahi ki.", "Isay apni list mein likh lein.", "Paanch minute ke liye rukay thay, do ghantay guzar gaye."],
        ["Subah jaldi niklein, jacket rakhein aur aik din bina plan ke chhor dein.", "Sab se acha view map par nahi tha. Chai walay ne bataya tha.", "Thori dair phone band, phir yaad ke liye aik video."],
        ["Aglay trip ke liye save kar lein.", "Kis ke saath jana hai? Tag karein.", "Dates aur plan ke liye message karein."]] },
    { p: 3, k: /^(eid|ramadan|ramzan|ramazan|bakra|independence|azadi|christmas|diwali|birthday|salgirah|anniversary|mothers|fathers|celebration)$/, tag: "celebration family together festive",
      en: [["The house is loud today, and we would not change it.", "Good food, old jokes and everyone at one table.", "A small wish from all of us.", "Some days are for work. Not this one."],
        ["Thank you for being with us this year. It means more than a post can say.", "Take the photo, then put the phone away for a while.", "From our team to your family: have a calm and happy day."],
        ["Tell us how you are spending the day.", "Send this to someone you have not called yet.", "Share your favourite tradition below."]],
      ur: [["Aaj ghar mein shor hai, aur yehi acha lag raha hai.", "Acha khana, puranay mazaq aur sab aik jagah.", "Hum sab ki taraf se aik chhoti si dua.", "Kuch din kaam ke liye hotay hain. Aaj nahi."],
        ["Is saal hamare saath rehne ka shukriya. Yeh aik post se zyada hai.", "Tasveer lein, phir thori dair phone rakh dein.", "Hamari team ki taraf se aap ke ghar walon ke liye bohat si duaein."],
        ["Aap ka din kaisa guzar raha hai? Batayein.", "Usay bhejein jise abhi tak call nahi ki.", "Apni pasand ki riwayat neechay likhein."]] },
    { p: 8, k: /^(hiring|job|jobs|vacancy|career|intern|internship|recruiting|naukri|bharti)$/, tag: "hiring jobs careers jobsearch nowhiring", fill: "Fill in the role, the place and the last date.",
      en: [["We are looking for one more person.", "A real job, a small team and work you can point at.", "If this sounds like you, write to us today.", "Good with people and good on time? Read this."],
        ["Role: [role]. Place: [city or remote]. Hours: [hours]. Pay: [range].", "You will work on [main task] with a team that answers questions.", "No long form. Send your work and two lines about yourself."],
        ["Send your CV by [date].", "Know the right person? Tag them.", "Message us with any question first. We answer."]],
      ur: [["Hamein aik aur banday ki zaroorat hai.", "Asal kaam, chhoti team aur kaam jo aap dikha sakein.", "Agar yeh aap hain to aaj hi likhein.", "Waqt ke paband aur logon se achi baat? Yeh parhein."],
        ["Role: [role]. Jagah: [city ya remote]. Timing: [hours]. Salary: [range].", "Aap ka kaam hoga [main kaam], aisi team ke saath jo jawab deti hai.", "Lamba form nahi. Apna kaam aur do line apne baray mein bhejein."],
        ["CV [date] tak bhej dein.", "Koi munasib banda hai? Tag karein.", "Pehle sawal poochna ho to message karein. Jawab milega."]] },
    { k: null, tag: "smallbusiness contentcreator dailypost",
      en: [["A short one about {t}.", "Let us talk about {t} for a minute.", "What nobody tells you about {t}.", "If {t} is on your mind, read this."],
        ["We keep it simple: show it, explain it once and let you decide.", "It took a few tries to get right. This is the version we are happy with.", "One clear idea is better than five loud ones."],
        ["What do you think? Tell us below.", "Save this if it is useful.", "Message us if you want to know more."]],
      ur: [["Aaj thori si baat {t} ki.", "{t}: seedhi aur saaf baat.", "{t} ke baray mein woh baat jo koi nahi batata.", "Agar {t} aap ke zehan mein hai to yeh parhein."],
        ["Hum isay simple rakhte hain: dikhaya, aik dafa samjhaya, faisla aap ka.", "Theek karne mein kai koshishein lagin. Yeh version humein pasand hai.", "Aik saaf baat paanch shor wali baton se behtar hai."],
        ["Aap ka kya khayal hai? Neechay batayein.", "Kaam ki baat lagay to save kar lein.", "Mazeed janna ho to message karein."]] }
  ];
  const TONES = {
    funny: { k: /^(funny|fun|humou?r|humou?rous|joke|jokes|mazahiya|mazaqia|mazedar)$/, en: ["Nobody asked for {t}. You are welcome.", "Our whole personality this week: {t}.", "Plot twist: {t}.", "We said one minute. It took all day. Here is {t}."], ur: ["{t} kisi ne manga nahi tha. Phir bhi hazir hai.", "Is haftay hamari poori shakhsiyat: {t}.", "Aik minute ka kaam tha, poora din lag gaya. {t} hazir hai.", "Twist yeh hai: {t}."] },
    formal: { k: /^(professional|formal|corporate|business|serious|sanjeeda)$/, en: ["A short update on {t}.", "What we learned from {t}.", "Our approach to {t}, in brief.", "Three things that matter in {t}."], ur: ["{t} ke hawalay se aik mukhtasar update.", "{t} se humne kya seekha.", "{t} par hamara tareeqa, mukhtasar alfaaz mein.", "{t} mein teen baatein ahem hain."], cta: { en: ["Write to us for the full details.", "How do you handle this in your work?", "Happy to share more if it helps your team."], ur: ["Mukammal tafseel ke liye raabta karein.", "Aap ke kaam mein yeh kaise hota hai?", "Aap ki team ke kaam aaye to mazeed bata saktay hain."] } },
    warm: { k: /^(emotional|heartfelt|warm|sweet|romantic|touching|jazbati|pyari|pyara)$/, en: ["Some things are hard to put into words. {tc} is one of them.", "Keep this one close.", "Years from now, {t} will still make you smile.", "This one is from the heart."], ur: ["Kuch baatein alfaaz mein nahi aatin. {t} unhi mein se hai.", "Isay dil ke qareeb rakhein.", "Saalon baad bhi {t} dekh kar muskurahat aayegi.", "Yeh dil se hai."] },
    luxe: { k: /^(luxury|luxurious|premium|elegant|classy|minimal|aesthetic)$/, en: ["{tc}. Nothing extra.", "Quiet, careful and made to last.", "The details do the talking.", "Less, but better."], ur: ["{t}. Bas itna hi kaafi hai.", "Khamosh, nafees aur dairpa.", "Baqi baat details karti hain.", "Kam, magar behtar."] }
  };
  const TAG_MAX = { "Instagram": 5, "TikTok": 5, "YouTube": 3, "LinkedIn Profile": 3, "LinkedIn Page": 3, "X (Twitter)": 1, "Threads": 1, "Facebook Page": 3, "Facebook Group": 2, "Pinterest": 4 };
  const URDU = /^(ke|kay|ki|ka|ko|liye|liay|likho|likh|likhein|likhdo|likhna|banao|bana|banado|do|dein|dedo|mujhe|mujhy|chahiye|chahye|chahiay|hai|hain|wala|wali|mein|aik|ek|par|pe|shadi|shaadi|kapray|mera|meri|hamara|hamari|apni|apna|karo|kar|kro|aur|sath|saath|kuch)$/;
  const FORMAT = /^(reels?|videos?|shorts?|clips?|posts?|story|stories|carousels?|photos?|pictures?|pics?|images?|status)$/;
  const isUrdu = q => /\b(roman )?urdu\b/i.test(q) && !/\bin english\b/i.test(q) ? true : /\bin english\b|\benglish (mein|main|me|ma)\b/i.test(q) ? false : words(q).filter(w => URDU.test(w)).length >= 2;
  const toneOf = q => { const w = words(q); return Object.keys(TONES).find(k => w.some(x => TONES[k].k.test(x))) || ""; };

  /* What is left of the request after the asking words, the platform, the tone and the format are taken out. */
  function topicOf(q) {
    let t = " " + String(q).replace(/[“”"]/g, " ").replace(/\s+/g, " ").trim().replace(/[.?!]+$/, "") + " ";
    t = t.replace(/\b(please|plz|can you|could you|will you|i need|i want|help me|give me|suggest( me)?|mujhe|mujhy)\b/gi, " ")
      .replace(/\b(write|create|make|draft|generate|need|want)\b(?=.*\b(captions?|hooks?|posts?|text)\b)/i, " ")
      .replace(/\b(likh ?do|likh dein|likho|likhein|likhna hai|likh|bana ?do|bana dein|banao|bana|de ?do|dein|chahiye|chahye|chahiay)\b/gi, " ")
      .replace(/\b(ke|kay|k) ba+re? (mein|main|me|ma)\b/gi, " ").replace(/\b(roman )?(urdu|english)\b(?=.*\b(captions?|hooks?|posts?|text)\b)/gi, " ")
      .replace(/\b(in|with) (a )?(roman )?(urdu|english)( and english| and urdu)?\b|\b(roman )?(urdu|english) (mein|main|me|ma)\b/gi, " ")
      .replace(/\b(short|long|quick|small|chhota|chota|choti|chhoti|lamba|lambi|best|good|nice|new version|catchy|simple|acha|achi|achay|some|few|another|ek|aik|\d+)\b(?=.*\b(captions?|hooks?|posts?|reels?|videos?)\b)/gi, " ")
      .replace(/\b(instagram|insta|ig|facebook|fb|tik ?tok|you ?tube|yt|linked ?in|twitter|threads|pinterest|snapchat|whatsapp)\b( (page|profile|group|status))?/gi, " ")
      .replace(/\b(captions?|hooks?|post text|ideas?)\b/gi, " ");
    Object.values(TONES).forEach(x => { t = t.split(" ").filter(w => !x.k.test(searchFold(w))).join(" "); });
    let w = t.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
    const edge = /^(for|about|on|of|to|a|an|the|and|with|that|this|is|in|tone|style|ke|kay|ki|ka|ko|liye|liay|par|pe|wali|wala|mein|do|dein|me|us|:|-|,)$/i;
    for (let moved = true; moved && w.length;) { moved = false;
      if (edge.test(w[0])) { w.shift(); moved = true; } if (w.length && edge.test(w[w.length - 1])) { w.pop(); moved = true; }
      if (w.length && FORMAT.test(searchFold(w[w.length - 1]))) { w.pop(); moved = true; } else if (w.length && FORMAT.test(searchFold(w[0]))) { w.shift(); moved = true; } }
    return cut(w.join(" ").replace(/^[,:\-\s]+|[,:\-\s]+$/g, ""), 90);
  }
  function parseCaption(q) {
    return { topic: topicOf(q), platform: platformIn(q) || (words(q).includes("reel") || words(q).includes("reels") ? "Instagram" : ""), tone: toneOf(q), lang: isUrdu(q) ? "ur" : "en",
      short: /\b(short|one line|chhota|chota|choti|chhoti)\b/i.test(q), n: 0 };
  }
  const themeOf = topic => {
    const w = words(topic), fit = x => x.k ? w.filter(y => x.k.test(y)).length * 10 + (w.some(y => x.k.test(y)) ? x.p : 0) : 1;
    return THEMES.slice().sort((a, b) => fit(b) - fit(a))[0];
  };
  const JUNK = /^(the|and|for|our|your|with|from|this|that|their|his|her|ke|ki|ka|kay|liye|wali|wala|aur|mein|new|about|at|in|on|of|a|an|to|my|me|we)$/;
  function writeCaption(spec) {
    const th = themeOf(spec.topic), lang = spec.lang === "ur" ? "ur" : "en", [hooks, bodies, ctas] = th[lang], n = Math.max(0, spec.n | 0);
    const tone = TONES[spec.tone], t = spec.topic || (lang === "ur" ? "yeh kaam" : "this"), put = s => s.replace(/\{tc\}/g, cap(t)).replace(/^\{t\}/, cap(t)).replace(/\{t\}/g, t);
    const hook = put((tone ? tone[lang] : hooks)[n % 4]);
    const body = bodies[(n + (tone ? 1 : 0)) % 3], cta = (tone && tone.cta ? tone.cta[lang] : ctas)[(n + Math.floor(n / 3)) % 3];
    /* A topic with its own words ("mango cheesecake") is named; a plain one ("wedding") is clear from the lines. */
    const own = words(spec.topic).filter(w => !JUNK.test(w)), named = searchFold(hook).includes(searchFold(t)), special = own.some(w => !(th.k && th.k.test(w)) && !FORMAT.test(w));
    const label = !named && spec.topic && special ? cap(spec.topic) + ". " : "";
    const max = TAG_MAX[spec.platform] ?? 5, tags = [];
    const joined = own.slice(0, 3).join("").replace(/[^\p{L}\p{N}]/gu, "");
    if (joined.length > 3 && joined.length < 28) tags.push(joined);
    own.filter(w => w.length > 3 && w !== joined).slice(0, 2).forEach(w => tags.push(w)); th.tag.split(" ").forEach(x => tags.push(x));
    const line = [...new Set(tags.map(x => "#" + x.replace(/[^\p{L}\p{N}_]/gu, "")))].slice(0, max).join(" ");
    const limit = LIMITS[spec.platform] || 2200, small = spec.short || limit <= 500;
    let parts = small ? [label ? hook + " " + label.trim() : hook, cta, line] : [hook, label + body, cta, line];
    while (charCount(parts.join("\n\n")) > limit && parts.length > 1) parts.pop();
    const text = parts.join("\n\n");
    return { text, note: /\[[^\]]+\]/.test(text) ? th.fill || "Fill in the parts in brackets before you post." : "" };
  }
  function captionReply(spec, extra) {
    const c = writeCaption(spec);
    return { text: extra || (spec.lang === "ur" ? "Yeh aik draft hai, apne alfaaz mein badal lein." : "Here is a draft. Change it into your own words."), cap: { ...spec, text: c.text, note: c.note, by: "" } };
  }
  function tagsAnswer(raw) {
    const spec = parseCaption(raw.replace(/\bhashtags?\b/gi, "")), plat = spec.platform || "Instagram", line = tagsIn(writeCaption({ ...spec, platform: plat, n: 0 }).text).map(t => t[0] === "#" ? t : "#" + t).join(" ");
    return { text: "Hashtags for " + (spec.topic || "this") + ", from a built-in list. " + plat + " takes up to " + tagLimit(plat) + ".", rows: [{ t: line, s: "", go: { to: "idea", text: line, platform: plat }, copy: line }], links: [{ l: "Open saved hashtag sets", go: { to: "lib", tab: "sets" } }] };
  }
  const NEED_TOPIC = { text: "What is the post about? Tell me the topic, and the platform or tone if you like. For example:", asks: ["Write a caption for a wedding reel", "Write a professional LinkedIn post about our new website", "Biryani deal ke liye caption likho", "Short funny caption for a behind the scenes video"] };
  /* "Shorter", "in Urdu", "for LinkedIn" after a caption change that caption. */
  function refine(q, last) {
    if (!last) return null;
    const w = words(q); if (w.length > 9 || /\b(how|kaise|who|which|where)\b/i.test(q)) return null;
    const spec = { ...last }, plat = platformIn(q), tone = toneOf(q); let hit = false;
    if (/\b(shorter|short|chhota|chota|kam)\b/i.test(q)) { spec.short = true; hit = true; }
    if (/\b(longer|long|lamba|more detail)\b/i.test(q)) { spec.short = false; hit = true; }
    if (/\burdu\b/i.test(q)) { spec.lang = "ur"; hit = true; } else if (/\benglish\b/i.test(q)) { spec.lang = "en"; hit = true; }
    if (tone) { spec.tone = tone; hit = true; }
    if (plat && /\b(for|on|version|ke|kay|make|same)\b/i.test(q) && !/\b(followers?|accounts?|posts?)\b/i.test(q)) { spec.platform = plat; hit = true; }
    if (/^(another|one more|again|next|aur|dusra|doosra|try again|ek aur|aik aur)\b/i.test(q.trim())) hit = true;
    if (!hit) return null;
    if (last.from) {
      const n = (last.n | 0) + 1, open = !spec.short && spec.platform === last.platform, text = spec.short && !last.short ? shortenText(last.text, spec.platform) : open ? openWith(last.text, n) : adaptText(last.text, spec.platform);
      return { text: open ? "The same text with another first line." : "Changed, with the same words.", cap: { ...last, platform: spec.platform, n, text, by: "", edit: open ? "open" : spec.short ? "short" : "adapt", saved: 0 } };
    }
    spec.n = (last.n | 0) + 1; delete spec.saved; delete spec.text; delete spec.note; delete spec.by; return captionReply(spec);
  }

  /* ---------- Questions about a post the person attached ---------- */
  const NEEDS_PIC = /^(Instagram|TikTok|YouTube|Pinterest|Snapchat)/, CTA = /\b(message|dm|comment|save|share|follow|link in bio|book|order|call|reply|send|tag|sign up|visit|learn more|shop|buy|join|register|whatsapp|karein|likhein|batayein|bhejein)\b|\?/i;
  const tagLimit = plat => Math.min(TAG_MAX[plat] ?? 5, TAG_LIMITS[plat] || 60);
  function checkPost(p) {
    const text = String(effectiveVariant(p) || ""), n = charCount(text), limit = LIMITS[p.platform] || 2200, tags = tagsIn(text + "\n" + (p.comment || "")), max = TAG_LIMITS[p.platform], first = text.split("\n")[0].trim(), gaps = text.match(/\[[^\]\n]{2,}\]/g) || [], out = [], add = (ok, t) => out.push({ ok, t });
    const pic = (Array.isArray(p.files) && p.files.length) || safeUrl(p.media) || /^data:/.test(p.media || "");
    add(n > 0 && n <= limit, n ? fmtNum(n) + " of " + fmtNum(limit) + " characters for " + p.platform : "There is no text yet");
    if (n) add(charCount(first) <= 125, charCount(first) <= 125 ? "The first line is short enough to show in full" : "The first line has " + charCount(first) + " characters. Many apps cut the text after about 125");
    if (n) add(CTA.test(text), CTA.test(text) ? "It asks people to do something" : "It does not ask people to do anything, such as save, comment or message you");
    if (tags.length || max) add(!max || tags.length <= max, max && tags.length > max ? tags.length + " hashtags. " + p.platform + " allows " + max : tags.length ? plural(tags.length, "hashtag", "hashtags") : "No hashtags, which is fine");
    if (NEEDS_PIC.test(p.platform)) add(!!pic, pic ? "It has a picture or video" : "No picture or video is attached. " + p.platform + " needs one");
    if (gaps.length) add(false, "Still to fill in: " + gaps.slice(0, 3).join(", "));
    if (/^(Instagram|TikTok)/.test(p.platform) && /https?:\/\/|\bwww\./i.test(text)) add(false, "A link in a " + p.platform + " caption cannot be pressed. Put it in your bio");
    if (p.status !== "posted") add(!!p.date && !isOverduePost(p), !p.date ? "It has no date yet" : isOverduePost(p) ? "Its time has passed: " + at(p.date, p.time) : "Planned for " + at(p.date, p.time));
    return out;
  }
  const isTags = line => /^\s*(#\S+\s*)+$/.test(line);
  const dropTags = (text, max) => { let n = 0; return text.replace(/#[\p{L}\p{N}\p{M}_‌‍]+/gu, t => ++n > max ? "" : t).replace(/[ \t]{2,}/g, " ").replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim(); };
  /* Shorter without new words: the opening, the line that asks for something, and fewer hashtags */
  function shortenText(text, plat) {
    const parts = String(text || "").split(/\n\s*\n|\n(?=#)/).map(s => s.trim()).filter(Boolean), tags = parts.filter(isTags).join(" "), body = parts.filter(x => !isTags(x));
    const lines = body.flatMap(x => x.split(/(?<=[.!?])\s+|\n/)).map(s => s.trim()).filter(Boolean), ask = lines.slice(1).reverse().find(s => CTA.test(s)) || "";
    const keep = lines.length > 2 ? [lines[0], charCount(lines[0]) < 60 && lines[1] !== ask ? lines[1] : "", ask].filter(Boolean) : lines;
    return [keep.slice(0, -1).join(" "), keep[keep.length - 1], dropTags(tags, Math.min(3, tagLimit(plat)))].filter(Boolean).join("\n\n");
  }
  function adaptText(text, plat) {
    const limit = LIMITS[plat] || 2200, max = tagLimit(plat); let out = dropTags(String(text || ""), max);
    if (charCount(out) > limit) out = shortenText(out, plat);
    if (charCount(out) > limit) { const cutAt = sliceChars(out, limit), end = cutAt.match(/^[\s\S]*[.!?](?=\s|$)/); out = end ? end[0] : cutAt.slice(0, Math.max(cutAt.lastIndexOf(" "), 1)); }
    return out;
  }
  const OPENERS = { en: ["One thing worth a minute of your day.", "This is the part most people miss.", "Read this before you start your next one.", "It took longer than it looks."], ur: ["Aik minute ki baat hai, magar kaam ki.", "Yeh woh hissa hai jo log miss kar detay hain.", "Agla kaam shuru karne se pehle yeh parh lein.", "Dekhne mein aasan, banane mein waqt laga."] };
  function openWith(text, n) {
    const th = themeOf(text), lang = words(text).filter(w => URDU.test(w)).length >= 4 ? "ur" : "en", lines = String(text || "").trim().split("\n"), pool = (th.k ? th[lang][0] : OPENERS[lang]).filter(h => searchFold(h) !== searchFold(lines[0]));
    return [pool[n % pool.length], ...lines.slice(1)].join("\n");
  }
  const fromPost = (p, text, note, more) => ({ topic: cut(String(effectiveVariant(p)).split("\n")[0], 80), platform: p.platform, tone: "", lang: "en", n: 0, by: "", text, note, from: p.id, ...more });
  function aboutPost(raw, e, p) {
    const text = String(effectiveVariant(p) || ""), w = words(raw), plat = platformIn(raw), asksFor = re => re.test(e);
    if (!w.length || asksFor(/\b(check|review|improve|better|feedback|ready|good|wrong|missing|theek|thik|behtar|acha|achi)\b/)) {
      const checks = checkPost(p), bad = checks.filter(c => !c.ok).length;
      return { text: bad ? plural(bad, "thing", "things") + " to look at in this post." : "Nothing is missing in this post.", rows: [postRow(p)], checks, asks: ["Make it shorter", "Write another first line", ...(p.status === "posted" ? [] : ["Move it to the next free time"])], about: p.id };
    }
    if (p.status !== "posted" && (asksFor(/\b(move|reschedule|schedule|date|slot|free time|time)\b/) || daysIn(e))) return { ...moveAnswer(e, p), about: p.id };
    if (asksFor(/\b(shorter|short|shorten|chhota|chota|kam)\b/)) {
      const t = shortenText(text, p.platform); if (!text.trim()) return { text: "This post has no text to shorten.", rows: [postRow(p)] };
      return charCount(t) < charCount(text) ? { text: "Shorter, with your own words: " + fmtNum(charCount(t)) + " characters instead of " + fmtNum(charCount(text)) + ".", cap: fromPost(p, t, "The post itself is unchanged.", { edit: "short" }), about: p.id } : { text: "This post is already short: " + fmtNum(charCount(text)) + " characters.", rows: [postRow(p)] };
    }
    if (asksFor(/\b(urdu|english|translate)\b/)) return { text: "I cannot translate a post without a language model. I can shorten it, change it for another platform or write another first line.", asks: ["Make it shorter", "Write another first line"], about: p.id, miss: true, setup: true };
    if (plat && LIMITS[plat] && plat !== p.platform) {
      const t = adaptText(text, plat), less = tagsIn(text).length - tagsIn(t).length;
      return { text: "Here it is for " + plat + "." + (less > 0 ? " " + plural(less, "hashtag was", "hashtags were") + " left out." : "") + (charCount(t) < charCount(text) && less <= 0 ? " It was cut to fit." : "") + " The words are yours.", cap: fromPost(p, t, "Saved as a new draft, so the first post stays as it is.", { platform: plat, edit: "adapt" }), about: p.id };
    }
    if (asksFor(/\b(caption|first line|hook|opening|opener|rewrite|another|again|start)\b/)) return { text: "The same post with another first line.", cap: fromPost(p, openWith(text, 0), "The post itself is unchanged.", { edit: "open" }), about: p.id };
    if (asksFor(/\b(reach|saves?|clicks?|results?|did|worked|numbers)\b/)) { const has = p.result_reach || p.result_saves || p.result_clicks;
      return { text: p.status !== "posted" ? "This post is not marked as posted yet, so it has no results." : has ? "Saved results: " + ["reach", "saves", "clicks"].filter(k => p["result_" + k]).map(k => k + " " + fmtNum(p["result_" + k])).join(", ") + "." : "No results are saved for this post yet. Add them in Analytics.", rows: [postRow(p)], links: p.status === "posted" ? [{ l: "Open Analytics", go: page("analytics") }] : [], about: p.id }; }
    return { text: "With this post I can check it, shorten it, change it for another platform, write another first line or move it to another time.", rows: [postRow(p)], asks: ["Check it", "Make it shorter", "Change it for LinkedIn", "Write another first line"], miss: true, about: p.id };
  }

  /* ---------- Which answer fits ---------- */
  const ASKS = [
    ["followers", /\b(followers?|subscribers?|fans?)\b/, 5], ["today", /\b(due|today)\b/, 2], ["plan", /\bplan (my|the|for) (day|today)\b|\b(plan my day|what should i do|start with|first today|what is left|what s left)\b/, 6],
    ["followUps", /\bfollow[- ]?ups?\b|\boutreach due\b|\bbrands? due\b/, 6], ["replies", /\b(repl(y|ies)|unread|unanswered|waiting|inbox|messages?|dms?|comments?)\b/, 3],
    ["best", /\b(best|top|most|highest)\b.*\b(posts?|reels?|videos?|reach|saves?|content|worked)\b|\b(posts?|reels?|content)\b.*\b(best|perform\w*|did well|worked)\b|\bwhat works\b/, 6],
    ["when", /\b(best|right|good) (times?|days?)\b|\b(which|what) (day|days|din)\b.*\bpost\b|\bkis din\b|\bwhen (should|do) (i|we) post\b|\bwhen post\b|\bwhat time\b/, 7], ["slots", /\b(free|open|empty|next) (time|times|slots?)\b|\bslots?\b|\btimes? (is|are) free\b|\bwhen .*\bfree\b/, 8],
    ["posts", /\b(posts?|queue|drafts?|scheduled|planned|tomorrow|overdue|late|ready|in review|calendar|upcoming)\b/, 3], ["contacts", /\b(contacts?|leads?|customers?|pipeline|deals?|crm|qualified|proposals?)\b/, 4],
    ["brands", /\b(brands?|outreach)\b/, 4], ["accounts", /\b(accounts?|connected|connections?)\b/, 3], ["competitors", /\b(competitors?|rivals?)\b/, 5], ["sites", /\b(sites?|websites?|funnels?|landing pages?)\b/, 4],
    ["campaigns", /\b(campaigns?|ads?|budget|spen[dt])\b/, 5], ["results", /\b(reach|engagement|growth|growing|analytics|performance|numbers|stats)\b/, 4],
    ["team", /\b(team|members?|staff|assigned|assignee)\b/, 5], ["saved", /\b(saved|my) (hashtags?|captions?|prompts?|templates?)\b|\bhashtag sets?\b/, 6], ["backup", /\b(last|latest) backup\b|\bback(ed)? ?up (last|when)\b|\bwhen .*\bback(ed)? ?up\b/, 8],
    ["ideas", /\b(ideas?|inspiration)\b|\bwhat (should|can|to) (i |we )?post\b/, 6]
  ];
  const RUN = { followers, today, plan: planDay, followUps, replies, best: bestPosts, when: whenToPost, slots: freeSlots, posts: postsAnswer, contacts: contactsAnswer, brands, accounts: accountsAnswer, competitors: competitorsAnswer, sites: sitesAnswer, campaigns: campaignsAnswer, results, team: teamAnswer, saved: savedAnswer, backup: backupAnswer, ideas: ideasAnswer };
  const HOW = /\b(how (do|can|to|should) ?(i|we|you)?|how to|where (do|can|is|are|to)|can i|is it possible|set ?up|steps to|teach me|i want to|i can ?not|cant|can t|not working)\b/;
  const COUNT = /\bhow many\b|\bhow much\b|\bwhich\b|\bwho\b|\bhow (is|are|did)\b|\blist\b|\bshow\b|\bwhat\b/;
  const CAPTION = /\bcaptions?\b|\b(post|tweet)\b (likho|likh do|likh dein|likhein|bana do|banao)\b|\bhooks? for\b|\b(write|draft|create|generate|likho|likh do)\b.*\b(post|tweet|reel text|text)\b|^ (a |an )?(reel|post|carousel|story|tweet|video) (for|about|ke liye|ke liay) /;
  const REPLY = /\b(write|draft|suggest|prepare|likho|likh do|likh)\b.*\breply\b|\breply (to|write)\b|\breply\b.*\b(likho|likh do|likh|write)\b|\banswer (him|her|them|the first)\b/;
  const MOVE = /\b(move|reschedule|postpone|shift|push back)\b/;

  const ORDER = /^ (please |can you |could you |pls )?(delete|remove|clear|erase|send|publish|approve|cancel|archive|block|mark|bhej do) |\b(delete|send) (karo|kar do|kardo|do|dein|kar dein)\b/;
  /* The chat never deletes or sends, and says so when asked to. */
  function cannotDo(f) {
    const to = /\bbrand|outreach/.test(f) ? ["Open Brand outreach", page("outreach")] : /\bcontact|lead/.test(f) ? ["Open Contacts", page("contacts")] : /\bcomment/.test(f) ? ["Open Comments", page("comments")]
      : /\bwhatsapp/.test(f) ? ["Open WhatsApp", page("whatsapp")] : /\bmessage|repl|dm\b/.test(f) ? ["Open Messages", page("inbox")] : /\bdata|everything\b/.test(f) ? ["Open Privacy and data", { to: "setting", id: "reset-data-btn" }]
      : /\baccount/.test(f) ? ["Open Accounts", page("accounts")] : ["Open the queue", page("queue")];
    return { text: "I do not delete, publish or send anything, so nothing was changed. You can do this on the page itself.", links: [{ l: to[0], go: to[1] }] };
  }
  function dontKnow(q) {
    const near = helpHits(q)[0];
    const asks = ["What is due today?", "Write a caption for a client result", near ? "How do I " + near.h[0][0].toLowerCase() + near.h[0].slice(1) + "?" : "How do I schedule a post?"];
    return { text: "I do not have an answer for that. I can read your posts, messages, contacts and numbers, write caption drafts, and explain this app. Try one of these:", asks, miss: true };
  }
  function answer(q, ctx) {
    const typed = String(q || "").trim(), raw = mend(typed), f = " " + searchFold(raw).replace(/[’']/g, " ").replace(/\s+/g, " ").trim() + " ", e = inEnglish(raw), about = ctx && ctx.post;
    if (about) return aboutPost(typed, e, about);
    if (!raw) return dontKnow("");
    if (/^ (hi|hello|hey|salam|assalam ?o? ?alaikum|aoa|good (morning|evening)|thanks?|thank you|shukriya|ok|okay) ?[.!]* $/.test(f)) return { text: /thank|shukr|ok/.test(f) ? "You are welcome. What next?" : "Hello. Ask about your work, or tell me what to write.", asks: ["What is due today?", "Who is waiting for a reply?", "Write a caption for a wedding reel"] };
    if (/\b(what can (you|u) do|what do you do|who are you|help me|kya kar sakt[aei])\b|^ (help|madad) $/.test(f)) return { text: "I answer from what is saved in this app: posts, messages, follow-ups, contacts, campaigns, followers and competitors. I write caption drafts in English or Roman Urdu, suggest replies, move a post to a free time when you press the button, and explain how things work here. I do not send, publish or delete anything.",
      asks: ["What is due today?", "How many followers do I have?", "Write a caption for a wedding reel", "Which time is free next?"] };
    if (/\b(contact|call|email|reach|need|get|talk to|ask)( the| your| some| omnisocial| customer)* (support|help)[ ?.!]*$/.test(f)) return helpAnswer("report a problem", 0);
    const how = HOW.test(e) || /^ (please )?(add|invite|connect|log|import|export) /.test(e), saved = /\b(my|saved|meri|mera|mere) (hashtags?|captions?|templates?|prompts?)\b/.test(f) && !/\b(write|likho|likh|for)\b/.test(f), wantsCaption = CAPTION.test(f) && !saved;
    if (REPLY.test(e) && !how) { const r = replyTo(typed); if (r) return r; const all = waiting(); return { text: all.length ? "Who should the reply go to? These people are waiting:" : "Nobody is waiting for a reply right now.", rows: all.slice(0, 5).map(strip) }; }
    if (wantsCaption && !(how && !/\b(can|could) (you|i get|i have)\b/.test(f))) {
      if (/\b(best|top|which|how many)\b/.test(f) && !/\bwrite|likh|for a|for my|for our\b/.test(f)) return bestPosts(e);
      const changed = refine(raw, ctx && ctx.last), spec = parseCaption(raw); if (changed && !spec.topic) return changed;
      return spec.topic ? captionReply(spec) : { ...NEED_TOPIC };
    }
    const changed = refine(raw, ctx && ctx.last); if (changed) return changed;
    if (/\bhashtags? (for|about|on|ke liye|ke liay)\b/.test(f) && !saved) return tagsAnswer(raw);
    if (/\btranslate\b|\btarjuma\b/.test(e)) return { text: "I cannot translate a text without a language model. I can write a new caption in English or Roman Urdu.", asks: ["Write a caption for a client result", "Client ke result ke liye caption likho"], miss: true };
    if (/^ (please |can you )?(make (it|this|that) |ise |isko |is ko )?(shorter|short|longer|chhota|chota|formal|funny|in urdu|in roman urdu|in english|another( version| one)?|again)\b.{0,12}$/.test(f)) return { text: "There is no draft in this chat yet. Attach a post, or ask for a caption first.", asks: ["Write a caption for a wedding reel", "Show my drafts"] };
    if (MOVE.test(e) && !how && /\b(posts?|reels?|it|late|overdue|this)\b/.test(e)) return moveAnswer(e, /\b(late|overdue|missed)\b/.test(e) ? null : ctx && ctx.lastPost);
    if (ORDER.test(e) && !how) return cannotDo(e);
    if (/\bcomments? to dms?\b/.test(e) && !COUNT.test(e)) { const h = helpAnswer("comment to dm keyword", 0); if (h) return h; }
    if (how && !/\bhow many\b/.test(e)) { const h = helpAnswer(e, 1.1); if (h) return h; }
    if (/\b(plan|schedule)\b.*\bposts?\b/.test(e) && !COUNT.test(e)) { const h = helpAnswer(e, 1); if (h) return h; }
    const scored = ASKS.map(([k, re, v]) => ({ k, s: re.test(e) ? v : 0 })).filter(x => x.s).sort((a, b) => b.s - a.s);
    if (scored[0]?.k === "today" && daysIn(e) === null && /\bposts?\b/.test(e)) return postsAnswer(e);
    const named = lookUp(typed);
    if (named && (!scored.length || !COUNT.test(e) || scored[0].s < 4)) return named;
    if (scored.length) return RUN[scored[0].k](e);
    if (named) return named;
    const day = daysIn(e); if (day && (words(raw).length < 5 || /\b(what|show|which|plan|planned|have)\b/.test(e))) return postsAnswer(e);
    return helpAnswer(e, 1.9) || dontKnow(e);
  }
  /* The small card on Today shows words only. */
  function plain(q) {
    const r = answer(q, null), bits = [r.text];
    if (r.cap) bits.push(r.cap.text);
    if (r.rows && r.rows.length) bits.push(r.rows.slice(0, 3).map(x => x.t).join(" · "));
    if (r.asks && r.miss) bits.push(r.asks.join(" · "));
    return bits.join(" ");
  }

  /* ---------- A language model, only when the person set one up ---------- */
  function modelSetup() {
    if (!window.OmniCampaigns?.usesLocalModel?.()) return null;
    const c = store.get("sm-ai-dm", {})?.llm || {};
    try {
      const u = new URL(String(c.ollamaUrl || "http://localhost:11434/v1"));
      if (u.protocol !== "http:" || !["localhost", "127.0.0.1"].includes(u.hostname) || u.username || u.password) return null;
      const path = u.pathname.replace(/\/+$/, "").replace(/\/chat\/completions$/, "");
      return path === "/v1" ? { url: u.origin + "/v1/chat/completions", model: String(c.ollamaModel || "llama3.2:3b").slice(0, 80) } : null;
    } catch (e) { return null; }
  }
  /* The model on the person's own server is used only after they turn it on in "How answers are made". */
  const serverOn = () => !!(backend && backend.token) && appPrefs().aiServer === true;
  const model = () => { const m = modelSetup(); return m ? { kind: "local", name: m.model } : serverOn() ? { kind: "server", name: "The model on your server" } : null; };
  async function askServer(prompt) {
    const box = await beFetch("/api/copilot/threads", { method: "POST", body: JSON.stringify({ title: "Assistant", provider: "ollama", context: { assistant: true } }) });
    const out = await beFetch("/api/copilot/threads/" + encodeURIComponent(box.thread.id) + "/messages", { method: "POST", body: JSON.stringify({ content: prompt, action: "chat", save_drafts: false }) });
    const m = out && out.assistant_message, text = String(m?.content || "").trim();
    return text ? { text: sliceChars(text, 3000), model: String(m.model || "the model on your server").slice(0, 80) } : null;
  }
  async function askModel(system, user, signal) {
    const m = modelSetup();
    if (!m) { if (!serverOn()) return null; try { const gone = new Promise(done => signal?.addEventListener("abort", () => done(null), { once: true })); return await Promise.race([askServer(system + "\n\n" + user), gone]); } catch (e) { return null; } }
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), MODEL_WAIT); signal?.addEventListener("abort", () => stop.abort(), { once: true });
    try {
      const r = await fetch(m.url, { method: "POST", headers: { "Content-Type": "application/json" }, signal: stop.signal, credentials: "omit",
        body: JSON.stringify({ model: m.model, temperature: 0.7, max_tokens: 500, messages: [{ role: "system", content: system }, { role: "user", content: user }] }) });
      if (!r.ok) return null;
      const text = String((await r.json())?.choices?.[0]?.message?.content || "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();
      return text ? { text: sliceChars(text, 3000), model: m.model } : null;
    } catch (e) { return null; } finally { clearTimeout(timer); }
  }
  async function modelCaption(spec, signal) {
    const tone = { funny: "funny", formal: "professional", warm: "warm", luxe: "calm and premium" }[spec.tone] || "friendly and plain", rules = "No emojis, no exclamation marks, no invented facts, names, prices or numbers. Use [brackets] for facts you do not know." + (appPrefs().ai?.brand === false ? "" : " " + brandNote());
    const r = await (spec.from ? askModel("You edit a social media post. Reply with the new post text only. Keep the facts and the language. " + rules,
        "Task: " + ({ short: "make it shorter", adapt: "change it for " + spec.platform, open: "write another first line and keep the rest" }[spec.edit] || "improve it") + "\nPlatform: " + spec.platform + "\nPost:\n" + sliceChars(String(spec.base || spec.text || ""), 3000), signal)
      : askModel("You write social media captions. Reply with the caption only: a first line that hooks, a short body, one call to action, then " + (TAG_MAX[spec.platform] ?? 5) + " hashtags. " + rules,
        "Topic: " + spec.topic + "\nPlatform: " + (spec.platform || "any") + "\nTone: " + tone
        + "\nLanguage: " + (spec.lang === "ur" ? "Roman Urdu (Urdu in Latin letters)" : "English") + "\nLength: " + (spec.short ? "very short" : "under 80 words") + (spec.n ? "\nWrite a different version from the last one." : ""), signal));
    return r && { text: sliceChars(r.text, LIMITS[spec.platform] || 2200), by: r.model };
  }
  async function modelAnswer(q, signal, post) {
    const r = await askModel("You are a helper inside OmniSocial, an app for planning social media posts. Answer in under 90 words, plainly. You cannot see the user's data and cannot press buttons, so never claim to have done something. If you are not sure, say so.",
      String(q).slice(0, 1500) + (post ? "\n\nThe post it is about (" + post.platform + "):\n" + sliceChars(String(effectiveVariant(post) || ""), 3000) : ""), signal);
    return r && { text: r.text, by: r.model };
  }

  window.OmniAnswers = Object.freeze({ answer, plain, open, campaignStatus, writeCaption, captionReply, modelCaption, modelAnswer, modelName: () => model()?.name || "", model, askServer, desk, nextSlot, checkPost, shortenText, adaptText, openWith, campRow, waiting,
    helpTopics: () => HELP.map(h => ({ title: h[0], words: h[1], go: h[4] })) });
})();

/* ---------- The AI assistant page ----------
   Chats are kept in this browser under sm-ai-chats, one list for each workspace, and are part of the backup. */
(() => {
  "use strict";
  const A = window.OmniAnswers, MAX_CHATS = 60, MAX_MSGS = 200, MAX_TEXT = 4000;
  const $ = id => document.getElementById(id), root = $("s-assistant");
  if (!A || !root) return;
  const svg = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    side: svg('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>'), add: svg('<path d="M12 5v14M5 12h14"/>'), send: svg('<path d="M12 19V5M6 11l6-6 6 6"/>'), stop: svg('<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/>'),
    clip: svg('<path d="m20 11-8.5 8.5a5 5 0 0 1-7-7L13 4a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4L14.5 7"/>'), copy: svg('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 9V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h3"/>'),
    edit: svg('<path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/>'), again: svg('<path d="M4 12a8 8 0 0 1 14-5.3L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15M4 20v-5h5"/>'), x: svg('<path d="m6 6 12 12M18 6 6 18"/>'), find: svg('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>'), back: svg('<path d="m14 6-6 6 6 6"/>'),
    ok: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>'), fix: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 8v5M12 16h.01"/>'), day: svg('<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>'), ad: svg('<path d="M4 10v4a1 1 0 0 0 1 1h3l8 4V5L8 9H5a1 1 0 0 0-1 1ZM19.5 10a3 3 0 0 1 0 4"/>'),
    plan: svg('<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>'), pen: svg('<path d="M4 20h16M6 16l9.5-9.5a2 2 0 0 1 2.8 2.8L9 18.5H6z"/>'), up: svg('<path d="M4 17 10 11l4 4 6-7M15 8h5v5"/>'), people: svg('<circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0M16 5a3.5 3.5 0 0 1 0 6.5M17.5 14.5A6 6 0 0 1 21 20"/>')
  };
  const cut = (t, n) => { const s = String(t || "").replace(/\s+/g, " ").trim(); return s.length > n ? sliceChars(s, n - 1).trim() + "…" : s; };
  const day = ds => validDate(ds) ? new Date(ds + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }) : "";
  const when = (ds, time) => day(ds) + (time ? ", " + clockText(time) : "");
  const near = (ds, time) => { const n = Math.round((Date.parse(ds) - Date.parse(todayInTz())) / 864e5), d = n === 0 ? "today" : n === 1 ? "tomorrow" : day(ds); return d + (time ? ", " + clockText(time) : ""); };
  const narrow = () => innerWidth <= 1100;
  const active = () => root.classList.contains("active");
  const postOf = id => posts.find(p => String(p.id) === String(id)) || null;
  const talkOf = (id, kind) => kind === "wa" ? waChats().find(t => String(t.id) === String(id)) : inbox.find(x => String(x.id) === String(id));

  /* ---------- Saved chats ---------- */
  function load() {
    const v = store.get("sm-ai-chats", []);
    const rows = Array.isArray(v) ? v.filter(c => c && typeof c === "object" && Array.isArray(c.msgs)).map(c => ({ ...c, id: numId(c.id) || uid(), msgs: c.msgs.filter(m => m && typeof m === "object" && !m.wait) })) : [];
    /* Two older sample answers held made-up counts: they get the real ones. */
    rows.forEach(c => c.msgs.forEach((m, i) => { if (/^(2 posts are ready: the Instagram reel at 19:00|Start with the overdue Instagram reel, then review)/.test(m.text || "")) c.msgs[i] = pack(A.answer(c.msgs[i - 1]?.text || c.title, null)); }));
    return rows;
  }
  /* An answer as it is saved: plain data, without empty parts */
  function pack(r) { const o = { role: "ai", at: Date.now() }; Object.keys(r).forEach(k => { if (r[k] !== undefined && r[k] !== null && !(Array.isArray(r[k]) && !r[k].length)) o[k] = r[k]; }); return JSON.parse(JSON.stringify(o)); }
  let chats = load(), openId = null, histOpen = false, search = "", attached = null, editing = -1, busy = null, fresh = new Set();
  try { openId = Number(sessionStorage.getItem("aa-open")) || null; } catch (e) { /* the page starts on the start view */ }
  if (!chats.some(c => c.id === openId)) openId = null;
  const chat = () => chats.find(c => c.id === openId) || null;
  const save = () => store.set("sm-ai-chats", chats.slice(0, MAX_CHATS).map(c => ({ ...c, msgs: c.msgs.filter(m => !m.wait).slice(-MAX_MSGS) })));
  function show(id) { openId = id; editing = -1; histOpen = false; try { id ? sessionStorage.setItem("aa-open", id) : sessionStorage.removeItem("aa-open"); } catch (e) { /* only this tab forgets it */ } }
  const chatTime = c => Number(c.at) || Number(c.msgs[c.msgs.length - 1]?.at) || (c.id > 1e12 ? c.id : 0);

  /* ---------- The frame of the page: built once, so the text being typed is never lost ---------- */
  root.innerHTML = `<div class="aa-top"><button type="button" class="aa-icon" id="aa-hist-toggle" aria-controls="aa-hist" aria-expanded="false" data-aa="hist"></button>
      <div class="aa-title"><h2 class="pagetitle">AI assistant</h2><p class="sub" id="aa-name" hidden></p></div>
      <button type="button" class="ghost" id="chat-new" data-aa="new">${ICON.add}<span>New chat</span></button></div>
    <div class="aa-shell" id="aa-shell">
      <div class="aa-hist" id="aa-hist" role="complementary" aria-label="Chat history">
        <div class="aa-hist-top"><button type="button" class="chat-back aa-icon" data-aa="hist" aria-label="Back to the chat" title="Back">${ICON.back}</button><h3>History</h3></div>
        <label class="aa-find"><span class="sr-only">Search in history</span>${ICON.find}<input type="search" id="aa-find" placeholder="Search history" autocomplete="off"></label>
        <div id="chat-history"></div></div>
      <div class="aa-main">
        <div id="chat-messages" class="aa-msgs" role="log" aria-live="polite" aria-label="Conversation" hidden></div>
        <div class="aa-dock"><form class="aa-box" id="aa-form"><div id="aa-clip" hidden></div>
          <label class="sr-only" for="chat-input">Message the AI assistant</label><textarea id="chat-input" rows="1" maxlength="${MAX_TEXT}" enterkeyhint="send" placeholder="Ask about your work, or say what to write"></textarea>
          <div class="aa-tools"><button type="button" class="aa-quiet" data-aa="attach" aria-label="Attach a post">${ICON.clip}<span>Attach a post</span></button><span id="aa-count" aria-live="polite"></span>
            <button type="submit" class="btn aa-send" id="chat-send"></button></div></form>
          <p class="aa-note"><span id="aa-note"></span> <button type="button" class="plain" data-aa="about">How answers are made</button></p></div>
        <div id="chat-suggest" class="aa-asks" role="group" aria-label="Questions to start with"></div>
        <div id="aa-start"></div>
      </div></div>`;
  const input = $("chat-input"), box = $("chat-messages"), hist = $("chat-history"), start = $("aa-start");

  /* ---------- Pieces of an answer ---------- */
  const btn = (act, label, more, cls) => `<button type="button" class="${cls || "ghost small"}" data-aa="${act}"${more || ""}>${esc(label)}</button>`;
  const status = p => { const late = isOverduePost(p), k = late ? "late" : p.status; return `<span class="v-status ${esc(k)}">${late ? "Late" : esc(STATUS_LABEL[p.status] || "")}</span>`; };
  const menu = (label, items) => `<div class="acts aa-more"><button type="button" class="aa-icon" aria-haspopup="menu" aria-expanded="false" aria-label="${esc(label)}" title="More" data-act="toggleMore" data-ev="click" data-args='["$this",0]'><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="19" cy="12" r="1.7" fill="currentColor"/></svg></button><div class="more-menu" role="menu" hidden>${items.filter(Boolean).map(i => `<button type="button" role="menuitem"${i[3] ? ' class="danger"' : ""} data-aa="${i[1]}"${i[2] || ""}>${esc(i[0])}</button>`).join("")}</div></div>`;
  const rowBox = (j, pic, title, meta, side, state) => `<li class="v-row aa-row${side && side.includes("aa-more") ? " tall" : ""}"><button type="button" class="aa-open" data-aa="row" data-j="${j}">${pic}<span class="v-row-main"><span class="v-title">${esc(title)}${state ? ` <small>${esc(state)}</small>` : ""}</span>${meta ? `<span class="v-meta">${esc(meta)}</span>` : ""}</span></button>${side || ""}</li>`;
  const plainRow = (r, j, pic, side) => r.go ? rowBox(j, pic || "", r.t, r.s, side) : `<li class="v-row aa-row"><span class="aa-open">${pic || ""}<span class="v-row-main"><span class="v-title">${esc(r.t)}</span>${r.s ? `<span class="v-meta">${esc(r.s)}</span>` : ""}</span></span>${side || ""}</li>`;
  const iconPic = i => `<span class="aa-pic" aria-hidden="true">${i}</span>`;
  const numSide = r => r.n ? `<span class="aa-fig"><b>${esc(r.n)}</b>${r.nl ? `<small>${esc(r.nl)}</small>` : ""}</span>` : "";
  const moveBtn = (p, r) => { const s = r && r.date ? { date: r.date, time: r.time } : A.nextSlot(p); return s ? btn("move", "Move to " + near(s.date, s.time), ` data-id="${numId(p.id)}" data-date="${esc(s.date)}" data-time="${esc(s.time)}"`) : ""; };
  function postRowHTML(r, j, m) {
    const p = postOf(r.id); if (!p) return `<li class="v-row aa-row"><span class="aa-open">${iconPic(ICON.x)}<span class="v-row-main"><span class="v-title">${esc(r.t)}</span><span class="v-meta">This post was deleted</span></span></span></li>`;
    const n = ` data-id="${numId(p.id)}"`, mine = !p.workspace_id && p.status !== "posted", dueNow = p.status === "ready" && p.date && p.date <= karachiDate();
    const act = r.n || m.steps ? "" : mine && (r.act === "move" || isOverduePost(p)) ? moveBtn(p, r) : dueNow ? btn("post-now", "Post now", n) : "";
    return rowBox(j, window.OmniPostParts.tile(p), cut(effectiveVariant(p), innerWidth > 760 ? 140 : 66) || "No text yet", [p.platform, p.date ? when(p.date, p.time) : "No date", r.n ? r.s : ""].filter(Boolean).join(" · "),
      (r.n ? numSide(r) : status(p)) + act + menu("More for this post", [["Check this post", "check", n], ["Copy caption", "copy-post", n], p.status !== "posted" && act.indexOf('"post-now"') < 0 && ["Post now", "post-now", n], mine && act.indexOf('"move"') < 0 && ["Move to the next free time", "move", n]]));
  }
  function personRowHTML(r, j, m) {
    const x = talkOf(r.id, r.kind), name = r.t.split(":")[0]; if (!x) return plainRow({ t: r.t, s: "This conversation was deleted" }, j, faceChip(name, "", ""));
    const wa = r.kind === "wa", text = wa ? x.inbound?.[x.inbound.length - 1] || "New message" : x.message, open = wa ? x.unread : (x.status === "new" || x.status === "read") && !x.reply;
    const state = wa ? (x.unread ? "Unread" : "") : INBOX_LABEL[x.status] || "";
    return rowBox(j, faceChip(name, wa ? "WhatsApp" : x.platform, ""), name, cut(text, m.reply ? 400 : innerWidth > 760 ? 120 : 64), open && !m.reply ? btn("reply", "Reply", ` data-id="${esc(r.id)}" data-kind="${esc(r.kind)}" aria-label="${esc("Reply, " + name)}"`) : "", state);
  }
  function rowHTML(r, j, m) {
    if (!r || typeof r !== "object") return "";
    if (m.steps) return rowBox(j, r.k === "post" && postOf(r.id) ? window.OmniPostParts.tile(postOf(r.id), "s") : r.k === "person" || r.k === "brand" || r.k === "contact" || r.k === "later" ? faceChip(String(r.k === "person" ? r.s.replace(/^First: /, "") : r.t.replace(/^\d+\. Follow up /, "")).split(":")[0], "", "") : iconPic(r.k === "camp" ? ICON.ad : ICON.pen), r.t, r.s);
    if (r.k === "post") return postRowHTML(r, j, m);
    if (r.k === "person") return personRowHTML(r, j, m);
    if (r.k === "brand") { const o = outreach.find(x => x.id === r.id), late = o && isDue(o); return plainRow(o ? r : { t: r.t, s: "This brand was deleted" }, j, faceChip(r.t.replace(/^Follow up /, ""), "", ""), late ? btn("row", "Open message", ` data-j="${j}"`) : ""); }
    if (r.k === "contact" || r.k === "later" || r.k === "member") return plainRow(r, j, faceChip(r.t.replace(/^Follow up /, ""), r.k === "later" ? "WhatsApp" : "", ""));
    if (r.k === "camp") { const c = store.get("sm-campaigns", []).find(x => x && x.id === r.id), now = c ? A.campRow(c) : { t: r.t, s: "This campaign was deleted" }; return plainRow(now, j, iconPic(ICON.ad), c && c.status === "running" ? btn("row", "Add results", ` data-j="${j}"`) : ""); }
    if (r.k === "acc") return plainRow({ t: r.l || r.t, s: r.s, go: r.go }, j, `<span class="aa-pic aa-mark">${platChip(r.p || "")}</span>`, numSide(r));
    if (r.k === "slot") return plainRow(r, j, iconPic(ICON.day), btn("row", "Write a post", ` data-j="${j}"`));
    return plainRow(r, j, "", r.copy ? btn("copy-row", "Copy", ` data-j="${j}"`) : "");
  }
  function lineSVG(v) {
    if (!Array.isArray(v) || v.length < 3) return "";
    const lo = Math.min(...v), hi = Math.max(...v), W = 200, H = 48, y = n => hi === lo ? H / 2 : H - 6 - (n - lo) / (hi - lo) * (H - 12), pts = v.map((n, i) => [Math.round(4 + i / (v.length - 1) * (W - 12)), Math.round(y(n) * 10) / 10]), end = pts[pts.length - 1];
    return `<span class="aa-trend"><svg class="aa-line" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><polyline points="${pts.map(p => p.join(",")).join(" ")}"/><circle cx="${end[0]}" cy="${end[1]}" r="4"/></svg><small>Last 90 days</small></span>`;
  }
  const numHTML = n => `<div class="aa-num" aria-hidden="true"><div><b>${esc(n.n)}</b><span>${esc(n.l)}</span>${n.d ? `<span class="aa-delta ${n.up > 0 ? "up" : n.up < 0 ? "down" : ""}">${esc(n.d)}</span>` : ""}</div>${lineSVG(n.pts)}</div>${n.note ? `<p class="aa-foot">${esc(n.note)}</p>` : ""}`;
  const checksHTML = c => `<ul class="aa-checks">${c.map(x => `<li class="${x.ok ? "aa-good" : "aa-bad"}">${x.ok ? ICON.ok : ICON.fix}<span><span class="sr-only">${x.ok ? "Good: " : "To fix: "}</span>${esc(x.t)}</span></li>`).join("")}</ul>`;
  function capHTML(m, i) {
    const c = m.cap, plats = Object.keys(LIMITS), saved = c.saved && postOf(c.saved), by = m.by || c.by, limit = LIMITS[c.platform], over = limit && charCount(c.text) > limit;
    const foot = [c.note, by ? "Written by " + by + ". Check it before you use it" : c.from ? "" : "Built from writing patterns"].filter(Boolean).join(". ").replace(/\.\. /g, ". ");
    return `<div class="aa-cap"><div class="aa-cap-top">${c.platform ? `<span class="aa-mark">${platChip(c.platform)}</span>` : ""}<label class="sr-only" for="aa-plat-${i}">Platform of this draft</label><select id="aa-plat-${i}" data-aa-plat>${c.platform ? "" : '<option value="">Choose a platform</option>'}${plats.map(n => `<option${n === c.platform ? " selected" : ""}>${esc(n)}</option>`).join("")}</select>
        <span class="aa-chars${over ? " over" : ""}">${fmtNum(charCount(c.text))}${limit ? " of " + fmtNum(limit) : ""}</span></div>
      <label class="sr-only" for="aa-cap-${i}">Caption draft</label><textarea id="aa-cap-${i}" data-aa-cap rows="4" spellcheck="true">${esc(c.text)}</textarea>
      ${foot ? `<p class="aa-foot">${esc(foot)}</p>` : ""}
      <div class="aa-acts">${saved ? btn("open-saved", "Open the draft", ` data-id="${numId(saved.id)}"`) + '<span class="v-status draft">Saved in drafts</span>' : btn("save-cap", "Save as draft")}${!c.from || c.edit === "open" ? btn("cap", "Another version", ' data-do="again"', "aa-quiet") : ""}
        ${menu("More for this draft", [["Copy", "copy-cap"], ["Open in Write a post", "use-cap"], !c.short && c.edit !== "short" && ["Make it shorter", "cap", ' data-do="short"'], !c.from && [c.lang === "ur" ? "In English" : "In Roman Urdu", "cap", ` data-do="${c.lang === "ur" ? "en" : "ur"}"`]])}</div></div>`;
  }
  const replyHTML = (m, i) => { const r = m.reply; return !r.text ? `<p class="aa-foot">${esc(r.note || "No reply was written")}</p>` : `<div class="aa-cap"><label class="sr-only" for="aa-reply-${i}">Reply draft</label><textarea id="aa-reply-${i}" data-aa-reply rows="3" spellcheck="true">${esc(r.text)}</textarea>${r.note ? `<p class="aa-foot">${esc(r.note)}</p>` : ""}<div class="aa-acts">${btn("use-reply", "Open the chat with this reply")}${btn("copy-reply", "Copy", "", "aa-quiet")}</div></div>`; };
  const clipHTML = (p, text) => `<span class="aa-clip">${p ? window.OmniPostParts.tile(p, "s") : ""}<span>${esc(p ? cut(effectiveVariant(p), 60) || p.platform + " post" : text || "A post that was deleted")}</span></span>`;
  const clock = ms => { const d = new Date(ms); return clockText(String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0")); };

  function msgHTML(m, i, list) {
    const last = i === list.length - 1, prev = list[i - 1], dayOf = x => x && x.at ? localDate(new Date(x.at)) : "", line = dayOf(m) && dayOf(m) !== dayOf(prev) && (i || dayOf(m) !== localDate()) ? `<p class="aa-day">${esc(dayOf(m) === localDate() ? "Today" : day(dayOf(m)) + ", " + clock(m.at))}</p>` : "";
    if (m.role === "user") {
      const clip = m.post ? clipHTML(postOf(m.post), m.postText) : "", t = String(m.text || ""), long = t.length > 900 || t.split("\n").length > 14;
      if (editing === i) return line + `<form class="aa-edit" data-aa-form>${clip}<label class="sr-only" for="aa-edit">Change your message</label><textarea id="aa-edit" rows="2" maxlength="${MAX_TEXT}">${esc(t)}</textarea><div class="aa-acts"><button type="submit" class="btn small">Send again</button>${btn("edit-off", "Cancel", "", "aa-quiet")}</div></form>`;
      return line + `<div class="aa-you">${clip}${t ? `<p class="aa-said">${esc(long && !m.full ? sliceChars(t.split("\n").slice(0, 10).join("\n"), 600).trim() + "…" : t)}</p>` : ""}${long ? btn("full", m.full ? "Show less" : "Show all", "", "plain") : ""}</div>
        ${t ? menu("More for this message", [["Copy", "copy-msg"], !busy && ["Edit and send again", "edit"]]) : ""}`;
    }
    const rows = Array.isArray(m.rows) ? m.rows : [], links = (Array.isArray(m.links) ? m.links : []).slice(0, 3), asks = last && Array.isArray(m.asks) ? m.asks.slice(0, 4) : [], c = m.cap && typeof m.cap === "object" ? m.cap : null;
    if (m.wait) return line + `<p class="aa-text aa-wait">${esc(m.text)}</p>`;
    return line + `<p class="${m.num ? "sr-only" : "aa-text"}">${esc(m.text)}</p>${m.num ? numHTML(m.num) : ""}${rows.length ? `<ul class="v-rows aa-rows">${rows.map((r, j) => rowHTML(r, j, m)).join("")}</ul>` : ""}${m.reply ? replyHTML(m, i) : ""}${Array.isArray(m.checks) ? checksHTML(m.checks) : ""}${c ? capHTML(m, i) : ""}
      ${links.length ? `<div class="aa-acts">${links.map((l, k) => `<button type="button" class="${k ? "aa-quiet" : "ghost small"}" data-aa="link" data-j="${k}">${esc(l.l)}</button>`).join("")}</div>` : ""}
      ${m.offer ? `<p class="aa-foot">A language model on your computer can write freer captions. ${btn("setup", "Set up a model", "", "plain")}</p>` : ""}
      ${asks.length ? `<div class="aa-asks">${asks.map((a, k) => `<button type="button" class="aa-ask" data-aa="ask" data-j="${k}">${esc(a)}</button>`).join("")}</div>` : ""}
      ${m.by && !c ? `<p class="aa-foot">Written by ${esc(m.by)}. It cannot see your work, so check it</p>` : ""}
      <div class="aa-hand">${btnIcon("copy-msg", "Copy answer", ICON.copy)}${last && !busy ? btnIcon("again", "Ask again", ICON.again) : ""}</div>`;
  }
  function btnIcon(act, label, icon) { return `<button type="button" class="aa-icon" data-aa="${act}" aria-label="${esc(label)}" title="${esc(label)}">${icon}</button>`; }

  /* ---------- Drawing ---------- */
  function paintMsgs() {
    const c = chat(), list = c ? c.msgs : [];
    while (box.children.length > list.length) box.lastElementChild.remove();
    list.forEach((m, i) => {
      const html = msgHTML(m, i, list); let el = box.children[i];
      if (!el) { el = document.createElement("div"); box.append(el); } else if (el.aaHTML === html && el.aaMsg === m) return;
      el.className = "aa-msg " + (m.role === "user" ? "you" : "bot"); el.dataset.m = i; el.aaMsg = m; el.aaHTML = html; el.innerHTML = html;
      el.querySelectorAll("textarea").forEach(grow);
      if (fresh.has(m)) { fresh.delete(m); enter(el); }
    });
  }
  const still = () => /^(?:less|off|reduce)$/.test(document.documentElement.dataset.motion || "") || matchMedia("(prefers-reduced-motion: reduce)").matches;
  function enter(el) { if (!still() && el.animate) el.animate([{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: 200, easing: "cubic-bezier(0.22,1,0.36,1)" }); }
  function grow(t) { t.style.setProperty("height", "auto"); t.style.setProperty("height", Math.min(t.scrollHeight + 2, t === input ? 200 : 420) + "px"); }

  function frameHTML(p, today) {
    const late = isOverduePost(p), tile = window.OmniPostParts.tile(p, "l"), text = cut(effectiveVariant(p), 110), n = ` data-id="${numId(p.id)}"`, mine = !p.workspace_id;
    const tag = late ? '<span class="v-status late">Late</span>' : `<span class="aa-when">${p.date === today ? "Today" : p.date === addDaysISO(today, 1) ? "Tomorrow" : esc(day(p.date))}</span>`;
    const s = late && mine ? A.nextSlot(p) : null;
    return `<li class="v-tile aa-frame"><button type="button" class="v-pic tall" data-aa="post"${n} data-fkey="aa-f-${numId(p.id)}" aria-label="${esc("Open " + p.platform + " post, " + (late ? "late, " : "") + when(p.date, p.time) + ": " + cut(text, 60))}">${tile}${tile.includes(" no-pic") ? `<span class="aa-frame-text">${esc(text || "No text yet")}</span>` : `<span class="aa-corner">${platChip(p.platform)}</span>`}</button>
      <p class="aa-frame-line">${tag}<span>${late ? esc(when(p.date, p.time)) : esc(p.time ? clockText(p.time) : "No time")}</span></p>
      ${s ? btn("move", "Move to " + (s.date === today ? clockText(s.time) : near(s.date)), `${n} data-date="${esc(s.date)}" data-time="${esc(s.time)}" title="${esc(when(s.date, s.time))}"`) : !late && p.date === today ? (p.status === "ready" ? btn("post-now", "Post now", n) : `<span class="v-status ${esc(p.status)}">${esc(STATUS_LABEL[p.status])}</span>`) : ""}</li>`;
  }
  let startRows = [];
  const startRow = (r, pic, title, sub, label, act) => { const j = startRows.push(r) - 1; return `<li class="v-row aa-row"><button type="button" class="aa-open" data-aa="start-row" data-j="${j}" data-fkey="aa-s-${esc(r.k + r.id)}">${pic}<span class="v-row-main"><span class="v-title">${esc(title)}</span><span class="v-meta">${esc(sub)}</span></span></button>${label ? btn(act || "start-row", label, ` data-j="${j}" aria-label="${esc(label + ", " + title)}"`) : ""}</li>`; };
  function paintStart() {
    const d = A.desk(), due = [...d.late, ...d.now], frames = [...due, ...d.next].slice(0, 5), next = d.follow.length + d.quiet.length; startRows = [];
    const drafts = posts.filter(p => p.status === "draft").length, rated = posts.some(p => p.status === "posted" && Number(p.result_reach) > 0);
    const asks = [["plan", "Plan my day"], drafts ? ["pen", "Show my " + (drafts === 1 ? "draft" : fmtNum(drafts) + " drafts"), "Show my drafts"] : ["pen", "Give me post ideas"], ["pen", "Write a caption"], rated ? ["up", "Which posts did best?"] : ["day", "Which time is free next?"]];
    const sug = asks.map(a => `<button type="button" class="aa-ask" data-aa="say" data-q="${esc(a[2] || a[1])}">${ICON[a[0]]}<span>${esc(a[1])}</span></button>`).join("");
    if ($("chat-suggest").aaHTML !== sug) $("chat-suggest").innerHTML = $("chat-suggest").aaHTML = sug;
    const count = [d.late.length && d.late.length + " late", d.now.length && d.now.length + " due today"].filter(Boolean).join(", ");
    const people = d.people.length ? d.people : d.seen;
    const html = !posts.length && !people.length && !next ? `<div class="empty"><b>Your day shows up here</b>Posts, people who wait for a reply and follow-ups appear as soon as you add them.<div class="emptyact"><button type="button" class="ghost" data-aa="go" data-to="composer">Write a post</button></div></div>`
      : `${frames.length ? `<section class="aa-part"><div class="aa-head"><h3>${due.length ? "Posts for today" : "Next posts"}</h3><span>${esc(count || "Nothing is due today")}</span>${btn("go", "Open the queue", ' data-to="queue"', "plain")}</div><ul class="aa-sheet">${frames.map(p => frameHTML(p, d.today)).join("")}</ul></section>`
        : `<section class="aa-part"><div class="aa-head"><h3>Next posts</h3></div><p class="aa-none">No post has a date yet. ${btn("go", "Write a post", ' data-to="composer"', "plain")}</p></section>`}
      <div class="aa-cols">${people.length ? `<section class="aa-part"><div class="aa-head"><h3>Waiting for a reply</h3><span>${d.people.length ? fmtNum(d.people.length) + " unread" : "Seen, not answered"}</span>${people.length > 3 ? btn("say", "Show all", ' data-q="Who is waiting for a reply?"', "plain") : ""}</div><ul class="v-rows aa-rows">${people.slice(0, 3).map(r => { const x = talkOf(r.id, r.kind), name = r.t.split(":")[0]; return startRow(r, faceChip(name, r.kind === "wa" ? "WhatsApp" : x?.platform, ""), name, cut(r.kind === "wa" ? x?.inbound?.[x.inbound.length - 1] : x?.message, innerWidth > 760 ? 90 : 64), "Reply", "start-reply"); }).join("")}</ul></section>` : ""}
      ${next ? `<section class="aa-part"><div class="aa-head"><h3>Follow up</h3><span>${esc([d.follow.length && plural(d.follow.length, "person", "people"), d.quiet.length && plural(d.quiet.length, "campaign", "campaigns")].filter(Boolean).join(", "))}</span></div><ul class="v-rows aa-rows">${d.follow.slice(0, d.quiet.length ? 2 : 3).map(r => startRow(r, faceChip(r.t, r.k === "later" ? "WhatsApp" : "", ""), r.t, r.s, r.k === "contact" ? "" : "Message")).join("")}${d.quiet.slice(0, d.follow.length > 1 ? 1 : 3 - d.follow.length).map(c => { const last = (c.log || []).map(l => l.date).filter(validDate).sort().pop(); return startRow({ k: "camp", id: c.id, go: { to: "camp", id: c.id } }, iconPic(ICON.ad), c.name || "Campaign", last ? "No new results since " + day(last) : "Running, no results yet", "Add results"); }).join("")}</ul></section>` : ""}</div>`;
    if (start.aaHTML !== html) preserveFocus(() => { start.innerHTML = start.aaHTML = html; });
  }

  function paintHist() {
    const f = searchFold(search).trim(), today = karachiDate(), hit = c => !f || searchFold(c.title || "").includes(f) || c.msgs.some(m => searchFold(m.text || "").includes(f) || (m.cap && searchFold(m.cap.text || "").includes(f)));
    const group = c => { const t = chatTime(c); if (!t) return "Older"; const n = Math.round((Date.parse(localDate() + "T00:00:00Z") - Date.parse(localDate(new Date(t)) + "T00:00:00Z")) / 864e5); return n <= 0 ? "Today" : n === 1 ? "Yesterday" : n < 8 ? "Last 7 days" : "Older"; };
    const list = chats.filter(hit), names = ["Today", "Yesterday", "Last 7 days", "Older"];
    const html = !list.length ? `<p class="aa-none">${f ? "No chat has these words" : "Your chats are kept here"}</p>` : names.map(g => { const cs = list.filter(c => group(c) === g); return cs.length ? `<h4>${names.length && list.every(c => group(c) === "Older") ? "Chats" : g}</h4><ul>${cs.map(c => `<li class="aa-chat${c.id === openId ? " on" : ""}"><button type="button" class="aa-chat-open" data-aa="open" data-id="${numId(c.id)}" data-fkey="aa-c-${numId(c.id)}"${c.id === openId ? ' aria-current="true"' : ""} title="${esc(c.title || "New chat")}">${esc(c.title || "New chat")}</button>${menu("More for " + (c.title || "this chat"), [["Rename", "rename", ` data-id="${numId(c.id)}"`], ["Delete", "delete", ` data-id="${numId(c.id)}"`, 1]])}</li>`).join("")}</ul>` : ""; }).join("")
      + (chats.length >= MAX_CHATS && !f ? `<p class="aa-none">The newest ${MAX_CHATS} chats are kept</p>` : "");
    if (hist.aaHTML !== html) preserveFocus(() => { hist.innerHTML = hist.aaHTML = html; });
  }
  const folded = () => store.get("sm-chat-collapsed", store.get("wt-chat-collapsed", false)) === true;
  const histShown = () => chats.length > 0 && (narrow() ? histOpen : !folded());
  function paintFrame() {
    const on = histShown(), talking = !!(chat() && chat().msgs.length), t = $("aa-hist-toggle"), label = on ? "Hide history" : "Show history";
    root.classList.toggle("aa-hist-on", on); root.classList.toggle("aa-talk", talking); root.classList.toggle("aa-new", !chats.length);
    t.hidden = !chats.length; t.innerHTML = ICON.side; t.setAttribute("aria-expanded", String(on)); t.setAttribute("aria-label", label); t.title = label;
    $("aa-hist").hidden = !on; box.hidden = !talking; start.hidden = $("chat-suggest").hidden = talking; $("chat-new").hidden = $("aa-name").hidden = !talking; $("aa-name").textContent = talking ? chat().title || "" : "";
    const m = A.model(); $("aa-note").textContent = !m ? "Answers come from the work saved in this browser. Nothing is sent." : m.kind === "local" ? m.name + " on this computer gets what you type, a post you attach and a message you answer." : m.name + " gets what you type and a post you attach.";
    paintSend(); paintClip();
  }
  function paintSend() {
    const b = $("chat-send"), stop = !!busy, empty = !input.value.trim() && !attached, label = stop ? "Stop" : "Send";
    if (b.dataset.k !== label) { b.dataset.k = label; b.innerHTML = stop ? ICON.stop : ICON.send; b.setAttribute("aria-label", label); b.title = label; }
    b.classList.toggle("idle", !stop && empty); const n = input.value.length; $("aa-count").textContent = n > MAX_TEXT * .85 ? fmtNum(n) + " of " + fmtNum(MAX_TEXT) : "";
  }
  function paintClip() {
    const c = $("aa-clip"), p = attached && postOf(attached); if (attached && !p) attached = null; c.hidden = !p;
    const html = p ? clipHTML(p) + btnIcon("unclip", "Remove the attached post", ICON.x) : ""; if (c.aaHTML !== html) c.innerHTML = c.aaHTML = html;
    input.placeholder = p ? "Check it, shorten it, or name another platform" : chat() ? "Ask, or say what to change" : innerWidth > 760 ? "Ask about your work, or say what to write" : "Ask, or say what to write";
  }
  function render() {
    if (!chats.some(c => c.id === openId)) openId = null;
    paintFrame(); paintHist(); if (chat()) paintMsgs(); else { box.replaceChildren(); paintStart(); }
  }
  /* Anything pressed here or in a window above it can change a post or a message, so the page is compared again. */
  let later = 0; const refresh = () => { clearTimeout(later); later = setTimeout(() => { if (active() && !document.querySelector("dialog[open]")) render(); }, 350); };
  document.addEventListener("click", () => { if (active()) refresh(); });

  /* ---------- Movement: the page is always in its final state, only the difference is played ---------- */
  function glide(change) {
    const els = [root.querySelector(".aa-main"), root.querySelector(".aa-dock")], was = els.map(e => e.getBoundingClientRect()); change(); if (still() || !els[0].animate) return;
    const now = els.map(e => e.getBoundingClientRect()), ease = { duration: 200, easing: "cubic-bezier(0.22,1,0.36,1)" }, dx = was[0].left - now[0].left, dy = was[1].top - now[1].top;
    if (Math.abs(dx) > 2 && now[0].width) els[0].animate([{ transform: `translateX(${dx}px)` }, { transform: "none" }], ease);
    if (Math.abs(dy) > 8 && Math.abs(dx) <= 2 && now[1].width && was[1].width) els[1].animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], ease);
    const h = $("aa-hist"); if (!h.hidden && (dx || narrow())) h.animate([{ opacity: 0, transform: "translateX(-16px)" }, { opacity: 1, transform: "none" }], ease);
  }
  function toLast(el) { const m = el || box.lastElementChild; if (!m) return; const q = m.classList.contains("bot") && m.previousElementSibling ? m.previousElementSibling : m, y = q.getBoundingClientRect().top + scrollY - 88; window.scrollTo({ top: Math.max(0, y), behavior: "instant" }); }

  /* ---------- Asking ---------- */
  const lastOf = (c, key) => { for (let i = c.msgs.length - 1; i >= 0; i--) if (c.msgs[i][key]) return c.msgs[i][key]; return null; };
  function lastPost(c) { for (let i = c.msgs.length - 1; i >= 0 && i > c.msgs.length - 5; i--) { const m = c.msgs[i], r = (m.rows || []).filter(x => x.k === "post"); if (m.post) return postOf(m.post); if (r.length === 1) return postOf(r[0].id); } return null; }
  async function writeReply(r) {
    const x = talkOf(r.id, r.kind); if (!x || !window.OmniReplyAI) return { ...r, text: "", note: "This conversation could not be read." };
    const kind = r.kind, wa = kind === "wa";
    try {
      const out = await window.OmniReplyAI.suggest({ messages: wa ? [{ direction: "inbound", body: x.inbound?.[x.inbound.length - 1] || "" }] : inboxTalk(x, kind), name: (wa ? x.name : x.sender) || "", savedReplies: savedRepliesFor(wa ? "whatsapp" : kind === "comment" ? "comment" : "dm"), channel: wa ? "WhatsApp" : x.platform, isPublic: kind === "comment", own: wa ? null : commentDm(kind)?.publicReply(x) || null });
      return { ...r, text: String(out.text || "").slice(0, 2000), note: String(out.note || "").replace(/save\.$/, "use it.") };
    } catch (e) { return { ...r, text: "", note: "The reply could not be written. Open the chat and answer there." }; }
  }
  /* Shows a waiting line with a Stop button while something is being written. */
  async function waitFor(c, text, work) {
    const wait = { role: "ai", text, wait: true, at: Date.now() }, ctl = new AbortController(); busy = { ctl, id: c.id }; c.msgs.push(wait); fresh.add(wait); render(); toLast();
    const slow = setTimeout(() => { if (c.msgs.includes(wait)) { wait.text = "Still writing. You can stop it"; render(); } }, 9000);
    let out = null; try { out = await work(ctl.signal); } catch (e) { out = null; }
    clearTimeout(slow); const at = c.msgs.indexOf(wait); if (at >= 0) c.msgs.splice(at, 1); const stopped = ctl.signal.aborted; busy = null; return { out, stopped };
  }
  async function finish(c, r, ask, post) {
    const m = A.model();
    if (r.reply && m && m.kind === "local") { const { out } = await waitFor(c, "Writing a reply with " + m.name, () => writeReply(r.reply)); r.reply = out || { ...r.reply, text: "", note: "No reply was written." }; }
    else if (r.reply) r.reply = await writeReply(r.reply);
    if (m && (r.cap || (r.miss && ask))) {
      const base = r.cap && r.cap.from ? String(effectiveVariant(postOf(r.cap.from)) || "") : "";
      const { out, stopped } = await waitFor(c, "Writing with " + m.name, s => r.cap ? A.modelCaption({ ...r.cap, base }, s) : A.modelAnswer(ask, s, post));
      if (out && r.cap) r.cap = { ...r.cap, text: out.text, note: "", by: out.by }; else if (out) r = { text: out.text, by: out.by };
      else if (r.cap) r.text = (stopped ? "Stopped. " : m.name + " did not answer. ") + (r.cap.from ? "This version keeps your own words." : "This draft is built from writing patterns.");
      else if (stopped) r = { text: "Stopped." };
    } else if (r.cap && !m && !r.cap.from && !appPrefs().aiOffer) { r.offer = 1; store.set("sm-prefs", { ...appPrefs(), aiOffer: 1 }); }
    if (r.about) r.post = r.about; delete r.miss; delete r.setup; delete r.about; const done = pack(r); c.msgs.push(done); fresh.add(done); return done;
  }
  async function ask(q, opts = {}) {
    const text = String(q || "").trim().slice(0, MAX_TEXT), post = postOf(opts.post ?? attached); if (!text && !post) return input.focus();
    if (busy) return toast("An answer is still being written. Stop it first");
    let c = chat(); const title = cut(text || "Check a post", 60);
    const add = () => {
      if (!c) { c = { id: Date.now(), title, msgs: [] }; show(c.id); }
      if (!c.msgs.length && !c.named) c.title = title;
      c.at = Date.now(); chats = [c, ...chats.filter(x => x !== c)].slice(0, MAX_CHATS);
      const mine = { role: "user", text, at: Date.now(), ...(post ? { post: post.id, postText: cut(effectiveVariant(post), 80) } : {}) }; c.msgs.push(mine); fresh.add(mine);
      if (opts.typed) { input.value = ""; grow(input); } attached = null; render();
    };
    chats.includes(c) && c.msgs.length ? add() : glide(add);
    const at = c.msgs.length, ctx = { last: lastOf(c, "cap"), post, lastPost: lastPost(c) };
    let r; try { r = opts.answer || A.answer(text, ctx); } catch (e) { console.error("Assistant answer failed:", e); r = { text: "Something went wrong while I looked that up. Nothing was changed. Try again, or ask it another way." }; }
    await finish(c, { ...r }, text, post); save(); if (c.id === openId) { render(); toLast(box.children[at]); }
    if (active() && !matchMedia("(pointer: coarse)").matches) input.focus({ preventScroll: true });
  }

  /* ---------- Buttons that change something: they say what will change, and Undo takes it back ---------- */
  async function movePost(id, date, time) {
    const p = postOf(id); if (!p) return toast("This post was deleted");
    if (p.workspace_id) { toast("This is a team post. Change its date here"); return editPost(p.id); }
    const s = date && time ? { date, time } : A.nextSlot(p); if (!s) return toast("No free time in the next 14 days. Add times in Settings, Queue times");
    if (postDueMs({ ...s, timezone: p.timezone }) <= Date.now()) return toast("This time has passed. Ask for the next free time");
    const clash = posts.some(x => x.id !== p.id && x.date === s.date && x.time === s.time && x.platform === p.platform && (x.account || "") === (p.account || ""));
    if (!(await askConfirm("Move this " + p.platform + " post " + (p.date ? "from " + when(p.date, p.time) + " " : "") + "to " + when(s.date, s.time) + "?" + (clash ? " Another " + p.platform + " post already has this time." : ""), { okLabel: "Move post" }))) return;
    const before = { date: p.date || "", time: p.time || "", history: [...(p.history || [])] };
    addHistory(p, "Moved from " + (p.date ? p.date + " " + (p.time || "") : "no date") + " to " + s.date + " " + s.time); Object.assign(p, s);
    const keep = () => { if (store.set("sm-posts", posts)) refreshPostViews(); render(); };
    keep(); toast("Moved to " + when(s.date, s.time) + (p.status === "ready" ? "" : ". It is still " + STATUS_LABEL[p.status].toLowerCase()), () => { const cur = postOf(id); if (cur) Object.assign(cur, before); keep(); });
  }
  function saveCaption(m) {
    const c = m.cap, src = c.from && postOf(c.from), plat = LIMITS[c.platform] ? c.platform : "Instagram"; if (!String(c.text || "").trim()) return toast("The draft is empty. Write something first");
    if (posts.length >= 5000) return toast("The queue is full. Delete old posts first");
    const d = window.OmniSettings?.postDefaults?.() || {}, copy = src ? { ...clonePost(src), text: c.text, variants: {}, platform: plat, account: plat === src.platform ? src.account : defaultAccountFor(plat) || "", date: "", time: "", recycle: 0, history: [] }
      : { platform: plat, account: defaultAccountFor(plat) || "", date: "", time: "", text: c.text, media: "", comment: d.comment || "", recycle: 0, assignee: "", variants: {}, post_type: "post", timezone: store.get("sm-tz", "Asia/Karachi"), result_reach: 0, result_saves: 0, result_clicks: 0, live_url: "", history: [] };
    addHistory(copy, "Created from the AI assistant"); addPostCopy(copy, "Saved in drafts"); if (!postOf(copy.id)) return; c.saved = copy.id; c.platform = plat; save(); render();
  }
  function changeCaption(m, how) {
    const last = m.cap, words = { again: "Another version", short: "Make it shorter", ur: "In Roman Urdu", en: "In English" }[how];
    if (last.from) return ask(words, { answer: how === "short" ? { text: "Shorter, with your own words.", cap: { ...last, text: A.shortenText(last.text, last.platform), edit: "short", saved: 0, by: "" } } : { text: "Another first line for the same post.", cap: { ...last, n: (last.n | 0) + 1, text: A.openWith(last.text, (last.n | 0) + 1), edit: "open", saved: 0, by: "" } } });
    const spec = { topic: last.topic || "", platform: last.platform || "", tone: last.tone || "", lang: how === "ur" ? "ur" : how === "en" ? "en" : last.lang, short: how === "short" ? true : last.short, n: how === "again" ? (last.n | 0) + 1 : last.n | 0 };
    ask(words, { answer: A.captionReply(spec) });
  }
  const useReply = m => { const r = m.reply; if (r.kind === "wa") return A.open({ to: "wa", id: r.id, draft: r.text }); const x = talkOf(r.id, r.kind); if (!x) return toast("This conversation was deleted"); openSection(r.kind === "comment" ? "comments" : "inbox"); openInboxChat(x.id, r.kind); setTimeout(() => setInboxDraftText(r.kind, r.text), 60); };
  const answerText = m => [m.text, m.num && m.num.n + " " + m.num.l + (m.num.d ? ", " + m.num.d : ""), ...(m.rows || []).map(r => "- " + r.t + (r.s ? " (" + r.s + ")" : "")), ...(m.checks || []).map(c => (c.ok ? "OK: " : "To fix: ") + c.t), m.cap && m.cap.text, m.reply && m.reply.text].filter(Boolean).join("\n");

  function pickPost() {
    const sorted = posts.slice().sort((a, b) => (a.status === "posted") - (b.status === "posted") || (a.status === "posted" ? String(b.date || "").localeCompare(String(a.date || "")) : String(a.date || "9999").localeCompare(String(b.date || "9999"))));
    const row = p => `<li><button type="button" class="aa-open" data-pick="${numId(p.id)}">${window.OmniPostParts.tile(p, "s")}<span class="v-row-main"><span class="v-title">${esc(cut(effectiveVariant(p), 90) || "No text yet")}</span><span class="v-meta">${esc([p.platform, p.date ? when(p.date, p.time) : "No date", STATUS_LABEL[p.status]].join(" · "))}</span></span></button></li>`;
    const list = q => { const f = searchFold(q).trim(), hit = sorted.filter(p => !f || searchFold(p.platform + " " + effectiveVariant(p)).includes(f)); return hit.length ? hit.slice(0, 60).map(row).join("") : `<li class="aa-none">${posts.length ? "No post has these words" : "No posts yet. Write one first"}</li>`; };
    const body = openSidePanel("Attach a post", `<label class="aa-find"><span class="sr-only">Search posts</span>${ICON.find}<input type="search" id="aa-pick-find" placeholder="Search posts" autocomplete="off"></label><ul class="aa-pick" id="aa-pick">${list("")}</ul>`, { key: "aa-pick" });
    $("aa-pick-find").addEventListener("input", e => { $("aa-pick").innerHTML = list(e.target.value); });
    body.addEventListener("click", async e => { const b = e.target.closest("[data-pick]"); if (!b) return; attached = +b.dataset.pick; await closeSidePanel(true); paintClip(); paintSend(); input.focus(); }); $("aa-pick-find").focus();
  }
  function aboutPanel() {
    const m = A.model(), signed = !!(backend && backend.token), on = appPrefs().aiServer === true, sent = "It gets the words you type for a caption or an open question, the text of a post you attach" + (m && m.kind === "server" ? "" : ", and the message you want to answer") + ". Other posts, messages and contacts are not sent.";
    const body = openSidePanel("How answers are made", `<div class="aa-about"><h3>Your work</h3><p>Answers about posts, messages, follow-ups, contacts, campaigns and numbers are read from this browser. Nothing is sent for them.</p>
      <h3>Captions and replies</h3><p>${m ? "Written by " + esc(m.name) + ". When it does not answer, built-in writing patterns are used and the draft says so." : "Built from writing patterns and your saved replies, not by a language model."}</p>
      <h3>Language model</h3><p>${m && m.kind === "local" ? esc(m.name) + " runs on this computer. " + sent : "No model is set up on this computer. With one, open questions and captions are written more freely. " + sent}</p><button type="button" class="ghost" data-aa-go="setup">${m && m.kind === "local" ? "Change the model" : "Set up a model"}</button>
      ${signed && !(m && m.kind === "local") ? `<label class="aa-switch"><input type="checkbox" id="aa-server"${on ? " checked" : ""}><span><b>Use the model on your server</b><small>What you type and a post you attach then go to ${esc(backend.url || "your server")}</small></span></label><p id="aa-server-note" role="status"></p>` : ""}
      <h3>Kept chats</h3><p>The newest ${MAX_CHATS} chats stay in this browser, separate for each workspace. They are part of the backup.</p></div>`, { key: "aa-about" });
    body.querySelector('[data-aa-go="setup"]').addEventListener("click", async () => { await closeSidePanel(true); setupModel(); });
    $("aa-server")?.addEventListener("change", async e => {
      const el = e.target, note = $("aa-server-note"), set = v => store.set("sm-prefs", { ...appPrefs(), aiServer: v }); if (!el.checked) { set(false); note.textContent = "Off. Nothing is sent to the server"; return render(); }
      el.disabled = true; note.textContent = "Asking the model for a short test answer"; let ok = false; try { ok = !!(await A.askServer("Reply with the word OK.")); } catch (err) { ok = false; }
      if (!el.isConnected) { if (ok) set(true); return render(); } el.disabled = false; el.checked = ok; set(ok); note.textContent = ok ? "On. The model answered the test" : "The model on your server did not answer, so this stays off"; render();
    });
  }
  const setupModel = () => A.open({ to: "setting", id: "st-panel-ai" });

  function toggleHist() {
    glide(() => { if (narrow()) histOpen = !histOpen; else store.set("sm-chat-collapsed", !folded()); render(); });
    if (narrow()) { window.scrollTo({ top: 0, behavior: "instant" }); (histOpen ? root.querySelector(".aa-hist .chat-back") : $("aa-hist-toggle"))?.focus({ preventScroll: true }); }
  }
  async function rename(id) {
    const c = chats.find(x => x.id === id); if (!c) return; const v = await askPrompt("Name of this chat", c.title || ""); if (v === null || v === undefined || !String(v).trim()) return;
    const was = [c.title, c.named]; c.title = sliceChars(String(v).trim(), 60); c.named = true; if (save()) toast("Chat renamed", () => { [c.title, c.named] = was; save(); render(); }); render();
  }
  function remove(id) {
    const at = chats.findIndex(x => x.id === id); if (at < 0) return; if (busy && busy.id === id) busy.ctl.abort();
    const gone = chats[at], was = openId; chats.splice(at, 1); if (openId === id) show(null); save(); render();
    toast("Chat deleted", () => { if (!chats.some(x => x.id === id)) chats.splice(Math.min(at, chats.length), 0, gone); if (was === id) show(id); save(); render(); });
  }
  /* Everything after the changed question is removed, because it answered the old one. */
  function sendAgain(i, text) {
    const c = chat(); if (!c || busy) return; const before = c.msgs.slice(), old = c.msgs[i]; editing = -1; c.msgs.splice(i); ask(text, { post: old.post || 0 }).then(() => toast(before.length > i + 2 ? "Sent again. Later messages were removed" : "Sent again", () => { if (!chats.includes(c)) return; c.msgs = before; save(); render(); }));
  }

  const ACT = {
    hist: toggleHist, new: () => { if (busy) busy.ctl.abort(); show(null); attached = null; glide(render); window.scrollTo({ top: 0, behavior: "instant" }); input.focus({ preventScroll: true }); },
    attach: pickPost, unclip: () => { attached = null; paintClip(); paintSend(); input.focus(); }, about: aboutPanel, setup: setupModel,
    say: b => ask(b.dataset.q), go: b => openSection(b.dataset.to), post: b => A.open({ to: "post", id: +b.dataset.id }),
    open: b => { show(+b.dataset.id); render(); toLast(); input.focus({ preventScroll: true }); }, rename: b => rename(+b.dataset.id), delete: b => remove(+b.dataset.id),
    move: b => movePost(+b.dataset.id, b.dataset.date, b.dataset.time), "post-now": b => postNow(+b.dataset.id), check: b => ask("Check this post", { post: +b.dataset.id }), "copy-post": b => { const p = postOf(b.dataset.id); if (p) copyText(effectiveVariant(p), "Caption copied"); },
    "start-row": b => A.open(startRows[+b.dataset.j]?.go), "start-reply": b => { const r = startRows[+b.dataset.j]; if (r) askReply(r.t.split(":")[0], r.id, r.kind, r); },
    row: (b, m) => A.open(m.rows?.[+b.dataset.j]?.go), link: (b, m) => A.open(m.links?.[+b.dataset.j]?.go), ask: (b, m) => ask(m.asks?.[+b.dataset.j], { post: m.post }),
    reply: (b, m) => { const r = m.rows.find(x => String(x.id) === b.dataset.id && x.kind === b.dataset.kind); if (r) askReply(r.t.split(":")[0], r.id, r.kind, r); },
    "copy-row": (b, m) => copyText(m.rows[+b.dataset.j].copy, "Copied"), "copy-msg": (b, m) => copyText(m.role === "user" ? m.text : answerText(m), "Copied"),
    full: (b, m) => { m.full = !m.full; render(); }, edit: (b, m, i) => { editing = i; render(); const t = $("aa-edit"); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }, "edit-off": () => { editing = -1; render(); },
    again: (b, m, i) => { const c = chat(); let q = i - 1; while (q >= 0 && c.msgs[q].role !== "user") q--; if (q >= 0 && !busy) { const u = c.msgs[q], before = c.msgs.slice(); c.msgs.splice(q); ask(u.text, { post: u.post || 0 }).then(() => { if (!chat() || c.msgs.length <= q) { c.msgs = before; save(); render(); } }); } },
    "save-cap": (b, m) => saveCaption(m), "open-saved": b => A.open({ to: "post", id: +b.dataset.id }), cap: (b, m) => changeCaption(m, b.dataset.do), "copy-cap": (b, m) => copyText(m.cap.text, "Draft copied"), "use-cap": (b, m) => useInPost({ text: m.cap.text, platform: m.cap.platform }),
    "use-reply": (b, m) => useReply(m), "copy-reply": (b, m) => copyText(m.reply.text, "Reply copied. Paste it in the chat")
  };
  const askReply = (name, id, kind, r) => ask("Write a reply to " + name, { answer: { text: "This is what " + name + " wrote, and a reply you can change. Nothing is sent from here.", rows: [{ t: r.t, s: r.s, go: r.go, k: "person", id, kind }], reply: { kind, id } } });

  root.addEventListener("click", e => {
    const b = e.target.closest("[data-aa]"); if (!b || !root.contains(b) || !ACT[b.dataset.aa]) return;
    const el = b.closest("[data-m]"), i = el ? +el.dataset.m : -1, m = el ? chat()?.msgs[i] : null; if (el && !m) return; ACT[b.dataset.aa](b, m, i);
  });
  root.addEventListener("input", e => {
    const t = e.target, el = t.closest("[data-m]"), c = chat(), i = el ? +el.dataset.m : -1, m = c && c.msgs[i];
    if (t.id === "aa-find") { search = t.value; return paintHist(); }
    if (t === input) { grow(t); return paintSend(); }
    if (t.tagName === "TEXTAREA") grow(t); if (!m) return;
    if (t.matches("[data-aa-cap]")) { m.cap.text = t.value; const n = el.querySelector(".aa-chars"), lim = LIMITS[m.cap.platform]; if (n) { n.textContent = fmtNum(charCount(t.value)) + (lim ? " of " + fmtNum(lim) : ""); n.classList.toggle("over", !!lim && charCount(t.value) > lim); } }
    else if (t.matches("[data-aa-reply]")) m.reply.text = t.value; else return;
    el.aaHTML = msgHTML(m, i, c.msgs); clearTimeout(root.aaSave); root.aaSave = setTimeout(save, 400);
  });
  root.addEventListener("change", e => {
    const t = e.target, el = t.closest("[data-m]"); if (!el || !t.matches("[data-aa-plat]")) return; const m = chat().msgs[+el.dataset.m], was = m.cap.text;
    m.cap.platform = t.value; if (charCount(was) > (LIMITS[t.value] || 1e9) || tagsIn(was).length > (TAG_LIMITS[t.value] || 1e9)) { m.cap.text = A.adaptText(was, t.value); toast("Shortened to fit " + t.value, () => { m.cap.text = was; save(); render(); }); } save(); render(); $("aa-plat-" + el.dataset.m)?.focus();
  });
  root.addEventListener("submit", e => { e.preventDefault(); if (e.target.matches("[data-aa-form]")) { const t = $("aa-edit"); if (t && t.value.trim()) sendAgain(editing, t.value.trim()); return; } busy ? busy.ctl.abort() : ask(input.value, { typed: true }); });
  root.addEventListener("keydown", e => {
    if (e.isComposing) return; const t = e.target;
    if (e.key === "Enter" && !e.shiftKey && (t === input || t.id === "aa-edit")) { e.preventDefault(); t.form.requestSubmit(); }
    else if (e.key === "Escape") { if (t.id === "aa-edit") { editing = -1; render(); } else if (busy) busy.ctl.abort(); else if (narrow() && histOpen) toggleHist(); else return; e.preventDefault(); }
    else if (e.key === "ArrowUp" && t === input && !input.value && chat() && !busy) { const c = chat(); for (let i = c.msgs.length - 1; i >= 0; i--) if (c.msgs[i].role === "user") { e.preventDefault(); ACT.edit(null, c.msgs[i], i); break; } }
  });
  input.addEventListener("paste", e => { const t = e.clipboardData?.getData("text") || ""; if (input.value.length - (input.selectionEnd - input.selectionStart) + t.length > MAX_TEXT) toast("Only the first " + fmtNum(MAX_TEXT) + " characters fit"); });
  let wide = narrow(); addEventListener("resize", () => { if (narrow() !== wide) { wide = narrow(); histOpen = false; if (active()) render(); } });

  window.OmniAssistant = { render, send: (q, o) => ask(q, o), reload: () => { if (busy) busy.ctl.abort(); chats = load(); if (!chats.some(c => c.id === openId)) show(null); search = ""; $("aa-find").value = ""; render(); } };
  render();
})();
