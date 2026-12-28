/* My team: who is in it, what each person may do, what each one has to do and what waits for whom.
   A post keeps its person in post.assignee, a WhatsApp chat in thread.assignee and a contact in contact.owner (both by name).
   Messages, comments, brands, campaigns and reviewers have no field for it. Their person is kept here, in "sm-team":
   { work: { personId: { dm: [ids], cm: [ids], out: [ids], cmp: [ids], rev: [ids] } }, reviewer, log: [...], roster: [...] }
   "me" is the person who uses this browser, "o12" is someone who only has a login on the server (member number 12). */
(() => {
  "use strict";
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const sec = document.getElementById("s-team");
  if (!sec) return;
  const KEY = "sm-team", MAPPED = ["dm", "cm", "out", "cmp", "rev"], FULL = "Could not save. Browser storage may be full.";
  const low = v => String(v || "").trim().toLowerCase(), isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  const rows = k => { const v = store.get(k, []); return Array.isArray(v) ? v.filter(isObj) : []; };
  let who = new Map(), reviewer = "me", log = [], tab = "people", logFor = "", panelFor = "", panelAll = new Set(), given = null, linkTo = "";

  /* ---------- saved data ---------- */
  function load() {
    const d = store.get(KEY, null) || {};
    who = new Map();
    Object.entries(isObj(d.work) ? d.work : {}).forEach(([id, kinds]) => MAPPED.forEach(k => (Array.isArray(kinds?.[k]) ? kinds[k] : []).forEach(x => who.set(k + ":" + x, id))));
    reviewer = typeof d.reviewer === "string" ? d.reviewer : "me";
    log = (Array.isArray(d.log) ? d.log : []).filter(x => x && typeof x.text === "string" && Number.isFinite(Date.parse(x.at))).slice(-150)
      .map(x => ({ at: x.at, text: x.text.slice(0, 240), p: String(x.p || "").slice(0, 40), ...(x.s ? { s: 1 } : {}) }));
    teamRoster = sanitizeRoster(d.roster);
    render();
  }
  function keep() {
    const work = {};
    who.forEach((id, key) => { const at = key.indexOf(":"), k = key.slice(0, at); ((work[id] ||= {})[k] ||= []).push(key.slice(at + 1)); });
    return store.set(KEY, { work, reviewer, log: log.slice(-150), roster: teamRoster }) !== false;
  }
  const note = (text, p) => { log.push({ at: new Date().toISOString(), text, p: p || "" }); };

  /* ---------- people ---------- */
  const ROLE = {
    owner: ["Owner", "Can do everything: approve posts, invite people and change roles. Only the main owner can delete the team."],
    admin: ["Admin", "Writes and approves posts, connects accounts and invites people."],
    editor: ["Editor", "Writes posts and sends them for review. Can say what they think of a post, but does not decide."],
    viewer: ["Viewer", "Looks at everything and changes nothing."]
  };
  const online = () => !!backend.token && !!workspaceId && teamInfo.id === workspaceId;
  const canManage = () => online() && ["owner", "admin"].includes(myRole);
  /* A viewer changes nothing in a team, and the server gives a viewer no posts */
  const looks = () => online() && myRole === "viewer", canTake = p => !looks() && p.role !== "viewer";
  const myPhoto = () => { const s = appPrefs().photo?.src; return typeof s === "string" && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s) ? s : ""; };
  /* The same person on this device: "me", a name from the list, or "" */
  const twin = m => teamRoster.find(r => r.mid === m.id)?.as || (low(m.email) && low(m.email) === low(backend.email) ? "me" : members.find(x => x.email && low(x.email) === low(m.email))?.id) || "";
  function people() {
    const live = online() ? teamMembers.filter(m => m.status === "active") : [], login = new Map(live.map(m => [twin(m) || "o" + m.id, m])), own = login.get("me");
    const list = [{ id: "me", me: true, name: myName() || own?.name || "You", email: own?.email || "", photo: myPhoto(), role: own ? own.role : "owner", login: own || null }];
    members.forEach(m => { const l = login.get(m.id) || null; list.push({ ...m, role: l ? l.role : m.role, login: l }); });
    live.forEach(m => {
      const id = twin(m) || "o" + m.id;
      if (list.some(x => x.id === id)) return;
      list.push({ id, name: m.name || memberName(id) || m.email || "Member " + m.id, email: /^[^•]+@/.test(m.email || "") ? m.email : "", role: m.role, login: m });
    });
    return list;
  }
  const person = id => people().find(p => p.id === id) || null;
  const nameOf = id => id === "me" ? myName() || "You" : memberName(id);
  const them = p => p.me ? "you" : p.name.split(" ")[0];
  const asOption = (p, now) => `<option value="${esc(p.id)}"${p.id === now ? " selected" : ""}>${esc(p.me && p.name !== "You" ? p.name + " (you)" : p.name)}</option>`;
  const face = (p, size) => p.photo ? `<span class="v-ava ${size || ""}"><span class="sup sup-ava tm-pic" aria-hidden="true"><img src="${esc(p.photo)}" alt=""></span></span>` : faceChip(p.me && p.name === "You" ? "Me" : p.name, "", size);
  /* Chats and contacts keep a name. "Owner" is the word both pages use for the person who runs this browser. */
  /* Whose item it is now. Comments given to someone before this page existed carry the person themselves. */
  function whoHas(kind, id, row) {
    id = String(id);
    if (kind === "post") return real(posts.find(p => String(p.id) === id)?.assignee);
    if (NAMED[kind]) return byWord(rows(NAMED[kind][0]).find(x => String(x.id) === id)?.[NAMED[kind][1]]);
    return real(who.get(kind + ":" + id) || (kind === "cm" ? (row || inbox.find(x => String(x.id) === id))?.assignee : ""));
  }
  const wordFor = id => !id ? "" : id === "me" ? "Owner" : nameOf(id);
  function byWord(word) {
    const n = low(word);
    if (!n) return "";
    if (n === "owner" || n === "me" || n === low(myName())) return "me";
    return members.find(m => low(m.name) === n)?.id || teamRoster.find(r => low(r.name) === n)?.id || "";
  }

  /* Someone who is no longer in the list counts as nobody */
  const real = id => id && (id === "me" || memberName(id)) ? id : "";

  /* ---------- work: one shape for every kind ---------- */
  const short = (t, n) => { t = String(t || "").replace(/\s+/g, " ").trim(); return charCount(t) > n ? sliceChars(t, n).trimEnd() + "…" : t; };
  const dayWords = d => validDate(d) ? new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }) : "";
  const when = p => p.date ? dayWords(p.date) + (validTime(p.time) ? ", " + clockText(p.time) : "") : "No date yet";
  const byDate = (a, b) => ((a.date || "9999") + (a.time || "")).localeCompare((b.date || "9999") + (b.time || ""));
  const caption = p => effectiveVariant(p);
  const reviewerOf = p => { const id = who.get("rev:" + p.id) || reviewer; return id === "me" || person(id) ? id : "me"; };
  function postItem(p) {
    const late = isOverduePost(p), back = postSentBack(p);
    return { id: String(p.id), title: short(caption(p), 110), meta: basePlatform(p.platform) + " · " + when(p), pic: OmniPostParts.tile(p, "s"), late, review: p.status === "review",
      state: late ? ["late", "Overdue"] : back ? ["draft", "Sent back"] : [p.status, STATUS_LABEL[p.status]], who: real(p.assignee) };
  }
  const talkKind = x => x.kind === "comment" ? "cm" : "dm";
  const talkList = kind => inbox.filter(x => talkKind(x) === kind && !x.reply && (x.status === "new" || x.status === "read"))
    .map(x => ({ id: String(x.id), title: x.sender || x.platform, meta: short(x.message, 90), pic: faceChip(x.sender || x.platform, x.platform), state: x.status === "new" ? ["review", "New"] : null, who: real(who.get(kind + ":" + x.id) || x.assignee) }));
  const chatList = () => rows("sm-wa-local-threads").filter(t => t.id && !t.resolved && !t.archived).map(t => {
    const last = Array.isArray(t.messages) && t.messages.length ? t.messages[t.messages.length - 1]?.body : t.phone;
    return { id: String(t.id), title: t.displayName || t.phone || "Chat", meta: short(last, 90), pic: faceChip(t.displayName || "Chat", "WhatsApp"), state: t.unreadCount ? ["review", t.unreadCount + " new"] : null, who: byWord(t.assignee), word: t.assignee || "" };
  });
  const brandList = () => outreach.filter(o => o.status !== "closed").map(o => {
    const due = isDue(o);
    return { id: String(o.id), title: o.brand, meta: due ? outDueLabel(o) : [outWord(o), short(o.next_action, 60)].filter(Boolean).join(" · "), pic: faceChip(o.brand), due, state: due ? ["draft", "Due"] : null, who: real(who.get("out:" + o.id)) };
  });
  const contactList = () => rows("sm-contacts").filter(c => c.id && !c.optedOut).map(c => {
    const f = contactFollowUp(c), now = localDate(), due = !!f && f.day <= now;
    const meta = due ? "Follow up " + (f.day < now ? "since " + dayWords(f.day) : "today") + (f.note ? ": " + short(f.note, 60) : "") : f ? "Next follow-up " + dayWords(f.day) : short(c.funnelName || c.source, 60);
    return { id: String(c.id), title: c.name || c.handle || c.email || "Contact", meta, pic: faceChip(c.name || "Contact"), due, state: due ? ["draft", "Due"] : null, who: byWord(c.owner), word: c.owner || "" };
  });
  const CAMP = { draft: ["draft", "Draft"], pending_approval: ["review", "Waiting for approval"], approved: ["ready", "Ready to launch"], running: ["posted", "Running"], paused: ["draft", "Paused"] };
  const campList = () => rows("sm-campaigns").filter(c => c.id && c.status !== "finished").map(c => ({ id: String(c.id), title: c.name || "Campaign", meta: String(c.channel || ""), pic: faceChip(c.name || "Ad"), state: CAMP[c.status] || CAMP.draft, who: real(who.get("cmp:" + c.id)) }));
  /* go: the page of openNotif, which opens exactly this item. num: the id is a number there. */
  const KINDS = {
    post: { one: "post", many: "posts", head: "Posts", go: "queue", num: true, list: () => posts.filter(p => p.status !== "posted").sort(byDate).map(postItem) },
    dm: { one: "message", many: "messages", head: "Messages", go: "inbox", num: true, list: () => talkList("dm") },
    cm: { one: "comment", many: "comments", head: "Comments", go: "comments", num: true, list: () => talkList("cm") },
    chat: { one: "chat", many: "chats", head: "WhatsApp chats", go: "whatsapp", list: chatList },
    out: { one: "brand", many: "brands", head: "Brand outreach", go: "outreach", num: true, list: brandList },
    crm: { one: "contact", many: "contacts", head: "Contacts", go: "contacts", list: contactList },
    cmp: { one: "campaign", many: "campaigns", head: "Campaigns", list: campList }
  };
  const ORDER = Object.keys(KINDS), waiting = () => posts.filter(p => p.status === "review").sort(byDate);
  let made = null; /* every list is worked out once for one drawing */
  const itemsOf = kind => (made ||= {})[kind] ||= KINDS[kind].list();
  function workOf(id) {
    const w = {};
    ORDER.forEach(k => { w[k] = itemsOf(k).filter(x => x.who === id); });
    w.rev = waiting().filter(p => reviewerOf(p) === id && takesPart(p));
    return w;
  }
  function openItem(kind, id) {
    closeSidePanel(true);
    if (kind === "cmp") return window.OmniCampaigns?.openCampaign(id);
    openNotif({ id: "", read: true, go: KINDS[kind].go, ref: KINDS[kind].num ? +id : id });
  }

  /* ---------- giving work ---------- */
  /* The person of a post of an online team is kept on the server, so everybody in the team sees it.
     "local": this person has no login, so only this browser knows. */
  async function sendPerson(p, id) {
    if (!p.server_id || !p.workspace_id) return "";
    if (!backend.token) throw new Error("Log in to change a post of the online team");
    const mid = serverAssignee(id, p.workspace_id);
    if (mid || serverAssignee(p.assignee, p.workspace_id)) { await beFetch("/api/posts/" + p.server_id, { method: "PUT", body: JSON.stringify({ assignee_member_id: mid }) }); }
    return id && !mid ? "local" : "";
  }
  function saveList(key, list) {
    if (store.set(key, list) === false) return false;
    recordBackupBaselineKey(key, JSON.stringify(list));
    if (key === "sm-contacts") { window.OmniContacts?.load?.(); if (currentSection === "contacts") window.OmniContacts?.render?.(); }
    else window.OmniWhatsAppInbox?.refresh?.();
    return true;
  }
  const NAMED = { chat: ["sm-wa-local-threads", "assignee"], crm: ["sm-contacts", "owner"] };
  async function givePosts(ids, to, quiet) {
    const mine = posts.filter(p => ids.has(String(p.id))), was = new Map(mine.map(p => [p.id, p.assignee || ""]));
    let onlyHere = 0, failed = "", done = 0;
    for (const p of mine) {
      try {
        if (await sendPerson(p, to) === "local") onlyHere++;
        p.assignee = to; done++;
        if (!quiet) addHistory(p, to ? "Given to " + nameOf(to) : "Nobody is on it now");
      } catch (e) { failed = e.message; }
    }
    if (failed) toast(failed);
    if (mine.length && !done) return null;
    if (!store.set("sm-posts", posts)) { mine.forEach(p => { p.assignee = was.get(p.id); }); return null; }
    if (onlyHere && !failed) toast(nameOf(to) + " has no login, so only you see this in the online team");
    return async () => {
      for (const p of posts.filter(x => was.has(x.id))) { try { await sendPerson(p, was.get(p.id)); p.assignee = was.get(p.id); if (!quiet) p.history?.pop(); } catch (e) { toast(e.message); } }
      store.set("sm-posts", posts);
    };
  }
  function giveNamed(kind, ids, to) {
    const [key, field] = NAMED[kind], was = new Map();
    const put = value => { const list = rows(key); list.forEach(x => { if (ids.has(String(x.id))) x[field] = value(x); }); return saveList(key, list); };
    return put(x => { was.set(String(x.id), x[field] || ""); return wordFor(to); }) ? () => put(x => was.get(String(x.id)) ?? x[field]) : null;
  }
  function giveMapped(kind, ids, to) {
    const was = [...ids].map(id => [kind + ":" + id, who.get(kind + ":" + id)]), old = kind === "cm" ? inbox.filter(x => x.assignee && ids.has(String(x.id))).map(x => [x, x.assignee]) : [];
    const back = () => { was.forEach(([k, v]) => { if (v) who.set(k, v); else who.delete(k); }); old.forEach(([x, v]) => { x.assignee = v; }); if (old.length) store.set("sm-inbox", inbox); };
    old.forEach(([x]) => { delete x.assignee; }); if (old.length) store.set("sm-inbox", inbox);
    was.forEach(([k]) => { if (to) who.set(k, to); else who.delete(k); });
    if (keep()) return () => { back(); keep(); };
    back(); return null;
  }
  /* Gives items to a person ("" is nobody). Returns a function that puts everything back, or null when nothing was saved. */
  async function give(kind, list, to, quiet) {
    const ids = new Set(list.map(String)), undo = kind === "post" ? await givePosts(ids, to, quiet) : NAMED[kind] ? giveNamed(kind, ids, to) : giveMapped(kind, ids, to);
    if (!undo) return null;
    const line = kind !== "post" && !quiet && { at: new Date().toISOString(), text: plural(ids.size, KINDS[kind].one, KINDS[kind].many) + (to ? " given to " + nameOf(to) : ", nobody is on it now"), p: to };
    if (line) { log.push(line); keep(); }
    after();
    return async () => { await undo(); if (line) { log = log.filter(x => x !== line); keep(); } after(); };
  }
  /* The page behind the small window is painted again as soon as that window is closed */
  function lookAgain() { const d = document.querySelector("dialog[open]"); lastTyped = 0; if (d) d.addEventListener("close", () => { lastTyped = 0; refreshSection(); }, { once: true }); else refreshSection(); }
  function after() { made = null; lookAgain(); renderNavCounts(); render(); document.dispatchEvent(new Event("omni-team-work")); }

  /* ---------- small parts ---------- */
  const dot = s => s ? `<span class="v-status ${s[0]}">${esc(s[1])}</span>` : "";
  const DOTS = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="12" cy="5" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="19" r="1.8" fill="currentColor"/></svg>';
  /* items: { t: words, do: action, bad: red words, id: element id } */
  const menu = (label, items, key) => `<span class="tm-menu"><button type="button" class="ghost icon-more" aria-haspopup="menu" aria-expanded="false" aria-label="${esc(label)}" title="More actions" data-fkey="${esc(key)}" data-act="toggleMore" data-ev="click" data-args='["$this",0]'>${DOTS}</button>
    <div class="more-menu" role="menu" hidden>${items.filter(Boolean).map(i => `<button type="button" role="menuitem"${i.bad ? ' class="danger"' : ""}${i.id ? ` id="${i.id}"` : ""}${i.do ? ` data-tm="${i.do}"` : ""}>${esc(i.t)}</button>`).join("")}</div></span>`;
  const empty = (title, text, act = "") => `<div class="empty"><b>${title}</b> ${text}${act ? `<div class="emptyact">${act}</div>` : ""}</div>`;
  const pickRow = (type, name, value, on, pic, title, small) => `<label><input type="${type}"${name ? ` name="${name}"` : ""} value="${esc(value)}"${on ? " checked" : ""}>${pic}<span><b>${esc(title)}</b>${small ? `<small>${esc(small)}</small>` : ""}</span></label>`;
  const facts = p => [p.me && p.name !== "You" ? "You" : "", teamInfo.owners > 1 && isMain(p.login) ? "Main owner" : ROLE[p.role][0], p.job].filter(Boolean);

  /* What someone has to do, in words. Each part opens the list behind it. */
  const phone = matchMedia("(max-width:760px)"); phone.addEventListener("change", () => render());
  function sumHTML(w, name) {
    const todo = w.post.filter(x => !x.review), late = todo.filter(x => x.late).length, due = [...w.out, ...w.crm].filter(x => x.due).length;
    /* On a phone the whole row opens the person, so there the numbers are plain text */
    const part = (n, one, many, kind, late) => { const words = late ? n + " late" : plural(n, one, many), cls = "tm-n" + (late ? " tm-late" : "");
      return !n ? "" : phone.matches ? `<span class="${cls}" data-alive="count">${words}</span>` : `<button type="button" class="${cls}" data-alive="count" data-tm="see" data-kind="${kind}" aria-label="${words}, ${esc(name)}">${words}</button>`; };
    return [part(todo.length, "post to do", "posts to do", "post"), part(late, "", "", "post", true), part(w.rev.length, "review waiting", "reviews waiting", "rev"),
      part(due, "follow-up due", "follow-ups due", w.out.some(x => x.due) ? "out" : "crm"), part(w.chat.length, "chat", "chats", "chat"), part(w.dm.length, "message", "messages", "dm"),
      part(w.cm.length, "comment", "comments", "cm"), part(w.cmp.length, "campaign", "campaigns", "cmp")].join("") || "<span>Nothing to do right now</span>";
  }
  function personMenu(p) {
    const l = p.login, may = l && canManage() && l.role !== "owner" && !(myRole === "admin" && l.role === "admin");
    return p.me ? [{ t: "Edit your name and photo", do: "edit" }, { t: "Accounts you look after", do: "accounts" }]
      : [{ t: "Edit", do: "edit" }, (!l || (myRole === "owner" && !isMain(l))) && { t: "Change role", do: "role" }, l && l.role === "owner" && iAmMain() && { t: "Make main owner", do: "main" }, { t: "Accounts they look after", do: "accounts" }, p.phone && { t: "Message on WhatsApp", do: "wa" },
        p.email && { t: "Write an email", do: "mail" }, (!l || may) && { t: "Remove from the team", do: "remove", bad: 1 }];
  }

  /* ---------- People ---------- */
  function rowHTML(p) {
    const w = workOf(p.id), next = w.post.slice(0, 3);
    return `<div class="v-row tm-row" data-emp="${esc(p.id)}">${face(p, "l")}
      <div class="v-row-main"><div class="tm-name"><button type="button" class="tm-open" data-tm="open" data-fkey="tm-open-${esc(p.id)}">${esc(p.name)}</button><span class="v-meta">${esc([...facts(p), online() && !p.login ? "No login" : ""].filter(Boolean).join(" · "))}</span></div>
      <div class="tm-sum">${sumHTML(w, p.name)}</div></div>
      ${next.length ? `<div class="tm-next" role="group" aria-label="Next posts of ${esc(p.name)}"><span class="v-meta" aria-hidden="true">Next posts</span>${next.map(x => `<button type="button" data-tm="item" data-kind="post" data-id="${esc(x.id)}" aria-label="${esc(x.meta + ": " + short(x.title, 60))}" title="${esc(x.meta)}">${x.pic}</button>`).join("")}</div>` : ""}
      <div class="acts">${canTake(p) ? `<button type="button" class="ghost" data-tm="give" data-fkey="tm-give-${esc(p.id)}" aria-label="Give work to ${esc(p.name)}">Give work</button>` : ""}${menu("More for " + p.name, personMenu(p), "tm-more-" + p.id)}</div></div>`;
  }
  function inviteEnds(at) {
    const t = Date.parse(String(at || "").replace(" ", "T") + "Z");
    return Number.isFinite(t) ? { over: t <= Date.now(), day: dayWords(localDate(new Date(t))) } : { over: true, day: "" };
  }
  function invitesHTML() {
    const list = online() ? teamMembers.filter(m => m.status === "invited") : [];
    if (!list.length) return "";
    return `<h3 class="tm-h">Invited, not in yet</h3><div class="v-rows">${list.map(m => {
      const e = inviteEnds(m.invite_expires_at), link = !e.over && inviteFor(m.email), may = canManage() && !(myRole === "admin" && m.role === "admin");
      return `<div class="v-row" data-inv="${m.id}">${faceChip(m.email)}<div class="v-row-main"><span class="v-title">${esc(m.email)}</span><span class="v-meta">${ROLE[m.role]?.[0] || ""} · ${e.over ? "The link has ended" : "Link works until " + esc(e.day)}</span></div>
        ${may ? `<div class="acts">${link ? '<button type="button" class="ghost" data-tm="inv-share">Share link</button>' : '<button type="button" class="ghost" data-tm="inv-new">New link</button>'}${menu("More for the invite of " + m.email, [link && { t: "Copy link", do: "inv-copy" }, link && { t: "Make a new link", do: "inv-new" }, { t: "Cancel invite", do: "inv-cancel", bad: 1 }], "tm-inv-" + m.id)}</div>` : ""}</div>`;
    }).join("")}</div>`;
  }
  const RIGHTS = [["See posts and the calendar", 1, 1, 1, 1], ["Write posts and send them for review", 1, 1, 1, 0], ["Say what they think of a post in review", 1, 1, 1, 0], ["Approve posts or send them back", 1, 1, 0, 0], ["Connect accounts", 1, 1, 0, 0], ["Invite and remove people", 1, 1, 0, 0], ["Change roles", 1, 0, 0, 0]];
  function paintRoles() {
    $("#tm-roles").innerHTML = `<summary>What each role may do</summary>${online() ? "" : '<p class="hintline">These limits work when each person has a login. Without one, a role is only a note for you.</p>'}
      <div class="tm-scroll" tabindex="0" role="group" aria-label="What each role may do"><table class="v-table"><thead><tr><th scope="col">What</th>${Object.values(ROLE).map(r => `<th scope="col">${r[0]}</th>`).join("")}</tr></thead>
      <tbody>${RIGHTS.map(([what, ...may]) => `<tr><th scope="row">${what}</th>${may.map(v => `<td>${v ? "Yes" : '<span class="tm-no">No</span>'}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  function paintPeople() {
    const list = people(), others = list.length > 1, free = itemsOf("post").filter(x => !x.who).length;
    sec.classList.toggle("tm-alone", !others); sec.classList.toggle("tm-look", looks()); sec.classList.toggle("tm-can-invite", canManage()); sec.classList.toggle("tm-called", !!savedInvite());
    $("#emp-count").textContent = others ? plural(list.length, "person", "people") + " in the team" : "";
    $("#emp-list").innerHTML = others ? list.map(rowHTML).join("") : online() ? empty("Only you so far.", "Invite the people you work with. Each one gets a login of their own.", `<button type="button" class="btn" data-tm="invite">Invite someone</button><button type="button" class="ghost v-quiet" data-act="openEmployee" data-ev="click" data-args='[""]'>Add a name without a login</button>`) : empty("Nobody here yet.", "Add the people you work with, then give them posts, chats and follow-ups.", `<button type="button" class="btn" data-act="openEmployee" data-ev="click" data-args='[""]'>Add the first person</button>`);
    $("#team-list").innerHTML = invitesHTML();
    $("#tm-free").innerHTML = others && free ? `${plural(free, "post has", "posts have")} nobody on ${free === 1 ? "it" : "them"}. <button type="button" class="tm-link" data-tm="free">Show in Queue</button>` : "";
    paintRoles(); paintBar();
  }
  function paintBar() {
    const live = teamMembers.filter(m => m.status === "active").length, on = online(), last = myRole === "owner" && teamInfo.owners < 2, sel = $("#team-ws-select");
    $("#team-ws-name").textContent = on ? teamInfo.name : "Online team";
    $("#team-status").textContent = teamInfo.error ? "Could not load the team: " + teamInfo.error : !on ? "Loading the team" : plural(live, "person has", "people have") + " a login";
    sel.innerHTML = workspaces.map(w => `<option value="${w.id}">${esc(w.name)}</option>`).join("") || '<option value="">No team yet</option>';
    sel.value = workspaceId || ""; sel.hidden = workspaces.length < 2;
    $("#tm-invite-btn").hidden = !canManage() || sec.classList.contains("tm-alone");
    $("#tm-bar-menu").innerHTML = menu("More for the online team", [canManage() && !sec.classList.contains("tm-alone") && { t: "Add a name without a login", do: "add-name" }, { t: "Load again", do: "reload" }, { t: "New online team", do: "new-team" }, { t: "Join a team", do: "join" }, canManage() && { t: "Rename team", id: "ws-rename-btn" },
      on && (last ? { t: "Leave team", do: "last" } : { t: "Leave team", id: "ws-leave-btn" }), iAmMain() && workspaces.length > 1 && { t: "Delete team", id: "ws-delete-btn", bad: 1 }], "tm-bar-more");
  }
  $("#team-offline").innerHTML = `<div><b>Give everyone their own login</b><p>Logins need a connected server.</p></div>
    <div class="row"><button type="button" class="ghost" data-tm="connect">Connect</button><button type="button" class="ghost v-quiet" data-tm="join">I have an invite</button></div>`;

  /* ---------- one person, in the side panel ---------- */
  const listRow = (kind, x, p) => `<div class="v-row" data-kind="${kind}" data-id="${esc(x.id)}">${x.pic}<button type="button" class="v-row-main tm-item" data-tm="item"><span class="v-title">${esc(x.title)}</span><span class="v-meta">${esc(x.meta)}</span></button>${dot(x.state)}
    ${kind === "rev" || looks() ? "" : `<div class="acts">${menu("More for " + x.title, [{ t: "Give to someone else", do: "move" }, { t: "Take off " + them(p), do: "off" }], "tm-x-" + kind + x.id)}</div>`}</div>`;
  function groupHTML(k, head, list, p) {
    const all = panelAll.has(k) || list.length <= 6;
    return `<section class="tm-group" id="tm-g-${k}" tabindex="-1"><h3 class="tm-h">${head} <span>${list.length}</span>${k === "post" ? '<button type="button" class="tm-link" data-tm="queue">Show in Queue</button>' : ""}</h3>
      <div class="v-rows">${(all ? list : list.slice(0, 5)).map(x => listRow(k, x, p)).join("")}</div>${all ? "" : `<button type="button" class="ghost v-quiet" data-tm="all" data-kind="${k}">Show all ${list.length}</button>`}</section>`;
  }
  function panelHTML(p) {
    const w = workOf(p.id), l = p.login, mine = accountsOf(p.id);
    const groups = [["rev", "Reviews waiting", w.rev.map(x => ({ ...postItem(x), state: null }))], ...ORDER.map(k => [k, KINDS[k].head, w[k]])].filter(g => g[2].length);
    const lines = [p.email && `<a href="mailto:${encodeURIComponent(p.email)}">${esc(p.email)}</a>`, p.phone && `<a href="${esc(waLink(p.phone))}" target="_blank" rel="noopener noreferrer">${esc(p.phone)}</a>`].filter(Boolean).join("");
    return `<div class="tm-card" data-emp="${esc(p.id)}">
      <div class="tm-top">${face(p, "l")}<div class="v-row-main"><span class="v-meta">${esc(facts(p).join(" · "))}</span>${lines ? `<span class="tm-lines">${lines}</span>` : ""}</div></div>
      <p class="tm-may">${esc(ROLE[p.role][1])}${!l && !p.me ? ` ${online() ? "No login yet, so this is only a note." : "Without a login this is only a note."}` : ""}</p>
      <div class="row">${canTake(p) ? '<button type="button" class="btn" data-tm="give">Give work</button>' : ""}<button type="button" class="ghost" data-tm="edit">Edit</button>${canManage() && !l && !p.me ? '<button type="button" class="ghost" data-tm="invite-them">Invite with a login</button>' : ""}</div>
      ${groups.map(g => groupHTML(...g, p)).join("") || `<p class="hintline">Nothing is given to ${esc(them(p))} yet.</p>`}
      <section class="tm-group"><h3 class="tm-h">Looks after<button type="button" class="tm-link" data-tm="accounts">Choose accounts</button></h3>
      ${mine.length ? `<ul class="tm-acc">${mine.map(a => `<li>${platChip(split(a)[0])}<span>${esc(split(a)[1] || split(a)[0])}</span></li>`).join("")}</ul>` : '<p class="hintline">No accounts chosen. Posts for chosen accounts come first when you give work.</p>'}</section>
      <button type="button" class="ghost v-quiet" data-tm="log">Show activity</button></div>`;
  }
  function openPerson(id, kind) {
    const p = person(id);
    if (!p) return;
    made = null;
    if (panelFor !== id) panelAll = new Set();
    panelFor = id;
    const body = openSidePanel(p.name, panelHTML(p), { key: "team:" + id, keepScroll: !kind && !!$("#side-panel .tm-card") });
    const at = kind && $("#tm-g-" + kind, body);
    if (at) { at.scrollIntoView({ block: "start", behavior: "instant" }); at.focus({ preventScroll: true }); }
  }

  /* ---------- the accounts someone looks after ---------- */
  const split = a => { const i = a.indexOf("|"); return [a.slice(0, i), a.slice(i + 1)]; };
  const accountsOf = id => { const v = id === "me" ? store.get("sm-prefs", null)?.accounts : members.find(m => m.id === id)?.accounts; return Array.isArray(v) ? v.filter(a => typeof a === "string" && a.includes("|")) : []; };
  function onTheirs(id, postId) {
    const p = posts.find(x => String(x.id) === postId);
    return !!p && !!p.account && accountsOf(id).some(a => split(a)[0] === basePlatform(p.platform) && normHandle(split(a)[1]) === normHandle(p.account));
  }
  function saveAccounts(id, list) {
    if (id === "me") return store.set("sm-prefs", { ...(store.get("sm-prefs", null) || {}), accounts: list }) !== false;
    const m = members.find(x => x.id === id);
    if (!m) return false;
    if (list.length) m.accounts = list; else delete m.accounts;
    return saveMembers();
  }
  function chooseAccounts(id) {
    const p = person(id), have = accountsOf(id), known = PLATFORMS.filter(x => x.user && !isPlaceholderHandle(x.user)).map(x => basePlatform(x.name) + "|" + x.user), all = [...new Set([...known, ...have])];
    if (!p) return;
    if (id !== "me" && !members.some(m => m.id === id)) return edit(id);
    if (!all.length) return postDialog({ title: "No accounts yet", body: '<p class="hintline">Add your accounts first. Then choose who looks after each one.</p>', okLabel: "Open Accounts", onOk: () => { closeSidePanel(true); openSection("accounts"); } });
    postDialog({ title: p.me ? "Accounts you look after" : "Accounts " + p.name + " looks after", okLabel: "Save", body: `<div class="tm-body"><div class="tm-pick">${all.map(a => pickRow("checkbox", "", a, have.includes(a), platChip(split(a)[0]), split(a)[1], split(a)[0])).join("")}</div></div>`,
      onOk: d => {
        if (!saveAccounts(id, $$("input:checked", d).map(i => i.value))) return FULL;
        render(); toast("Accounts saved for " + (p.me ? "you" : p.name), () => { saveAccounts(id, have); render(); });
      } });
  }

  /* ---------- the window that gives work ---------- */
  document.body.insertAdjacentHTML("beforeend", `<dialog class="ask tm-give" id="tm-give" aria-labelledby="tm-give-title"><div class="ask-pad"><h2 class="sheet-title" id="tm-give-title"></h2>
    <div class="tm-kinds" id="tm-kinds" role="group" aria-label="Kind of work"></div>
    <div class="tm-find"><input type="search" id="tm-find" placeholder="Search" aria-label="Search in this list" autocomplete="off"><label class="tm-check"><input type="checkbox" id="tm-taken"> Also what someone else has</label></div>
    <div class="tm-pick" id="tm-pick"></div><div class="ask-actions"><button type="button" class="ghost" data-tm="close">Cancel</button><button type="button" class="btn" id="tm-give-ok">Give</button></div></div></dialog>`);
  const giveDlg = $("#tm-give"), noneFree = kind => !itemsOf(kind).some(x => !x.who);
  function openGive(id) {
    const p = person(id);
    if (!p) return;
    made = null;
    const kind = ORDER.find(k => !noneFree(k)) || "post";
    given = { id, kind, picked: new Set() };
    $("#tm-give-title").textContent = "Give work to " + (p.me ? "yourself" : p.name);
    $("#tm-find").value = ""; $("#tm-taken").checked = noneFree(kind);
    paintGive(); giveDlg.showModal();
  }
  function paintGive() {
    const { id, kind, picked } = given, q = low($("#tm-find").value), taken = $("#tm-taken").checked, all = itemsOf(kind).filter(x => x.who !== id);
    $("#tm-kinds").innerHTML = ORDER.filter(k => itemsOf(k).length).map(k => { const n = itemsOf(k).filter(x => !x.who).length; return `<button type="button" class="chipbtn" data-tm="kind" data-kind="${k}" aria-pressed="${k === kind}">${KINDS[k].head}${n ? ` <span>${n}</span>` : ""}</button>`; }).join("");
    const list = all.filter(x => (taken || !x.who || picked.has(x.id)) && (!q || low(x.title + " " + x.meta).includes(q))).map(x => ({ ...x, theirs: kind === "post" && onTheirs(id, x.id) })).sort((a, b) => b.theirs - a.theirs).slice(0, 200);
    $("#tm-pick").innerHTML = list.map(x => pickRow("checkbox", "", x.id, picked.has(x.id), x.pic, x.title, [x.who ? "Now with " + nameOf(x.who) : x.word ? "Now with " + x.word : "", x.theirs ? "Account they look after" : "", x.meta].filter(Boolean).join(" · "))).join("")
      || `<p class="hintline">${q ? "Nothing found." : all.length ? "Someone has each of these already. Turn on “Also what someone else has” to move one." : "There are no " + KINDS[kind].many + " to give."}</p>`;
    paintGiveBtn();
  }
  function paintGiveBtn() { const n = given.picked.size, b = $("#tm-give-ok"); b.disabled = !n; b.textContent = n ? "Give " + plural(n, KINDS[given.kind].one, KINDS[given.kind].many) : "Give"; }
  $("#tm-find").addEventListener("input", paintGive);
  $("#tm-taken").addEventListener("change", paintGive);
  $("#tm-pick").addEventListener("change", e => { given.picked[e.target.checked ? "add" : "delete"](e.target.value); paintGiveBtn(); });
  $("#tm-give-ok").addEventListener("click", e => withBusy(e.currentTarget, async () => {
    const { id, kind, picked } = given, back = await give(kind, [...picked], id);
    if (!back) return;
    giveDlg.close(); toast(plural(picked.size, KINDS[kind].one, KINDS[kind].many) + " given to " + (id === "me" ? "you" : nameOf(id)), back);
  }));
  /* A small window to choose one person for one item */
  function choose(kind, id) {
    made = null;
    const now = whoHas(kind, id), list = [{ id: "", name: "Nobody" }, ...people().filter(canTake)];
    postDialog({ title: "Who takes care of this?", okLabel: "Save", body: `<div class="tm-body"><div class="tm-pick" role="radiogroup" aria-label="Person">${list.map(p => pickRow("radio", "tm-who", p.id, p.id === now, p.id ? face(p, "s") : '<span class="tm-nobody"></span>', p.name, p.id ? facts(p).join(" · ") : "")).join("")}</div></div>`,
      onOk: d => { const i = $("input:checked", d); if (!i) return "Choose a person"; if (i.value !== now) moveItem(kind, String(id), i.value); } });
  }
  async function moveItem(kind, id, to) { const back = await give(kind, [id], to); if (back) toast(to ? "Given to " + (to === "me" ? "you" : nameOf(to)) : "Nobody is on it now", back); }

  /* ---------- Reviews ---------- */
  /* A post on the server is reviewed in the shared window of team-approval.js. The server keeps those rules. The window here is for posts of this device. */
  const onServer = p => !!(p.server_id && p.workspace_id), roleIn = p => backend.token && workspaces.find(w => w.id === p.workspace_id)?.role || "";
  const takesPart = p => !onServer(p) || ["owner", "admin", "editor"].includes(roleIn(p));
  const deciders = () => people().filter(p => ["owner", "admin"].includes(p.role));
  const writer = (p, word) => p.assignee && memberName(p.assignee) ? word + " " + (p.assignee === "me" ? "you" : nameOf(p.assignee)) : "";
  const reviewRow = (p, lines, act) => `<div class="v-row" data-post="${numId(p.id)}">${OmniPostParts.tile(p)}<div class="v-row-main"><span class="v-title tm-two">${esc(short(caption(p), 100))}</span>${lines}</div><div class="acts">${act}</div></div>`;
  /* What teammates said about a post on the server: post id there > { v: the version they saw, at, r: the answer or null } */
  const said = new Map();
  function askVotes(list) {
    const now = Date.now(), ask = list.filter(p => onServer(p) && takesPart(p) && p.review_decision_version && p.review_input_supported && !(said.get(p.server_id)?.v === p.review_decision_version && now - said.get(p.server_id).at < 50000)).slice(0, 20);
    if (!ask.length) return;
    ask.forEach(p => said.set(p.server_id, { v: p.review_decision_version, at: now, r: said.get(p.server_id)?.v === p.review_decision_version ? said.get(p.server_id).r : null }));
    Promise.all(ask.map(p => beFetch("/api/posts/" + p.server_id + "/review-opinion", { quietRead: true }).then(r => { const x = said.get(p.server_id); if (x && r.review_decision_version === x.v) x.r = r; }, () => {}))).then(() => { if (tab === "reviews") render(); });
  }
  function votesLine(p) {
    const x = said.get(p.server_id), r = x && x.v === p.review_decision_version ? x.r : null, two = p.required_approvals === 2;
    if (!r) return two ? "Needs two approvals" : "";
    const names = (Array.isArray(r.changes_by) ? r.changes_by : []).map(id => people().find(q => q.login?.id === id)?.name).filter(Boolean).sort((a, b) => (b === "You") - (a === "You"));
    const asks = !r.changes ? "" : names.length !== r.changes ? plural(r.changes, "person asks", "people ask") + " for changes" : names.join(" and ") + (names.length > 1 || names[0] === "You" ? " ask" : " asks") + " for changes";
    const yes = two ? r.support + " of 2 approvals" : r.support ? plural(r.support, "person likes it", "people like it") : "";
    return [yes, asks].filter(Boolean).join(". ");
  }
  function waitsFor(p) {
    if (!onServer(p)) return "Waits for " + (reviewerOf(p) === "me" ? "you" : nameOf(reviewerOf(p)));
    if (!backend.token) return "Log in to the server to review it";
    const r = said.get(p.server_id)?.r, line = votesLine(p);
    return p.required_approvals !== 2 ? "Waits for an owner or admin" + (line ? ". " + line : "") : line + (r?.support >= 2 && !r.changes ? ". An owner or admin can mark it Ready" : "");
  }
  const sentBy = p => { const a = onServer(p) && auditLog.filter(x => x.action === "post.changes_requested" && x.target === "post " + p.server_id).sort((x, y) => String(y.created_at).localeCompare(String(x.created_at)))[0]; return a ? actor(a.actor_email) : ""; };
  function ruleHTML() {
    if (!online() || ![0, 2].includes(teamInfo.two)) return "";
    const on = teamInfo.two === 2;
    return `<label class="wt-toggle st-toggle tm-rule"><span><b>Two people must approve every post</b><span class="hintline">${on ? "On. Two people other than the writer approve a post before it can be Ready." : "Off. One owner or admin approves a post."}${myRole === "owner" ? "" : " Only an owner can change this."}</span></span><input type="checkbox" id="tm-rule-on"${on ? " checked" : ""}${myRole === "owner" ? "" : " disabled"}></label>`;
  }
  function paintReviews() {
    const wait = waiting(), back = posts.filter(postSentBack).sort(byDate), held = posts.filter(p => p.status === "ready" && p.required_approval_held && onServer(p)), here = !online() || wait.some(p => !onServer(p));
    const facts1 = (p, word) => `<span class="v-meta">${esc([basePlatform(p.platform), when(p), writer(p, word)].filter(Boolean).join(" · "))}</span>`;
    askVotes(wait);
    $("#tm-reviews").innerHTML = `${ruleHTML()}${here ? `<div class="tm-filter"><label class="flabel" for="tm-reviewer">New reviews go to</label><select id="tm-reviewer">${deciders().map(p => asOption(p, person(reviewer) ? reviewer : "me")).join("")}</select></div>` : ""}
      ${wait.length ? `<h3 class="tm-h">Waiting for a decision <span>${wait.length}</span></h3><div class="v-rows">${wait.map(p => reviewRow(p, `${facts1(p, "by")}<span class="v-meta">${esc(waitsFor(p))}${isOverduePost(p) ? '. <span class="tm-late">The post time has passed</span>' : ""}</span>`,
        `<button type="button" class="ghost" data-tm="${takesPart(p) ? "review" : "to-queue"}" data-fkey="tm-rev-${p.id}">${takesPart(p) ? "Review" : "Show in Queue"}</button>`)).join("")}</div>`
      : back.length || held.length ? "" : empty("No post waits for a review.", "Set a post to Review and it waits here for a yes.", '<button type="button" class="ghost" data-tm="write">Write a post</button>')}
      ${held.length ? `<h3 class="tm-h">On hold <span>${held.length}</span></h3><div class="v-rows">${held.map(p => reviewRow(p, `${facts1(p, "by")}<span class="tm-note">The two approvals no longer count for this post, so it will not go out.</span>`, window.OmniTeamApproval?.button(p) || "")).join("")}</div>` : ""}
      ${back.length ? `<h3 class="tm-h">Sent back to the writer <span>${back.length}</span></h3><div class="v-rows">${back.map(p => { const b = postSentBack(p), by = b.by || sentBy(p);
        return reviewRow(p, `${facts1(p, "for")}<span class="tm-note">${by ? `<b>${esc(by)}:</b> ` : ""}${esc(b.note)}</span>`, !takesPart(p) ? "" : `<button type="button" class="ghost" data-tm="fix">Fix it</button>${menu("More for this post", [{ t: "Send for review again", do: "again" }, { t: "Show in Queue", do: "to-queue" }], "tm-back-" + p.id)}`); }).join("")}</div>` : ""}`;
  }
  async function openReview(id) {
    const p = posts.find(x => x.id === id);
    if (!p || !onServer(p)) return reviewDialog(id);
    if (!p.review_decision_version) await mergeTeamPosts(true); /* saved before the server told the version */
    window.OmniTeamApproval?.open(id);
  }
  /* The shared window has closed: a decision or an opinion may be new */
  document.addEventListener("close", e => { if (e.target instanceof Element && e.target.matches("dialog.ta-dialog")) { said.clear(); render(); loadTeam(null, true); } }, true);
  function reviewDialog(id) {
    const p = posts.find(x => x.id === id);
    if (!p || p.status !== "review") { render(); return toast("This post is no longer in review"); }
    const talk = (Array.isArray(p.history) ? p.history : []).filter(h => /^(?:Comment by |Sent back|Changes requested|Approved)/.test(h?.what || ""));
    const d = document.createElement("dialog"), btn = (act, words, cls) => `<button type="button" class="${cls || "ghost"}" data-do="${act}">${words}</button>`;
    d.className = "ask tm-review"; d.setAttribute("aria-labelledby", "tm-review-title");
    d.innerHTML = `<div class="ask-pad"><h2 class="sheet-title" id="tm-review-title">Review this post</h2>
      <div class="tm-top">${OmniPostParts.tile(p, "l")}<div class="v-row-main"><span class="v-title">${esc(p.platform + (p.account ? " " + p.account : ""))}</span><span class="v-meta">${esc([when(p), writer(p, "by")].filter(Boolean).join(" · "))}</span></div></div>
      <div class="tm-text" tabindex="0" role="group" aria-label="Caption">${esc(caption(p))}</div>${p.comment ? `<p class="hintline">First comment: ${esc(short(p.comment, 200))}</p>` : ""}
      ${talk.length ? `<ul class="tm-talk">${talk.map(h => `<li><span>${esc(h.what)}</span><small>${esc(dayWords(h.at))}</small></li>`).join("")}</ul>` : ""}
      <div class="field"><label class="flabel" for="tm-by">Reviewer</label><select id="tm-by">${deciders().map(x => asOption(x, reviewerOf(p))).join("")}</select></div>
      <div class="field"><label class="flabel" for="tm-note">Note for the writer</label><textarea id="tm-note" rows="2" maxlength="300" placeholder="What should change?"></textarea></div>
      <p class="field-error" role="alert"></p>
      <div class="ask-actions tm-decide">${btn("edit", "Open in editor", "ghost v-quiet")}${btn("say", "Only comment")}${btn("back", "Send back")}${btn("ok", "Approve", "btn")}</div></div>`;
    document.body.append(d);
    d.addEventListener("close", () => { d.remove(); ($(`[data-fkey="tm-rev-${id}"]`) || $("#tm-tab-reviews"))?.focus({ preventScroll: true }); });
    const err = $(".field-error", d), box = $("#tm-note", d), text = () => box.value.replace(/\s+/g, " ").trim(), by = () => $("#tm-by", d).value || "me";
    $("#tm-by", d).addEventListener("change", () => { who.set("rev:" + id, by()); keep(); render(); });
    d.addEventListener("click", e => {
      if (e.target === d) return d.close();
      const b = e.target.closest("[data-do]"), act = b?.dataset.do;
      if (!b) return;
      err.textContent = "";
      if (act === "edit") { d.close(); return editPost(id); }
      if (act !== "ok" && !hasVisible(text())) { err.textContent = act === "back" ? "Write what should change, so the writer knows what to do." : "Write the comment first."; return box.focus(); }
      withBusy(b, async () => {
        const done = act === "say" ? sayOn(p, by(), text()) : await decide(p, act, by(), text());
        if (typeof done === "string") err.textContent = done; else if (done) d.close();
      });
    });
    d.showModal();
  }
  /* what: the new line in the history of the post. change(p) runs with it. Undo puts the post back as it was. */
  function write(p, what, change, msg) {
    const was = JSON.parse(JSON.stringify(p)), back = x => { Object.keys(x).forEach(k => { if (!(k in was)) delete x[k]; }); Object.assign(x, JSON.parse(JSON.stringify(was))); };
    change?.(p); addHistory(p, what);
    if (!store.set("sm-posts", posts)) { back(p); return FULL; }
    after(); toast(msg, () => { const x = posts.find(y => y.id === was.id); if (x) back(x); store.set("sm-posts", posts); after(); });
    return true;
  }
  const sayOn = (p, by, text) => write(p, "Comment by " + nameOf(by) + ": " + text, null, "Comment saved on the post");
  /* Without a server: approve sets the post to Ready with all the usual checks, send back makes it a draft with the note */
  async function decide(p, act, by, text) {
    if (act === "back") return write(p, "Sent back by " + nameOf(by) + ": " + text, x => { x.status = "draft"; }, "Sent back" + (writer(p, "to") ? " " + writer(p, "to") : "") + ". The post is a draft again");
    if (await setPostStatus(p.id, "ready", {}) !== true) return false;
    const last = p.history?.[p.history.length - 1];
    if (last) { last.what = "Approved by " + nameOf(by) + (text ? ": " + text : ""); if (!store.set("sm-posts", posts)) toast(FULL); }
    after(); return true;
  }

  /* ---------- Activity ---------- */
  function actor(mail) { const m = teamMembers.find(x => low(x.email) === low(mail)); return !mail ? "Someone" : !m ? mail : twin(m) === "me" ? "You" : m.name || m.email; }
  function auditLine(a, i) {
    const t = Date.parse(String(a.created_at).replace(" ", "T") + "Z"), sid = /^post (\d+)$/.exec(a.target || ""), post = sid && posts.find(p => p.server_id === +sid[1]) || null;
    if (!Number.isFinite(t)) return null;
    const label = AUDIT_LABEL[a.action] || a.action.replace(/[._]/g, " ").replace(/^./, c => c.toUpperCase()), m = teamMembers.find(x => low(x.email) === low(a.actor_email));
    const more = [post ? "" : a.target, ["team.role_changed", "post.changes_requested"].includes(a.action) ? (a.detail === "Made primary owner" ? "now the main owner" : a.detail) : ""].filter(Boolean).join(", ");
    return { day: localDate(new Date(t)), t, i: -i, text: label + (more ? ": " + more : ""), who: actor(a.actor_email), post, p: m ? twin(m) || "o" + m.id : "" };
  }
  function events() {
    const names = people().map(p => p.name), out = log.map((x, i) => ({ day: localDate(new Date(x.at)), t: Date.parse(x.at), i, text: x.text, p: x.p }));
    /* the history of a post knows the day, not the hour */
    posts.forEach(p => (Array.isArray(p.history) ? p.history : []).slice(-12).forEach((h, i) => { if (h && validDate(h.at)) out.push({ day: h.at, t: 0, i, text: String(h.what || "").replace(/^Status (.+?) (?:->|→) (.+)$/, "Moved from $1 to $2"), post: p, p: p.assignee || "", by: names.find(n => String(h.what).includes(" by " + n)) || "" }); }));
    auditLog.forEach((a, i) => { const x = auditLine(a, i); if (x) out.push(x); });
    return out.sort((a, b) => b.day.localeCompare(a.day) || b.t - a.t || b.i - a.i);
  }
  const eventRow = x => `<div class="v-row">${x.post ? OmniPostParts.tile(x.post, "s") : faceChip(x.who || nameOf(x.p) || "Team")}<div class="v-row-main"><span class="tm-what">${x.who ? `<b>${esc(x.who)}</b> ` : ""}${esc(x.text)}</span>
    ${x.post ? `<button type="button" class="tm-link" data-tm="item" data-kind="post" data-id="${numId(x.post.id)}">${esc(short(caption(x.post), 80))}</button>` : ""}</div>${x.t ? `<span class="v-meta v-num">${esc(clockText(new Date(x.t).toTimeString().slice(0, 5)))}</span>` : ""}</div>`;
  function paintActivity() {
    const p = logFor && person(logFor), list = events().filter(x => !p || x.p === p.id || x.by === p.name || x.text.includes(p.name)).slice(0, 80);
    const now = localDate(), before = localDate(new Date(Date.now() - 864e5)), days = [...new Set(list.map(x => x.day))];
    $("#tm-act-filter").innerHTML = `<label class="flabel" for="tm-act-who">Show</label><select id="tm-act-who"><option value="">Everyone</option>${people().map(x => asOption(x, logFor)).join("")}</select>`;
    $("#team-audit").innerHTML = days.map(d => `<h3 class="tm-h">${d === now ? "Today" : d === before ? "Yesterday" : dayWords(d)}</h3><div class="v-rows tm-log">${list.filter(x => x.day === d).map(eventRow).join("")}</div>`).join("")
      || empty(p ? "Nothing here yet." : "No activity yet.", "Posts that are written, given out, approved or sent back show up here, newest first.");
  }

  /* ---------- role, details, remove ---------- */
  function changeRoleOf(id) {
    const p = person(id);
    if (!p) return;
    const put = v => { const m = members.find(x => x.id === id); if (!m) return false; m.role = v; return saveMembers(); };
    postDialog({ title: "Role of " + p.name, okLabel: "Save role", body: `<div class="tm-body"><div class="tm-pick" role="radiogroup" aria-label="Role">${(p.login ? ["owner"] : []).concat("admin", "editor", "viewer").map(r => pickRow("radio", "tm-role", r, p.role === r, "", ROLE[r][0], ROLE[r][1])).join("")}</div>${p.login ? "" : '<p class="hintline">Without a login this is only a note for you.</p>'}</div>`,
      onOk: d => {
        const r = $("input:checked", d)?.value;
        if (!r || r === p.role) return;
        if (p.login) { changeRole(p.login.id, r); return; }
        if (!put(r)) return FULL;
        const say = p.name + " is now " + ROLE[r][0].toLowerCase(); note(say, id); keep(); render();
        toast(say, () => { put(p.role); log.pop(); keep(); render(); });
      } });
  }
  /* ---------- main owner ---------- */
  /* A team can have several owners. The server calls one of them primary (owner_id): only that one deletes the team, sets its e-mail reports
     and passes this on, and the others cannot change or remove that one. */
  const isMain = l => !!l && online() && l.status === "active" && !!l.user_id && l.user_id === teamInfo.owner;
  const iAmMain = () => teamMembers.some(m => twin(m) === "me" && isMain(m));
  async function handOver(id) {
    const p = person(id), l = p && p.login, ws = workspaceId;
    if (!l || l.role !== "owner" || isMain(l) || !iAmMain()) return;
    const via = kind => connections.some(c => c.provider === kind);
    if (!await askConfirm("Make " + p.name + " the main owner? Only they can give it back."
      + (via("bulkpublish") ? " Some accounts may stop posting by themselves." : via("direct") ? " Your personal posts stop going out from this team's accounts." : ""), { okLabel: "Make main owner" })) return;
    if (ws !== workspaceId || !iAmMain()) return toast("The team changed in the meantime. Look at it again first");
    try {
      const r = await beFetch("/api/workspaces/" + ws + "/members/" + l.id, { method: "PUT", body: JSON.stringify({ role: "owner", primary: true, from_role: "owner" }) });
      if (ws !== workspaceId) return;
      if (r.owner_id !== l.user_id) { await loadTeam(null, true); return toast("The server did not confirm the change. Load the team again and check"); }
      teamInfo.owner = r.owner_id;
      await loadTeam(null, true); toast(p.name + " is now the main owner. You are still an owner");
    } catch (e) { toast("The main owner could not be changed: " + e.message); if (ws === workspaceId) await loadTeam(null, true); }
  }
  function edit(id) {
    if (id === "me") { closeSidePanel(true); return openSection("settings/profile"); }
    if (members.some(m => m.id === id)) return openEmployee(id);
    const p = person(id);
    if (!p) return;
    openEmployee(""); linkTo = id; /* someone who only has a login gets a card on this device too */
    $("#emp-form-title").textContent = "Details of " + p.name; $("#emp-name").value = p.name; $("#emp-email").value = p.email; $("#emp-role").closest(".field").hidden = true; paintPhoto();
  }
  /* The form saved someone. Chats and contacts know people by name, so a new name goes there too. */
  function saved(rec, was) {
    if (was && was.name !== rec.name) {
      Object.values(NAMED).forEach(([key, field]) => { const list = rows(key).map(x => low(x[field]) === low(was.name) ? { ...x, [field]: rec.name } : x); if (list.some(x => x[field] === rec.name)) saveList(key, list); });
      note(was.name + " is now called " + rec.name, rec.id);
    }
    const r = !was && linkTo && teamRoster.find(x => x.id === linkTo);
    if (r) { r.as = rec.id; posts.forEach(p => { if (p.assignee === linkTo) p.assignee = rec.id; }); store.set("sm-posts", posts); who.forEach((v, k) => { if (v === linkTo) who.set(k, rec.id); }); }
    else if (!was) note(rec.name + " was added to the team", rec.id);
    linkTo = ""; keep(); made = null;
  }
  async function takeOff(p, heir, w) {
    const id = p.id, was = { members: members.slice(), who: new Map(who), log: log.slice(), reviewer, posts: posts.filter(x => x.assignee === id).map(x => x.id) }, undo = [];
    const putBack = async () => { for (const f of undo) await f(); };
    for (const k of ORDER.filter(k => w[k].length)) { const u = await give(k, w[k].map(x => x.id), heir, true); if (!u) { await putBack(); return false; } undo.push(u); }
    if (p.login && !(await removeMember(p.login.id, p.name, null, false, true))) { await putBack(); return false; }
    who.forEach((v, k) => { if (v !== id) return; if (heir && !k.startsWith("rev:")) who.set(k, heir); else who.delete(k); });
    if (reviewer === id) reviewer = "me";
    dropMember(id); note(p.name + " was removed from the team"); const kept = [saveMembers(), store.set("sm-posts", posts), keep()].every(ok => ok !== false);
    const back = async () => { members = was.members; saveMembers(); await putBack(); posts.forEach(x => { if (was.posts.includes(x.id)) x.assignee = id; }); store.set("sm-posts", posts); who = was.who; log = was.log; reviewer = was.reviewer; keep(); renderEmployees(); after(); };
    if (!kept && !p.login) { await back(); return false; }
    if (panelFor === id) closeSidePanel(true);
    renderEmployees(); after();
    if (!kept) { toast(p.name + " is off the server team. " + FULL); return true; }
    toast(p.name + " removed" + (heir && undo.length ? ". Their work went to " + (heir === "me" ? "you" : nameOf(heir)) : ""), was.members.some(m => m.id === id) ? back : undefined);
    return true;
  }
  function remove(id) {
    const p = person(id);
    if (!p || p.me) return;
    made = null;
    const w = workOf(id), words = ORDER.filter(k => w[k].length).map(k => plural(w[k].length, KINDS[k].one, KINDS[k].many)), others = people().filter(x => x.id !== id && x.role !== "viewer");
    const d = postDialog({ title: "Remove " + p.name + "?", okLabel: "Remove", body: `<div class="tm-body">${words.length ? `<p>${esc(p.name)} still has ${esc(words.length > 1 ? words.slice(0, -1).join(", ") + " and " + words[words.length - 1] : words[0])}.</p>
      <div class="field"><label class="flabel" for="tm-heir">Give this work to</label><select id="tm-heir"><option value="">Nobody for now</option>${others.map(x => asOption(x)).join("")}</select></div>` : `<p>${esc(p.name)} has no open work.</p>`}
      ${p.login ? `<p class="hintline">Their login for ${esc(teamInfo.name)} ends at once. To bring them back you need a new invite.</p>` : ""}</div>`,
      onOk: async d => await takeOff(p, $("#tm-heir", d)?.value || "", w) ? undefined : "This person could not be removed. Nothing was changed." });
    $('[type="submit"]', d).classList.add("ask-danger");
  }

  /* ---------- invitations ---------- */
  function shareHTML(inv) {
    const link = inviteLinkFor(inv.workspace_id, inv.token, inv), text = "Join " + (teamInfo.name || "our team") + " on OmniSocial with this link: " + link, e = inviteEnds(inv.expires_at), p = members.find(m => low(m.email) === low(inv.email));
    const phone = p?.phone ? /^https:\/\/wa\.me\/(\d+)/.exec(waLink(p.phone))?.[1] || "" : "";
    return `<p>With this link <b>${esc(inv.email)}</b> can join as ${esc((ROLE[inv.role] || ROLE.editor)[0].toLowerCase())}${e.day ? ` until ${esc(e.day)}` : ""}. Nothing was sent yet. Send it yourself.</p>
      <div class="field"><label class="flabel" for="tm-link">Invite link</label><input id="tm-link" readonly value="${esc(link)}"></div>
      <div class="ask-actions tm-decide"><button type="button" class="ghost v-quiet" data-tm="close">Done</button><a class="ghost" href="mailto:${encodeURIComponent(inv.email)}?subject=${encodeURIComponent("Join our team on OmniSocial")}&amp;body=${encodeURIComponent(text)}">Email</a>
      <a class="ghost" href="https://wa.me/${phone}?text=${encodeURIComponent(text)}" target="_blank" rel="noopener noreferrer">WhatsApp</a><button type="button" class="btn" data-tm="copy-link">Copy link</button></div>`;
  }
  const inviteDlg = $("#tm-invite-dlg"), roleHelp = (from, to) => { $(to).textContent = ROLE[$(from).value]?.[1] || ""; };
  function invited(inv) {
    $("#tm-invite-title").textContent = "Invite link is ready"; $("#tm-invite-form").hidden = true;
    const out = $("#team-invite-out"); out.hidden = false; out.innerHTML = shareHTML(inv);
    if (!inviteDlg.open) inviteDlg.showModal();
    $("#tm-link").select();
  }
  function openInvite(email) {
    if (!canManage()) return toast("Only an owner or admin can invite people");
    $("#tm-invite-title").textContent = "Invite someone to " + teamInfo.name; $("#tm-invite-form").hidden = false; $("#team-invite-out").hidden = true;
    $("#team-email").value = email || ""; $("#team-role").value = "editor"; $('#team-role option[value="admin"]').disabled = myRole !== "owner"; roleHelp("#team-role", "#team-role-help");
    inviteDlg.showModal(); $("#team-email").focus();
  }
  $("#team-role").addEventListener("change", () => roleHelp("#team-role", "#team-role-help"));
  /* An invite link that was opened stays until the person has joined, also over the login and a reload */
  function savedInvite() { try { const v = JSON.parse(sessionStorage.getItem("sm-team-invite") || "null"); return v && /^\d+$/.test(v.ws) && typeof v.token === "string" ? v : null; } catch { return null; } }
  function forgetInvite() { try { sessionStorage.removeItem("sm-team-invite"); } catch { /* private window */ } const d = $("#tm-join-dlg"); if (d.open) d.close(); }
  let atLogin = "";
  function paintInvite() {
    let inv = savedInvite();
    if (inv && backend.token && workspaces.some(w => String(w.id) === inv.ws)) { forgetInvite(); inv = null; }
    const box = $("#team-accept-details"), on = !!backend.token;
    box.hidden = !inv;
    if (!inv) { box.innerHTML = ""; return; }
    if (!$("#team-accept-token").value) { $("#team-accept-ws").value = inv.ws; $("#team-accept-token").value = inv.token; }
    const role = ROLE[inv.role]?.[0], host = v => { try { return new URL(v).host; } catch { return ""; } }, there = host(inv.be), other = on && there && there !== host(backend.url), wrong = on && inv.email && low(inv.email) !== low(backend.email);
    const from = [inv.by && inv.email ? inv.by + " invited " + inv.email + "." : inv.email ? "The invite is for " + inv.email + "." : inv.by ? inv.by + " invited you." : "", there && !on ? "The team is on " + there + "." : ""].filter(Boolean).join(" ");
    const say = other ? "The team is on " + there + ". Log in there first." : wrong ? "The invite is for " + inv.email + ". You are logged in as " + backend.email + "." : on ? "You are logged in as " + backend.email + "." : from || "Use the email that was invited.";
    box.innerHTML = `<div><b>Join ${esc(inv.team || "an online team")}${role ? " as " + esc(role) : ""}</b><p>${esc(say)}</p></div>
      <div class="row">${other || wrong ? '<button type="button" class="btn" data-tm="relogin">Change login</button>' : on ? `<button type="button" class="btn" data-act="acceptInvite" data-ev="click" data-args='["$this"]'>Join team</button>` : '<button type="button" class="btn" data-tm="signup">Create account</button><button type="button" class="ghost" data-tm="signin">Sign in</button>'}<button type="button" class="ghost v-quiet" data-tm="inv-no">Not now</button></div>`;
    if (on && atLogin && atLogin !== backend.token) { atLogin = ""; if (currentSection !== "team") openSection("team"); }
  }

  /* ---------- the writer sees the note in the editor ---------- */
  function paintEditorNote() {
    const p = editId && posts.find(x => x.id === editId), b = p && postSentBack(p), at = $("#s-composer .composer");
    $("#tm-back")?.remove();
    if (!b || !at) return;
    const box = document.createElement("div");
    box.id = "tm-back"; box.className = "v-soft tm-back"; box.setAttribute("role", "status");
    box.innerHTML = `<div><b>${b.by ? esc(b.by) + " sent this post back" : "This post was sent back"}</b><p>${esc(b.note)}</p></div><button type="button" class="ghost" id="tm-back-ok">Set to Review again</button>`;
    at.before(box);
    $("#tm-back-ok").addEventListener("click", e => {
      const s = document.getElementById("p-status"); s.value = "review"; s.dispatchEvent(new Event("change", { bubbles: true }));
      box.querySelector("p").textContent = "The status is now Review. Save the post to send it."; e.currentTarget.remove(); document.getElementById("add-post-btn")?.focus();
    });
  }
  document.addEventListener("omni-edit", paintEditorNote);

  /* ---------- the form for one person: picture and help for the role ---------- */
  const form = document.getElementById("emp-dialog");
  function paintPhoto() {
    const src = form.dataset.photo || "", name = $("#emp-name").value.trim();
    $("#emp-photo").innerHTML = `${face({ name: name || "?", photo: src }, "l")}<label class="ghost filelabel2">Choose picture<input type="file" id="emp-photo-file" class="sr-file0" accept="image/png,image/jpeg,image/webp" aria-label="Choose a picture"></label>${src ? '<button type="button" class="ghost v-quiet" id="emp-photo-del">Remove picture</button>' : ""}`;
  }
  form.addEventListener("click", e => { if (e.target === form && !form.dataset.typed) form.close(); });
  form.addEventListener("omni-open", () => {
    linkTo = "";
    const m = $("#emp-form-title").textContent.startsWith("Edit") && members.find(x => x.name === $("#emp-name").value);
    $("#emp-role").closest(".field").hidden = !!(m && person(m.id)?.login); /* the role of a login is changed on the server, in the menu of the row */
    paintPhoto(); roleHelp("#emp-role", "#emp-role-help");
  });
  $("#emp-role").addEventListener("change", () => roleHelp("#emp-role", "#emp-role-help"));
  $("#emp-name").addEventListener("change", paintPhoto);
  $("#emp-photo").addEventListener("click", e => { if (e.target.id === "emp-photo-del") { form.dataset.photo = ""; paintPhoto(); $("#emp-photo-file").focus(); } });
  $("#emp-photo").addEventListener("change", async e => {
    const f = e.target.files?.[0], err = $("#emp-error");
    if (!f) return;
    err.textContent = "";
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) { err.textContent = "Choose a JPG, PNG or WebP picture."; return; }
    try {
      const img = await createImageBitmap(f), side = Math.min(img.width, img.height), c = document.createElement("canvas");
      c.width = c.height = 128; c.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 128, 128);
      form.dataset.typed = "1"; form.dataset.photo = c.toDataURL("image/jpeg", .82); paintPhoto(); $("#emp-photo-file").focus();
    } catch { err.textContent = "This picture could not be read. Try another one."; }
  });

  /* ---------- tabs ---------- */
  const PAINT = { people: paintPeople, reviews: paintReviews, activity: paintActivity, spaces: () => window.dispatchEvent(new Event("omni-team-spaces")) }, TABS = Object.keys(PAINT);
  function show(name, focus) {
    tab = PAINT[name] ? name : "people";
    try { sessionStorage.setItem("sm-team-tab", tab); } catch { /* private window */ }
    $$("#tm-tabs [role=tab]").forEach(b => {
      const on = b.dataset.tmTab === tab;
      b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; $("#tm-" + b.dataset.tmTab).hidden = !on;
      if (on && focus) b.focus();
    });
    render(); if (tab === "reviews") freshReviews();
  }
  // Reviews others send in arrive while the list is open, without a reload.
  async function freshReviews() { if (sec.classList.contains("active") && tab === "reviews" && !document.hidden && backend.token) { const key = () => waiting().map(p => p.id + ":" + (p.review_decision_version || "")).join(), was = key(); await mergeTeamPosts(true); if (key() !== was) render(); } }
  setInterval(freshReviews, 20000); document.addEventListener("visibilitychange", freshReviews);
  function render() {
    made = null;
    const at = document.activeElement, key = at?.closest?.("#s-team,#side-panel") ? at.dataset.fkey || at.id : "", n = waiting().length;
    paintInvite(); $("#tm-tab-reviews").innerHTML = "Reviews" + (n ? ` <span data-alive="count" data-alive-key="team-reviews">${n}</span>` : "");
    if (sec.classList.contains("active")) PAINT[tab]();
    if ($("#side-panel .tm-card")) { if (person(panelFor)) openPerson(panelFor); else closeSidePanel(true); }
    if (key && !document.contains(at)) ($(`[data-fkey="${CSS.escape(key)}"]`) || document.getElementById(key))?.focus({ preventScroll: true });
  }
  $("#tm-tabs").addEventListener("click", e => { const b = e.target.closest("[data-tm-tab]"); if (b) { logFor = ""; show(b.dataset.tmTab); } });
  $("#tm-tabs").addEventListener("keydown", e => {
    const i = TABS.indexOf(tab), to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault(); show(TABS[(to + TABS.length) % TABS.length], true);
  });

  /* ---------- presses: data-tm says what, data-emp / data-post / data-inv / data-id say on which row ---------- */
  function toQueue(id) {
    closeSidePanel(true); clearQueueFilters(); openSection("queue"); paintQueueAssignee();
    const s = $("#q-assignee"); if (s) { s.value = id; s.hidden = false; }
    renderPosts(); toast(id === "none" ? "Posts with nobody on them" : (id === "me" ? "Your posts" : "Posts of " + nameOf(id)) + ". Choose Anyone to see all");
  }
  async function changeRule(box) {
    const ws = workspaceId, on = box.checked, no = text => { box.checked = !on; box.disabled = false; if (text) toast(text); };
    box.disabled = true;
    if (!await askConfirm(on ? "Ask for two approvals on every post? The writer does not count, so you need three people." : "Go back to one approval? Approvals given so far are cleared.", { okLabel: on ? "Turn on" : "Turn off" })) return no();
    try {
      const r = await beFetch("/api/workspaces/" + ws + "/two-person-approval", { method: "PUT", body: JSON.stringify({ enabled: on }) });
      if (r.workspace_id !== ws || r.required_approvals !== (on ? 2 : 0)) return no("The server did not confirm the change. Load the team again and check");
      said.clear(); await loadTeam(null, true); toast(on ? "Two people must now approve each post" : "One approval is enough now");
    } catch (e) { no(e.message); }
  }
  const postOf = b => +b.closest("[data-post]").dataset.post, itemOf = b => b.closest("[data-id]").dataset, inviteOf = b => teamMembers.find(m => m.id === +b.closest("[data-inv]").dataset.inv);
  const ACT = {
    close: b => b.closest("dialog").close(),
    open: (b, id) => openPerson(id), see: (b, id) => openPerson(id, b.dataset.kind), give: (b, id) => openGive(id), edit: (b, id) => edit(id), role: (b, id) => changeRoleOf(id), main: (b, id) => handOver(id), accounts: (b, id) => chooseAccounts(id), remove: (b, id) => remove(id),
    wa: (b, id) => { const p = person(id); if (p?.phone) window.open(waLink(p.phone), "_blank", "noopener"); }, mail: (b, id) => { const p = person(id); if (p?.email) location.href = "mailto:" + encodeURIComponent(p.email); },
    free: () => toQueue("none"), queue: (b, id) => toQueue(id), log: (b, id) => { closeSidePanel(true); logFor = id; show("activity", true); }, all: b => { panelAll.add(b.dataset.kind); openPerson(panelFor); },
    item: b => { const x = itemOf(b); openItem(x.kind === "rev" ? "post" : x.kind, x.id); }, move: b => { const x = itemOf(b); choose(x.kind, x.id); }, off: b => { const x = itemOf(b); moveItem(x.kind, x.id, ""); },
    kind: b => { given.kind = b.dataset.kind; given.picked.clear(); $("#tm-taken").checked = noneFree(given.kind); paintGive(); $(`#tm-kinds [data-kind="${given.kind}"]`)?.focus(); },
    review: b => withBusy(b, () => openReview(postOf(b))), fix: b => editPost(postOf(b)), "to-queue": b => openItem("post", postOf(b)), again: async b => { if (await setPostStatus(postOf(b), "review", {}) === true) after(); }, write: () => openSection("composer"),
    connect: () => OmniAuth.open("signin"), signup: () => OmniAuth.open("signup"), signin: () => OmniAuth.open("signin"), relogin: () => { atLogin = backend.token; const be = savedInvite()?.be; if (be) document.getElementById("be-url").value = be; openSettings(true); }, "add-name": () => openEmployee(""),
    join: () => { $("#tm-join-dlg").showModal(); $("#team-accept-token").focus(); }, "new-team": () => { $("#tm-new-dlg").showModal(); $("#team-new-ws").focus(); },
    reload: async () => { await loadTeam(); toast(teamInfo.error ? "Could not load the team: " + teamInfo.error : "The team is up to date"); }, last: () => toast("You are the only owner. Make someone else an owner first, then you can leave"),
    invite: () => openInvite(), "invite-them": (b, id) => { const mail = person(id).email; closeSidePanel(true); openInvite(mail); }, "copy-link": () => copyText($("#tm-link").value, "Invite link copied"),
    "inv-no": () => { forgetInvite(); $("#team-accept-token").value = $("#team-accept-ws").value = ""; render(); }, "inv-copy": b => copyPendingInvite(inviteOf(b).email), "inv-share": b => { const i = inviteFor(inviteOf(b).email); if (i) invited(i); },
    "inv-new": b => inviteMemberInner(inviteOf(b)), "inv-cancel": b => { const m = inviteOf(b); removeMember(m.id, m.email, null, true); }
  };
  document.addEventListener("click", e => {
    const b = e.target instanceof Element && e.target.closest("[data-tm]");
    if (!b || !ACT[b.dataset.tm]) return;
    if (b.closest(".more-menu")) closeMoreMenus();
    ACT[b.dataset.tm](b, b.closest("[data-emp]")?.dataset.emp || panelFor);
  });
  sec.addEventListener("change", e => {
    if (e.target.id === "tm-rule-on") changeRule(e.target);
    if (e.target.id === "tm-act-who") { logFor = e.target.value; paintActivity(); $("#tm-act-who").focus(); }
    if (e.target.id === "tm-reviewer") {
      const old = reviewer; reviewer = e.target.value; keep(); render(); $("#tm-reviewer")?.focus();
      toast("New reviews go to " + (reviewer === "me" ? "you" : nameOf(reviewer)), () => { reviewer = old; keep(); render(); });
    }
  });
  $("#tm-invite-btn").addEventListener("click", () => openInvite());
  [...$$("dialog", sec), giveDlg].forEach(d => d.addEventListener("click", e => { if (e.target === d && !d.dataset.typed) d.close(); }));
  /* The whole link can be pasted where the code goes */
  $("#team-accept-token").addEventListener("input", e => { const at = e.target.value.indexOf("#team?"); if (at < 0 || !/[?&]invite_token=./.test(e.target.value)) return;
    const link = e.target.value.slice(at).trim(); e.target.value = ""; $("#tm-join-dlg").close(); history.replaceState(history.state, "", link); applyInviteHash(); });

  /* ---------- changes made by others: when the page opens, when the window gets the focus, and each minute ---------- */
  let asked = 0;
  function pull(gap) {
    if (!backend.token || document.hidden || !sec.classList.contains("active") || Date.now() - asked < gap || $("#s-team .more-menu:not([hidden])")) return;
    asked = Date.now(); loadTeam(null, true);
  }
  new MutationObserver(() => { if (sec.classList.contains("active")) { render(); pull(5000); } }).observe(sec, { attributes: true, attributeFilter: ["class"] });
  setInterval(() => pull(55000), 60000);
  window.addEventListener("focus", () => pull(15000));
  document.addEventListener("sm-profile-change", () => { render(); paintAssigneeSelect(); });

  /* For app.js, and for other pages that want to show or change whose item something is.
     kind: post, dm (message), cm (comment), chat (WhatsApp), out (brand), crm (contact) or cmp (campaign) */
  window.OmniTeam = { load, savedInvite, render, remove, saved, invited, forgetInvite, keepRoster: keep, show, openPerson, give, choose, nameOf,
    people: () => people().map(({ id, name, role, me }) => ({ id, name, role, me: !!me })), personOf: whoHas,
    /* "with Sara" for a row, "" when nobody has it */
    withWhom: (kind, id) => { const p = whoHas(kind, id); return p ? "with " + (p === "me" ? "you" : nameOf(p)) : ""; } };
  try { tab = sessionStorage.getItem("sm-team-tab") || "people"; } catch { /* private window */ }
  load(); show(tab); paintAssigneeSelect(); paintEditorNote();
  /* These pages can paint before this file has loaded. Their names of people need one more look. */
  if (who.size && ["inbox", "comments", "outreach"].includes(currentSection)) refreshSection();
})();
