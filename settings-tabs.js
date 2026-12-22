/* Settings: one page of settings at a time, each with its own address (#settings/backup).
   Everything chosen here is saved in the sm-prefs object, so Export, Import and Clear cover it. */
(() => {
  "use strict";
  const sec = document.getElementById("s-settings");
  if (!sec) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const icon = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

  const TABS = [
    { id: "profile", label: "Profile", desc: "Your name, role and photo", icon: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>' },
    { id: "appearance", label: "Appearance", desc: "Theme, text size, movement", icon: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor"/>' },
    { id: "time", label: "Time and dates", desc: "Time zone, clock, first weekday", icon: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>' },
    { id: "notifications", label: "Notifications", desc: "The bell, alerts, quiet hours", icon: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7"/><path d="M10 20a2 2 0 0 0 4 0"/>' },
    { id: "posts", label: "New posts", desc: "What a new post starts with", gap: true, icon: '<path d="M12 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-6"/><path d="M18 3l3 3-8 8H10v-3z"/>' },
    { id: "queue", label: "Queue times", desc: "When posts go out each day", icon: '<path d="M4 6h10M4 12h7M4 18h6"/><circle cx="17" cy="15" r="4.5"/><path d="M17 13v2l1.2 1"/>' },
    { id: "ai", label: "AI replies", desc: "Model, tone and saved answers", icon: '<path d="M4 5h16v11H9l-5 4z"/><path d="M12 8v5M9.5 10.5h5"/>' },
    { id: "connections", label: "Connections", desc: "Accounts, WhatsApp, AI apps", gap: true, icon: '<path d="M9 15 15 9"/><path d="M11 6l2-2a4 4 0 0 1 6 6l-2 2M13 18l-2 2a4 4 0 0 1-6-6l2-2"/>' },
    { id: "login", label: "Server login", desc: "Optional, for online teams", icon: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>' },
    { id: "backup", label: "Backup", desc: "Save your work or bring it back", gap: true, icon: '<path d="M12 3v11M8 10l4 4 4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>' },
    { id: "data", label: "Privacy and data", desc: "What is saved, and clearing it", icon: '<path d="M12 3 4 6v6c0 5 3.4 8 8 9 4.6-1 8-4 8-9V6z"/>' },
    { id: "plan", label: "Plan", desc: "What you have today", icon: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18"/>' },
    { id: "shortcuts", label: "Shortcuts", desc: "Faster on a keyboard", gap: true, icon: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>' },
    { id: "help", label: "Help and version", desc: "Guides, contact, what is new", icon: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01"/>' }
  ];
  const initials = n => (n.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join("") || "Me").toUpperCase();
  const has = id => TABS.some(t => t.id === id);
  const isPhone = () => matchMedia("(max-width:760px)").matches || document.documentElement.classList.contains("phone-shell");

  /* ---------- saving ---------- */
  const saved = (ok = true, words = "Saved") => { if (ok !== false) toast(words); return ok !== false; };
  const save = (patch, words) => saved(store.set("sm-prefs", { ...appPrefs(), ...patch }), words);
  /* Text saves shortly after typing stops, so closing the tab does not lose it. The message shows once, when the box is left. */
  function autosave(el, write) {
    let timer = 0, dirty = false, failed = false;
    const run = () => { clearTimeout(timer); timer = 0; dirty = true; failed = write(el.value) === false; };
    el.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(run, 500); });
    el.addEventListener("change", () => { if (timer) run(); if (dirty && !failed) saved(); dirty = false; });
  }
  const setPrefs = patch => store.set("sm-prefs", { ...appPrefs(), ...patch });
  /* A group of buttons where one is chosen. */
  const segHTML = (label, name, options) => `<div class="seg" role="group" aria-label="${esc(label)}">${options.map(([v, t]) => `<button type="button" class="chipbtn" data-${name}="${esc(v)}" aria-pressed="false">${esc(t)}</button>`).join("")}</div>`;
  const paintSeg = (name, value) => $$(`[data-${name}]`, sec).forEach(b => b.setAttribute("aria-pressed", String(b.getAttribute("data-" + name) === String(value))));
  const row = (label, control, hint = "", forId = "") => `<div class="st-row"><div class="st-what">${forId ? `<label class="flabel" for="${forId}">${label}</label>` : `<span class="flabel">${label}</span>`}${hint ? `<p class="hintline">${hint}</p>` : ""}</div><div class="st-ctl">${control}</div></div>`;
  const toggle = (id, title, text) => `<label class="wt-toggle st-toggle"><span><b>${title}</b><span class="hintline">${text}</span></span><input type="checkbox" id="${id}"></label>`;
  const go = (tab, words, cls = "ghost") => `<button type="button" class="${cls}" data-go="${tab}">${words}</button>`;

  /* ---------- the page: a list on the left, one open panel on the right ---------- */
  const shell = document.createElement("div");
  shell.className = "st-shell";
  shell.innerHTML = `<div class="st-nav" role="tablist" aria-orientation="vertical" aria-label="Settings">${TABS.map(t =>
    `<button type="button" role="tab" class="st-tab${t.gap ? " gap" : ""}" id="st-tab-${t.id}" data-tab="${t.id}" aria-controls="st-panel-${t.id}" aria-selected="false" tabindex="-1">${icon(t.icon)}<span class="st-tx"><b>${t.label}</b><span>${t.desc}</span></span><svg class="st-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>`).join("")}</div>
    <div class="st-main"><button type="button" class="ghost st-back">${icon('<path d="m15 6-6 6 6 6"/>')}All settings</button></div>`;
  const main = $(".st-main", shell), panels = {};
  for (const t of TABS) {
    let p = $(`[data-set="${t.id}"]`, sec);
    if (!p) { p = document.createElement("div"); p.dataset.set = t.id; }
    if (!$("h2", p)) p.insertAdjacentHTML("afterbegin", `<h2 class="sectitle">${t.label}</h2>`);
    p.id = "st-panel-" + t.id; p.classList.add("st-panel");
    p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", "st-tab-" + t.id);
    p.hidden = true; panels[t.id] = p; main.append(p);
  }
  sec.append(shell);
  // Other parts of the app add their own block to the end of Settings (the sample data card does).
  const adopt = () => [...sec.children].forEach(el => { if (el !== shell && !el.matches(".pagetitle,.sub,script,template")) panels.data.append(el); });
  new MutationObserver(adopt).observe(sec, { childList: true });

  let current = "";
  const PAINT = {};
  function show(id, { focus = false, list = false } = {}) {
    if (!has(id)) id = "profile";
    const changed = current !== id;
    current = id;
    sec.classList.toggle("st-open", !list);
    for (const t of TABS) {
      const on = t.id === id, b = $("#st-tab-" + t.id);
      b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1;
      panels[t.id].hidden = !on;
    }
    PAINT[id]?.();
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
  shell.addEventListener("click", e => {
    const tab = e.target.closest(".st-tab"), to = e.target.closest("[data-go]");
    if (tab) return show(tab.dataset.tab, { focus: isPhone() });
    if (to) return openSection(has(to.dataset.go) ? "settings/" + to.dataset.go : to.dataset.go);
    if (e.target.closest(".st-back")) { show(current, { list: true }); $("#st-tab-" + current).focus({ preventScroll: true }); $("#st-tab-" + current).scrollIntoView({ block: "nearest" }); }
  });
  $(".st-nav", shell).addEventListener("keydown", e => {
    const i = TABS.findIndex(t => t.id === e.target.closest(".st-tab")?.dataset.tab);
    if (i < 0) return;
    const n = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: TABS.length - 1 }[e.key];
    if (n === undefined) return;
    e.preventDefault();
    const next = TABS[(n + TABS.length) % TABS.length];
    if (!isPhone()) show(next.id);
    $("#st-tab-" + next.id).focus({ preventScroll: isPhone() ? false : true });
  });
  // Notices on other pages say "Open Settings" when a login is needed: take the person to the login itself.
  document.addEventListener("click", e => {
    const a = e.target.closest?.('a[href="#settings"]');
    if (a) { e.preventDefault(); openSettings(true); }
  });
  document.getElementById("conn-login")?.setAttribute("data-args", '["settings/login"]');

  /* ---------- profile ---------- */
  panels.profile.insertAdjacentHTML("beforeend", `<p class="sub">Shown in your profile menu in this browser.</p>
    <div class="st-row"><div class="st-photo" id="st-photo" aria-hidden="true"></div><div class="st-ctl"><label class="ghost filelabel2">Choose photo<input type="file" id="st-photo-file" class="sr-file0" accept="image/png,image/jpeg,image/webp" aria-label="Choose a profile photo"></label><button type="button" class="ghost" id="st-photo-del">Remove photo</button></div></div>
    ${row("Name", '<input id="wt-set-name" maxlength="60" autocomplete="name" placeholder="Your name">', "", "wt-set-name")}
    ${row("Role", '<input id="wt-set-role" maxlength="80" autocomplete="organization-title" placeholder="What you do">', "", "wt-set-role")}`);
  const photo = () => { const s = appPrefs().photo?.src; return typeof s === "string" && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s) ? s : ""; };
  function paintPhoto() {
    const src = photo(), root = document.documentElement, name = store.get("sm-profile-name", "") || "";
    root.classList.toggle("has-photo", !!src);
    if (src) root.style.setProperty("--me-photo", `url("${src}")`); else root.style.removeProperty("--me-photo");
    $("#st-photo").textContent = name ? initials(name) : "Me";
    $("#st-photo-del").hidden = !src;
  }
  PAINT.profile = () => { $("#wt-set-name").value = store.get("sm-profile-name", "") || ""; $("#wt-set-role").value = appPrefs().role || ""; paintPhoto(); };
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
      c.getContext("2d").drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 128, 128);
      if (save({ photo: { src: c.toDataURL("image/jpeg", .86) } }, "Photo saved")) paintPhoto();
    } catch { toast("This photo could not be read. Try another one"); }
  });
  $("#st-photo-del").addEventListener("click", () => {
    const old = appPrefs().photo;
    if (!setPrefs({ photo: undefined })) return;
    paintPhoto(); toast("Photo removed", () => { setPrefs({ photo: old }); paintPhoto(); });
  });

  /* ---------- appearance ---------- */
  panels.appearance.insertAdjacentHTML("beforeend",
    row("Text size", segHTML("Text size", "textsize", [["", "Normal"], ["large", "Large"], ["xl", "Extra large"]]), "Makes the words and buttons on every page bigger.")
    + toggle("st-calm", "Less movement", "Pages, menus and lists change without sliding or fading."));
  function applyLook() {
    const look = appPrefs().look || {}, root = document.documentElement;
    if (["large", "xl"].includes(look.text)) root.dataset.text = look.text; else delete root.dataset.text;
    if (look.calm) root.dataset.motion = "less"; else delete root.dataset.motion;
    if (look.theme === "system") {
      const want = nativeMatch("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      if (root.dataset.theme !== want) { root.dataset.theme = want; try { saveOmniTheme(want); } catch { /* storage is full or blocked */ } paintTheme(); }
    }
    syncThemeSeg();
  }
  const nativeMatch = window.matchMedia.bind(window);
  // The app asks the browser whether to move things. "Less movement" answers for the device.
  window.matchMedia = q => {
    const m = nativeMatch(q);
    if (!appPrefs().look?.calm || !/prefers-reduced-motion/.test(q)) return m;
    const none = () => {};
    return { matches: /:\s*reduce\s*\)/.test(q), media: q, onchange: null, addEventListener: none, removeEventListener: none, addListener: none, removeListener: none };
  };
  nativeMatch("(prefers-color-scheme: dark)").addEventListener("change", applyLook);
  PAINT.appearance = () => { const look = appPrefs().look || {}; paintSeg("textsize", look.text || ""); $("#st-calm").checked = !!look.calm; syncThemeSeg(); };
  panels.appearance.addEventListener("click", e => {
    const b = e.target.closest("[data-textsize]"); if (!b) return;
    if (save({ look: { ...appPrefs().look, text: b.dataset.textsize } })) { applyLook(); PAINT.appearance(); }
  });
  $("#st-calm").addEventListener("change", e => { if (save({ look: { ...appPrefs().look, calm: e.target.checked } })) applyLook(); PAINT.appearance(); });

  /* ---------- time and dates ---------- */
  $("#set-tz").closest(".st-row").insertAdjacentHTML("beforeend", '<p class="hintline">You can still change it on each post.</p>');
  panels.time.insertAdjacentHTML("beforeend",
    row("Clock", segHTML("Clock", "clock", [["24", "24-hour"], ["12", "12-hour"]]), '<span id="st-clock-eg"></span>')
    + row("Week starts on", segHTML("Week starts on", "week", [["1", "Monday"], ["0", "Sunday"], ["6", "Saturday"]]), "Used by the calendar and the date picker.")
    + '<p class="hintline">Follow-ups and reports count days in Pakistan time.</p>');
  PAINT.time = () => {
    paintSettingsExtras();
    const t = appPrefs().time || {};
    paintSeg("clock", t.clock === "12" ? "12" : "24"); paintSeg("week", weekStartDay());
    $("#st-clock-eg").textContent = "A post at " + clockText("14:30") + ". Boxes where you type a time follow your browser.";
  };
  panels.time.addEventListener("click", e => {
    const c = e.target.closest("[data-clock]"), w = e.target.closest("[data-week]"); if (!c && !w) return;
    const time = { ...appPrefs().time }; if (c) time.clock = c.dataset.clock; if (w) time.week = +w.dataset.week;
    if (save({ time })) { window.__renderSlotHint?.(); renderPosts(); renderCal(); renderPreview(); }
    PAINT.time();
  });
  // Message times on every page are written by the browser, so the chosen clock is set in one place.
  for (const name of ["toLocaleTimeString", "toLocaleString"]) {
    const native = Date.prototype[name];
    Date.prototype[name] = function (locale, o) {
      const asks = name === "toLocaleTimeString" || !o || o.timeStyle || o.hour;
      return native.call(this, locale, asks && !o?.hourCycle && o?.hour12 === undefined ? { ...o, hourCycle: appPrefs().time?.clock === "12" ? "h12" : "h23" } : o);
    };
  }

  /* ---------- notifications ---------- */
  const KINDS = [["messages", "New messages", "Direct messages and WhatsApp"], ["comments", "New comments", "Comments you haven’t answered"],
    ["followups", "Follow-ups due", "Brand outreach and WhatsApp"], ["posts", "Posts ready or late", "From your queue"], ["tokens", "Accounts to connect again", "When a connection runs out"], ["backup", "Backup reminders", "When it is time to export a backup"]];
  $("h2", panels.notifications).insertAdjacentHTML("afterend", `<h3>The bell</h3><div class="st-card" id="wt-set-notifprefs">${KINDS.map(([k, t, d]) =>
    `<label class="wt-toggle st-toggle"><span><b>${t}</b><span class="hintline">${d}</span></span><input type="checkbox" data-bell="${k}"></label>`).join("")}</div><h3>Alerts</h3>
    <p class="hintline">Once a day, while OmniSocial is open in a tab: late posts, follow-ups due and accounts to connect again. Kinds you switched off above stay quiet here too.</p>`);
  $("#notify-row").insertAdjacentHTML("afterend", `${toggle("st-alerts", "Show alerts", "Turn this off to keep the permission but stay quiet.")}
    <div class="st-row" id="st-test-row"><span class="flabel">Check that it works</span><div class="st-ctl"><button type="button" class="ghost" id="st-test">Send a test alert</button></div></div>
    ${toggle("st-quiet", "Quiet hours", "No alerts between these times. The bell keeps counting.")}
    <div class="st-row" id="st-quiet-times"><span class="flabel">From and to</span><div class="st-ctl"><input type="time" id="st-quiet-from" aria-label="Quiet hours start"><span>to</span><input type="time" id="st-quiet-to" aria-label="Quiet hours end"></div></div>`);
  PAINT.notifications = () => {
    const p = appPrefs(), perm = "Notification" in window ? Notification.permission : "none";
    $$("[data-bell]", sec).forEach(i => { i.checked = !p.mute?.[i.dataset.bell]; });
    $("#notify-state").textContent = { granted: "Allowed", denied: "Blocked. Allow notifications for this site in your browser, then reload.", none: "This browser cannot show alerts.", default: "" }[perm];
    $("#notify-on").hidden = perm !== "default";
    for (const id of ["st-alerts", "st-quiet"]) $("#" + id).closest("label").hidden = perm !== "granted";
    $("#st-test-row").hidden = perm !== "granted";
    $("#st-alerts").checked = p.reminders !== false;
    $("#st-quiet").checked = !!p.quiet?.on;
    $("#st-quiet-times").hidden = perm !== "granted" || !p.quiet?.on;
    $("#st-quiet-from").value = p.quiet?.from || "22:00"; $("#st-quiet-to").value = p.quiet?.to || "08:00";
  };
  const saveQuiet = () => {
    const from = $("#st-quiet-from").value, to = $("#st-quiet-to").value;
    if (!from || !to) { PAINT.notifications(); return toast("Choose both a start and an end time"); }
    save({ quiet: { on: $("#st-quiet").checked, from, to } }); PAINT.notifications();
  };
  panels.notifications.addEventListener("change", e => {
    const k = e.target.dataset.bell;
    if (k) { const mute = { ...appPrefs().mute }; if (e.target.checked) delete mute[k]; else mute[k] = true; if (!save({ mute })) PAINT.notifications(); return paintNotifBadge(); }
    if (e.target.id === "st-alerts") return void save({ reminders: e.target.checked });
    if (/^st-quiet/.test(e.target.id)) saveQuiet();
  });
  $("#st-test").addEventListener("click", () => { showAlert("This is how an alert looks."); toast("Test alert sent. If you see nothing, check notifications in your device settings"); });

  /* ---------- new posts ---------- */
  panels.posts.insertAdjacentHTML("beforeend", `<p class="sub">Every new post starts with these. You can still change them on each post.</p>
    ${row("Platform", '<select id="st-platform"></select>', "", "st-platform")}
    ${row("Post type", '<select id="st-type"></select>', "", "st-type")}
    ${row("First comment", '<textarea id="st-comment" rows="2" maxlength="1000" spellcheck="false" placeholder="#yourbrand #yourcity"></textarea>', "Hashtags fit well here.", "st-comment")}
    <h3>Ready-made endings</h3><p class="hintline">These show as buttons under the caption in Write a post. One tap adds the text to the end.</p>
    ${row("Your link", '<input id="st-link" type="url" inputmode="url" autocapitalize="off" spellcheck="false" maxlength="500" placeholder="https://your-site.com"><p class="field-error" id="st-link-err" role="alert"></p>', "", "st-link")}
    <div class="list" id="st-signs"></div>
    <form class="st-form" id="st-sign-form"><input type="hidden" id="st-sign-id"><div class="field"><label class="flabel" for="st-sign-name">Name of the ending</label><input id="st-sign-name" maxlength="40" required placeholder="Booking line"></div>
      <div class="field"><label class="flabel" for="st-sign-body">Text</label><textarea id="st-sign-body" rows="2" maxlength="1000" required placeholder="Want this for your brand? Send us a message."></textarea></div>
      <div class="row"><button type="submit" class="btn" id="st-sign-save">Add ending</button><button type="button" class="ghost" id="st-sign-cancel" hidden>Cancel</button></div></form>`);
  const signs = () => { const v = store.get("sm-signatures", []); return Array.isArray(v) ? v.filter(x => x && typeof x === "object" && x.body) : []; };
  const postPrefs = () => { const v = appPrefs().post; return v && typeof v === "object" ? v : {}; };
  const setPost = patch => {
    const blank = !editId && !draftHasContent(collectComposerDraft()); // asked before the change, while the old starting values still count as empty
    const ok = setPrefs({ post: { ...postPrefs(), ...patch } });
    if (ok && blank) { $("#p-type").value = "post"; $("#p-comment").value = ""; fillNewPost(); }
    return ok;
  };
  function fillNewPost() {
    const d = postPrefs(), plat = $("#p-platform"), type = $("#p-type"), offers = (s, v) => v && [...s.options].some(o => o.value === v);
    if (offers(plat, d.platform) && plat.value !== d.platform) { plat.value = d.platform; previewPlatform = null; renderAccountSelect(); renderPlatformChips(); window.__renderCross?.(); }
    if (offers(type, d.type)) type.value = d.type;
    if (d.comment) $("#p-comment").value = d.comment;
    window.__paintCommentCount?.(); updateCount(); renderPreview();
  }
  function paintSigns() {
    $("#st-signs").innerHTML = signs().map(s => `<div class="item"><div class="main"><div class="title">${esc(s.name || "Ending")}</div><div class="desc">${esc(s.body)}</div></div>
      <div class="acts"><button type="button" class="ghost small" data-sign-edit="${esc(s.id)}" aria-label="Edit ${esc(s.name || "ending")}">Edit</button><button type="button" class="ghost small danger" data-sign-del="${esc(s.id)}" aria-label="Delete ${esc(s.name || "ending")}">Delete</button></div></div>`).join("")
      || '<div class="empty">No endings yet. Add a sign-off or a booking line below and it becomes a button in Write a post.</div>';
    paintEndings();
  }
  /* The buttons under the caption */
  function paintEndings() {
    let box = $("#st-endings");
    const list = signs().map(s => [s.name || "Ending", s.body]);
    if (postPrefs().link) list.push(["My link", postPrefs().link]);
    if (!box) { box = document.createElement("div"); box.id = "st-endings"; box.className = "chips"; box.setAttribute("role", "group"); box.setAttribute("aria-label", "Add to the end of the caption"); $("#p-bar-wrap").after(box); }
    box.hidden = !list.length;
    box.innerHTML = list.map(([n, t]) => `<button type="button" class="chipbtn" data-t="${esc(t)}">+ ${esc(n)}</button>`).join("");
  }
  document.addEventListener("click", e => {
    const b = e.target.closest?.("#st-endings [data-t]"); if (!b) return;
    const box = $("#p-text"), text = b.dataset.t;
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
    paintSigns();
  };
  $("#st-platform").addEventListener("change", e => saved(setPost({ platform: e.target.value })));
  $("#st-type").addEventListener("change", e => saved(setPost({ type: e.target.value === "post" ? "" : e.target.value })));
  autosave($("#st-comment"), v => setPost({ comment: v.trim() }));
  $("#st-link").addEventListener("change", e => {
    const raw = e.target.value.trim(), url = raw && safeUrl(/^https?:/i.test(raw) ? raw : "https://" + raw), ok = !raw || (url && /\.[a-z]{2,}/i.test(url));
    $("#st-link-err").textContent = ok ? "" : "Enter a full web address, such as https://your-site.com. It was not saved.";
    if (!ok) return;
    e.target.value = url || ""; saved(setPrefs({ post: { ...postPrefs(), link: url || "" } })); paintEndings();
  });
  const resetSign = () => { $("#st-sign-form").reset(); $("#st-sign-id").value = ""; $("#st-sign-save").textContent = "Add ending"; $("#st-sign-cancel").hidden = true; };
  $("#st-sign-cancel").addEventListener("click", resetSign);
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
      $("#st-sign-id").value = s.id; $("#st-sign-name").value = s.name || ""; $("#st-sign-body").value = s.body;
      $("#st-sign-save").textContent = "Save ending"; $("#st-sign-cancel").hidden = false; $("#st-sign-body").focus();
    }
    if (del && store.set("sm-signatures", before.filter(x => x.id !== del.dataset.signDel))) {
      resetSign(); paintSigns(); toast("Ending deleted", () => { store.set("sm-signatures", before); paintSigns(); });
    }
  });

  /* ---------- queue times ---------- */
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  $("h2", panels.queue).insertAdjacentHTML("afterend", `<p class="sub">Use next queue slot in Write a post, and Next slot in the calendar, pick the first free time from here.</p>
    ${toggle("st-byday", "Different times on each weekday", "Leave a day empty if you do not post on it.")}<div id="st-days"></div>`);
  const baseTimes = () => cleanSlots29(store.get("sm-queue-slots", null));
  const queuePrefs = () => { const v = appPrefs().queue; return v && typeof v === "object" ? v : {}; };
  const dayTimes = d => { const own = queuePrefs().days?.[d]; return Array.isArray(own) ? own.filter(validTime) : baseTimes(); };
  function paintQueue() {
    const by = !!queuePrefs().byDay, order = weekOrder([1, 2, 3, 4, 5, 6, 0]);
    $("#st-byday").checked = by;
    const group = (key, title, times) => `<div class="st-day" data-day="${key}"><b>${title}</b><div class="st-times">${times.map((t, i) => `<span class="st-time"><input type="time" value="${esc(t)}" aria-label="${title}, time ${i + 1}"><button type="button" class="plain" data-time-del aria-label="Remove ${esc(clockText(t))}, ${title}">&times;</button></span>`).join("")
      || '<span class="hintline">No posts on this day</span>'}<button type="button" class="ghost small" data-time-add>Add time</button>${by ? '<button type="button" class="plain" data-time-copy>Copy to every day</button>' : ""}</div></div>`;
    $("#st-days").innerHTML = by ? order.map(d => group(d, DAYS[d], dayTimes(d))).join("") : group("all", "Every day", baseTimes());
    window.__renderSlotHint?.(); paintSlotTimes();
  }
  PAINT.queue = paintQueue;
  const readDay = box => [...new Set($$("input", box).map(i => i.value).filter(validTime))].sort();
  function saveDay(key, times, words) {
    const ok = key === "all" ? store.set("sm-queue-slots", times) : setPrefs({ queue: { ...queuePrefs(), days: { ...queuePrefs().days, [key]: times } } });
    return saved(ok, words);
  }
  $("#st-byday").addEventListener("change", e => {
    const q = queuePrefs(), days = { ...q.days };
    if (e.target.checked) for (let d = 0; d < 7; d++) if (!Array.isArray(days[d])) days[d] = baseTimes();
    save({ queue: { byDay: e.target.checked, days } }); paintQueue();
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
      if (saveDay(key, times.filter(t => t !== gone))) { paintQueue(); toast(clockText(gone) + " removed", () => { saveDay(key, times); paintQueue(); }); }
    } else if (e.target.closest("[data-time-copy]")) {
      const before = queuePrefs();
      if (setPrefs({ queue: { byDay: true, days: Object.fromEntries(DAYS.map((_, d) => [d, times])) } })) { paintQueue(); toast(DAYS[key] + " copied to every day", () => { setPrefs({ queue: before }); paintQueue(); }); }
    }
  });

  /* ---------- AI replies ---------- */
  const AI_URL = "http://localhost:11434/v1", AI_MODEL = "llama3.2:3b";
  panels.ai.insertAdjacentHTML("beforeend", `<p class="sub">Used by Reply with AI. It only writes a suggestion. You read it and send it yourself.</p>
    <h3>Who writes the reply</h3>
    <div class="st-card">${[["local", "Built-in rules", "Works right away. Uses your saved replies and the answers below."], ["ollama", "AI model on this computer", "Free and private. Needs the Ollama app, which runs the model on your own machine."]].map(([v, t, d]) =>
      `<label class="wt-toggle st-toggle"><span><b>${t}</b><span class="hintline">${d}</span></span><input type="radio" name="st-llm" value="${v}"></label>`).join("")}</div>
    <div id="st-ollama"><ol class="st-steps"><li>Install Ollama from <a href="https://ollama.com" target="_blank" rel="noopener noreferrer">ollama.com</a> and open it.</li><li>Run <code id="st-pull"></code> once to download the model. <button type="button" class="plain" id="st-pull-copy">Copy</button></li><li>Test the connection here.</li></ol>
      ${row("Address", `<input id="st-llm-url" type="url" inputmode="url" autocapitalize="off" spellcheck="false" placeholder="${AI_URL}"><p class="field-error" id="st-llm-err" role="alert"></p>`, "Leave this as it is unless you changed it in Ollama.", "st-llm-url")}
      ${row("Model", '<input id="st-llm-model" list="st-llm-models" autocapitalize="off" spellcheck="false"><datalist id="st-llm-models"></datalist>', "", "st-llm-model")}
      <div class="row"><button type="button" class="btn" id="st-llm-test">Test connection</button></div><div class="st-result" id="st-llm-out" role="status"></div></div>
    ${row("Tone", '<input id="st-tone" maxlength="200" placeholder="Helpful, direct, plain English">', "How the AI model should sound. Built-in rules do not use it.", "st-tone")}
    <h3>Answers to common questions</h3>
    ${toggle("st-usefaq", "Use these in Reply with AI", "When a customer’s message has one of the words, your own answer is suggested.")}
    <div class="list" id="st-faqs"></div>
    <form class="st-form" id="st-faq-form"><input type="hidden" id="st-faq-id"><div class="field"><label class="flabel" for="st-faq-words">Words to look for</label><input id="st-faq-words" maxlength="200" required placeholder="price, cost, package"></div>
      <div class="field"><label class="flabel" for="st-faq-answer">Your answer</label><textarea id="st-faq-answer" rows="2" maxlength="1000" required placeholder="Our packages start at..."></textarea></div>
      <div class="row"><button type="submit" class="btn" id="st-faq-save">Add answer</button><button type="button" class="ghost" id="st-faq-cancel" hidden>Cancel</button></div></form>`);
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
    $("#st-faqs").innerHTML = faqs().map(f => `<div class="item"><div class="main"><div class="title">${esc(f.keywords || "No words yet")}</div><div class="desc">${esc(f.answer)}</div></div>
      <div class="acts"><button type="button" class="ghost small" data-faq-edit="${esc(f.id)}" aria-label="Edit answer for ${esc(f.keywords || "")}">Edit</button><button type="button" class="ghost small danger" data-faq-del="${esc(f.id)}" aria-label="Delete answer for ${esc(f.keywords || "")}">Delete</button></div></div>`).join("")
      || '<div class="empty">No answers yet. Add the question you get most, such as your price.</div>';
  }
  PAINT.ai = () => {
    const c = llm();
    $$('[name="st-llm"]', sec).forEach(r => { r.checked = r.value === c.provider; });
    $("#st-ollama").hidden = c.provider !== "ollama";
    $("#st-llm-url").value = c.ollamaUrl; $("#st-llm-model").value = c.ollamaModel; $("#st-pull").textContent = "ollama pull " + c.ollamaModel;
    $("#st-tone").value = aiConf().tone || ""; $("#st-usefaq").checked = !!appPrefs().ai?.faqs;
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
  autosave($("#st-tone"), v => setAi({ tone: v.trim() }));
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
      const text = String((await chat.json())?.choices?.[0]?.message?.content || "").trim();
      if (!chat.ok || !text) throw new Error("empty");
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
  const resetFaq = () => { $("#st-faq-form").reset(); $("#st-faq-id").value = ""; $("#st-faq-save").textContent = "Add answer"; $("#st-faq-cancel").hidden = true; };
  $("#st-faq-cancel").addEventListener("click", resetFaq);
  $("#st-faq-form").addEventListener("submit", e => {
    e.preventDefault();
    const id = $("#st-faq-id").value, keywords = $("#st-faq-words").value.split(",").map(x => x.trim().toLowerCase()).filter(Boolean).join(", "), answer = $("#st-faq-answer").value.trim(), list = faqs();
    if (!keywords || !answer) return toast("Enter the words and your answer");
    if (!id && list.length >= 50) return toast("You have 50 answers. Delete one first");
    const next = id ? list.map(f => String(f.id) === id ? { ...f, keywords, answer } : f) : [...list, { id: "faq-" + uid(), keywords, answer }];
    if (!setAi({ faqs: next })) return;
    if (!id && !list.length && appPrefs().ai?.faqs === undefined) setPrefs({ ai: { ...appPrefs().ai, faqs: true } }); // the first own answer is meant to be used
    resetFaq(); PAINT.ai(); saved(true, id ? "Answer saved" : "Answer added");
  });
  $("#st-faqs").addEventListener("click", e => {
    const ed = e.target.closest("[data-faq-edit]"), del = e.target.closest("[data-faq-del]"), before = faqs();
    if (ed) {
      const f = before.find(x => String(x.id) === ed.dataset.faqEdit); if (!f) return;
      $("#st-faq-id").value = f.id; $("#st-faq-words").value = f.keywords; $("#st-faq-answer").value = f.answer;
      $("#st-faq-save").textContent = "Save answer"; $("#st-faq-cancel").hidden = false; $("#st-faq-answer").focus();
    }
    if (del && setAi({ faqs: before.filter(x => String(x.id) !== del.dataset.faqDel) })) {
      resetFaq(); paintFaqs(); toast("Answer deleted", () => { setAi({ faqs: before }); paintFaqs(); });
    }
  });
  /* Reply with AI reads the person's own answers as one more saved reply. */
  function faqFor(messages) {
    const list = (Array.isArray(messages) ? messages : []).filter(m => m && m.body); let i = list.length;
    while (i > 0 && list[i - 1].direction === "inbound") i--;
    const said = " " + list.slice(i).map(m => m.body).join(" ").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ") + " ";
    for (const f of faqs()) for (const w of String(f.keywords || "").toLowerCase().split(",")) {
      const word = w.replace(/[^\p{L}\p{N}]+/gu, " ").trim();
      if (word && said.includes(" " + word + " ")) return { word, answer: f.answer };
    }
    return null;
  }
  if (window.OmniReplyAI?.suggest) {
    const own = window.OmniReplyAI.suggest;
    window.OmniReplyAI = { ...window.OmniReplyAI, suggest: async (a = {}) => {
      const hit = appPrefs().ai?.faqs ? faqFor(a.messages) : null;
      if (!hit) return own(a);
      const out = await own({ ...a, savedReplies: [...(a.savedReplies || []), { title: hit.word, body: hit.answer }] });
      // Very short words such as "fee" are skipped by the saved reply match.
      return out.source === "rules" && /^Suggested reply\./.test(out.note || "") ? { ...out, text: hit.answer, note: "Written from your answer for “" + hit.word + "”. Check it before you save." } : out;
    } };
  }

  /* ---------- connections ---------- */
  panels.connections.insertAdjacentHTML("beforeend", `<p class="sub">What OmniSocial can reach right now.</p><div class="st-card" id="st-conn"></div>
    <div id="wt-set-agent"><h3>Let your AI app use OmniSocial (MCP)</h3><p class="hintline" id="wt-mcp-note"></p>
      <div class="team-on">${row("MCP address", '<input id="wt-mcp-url" readonly>', "", "wt-mcp-url")}</div>
      <div class="row"><button type="button" class="ghost" id="wt-mcp-copy">Copy setup text</button><button type="button" class="ghost team-off" data-go="login">Open Server login</button></div></div>`);
  PAINT.connections = () => {
    const on = !!(backend.token && backend.url), live = connections.filter(c => c.status === "connected").length, again = connections.filter(c => c.status === "reconnect_needed" || c.expiry_state === "expiring_soon").length;
    const wa = store.get("sm-whatsapp-url", ""), ai = llm();
    const line = (title, text, ok, to, words) => `<div class="st-row"><div class="st-what"><b><i class="st-dot${ok ? " on" : ""}" aria-hidden="true"></i>${title}</b><p class="hintline">${esc(text)}</p></div><div class="st-ctl">${go(to, words)}</div></div>`;
    $("#st-conn").innerHTML =
      line("Social accounts", live ? plural(live, "account", "accounts") + " connected" + (again ? ", " + again + " to connect again" : "") : "None connected. You copy a post and publish it yourself.", live, "accounts", "Open accounts")
      + line("WhatsApp", wa ? "Uses " + wa : "Not set up. Chats you add yourself still work.", !!wa, "whatsapp", "Open WhatsApp")
      + line("AI model", ai.provider === "ollama" ? ai.ollamaModel + " on this computer. Test it to be sure." : "Built-in rules, no model.", ai.provider === "ollama", "ai", "Open AI replies")
      + line("Server", on ? "Signed in as " + (backend.email || "your account") : "Not signed in. Everything stays in this browser.", on, "login", on ? "Open account" : "Open login");
    $("#wt-mcp-url").value = on ? String(backend.url).replace(/\/+$/, "") + "/api/mcp" : "";
    $("#wt-mcp-copy").hidden = !on;
    $("#wt-mcp-note").textContent = on ? "Paste the setup text into your AI app and put your server API key in place of YOUR_API_KEY." : "An AI app such as Claude can read your queue and write drafts through your server. It needs a server login first.";
  };
  $("#wt-mcp-copy").addEventListener("click", () => copyText(JSON.stringify({ mcpServers: { omnisocial: { type: "streamable-http", url: $("#wt-mcp-url").value, headers: { Authorization: "Bearer YOUR_API_KEY" } } } }, null, 2), "Setup text copied"));

  /* ---------- backup ---------- */
  panels.backup.insertAdjacentHTML("beforeend", `<p class="hintline" id="st-site-pics">Pictures and files on your Sites &amp; Funnels pages are not in this backup. To keep them, open each project there and choose Manage, then Save as a file.</p>`);

  /* ---------- server login ---------- */
  $("h2", panels.login).insertAdjacentHTML("afterend", `<div class="team-off"><p class="sub"><b>You do not need this to use OmniSocial.</b> There is no public OmniSocial server today. Log in only if you or your company run one.</p>
    <div class="st-two"><div class="st-card"><h3>Works without a login</h3><ul><li>Writing, queue and calendar</li><li>Messages, comments and contacts you add</li><li>Funnels, analytics you type in, backups</li></ul></div>
    <div class="st-card"><h3>A server login adds</h3><ul><li>Posts, outreach, messages, numbers and links on more than one device</li><li>Team members with their own login</li><li>Account connections, if the server has them set up</li></ul></div></div></div>
    <p class="team-on sub" id="st-who"></p><p class="team-on hintline">Posts, outreach, messages, comments, numbers, links and account notes can be sent and brought back. Contacts, funnels, WhatsApp chats, team members and settings stay in this browser. Use <button type="button" class="plain st-inline" data-go="backup">Backup</button> to move those.</p>`);
  PAINT.login = () => { $("#st-who").textContent = backend.token ? "Signed in as " + (backend.email || "your account") + " on " + String(backend.url || "").replace(/^https?:\/\//, "") + "." : ""; };

  /* ---------- privacy and data ---------- */
  const PARTS = [
    ["Posts and drafts", ["sm-posts", "sm-composer-draft", "sm-composer-draft-v2", "sm-composer-workspace", "sm-bulk-text"]], ["Messages and comments", ["sm-inbox"]],
    ["WhatsApp chats and tools", k => /^sm-wa-/.test(k)], ["Contacts", ["sm-contacts"]], ["Brand outreach", ["sm-outreach"]],
    ["Analytics and competitors", ["sm-stats", "sm-competitors", "sm-competitors-meta"]], ["Sites & Funnels", k => /^sm-sites/.test(k)],
    ["Campaigns and AI replies", ["sm-campaigns", "sm-ai-dm"]], ["Library", ["sm-bio", "sm-custom", "sm-media", "sm-media-library", "sm-signatures", "sm-ideas"]],
    ["Team members", ["sm-assignees", "sm-employees"]], ["AI assistant chats", ["sm-ai-chats"]]
  ].map(([name, own]) => ({ name, own: Array.isArray(own) ? k => own.includes(k) : own }));
  const size = n => n < 1024 ? "under 1 KB" : n < 1048576 ? Math.round(n / 1024) + " KB" : (n / 1048576).toFixed(1) + " MB";
  const appKeys = () => Object.keys(localStorage).filter(k => /^(?:sm|wt)-/.test(k));
  const keySize = k => k.length + (localStorage.getItem(k) || "").length;
  const countIn = k => { const v = store.get(k, null); return Array.isArray(v) ? v.length : 0; };
  const clearAll = $("#reset-data-btn");
  $("h2", panels.data).insertAdjacentHTML("afterend", `<p class="sub">Everything you add is saved in this browser. OmniSocial has no tracking, and nothing leaves this device unless you log in to a server, connect an account or copy it out. <a href="privacy.html">Read the privacy policy</a>.</p>
    <div class="st-meter"><div class="st-bar" role="img" id="st-bar"><i></i></div><p class="hintline" id="st-used"></p></div><h3>Saved here</h3><div class="st-card" id="st-parts"></div>
    <div class="st-danger"><div><b>Clear everything</b><p class="hintline">Removes all of the above, your settings and saved files from this browser. A server copy, if you have one, stays.</p></div></div>`);
  $(".st-danger", panels.data).append(clearAll);
  PAINT.data = () => {
    adopt();
    const keys = appKeys(), left = new Set(keys), total = keys.reduce((n, k) => n + keySize(k), 0), cap = 5 * 1048576;
    $("#st-parts").innerHTML = PARTS.map((p, i) => {
      const mine = keys.filter(p.own), n = mine.reduce((s, k) => s + countIn(k), 0), bytes = mine.reduce((s, k) => s + keySize(k), 0); mine.forEach(k => left.delete(k));
      return bytes ? `<div class="st-row"><div class="st-what"><b>${esc(p.name)}</b><p class="hintline">${n ? plural(n, "item", "items") + ", " : ""}${size(bytes)}</p></div><div class="st-ctl"><button type="button" class="ghost small" data-clear="${i}" aria-label="Clear ${esc(p.name)}">Clear</button></div></div>` : "";
    }).join("") + `<div class="st-row"><div class="st-what"><b>Accounts, settings and other</b><p class="hintline">${size([...left].reduce((s, k) => s + keySize(k), 0))}</p></div></div>`;
    $("#st-bar i").style.setProperty("--used", Math.min(100, Math.max(1, total / cap * 100)) + "%");
    $("#st-bar").setAttribute("aria-label", "Storage used: " + Math.round(total / cap * 100) + " percent");
    $("#st-used").textContent = size(total) + " used of about 5 MB for text and lists." + (total > cap * .8 ? " It is nearly full. Export a backup, then clear a part you no longer need." : "");
    navigator.storage?.estimate?.().then(e => { const files = (e.usageDetails?.indexedDB) || 0; if (files > 100000) $("#st-used").textContent += " Photos, videos and files: " + size(files) + "."; }).catch(() => {});
  };
  const UNDO = "omni-cleared";
  $("#st-parts").addEventListener("click", async e => {
    const b = e.target.closest("[data-clear]"); if (!b) return;
    const part = PARTS[+b.dataset.clear], keys = appKeys().filter(part.own);
    if (!await askConfirm("Clear " + part.name + " from this browser?" + (backend.token ? " The copy on your server stays." : " Export a backup first if you may need it."), { okLabel: "Clear" })) return;
    try { sessionStorage.setItem(UNDO, JSON.stringify({ name: part.name, data: Object.fromEntries(keys.map(k => [k, localStorage.getItem(k)])) })); }
    catch { if (!await askConfirm("This part is too big to undo afterwards. Clear it anyway?", { okLabel: "Clear" })) return; }
    keys.forEach(k => localStorage.removeItem(k));
    location.reload(); // every page holds its own copy in memory
  });
  function offerUndo() {
    let old = null; try { old = JSON.parse(sessionStorage.getItem(UNDO) || "null"); sessionStorage.removeItem(UNDO); } catch { /* nothing to undo */ }
    if (!old?.data) return;
    toast(old.name + " cleared", () => { try { Object.entries(old.data).forEach(([k, v]) => localStorage.setItem(k, v)); location.reload(); } catch { toast("Could not bring it back. Import your backup instead"); } });
  }

  /* ---------- plan ---------- */
  const mail = (subject, body = "") => "mailto:sales@pixel2tech.com?subject=" + encodeURIComponent(subject) + (body ? "&body=" + encodeURIComponent(body) : "");
  const card = (name, price, per, note, items, action, cls = "") => `<article class="plan-app ${cls}"><h3>${name}</h3><div class="plan-app-price${per ? "" : " contact"}">${price}${per ? "<span>/month</span>" : ""}</div>${note ? `<p class="meta-text">${note}</p>` : ""}<ul>${items.map(x => `<li>${x}</li>`).join("")}</ul>${action}</article>`;
  panels.plan.insertAdjacentHTML("beforeend", `<div class="st-card st-now"><b>You are on Free</b><p>Everything you can open in OmniSocial today works without paying. No limits are switched on and no card is saved. Paid plans are not on sale yet.</p></div>
    <h3>Planned prices</h3><div class="plans-app">
    ${card("Free", "$0", true, "", ["3 accounts, 30 posts a month", "Queue, calendar, basic analytics", "No team seats"], '<span class="plan-app-here">Your plan</span>', "current")}
    ${card("Starter", "$15", true, "$12/month billed yearly", ["10 accounts, 300 posts a month", "Inbox, live analytics, AI assistant", "2 team seats"], `<a class="btn" href="${mail("OmniSocial Starter plan", "Please tell me when the Starter plan opens.")}">Ask about Starter</a>`)}
    ${card("Pro", "$39", true, "$32/month billed yearly", ["25 accounts, unlimited posts", "Competitors, listening, MCP", "Unlimited team seats"], `<a class="btn" href="${mail("OmniSocial Pro plan", "Please tell me when the Pro plan opens.")}">Ask about Pro</a>`)}
    ${card("Enterprise", "Contact us", false, "", ["Custom accounts and seats", "Dedicated support and SLA", "Security review"], `<a class="ghost" href="${mail("OmniSocial Enterprise")}">Contact sales</a>`)}</div>
    <p class="hintline">WhatsApp add-on, planned: $19/month per number on paid plans. The buttons open an email to our sales team. Nothing is charged. <a href="website/index.html#pricing">Compare plans on the website</a>.</p>`);

  /* ---------- shortcuts ---------- */
  panels.shortcuts.insertAdjacentHTML("beforeend", `<p class="sub">They do not run while you are typing in a box.</p>${toggle("st-keys", "Single-key shortcuts", "Turn these off if keys open pages by accident. Ctrl K always works.")}
    <dl class="st-keys">${$$("#shortcuts tr").map(r => `<div><dt>${r.cells[0].textContent.split(" ").map(k => `<kbd>${esc(k.length === 1 ? k.toUpperCase() : k)}</kbd>`).join(" ")}</dt><dd>${esc(r.cells[1].textContent)}</dd></div>`).join("")}</dl>`);
  PAINT.shortcuts = () => { $("#st-keys").checked = !shortcutsOff.checked; };
  $("#st-keys").addEventListener("change", e => { shortcutsOff.checked = !e.target.checked; shortcutsOff.dispatchEvent(new Event("change")); saved(); });

  /* ---------- help and version ---------- */
  panels.help.insertAdjacentHTML("beforeend", `<h3>Contact</h3><p class="hintline">Tell us what you pressed and what happened. The details button copies your app version, browser and screen size. It does not copy your posts or messages.</p>
    <div class="row"><a class="ghost" href="${mail("OmniSocial help")}">Email us</a><button type="button" class="ghost" id="st-details">Copy details</button></div>
    <h3>Version <span id="st-ver"></span></h3><div class="row"><button type="button" class="ghost" id="st-update">Check for updates</button><span class="meta-text" id="st-update-out" role="status"></span></div><h3>What is new</h3><div class="st-card" id="st-news"><p class="hintline">Loading…</p></div>`);
  async function readVersion() { const r = await fetch("version.json?check=" + Date.now(), { cache: "no-store" }); if (!r.ok) throw new Error(); return r.json(); }
  PAINT.help = () => {
    $("#st-ver").textContent = window.OMNISOCIAL_VERSION || "";
    readVersion().then(v => { $("#st-news").innerHTML = `<b>${esc(v.released || "")}</b><p>${esc(String(v.notes || "").replace(/^v\d+:\s*/, ""))}</p>`; }).catch(() => { $("#st-news").innerHTML = '<p class="hintline">You seem to be offline. Open this page again when you are connected.</p>'; });
  };
  $("#st-update").addEventListener("click", async () => {
    const out = $("#st-update-out"); out.textContent = "Checking…";
    try { const v = await readVersion(); out.textContent = String(v.version) === String(window.OMNISOCIAL_VERSION) ? "You have the latest version." : "Version " + v.version + " is ready. Reload the page to get it."; }
    catch { out.textContent = "Could not check. Look at your internet connection."; }
  });
  $("#st-details").addEventListener("click", () => copyText(["OmniSocial " + (window.OMNISOCIAL_VERSION || ""), navigator.userAgent, "Screen " + innerWidth + " x " + innerHeight, "Theme " + document.documentElement.dataset.theme, "Signed in to a server: " + (backend.token ? "yes" : "no")].join("\n"), "Details copied"));

  /* ---------- My team ---------- */
  $("#team-offline").innerHTML = `<p>Your team can also share one workspace, each with their own login. Editors write, admins approve, viewers only look.</p>
    <ol class="st-steps"><li>Log in to an OmniSocial server. There is no public one today, so you or your company must run one.</li><li>Create a workspace here.</li><li>Invite people by email and pick their role.</li></ol>
    <div class="row"><button type="button" class="ghost" id="tm-login">Open Server login</button></div>`;
  $("#tm-login").addEventListener("click", () => openSettings(true));
  $("#emp-list").insertAdjacentHTML("afterend", '<p class="tm-free" id="tm-free"></p>');
  const byDate = (a, b) => ((a.date || "9999") + (a.time || "")).localeCompare((b.date || "9999") + (b.time || ""));
  const dayWords = p => p.date ? new Date(p.date + "T00:00:00Z").toLocaleDateString("en", { day: "numeric", month: "short", timeZone: "UTC" }) + (p.time ? ", " + clockText(p.time) : "") : "No date";
  const postLine = p => `<b>${esc(p.platform)}</b> <span>${esc(dayWords(p))}</span> <span class="tm-cap">${esc(sliceChars(p.text, 90))}${charCount(p.text) > 90 ? "…" : ""}</span>`;
  function chatsFor(m) {
    const list = store.get("sm-wa-local-threads", []), name = m.name.trim().toLowerCase();
    return (Array.isArray(list) ? list : []).filter(t => t && !t.resolved && String(t.assignee || "").trim().toLowerCase() === name).length;
  }
  /* What one member has to do. app.js puts it in their card. */
  function memberWork(m) {
    const mine = posts.filter(p => p.assignee === m.id), open = mine.filter(p => p.status !== "posted").sort(byDate), late = open.filter(isOverduePost).length, chats = chatsFor(m);
    return `<div class="tm-sum"><b>${open.length ? plural(open.length, "post", "posts") + " to do" : "Nothing to do"}</b>${late ? `<span class="badge due">${late} late</span>` : ""}${mine.length - open.length ? `<span>${mine.length - open.length} posted</span>` : ""}${chats ? `<button type="button" class="plain" data-tm-chats>${plural(chats, "WhatsApp chat", "WhatsApp chats")}</button>` : ""}</div>
      ${open.length ? `<ul class="tm-todo">${open.slice(0, 3).map(p => `<li><button type="button" class="plain" data-tm-post="${numId(p.id)}">${postLine(p)}</button></li>`).join("")}</ul>` : ""}
      <div class="tm-acts">${mine.length ? `<button type="button" class="ghost small" data-tm-open="${esc(m.id)}">Open ${mine.length === 1 ? "their post" : "all " + mine.length + " posts"}</button>` : ""}<button type="button" class="ghost small" data-tm-give="${esc(m.id)}">Give posts</button></div>`;
  }
  const freePosts = () => posts.filter(p => !p.assignee && p.status !== "posted").sort(byDate);
  function paintFree() {
    const n = freePosts().length;
    $("#tm-free").innerHTML = members.length && n ? `${plural(n, "post has", "posts have")} nobody on ${n === 1 ? "it" : "them"}. <button type="button" class="plain" data-tm-open="none">Show in Queue</button>` : "";
  }
  function openWork(id) {
    clearQueueFilters(); openSection("queue"); paintQueueAssignee();
    const s = $("#q-assignee"); if (s) { s.value = id; s.hidden = false; }
    renderPosts();
    toast(id === "none" ? "Posts with nobody on them" : "Posts for " + memberName(id) + ". Choose Anyone to see all");
  }
  document.body.insertAdjacentHTML("beforeend", `<dialog class="ask tm-give" id="tm-give" aria-labelledby="tm-give-title"><form class="ask-pad" method="dialog"><h2 class="sectitle nomargin" id="tm-give-title"></h2><p class="sub" id="tm-give-sub"></p><div class="tm-pick" id="tm-pick"></div><div class="row"><button type="button" class="btn" id="tm-give-ok">Give posts</button><button type="submit" class="ghost">Cancel</button></div></form></dialog>`);
  const dlg = $("#tm-give");
  function openGive(id) {
    const free = freePosts().slice(0, 200); dlg.dataset.id = id;
    $("#tm-give-title").textContent = "Give posts to " + memberName(id);
    $("#tm-give-sub").textContent = free.length ? "Posts nobody is on yet. Tick the ones to hand over." : "Every open post already has someone. Write a new post and pick them under More options, or change the person on a post in Queue.";
    $("#tm-pick").innerHTML = free.map(p => `<label><input type="checkbox" value="${numId(p.id)}"><span>${postLine(p)}</span></label>`).join("");
    $("#tm-give-ok").hidden = !free.length; dlg.showModal();
  }
  $("#tm-give-ok").addEventListener("click", () => {
    const ids = new Set($$("input:checked", dlg).map(i => +i.value)), id = dlg.dataset.id;
    if (!ids.size) return toast("Tick at least one post");
    const put = who => { posts.forEach(p => { if (ids.has(p.id)) p.assignee = who; }); const ok = store.set("sm-posts", posts); renderEmployees(); renderPosts(); return ok; };
    if (!put(id)) return put("");
    dlg.close(); toast(plural(ids.size, "post", "posts") + " given to " + memberName(id), () => put(""));
  });
  document.getElementById("s-team").addEventListener("click", e => {
    const b = e.target.closest("[data-tm-post],[data-tm-open],[data-tm-give],[data-tm-chats]"); if (!b) return;
    if (b.dataset.tmPost) editPost(+b.dataset.tmPost);
    else if (b.dataset.tmOpen) openWork(b.dataset.tmOpen);
    else if (b.dataset.tmGive) openGive(b.dataset.tmGive);
    else { openSection("whatsapp"); window.OmniWhatsAppHub?.show("chats"); }
  });

  /* ---------- start ---------- */
  const active = () => sec.classList.contains("active");
  function apply() { applyLook(); paintPhoto(); paintEndings(); document.dispatchEvent(new Event("sm-profile-change")); window.__renderSlotHint?.(); if (active()) PAINT[current]?.(); }
  window.OmniSettings = {
    tabs: TABS.map(({ id, label, desc }) => ({ id, label, desc })), saved, apply, fillNewPost, memberWork, paintFree,
    postDefaults: () => ({ type: postPrefs().type || "post", comment: postPrefs().comment || "" }),
    refresh() { if (active()) PAINT[current]?.(); }
  };
  apply(); paintOnline(); renderEmployees();
  if (!editId && !draftHasContent(collectComposerDraft())) fillNewPost();
  if (active()) enter();
  offerUndo();
})();
