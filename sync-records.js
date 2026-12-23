/* Keeps a workspace the same on every device that is signed in to the same server.
   Everything is saved in this browser first. This file compares it with what the server last had, sends what changed
   here and takes in what changed elsewhere, one record at a time. Posts, brands, messages, saved sets, links and numbers
   keep their own road (/api/sync in app.js); this file runs that too and adds the fields the server has no column for.
   docs/SYNC.md says for every storage key whether it travels, and how both sides are joined. */
(() => {
  "use strict";
  /* What belongs to the person or the device inside "sm-prefs". The rest of it is about the workspace. */
  const PERSONAL = ["tab", "role", "photo", "look", "time", "mute", "reminders", "quiet"];
  const SENT_POST = ["platform", "account", "text", "comment", "media", "date", "time", "status", "recycle", "recycle_until", "youtube_title", "post_type", "timezone", "result_reach", "result_saves", "result_clicks", "variants",
    "history", "title", "workspace_id", "workspace_name", "server_id", "order", "sort_order", "platform_meta", "comment_dm", "author_id", "assignee_member_id", "repeat_every_days"];
  const rowId = (list, x) => syncMark(SYNC_ROWS[list].key(x));

  /* One line for each kind of record. A new kind needs a line here and one in backend/src/sync-records.js.
     key: where it is saved. shape: list (default, each item has an id), map (an object, one record for each name) or one (a single record).
     id: how an item of a list is recognised. page: do not replace it while someone types there. own: only for this sign-in, not for the team.
     local: fields that stay on this device. sent: fields that already travel through /api/sync, so only the others are records.
     clean: how app.js reads such rows. A field it does not know (from a newer version) is carried along, not taken for deleted.
     hush: too small to report when it is removed elsewhere. none: the page removes the key when the last one goes, so no key means empty. */
  const KINDS = [
    { kind: "contact", key: "sm-contacts", one: "contact", page: "contacts" },
    { kind: "site", key: "sm-sites", one: "site", page: "sites" },
    { kind: "site-block", key: "sm-site-blocks", one: "saved block", page: "sites" },
    { kind: "campaign", key: "sm-campaigns", one: "campaign", page: "campaigns" },
    { kind: "ad-template", key: "sm-ad-templates", one: "ad template", page: "campaigns" },
    { kind: "competitor", key: "sm-competitors", one: "competitor", page: "competitors" },
    { kind: "competitor-setup", key: "sm-competitors-meta", shape: "one", one: "competitor setup", page: "competitors" },
    { kind: "voice", key: "sm-ai-dm", shape: "one", one: "brand voice", page: "campaigns", local: ["llm"] },
    { kind: "template", key: "sm-outreach-templates", shape: "one", one: "outreach texts", page: "outreach" },
    { kind: "idea", key: "sm-ideas", one: "idea", page: "library" },
    { kind: "signature", key: "sm-signatures", one: "signature", page: "library" },
    { kind: "saved-reply", key: "sm-saved-replies", one: "saved reply", page: "inbox" },
    { kind: "person", key: "sm-assignees", one: "team member", page: "team" },
    { kind: "group", key: "sm-brands", one: "account group", page: "team", local: ["active"] },
    { kind: "look", key: "sm-brand", shape: "one", one: "brand look", page: "settings" },
    { kind: "reviews", key: "sm-reviews", shape: "one", one: "reviews", page: "contacts" },
    { kind: "short-link", key: "sm-links", one: "link", page: "library", id: x => x.kind === "words" ? x.id : "" }, // the server keeps the counted ones itself
    { kind: "comment-post", key: "sm-comment-posts", one: "post with comments", page: "comments", id: x => /^acc:/.test(x.id) ? "" : x.id, local: ["likes", "shares", "total"] },
    { kind: "library-file", key: "sm-media-files", one: "library file", page: "library" },
    { kind: "file", virtual: true, one: "file" },
    { kind: "wa-chat", key: "sm-wa-local-threads", one: "WhatsApp chat", page: "whatsapp" },
    { kind: "wa-chat-note", key: "sm-wa-thread-meta", shape: "map", one: "chat label", page: "whatsapp", hush: true },
    { kind: "wa-reply", key: "sm-wa-saved-replies", one: "WhatsApp reply", page: "whatsapp" },
    { kind: "wa-tools", key: "sm-wa-tools", shape: "one", one: "WhatsApp tools", page: "whatsapp" },
    { kind: "wa-rules", key: "sm-wa-local-rule-drafts", shape: "one", one: "WhatsApp rules", page: "whatsapp" },
    { kind: "wa-setup", key: "sm-whatsapp", shape: "one", one: "WhatsApp setup", page: "whatsapp" },
    { kind: "team-post-more", key: "sm-posts", one: "team post", page: "queue", sent: [...SENT_POST, "id"], id: x => x.workspace_id && x.workspace_id === state.ws && x.server_id ? String(x.server_id) : "" },
    { kind: "post-more", key: "sm-posts", one: "post", page: "queue", own: true, sent: SENT_POST, id: x => !x.workspace_id && x.server_id ? String(x.server_id) : "", clean: v => sanitizePosts(v) },
    { kind: "brand-more", key: "sm-outreach", one: "brand", page: "outreach", own: true, whole: x => x.status === "todo", id: x => rowId("outreach", x), clean: v => sanitizeOutreach(v),
      sent: ["brand", "from", "from_account", "date", "status", "statusDate", "statusDates", "status_date", "status_dates", "note", "website_issue", "reply", "next_action"] },
    { kind: "brand-draft", key: "sm-outreach-drafts", shape: "map", one: "outreach draft", page: "outreach", own: true, hush: true, none: true },
    { kind: "message-more", key: "sm-inbox", one: "message", page: "inbox comments", own: true, id: x => rowId("inbox", x), clean: v => sanitizeInbox(v), local: ["editing"],
      sent: ["platform", "account", "sender", "message", "reply", "status", "received_at", "message_type"] },
    { kind: "saved-set-more", key: "sm-custom", one: "saved set", page: "library", own: true, id: x => rowId("library", x), clean: v => sanitizeCustom(v), sent: ["kind", "name", "content", "sort"] },
    { kind: "link-more", key: "sm-bio", one: "bio link", page: "library", own: true, id: x => rowId("bio", x), clean: v => sanitizeBio(v), sent: ["name", "url", "sort"] },
    { kind: "account", key: "sm-accounts-list", one: "account", page: "accounts", own: true, id: x => x.name && x.user ? x.name + "|" + x.user : "" },
    { kind: "team-work", key: "sm-team", shape: "one", one: "team work", page: "team", own: true },
    { kind: "prefs", key: "sm-prefs", shape: "one", one: "workspace settings", page: "settings", own: true, local: PERSONAL },
    { kind: "queue-times", key: "sm-queue-slots", shape: "one", one: "queue times", page: "settings", own: true },
    { kind: "time-zone", key: "sm-tz", shape: "one", one: "time zone", page: "settings", own: true },
    { kind: "topic", key: "sm-topics", one: "topic", page: "queue", own: true },
    { kind: "goal", key: "sm-streak-goal", shape: "one", one: "posting goal", own: true },
    { kind: "seen", key: "sm-notif-state", shape: "map", one: "read notice", own: true, hush: true, id: k => ["on", "ask"].includes(k) ? "" : k },
    { kind: "assistant-chat", key: "sm-ai-chats", one: "assistant chat", page: "assistant", own: true },
  ];
  const BY_KIND = new Map(KINDS.map(d => [d.kind, d])), KEYS = new Set(KINDS.map(d => d.key).filter(Boolean));
  const LISTS = { posts: "sm-posts", outreach: "sm-outreach", inbox: "sm-inbox", library: "sm-custom", media: "sm-media", bio: "sm-bio", stats: "sm-stats", notes: "sm-notes" }, LEGACY_KEYS = new Set(Object.values(LISTS));
  const STATE = "sm-sync-state", TOUCHED = "sm-sync-touched", AFTER_CHANGE = 2500, LONGEST = 15000, EVERY = 60000, PUSH = 150, PUSH_BYTES = 3e6, FILE_MAX = 60e6;

  /* ---------- small helpers ---------- */
  const plain = v => !!v && typeof v === "object" && !Array.isArray(v), own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const parse = (raw, d) => { try { return JSON.parse(raw) ?? d; } catch { return d; } };
  /* The same text for the same content, in whatever order its fields were written */
  const canon = v => JSON.stringify(v, (k, x) => plain(x) ? Object.fromEntries(Object.keys(x).filter(n => n !== "__proto__").sort().map(n => [n, x[n]])) : x) ?? "";
  const copy = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  const without = (o, names) => names ? Object.fromEntries(Object.entries(o).filter(([k]) => !names.includes(k))) : o;
  const empty = v => v === undefined || v === null || v === "" || v === false || (typeof v === "object" && !Object.keys(v).length);
  const many = (n, one) => n + " " + (n === 1 ? one : /(?:reply|entry)$/.test(one) ? one.slice(0, -1) + "ies" : /s$/.test(one) ? one : one + "s");
  const when = ms => new Date(ms).toDateString() === new Date().toDateString() ? "at " + clock(ms) : "on " + day(ms);
  const clock = ms => { const d = new Date(ms); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
  const day = ms => new Date(ms).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) + ", " + clock(ms);
  const newGen = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);

  /* ---------- joining two versions of the same record ----------
     base is what both sides last agreed on. A field changed on one side only keeps that change. Changed on both sides:
     the newer one is used, and text somebody wrote is handed back in "lost", so it can be shown instead of vanishing. */
  const itemKey = x => plain(x) ? (x.id !== undefined && x.id !== null ? "#" + x.id : canon(x)) : canon(x);
  const quietName = n => /^(?:id|rev|status|stage|state|type|kind|order|sort|color|colour|role|updated|created|source|version|channel|platform)$|(?:At|_at|Date|_date|Id|_id)$/.test(n);
  const typed = (path, v) => typeof v === "string" && v.trim().length > 1 && !quietName(String(path[path.length - 1] ?? "")) && !/^\d{4}-\d\d-\d\d(?:T[\d:.]+Z?)?$|^\d\d:\d\d$|^#[0-9a-f]{3,8}$/i.test(v.trim());
  function join(base, mine, theirs, mineNewer, path = [], lost = []) {
    const b = canon(base), m = canon(mine), t = canon(theirs);
    if (m === t || b === m) return theirs;
    if (b === t) return mine;
    if (plain(mine) && plain(theirs)) {
      const from = plain(base) ? base : {}, out = {};
      for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
        if (k === "__proto__") continue;
        const v = join(from[k], mine[k], theirs[k], mineNewer, [...path, k], lost); if (v !== undefined) out[k] = v;
      }
      return out;
    }
    if (Array.isArray(mine) && Array.isArray(theirs)) {
      const map = list => new Map(list.map(x => [itemKey(x), x])), bm = map(Array.isArray(base) ? base : []), mm = map(mine), tm = map(theirs);
      if (mm.size === mine.length && tm.size === theirs.length) {
        const out = [];
        for (const [k, x] of tm) {
          if (!mm.has(k)) { if (!bm.has(k) || canon(bm.get(k)) !== canon(x)) out.push([k, x]); continue; } // taken out here and not changed there: it stays out
          out.push([k, join(bm.get(k), mm.get(k), x, mineNewer, [...path, k], lost)]);
        }
        let prev = -1;
        for (const [k, x] of mm) {
          if (tm.has(k)) { prev = out.findIndex(o => o[0] === k); continue; }
          if (bm.has(k) && canon(bm.get(k)) === canon(x)) continue; // taken out there
          out.splice(++prev, 0, [k, x]);
        }
        return out.map(o => o[1]);
      }
    }
    const [win, lose] = mineNewer ? [mine, theirs] : [theirs, mine];
    if (typed(path, lose)) lost.push({ path, value: lose });
    return win === undefined ? lose : win;
  }

  /* ---------- what this browser knows ----------
     In localStorage only a short note (STATE). What the server last had of every record, versions that were set aside and
     removed records are in IndexedDB, because they need as much room as the data itself. */
  let db = null, rows = new Map(), rowsFor = "", keptList = [], noStore = false;
  let state = parse(read(STATE), {}); if (!plain(state)) state = {};
  const saveState = () => { try { localStorage.setItem(STATE, JSON.stringify(state)); return true; } catch { return false; } };
  const loadState = () => { const v = parse(read(STATE), {}); state = plain(v) ? v : {}; return state; };
  const openDb = () => db || (db = new Promise((ok, no) => {
    const req = indexedDB.open("omni-sync", 1);
    req.onupgradeneeded = () => { for (const [name, opt] of [["rows", { keyPath: "key" }], ["kept", { keyPath: "key" }], ["lists", { keyPath: "key" }]]) if (!req.result.objectStoreNames.contains(name)) req.result.createObjectStore(name, opt); };
    req.onsuccess = () => { req.result.onversionchange = () => { req.result.close(); db = null; }; ok(req.result); };
    req.onerror = () => no(req.error); req.onblocked = () => no(new Error("busy"));
  }).catch(e => { db = null; throw e; }));
  async function dbRun(store, mode, fn) {
    const d = await openDb();
    return new Promise((ok, no) => { const t = d.transaction(store, mode); let out; t.oncomplete = () => ok(out && out.result); t.onabort = t.onerror = () => no(t.error || new Error("storage")); out = fn(t.objectStore(store)); });
  }
  const place = () => state.gen || "none:" + (window.OmniWorkspaces?.current?.()?.id || "main");
  const mineIn = gen => IDBKeyRange.bound(gen + "|", gen + "|\uffff");
  const rowKey = (kind, id) => kind + "|" + id;
  let changedRows = new Set();
  const setRow = (kind, id, row) => { const k = rowKey(kind, id); if (row) rows.set(k, { kind, id, ...row, c: row.data ? canon(row.data) : "" }); else rows.delete(k); changedRows.add(k); };
  async function loadRows() {
    if (rowsFor === state.gen + ":" + state.tick) return;
    rows = new Map(); keptList = []; changedRows = new Set(); noStore = false;
    try {
      (await dbRun("rows", "readonly", s => s.getAll(mineIn(state.gen)))).forEach(r => { const { key, ...x } = r; rows.set(rowKey(x.kind, x.id), { ...x, c: x.data ? canon(x.data) : "" }); });
    } catch { noStore = true; }
    await loadKept();
    /* The notes are gone but the browser data is not: compare everything anew, and never take that for "deleted here" */
    if (!rows.size && state.cursor) { state.cursor = 0; }
    rowsFor = state.gen + ":" + state.tick;
  }
  async function loadKept() { try { keptList = (await dbRun("kept", "readonly", s => s.getAll(mineIn(place())))).sort((a, b) => b.at - a.at); } catch { /* what this page knows is shown */ } }
  async function saveRows() {
    if (!changedRows.size) return;
    const list = [...changedRows]; changedRows = new Set();
    try { await dbRun("rows", "readwrite", s => { list.forEach(k => { const r = rows.get(k); if (r) { const { c, ...x } = r; s.put({ ...x, key: state.gen + "|" + k }); } else s.delete(state.gen + "|" + k); }); }); }
    catch { noStore = true; }
    state.tick = (state.tick || 0) + 1; rowsFor = state.gen + ":" + state.tick; saveState();
  }
  async function keep(list) {
    if (!list.length) return;
    const now = Date.now(); list.forEach((x, i) => { x.at = now; x.key = place() + "|" + String(now).padStart(15, "0") + String(i).padStart(4, "0") + Math.random().toString(36).slice(2, 5); });
    keptList = [...list, ...keptList]; const old = keptList.splice(300), gone = [...old, ...keptList.filter(x => now - x.at > 60 * 864e5)];
    keptList = keptList.filter(x => !gone.includes(x));
    try { await dbRun("kept", "readwrite", s => { list.forEach(x => s.put(x)); gone.forEach(x => s.delete(x.key)); }); } catch { /* shown until the page closes */ }
    paintPanel();
  }
  async function unkeep(x) { keptList = keptList.filter(k => k !== x); try { await dbRun("kept", "readwrite", s => s.delete(x.key)); } catch { /* gone with the page */ } paintPanel(); }
  /* Notes of workspaces that no longer exist in this browser */
  async function tidy() {
    try {
      const live = new Set([state.gen, ...(window.OmniWorkspaces?.hidden?.() || []).filter(([k]) => k.endsWith(STATE)).map(([, v]) => parse(v, {}).gen), parse(read(STATE), {}).gen, ...(window.OmniWorkspaces?.list?.() || [{ id: "main" }]).map(w => "none:" + w.id)].filter(Boolean));
      for (const name of ["rows", "kept", "lists"]) {
        const gens = new Set((await dbRun(name, "readonly", s => s.getAllKeys())).map(k => String(k).split("|")[0]));
        for (const g of gens) if (!live.has(g)) await dbRun(name, "readwrite", s => s.delete(mineIn(g)));
      }
    } catch { /* tried again next time */ }
  }
  /* The rows app.js last had in common with the server, so it can join two changed versions of a brand or message field by field */
  const listKey = list => (state.gen || "none") + "|" + list;
  async function agreed(lists) { const out = {}; if (state.gen) for (const l of lists) try { const v = await dbRun("lists", "readonly", s => s.get(listKey(l))); if (v) out[l] = new Map(v.rows); } catch { /* joined without it */ } return out; }
  async function agree(list, pairs) { if (state.gen) try { await dbRun("lists", "readwrite", s => s.put({ key: listKey(list), rows: pairs })); } catch { /* joined without it */ } }

  /* ---------- reading and writing the browser data ---------- */
  /* Sample data stays here until someone makes it their own */
  const sampleTest = key => window.OmniDemoData?.sample?.(key) || (() => false);
  const cache = new Map(); // kind -> { raw, extra, map }
  /* What sm-team points at with the id a row has in this browser */
  const pointers = () => read("sm-team") || "";
  function pick(def, item, refs) {
    let x = without(item, def.local);
    if (!def.sent) return x;
    if (def.whole?.(item)) return x;
    x = Object.fromEntries(Object.entries(without(x, def.sent)).filter(([, v]) => !empty(v)));
    if (def.kind === "post-more" && x.dm && dmForServer(item)) delete x.dm; // travels with the post itself
    const names = Object.keys(x).filter(k => k !== "id");
    return names.length || (x.id !== undefined && refs.includes(String(x.id))) ? x : null;
  }
  /* Fields of a newer app version that this one dropped while saving: they are still part of the record */
  function unknown(def, item, was, data) {
    if (!def.clean || !was) return data;
    const gone = Object.keys(was).filter(k => k !== "id" && !(k in data)); if (!gone.length) return data;
    let known = {}; try { known = def.clean([{ ...item, ...was }])[0] || {}; } catch { return data; }
    const keepIt = gone.filter(k => !(k in known)); return keepIt.length ? { ...data, ...Object.fromEntries(keepIt.map(k => [k, was[k]])) } : data;
  }
  const recId = (def, item) => { let id; try { id = def.id ? def.id(item) : item.id; } catch { id = ""; } id = id === undefined || id === null ? "" : String(id); return id.length <= 300 && !/[\u0000-\u001F\u007F]/.test(id) ? id : ""; };
  /* id -> data of everything saved here. null: there is nothing under this key, or it is damaged. Then nothing may be called deleted. */
  function here(def, fresh) {
    const raw = read(def.key); if (raw === null) return def.none ? new Map() : null;
    const refs = def.sent ? pointers() : "", demo = read("sm-demo") || "", extra = refs + "\n" + demo + state.ws + "\n" + state.tick, had = cache.get(def.kind);
    if (!fresh && had && had.raw === raw && had.extra === extra) return had.map;
    let v; try { v = JSON.parse(raw); } catch { return null; }
    /* a sample record that another device made its own is a real one, even when it looks untouched here */
    const map = new Map(), isSample = sampleTest(def.key), sample = (x, id) => !rows.get(rowKey(def.kind, id))?.data && isSample(x);
    if (def.shape === "one") { if (v !== null && v !== undefined && !sample(v, "1")) { const x = plain(v) ? pick(def, v, refs) : { value: v }; if (Object.keys(x).length) map.set("1", x); } }
    else if (def.shape === "map") { if (!plain(v)) return null; for (const [k, x] of Object.entries(v)) { const id = def.id ? def.id(k) : k; if (id && id.length <= 300 && !sample(k, id)) map.set(id, plain(x) ? x : { value: x }); } }
    else { if (!Array.isArray(v)) return null; for (const x of v) { if (!plain(x)) continue; const id = recId(def, x); if (!id || map.has(id) || sample(x, id)) continue;
      const was = rows.get(rowKey(def.kind, id)); let data = pick(def, x, refs);
      if (def.clean && was?.data && !was.waiting) { const all = unknown(def, x, was.data, data || {}); if (Object.keys(all).some(k => k !== "id")) data = all; }
      if (data) map.set(id, data); } }
    cache.set(def.kind, { raw, extra, map }); return map;
  }
  const unwrap = x => Object.keys(x).length === 1 && own(x, "value") ? x.value : x;
  /* Puts records into the browser data. changes: id -> data, or null for "removed". Returns the ids that had no row to go to. */
  function put(def, changes) {
    const raw = read(def.key), homeless = new Set();
    let v = parse(raw, def.shape === "map" ? {} : def.shape === "one" ? null : []);
    if (def.shape === "one") {
      const data = changes.get("1"), old = plain(v) && def.local ? Object.fromEntries(def.local.filter(k => own(v, k)).map(k => [k, v[k]])) : {};
      v = data === null ? (Object.keys(old).length ? old : null) : own(data, "value") && Object.keys(data).length === 1 ? data.value : { ...data, ...old };
    } else if (def.shape === "map") {
      if (!plain(v)) v = {};
      changes.forEach((data, id) => { if (data === null) delete v[id]; else v[id] = unwrap(data); });
    } else {
      if (!Array.isArray(v)) v = [];
      const left = new Map(changes);
      v = v.flatMap(x => {
        const id = plain(x) ? recId(def, x) : ""; if (!id || !left.has(id)) return [x];
        const data = left.get(id); left.delete(id);
        const stays = k => def.sent.includes(k) || k === "id" || def.local?.includes(k) || (k === "dm" && def.kind === "post-more" && x.dm && !!dmForServer(x));
        if (!def.sent) return data === null ? [] : [{ ...data, ...Object.fromEntries((def.local || []).filter(k => own(x, k)).map(k => [k, x[k]])) }];
        const whole = def.whole?.(x);
        if (data === null) return whole ? [] : [Object.fromEntries(Object.entries(x).filter(([k]) => stays(k)))];
        if (def.whole && data.status !== undefined) return [whole ? { ...data, ...(data.id === undefined ? { id: x.id } : {}) } : { ...x, ...without(data, def.sent) }];
        /* the columns of the server stay as they are, everything else is what the record says */
        return [{ ...Object.fromEntries(Object.entries(x).filter(([k]) => stays(k))), ...without(data, def.sent) }];
      });
      left.forEach((data, id) => { if (data === null) return; if (!def.sent) v.push(copy(data)); else if (data.status === "todo" && data.brand) v.push(copy(data)); else homeless.add(id); });
    }
    const next = v === null ? null : JSON.stringify(v);
    if (next !== raw) {
      writingOwn = true;
      try { if (next === null) localStorage.removeItem(def.key); else localStorage.setItem(def.key, next); } finally { writingOwn = false; }
      if (next !== null) window.recordBackupBaselineKey?.(def.key, next);
      told.add(def.key);
    }
    cache.delete(def.kind); KINDS.filter(d => d.key === def.key).forEach(d => cache.delete(d.kind));
    return homeless;
  }

  /* ---------- telling the open pages ---------- */
  const told = new Set(); let writingOwn = false; // our own writes are not a change made by the person
  /* The pages already know what to do when another tab changes something. The same message is used here. */
  function tellPages() {
    if (!told.size) return;
    const keys = [...told]; told.clear();
    for (const key of keys) try { window.dispatchEvent(new StorageEvent("storage", { key, newValue: read(key), url: location.href })); } catch (e) { console.error("Page could not take over " + key, e); }
    const run = fn => { try { fn(); } catch (e) { console.error(e); } };
    if (keys.includes("sm-ai-chats") && typeof reloadAiChats === "function") run(reloadAiChats);
    if (keys.includes("sm-sites") && active() === "sites") run(() => { window.OmniSites?.load?.(); window.OmniSites?.render?.(); });
    if (keys.includes("sm-prefs") || keys.includes("sm-queue-slots") || keys.includes("sm-tz")) run(() => window.OmniSettings?.refresh?.());
  }
  let lastInput = 0;
  document.addEventListener("input", () => { lastInput = Date.now(); }, true);
  const active = () => document.querySelector(".section.active")?.id.slice(2) || "";
  /* Someone is writing on this page or has one of its windows open: what is on the screen is not replaced now */
  function writing(pages) {
    if (pages && !String(pages).split(" ").includes(active()) && !(pages === "queue" && ["compose", "calendar", "dashboard"].includes(active()))) return false;
    if (document.querySelector("dialog[open]:not(.cmd):not(#shortcuts)")) return true; // it may hold a record. Menus and lists do not
    const el = document.activeElement;
    return !!el && /^(?:INPUT|TEXTAREA|SELECT)$|^true$/.test(el.isContentEditable ? "true" : el.tagName) && !/^(?:checkbox|radio|button|submit)$/.test(el.type || "") && !!el.closest(".section") && Date.now() - lastInput < 20000;
  }

  /* ---------- what changed here ---------- */
  let role = "", offset = 0;
  const touchedAt = new Map(Object.entries(parse(read(TOUCHED), {})).filter(x => Number.isFinite(x[1])));
  const canWrite = def => def.own || !state.private && (!role || role !== "viewer");
  const wanted = def => def.own || !state.private;
  function changes() {
    const out = [];
    for (const def of KINDS) {
      if (def.virtual || !wanted(def)) continue;
      const map = here(def); if (!map) continue;
      const at = touchedAt.get(def.key) || Date.now();
      for (const [id, data] of map) {
        const c = canon(data), row = rows.get(rowKey(def.kind, id));
        if (row && row.data && row.c === c && row.waiting !== true) continue;
        if (row?.stay && row.stay.c === c) continue;
        out.push({ def, id, data, c, base: row?.rev || 0, at });
      }
      for (const row of rows.values()) if (row.kind === def.kind && row.data && !row.waiting && !map.has(row.id)) out.push({ def, id: row.id, data: null, c: "", base: row.rev, at });
    }
    return out.filter(x => canWrite(x.def));
  }
  const refused = () => [...rows.values()].filter(r => r.stay && BY_KIND.has(r.kind) && here(BY_KIND.get(r.kind))?.has(r.id));

  /* ---------- taking in what changed elsewhere ---------- */
  const nameOf = (def, data) => { const x = data || {}; const t = x.name || x.title || x.brand || x.sender || x.text || x.body || x.message || ""; return (def.one + (def.shape === "one" ? "" : t ? " “" + String(t).replace(/\s+/g, " ").trim().slice(0, 60) + "”" : "")); };
  /* Which version is newer. The clock of this device is corrected with the clock of the server. */
  const newer = (at, rec, known) => (at || (known ? Date.now() : 0)) + offset >= (rec.edited_at || 0);
  function take(records, people, first) {
    const by = new Map(), notes = [], swaps = []; let held = Infinity, removed = 0;
    for (const r of records) { const def = BY_KIND.get(r.kind); if (def && wanted(def)) by.has(def) ? by.get(def).push(r) : by.set(def, [r]); }
    for (const [def, list] of by) {
      if (def.virtual) { list.forEach(r => { if (r.rev > (rows.get(rowKey(def.kind, r.id))?.rev || 0)) setRow(def.kind, r.id, { rev: r.rev, data: r.deleted ? null : r.data }); }); continue; }
      const news = list.filter(r => { const row = rows.get(rowKey(def.kind, r.id)); return !row || r.rev > row.rev || r.again; });
      if (!news.length) continue;
      if (def.page && writing(def.page)) { held = Math.min(held, ...news.map(r => r.rev)); continue; }
      const map = here(def, true) || new Map(), set = new Map(), after = [], at = touchedAt.get(def.key);
      for (const r of news) {
        const row = rows.get(rowKey(def.kind, r.id)), known = row && !row.waiting, base = known ? row.data : undefined, mine = map.get(r.id), touched = mine ? !known || canon(mine) !== row.c : !!(known && row.data);
        if (r.deleted) {
          if (mine && !touched) { const item = whole(def, r.id); set.set(r.id, null); if (!def.hush && (!def.sent || def.whole?.(item))) { removed++; notes.push({ type: "removed", kind: def.kind, id: r.id, title: nameOf(def, item || mine), item, by: people?.[r.by] || "" }); } }
          after.push([r.id, { rev: r.rev, data: null }]); continue;
        }
        const theirs = r.data; let value = theirs;
        if (mine && touched) {
          const lost = [], mineNewer = newer(at, r, known); value = join(base || undefined, mine, theirs, mineNewer, [], lost);
          if (def.sent && theirs.id !== undefined) value = { ...value, id: theirs.id };
          if (lost.length) notes.push({ type: "clash", kind: def.kind, id: r.id, title: nameOf(def, def.sent ? whole(def, r.id) : value), fields: lost.slice(0, 20), here: !mineNewer, by: mineNewer ? people?.[r.by] || "" : "" });
        } else if (!mine && touched) {
          if (canon(theirs) === row.c) { after.push([r.id, { rev: r.rev, data: theirs }]); continue; } // deleted here, and nothing new there
          if (!def.hush && !def.sent) notes.push({ type: "back", kind: def.kind, id: r.id, title: nameOf(def, theirs) });
        }
        if (def.sent && mine?.id !== undefined && value.id !== undefined && mine.id !== value.id) swaps.push([mine.id, value.id]);
        else if (def.sent && !mine && value.id !== undefined) { const old = whole(def, r.id)?.id; if (old !== undefined && old !== value.id) swaps.push([old, value.id]); }
        if (!mine || canon(mine) !== canon(value)) set.set(r.id, value);
        after.push([r.id, { rev: r.rev, data: theirs }]);
      }
      let homeless = new Set();
      if (set.size) {
        const before = def.kind === "account" ? read(def.key) : "";
        try { homeless = put(def, set); } catch (e) { full = true; held = Math.min(held, ...news.map(r => r.rev)); continue; }
        if (def.kind === "account") moveNotes(before);
      }
      after.forEach(([id, x]) => setRow(def.kind, id, homeless.has(id) ? { ...x, waiting: true } : x));
    }
    if (swaps.length) sameIds(swaps);
    tellPages();
    if (!first && removed) say(notes.filter(n => n.type === "removed"));
    return { notes, held };
  }
  /* The complete row in the browser, for its name and for "Bring back" */
  function whole(def, id) { const v = parse(read(def.key), null); return Array.isArray(v) ? v.find(x => plain(x) && recId(def, x) === id) || null : plain(v) && def.shape === "map" ? v[id] ?? null : v; }
  /* Two browsers gave the same row a different number. The one on the server is used, also where other data points at the row. */
  function sameIds(swaps) {
    for (const key of [...KEYS]) {
      let raw = read(key); if (!raw) continue; const was = raw;
      for (const [a, b] of swaps) if (Number(a) > 1e14 && raw.includes(String(a))) raw = raw.replace(new RegExp("(?<!\\d)" + String(a).replace(/\D/g, "") + "(?!\\d)", "g"), String(b));
      if (raw !== was) try { localStorage.setItem(key, raw); told.add(key); KINDS.filter(d => d.key === key).forEach(d => cache.delete(d.kind)); } catch { /* the old number stays */ }
    }
  }
  /* Notes and "used" marks of accounts are saved by their place in the list, so they move along when the list changes */
  function moveNotes(before) {
    const old = parse(before, null) || PLATFORMS.map(p => ({ name: p.name, user: p.user })), next = parse(read("sm-accounts-list"), []), notesRaw = parse(read("sm-notes"), {});
    if (!Array.isArray(old) || !Array.isArray(next) || !plain(notesRaw)) return;
    const k = p => p.name + "|" + p.user, place = new Map(next.map((p, i) => [k(p), i])), out = {};
    Object.entries(notesRaw).forEach(([i, text]) => { const p = old[i], j = p ? place.get(k(p)) : undefined; if (j !== undefined) out[j] = text; });
    if (canon(out) !== canon(notesRaw)) try { localStorage.setItem("sm-notes", JSON.stringify(out)); told.add("sm-notes"); } catch { /* kept as it was */ }
  }
  function say(list) {
    if (document.hidden || typeof toast !== "function") return;
    toast(list.length === 1 ? cap(list[0].title) + " was removed on another device" : list.length + " items were removed on another device", () => list.forEach(n => { const k = keptList.find(x => x.type === "removed" && x.kind === n.kind && x.list === n.list && x.id === n.id); if (k) bringBack(k); }));
  }
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);

  /* ---------- talking to the server ---------- */
  const scope = () => (backend.url || "") + "|" + (backend.email || "");
  const signedIn = () => !!(backend.token && backend.url);
  let schema = { url: "", at: 0, ok: null }, status = "", busyNow = false, full = false, lastError = "", waitingPosts = 0;
  /* An older server has no record store. Then everything works as before, by hand. */
  async function serverCan() {
    const url = (backend.url || "").trim().replace(/\/+$/, "");
    if (schema.url === url && schema.ok !== null && Date.now() - schema.at < 600000) return schema.ok;
    const r = await fetch(url + "/health", { signal: AbortSignal.timeout(10000), cache: "no-store" }), d = await r.json();
    if (!r.ok || !d || d.ok !== true) throw new Error("health");
    schema = { url, at: Date.now(), ok: Number(d.record_sync_schema) >= 1 }; return schema.ok;
  }
  const call = (path, body) => beFetch(path, body ? { method: "POST", quiet: true, body: JSON.stringify(body) } : { quietRead: true });
  class Stop extends Error {}
  /* The sign-in, the workspace or the browser data changed while the server was answering: that answer belongs to nobody now */
  function guard(mark) { if (mark.epoch !== authEpoch || !signedIn() || mark.scope !== scope() || mark.gen !== parse(read(STATE), {}).gen) throw new Stop("changed"); }

  const localTeamItems = () => KINDS.filter(d => !d.own && !d.sent && !d.virtual && d.shape !== "one").reduce((n, d) => n + (here(d)?.size || 0), 0);
  /* Data in this browser besides the lists app.js counts. With the data of another account everything counts, also single settings. */
  const localItems = () => { const other = localOwnerScope() && localOwnerScope() !== scope();
    return KINDS.filter(d => !d.sent && !d.virtual && !["seen", "time-zone", "goal", ...(other ? [] : ["account"])].includes(d.kind) && (other || d.shape !== "one")).reduce((n, d) => n + (here(d)?.size || 0), 0); };

  /* Which team on the server this workspace belongs to. It is chosen once. The team menu of the approval pages does not change it. */
  async function bind(mark) {
    if (state.ws) return true;
    const list = (await call("/api/workspaces")).workspaces || []; guard(mark);
    if (!list.length) return false;
    const want = Number(state.pick) || Number(read("sm-workspace-id")) || 0, w = list.find(x => x.id === want) || list.find(x => x.role === "owner") || list[0];
    const head = await call("/api/workspaces/" + w.id + "/records?since=0&limit=1"); guard(mark);
    const shared = head.members > 1 || w.role !== "owner", items = shared ? localTeamItems() : 0;
    if (items && state.share !== w.id) { state.ask = { ws: w.id, name: w.name, members: head.members, items }; saveState(); return false; }
    const picked = !!state.pick; delete state.ask; delete state.pick; Object.assign(state, { ws: w.id, name: w.name, shared, cursor: 0 }); saveState();
    if (picked && typeof switchWorkspace === "function" && workspaceId !== w.id && workspaces.some(x => x.id === w.id)) switchWorkspace(w.id).catch(() => {});
    return true;
  }

  async function pull(mark) {
    const all = []; let since = state.cursor || 0, answer, full = !since; const people = {};
    for (;;) {
      answer = await call("/api/workspaces/" + state.ws + "/records?since=" + since); guard(mark);
      offset = (answer.now || Date.now()) - Date.now();
      const sign = answer.role + "|" + KINDS.map(d => d.kind).join() + (state.private ? "|private" : "");
      /* A server that was set back to an older copy, a new role, or a kind this version did not know before: look at everything again */
      if (since && (answer.head < since || state.sign !== sign)) { since = 0; full = true; all.length = 0; state.sign = sign; continue; }
      state.sign = sign; role = state.role = answer.role; state.shared = answer.members > 1 || answer.role !== "owner"; Object.assign(people, answer.people);
      all.push(...answer.records); since = answer.next;
      if (!answer.more) break;
    }
    if (full) { const there = new Set(all.map(r => rowKey(r.kind, r.id))); for (const [k, row] of [...rows]) if (!there.has(k)) setRow(row.kind, row.id, null); }
    return { records: all, next: since, people, version: answer.sync_version, first: full };
  }

  async function push(mark, people) {
    for (let round = 0; round < 5; round++) {
      let list = changes(); if (!list.length) return;
      busy(true);
      const again = [];
      while (list.length) {
        const part = []; let bytes = 0;
        while (list.length && part.length < PUSH && (!part.length || bytes + list[0].c.length < PUSH_BYTES)) { bytes += list[0].c.length; part.push(list.shift()); }
        const answer = await call("/api/workspaces/" + state.ws + "/records", { records: part.map(x => ({ kind: x.def.kind, id: x.id, base: x.base, edited_at: Math.round(x.at + offset), ...(x.data ? { data: x.data } : { deleted: true }) })) });
        guard(mark);
        (answer.results || []).forEach((r, i) => {
          const x = part[i], row = rows.get(rowKey(x.def.kind, x.id));
          if (r.ok) setRow(x.def.kind, x.id, x.data || r.rev ? { rev: r.rev, data: x.data } : null);
          else if (r.conflict) { if (r.current) again.push(r.current); else setRow(x.def.kind, x.id, null); }
          else if (r.code === "read_only") role = "viewer";
          else setRow(x.def.kind, x.id, { rev: row?.rev || 0, data: row?.data || null, stay: { c: x.c, code: r.code, title: nameOf(x.def, x.def.sent ? whole(x.def, x.id) : x.data || row?.data) } });
        });
        await saveRows();
      }
      if (!again.length) return;
      const { notes, held } = take(again, people); await keep(notes); await saveRows();
      if (held !== Infinity) throw new Stop("writing");
    }
  }

  /* ---------- one round ---------- */
  let running = null, rest = 0, stopped = false, again = false, timer = 0, firstAsk = 0;
  const inLock = fn => navigator.locks?.request ? navigator.locks.request("omni-sync:" + (window.OmniWorkspaces?.current?.()?.id || "main"), { ifAvailable: true }, l => l ? fn() : "elsewhere") : fn();
  function run() {
    if (stopped || Date.now() < rest) return Promise.resolve();
    if (running) { again = true; return running; }
    clearTimeout(timer); timer = 0; firstAsk = 0;
    running = (async () => { try { return await inLock(round); } catch (e) { failed(e); } finally { running = null; busy(false); paint(); paintPanel(); if (again) { again = false; soon(800); } } })();
    return running;
  }
  function failed(e) {
    if (e instanceof Stop) { lastError = ""; soon(e.message === "writing" ? 6000 : 3000); return; }
    if (e.code === "sync_conflict" || e.code === "base_version_required") { lastError = ""; soon(1500); return; } // another device was a moment faster
    if (e.message === "full") { full = true; lastError = ""; return; }
    if (!e.status && e.name !== "Error") { console.error("Sync stopped", e); lastError = "server"; return; }
    lastError = !signedIn() ? "" : e.status === 403 || e.status === 404 ? "gone" : e.status === 429 ? "slow" : e.status ? "server" : "offline"; lastText = e.status ? e.message : "";
    if (lastError === "slow") { rest = Date.now() + 30000; soon(LONGEST); setTimeout(run, 31000); } // the server asked for a pause
    if (lastError === "server" || lastError === "gone") console.warn("Sync stopped", e);
  }
  let lastText = "";
  async function round() {
    loadState(); role = state.role || "";
    if (!signedIn() || stopped) return;
    if (!(await serverCan().catch(() => { throw new Error("offline"); }))) { status = "old"; return; }
    status = "";
    const owner = localOwnerScope();
    if (!owner && !localDataTotal()) setLocalOwner();
    if (localOwnerScope() !== scope()) { status = "owner"; return; }
    if (state.scope !== scope()) { state = { scope: scope(), gen: newGen(), cursor: 0, tick: 0, ...(state.scope ? {} : { paused: state.paused }) }; rowsFor = ""; if (!saveState()) { full = true; return; } void tidy(); }
    if (state.paused) return;
    const mark = { epoch: authEpoch, scope: scope(), gen: state.gen };
    if (!(await bind(mark))) return;
    await loadRows(); guard(mark); full = false;
    /* A key that vanished from this browser was not emptied by the person either */
    const vanished = KINDS.filter(d => !d.virtual && !d.none && read(d.key) === null).map(d => d.kind), known0 = [...rows.values()].filter(r => r.data && !r.waiting && vanished.includes(r.kind));
    if (known0.length) { known0.forEach(r => setRow(r.kind, r.id, null)); state.cursor = 0; }
    const got = await pull(mark);
    if (got.records.length > 20) busy(true);
    /* A list that vanished from this browser was not emptied by the person: get it back instead of emptying the server */
    const marks = readSyncMarks(), lost = Object.keys(LISTS).filter(k => marks[k] && Object.keys(marks[k]).length && read(LISTS[k]) === null);
    if (lost.length) { lost.forEach(k => delete marks[k]); saveSyncMarks(marks); localStorage.removeItem("sm-sync-hashes"); }
    /* Accounts first: notes from the older road are matched to them */
    const isAcc = r => r.kind === "account", early = take(got.records.filter(isAcc), got.people, got.first); await keep(early.notes); if (early.held !== Infinity) throw new Stop("writing");
    /* Posts, brands, messages: the older road first, so the rows are there before their extra fields arrive */
    const known = parse(read("sm-sync-hashes"), {}), version = known?.scope === scope() ? known.version : null;
    const later = version !== got.version && (writing("queue") || writing("outreach") || writing("inbox comments") || writing("library"));
    if (version !== got.version && !later) { await backendPullInner(true); guard(mark); }
    const waiting = [...rows.values()].filter(r => r.waiting && r.data && !got.records.some(x => x.kind === r.kind && x.id === r.id)).map(r => ({ ...r, again: true, edited_at: 0 }));
    const { notes, held } = take([...waiting, ...got.records.filter(r => !isAcc(r))], got.people, got.first);
    await keep(notes); await saveRows(); guard(mark);
    /* What was held back because someone is typing is asked for again next time */
    state.cursor = held === Infinity ? got.next : Math.min(got.next, held - 1); saveState();
    if (!later) { const posts = await backendPushInner(true); guard(mark); waitingPosts = posts?.late || 0; }
    await push(mark, got.people); await saveRows(); guard(mark);
    const done = !later && held === Infinity;
    if (done) state.at = Date.now();
    lastError = ""; unsent = !!timer || later; saveState();
    if (!done) soon(6000);
    void files(mark);
  }
  /* A change waits a moment for the next one, but never longer than 15 seconds */
  function soon(ms = AFTER_CHANGE) {
    if (!firstAsk) firstAsk = Date.now();
    clearTimeout(timer); timer = setTimeout(run, Math.max(0, Math.min(ms, firstAsk + LONGEST - Date.now())));
  }
  /* Called for every write to the browser storage (workspaces.js) */
  function touched(key) {
    if (key === "sm-local-owner" && signedIn()) return soon(300);
    if (writingOwn || (!KEYS.has(key) && !LEGACY_KEYS.has(key))) return;
    const was = touchedAt.get(key) || 0; touchedAt.set(key, Date.now());
    /* Remembered over a reload, so a change made offline yesterday is not taken for a new one */
    if (state.gen && Date.now() - was > 5000) try { localStorage.setItem(TOUCHED, JSON.stringify(Object.fromEntries(touchedAt))); } catch { /* full */ }
    if (signedIn() && !status && !state.paused) { unsent = true; paint(); soon(); }
  }

  /* ---------- photos, videos and files ----------
     The record says what the file is, the file itself goes to the media storage of the server. Without it the file stays
     on the device where it was added, and the other device says so. */
  let moving = false; const noStorage = { url: "", at: 0 }, skipFile = new Map();
  const stores = () => [["media", window.OmniMedia?.fileStore], ["site", window.OmniSites?.fileStore]].filter(x => x[1]?.get && x[1]?.put);
  function wantedFiles() {
    const out = new Map(), sample = sampleTest("sm-posts");
    (parse(read("sm-posts"), []) || []).forEach(p => { if (p && !sample(p) && (p.workspace_id ? p.workspace_id === state.ws : !state.shared)) (Array.isArray(p.files) ? p.files : []).forEach(f => f?.id && out.set(f.id, "media")); });
    (parse(read("sm-media-files"), []) || []).forEach(f => f?.id && out.set(f.id, "media"));
    for (const kind of ["site", "site-block"]) { const rows = here(BY_KIND.get(kind)); if (rows) (canon([...rows.values()]).match(/\bim[0-9a-f]{16}\b/g) || []).forEach(id => out.set(id, "site")); }
    if (!state.shared) (parse(read("sm-topics"), []) || []).forEach(t => (t?.items || []).forEach(i => (i?.files || []).forEach(f => f?.id && out.set(f.id, "media"))));
    return out;
  }
  async function files(mark) {
    if (moving || state.private) return; moving = true;
    try {
      const by = Object.fromEntries(stores()), url = backend.url;
      if (noStorage.url === url && Date.now() - noStorage.at < 600000) return;
      for (const [id, where] of wantedFiles()) {
        guard(mark); const store = by[where], row = rows.get(rowKey("file", id)); if (!store || (skipFile.get(id) || 0) > Date.now()) continue;
        const rec = await store.get(id).catch(() => null);
        if (rec?.blob ? row?.data?.server : !row?.data?.server) continue; // on both sides, or on neither
        try { rec?.blob ? await sendFile(mark, id, where, rec) : await fetchFile(mark, id, store, row.data); }
        catch (e) { if (e instanceof Stop) throw e; if (e.code === "no-storage") { noStorage.url = url; noStorage.at = Date.now(); return; } skipFile.set(id, rec?.blob && [400, 413, 415, 422].includes(e.status) ? Infinity : Date.now() + (e.status === 404 ? 600000 : 120000)); }
      }
    } catch { /* next round */ } finally { moving = false; }
  }
  async function raw(path, opt) {
    const r = await fetch(backend.url.trim().replace(/\/+$/, "") + path, { ...opt, headers: { ...opt?.headers, Authorization: "Bearer " + backend.token }, signal: AbortSignal.timeout(300000) });
    if (!r.ok) { const d = await r.json().catch(() => ({})); throw Object.assign(new Error(d.error || "file"), { status: r.status, code: [404, 405, 501, 503].includes(r.status) && opt?.method === "POST" ? "no-storage" : d.code }); }
    return r;
  }
  async function sendFile(mark, id, where, rec) {
    const type = rec.mime || rec.type || rec.blob.type || "";
    if (!canWrite(BY_KIND.get("file")) || rec.blob.size > FILE_MAX || !/^(?:image|video)\//.test(type)) { skipFile.set(id, Infinity); return; }
    const ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "video/webm": "webm", "video/quicktime": "mov" }[type] || "mp4";
    const done = await (await raw("/api/media?workspace_id=" + state.ws + "&filename=" + id + "." + ext, { method: "POST", headers: { "Content-Type": type }, body: rec.blob })).json(); guard(mark);
    const server = done.asset?.id || done.item?.id || done.media?.id || done.id; if (!server) return skipFile.set(id, Infinity);
    const data = { server, where, mime: type, size: rec.blob.size, w: rec.width || rec.w || 0, h: rec.height || rec.h || 0, ...(rec.kind ? { kind: rec.kind } : {}) }, base = rows.get(rowKey("file", id))?.rev || 0;
    const r = (await call("/api/workspaces/" + state.ws + "/records", { records: [{ kind: "file", id, base, data }] })).results?.[0]; guard(mark);
    if (r?.ok) setRow("file", id, { rev: r.rev, data }); else if (r?.current) setRow("file", id, { rev: r.current.rev, data: r.current.data });
    await saveRows();
  }
  async function fetchFile(mark, id, store, data) {
    if (!/^med_[0-9a-f]{18}$/.test(data.server || "")) return;
    const room = await navigator.storage?.estimate?.().catch(() => null); if (room?.quota && room.quota - room.usage < (data.size || 0) * 1.2 + 5e6) return skipFile.set(id, Date.now() + 600000);
    const blob = await (await raw("/api/media/" + data.server + "/blob")).blob(); guard(mark); if (!blob.size) return;
    const mime = data.mime || blob.type;
    await store.put({ id, name: id, kind: data.kind || (/^video\//.test(mime) ? "video" : "image"), mime, type: mime, size: blob.size, width: data.w, height: data.h, w: data.w, h: data.h, blob: new Blob([blob], { type: mime }), storage: "idb", createdAt: Date.now(), at: new Date().toISOString() });
  }
  /* For the message in place of a picture that is not here */
  const fileText = id => rows.get(rowKey("file", id))?.data?.server ? "The file is on its way from the server." : "The file is on the device where you added it.";

  /* ---------- what the person sees ---------- */
  function busy(on) { if (busyNow !== on) { busyNow = on; paint(); } }
  /* What to say: [colour of the dot, short text for the top bar, sentence for Settings]. null: nothing to say, as without a server. */
  function text() {
    if (!signedIn()) return state.scope && state.scope.split("|")[0] ? ["", "Sign in again", "Saved here. Sign in again to sync"] : null;
    if (status === "old") return null;
    if (status === "owner") return ["err", "Not syncing", "Not syncing. Choose above what happens with the data of this browser"];
    if (busyNow) return ["busy", "Syncing", "Syncing"];
    if (!state.gen && !lastError) return null;
    if (state.paused) return ["", "Sync paused", "Saved here. Sync is paused"];
    if (state.ask) return ["err", "Sync has a question", "Saved here. Nothing is shared before you answer"];
    if (full) return ["err", "Browser full", "This browser is full, so changes from other devices can not be saved here"];
    if (lastError === "offline") return ["err", "Server not reachable", "Saved here. The server can not be reached. Everything is sent when it is back"];
    if (lastError === "slow") return ["", "Saved here", "Saved here. The server is busy, so it is sent in a moment"];
    if (lastError === "gone") return ["err", "No access", "Saved here. You no longer have access to this team"];
    if (lastError) return ["err", "Not in sync", "Saved here. The server did not accept the last sync" + (lastText ? ": " + lastText.replace(/\.$/, "") : "")];
    if (unsent) return ["", "Saved here", "Saved here. It is sent in a moment"];
    return state.at ? ["on", "In sync " + when(state.at), "In sync " + when(state.at)] : null;
  }
  /* The line in the top bar. It is there only with a server, and opens Settings. */
  let unsent = false;
  function paint() {
    const t = text(), said = document.querySelector("#sync-panel>[role=status]"); let line = document.getElementById("sync-state");
    if (said && said.textContent !== sentence(t)) said.textContent = sentence(t);
    /* Sending and getting by hand is not needed while this runs by itself */
    const auto = signedIn() && !!state.ws && !state.paused && status !== "old", note = document.getElementById("be-status");
    document.documentElement.classList.toggle("is-synced", auto); if (auto && note && /may be out of date/.test(note.textContent)) note.textContent = "";
    if (!t) { if (line) line.hidden = true; return; }
    if (!line) {
      const bar = document.querySelector(".topbar-left"); if (!bar) return;
      line = el("button", "sync-state"); line.id = "sync-state"; line.type = "button"; line.append(el("span", "syncdot"), el("span", "sync-words"));
      line.addEventListener("click", () => { openSection("settings/login"); });
      bar.append(line);
    }
    line.hidden = false; line.dataset.state = t[0]; line.firstChild.className = "syncdot" + (t[0] ? " " + t[0] : "");
    if (line.lastChild.textContent !== t[1]) line.lastChild.textContent = t[1];
    line.title = t[2]; line.setAttribute("aria-label", t[2] + ". Open sync settings");
  }
  const el = (tag, cls, words) => { const e = document.createElement(tag); if (cls) e.className = cls; if (words !== undefined) e.textContent = words; return e; };
  const button = (words, cls, fn) => { const b = el("button", cls, words); b.type = "button"; b.addEventListener("click", fn); return b; };
  const WHY = { looks_secret: "It contains something that looks like a password or an access key.", too_big: "It is too large for the server.", full: "The server has no more room for this workspace.", unknown_kind: "The server needs an update for this." };
  const fieldName = path => String(path.filter(p => !/^#|^\d+$|^[{"[]/.test(String(p))).pop() || "text").replace(/_/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  const sentence = t => (t ? t[2] + "." : "Not synced yet.") + (state.at && !state.paused && !state.ask && !lastError ? " Changes travel to every device where you sign in with this account." : "");
  function paintPanel() {
    const after = document.getElementById("sync-banner"); if (!after) return;
    let box = document.getElementById("sync-panel");
    if (!box) { box = el("section", "sync-panel"); box.id = "sync-panel"; box.setAttribute("aria-label", "Sync"); after.after(box); }
    const live = signedIn() && status !== "old" && !!state.gen; box.hidden = !live && !keptList.length; if (box.hidden) return;
    const focus = document.activeElement && box.contains(document.activeElement) ? document.activeElement.textContent : "";
    const out = [el("h3", "", live ? "Sync" : "Changes from other devices")], t = text(), line = el("p", "hintline"); line.setAttribute("role", "status"); if (live) out.push(line);
    line.textContent = sentence(t);
    if (!live) { /* only the lists below */ }
    else if (state.ask) {
      out.push(el("p", "", "Contacts, sites, campaigns, competitors and WhatsApp chats of this browser (" + many(state.ask.items, "item") + ") would become visible to the team “" + state.ask.name + "” with " + many(state.ask.members, "person").replace("persons", "people") + "."));
      const r = el("div", "row"); r.append(button("Share with the team", "btn", () => answer(false)), button("Keep them private", "ghost", () => answer(true))); out.push(r);
    } else if (status !== "owner") {
      const r = el("div", "row"); r.append(state.paused ? button("Sync again", "btn", () => pause(false)) : button("Sync now", "ghost", () => run()));
      if (!state.paused) r.append(button("Pause sync", "ghost", () => pause(true)));
      out.push(r);
      if (state.ws && state.name) {
        const p = el("p", "hintline", state.private ? "Contacts, sites, campaigns and chats stay on this device. Only your own posts and settings sync. " : state.shared ? "Shared with the team “" + state.name + "”" + (role === "viewer" ? ". You can look at its data but not change it, so your own changes stay on this device" : "") + ". " : "");
        if (state.private) p.append(button("Share with the team", "plain", () => answer(false)));
        if (p.textContent) out.push(p);
      }
      const others = (workspaces || []).filter(w => w.id !== state.ws);
      if (state.ws && others.length) {
        const label = el("label", "flabel", "Team of this workspace"), sel = el("select"); sel.id = "sync-team"; label.htmlFor = "sync-team";
        (workspaces || []).forEach(w => { const o = el("option", "", w.name + " (" + w.role + ")"); o.value = String(w.id); o.selected = w.id === state.ws; sel.append(o); });
        sel.addEventListener("change", () => { const id = Number(sel.value); changeTeam(id).finally(paintPanel); }); out.push(label, sel);
      }
    }
    const stay = refused(), list = (title, items) => { if (!items.length) return; out.push(el("h4", "", title)); const ul = el("ul", "sync-list"); items.forEach(i => ul.append(i)); out.push(ul); };
    const row = (title, words, ...acts) => { const li = el("li"), d = el("div"); d.append(el("b", "", cap(title)), el("p", "", words)); li.append(d); const a = el("div", "sync-acts"); a.append(...acts); if (acts.length) li.append(a); return li; };
    if (waitingPosts) out.push(el("p", "hintline", many(waitingPosts, "post") + " marked Ready " + (waitingPosts === 1 ? "is" : "are") + " past the planned time. The server keeps " + (waitingPosts === 1 ? "it" : "them") + " as a draft, so nothing goes out late. Choose a new time to plan " + (waitingPosts === 1 ? "it" : "them") + " again."));
    list("Changed on two devices", keptList.filter(x => x.type === "clash").map(x => row(x.title, (x.here ? "The newer version is used. Yours from this browser said, in " : (x.by || "The other device") + " wrote, in ") + x.fields.map(f => fieldName(f.path) + ": “" + String(f.value).replace(/\s+/g, " ").slice(0, 200) + "”").join(" "),
      ...(x.list === "notes" ? [] : [button("Use this version", "ghost small", () => useOther(x))]), button("Dismiss", "plain small", () => unkeep(x)))));
    list("Removed on another device", keptList.filter(x => x.type === "removed").map(x => row(x.title, "Removed " + day(x.at) + (x.by ? " by " + x.by : "") + ".", ...(x.item ? [button("Bring back", "ghost small", () => bringBack(x))] : []), button("Dismiss", "plain small", () => unkeep(x)))));
    list("Back again", keptList.filter(x => x.type === "back").map(x => row(x.title, "You deleted it here while it was changed on another device, so it is back.", button("Dismiss", "plain small", () => unkeep(x)))));
    list("Only on this device", stay.map(r => row(r.stay.title || BY_KIND.get(r.kind).one, WHY[r.stay.code] || "The server did not accept it.")));
    box.replaceChildren(...out);
    if (focus) [...box.querySelectorAll("button")].find(b => b.textContent === focus)?.focus();
  }

  /* ---------- what the buttons do ---------- */
  const store2 = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); told.add(key); KINDS.filter(d => d.key === key).forEach(d => cache.delete(d.kind)); tellPages(); return true; } catch { toast("This browser is full. Nothing was changed."); return false; } };
  function bringBack(x) {
    const def = BY_KIND.get(x.kind), key = def ? def.key : LISTS[x.list]; if (!key || !x.item) return;
    let ok = false; const item = x.list === "posts" ? { ...x.item, server_id: null } : x.item;
    if (def?.shape === "map") ok = store2(key, { ...(parse(read(key), {}) || {}), [x.id]: x.item });
    else if (def?.shape === "one") ok = store2(key, x.item);
    else { const list = parse(read(key), []), idOf = y => def ? recId(def, y) : rowId(x.list, y), id = idOf(item); ok = (Array.isArray(list) ? list : []).some(y => idOf(y) === id) || store2(key, [...(Array.isArray(list) ? list : []), item]); }
    if (ok) { toast(cap(x.title) + " is back"); void unkeep(x); soon(500); }
  }
  /* Puts the version that was set aside in place. The one in use takes its spot in the list, so this can be turned around. */
  function useOther(x) {
    const def = BY_KIND.get(x.kind), key = def ? def.key : LISTS[x.list], all = parse(read(key), null);
    const item = def?.shape === "one" ? all : def?.shape === "map" ? all?.[x.id] : Array.isArray(all) ? all.find(y => plain(y) && (def ? recId(def, y) : rowId(x.list, y)) === x.id) : null;
    if (!item) return toast(cap(x.title) + " is no longer here");
    const fields = x.fields.map(f => {
      let o = item; for (const p of f.path.slice(0, -1)) o = Array.isArray(o) ? o.find(y => itemKey(y) === p) : o?.[p];
      const last = f.path[f.path.length - 1]; if (!o || typeof o !== "object") return null;
      const was = o[last]; o[last] = f.value; return { path: f.path, value: was };
    }).filter(Boolean);
    if (!fields.length) return toast("That part of it is no longer here");
    if (!store2(key, all)) return;
    x.fields = fields.filter(f => typeof f.value === "string" && f.value.trim()); x.here = false; x.by = "The version you replaced";
    toast("The other version is in use"); void unkeep(x); if (x.fields.length) void keep([{ ...x }]); soon(500);
  }
  function answer(keepPrivate) {
    loadState(); const ws = state.ask?.ws || state.ws; delete state.ask;
    if (keepPrivate) { state.private = true; state.share = ws; } else { delete state.private; state.share = ws; }
    state.pick = ws; state.cursor = 0; saveState(); void run();
  }
  function pause(on) { loadState(); if (on) state.paused = true; else delete state.paused; saveState(); if (on) { paint(); paintPanel(); } else void run(); }
  /* Another team: the shared data of the first one leaves this browser, after all of it is on the server */
  async function changeTeam(id) {
    const to = (workspaces || []).find(w => w.id === id); if (!to || id === state.ws) return;
    const has = localTeamItems();
    if (has && !(await askConfirm("Open the data of “" + to.name + "” in this workspace? Contacts, sites, campaigns and chats of “" + state.name + "” leave this browser. They stay on the server, and come back when you choose “" + state.name + "” again.", { okLabel: "Change team" }))) return;
    await run(); loadState();
    if (lastError || changes().length || refused().some(r => !BY_KIND.get(r.kind).own) || (has && role === "viewer" && unsaved()) || state.private)
      return toast("Not changed. Some items of “" + state.name + "” are not on the server yet. See the list under Sync.");
    for (const def of KINDS.filter(d => !d.own && !d.virtual)) {
      const map = here(def, true); if (!map || !map.size) continue;
      if (!def.sent) put(def, new Map([...map.keys()].map(k => [k, null])));
    }
    for (const row of [...rows.values()]) if (!BY_KIND.get(row.kind)?.own) setRow(row.kind, row.id, null);
    await saveRows(); Object.assign(state, { ws: null, pick: id, share: id, cursor: 0 }); saveState(); tellPages(); await run();
    toast("This workspace now shows “" + to.name + "”");
  }
  /* A viewer's own changes can not be sent. They must not be lost either. */
  const unsaved = () => KINDS.some(d => !d.own && !d.virtual && !d.sent && [...(here(d) || [])].some(([id, x]) => rows.get(rowKey(d.kind, id))?.c !== canon(x)));

  /* ---------- start ---------- */
  window.OmniSync = {
    touched, run, paint, agreed, agree, join, fileText,
    keep: async list => { await keep(list); const gone = list.filter(x => x.type === "removed" && x.item); if (running && gone.length) say(gone); },
    /* "Clear all data" and moving data away: nothing may be read back in before the page reloads */
    stop() { stopped = true; clearTimeout(timer); }, start() { stopped = false; soon(500); },
    async now() { await run(); const t = text(); toast(t ? t[2] : "Saved here"); },
    /* sign-in or sign-out */
    session() { status = ""; lastError = ""; role = ""; schema.ok = null; loadState(); if (signedIn()) soon(1200); else { clearTimeout(timer); timer = 0; paintPanel(); } },
    /* is this workspace kept in sync by itself, so that nobody has to press Send or Get */
    on: () => signedIn() && !!state.ws && !state.paused && state.scope === scope(),
    words: () => (text() || [])[1] || "", items: localItems, kinds: KINDS.map(d => d.kind),
    /* everything this workspace keeps under synced keys, for the move to a workspace of its own */
    _debug: () => ({ state: copy(state), running: !!running, status, lastError, lastText, rows: rows.size, kept: keptList.length }),
  };
  const wake = () => { if (signedIn() && !document.hidden) soon(Math.max(300, 4000 - Date.now() + (state.at || 0))); };
  window.addEventListener("focus", wake); document.addEventListener("visibilitychange", wake);
  window.addEventListener("online", () => { if (signedIn()) soon(300); });
  setInterval(() => { if (signedIn() && !document.hidden) void run(); }, EVERY);
  /* another tab of this workspace did the work */
  window.addEventListener("storage", e => { if (e.isTrusted !== false && e.key === STATE) { loadState(); if (!running) { paint(); if (!document.hidden) loadRows().then(paintPanel, () => {}); } } else if (e.isTrusted && KEYS.has(e.key)) touched(e.key); });
  loadKept().then(paintPanel); paint(); if (signedIn()) soon(1500);
})();
