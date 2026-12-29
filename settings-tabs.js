/* Settings: one page of settings at a time, each with its own address (#settings/backup).
   What belongs to the person is saved in sm-me (the same in every workspace), what belongs to the workspace in sm-prefs.
   Export, Import and Clear cover both. */
(() => {
  "use strict";
  const sec = document.getElementById("s-settings");
  if (!sec) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const icon = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

  const TABS = [
    { id: "profile", group: "You", label: "Profile", desc: "Name, role, photo, time zone, email, password", icon: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>' },
    { id: "appearance", label: "Appearance", desc: "Theme, text size, density, animations, first page", icon: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>' },
    { id: "time", label: "Time and formats", desc: "Time zone, clock, first weekday, dates, numbers", icon: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' },
    { id: "notifications", label: "Notifications", desc: "The bell, alerts, sounds, quiet hours", icon: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7"/><path d="M10 20a2 2 0 0 0 4 0"/>' },
    { id: "shortcuts", label: "Shortcuts", desc: "Keys that open pages", icon: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>' },
    { id: "workspace", group: "workspace", label: "Workspace", desc: "Name, handle, color, currency", icon: '<path d="M4 21V9l8-5 8 5v12"/><path d="M9 21v-6h6v6"/>' },
    { id: "brand", label: "Brand", desc: "Business name, logo, colors, fonts, words, tone", icon: '<path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.8 1.8-1.7 0-1.3-1.3-1.5-1.3-2.7 0-1 .8-1.6 1.9-1.6H17a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="7.500" cy="11.5" r="1"/><circle cx="10.5" cy="7.5" r="1"/><circle cx="15" cy="7.5" r="1"/>' },
    { id: "posts", label: "Posting", desc: "What a new post starts with, endings, links", icon: '<path d="M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6"/><path d="M18 3l3 3-8 8H10v-3z"/>' },
    { id: "queue", label: "Queue times", desc: "When posts go out each day", icon: '<path d="M4 6h10M4 12h7M4 18h6"/><circle cx="17" cy="15" r="4.5"/><path d="M17 13v2l1.2 1"/>' },
    { id: "inbox", label: "Messages", desc: "Unread chats, ready-made replies, phone numbers", icon: '<path d="M4 5h16v14H4z"/><path d="m4 7 8 6 8-6"/>' },
    { id: "ai", label: "AI replies", desc: "Model, tone, language and your own answers", icon: '<path d="M12 3l1.7 4.6L18 9l-4.3 1.4L12 15l-1.7-4.6L6 9l4.3-1.4Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8Z"/>' },
    { id: "contacts", label: "Contacts", desc: "Stage names and the usual channel", icon: '<circle cx="9" cy="8" r="3.5"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5a6 6 0 0 1 3 5.5"/>' },
    { id: "outreach", label: "Outreach", desc: "Messages, follow-up days, daily limit", icon: '<path d="M21 4 3 11l7 3 3 7z"/><path d="m10 14 4-4"/>' },
    { id: "sites", label: "Sites & Funnels", desc: "Consent text, privacy link and footer of new projects", icon: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 14h8"/>' },
    { id: "connections", label: "Connections", desc: "Accounts, WhatsApp, AI apps", icon: '<path d="M9 15 15 9"/><path d="M11 6l2-2a4 4 0 0 1 6 6l-2 2M13 18l-2 2a4 4 0 0 1-6-6l2-2"/>' },
    { id: "login", label: "Server login", desc: "Optional, for online teams", icon: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>' },
    { id: "backup", group: "App", label: "Backup", desc: "Save your work or bring it back", icon: '<path d="M12 3v11M8 10l4 4 4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>' },
    { id: "data", label: "Privacy and data", desc: "What is saved and clearing it", icon: '<path d="M12 3 4 6v6c0 5 3.4 8 8 9 4.6-1 8-4 8-9V6z"/>' },
    { id: "plan", label: "Plan", desc: "What you have today", icon: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/>' },
    { id: "help", label: "Help and version", desc: "Guides, contact, installing the app, what is new", icon: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01"/>' }
  ];
  /* Pages that belong together share one line in the menu and stand as tabs above the page. Each keeps its own address. */
  const PAIRS = [["Look and formats", "appearance", "time", "shortcuts"], ["Posts and times", "posts", "queue"], ["Messages and AI", "inbox", "ai"], ["Contacts and outreach", "contacts", "outreach"],
    ["Connections and login", "connections", "login"], ["Backup and data", "backup", "data"]];
  const pairOf = id => PAIRS.find(p => p.includes(id, 1));
  const lineOf = id => pairOf(id)?.[1] || id; // the page whose menu line stands for this one
  const wsName = () => window.OmniWorkspaces?.current().name || "This workspace";
  const initials = n => (n.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("") || "Me").toUpperCase();
  /* A phone has no keys to press, so its list leaves Shortcuts out */
  const LISTED = matchMedia("(any-pointer:coarse)").matches && !matchMedia("(any-pointer:fine)").matches ? TABS.filter(t => t.id !== "shortcuts") : TABS;
  const MENU = LISTED.filter(t => lineOf(t.id) === t.id);
  const has = id => TABS.some(t => t.id === id);
  const isPhone = () => matchMedia("(max-width:760px)").matches || document.documentElement.classList.contains("phone-shell");

  /* ---------- saving ---------- */
  const saved = (ok = true, words = "Saved") => { if (ok !== false) toast(words); return ok !== false; };
  const save = (patch, words) => saved(setAppPrefs(patch), words);
  /* Text saves shortly after typing stops, so closing the tab does not lose it. The message shows once, when the box is left. */
  function autosave(el, write) {
    let timer = 0, dirty = false, failed = false;
    const run = () => { clearTimeout(timer); timer = 0; dirty = true; failed = write(el.value) === false; };
    el.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(run, 500); });
    addEventListener("pagehide", () => { if (timer) run(); }); // a reload right after the last letter
    el.addEventListener("change", () => { if (timer) run(); if (dirty && !failed) saved(); dirty = false; });
  }
  const setPrefs = setAppPrefs;
  /* One choice by its path, such as "look.text". undefined takes it out again, so the app's own default counts. */
  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);
  const at = path => path.split(".").reduce((o, k) => isObj(o) ? o[k] : undefined, appPrefs());
  function put(path, value) {
    const [top, ...rest] = path.split("."); if (!rest.length) return setPrefs({ [top]: value });
    const box = isObj(appPrefs()[top]) ? { ...appPrefs()[top] } : {}; let o = box;
    rest.slice(0, -1).forEach(k => { o = o[k] = isObj(o[k]) ? { ...o[k] } : {}; });
    o[rest[rest.length - 1]] = value; return setPrefs({ [top]: box });
  }
  /* Controls with data-pref read and save that choice by themselves. AFTER says what else has to be drawn again. */
  const AFTER = {};
  const after = path => AFTER[path.split(".")[0]]?.();
  const seg = (label, pref, options, def = "", extra = "") => `<div class="seg" role="group" aria-label="${esc(label)}" data-seg="${pref}" data-def="${esc(def)}"${extra}>${options.map(([v, t]) => `<button type="button" class="chipbtn" data-v="${esc(v)}" aria-pressed="false">${esc(t)}</button>`).join("")}</div>`;
  const choose = (id, pref, options, def = "", extra = "") => `<select id="${id}" data-pref="${pref}" data-def="${esc(def)}"${extra}>${options.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join("")}</select>`;
  const row = (label, control, hint = "", forId = "", words = "") => `<div class="st-row"${words ? ` data-words="${esc(words)}"` : ""}><div class="st-what">${forId ? `<label class="flabel" for="${forId}">${label}</label>` : `<span class="flabel">${label}</span>`}${hint ? `<p class="hintline">${hint}</p>` : ""}</div><div class="st-ctl">${control}</div></div>`;
  /* A row that leads to the page where something is set, so nothing is asked in two places */
  const linkRow = (title, text, attrs, words = "") => `<button type="button" class="st-row st-link" ${attrs}${words ? ` data-words="${esc(words)}"` : ""}><span class="st-what"><span class="flabel">${title}</span><span class="hintline">${text}</span></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>`;
  /* A switch. pref = where it is saved, on = it is on until someone turns it off. */
  const toggle = (id, title, text, pref = "", on = false, words = "") => `<label class="wt-toggle st-toggle" for="${id}"${words ? ` data-words="${esc(words)}"` : ""}><span><b>${title}</b>${text ? `<span class="hintline">${text}</span>` : ""}</span><input type="checkbox" role="switch" id="${id}"${pref ? ` data-pref="${pref}"` : ""}${on ? " data-on" : ""}></label>`;
  const go = (tab, words, cls = "ghost") => `<button type="button" class="${cls}" data-go="${tab}">${words}</button>`;

  /* ---------- the page: a list on the left, one open panel on the right ---------- */
  const shell = document.createElement("div");
  shell.className = "st-shell";
  shell.innerHTML = `<div class="st-side"><input type="search" id="st-find" autocomplete="off" spellcheck="false" placeholder="Search settings" aria-label="Search settings" aria-controls="st-found">
    <div class="st-found" id="st-found" hidden></div><p class="sr-only" id="st-found-n" role="status"></p>
    <div class="st-nav" role="tablist" aria-orientation="vertical" aria-label="Settings">${MENU.map(t =>
    `${t.group ? `<span class="st-group" role="presentation"${t.group === "workspace" ? " data-ws-name" : ""}>${t.group === "workspace" ? esc(wsName()) : t.group}</span>` : ""}<button type="button" role="tab" class="st-tab" data-gesture="${t.id === "ai" ? "assistant" : t.id}" id="st-tab-${t.id}" data-tab="${t.id}" aria-controls="st-panel-${t.id}" aria-selected="false" tabindex="-1">${icon(t.icon)}<span class="st-tx">${pairOf(t.id)?.[0] || t.label}</span><svg class="st-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>`).join("")}</div></div>
    <div class="st-main"><button type="button" class="ghost st-back">${icon('<path d="m15 6-6 6 6 6"/>')}All settings</button><div class="v-tabs st-subs" role="tablist" hidden></div></div>`;
  const main = $(".st-main", shell), panels = {};
  for (const t of TABS) {
    let p = $(`[data-set="${t.id}"]`, sec);
    if (!p) { p = document.createElement("div"); p.dataset.set = t.id; }
    if (!$("h2", p)) p.insertAdjacentHTML("afterbegin", `<h2 class="sectitle">${t.label}</h2>`);
    $("h2", p).textContent = t.label;
    p.id = "st-panel-" + t.id; p.classList.add("st-panel");
    p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", (pairOf(t.id) ? "st-sub-" : "st-tab-") + t.id);
    p.hidden = true; panels[t.id] = p; main.append(p);
  }
  sec.append(shell);
  // Other parts of the app add their own block to the end of Settings (the sample data card does).
  const adopt = () => [...sec.children].forEach(el => { if (el !== shell && !el.matches(".pagetitle,.sub,script,template")) { const end = $(".st-danger", panels.data); if (end) end.before(el); else panels.data.append(el); } });
  new MutationObserver(adopt).observe(sec, { childList: true });

  /* Each group of rows lies in one white card. Headings, texts, lists and forms stay outside. Runs again when a part of a page is drawn later. */
  const OUTSIDE = "h2,h3,.sub,.hintline,.v-rows,.st-new,.st-form,.st-reset,.plans-app,.bd-sample,.sync-banner,.sync-panel,input,#slot-save";
  const OWN = "#be-form,#be-account,#starter-data-card,.st-two";
  function boxUp(parent) {
    let card = null;
    for (const el of [...parent.children]) {
      if (el.matches(OWN)) { el.classList.add("st-card"); card = null; }
      else if (el.matches(".st-card")) card = el;
      else if (el.matches(OUTSIDE) || (!el.childElementCount && !el.textContent.trim() && !el.id.startsWith("st-"))) card = null;
      else if (el.matches(".bd") || $("h3", el)) { boxUp(el); card = null; }
      else {
        if (!card) { card = document.createElement("div"); card.className = "st-card"; el.before(card); }
        card.append(el);
      }
    }
  }
  function boxAll() {
    const was = document.activeElement, inside = main.contains(was);
    for (const id in panels) boxUp(panels[id]);
    if (inside && document.activeElement !== was) was.focus({ preventScroll: true });
  }

  let current = "";
  const PAINT = {};
  function paint(id) {
    if (!has(id)) return; // no page is open yet
    PAINT[id]?.();
    $$("[data-pref]", panels[id]).forEach(el => {
      const v = at(el.dataset.pref);
      if (el.type === "checkbox") el.checked = v === undefined ? el.hasAttribute("data-on") : !!v;
      else if (el !== document.activeElement || el.tagName === "SELECT") el.value = v === undefined ? el.dataset.def || "" : v;
    });
    $$("[data-seg]", panels[id]).forEach(box => { const v = at(box.dataset.seg); $$("[data-v]", box).forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === String(v === undefined ? box.dataset.def : v)))); });
    const back = $("[data-reset]", panels[id]); if (back) back.hidden = !RESET[id].some(k => isObj(appPrefs()[k]) ? Object.values(appPrefs()[k]).some(v => v !== undefined && v !== "") : appPrefs()[k] !== undefined) && !(id === "appearance" && document.documentElement.dataset.theme === "dark");
  }
  /* A place for other parts of the app: window.OmniSettingsParts = { notifications: el => { ... } } draws into its own block at the end of that page,
     each time the page opens. Rows with .st-row and data-pref there are saved and found by the search like the others. A new page needs one line in TABS. */
  function part(id) {
    const draw = window.OmniSettingsParts?.[id]; if (typeof draw !== "function") return;
    let box = $("#st-part-" + id);
    if (!box) { box = document.createElement("div"); box.id = "st-part-" + id; box.className = "st-part"; const end = $(".st-reset,.st-danger", panels[id]); if (end) end.before(box); else panels[id].append(box); }
    try { draw(box); } catch (err) { console.error(err); }
  }
  /* What "Reset" puts back on each page. Texts people wrote as a list, such as endings and answers, stay. */
  const RESET = { appearance: ["look", "home"], time: ["time"], notifications: ["mute", "quiet", "alerts", "reminders"], workspace: ["money"], posts: ["post"], queue: ["queue"],
    inbox: ["inbox"], ai: ["ai"], contacts: ["crm"], outreach: ["outreach"], sites: ["sites"], backup: ["backup"] };
  function resetTab(id) {
    const keys = RESET[id], old = Object.fromEntries(keys.map(k => [k, appPrefs()[k]])), theme = document.documentElement.dataset.theme, empty = blankPost();
    const done = back => { if (empty) startPost(); if (id === "appearance" && back !== document.documentElement.dataset.theme) setTheme(back); keys.forEach(after); paint(id); };
    if (!setPrefs(Object.fromEntries(keys.map(k => [k, undefined])))) return;
    done(id === "appearance" ? "light" : theme);
    toast(TABS.find(t => t.id === id).label + " is back to the defaults", () => { if (setPrefs(old)) { done(theme); if (id === "appearance") setPrefs(old); paint(id); } });
  }
  /* The tabs above a page that shares its menu line with others */
  const subs = $(".st-subs", main);
  function paintSubs(id) {
    const pair = pairOf(id); subs.hidden = !pair; main.classList.toggle("has-subs", !!pair);
    if (!pair) return;
    if (subs.dataset.of !== pair[1]) {
      subs.dataset.of = pair[1]; subs.setAttribute("aria-label", pair[0]);
      subs.innerHTML = TABS.filter(t => pair.includes(t.id, 1) && (LISTED.includes(t) || t.id === id)).map(t => `<button type="button" role="tab" class="st-sub" id="st-sub-${t.id}" data-tab="${t.id}" aria-controls="st-panel-${t.id}">${t.label}</button>`).join("");
    }
    $$(".st-sub", subs).forEach(b => { const on = b.dataset.tab === id; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
  }
  subs.addEventListener("keydown", e => {
    const all = $$(".st-sub", subs), i = all.indexOf(e.target), n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: all.length - 1 }[e.key];
    if (i < 0 || n === undefined) return;
    e.preventDefault(); const next = all[(n + all.length) % all.length]; show(next.dataset.tab); next.focus({ preventScroll: true });
  });
  function show(id, { focus = false, list = false } = {}) {
    if (!has(id)) id = "profile";
    const changed = current !== id;
    current = id;
    sec.classList.toggle("st-open", !list);
    for (const t of MENU) {
      const on = t.id === lineOf(id), b = $("#st-tab-" + t.id);
      b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1;
      if (on) b.setAttribute("aria-controls", "st-panel-" + id);
    }
    for (const t of TABS) panels[t.id].hidden = t.id !== id;
    paintSubs(id);
    const nav = $(".st-nav", shell), at = $("#st-tab-" + lineOf(id)); // on a low screen the list may still be longer: keep the open page in view
    if (at.offsetTop < nav.scrollTop || at.offsetTop + at.offsetHeight > nav.scrollTop + nav.clientHeight) nav.scrollTop = at.offsetTop - nav.clientHeight / 2;
    part(id); paint(id);
    if (appPrefs().tab !== id) setPrefs({ tab: id });
    history.replaceState(history.state, "", list ? "#settings" : "#settings/" + id);
    if (list) return;
    // A long page may be scrolled down when the next one opens: start at its top without a visible scroll.
    if (changed || isPhone()) { const top = isPhone() ? 0 : shell.getBoundingClientRect().top + scrollY - 90; if (scrollY > Math.max(0, top)) scrollTo({ top: Math.max(0, top), behavior: "instant" }); }
    if (focus) { const h = $("h2", panels[id]); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  }
  /* Runs each time Settings opens. The address picks the page; without one, a computer reopens the last page and a phone shows the list. */
  function enter() {
    const want = settingsWant; settingsWant = "";
    const last = has(appPrefs().tab) ? appPrefs().tab : "profile";
    if (has(want)) show(want); else show(last, { list: isPhone() });
  }
  document.getElementById("nav").addEventListener("click", e => { if (e.target.closest('button[data-s="settings"]')) enter(); });
  shell.addEventListener("change", e => {
    const el = e.target, path = el.dataset.pref; if (!path || !(el.type === "checkbox" || el.tagName === "SELECT")) return;
    const v = el.type === "checkbox" ? (el.checked === el.hasAttribute("data-on") ? undefined : el.checked) : el.value === (el.dataset.def || "") ? undefined : el.hasAttribute("data-num") ? +el.value : el.value;
    if (saved(put(path, v))) after(path);
    paint(current);
  });
  shell.addEventListener("click", e => {
    const tab = e.target.closest(".st-tab,.st-sub"), to = e.target.closest("[data-go]"), pick = e.target.closest("[data-seg] [data-v]"), back = e.target.closest("[data-reset]");
    if (back) return resetTab(back.dataset.reset);
    if (pick) {
      const box = pick.closest("[data-seg]"), v = pick.dataset.v;
      if (saved(put(box.dataset.seg, v === box.dataset.def && !box.hasAttribute("data-keep") ? undefined : box.hasAttribute("data-num") ? +v : v))) after(box.dataset.seg);
      return paint(current);
    }
    if (tab) return show(tab.dataset.tab, { focus: isPhone() && tab.matches(".st-tab") });
    if (to) return openSection(has(to.dataset.go) ? "settings/" + to.dataset.go : to.dataset.go);
    if (e.target.closest(".st-back")) { show(current, { list: true }); const line = $("#st-tab-" + lineOf(current)); line.focus({ preventScroll: true }); line.scrollIntoView({ block: "nearest" }); }
  });
  $(".st-nav", shell).addEventListener("keydown", e => {
    const i = MENU.findIndex(t => t.id === e.target.closest(".st-tab")?.dataset.tab);
    if (i < 0) return;
    const n = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: MENU.length - 1 }[e.key];
    if (n === undefined) return;
    e.preventDefault();
    const next = MENU[(n + MENU.length) % MENU.length];
    if (!isPhone()) show(next.id);
    $("#st-tab-" + next.id).focus({ preventScroll: isPhone() ? false : true });
  });
  // Notices on other pages say "Open Settings" when a login is needed: take the person to the login itself.
  document.addEventListener("click", e => {
    const a = e.target.closest?.('a[href="#settings"]');
    if (a) { e.preventDefault(); openSettings(true); }
  });
  document.getElementById("conn-login")?.setAttribute("data-args", '["settings/login"]');

  $('[data-act="importData"]', panels.backup)?.setAttribute("aria-label", "Import a backup file, JSON or ZIP");

  /* ---------- profile ---------- */
  panels.profile.insertAdjacentHTML("beforeend", `<p class="sub">Shown in your profile menu, the same in every workspace.</p>
    <div class="st-me"><div class="st-photo" id="st-photo" aria-hidden="true"></div><div class="st-ctl"><label class="ghost filelabel2">Choose photo<input type="file" id="st-photo-file" class="sr-file0" accept="image/png,image/jpeg,image/webp" aria-label="Choose a profile photo"></label><button type="button" class="ghost" id="st-photo-del">Remove photo</button></div></div>
    ${row("Name", '<input id="wt-set-name" maxlength="60" autocomplete="name" placeholder="Your name">', "", "wt-set-name")}
    ${row("Role", '<input id="wt-set-role" maxlength="80" autocomplete="organization-title" placeholder="What you do">', "", "wt-set-role")}
    ${linkRow("Time zone", '<span id="st-my-tz"></span>', 'data-go="time"', "clock city region")}
    <div class="team-on">${row("Email", '<span id="st-mail"></span><button type="button" class="ghost small" id="st-mail-check" data-act="verifyEmailFlow" data-ev="click" data-args=\'["$this"]\' hidden>Verify</button>', '<span id="st-mail-state">The address of your server login</span>')}
      ${row("Password", '<button type="button" class="ghost small" data-act="changePassword" data-ev="click" data-args=\'["$this"]\'>Change password</button>', "Logs out your other devices")}</div>
    <div class="team-off">${linkRow("Email and password", "Sign in to your server to set these", 'data-go="login"', "account sign in")}</div>`);
  /* Is the email of the server login checked? Asked once for each login. */
  let mailOf = "";
  async function paintMail() {
    if (!backend.token || mailOf === backend.token) return;
    const mine = mailOf = backend.token;
    try {
      const d = await beFetch("/api/auth/me"), u = d.user || d; if (mine !== backend.token) return;
      $("#st-mail-state").textContent = u.email_verified ? "Verified" : "Not verified yet"; $("#st-mail-check").hidden = !!u.email_verified;
    } catch { if (mailOf === mine) mailOf = ""; }
  }
  const photo = () => { const s = appPrefs().photo?.src; return typeof s === "string" && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s) ? s : ""; };
  function paintPhoto() {
    const src = photo(), root = document.documentElement, name = store.get("sm-profile-name", "") || "";
    root.classList.toggle("has-photo", !!src);
    if (src) root.style.setProperty("--me-photo", `url("${src}")`); else root.style.removeProperty("--me-photo");
    $("#st-photo").textContent = name ? initials(name) : "Me";
    $("#st-photo-del").hidden = !src;
  }
  PAINT.profile = () => { $("#wt-set-name").value = store.get("sm-profile-name", "") || ""; $("#wt-set-role").value = appPrefs().role || ""; $("#st-mail").textContent = backend.email || ""; $("#st-my-tz").textContent = tzLabel(tzOf(at("time.zone")) || homeTz()).replaceAll("_", " "); paintPhoto(); paintMail(); };
  autosave($("#wt-set-name"), v => { const ok = store.set("sm-profile-name", v.trim().slice(0, 60)); document.dispatchEvent(new Event("sm-profile-change")); return ok; });
  autosave($("#wt-set-role"), v => setPrefs({ role: v.trim().slice(0, 80) }));
  document.addEventListener("sm-profile-change", paintPhoto);
  $("#st-photo-file").addEventListener("change", async e => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    if (!/^image\/(png|jpeg|webp)$/.test(f.type)) return toast("Choose a JPG, PNG or WebP photo");
    try {
      const img = await createImageBitmap(f), side = Math.min(img.width, img.height), c = document.createElement("canvas");
      c.width = c.height = 128;
      c.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 128, 128); img.close();
      if (save({ photo: { src: c.toDataURL("image/jpeg", .86) } }, "Photo saved")) paintPhoto();
    } catch { toast("This photo could not be read. Try another one"); }
  });
  $("#st-photo-del").addEventListener("click", () => {
    const old = appPrefs().photo;
    if (!setPrefs({ photo: undefined })) return;
    paintPhoto(); toast("Photo removed", () => { setPrefs({ photo: old }); paintPhoto(); });
  });

  /* ---------- appearance ---------- */
  const PAGES = $$("#nav button[data-s]").filter(b => !b.hidden && b.dataset.s !== "connect").map(b => [b.dataset.s, b.dataset.tip || b.title || b.textContent.trim()]);
  panels.appearance.insertAdjacentHTML("beforeend",
    row("Text size", seg("Text size", "look.text", [["", "Normal"], ["large", "Large"], ["xl", "Extra large"]]), "", "", "bigger font letters zoom")
    + row("Density", seg("Density", "look.density", [["", "Comfortable"], ["compact", "Compact"]]), "Compact shows more rows", "", "spacing rows tight dense")
    + row("Animations", seg("Animations", "look.motion", [["full", "Full"], ["less", "Less"], ["off", "Off"]], "full", " data-keep"), "Less stops sliding and drawing. Off also stops small fades.", "", "motion movement reduce calm")
    + `<h3>When it opens</h3>`
    + row("First page", choose("st-home", "home", [...PAGES.filter(x => x[0] === "dashboard").map(x => ["", x[1]]), ...PAGES.filter(x => x[0] !== "dashboard")]), "Opens when you start OmniSocial", "st-home", "start home default landing")
    + `<div class="st-row" id="st-steps" hidden><div class="st-what"><span class="flabel">First steps on Today</span></div><div class="st-ctl"><button type="button" class="ghost" id="st-steps-on">Show</button></div></div>`
    + row("Calendar", seg("Calendar opens as", "look.cal", [["", "Month"], ["week", "Week"], ["day", "Day"], ["list", "List"]]), "", "", "view")
    + row("Analytics", seg("Analytics period", "look.range", [["7", "7 days"], ["30", "30 days"], ["0", "All"]], "30", " data-num"), "", "", "period range"));
  const moving = () => { const l = appPrefs().look || {}; return ["full", "less", "off"].includes(l.motion) ? l.motion : l.calm ? "less" : "full"; }; // calm is how "Less movement" was saved before
  function applyLook() {
    const look = appPrefs().look || {}, root = document.documentElement;
    if (["large", "xl"].includes(look.text)) root.dataset.text = look.text; else delete root.dataset.text;
    if (look.density === "compact") root.dataset.density = "compact"; else delete root.dataset.density;
    if (moving() !== "full") root.dataset.motion = moving(); else delete root.dataset.motion;
    if (look.theme === "system") {
      const want = nativeMatch("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      if (root.dataset.theme !== want) { root.dataset.theme = want; try { saveOmniTheme(want); } catch { /* storage is full or blocked */ } paintTheme(); }
    }
    syncThemeSeg();
  }
  const nativeMatch = window.matchMedia.bind(window);
  // The app asks the browser whether to move things. "Less" and "Off" answer for the device.
  window.matchMedia = q => {
    const m = nativeMatch(q);
    if (moving() === "full" || !/prefers-reduced-motion/.test(q)) return m;
    const none = () => {};
    return { matches: /:\s*reduce\s*\)/.test(q), media: q, onchange: null, addEventListener: none, removeEventListener: none, addListener: none, removeListener: none };
  };
  nativeMatch("(prefers-color-scheme: dark)").addEventListener("change", applyLook);
  PAINT.appearance = () => { $('[data-seg="look.motion"]', panels.appearance).dataset.def = moving(); syncThemeSeg(); $("#st-steps").hidden = !stepsHidden(); };
  const stepsHidden = () => { try { return localStorage.getItem("sm-onboard-done") === "1"; } catch { return false; } };
  $("#st-steps-on").addEventListener("click", () => { reopenOnboard(); $("#st-steps").hidden = true; saved(true, "The steps are on Today"); });
  AFTER.look = () => {
    applyLook(); const look = appPrefs().look || {};
    const cal = ["week", "day", "list"].includes(look.cal) ? look.cal : "month"; if (cal !== calView) setCalView(cal);
    if ((look.range ?? 30) !== analyticsRange) setAnalyticsRange(look.range ?? 30);
  };

  /* ---------- time and formats ---------- */
  const zones = $$("#p-tz option").map(o => [o.value, o.textContent]);
  const zoneRow = $("#set-tz").closest(".st-row"); // the zone of a new post belongs to Posting, see below
  panels.time.insertAdjacentHTML("beforeend",
    row("Your time zone", choose("st-zone", "time.zone", zones, homeTz()), '<span id="st-zone-say"></span>', "st-zone", "timezone country city")
    + row("Clock", seg("Clock", "time.clock", [["24", "24-hour"], ["12", "12-hour"]], "24"), '<span id="st-clock-eg"></span>', "", "am pm hours")
    + row("Week starts on", seg("Week starts on", "time.week", [["1", "Monday"], ["0", "Sunday"], ["6", "Saturday"]], "1", " data-num"), "", "", "first day calendar")
    + row("Dates", seg("Dates", "time.order", [["", "23 Dec 2026"], ["mdy", "Dec 23, 2026"]]), "", "", "format order month day")
    + row("Numbers", choose("st-numbers", "time.numbers", [["", "1,234,567"], ["in", "12,34,567"], ["eu", "1.234.567"]]), "", "st-numbers", "format thousands lakh separator"));
  PAINT.time = () => {
    paintSettingsExtras();
    $('[data-seg="time.week"]', panels.time).dataset.def = weekStartDay();
    const post = homeTz(), mine = appPrefs().time?.zone || post, differs = post !== mine, say = $("#st-zone-say");
    lastZone = mine; say.textContent = differs ? "New posts still use " + tzLabel(post) + ". " : "For new posts, late posts and reports";
    if (differs) say.insertAdjacentHTML("beforeend", '<button type="button" class="plain" data-go="posts">Change</button>');
    $("#st-clock-eg").textContent = "Posts show " + clockText("14:30") + ". Time boxes follow your browser.";
  };
  /* The zone of new posts moves along, unless another one was chosen for them */
  let lastZone = appPrefs().time?.zone || homeTz();
  AFTER.time = () => {
    const zone = appPrefs().time?.zone, field = $("#set-tz");
    if (zone && zone !== lastZone && homeTz() === lastZone && field) { paintSettingsExtras(); setTzField(field, zone); field.dispatchEvent(new Event("change")); }
    PAINT.time();
    window.__renderSlotHint?.(); renderPosts(); renderCal(); renderPreview(); renderStats(); renderOutreach(); renderDash(); renderNotif(); window.OmniContacts?.render(); };
  // Dates, times and numbers on every page are written by the browser, so the chosen form is set in one place.
  const english = l => l === undefined || ["en", "en-GB", "en-US"].includes(l);
  for (const name of ["toLocaleTimeString", "toLocaleString", "toLocaleDateString"]) {
    const native = Date.prototype[name], dateOnly = name === "toLocaleDateString";
    Date.prototype[name] = function (locale, o) {
      const time = appPrefs().time || {}, asks = !dateOnly && (name === "toLocaleTimeString" || !o || o.timeStyle || o.hour);
      if (english(locale) && (dateOnly || time.order === "mdy")) locale = time.order === "mdy" ? "en-US" : "en-GB";
      return native.call(this, locale, asks && !o?.hourCycle && o?.hour12 === undefined ? { ...o, hourCycle: time.clock === "12" ? "h12" : "h23" } : o);
    };
  }
  const plainNumber = Number.prototype.toLocaleString;
  Number.prototype.toLocaleString = function (locale, o) {
    const own = { in: "en-IN", eu: "de" }[appPrefs().time?.numbers];
    return plainNumber.call(this, own && english(locale) ? own : locale, o);
  };

  /* ---------- notifications ---------- */
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const KINDS = [["messages", "New messages", "Direct messages and WhatsApp"], ["comments", "New comments", "Comments you haven’t answered"],
    ["followups", "Follow-ups due", "Brand outreach and WhatsApp"], ["posts", "Posts ready or late", "From your queue"], ["tokens", "Accounts to connect again", "When a connection runs out"], ["backup", "Backup reminders", "When it is time to export a backup"]];
  const WAYS = [["bell", "Bell"], ["alert", "Alert"], ["sound", "Sound"]];
  $("h2", panels.notifications).insertAdjacentHTML("afterend", `<p class="sub">Alerts and sounds come once for each item, and only while OmniSocial is open in a tab.</p>`);
  $("#notify-row").insertAdjacentHTML("afterend", `${toggle("st-alerts", "Show alerts", "")}
    <div class="st-row" id="st-test-row"><div class="st-what"><span class="flabel">Check that it works</span></div><div class="st-ctl"><button type="button" class="ghost" id="st-test">Send a test alert</button></div></div>
    <h3 data-words="alert sound bell">What to tell you</h3><table class="st-matrix" id="wt-set-notifprefs"><thead><tr><th scope="col"><span class="sr-only">About</span></th>${WAYS.map(w => `<th scope="col">${w[1]}</th>`).join("")}</tr></thead><tbody>${KINDS.map(([k, t, d]) =>
      `<tr><th scope="row"><b>${t}</b><span class="hintline">${d}</span></th>${WAYS.map(([w, n]) => `<td><label><input type="checkbox" data-${w}="${k}" aria-label="${esc(t + ", " + n.toLowerCase())}"></label></td>`).join("")}</tr>`).join("")}</tbody></table>
    ${row("Remind me again", choose("st-again", "alerts.again", [["0", "No, once is enough"], ["3", "After 3 hours"], ["24", "The next day"]], "0", " data-num"), "For work that still waits: late posts, follow-ups, accounts and backups", "st-again", "repeat snooze late")}
    <h3>Quiet times</h3>${toggle("st-quiet", "Quiet hours", "No alerts or sounds between these times. The bell keeps counting.", "", false, "night sleep do not disturb mute")}
    <div class="st-row" id="st-quiet-times"><div class="st-what"><span class="flabel">From and to</span></div><div class="st-ctl"><input type="time" id="st-quiet-from" aria-label="Quiet hours start"><span>to</span><input type="time" id="st-quiet-to" aria-label="Quiet hours end"></div></div>
    <div class="st-row" id="st-quiet-days" data-words="weekend friday sunday off"><div class="st-what"><span class="flabel">Quiet days</span><p class="hintline">No alerts or sounds the whole day</p></div><div class="st-ctl st-week" role="group" aria-label="Quiet days"></div></div>`);
  PAINT.notifications = () => {
    const p = appPrefs(), perm = "Notification" in window ? Notification.permission : "none", how = p.alerts || {};
    $$("[data-bell]", panels.notifications).forEach(i => { i.checked = !p.mute?.[i.dataset.bell]; });
    // A kind that is not in the bell gives no alert and no sound either.
    $$("[data-alert]", panels.notifications).forEach(i => { const no = perm !== "granted" || !!p.mute?.[i.dataset.alert]; i.checked = !no && !how.off?.[i.dataset.alert]; i.disabled = no; });
    $$("[data-sound]", panels.notifications).forEach(i => { i.checked = !p.mute?.[i.dataset.sound] && !!how.sound?.[i.dataset.sound]; i.disabled = !!p.mute?.[i.dataset.sound]; });
    $("#notify-state").textContent = { granted: "Allowed", denied: "Blocked. Allow notifications for this site in your browser, then reload.", none: "This browser cannot show alerts.", default: "" }[perm];
    $("#notify-on").hidden = perm !== "default";
    $("#st-alerts").closest("label").hidden = $("#st-test-row").hidden = perm !== "granted";
    $("#st-alerts").checked = p.reminders !== false;
    $("#st-quiet").checked = !!p.quiet?.on;
    $("#st-quiet-times").hidden = !p.quiet?.on;
    $("#st-quiet-from").value = p.quiet?.from || "22:00"; $("#st-quiet-to").value = p.quiet?.to || "08:00";
    const days = Array.isArray(p.quiet?.days) ? p.quiet.days : [];
    $(".st-week", panels.notifications).innerHTML = weekOrder([1, 2, 3, 4, 5, 6, 0]).map(d => `<button type="button" class="st-daybtn" data-qday="${d}" aria-pressed="${days.includes(d)}" aria-label="${DAYS[d]}">${DAYS[d].slice(0, 2)}</button>`).join("");
  };
  const saveQuiet = () => {
    const from = $("#st-quiet-from").value, to = $("#st-quiet-to").value;
    if (!from || !to) { PAINT.notifications(); return toast("Choose both a start and an end time"); }
    save({ quiet: { ...appPrefs().quiet, on: $("#st-quiet").checked, from, to } }); paint("notifications");
  };
  panels.notifications.addEventListener("change", e => {
    const { bell, alert, sound } = e.target.dataset, on = e.target.checked;
    if (bell) { const mute = { ...appPrefs().mute }; if (on) delete mute[bell]; else mute[bell] = true; save({ mute }); paint("notifications"); return paintNotifBadge(); }
    if (alert) { saved(put("alerts.off." + alert, on ? undefined : true)); return paint("notifications"); }
    if (sound) { if (saved(put("alerts.sound." + sound, on || undefined)) && on) playPing(); return paint("notifications"); }
    if (e.target.id === "st-alerts") return void save({ reminders: on ? undefined : false });
    if (/^st-quiet/.test(e.target.id)) saveQuiet();
  });
  panels.notifications.addEventListener("click", e => {
    const b = e.target.closest("[data-qday]"); if (!b) return;
    const d = +b.dataset.qday, days = Array.isArray(appPrefs().quiet?.days) ? appPrefs().quiet.days : [];
    save({ quiet: { ...appPrefs().quiet, days: days.includes(d) ? days.filter(x => x !== d) : [...days, d].sort() } });
    paint("notifications"); $(`[data-qday="${d}"]`, panels.notifications).focus();
  });
  AFTER.mute = paintNotifBadge;
  $("#st-test").addEventListener("click", () => { showReminder("This is how an alert looks", REMIND_LINE, "test", "", "test"); toast("Test alert sent. If you see nothing, check notifications in your device settings"); });

  /* ---------- new posts ---------- */
  panels.posts.insertAdjacentHTML("beforeend", `<p class="sub">Every new post starts with these. You can still change them on each post.</p>
    ${row("Platform", '<select id="st-platform"></select>', "", "st-platform")}
    ${row("Post type", '<select id="st-type"></select>', "", "st-type", "reel story carousel")}
    <div id="st-accounts"></div>
    ${row("Time", '<input type="time" id="st-time">', "Filled in when you pick a day and leave the time empty", "st-time", "hour default best")}
    <div id="st-zone-here"></div>
    ${row("Status", '<select id="st-status"><option value="">Draft</option><option value="review">In review</option><option value="ready">Ready</option></select>', "", "st-status")}
    <div id="st-person-row">${row("Assigned to", '<select id="st-person"></select>', "", "st-person", "team member person")}</div>
    ${row("First comment", '<textarea id="st-comment" rows="2" maxlength="1000" spellcheck="false" placeholder="#yourbrand #yourcity"></textarea>', "Hashtags fit well here", "st-comment", "hashtags signature")}
    ${toggle("st-review", "Check before Ready", "A draft goes to In review first. Someone looks at it and then sets it to Ready.", "post.review", false, "approval approve client")}
    <h3>Ready-made endings</h3><p class="hintline">Buttons under the caption in Write a post. One tap adds the text to the end.</p>
    <div class="list v-rows" id="st-signs"></div><button type="button" class="ghost st-new" id="st-sign-new">Add an ending</button>
    <form class="st-form" id="st-sign-form" hidden><input type="hidden" id="st-sign-id"><div class="field"><label class="flabel" for="st-sign-name">Name of the ending</label><input id="st-sign-name" maxlength="40" required placeholder="Booking line"></div>
      <div class="field"><label class="flabel" for="st-sign-body">Text</label><textarea id="st-sign-body" rows="2" maxlength="1000" required placeholder="Want this for your brand? Send us a message."></textarea></div>
      <div class="row"><button type="submit" class="btn" id="st-sign-save">Add ending</button><button type="button" class="ghost" id="st-sign-cancel">Cancel</button></div></form>
    <h3>Your link</h3>
    ${row("Web address", '<input id="st-link" type="url" inputmode="url" autocapitalize="off" spellcheck="false" maxlength="500" placeholder="https://your-site.com"><p class="field-error" id="st-link-err" role="alert"></p>', "Becomes the ending “My link”", "st-link", "website url")}
    <div id="st-utm-rows">${toggle("st-utm", "Say where visitors come from", "Adds UTM tags with the platform name, so your website statistics can tell them apart.", "post.utm", false, "utm tracking link campaign")}
    ${row("Campaign name in the link", '<input id="st-utm-name" maxlength="60" spellcheck="false" placeholder="summer-offer">', "", "st-utm-name", "utm")}</div>`);
  $("#st-zone-here").append(zoneRow);
  $("#set-tz").previousElementSibling.textContent = "Time zone";
  const signs = () => { const v = store.get("sm-signatures", []); return Array.isArray(v) ? v.filter(x => x && typeof x === "object" && x.body) : []; };
  const postPrefs = () => { const v = appPrefs().post; return v && typeof v === "object" ? v : {}; };
  const blankPost = () => !editId && !draftHasContent(collectComposerDraft());
  const startPost = () => { $("#p-type").value = "post"; $("#p-comment").value = ""; $("#p-status").value = "draft"; if ($("#p-assignee")) $("#p-assignee").value = ""; delete $("#p-account").dataset.platform; renderAccountSelect(); renderPlatformChips(); fillNewPost(); };
  /* "" for an empty box, null for something that is not a web address */
  const webAddress = v => { const raw = v.trim(), url = raw && safeUrl(/^https?:/i.test(raw) ? raw : "https://" + raw); return !raw ? "" : url && /\.[a-z]{2,}/i.test(url) ? url : null; };
  const setPost = patch => {
    const blank = blankPost(); // asked before the change, while the old starting values still count as empty
    const ok = setPrefs({ post: { ...postPrefs(), ...patch } });
    if (ok && blank) startPost();
    return ok;
  };
  function fillNewPost() {
    const d = postPrefs(), plat = $("#p-platform"), type = $("#p-type"), offers = (s, v) => v && [...s.options].some(o => o.value === v);
    if (offers(plat, d.platform) && plat.value !== d.platform) { plat.value = d.platform; previewPlatform = null; renderAccountSelect(); renderPlatformChips(); window.__renderCross?.(); }
    if (!$("#p-account").value) { renderAccountSelect(); renderPlatformChips(); } // drawn before the accounts were there
    if (offers(type, d.type)) type.value = d.type;
    if (d.comment) $("#p-comment").value = d.comment;
    if (offers($("#p-status"), d.status)) $("#p-status").value = d.status;
    if ($("#p-assignee") && offers($("#p-assignee"), d.assignee)) $("#p-assignee").value = d.assignee;
    window.__paintCommentCount?.(); updateCount(); renderPreview();
  }
  function paintSigns() {
    $("#st-signs").innerHTML = signs().map(s => `<div class="item"><div class="main"><div class="title">${esc(s.name || "Ending")}</div><div class="desc">${esc(s.body)}</div></div>
      <div class="acts"><button type="button" class="ghost small" data-sign-edit="${esc(s.id)}" aria-label="Edit ${esc(s.name || "ending")}">Edit</button><button type="button" class="ghost small danger" data-sign-del="${esc(s.id)}" aria-label="Delete ${esc(s.name || "ending")}">Delete</button></div></div>`).join("")
      ;
    paintEndings();
  }
  /* The link with the platform of this post in it, when Settings asks for that */
  function taggedLink(link) {
    const d = postPrefs(), slug = v => String(v || "").toLowerCase().replace(/\(.*?\)/g, "").trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    if (!d.utm) return link;
    try {
      const u = new URL(link); u.searchParams.set("utm_source", slug($("#p-platform").value) || "social"); u.searchParams.set("utm_medium", "social");
      if (slug(d.utmCampaign)) u.searchParams.set("utm_campaign", slug(d.utmCampaign));
      return u.toString();
    } catch { return link; }
  }
  /* The usual time, as soon as a day is picked and no time is there yet */
  $("#p-date").addEventListener("change", e => {
    const t = $("#p-time"), usual = postPrefs().time;
    if (e.target.value && !t.value && validTime(usual)) { t.value = usual; t.dispatchEvent(new Event("change", { bubbles: true })); }
  });
  /* The buttons under the caption */
  function paintEndings() {
    let box = $("#st-endings");
    const list = signs().map(s => [s.name || "Ending", s.body]);
    if (postPrefs().link) list.push(["My link", postPrefs().link, " data-my-link"]);
    if (!box) { box = document.createElement("div"); box.id = "st-endings"; box.className = "chips"; box.setAttribute("role", "group"); box.setAttribute("aria-label", "Add to the end of the caption"); $("#p-bar-wrap").after(box); }
    box.hidden = !list.length;
    box.innerHTML = list.map(([n, t, mark = ""]) => `<button type="button" class="chipbtn" data-t="${esc(t)}"${mark}>+ ${esc(n)}</button>`).join("");
  }
  document.addEventListener("click", e => {
    const b = e.target.closest?.("#st-endings [data-t]"); if (!b) return;
    const box = $("#p-text"), text = b.hasAttribute("data-my-link") ? taggedLink(b.dataset.t) : b.dataset.t;
    if (box.value.includes(text)) return toast("That is already in the caption");
    box.value = box.value.replace(/\s+$/, "") + (box.value.trim() ? "\n\n" : "") + text;
    box.dispatchEvent(new Event("input", { bubbles: true })); box.focus();
  });
  PAINT.posts = () => {
    const d = postPrefs();
    $("#st-platform").innerHTML = '<option value="">No default</option>' + [...$("#p-platform").options].map(o => `<option value="${esc(o.value)}">${esc(o.textContent)}</option>`).join("");
    $("#st-type").innerHTML = $("#p-type").innerHTML;
    $("#st-platform").value = d.platform || ""; $("#st-type").value = d.type || "post";
    $("#st-comment").value = d.comment || ""; $("#st-link").value = d.link || ""; $("#st-link-err").textContent = "";
    $("#st-time").value = validTime(d.time) ? d.time : ""; $("#st-status").value = d.status || ""; $("#st-utm-name").value = d.utmCampaign || "";
    $("#st-person").innerHTML = '<option value="">Nobody</option>' + members.map(m => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join("");
    $("#st-person").value = members.some(m => m.id === d.assignee) ? d.assignee : ""; $("#st-person-row").hidden = !members.length;
    $("#st-utm-rows").hidden = !d.link; $("#st-utm-name").closest(".st-row").hidden = !d.utm;
    // Only a platform with more than one account needs an answer.
    $("#st-accounts").innerHTML = [...$("#p-platform").options].map((o, i) => [o.value, accountsForPlatform(o.value), "st-acc-" + i]).filter(x => x[1].length > 1).map(([plat, list, id]) =>
      row(esc(plat) + " account", `<select id="${id}" data-acc="${esc(plat)}"><option value="">The one used last</option>${list.map(h => `<option${d.accounts?.[plat] === h ? " selected" : ""}>${esc(h)}</option>`).join("")}</select>`, "", id, "default account")).join("");
    paintSettingsExtras(); paintSigns();
  };
  AFTER.post = () => { paintEndings(); };
  $("#st-time").addEventListener("change", e => saved(setPost({ time: e.target.value || undefined })));
  $("#st-status").addEventListener("change", e => saved(setPost({ status: e.target.value || undefined })));
  $("#st-person").addEventListener("change", e => saved(setPost({ assignee: e.target.value || undefined })));
  $("#st-accounts").addEventListener("change", e => saved(setPost({ accounts: { ...postPrefs().accounts, [e.target.dataset.acc]: e.target.value || undefined } })));
  autosave($("#st-utm-name"), v => setPrefs({ post: { ...postPrefs(), utmCampaign: v.trim() || undefined } }));
  $("#st-platform").addEventListener("change", e => saved(setPost({ platform: e.target.value })));
  $("#st-type").addEventListener("change", e => saved(setPost({ type: e.target.value === "post" ? "" : e.target.value })));
  autosave($("#st-comment"), v => setPost({ comment: v.trim() }));
  $("#st-link").addEventListener("change", e => {
    const url = webAddress(e.target.value), ok = url !== null;
    $("#st-link-err").textContent = ok ? "" : "Enter a full web address, such as https://your-site.com. It was not saved.";
    if (!ok) return;
    e.target.value = url || ""; saved(setPrefs({ post: { ...postPrefs(), link: url || "" } })); paintEndings(); paint("posts");
  });
  const resetSign = (open = false) => { $("#st-sign-form").reset(); $("#st-sign-id").value = ""; $("#st-sign-save").textContent = "Add ending"; $("#st-sign-form").hidden = !open; $("#st-sign-new").hidden = open; };
  $("#st-sign-new").addEventListener("click", () => { resetSign(true); $("#st-sign-name").focus(); });
  $("#st-sign-cancel").addEventListener("click", () => { resetSign(); $("#st-sign-new").focus(); });
  $("#st-sign-form").addEventListener("submit", e => {
    e.preventDefault();
    const id = $("#st-sign-id").value, name = $("#st-sign-name").value.trim(), body = $("#st-sign-body").value.trim(), list = signs();
    if (!name || !body) return toast("Enter a name and the text");
    if (!id && list.length >= 30) return toast("You have 30 endings. Delete one first");
    const next = id ? list.map(s => s.id === id ? { ...s, name, body } : s) : [...list, { id: "sig-" + uid(), name, channel: "", body, createdAt: new Date().toISOString() }];
    if (saved(store.set("sm-signatures", next), id ? "Ending saved" : "Ending added")) { resetSign(); paintSigns(); }
  });
  $("#st-signs").addEventListener("click", e => {
    const ed = e.target.closest("[data-sign-edit]"), del = e.target.closest("[data-sign-del]"), before = signs();
    if (ed) {
      const s = before.find(x => x.id === ed.dataset.signEdit); if (!s) return;
      resetSign(true); $("#st-sign-id").value = s.id; $("#st-sign-name").value = s.name || ""; $("#st-sign-body").value = s.body;
      $("#st-sign-save").textContent = "Save ending"; $("#st-sign-body").focus();
    }
    if (del && store.set("sm-signatures", before.filter(x => x.id !== del.dataset.signDel))) {
      resetSign(); paintSigns(); toast("Ending deleted", () => { store.set("sm-signatures", before); paintSigns(); });
    }
  });

  /* ---------- queue times ---------- */
  $("h2", panels.queue).insertAdjacentHTML("afterend", `<p class="sub">“Next free time” picks the first open time from this list.</p>
    <div id="st-qwho">${row("Times for", '<select id="st-qfor"></select>', "", "st-qfor", "account own queue times")}${toggle("st-qown", "Own times for this account", "Off means it uses the times of all accounts.")}</div>
    ${toggle("st-byday", "Different times on each weekday", "Leave a day empty if you do not post on it.")}<div id="st-days"></div>`);
  /* The same editor serves all accounts together and one account. qFor: "" or the account whose own times are open. */
  let qFor = "";
  const allQueue = () => { const v = appPrefs().queue; return v && typeof v === "object" ? v : {}; };
  const ownQueue = key => { const v = allQueue().accounts?.[key]; return v && typeof v === "object" && !Array.isArray(v) ? v : null; };
  const queuePrefs = () => (qFor ? ownQueue(qFor) : allQueue()) || {};
  const everyDay = () => cleanSlots29(store.get("sm-queue-slots", null));
  const baseTimes = () => qFor && ownQueue(qFor) ? (Array.isArray(ownQueue(qFor).times) ? ownQueue(qFor).times.filter(validTime) : everyDay()) : everyDay();
  const dayTimes = d => { const own = queuePrefs().days?.[d]; return Array.isArray(own) ? own.filter(validTime) : baseTimes(); };
  /* own: the new times of an account, null = it has none of its own any more */
  function withOwn(key, own) {
    const accounts = { ...allQueue().accounts }; if (own) accounts[key] = own; else delete accounts[key];
    return { queue: { ...allQueue(), accounts: Object.keys(accounts).length ? accounts : undefined } };
  }
  const queuePatch = patch => qFor ? withOwn(qFor, { ...ownQueue(qFor), ...patch }) : { queue: { ...allQueue(), ...patch } };
  function queueAccounts() {
    const out = new Map();
    for (const d of PLATFORM_DEFS) for (const h of accountsForPlatform(d.name)) if (knownAccount(d.name, h)) out.set(connKey(d.name, h), h + ", " + d.name);
    for (const key of Object.keys(allQueue().accounts || {})) if (!out.has(key)) out.set(key, "@" + key.split("|").slice(1).join("|") + ", " + key.split("|")[0]); // no longer in Accounts, its times can still be removed
    return out;
  }
  function paintQueue() {
    const list = queueAccounts(), pick = $("#st-qfor"); if (!list.has(qFor)) qFor = "";
    pick.innerHTML = [["", "All accounts"], ...list].map(([k, name]) => `<option value="${esc(k)}">${esc(name)}${k && ownQueue(k) ? " (own times)" : ""}</option>`).join(""); pick.value = qFor;
    $("#st-qwho").hidden = !list.size;
    const own = !qFor || !!ownQueue(qFor), off = $("#st-qown").closest(".st-toggle");
    off.hidden = !qFor; $("#st-qown").checked = !!qFor && own;
    $("#st-byday").closest(".st-toggle").hidden = !own; $("#st-days").hidden = !own;
    const by = !!queuePrefs().byDay, order = weekOrder([1, 2, 3, 4, 5, 6, 0]);
    $("#st-byday").checked = by;
    const group = (key, title, times) => `<div class="st-day" data-day="${key}"><b>${title}</b><div class="st-times">${times.map((t, i) => `<span class="st-time"><span class="st-clock" aria-hidden="true">${esc(clockText(t))}</span><input type="time" value="${esc(t)}" aria-label="${title}, time ${i + 1}"><button type="button" class="plain" data-time-del aria-label="Remove ${esc(clockText(t))}, ${title}">&times;</button></span>`).join("")
      || '<span class="hintline">No posts on this day</span>'}<button type="button" class="ghost small" data-time-add>Add time</button>${by ? '<button type="button" class="plain" data-time-copy>Copy to every day</button>' : ""}</div></div>`;
    $("#st-days").innerHTML = by ? order.map(d => group(d, DAYS[d], dayTimes(d))).join("") : group("all", "Every day", baseTimes());
    window.__renderSlotHint?.(); paintSlotTimes();
  }
  PAINT.queue = paintQueue; AFTER.queue = paintQueue;
  const readDay = box => [...new Set($$("input", box).map(i => i.value).filter(validTime))].sort();
  function saveDay(key, times, words) {
    const ok = key === "all" ? qFor ? setPrefs(queuePatch({ times })) : store.set("sm-queue-slots", times) : setPrefs(queuePatch({ days: { ...queuePrefs().days, [key]: times } }));
    return saved(ok, words);
  }
  /* Undo goes to the account the change was made for, also when another one is open by now. */
  const undoDay = (key, times) => { const who = qFor; return () => { const open = qFor; qFor = who; saveDay(key, times); qFor = open; paintQueue(); }; };
  $("#st-qfor").addEventListener("change", e => { qFor = e.target.value; paintQueue(); });
  /* Own times start as a copy of the times it used until now, so nothing moves until one is changed. */
  $("#st-qown").addEventListener("change", e => {
    const key = qFor, before = ownQueue(key), general = allQueue();
    if (e.target.checked) save(withOwn(key, { times: everyDay(), byDay: !!general.byDay, ...(general.days ? { days: { ...general.days } } : {}) }));
    else if (setPrefs(withOwn(key, null))) toast("This account uses the times of all accounts again", () => { setPrefs(withOwn(key, before)); paintQueue(); });
    paintQueue();
  });
  $("#st-byday").addEventListener("change", e => {
    const q = queuePrefs(), days = { ...q.days };
    if (e.target.checked) for (let d = 0; d < 7; d++) if (!Array.isArray(days[d])) days[d] = baseTimes();
    save(queuePatch({ byDay: e.target.checked, days })); paintQueue();
  });
  $("#st-days").addEventListener("change", e => {
    const box = e.target.closest(".st-day"); if (!box) return;
    if (!e.target.value) { paintQueue(); return toast("Enter a full time, or use the cross to remove it"); }
    const n = $$("input", box).length, times = readDay(box);
    saveDay(box.dataset.day, times, times.length < n ? "That time is already on the list" : "Saved");
    // Repainting while the person is still typing in the box would throw them out of it.
    e.target.addEventListener("blur", () => setTimeout(() => { if (!$("#st-days").contains(document.activeElement)) paintQueue(); }, 0), { once: true });
  });
  $("#st-days").addEventListener("click", e => {
    const box = e.target.closest(".st-day"); if (!box) return;
    const key = box.dataset.day, times = readDay(box);
    if (e.target.closest("[data-time-add]")) {
      if (times.length >= 24) return toast("A day can have 24 times");
      let next = times.length ? times[times.length - 1] : "08:00";
      for (let i = 0; i < 24 && (times.includes(next) || !i); i++) next = String((+next.slice(0, 2) + 1) % 24).padStart(2, "0") + next.slice(2);
      if (saveDay(key, [...times, next].sort(), "Time added")) { paintQueue(); $$(`[data-day="${key}"] input`, sec).find(i => i.value === next)?.focus(); }
    } else if (e.target.closest("[data-time-del]")) {
      const gone = $("input", e.target.closest(".st-time")).value;
      if (key === "all" && times.length < 2) return toast("Keep at least one time. To skip some days, turn on different times on each weekday");
      if (saveDay(key, times.filter(t => t !== gone))) { paintQueue(); toast(clockText(gone) + " removed", undoDay(key, times)); }
    } else if (e.target.closest("[data-time-copy]")) {
      const before = appPrefs().queue;
      if (setPrefs(queuePatch({ byDay: true, days: Object.fromEntries(DAYS.map((_, d) => [d, times])) }))) { paintQueue(); toast(DAYS[key] + " copied to every day", () => { setPrefs({ queue: before }); paintQueue(); }); }
    }
  });

  /* ---------- AI replies ---------- */
  const AI_URL = "http://localhost:11434/v1", AI_MODEL = "llama3.2:3b";
  panels.ai.insertAdjacentHTML("beforeend", `<p class="sub">Used by Reply with AI. It only writes a suggestion. You read it and send it yourself.</p>
    <h3>Who writes the reply</h3>
    <div>${[["local", "Built-in rules", "Works right away. Uses your saved replies and the answers below."], ["ollama", "AI model on this computer", innerWidth <= 760 ? "Set this up on a computer." : "Free and private. Needs the Ollama app, which runs the model on your own machine."]].map(([v, t, d]) =>
      `<label class="wt-toggle st-toggle"><span><b>${t}</b><span class="hintline">${d}</span></span><input type="radio" name="st-llm" value="${v}"></label>`).join("")}</div>
    <div id="st-ollama"><ol class="st-steps"><li>Install Ollama from <a href="https://ollama.com" target="_blank" rel="noopener noreferrer">ollama.com</a> and open it.</li><li>Run <code id="st-pull"></code> once to download the model. <button type="button" class="plain" id="st-pull-copy">Copy</button></li><li>Test the connection here.</li></ol>
      ${row("Address", `<input id="st-llm-url" type="url" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="${AI_URL}"><p class="field-error" id="st-llm-err" role="alert"></p>`, "Leave this as it is unless you changed it in Ollama.", "st-llm-url")}
      ${row("Model", '<input id="st-llm-model" list="st-llm-models" autocapitalize="off" spellcheck="false"><datalist id="st-llm-models"></datalist>', "", "st-llm-model")}
      <div class="row"><button type="button" class="btn" id="st-llm-test">Test connection</button></div><div class="st-result" id="st-llm-out" role="status"></div></div>
    <h3>How replies sound</h3><p class="hintline">Your business details are in <button type="button" class="plain st-inline" data-go="brand">Brand</button>.</p>
    ${row("Tone", go("brand", "Open Brand"), "Set in Brand", "", "voice style")}
    ${row("Language", choose("st-ai-lang", "ai.lang", [["", "Same as the customer"], ...["English", "Urdu", "Roman Urdu", "Arabic", "Hindi", "Spanish", "French", "German", "Turkish"].map(x => [x, x])]), "", "st-ai-lang")}
    ${toggle("st-ai-brand", "Business details", 'What you wrote in Brand about your business and the words to avoid', "ai.brand", true, "brand voice")}
    <h3>What a reply may use</h3>
    ${toggle("st-ai-names", "The customer’s first name", "", "ai.names", true, "greeting hi")}
    ${toggle("st-ai-saved", "Your saved replies", "", "ai.saved", true)}
    <h3>Reply answers</h3>
    ${toggle("st-usefaq", "Use these answers", "When a customer’s message has one of the words, your own answer is suggested. Ads & Campaigns shows the same list.")}
    <div class="list v-rows" id="st-faqs"></div><button type="button" class="ghost st-new" id="st-faq-new">Add an answer</button>
    <form class="st-form" id="st-faq-form" hidden><input type="hidden" id="st-faq-id"><div class="field"><label class="flabel" for="st-faq-words">Words to look for</label><input id="st-faq-words" maxlength="200" required placeholder="price, cost, package"></div>
      <div class="field"><label class="flabel" for="st-faq-answer">Your answer</label><textarea id="st-faq-answer" rows="2" maxlength="1000" required placeholder="Our packages start at..."></textarea></div>
      <div class="row"><button type="submit" class="btn" id="st-faq-save">Add answer</button><button type="button" class="ghost" id="st-faq-cancel">Cancel</button></div></form>`);
  const aiConf = () => { const v = store.get("sm-ai-dm", null); return v && typeof v === "object" && !Array.isArray(v) ? v : {}; };
  const llm = () => { const v = aiConf().llm || {}; return { provider: v.provider === "ollama" ? "ollama" : "local", ollamaUrl: v.ollamaUrl || AI_URL, ollamaModel: v.ollamaModel || AI_MODEL }; };
  const faqs = () => { const v = aiConf().faqs; return Array.isArray(v) ? v.filter(f => f && f.answer) : []; };
  /* Same record the Campaigns page uses, so both show one setup. */
  function setAi(patch) {
    const next = { ...aiConf(), ...patch };
    if (!store.set("sm-ai-dm", next)) return false;
    window.recordBackupBaselineKey?.("sm-ai-dm", JSON.stringify(next));
    window.OmniCampaigns?.load?.();
    return true;
  }
  const localBase = v => {
    try {
      const u = new URL(v.trim().replace(/\/+$/, ""));
      return u.protocol === "http:" && ["localhost", "127.0.0.1"].includes(u.hostname) && !u.username && !u.search && !u.hash && u.pathname === "/v1" ? u.origin + "/v1" : "";
    } catch { return ""; }
  };
  function paintFaqs() {
    $("#st-faqs").innerHTML = faqs().filter(f => !window.OmniCampaigns?.isExampleAnswer(f)).map(f => `<div class="item"><div class="main"><div class="title">${esc(f.keywords || "No words yet")}</div><div class="desc">${esc(f.answer)}</div></div>
      <div class="acts"><button type="button" class="ghost small" data-faq-edit="${esc(f.id)}" aria-label="Edit answer for ${esc(f.keywords || "")}">Edit</button><button type="button" class="ghost small danger" data-faq-del="${esc(f.id)}" aria-label="Delete answer for ${esc(f.keywords || "")}">Delete</button></div></div>`).join("");
  }
  PAINT.ai = () => {
    const c = llm();
    $$('[name="st-llm"]', sec).forEach(r => { r.checked = r.value === c.provider; r.disabled = innerWidth <= 760 && r.value === "ollama" && !r.checked; });
    $("#st-ollama").hidden = $("#st-ai-lang").closest(".st-row").hidden = c.provider !== "ollama"; // only a model can choose the language
    $("#st-llm-url").value = c.ollamaUrl; $("#st-llm-model").value = c.ollamaModel; $("#st-pull").textContent = "ollama pull " + c.ollamaModel;
    $("#st-usefaq").checked = appPrefs().ai?.faqs !== false;
    paintFaqs();
  };
  panels.ai.addEventListener("change", e => {
    if (e.target.name === "st-llm") { saved(setAi({ llm: { ...llm(), provider: e.target.value } })); PAINT.ai(); }
    if (e.target.id === "st-usefaq") save({ ai: { ...appPrefs().ai, faqs: e.target.checked } });
    if (e.target.id === "st-llm-url") {
      const url = localBase(e.target.value || AI_URL);
      $("#st-llm-err").textContent = url ? "" : "Use an address on this computer that ends in /v1, such as " + AI_URL + ". It was not saved.";
      if (url) { e.target.value = url; saved(setAi({ llm: { ...llm(), ollamaUrl: url } })); }
    }
  });
  autosave($("#st-llm-model"), v => { $("#st-pull").textContent = "ollama pull " + (v.trim() || AI_MODEL); return setAi({ llm: { ...llm(), ollamaModel: v.trim() || AI_MODEL } }); });

  $("#st-pull-copy").addEventListener("click", () => copyText($("#st-pull").textContent, "Command copied. Paste it into your terminal"));
  $("#st-llm-test").addEventListener("click", async e => {
    const out = $("#st-llm-out"), btn = e.currentTarget, { ollamaModel: model } = llm(), base = localBase(llm().ollamaUrl), say = html => { out.innerHTML = html; };
    if (!base) return say("<b>Check the address first.</b>");
    btn.disabled = true; say("Looking for Ollama on this computer…");
    try {
      const res = await fetch(base + "/models", { signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error("status");
      const names = ((await res.json()).data || []).map(m => String(m.id || "")).filter(Boolean);
      $("#st-llm-models").innerHTML = names.map(n => `<option value="${esc(n)}"></option>`).join("");
      if (!names.includes(model)) return say(names.length ? `<b>Ollama is running, but it does not have ${esc(model)}.</b> Pick one it has: ${names.slice(0, 8).map(n => `<button type="button" class="chipbtn" data-use-model="${esc(n)}">${esc(n)}</button>`).join(" ")}`
        : `<b>Ollama is running, but it has no model yet.</b> Run the command in step 2, then test again.`);
      say("Ollama is running. Asking " + esc(model) + " for one line. The first time can take a minute…");
      const chat = await fetch(base + "/chat/completions", { method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(90000),
        body: JSON.stringify({ model, stream: false, max_tokens: 40, messages: [{ role: "user", content: "Say hello to a customer in one short sentence." }] }) });
      if (!chat.ok) throw new Error("status");
      const text = String((await chat.json().catch(() => null))?.choices?.[0]?.message?.content || "").trim();
      if (!text) throw new Error("empty");
      say(`<b>It works.</b> ${esc(model)} wrote: “${esc(sliceChars(text, 200))}”`);
    } catch (err) {
      say(err.name === "TimeoutError" ? "<b>Ollama took too long to answer.</b> Try again, or choose a smaller model."
        : err.message === "status" || err.message === "empty" ? "<b>Ollama answered, but not with a reply.</b> Update Ollama and test again."
        : `<b>Could not reach Ollama.</b> Check that the Ollama app is open.${/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? "" : ` It must also allow this site: set <code>OLLAMA_ORIGINS=${esc(location.origin)}</code> on your computer, then open Ollama again.`}`);
    } finally { btn.disabled = false; }
  });
  $("#st-llm-out").addEventListener("click", e => {
    const b = e.target.closest("[data-use-model]"); if (!b) return;
    if (setAi({ llm: { ...llm(), ollamaModel: b.dataset.useModel } })) { PAINT.ai(); $("#st-llm-test").click(); }
  });
  const resetFaq = (open = false) => { $("#st-faq-form").reset(); $("#st-faq-id").value = ""; $("#st-faq-save").textContent = "Add answer"; $("#st-faq-form").hidden = !open; $("#st-faq-new").hidden = open; };
  $("#st-faq-new").addEventListener("click", () => { resetFaq(true); $("#st-faq-words").focus(); });
  $("#st-faq-cancel").addEventListener("click", () => { resetFaq(); $("#st-faq-new").focus(); });
  $("#st-faq-form").addEventListener("submit", e => {
    e.preventDefault();
    const id = $("#st-faq-id").value, keywords = $("#st-faq-words").value.split(",").map(x => x.trim().toLowerCase()).filter(Boolean).join(", "), answer = $("#st-faq-answer").value.trim(), list = faqs();
    if (!keywords || !answer) return toast("Enter the words and your answer");
    if (!id && list.length >= 100) return toast("You have 100 answers. Delete one first");
    const next = id ? list.map(f => String(f.id) === id ? { ...f, keywords, answer } : f) : [...list, { id: "faq-" + uid(), keywords, answer }];
    if (!setAi({ faqs: next })) return;
    resetFaq(); PAINT.ai(); saved(true, id ? "Answer saved" : "Answer added");
  });
  $("#st-faqs").addEventListener("click", e => {
    const ed = e.target.closest("[data-faq-edit]"), del = e.target.closest("[data-faq-del]"), before = faqs();
    if (ed) {
      const f = before.find(x => String(x.id) === ed.dataset.faqEdit); if (!f) return;
      resetFaq(true); $("#st-faq-id").value = f.id; $("#st-faq-words").value = f.keywords; $("#st-faq-answer").value = f.answer;
      $("#st-faq-save").textContent = "Save answer"; $("#st-faq-answer").focus();
    }
    if (del && setAi({ faqs: before.filter(x => String(x.id) !== del.dataset.faqDel) })) {
      resetFaq(); paintFaqs(); toast("Answer deleted", () => { setAi({ faqs: before }); paintFaqs(); });
    }
  });
  /* Reply with AI: without the person's name, or without the saved replies, when that is switched off here */
  if (window.OmniReplyAI?.suggest) {
    const suggest = window.OmniReplyAI.suggest;
    window.OmniReplyAI = { ...window.OmniReplyAI, suggest: (a = {}) => suggest({ ...a, ...(appPrefs().ai?.names === false ? { name: "" } : {}), ...(appPrefs().ai?.saved === false ? { savedReplies: [] } : {}) }) };
  }

  /* ---------- workspace ---------- */
  const WS = window.OmniWorkspaces;
  const textRow = (label, id, pref, hint, { area = false, max = 200, hold = "", def = "", words = "" } = {}) => row(label, area
    ? `<textarea id="${id}" data-pref="${pref}" rows="3" maxlength="${max}" placeholder="${esc(hold)}"></textarea>` : `<input id="${id}" data-pref="${pref}" maxlength="${max}" autocomplete="off" placeholder="${esc(hold)}"${def ? ` data-def="${esc(def)}"` : ""}>`, hint, id, words);
  panels.workspace.insertAdjacentHTML("beforeend", `<p class="sub">Only for this workspace. Use one for each brand or client.</p>
    ${WS ? row("Name", '<input id="st-ws-name" maxlength="60" autocomplete="off"><p class="field-error" id="st-ws-err" role="alert"></p>', "", "st-ws-name", "rename client brand")
      + row("Handle", '<input id="st-ws-handle" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="@brand">', "", "st-ws-handle", "username")
      + row("Color", '<div id="st-ws-colors"></div><button type="button" class="ghost small" id="st-ws-color-back" aria-label="Reset the color to violet">Reset</button>', "Used for buttons, links and the side bar", "", "color theme accent brand default") : ""}
    ${row("Currency", choose("st-money", "money", CURRENCIES.map(c => [c, c + ", " + new Intl.DisplayNames("en", { type: "currency" }).of(c)]), "USD"), "Changes the sign on deals and new campaigns. Amounts are not converted.", "st-money", "money dollar rupee pound euro dirham")}
    <h3>People and workspaces</h3>
    ${linkRow("My team", '<span id="st-team-n"></span>', 'data-go="team"', "roles members employees permission invite")}
    ${WS ? linkRow("All workspaces", "Add, order, archive or back up a workspace", 'id="st-ws-manage" aria-haspopup="dialog"', "client brand new switch") : ""}`);
  /* brand.js draws the name, logo, colours, fonts, words and tone. These two are only for the AI model. */
  panels.brand.insertAdjacentHTML("beforeend", `<div id="st-brand-more"><h3>About the business</h3><p class="hintline">AI texts and reply drafts know this before they write.</p>
    ${textRow("What it does", "st-brand-about", "brand.about", "", { area: true, max: 500, hold: "Coffee and breakfast, two shops in Lahore, delivery until 22:00", words: "brand voice description" })}
    ${textRow("Who it is for", "st-brand-for", "brand.audience", "", { max: 200, hold: "Office teams and students nearby", words: "customers audience" })}</div>`);
  PAINT.brand = () => { window.OmniBrand?.draw(panels.brand); const more = $("#st-brand-more"); if (panels.brand.lastElementChild !== more) panels.brand.append(more); };
  PAINT.workspace = () => {
    $("#st-team-n").textContent = members.length ? plural(members.length, "person", "people") + ", with their role" : "Add people and give them posts";
    if (!WS) return;
    const w = WS.current(), here = document.activeElement;
    for (const [id, v] of [["st-ws-name", w.name], ["st-ws-handle", w.handle]]) if (here?.id !== id) $("#" + id).value = v || "";
    if (!$("#st-ws-colors").contains(here)) paintColors(w);
    $("#st-ws-color-back").hidden = w.color === "violet" && !WS.usesBrand();
  };
  /* The colours to choose from, and the main colour of the brand as one more when there is one */
  function paintColors(w) {
    const own = WS.brandColor(), box = $("#st-ws-colors");
    box.innerHTML = WS.colorField("st-ws-color", WS.usesBrand() ? "" : w.color);
    if (!own) return;
    $("fieldset", box).insertAdjacentHTML("beforeend", `<label title="Brand color"><input type="radio" name="st-ws-color" value="brand"${WS.usesBrand() ? " checked" : ""}><span class="ws-tile"></span><span class="sr-only">brand color</span></label>`);
    $("label:last-child .ws-tile", box).style.setProperty("--ws-c", own);
  }
  if (WS) {
    const pickColor = v => {
      if (v !== "brand" && !edit({ color: v })) return;
      if (at("accent") === (v === "brand" ? v : undefined) || setPrefs({ accent: v === "brand" ? v : undefined })) { saved(); WS.paintColor(); PAINT.workspace(); }
    };
    const edit = patch => { const err = WS.edit(patch); $("#st-ws-err").textContent = err ? err + " It was not saved." : ""; return !err; };
    autosave($("#st-ws-name"), v => edit({ name: v }));
    autosave($("#st-ws-handle"), v => edit({ handle: v }));
    $("#st-ws-colors").addEventListener("change", e => pickColor(e.target.value));
    $("#st-ws-color-back").addEventListener("click", () => { pickColor("violet"); paintColors(WS.current()); $("#st-ws-colors input:checked").focus(); });
    $("#st-ws-manage").addEventListener("click", () => WS.openManage());
    window.addEventListener("omni-workspaces-changed", () => { $("[data-ws-name]", shell).textContent = wsName(); if (active() && current === "workspace") PAINT.workspace(); });
  }
  AFTER.money = () => { document.querySelectorAll("[data-currency]").forEach(x => { x.textContent = currencyCode(); }); window.OmniContacts?.render(); };
  /* A line under the caption when it has a word the brand avoids */
  function checkWords() {
    const words = String(at("brand.avoid") || "").split(/[,\n]/).map(w => w.trim()).filter(Boolean).slice(0, 50), text = $("#p-text").value;
    const hit = words.filter(w => new RegExp("(?:^|[^\\p{L}\\p{N}])" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(?:$|[^\\p{L}\\p{N}])", "iu").test(text));
    let p = $("#st-avoid"); if (!p && !hit.length) return;
    if (!p) { p = document.createElement("p"); p.id = "st-avoid"; p.className = "hintline"; p.setAttribute("role", "status"); $("#st-endings").after(p); }
    p.hidden = !hit.length; p.textContent = hit.length ? "This brand avoids: " + hit.join(", ") + "." : "";
  }
  $("#p-text").addEventListener("input", checkWords);
  AFTER.brand = checkWords;

  /* ---------- messages ---------- */
  const countries = window.OmniWhatsAppInbox?.countries || [];
  panels.inbox.insertAdjacentHTML("beforeend", `<p class="sub">For Messages, Comments and WhatsApp.</p>
    ${toggle("st-keepnew", "Keep a chat unread until you answer", "Opening a message or comment does not mark it as read.", "inbox.keepNew", false, "mark as read")}
    ${toggle("st-ownonly", "Only your own saved replies", "Hides the ready-made ones that come with the app.", "inbox.ownOnly", false, "quick replies canned")}
    ${countries.length ? row("Country of phone numbers", choose("st-country", "inbox.country", [["", "Automatic"], ...countries.map(([code, name]) => [code, name + " (+" + code + ")"])]), "Used when a number has no country code", "st-country", "phone code whatsapp") : ""}
    <h3>Set on the WhatsApp page</h3>
    ${linkRow("Saved replies", "Your texts, used in WhatsApp, Messages and Comments", 'data-wa="saved"', "quick replies canned templates")}
    ${linkRow("Welcome and away replies", "Texts for a first message and for hours you are closed", 'data-wa="automation"', "auto reply working hours out of office rules")}
    ${linkRow("Business profile and chat link", "Name, about text, opening hours and your number", 'data-wa="tools"', "whatsapp number labels working hours")}`);
  panels.inbox.addEventListener("click", e => {
    const b = e.target.closest("[data-wa]"); if (!b) return;
    openSection("whatsapp"); window.OmniWhatsAppHub?.show(b.dataset.wa === "saved" ? "chats" : b.dataset.wa);
    if (b.dataset.wa === "saved") setTimeout(() => document.querySelector('[data-wa-cmode="saved"]')?.click(), 60);
  });
  AFTER.inbox = () => renderInbox();

  /* ---------- contacts ---------- */
  const STAGE_WORDS = { lead: "Lead", qualified: "Qualified", proposal: "Proposal", customer: "Customer" }, stageShown = { ...STAGE_WORDS };
  const channels = () => [...document.querySelectorAll("#crm-channel option")].map(o => [o.value, o.textContent]);
  panels.contacts.insertAdjacentHTML("beforeend", `<h3>Stage names</h3><p class="hintline">The names on the board, in chats and in funnels. Nobody moves when you change a name.</p>
    ${Object.entries(STAGE_WORDS).map(([id, word], i) => textRow("Stage " + (i + 1), "st-stage-" + id, "crm.stages." + id, "", { max: 24, hold: word, def: word, words: "pipeline deal " + word })).join("")}
    <h3>New contacts</h3>${row("Primary channel", choose("st-channel", "crm.channel", channels(), channels()[0]?.[0] || ""), "", "st-channel", "source instagram whatsapp")}`);
  function paintStages() {
    for (const id in STAGE_WORDS) {
      const now = stageName(id, STAGE_WORDS[id]); if (now === stageShown[id]) continue;
      document.querySelectorAll(`select option[value="${id}"]`).forEach(o => { if (Object.keys(STAGE_WORDS).every(x => o.closest("select").querySelector(`option[value="${x}"]`))) o.textContent = o.textContent.replace(stageShown[id], () => now); });
      stageShown[id] = now;
    }
  }
  function paintChannel() {
    const sel = document.getElementById("crm-channel"), want = at("crm.channel"); if (!sel) return;
    const usual = [...sel.options].some(o => o.value === want) ? want : sel.options[0]?.value;
    [...sel.options].forEach(o => { o.defaultSelected = o.value === usual; }); sel.value = usual;
  }
  AFTER.crm = () => { paintStages(); paintChannel(); window.OmniContacts?.render(); };

  /* ---------- outreach ---------- */
  panels.outreach.insertAdjacentHTML("beforeend", `<p class="sub">You send every message yourself.</p>
    ${row("First messages a day", choose("st-limit", "outreach.limit", [["", "No limit"], ...[5, 10, 15, 20, 30, 50].map(n => [String(n), "Up to " + n])], "", " data-num"), "The app asks before it counts one more. Platforms may limit accounts that write to many new people.", "st-limit", "daily limit dm")}
    ${linkRow("Messages and follow-up days", "The texts of each message set and the days between them", 'id="st-templates" aria-haspopup="dialog"', "dm text template follow up reminder day")}`);
  $("#st-templates").addEventListener("click", () => { openSection("outreach"); openOutreachTemplates(); });
  AFTER.outreach = () => { renderOutreach(); renderNavCounts(); paintNotifBadge(); };

  /* ---------- sites and funnels ---------- */
  panels.sites.insertAdjacentHTML("beforeend", `<p class="sub">A new website or funnel starts with these. Projects you already have stay as they are.</p>
    ${row("Privacy policy", '<input id="st-site-privacy" type="url" inputmode="url" autocapitalize="off" spellcheck="false" maxlength="500" placeholder="https://your-site.com/privacy"><p class="field-error" id="st-privacy-err" role="alert"></p>', "Linked at the bottom of every page", "st-site-privacy", "gdpr link legal")}
    ${textRow("Text at the bottom", "st-site-footer", "sites.footer", "", { area: true, max: 500, hold: "Bright Cafe, 12 Mall Road, Lahore", words: "footer address company" })}
    ${textRow("Consent text", "st-site-consent", "sites.consent", "The words beside the checkbox you add to a form", { area: true, max: 200, hold: "I agree to be contacted about my request.", words: "gdpr permission form" })}
    ${linkRow("Domain and tracking", "Each project has its own, under Manage", 'data-go="sites"', "domain pixel analytics tracking id tag")}`);
  PAINT.sites = () => { if (document.activeElement?.id !== "st-site-privacy") { $("#st-site-privacy").value = at("sites.privacy") || ""; $("#st-privacy-err").textContent = ""; } };
  $("#st-site-privacy").addEventListener("change", e => {
    const url = webAddress(e.target.value);
    $("#st-privacy-err").textContent = url === null ? "Enter a full web address, such as https://your-site.com/privacy. It was not saved." : "";
    if (url !== null) { e.target.value = url; saved(put("sites.privacy", url || undefined)); }
  });

  /* ---------- connections ---------- */
  panels.connections.insertAdjacentHTML("beforeend", `<p class="sub">What OmniSocial can reach right now.</p><div id="st-conn"></div>
    <div id="wt-set-agent"><h3>Let your AI app use OmniSocial (MCP)</h3><p class="hintline" id="wt-mcp-note"></p>
      <div class="team-on">${row("MCP address", '<input id="wt-mcp-url" readonly>', "", "wt-mcp-url")}
        ${row("API keys", '<button type="button" class="ghost" id="wt-key-new">Create key</button>', "Your AI app signs in with a key.")}
        <div id="wt-key-once" hidden>${row("Your new key", '<input id="wt-key-value" readonly autocomplete="off" spellcheck="false"> <button type="button" class="ghost" id="wt-key-copy">Copy key</button> <button type="button" class="plain" id="wt-key-done">Done</button>', "Copy it now. It is not shown again.", "wt-key-value")}</div>
        <div id="wt-key-list"></div></div>
      <div class="row"><button type="button" class="ghost" id="wt-mcp-copy">Copy setup text</button><button type="button" class="ghost team-off" data-go="login">Open Server login</button></div></div>`);
  PAINT.connections = () => {
    const on = !!(backend.token && backend.url), live = connections.filter(c => c.status === "connected").length, again = connections.filter(c => c.status === "reconnect_needed" || c.expiry_state === "expiring_soon").length;
    const wa = store.get("sm-whatsapp-url", ""), ai = llm();
    const line = (title, text, ok, to) => linkRow(`<i class="st-dot${ok ? " on" : ""}" aria-hidden="true"></i>${title}`, esc(text), `data-go="${to}"`);
    $("#st-conn").innerHTML =
      line("Social accounts", live ? plural(live, "account", "accounts") + " connected" + (again ? ", " + again + " to connect again" : "") : "None connected. You copy a post and publish it yourself.", live, "accounts")
      + line("WhatsApp", wa ? "Uses " + wa : "Not set up. Chats you add yourself still work.", !!wa, "whatsapp")
      + line("AI model", ai.provider === "ollama" ? ai.ollamaModel + " on this computer. Test it to be sure." : "Built-in rules, no model.", ai.provider === "ollama", "ai")
      + line("Server", on ? "Signed in as " + (backend.email || "your account") : "Not signed in. Everything stays in this browser.", on, "login");
    $("#wt-mcp-url").value = on ? String(backend.url).replace(/\/+$/, "") + "/api/mcp" : "";
    $("#wt-mcp-copy").hidden = !on;
    paintKeys(on);
    $("#wt-mcp-note").textContent = on ? "Create a key, then paste the setup text into your AI app." : "An AI app such as Claude can read your queue and write drafts. It needs a server login.";
  };
  /* Keys for an AI app. A new key is only in this page until Done, it is never saved in the browser. */
  let newKey = "", keysOf = "", keysSeq = 0;
  const keysHere = () => backend.token ? [backend.url, backend.token, workspaceId || ""].join("|") : "";
  const keysAsk = () => workspaceId ? "?workspace_id=" + encodeURIComponent(workspaceId) : "";
  const showKey = key => { newKey = key; $("#wt-key-value").value = key; $("#wt-key-once").hidden = !key; };
  function paintKeys(on) {
    if (keysOf === (on ? keysHere() : "")) return;
    showKey(""); $("#wt-key-list").innerHTML = ""; keysOf = on ? keysHere() : "";
    if (on) void loadKeys();
  }
  async function loadKeys() {
    const mine = ++keysSeq, here = keysOf;
    let html;
    try {
      const d = await beFetch("/api/api-keys" + keysAsk(), { quietRead: true });
      html = (d.api_keys || []).filter(k => !k.revoked_at).map(k => row(esc(k.name), `<button type="button" class="ghost" data-key-off="${esc(k.id)}" data-key-name="${esc(k.name)}" aria-label="Revoke ${esc(k.name)}">Revoke</button>`,
        esc(k.key_prefix + "…, " + (k.expires_at && Date.parse(k.expires_at) <= Date.now() ? "expired" : k.last_used_at ? "last used " + String(k.last_used_at).slice(0, 10) : "not used yet")))).join("");
    } catch (e) { html = `<p class="hintline">${esc(e.status === 404 ? "This server cannot make keys yet." : "The keys could not be loaded. " + e.message)}</p>`; }
    if (mine === keysSeq && here === keysOf) $("#wt-key-list").innerHTML = html;
  }
  $("#wt-key-new").addEventListener("click", async e => {
    const btn = e.currentTarget, name = String(await askDialog("Name this key?", true, "My AI app", undefined, { okLabel: "Create key" }) || "").trim(), here = keysHere();
    if (!name || !here) return;
    btn.disabled = true;
    try {
      const d = await beFetch("/api/api-keys", { method: "POST", body: JSON.stringify({ ...(workspaceId ? { workspace_id: workspaceId } : {}), name: name.slice(0, 100) }) });
      if (here !== keysHere()) return;
      keysOf = here; showKey(String(d.secret || "")); $("#wt-key-value").select(); await loadKeys();
    } catch (err) { toast("The key could not be created. " + err.message); }
    finally { btn.disabled = false; }
  });
  $("#wt-key-copy").addEventListener("click", () => copyText(newKey, "Key copied"));
  $("#wt-key-done").addEventListener("click", () => { showKey(""); $("#wt-key-new").focus(); });
  $("#wt-key-list").addEventListener("click", async e => {
    const b = e.target.closest("[data-key-off]"); if (!b) return;
    if (!(await askConfirm("Revoke " + b.dataset.keyName + "? The app that uses this key stops working.", { okLabel: "Revoke", safeDefault: true }))) return;
    try { await beFetch("/api/api-keys/" + encodeURIComponent(b.dataset.keyOff) + keysAsk(), { method: "DELETE" }); showKey(""); toast("Key revoked"); await loadKeys(); }
    catch (err) { toast("The key could not be revoked. " + err.message); }
  });
  $("#wt-mcp-copy").addEventListener("click", () => copyText(JSON.stringify({ mcpServers: { omnisocial: { type: "streamable-http", url: $("#wt-mcp-url").value, headers: { Authorization: "Bearer " + (newKey || "YOUR_API_KEY") } } } }, null, 2), "Setup text copied"));

  /* ---------- backup ---------- */
  panels.backup.insertAdjacentHTML("beforeend", `${row("Remind me", choose("st-backup-every", "backup.every", [["3", "Every 3 days"], ["7", "Every week"], ["14", "Every 2 weeks"], ["30", "Every month"]], "7", " data-num"), "When the last export is older than this", "st-backup-every", "backup reminder export")}
    <p class="hintline" id="st-site-pics">Pictures on Sites &amp; Funnels pages are not included. Save each project there under Manage, Save as a file.</p>`);

  $(".sub", panels.backup).firstChild.textContent = "Your work lives in this browser. Keep a copy somewhere safe. ";
  AFTER.backup = () => { renderBackupNote(); paintNotifBadge(); };

  /* ---------- server login ---------- */
  $("h2", panels.login).insertAdjacentHTML("afterend", `<p class="team-off sub">For your team and your other devices.</p>
    <p class="team-on sub" id="st-who"></p><p class="team-on hintline"><span id="st-travels"></span> Use <button type="button" class="plain st-inline" data-go="backup">Backup</button> to move those.</p>`);
  /* The form comes first, what a login is good for after it */
  $("#be-form").insertAdjacentHTML("afterend", `<div class="team-off st-two"><div><h3>Works without a login</h3><ul><li>Writing, queue and calendar</li><li>Messages, comments and contacts you add</li><li>Funnels, analytics you type in, backups</li></ul></div>
    <div><h3>A login adds</h3><ul><li>Your work on more than one device</li><li>Team members with their own login</li><li>Posts that go out by themselves, if the server has them set up</li></ul></div></div>`);
  PAINT.login = () => { $("#st-travels").textContent = window.OmniSync?.on() ? "What you add travels by itself. Passwords, API keys, theme and unfinished drafts stay in this browser." : "Contacts, funnels, WhatsApp chats, team members and settings stay in this browser. The rest can be sent and brought back."; $("#st-who").textContent = backend.token ? "Signed in as " + (backend.email || "your account") + " on " + String(backend.url || "").replace(/^https?:\/\//, "") + "." : ""; };

  /* ---------- privacy and data ---------- */
  const PARTS = [
    ["Posts and drafts", ["sm-posts", "sm-composer-draft", "sm-composer-draft-v2", "sm-composer-workspace", "sm-bulk-text"]], ["Messages and comments", ["sm-inbox"]],
    ["WhatsApp chats and tools", k => /^sm-wa-/.test(k)], ["Contacts", ["sm-contacts"]], ["Brand and reviews", ["sm-brand", "sm-reviews"]], ["Brand outreach", ["sm-outreach", "sm-outreach-templates", "sm-outreach-opt-outs", "sm-outreach-drafts"]],
    ["Analytics and competitors", ["sm-stats", "sm-competitors", "sm-competitors-meta"]], ["Sites & Funnels", k => /^sm-site/.test(k)],
    ["Campaigns and AI replies", ["sm-campaigns", "sm-ad-templates", "sm-ai-dm"]], ["Library", ["sm-bio", "sm-custom", "sm-media", "sm-media-library", "sm-signatures", "sm-ideas", "sm-links", "sm-topics"]],
    ["Team members", ["sm-assignees", "sm-employees"]], ["AI assistant chats", ["sm-ai-chats"]]
  ].map(([name, own]) => ({ name, own: Array.isArray(own) ? k => own.includes(k) : own }));
  const size = n => n < 1024 ? "under 1 KB" : n < 1048576 ? Math.round(n / 1024) + " KB" : (n / 1048576).toFixed(1) + " MB";
  const appKeys = () => Object.keys(localStorage).filter(k => /^(?:sm|wt)-/.test(k));
  const keySize = k => k.length + (localStorage.getItem(k) || "").length;
  const countIn = k => { const v = store.get(k, null); return Array.isArray(v) ? v.length : 0; };
  const clearAll = $("#reset-data-btn");
  $("h2", panels.data).insertAdjacentHTML("afterend", `<p class="sub">Your work stays in this browser, without tracking, until you log in or connect an account. <a href="privacy.html">Read the privacy policy</a>.</p>
    <div class="st-meter"><div class="st-bar" role="img" id="st-bar"><i></i></div><p class="hintline" id="st-used"></p></div><h3>Saved here</h3><div id="st-parts"></div>
    <div class="st-danger"><h3>Delete</h3>${WS ? row("Delete this workspace", '<button type="button" class="ghost danger" id="st-ws-delete">Delete workspace</button>', "Its posts, chats, contacts and settings. Your other workspaces stay.", "", "remove client") : ""}
      ${row("Clear everything", "", "Removes all of the above, settings and files from this browser. A server copy stays.", "", "reset erase wipe")}</div>`);
  $$(".st-danger .st-ctl", panels.data).pop().append(clearAll);
  $("#st-ws-delete")?.addEventListener("click", () => WS.remove());
  PAINT.data = () => {
    adopt(); if (WS) $("#st-ws-delete").closest(".st-row").hidden = !WS.several();
    const keys = appKeys(), left = new Set(keys), total = keys.reduce((n, k) => n + keySize(k), 0), cap = 5 * 1048576;
    $("#st-parts").innerHTML = PARTS.map((p, i) => {
      const mine = keys.filter(p.own), n = mine.reduce((s, k) => s + countIn(k), 0), bytes = mine.reduce((s, k) => s + keySize(k), 0); mine.forEach(k => left.delete(k));
      return bytes ? `<div class="st-row"><div class="st-what"><span class="flabel">${esc(p.name)}</span><p class="hintline">${n ? plural(n, "item", "items") + ", " : ""}${size(bytes)}</p></div><div class="st-ctl"><button type="button" class="ghost small v-quiet" data-clear="${i}" aria-label="Clear ${esc(p.name)}">Clear</button></div></div>` : "";
    }).join("") + `<div class="st-row"><div class="st-what"><span class="flabel">Accounts, settings and other</span><p class="hintline">${size([...left].reduce((s, k) => s + keySize(k), 0))}</p></div></div>`;
    $("#st-bar i").style.setProperty("--used", Math.min(100, Math.max(1, total / cap * 100)) + "%");
    $("#st-bar").setAttribute("aria-label", "Storage used: " + Math.round(total / cap * 100) + " percent");
    const used = size(total) + " used of about 5 MB for text and lists." + (total > cap * .8 ? " It is nearly full. Export a backup, then clear a part you no longer need." : "");
    $("#st-used").textContent = used;
    navigator.storage?.estimate?.().then(e => { const files = (e.usageDetails?.indexedDB) || 0; return window.OmniMedia?.saved().then(n => { if (n)  $("#st-used").textContent = used + " Photos, videos and files: " + size(files) + "."; }); }).catch(() => {});
  };
  const UNDO = "omni-cleared";
  $("#st-parts").addEventListener("click", async e => {
    const b = e.target.closest("[data-clear]"); if (!b) return;
    const part = PARTS[+b.dataset.clear], keys = appKeys().filter(part.own), sync = !!window.OmniSync?.on();
    if (!await askConfirm("Clear " + part.name + " from this browser?" + (sync ? " Sync is paused, so the copy on your server stays." : backend.token ? " The copy on your server stays." : " Export a backup first if you may need it."), { okLabel: "Clear" })) return;
    try { sessionStorage.setItem(UNDO, JSON.stringify({ name: part.name, sync, data: Object.fromEntries(keys.map(k => [k, localStorage.getItem(k)])) })); }
    catch { if (!await askConfirm("Clear it anyway? It is too big to undo afterwards.", { okLabel: "Clear" })) return; }
    keys.forEach(k => localStorage.removeItem(k));
    if (sync) window.OmniSync.pause(true); // or the next round brings it all back; saved after the removal, because the storage can be full
    location.reload(); // every page holds its own copy in memory
  });
  function offerUndo() {
    let old = null; try { old = JSON.parse(sessionStorage.getItem(UNDO) || "null"); sessionStorage.removeItem(UNDO); } catch { /* nothing to undo */ }
    if (!old?.data) return;
    toast(old.name + " cleared", () => { try { Object.entries(old.data).forEach(([k, v]) => { if (v !== null) localStorage.setItem(k, v); }); if (old.sync) window.OmniSync?.pause(false); location.reload(); } catch { toast("Could not bring it back. Import your backup instead"); } });
  }

  /* ---------- plan ---------- */
  const mail = (subject, body = "") => "mailto:sales@pixel2tech.com?subject=" + encodeURIComponent(subject) + (body ? "&body=" + encodeURIComponent(body) : "");
  const card = (name, price, per, note, items, action, cls = "") => `<article class="plan-app ${cls}"><h3>${name}</h3><div class="plan-app-price${per ? "" : " contact"}">${price}${per ? "<span>/month</span>" : ""}</div>${note ? `<p class="meta-text">${note}</p>` : ""}<ul>${items.map(x => `<li>${x}</li>`).join("")}</ul>${action}</article>`;
  panels.plan.insertAdjacentHTML("beforeend", `<div class="st-now"><b>You are on Free</b><p>Everything in OmniSocial works without paying today. Paid plans are not on sale yet.</p></div>
    <h3>Planned prices</h3><div class="plans-app">
    ${card("Free", "$0", true, "", ["Everything works today", "No payment needed"], '<span class="plan-app-here">Your plan</span>', "current")}
    ${card("Starter", "$15", true, "$12/month billed yearly", ["10 accounts, 300 posts a month", "Inbox, live analytics, AI assistant", "2 team seats"], `<a class="btn" href="${mail("OmniSocial Starter plan", "Please tell me when the Starter plan opens.")}">Email us about Starter</a>`)}
    ${card("Pro", "$39", true, "$32/month billed yearly", ["25 accounts, unlimited posts", "Competitors, listening, MCP", "Unlimited team seats"], `<a class="btn" href="${mail("OmniSocial Pro plan", "Please tell me when the Pro plan opens.")}">Email us about Pro</a>`)}
    ${card("Enterprise", "Contact us", false, "", ["Custom accounts and seats", "Dedicated support and SLA", "Security review"], `<a class="ghost" href="${mail("OmniSocial Enterprise")}">Contact sales</a>`)}</div>
    <p class="hintline">WhatsApp add-on, planned: $19/month per number. The buttons only open an email. Nothing is charged. <a href="website/index.html#pricing">Compare plans on the website</a>.</p>`);

  /* ---------- shortcuts ---------- */
  const keyList = $$("#shortcuts tr").map(r => [r.cells[0].textContent.trim(), r.cells[1].textContent.trim()]);
  if (!keyList.some(([k]) => /ctrl b/i.test(k))) keyList.splice(1, 0, ["Ctrl B", "Fold or open the side bar"]);
  panels.shortcuts.insertAdjacentHTML("beforeend", `<p class="sub">Shortcuts pause while you type in a box.</p>${toggle("st-keys", "Single-key shortcuts", "Turn these off if keys open pages by accident. Ctrl&nbsp;K always works.")}
    <dl class="st-keys">${keyList.map(([k, t]) => `<div><dt>${k.split(" ").map(x => `<kbd>${esc(x.length === 1 ? x.toUpperCase() : x)}</kbd>`).join(" ")}</dt><dd>${esc(t)}</dd></div>`).join("")}</dl>`);
  PAINT.shortcuts = () => { $("#st-keys").checked = !shortcutsOff.checked; };
  $("#st-keys").addEventListener("change", e => { shortcutsOff.checked = !e.target.checked; shortcutsOff.dispatchEvent(new Event("change")); saved(); });

  /* ---------- help and version ---------- */
  panels.help.insertAdjacentHTML("beforeend", `<h3>Contact</h3><p class="hintline">Tell us what you pressed and what happened. Copy details adds your version and browser, never your posts.</p>
    <div class="row"><a class="ghost" href="${mail("OmniSocial help")}">Email us</a><button type="button" class="ghost" id="st-details">Copy details</button></div>
    <h3 id="st-inst-h" data-words="download home screen phone desktop icon">Install the app</h3><p class="hintline" id="st-inst-say" role="status" tabindex="-1"></p><div class="row" id="st-inst-row"><button type="button" class="btn" id="st-inst">Install app</button>${go("backup", "Open Backup")}</div>
    <h3>Version <span id="st-ver"></span></h3><div class="row"><button type="button" class="ghost" id="st-update">Check for updates</button><span class="meta-text" id="st-update-out" role="status"></span></div><h3>What is new</h3><div id="st-news"><p class="hintline">Loading…</p></div>`);
  async function readVersion() { const r = await fetch("version.json?check=" + Date.now(), { cache: "no-store" }); if (!r.ok) throw new Error(); return r.json(); }
  PAINT.help = () => {
    paintInstall();
    $("#st-ver").textContent = window.OMNISOCIAL_VERSION || "";
    readVersion().then(v => { $("#st-news").innerHTML = `<b>${esc(outShort(v.released) || v.released || "")}</b><p>${esc(String(v.notes || "").replace(/^v\d+:\s*/, ""))}</p>`; }).catch(() => { $("#st-news").innerHTML = `<p class="hintline">${navigator.onLine === false ? "You seem to be offline. Open this page again when you are connected." : "The news could not be loaded. Try again later."}</p>`; });
  };
  $("#st-update").addEventListener("click", async () => {
    const out = $("#st-update-out"); out.textContent = "Checking…";
    try { const v = await readVersion(); out.textContent = String(v.version) === String(window.OMNISOCIAL_VERSION) ? "You have the latest version." : "Version " + v.version + " is ready. Reload the page to get it."; }
    catch { out.textContent = "Could not check. Look at your internet connection."; }
  });
  $("#st-details").addEventListener("click", () => copyText(["OmniSocial " + (window.OMNISOCIAL_VERSION || ""), navigator.userAgent, "Screen " + innerWidth + " x " + innerHeight, "Theme " + document.documentElement.dataset.theme, "Signed in to a server: " + (backend.token ? "yes" : "no")].join("\n"), "Details copied"));

  /* ---------- install the app ---------- */
  /* Chrome and Edge tell the page when they can install it (beforeinstallprompt) and allow one question per offer. Safari has only its own menu,
     and there the installed app keeps its data apart from the browser, so it starts empty. */
  let offer = null, installed = false;
  function installWay() {
    const ua = navigator.userAgent, mac = /Macintosh/.test(ua), phone = /iPhone|iPad|iPod/.test(ua) || (mac && navigator.maxTouchPoints > 1), empty = " It starts empty, so save a backup here first and import it there.";
    if (navigator.standalone === true || ["standalone", "minimal-ui", "window-controls-overlay"].some(m => matchMedia("(display-mode:" + m + ")").matches)) return { say: "You are using the installed app." };
    if (installed) return { say: "OmniSocial is installed. Open it from your home screen or your list of apps." };
    if (offer) return { say: "OmniSocial then has its own icon and window. It shows the same work as this browser.", ask: true };
    if (!window.isSecureContext || !/^https?:$/.test(location.protocol)) return { say: "Open OmniSocial at its https web address to install it. It cannot be installed from here." };
    if (phone) return { say: "In Safari, press Share, then Add to Home Screen." + empty, backup: true };
    if (mac && /Safari\//.test(ua) && !/Chrom|Edg|Firefox/.test(ua)) return { say: "In Safari, choose File, then Add to Dock." + empty, backup: true };
    return { say: "Look for Install app in the menu of Chrome or Edge. It is not there if OmniSocial is installed already." };
  }
  function paintInstall() {
    const w = installWay(), say = $("#st-inst-say"); if (say.textContent !== w.say) say.textContent = w.say;
    $("#st-inst").hidden = !w.ask; $("#st-inst-row [data-go]").hidden = !w.backup; $("#st-inst-row").hidden = !w.ask && !w.backup;
  }
  addEventListener("beforeinstallprompt", e => { e.preventDefault(); offer = e; paintInstall(); });
  addEventListener("appinstalled", () => { offer = null; installed = true; paintInstall(); });
  $("#st-inst").addEventListener("click", async () => {
    const ask = offer; if (!ask) return;
    offer = null;
    try { await ask.prompt(); await ask.userChoice; } catch { /* the browser did not open its window: the text below says where to look */ }
    paintInstall(); if ($("#st-inst").hidden) $("#st-inst-say").focus({ preventScroll: true });
  });

  // A web address is checked and saved when you leave its box. A reload is leaving it too.
  addEventListener("pagehide", () => { const el = document.activeElement; if (el?.matches?.("#st-link,#st-llm-url")) el.dispatchEvent(new Event("change", { bubbles: true })); });

  /* ---------- text boxes with data-pref, and Reset at the end of a page ---------- */
  $$("input[data-pref]:not([type=checkbox]),textarea[data-pref]", shell).forEach(el => {
    autosave(el, v => put(el.dataset.pref, v.trim() === el.dataset.def ? undefined : v.trim() || undefined));
    el.addEventListener("change", () => { if (!el.value.trim() && el.dataset.def) el.value = el.dataset.def; after(el.dataset.pref); paint(current); });
  });
  for (const id in RESET) panels[id].insertAdjacentHTML("beforeend", `<button type="button" class="ghost v-quiet st-reset" data-reset="${id}" hidden>Reset this page</button>`);

  boxAll();
  new MutationObserver(boxAll).observe(main, { childList: true, subtree: true });

  /* ---------- search ---------- */
  /* Every row on every page, read from the page itself, so a new setting is found without a second list. */
  function rows() {
    const off = backend.token ? ".team-off" : ".team-on";
    TABS.forEach(t => { if (!$("#st-part-" + t.id)) part(t.id); });
    return LISTED.flatMap(t => $$(".st-row,.st-toggle,h3,.st-matrix tbody tr,.st-day,#reset-data-btn", panels[t.id]).map(el => {
      const name = $(".flabel,b", el) || el, label = name.textContent.trim(), hid = el.closest("[hidden]");
      return !label || (hid && hid !== panels[t.id]) || el.closest(off + ",article,.st-form,#emp-list") || (el.id === "reset-data-btn" && el.closest(".st-row")) ? null
        : { label, tab: t.label, id: t.id, el, words: ((el.dataset.words || "") + " " + (el.matches("h3") ? el.nextElementSibling?.textContent || "" : el.textContent)).replace(/\s+/g, " ").slice(0, 300) };
    }).filter(Boolean));
  }
  function openAt(r) {
    openSection("settings/" + r.id);
    setTimeout(() => {
      // A list may have been drawn again when its page opened: look the row up by its name.
      const el = r.el.isConnected ? r.el : rows().find(x => x.id === r.id && x.label === r.label)?.el; if (!el) return;
      el.scrollIntoView({ block: "center", behavior: "instant" }); el.classList.add("st-hit"); setTimeout(() => el.classList.remove("st-hit"), 1600);
      const c = el.matches("button") ? el : $("input:not([disabled]),select,textarea,button", el); if (c && !isPhone()) c.focus({ preventScroll: true });
    }, 80);
  }
  const find = $("#st-find"), found = $("#st-found");
  function paintFound() {
    const words = find.value.toLowerCase().split(/\s+/).filter(Boolean), nav = $(".st-nav", shell);
    found.hidden = !words.length; nav.hidden = !!words.length;
    if (!words.length) { found.innerHTML = ""; $("#st-found-n").textContent = ""; return; }
    const pages = LISTED.map(t => ({ label: t.label, tab: "", id: t.id, el: $("h2", panels[t.id]), words: t.desc }));
    const hits = [...pages, ...rows()].map(r => {
      const l = r.label.toLowerCase(), all = (l + " " + r.tab + " " + r.words).toLowerCase();
      return words.every(w => all.includes(w)) ? { r, n: words.every(w => l.includes(w)) ? (l.startsWith(words[0]) ? 0 : 1) : 2 } : null;
    }).filter(Boolean).sort((a, b) => a.n - b.n).slice(0, 12).map(x => x.r);
    found.replaceChildren(...hits.map(r => {
      const b = document.createElement("button"); b.type = "button"; b.className = "st-hitrow";
      const name = document.createElement("span"), where = document.createElement("small"); name.textContent = r.label; where.textContent = r.tab || "Page"; b.append(name, where);
      b.addEventListener("click", () => { find.value = ""; paintFound(); openAt(r); }); return b;
    }));
    if (!hits.length) { const p = document.createElement("p"); p.className = "hintline"; p.textContent = "Nothing found for “" + find.value.trim() + "”."; found.append(p); }
    $("#st-found-n").textContent = hits.length ? plural(hits.length, "setting", "settings") + " found" : "Nothing found";
  }
  find.addEventListener("input", paintFound);
  $(".st-side", shell).addEventListener("keydown", e => {
    const list = $$("button", found), i = list.indexOf(document.activeElement);
    if (e.key === "Escape" && find.value) { e.preventDefault(); e.stopPropagation(); find.value = ""; paintFound(); find.focus(); }
    else if (e.key === "Enter" && e.target === find && list[0]) { e.preventDefault(); list[0].click(); }
    else if (list.length && (e.key === "ArrowDown" || (e.key === "ArrowUp" && i >= 0))) { e.preventDefault(); (e.key === "ArrowUp" && !i ? find : list[Math.max(0, Math.min(list.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))]).focus(); }
  });

  /* ---------- start ---------- */
  const active = () => sec.classList.contains("active");
  function apply() { applyLook(); WS?.paintColor(); paintPhoto(); paintEndings(); checkWords(); paintStages(); paintChannel(); AFTER.money(); document.dispatchEvent(new Event("sm-profile-change")); window.__renderSlotHint?.(); if (active()) paint(current); }
  window.OmniSettings = {
    tabs: LISTED.map(({ id, label, desc }) => ({ id, label, desc })), saved, apply, fillNewPost,
    postDefaults: () => ({ platform: postPrefs().platform || "", type: postPrefs().type || "post", comment: postPrefs().comment || "", status: postPrefs().status || "" }),
    rows, openAt, look() { applyLook(); if (active()) paint(current); },
    refresh() { if (active()) paint(current); }
  };
  apply(); paintOnline(); renderEmployees();
  if (!editId && !draftHasContent(collectComposerDraft())) fillNewPost();
  if (calView !== "month") setCalView(calView);
  if ([0, 7].includes(at("look.range"))) setAnalyticsRange(at("look.range"));
  if (active()) enter();
  /* After a reload the page is open before the scripts below this one are there: brand.js and the parts of others draw now */
  document.addEventListener("DOMContentLoaded", () => { if (active()) { paint(current); part(current); } });
  offerUndo();
})();
