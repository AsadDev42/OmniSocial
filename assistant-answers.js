/* Answers for the AI assistant: exact answers from the work saved in this browser, help with the app, and
   caption drafts from a built-in list of patterns. A language model is used only when the user set up a local one. */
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
    if (go.to === "wa") { openSection("whatsapp"); window.OmniWhatsAppHub?.show("chats"); return void setTimeout(() => window.OmniWhatsAppInbox?.openThread?.(id), 60); }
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
  const postRow = p => ({ t: p.platform + ": " + cut(effectiveVariant(p), 64), s: [STATUS_LABEL[p.status], p.date ? say(p.date) + (p.time ? ", " + p.time : "") : "no date"].filter(Boolean).join(" · "), go: { to: "post", id: p.id } });
  const byTime = (a, b) => ((a.date || "9999") + (a.time || "")).localeCompare((b.date || "9999") + (b.time || ""));
  const openPosts = () => posts.filter(p => p.status !== "posted");
  const waThreads = () => window.OmniWhatsAppInbox?.threads?.() || [];
  function waiting() {
    const rows = [];
    inbox.filter(x => x.status === "new" || x.status === "read").forEach(x => rows.push({
      t: (x.sender || x.platform) + ": " + cut(x.message, 60), s: (x.kind === "comment" ? "Comment" : "Message") + " · " + x.platform + (x.status === "new" ? " · unread" : " · seen, not answered"),
      n: x.status === "new" ? 0 : 1, kind: x.kind === "comment" ? "comment" : "dm", at: String(x.received_at || ""), go: { to: "chat", id: x.id, kind: x.kind === "comment" ? "comment" : "dm" } }));
    waThreads().filter(t => t.unread).forEach(t => rows.push({
      t: t.name + ": " + cut(t.inbound?.[t.inbound.length - 1] || "New message", 60), s: "WhatsApp · unread", n: 0, kind: "wa", at: "", go: { to: "wa", id: t.id } }));
    return rows.sort((a, b) => a.n - b.n || b.at.localeCompare(a.at));
  }
  const strip = r => ({ t: r.t, s: r.s, go: r.go });

  function followers(q) {
    const want = platformIn(q), sample = anUseSample();
    if (sample) return { text: "I cannot see follower numbers yet, because no record is saved. Add today's number for one account in Analytics and I will track the change from then on.",
      links: [{ l: "Add a follower record", go: { to: "act", id: "stat", platform: want || "" } }] };
    const groups = anGroups().filter(g => !want || samePlatform(g.platform, want)).map(g => {
      const rows = g.rows.filter(r => Number(r.followers) > 0), last = rows[rows.length - 1], first = rows[0], prev = rows[rows.length - 2];
      return last && { g, last, first, prev };
    }).filter(Boolean).sort((a, b) => b.last.followers - a.last.followers);
    if (!groups.length) return { text: want ? "No follower record is saved for " + want + " yet. Add one and I can answer this." : "No follower record is saved yet.",
      links: [{ l: "Add a follower record", go: { to: "act", id: "stat", platform: want || "" } }] };
    const total = groups.reduce((s, x) => s + Number(x.last.followers), 0);
    const sign = n => (n > 0 ? "+" : n < 0 ? "-" : "") + fmtNum(Math.abs(n));
    const rows = groups.slice(0, 10).map(x => ({
      t: x.g.platform + (x.g.account ? " " + x.g.account : "") + ": " + fmtNum(x.last.followers),
      s: (x.prev ? sign(x.last.followers - x.prev.followers) + " since " + say(x.prev.date) + (x.first !== x.prev ? ", " + sign(x.last.followers - x.first.followers) + " since " + say(x.first.date) : "") : "first record") + " · saved " + say(x.last.date),
      go: page("analytics") }));
    const grew = groups.filter(x => x.prev).reduce((s, x) => s + (x.last.followers - x.prev.followers), 0);
    const oldest = groups.map(x => x.last.date).sort()[0], late = daysSince(oldest) > 7;
    return { text: (groups.length === 1 ? groups[0].g.platform + (groups[0].g.account ? " " + groups[0].g.account : "") + " has " + many(total, "follower", "followers") + "."
        : "You have " + many(total, "follower", "followers") + " across " + groups.length + " accounts.")
      + (groups.some(x => x.prev) ? " That is " + (grew === 0 ? "no change" : fmtNum(Math.abs(grew)) + (grew > 0 ? " more" : " fewer")) + " than the record before." : "")
      + (late ? " The oldest number is from " + say(oldest) + ", so add a new record for today's count." : ""),
      rows, links: [{ l: "Open Analytics", go: page("analytics") }, { l: "Add today's number", go: { to: "act", id: "stat", platform: want || groups[0].g.platform } }],
      asks: ["Which posts did best?", "What is due today?"] };
  }

  function today() {
    const t = karachiDate(), late = openPosts().filter(isOverduePost).sort(byTime), now = openPosts().filter(p => p.date === t && !isOverduePost(p)).sort(byTime);
    const due = outreach.filter(isDue), wait = waiting().filter(r => !r.n);
    const parts = [now.length ? plural(now.length, "post", "posts") + " to publish today" : "no post dated today", late.length && plural(late.length, "overdue post", "overdue posts"),
      due.length && plural(due.length, "brand follow-up", "brand follow-ups"), wait.length && plural(wait.length, "unread message or comment", "unread messages and comments")].filter(Boolean);
    const rows = [...late.slice(0, 3), ...now.slice(0, 3)].map(postRow);
    due.slice(0, 2).forEach(o => rows.push({ t: "Follow up " + o.brand, s: OUT_LABEL[o.status] + " · DM sent " + say(o.date), go: { to: "brand", id: o.brand } }));
    if (!now.length && !late.length && !due.length && !wait.length) {
      const next = openPosts().filter(p => p.date > t).sort(byTime)[0];
      return { text: "Nothing is due today." + (next ? " Your next post is on " + say(next.date) + (next.time ? " at " + next.time : "") + "." : " No post has a date yet."),
        rows: next ? [postRow(next)] : [], links: [{ l: next ? "Open the calendar" : "Write a post", go: page(next ? "calendar" : "composer") }] };
    }
    return { text: "For today: " + parts.join(", ") + ".", rows,
      links: [(late.length || now.length) && { l: "Open the queue", go: { to: "queue", id: late.length ? "overdue" : "all" } }, due.length && { l: "Open Brand outreach", go: page("outreach") }, wait.length && { l: "Open messages", go: page("inbox") }].filter(Boolean),
      asks: ["Plan my day", "Who is waiting for a reply?"] };
  }

  function planDay() {
    const t = karachiDate(), steps = [], late = openPosts().filter(isOverduePost).sort(byTime), now = openPosts().filter(p => p.date === t && !isOverduePost(p)).sort(byTime);
    const wait = waiting(), due = outreach.filter(isDue), drafts = posts.filter(p => p.status === "draft");
    const add = (t2, s, go) => steps.push({ t: (steps.length + 1) + ". " + t2, s, go });
    if (wait.length) add("Answer " + plural(wait.length, "person", "people"), "First: " + wait[0].t, wait[0].go);
    if (late.length) add("Clear " + plural(late.length, "overdue post", "overdue posts"), "Publish or give a new date. First: " + late[0].platform + ", " + say(late[0].date), { to: "queue", id: "overdue" });
    now.slice(0, 3).forEach(p => add("Publish on " + p.platform + (p.time ? " at " + p.time : ""), cut(effectiveVariant(p), 70), { to: "post", id: p.id }));
    if (due.length) add("Follow up " + plural(due.length, "brand", "brands"), due.slice(0, 3).map(o => o.brand).join(", "), page("outreach"));
    if (steps.length < 6 && drafts.length) add("Finish a draft", drafts[0].platform + ": " + cut(drafts[0].text, 60), { to: "post", id: drafts[0].id });
    if (!steps.length) add("Write one post for this week", "Nothing else is waiting", page("composer"));
    const week = openPosts().filter(p => p.date > t && p.date <= addDaysISO(t, 7)).length;
    return { text: "Here is an order that clears people first, then posts." + (week ? " " + plural(week, "post is", "posts are") + " planned for the next 7 days." : " Nothing is planned for the next 7 days yet, so leave time to write."),
      rows: steps.slice(0, 7), links: [{ l: "Open Today", go: page("dashboard") }, { l: "Write a post", go: page("composer") }] };
  }

  function bestPosts() {
    const done = posts.filter(p => p.status === "posted"), num = v => Math.max(0, Number(v) || 0);
    const score = p => num(p.result_reach) + 20 * num(p.result_saves) + 10 * num(p.result_clicks);
    const rated = done.filter(p => score(p) > 0).sort((a, b) => score(b) - score(a));
    if (!rated.length) return { text: done.length ? plural(done.length, "post is", "posts are") + " marked as posted, but none has results yet. Add reach, saves or clicks to a posted post and I can rank them."
        : "No post is marked as posted yet, so there is nothing to compare.",
      rows: done.slice(-3).map(postRow), links: [{ l: "Open posted posts", go: { to: "queue", id: "posted" } }] };
    const top = rated[0], hook = String(effectiveVariant(top)).split("\n")[0];
    return { text: "Your best post is on " + top.platform + (num(top.result_reach) ? ", with a reach of " + fmtNum(top.result_reach) : "") + (num(top.result_saves) ? " and " + many(num(top.result_saves), "save", "saves") : "") + ". It opens with: " + cut(hook, 90),
      rows: rated.slice(0, 5).map(p => ({ ...postRow(p), s: [num(p.result_reach) && "reach " + fmtNum(p.result_reach), num(p.result_saves) && fmtNum(p.result_saves) + " saves", num(p.result_clicks) && fmtNum(p.result_clicks) + " clicks"].filter(Boolean).join(" · ") })),
      links: [{ l: "Open Analytics", go: page("analytics") }, { l: "Open posted posts", go: { to: "queue", id: "posted" } }], asks: ["When should I post?"] };
  }

  function whenToPost(q) {
    const want = platformIn(q), done = posts.filter(p => p.status === "posted" && p.time && Number(p.result_reach) > 0 && (!want || samePlatform(p.platform, want)));
    const top = done.sort((a, b) => b.result_reach - a.result_reach)[0];
    const defs = PLATFORM_DEFS.filter(d => want ? samePlatform(d.name, want) : ["Instagram", "TikTok", "LinkedIn Profile", "YouTube", "Facebook Page"].includes(d.name));
    return { text: (want ? "For " + want + ", the usual busy time is " + (defs[0]?.bestLabel || "the evening") + "." : "These are the usual busy times for each platform.")
      + (top ? " Your own best result" + (want ? "" : " so far") + " went out at " + top.time + " on " + top.platform + "." : " They are general times, not from your own results yet.") + " The Use suggested time button in Write a post fills it for you.",
      rows: want ? [] : defs.map(d => ({ t: d.name, s: d.bestLabel, go: null })), links: [{ l: "Write a post", go: page("composer", "Use suggested time") }, { l: "Set daily posting times", go: { to: "setting", id: "queue-times-anchor" } }] };
  }

  function postsAnswer(q) {
    const w = words(q), t = karachiDate(), has = (...a) => a.some(x => w.includes(x)), want = platformIn(q);
    let set = posts, label = "", filter = "all";
    if (has("posted", "published") || has("did") && has("post", "publish") && !has("schedule", "scheduled", "plan", "planned")) {
      const month = has("month", "mahine", "mahina"), week = has("week", "hafta", "haftay", "hafte"); filter = "posted";
      set = posts.filter(p => p.status === "posted" && (month ? String(p.date).slice(0, 7) === t.slice(0, 7) : week ? p.date > addDaysISO(t, -7) && p.date <= t : true)); label = "marked as posted" + (month ? " this month" : week ? " in the last 7 days" : "");
    } else if (has("tomorrow", "kal")) { const d = addDaysISO(t, 1); set = openPosts().filter(p => p.date === d); label = "for tomorrow"; }
    else if (has("week", "hafta", "haftay", "hafte")) { set = openPosts().filter(p => p.date >= t && p.date <= addDaysISO(t, 7)); label = "for the next 7 days"; }
    else if (has("overdue", "late", "missed")) { set = openPosts().filter(isOverduePost); label = "overdue"; filter = "overdue"; }
    else if (has("draft", "drafts")) { set = posts.filter(p => p.status === "draft"); label = "in drafts"; filter = "draft"; }
    else if (has("review", "approval", "approve")) { set = posts.filter(p => p.status === "review"); label = "in review"; filter = "review"; }
    else if (has("ready")) { set = posts.filter(p => p.status === "ready"); label = "ready to publish"; filter = "ready"; }
    else if (has("done")) { set = posts.filter(p => p.status === "posted"); label = "marked as posted"; filter = "posted"; }
    else if (has("scheduled", "upcoming", "next", "planned")) { set = openPosts().filter(p => p.date >= t); label = "with a coming date"; }
    if (want) set = set.filter(p => samePlatform(p.platform, want));
    const where = (want ? " on " + want : "") + (label ? " " + label : "");
    if (!set.length) return { text: "There are no posts" + where + ".", links: [{ l: "Write a post", go: page("composer") }, { l: "Open the queue", go: { to: "queue", id: "all" } }] };
    const count = s => posts.filter(p => p.status === s && (!want || samePlatform(p.platform, want))).length;
    return { text: plural(set.length, "post", "posts") + where + "." + (label ? "" : " " + ["ready", "review", "draft", "posted"].map(s => count(s) + " " + STATUS_LABEL[s].toLowerCase()).join(", ") + "."),
      rows: set.slice().sort(byTime).slice(0, 6).map(postRow), links: [{ l: "Open the queue", go: { to: "queue", id: filter } }, { l: "Open the calendar", go: page("calendar") }] };
  }

  function replies(q) {
    const w = words(q), all = waiting();
    const only = w.some(x => /^comments?$/.test(x)) ? "comment" : w.includes("whatsapp") || w.includes("wa") ? "wa" : w.some(x => /^(dms?|messages?)$/.test(x)) && !w.some(x => /^(who|kis|kaun|waiting|wait)$/.test(x)) ? "dm" : "";
    const rows = only ? all.filter(r => r.kind === only) : all, name = { comment: "comments", wa: "WhatsApp chats", dm: "messages" }[only];
    const goTo = only === "comment" ? page("comments") : only === "wa" ? page("whatsapp") : page("inbox");
    if (!rows.length) return { text: only ? "No " + name + " are waiting for a reply." : "Nobody is waiting for a reply. Messages, Comments and WhatsApp are clear.", links: [{ l: "Open " + (only === "comment" ? "Comments" : only === "wa" ? "WhatsApp" : "Messages"), go: goTo }] };
    const n = k => rows.filter(r => r.kind === k).length;
    return { text: plural(rows.length, "person is", "people are") + " waiting for a reply: " + [n("dm") && plural(n("dm"), "message", "messages"), n("comment") && plural(n("comment"), "comment", "comments"), n("wa") && plural(n("wa"), "WhatsApp chat", "WhatsApp chats")].filter(Boolean).join(", ") + "." + (rows.some(r => !r.n) ? " " + plural(rows.filter(r => !r.n).length, "is", "are") + " unread and listed first." : ""),
      rows: rows.slice(0, 6).map(strip), links: [n("dm") && { l: "Open Messages", go: page("inbox") }, n("comment") && { l: "Open Comments", go: page("comments") }, n("wa") && { l: "Open WhatsApp", go: page("whatsapp") }].filter(Boolean) };
  }

  function followUps() {
    const due = outreach.filter(isDue).sort((a, b) => String(a.date).localeCompare(String(b.date)));
    if (!due.length) return { text: outreach.length ? "No brand follow-up is due right now. A new DM gets a follow-up on day " + followDays()[0] + " and again on day " + (followDays()[0] + followDays()[1]) + "." : "No brand is saved in Brand outreach yet. Add one after you send a DM and I will tell you when to follow up.",
      links: [{ l: "Open Brand outreach", go: page("outreach") }] };
    return { text: plural(due.length, "brand follow-up is", "brand follow-ups are") + " due. Oldest first:",
      rows: due.slice(0, 6).map(o => ({ t: o.brand, s: OUT_LABEL[o.status] + " · DM sent " + say(o.date) + ", " + plural(daysSince(o.date), "day", "days") + " ago", go: { to: "brand", id: o.brand } })), links: [{ l: "Open Brand outreach", go: page("outreach") }] };
  }
  function brands() {
    if (!outreach.length) return followUps();
    const n = s => outreach.filter(o => o.status === s).length;
    return { text: plural(outreach.length, "brand", "brands") + " in Brand outreach: " + OUT_ORDER.filter(n).map(s => n(s) + " " + OUT_LABEL[s].toLowerCase().replace("dm", "DM")).join(", ") + ". " + (outreach.filter(isDue).length ? plural(outreach.filter(isDue).length, "follow-up is", "follow-ups are") + " due." : "No follow-up is due."),
      rows: outreach.filter(o => o.status === "replied").slice(0, 4).map(o => ({ t: o.brand, s: "Replied" + (o.next_action ? " · next: " + cut(o.next_action, 60) : ""), go: { to: "brand", id: o.brand } })), links: [{ l: "Open Brand outreach", go: page("outreach") }] };
  }

  const STAGE = [["lead", "Lead"], ["qualified", "Qualified"], ["proposal", "Proposal"], ["customer", "Customer"], ["opted_out", "Opted out"]];
  function contactsAnswer(q) {
    const all = list("sm-contacts");
    if (!all.length) return { text: "No contacts are saved yet. Add one by hand, or save one from a message.", links: [{ l: "Open Contacts", go: page("contacts") }] };
    const w = words(q), pick = STAGE.find(([, l]) => w.some(x => x === l.toLowerCase() || x === l.toLowerCase() + "s"));
    const n = s => all.filter(c => c.stage === s), money = cs => cs.reduce((s, c) => s + (Number(c.dealValue) || 0), 0);
    if (pick) { const cs = n(pick[0]); return { text: plural(cs.length, "contact is", "contacts are") + " in " + pick[1] + (money(cs) ? ", worth " + fmtNum(money(cs)) + (pick[0] === "customer" ? " in deals" : " in open deals") : "") + ".",
      rows: cs.slice(0, 6).map(c => ({ t: c.name || c.handle || c.phone, s: [c.channel, Number(c.dealValue) ? "deal " + fmtNum(c.dealValue) : ""].filter(Boolean).join(" · "), go: { to: "contact", id: c.id } })), links: [{ l: "Open " + pick[1], go: { to: "stage", id: pick[0] } }] }; }
    const live = all.filter(c => ["lead", "qualified", "proposal"].includes(c.stage));
    return { text: plural(all.length, "contact", "contacts") + " saved." + (money(live) ? " Open deals add up to " + fmtNum(money(live)) + "." : ""),
      rows: STAGE.filter(([s]) => n(s).length).map(([s, l]) => ({ t: l + ": " + n(s).length, s: money(n(s)) ? "deals " + fmtNum(money(n(s))) : "", go: { to: "stage", id: s } })), links: [{ l: "Open Contacts", go: page("contacts") }] };
  }

  function accountsAnswer() {
    const live = !!(backend && backend.token), is = want => PLATFORMS.filter(p => connState({ platform: basePlatform(p.name), handle: p.user }) === want), marked = is("marked"), on = live ? is("connected") : marked;
    const real = PLATFORMS.filter(p => !isPlaceholderHandle(p.user));
    return { text: plural(real.length, "account has", "accounts have") + " a handle saved, and " + (live ? plural(on.length, "is", "are") + " connected through your login." + (marked.length ? " " + plural(marked.length, "more is", "more are") + " only marked as used." : "") : on.length ? plural(on.length, "is", "are") + " marked as used. Marked is a note for you: nothing is connected until you log in to the server." : "none is connected. Without a server login you can still save handles, plan posts and publish them by hand."),
      rows: (on.length ? on : real).slice(0, 6).map(p => ({ t: basePlatform(p.name), s: p.user, go: { to: "account", id: p.name + "|" + p.user } })), links: [{ l: "Open Accounts", go: page("accounts") }, { l: "Connect an account", go: { to: "act", id: "connect" } }] };
  }
  function competitorsAnswer() {
    if (!competitors.length) return { text: "No competitor is saved yet. Add a name and a handle, then log their followers now and then to see how you compare.", links: [{ l: "Add a competitor", go: page("competitors", "Competitor name") }] };
    return { text: plural(competitors.length, "competitor", "competitors") + " saved.", rows: competitors.slice(0, 6).map(c => { const l = (c.log || [])[c.log?.length - 1];
      return { t: c.name, s: [c.handle, c.platform, l ? fmtNum(l.followers) + " followers on " + say(l.date) : "no numbers logged"].filter(Boolean).join(" · "), go: { to: "competitor", id: c.id } }; }), links: [{ l: "Open Competitors", go: page("competitors") }] };
  }
  function sitesAnswer() {
    const all = window.OmniSites?.listProjects?.() || [];
    return { text: all.length ? plural(all.length, "site or funnel", "sites and funnels") + " saved." : "No site or funnel is saved yet. Start with a template and change the words.",
      rows: all.slice(0, 6).map(p => ({ t: p.name, s: p.kind === "funnel" ? "Funnel" : "Website", go: { to: "site", id: p.id } })), links: [{ l: "Open Sites & Funnels", go: page("sites") }] };
  }
  const CAMP_STATUS = { draft: "Draft", pending_approval: "Waiting for approval", approved: "Ready to launch", running: "Running", paused: "Paused", finished: "Finished" };
  const campaignStatus = s => CAMP_STATUS[s] || "";
  /* The same sums as on Ads & Campaigns: every entry, plus the one total that older campaigns have */
  function campaignSums(c) {
    const log = [...(Array.isArray(c.log) ? c.log : []), c], sum = k => { const n = log.map(r => r[k]).filter(v => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v))); return n.length ? n.reduce((a, v) => a + Number(v), 0) : null; };
    const spend = sum("spend"), leads = sum("leads");
    return [spend !== null && (c.currency || "USD") + " " + spend.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(spend) ? 0 : 2, maximumFractionDigits: 2 }) + " spent", leads !== null && plural(leads, "lead", "leads")].filter(Boolean).join(", ");
  }
  function campaignsAnswer() {
    const all = list("sm-campaigns");
    return { text: all.length ? plural(all.length, "campaign", "campaigns") + " saved in Ads & Campaigns." : "No campaign is saved yet. Plan one with a goal, a budget and dates.",
      rows: all.slice(0, 6).map(c => ({ t: c.name || "Campaign", s: [c.platform, campaignStatus(c.status), campaignSums(c)].filter(Boolean).join(" · "), go: { to: "campaign", id: c.id } })), links: [{ l: "Open Ads & Campaigns", go: page("campaigns") }] };
  }
  function results() {
    if (anUseSample()) return { text: "No numbers are saved yet, so I cannot say how things are going. Add followers, reach and engagement for one account, once a week is enough.", links: [{ l: "Add a record", go: { to: "act", id: "stat" } }] };
    const g = anGroups(), rows = g.map(x => { const l = x.rows[x.rows.length - 1], p = x.rows[x.rows.length - 2]; const up = (a, b) => !p || !b ? "" : a === b ? " (same)" : a > b ? " (up " + Math.round((a - b) / b * 100) + "%)" : " (down " + Math.round((b - a) / b * 100) + "%)";
      return { t: x.platform + (x.account ? " " + x.account : ""), s: "reach " + fmtNum(l.reach) + up(Number(l.reach), Number(p?.reach)) + ", engagement " + fmtNum(l.engagement) + up(Number(l.engagement), Number(p?.engagement)), go: page("analytics") }; });
    return { text: "Latest record for each account, compared with the one before it:", rows: rows.slice(0, 6), links: [{ l: "Open Analytics", go: page("analytics") }], asks: ["Which posts did best?", "How many followers do I have?"] };
  }

  /* Names of people, brands and sites the question mentions. */
  function lookUp(q) {
    const f = " " + words(q).join(" ") + " ", hit = n => { const k = words(n).join(" "); return k.length > 2 && (f.includes(" " + k + " ") || (k.includes(" ") && k.split(" ")[0].length > 3 && f.includes(" " + k.split(" ")[0] + " "))); };
    const rows = [];
    list("sm-contacts").filter(c => hit(c.name)).forEach(c => rows.push({ t: c.name, s: "Contact · " + (STAGE.find(s => s[0] === c.stage)?.[1] || "Lead") + (Number(c.dealValue) ? " · deal " + fmtNum(c.dealValue) : ""), go: { to: "contact", id: c.id } }));
    inbox.filter(x => hit(x.sender)).slice(-4).forEach(x => rows.push({ t: x.sender + ": " + cut(x.message, 60), s: (x.kind === "comment" ? "Comment" : "Message") + " · " + x.platform + " · " + (INBOX_LABEL[x.status] || ""), go: { to: "chat", id: x.id, kind: x.kind === "comment" ? "comment" : "dm" } }));
    waThreads().filter(t => hit(t.name)).forEach(t => rows.push({ t: t.name + ": " + cut(t.inbound?.[t.inbound.length - 1] || "", 60), s: "WhatsApp" + (t.unread ? " · unread" : ""), go: { to: "wa", id: t.id } }));
    outreach.filter(o => hit(o.brand)).forEach(o => rows.push({ t: o.brand, s: "Brand · " + OUT_LABEL[o.status] + (isDue(o) ? ", follow-up due" : ""), go: { to: "brand", id: o.brand } }));
    competitors.filter(c => hit(c.name)).forEach(c => rows.push({ t: c.name, s: "Competitor · " + (c.platform || ""), go: { to: "competitor", id: c.id } }));
    (window.OmniSites?.listProjects?.() || []).filter(p => hit(p.name)).forEach(p => rows.push({ t: p.name, s: "Site", go: { to: "site", id: p.id } }));
    return rows.length ? { text: "This is what is saved under that name:", rows: rows.slice(0, 6) } : null;
  }

  /* ---------- Help with the app ---------- */
  /* [question, words that point to it, answer, button, place] */
  const HELP = [
    ["Add a photo or video to a post", "photo image picture video media file upload attach add gallery tasveer post", "Open Write a post and press Add photo or video to choose a file from this device. Paste a link is for a file that is already online.", "Go to media", page("composer", "Add photo or video")],
    ["Schedule a post", "schedule date time later plan automatic post publish set", "In Write a post, write the caption, pick the date and time, then press Add to queue. Without a server login the app reminds you and you publish by hand. With a login and a connected account it can publish for you.", "Write a post", page("composer", "Date")],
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
    ["Set my daily posting times", "queue times slots daily posting slot hours", "Open Settings, Queue times, and add the times you post at, for every day or for each weekday. Use next queue slot in Write a post then picks the first free one.", "Open Queue times", { to: "setting", id: "queue-times-anchor" }],
    ["Turn on notifications", "notification notifications alert bell reminder remind mute", "Open Settings, Notifications, and press Turn on alerts. For each kind of news you choose the bell, an alert or a sound.", "Open Notifications", { to: "setting", id: "notifications-anchor" }],
    ["Log in to the server", "login log sign signin server backend register account password online sync", "Open Settings, Server login, enter your server address, email and password. The app works without it, but publishing by itself, live messages and team work need it.", "Open Server login", { to: "setting", id: "backend-anchor" }],
    ["Reply to a message with AI", "reply ai suggest answer message whatsapp dm draft write", "Open the chat and press Reply with AI. It writes a reply you can edit, and nothing is sent until you send it yourself.", "Open Messages", page("inbox")],
    ["Set up a local AI model", "ollama local model ai llm setup own llama", "If you run Ollama on this computer, choose it in Settings, AI replies. Captions and replies are then written by your own model. Nothing leaves your computer.", "Open AI replies", { to: "setting", id: "ai-anchor" }],
    ["Log followers and reach", "log record analytics followers number add enter reach stats manual", "Open Analytics and add a record: platform, date, followers, reach and engagement. Two records are enough to see a change.", "Add a record", { to: "act", id: "stat" }],
    ["Add results to a post", "result results reach saves clicks post add performance", "In the queue, open the menu on a posted post and choose Add results. Reach, saves and clicks then count in Analytics.", "Open posted posts", { to: "queue", id: "posted" }],
    ["Plan an ad campaign", "campaign ads advert budget meta google plan spend", "Open Ads & Campaigns, press New campaign, give it a goal, budget and dates, and link it to a funnel. The app plans and tracks it; you start the ad in the ads manager of the platform.", "Open Ads & Campaigns", page("campaigns")],
    ["Add a contact", "contact lead customer crm add save person new", "Open Contacts and press Add contact, or use Save contact inside a chat. Move the stage as the talk goes on.", "Open Contacts", page("contacts")],
    ["Track a brand I messaged", "brand outreach dm track follow pitch client add", "Open Brand outreach and add the brand on the day you send the DM. You get a reminder on the follow-up days chosen in Settings, day 3 and day 7 at first.", "Open Brand outreach", page("outreach")],
    ["Watch a competitor", "competitor rival add track compare spy", "Open Competitors, add the name, handle and platform, then log their followers and posts now and then. The card shows the trend next to your own account.", "Open Competitors", page("competitors")],
    ["Save hashtags or a prompt", "hashtag hashtags set save prompt library reuse template", "Open Library, Hashtags, press New hashtag set and save it with a name. Prompts have their own tab. In Write a post you can add it to the first comment.", "Open Library", { to: "lib", tab: "sets" }],
    ["Make a link in bio list", "bio link links page linkinbio", "Open Library, Link in bio, and add each link. Copy the full list, or make a page from it in Sites & Funnels.", "Open Link in bio", { to: "lib", tab: "bio" }],
    ["Add a team member", "team member add invite staff employee assign role", "Open My team and press Add team member. You can then assign posts to them. Shared logins need the server.", "Open My team", page("team")],
    ["See everything on a calendar", "calendar month week view plan drag move", "Open Calendar for the month or week view. Drag a post to another day to move it.", "Open Calendar", page("calendar")],
    ["Repeat a post", "repeat recycle again evergreen repost", "In Write a post, More options, choose Repeat and how many days later it should come back.", "Go to Repeat", page("composer", "Repeat")],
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
  const TAG_MAX = { "Instagram": 7, "TikTok": 5, "YouTube": 3, "LinkedIn Profile": 3, "LinkedIn Page": 3, "X (Twitter)": 1, "Threads": 1, "Facebook Page": 3, "Facebook Group": 2, "Pinterest": 4 };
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
    spec.n = (last.n | 0) + 1; delete spec.text; delete spec.note; delete spec.by; return captionReply(spec);
  }

  /* ---------- Which answer fits ---------- */
  const ASKS = [
    ["followers", /\b(followers?|subscribers?|fans?)\b/, 5], ["today", /\b(due|today|aaj)\b/, 2], ["plan", /\bplan (my|the|for) (day|today)\b|\b(plan my day|what should i do|kya kar(na|u|oon|un)|start with|first today)\b/, 6],
    ["followUps", /\bfollow[- ]?ups?\b|\boutreach due\b|\bbrands? due\b/, 6], ["replies", /\b(repl(y|ies)|unread|unanswered|waiting|inbox|messages?|dms?|comments?|jawab)\b/, 3],
    ["best", /\b(best|top|most|highest)\b.*\b(posts?|reels?|videos?|reach|saves?|content)\b|\b(posts?|reels?|content)\b.*\b(best|perform\w*|did well|worked)\b|\bwhat works\b/, 6],
    ["when", /\b(best|right|good) times?\b|\bwhen (should|do) (i|we) post\b|\bkis waqt\b|\bkab post\b|\bwhat time\b/, 7],
    ["posts", /\b(posts?|queue|drafts?|scheduled|planned|tomorrow|overdue|ready|in review|calendar|upcoming)\b/, 3], ["contacts", /\b(contacts?|leads?|customers?|pipeline|deals?|crm|qualified|proposals?)\b/, 4],
    ["brands", /\b(brands?|outreach)\b/, 4], ["accounts", /\b(accounts?|connected|connections?)\b/, 3], ["competitors", /\b(competitors?|rivals?)\b/, 5], ["sites", /\b(sites?|websites?|funnels?|landing pages?)\b/, 4],
    ["campaigns", /\b(campaigns?|ads?|budget)\b/, 4], ["results", /\b(reach|engagement|growth|growing|analytics|performance|numbers|stats)\b/, 4]
  ];
  const RUN = { followers, today, plan: planDay, followUps, replies, best: bestPosts, when: whenToPost, posts: postsAnswer, contacts: contactsAnswer, brands, accounts: accountsAnswer, competitors: competitorsAnswer, sites: sitesAnswer, campaigns: campaignsAnswer, results };
  const HOW = /\b(how (do|can|to|should) ?(i|we|you)?|how to|where (do|can|is|are|to)|can i|is it possible|kaise|kese|kaisay|kahan|kidhar|set ?up|steps to|teach me|i want to|i can ?not|cant|can t|not working)\b/;
  const COUNT = /\bhow many\b|\bkitn[aeiy]y?\b|\bwhich\b|\bwho\b|\bhow (is|are|did|much)\b|\blist\b|\bshow\b|\bwhat\b|\bkaun\b|\bkis\b/;
  const CAPTION = /\bcaptions?\b|\bhooks? for\b|\b(write|draft|create|generate|likho|likh do)\b.*\b(post|tweet|reel text|text)\b|^ (a |an )?(reel|post|carousel|story|tweet|video) (for|about|ke liye|ke liay) /;

  const ORDER = /^ (please |can you |could you |pls )?(delete|remove|clear|erase|send|publish|approve|cancel|archive|block|mark|move|hatao|hata do|bhejo|bhej do|delete karo|delete kar do) /;
  /* The chat reads and drafts. It never changes anything, and says so when asked to. */
  function cannotDo(f) {
    const to = /\bbrand|outreach/.test(f) ? ["Open Brand outreach", page("outreach")] : /\bcontact|lead/.test(f) ? ["Open Contacts", page("contacts")] : /\bcomment/.test(f) ? ["Open Comments", page("comments")]
      : /\bwhatsapp/.test(f) ? ["Open WhatsApp", page("whatsapp")] : /\bmessage|repl|dm\b/.test(f) ? ["Open Messages", page("inbox")] : /\bdata|everything\b/.test(f) ? ["Open Privacy and data", { to: "setting", id: "reset-data-btn" }]
      : /\baccount/.test(f) ? ["Open Accounts", page("accounts")] : ["Open the queue", page("queue")];
    return { text: "I only read your data and write drafts, so nothing was changed. You can do this on the page itself.", links: [{ l: to[0], go: to[1] }] };
  }
  function dontKnow(q) {
    const near = helpHits(q)[0];
    const asks = ["What is due today?", "Write a caption for a client result", near ? "How do I " + near.h[0][0].toLowerCase() + near.h[0].slice(1) + "?" : "How do I schedule a post?"];
    return { text: "I do not have an answer for that. I can read your posts, messages, contacts and numbers, write caption drafts, and explain this app. Try one of these:", asks, miss: true };
  }
  function answer(q, ctx) {
    const typed = String(q || "").trim(), raw = mend(typed), f = " " + searchFold(raw).replace(/[’']/g, " ").replace(/\s+/g, " ").trim() + " ";
    if (!raw) return dontKnow("");
    if (/^ (hi|hello|hey|salam|assalam ?o? ?alaikum|aoa|good (morning|evening)|thanks?|thank you|shukriya|ok|okay) ?[.!]* $/.test(f)) return { text: /thank|shukr|ok/.test(f) ? "You are welcome. What next?" : "Hello. Ask about your work, or tell me what to write.", asks: ["What is due today?", "Who is waiting for a reply?", "Write a caption for a wedding reel"] };
    if (/\b(what can (you|u) do|what do you do|who are you|help me|kya kar sakt[aei])\b|^ (help|madad) $/.test(f)) return { text: "I read what is saved in this app and answer from it: followers, posts, messages, contacts, brands, competitors and accounts. I also write caption drafts in English or Roman Urdu, and explain how things work here. I do not send, delete or change anything.",
      asks: ["What is due today?", "How many followers do I have?", "Write a caption for a wedding reel", "How do I make a backup?"] };
    if (/\b(contact|call|email|reach|need|get|talk to|ask)( the| your| some| omnisocial| customer)* (support|help)[ ?.!]*$/.test(f)) return helpAnswer("report a problem", 0);
    const how = HOW.test(f) || /^ (please )?(add|invite|connect|log|import|export) /.test(f), wantsCaption = CAPTION.test(f);
    if (wantsCaption && !(how && !/\b(can|could) (you|i get|i have)\b/.test(f))) {
      if (/\b(best|top|which|how many)\b/.test(f) && !/\bwrite|likh|for a|for my|for our\b/.test(f)) return bestPosts();
      const changed = refine(raw, ctx && ctx.last), spec = parseCaption(raw); if (changed && !spec.topic) return changed;
      return spec.topic ? captionReply(spec) : { ...NEED_TOPIC };
    }
    const changed = refine(raw, ctx && ctx.last); if (changed) return changed;
    if (ORDER.test(f) && !how) return cannotDo(f);
    if (how && !/\bhow many\b/.test(f)) { const h = helpAnswer(raw, 1.1); if (h) return h; }
    if (/\b(plan|schedule)\b.*\bposts?\b/.test(f) && !COUNT.test(f)) { const h = helpAnswer(raw, 1); if (h) return h; }
    const scored = ASKS.map(([k, re, v]) => ({ k, s: re.test(f) ? v : 0 })).filter(x => x.s).sort((a, b) => b.s - a.s);
    const named = lookUp(typed);
    if (named && (!scored.length || !COUNT.test(f) || scored[0].s < 4)) return named;
    if (scored.length) return RUN[scored[0].k](raw);
    if (named) return named;
    return helpAnswer(raw, 1.9) || dontKnow(raw);
  }
  /* The small card on Today shows words only. */
  function plain(q) {
    const r = answer(q, null), bits = [r.text];
    if (r.cap) bits.push(r.cap.text);
    if (r.rows && r.rows.length) bits.push(r.rows.slice(0, 3).map(x => x.t).join(" · "));
    if (r.asks && r.miss) bits.push(r.asks.join(" · "));
    return bits.join(" ");
  }

  /* ---------- A model on the user's own computer (Ollama), only when it was set up ---------- */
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
  async function askModel(system, user) {
    const m = modelSetup(); if (!m) return null;
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), MODEL_WAIT);
    try {
      const r = await fetch(m.url, { method: "POST", headers: { "Content-Type": "application/json" }, signal: stop.signal, credentials: "omit",
        body: JSON.stringify({ model: m.model, temperature: 0.7, max_tokens: 500, messages: [{ role: "system", content: system }, { role: "user", content: user }] }) });
      if (!r.ok) return null;
      const text = String((await r.json())?.choices?.[0]?.message?.content || "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();
      return text ? { text: sliceChars(text, 3000), model: m.model } : null;
    } catch (e) { return null; } finally { clearTimeout(timer); }
  }
  async function modelCaption(spec) {
    const r = await askModel("You write social media captions. Reply with the caption only: a first line that hooks, a short body, one call to action, then " + (TAG_MAX[spec.platform] ?? 5) + " hashtags. No emojis, no exclamation marks, no invented facts, names, prices or numbers. Use [brackets] for facts you do not know." + (appPrefs().ai?.brand === false ? "" : " " + brandNote()),
      "Topic: " + spec.topic + "\nPlatform: " + (spec.platform || "any") + "\nTone: " + ({ funny: "funny", formal: "professional", warm: "warm", luxe: "calm and premium" }[spec.tone] || "friendly and plain")
      + "\nLanguage: " + (spec.lang === "ur" ? "Roman Urdu (Urdu in Latin letters)" : "English") + "\nLength: " + (spec.short ? "very short" : "under 80 words") + (spec.n ? "\nWrite a different version from the last one." : ""));
    return r && { text: sliceChars(r.text, LIMITS[spec.platform] || 2200), by: r.model };
  }
  async function modelAnswer(q) {
    const r = await askModel("You are a helper inside OmniSocial, an app for planning social media posts. Answer in under 90 words, plainly. You cannot see the user's data and cannot press buttons, so never claim to have done something. If you are not sure, say so.", String(q).slice(0, 1500));
    return r && { text: r.text, by: r.model };
  }

  window.OmniAnswers = Object.freeze({ answer, plain, open, campaignStatus, writeCaption, captionReply, modelCaption, modelAnswer, modelName: () => modelSetup()?.model || "",
    helpTopics: () => HELP.map(h => ({ title: h[0], words: h[1], go: h[4] })) });
})();
