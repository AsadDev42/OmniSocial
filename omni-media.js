/* Photos and videos: upload in Write a post, thumbnails in Queue, the viewer, Library > Media, and files in a backup.
   The files live in IndexedDB on this device. A post keeps only their description (post.files). */
(() => {
  "use strict";
  const DB = "omnisocial-media-v1", STORE = "blobs", LIB_KEY = "sm-media-files", OLD_LIB_KEY = "sm-media-library";
  const MAX_FILES = 10, MAX_LIB = 500, MAX_PHOTO = 30e6, MAX_VIDEO = 200e6;
  const UNDO_MS = 30000, DAY_MS = 864e5;
  const $ = id => document.getElementById(id);
  const plus = (n, one, many) => n + " " + (n === 1 ? one : many);
  const size = b => b < 1e6 ? Math.max(1, Math.round(b / 1e3)) + " KB" : (b / 1e6).toFixed(b < 1e7 ? 1 : 0) + " MB";
  const clock = s => { s = Math.round(s); return s >= 3600 ? Math.floor(s / 3600) + ":" + String(Math.floor(s % 3600 / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0") : Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const word = f => f.kind === "video" ? "video" : "photo";
  const nouns = list => { const v = list.filter(f => f.kind === "video").length, p = list.length - v;
    return [p ? plus(p, "photo", "photos") : "", v ? plus(v, "video", "videos") : ""].filter(Boolean).join(" and "); };
  const newId = () => "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  const clean = v => OmniPostParts.cleanFiles(v);
  const describe = r => clean([{ id: r.id, name: r.name, kind: r.kind, mime: r.mime, size: r.size, w: r.width, h: r.height }])[0];
  const svg = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = { swap: svg('<path d="M4 9h13l-4-4M20 15H7l4 4"/>'), left: svg('<path d="m15 6-6 6 6 6"/>'), right: svg('<path d="m9 6 6 6-6 6"/>'), x: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
    photo: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m21 16-5-5-9 9"/>'),
    video: svg('<rect x="3" y="5" width="13" height="14" rx="2"/><path d="m16 10 5-3v10l-5-3"/>'), play: '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>' };

  /* ---------- storage ---------- */
  let opening = null;
  function openDb(version) {
    return new Promise((ok, no) => {
      const req = version ? indexedDB.open(DB, version) : indexedDB.open(DB);
      req.onupgradeneeded = () => { for (const [name, key] of [[STORE, "id"], ["drafts", "key"]]) if (!req.result.objectStoreNames.contains(name)) req.result.createObjectStore(name, { keyPath: key }); };
      req.onsuccess = () => { const d = req.result;
        if (!d.objectStoreNames.contains(STORE)) { const next = d.version + 1; d.close(); openDb(next).then(ok, no); return; }
        d.onversionchange = () => { d.close(); opening = null; }; d.onclose = () => { opening = null; }; ok(d); };
      req.onerror = () => no(req.error); req.onblocked = () => no(new Error("Storage is busy in another tab"));
    });
  }
  const db = () => opening || (opening = openDb().catch(e => { opening = null; throw e; }));
  async function run(mode, fn, name = STORE) {
    const d = await db();
    return new Promise((ok, no) => {
      const t = d.transaction(name, mode); let out;
      t.oncomplete = () => ok(Array.isArray(out) ? out.map(r => r.result) : out && out.result);
      t.onabort = t.onerror = () => no(t.error || new Error("Storage failed"));
      out = fn(t.objectStore(name));
    });
  }
  const getRec = id => run("readonly", s => s.get(id));
  const getMany = ids => ids.length ? run("readonly", s => ids.map(id => s.get(id))) : Promise.resolve([]);
  const allRecs = () => run("readonly", s => s.getAll());
  const patch = (ids, fields) => run("readwrite", s => { ids.forEach(id => { const g = s.get(id); g.onsuccess = () => { if (g.result) s.put({ ...g.result, ...fields }); }; }); });
  async function blobOf(rec) {
    if (rec && rec.blob) return rec.blob;
    if (!rec || rec.storage !== "opfs" || !navigator.storage || !navigator.storage.getDirectory) return null;
    try { // files saved by an older version
      const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle("omnisocial-media");
      return new Blob([await (await dir.getFileHandle(rec.opfsName || rec.id + ".bin")).getFile()], { type: rec.mime });
    } catch { return null; }
  }
  /* Chrome plays an MOV file only when it is not announced as QuickTime. */
  const playUrl = (rec, blob) => URL.createObjectURL(rec.kind === "video" && /quicktime/.test(rec.mime) ? new Blob([blob], { type: "video/mp4" }) : blob);

  /* The first answer can take seconds, so it is asked for early and reused for a short while. */
  let space = null, spaceAt = 0;
  function freeSpace(fresh) {
    if (!space || fresh || Date.now() - spaceAt > 20000) { spaceAt = Date.now();
      space = (async () => { try { const e = await navigator.storage.estimate(); return e && e.quota ? Math.max(0, e.quota - (e.usage || 0)) : Infinity; } catch { return Infinity; } })(); }
    return space;
  }
  const fullText = free => "There is not enough space left in this browser" + (Number.isFinite(free) ? " (" + size(free) + " free)" : "") + ". Delete files you no longer need in Library, Media, or paste a link instead.";

  /* ---------- reading a file ---------- */
  async function sniff(blob) {
    const b = new Uint8Array(await blob.slice(0, 16).arrayBuffer()), t = String.fromCharCode(...b), box = t.slice(4, 8), brand = t.slice(8, 12);
    if (b[0] === 0xFF && b[1] === 0xD8) return "image/jpeg";
    if (t.startsWith("\x89PNG")) return "image/png";
    if (t.startsWith("GIF8")) return "image/gif";
    if (t.startsWith("RIFF") && brand === "WEBP") return "image/webp";
    if (box === "ftyp") return /^(hei|hev|mif1|msf1)/.test(brand) ? "image/heic" : /^avi[fs]/.test(brand) ? "image/avif" : brand === "qt  " ? "video/quicktime" : "video/mp4";
    if (["moov", "mdat", "wide", "free", "skip"].includes(box)) return "video/quicktime";
    if (b[0] === 0x1A && b[1] === 0x45 && b[2] === 0xDF && b[3] === 0xA3) return "video/webm";
    if (t.startsWith("BM")) return "image/bmp";
    return "";
  }
  async function shrink(src, w, h, max = 480) {
    const k = Math.min(1, max / Math.max(w, h)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
    return new Promise(ok => c.toBlob(b => b && b.type === "image/webp" ? ok(b) : c.toBlob(ok, "image/jpeg", .82), "image/webp", .82));
  }
  async function readPhoto(blob, convert) {
    const url = URL.createObjectURL(blob), img = new Image();
    try {
      img.src = url; await img.decode();
      const w = img.naturalWidth, h = img.naturalHeight; if (!w || !h) throw new Error("empty");
      let out = blob;
      if (convert) { const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(img, 0, 0);
        out = await new Promise(ok => c.toBlob(ok, "image/jpeg", .92)); if (!out) throw new Error("convert"); }
      return { blob: out, w, h, duration: 0, thumb: await shrink(img, w, h).catch(() => null) };
    } finally { URL.revokeObjectURL(url); }
  }
  function readVideo(blob, mime) {
    return new Promise(ok => {
      const v = document.createElement("video"), url = playUrl({ kind: "video", mime }, blob), out = { blob, w: 0, h: 0, duration: 0, thumb: null };
      let done = false;
      const end = () => { if (done) return; done = true; clearTimeout(timer); v.removeAttribute("src"); v.load(); URL.revokeObjectURL(url); ok(out); };
      const timer = setTimeout(end, 12000);
      v.muted = true; v.playsInline = true; v.preload = "auto";
      v.onloadedmetadata = () => { out.w = v.videoWidth; out.h = v.videoHeight; out.duration = Number.isFinite(v.duration) ? v.duration : 0;
        if (!out.w) return end(); v.currentTime = Math.min(1, (out.duration || 2) / 4); };
      v.onseeked = async () => { if (done) return; try { out.thumb = await shrink(v, out.w, out.h); } catch { /* no poster frame */ } end(); };
      v.onerror = end; v.src = url;
    });
  }
  /* Checks one file, makes its thumbnail and saves it. Throws an Error with the reason in plain words. */
  async function store1(file, name, id) {
    const label = "“" + name + "”", no = why => { throw Object.assign(new Error(label + " " + why), { plain: true }); };
    if (!file.size) no("is empty.");
    if (/svg/i.test(file.type) || /\.svg$/i.test(name)) no("is an SVG drawing. Save it as PNG or JPG first.");
    let mime = await sniff(file);
    if (!mime || (mime === "video/webm" && /\.mkv$/i.test(name))) no("cannot be used. Add a JPG, PNG, WebP or GIF photo, or an MP4, MOV or WebM video.");
    const kind = mime.slice(0, 5) === "video" ? "video" : "image", cap = kind === "video" ? MAX_VIDEO : MAX_PHOTO;
    if (file.size > cap) no("is " + size(file.size) + ". " + (kind === "video" ? "Videos" : "Photos") + " can be up to " + size(cap) + " here. Make it smaller, or paste a link to it.");
    const free = await freeSpace(); if (free < file.size * 1.05 + 2e6) no("was not added. " + fullText(free));
    let info; const convert = /heic|avif|bmp/.test(mime);
    if (kind === "video") info = await readVideo(file, mime);
    else try { info = await readPhoto(file, convert); } catch { no(mime === "image/heic" ? "is an iPhone HEIC photo that this browser cannot open. Save it as JPG and add it again." : "could not be opened. The file may be damaged."); }
    if (convert) { mime = "image/jpeg"; name = name.replace(/\.[a-z0-9]{2,5}$/i, "") + ".jpg"; }
    const rec = { id: id || newId(), name: name.slice(0, 160), kind, mime, size: info.blob.size, width: info.w, height: info.h, duration: info.duration,
      blob: new Blob([info.blob], { type: mime }), thumb: info.thumb, storage: "idb", createdAt: Date.now(), bornAt: Date.now() };
    try { await run("readwrite", s => { s.put(rec); }); }
    catch (e) { no(/quota/i.test(String(e && e.name)) ? "was not added. " + fullText(await freeSpace(true)) : "was not added. This browser does not allow saving files here, which is usual in a private window. Paste a link instead."); }
    remember(rec);
    if (!store1.asked && navigator.storage && navigator.storage.persist) { store1.asked = true; navigator.storage.persist().catch(() => {}); }
    return rec;
  }

  /* ---------- small pictures in lists ---------- */
  const thumbs = new Map(); // id -> { url, duration, missing }
  function remember(rec) {
    const old = thumbs.get(rec.id); if (old && old.url && old.url.startsWith("blob:")) URL.revokeObjectURL(old.url);
    const t = { url: rec.thumb ? URL.createObjectURL(rec.thumb) : (/^data:image\//.test(rec.thumbSrc || "") ? rec.thumbSrc : ""), duration: +rec.duration || 0, missing: false };
    thumbs.set(rec.id, t); return t;
  }
  const inner = (t, kind) => (t.missing ? `<span class="om-gone">${ICON[kind === "video" ? "video" : "photo"]}<span>Not on this device</span></span>`
    : t.url ? `<img src="${esc(t.url)}" alt="" draggable="false">` : `<span class="om-gone">${ICON[kind === "video" ? "video" : "photo"]}</span>`)
    + (kind === "video" && !t.missing ? `<span class="om-len">${ICON.play}${t.duration ? clock(t.duration) : "Video"}</span>` : "");
  function thumbHTML(f) {
    const t = thumbs.get(f.id);
    if (!t) hydrateSoon();
    return `<span class="om-th${t ? " on" : ""}" data-om-th="${esc(f.id)}" data-om-kind="${f.kind}">${t ? inner(t, f.kind) : ""}</span>`;
  }
  let hydrating = 0;
  function hydrateSoon() { if (!hydrating) hydrating = requestAnimationFrame(() => { hydrating = 0; hydrate(); }); }
  async function hydrate() {
    const need = [...new Set([...document.querySelectorAll("[data-om-th]:not(.on)")].map(el => el.dataset.omTh))];
    const ask = need.filter(id => !thumbs.has(id));
    let recs = []; try { recs = await getMany(ask); } catch { recs = ask.map(() => undefined); }
    ask.forEach((id, i) => { if (recs[i]) remember(recs[i]); else thumbs.set(id, { url: "", duration: 0, missing: true }); });
    document.querySelectorAll("[data-om-th]:not(.on)").forEach(el => { const t = thumbs.get(el.dataset.omTh); if (t) { el.classList.add("on"); el.innerHTML = inner(t, el.dataset.omKind); } });
    for (const rec of recs.filter(r => r && !r.thumb && !r.thumbSrc && !r.noThumb)) { // a restored or older file: make its thumbnail once
      const blob = await blobOf(rec); if (!blob) continue;
      const info = rec.kind === "video" ? await readVideo(blob, rec.mime) : await readPhoto(blob).catch(() => null);
      const add = info && info.thumb ? { thumb: info.thumb, width: info.w, height: info.h, duration: info.duration || rec.duration || 0 } : { noThumb: true };
      await patch([rec.id], add).catch(() => {}); remember({ ...rec, ...add });
      document.querySelectorAll(`[data-om-th="${CSS.escape(rec.id)}"]`).forEach(el => { el.innerHTML = inner(thumbs.get(rec.id), rec.kind); });
    }
  }
  const forgetMissing = () => { [...thumbs].forEach(([id, t]) => { if (t.missing) thumbs.delete(id); }); document.querySelectorAll("[data-om-th].on").forEach(el => { if (!thumbs.has(el.dataset.omTh)) { el.classList.remove("on"); el.innerHTML = ""; } }); hydrateSoon(); };

  /* ---------- which files are still needed ----------
     A file is deleted only after it was removed on purpose (or never saved for a day), the undo time is over,
     and no saved data in this browser mentions it, in any workspace. */
  const keepers = [];
  let sweepTimer = 0;
  async function usage(memory = true) {
    let kept = "", draft = "";
    const saved = [...Object.keys(localStorage).map(k => [k, localStorage.getItem(k) || ""]), ...(window.OmniWorkspaces?.hidden() || [])];
    for (const [k, v] of saved) { if (/composer-draft/.test(k)) draft += v; else kept += v + "\n"; }
    if (memory) { kept += JSON.stringify(posts.map(p => p.files || 0)); draft += JSON.stringify([cur, preEditDraft]); }
    for (const fn of keepers) kept += JSON.stringify(await fn() || "");
    kept += JSON.stringify(await run("readonly", s => s.getAll(), "drafts").catch(() => []));
    return id => kept.includes(id) ? "kept" : draft.includes(id) ? "draft" : "";
  }
  function release(ids) {
    ids = [...new Set(ids)]; if (!ids.length) return;
    patch(ids, { releasedAt: Date.now() }).catch(() => {});
    clearTimeout(sweepTimer); sweepTimer = setTimeout(sweep, UNDO_MS + 10000);
  }
  async function drop(ids) {
    await run("readwrite", s => { ids.forEach(id => s.delete(id)); });
    ids.forEach(id => { const t = thumbs.get(id); if (t && t.url.startsWith("blob:")) URL.revokeObjectURL(t.url); thumbs.delete(id); });
  }
  async function sweep() {
    try {
      const marked = (await allRecs()).filter(r => r.releasedAt || r.bornAt); if (!marked.length) return;
      const use = await usage(), now = Date.now(), gone = [], safe = [], waiting = [];
      for (const r of marked) {
        const u = use(r.id);
        if (u === "kept") safe.push(r.id);
        else if (u === "draft") { if (r.releasedAt) waiting.push(r.id); }
        else if (r.releasedAt ? now - r.releasedAt > UNDO_MS : now - r.bornAt > DAY_MS) gone.push(r.id);
      }
      if (safe.length) await patch(safe, { releasedAt: 0, bornAt: 0 });
      if (waiting.length) await patch(waiting, { releasedAt: 0, bornAt: now });
      if (gone.length) { await drop(gone); paintLibrary(); }
    } catch (e) { console.warn("Media clean up skipped", e); }
  }

  /* ---------- the post being written ---------- */
  let cur = [], session = 0, busy = 0, problems = [], linkOpen = false;
  const area = $("p-media-area"), fileInput = $("p-media-file"), linkInput = $("p-media");
  const say = text => { const el = $("om-live"); if (el) el.textContent = text; };
  const targets = () => [$("p-platform").value, ...(window.__crossSelection ? window.__crossSelection() : [])];

  function build() {
    area.classList.add("om-area"); area.setAttribute("role", "group"); area.setAttribute("aria-labelledby", "om-title");
    const pick = fileInput.closest("label"), linkLabel = area.querySelector('label[for="p-media"]');
    pick.classList.add("om-add"); $("p-media-name").classList.add("sr-only");
    const head = document.createElement("div"); head.className = "om-head";
    head.innerHTML = '<span class="flabel" id="om-title">Photos and videos</span><span class="om-count" id="om-count"></span>';
    const tiles = document.createElement("ul"); tiles.className = "om-tiles"; tiles.id = "om-tiles"; tiles.hidden = true;
    const bar = document.createElement("div"); bar.className = "om-bar";
    bar.append(pick);
    bar.insertAdjacentHTML("beforeend", '<button type="button" class="ghost" data-om="pick">From library</button><button type="button" class="ghost" data-om="link" aria-expanded="false" aria-controls="om-link">Paste a link</button><span class="om-tip" id="om-tip"></span>');
    const link = document.createElement("div"); link.className = "om-link"; link.id = "om-link"; link.hidden = true;
    const row = document.createElement("div"); row.className = "om-linkrow"; row.append(linkInput);
    row.insertAdjacentHTML("beforeend", '<button type="button" class="ghost" data-om="unlink">Remove link</button>');
    link.append(linkLabel, row);
    area.append(head, tiles, bar, link);
    area.insertAdjacentHTML("beforeend", '<ul class="om-bad" id="om-bad" role="alert" hidden></ul><div class="om-note" id="om-note"></div><p class="sr-only" id="om-live" role="status"></p>');
  }

  function paint() {
    const list = $("om-tiles");
    list.hidden = !cur.length && !busy;
    list.innerHTML = cur.map((f, i) => `<li class="om-tile" data-om-id="${esc(f.id)}">
      <button type="button" class="om-box" data-om="view" data-om-i="${i}" aria-label="Open ${word(f)} ${i + 1} of ${cur.length}: ${esc(f.name)}">${thumbHTML(f)}<span class="om-n" aria-hidden="true">${i + 1}</span></button>
      <span class="om-name" title="${esc(f.name)}">${esc(f.name)}</span><span class="om-meta">${size(f.size)}${f.w ? ", " + f.w + " x " + f.h : ""}</span>
      <span class="om-ctl"><button type="button" data-om="left" aria-label="Move ${esc(f.name)} earlier" title="Move earlier"${i ? "" : " disabled"}>${ICON.left}</button><button type="button" data-om="right" aria-label="Move ${esc(f.name)} later" title="Move later"${i < cur.length - 1 ? "" : " disabled"}>${ICON.right}</button><button type="button" data-om="swap" aria-label="Replace ${esc(f.name)}" title="Replace">${ICON.swap}</button><button type="button" data-om="remove" aria-label="Remove ${esc(f.name)}" title="Remove">${ICON.x}</button></span>${f.kind === "image" ? `<input class="om-alt" type="text" maxlength="1000" value="${esc(f.alt || "")}" placeholder="Alt text" aria-label="Alt text for ${esc(f.name)}">` : ""}</li>`).join("")
      + (busy ? `<li class="om-tile om-wait"><span class="om-box"><span class="om-th on"><span class="om-gone">${ICON.photo}</span></span></span><span class="om-name">Adding ${busy > 1 ? busy + " files" : "file"}</span><span class="om-meta">Reading and saving</span></li>` : "");
    $("om-count").textContent = cur.length ? cur.length + " of " + MAX_FILES : "";
    const coarse = matchMedia("(pointer:coarse)").matches;
    $("om-tip").textContent = cur.length > 1 ? (coarse ? "Use the arrows to change the order." : "Drag to change the order.") : cur.length ? "" : coarse ? "Up to 10 files." : "or drop files here, or paste a picture";
    const bad = $("om-bad"); bad.hidden = !problems.length;
    bad.innerHTML = problems.map((t, i) => `<li><span>${esc(t)}</span><button type="button" class="plain" data-om="ok" data-om-i="${i}" aria-label="Hide this message">${ICON.x}</button></li>`).join("");
    paintLink(); paintNote(); hydrateSoon();
  }
  function paintLink() {
    const has = !!linkInput.value.trim(), open = has || linkOpen;
    $("om-link").hidden = !open; area.querySelector('[data-om="link"]').setAttribute("aria-expanded", String(open));
    area.querySelector('[data-om="unlink"]').textContent = has ? "Remove link" : "Close";
  }
  /* cur changed because of the user: redraw, keep the draft, refresh the preview. */
  function changed() { paint(); renderPreview(); window.__saveComposerDraft(); }

  /* A new file takes the place of an old one. */
  let swapId = "";
  async function replaceFile(id, file) {
    const old = cur.find(f => f.id === id), mine = session; if (!old || !file) return;
    const rec = (await addFiles([file], "", 1))[0]; if (!rec || mine !== session) return;
    const swap = (out, back) => { const i = cur.findIndex(f => f.id === out.id); if (i < 0) return; cur = cur.filter(f => f.id !== back.id); cur.splice(cur.findIndex(f => f.id === out.id), 1, back); changed(); release([out.id]); };
    const now = cur.find(f => f.id === rec.id); swap(old, now);
    area.querySelector(`[data-om-id="${CSS.escape(rec.id)}"] [data-om="swap"]`)?.focus();
    toast((old.kind === "video" ? "Video" : "Photo") + " replaced", () => mine === session ? swap(now, old) : toast("That post is no longer open"));
  }
  async function addFiles(files, where, spare = 0) {
    files = [...files]; if (!files.length) return [];
    const mine = session, added = [], toLibrary = where === "library";
    problems = [];
    let room = toLibrary ? MAX_LIB - library().length : MAX_FILES + spare - cur.length;
    if (!toLibrary) { busy += files.length; paint(); }
    for (const f of files) {
      const name = String(f.name || "").replace(/[\u0000-\u001F]/g, "").trim() || "File";
      try {
        if (room <= 0) throw new Error("“" + name + "” was not added. " + (toLibrary ? "The library holds up to " + MAX_LIB + " files." : "A post can have up to " + MAX_FILES + " files."));
        if (!toLibrary && cur.some(c => c.name === name.slice(0, 160) && c.size === f.size)) throw new Error("“" + name + "” is already in this post.");
        const rec = await store1(f, name);
        if (!toLibrary && mine !== session) { release([rec.id]); continue; } // another post was opened meanwhile
        if (rec.kind === "video" && !rec.width) problems.push("“" + rec.name + "” was added, but this browser cannot play it. Check that it opens on your phone.");
        room--; added.push(rec);
        if (!toLibrary) cur.push(describe(rec));
      } catch (e) { problems.push(e.plain || /^“/.test(e.message) ? e.message : "“" + name + "” could not be read. Try again."); }
      finally { if (!toLibrary && mine === session) { busy--; paint(); } }
    }
    if (toLibrary) { saveLibrary([...added.map(r => ({ ...describe(r), at: Date.now() })), ...library()]); paintLibrary(); }
    else if (added.length && mine === session) { changed(); say(nouns(added) + " added"); }
    else paint();
    if (toLibrary) toast([added.length ? nouns(added) + " added to the library" : "", problems.join(" ")].filter(Boolean).join(". "));
    return added;
  }
  function move(id, to) {
    const i = cur.findIndex(f => f.id === id); if (i < 0 || to < 0 || to >= cur.length) return;
    cur.splice(to, 0, cur.splice(i, 1)[0]); changed(); say(cur[to].name + " is now number " + (to + 1) + " of " + cur.length);
  }
  function remove(id) {
    const i = cur.findIndex(f => f.id === id); if (i < 0) return;
    const f = cur.splice(i, 1)[0], mine = session; changed(); release([id]);
    const next = area.querySelectorAll('[data-om="remove"]')[Math.min(i, cur.length - 1)]; (next || fileInput).focus();
    toast((f.kind === "video" ? "Video" : "Photo") + " removed", () => {
      if (mine !== session) return toast("That post is no longer open");
      if (cur.length >= MAX_FILES) return toast("This post already has " + MAX_FILES + " files");
      cur.splice(Math.min(i, cur.length), 0, f); changed(); });
  }

  /* What the chosen accounts expect. Hints only: a draft is never blocked. */
  const NEEDS = { Instagram: "a photo or video", TikTok: "a video or photos", YouTube: "a video", Pinterest: "a photo or video" }, FOUR = ["X (Twitter)", "Bluesky"];
  const join = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  const lacking = (platforms, link) => link ? [] : platforms.filter(p => NEEDS[p] && (!cur.length || (p === "YouTube" && !cur.some(f => f.kind === "video"))));
  function paintNote() {
    const el = $("om-note"); if (!el) return;
    const plats = targets(), type = $("p-type").value, link = linkInput.value.trim(), team = $("p-workspace").value, lines = [];
    const need = lacking(plats, link), photos = cur.filter(f => f.kind === "image").length, v = cur.length === 1 && cur[0].kind === "video" ? cur[0] : null;
    if (need.length) lines.push([need.length === 1 ? need[0] + " needs " + NEEDS[need[0]] + ". You can add it later and save a draft now." : join(need) + " need a photo or video. You can add it later and save a draft now."]);
    if (cur.length > 1 && ["post", "text"].includes(type)) lines.push(["Several files are usually posted as a carousel.", "carousel", "Set type to Carousel"]);
    else if (cur.length && type === "text") lines.push(["The post type is Text only, but it has " + nouns(cur) + ".", "post", "Set type to Post"]);
    if (v && v.h > v.w * 1.2 && ["post", "video"].includes(type) && plats.some(p => ["Instagram", "Facebook Page", "TikTok", "YouTube"].includes(p))) lines.push(["This is a tall video.", "reel", "Set type to Reel / Short"]);
    if (cur.length > 4 && plats.some(p => FOUR.includes(p))) lines.push([join(plats.filter(p => FOUR.includes(p))) + " takes up to 4 files in one post."]);
    if (cur.length && team && !link) lines.push(["Your team cannot see files from this device. Paste a public link as well."]);
    const html = lines.map(l => `<p class="hintline">${esc(l[0])}${l[1] ? ` <button type="button" class="plain small" data-om="type" data-om-v="${l[1]}">${l[2]}</button>` : ""}</p>`).join("");
    if (el.innerHTML !== html) el.innerHTML = html;
  }
  /* Asked by app.js just before a post is saved. false = go back to the page. */
  async function okToSave({ status, team }) {
    const link = linkInput.value.trim(), need = status === "ready" ? lacking(targets(), link) : [];
    if (cur.length && team && !link) {
      if (status === "ready") { linkOpen = true; paintLink(); fieldError("The server cannot use a photo or video that is only on this device. Paste a public link to it, or save the post as a draft.", linkInput); return false; }
      if (!(await askConfirm("Your team and the server cannot see photos and videos from this device. They stay with your own copy of the post. Save it without them for the team?", { okLabel: "Save" }))) return false;
    }
    if (!need.length) return true;
    if (await askConfirm(join(need) + (need.length === 1 ? " needs " + NEEDS[need[0]] : " need a photo or video") + ", and this post has none" + (cur.length ? " that fits" : "") + ". Save it as Ready anyway?", { okLabel: "Save as Ready" })) return true;
    area.scrollIntoView({ block: "center" }); fileInput.focus({ preventScroll: true });
    return false;
  }

  /* ---------- live preview ---------- */
  let pv = null, pvKey = "", pvAt = 0, pvUrls = [];
  function mountPreview() {
    const slot = document.querySelector("#pv-body [data-om-preview]");
    const key = cur.map(f => f.id).join();
    if (key !== pvKey) { pvKey = key; pvAt = 0; pvUrls.forEach(u => URL.revokeObjectURL(u)); pvUrls = []; pv = cur.length ? buildPreview(cur) : null; }
    if (!slot || !pv) return;
    slot.replaceWith(pv);
    const track = pv.querySelector(".om-pv-track"); if (pvAt) track.scrollTo({ left: pvAt * track.clientWidth, behavior: "instant" });
  }
  function buildPreview(list) {
    const el = document.createElement("div"); el.className = "om-pv";
    const f0 = list[0], ratio = f0.w && f0.h ? Math.min(1.91, Math.max(.56, f0.w / f0.h)) : 1;
    el.style.setProperty("--om-ratio", ratio.toFixed(3));
    el.innerHTML = `<div class="om-pv-track" tabindex="0" role="group" aria-label="Photos and videos in the preview">${list.map(f => `<div class="om-pv-item">${thumbHTML(f)}</div>`).join("")}</div>`
      + (list.length > 1 ? `<button type="button" class="om-pv-go prev" aria-label="Previous picture">${ICON.left}</button><button type="button" class="om-pv-go next" aria-label="Next picture">${ICON.right}</button><span class="om-pv-n" aria-hidden="true"></span>` : "");
    const track = el.querySelector(".om-pv-track"), at = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    const mark = () => { const n = el.querySelector(".om-pv-n"); if (!n) return; n.textContent = pvAt + 1 + "/" + list.length; el.querySelector(".prev").hidden = !pvAt; el.querySelector(".next").hidden = pvAt === list.length - 1; };
    track.addEventListener("scroll", () => { if (!el.isConnected) return; pvAt = Math.min(list.length - 1, Math.max(0, at())); mark(); }, { passive: true });
    const go = d => track.scrollTo({ left: (pvAt + d) * track.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    el.addEventListener("click", e => { if (e.target.closest(".prev")) go(-1); else if (e.target.closest(".next")) go(1); });
    mark();
    getMany(list.map(f => f.id)).then(async recs => {
      for (let i = 0; i < recs.length; i++) { const blob = await blobOf(recs[i]); if (!blob || el !== pv) continue;
        const url = playUrl(recs[i], blob); pvUrls.push(url);
        const m = document.createElement(recs[i].kind === "video" ? "video" : "img");
        if (recs[i].kind === "video") { m.controls = true; m.muted = true; m.playsInline = true; m.preload = "metadata"; const t = thumbs.get(recs[i].id); if (t && t.url) m.poster = t.url; } else m.alt = list[i].alt || "Photo " + (i + 1) + " in this post";
        m.src = url; m.onerror = () => { m.replaceWith(Object.assign(document.createElement("p"), { className: "hintline", textContent: "This browser cannot play this file." })); };
        el.querySelectorAll(".om-pv-item")[i].replaceChildren(m); }
    }).catch(() => {});
    return el;
  }

  /* ---------- Save as, next to the main button ---------- */
  function buildSaveAs() {
    const box = document.createElement("div"); box.className = "om-save";
    box.innerHTML = `<span class="om-save-l" id="om-save-l">Save as</span><div class="seg" role="group" aria-labelledby="om-save-l">${[["draft", "Draft"], ["review", "For review"], ["ready", "Ready"], ["posted", "Posted"]].map(([v, l]) => `<button type="button" class="chipbtn" data-om="status" data-om-v="${v}">${l}</button>`).join("")}</div><p class="hintline" id="om-save-hint"></p>`;
    document.querySelector("#s-composer .composer-actions").prepend(box);
    const done = document.createElement("p"); done.className = "om-saved"; done.id = "om-saved"; done.setAttribute("role", "status"); done.hidden = true;
    $("p-error").after(done);
  }
  function paintSaveAs() {
    const st = $("p-status").value, date = $("p-date").value, time = $("p-time").value;
    document.querySelectorAll('.om-save [data-om="status"]').forEach(b => { b.setAttribute("aria-pressed", String(b.dataset.omV === st)); if (b.dataset.omV === "posted") b.hidden = st !== "posted"; });
    const when = date + (time ? " at " + time : ""), hint = $("om-save-hint");
    const text = st === "draft" ? (date ? "Kept as a draft for " + when + ". Choose Ready when it is finished." : "Stays in Queue as a draft until you finish it.")
      : st === "review" ? "Waits in Queue for approval." : st === "ready" ? (date ? "Ready for " + when + "." : "Ready posts need a date. Pick one, or use the next queue slot.") : "Saved in Queue as already posted.";
    if (hint.textContent !== text) hint.textContent = text;
  }

  /* ---------- the viewer ---------- */
  let shown = null;
  function dialog(id, html, cls) {
    const d = document.createElement("dialog"); d.className = "ask om-dlg " + (cls || ""); d.id = id; d.innerHTML = html; document.body.append(d);
    d.addEventListener("click", e => { if (e.target === d || e.target.closest("[data-om-close]")) d.close(); });
    return d;
  }
  const head = (id, title) => `<div class="om-dlg-head"><h2 class="sectitle nomargin" id="${id}">${title}</h2><button type="button" class="ghost om-x" data-om-close aria-label="Close">${ICON.x}</button></div>`;
  function viewer() {
    let d = $("om-view"); if (d) return d;
    d = dialog("om-view", `${head("om-view-t", "")}<p class="om-meta" id="om-view-m"></p><div class="om-stage" id="om-stage"></div>
      <div class="om-dlg-foot"><button type="button" class="ghost" data-om="prev">${ICON.left} Previous</button><button type="button" class="ghost" data-om="next">Next ${ICON.right}</button><span class="om-gap"></span>
      <button type="button" class="ghost" data-om="keep">Save to library</button><button type="button" class="ghost" data-om="share">Share to an app</button><button type="button" class="ghost" data-om="downall">Download all</button><button type="button" class="btn" data-om="down">Download</button></div>`, "om-view");
    d.setAttribute("aria-labelledby", "om-view-t");
    d.addEventListener("close", () => { $("om-stage").replaceChildren(); if (shown && shown.url) URL.revokeObjectURL(shown.url); shown = null; });
    d.addEventListener("keydown", e => { if (e.target.tagName === "VIDEO") return; if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); });
    return d;
  }
  const step = n => { if (shown && shown.list[shown.i + n]) show(shown.list, shown.i + n); };
  async function show(list, i) {
    const d = viewer(), f = list[i]; if (!f) return;
    if (shown && shown.url) URL.revokeObjectURL(shown.url);
    const mine = shown = { list, i, url: "", blob: null };
    $("om-view-t").textContent = f.name;
    const stage = $("om-stage"); stage.replaceChildren();
    d.querySelector('[data-om="prev"]').hidden = d.querySelector('[data-om="next"]').hidden = list.length < 2;
    d.querySelector('[data-om="prev"]').disabled = !i; d.querySelector('[data-om="next"]').disabled = i === list.length - 1;
    if (!d.open) d.showModal();
    const rec = await getRec(f.id).catch(() => null), blob = await blobOf(rec); if (shown !== mine) return;
    mine.blob = blob;
    $("om-view-m").textContent = [list.length > 1 ? i + 1 + " of " + list.length : "", f.kind === "video" ? "Video" : "Photo", rec && rec.duration ? clock(rec.duration) : "", f.w ? f.w + " x " + f.h : "", size(f.size)].filter(Boolean).join(", ");
    ["down", "keep", "share"].forEach(a => { d.querySelector(`[data-om="${a}"]`).hidden = !blob; });
    d.querySelector('[data-om="downall"]').hidden = list.length < 2;
    d.querySelector('[data-om="keep"]').hidden = !blob || library().some(x => x.id === f.id);
    if (!blob) { stage.innerHTML = '<div class="empty"><b>This file is not on this device.</b> It was added in another browser, or the browser data was cleared. Add it again from Edit, or import a backup that has the files.</div>'; return; }
    let canShare = false; try { canShare = matchMedia("(pointer:coarse)").matches && navigator.canShare && navigator.canShare({ files: [new File([blob], f.name, { type: f.mime })] }); } catch { /* not supported */ }
    d.querySelector('[data-om="share"]').hidden = !canShare;
    mine.url = playUrl(rec, blob);
    const m = document.createElement(f.kind === "video" ? "video" : "img");
    if (f.kind === "video") { m.controls = true; m.playsInline = true; } else m.alt = f.alt || f.name;
    m.onerror = () => { stage.innerHTML = '<div class="empty"><b>This browser cannot show this file.</b> Download it and open it on your phone or computer.</div>'; };
    m.src = mine.url; stage.replaceChildren(m);
  }
  function saveBlob(blob, name, wait = 60000) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), wait);
  }
  async function download(list) {
    const recs = await getMany(list.map(f => f.id)).catch(() => []); let n = 0;
    for (let i = 0; i < list.length; i++) { const blob = await blobOf(recs[i]); if (!blob) continue; if (n) await new Promise(ok => setTimeout(ok, 500)); saveBlob(blob, list[i].name); n++; }
    toast(!n ? "These files are not on this device" : n + " of " + plus(list.length, "file", "files") + " downloaded");
  }

  /* ---------- Library > Media ---------- */
  const library = () => { const raw = store.get(LIB_KEY, []); return (Array.isArray(raw) ? raw : []).slice(0, MAX_LIB).map(x => { const f = clean([x])[0]; return f && { ...f, at: +x.at || 0 }; }).filter(Boolean); };
  const saveLibrary = list => store.set(LIB_KEY, list.slice(0, MAX_LIB));
  /* Covers saved by an older version, or sample ones: a small picture inside the saved data, or a file in the same storage. */
  const oldItems = () => { const raw = store.get(OLD_LIB_KEY, []); return (Array.isArray(raw) ? raw : []).map((x, i) => ({ x, i })).filter(({ x }) => x && typeof x === "object" && (x.assetId || x.src)); };
  const postFiles = () => { const seen = new Map(); posts.forEach(p => clean(p.files).forEach(f => { if (!seen.has(f.id)) seen.set(f.id, f); })); return seen; };
  const useCount = id => posts.filter(p => (p.files || []).some(f => f.id === id)).length;
  /* key: "new:<id>" or "old:<position>" */
  function libraryRows(q) {
    const saved = library(), have = new Set(saved.map(f => f.id));
    const rows = saved.map(f => ({ key: "new:" + f.id, f, saved: true }));
    oldItems().forEach(({ x, i }) => { if (x.assetId && have.has(x.assetId)) return; if (x.assetId) have.add(x.assetId);
      rows.push({ key: "old:" + i, saved: true, old: x, f: { id: x.assetId || "", name: String(x.name || "Picture").slice(0, 160), kind: x.kind === "video" ? "video" : "image", size: +x.size || 0, w: +x.width || 0, h: +x.height || 0 } }); });
    postFiles().forEach(f => { if (!have.has(f.id)) rows.push({ key: "new:" + f.id, f }); });
    return q ? rows.filter(r => searchFold(r.f.name).includes(q)) : rows;
  }
  const oldSrc = x => /^data:image\//i.test(x.thumbSrc || x.src || "") ? (/^data:image\//i.test(x.thumbSrc || "") ? x.thumbSrc : x.src) : "";
  const rowThumb = r => r.old && !r.old.assetId ? `<span class="om-th on">${inner({ url: oldSrc(r.old) }, r.f.kind)}</span>` : thumbHTML(r.f);
  function buildLibrary() {
    const group = document.querySelector('.libgroup[data-libgroup="media"]'), tab = document.querySelector('[data-libtab="media"]'); if (!group) return;
    if (tab) tab.textContent = "Media";
    const box = document.createElement("div"); box.id = "om-lib"; box.className = "om-lib";
    box.innerHTML = `<div class="lib-head"><div><h2 class="sectitle">Photos and videos</h2><p class="sub" id="om-lib-sub"></p></div>
      <div class="om-bar om-libbar lib-tool"><span class="om-tip" id="om-lib-tip"></span><label class="filepick om-add"><input id="om-lib-file" type="file" accept="image/*,video/*" multiple aria-label="Add photos or videos to the library"><span class="filepick-btn">Add photo or video</span></label></div></div>
      <div class="om-grid" id="om-lib-grid"></div>`;
    group.prepend(box);
    $("om-lib-file").addEventListener("change", async e => { const files = [...e.target.files]; e.target.value = ""; if (!files.length) return; $("om-lib-tip").textContent = "Adding " + plus(files.length, "file", "files"); await addFiles(files, "library"); paintLibrary(); });
  }
  let libQuery = "";
  function paintLibrary(q = libQuery) {
    libQuery = q; const grid = $("om-lib-grid"); if (!grid) return 0;
    const rows = libraryRows(q);
    grid.innerHTML = rows.length ? rows.slice(0, 200).map(r => { const n = r.f.id ? useCount(r.f.id) : 0;
      return `<div class="om-card v-tile"><div class="v-pic"><button type="button" class="om-box" data-om="libview" data-om-k="${esc(r.key)}" aria-label="Open ${esc(r.f.name)}">${rowThumb(r)}</button><button type="button" class="ghost small om-use" data-om="libuse" data-om-k="${esc(r.key)}">Use in a post</button></div>
        <div class="om-cap"><div><div class="om-name" title="${esc(r.f.name)}">${esc(r.f.name)}</div><div class="om-meta">${[r.f.size ? size(r.f.size) : "", n ? "in " + plus(n, "post", "posts") : ""].filter(Boolean).join(", ") || (r.f.kind === "video" ? "Video" : "Picture")}</div></div>
        <div class="acts">${kebabMenu("More actions for " + r.f.name, (r.saved ? [["Rename", "omLibrary", `["rename","${escArg(r.key)}"]`]] : [["Save to library", "omLibrary", `["keep","${escArg(r.key)}"]`]]).concat([["Download", "omLibrary", `["down","${escArg(r.key)}"]`]], r.saved ? [["Delete", "omLibrary", `["del","${escArg(r.key)}"]`, true]] : []))}</div></div></div>`; }).join("")
      + (rows.length > 200 ? `<div class="empty">Showing the first 200 of ${rows.length} files. Search to find the rest.</div>` : "")
      : q ? '<div class="empty"><b>No files match that search.</b></div>' : '<div class="empty"><b>No photos or videos yet.</b> Add the files you use often, such as a logo or a cover, and pick them in Write a post.</div>';
    $("om-lib-sub").textContent = "Files you use again. They are saved in this browser on this device.";
    const total = [...new Map(rows.map(r => [r.f.id || r.key, r.f.size])).values()].reduce((a, b) => a + b, 0);
    $("om-lib-tip").textContent = total ? plus(rows.length, "file", "files") + ", " + size(total) : "";
    hydrateSoon();
    return q ? rows.length : 0;
  }
  const rowOf = key => libraryRows("").find(r => r.key === key);
  /* Turns an older library picture into a real file, once it is needed. */
  async function fileOf(row) {
    if (row.f.id) { const rec = await getRec(row.f.id).catch(() => null); if (rec) return describe(rec); return row.old ? null : row.f; }
    const src = row.old.src || ""; if (!/^data:/i.test(src)) return null;
    const comma = src.indexOf(","), meta = src.slice(5, comma), body = src.slice(comma + 1);
    const bytes = /;base64/i.test(meta) ? Uint8Array.from(atob(body), c => c.charCodeAt(0)) : new TextEncoder().encode(decodeURIComponent(body));
    let blob = new Blob([bytes], { type: meta.split(";")[0] }), name = row.f.name;
    if (/svg/i.test(meta)) {
      const img = new Image(); img.src = src; await img.decode();
      const w = 1080, c = document.createElement("canvas"); c.width = w; c.height = Math.round(w * (img.naturalHeight || w) / (img.naturalWidth || w)); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      blob = await new Promise(ok => c.toBlob(ok, "image/png"));
    }
    if (!/\.[a-z0-9]{2,5}$/i.test(name)) name += "." + (blob.type.split("/")[1] || "png").replace("jpeg", "jpg");
    return describe(await store1(blob, name));
  }
  async function useRows(rows) {
    let n = 0, left = 0;
    for (const r of rows) {
      if (r.f.id && cur.some(c => c.id === r.f.id)) continue;
      if (cur.length >= MAX_FILES) { left++; continue; }
      try { const f = await fileOf(r); if (f) { cur.push(f); n++; } else left++; } catch { left++; }
    }
    if (n) changed();
    toast((n ? plus(n, "file", "files") + " added to the post" : "Nothing new to add") + (left ? ". " + plus(left, "file", "files") + " could not be added" : ""));
  }
  async function libraryAction(op, key) {
    const r = rowOf(key); if (!r) return toast("This file is no longer here");
    closeMoreMenus();
    if (op === "down") { const f = await fileOf(r).catch(() => null); return f ? download([f]) : toast("This file is not on this device"); }
    if (op === "keep") { if (saveLibrary([{ ...r.f, at: Date.now() }, ...library()])) { paintLibrary(); toast("Saved to the library"); } return; }
    if (op === "rename") {
      const name = ((await askPrompt("File name", r.f.name)) || "").trim().slice(0, 160); if (!name || name === r.f.name) return;
      if (r.old) { const raw = store.get(OLD_LIB_KEY, []); raw[+key.slice(4)].name = name; store.set(OLD_LIB_KEY, raw); }
      else { saveLibrary(library().map(x => x.id === r.f.id ? { ...x, name } : x)); patch([r.f.id], { name }).catch(() => {}); }
      paintLibrary(); return toast("File renamed");
    }
    const storeKey = r.old ? OLD_LIB_KEY : LIB_KEY, before = store.get(storeKey, []), at = r.old ? +key.slice(4) : before.findIndex(x => x && x.id === r.f.id), gone = before[at]; if (!gone) return;
    if (!store.set(storeKey, before.filter((x, i) => i !== at))) return;
    if (r.f.id) release([r.f.id]);
    paintLibrary();
    toast("Removed from the library" + (r.f.id && useCount(r.f.id) ? ". Posts that use it keep it" : ""), () => { const now = store.get(storeKey, []); now.splice(Math.min(at, now.length), 0, gone); if (store.set(storeKey, now)) paintLibrary(); });
  }
  function pickFromLibrary() {
    let d = $("om-pick");
    if (!d) { d = dialog("om-pick", `${head("om-pick-t", "Add from library")}<div class="om-pickgrid" id="om-pick-list"></div><div class="om-dlg-foot"><span class="om-gap om-meta" id="om-pick-n" role="status"></span><button type="button" class="ghost" data-om-close>Cancel</button><button type="button" class="btn" data-om="pickok">Add to post</button></div>`, "om-pick");
      d.setAttribute("aria-labelledby", "om-pick-t"); d.addEventListener("change", pickCount); }
    const rows = libraryRows("").filter(r => !r.f.id || !cur.some(c => c.id === r.f.id)).slice(0, 200), links = mediaLinks.slice(0, 50);
    $("om-pick-list").innerHTML = (rows.length ? rows.map(r => `<label class="om-opt"><input type="checkbox" value="${esc(r.key)}"><span class="om-box">${rowThumb(r)}</span><span class="om-name">${esc(r.f.name)}</span></label>`).join("")
      : '<div class="empty"><b>No files in the library yet.</b> Use “Add photo or video” in the post. Files from your posts and from Library, Media show up here.</div>')
      + (links.length ? `<h3 class="om-links-t">Saved links</h3>${links.map(l => `<div class="om-linkopt"><span><b>${esc(l.name)}</b><span class="om-meta">${esc(l.url)}</span></span><button type="button" class="ghost small" data-om="uselink" data-om-v="${esc(l.url)}" aria-label="Use link: ${esc(l.name)}">Use link</button></div>`).join("")}` : "");
    pickCount(); d.showModal(); hydrateSoon();
  }
  const picked = () => [...document.querySelectorAll("#om-pick-list input:checked")].map(i => i.value);
  function pickCount() { const n = picked().length, room = MAX_FILES - cur.length; $("om-pick-n").textContent = n > room ? "Only " + room + " more fit in this post" : n ? n + " selected" : ""; $("om-pick").querySelector('[data-om="pickok"]').disabled = !n || n > room; }

  /* ---------- a photo kept inside an old post moves into the file storage ---------- */
  async function idFor(text) {
    if (crypto.subtle) return "d" + [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))].slice(0, 14).map(b => b.toString(16).padStart(2, "0")).join("");
    return newId();
  }
  async function fromDataUrl(url) {
    const bin = atob(url.slice(url.indexOf(",") + 1)), bytes = Uint8Array.from(bin, c => c.charCodeAt(0)), id = await idFor(url);
    const mime = (/^data:([^;,]+)/.exec(url) || [])[1] || "", ext = (mime.split("/")[1] || "jpg").replace("jpeg", "jpg").replace("quicktime", "mov").replace(/[^a-z0-9]/g, "");
    await store1(new Blob([bytes], { type: mime }), (mime.startsWith("video") ? "Video" : "Photo") + " from post." + ext, id);
    const back = await getRec(id), blob = await blobOf(back); if (!blob || !blob.size) throw new Error("not saved");
    return describe(back);
  }
  let migrating = false;
  async function migrate() {
    if (migrating) return; migrating = true;
    try {
      let moved = 0;
      for (const id of posts.filter(p => /^data:/.test(p.media || "")).map(p => p.id)) {
        let p = posts.find(x => x.id === id); if (!p || editId === id || clean(p.files).length >= MAX_FILES) continue;
        const old = p.media; let f; try { f = await fromDataUrl(old); } catch { continue; } // stays as it was
        p = posts.find(x => x.id === id); if (!p || p.media !== old || editId === id) continue;
        const files = p.files; p.files = [f, ...clean(p.files).filter(x => x.id !== f.id)]; p.media = "";
        if (store.set("sm-posts", posts)) moved++; else { p.media = old; if (files) p.files = files; else delete p.files; break; }
      }
      if (moved) renderPosts();
    } finally { migrating = false; }
  }
  async function adoptOldPhoto() { // an old post opened for editing before it was moved
    const url = linkInput.value, mine = session; if (!/^data:/.test(url)) return;
    try { const f = await fromDataUrl(url); if (mine !== session || linkInput.value !== url || cur.length >= MAX_FILES) return; linkInput.value = ""; cur.unshift(f); changed(); } catch { /* it still saves the old way */ }
  }

  /* ---------- backup with files: a plain ZIP, so the photos can also be opened without the app ---------- */
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  async function crc32(blob) { let c = 0xFFFFFFFF; const r = blob.stream().getReader(); for (;;) { const { done, value } = await r.read(); if (done) break; for (let i = 0; i < value.length; i++) c = CRC[(c ^ value[i]) & 255] ^ (c >>> 8); } return (c ^ 0xFFFFFFFF) >>> 0; }
  const bytesOf = fields => { const out = new Uint8Array(fields.reduce((a, f) => a + f[0], 0)), v = new DataView(out.buffer); let at = 0; for (const [n, x] of fields) { if (n === 2) v.setUint16(at, x, true); else v.setUint32(at, x, true); at += n; } return out; };
  async function zip(entries) {
    const parts = [], central = []; let at = 0; const d = new Date(), time = d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1, day = (d.getFullYear() - 1980) << 9 | (d.getMonth() + 1) << 5 | d.getDate();
    for (const e of entries) {
      const name = new TextEncoder().encode(e.path), crc = await crc32(e.blob), common = [[2, 20], [2, 0x800], [2, 0], [2, time], [2, day], [4, crc], [4, e.blob.size], [4, e.blob.size], [2, name.length], [2, 0]];
      parts.push(bytesOf([[4, 0x04034b50], ...common]), name, e.blob);
      central.push(bytesOf([[4, 0x02014b50], [2, 20], ...common, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]), name);
      at += 30 + name.length + e.blob.size;
    }
    const len = central.reduce((a, b) => a + b.length, 0);
    return new Blob([...parts, ...central, bytesOf([[4, 0x06054b50], [2, 0], [2, 0], [2, entries.length], [2, entries.length], [4, len], [4, at], [2, 0]])], { type: "application/zip" });
  }
  async function unzip(file) {
    const tail = new DataView(await file.slice(Math.max(0, file.size - 65557)).arrayBuffer()); let e = tail.byteLength - 22;
    while (e >= 0 && tail.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error("not a zip");
    const count = Math.min(tail.getUint16(e + 10, true), 6000), len = tail.getUint32(e + 12, true), start = tail.getUint32(e + 16, true);
    if (len > 5e6) throw new Error("not a backup");
    const dir = new DataView(await file.slice(start, start + len).arrayBuffer()), out = new Map(); let p = 0;
    for (let i = 0; i < count && p + 46 <= dir.byteLength && dir.getUint32(p, true) === 0x02014b50; i++) {
      const nl = dir.getUint16(p + 28, true), skip = dir.getUint16(p + 30, true) + dir.getUint16(p + 32, true);
      const path = new TextDecoder().decode(new Uint8Array(dir.buffer, p + 46, nl)), method = dir.getUint16(p + 10, true), packed = dir.getUint32(p + 20, true), full = dir.getUint32(p + 24, true), at = dir.getUint32(p + 42, true);
      out.set(path, { size: full, read: async () => {
        const h = new DataView(await file.slice(at, at + 30).arrayBuffer()), from = at + 30 + h.getUint16(26, true) + h.getUint16(28, true), raw = file.slice(from, from + packed);
        return method === 0 ? raw : method === 8 ? new Response(raw.stream().pipeThrough(new DecompressionStream("deflate-raw"))).blob() : null; } });
      p += 46 + nl + skip;
    }
    return out;
  }
  /* Pictures of sites and files in WhatsApp chats have their own stores and go into the same ZIP. */
  const OTHER = { site: ["site pictures", /^im[0-9a-f]{16}$/, () => window.OmniSites?.fileStore], wa: ["WhatsApp files", /^waf-[a-z0-9]{1,40}$/i, () => window.OmniWhatsAppInbox?.fileStore] };
  const SAFE_TYPE = /^(?:image\/(?:png|jpeg|gif|webp)|video\/[\w.+-]+|audio\/[\w.+-]+|application\/pdf|text\/plain)$/;
  async function otherFiles(all) {
    const out = [];
    for (const [store, [folder, , box]] of Object.entries(OTHER)) try { for (const rec of await box()?.all() || []) if (rec.blob && all.includes(rec.id)) out.push({ store, folder, rec }); } catch { /* nothing was stored */ }
    return out;
  }
  const fileCount = (a, b) => [a.length ? nouns(a) : "", b.length ? plus(b.length, "site or chat file", "site or chat files") : ""].filter(Boolean).join(" and ");
  /* data = the backup object, save(blob, extension) = app.js writes the file and notes the date. */
  async function backup(data, save) {
    const text = () => new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }), plain = () => save(text(), "json");
    const all = JSON.stringify(data), more = await otherFiles(all);
    let recs = []; try { recs = (await allRecs()).filter(r => all.includes(r.id)); } catch { /* no file storage */ }
    if (!recs.length && !more.length) return plain();
    const total = recs.reduce((a, r) => a + (+r.size || 0), 0) + more.reduce((a, f) => a + f.rec.blob.size, 0), tooBig = total > 3.9e9;
    let d = $("om-backup"); if (d) d.remove();
    d = dialog("om-backup", `${head("om-backup-t", "Export a backup")}<p class="sub">This workspace uses ${esc(fileCount(recs, more))} (${size(total)}). ${tooBig ? "That is too much for one file. Download the large videos one by one from Library, Media." : "With them, the backup is a ZIP file that also works on another device. Without them, your posts, sites and chats come back but their pictures and files do not."}</p>
      <div class="om-dlg-foot"><button type="button" class="ghost" data-om-close>Cancel</button><button type="button" class="ghost" data-v="plain">Without files</button>${tooBig ? "" : `<button type="button" class="btn" data-v="files">With files, ${size(total)}</button>`}</div>`);
    d.setAttribute("aria-labelledby", "om-backup-t"); d.showModal();
    d.addEventListener("click", async e => {
      const b = e.target.closest("[data-v]"); if (!b) return;
      if (b.dataset.v === "plain") { d.close(); return plain(); }
      d.querySelectorAll("button").forEach(x => { x.disabled = true; }); b.textContent = "Preparing the file";
      try {
        const files = [], entries = [];
        for (const r of recs) { const blob = await blobOf(r); if (!blob) continue;
          const path = "photos and videos/" + String(entries.length + 1).padStart(3, "0") + " " + r.name.replace(/[\\/:*?"<>|\u0000-\u001F]/g, "-").slice(-80);
          files.push({ ...describe(r), duration: +r.duration || 0, path }); entries.push({ path, blob }); }
        const folders = {};
        data.otherFiles = more.map(({ store, folder, rec: { blob, ...rec } }) => { const path = folder + "/" + String(folders[store] = (folders[store] || 0) + 1).padStart(3, "0") + " " + String(rec.name || "picture").replace(/[\\/:*?"<>|\u0000-\u001F]/g, "-").slice(-80); entries.push({ path, blob }); return { store, path, rec, type: blob.type }; });
        data.mediaFiles = files; save(await zip([{ path: "backup.json", blob: text() }, ...entries]), "zip"); d.close();
      } catch (err) { console.error(err); d.close(); toast("The backup could not be made. Try again, or export without files."); }
    });
  }
  const isPack = file => /\.zip$/i.test(file.name || "") || /zip/i.test(file.type || "");
  async function openPack(file) {
    const zipped = await unzip(file), key = [...zipped.keys()].find(k => /(^|\/)backup\.json$/.test(k)), entry = key && zipped.get(key);
    if (!entry || entry.size > 10485760) return { text: "{}", note: "", restore: async () => "" };
    const text = await (await entry.read()).text(), base = key.slice(0, -11); let list = [], more = [];
    try { const d = JSON.parse(text); list = (Array.isArray(d.mediaFiles) ? d.mediaFiles : []).slice(0, 5000).map(f => ({ ...clean([f])[0], from: zipped.get(base + String(f && f.path)) })).filter(f => f.id && f.from && f.from.size);
      more = (Array.isArray(d.otherFiles) ? d.otherFiles : []).slice(0, 5000).map(f => ({ kind: OTHER[Object.hasOwn(OTHER, f?.store) ? f.store : ""], rec: f?.rec, type: String(f?.type || ""), from: zipped.get(base + String(f?.path)) })).filter(f => f.kind && f.rec && f.kind[1].test(f.rec.id) && f.from?.size); } catch { /* importData says the file is not valid */ }
    const total = [...list, ...more].reduce((a, f) => a + f.from.size, 0);
    return { text, note: list.length || more.length ? fileCount(list, more) + " (" + size(total) + ") will be saved in this browser too." : "",
      async restore() {
        let bad = 0, full = false, had = new Set((await allRecs().catch(() => [])).map(r => r.id));
        for (const f of list) {
          if (had.has(f.id)) continue;
          try { const blob = await f.from.read(), mime = await sniff(blob); if (!mime) throw new Error("type");
            const free = await freeSpace(); if (free < blob.size * 1.05 + 2e6) { full = true; throw new Error("full"); }
            await run("readwrite", s => { s.put({ id: f.id, name: f.name, kind: mime.startsWith("video") ? "video" : "image", mime, size: blob.size, width: f.w, height: f.h, duration: 0, blob: new Blob([blob], { type: mime }), storage: "idb", createdAt: Date.now(), bornAt: Date.now() }); });
          } catch { bad++; }
        }
        for (const f of more) try { // only plain values, and never a type the browser would run
          const box = f.kind[2](), rec = Object.fromEntries(Object.entries(f.rec).slice(0, 20).filter(([, v]) => ["string", "number"].includes(typeof v)).map(([k, v]) => [k, typeof v === "string" ? v.slice(0, 200) : v]));
          if ((await box.all()).some(r => r.id === rec.id)) continue;
          const raw = await f.from.read(), free = await freeSpace(); if (free < raw.size * 1.05 + 2e6) { full = true; throw new Error("full"); }
          const type = SAFE_TYPE.test(f.type) ? f.type : "application/octet-stream";
          await box.put({ ...rec, type, blob: new Blob([raw], { type }), gone: 0 });
        } catch { bad++; }
        forgetMissing();
        return bad ? ". " + plus(bad, "file", "files") + " could not be saved" + (full ? ", there is not enough space in this browser" : "") : "";
      } };
  }

  /* ---------- wiring ---------- */
  build(); buildSaveAs(); buildLibrary();
  const importInput = document.querySelector('input[data-act="importData"]'); if (importInput) importInput.accept = ".json,.zip,application/json,application/zip";
  ACTIONS.omLibrary = libraryAction;
  fileInput.addEventListener("change", () => { const files = [...fileInput.files]; fileInput.value = ""; const id = swapId; swapId = ""; if (id && files.length) replaceFile(id, files[0]); else addFiles(files); });
  fileInput.addEventListener("cancel", () => { swapId = ""; });
  area.addEventListener("input", e => { if (!e.target.matches(".om-alt")) return; const f = cur.find(x => x.id === e.target.closest(".om-tile").dataset.omId); if (f) { f.alt = e.target.value; window.__saveComposerDraft(); } });
  linkInput.addEventListener("input", () => { paintLink(); paintNote(); });
  ["p-type", "p-status", "p-workspace", "p-platform", "p-date", "p-time"].forEach(id => $(id).addEventListener("change", () => { paintNote(); paintSaveAs(); }));
  ["platform-list", "platform-chips"].forEach(id => $(id).addEventListener("click", () => setTimeout(paintNote, 0)));
  $("p-text").addEventListener("input", () => { $("om-saved").hidden = true; });

  area.addEventListener("click", e => {
    const b = e.target.closest("[data-om]"); if (!b) return;
    const act = b.dataset.om, tile = b.closest(".om-tile"), id = tile && tile.dataset.omId, i = cur.findIndex(f => f.id === id);
    if (act === "view") { if (!dragged) show(cur.slice(), +b.dataset.omI); }
    else if (act === "left" || act === "right") { move(id, i + (act === "left" ? -1 : 1)); const t = area.querySelector(`[data-om-id="${CSS.escape(id)}"]`), again = t && t.querySelector(`[data-om="${act}"]`); if (t) (again.disabled ? t.querySelector(`[data-om="${act === "left" ? "right" : "left"}"]`) : again).focus(); }
    else if (act === "remove") remove(id);
    else if (act === "swap") { swapId = id; fileInput.click(); }
    else if (act === "ok") { problems.splice(+b.dataset.omI, 1); paint(); }
    else if (act === "pick") pickFromLibrary();
    else if (act === "link") { linkOpen = !linkOpen || !!linkInput.value.trim(); paintLink(); if (!$("om-link").hidden) linkInput.focus(); }
    else if (act === "unlink") { linkInput.value = ""; linkOpen = false; changed(); area.querySelector('[data-om="link"]').focus(); }
    else if (act === "type") { const t = $("p-type"); t.value = b.dataset.omV; t.dispatchEvent(new Event("change", { bubbles: true })); toast("Post type set to " + t.selectedOptions[0].textContent); }
  });
  document.addEventListener("click", async e => {
    const b = e.target instanceof Element && e.target.closest("[data-om],[data-om-post]"); if (!b || area.contains(b)) return;
    const act = b.dataset.om;
    if (b.dataset.omPost) { const p = posts.find(x => x.id === +b.dataset.omPost); if (p) show(clean(p.files), +b.dataset.omI); return; }
    if (act === "status") { const s = $("p-status"); s.value = b.dataset.omV; s.dispatchEvent(new Event("change", { bubbles: true })); }
    else if (act === "prev") step(-1); else if (act === "next") step(1);
    else if (act === "down" && shown) download([shown.list[shown.i]]);
    else if (act === "downall" && shown) download(shown.list);
    else if (act === "share" && shown) { const f = shown.list[shown.i]; navigator.share({ files: [new File([shown.blob], f.name, { type: f.mime })] }).catch(() => {}); }
    else if (act === "keep" && shown) { if (saveLibrary([{ ...shown.list[shown.i], at: Date.now() }, ...library()])) { b.hidden = true; paintLibrary(); toast("Saved to the library"); } }
    else if (act === "queue") openSection("queue");
    else if (act === "libview") { const r = rowOf(b.dataset.omK); if (!r) return; const f = r.f.id ? r.f : await fileOf(r).catch(() => null); if (f) show([f], 0); else toast("This file could not be opened"); }
    else if (act === "libuse") { const r = rowOf(b.dataset.omK); if (!r) return; openSection("composer"); await useRows([r]); }
    else if (act === "pickok") { const rows = picked().map(rowOf).filter(Boolean); $("om-pick").close(); await useRows(rows); }
    else if (act === "uselink") { $("om-pick").close(); useMediaInComposer(b.dataset.omV); }
  });
  /* Deleting posts: the files go only if nothing else uses them once the undo time is over. */
  document.addEventListener("click", e => {
    const b = e.target instanceof Element && e.target.closest('[data-act="delPost"],[data-act="bulkDelete"]'); if (!b) return;
    let ids = [...selectedPosts]; if (b.dataset.act === "delPost") try { ids = JSON.parse(b.dataset.args); } catch { return; }
    release(posts.filter(p => ids.includes(p.id)).flatMap(p => (p.files || []).map(f => f.id)));
  }, true);

  /* Drag a tile with the mouse. Touch and keyboard use the arrow buttons. */
  let drag = null, dragged = false;
  area.addEventListener("pointerdown", e => { dragged = false; const t = e.target.closest(".om-tile[data-om-id]"); if (e.button || e.pointerType === "touch" || !t || e.target.closest(".om-ctl,.om-alt") || cur.length < 2) return; drag = { t, x: e.clientX, y: e.clientY, on: false }; });
  document.addEventListener("pointermove", e => {
    if (!drag) return;
    if (!drag.on) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return; drag.on = true; drag.t.classList.add("om-drag"); }
    e.preventDefault();
    const over = document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest(".om-tile[data-om-id]")).find(x => x && x !== drag.t); if (!over) return;
    if (drag.t.compareDocumentPosition(over) & Node.DOCUMENT_POSITION_FOLLOWING) over.after(drag.t); else over.before(drag.t);
  });
  const endDrag = keep => { if (!drag) return; const d = drag; drag = null; if (!d.on) return; dragged = true; d.t.classList.remove("om-drag"); setTimeout(() => { dragged = false; }, 50);
    if (keep) { const order = [...$("om-tiles").children].map(li => li.dataset.omId); cur.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id)); changed(); say("Order changed"); } else paint(); };
  document.addEventListener("pointerup", () => endDrag(true)); document.addEventListener("pointercancel", () => endDrag(false));
  document.addEventListener("keydown", e => { if (e.key === "Escape" && drag && drag.on) endDrag(false); });

  /* Drop files anywhere on Write a post or on Library, Media. Paste works on Write a post. */
  const place = () => $("s-composer").classList.contains("active") ? "post" : $("s-library").classList.contains("active") && !document.querySelector('.libgroup[data-libgroup="media"]').style.display.includes("none") ? "library" : "";
  const hasFiles = e => e.dataTransfer && [...e.dataTransfer.types].includes("Files");
  const mark = on => { area.classList.toggle("om-over", on && place() === "post"); const l = $("om-lib"); if (l) l.classList.toggle("om-over", on && place() === "library"); };
  document.addEventListener("dragover", e => { if (!hasFiles(e) || !place()) return; e.preventDefault(); e.dataTransfer.dropEffect = "copy"; mark(true); });
  document.addEventListener("dragleave", e => { if (!e.relatedTarget) mark(false); });
  document.addEventListener("drop", e => { mark(false); if (!hasFiles(e) || !place()) return; e.preventDefault(); addFiles(e.dataTransfer.files, place() === "library" ? "library" : ""); });
  document.addEventListener("paste", e => {
    const files = [...(e.clipboardData ? e.clipboardData.files : [])].filter(f => /^(image|video)\//.test(f.type)); if (!files.length || !place() || document.querySelector("dialog[open]")) return;
    if (e.clipboardData.getData("text/plain").trim()) return; // copied text that also carries a picture of itself
    e.preventDefault(); addFiles(files.map(f => /^image\.\w+$/.test(f.name) ? new File([f], "Pasted picture " + new Date().toTimeString().slice(0, 8).replace(/:/g, "-") + "." + f.name.split(".").pop(), { type: f.type }) : f), place() === "library" ? "library" : "");
  });
  window.addEventListener("omni-post-saved", e => {
    const { status, date, time, edited } = e.detail, el = $("om-saved"); if (edited) { el.hidden = true; return; }
    el.innerHTML = `Added to Queue as ${esc(STATUS_LABEL[status] || status)}${date ? " for " + esc(date) + (time ? " at " + esc(time) : "") : ""}. <button type="button" class="plain small" data-om="queue">Open Queue</button>`; el.hidden = false;
  });
  window.addEventListener("omni-post-part", async e => {
    const { action, id } = e.detail; if (!/^om-/.test(action)) return; const p = posts.find(x => x.id === id), files = p ? clean(p.files) : []; if (!files.length) return;
    closeMoreMenus(); if (action === "om-view") show(files, 0); else download(files);
  });

  window.OmniMedia = {
    has: () => cur.length > 0,
    onPreview() { mountPreview(); paintSaveAs(); paintLink(); paintNote(); },
    okToSave, renderLibrary: paintLibrary, backup, isPack, openPack, migrate, release,
    /* fn() returns (or resolves to) saved data kept outside localStorage; a file named in it is never deleted. */
    addKeeper: fn => { keepers.push(fn); },
    filesIn: list => list.flatMap(p => (p.files || []).map(f => f.id)),
    afterImport(oldIds) { release(oldIds); forgetMissing(); paintLibrary(); migrate(); },
    /* After "Clear all data": deletes every file that the data still left in this browser does not mention. */
    async clearAll() { try { const use = await usage(false), gone = (await allRecs()).map(r => r.id).filter(id => !use(id)); if (gone.length) await drop(gone); } catch (e) { console.warn("Media files were not cleared", e); } }
  };

  OmniPostParts.add({
    key: "files",
    read: () => cur.length ? cur.slice() : null,
    write(v) {
      const next = clean(v), old = cur.filter(f => !next.some(n => n.id === f.id)).map(f => f.id);
      session++; busy = 0; problems = []; linkOpen = false; cur = next; release(old); paint(); paintSaveAs(); adoptOldPhoto();
    },
    check: () => busy ? "A photo or video is still being saved. Wait a moment, then try again." : "",
    media(p) {
      const files = clean(p.files); if (/^data:/.test(p.media || "")) setTimeout(migrate, 0); if (!files.length) return "";
      return `<div class="om-thumbs">${files.slice(0, 4).map((f, i) => `<button type="button" class="om-box" data-om-post="${+p.id}" data-om-i="${i}" aria-label="Open ${word(f)} ${i + 1} of ${files.length}: ${esc(f.name)}">${thumbHTML(f)}${i === 3 && files.length > 4 ? `<span class="om-more">+${files.length - 4}</span>` : ""}</button>`).join("")}</div>`;
    },
    tile(p) { const files = clean(p.files); return files.length ? thumbHTML(files[0]) : ""; },
    menu(p) { const files = clean(p.files); return files.length ? [["Open " + nouns(files), "om-view"], ["Download " + nouns(files), "om-download"]] : []; }
  });

  /* app.js restored the draft before this file was ready. */
  if (!editId) { const d = store.get("sm-composer-draft-v2", null); if (d) cur = clean(d.files); }
  paint(); renderPreview(); paintDraftState();
  if (posts.some(p => (p.files || []).length)) renderPosts();
  paintLibrary(); migrate(); setTimeout(freeSpace, 1500); setTimeout(sweep, 8000);
})();
