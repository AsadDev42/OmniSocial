// Funnel map: where people come from, the steps they see, and where each lead ends up.
// Reads this browser's own data to list people and links. Nobody is added to a funnel until the owner
// picks them. Visits come from the owner's server, or are numbers the owner typed in. Follow-ups are reminders: nothing is sent from here.
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const escH = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = s => String(s ?? "").trim().toLowerCase();
  const plural = (n, one, many = one + "s") => n.toLocaleString("en") + " " + (n === 1 ? one : many);
  // Each person keeps their own currency, so the words come from Contacts. Different currencies are never added up.
  const worthOf = c => window.OmniContacts.dealText(c), worthOfAll = list => window.OmniContacts.sumText(list.filter(c => Number(c.dealValue) > 0));
  const rows = key => {
    try { const list = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(list) ? list.filter(x => x && typeof x === "object") : []; }
    catch { return []; }
  };
  const icon = id => `<svg class="ff-ico" width="18" height="18" aria-hidden="true" focusable="false"><use href="vendor/design/lucide-nav.svg#${id}"></use></svg>`;

  function inboxPeople(kind) {
    const comment = kind === "comment", people = new Map();
    rows("sm-inbox")
      .filter(m => String(m.sender || "").trim() && (m.kind === "comment") === comment)
      .sort((a, b) => String(b.received_at || "").localeCompare(String(a.received_at || "")))
      .forEach(m => {
        const name = String(m.sender).trim(), key = norm(m.platform) + "|" + norm(name);
        if (people.has(key)) return;
        const text = String(m.message || "").slice(0, 180);
        people.set(key, {
          name, handle: name.startsWith("@") ? name : "", channel: m.platform || "Instagram", source: comment ? "Comments" : "Messages",
          utmSource: norm(m.platform || "instagram"), tags: ["inbox", comment ? "comment" : "dm"],
          note: (comment ? "Comment: " : "DM: ") + text, detail: text, via: m.platform || "Instagram"
        });
      });
    return [...people.values()];
  }

  function whatsappPeople() {
    return rows("sm-wa-local-threads").filter(t => (t.displayName || t.phone) && !t.optedOut).map(t => {
      const last = (Array.isArray(t.messages) ? t.messages : []).filter(m => m?.direction === "inbound").pop();
      const text = String(last?.body || "").slice(0, 180);
      return {
        name: t.displayName || t.phone, phone: t.phone || "", channel: "WhatsApp Business", source: "WhatsApp Inbox", utmSource: "whatsapp",
        tags: ["whatsapp"], note: text ? "WhatsApp: " + text : "Added from WhatsApp", detail: text, via: t.phone || "WhatsApp"
      };
    });
  }

  function outreachPeople() {
    const blocked = new Set((() => {
      try { const raw = JSON.parse(localStorage.getItem("sm-outreach-opt-outs") || "[]"); return Array.isArray(raw) ? raw : []; } catch { return []; }
    })().map(x => norm(typeof x === "string" ? x : x?.brand)));
    return rows("sm-outreach").filter(o => o.brand && o.status === "replied" && !blocked.has(norm(o.brand))).map(o => {
      const text = String(o.reply || o.note || "").slice(0, 180), name = String(o.brand).trim();
      return {
        name, handle: name.startsWith("@") ? name : "", channel: "Instagram", source: "Brand outreach", stage: "qualified", utmSource: "outreach",
        tags: ["outreach", "replied"], note: text ? "Outreach reply: " + text : "Replied to outreach", detail: text, via: "Replied to outreach"
      };
    });
  }

  // utm is the tag its share link carries, so a form lead can be traced back to the place that sent it.
  const SOURCES = [
    { id: "dm", label: "Messages", icon: "inbox", people: () => inboxPeople("dm"), section: "inbox" },
    { id: "comment", label: "Comments", icon: "message-circle", people: () => inboxPeople("comment"), section: "comments" },
    { id: "whatsapp", label: "WhatsApp", icon: "contact", people: whatsappPeople, section: "whatsapp" },
    { id: "outreach", label: "Outreach", icon: "send", people: outreachPeople, section: "outreach" }
  ];
  const LINKS = [
    { id: "bio-link", label: "Link in bio", hint: "Your profile link", action: "bio", button: "Add to bio links" },
    { id: "post", label: "Post or story", hint: "Goes into a new caption", action: "post", button: "Use in a post" },
    { id: "comment-dm", label: "Comment to DM", hint: "Sent to people who comment a word", action: "dm", button: "Use in a post" },
    { id: "dm", label: "Message replies", hint: "Send it to people who ask" },
    { id: "comment", label: "Comment replies", hint: "Answer with the link" },
    { id: "whatsapp", label: "WhatsApp", hint: "For chats and status" },
    { id: "outreach", label: "Outreach emails", hint: "For brands you contact" },
    { id: "ads", label: "Ads", hint: "The address your ad opens" }
  ];
  const STAGES = nameStages([["lead", "Lead"], ["qualified", "Qualified"], ["proposal", "Proposal"], ["customer", "Customer"]]);
  const LOST = nameStages([["lost", "Lost"]])[0], isOpen = c => c.stage !== "customer" && c.stage !== "lost"; // no deal now: its own column, and no reminders
  const stageLabel = id => [...STAGES, LOST].find(s => s[0] === id)?.[1] || "Lead";
  const SITES = "sm-sites", CRM = "sm-contacts", PREFS = "sm-prefs", WA = "sm-wa-tools", DAY = 864e5;
  const MAX_PAGES = 30, MAX_REMINDERS = 200, SHOWN = 6;

  function originOf(c) {
    if (c.channel === "Website / Funnel") return "form";
    if (norm(c.source) === "added by hand") return "other";
    const from = norm(c.source) + " " + (c.tags || []).map(norm).join(" ");
    if (/comment/.test(from)) return "comment";
    if (/outreach/.test(from)) return "outreach";
    if (/whatsapp/.test(from + " " + norm(c.channel))) return "whatsapp";
    if (/message|inbox|\bdm\b/.test(from)) return "dm";
    return "other";
  }

  function waitingPeople(source) {
    const crm = window.OmniContacts;
    if (!crm?.createFinder) return [];
    const find = crm.createFinder();
    return source.people().filter(p => { const c = find(p); return !c || (!c.optedOut && !crm.hasFunnel(c)); });
  }

  function shareLink(proj, api, id) {
    const base = api.safeUrl(proj.domain);
    if (!/^https?:/.test(base)) return "";
    const url = new URL(base);
    url.searchParams.set("utm_source", id);
    url.searchParams.set("utm_medium", id === "ads" ? "paid" : "social");
    url.searchParams.set("utm_campaign", api.slug(proj.name, "funnel"));
    return url.href;
  }

  // True when a text already carries this funnel's address.
  function usesLink(text, proj, api) {
    const base = api.safeUrl(proj.domain);
    if (!/^https?:/.test(base)) return false;
    const u = new URL(base), safe = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), path = u.pathname.replace(/\/$/, "").toLowerCase();
    // /offer is not /offer-2. On a whole domain only the start and the pages of this funnel count, not a blog next to it.
    const pages = ["index", ...(proj.pages || []).map(pg => api.slug(pg.slug || pg.title, "page"))].map(safe).join("|");
    return new RegExp("(?:^|[^\\w.@-])(?:www\\.)?" + safe(u.host + path) + (path ? "" : "(?!:\\d)(?:/(?:" + pages + ")(?:\\.html)?)?/?(?!/)") + "(?![\\w%-]|\\.\\w)").test(String(text || "").toLowerCase());
  }

  /* ---- Saving ---- */
  const obj = key => {
    try { const v = JSON.parse(localStorage.getItem(key) || "null"); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; }
    catch { return {}; }
  };
  function write(key, value) {
    const raw = JSON.stringify(value);
    try { localStorage.setItem(key, raw); }
    catch { toast("Browser storage is full. Nothing was changed. Export a backup in Settings and clear old data."); return false; }
    window.recordBackupBaselineKey?.(key, raw);
    return true;
  }
  // One step back, only while nothing else has written to the same list since.
  function undoOf(key, before, after) {
    const saved = localStorage.getItem(key);
    return () => {
      if (localStorage.getItem(key) !== saved) return toast("Something changed since then, so this can’t be undone.");
      try { if (before === null) localStorage.removeItem(key); else localStorage.setItem(key, before); }
      catch { return toast("Browser storage is full. This could not be undone."); }
      window.recordBackupBaselineKey?.(key, before);
      after();
    };
  }
  const refresh = () => window.OmniSites.render();

  // Follow-up plan, stage notes, suggested post and typed-in visits live in sm-prefs next to the other
  // settings, because the Sites list only keeps fields it knows.
  function planOf(id) {
    const list = obj(PREFS).funnels, p = (Array.isArray(list) ? list : []).find(x => x && x.id === id) || {};
    const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
    return {
      id, on: p.on === true, since: Number(p.since) || 0,
      steps: (Array.isArray(p.steps) ? p.steps : []).filter(s => s && s.id && STAGES.some(x => x[0] === s.stage))
        .map(s => ({ id: String(s.id), stage: s.stage, day: Math.min(90, Math.max(0, Math.round(Number(s.day)) || 0)), text: String(s.text || "").slice(0, 1000) }))
        .sort((a, b) => STAGES.findIndex(x => x[0] === a.stage) - STAGES.findIndex(x => x[0] === b.stage) || a.day - b.day),
      stages: isObj(p.stages) ? p.stages : {}, visits: isObj(p.visits) ? p.visits : {}, visitsAt: Number(p.visitsAt) || 0,
      post: isObj(p.post) ? p.post : null
    };
  }
  function savePlan(id, change) {
    const prefs = obj(PREFS), plan = planOf(id);
    let list = (Array.isArray(prefs.funnels) ? prefs.funnels : []).filter(x => x && x.id && x.id !== id);
    if (list.length > 150) { const known = new Set(projects().map(p => p.id)); list = list.filter(x => known.has(x.id)); }
    change(plan);
    return write(PREFS, { ...prefs, funnels: [...list, plan] });
  }
  const projects = () => window.OmniSites?.listProjects?.() || rows(SITES);

  function saveProject(id, change) {
    if ($("site-form-review")?.dataset.unsaved) { toast("Copy your unsaved changes in Edit first."); return null; }
    const before = localStorage.getItem(SITES), list = window.OmniSites.load(), proj = list.find(p => p.id === id);
    if (!proj) { toast("This project is not here anymore."); return null; }
    if (change(proj) === false) return null;
    if (!write(SITES, list)) { window.OmniSites.load(); return null; }
    return undoOf(SITES, before, refresh);
  }

  function patchContact(id, change, text, source = "Funnel") {
    const crm = window.OmniContacts, before = localStorage.getItem(CRM), list = crm.load(), c = list.find(x => x.id === id);
    if (!c) { toast("This person is not in Contacts anymore."); return null; }
    const now = new Date().toISOString();
    change(c);
    if (text) c.timeline = [{ at: now, source, text }, ...(c.timeline || [])].slice(0, 100);
    c.updatedAt = now;
    if (!write(CRM, list)) { crm.load(); return null; }
    crm.render();
    return undoOf(CRM, before, () => { crm.load(); crm.render(); refresh(); });
  }

  /* ---- Time ---- */
  const dayStart = t => new Date(t).setHours(0, 0, 0, 0);
  const daysTo = t => Math.round((dayStart(t) - dayStart(Date.now())) / DAY);
  const shortDate = t => new Date(t).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const dueWord = t => { const n = daysTo(t); return n === 0 ? "today" : n === 1 ? "tomorrow" : n === -1 ? "yesterday" : n < 0 ? -n + " days ago" : "on " + shortDate(t); };
  const parseDay = v => Date.parse(/^\d{4}-\d{2}-\d{2}$/.test(v || "") ? v + "T12:00" : v || "") || 0;
  const newest = (c, test) => Math.max(0, ...(c.timeline || []).filter(t => test(norm(t?.text))).map(t => Date.parse(t.at || "") || 0));
  const stageSince = c => newest(c, t => t.endsWith("moved to " + norm(stageLabel(c.stage)))) || Date.parse(c.createdAt || "") || Date.now();

  // Who spoke last, per contact: unanswered rows of Messages and Comments, and WhatsApp chats on this device.
  function talkIndex() {
    const crm = window.OmniContacts, map = new Map(), chats = new Map();
    if (!crm?.createFinder) return { map, chats };
    const find = crm.createFinder(), keep = (c, talk) => { if (c && talk.at >= (map.get(c.id)?.at || 0)) map.set(c.id, talk); };
    rows("sm-inbox").forEach(m => {
      const name = String(m.sender || "").trim();
      if (!name) return;
      const c = find({ name, handle: name.startsWith("@") ? name : "", channel: m.platform || "Instagram" });
      keep(c, { kind: m.kind === "comment" ? "comment" : "dm", ref: m.id, at: parseDay(m.received_at), waiting: m.status === "new" || m.status === "read" });
    });
    rows("sm-wa-local-threads").forEach(t => {
      const c = find({ name: t.displayName || t.phone, phone: t.phone || "", channel: "WhatsApp Business" }), last = (Array.isArray(t.messages) ? t.messages : []).at(-1);
      if (!c) return;
      if (!chats.has(c.id)) chats.set(c.id, t.id);
      if (last) keep(c, { kind: "whatsapp", ref: t.id, at: Date.parse(last.timestamp || "") || 0, waiting: last.direction === "inbound" });
    });
    return { map, chats };
  }

  /* ---- Follow-up reminders ---- */
  function dueAt(c, step, plan, name) {
    const base = Math.max(stageSince(c), plan.since, newest(c, t => t.startsWith("added to " + norm(name)) || /^updated .*attribution/.test(t)));
    if (!step.day) return base;
    const at = new Date(base);
    at.setDate(at.getDate() + step.day);
    at.setHours(10, 0, 0, 0);
    // A late message moves the next one, so nobody gets two on the same day.
    const after = plan.steps.filter(s => s.stage === step.stage && c.follow?.[s.id]).map(s => (Date.parse(c.follow[s.id]) || 0) + (step.day - s.day) * DAY);
    return Math.max(at.getTime(), ...after.map(t => new Date(t).setHours(10, 0, 0, 0)));
  }
  const nextStepOf = (c, plan) => plan.steps.find(s => s.stage === c.stage && !(c.follow && c.follow[s.id]));
  function followUps(live, plan, name) {
    if (!plan.on) return [];
    return live.map(c => { const step = nextStepOf(c, plan); return step && { c, step, at: dueAt(c, step, plan, name) }; }).filter(Boolean).sort((a, b) => a.at - b.at);
  }
  function fillText(text, c, link) {
    const first = String(c.name || "").trim().split(/\s+/)[0] || "";
    return text.replace(/\{name\}/gi, first || "there").replace(/\{link\}/gi, link || "[your link]");
  }

  // The bell and WhatsApp, Tools already list what is in sm-wa-tools, so due follow-ups go there.
  const isMine = x => !!x && typeof x === "object" && String(x.id || "").startsWith("ff_") && x.funnelId;
  const waTools = () => localStorage.getItem(WA) ? obj(WA) : obj("wt-wa-tools-v1");
  const reminders = () => { const list = waTools().scheduled; return (Array.isArray(list) ? list : []).filter(isMine); };
  let flowApi = null;
  function syncReminders() {
    const crm = window.OmniContacts;
    if (!crm?.funnelContacts) return;
    const saved = obj(PREFS).funnels, on = (Array.isArray(saved) ? saved : []).filter(p => p?.on === true && p.id);
    const tools = waTools(), all = Array.isArray(tools.scheduled) ? tools.scheduled : [], mine = all.filter(isMine);
    if (!on.length && !mine.length) return;
    const list = projects();
    // A list that could not be read is no reason to drop reminders. A list that is really empty is.
    if (!list.length && localStorage.getItem(SITES) !== "[]") return;
    const { chats } = on.length ? talkIndex() : { chats: new Map() }, others = all.filter(x => !isMine(x)), old = new Map(mine.map(x => [x.id, x]));
    const full = on.length ? new Map(rows(SITES).map(p => [p.id, p])) : new Map();
    const want = on.flatMap(({ id }) => {
      const proj = list.find(p => p.id === id), plan = planOf(id);
      if (!proj) return [];
      const link = flowApi && full.get(id) ? shareLink(full.get(id), flowApi, "dm") : "";
      return followUps(crm.funnelContacts(proj).filter(c => !c.optedOut), plan, proj.name).map(({ c, step, at }) => {
        const key = "ff_" + c.id + "_" + step.id;
        return { id: key, chat: chats.get(c.id) || "", name: c.name, msg: fillText(step.text, c, link), at: new Date(at).toISOString(),
          label: proj.name + ", " + stageLabel(step.stage) + " day " + step.day, createdAt: old.get(key)?.createdAt || new Date().toISOString(), funnelId: id, contactId: c.id, stepId: step.id };
      });
    }).sort((a, b) => a.at.localeCompare(b.at)).slice(0, Math.max(0, MAX_REMINDERS - others.length));
    if (JSON.stringify(want) === JSON.stringify(mine)) return;
    if (write(WA, { ...tools, scheduled: [...others, ...want] })) try { renderNavCounts(); } catch { /* the page is still starting */ }
  }

  function markDone(contactId, step, funnelName) {
    return patchContact(contactId, c => { c.follow = { ...(c.follow && typeof c.follow === "object" ? c.follow : {}), [step.id]: new Date().toISOString() }; },
      "Follow-up done: " + stageLabel(step.stage) + ", day " + step.day + " (" + funnelName + ")", "Follow-up");
  }

  /* ---- Where people come from ---- */
  function sourceData(proj, api) {
    const all = rows("sm-posts"), text = p => [p.text, p.comment, ...Object.values(p.variants && typeof p.variants === "object" ? p.variants : {})].join(" ");
    const dm = all.filter(p => p.dm && typeof p.dm === "object" && (p.dm.siteId === proj.id || usesLink(p.dm.link, proj, api)));
    const links = all.filter(p => usesLink(text(p), proj, api));
    const ads = rows("sm-campaigns").filter(c => c.funnelId ? c.funnelId === proj.id : (c.funnelName && norm(c.funnelName) === norm(proj.name)) || usesLink(c.destinationUrl, proj, api))
      .map(c => ({ ...c, ...window.OmniCampaigns?.resultsOf?.(c.id) })); // the same totals as Ads & Campaigns
    return { dm, links, ads, bio: rows("sm-bio").filter(b => usesLink(b.url, proj, api)) };
  }
  const total = (list, key) => list.reduce((n, x) => n + (Number(x[key]) > 0 ? Number(x[key]) : 0), 0);
  const postFacts = list => {
    const posted = list.filter(p => p.status === "posted").length, clicks = total(list, "result_clicks");
    return [plural(list.length, "post"), posted && posted + " posted", clicks && plural(clicks, "click") + " noted"].filter(Boolean).join(", ");
  };

  const item = (attr, text, danger = false) => `<button type="button" class="plain${danger ? " danger-text" : ""}" ${attr}>${escH(text)}</button>`;
  const menu = (label, items) => `<details class="site-menu ff-menu"><summary class="ghost v-quiet" aria-label="${escH(label)}">${icon("ellipsis")}</summary><div class="site-menu-list">${items}</div></details>`;
  const quiet = (attr, text, label = "") => `<button type="button" class="ghost small v-quiet" ${attr}${label ? ` aria-label="${escH(label)}"` : ""}>${escH(text)}</button>`;
  const small = (attr, text, label = "") => `<button type="button" class="ghost small" ${attr}${label ? ` aria-label="${escH(label)}"` : ""}>${escH(text)}</button>`;

  // Every place people can come from: whether it is in use, its number and what a click does.
  function places(v) {
    const { proj, people, waiting, data, known } = v;
    const count = id => people.filter(c => originOf(c) === id).length;
    // A lead from the tracked link of a campaign says "meta" or "google", with the tag of that campaign.
    const tags = new Set(data.ads.flatMap(c => [c.tag, ...(Array.isArray(c.oldTags) ? c.oldTags : [])]).map(norm).filter(Boolean));
    const fromAd = c => norm(c.utmSource) === "ads" || (tags.has(norm(c.utmCampaign)) && !LINKS.some(l => l.id === norm(c.utmSource)));
    const counted = id => known?.sources.find(s => norm(s.source) === id);
    const leads = id => counted(id)?.leads || people.filter(c => originOf(c) === "form" && (id === "ads" ? fromAd(c) : norm(c.utmSource) === id)).length;
    const facts = (id, other) => [counted(id)?.visits && plural(counted(id).visits, "visit"), leads(id) && plural(leads(id), "lead")].filter(Boolean).join(", ") || other;
    const shared = [
      { id: "post", ico: "square-pen", label: "Posts", used: data.links.length, num: facts("post", plural(data.links.length, "post")), say: postFacts(data.links), see: 'data-ff-posts="links"', start: 'data-ff-use="post"', word: "Write a post" },
      { id: "comment-dm", ico: "message-circle", label: "Comment to DM", used: data.dm.length, num: facts("comment-dm", plural(data.dm.length, "post")), say: postFacts(data.dm), see: 'data-ff-posts="dm"', start: 'data-ff-use="dm"', word: "Write a post" },
      { id: "bio-link", ico: "library-big", label: "Link in bio", used: data.bio.length, num: facts("bio-link", "In your links"), say: "In your bio links", see: "data-ff-bio", start: 'data-ff-use="bio"', word: "Add the link" },
      { id: "ads", ico: "megaphone", label: "Ads", used: data.ads.length, num: facts("ads", plural(data.ads.length, "campaign")), say: plural(data.ads.length, "campaign"), see: 'data-ff-ads="open"' }
    ].filter(p => p.id !== "ads" || (p.used && $("s-campaigns")));
    const wrote = waiting.map(({ source, people: list }) => {
      const n = count(source.id);
      return { id: source.id, ico: source.icon, label: source.label, used: n || list.length, num: n ? plural(n, "person", "people") : "", say: plural(n, "person", "people") + " added", see: `data-ff-open="${source.section}"`,
        add: list.length ? quiet(`data-ff-add="${source.id}"`, "Add " + (list.length > 99 ? "99+ people" : plural(list.length, "person", "people")), "Choose people from " + source.label + ", " + list.length + " not in any funnel yet") : "", start: `data-ff-open="${source.section}"`, word: "Open" };
    });
    // A person counts once: with the place that sent them, or with the form.
    const from = new Set(shared.filter(p => p.used).map(p => p.id));
    const form = people.filter(c => originOf(c) === "form" && !(from.has("ads") && fromAd(c)) && !from.has(norm(c.utmSource))).length, hand = count("other"), own = proj.host?.online;
    return [...shared, ...wrote,
      { id: "form", ico: "globe", label: "Lead form", used: form, num: plural(form, "lead"), say: plural(form, "lead") + " in Contacts", see: 'data-ff-stage=""', add: own ? "" : quiet('id="ff-import" data-ff-import', "Import", "Import leads from a CSV file"), start: "data-ff-import", word: "Import leads" },
      { id: "hand", ico: "user-check", label: "Added by hand", used: hand, num: plural(hand, "person", "people"), say: plural(hand, "person", "people"), see: 'data-ff-stage=""' }
    ].filter(p => p.used || p.start);
  }

  function sourcesHtml(v) {
    const { list } = v, on = list.filter(p => p.used), off = list.filter(p => !p.used), ico = p => `<span class="ff-row-ico">${icon(p.ico)}</span>`;
    return `<h2 id="ff-in-title" tabindex="-1">People come in</h2>
      ${on.length ? `<ul class="ff-list">${on.map(p => `<li class="ff-row"><button type="button" class="ff-row-open" ${p.see} aria-label="${escH(p.label + ", " + p.say)}">${ico(p)}<b>${escH(p.label)}</b><span class="ff-row-num">${escH(p.num)}</span></button>${p.add || ""}</li>`).join("")}</ul>` : '<p class="ff-none">No post, chat or form brings people here yet.</p>'}
      ${off.length ? `<details class="ff-fold" id="ff-more-sources"${v.sourcesOpen ? " open" : ""}><summary>Add a source</summary><ul class="ff-list">${off.map(p => `<li class="ff-row"><span class="ff-row-open">${ico(p)}<b>${escH(p.label)}</b></span>${quiet(p.start, p.word, p.word + ", " + p.label)}</li>`).join("")}</ul></details>` : ""}`;
  }

  /* ---- Steps ---- */
  const formLeads = (v, page) => v.people.filter(c => originOf(c) === "form" && norm(String(c.source || "").split("›")[1]) === norm(page.title)).length;
  const visitsOf = (v, page) => Number(v.plan.visits[page.id]) > 0 ? Number(v.plan.visits[page.id]) : 0;
  // The owner's server counts its own pages. Without it, visits are the numbers someone typed in.
  const countOf = (v, page) => v.known ? { visits: v.known.visits(page.id), leads: v.known.leads(page.id) } : { visits: visitsOf(v, page), leads: formLeads(v, page) };
  const share = (part, whole) => whole && part <= whole ? Math.round(part / whole * 100) + "%" : "";

  // A step that talks about WhatsApp but has no number yet.
  const wantsChat = page => /^url:\s*$/.test(page?.next || "") && /whatsapp/i.test([page.title, ...(page.blocks || []).map(b => b?.cta)].join(" "));

  function stepParts(v, page, i, api) {
    const { proj, steps } = v, funnel = proj.kind === "funnel", next = api.nextStep(proj, page), title = page.title || "Untitled", id = escH(page.id);
    const code = page.mode === "code", form = !code && api.blocks(proj, page).find(b => b.type === "form" && !b.hidden), dest = form && api.formDestination(form.formAction);
    const ordered = steps[i + 1], now = countOf(v, page), after = ordered && countOf(v, ordered).visits;
    const broken = v.checks.find(c => c.id === "links")?.problems.some(p => p.page === page.id), fix = (words, attr) => `<button type="button" class="plain ff-fix" ${attr}><span class="v-status late">${escH(words)}</span></button>`;
    const where = `data-ff-step-set="${id}" data-field="next"`, host = next?.url ? api.safeUrl(next.url) : "";
    const lost = funnel && i > 0 && !steps.some(p => p !== page && api.nextStep(proj, p)?.page === page);
    const state = dest?.kind === "disabled" ? fix("Form not connected", `data-ff-go="edit" data-page="${id}" data-focus="[data-dest]"`)
      : next?.missing ? fix("Leads to a removed step", where)
      : next && !next.page && !host ? fix(wantsChat(page) ? "Needs your WhatsApp number" : "Needs a web address", where)
      : broken ? fix("Button goes nowhere", where)
      : lost ? '<span class="v-status draft">No step leads here</span>'
      : now.visits || now.leads ? `<span class="v-meta">${escH([now.visits && plural(now.visits, "visit"), now.leads && plural(now.leads, "lead")].filter(Boolean).join(", "))}</span>`
      : code ? '<span class="v-meta">Your own code</span>' : form ? v.checks.find(c => c.id === "forms")?.problems.length ? fix("Leads do not arrive yet", `data-ff-go="edit" data-page="${id}" data-focus="[data-dest]"`) : '<span class="v-meta">Form connected</span>' : "";
    const goes = !funnel || !next || next.missing ? (funnel && !next && ordered && !broken ? "Ends here" : "") : next.page ? (next.page === ordered ? "" : "Opens " + (next.page.title || "Untitled")) : /^https:\/\/wa\.me\//.test(host) ? "Opens WhatsApp" : host ? "Opens " + host.replace(/^https?:\/\//, "").split(/[/?#]/)[0] : "";
    const linked = !funnel || next?.page === ordered, two = Array.isArray(page.ab?.variantB) ? (page.ab.split ? "Two versions run" : page.ab.active === "B" ? "Version B in use" : "") : "";
    const pic = `<button type="button" class="ff-page" data-ff-go="edit" data-page="${id}" aria-label="Edit ${escH(title)}">${api.thumb(proj, page)}</button>
      ${steps.length > 1 ? `<button type="button" class="ff-grip" data-ff-grip="${id}" aria-label="Move ${escH(title)}, ${i + 1} of ${steps.length}. Drag, or press the arrow keys." title="Drag to move"></button>` : ""}`;
    const text = `<div class="ff-step-head"><b class="ff-step-name">${escH(title)}</b>${proj.kind === "bio" ? "" : menu("More for " + title,
        item(`data-ff-go="edit" data-page="${id}"`, "Edit the page") + item(`data-ff-step-set="${id}" data-field="title"`, "Rename") + (funnel ? item(where, "Where it leads") : "") + item(`data-ff-step-copy="${id}"`, "Duplicate")
        + (i ? item(`data-ff-step-move="${id}" data-to="${i - 1}"`, "Move earlier") : "") + (ordered ? item(`data-ff-step-move="${id}" data-to="${i + 1}"`, "Move later") : "") + (steps.length > 1 ? item(`data-ff-step-del="${id}"`, "Remove", true) : ""))}</div>
      ${state}${goes ? `<span class="v-meta">${escH(goes)}</span>` : ""}${two ? `<span class="v-meta">${two}</span>` : ""}
      ${ordered ? `<div class="ff-gap${linked ? "" : " is-cut"}"><small>${linked && funnel ? share(after, now.visits) : ""}</small>${proj.kind === "bio" ? "" : `<button type="button" class="ff-plus" data-ff-add-after="${id}" aria-label="Add a ${funnel ? "step" : "page"} after ${escH(title)}" title="Add here"></button>`}</div>` : ""}`;
    return { pic, text };
  }

  // The pictures are small live pages, so a step is only drawn again when it really changed.
  const drawn = new WeakMap();
  function fill(box, html) {
    if (!box || drawn.get(box) === html) return false;
    box.innerHTML = html;
    drawn.set(box, html);
    return true;
  }
  function paintSteps(host, v, api) {
    const { proj, steps, list, live } = v, funnel = proj.kind === "funnel", bio = proj.kind === "bio", on = list.filter(p => p.used), box = part(host, "steps"), word = funnel ? "step" : "page";
    if (!box.querySelector("#ff-steps")) box.innerHTML = `<h2 class="sr-only" id="ff-steps-title">The way through</h2><div class="ff-line-row"><button type="button" class="ff-end ff-from" data-ff-focus="ff-in-title"></button><ol class="ff-steps" id="ff-steps"></ol><button type="button" class="ff-add-step" id="ff-add-step"></button><button type="button" class="ff-end ff-to" data-ff-focus="ff-board-title"></button></div><div class="ff-line-foot"></div>`;
    const from = box.querySelector(".ff-from"), to = box.querySelector(".ff-to"), add = $("ff-add-step"), ol = $("ff-steps"), old = new Map([...ol.children].map(li => [li.dataset.ffStep, li]));
    from.hidden = !on.length;
    fill(from, `<span class="ff-end-pics">${on.slice(0, 4).map(p => icon(p.ico)).join("")}</span><b>${plural(on.length, "source")}</b>`);
    from.setAttribute("aria-label", "People come from " + plural(on.length, "place") + ". Show them");
    steps.forEach((page, i) => {
      const li = old.get(page.id) || Object.assign(document.createElement("li"), { className: "ff-step", innerHTML: '<div class="ff-step-pic"></div><div class="ff-step-text"></div>' });
      li.dataset.ffStep = page.id;
      const { pic, text } = stepParts(v, page, i, api);
      fill(li.children[0], pic);
      fill(li.children[1], text);
      if (ol.children[i] !== li) ol.insertBefore(li, ol.children[i] || null);
    });
    while (ol.children.length > steps.length) ol.lastChild.remove();
    ol.classList.toggle("is-linked", funnel);
    add.hidden = bio;
    fill(add, `<i aria-hidden="true"></i><span>Add a ${word}</span>`);
    to.hidden = !live.length;
    fill(to, `<span class="ff-end-pics">${live.slice(0, 3).map(c => faceChip(c.name, "", "s")).join("")}</span><b>${plural(live.length, "person", "people")}</b>`);
    to.setAttribute("aria-label", plural(live.length, "person", "people") + " in this " + v.kindWord + ". Show them");
    const legal = proj.pages.filter(api.isLegal), typedIn = !v.known && steps.some(p => visitsOf(v, p)), foot = [];
    if (legal.length) foot.push(`<span>On every page:</span>${legal.map(p => quiet(`data-ff-go="edit" data-page="${escH(p.id)}"`, p.title || "Untitled", "Edit " + (p.title || "Untitled"))).join("")}`);
    if (v.known?.counted) foot.push("<span>Counted by your server, last 30 days</span>");
    else if (v.link) foot.push(`${typedIn ? `<span>Visits you typed in${v.plan.visitsAt ? " on " + escH(shortDate(v.plan.visitsAt)) : ""}</span>` : ""}${quiet("data-ff-visits", typedIn ? "Update" : "Add visit numbers", "Type in the visits your web host counted")}`);
    fill(box.querySelector(".ff-line-foot"), foot.map(x => `<p>${x}</p>`).join(""));
  }

  /* ---- Next thing to do ---- */
  const brackets = b => /\[[^\]\n]{2,}\]/.test(b.heading || "") ? "heading" : /\[[^\]\n]{2,}\]/.test(b.body || "") ? "body" : "";
  function openWords(proj, api) {
    for (const page of proj.pages) {
      if (page.mode === "code") continue;
      const blocks = api.blocks(proj, page), i = blocks.findIndex(brackets);
      if (i >= 0) return { page, i, field: brackets(blocks[i]) };
    }
    return null;
  }

  function nextAction(v, api) {
    const { proj, checks, waiting, people, live, talk, due, plan, data, kindWord } = v, funnel = proj.kind === "funnel";
    const asked = live.filter(c => talk.map.get(c.id)?.waiting).map(c => ({ c, at: talk.map.get(c.id).at })).sort((a, b) => a.at - b.at);
    if (asked.length) {
      const { c, at } = asked[0], n = -daysTo(at);
      return { title: asked.length > 1 ? asked.length + " people wait for your answer." : c.name + " waits for your answer.",
        text: (asked.length > 1 ? "Start with " + c.name + ". " : "") + (n > 0 ? "The last message came " + plural(n, "day") + " ago." : "The last message came today."), button: "Answer", attr: `data-ff-talk="${escH(c.id)}"` };
    }
    const now = due.filter(f => f.at <= Date.now());
    if (now.length) return { title: now.length > 1 ? now.length + " follow-ups are due." : "Follow up with " + now[0].c.name + ".", text: "The text is ready. You read it and send it yourself.", button: now.length > 1 ? "See follow-ups" : "Open", attr: 'data-ff-focus="ff-follow-title"' };
    const chat = proj.pages.some(p => /^url:https:\/\/wa\.me\/\d/.test(p.next || "") || wantsChat(p));
    const urgent = ["forms", "links", "sample"].map(id => checks.find(c => c.id === id)?.problems[0]).find(p => p && !((chat || proj.kind === "bio") && /^No lead form yet/.test(p.text)));
    if (urgent && wantsChat(proj.pages.find(p => p.id === urgent.page)) && /^(?:#se-next|\[data-blk-to)/.test(urgent.focus || "")) return { title: "Add your WhatsApp number.", text: "The button in “" + (proj.pages.find(p => p.id === urgent.page).title || "Untitled") + "” opens a chat with you after that.", button: "Add number", attr: `data-ff-step-set="${escH(urgent.page)}" data-field="next"` };
    if (urgent && /^#se-next/.test(urgent.focus || "")) return { title: urgent.text + ".", text: "Fix this first, or people stop there.", button: urgent.fix, attr: `data-ff-step-set="${escH(urgent.page)}" data-field="next"` };
    if (urgent) return { title: urgent.text + ".", text: funnel ? "Fix this first, or the funnel can’t bring in leads." : "Fix this before the page goes online.", button: urgent.fix, attr: `data-ff-go="${escH(urgent.view || "edit")}" data-page="${escH(urgent.page || "")}" data-focus="${escH(urgent.focus || "")}"` };
    const words = openWords(proj, api);
    if (words) return { title: "Fill in the words in [brackets].", text: "Start with " + (words.page.title || "the first page") + ". The preview shows the page as you type.", button: "Edit text", attr: `data-ff-go="edit" data-page="${escH(words.page.id)}" data-focus="${escH(`[data-blk-idx="${words.i}"][data-blk-field="${words.field}"]`)}"` };
    if (!api.safeUrl(proj.domain)) return { title: "Ready to go online.", text: "Choose where it goes. After that every post, chat and ad gets its own link.", button: "Publish", attr: 'data-ff-go="publish"' };
    if (api.changed(proj)) return { title: "Your last changes are not online yet.", text: "People still see the version you published before.", button: "Update the pages", attr: 'data-ff-go="publish"' };
    const connected = data.links.length || data.dm.length || data.bio.length || data.ads.length;
    if (!connected && !people.length) return funnel
      ? { title: "Nothing sends people here yet.", text: "Write a post where people comment a word and get the link in a message.", button: "New post with Comment to DM", attr: 'data-ff-use="dm"' }
      : { title: "Share the link to bring in the first lead.", text: "Each place gets its own link, so you can see which one works.", button: "See share links", attr: 'data-ff-focus="ff-share-title"' };
    const n = waiting.reduce((sum, w) => sum + w.people.length, 0);
    if (n) return { title: plural(n, "person has", "people have") + " talked to you but aren’t in any funnel.", text: "Pick the ones who fit this offer and follow them from lead to customer.", button: "Review people", attr: `data-ff-add="${waiting.find(w => w.people.length).source.id}"` };
    if (!people.length) return { title: "Share the link to bring in the first lead.", text: "Each place gets its own link, so you can see which one works.", button: "See share links", attr: 'data-ff-focus="ff-share-title"' };
    if (!plan.on && live.some(isOpen)) return { title: "Nobody reminds you to follow up yet.", text: "Turn on reminders and the bell tells you who to write to, with the text ready.", button: plan.steps.length ? "Turn on reminders" : "Use the starter plan", attr: "data-ff-plan-start" };
    const unpaid = live.find(c => c.stage === "customer" && c.dealValue === null);
    if (unpaid) return { title: "What did " + unpaid.name + " pay?", text: "Add the amount and this " + kindWord + " shows what it really brings in.", button: "Add the amount", attr: `data-ff-value="${escH(unpaid.id)}"` };
    const slow = live.filter(isOpen).map(c => ({ c, days: -daysTo(stageSince(c)) })).sort((a, b) => b.days - a.days)[0];
    if (slow && slow.days >= 7) return { title: slow.c.name + " has been in " + stageLabel(slow.c.stage) + " for " + slow.days + " days.", text: "Write to them, move them on, or close it in Contacts.", button: "Write to them", attr: `data-ff-talk="${escH(slow.c.id)}"` };
    return { calm: true, title: "Nothing is waiting here.", text: due.length ? "Next follow-up: " + due[0].c.name + ", " + dueWord(due[0].at) + "." : "Bring in more people with a new post.", button: "New post", attr: 'data-ff-use="post"' };
  }

  /* ---- People by stage ---- */
  let phoneStage = "", openStages = new Set(), planOpen = null;
  function personCard(v, c) {
    const talk = v.talk.map.get(c.id), at = STAGES.findIndex(s => s[0] === c.stage), next = STAGES[at + 1], back = STAGES[at - 1];
    const days = -daysTo(stageSince(c)), wait = talk?.waiting ? Math.max(0, -daysTo(talk.at)) : -1, id = escH(c.id), from = originOf(c);
    const place = from === "form" ? "Lead form" : SOURCES.find(s => s.id === from)?.label || c.source || "Contacts";
    const value = worthOf(c);
    return `<li class="ff-card" data-ff-card="${id}">${faceChip(c.name, c.channel && c.channel !== "Website / Funnel" ? c.channel : "", "s")}<div class="ff-card-main">
      <button type="button" class="ff-name" data-ff-person="${id}" aria-label="Open ${escH(c.name)} in Contacts">${escH(c.name)}</button>
      <span class="v-meta">${escH(place)}, ${days > 0 ? plural(days, "day") : "today"}</span>
      ${wait >= 0 ? `<button type="button" class="plain ff-fix" data-ff-talk="${id}" aria-label="${escH("Answer " + c.name)}"><span class="v-status ${wait > 1 ? "late" : "draft"}">${wait ? "Waits " + plural(wait, "day") : "Wrote today"}</span></button>` : ""}</div>
      <span class="ff-value">${value}</span>${menu("More for " + c.name,
        (next ? item(`data-ff-move="${id}" data-to="${next[0]}"`, "Move to " + next[1]) : "") + (back ? item(`data-ff-move="${id}" data-to="${back[0]}"`, "Back to " + back[1]) : "") + (isOpen(c) ? item(`data-ff-move="${id}" data-to="lost"`, "Move to " + LOST[1]) : "")
        + item(`data-ff-talk="${id}"`, wait >= 0 ? "Answer" : "Write to them") + item(`data-ff-value="${id}"`, value ? "Change the value" : "Add a value") + item(`data-ff-person="${id}"`, "Open in Contacts"))}</li>`;
  }

  function boardHtml(v) {
    const { live, people, plan, proj, waiting, talk } = v, cols = live.some(c => c.stage === "lost") ? [...STAGES, LOST] : STAGES;
    const by = id => live.filter(c => c.stage === id).sort((a, b) => (talk.map.get(b.id)?.waiting ? 1 : 0) - (talk.map.get(a.id)?.waiting ? 1 : 0) || stageSince(a) - stageSince(b));
    if (!cols.some(s => s[0] === phoneStage)) phoneStage = STAGES.find(s => by(s[0]).length)?.[0] || "lead";
    const hasWaiting = waiting.find(w => w.people.length), won = worthOfAll(by("customer")), open = worthOfAll(live.filter(isOpen)), customers = by("customer").length, out = people.length - live.length;
    const facts = [won && won + " won", open && open + " still open", customers && customers + " of " + live.length + " became " + (customers === 1 ? "a customer" : "customers"), out && plural(out, "person", "people") + " opted out"].filter(Boolean).join(", ");
    const body = !live.length ? `<div class="empty"><b>Nobody is in this ${v.kindWord} yet.</b> Leads of your form come here, or add people yourself.
        <div class="emptyact">${hasWaiting ? small(`data-ff-add="${hasWaiting.source.id}"`, "Add from " + hasWaiting.source.label) : small('data-ff-new-person=""', "Add a person")}</div></div>`
      : `<div class="ff-tabs" role="group" aria-label="Stage to show">${cols.map(([id, label]) => `<button type="button" data-ff-tab="${id}" data-ff-drop="${id}" aria-pressed="${id === phoneStage}"><span>${label}</span><b>${by(id).length}</b></button>`).join("")}</div>
        <div class="ff-board">${cols.map(([id, label]) => {
        const list = by(id), all = openStages.has(proj.id + id), worth = worthOfAll(list), note = plan.stages[id];
        return `<section class="ff-stagecol" data-ff-drop="${id}"${id === phoneStage ? " data-on" : ""} aria-label="${label}, ${plural(list.length, "person", "people")}">
          <div class="ff-stage-head"><h3${note ? ` title="${escH(note)}"` : ""}>${label} <span>${list.length}</span></h3><span class="ff-worth">${escH(worth)}</span></div>
          ${list.length ? `<ul class="ff-cards">${(all ? list : list.slice(0, SHOWN)).map(c => personCard(v, c)).join("")}</ul>${list.length > SHOWN ? quiet(`data-ff-more="${id}" aria-expanded="${all}"`, all ? "Show fewer" : "Show all " + list.length) : ""}`
            : `<p class="ff-none">${id === "customer" ? "No customer yet" : "Nobody here"}</p>`}</section>`;
      }).join("")}</div>`;
    return `<div class="ff-sec-head"><div><h2 id="ff-board-title" tabindex="-1">People</h2>${facts ? `<p class="v-meta">${escH(facts)}</p>` : ""}</div>
      ${live.length ? quiet('data-ff-new-person=""', "Add a person") : ""}</div>${body}`;
  }

  /* ---- Follow-up section ---- */
  function followHtml(v) {
    const { plan, due, live, proj } = v, now = due.filter(f => f.at <= Date.now()), later = due.filter(f => f.at > Date.now()), link = v.link;
    const gaps = f => /\[[^\]\n]{2,}\]/.test(fillText(f.step.text, f.c, link));
    const row = f => `<li class="ff-due" data-ff-due="${escH(f.c.id)}">${faceChip(f.c.name, "", "s")}<div class="ff-due-main"><b>${escH(f.c.name)}</b> <span class="v-meta">${stageLabel(f.step.stage)}, due ${dueWord(f.at)}</span><p>${escH(fillText(f.step.text, f.c, link))}</p>
        ${gaps(f) ? `<span class="v-status draft">${!link && /\{link\}/i.test(f.step.text) ? "Needs the address of this " + v.kindWord : "Fill in the words in [brackets]"}</span>` : ""}</div>
      <div class="ff-due-acts">${small(`data-ff-talk="${escH(f.c.id)}"`, "Open chat", "Open the chat with " + f.c.name + " and the text")}${menu("More for " + f.c.name,
        item(`data-ff-done="${escH(f.c.id)}"`, "Mark as done") + item(`data-ff-text="${escH(f.c.id)}"`, "Copy the text") + item(`data-ff-msg="${escH(f.step.id)}"`, "Change this message"))}</div></li>`;
    const open = planOpen === null ? false : planOpen;
    const plans = `<details class="ff-fold ff-plan" id="ff-plan"${open ? " open" : ""}><summary>${plan.steps.length ? "Message plan, " + plural(plan.steps.length, "message") : "Write your own messages"}</summary>
      <p class="hintline">Day 1 is one day after a person reaches the stage. {name} becomes their first name, {link} your share link.</p>
      <div class="ff-plan-grid">${STAGES.map(([id, label]) => { const list = plan.steps.filter(s => s.stage === id); return `<section aria-label="${label} messages">
        <div class="ff-plan-head"><h3>${label}</h3>${quiet(`data-ff-meaning="${id}"`, plan.stages[id] ? String(plan.stages[id]).slice(0, 60) : "What does it mean?", (plan.stages[id] ? String(plan.stages[id]).slice(0, 60) : "What does it mean?") + " Describe the stage " + label)}</div>
        ${list.length ? `<ul>${list.map(s => `<li><b>Day ${s.day}</b><p>${escH(s.text)}</p>${menu("More for day " + s.day + ", " + label, item(`data-ff-msg="${escH(s.id)}"`, "Edit") + item(`data-ff-msg-del="${escH(s.id)}"`, "Remove", true))}</li>`).join("")}</ul>` : '<p class="ff-none">No message</p>'}
        ${quiet(`data-ff-msg="" data-stage="${id}"`, "Add a message", "Add message for " + label)}</section>`; }).join("")}</div></details>`;
    const onOff = plan.steps.length ? `<label class="ff-switch"><input type="checkbox" role="switch" id="ff-plan-on"${plan.on ? " checked" : ""}><span>Remind me</span></label>` : "";
    const state = !plan.steps.length ? `<p class="ff-none">A first message and a reminder for each stage. You read each one and send it yourself.</p>${small("data-ff-plan-start", "Use the starter plan")}`
      : !plan.on ? '<p class="ff-none">Reminders are off.</p>'
      : now.length ? `<ul class="ff-dues">${now.slice(0, 10).map(row).join("")}</ul>${now.length > 10 ? `<p class="hintline">And ${now.length - 10} more. They show up as you finish these.</p>` : ""}`
      : `<p class="ff-none">${live.length ? "Nothing is due now." : "Starts with the first person."}</p>`;
    const inside = `${state}${plan.on && later.length ? `<p class="ff-later">Next: ${later.slice(0, 3).map(f => escH(f.c.name + " " + dueWord(f.at))).join(", ")}${later.length > 3 ? " and " + (later.length - 3) + " more" : ""}</p>` : ""}${plans}`;
    // Nobody to write to yet: one quiet line that opens.
    if (!live.length) return `<details class="ff-fold" id="ff-follow-fold"${v.followOpen ? " open" : ""}><summary id="ff-follow-title" tabindex="0">Follow-up</summary><div class="ff-fold-in">${onOff}${inside}</div></details>`;
    return `<div class="ff-sec-head"><h2 id="ff-follow-title" tabindex="-1">Follow-up</h2>${onOff}</div>${inside}`;
  }

  /* ---- What to improve next: only from facts of these pages and numbers that are known ---- */
  function better(v, api) {
    const { proj, steps, known, people, live, plan } = v, out = [], first = steps[0], say = (title, why, word, attr) => out.push({ title, why, word, attr });
    if (!first || proj.kind === "bio") return out;
    const blocks = first.mode === "code" ? [] : api.blocks(proj, first), at = type => blocks.findIndex(b => b.type === type && !b.hidden), edit = (page, focus = "") => `data-ff-go="edit" data-page="${escH(page.id)}"${focus ? ` data-focus="${escH(focus)}"` : ""}`;
    for (const page of steps) {
      const result = page.ab?.split && api.verdict(proj, page);
      if (result?.win) say(`Version ${result.win} of “${page.title}” brings more leads`, "The difference is large enough to trust.", "See the numbers", edit(page));
    }
    const now = countOf(v, first), formPage = steps.find(p => p.mode !== "code" && api.blocks(proj, p).some(b => b.type === "form" && !b.hidden)), form = formPage && api.blocks(proj, formPage).find(b => b.type === "form" && !b.hidden);
    const asked = form ? (form.fields || []).filter(f => f.required && f.type !== "consent").length : 0;
    if (formPage) {
      const seen = countOf(v, formPage), rate = seen.visits ? seen.leads / seen.visits : 0;
      if (seen.visits >= 100 && rate < .05) say(`${plural(seen.leads, "lead")} from ${plural(seen.visits, "visit")} on “${formPage.title}”`, asked > 3 ? `The form asks for ${asked} things. Try with fewer.` : "Try a second version with another first line.", "Edit the page", edit(formPage));
      else if (asked > 4) say(`The form asks for ${asked} things`, "Ask only for what you need to answer. The rest can wait for the chat.", "Shorten it", edit(formPage));
    }
    for (const [i, page] of steps.entries()) {
      const a = countOf(v, page).visits, b = steps[i + 1] && countOf(v, steps[i + 1]).visits;
      if (a >= 100 && steps[i + 1] && b / a < .1 && page !== formPage) say(`Few people go on from “${page.title}”`, `${b.toLocaleString("en")} of ${a.toLocaleString("en")} opened the next step.`, "Edit the page", edit(page));
    }
    if (blocks.length) {
      const hero = blocks[at("hero")];
      if (hero && !hero.image && !blocks.some(b => ["image", "gallery", "video"].includes(b.type) && !b.hidden)) say("The first page has no picture", "Show the result, the place or the person behind it.", "Add one", edit(first, `[data-blk-idx="${at("hero")}"]`));
      if (at("proof") < 0) say("Nobody speaks for you yet", "One real sentence from a customer answers doubts better than your own words.", "Add a quote", edit(first, "[data-add-block], .site-add>summary"));
    }
    if (formPage && steps.indexOf(formPage) === steps.length - 1 && proj.kind === "funnel") say("The form is the last step", "Add a thank you page that says what happens next.", "Add it", 'data-ff-add-after=""');
    const best = Object.entries(live.reduce((n, c) => { const from = originOf(c); n[from] = (n[from] || 0) + 1; return n; }, {})).sort((a, b) => b[1] - a[1])[0];
    if (best && live.length >= 5 && best[1] / live.length > .5 && v.link) { const where = SOURCES.find(s => s.id === best[0])?.label; if (where) say(`${where} brings ${best[1]} of ${live.length} people`, "Do more of what works before you try something new.", "New post", 'data-ff-use="post"'); }
    return out;
  }
  function betterHtml(v, api) {
    const list = better(v, api);
    return !list.length ? "" : `<h2 id="ff-better-title">What to improve next</h2><ul class="ff-list">${list.slice(0, 3).map(x => `<li class="ff-row"><div class="v-row-main"><b>${escH(x.title)}</b><span class="v-meta">${escH(x.why)}</span></div>${quiet(x.attr, x.word, x.word + ": " + x.title)}</li>`).join("")}</ul>`;
  }

  function shareHtml(v, api) {
    const { data, proj } = v, posts = n => n && "In " + plural(n, "post");
    const placed = { post: posts(data.links.length), "comment-dm": posts(data.dm.length), "bio-link": data.bio.length && "In your bio links", ads: data.ads.length && "In " + plural(data.ads.length, "campaign") };
    // The usual places and the ones in use come first, the rest is behind "More links".
    const first = link => ["bio-link", "post", "comment-dm"].includes(link.id) || Boolean(placed[link.id]);
    const row = link => `<li class="ff-row"><div class="v-row-main"><b>${escH(link.label)}</b>${placed[link.id] ? `<span class="v-meta">${escH(placed[link.id])}</span>` : ""}</div>${quiet(`data-ff-copy="${link.id}"`, "Copy", "Copy the link for " + link.label)}</li>`;
    return `<h2 id="ff-share-title" tabindex="-1">Share links</h2>${!v.link ? `<p class="ff-none">Each place gets its own link once this ${v.kindWord} has an address.</p>${quiet('data-ff-go="publish" data-focus="#site-domain"', "I have an address")}`
      : `<ul class="ff-list">${LINKS.filter(first).map(row).join("")}</ul><details class="ff-fold" id="ff-more-links"${v.linksOpen ? " open" : ""}><summary>More links</summary><ul class="ff-list">${LINKS.filter(link => !first(link)).map(row).join("")}</ul></details>`}`;
  }

  /* ---- The whole tab ---- */
  function view(proj, api) {
    const crm = window.OmniContacts, people = crm?.funnelContacts ? crm.funnelContacts({ id: proj.id, name: proj.name }) : [], live = people.filter(c => !c.optedOut), plan = planOf(proj.id);
    return { proj, people, live, plan, steps: api.stepsOf(proj), known: api.results(proj), talk: people.length ? talkIndex() : { map: new Map(), chats: new Map() }, due: followUps(live, plan, proj.name), checks: api.checks(proj), data: sourceData(proj, api),
      waiting: SOURCES.map(source => ({ source, people: waitingPeople(source) })), link: shareLink(proj, api, "dm"), kindWord: proj.kind === "funnel" ? "funnel" : proj.kind === "bio" ? "page" : "site" };
  }

  // A part is drawn again after a change, so the pressed button gets its focus back.
  const focusKey = el => {
    if (!el) return "";
    if (el.id) return "#" + CSS.escape(el.id);
    const d = [...el.attributes].filter(a => a.name.startsWith("data-ff-") || ["data-field", "data-to", "data-page", "data-stage"].includes(a.name));
    return d.length ? el.tagName.toLowerCase() + d.map(a => `[${a.name}="${CSS.escape(a.value)}"]`).join("") : "";
  };
  const part = (host, name) => host.querySelector(`[data-part="${name}"]`);

  function render(host, proj, api) {
    if (!host || !proj) return;
    flowApi = api;
    syncReminders();
    const v = view(proj, api), fresh = [null, "[]"].includes(localStorage.getItem(SITES)) && !v.people.length, held = host.contains(document.activeElement) ? document.activeElement : null, back = focusKey(held);
    // A field of the parts below is never drawn while someone is choosing in an open menu.
    if (host.dataset.ffFor !== proj.id || !part(host, "steps")) {
      host.dataset.ffFor = proj.id;
      host.innerHTML = `<div data-part="offer"></div><section class="ff-line" data-part="steps" aria-labelledby="ff-steps-title"></section><section class="ff-next" data-part="next" aria-label="Next thing to do"></section>
        <section class="ff-people" data-part="people" aria-labelledby="ff-board-title"></section><section class="ff-follow" data-part="follow" aria-labelledby="ff-follow-title"></section>
        <div class="ff-two"><section class="ff-in" data-part="in" aria-labelledby="ff-in-title"></section><section class="ff-share" data-part="share" aria-labelledby="ff-share-title"></section></div>
        <section class="ff-better" data-part="better"></section><input type="file" id="ff-import-file" accept=".csv,text/csv" hidden aria-label="CSV file from your form service">`;
    }
    v.list = places(v);
    v.sourcesOpen = $("ff-more-sources")?.open;
    v.linksOpen = $("ff-more-links")?.open;
    v.followOpen = $("ff-follow-fold")?.open;
    const action = nextAction(v, api), tips = betterHtml(v, api);
    fill(part(host, "offer"), fresh ? window.OmniFunnelTemplates?.offer?.() || "" : "");
    paintSteps(host, v, api);
    part(host, "next").classList.toggle("is-calm", Boolean(action.calm));
    part(host, "next").hidden = fresh;
    fill(part(host, "next"), `<div><b>${escH(action.title)}</b><p>${escH(action.text)}</p></div><button type="button" class="${action.calm ? "ghost" : "btn"}" ${action.attr}>${escH(action.button)}</button>`);
    fill(part(host, "people"), boardHtml(v));
    fill(part(host, "follow"), followHtml(v));
    fill(part(host, "in"), sourcesHtml(v));
    fill(part(host, "share"), shareHtml(v, api));
    fill(part(host, "better"), tips);
    part(host, "better").hidden = !tips;
    host.querySelector("[data-camp-funnel]")?.remove(); // Ads & Campaigns adds its part again with today's numbers.
    api.paintThumbs(host);
    if (back && !(held.isConnected && document.activeElement === held)) { try { host.querySelector(back)?.focus({ preventScroll: true }); } catch { /* the pressed control is gone */ } }
  }

  /* ---- Add people ---- */
  let picking = null;
  function peopleDialog() {
    let d = $("ff-people");
    if (d) return d;
    document.body.insertAdjacentHTML("beforeend", `<dialog class="ask ff-dialog" id="ff-people" aria-labelledby="ff-people-title"><form method="dialog" class="ask-pad" id="ff-people-form">
      <h2 class="sectitle nomargin" id="ff-people-title"></h2><p class="hintline" id="ff-people-sub"></p>
      <label class="ff-all"><input type="checkbox" id="ff-all" checked><span>Select all</span></label>
      <ul class="ff-people-list" id="ff-people-list"></ul>
      <div class="row ff-dialog-acts"><button type="button" class="ghost" id="ff-people-cancel">Cancel</button><button type="submit" class="btn" id="ff-people-ok"></button></div></form></dialog>`);
    d = $("ff-people");
    const boxes = () => [...$("ff-people-list").querySelectorAll("input")];
    const count = () => {
      const all = boxes(), n = all.filter(b => b.checked).length;
      $("ff-people-ok").textContent = n ? "Add " + plural(n, "person", "people") : "Add people";
      $("ff-people-ok").disabled = !n;
      $("ff-all").checked = n === all.length;
      $("ff-all").indeterminate = n > 0 && n < all.length;
    };
    d.addEventListener("change", e => {
      if (e.target.id === "ff-all") boxes().forEach(b => { b.checked = e.target.checked; });
      count();
    });
    d.addEventListener("click", e => { if (e.target === d) d.close(); });
    $("ff-people-cancel").addEventListener("click", () => d.close());
    $("ff-people-form").addEventListener("submit", e => {
      e.preventDefault();
      const job = picking;
      if (!job) return d.close();
      const chosen = boxes().filter(b => b.checked).map(b => job.people[Number(b.value)]).filter(Boolean)
        .map(({ detail, via, ...person }) => ({ ...person, note: "Added to " + job.funnel.name + ". " + person.note }));
      const result = window.OmniContacts.addToFunnel(chosen, job.funnel);
      d.close();
      if (!result.ok) return toast(result.reason === "none" ? "They are already in a funnel, or Contacts is full."
        : result.reason === "quota" ? "Browser storage is full. Nobody was added." : "Contacts could not be saved. Nobody was added.");
      window.OmniSites.render();
      const n = result.added + result.linked;
      toast(plural(n, "person", "people") + " added to " + job.funnel.name + (result.skipped ? ". " + result.skipped + " skipped" : ""), () => {
        if (!result.undo()) return toast("Contacts changed since then, so this can’t be undone.");
        window.OmniSites.render();
      });
      document.querySelector(`#site-view-flow [data-ff-add="${job.source}"], #site-view-flow [data-ff-stage=""]`)?.focus({ preventScroll: true });
    });
    d.countPicked = count;
    return d;
  }

  function addPeople(id, proj) {
    const source = SOURCES.find(s => s.id === id);
    if (!source) return;
    const people = waitingPeople(source).slice(0, 200);
    if (!people.length) return toast("Everyone from " + source.label + " is already in a funnel.");
    const d = peopleDialog();
    picking = { source: id, people, funnel: { id: proj.id, name: proj.name } };
    $("ff-people-title").textContent = "Add people from " + source.label;
    $("ff-people-sub").textContent = "They are saved in Contacts under “" + proj.name + "”. Nothing is sent to them.";
    $("ff-people-list").innerHTML = people.map((p, i) => `<li><label class="ff-person"><input type="checkbox" value="${i}" checked>
      <span><b>${escH(p.name)}</b> <small>${escH(p.via)}</small>${p.detail ? `<span class="ff-person-msg">${escH(p.detail)}</span>` : ""}</span></label></li>`).join("");
    d.countPicked();
    d.showModal();
  }

  /* ---- One dialog for the small forms ---- */
  let job = null;
  function form({ title, sub = "", body, ok = "Save", focus, submit }) {
    let d = $("ff-form");
    if (!d) {
      document.body.insertAdjacentHTML("beforeend", `<dialog class="ask ff-dialog" id="ff-form" aria-labelledby="ff-form-title"><form method="dialog" class="ask-pad" id="ff-form-body" novalidate>
        <h2 class="sectitle nomargin" id="ff-form-title"></h2><p class="hintline" id="ff-form-sub"></p><div class="ff-dialog-body" id="ff-form-fields"></div><p class="ff-error" id="ff-form-error" role="alert"></p>
        <div class="row ff-dialog-acts"><button type="button" class="ghost" id="ff-form-cancel">Cancel</button><button type="submit" class="btn" id="ff-form-ok"></button></div></form></dialog>`);
      d = $("ff-form");
      $("ff-form-cancel").addEventListener("click", () => d.close());
      d.addEventListener("click", e => { if (e.target === d) d.close(); });
      $("ff-form-body").addEventListener("submit", e => {
        e.preventDefault();
        const fail = (text, name) => { $("ff-form-error").textContent = text; $("ff-form-body").elements[name]?.focus(); return false; };
        $("ff-form-error").textContent = "";
        if (job?.submit(Object.fromEntries(new FormData($("ff-form-body"))), fail) !== false) d.close();
      });
      $("ff-form-body").addEventListener("change", () => job?.change?.());
    }
    job = { submit };
    $("ff-form-title").textContent = title;
    $("ff-form-sub").textContent = sub;
    $("ff-form-sub").hidden = !sub;
    $("ff-form-fields").innerHTML = body;
    $("ff-form-error").textContent = "";
    $("ff-form-ok").textContent = ok;
    d.showModal();
    ($("ff-form-body").elements[focus] || $("ff-form-fields").querySelector("input,select,textarea,button"))?.focus();
    return d;
  }
  const field = (name, label, control, hint = "") => `<div class="ff-field" data-field-box="${name}"><label class="flabel" for="ff-f-${name}">${escH(label)}</label>${control}${hint ? `<p class="hintline">${escH(hint)}</p>` : ""}</div>`;
  const input = (name, value = "", more = "") => `<input id="ff-f-${name}" name="${name}" type="text" autocomplete="off" value="${escH(value)}" ${more}>`;
  const select = (name, list, value) => `<select id="ff-f-${name}" name="${name}">${list.map(([v, l]) => `<option value="${escH(v)}"${v === value ? " selected" : ""}>${escH(l)}</option>`).join("")}</select>`;

  const moneyOf = text => {
    // "250,50" is 250.50. A comma counts as a separator of thousands only with three digits after it.
    let t = String(text || "").replace(/[$€£\s]/g, "");
    t = /^\d{1,3}(\.\d{3})+,\d{1,2}$/.test(t) ? t.replaceAll(".", "").replace(",", ".") : /^\d+,\d{1,2}$/.test(t) ? t.replace(",", ".") : /^\d{1,3}(,\d{2,3})*,\d{3}(\.\d*)?$/.test(t) ? t.replaceAll(",", "") : t;
    return t === "" ? null : /^\d{1,9}(\.\d{1,2})?$/.test(t) ? Number(t) : undefined;
  };

  /* ---- People ---- */
  function movePerson(proj, id, to) {
    const crm = window.OmniContacts, before = localStorage.getItem(CRM), c = crm.load().find(x => x.id === id);
    if (!c || c.stage === to || ![...STAGES, LOST].some(s => s[0] === to)) return;
    const from = c.stage;
    if (!crm.moveStage(id, to, proj.name)) return toast("Could not move " + c.name + ". Try again.");
    const undo = undoOf(CRM, before, () => { phoneStage = from; crm.load(); crm.render(); refresh(); });
    phoneStage = to;
    refresh();
    toast(c.name + " moved to " + stageLabel(to), undo);
    const card = document.querySelector(`#site-view-flow [data-ff-card="${CSS.escape(id)}"]`);
    card?.querySelector("[data-ff-person]")?.focus({ preventScroll: true });
    card?.classList.add("is-new");
    if (to === "customer" && (c.dealValue === null || c.dealValue === undefined)) setValue(id, true);
  }

  function setValue(id, sold = false) {
    const c = window.OmniContacts.load().find(x => x.id === id);
    if (!c) return;
    const code = window.OmniContacts.currencyOf(c);
    form({
      title: sold ? "What did " + c.name + " pay?" : "Value of " + c.name,
      sub: sold ? "They are a customer now. Leave it empty if you don’t know yet." : "What this sale is worth, or could be worth.",
      body: field("amount", "Amount in " + code, input("amount", c.dealValue ?? "", 'inputmode="decimal" placeholder="250"')),
      submit({ amount }, fail) {
        const value = moneyOf(amount);
        if (value === undefined) return fail("Write a number, for example 250.", "amount");
        if (value === (c.dealValue ?? null)) return;
        const undo = patchContact(id, x => { x.dealValue = value; x.currency = value === null ? "" : code; }, value === null ? "Value removed" : "Value set to " + worthOf({ dealValue: value, currency: code }));
        if (!undo) return false;
        refresh();
        toast(value === null ? "Value removed" : c.name + ": " + worthOf({ dealValue: value, currency: code }), undo);
      }
    });
  }

  const CHANNELS = ["Instagram", "WhatsApp Business", "Facebook Page", "LinkedIn Profile", "TikTok", "YouTube", "X (Twitter)"].map(x => [x, x === "WhatsApp Business" ? "WhatsApp" : x]);
  function newPerson(proj) {
    form({
      title: "Add a person", sub: "Saved in Contacts under “" + proj.name + "”. Nothing is sent to them.", ok: "Add person", focus: "name",
      body: field("name", "Name", input("name", "", 'maxlength="120" placeholder="Sara Khan"'))
        + field("reach", "Phone, email or @name", input("reach", "", 'maxlength="160" placeholder="+971 50 123 4567"'), "So you can write to them from here.")
        + field("channel", "Where you talk to them", select("channel", CHANNELS, "WhatsApp Business"))
        + field("stage", "Stage", select("stage", STAGES, "lead"))
        + field("amount", "Value in " + window.OmniContacts.currencyOf(null) + ", if you know it", input("amount", "", 'inputmode="decimal" placeholder="250"')),
      submit(x, fail) {
        const name = x.name.trim(), reach = x.reach.trim(), value = moneyOf(x.amount);
        if (!name) return fail("Write a name first.", "name");
        if (value === undefined) return fail("Write a number, for example 250.", "amount");
        const mail = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(reach), phone = !mail && /^[+()0-9.\s-]+$/.test(reach) && reach.replace(/\D/g, "").length >= 7;
        if (reach && !mail && !phone && !/^@?[\w.-]{2,60}$/.test(reach)) return fail("Write a phone number with country code, an email or an @name.", "reach");
        const person = { name, channel: x.channel, source: "Added by hand", stage: x.stage, dealValue: value, note: "Added to " + proj.name,
          ...(mail ? { email: reach } : phone ? { phone: reach } : reach ? { handle: "@" + reach.replace(/^@/, "") } : {}) };
        const result = window.OmniContacts.addToFunnel([person], { id: proj.id, name: proj.name });
        if (!result.ok) return fail(result.reason === "none" ? "This person is already in a funnel, opted out, or Contacts is full." : "Contacts could not be saved. Nobody was added.", "name");
        phoneStage = x.stage;
        refresh();
        toast(name + " added to " + proj.name, () => { if (result.undo()) refresh(); else toast("Contacts changed since then, so this can’t be undone."); });
      }
    });
  }

  function openPerson(proj, id) {
    window.OmniContacts.showFunnel(proj.id, "");
    window.OmniContacts.openContact(id);
  }

  function visit(href) {
    const a = document.createElement("a");
    a.href = href;
    if (/^https:/.test(href)) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
    a.click();
  }

  // Opens the place where this person can be answered, with the text ready where that is possible.
  function talkTo(proj, id) {
    const v = view(proj, flowApi), c = v.people.find(x => x.id === id);
    if (!c) return toast("This person is not in Contacts anymore.");
    const talk = v.talk.map.get(id), step = nextStepOf(c, v.plan), text = step && !talk?.waiting ? fillText(step.text, c, v.link) : "";
    const chat = v.talk.chats.get(id), digits = c.phone.replace(/\D/g, "").replace(/^00/, ""), handle = /^@?([A-Za-z0-9_.]{1,30})$/.exec(c.handle)?.[1];
    if (talk && talk.kind !== "whatsapp" && !(chat && !talk.waiting)) {
      openSection(talk.kind === "comment" ? "comments" : "inbox");
      openInboxChat(talk.ref, talk.kind);
      const box = $("chat-reply-" + talk.kind);
      if (box && text && !box.value.trim()) { box.value = text; box.dispatchEvent(new Event("input", { bubbles: true })); }
      if (!box && text) copyText(text, "Text copied. Paste it in the chat.");
      return;
    }
    if (chat) {
      openSection("whatsapp");
      window.OmniWhatsAppHub?.show?.("chats");
      if (window.OmniWhatsAppInbox?.openThread?.(chat, text)) return;
    }
    if (/^[1-9]\d{7,14}$/.test(digits)) return visit("https://wa.me/" + digits + (text ? "?text=" + encodeURIComponent(text) : ""));
    if (/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(c.email)) return visit("mailto:" + encodeURIComponent(c.email).replace(/%40/g, "@") + (text ? "?body=" + encodeURIComponent(text) : ""));
    if (handle && c.channel === "Instagram") { if (text) copyText(text, "Text copied. Paste it in the chat."); return visit("https://www.instagram.com/" + handle + "/"); }
    if (text) copyText(text, "Text copied. Add a phone or email here to write from the app."); else toast("Add a phone, email or @name first.");
    openPerson(proj, id);
  }

  /* ---- Follow-up plan ---- */
  const STARTER = [
    ["lead", 1, "Hi {name}, thanks for your interest. What are you looking for?"], ["lead", 3, "Hi {name}, is this still something you need? I can answer any question here."],
    ["qualified", 2, "Hi {name}, from what you told me I can help. Would you like a price?"],
    ["proposal", 2, "Hi {name}, did you have time to look at the price? I can explain any part."], ["proposal", 5, "Hi {name}, should I keep this open for you or close it for now? Both are fine."],
    ["customer", 14, "Hi {name}, how is it going so far? If you are happy, a short review would help us."]
  ];
  const planId = () => "fu-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  function changePlan(proj, change, message, undoable = true) {
    const before = localStorage.getItem(PREFS);
    if (!savePlan(proj.id, change)) return false;
    const undo = undoOf(PREFS, before, refresh);
    refresh();
    toast(message, undoable ? undo : undefined);
    return true;
  }
  function startPlan(proj) {
    planOpen = true;
    changePlan(proj, plan => {
      if (!plan.steps.length) plan.steps = STARTER.map(([stage, day, text]) => ({ id: planId(), stage, day, text }));
      plan.on = true;
      plan.since = Date.now();
    }, "Reminders are on. Nothing is sent by itself.");
    $("ff-follow-title")?.scrollIntoView({ block: "start" });
    $("ff-follow-title")?.focus({ preventScroll: true });
  }
  function editMessage(proj, id, stage) {
    const old = planOf(proj.id).steps.find(s => s.id === id);
    form({
      title: old ? "Change the message" : "Add a message", sub: "You get a reminder on that day. You read the text and send it yourself.", focus: old ? "text" : "day",
      body: field("stage", "Stage", select("stage", STAGES, old?.stage || stage)) + field("day", "Days after they reach the stage", input("day", old ? old.day : 1, 'inputmode="numeric"'), "0 means the same day.")
        + field("text", "Text", `<textarea id="ff-f-text" name="text" rows="5" maxlength="1000">${escH(old?.text || "Hi {name}, ")}</textarea>`, "{name} becomes their first name, {link} your share link."),
      submit(x, fail) {
        const day = Number(x.day.trim()), text = x.text.trim();
        if (!/^\d{1,2}$/.test(x.day.trim()) || day > 90) return fail("Write a number of days from 0 to 90.", "day");
        if (!text) return fail("Write the text first.", "text");
        planOpen = true;
        return changePlan(proj, plan => {
          const step = plan.steps.find(s => s.id === id);
          if (step) Object.assign(step, { stage: x.stage, day, text });
          else plan.steps.push({ id: planId(), stage: x.stage, day, text });
          if (plan.steps.length === 1 && !plan.on) { plan.on = true; plan.since = Date.now(); }
        }, old ? "Message changed" : "Message added");
      }
    });
  }

  /* ---- Steps ---- */
  const slugOf = (text, pages, own) => {
    const base = String(text || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "step";
    let slug = base;
    for (let n = 2; pages.some(p => p !== own && p.slug === slug); n++) slug = base + "-" + n;
    return slug;
  };
  // Steps keep their order, the legal pages stay behind them.
  const arrange = (p, steps) => { p.pages = [...steps, ...p.pages.filter(flowApi.isLegal)]; };

  function stepForm(proj, pageId, focus) {
    const steps = flowApi.stepsOf(proj), page = steps.find(p => p.id === pageId), funnel = proj.kind === "funnel", word = funnel ? "step" : "page";
    if (!page) return;
    const at = steps.indexOf(page), count = steps.length;
    const raw = String(page?.next || ""), url = raw.startsWith("url:") ? raw.slice(4).trim() : "", chat = /^https:\/\/wa\.me\/(\d+)/.exec(url)?.[1] || "";
    const mode = raw.startsWith("url:") ? (chat || wantsChat(page) ? "chat" : "url") : raw;
    const known = window.OmniWhatsAppHub?.link?.() || "";
    form({
      title: "Change this " + word, focus: focus !== "next" ? "title" : mode === "url" ? "url" : mode === "chat" ? "phone" : "next",
      body: field("title", "Name", input("title", page.title || "", 'maxlength="80" placeholder="Special offer"'))
        + field("slug", "Address part", input("slug", page.slug || "", 'maxlength="60" autocapitalize="off" spellcheck="false"'), "The end of its web address, for example /offer.")
        + (count > 1 ? field("place", "Place", select("place", Array.from({ length: count }, (_, i) => [String(i), i === count - 1 ? "Last" : i === 0 ? "First" : "Number " + (i + 1)]), String(at))) : "")
        + (funnel ? field("next", "Then people go to", select("next", [["", at < count - 1 ? "The step after it" : "Nowhere, this is the last step"], ...steps.filter(p => p !== page).map(p => ["step:" + p.id, p.title || "Untitled"]), ["chat", "A WhatsApp chat with you"], ["url", "Another web address"], ...(at < count - 1 || mode === "none" ? [["none", "Nowhere, people stay here"]] : [])], mode))
          + field("url", "Web address", input("url", chat ? "" : url, 'inputmode="url" autocapitalize="off" spellcheck="false" placeholder="https://cal.com/yourname"'), "For example your calendar, shop or payment page.")
          + field("phone", "Your WhatsApp number", input("phone", chat ? "+" + chat : known ? "+" + (/wa\.me\/(\d+)/.exec(known)?.[1] || "") : "", 'inputmode="tel" placeholder="+971 50 123 4567"'), "With the country code.") : ""),
      submit(x, fail) {
        const title = x.title.trim();
        let next = x.next ?? "";
        if (!title) return fail("Write a name first.", "title");
        if (next === "url") {
          const safe = flowApi.safeUrl(x.url);
          if (!safe) return fail("Write a full web address, for example https://cal.com/yourname.", "url");
          next = "url:" + safe;
        }
        if (next === "chat") {
          const digits = x.phone.replace(/\D/g, "").replace(/^00/, "");
          if (!/^[1-9]\d{7,14}$/.test(digits)) return fail("Write your number with the country code, for example +971 50 123 4567.", "phone");
          next = "url:" + (chat === digits ? url : known.includes("/" + digits) ? known : "https://wa.me/" + digits);
        }
        const undo = saveProject(proj.id, p => {
          const own = p.pages.find(y => y.id === pageId);
          if (!own) return false;
          own.title = title;
          own.slug = slugOf(x.slug || title, p.pages, own);
          if (funnel) own.next = next;
          const rest = flowApi.stepsOf(p).filter(y => y !== own);
          rest.splice(x.place === undefined ? at : Number(x.place), 0, own);
          arrange(p, rest);
        });
        if (!undo) return false;
        refresh();
        toast("Saved", undo);
      }
    });
    const sync = () => { const now = $("ff-f-next")?.value; for (const [name, on] of [["url", now === "url"], ["phone", now === "chat"]]) { const box = document.querySelector(`#ff-form-fields [data-field-box="${name}"]`); if (box) box.hidden = !on; } };
    job.change = sync;
    sync();
  }

  function movePage(proj, id, to) {
    const steps = flowApi.stepsOf(proj), from = steps.findIndex(p => p.id === id);
    if (from < 0 || to < 0 || to >= steps.length || to === from) return;
    const title = steps[from].title || "Untitled";
    const undo = saveProject(proj.id, p => { const list = flowApi.stepsOf(p), [moved] = list.splice(list.findIndex(x => x.id === id), 1); list.splice(to, 0, moved); arrange(p, list); });
    if (!undo) return;
    refresh();
    toast(title + " is now number " + (to + 1), undo);
    document.querySelector(`#ff-steps [data-ff-grip="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
  }

  function removePage(proj, id) {
    const steps = flowApi.stepsOf(proj), at = steps.findIndex(p => p.id === id), page = steps[at];
    if (!page || steps.length < 2) return;
    const active = $("site-page-select")?.value === id, other = steps[at + 1] || steps[at - 1], below = steps[at + 1];
    const undo = saveProject(proj.id, p => {
      const gone = p.pages.find(x => x.id === id);
      p.pages = p.pages.filter(x => x !== gone);
      // Steps that led here now lead to where this one went.
      p.pages.forEach(x => { if (x.next === "step:" + id) x.next = gone.next && gone.next !== "step:" + x.id ? gone.next : below && below.id !== x.id ? "step:" + below.id : "none"; });
    });
    if (!undo) return;
    if (active) flowApi.goTo("flow", other.id); else refresh();
    toast((page.title || "Untitled") + " removed", undo);
    $("ff-add-step")?.focus({ preventScroll: true });
  }

  function visitsForm(proj) {
    const plan = planOf(proj.id);
    form({
      title: "Visits per " + (proj.kind === "funnel" ? "step" : "page"), sub: "Copy the numbers from your website host’s statistics. Use one time range for all of them.",
      body: flowApi.stepsOf(proj).map((p, i) => field("v" + i, p.title || "Untitled", input("v" + i, plan.visits[p.id] || "", 'inputmode="numeric" placeholder="0"'))).join(""),
      submit(x, fail) {
        const visits = {};
        for (const [i, p] of flowApi.stepsOf(proj).entries()) {
          const t = String(x["v" + i] || "").replace(/[,\s]/g, "");
          if (!/^\d{0,9}$/.test(t)) return fail("Write whole numbers only.", "v" + i);
          if (Number(t)) visits[p.id] = Number(t);
        }
        return changePlan(proj, y => { y.visits = visits; y.visitsAt = Date.now(); }, "Visits saved");
      }
    });
  }

  /* ---- Posts, bio links and ads ---- */
  function needAddress() {
    flowApi.goTo("publish", "", "#site-domain");
    toast("Add the web address first, so the post can carry your link.");
  }

  async function newPost(proj, withDm) {
    const link = shareLink(proj, flowApi, withDm ? "comment-dm" : "post");
    if (!link) return needAddress();
    if (editId) { openSection("composer"); return toast("Finish or cancel the post you are editing first. Nothing was changed."); }
    const current = collectComposerDraft();
    if (draftHasContent({ ...current, workspace: "" })) {
      const ok = await askConfirm("Replace your current draft? The new post is for “" + proj.name + "”.", { safeDefault: true, okLabel: "Replace draft" });
      if (!ok) return;
    }
    const idea = planOf(proj.id).post || {}, word = String(idea.words || "INFO").slice(0, 40), allowed = window.OmniPostParts?.DM_PLATFORMS || ["Instagram"];
    const platform = withDm ? (allowed.includes(current.platform) ? current.platform : allowed.includes(idea.platform) ? idea.platform : allowed[0]) : current.platform || idea.platform || "Instagram";
    const own = String(idea.text || "").replace(/\n*Comment [^\n]*$/, "").trim();
    const text = withDm ? String(idea.text || proj.name + "\n\nComment " + word + " and we will send you the link.") : (own || proj.name) + "\n\n" + link;
    resetComposerSettings();
    applyComposerDraft({ platform, account: current.platform === platform ? current.account : "", type: "post", text, workspace: current.workspace,
      ...(withDm ? { dm: { on: true, match: "word", words: word, message: String(idea.message || "Hi {{username}}, here is the link you asked for."), link, siteId: proj.id } } : {}) });
    openSection("composer");
    saveComposerDraft();
    $("p-text").focus();
    toast(/\[[^\]\n]{2,}\]/.test(text) ? "Draft ready. Fill in the words in [brackets]." : withDm ? "Draft ready. The comment word is " + word + "." : "Draft ready with your link");
  }

  function postsForm(proj, kind) {
    const list = sourceData(proj, flowApi)[kind].slice().sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    const status = p => (typeof STATUS_LABEL === "object" && STATUS_LABEL[p.status]) || "Draft";
    form({
      title: kind === "dm" ? "Posts with Comment to DM" : "Posts with your link", sub: plural(list.length, "post") + " for " + proj.name, ok: "Close",
      body: `<ul class="ff-postlist">${list.map(p => `<li><div><b>${escH(p.platform || "Post")}</b> <span>${escH([status(p), p.date, Number(p.result_clicks) > 0 && plural(Number(p.result_clicks), "click"), kind === "dm" && (p.dm.on === false ? "off" : p.dm.match === "any" ? "any comment" : "word: " + p.dm.words)].filter(Boolean).join(", "))}</span>
        <p>${escH(String(p.text || "").slice(0, 160))}</p></div>${small(`data-ff-post="${escH(p.id)}"`, "Open", "Open this " + (p.platform || "") + " post in the queue")}</li>`).join("")}</ul>`,
      submit() {}
    });
  }
  function openPost(id) {
    $("ff-form")?.close();
    openSection("queue");
    clearQueueFilters();
    const row = document.querySelector(`#posts [data-post-id="${CSS.escape(String(id))}"]`);
    if (!row) return toast("Open the full queue to find this post.");
    row.scrollIntoView({ block: "center" });
    (row.querySelector("button,a,input") || row).focus({ preventScroll: true });
  }

  // One campaign opens itself, more than one opens the list.
  function openAds(proj, fresh) {
    const ads = window.OmniCampaigns;
    if (!ads) return openSection("campaigns");
    if (fresh) return ads.newCampaign({ funnelId: proj.id });
    const list = sourceData(proj, flowApi).ads;
    ads.openCampaign(list.length === 1 ? list[0].id : "");
  }

  function openBio() {
    openSection("library");
    if (typeof showLibTab === "function") showLibTab("bio");
    const box = $("bio-name");
    if (!box) return;
    const wrap = box.closest("details");
    if (wrap) wrap.open = true;
    box.scrollIntoView({ block: "center" });
    box.focus({ preventScroll: true });
  }

  /* ---- Drag: steps along the row, people between stages. Mouse, pen and touch. ---- */
  let dragged = false; // the click that ends a drag must not open anything
  function drag(e, { start, move, end }) {
    const x0 = e.clientX, y0 = e.clientY, scroll0 = window.scrollY;
    let x = x0, y = y0, on = false, raf = 0;
    const step = () => move(x - x0, y - y0 + window.scrollY - scroll0, x, y);
    const edge = () => {
      const gap = 80, by = y < gap ? -Math.ceil((gap - y) / 6) : y > innerHeight - gap ? Math.ceil((y - innerHeight + gap) / 6) : 0;
      if (by) { window.scrollBy(0, by); step(); }
      raf = requestAnimationFrame(edge);
    };
    const onMove = ev => {
      if (ev.pointerId !== e.pointerId) return;
      x = ev.clientX; y = ev.clientY;
      if (!on) { if (Math.hypot(x - x0, y - y0) < 6) return; on = true; start(); raf = requestAnimationFrame(edge); }
      step();
    };
    const stop = ev => {
      if (ev.pointerId !== undefined && ev.pointerId !== e.pointerId) return;
      if (ev.type === "keydown" && ev.key !== "Escape") return;
      cancelAnimationFrame(raf);
      for (const [name, fn] of [["pointermove", onMove], ["pointerup", stop], ["pointercancel", stop], ["keydown", stop]]) window.removeEventListener(name, fn, true);
      if (!on) return;
      dragged = true;
      setTimeout(() => { dragged = false; });
      end(ev.type === "pointerup");
    };
    for (const [name, fn] of [["pointermove", onMove], ["pointerup", stop], ["pointercancel", stop], ["keydown", stop]]) window.addEventListener(name, fn, true);
  }

  // The steps stand side by side on a wide screen and below each other on a phone.
  function dragStep(e, proj, card) {
    const list = [...card.parentElement.children], me = list.indexOf(card), row = card.closest(".ff-line-row"), scroll0 = row.scrollLeft;
    let home, across = true, target = me;
    const shift = by => across ? `translateX(${by}px)` : `translateY(${by}px)`;
    drag(e, {
      start() {
        const at = list.map(el => el.getBoundingClientRect());
        across = at.length < 2 || Math.abs(at[1].left - at[0].left) > Math.abs(at[1].top - at[0].top);
        home = at.map((r, i) => ({ el: list[i], from: across ? r.left : r.top, size: across ? r.width : r.height }));
        card.parentElement.classList.add("is-sorting");
        card.classList.add("is-drag");
      },
      move(dx, dy, x) {
        const edge = row.getBoundingClientRect();
        if (across && x > edge.right - 60) row.scrollLeft += 10; else if (across && x < edge.left + 60) row.scrollLeft -= 10;
        const by = across ? dx + row.scrollLeft - scroll0 : dy, start = home[me].from + by, stop = start + home[me].size, gap = home.length > 1 ? home[1].from - home[0].from - home[0].size : 0, room = home[me].size + gap;
        card.style.setProperty("transform", shift(by));
        target = me;
        home.forEach((h, i) => { const mid = h.from + h.size / 2; if (i < me && start < mid) target = Math.min(target, i); if (i > me && stop > mid) target = i; });
        home.forEach((h, i) => { if (i !== me) h.el.style.setProperty("transform", i > me && i <= target ? shift(-room) : i < me && i >= target ? shift(room) : ""); });
      },
      end(drop) {
        card.parentElement.classList.remove("is-sorting");
        card.classList.remove("is-drag");
        list.forEach(el => el.style.removeProperty("transform"));
        if (drop && target !== me) movePage(proj, card.dataset.ffStep, target);
      }
    });
  }

  function dragPerson(e, proj, card) {
    const host = $("site-view-flow"), id = card.dataset.ffCard, from = card.closest("[data-ff-drop]")?.dataset.ffDrop;
    let over = null;
    const light = el => { if (over === el) return; over?.classList.remove("is-over"); over = el; over?.classList.add("is-over"); };
    drag(e, {
      start() { card.classList.add("is-drag"); host.classList.add("is-moving"); },
      move(dx, dy, x, y) {
        card.style.setProperty("transform", `translate(${dx}px, ${dy}px)`);
        const el = document.elementFromPoint(x, y)?.closest("[data-ff-drop]");
        light(el && host.contains(el) && el.dataset.ffDrop !== from ? el : null);
      },
      end(drop) {
        const to = over?.dataset.ffDrop;
        light(null);
        card.classList.remove("is-drag");
        host.classList.remove("is-moving");
        card.style.removeProperty("transform");
        if (drop && to) movePerson(proj, id, to);
      }
    });
  }

  /* ---- Clicks ---- */
  function showFollowUp(item) {
    window.OmniSites.openProject(item.funnelId, "flow");
    const row = document.querySelector(`#site-view-flow [data-ff-due="${CSS.escape(item.contactId)}"]`) || $("ff-follow-title");
    row?.scrollIntoView({ block: "center" });
    (row?.querySelector("button") || row)?.focus({ preventScroll: true });
  }

  function bind(host, api, current) {
    if (!host) return;
    flowApi = api;
    window.OmniFunnelTemplates?.mountMenu?.();
    host.addEventListener("click", e => {
      if (dragged) return;
      if (e.target.closest("#ff-plan>summary")) { planOpen = !$("ff-plan").open; return; }
      const proj = current(), b = e.target.closest("button");
      if (!b || !proj) return;
      const d = b.dataset, has = name => d[name] !== undefined;
      if (has("ffGo")) return api.goTo(d.ffGo, d.page, d.focus);
      if (has("ffAdd")) return addPeople(d.ffAdd, proj);
      if (has("ffOpen")) return openSection(d.ffOpen);
      if (has("ffStage")) return window.OmniContacts.showFunnel(proj.id, d.ffStage);
      if (has("ffFocus")) { const to = $(d.ffFocus), fold = to?.closest("details"); if (fold) fold.open = true; to?.scrollIntoView({ block: "center" }); return to?.focus({ preventScroll: true }); }
      if (has("ffJump") || has("ffTab")) {
        phoneStage = d.ffJump || d.ffTab;
        host.querySelectorAll(".ff-stagecol").forEach(x => x.toggleAttribute("data-on", x.dataset.ffDrop === phoneStage));
        host.querySelectorAll("[data-ff-tab]").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.ffTab === phoneStage)));
        if (!has("ffJump")) return;
        host.querySelector(`.ff-stagecol[data-ff-drop="${phoneStage}"]`)?.scrollIntoView({ block: "center" });
        return host.querySelector(`.ff-stagecol[data-ff-drop="${phoneStage}"] button`)?.focus({ preventScroll: true });
      }
      if (has("ffMore")) { const key = proj.id + d.ffMore; if (!openStages.delete(key)) openStages.add(key); return refresh(); }
      if (has("ffPerson")) return openPerson(proj, d.ffPerson);
      if (has("ffValue")) return setValue(d.ffValue);
      if (has("ffMove")) return movePerson(proj, d.ffMove, d.to);
      if (has("ffTalk")) return talkTo(proj, d.ffTalk);
      if (has("ffNewPerson")) return newPerson(proj);
      if (has("ffStepMove")) return movePage(proj, d.ffStepMove, Number(d.to));
      if (has("ffStepCopy")) { const copy = api.duplicate(d.ffStepCopy); if (copy) host.querySelector(`[data-ff-step="${CSS.escape(copy)}"] button`)?.focus(); return; }
      if (has("ffAddAfter") || b.id === "ff-add-step") return api.addStep(d.ffAddAfter || "");
      if (has("ffStepSet")) return stepForm(proj, d.ffStepSet, d.field);
      if (has("ffStepDel")) return removePage(proj, d.ffStepDel);
      if (has("ffVisits")) return visitsForm(proj);
      if (has("ffPlanStart")) return startPlan(proj);
      if (has("ffMsg")) return editMessage(proj, d.ffMsg, d.stage);
      if (has("ffMsgDel")) { planOpen = true; return changePlan(proj, plan => { plan.steps = plan.steps.filter(s => s.id !== d.ffMsgDel); }, "Message removed"); }
      if (has("ffMeaning")) {
        const id = d.ffMeaning, now = String(planOf(proj.id).stages[id] || "");
        return form({ title: "What " + stageLabel(id) + " means here", sub: "A few words, so everyone moves people at the same moment.", body: field("note", "Meaning", input("note", now, 'maxlength="60" placeholder="Asked for the guide"')),
          submit: x => { planOpen = true; return changePlan(proj, plan => { plan.stages = { ...plan.stages, [id]: x.note.trim() }; }, "Saved"); } });
      }
      if (has("ffText") || has("ffDone")) {
        const id = d.ffText || d.ffDone, v = view(proj, api), due = v.due.find(f => f.c.id === id);
        if (!due) return refresh();
        if (has("ffText")) return copyText(fillText(due.step.text, due.c, v.link), "Text copied");
        const undo = markDone(id, due.step, proj.name);
        if (!undo) return;
        refresh();
        toast("Follow-up with " + due.c.name + " done", undo);
        return $("ff-follow-title")?.focus({ preventScroll: true });
      }
      if (has("ffPosts")) return postsForm(proj, d.ffPosts);
      if (has("ffAds")) return openAds(proj, d.ffAds === "new");
      if (has("ffBio")) return openBio();
      if (b.id === "ff-import" || has("ffImport")) return $("ff-import-file").click();
      if (has("ffCopy")) return copyText(shareLink(proj, api, d.ffCopy), "Link copied");
      if (d.ffUse === "post" || d.ffUse === "dm") return newPost(proj, d.ffUse === "dm");
      if (d.ffUse === "bio") {
        const link = shareLink(proj, api, "bio-link");
        if (!link) return needAddress();
        if (addBioLink(proj.name, link)) refresh();
      }
    });
    host.addEventListener("pointerdown", e => {
      if (e.button || !(e.target instanceof Element)) return;
      const proj = current(), mouse = e.pointerType === "mouse", grip = e.target.closest(mouse ? "[data-ff-grip],.ff-page" : "[data-ff-grip]"), card = e.target.closest("[data-ff-card]");
      if (grip && proj) return grip.closest("#ff-steps").children.length > 1 && dragStep(e, proj, grip.closest(".ff-step"));
      // On a touch screen the page scrolls here, and the menu of a person moves them.
      if (!card || !proj || !mouse || e.target.closest("summary,.site-menu-list,a,input,select,.ff-fix")) return;
      e.preventDefault();
      dragPerson(e, proj, card);
    });
    host.addEventListener("keydown", e => {
      const grip = e.target instanceof Element && e.target.closest("[data-ff-grip]"), by = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key], proj = current();
      if (!grip || !by || !proj) return;
      e.preventDefault();
      movePage(proj, grip.dataset.ffGrip, api.stepsOf(proj).findIndex(p => p.id === grip.dataset.ffGrip) + by);
    });
    host.addEventListener("change", async e => {
      if (e.target.id === "ff-plan-on") {
        const on = e.target.checked, proj = current();
        if (proj) changePlan(proj, plan => { plan.on = on; if (on) plan.since = Date.now(); }, on ? "Reminders are on. Nothing is sent by itself." : "Reminders are off");
        return;
      }
      if (e.target.id !== "ff-import-file") return;
      const file = e.target.files[0], proj = current();
      e.target.value = "";
      if (!file || !proj) return;
      if (file.size > 2 * 1024 * 1024) return toast("This file is over 2 MB. Export a smaller date range.");
      const defaults = { funnelId: proj.id, funnelName: proj.name };
      try {
        const result = window.OmniContacts.importCsvText(await file.text(), undefined, defaults);
        if (!result.ok) return toast(result.message);
      } catch { return toast("This file could not be read. Export a CSV from your form service."); }
      window.OmniSites.render();
    });
  }

  document.addEventListener("click", e => {
    const b = e.target instanceof Element && e.target.closest("[data-ff-post]");
    if (b) openPost(b.dataset.ffPost);
  });

  /* The bell and WhatsApp, Tools show the same reminders. Done there counts here, and a click in the bell
     opens the person in the funnel. Runs before the page's own handlers, which may redraw those lists. */
  let doneThere = null;
  document.addEventListener("click", e => {
    const t = e.target instanceof Element ? e.target : null;
    if (!t) return;
    if (t.closest("#notif-btn,[data-s]")) return syncReminders();
    const done = t.closest("[data-wa-del-sched]");
    if (done) {
      // Match the exact row: that page can hold an older list than the one saved.
      const before = reminders(), row = done.closest("li")?.textContent || "";
      return void setTimeout(() => {
        const left = new Set(reminders().map(x => x.id)), gone = before.filter(x => !left.has(x.id));
        const item = gone.find(x => done.getAttribute("aria-label") === "Mark the follow-up for " + x.name + " as done" && row.includes(x.msg) && row.includes(x.label));
        const step = item && planOf(item.funnelId).steps.find(s => s.id === item.stepId);
        if (!step || !markDone(item.contactId, step, projects().find(p => p.id === item.funnelId)?.name || "Funnel")) return;
        doneThere = item;
        syncReminders();
      });
    }
    if (doneThere && t.closest("#toast button")) {
      const item = doneThere;
      doneThere = null;
      return void setTimeout(() => {
        if (!reminders().some(x => x.id === item.id)) return;
        patchContact(item.contactId, c => { const { [item.stepId]: _, ...rest } = c.follow || {}; c.follow = rest; }, "Follow-up is open again", "Follow-up");
        syncReminders();
      });
    }
    const bell = t.closest('#notif-list [data-notif-tab-to="tools"]');
    if (!bell) return;
    const words = [...bell.querySelectorAll(".notif-main>*")].map(x => x.textContent), item = reminders().find(x => words[0] === "Follow up " + x.name && words[1] === sliceChars(x.msg, 70));
    if (!item) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    $("notif-panel").hidden = true;
    showFollowUp(item);
  }, true);

  window.OmniFunnelFlow = { render, bind, write, savePlan, planOf, syncReminders, addPerson: newPerson };
})();
