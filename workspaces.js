/* Workspaces: one for each brand or client, each with its own data in this browser.

   This file must run before every other script that reads saved data.
   - The first workspace keeps the plain keys ("sm-posts"), so data saved before workspaces existed stays where it is.
     Every other one keeps the same keys behind its own prefix ("omni-ws:<id>:sm-posts").
   - localStorage and sessionStorage are replaced by a view of the open workspace. Page scripts cannot read, list,
     count or clear the data of another one, not even by accident.
   - The open workspace is fixed when the page loads. Switching reloads the page, so two tabs can show two clients
     and never write into each other. */
(function () {
  "use strict";
  if (window.OmniWorkspaces) return;
  const MAIN = "main", LIST = "omni-workspaces", LAST = "omni-ws-last", TAB = "omni-ws-tab", PRE = "omni-ws:",
    META = "omni-ws-meta:", MAIL = "omni-ws-mail:", UNDO = "omni-ws-undo", FRESH = "omni-ws-fresh";
  const LIMIT = 5 * 1024 * 1024, MAX = 100, NAME_MAX = 60;
  const COLORS = ["violet", "blue", "teal", "green", "amber", "red", "pink", "indigo", "slate", "brown"];
  const FULL = "This browser is full, so nothing was changed. Download a backup, then delete old posts or a workspace.";

  /* The same in every workspace, because they belong to the person or the device. Every key not named here belongs to
     one workspace: a new key is separate until someone decides otherwise, which is the safe way to be wrong.
     The server sign-in is separate too: the server keeps queue, links and team posts per sign-in, not per workspace,
     so one sign-in in two workspaces would mix two clients. */
  const SHARED = new Set(["sm-theme", "sm-theme-version", "sm-profile-name", "sm-me", "sm-shortcuts-off", "sm-sidebar", "sm-chat-collapsed", "wt-chat-collapsed"]);
  const SHARED_TAB = new Set(["sm-try-caption"]); // handed over by the website before the app opens

  /* ---------- the real storage ---------- */
  const native = name => { try { const s = window[name]; s.getItem("x"); return s; } catch { return null; } };
  const L = native("localStorage"), S = native("sessionStorage"), P = Storage.prototype;
  const rget = (s, k) => { try { return s ? P.getItem.call(s, k) : null; } catch { return null; } };
  const rset = (s, k, v) => P.setItem.call(s, k, v);
  const rdel = (s, k) => { if (s) P.removeItem.call(s, k); };
  const rkeys = s => { const out = []; if (s) for (let i = 0, n = s.length; i < n; i++) out.push(s.key(i)); return out.filter(k => k !== null); };
  const json = (raw, d) => { try { return JSON.parse(raw) ?? d; } catch { return d; } };
  const isHidden = k => k === LIST || k.startsWith("omni-ws");
  const keyOf = (id, k) => id === MAIN || SHARED.has(k) ? k : PRE + id + ":" + k;
  const ownerOf = k => { const p = [PRE, META, MAIL].find(x => k.startsWith(x)); if (!p) return ""; const end = k.indexOf(":", p.length); return k.slice(p.length, end < 0 ? undefined : end); };

  /* ---------- the list of workspaces ---------- */
  const ID_OK = /^(?:main|w[a-z0-9]{6,30})$/;
  const cleanName = v => [...String(v ?? "").replace(/[\u0000-\u001F\u007F\u200B\u200E\u200F\u202A-\u202E\u2060\u2066-\u2069\uFEFF]/g, " ").replace(/\s+/g, " ").trim()].slice(0, NAME_MAX).join("").trim();
  const sameName = (a, b) => cleanName(a).normalize("NFKC").toLowerCase() === cleanName(b).normalize("NFKC").toLowerCase();
  const cleanItem = x => ({ id: x.id, name: cleanName(x.name) || (x.id === MAIN ? "My workspace" : "Workspace"), color: COLORS.includes(x.color) ? x.color : "violet",
    handle: cleanName(x.handle), archived: x.archived === true, at: typeof x.at === "string" ? x.at.slice(0, 30) : "" });
  let list = { raw: null, items: [], gone: [] };
  function readList() {
    const raw = rget(L, LIST), v = json(raw, null) || {}, seen = new Set();
    const gone = (Array.isArray(v.gone) ? v.gone : []).filter(x => ID_OK.test(x));
    const items = (Array.isArray(v.items) ? v.items : []).filter(x => x && ID_OK.test(x.id) && !seen.has(x.id) && !gone.includes(x.id) && seen.add(x.id)).map(cleanItem);
    if (!seen.has(MAIN) && !gone.includes(MAIN)) items.unshift(cleanItem({ id: MAIN }));
    if (!items.length) { items.push(cleanItem({ id: MAIN })); gone.splice(0, gone.length, ...gone.filter(x => x !== MAIN)); }
    if (!items.some(x => !x.archived)) items[0].archived = false;
    return { raw, items, gone };
  }
  function writeList(items, gone) {
    /* "main" is never forgotten: without this mark a deleted first workspace would come back empty */
    const keep = [...gone.filter(x => x === MAIN), ...gone.filter(x => x !== MAIN).slice(-300)];
    rset(L, LIST, JSON.stringify({ v: 1, items, gone: keep }));
    list = readList();
  }
  const saveMeta = x => { try { rset(L, META + x.id, JSON.stringify({ name: x.name, color: x.color, handle: x.handle })); } catch { /* only needed to repair a broken list */ } };
  const find = id => list.items.find(x => x.id === id);
  const open = () => list.items.filter(x => !x.archived);

  /* A damaged list must never hide a client's data: a workspace that has data but is not listed comes back. */
  function repair() {
    const lost = new Set();
    rkeys(L).forEach(k => { const id = ownerOf(k); if (!ID_OK.test(id)) return; if (list.gone.includes(id)) rdel(L, k); else if (!find(id)) lost.add(id); });
    if (list.gone.includes(MAIN)) ownRaw(MAIN).forEach(k => rdel(L, k));
    rkeys(S).forEach(k => { if (list.gone.includes(ownerOf(k))) rdel(S, k); });
    if (!lost.size) return;
    const items = [...list.items, ...[...lost].map(id => cleanItem({ name: "Recovered workspace", ...json(rget(L, META + id), {}), id }))];
    try { writeList(items, list.gone); } catch { list.items = items; }
  }

  /* ---------- the colour of the app ----------
     The app is drawn in violet. Another colour keeps the brightness of every violet it replaces, so whatever could be
     read before can be read after. #7c3aed in a style file becomes var(--ac-600,#7c3aed), and here --ac-600 gets its value. */
  const HUES = { violet: "#6d28d9", blue: "#1d4ed8", teal: "#0f766e", green: "#15803d", amber: "#a34a07", red: "#b91c1c", pink: "#be185d", indigo: "#4338ca", slate: "#475569", brown: "#7c4a21" };
  const SHADES = { "--ac-50": "#faf5ff", "--ac-100": "#ede9fe", "--ac-200": "#ddd6fe", "--ac-300": "#c4b5fd", "--ac-400": "#a78bfa", "--ac-500": "#8b5cf6", "--ac-600": "#7c3aed", "--ac-700": "#5b21b6", "--ac-800": "#4c1d95",
    "--ac-900": "#3b1478", "--ac-950": "#2a1157", "--ac-quiet": "#2c2543", "--ac-line": "#e3e0ee", "--ac-line-2": "#d8d3ea", "--ac-side": "#efebfa", "--ac-page": "#f4f1fb", "--ac-bub": "#372b58", "--ac-tab": "#353140", "--ac-raise": "#26242e", "--ac-mut": "#5b566b", "--ac-mut-2": "#b6b0c8",
    "--violet-300": "#c4b5fd", "--violet-400": "#a78bfa", "--violet-500": "#8b5cf6", "--violet-600": "#7c3aed" };
  const THEMES = { light: { "--color-accent": "#6634d9", "--color-accent-hover": "#5221b9", "--button-primary-bg": "#6938dc", "--button-primary-bg-hover": "#5825c5" ,
      "--color-bg": "#f4f2fb", "--color-surface-raised": "#ece8fa", "--color-surface-deep": "#ece8fa", "--color-text": "#14101f", "--color-text-secondary": "#3d3a52", "--color-text-muted": "#4c4964", "--color-border": "#ddd6f3", "--color-border-strong": "#b8aede", "--color-border-control": "#8a80b0" },
    dark: { "--color-accent": "#a78bfa", "--color-accent-hover": "#c4b5fd", "--button-primary-bg": "#7c4dff", "--button-primary-bg-hover": "#6d28d9" ,
      "--color-bg": "#100d1c", "--color-surface": "#1a1629", "--color-surface-raised": "#241e3a", "--color-surface-deep": "#0c0a16", "--color-text": "#f5f3ff", "--color-text-secondary": "#d6d0f2", "--color-text-muted": "#b8b0dd", "--color-border": "#372e57", "--color-border-strong": "#554a85", "--color-border-control": "#7a6eb0" } };
  const rgbOf = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16));
  const hexOf = c => "#" + c.map(v => Math.min(255, Math.max(0, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
  const against = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  const hslOf = c => { const [r, g, b] = c.map(v => v / 255), top = Math.max(r, g, b), low = Math.min(r, g, b), d = top - low, l = (top + low) / 2;
    return [d ? 60 * (top === r ? ((g - b) / d + 6) % 6 : top === g ? (b - r) / d + 2 : (r - g) / d + 4) : 0, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
  const fromHsl = (t, q, l) => [0, 8, 4].map(n => { const k = (n + t / 30) % 12; return 255 * (l - q * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); });
  /* The violet "like", in the hue of base: the same brightness, and as soft or strong as base is */
  function shade(base, like, calm = 1) {
    const [t, q] = hslOf(rgbOf(base)), want = lum(rgbOf(like)), soft = q * Math.min(1, hslOf(rgbOf(like))[1] + .1) * calm;
    let low = 0, high = 1;
    for (let i = 0; i < 24; i++) { const mid = (low + high) / 2; if (lum(fromHsl(t, soft, mid)) < want) low = mid; else high = mid; }
    return hexOf(fromHsl(t, soft, low));
  }
  /* Every colour variable of the app for one base colour, in one theme */
  function palette(base, theme) {
    const out = { "--color-on-accent": "#ffffff" }, now = THEMES[theme] || THEMES.light, c = rgbOf(base), white = [255, 255, 255];
    for (const [k, v] of Object.entries({ ...SHADES, ...now })) out[k] = shade(base, v, /^--ac-(?:line|side|page|bub|tab|raise|mut)|-(?:bg|surface|text|border)(?:-|$)/.test(k) && !/^--button/.test(k) ? .6 : 1); // paper, lines and text stay calm
    /* The colour itself, when white text can be read on it and it can be seen on the page */
    const fits = against(c, white) >= 4.5;
    if (fits && (theme !== "dark" || against(c, rgbOf("#1b1b1f")) >= 1.9)) { out["--button-primary-bg"] = base; out["--button-primary-bg-hover"] = hexOf(c.map(v => v * .84)); }
    if (theme !== "dark") { const tint = c.map(v => v * .14 + 255 * .86); if (against(c, tint) >= 4.5) { out["--color-accent"] = base; out["--color-accent-hover"] = hexOf(c.map(v => v * .8)); } }
    out["--vz-violet"] = out["--button-primary-bg"]; out["--vz-violet-deep"] = out["--button-primary-bg-hover"]; out["--color-selection-bg"] = out["--button-primary-bg"];
    out["--bu-violet-bg"] = out[theme === "dark" ? "--ac-quiet" : "--ac-100"]; out["--bu-violet-tx"] = out[theme === "dark" ? "--ac-200" : "--ac-700"];
    /* two pictures drawn in a style file: the arrow of a list box and the tray of an empty page */
    const ink = encodeURIComponent(out[theme === "dark" ? "--ac-300" : "--ac-600"]), pic = (size, wide, path) => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}' viewBox='0 0 24 24' fill='none' stroke='${ink}' stroke-width='${wide}' stroke-linecap='round' stroke-linejoin='round'%3E${path}%3C/svg%3E")`;
    out["--ac-arrow"] = pic(16, 2.4, "%3Cpath d='m6 9 6 6 6-6'/%3E");
    out["--empty-ico"] = pic(18, 1.8, "%3Cpath d='M3 13l3-8h12l3 8v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z'/%3E%3Cpath d='M3 13h5l1.5 3h5L16 13h5'/%3E");
    out["--ac-rgb"] = rgbOf(out["--ac-600"]).join(" ");
    return out;
  }
  /* The main colour of the brand, when this workspace uses it for the app ("Use in the app" in Settings, Brand) */
  function brandColor(id) { const v = json(rget(L, keyOf(id, "sm-brand")), null), c = v && Array.isArray(v.colors) ? v.colors[0] : ""; return typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : ""; }
  const usesBrand = id => (json(rget(L, keyOf(id, "sm-prefs")), null) || {}).accent === "brand" && !!brandColor(id);
  let painted = [], paintedAs = "";
  function paintColor() {
    const root = document.documentElement, x = active(), brand = !!x && usesBrand(cur), base = brand ? brandColor(cur) : HUES[x?.color] || HUES.violet, theme = root.dataset.theme === "dark" ? "dark" : "light", as = base + theme;
    if (as === paintedAs) return;
    paintedAs = as; root.toggleAttribute("data-own-color", base !== HUES.violet); root.toggleAttribute("data-brand-color", brand); painted.forEach(k => root.style.removeProperty(k)); painted = [];
    if (base === HUES.violet) return;
    for (const [k, v] of Object.entries(palette(base, theme))) { root.style.setProperty(k, v); painted.push(k); }
  }

  let cur = MAIN, view = MAIN, reading = false, frozen = false, isolated = false, notice = "", leaving = false;
  function choose() {
    let want = "";
    try { want = new URLSearchParams(location.search).get("ws") || ""; } catch { /* plain address */ }
    const usable = id => list.items.find(x => x.id === id && !x.archived), had = rget(S, TAB);
    const pick = usable(want) || usable(had) || usable(rget(L, LAST)) || open()[0];
    if (want && !usable(want)) notice = "That workspace is not in this browser. " + pick.name + " is open instead.";
    else if (had && had !== pick.id && !want) notice = "The workspace this tab had open is " + (find(had) ? "archived" : "deleted") + ". " + pick.name + " is open instead.";
    let kept = false;
    try { rset(S, TAB, pick.id); kept = rget(S, TAB) === pick.id; } catch { /* the address keeps it instead */ }
    if (want && kept) try { const u = new URL(location.href); u.searchParams.delete("ws"); history.replaceState(history.state, "", u); } catch { /* harmless */ }
    return pick.id;
  }

  /* Is the open workspace still there? Another tab may have deleted it. Checked before every write, so a page that
     was left open can never bring deleted client data back. */
  const alive = () => { if (rget(L, LIST) !== list.raw) list = readList(); return !!find(cur); };

  /* ---------- the view that page scripts get ---------- */
  function makeView(raw, shared, lasting) {
    const real = k => shared.has(k) || view === MAIN ? k : PRE + view + ":" + k;
    const names = () => { const p = PRE + view + ":";
      return rkeys(raw).map(k => k.startsWith(p) ? k.slice(p.length) : isHidden(k) || (view !== MAIN && !shared.has(k)) ? null : k).filter(k => k !== null); };
    const mayWrite = k => {
      if (reading) throw new Error("Another workspace is open for reading only");
      if (lasting && !shared.has(k) && !alive()) { if (!leaving) showLost(); throw new DOMException("This workspace was deleted in another tab", "InvalidStateError"); }
    };
    /* Deleted in another tab: there is nothing left to take away here */
    const lost = k => { if (!lasting || shared.has(k) || alive()) return false; if (!leaving) showLost(); return true; };
    const api = {
      /* starter data is for the first workspace: another one counts as "turned off" until someone loads it there */
      getItem(k) { k = String(k); if (isHidden(k)) return null; const v = rget(raw, real(k)); return v === null && lasting && view !== MAIN && k === "sm-demo-off" ? "1" : v; },
      setItem(k, v) { k = String(k); v = String(v); if (isHidden(k)) return; if (frozen) return; mayWrite(k); const same = lasting && rget(raw, real(k)) === v; rset(raw, real(k), v); if (lasting && !same) window.OmniSync?.touched(k); },
      removeItem(k) { k = String(k); if (isHidden(k) || reading || frozen || lost(k)) return; rdel(raw, real(k)); if (lasting) window.OmniSync?.touched(k); },
      key(i) { return names()[Number(i) || 0] ?? null; },
      clear() { if (!reading && !frozen) names().filter(k => !shared.has(k) && !lost(k)).forEach(k => rdel(raw, real(k))); }
    };
    return new Proxy(Object.create(P), {
      get(t, p) {
        if (typeof p === "symbol") return Reflect.get(t, p);
        if (Object.hasOwn(api, p)) return api[p];
        if (p === "length") return names().length;
        if (p in Object.prototype) return Reflect.get(t, p);
        const v = api.getItem(p); return v === null ? undefined : v;
      },
      set(t, p, v) { if (typeof p !== "symbol") api.setItem(p, v); return true; },
      has: (t, p) => typeof p === "symbol" ? p in t : Object.hasOwn(api, p) || p === "length" || p in Object.prototype || api.getItem(p) !== null,
      deleteProperty(t, p) { if (typeof p !== "symbol") api.removeItem(p); return true; },
      defineProperty(t, p, d) { if (typeof p !== "symbol") api.setItem(p, d.value); return true; },
      ownKeys: () => [...new Set(names())],
      getOwnPropertyDescriptor(t, p) { if (typeof p === "symbol" || Object.hasOwn(api, p)) return undefined; const v = api.getItem(p); return v === null ? undefined : { value: v, writable: true, enumerable: true, configurable: true }; },
      preventExtensions: () => false
    });
  }

  function start() {
    if (!L) return; // storage is blocked: the app already works without saving, and there is nothing to separate
    list = readList(); repair();
    const old = ["localStorage", "sessionStorage"].map(n => [n, Object.getOwnPropertyDescriptor(window, n)]);
    try {
      [["localStorage", makeView(L, SHARED, true)], ["sessionStorage", S && makeView(S, SHARED_TAB, false)]].forEach(([n, v]) => {
        if (!v) return;
        Object.defineProperty(window, n, { configurable: true, enumerable: true, get: () => v });
        if (window[n] !== v) throw new Error("not replaced");
      });
      isolated = true; cur = view = choose();
    } catch (e) {
      /* Without the separate views only the first workspace may open, otherwise two clients would share one storage */
      old.forEach(([n, d]) => { try { if (d) Object.defineProperty(window, n, d); else delete window[n]; } catch { /* keep what the browser gives */ } });
      isolated = false; cur = view = MAIN; console.error("Workspaces are off in this browser", e);
    }
  }

  /* ---------- changes made in another tab ---------- */
  const LISTS = new Set(["sm-posts", "sm-outreach", "sm-stats", "sm-bio", "sm-notes", "sm-connected", "sm-custom", "sm-media", "sm-inbox"]);
  let syncTimer = 0;
  const changedHere = k => { if (LISTS.has(k)) { clearTimeout(syncTimer); syncTimer = setTimeout(resync, 90); } };
  function onStorage(e) {
    if (!isolated || !e.isTrusted) return;
    if (e.key === null) { if (!alive()) showLost(); return; }
    const k = e.key, p = PRE + cur + ":";
    if (k === LIST) { e.stopImmediatePropagation(); list = readList(); if (find(cur)) { if (lostShown) location.reload(); else paintAll(); } else showLost(); return; }
    if (k.startsWith(MAIL + cur + ":")) { e.stopImmediatePropagation(); if (e.newValue !== null) receive(); return; }
    if (cur !== MAIN && k.startsWith(p)) {
      e.stopImmediatePropagation();
      window.dispatchEvent(new StorageEvent("storage", { key: k.slice(p.length), oldValue: e.oldValue, newValue: e.newValue, url: e.url }));
      return changedHere(k.slice(p.length));
    }
    if (isHidden(k) || (cur !== MAIN && !SHARED.has(k))) return e.stopImmediatePropagation(); // the data of another client
    if (cur === MAIN) changedHere(k);
  }
  window.addEventListener("storage", onStorage, true);
  window.addEventListener("pageshow", e => { if (e.persisted && isolated && rget(S, TAB) !== cur) location.reload(); });

  /* The same workspace in two tabs: the app saves whole lists, so a tab with an old copy would undo the other tab's
     work with its next save. Rows keep their identity, because an action that is still waiting may hold one. */
  const mergeRows = (old, next) => { const by = new Map(old.map(x => [x.id, x])); return next.map(n => { const o = by.get(n.id); if (!o) return n; Object.keys(o).forEach(k => { if (!(k in n)) delete o[k]; }); return Object.assign(o, n); }); };
  /* posts, outreach, inbox and the other lists below are the top-level variables of app.js */
  function resync() {
    if (typeof sanitizePosts !== "function") return; // the page is still starting and reads the new values itself
    try {
      if (localStorage.getItem("sm-save-marker") === "1") { syncTimer = setTimeout(resync, 200); return; } // the other tab is in the middle of saving
      const g = (k, d) => json(localStorage.getItem(k), d);
      posts = mergeRows(posts, sanitizePosts(g("sm-posts", []))); outreach = mergeRows(outreach, sanitizeOutreach(g("sm-outreach", []))); inbox = mergeRows(inbox, sanitizeInbox(g("sm-inbox", [])));
      stats = sanitizeStats(g("sm-stats", [])); bio = sanitizeBio(g("sm-bio", [])); notes = sanitizeNotes(g("sm-notes", {})); connected = sanitizeConnected(g("sm-connected", {}));
      customItems = sanitizeCustom(g("sm-custom", [])); mediaLinks = sanitizeMedia(g("sm-media", []));
      redraw();
    } catch (e) { console.error("Could not take over the changes of the other tab", e); }
  }
  const typingIn = sel => { const a = document.activeElement; return !!(a && a.closest && a.closest(sel) && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)); };
  function redraw() {
    const run = fn => { try { if (typeof fn === "function") fn(); } catch (e) { console.error(e); } };
    run(typeof renderNavCounts === "function" && renderNavCounts); run(typeof renderDash === "function" && renderDash);
    const now = document.querySelector(".section.active"), id = now ? now.id.slice(2) : "";
    if (typingIn(".section.active")) return; // never redraw a form while someone types in it
    preserveFocus(() => run({ queue: renderPosts, calendar: renderCal, outreach: renderOutreach, inbox: renderInbox, comments: renderInbox, analytics: renderStats }[id]));
  }

  /* ---------- what is inside each workspace ---------- */
  const ownRaw = id => rkeys(L).filter(k => id === MAIN ? (/^(?:sm|wt|omni)-/.test(k) && !isHidden(k) && !SHARED.has(k)) || [META, MAIL].some(p => k.startsWith(p) && ownerOf(k) === MAIN) : ownerOf(k) === id);
  const sizeOf = keys => keys.reduce((n, k) => n + k.length + (rget(L, k) || "").length, 0);
  const letters = id => rkeys(L).filter(k => k.startsWith(MAIL + id + ":")).sort();
  const rows = (id, key) => { const v = json(rget(L, keyOf(id, key)), []); return Array.isArray(v) ? v : []; };
  const waiting = (id, kind) => letters(id).map(k => json(rget(L, k), null)).filter(m => m && m.kind === kind && Array.isArray(m.items)).flatMap(m => m.items);
  function inside(id) {
    const p = [...rows(id, "sm-posts"), ...waiting(id, "post")], c = [...rows(id, "sm-contacts"), ...waiting(id, "contact")];
    /* the same count as the line at the top of Today */
    let late = 0; try { late = p.filter(x => x && x.status !== "posted" && postDueMs(x) < Date.now()).length; } catch { /* the app is not loaded yet */ }
    return { posts: p.length, contacts: c.length, late, size: sizeOf(ownRaw(id)) };
  }
  /* Runs fn with another workspace in view, for reading only. Used to build its backup with the app's own code. */
  function peek(id, fn) { const was = view; view = id; reading = true; try { return fn(); } finally { view = was; reading = false; } }

  /* ---------- create, change, delete ---------- */
  function nameError(name, id) {
    if (!name) return "Enter a name, for example the client or brand.";
    if (list.items.some(x => x.id !== id && sameName(x.name, name))) return "You already have a workspace with this name.";
    return "";
  }
  function firstData(o) {
    const out = {}, from = o.from && find(o.from) ? o.from : "", raw = (id, k) => rget(L, keyOf(id, k));
    const demo = from ? (json(raw(from, "sm-demo"), {}) || {}).ids || {} : {}, notDemo = (k, name) => { const ids = new Set((demo[k] || []).map(String)); return x => !ids.has(String(name(x))); };
    /* Your own choices are the same everywhere. How the other workspace works comes along only when it is the pattern, and never what it says about that client. */
    const obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {}, own = obj(json(raw(cur, "sm-prefs"), {})), like = from ? obj(json(raw(from, "sm-prefs"), {})) : {}, keep = {};
    ME_KEYS.forEach(k => { if (own[k] !== undefined) keep[k] = own[k]; });
    ["queue", "inbox", "outreach", "crm", "ai", "money", "backup"].forEach(k => { if (like[k] !== undefined) keep[k] = like[k]; });
    if (keep.queue) { const { accounts, ...general } = obj(keep.queue); keep.queue = general; } // times of single accounts belong to that client
    if (like.post) { const { comment, link, accounts, assignee, campaign, ...how } = obj(like.post); keep.post = how; }
    if (Object.keys(keep).length) out["sm-prefs"] = JSON.stringify(keep);
    if (tzOf(o.zone)) out["sm-tz"] = JSON.stringify(tzOf(o.zone));
    if (o.accounts && o.accounts.length) out["sm-accounts-list"] = JSON.stringify(o.accounts);
    if (!from) return out;
    const slots = raw(from, "sm-queue-slots"); if (slots !== null) out["sm-queue-slots"] = slots;
    const words = rows(from, "sm-custom").filter(x => x && ["hashtag", "template", "prompt"].includes(x.kind)).filter(notDemo("sm-custom", x => x.kind + "|" + x.name));
    if (words.length) out["sm-custom"] = JSON.stringify(words);
    const replies = rows(from, "sm-wa-saved-replies").filter(x => x && typeof x === "object").filter(notDemo("sm-wa-saved-replies", x => x.id));
    if (replies.length) out["sm-wa-saved-replies"] = JSON.stringify(replies);
    /* replies used only in Messages or Comments, and the ticks of the ones above */
    const more = rows(from, "sm-saved-replies").filter(x => x && typeof x === "object" && (!x.wa || replies.some(r => r.id === x.id)));
    if (more.length) out["sm-saved-replies"] = JSON.stringify(more);
    const ai = json(raw(from, "sm-ai-dm"), null); // only how it writes; questions and flows hold facts about the other client
    if (ai && typeof ai === "object" && !Array.isArray(ai)) { const keep = {}; ["tone", "llm"].forEach(k => { if (ai[k] !== undefined) keep[k] = ai[k]; }); if (Object.keys(keep).length) out["sm-ai-dm"] = JSON.stringify(keep); }
    if (o.brand) { // logo, colours, fonts and words, only after a yes. The business name is the name of the new workspace.
      const look = raw(from, "sm-brand"), words = (json(raw(from, "sm-prefs"), {}) || {}).brand;
      if (look !== null && look !== (json(raw(from, "sm-demo"), {}) || {}).brand) out["sm-brand"] = look;
      if (words && typeof words === "object") out["sm-prefs"] = JSON.stringify({ ...json(out["sm-prefs"] || "{}", {}), brand: words });
    }
    /* the pages, plans and ad texts, without results, addresses and anything that points to the other client */
    const X = window.OmniAdExtras, prefs = more => { out["sm-prefs"] = JSON.stringify({ ...json(out["sm-prefs"] || "{}", {}), ...more }); };
    if (o.sites && X) {
      const sites = X.sitesForCopy(rows(from, "sm-sites").filter(notDemo("sm-sites", x => x && x.id))), plans = X.plansForCopy(like.funnels, sites);
      if (sites.length) out["sm-sites"] = JSON.stringify(sites);
      if (plans.length) prefs({ funnels: plans });
    }
    if (o.ads && X) {
      const kept = X.templatesForCopy(rows(from, "sm-ad-templates"), !!o.sites), starts = X.startsForCopy(like.dmStarts, rows(from, "sm-posts").filter(notDemo("sm-posts", x => x && x.id)));
      if (kept.length) out["sm-ad-templates"] = JSON.stringify(kept);
      if (starts.length) prefs({ dmStarts: starts });
    }
    if (o.team) { const people = rows(from, "sm-assignees").filter(x => x && typeof x === "object").filter(notDemo("sm-assignees", x => x.id)); if (people.length) out["sm-assignees"] = JSON.stringify(people); }
    return out;
  }
  const wipe = id => ownRaw(id).forEach(k => rdel(L, k));
  function create(o) {
    list = readList();
    const name = cleanName(o.name), err = !isolated ? "This browser does not allow separate workspaces." : nameError(name) || (list.items.length >= MAX ? "You have " + MAX + " workspaces. Delete one you no longer need first." : "");
    if (err) return { error: err };
    const id = "w" + Date.now().toString(36) + (Math.random().toString(36) + "000000").slice(2, 8), before = list, data = firstData(o);
    const item = cleanItem({ id, name, color: o.color, handle: o.handle, at: new Date().toISOString() });
    try {
      writeList([...before.items, item], before.gone); saveMeta(item);
      Object.entries(data).forEach(([k, v]) => rset(L, PRE + id + ":" + k, v));
    } catch { wipe(id); try { writeList(before.items, before.gone); } catch { list = readList(); } return { error: FULL }; }
    return { id };
  }
  /* Someone else signs in to the server here: everything of the earlier account moves to a workspace of its own, so nothing is lost and
     nothing is mixed. The sign-in stays with the open workspace. The page must reload afterwards; until then nothing is saved. */
  function setAside(who, login) {
    const base = [...("Data of " + who)].slice(0, NAME_MAX - 5).join(""); let name = base; for (let n = 2; isolated && nameError(cleanName(name)); n++) name = base + " " + n;
    const made = create({ name, color: "slate" }); if (made.error) return made;
    const STAY = new Set(["sm-backend", "sm-backend-host", "sm-sync-hashes"]), moved = [], signedIn = json(rget(L, keyOf(cur, "sm-backend")), {}) || {}, prefs = rget(L, PRE + made.id + ":sm-prefs");
    ownRaw(made.id).filter(k => k.startsWith(PRE)).forEach(k => rdel(L, k));
    try {
      for (const k of Object.keys(window.localStorage)) {
        if (SHARED.has(k) || STAY.has(k)) continue;
        const from = keyOf(cur, k), to = PRE + made.id + ":" + k, v = rget(L, from); if (v === null) continue;
        try { rset(L, to, v); rdel(L, from); } catch { rdel(L, from); moved.push([from, to, v]); rset(L, to, v); continue; } // too large to be there twice
        moved.push([from, to, v]);
      }
      if (login && login.url) rset(L, PRE + made.id + ":sm-backend", JSON.stringify({ url: login.url, email: login.email || "" }));
      rset(L, keyOf(cur, "sm-local-owner"), (signedIn.url || "") + "|" + (signedIn.email || ""));
    } catch {
      moved.forEach(([, to]) => rdel(L, to)); moved.forEach(([from, , v]) => { try { rset(L, from, v); } catch { /* it was there a moment ago, so it fits */ } });
      wipe(made.id); list = readList(); try { writeList(list.items.filter(x => x.id !== made.id), [...list.gone, made.id]); } catch { list = readList(); }
      return { error: FULL };
    }
    try { if (prefs) rset(L, keyOf(cur, "sm-prefs"), prefs); if (cur === MAIN) rset(L, "sm-demo-off", "1"); } catch { /* only comfort */ }
    Object.keys(window.sessionStorage).filter(k => k !== "sm-backend-token" && !SHARED_TAB.has(k)).forEach(k => window.sessionStorage.removeItem(k));
    frozen = true;
    return { id: made.id, name: cleanName(name) };
  }
  function change(id, edit) {
    list = readList();
    const x = find(id); if (!x) return "This workspace is no longer here.";
    const next = cleanItem({ ...x, ...edit }), err = "name" in edit ? nameError(cleanName(edit.name), id) : ""; if (err) return err;
    if (next.archived && !open().some(o => o.id !== id)) return "This is the only workspace in use. Create another one first.";
    try { writeList(list.items.map(o => o.id === id ? next : o), list.gone); } catch { list = readList(); return FULL; }
    saveMeta(next);
    if (next.color !== x.color) { // a colour chosen by hand wins over the colour of the brand
      const own = json(rget(L, keyOf(id, "sm-prefs")), null);
      if (own?.accent) { delete own.accent; try { rset(L, keyOf(id, "sm-prefs"), JSON.stringify(own)); } catch { /* it stays in the colour of the brand */ } }
    }
    return "";
  }
  function move(id, step) {
    list = readList();
    const items = [...list.items], group = items.filter(x => x.archived === find(id)?.archived), at = group.findIndex(x => x.id === id), swap = group[at + step];
    if (at < 0 || !swap) return;
    const a = items.findIndex(x => x.id === id), b = items.findIndex(x => x.id === swap.id);
    [items[a], items[b]] = [items[b], items[a]];
    try { writeList(items, list.gone); } catch { list = readList(); say(FULL); }
  }
  /* The mark that it is gone is written first. If the browser closes half way, the next start finishes the job. */
  function remove(id) {
    list = readList();
    const x = find(id); if (!x) return { error: "This workspace is no longer here." };
    if (!open().some(o => o.id !== id)) return { error: "This is the only workspace in use. Create another one first." };
    const copy = { item: x, at: list.items.findIndex(o => o.id === id), keys: ownRaw(id).map(k => [k, rget(L, k)]) };
    if (id === cur) { try { rset(S, UNDO, JSON.stringify(copy)); } catch { rdel(S, UNDO); } leaving = true; }
    try { writeList(list.items.filter(o => o.id !== id), [...list.gone, id]); }
    catch { list = readList(); leaving = false; rdel(S, UNDO); return { error: FULL }; }
    copy.keys.forEach(([k]) => rdel(L, k));
    return { copy };
  }
  function bringBack(copy) {
    list = readList();
    if (find(copy.item.id)) return "";
    let item = cleanItem(copy.item); for (let n = 2; nameError(item.name, item.id); n++) item = { ...item, name: cleanName([...copy.item.name].slice(0, NAME_MAX - 5).join("") + " " + n) };
    const items = [...list.items], gone = list.gone; items.splice(Math.min(copy.at, items.length), 0, item);
    try { writeList(items, gone.filter(x => x !== item.id)); copy.keys.forEach(([k, v]) => rset(L, k, v)); }
    catch { copy.keys.forEach(([k]) => rdel(L, k)); try { writeList(list.items.filter(x => x.id !== item.id), gone); } catch { list = readList(); } return "There is no room to bring it back. Use the backup file instead."; }
    return "";
  }

  /* ---------- copy or move one post or contact ----------
     It is not written into the other workspace directly, because that one may be open in another tab that would
     save over it. It waits under its own key, and the other workspace takes it in when it is open. */
  function post(kind, items, to) {
    const key = MAIL + to + ":" + Date.now().toString(36) + (Math.random().toString(36) + "0000").slice(2, 6);
    const value = JSON.stringify({ v: 1, kind, from: find(cur).name, at: new Date().toISOString(), items });
    if (!alive() || !find(to)) throw new Error("gone");
    rset(L, key, value); if (rget(L, key) !== value) throw new Error("not saved");
    return key;
  }
  async function receive() {
    if (!isolated || !letters(cur).length || typeof posts === "undefined") return;
    const got = [];
    const work = () => letters(cur).forEach(k => {
      const m = json(rget(L, k), null); if (!m || !Array.isArray(m.items) || !m.items.length) return;
      if (m.kind === "contact" ? takeContacts(m) : takePosts(m)) { rdel(L, k); got.push(m); }
      else say(m.items.length + " " + (m.kind === "contact" ? "contact" : "post") + " from " + cleanName(m.from) + " is waiting. There is no room for it yet: delete old posts and open this page again.");
    });
    if (navigator.locks) await navigator.locks.request("omni-ws-mail:" + cur, work); else work();
    if (!got.length) return;
    redraw();
    const n = got.flatMap(m => m.items).length, what = got.every(m => m.kind === "post") ? (n === 1 ? "post" : "posts") : got.every(m => m.kind === "contact") ? (n === 1 ? "contact" : "contacts") : "items";
    say(n + " " + what + " arrived from " + [...new Set(got.map(m => cleanName(m.from)))].join(" and ") + ". " + (what.startsWith("post") ? "You find " + (n === 1 ? "it" : "them") + " in the queue as a draft." : "You find " + (n === 1 ? "it" : "them") + " in Contacts."));
  }
  function takePosts(m) {
    resync();
    const have = new Set(posts.map(x => x.id)), all = sanitizePosts(m.items), add = all.filter(x => !have.has(x.id));
    if (all.length !== m.items.length) return false;
    posts.push(...add);
    if (!add.length || store.set("sm-posts", posts)) return true;
    posts.splice(posts.length - add.length, add.length); return false;
  }
  function takeContacts(m) {
    const all = json(localStorage.getItem("sm-contacts"), []); if (!Array.isArray(all)) return false;
    const have = new Set(all.map(x => x && x.id)), raw = JSON.stringify([...m.items.filter(x => !have.has(x.id)), ...all]);
    try { localStorage.setItem("sm-contacts", raw); } catch { return false; }
    window.recordBackupBaselineKey?.("sm-contacts", raw); window.OmniContacts?.load();
    if (!typingIn("#s-contacts")) window.OmniContacts?.render();
    return true;
  }
  const bare = h => String(h || "").trim().replace(/^@+/, "").normalize("NFC").toLowerCase();
  function postCopy(p, to) {
    const mine = rows(to, "sm-accounts-list"), acc = mine.some(a => a && String(a.name || "").split(" — ")[0] === p.platform && bare(a.user) === bare(p.account)) ? p.account : "";
    const c = JSON.parse(JSON.stringify(p));
    /* A copy never carries the link to the server, a teammate, a result or a site of this client */
    ["server_id", "job_id", "publish_id", "published_at", "published_url", "permalink", "error", "last_error", "live_url", "result_info"].forEach(k => delete c[k]);
    if (c.dm && typeof c.dm === "object") delete c.dm.siteId;
    return { ...c, id: uid(), status: "draft", account: acc, assignee: "", workspace_id: null, workspace_name: "", server_id: null, recycle: 0, result_reach: 0, result_saves: 0, result_clicks: 0,
      history: [{ at: karachiDate(), what: "Came from the workspace " + find(cur).name }] };
  }
  const contactCopy = c => ({ ...JSON.parse(JSON.stringify(c)), id: "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), funnelId: "", funnelIds: undefined, funnelName: "", owner: "", updatedAt: new Date().toISOString(),
    timeline: [{ at: new Date().toISOString(), source: "Workspace", text: "Came from the workspace " + find(cur).name }, ...(Array.isArray(c.timeline) ? c.timeline : [])].slice(0, 100) });
  const digits = v => String(v || "").replace(/\D+/g, "");
  const samePerson = (a, b) => (a.email && bare(a.email) === bare(b.email)) || (digits(a.phone).length > 6 && digits(a.phone) === digits(b.phone)) || (a.handle && bare(a.handle) === bare(b.handle) && a.channel === b.channel);

  /* ---------- small helpers for the screens ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const h = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const count = (n, one, many) => n.toLocaleString("en") + " " + (n === 1 ? one : many);
  const say = (m, undo) => { if (typeof toast === "function") toast(m, undo); };
  const sayAfterUndo = m => setTimeout(() => say(m)); // the Undo button hides the message bar right after its own work
  const seg = typeof Intl !== "undefined" && Intl.Segmenter ? new Intl.Segmenter() : null;
  const first = w => seg ? [...seg.segment(w)][0]?.segment || "" : [...w][0] || "";
  const initials = name => { const w = name.replace(/[^\p{L}\p{N}\s]/gu, " ").trim().split(/\s+/).filter(Boolean); return ((w.length > 1 ? first(w[0]) + first(w[1]) : first(w[0] || name)) || "W").toUpperCase(); };
  const tile = x => `<span class="ws-tile" data-color="${x.color}" aria-hidden="true">${h(initials(x.name))}</span>`;
  const svg = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const IC = { x: svg('<path d="M6 6l12 12M18 6 6 18"/>'), pick: svg('<path d="m8 10 4-4 4 4M8 14l4 4 4-4"/>'), check: svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>'), list: svg('<path d="M4 6h16M4 12h16M4 18h10"/>'), up: svg('<path d="m6 15 6-6 6 6"/>'), down: svg('<path d="m6 9 6 6 6-6"/>'), more: svg('<path d="M12 5h.01M12 12h.01M12 19h.01" stroke-width="3.6"/>') };
  const amount = n => n < 1024 ? "under 1 KB" : n < 1048576 ? Math.round(n / 1024).toLocaleString("en") + " KB" : (n / 1048576).toFixed(1) + " MB";
  const contents = i => count(i.posts, "post", "posts") + ", " + count(i.contacts, "contact", "contacts");
  const section = () => { const s = $(".section.active"); return s ? s.id.slice(2) : ""; };

  /* ---------- switching ---------- */
  async function readyToLeave() {
    let editing = false; try { editing = !!editId; } catch { /* the app is not loaded */ }
    const box = $("#p-text"), text = box ? box.value : "", photo = /^data:/.test(($("#p-media") || {}).value || "");
    if (editing) return askConfirm("Switch without saving this post? Your last changes will be lost.", { okLabel: "Switch" });
    if (!text.trim() && !photo) return true;
    window.__saveComposerDraft?.();
    if (text.trim() && (json(localStorage.getItem("sm-composer-draft-v2"), {}) || {}).text !== text) return askConfirm("Switch and lose this post? Browser storage is full, so it could not be saved.", { okLabel: "Switch" });
    return photo ? askConfirm("Switch workspace? Your text is saved, but its photo is not.", { okLabel: "Switch" }) : true;
  }
  function address(id) {
    const u = new URL(location.href); ["ws", "demo", "omni-updated"].forEach(k => u.searchParams.delete(k));
    if (id) u.searchParams.set("ws", id);
    u.hash = section() ? "#" + section() : ""; return u;
  }
  function reopen(id) {
    let kept = false;
    try { rset(S, TAB, id); kept = rget(S, TAB) === id; } catch { /* then the address carries it */ }
    try { rdel(L, LAST); rset(L, LAST, id); } catch { /* only decides what a new tab opens */ }
    leaving = true; history.replaceState(null, "", address(kept ? "" : id)); location.reload();
  }
  async function go(id) {
    list = readList();
    const x = find(id); if (!x) { say("This workspace is no longer here."); return paintAll(); }
    if (id === cur) return closeMenu(true);
    if (!(await readyToLeave())) return false;
    if (x.archived) { const err = change(id, { archived: false }); if (err) return say(err); }
    closeMenu(); reopen(id); return true;
  }

  /* ---------- the switcher and its menu ---------- */
  let menuFrom = null;
  const active = () => find(cur) || cleanItem({ id: cur });
  function paintSwitcher() {
    const box = $("#ws-switch"), x = active(); if (!box) return;
    if (!box.firstChild) box.innerHTML = '<button type="button" id="ws-open" class="ws-open" aria-haspopup="dialog" aria-expanded="false"></button>';
    const b = $("#ws-open"); b.title = x.name; b.setAttribute("aria-label", "Workspace: " + x.name + ". Switch workspace");
    b.innerHTML = tile(x) + `<span class="ws-open-text"><span class="ws-name">${h(x.name)}</span>${x.handle ? `<small>${h(x.handle)}</small>` : ""}</span>` + IC.pick;
    /* The same switch at the top of the phone's More sheet, where people look for it */
    const more = $("#more-list"); if (!more) return;
    let r = $("#ws-more"); if (!r) { r = document.createElement("button"); r.type = "button"; r.id = "ws-more"; r.className = "ws-row ws-more"; r.setAttribute("aria-haspopup", "dialog"); more.before(r); }
    r.innerHTML = tile(x) + `<span class="ws-row-text"><span class="ws-name">${h(x.name)}</span><small>Switch workspace</small></span>` + IC.pick;
  }
  function menuRows(q) {
    const all = open(), found = all.filter(x => !q || (x.name + " " + x.handle).normalize("NFKC").toLowerCase().includes(q));
    if (!found.length) return `<p class="ws-none">No workspace matches. Try another word, or create it below.</p>`;
    return found.map(x => { const i = inside(x.id); return `<button type="button" class="ws-row" data-ws-go="${x.id}"${x.id === cur ? ' aria-current="true"' : ""} title="${h(x.name)}">${tile(x)}<span class="ws-row-text"><span class="ws-name">${h(x.name)}</span><small>${contents(i)}${i.late ? `, <b>${i.late.toLocaleString("en")} overdue</b>` : ""}</small></span>${x.id === cur ? IC.check : ""}</button>`; }).join("");
  }
  function openMenu(from) {
    let m = $("#ws-menu"); menuFrom = from || $("#ws-open"); list = readList();
    if (!m) { m = document.createElement("div"); m.id = "ws-menu"; m.className = "ws-menu"; m.setAttribute("role", "dialog"); m.setAttribute("aria-label", "Workspaces"); document.body.appendChild(m); $("#ws-open")?.setAttribute("aria-controls", "ws-menu");
      m.addEventListener("focusout", e => { if (e.relatedTarget && !m.contains(e.relatedTarget)) closeMenu(); });
      /* The menu sits at the end of the page, so Tab past its ends goes back to the button that opened it. */
      m.addEventListener("keydown", e => {
        const all = [...m.querySelectorAll("button,input")], end = e.shiftKey ? all[0] : all[all.length - 1];
        if (e.key === "Tab" && document.activeElement === end) { e.preventDefault(); closeMenu(true); }
      }); }
    m.innerHTML = `<div class="ws-menu-t"><b>Switch workspace</b><button type="button" class="ws-x" data-ws-act="menu-close" aria-label="Close">${IC.x}</button></div>${open().length > 7 ? '<input type="search" id="ws-find" class="ws-find" autocomplete="off" placeholder="Find a workspace" aria-label="Find a workspace">' : ""}
      <div class="ws-rows" id="ws-rows">${menuRows("")}</div>
      <div class="ws-foot">${isolated ? `<button type="button" class="ws-row" data-ws-act="new">${IC.plus}<span>New workspace</span></button>` : '<p class="ws-none">This browser does not allow separate workspaces, so only the first one is open.</p>'}
      <button type="button" class="ws-row" data-ws-act="manage">${IC.list}<span>Manage workspaces</span></button></div>`;
    m.hidden = false; onTop(m, innerWidth <= 760); placeMenu(); $("#ws-open")?.setAttribute("aria-expanded", "true");
    ($("#ws-find") || $('[aria-current="true"]', m) || $("button", m)).focus({ preventScroll: true });
  }
  /* A sheet from the bottom on a phone, above every bar */
  function onTop(m, on) {
    if (!m.showPopover) return;
    if (on) { m.popover = "manual"; if (!m.matches(":popover-open")) m.showPopover(); }
    else if (m.popover) { if (m.matches(":popover-open")) m.hidePopover(); m.removeAttribute("popover"); }
  }
  function placeMenu() {
    const m = $("#ws-menu"); if (!m || m.hidden || !menuFrom) return;
    const r = menuFrom.getBoundingClientRect(), phone = innerWidth <= 760, w = phone ? innerWidth - 24 : Math.min(320, innerWidth - 24);
    const below = innerHeight - r.bottom - 18, up = below < 260 && r.top > below;
    m.style.setProperty("--ws-w", w + "px"); m.style.setProperty("--ws-x", (phone ? 12 : Math.max(12, Math.min(r.left, innerWidth - w - 12))) + "px");
    m.style.setProperty("--ws-max", Math.max(200, up ? r.top - 18 : below) + "px");
    m.style.setProperty("--ws-y", (up ? "auto" : r.bottom + 6 + "px")); m.style.setProperty("--ws-b", up ? innerHeight - r.top + 6 + "px" : "auto");
  }
  function closeMenu(back) { const m = $("#ws-menu"); if (!m || m.hidden) return; onTop(m, false); m.hidden = true; $("#ws-open")?.setAttribute("aria-expanded", "false"); if (back) menuFrom?.focus({ preventScroll: true }); }

  /* ---------- dialogs ---------- */
  function dialog(id, title, body) {
    let d = document.getElementById(id);
    if (!d) { d = document.createElement("dialog"); d.id = id; d.className = "cmd ws-dlg"; d.setAttribute("aria-labelledby", id + "-t"); document.body.appendChild(d); }
    delete d.dataset.typed;
    /* One way out: Cancel where the window has a form, else the cross */
    d.innerHTML = `<div class="ws-head"><h2 id="${id}-t" class="sheet-title" tabindex="-1">${title}</h2>${body.includes('data-ws-act="close"') ? "" : `<button type="button" class="ws-x" data-ws-act="close" aria-label="Close">${IC.x}</button>`}</div><div class="ws-body">${body}</div>`;
    if (!d.open) d.showModal();
    return d;
  }
  const colorField = (name, now) => `<fieldset class="ws-colors"><legend>Color</legend>${COLORS.map(c => `<label title="${c[0].toUpperCase() + c.slice(1)}"><input type="radio" name="${name}" value="${c}"${c === now ? " checked" : ""}><span class="ws-tile" data-color="${c}"></span><span class="sr-only">${c}</span></label>`).join("")}</fieldset>`;
  const usedLess = () => { const used = list.items.map(x => x.color); return COLORS.find(c => !used.includes(c)) || COLORS[list.items.length % COLORS.length]; };
  let newAccounts = [];
  function openNew(pre) {
    closeMenu(); list = readList(); pre = pre || {}; newAccounts = pre.accounts || [];
    if (!isolated) return say("This browser does not allow separate workspaces. Try Chrome, Edge, Firefox or Safari with cookies allowed.");
    const z = homeTz(), src = pre.from && find(pre.from) ? pre.from : cur;
    const d = dialog("ws-new", "New workspace", `<form id="ws-new-form" novalidate>
      <p class="sub">One for each brand or client.</p>
      <label class="flabel" for="ws-n-name">Name</label><input id="ws-n-name" maxlength="${NAME_MAX}" autocomplete="off" placeholder="Client or brand" value="${h(cleanName(pre.name))}" aria-describedby="ws-n-err">
      ${colorField("ws-n-color", usedLess())}
      <details class="ws-opts"${pre.from ? " open" : ""}><summary>More options</summary>
      <div class="ws-two"><div><label class="flabel" for="ws-n-handle">Handle (optional)</label><input id="ws-n-handle" maxlength="${NAME_MAX}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="@client"></div>
      <div><label class="flabel" for="ws-n-zone">Time zone</label><select id="ws-n-zone">${tzChoices().map(([x, t]) => `<option value="${h(x)}"${x === z ? " selected" : ""}>${h(t)}</option>`).join("")}</select></div></div>
      <fieldset class="ws-start"><legend>Start with</legend>
        <label><input type="radio" name="ws-n-start" value="empty"${pre.from ? "" : " checked"}><span>Empty</span></label>
        <label><input type="radio" name="ws-n-start" value="copy"${pre.from ? " checked" : ""}><span>Settings of another workspace</span></label>
        <div id="ws-n-copy" class="ws-copy"${pre.from ? "" : " hidden"}><label class="flabel" for="ws-n-from">Copy from</label><select id="ws-n-from">${list.items.map(x => `<option value="${x.id}"${x.id === src ? " selected" : ""}>${h(x.name)}</option>`).join("")}</select>
        <p class="hintline">Takes queue times, templates and saved replies. Never posts, contacts or accounts.</p>
        <label class="ws-check"><input type="checkbox" id="ws-n-team"><span>Team</span></label>
        <label class="ws-check"><input type="checkbox" id="ws-n-brand"><span>Brand</span></label>
        <label class="ws-check"><input type="checkbox" id="ws-n-sites"><span>Sites and funnels, offline at first</span></label>
        <label class="ws-check"><input type="checkbox" id="ws-n-ads"><span>Ad templates</span></label></div></fieldset></details>
      ${newAccounts.length ? `<p class="hintline">These accounts are added: ${h(newAccounts.map(a => a.user).join(", "))}.</p>` : ""}
      <p class="ws-err" id="ws-n-err" role="alert"></p>
      <div class="ws-acts"><button type="submit" class="btn">Create and open</button><button type="button" class="ghost" data-ws-act="close">Cancel</button></div></form>`);
    $("#ws-n-name", d).focus();
  }
  async function submitNew(form) {
    const pick = n => (form.querySelector(`input[name="${n}"]:checked`) || {}).value, err = $("#ws-n-err", form), name = cleanName($("#ws-n-name", form).value), copy = pick("ws-n-start") === "copy";
    const wrong = nameError(name); if (wrong) { err.textContent = wrong; return $("#ws-n-name", form).focus(); }
    if (!(await readyToLeave())) return;
    const r = create({ name, color: pick("ws-n-color"), handle: $("#ws-n-handle", form).value, zone: $("#ws-n-zone", form).value, from: copy ? $("#ws-n-from", form).value : "", team: copy && $("#ws-n-team", form).checked, brand: copy && $("#ws-n-brand", form).checked, sites: copy && $("#ws-n-sites", form).checked, ads: copy && $("#ws-n-ads", form).checked, accounts: newAccounts });
    if (r.error) { err.textContent = r.error; return; }
    try { rset(S, FRESH, r.id); } catch { /* only the welcome is skipped */ }
    reopen(r.id);
  }

  let editing = "";
  function openManage(focus) {
    closeMenu(); list = readList();
    const total = sizeOf(rkeys(L)), pct = Math.min(100, Math.round(total / LIMIT * 100)), info = new Map(list.items.map(x => [x.id, inside(x.id)])), alone = open().length < 2;
    const row = x => { const i = info.get(x.id), same = list.items.filter(o => o.archived === x.archived), at = same.indexOf(x), item = (act, words, cls) => `<button type="button" role="menuitem" data-ws-act="${act}"${cls ? ` class="${cls}"` : ""}>${words}</button>`;
      return `<li class="ws-item" data-ws-id="${x.id}"><div class="ws-line">${tile(x)}<div class="ws-row-text"><span class="ws-name" title="${h(x.name)}">${h(x.name)}</span><small>${x.id === cur ? "Open now. " : ""}${contents(i)}, ${amount(i.size)}</small></div>
        <div class="ws-line-acts">${x.id === cur ? "" : x.archived ? '<button type="button" class="ghost small" data-ws-act="restore">Restore</button>' : `<button type="button" class="ghost small" data-ws-go="${x.id}">Open</button>`}
        <button type="button" class="ghost small" data-ws-act="edit" aria-label="Edit ${h(x.name)}">Edit</button>
        <span class="acts"><button type="button" class="ghost small ws-icon" aria-haspopup="menu" aria-expanded="false" aria-label="More for ${h(x.name)}" data-act="toggleMore" data-ev="click" data-args='["$this",0]'>${IC.more}</button>
        <div class="more-menu" role="menu" hidden>${at ? item("up", "Move up") : ""}${at < same.length - 1 ? item("down", "Move down") : ""}${x.archived || x.id === cur ? "" : item("tab", "Open in a new tab")}${item("backup", "Download backup")}${item("same", "New one with these settings")}${alone && !x.archived ? item("settings", "Clear all data in Settings") : (x.archived ? "" : item("archive", "Archive")) + item("delete", "Delete", "danger")}</div></span></div></div>
        ${editing === x.id ? `<form class="ws-edit" data-ws-edit><label class="flabel" for="ws-e-name">Name</label><input id="ws-e-name" maxlength="${NAME_MAX}" autocomplete="off" value="${h(x.name)}">
          <label class="flabel" for="ws-e-handle">Handle (optional)</label><input id="ws-e-handle" maxlength="${NAME_MAX}" autocomplete="off" autocapitalize="off" spellcheck="false" value="${h(x.handle)}">${colorField("ws-e-color", x.color)}
          <p class="ws-err" role="alert"></p><div class="ws-acts"><button type="submit" class="btn">Save</button><button type="button" class="ghost" data-ws-act="edit-cancel">Cancel</button></div></form>` : ""}</li>`; };
    const live = list.items.filter(x => !x.archived), old = list.items.filter(x => x.archived), was = $("#ws-manage"), top = was && was.open ? $(".ws-body", was).scrollTop : 0;
    const d = dialog("ws-manage", "Workspaces", `<p class="sub">One for each brand or client. Nothing in one shows in another.</p>
      <ul class="ws-list">${live.map(row).join("")}</ul>
      ${isolated ? `<button type="button" class="btn" data-ws-act="new">New workspace</button>` : ""}
      ${old.length ? `<h3 class="ws-sub">Archived</h3><p class="hintline">Hidden from the menu. Everything in them is kept.</p><ul class="ws-list">${old.map(row).join("")}</ul>` : ""}
      <div class="ws-room"><label for="ws-meter">Storage of this browser, all workspaces together</label><progress id="ws-meter" max="100" value="${pct}"></progress><p class="hintline">About ${pct}% used (${amount(total)} of 5 MB).${pct >= 80 ? " It is nearly full. Download a backup of a workspace you no longer need, then delete it." : ""} Photos and videos are counted apart.</p></div>
      <p class="ws-err" id="ws-m-err" role="alert"></p>`);
    $(".ws-body", d).scrollTop = top; $(".ws-body", d).addEventListener("scroll", () => { if ($(".more-menu:not([hidden])", d)) closeMoreMenus(); });
    const target = focus && $(focus, d); (target && !target.disabled ? target : $("#ws-manage-t", d)).focus({ preventScroll: !focus });
    return d;
  }
  function openDelete(id) {
    const x = find(id), i = inside(id); if (!x) return;
    const synced = json(rget(L, keyOf(id, "sm-backend")), {}) || {};
    dialog("ws-delete", "Delete workspace", `<form data-ws-delete="${id}" novalidate><p class="ws-del-name">${tile(x)}<b>${h(x.name)}</b></p>
      <p>${contents(i)}, its messages, funnels, analytics, library and settings are deleted from this browser. Your other workspaces stay as they are.${synced.email ? " What was already sent to the server stays there." : ""}</p>
      <p><button type="button" class="ghost" data-ws-act="backup" data-ws-for="${id}">Download a backup first</button></p>
      <label class="flabel" for="ws-d-name">Type the name to delete it</label><input id="ws-d-name" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${h(x.name)}">
      <p class="ws-err" role="alert"></p><div class="ws-acts"><button type="submit" class="btn danger" disabled>Delete workspace</button><button type="button" class="ghost" data-ws-act="close">Cancel</button></div></form>`);
    $("#ws-d-name").focus();
  }
  const offerUndo = copy => {
    say(copy.item.name + " is deleted.", () => { const err = bringBack(copy); sayAfterUndo(err || copy.item.name + " is back."); paintAll(); if ($("#ws-manage")?.open) openManage(); });
    /* Its photos and videos go once the undo time is over, unless another workspace uses them */
    window.OmniMedia?.release?.(copy.keys.flatMap(([, v]) => [...String(v).matchAll(/"id":"(m[a-z0-9]{12,30})"/g)].map(x => x[1])));
  };
  function doDelete(id) {
    const other = open().find(x => x.id !== id), r = remove(id);
    if (r.error) { $("#ws-delete .ws-err").textContent = r.error; return; }
    if (id === cur) return reopen(other.id);
    $("#ws-delete").close(); $("#ws-manage")?.close(); paintAll(); offerUndo(r.copy);
  }
  let lostShown = false;
  function showLost() {
    if (lostShown || leaving || !document.body) return; lostShown = true;
    const d = dialog("ws-lost", "This workspace was deleted", `<p>It was deleted in another tab. Open another one to go on.</p><div class="ws-rows">${open().map(x => `<button type="button" class="ws-row" data-ws-to="${x.id}">${tile(x)}<span class="ws-name">${h(x.name)}</span></button>`).join("")}</div>`);
    $('[data-ws-act="close"]', d)?.remove(); d.addEventListener("cancel", e => e.preventDefault());
  }

  /* ---------- backup of any workspace ---------- */
  const slug = name => name.normalize("NFKD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "workspace";
  function backup(id) {
    if (id === cur) return exportData();
    const x = find(id), data = peek(id, () => { const g = (k, d) => json(localStorage.getItem(k), d), be = g("sm-backend", {}) || {};
      return { version: 1, exportedAt: new Date().toISOString(), workspace: { name: x.name, handle: x.handle }, employees: g("sm-assignees", []), posts: g("sm-posts", []), notes: g("sm-notes", {}), stats: g("sm-stats", []), outreach: g("sm-outreach", []), connected: g("sm-connected", {}), bio: g("sm-bio", []),
        customItems: g("sm-custom", []), mediaLinks: g("sm-media", []), inbox: g("sm-inbox", []), extra: readPersonalBackupSnapshot(), settings: { theme: localStorage.getItem("sm-theme") || "", backendUrl: be.url || "", backendEmail: be.email || "" } }; });
    /* what is still waiting to be taken in belongs to this client too */
    data.posts = [...data.posts, ...waiting(id, "post")]; const more = waiting(id, "contact"); if (more.length) data.extra["sm-contacts"] = [...more, ...(data.extra["sm-contacts"] || [])];
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    a.download = "omnisocial-backup-" + slug(x.name) + "-" + karachiDate() + ".json"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    try { rset(L, keyOf(id, "sm-last-backup"), karachiDate()); } catch { /* only the reminder */ }
    say("Backup of " + x.name + " downloaded" + (/"files":\s*\[\s*\{|\bim[0-9a-f]{16}\b/.test(JSON.stringify(data)) ? ". Photos and files are not in it. To take them along, open the workspace and export it there" : ""));
  }

  /* ---------- copy or move ---------- */
  const others = () => open().filter(x => x.id !== cur);
  function openSend(kind, id) {
    list = readList(); const to = others(), one = kind === "post" ? "post" : "contact"; if (!to.length) return openNew();
    dialog("ws-send", "Copy or move this " + one, `<form data-ws-send="${kind}" data-ws-ref="${h(id)}" novalidate><label class="flabel" for="ws-s-to">To</label><select id="ws-s-to">${to.map(x => `<option value="${x.id}">${h(x.name)}</option>`).join("")}</select>
      <fieldset class="ws-start"><legend>What to do</legend><label><input type="radio" name="ws-s-how" value="copy" checked><span>Copy it, and keep it here</span></label><label><input type="radio" name="ws-s-how" value="move"><span>Move it, and take it out of ${h(active().name)}</span></label></fieldset>
      <p class="hintline">${kind === "post" ? "It arrives as a draft. Without the same account there, the account is left empty." : "Notes, tags and the opt-out come along. The link to a funnel and the owner do not."}</p>
      <p class="ws-err" role="alert"></p><div class="ws-acts"><button type="submit" class="btn">Copy ${one}</button><button type="button" class="ghost" data-ws-act="close">Cancel</button></div></form>`);
    $("#ws-s-to").focus();
  }
  function submitSend(form) {
    const kind = form.dataset.wsSend, ref = form.dataset.wsRef, to = $("#ws-s-to", form).value, moving = form.querySelector('input[name="ws-s-how"]:checked').value === "move", err = $(".ws-err", form), x = find(to);
    const fail = m => { err.textContent = m; };
    if (!x) return fail("That workspace is no longer here. Close this and choose again.");
    const contacts = () => json(localStorage.getItem("sm-contacts"), []);
    const item = kind === "post" ? posts.find(p => String(p.id) === ref) : contacts().find(c => c && String(c.id) === ref); if (!item) return fail("It is no longer here.");
    const i = inside(to);
    if (kind === "post" ? i.posts >= 5000 : i.contacts >= 2000) return fail(x.name + " is full (" + (kind === "post" ? "5,000 posts" : "2,000 contacts") + "). Delete old ones there first.");
    if (kind === "contact" && [...rows(to, "sm-contacts"), ...waiting(to, "contact")].some(c => c && samePerson(item, c))) return fail(x.name + " already has this person. Nothing was changed.");
    let key; try { key = post(kind, [kind === "post" ? postCopy(item, to) : contactCopy(item)], to); } catch { return fail(FULL); }
    let at = -1;
    if (moving && kind === "post") {
      at = posts.indexOf(item); posts.splice(at, 1);
      if (!store.set("sm-posts", posts)) { posts.splice(at, 0, item); rdel(L, key); return fail(FULL); }
      try { if (editId === item.id) { const stash = preEditDraft; resetEditUI(); restoreStashOrClear(stash); } } catch { /* it was not being edited */ }
    } else if (moving) { if (!saveContacts(contacts().filter(c => c && c.id !== item.id))) { rdel(L, key); return fail(FULL); } }
    form.closest("dialog").close(); redraw();
    const name = kind === "post" ? "Post" : "Contact";
    say(name + (moving ? " moved to " : " copied to ") + x.name, () => {
      const still = rget(L, key) !== null; rdel(L, key);
      if (moving && kind === "post" && !posts.some(p => p.id === item.id)) { posts.splice(Math.min(at, posts.length), 0, item); store.set("sm-posts", posts); }
      if (moving && kind === "contact" && !contacts().some(c => c && c.id === item.id)) saveContacts([item, ...contacts()]);
      redraw(); if (!still) sayAfterUndo((moving ? "It is back here. " : "") + x.name + " has already opened its copy, so delete it there as well.");
    });
  }
  function saveContacts(next) {
    const raw = JSON.stringify(next); try { localStorage.setItem("sm-contacts", raw); } catch { return false; }
    window.recordBackupBaselineKey?.("sm-contacts", raw); window.OmniContacts?.load(); window.OmniContacts?.render(); return true;
  }
  /* The contact card is drawn by contacts-crm.js; this adds one button to it */
  function paintContactButton() {
    const del = $("#s-contacts #crm-delete-btn"), had = $("#ws-contact-send"); if (!del || !others().length) return had?.remove(); if (had) return;
    del.insertAdjacentHTML("beforebegin", '<button type="button" class="ghost small" id="ws-contact-send" data-ws-act="send-contact">Copy or move to workspace</button>');
  }

  /* ---------- the name of the workspace where it matters ---------- */
  const TITLE = document.title;
  function paintNames() {
    const several = open().length > 1 || cur !== MAIN, x = active(), c = $("#s-composer"); if (typeof paintTitle === "function") paintTitle(); else document.title = several ? x.name + " | " + TITLE : TITLE;
    if (!c) return;
    let line = $("#ws-writing", c), chip = $("#ws-chip", c);
    if (!several) { line?.remove(); chip?.remove(); return; }
    if (!line) { const after = $(".cx-head", c); if (after) { line = document.createElement("p"); line.id = "ws-writing"; line.className = "ws-writing"; after.after(line); } }
    if (line) line.innerHTML = `${tile(x)}<span>Writing for <b>${h(x.name)}</b></span><button type="button" class="plain" data-ws-act="menu">Switch workspace</button>`;
    if (!chip) { const bar = $(".composer-actions", c); if (bar) { chip = document.createElement("span"); chip.id = "ws-chip"; chip.className = "ws-chip"; bar.prepend(chip); } }
    if (chip) { chip.title = "This post is for " + x.name; chip.innerHTML = tile(x) + `<span class="ws-name">${h(x.name)}</span>`; }
  }
  function paintAll() { paintColor(); paintSwitcher(); paintNames(); paintContactButton(); window.dispatchEvent(new CustomEvent("omni-workspaces-changed")); }

  function welcome() {
    const x = active();
    dialog("ws-welcome", h(x.name) + " is ready", `<p>It starts empty. Nothing from your other workspaces is in it, and nothing you do here shows there.</p>
      <div class="ws-rows">${[["accounts", "Add its accounts", "Instagram, Facebook, LinkedIn and the others"], ["composer", "Write the first post", "It goes to the queue of this workspace"], ["contacts", "Add or import contacts", "One by one, or from a CSV file"], ["library", "Fill the library", "Hashtags, templates and links you use for this client"], ["team", "Add the people who help", "Then give posts to them"]]
        .map(([to, b, s]) => `<button type="button" class="ws-row" data-ws-visit="${to}"><span class="ws-row-text"><span class="ws-name">${b}</span><small>${s}</small></span></button>`).join("")}</div>
      <p class="hintline">To go back to another client, press the workspace name at the top.</p>`);
    $("#ws-welcome-t").focus();
  }

  /* ---------- clicks and keys ---------- */
  async function act(name, b) {
    const id = b.dataset.wsFor || b.closest("[data-ws-id]")?.dataset.wsId || "", again = a => openManage(`[data-ws-id="${id}"] [data-ws-act="${a}"]`);
    if (name === "menu-close") return closeMenu(true);
    if (name === "close") return b.closest("dialog").close();
    if (name === "menu") return openMenu(b);
    if (name === "new") { $("#ws-manage")?.close(); return openNew(); }
    if (name === "same") { $("#ws-manage").close(); return openNew({ from: id }); }
    if (name === "manage") { editing = ""; return openManage(); }
    if (name === "settings") { $("#ws-manage").close(); return openSection("settings"); }
    if (name === "send-contact") { const c = $('#s-contacts [data-crm-select][aria-pressed="true"]'); return c ? openSend("contact", c.dataset.crmSelect) : say("Choose a contact in the list first"); }
    if (name === "tab") return window.open(address(id).href, "_blank", "noopener");
    if (name === "edit") { editing = id; openManage("#ws-e-name"); return $("#ws-e-name").select(); }
    if (name === "edit-cancel") { editing = ""; return again("edit"); }
    if (name === "backup") return backup(id);
    if (name === "up" || name === "down") { move(id, name === "up" ? -1 : 1); paintAll(); return openManage(`[data-ws-id="${id}"] [aria-haspopup]`); }
    if (name === "delete") return openDelete(id);
    if (name === "archive" || name === "restore") {
      if (name === "archive" && id === cur && !(await readyToLeave())) return;
      const err = change(id, { archived: name === "archive" }), x = find(id); if (err) { $("#ws-m-err").textContent = err; return; }
      if (name === "archive" && id === cur) return reopen(open()[0].id);
      paintAll(); openManage(); $("#ws-m-err").textContent = "";
      return say(x.name + (name === "archive" ? " is archived. You find it in Manage workspaces." : " is back in the menu."));
    }
  }
  function onClick(e) {
    const t = e.target instanceof Element ? e.target : null; if (!t) return;
    const m = $("#ws-menu"), hit = t.closest("#ws-open,#ws-more"); if (hit) { if (hit.id === "ws-more") $("#more-sheet").close(); return m && !m.hidden ? closeMenu(true) : openMenu($("#ws-open")); }
    if (t === m && m.matches(":popover-open") && e.clientY < m.getBoundingClientRect().top) return closeMenu(true);
    const b = t.closest("[data-ws-act]"), to = t.closest("[data-ws-go]"), other = t.closest("[data-ws-to]"), visit = t.closest("[data-ws-visit]");
    if (to) return go(to.dataset.wsGo); if (other) return reopen(other.dataset.wsTo);
    if (visit) { visit.closest("dialog").close(); return openSection(visit.dataset.wsVisit); }
    if (b) return act(b.dataset.wsAct, b);
    if (m && !m.hidden && !t.closest("#ws-menu")) closeMenu();
    if (t.matches(".ws-dlg:not(#ws-lost)") && !t.dataset.typed) t.close(); // a click beside the window
  }
  function onSubmit(e) {
    const f = e.target; if (!(f instanceof Element)) return;
    if (f.id === "ws-new-form") { e.preventDefault(); return submitNew(f); }
    if (f.dataset.wsSend) { e.preventDefault(); return submitSend(f); }
    if (f.dataset.wsDelete) { e.preventDefault(); if (sameName($("#ws-d-name", f).value, find(f.dataset.wsDelete)?.name)) doDelete(f.dataset.wsDelete); return; }
    if (f.dataset.wsEdit !== undefined) { e.preventDefault(); const id = f.closest("[data-ws-id]").dataset.wsId, err = change(id, { name: $("#ws-e-name", f).value, handle: $("#ws-e-handle", f).value, color: f.querySelector('input[name="ws-e-color"]:checked').value });
      if (err) { $(".ws-err", f).textContent = err; return $("#ws-e-name", f).focus(); } editing = ""; paintAll(); openManage(`[data-ws-id="${id}"] [data-ws-act="edit"]`); }
  }
  function onInput(e) {
    const t = e.target, d = t.closest?.("dialog");
    /* A window with typed words stays open when someone taps beside it. The other sheets look at the same mark. */
    if (d && t.matches("input:not([type=radio],[type=checkbox],[type=search]),textarea")) { if (t.value) d.dataset.typed = "1"; else delete d.dataset.typed; }
    if (t.id === "ws-find") $("#ws-rows").innerHTML = menuRows(t.value.trim().normalize("NFKC").toLowerCase());
    if (t.id === "ws-d-name") { const f = t.closest("form"); $("button[type=submit]", f).disabled = !sameName(t.value, find(f.dataset.wsDelete)?.name); }
    if (t.name === "ws-n-start") $("#ws-n-copy").hidden = t.value !== "copy";
    if (t.name === "ws-s-how") { const f = t.closest("form"); $("button[type=submit]", f).textContent = (t.value === "move" ? "Move " : "Copy ") + f.dataset.wsSend; }
    if (t.id === "ws-n-name") $("#ws-n-err").textContent = "";
  }
  function onKey(e) {
    const m = $("#ws-menu"); if (!m || m.hidden) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); return closeMenu(true); }
    if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) return e.stopPropagation(); // the one-letter page shortcuts wait until the menu is closed
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key) || (!m.contains(document.activeElement) && document.activeElement !== menuFrom)) return;
    if (["Home", "End"].includes(e.key) && document.activeElement.id === "ws-find") return;
    e.preventDefault(); const all = [...m.querySelectorAll("button")], at = all.indexOf(document.activeElement);
    (e.key === "Home" ? all[0] : e.key === "End" ? all.at(-1) : all[(at + (e.key === "ArrowDown" ? 1 : -1) + all.length) % all.length] || all[0])?.focus();
  }

  function init() {
    if (!L || !$("#ws-switch")) return;
    document.addEventListener("click", onClick); document.addEventListener("submit", onSubmit); document.addEventListener("input", onInput);
    document.addEventListener("close", e => { if (e.target.dataset) delete e.target.dataset.typed; }, true);
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("focusin", e => { const m = $("#ws-menu"); if (m && !m.hidden && !m.contains(e.target) && e.target !== menuFrom) closeMenu(); });
    window.addEventListener("resize", placeMenu);
    window.addEventListener("omni-post-part", e => { if (e.detail.action === "ws-send") openSend("post", e.detail.id); });
    window.OmniPostParts?.add({ key: "", read: () => null, write() {}, menu: p => isolated && others().length && !p.workspace_id ? [["Copy or move to workspace", "ws-send"]] : [] });
    const contacts = $("#s-contacts"); if (contacts) new MutationObserver(paintContactButton).observe(contacts, { childList: true, subtree: true });
    paintAll(); try { if (open().length > 1) renderPosts(); } catch { /* it draws itself when opened */ }
    if (rget(S, FRESH) === cur) { rdel(S, FRESH); welcome(); }
    const copy = json(rget(S, UNDO), null); rdel(S, UNDO);
    if (copy && copy.item && Array.isArray(copy.keys)) offerUndo(copy); else if (notice) say(notice);
    if (!alive()) showLost(); else receive();
  }

  /* ---------- for the other scripts ---------- */
  start();
  paintColor(); // before anything is drawn
  new MutationObserver(paintColor).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  window.addEventListener("omni-brand", paintColor);
  window.addEventListener("storage", () => setTimeout(paintColor, 0));
  window.OmniWorkspaces = {
    /* true when this is not the first workspace: the owner's own accounts and names must not show up in it */
    extra: isolated && cur !== MAIN,
    id: cur,
    current: () => { const x = active(); return { id: x.id, name: x.name, handle: x.handle, color: x.color }; },
    several: () => list.items.length > 1,
    list: () => list.items.map(x => ({ ...x, open: x.id === cur })),
    inside, tile: id => find(id) ? tile(find(id)) : "",
    open: go, openMenu, openNew, openManage: () => { editing = ""; openManage(); },
    /* the keys that "Clear all data" may remove: only the open workspace, and not the shared ones while others exist */
    /* Settings, Workspace changes the open one with the same checks */
    edit: patch => { const err = change(cur, patch); if (!err) paintAll(); return err; }, colorField, separate: isolated, remove: () => openDelete(cur),
    ownKeys: () => Object.keys(localStorage).filter(k => list.items.length < 2 || !SHARED.has(k)),
    isLocal: s => s === L,
    /* everything saved in this browser that this page cannot see, as [key, value]: the photo clean-up looks here first */
    hidden: () => { const mine = new Set(Object.keys(window.localStorage).map(k => keyOf(cur, k))); return rkeys(L).filter(k => !mine.has(k)).map(k => [k, rget(L, k) || ""]); },
    /* the same key from every workspace, for clean-up jobs that must not remove something another client still uses */
    readAll: key => list.items.map(x => ({ id: x.id, name: x.name, value: json(rget(L, keyOf(x.id, key)), null), waiting: key === "sm-posts" ? waiting(x.id, "post") : key === "sm-contacts" ? waiting(x.id, "contact") : [] })),
    /* the name of another workspace that already uses this server sign-in, or "" */
    signedInElsewhere(url, email) {
      const norm = (u, m) => String(u || "").replace(/\/+$/, "").toLowerCase() + "|" + String(m || "").trim().toLowerCase(), want = norm(url, email);
      /* both are written only after a real sign-in, not while someone types an address */
      const hit = list.items.find(x => x.id !== cur && [rget(L, keyOf(x.id, "sm-local-owner")), (json(rget(L, keyOf(x.id, "sm-sync-hashes")), {}) || {}).scope]
        .some(v => { const [u, m] = String(v || "").split("|"); return u && m && norm(u, m) === want; }));
      return hit ? hit.name : "";
    },
    setAside,
    /* the colour of the app: palette is for tests, paint after a change of sm-prefs or sm-brand */
    palette, paintColor, brandColor: () => brandColor(cur), usesBrand: () => usesBrand(cur),
    backupName: () => list.items.length > 1 ? slug(active().name) + "-" : "",
    commands: () => !L ? [] : [...open().filter(x => x.id !== cur).map(x => ({ label: "Open " + x.name, sub: "Workspace", group: "Workspaces", icon: tile(x), run: () => go(x.id) })),
      ...(isolated ? [{ label: "New workspace", group: "Actions", icon: IC.plus, run: () => openNew() }] : []), { label: "Manage workspaces", group: "Actions", icon: IC.list, run: () => { editing = ""; openManage(); } }]
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
