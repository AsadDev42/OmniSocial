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
  const nouns = list => { const v = list.filter(f => f.kind === "video").length, d = list.filter(f => f.kind === "file").length, p = list.length - v - d;
    return [p ? plus(p, "photo", "photos") : "", v ? plus(v, "video", "videos") : "", d ? plus(d, "document", "documents") : ""].filter(Boolean).join(" and "); };
  const newId = () => "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  const clean = v => OmniPostParts.cleanFiles(v);
  const describe = r => clean([{ id: r.id, name: r.name, kind: r.kind, mime: r.mime, size: r.size, w: r.width, h: r.height }])[0];
  const svg = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = { crop: svg('<path d="M7 3v14h14M3 7h14v14"/>'), swap: svg('<path d="M4 9h13l-4-4M20 15H7l4 4"/>'), left: svg('<path d="m15 6-6 6 6 6"/>'), right: svg('<path d="m9 6 6 6-6 6"/>'), x: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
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
  /* A file that a colleague or another device added has an id that says where it is on the server. It is fetched once, when it is needed. */
  const onServer = id => (/^srv_(med_[a-f0-9]{18})$/.exec(id || "") || [])[1] || "", coming = new Map();
  async function getRec(id) {
    const rec = await run("readonly", s => s.get(id)); if (rec || !onServer(id) || !backend.token) return rec;
    if (!coming.has(id)) coming.set(id, (async () => {
      const res = await fetch(backend.url.trim().replace(/\/+$/, "") + "/api/media/" + onServer(id) + "/blob", { headers: { Authorization: "Bearer " + backend.token } });
      if (!res.ok) throw new Error("This file could not be loaded");
      const blob = await res.blob(), mime = blob.type, got = { id, name: id, kind: /^video\//.test(mime) ? "video" : "image", mime, type: mime, size: blob.size, blob, storage: "idb", createdAt: Date.now(), at: new Date().toISOString() };
      await run("readwrite", s => { s.put(got); }).catch(() => {}); return got; // a full browser still shows it
    })().catch(() => undefined).finally(() => setTimeout(() => coming.delete(id), 30000)));
    return coming.get(id);
  }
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
  const fullText = free => "There is not enough space left in this browser" + (Number.isFinite(free) ? " (" + size(free) + " free)" : "") + ". Delete files in Library, Media, or paste a link instead.";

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
  /* A document for LinkedIn: kept as it is, without a thumbnail. */
  const DOC_TYPES = { pdf: "application/pdf", doc: "application/msword", ppt: "application/vnd.ms-powerpoint",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation" };
  async function docType(blob, name) {
    const b = new Uint8Array(await blob.slice(0, 8).arrayBuffer()), t = String.fromCharCode(...b), ext = (/\.([a-z]+)$/i.exec(name) || ["", ""])[1].toLowerCase();
    const real = t.startsWith("%PDF") ? "pdf" : t.startsWith("PK\u0003\u0004") && /^(docx|pptx)$/.test(ext) ? ext : b[0] === 0xD0 && b[1] === 0xCF && b[2] === 0x11 && /^(doc|ppt)$/.test(ext) ? ext : "";
    return DOC_TYPES[real] || "";
  }
  async function storeDoc(file) {
    const name = String(file.name || "Document").replace(/[\u0000-\u001F]/g, "").trim().slice(0, 160), no = why => { throw new Error("“" + name + "” " + why); };
    const mime = await docType(file, name); if (!mime) no("cannot be used. Add a PDF, Word or PowerPoint file.");
    if (file.size > 100e6) no("is " + size(file.size) + ". LinkedIn takes documents up to 100 MB.");
    const free = await freeSpace(); if (free < file.size * 1.05 + 2e6) no("was not added. " + fullText(free));
    const rec = { id: newId(), name, kind: "file", mime, size: file.size, width: 0, height: 0, duration: 0, blob: new Blob([file], { type: mime }), noThumb: true, storage: "idb", createdAt: Date.now(), bornAt: Date.now() };
    try { await run("readwrite", s => { s.put(rec); }); } catch { no("was not added. This browser does not allow saving files here, which is usual in a private window."); }
    return { id: rec.id, name, size: rec.size, mime };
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
    catch (e) { no(/quota/i.test(String(e && e.name)) ? "was not added. " + fullText(await freeSpace(true)) : "was not added. This browser does not allow saving files. Paste a link instead."); }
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
    const kindOf = id => document.querySelector(`[data-om-th="${CSS.escape(id)}"]`)?.dataset.omKind; // a video is fetched when someone opens it
    for (let i = 0; i < ask.length; i++) if (!recs[i] && onServer(ask[i])) { if (kindOf(ask[i]) === "video") thumbs.set(ask[i], { url: "", duration: 0, missing: false }); else recs[i] = await getRec(ask[i]).catch(() => undefined); }
    ask.forEach((id, i) => { if (recs[i]) remember(recs[i]); else if (!thumbs.has(id)) thumbs.set(id, { url: "", duration: 0, missing: true }); });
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
    if (memory) { kept += JSON.stringify(posts.map(p => [p.files, p.opts])); draft += JSON.stringify([cur, preEditDraft]); }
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
  const targets = () => selectedPlatforms();

  function build() {
    area.classList.add("om-area"); area.setAttribute("role", "group"); area.setAttribute("aria-labelledby", "om-title");
    const pick = fileInput.closest("label"), linkLabel = area.querySelector('label[for="p-media"]');
    pick.classList.add("om-add"); $("p-media-name").classList.add("sr-only");
    const tools = document.createElement("div"); tools.className = "cx-tools"; tools.id = "cx-tools"; tools.append(pick);
    const link = document.createElement("div"); link.className = "om-link"; link.id = "om-link"; link.hidden = true;
    const row = document.createElement("div"); row.className = "om-linkrow"; row.append(linkInput);
    row.insertAdjacentHTML("beforeend", '<button type="button" class="ghost" data-om="unlink">Remove link</button>');
    link.append(linkLabel, row);
    area.insertAdjacentHTML("afterbegin", '<span class="sr-only" id="om-title">Photos and videos</span><ul class="om-tiles" id="om-tiles" hidden></ul><p class="om-tip" id="om-tip"></p><ul class="om-bad" id="om-bad" role="alert" hidden></ul><div class="om-note" id="om-note"></div><p class="sr-only" id="om-live" role="status"></p>');
    $("om-note").before(link); area.append(tools);
  }

  function paint() {
    const list = $("om-tiles");
    list.hidden = !cur.length && !busy;
    list.innerHTML = cur.map((f, i) => `<li class="om-tile" data-om-id="${esc(f.id)}">
      <button type="button" class="om-box" data-om="view" data-om-i="${i}" aria-label="Open ${word(f)} ${i + 1} of ${cur.length}: ${esc(f.name)}" title="${esc(f.name)}">${thumbHTML(f)}${cur.length > 1 ? `<span class="om-n" aria-hidden="true">${i + 1}</span>` : ""}</button>
      <span class="om-ctl">${cur.length > 1 ? `<button type="button" data-om="left" aria-label="Move ${esc(f.name)} earlier" title="Move earlier"${i ? "" : " disabled"}>${ICON.left}</button><button type="button" data-om="right" aria-label="Move ${esc(f.name)} later" title="Move later"${i < cur.length - 1 ? "" : " disabled"}>${ICON.right}</button>` : ""}<button type="button" data-om="swap" aria-label="Replace ${esc(f.name)}" title="Replace">${ICON.swap}</button></span>
      <button type="button" class="om-del" data-om="remove" aria-label="Remove ${esc(f.name)}" title="Remove">${ICON.x}</button></li>`).join("")
      + (busy ? `<li class="om-tile om-wait"><span class="om-box"><span class="om-th on"><span class="om-gone">${ICON.photo}<span>Saving${busy > 1 ? " " + busy : ""}</span></span></span></span></li>` : "")
      + (cur.length && cur.length < MAX_FILES && !busy ? `<li class="om-tile om-plus"><button type="button" class="om-box" data-om="more" aria-label="Add more photos or videos" title="Add more">${svg('<path d="M12 5v14M5 12h14"/>')}</button></li>` : "");
    const coarse = matchMedia("(pointer:coarse)").matches;
    $("om-tip").textContent = cur.length > 1 ? cur.length + " of " + MAX_FILES + ". " + (coarse ? "Press a picture to move or crop it." : "Drag to change the order.") : "";
    $("om-tip").hidden = cur.length < 2;
    const bad = $("om-bad"); bad.hidden = !problems.length;
    bad.innerHTML = problems.map((t, i) => `<li><span>${esc(t)}</span><button type="button" class="plain" data-om="ok" data-om-i="${i}" aria-label="Hide this message">${ICON.x}</button></li>`).join("");
    paintLink(); paintNote(); hydrateSoon();
  }
  function paintLink() {
    const has = !!linkInput.value.trim(), open = has || linkOpen;
    $("om-link").hidden = !open; area.querySelectorAll('[data-om="link"]').forEach(b => b.setAttribute("aria-expanded", String(open)));
    const kept = /^data:image\//.test(linkInput.value), pic = kept ? picLink(linkInput.value) : ""; linkInput.hidden = kept; /* a picture kept inside the post is shown, not its code */
    $("om-link").classList.toggle("has-pic", kept); $("om-link").style.setProperty("--pic", pic ? `url("${pic}")` : "none");
    area.querySelector('[data-om="unlink"]').textContent = kept ? "Remove photo" : has ? "Remove link" : "Close";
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
  /* For "Add my logo": an edited copy takes the place of a photo, and "from" names the first file so that it is kept and can come back. */
  function exchange(id, next) {
    const mine = session, i = cur.findIndex(f => f.id === id); if (i < 0) return null;
    const old = cur[i], { asset, asset_at, ...fresh } = next; cur[i] = next = fresh; changed(); release([old.id]); /* the copy on the server is of the old picture */
    return { back() { const at = mine === session ? cur.findIndex(f => f.id === next.id) : -1; if (at < 0) return false; cur[at] = old; release([next.id]); return true; } };
  }
  const edit = {
    list: () => cur.slice(),
    read: async id => { const r = await getRec(id), blob = r && await blobOf(r); return blob ? { ...r, blob } : null; },
    async copy(id, file, from) {
      const mine = session, rec = await store1(file, file.name), old = cur.find(f => f.id === id);
      if (mine !== session || !old) { release([rec.id]); return null; }
      return exchange(id, clean([{ ...old, ...describe(rec), from }])[0]);
    },
    back(id, rec) { const old = cur.find(f => f.id === id); if (!old) return null; const { from, ...kept } = old; return exchange(id, { ...kept, ...describe(rec) }); },
    undo(list) { const all = list.map(x => x.back()); if (list.length) changed(); return all.every(Boolean); }
  };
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
  const NEEDS = { Instagram: "a photo or video", TikTok: "a video or photos", YouTube: "a video", Pinterest: "a photo or video" }, FOUR = ["X (Twitter)", "Bluesky", "Mastodon"];
  /* The feed of Instagram shows 4:5 to 1.91:1; its app also takes 3:4, the shape of most phone photos. */
  const fits = f => { const r = f.w / f.h; return r <= 1.92 && r >= (pickedAccounts().some(t => /^Instagram/.test(t.platform) && autoPosts(t.platform, t.account)) ? .795 : .745); };
  const join = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  /* A Reel or Short is a video. A picture link or photos only is not enough. */
  const reelWithout = link => { const f = cur.length ? !cur.some(x => x.kind === "video") : link ? Boolean(picLink(link)) : true, now = window.OmniDesk?.typeNow; return f ? targets().filter(p => (now ? now(p) : $("p-type").value) === "reel") : []; };
  const lacking = (platforms, link) => link ? [] : platforms.filter(p => NEEDS[p] && (!cur.length || (p === "YouTube" && !cur.some(f => f.kind === "video"))));
  function paintNote() {
    const el = $("om-note"); if (!el) return;
    const plats = targets(), type = $("p-type").value, typed = !$("p-type").closest(".field").hidden, link = linkInput.value.trim(), team = $("p-workspace").value, lines = [];
    const need = lacking(plats, link), photos = cur.filter(f => f.kind === "image").length, v = cur.length === 1 && cur[0].kind === "video" ? cur[0] : null;
    if (need.length) lines.push([need.length === 1 ? need[0] + " needs " + NEEDS[need[0]] + "." : join(need) + " need a photo or video."]);
    if ((cur.length || link) && reelWithout(link).length) lines.push(["A Reel or Short needs a video.", "post", "Set type to Post"]);
    /* Instagram cuts what is wider or taller than it shows in the feed. */
    const insta = plats.filter(p => /^Instagram/.test(p) && ["", "feed"].includes(window.OmniDesk?.asNow(p) || "")), odd = insta.length ? cur.findIndex(f => canCrop(f) && f.w && f.h && !fits(f)) : -1;
    if (odd >= 0) lines.push(["Too " + (cur[odd].w > cur[odd].h ? "wide" : "tall") + " for Instagram.", "", "Crop", odd]);
    if (typed && cur.length > 1 && ["post", "text"].includes(type)) lines.push(["Several files are usually posted as a carousel.", "carousel", "Set type to Carousel"]);
    else if (typed && cur.length && type === "text") lines.push(["The post type is Text only, but it has " + nouns(cur) + ".", "post", "Set type to Post"]);
    if (v && v.h > v.w * 1.2 && ["post", "video"].includes(type) && plats.some(p => ["Instagram", "Facebook Page", "TikTok", "YouTube"].includes(p))) lines.push(["This is a tall video.", "reel", "Set type to Reel / Short"]);
    if (cur.length > 4 && plats.some(p => FOUR.includes(p))) lines.push([join(plats.filter(p => FOUR.includes(p))) + " takes up to 4 files in one post."]);
    if (cur.length && team && !link && dmServer.url !== backend.url) dmOnServer().then(() => dmServer.url === backend.url && !dmServer.files && paintNote());
    if (cur.length && team && !link && dmServer.url === backend.url && !dmServer.files) lines.push(["Your team cannot see files from this device. Paste a public link as well."]);
    const html = lines.map(l => `<p class="hintline">${esc(l[0])}${l[2] ? ` <button type="button" class="plain small" ${l[1] ? `data-om="type" data-om-v="${l[1]}"` : `data-om="cropit" data-om-i="${l[3]}"`}>${l[2]}</button>` : ""}</p>`).join("");
    if (el.innerHTML !== html) el.innerHTML = html;
  }
  /* Asked by app.js just before a post is saved. false = go back to the page. */
  async function okToSave({ status, team }) {
    const link = linkInput.value.trim(), need = status === "ready" ? lacking(targets(), link) : [];
    if (cur.length && team && !link) await dmOnServer();
    if (cur.length && team && !link && !filesOnServer()) {
      if (status === "ready") { linkOpen = true; paintLink(); fieldError("This photo or video is only on this device. Paste a public link, or save as a draft.", linkInput); return false; }
      if (!(await askConfirm("Save without the photos for your team? They stay only in your copy on this device.", { okLabel: "Save" }))) return false;
    }
    const reels = status === "ready" ? reelWithout(link) : [];
    if (!reels.length && !need.length) return true;
    /* The main button adds what is missing. Closing the question changes nothing. */
    const what = reels.length || need.every(p => p === "YouTube") ? "video" : "photo";
    const said = await askConfirm((editId ? "Update" : "Add") + " without a " + what + "? " + (reels.length ? "A Reel or Short on " + join(reels) + " needs one." : join(need) + (need.length === 1 ? " needs " + NEEDS[need[0]] : " need a photo or video") + "."), { okLabel: "Add " + what, cancelLabel: editId ? "Update anyway" : "Add to queue anyway" });
    if (said === "other") return true;
    area.scrollIntoView({ block: "center" }); fileInput.focus({ preventScroll: true }); if (said) fileInput.click();
    return false;
  }

  /* ---------- live preview ----------
     The cards are drawn below in "the desk". Each card leaves a place <div data-om-preview="Instagram">, filled here.
     data-om-mode: strip (swipe), grid (up to 4 together) or one (Reel, Story). data-om-ratio: the shape, empty = the shape of the first file. */
  let pvKey = ""; const mounts = new Map(), pvUrls = new Map();
  const fullUrl = f => { if (!pvUrls.has(f.id)) pvUrls.set(f.id, getRec(f.id).then(async rec => { const blob = await blobOf(rec); return blob ? playUrl(rec, blob) : ""; }).catch(() => "")); return pvUrls.get(f.id); };
  function mountPreview() {
    const key = cur.map(f => f.id + ":" + (f.alt || "")).join();
    if (key !== pvKey) { pvKey = key; mounts.clear(); [...pvUrls].forEach(([id, url]) => { if (!cur.some(f => f.id === id)) { pvUrls.delete(id); url.then(u => u && URL.revokeObjectURL(u)); } }); }
    if (!cur.length) return;
    const seen = new Map(); // two accounts of one platform have a card each, so each needs its own pictures
    document.querySelectorAll("#pv-body [data-om-preview]").forEach(slot => {
      const { omPreview, omMode, omRatio } = slot.dataset, kind = [omPreview, omMode, omRatio].join("|"), nth = seen.get(kind) || 0, name = kind + "|" + nth;
      seen.set(kind, nth + 1);
      if (!mounts.has(name)) mounts.set(name, omMode === "grid" && cur.length > 1 ? buildGrid(cur) : buildStrip(omMode === "one" ? cur.slice(0, 1) : cur, +omRatio, /^Instagram/.test(omPreview) ? .8 : .56));
      const m = mounts.get(name); slot.replaceWith(m.el); m.back();
    });
  }
  function buildGrid(list) {
    const el = document.createElement("div"), few = list.slice(0, 4); el.className = "om-pv om-pv-grid n" + few.length;
    el.innerHTML = few.map((f, i) => `<span class="om-pv-cell">${thumbHTML(f)}${i === 3 && list.length > 4 ? `<span class="om-more">+${list.length - 4}</span>` : ""}</span>`).join("");
    return { el, back() {} };
  }
  function buildStrip(list, fixed, low = .56) {
    const el = document.createElement("div"); el.className = "om-pv"; let pvAt = 0;
    const f0 = list[0], ratio = fixed || (f0.w && f0.h ? Math.min(1.91, Math.max(low, f0.w / f0.h)) : 1);
    el.style.setProperty("--om-ratio", ratio.toFixed(3));
    el.innerHTML = `<div class="om-pv-track"${list.length > 1 ? ' tabindex="0"' : ""} role="group" aria-label="Photos and videos in the preview">${list.map(f => `<div class="om-pv-item">${thumbHTML(f)}</div>`).join("")}</div>`
      + (list.length > 1 ? `<button type="button" class="om-pv-go prev" aria-label="Previous picture">${ICON.left}</button><button type="button" class="om-pv-go next" aria-label="Next picture">${ICON.right}</button><span class="om-pv-n" aria-hidden="true"></span>` : "");
    const track = el.querySelector(".om-pv-track"), at = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    const mark = () => { const n = el.querySelector(".om-pv-n"); if (!n) return; n.textContent = pvAt + 1 + "/" + list.length; el.querySelector(".prev").hidden = !pvAt; el.querySelector(".next").hidden = pvAt === list.length - 1; };
    track.addEventListener("scroll", () => { if (!el.isConnected || !track.clientWidth) return; pvAt = Math.min(list.length - 1, Math.max(0, at())); mark(); }, { passive: true });
    const go = d => track.scrollTo({ left: (pvAt + d) * track.clientWidth, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
    el.addEventListener("click", e => { if (e.target.closest(".prev")) go(-1); else if (e.target.closest(".next")) go(1); });
    mark();
    list.forEach((f, i) => fullUrl(f).then(url => {
      if (!url) return; const video = f.kind === "video", m = document.createElement(video ? "video" : "img");
      if (video) { m.controls = true; m.muted = true; m.playsInline = true; m.preload = "metadata"; const t = thumbs.get(f.id); if (t && t.url) m.poster = t.url; } else m.alt = f.alt || "Photo " + (i + 1) + " in this post";
      m.src = url; m.onerror = () => { m.replaceWith(Object.assign(document.createElement("p"), { className: "hintline", textContent: "This browser cannot play this file." })); };
      el.querySelectorAll(".om-pv-item")[i].replaceChildren(m); }));
    return { el, back() { if (pvAt) track.scrollTo({ left: pvAt * track.clientWidth, behavior: "instant" }); } };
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
    d = dialog("om-view", `${head("om-view-t", "")}<p class="om-meta" id="om-view-m"></p><div class="om-frame"><div class="om-stage" id="om-stage"></div><button type="button" class="om-side prev" data-om="prev" aria-label="Previous" title="Previous">${ICON.left}</button><button type="button" class="om-side next" data-om="next" aria-label="Next" title="Next">${ICON.right}</button></div>
      <div class="om-crop" id="om-crop" hidden><div class="om-shapes" role="group" aria-label="Shape">${SHAPES.map(([v, l]) => `<button type="button" class="chipbtn" data-om="shape" data-om-v="${v}" aria-pressed="false">${l}</button>`).join("")}</div><div class="om-dlg-foot"><button type="button" class="ghost" data-om="cropno">Cancel</button><button type="button" class="btn" data-om="cropok">Save crop</button></div></div>
      <div class="om-edit" id="om-edit" hidden><div class="field" id="om-alt-box"><label class="flabel" for="om-alt">Alt text</label><textarea id="om-alt" class="om-alt" rows="2" maxlength="1000" placeholder="Say what the picture shows, for people who cannot see it"></textarea></div>
        <div class="om-cover" id="om-cover"><button type="button" class="ghost" data-om="cover">Use this moment as the cover</button><span class="v-meta" id="om-cover-now" role="status"></span></div>
        <div class="om-editrow"><button type="button" class="ghost v-quiet" data-om="vcrop">${ICON.crop} Crop</button><button type="button" class="ghost v-quiet" data-om="vswap">${ICON.swap} Replace</button><button type="button" class="ghost v-quiet" data-om="vleft">${ICON.left} Move left</button><button type="button" class="ghost v-quiet" data-om="vright">${ICON.right} Move right</button><button type="button" class="ghost v-quiet" data-om="vremove">${ICON.x} Remove</button></div></div>
      <div class="om-dlg-foot" id="om-view-foot"><span class="om-gap"></span>
      <button type="button" class="ghost" data-om="keep">Save to library</button><button type="button" class="ghost" data-om="share">Share to an app</button><button type="button" class="ghost" data-om="downall">Download all</button><button type="button" class="btn" data-om="down">Download</button><button type="button" class="btn" data-om="vuse" hidden>Use in a post</button><button type="button" class="btn" data-om="done" data-om-close hidden>Done</button></div>`, "om-view");
    d.setAttribute("aria-labelledby", "om-view-t");
    d.addEventListener("close", () => { cut = null; $("om-stage").replaceChildren(); const was = shown; if (shown && shown.url) URL.revokeObjectURL(shown.url); shown = null; if (was && was.edit && cur.length) { paint(); renderPreview(); area.querySelectorAll(".om-tile .om-box")[Math.min(was.i, cur.length - 1)]?.focus(); } });
    d.addEventListener("input", e => { if (e.target.id !== "om-alt" || !shown || !shown.edit) return; const f = cur.find(x => x.id === shown.list[shown.i].id); if (f) { f.alt = e.target.value; window.__saveComposerDraft(); } });
    d.addEventListener("keydown", e => { if (/VIDEO|TEXTAREA/.test(e.target.tagName) || cut) return; if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); });
    /* A swipe over the picture goes to the next one. */
    let from = null; const stage = d.querySelector("#om-stage");
    stage.addEventListener("touchstart", e => { from = cut || e.touches.length > 1 || e.target.tagName === "VIDEO" ? null : [e.touches[0].clientX, e.touches[0].clientY]; }, { passive: true });
    stage.addEventListener("touchend", e => { if (!from) return; const t = e.changedTouches[0], x = t.clientX - from[0], y = t.clientY - from[1]; from = null; if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y) * 1.5) step(x < 0 ? 1 : -1); }, { passive: true });
    return d;
  }
  /* ---------- crop ----------
     The part to keep is a frame over the picture. Saving makes a new copy; "full" names the whole photo, so Original brings it back. */
  const SHAPES = [["0", "Original"], ["0.8", "4:5"], ["1", "1:1"], ["1.91", "1.91:1"], ["0.5625", "9:16"]];
  const canCrop = f => f.kind === "image" && f.mime !== "image/gif";
  let cut = null;
  async function openCrop() {
    const mine = shown, f = mine && mine.edit && cur.find(x => x.id === mine.list[mine.i].id); if (!f || !canCrop(f)) return;
    const rec = await edit.read(!f.from && f.full || f.id).catch(() => null) || await edit.read(f.id).catch(() => null); if (shown !== mine) return;
    if (!rec) return toast("This photo is no longer in this browser. Add it again.");
    const img = new Image(); img.alt = f.alt || f.name; img.draggable = false;
    if (mine.url) URL.revokeObjectURL(mine.url); img.src = mine.url = URL.createObjectURL(rec.blob);
    try { await img.decode(); } catch { return toast("This photo could not be opened. Add it again."); } if (shown !== mine) return;
    const box = document.createElement("div"), frame = document.createElement("div"); box.className = "om-cut"; frame.className = "om-cut-f"; frame.tabIndex = 0; frame.setAttribute("role", "group"); frame.setAttribute("aria-label", "Part to keep. Move it with the arrow keys");
    box.append(img, frame); $("om-stage").replaceChildren(box);
    cut = { id: f.id, rec, img, box, frame, ratio: f.full && !f.from ? f.w / f.h : 0, x: f.full && !f.from && f.cut ? f.cut[0] : .5, y: f.full && !f.from && f.cut ? f.cut[1] : .5, w: 1, h: 1 };
    const near = SHAPES.find(s => +s[0] && Math.abs(+s[0] - cut.ratio) < .02); cut.ratio = near ? +near[0] : fits(f) ? .8 : f.w > f.h ? 1.91 : .8;
    let grab = null;
    frame.addEventListener("pointerdown", e => { grab = [e.clientX, e.clientY, cut.x, cut.y]; frame.setPointerCapture(e.pointerId); });
    frame.addEventListener("pointermove", e => { if (!grab || !cut) return; const r = box.getBoundingClientRect(); pull(grab[2] + (e.clientX - grab[0]) / Math.max(1, r.width * (1 - cut.w)), grab[3] + (e.clientY - grab[1]) / Math.max(1, r.height * (1 - cut.h))); });
    ["pointerup", "pointercancel"].forEach(t => frame.addEventListener(t, () => { grab = null; }));
    frame.addEventListener("keydown", e => { const d = { ArrowLeft: [-.05, 0], ArrowRight: [.05, 0], ArrowUp: [0, -.05], ArrowDown: [0, .05] }[e.key]; if (!d) return; e.preventDefault(); pull(cut.x + d[0], cut.y + d[1]); });
    cropMode(true); paintCrop(); $("om-crop").querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
  }
  const pull = (x, y) => { cut.x = cut.w === 1 ? .5 : Math.min(1, Math.max(0, x)); cut.y = cut.h === 1 ? .5 : Math.min(1, Math.max(0, y)); paintCrop(); };
  function paintCrop() {
    const { img, frame, ratio } = cut, r = img.naturalWidth / img.naturalHeight; cut.w = ratio && r > ratio ? ratio / r : 1; cut.h = ratio && r < ratio ? r / ratio : 1;
    [["width", cut.w], ["height", cut.h], ["left", cut.x * (1 - cut.w)], ["top", cut.y * (1 - cut.h)]].forEach(([k, v]) => frame.style.setProperty(k, (v * 100).toFixed(3) + "%"));
    $("om-crop").querySelectorAll("[data-om-v]").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.omV === ratio)));
  }
  function cropMode(on) { if (!on) cut = null; $("om-crop").hidden = !on; $("om-edit").hidden = on || !shown?.edit; $("om-view-foot").hidden = on; if (on) $("om-view").querySelectorAll(".om-side").forEach(b => { b.hidden = true; }); }
  async function saveCrop() {
    const c = cut, f = c && cur.find(x => x.id === c.id), i = f ? cur.indexOf(f) : -1; if (i < 0) return;
    const again = () => { if (shown && $("om-view").open) show(cur.slice(), Math.min(i, cur.length - 1), true); };
    if (c.w === 1 && c.h === 1 && c.rec.id === f.id) return again();
    $("om-crop").querySelectorAll("button").forEach(b => { b.disabled = true; });
    try {
      if (c.w === 1 && c.h === 1) { const { from, full, cut: was, ...kept } = f; exchange(f.id, { ...kept, ...describe(c.rec) }); }
      else {
        const W = c.img.naturalWidth, H = c.img.naturalHeight, w = W * c.w, h = H * c.h, k = Math.min(1, 4096 / Math.max(w, h)), canvas = document.createElement("canvas"); canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
        const ctx = canvas.getContext("2d"); ctx.imageSmoothingQuality = "high"; ctx.drawImage(c.img, (W - w) * c.x, (H - h) * c.y, w, h, 0, 0, canvas.width, canvas.height);
        const type = /png|webp/.test(c.rec.mime) ? c.rec.mime : "image/jpeg", blob = await new Promise(ok => canvas.toBlob(ok, type, .92)); if (!blob) throw new Error("no picture");
        const mine = session, rec = await store1(new File([blob], f.name, { type: blob.type }), f.name); if (mine !== session || !cur.some(x => x.id === f.id)) return release([rec.id]);
        const { from, ...kept } = f; exchange(f.id, clean([{ ...kept, ...describe(rec), full: f.full || f.id, cut: [c.x, c.y] }])[0]);
      }
    } catch (err) { return toast(err.plain || "The photo could not be cropped. It stays as it was."); }
    finally { $("om-crop").querySelectorAll("button").forEach(b => { b.disabled = false; }); }
    again(); /* the picture itself shows it. Crop, Original takes it back at any time */
  }
  const step = n => { if (shown && shown.list[shown.i + n]) show(shown.list, shown.i + n, shown.edit); };
  /* lib = the library row this window was opened from. edit = the files of the open post: alt text, cover, order, replace and remove are here too. */
  async function show(list, i, edit = false, lib = null) {
    const d = viewer(), f = list[i]; if (!f) return;
    if (shown && shown.url) URL.revokeObjectURL(shown.url);
    const mine = shown = { list, i, edit, url: "", blob: null }; cropMode(false);
    d.querySelector('[data-om="done"]').hidden = !edit; d.querySelector('[data-om="vcrop"]').hidden = !canCrop(f);
    d.querySelector('[data-om="down"]').className = edit || lib ? "ghost" : "btn"; d.querySelector('[data-om="vuse"]').hidden = !lib;
    if (edit) { $("om-alt-box").hidden = f.kind === "video"; $("om-cover").hidden = f.kind !== "video"; $("om-alt").value = f.alt || ""; $("om-cover-now").textContent = f.cover ? "Cover at " + clock(f.cover) : "";
      d.querySelector('[data-om="vleft"]').hidden = d.querySelector('[data-om="vright"]').hidden = list.length < 2; d.querySelector('[data-om="vleft"]').disabled = !i; d.querySelector('[data-om="vright"]').disabled = i === list.length - 1; }
    $("om-view-t").textContent = f.name;
    const stage = $("om-stage"); stage.replaceChildren();
    d.querySelector('[data-om="prev"]').hidden = d.querySelector('[data-om="next"]').hidden = list.length < 2;
    d.querySelector('[data-om="prev"]').disabled = !i; d.querySelector('[data-om="next"]').disabled = i === list.length - 1;
    if (!d.open) d.showModal();
    const rec = await getRec(f.id).catch(() => null), blob = await blobOf(rec); if (shown !== mine) return;
    mine.blob = blob;
    $("om-view-m").textContent = [list.length > 1 ? i + 1 + " of " + list.length : "", f.kind === "video" ? "Video" : "Photo", rec && rec.duration ? clock(rec.duration) : "", f.w ? f.w + " x " + f.h : "", size(f.size)].filter(Boolean).join(", ");
    ["down", "keep", "share"].forEach(a => { d.querySelector(`[data-om="${a}"]`).hidden = !blob || edit && a === "down"; }); d.querySelector('[data-om="vcrop"]').hidden = !blob || !canCrop(f);
    d.querySelector('[data-om="downall"]').hidden = edit || list.length < 2;
    d.querySelector('[data-om="keep"]').hidden = !blob || !!lib?.saved || library().some(x => x.id === f.id);
    if (!blob) { stage.innerHTML = '<div class="empty"><b>' + esc(window.OmniSync?.fileText(f.id) || "The file is on the device where you added it.") + '</b> Add it again from Edit, or import a backup that has the files.</div>'; return; }
    let canShare = false; try { canShare = matchMedia("(pointer:coarse)").matches && navigator.canShare && navigator.canShare({ files: [new File([blob], f.name, { type: f.mime })] }); } catch { /* not supported */ }
    d.querySelector('[data-om="share"]').hidden = edit || !canShare;
    mine.url = playUrl(rec, blob);
    const m = document.createElement(f.kind === "video" ? "video" : "img");
    if (f.kind === "video") { m.controls = true; m.playsInline = true; } else m.alt = f.alt || f.name;
    m.onerror = () => { stage.innerHTML = '<div class="empty"><b>This browser cannot show this file.</b> Download it and open it on your phone or computer.</div>'; };
    m.src = mine.url; stage.replaceChildren(m);
    if (edit && f.cover) m.addEventListener("loadedmetadata", () => { m.currentTime = f.cover; }, { once: true });
  }
  /* The picture that is on screen becomes the cover: kept as the thumbnail, and its time is saved with the post. */
  async function setCover() {
    const v = $("om-stage").querySelector("video"), mine = shown; if (!v || !v.videoWidth) return toast("Play the video to the moment you want first");
    const f = cur.find(x => x.id === mine.list[mine.i].id); if (!f) return;
    v.pause(); f.cover = Math.max(.1, Math.round(v.currentTime * 10) / 10); mine.list[mine.i].cover = f.cover;
    const thumb = await shrink(v, v.videoWidth, v.videoHeight).catch(() => null);
    if (thumb) { await patch([f.id], { thumb }).catch(() => {}); const rec = await getRec(f.id).catch(() => null); if (rec) remember(rec); mounts.clear(); }
    $("om-cover-now").textContent = "Cover at " + clock(f.cover) + ". Choose the same moment when you post it in the app."; window.__saveComposerDraft();
  }
  function saveBlob(blob, name, wait = 60000) {
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), wait);
  }
  async function download(list) {
    const recs = await getMany(list.map(f => f.id)).catch(() => []); let n = 0;
    for (let i = 0; i < list.length; i++) { const blob = await blobOf(recs[i]); if (!blob) continue; if (n) await new Promise(ok => setTimeout(ok, 500)); saveBlob(blob, list[i].name); n++; }
    toast(!n ? "The files are on the device where you added them" : n === list.length ? plus(n, "file", "files") + " downloaded" : n + " of " + plus(list.length, "file", "files") + " downloaded");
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
        <div class="om-cap"><div><div class="om-name" title="${esc(r.f.name)}">${esc(r.f.name)}</div><div class="om-meta">${[r.f.size ? size(r.f.size) : "", n ? "in " + plus(n, "post", "posts") : ""].filter(Boolean).join(", ") || (r.f.kind === "video" ? "Video" : "")}</div></div>
        <div class="acts">${kebabMenu("More actions for " + r.f.name, [["Use in a post", "omLibrary", `["use","${escArg(r.key)}"]`]].concat(r.saved ? [["Rename", "omLibrary", `["rename","${escArg(r.key)}"]`]] : [["Save to library", "omLibrary", `["keep","${escArg(r.key)}"]`]], [["Download", "omLibrary", `["down","${escArg(r.key)}"]`]], r.saved ? [["Delete", "omLibrary", `["del","${escArg(r.key)}"]`, true]] : []))}</div></div></div>`; }).join("")
      + (rows.length > 200 ? `<div class="empty">Showing the first 200 of ${rows.length} files. Search to find the rest.</div>` : "")
      : q ? '<div class="empty"><b>No files match that search.</b></div>' : '<div class="empty"><b>No photos or videos yet.</b> Add the files you use often.<div class="emptyact"><button type="button" class="btn" data-om="libadd">Add photo or video</button></div></div>';
    grid.previousElementSibling.querySelector(".om-libbar").hidden = !rows.length && !q; /* the empty card has the button */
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
    if (op === "use") { openSection("composer"); return useRows([r]); }
    if (op === "down") { const f = await fileOf(r).catch(() => null); return f ? download([f]) : toast(window.OmniSync?.fileText(r.id) || "The file is on the device where you added it"); }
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
      : '<div class="empty"><b>No files in the library yet.</b> Use “Add photo or video” in the post.</div>')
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
    d = dialog("om-backup", `${head("om-backup-t", "Export a backup")}<p class="sub">This workspace uses ${esc(fileCount(recs, more))} (${size(total)}). ${tooBig ? "That is too much for one file. Download the large videos one by one from Library, Media." : "With them the backup is a ZIP file. Without them your pictures and files do not come back."}</p>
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
          files.push({ ...describe(r), ...(r.kind === "file" ? { kind: "file" } : {}), duration: +r.duration || 0, path }); entries.push({ path, blob }); }
        const folders = {};
        data.otherFiles = more.map(({ store, folder, rec: { blob, ...rec } }) => { const path = folder + "/" + String(folders[store] = (folders[store] || 0) + 1).padStart(3, "0") + " " + String(rec.name || "picture").replace(/[\\/:*?"<>|\u0000-\u001F]/g, "-").slice(-80); entries.push({ path, blob }); return { store, path, rec, type: blob.type }; });
        data.mediaFiles = files; save(await zip([{ path: "backup.json", blob: text() }, ...entries]), "zip"); d.close();
      } catch (err) { console.error(err); d.close(); toast("The backup could not be made. Try again, or export without files."); }
    });
  }
  const isPack = file => /\.zip$/i.test(file.name || "") || /zip/i.test(file.type || "");
  async function openPack(file) {
    const zipped = await unzip(file), key = [...zipped.keys()].find(k => /(^|\/)backup\.json$/.test(k)), entry = key && zipped.get(key);
    if (entry && entry.size > 10485760) { toast("The text part of this backup is over 10 MB, so it cannot be read here"); throw new Error("backup too large"); }
    if (!entry) return { text: "{}", note: "", restore: async () => "" };
    const text = await (await entry.read()).text(), base = key.slice(0, -11); let list = [], more = [];
    try { const d = JSON.parse(text); list = (Array.isArray(d.mediaFiles) ? d.mediaFiles : []).slice(0, 5000).map(f => ({ ...clean([f])[0], ...(f && f.kind === "file" ? { kind: "file" } : {}), from: zipped.get(base + String(f && f.path)) })).filter(f => f.id && f.from && f.from.size);
      more = (Array.isArray(d.otherFiles) ? d.otherFiles : []).slice(0, 5000).map(f => ({ kind: OTHER[Object.hasOwn(OTHER, f?.store) ? f.store : ""], rec: f?.rec, type: String(f?.type || ""), from: zipped.get(base + String(f?.path)) })).filter(f => f.kind && f.rec && f.kind[1].test(f.rec.id) && f.from?.size); } catch { /* importData says the file is not valid */ }
    const total = [...list, ...more].reduce((a, f) => a + f.from.size, 0);
    return { text, note: list.length || more.length ? fileCount(list, more) + " (" + size(total) + ") will be saved in this browser too." : "",
      async restore() {
        let bad = 0, full = false, had = new Set((await allRecs().catch(() => [])).map(r => r.id));
        for (const f of list) {
          if (had.has(f.id)) continue;
          try { const blob = await f.from.read(), mime = f.kind === "file" ? await docType(blob, f.name) : await sniff(blob); if (!mime) throw new Error("type");
            const free = await freeSpace(); if (free < blob.size * 1.05 + 2e6) { full = true; throw new Error("full"); }
            await run("readwrite", s => { s.put({ id: f.id, name: f.name, kind: f.kind === "file" ? "file" : mime.startsWith("video") ? "video" : "image", mime, size: blob.size, width: f.w, height: f.h, duration: 0, ...(f.kind === "file" ? { noThumb: true } : {}), blob: new Blob([blob], { type: mime }), storage: "idb", createdAt: Date.now(), bornAt: Date.now() }); });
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
  build(); buildLibrary();
  const importInput = document.querySelector('input[data-act="importData"]'); if (importInput) importInput.accept = ".json,.zip,application/json,application/zip";
  ACTIONS.omLibrary = libraryAction;
  fileInput.addEventListener("change", () => { const files = [...fileInput.files]; fileInput.value = ""; const id = swapId; swapId = ""; if (id && files.length) replaceFile(id, files[0]); else addFiles(files); });
  fileInput.addEventListener("cancel", () => { swapId = ""; });
  linkInput.addEventListener("input", () => { paintLink(); paintNote(); });
  ["p-type", "p-status", "p-workspace", "p-platform", "p-date", "p-time"].forEach(id => $(id).addEventListener("change", paintNote));

  area.addEventListener("click", e => {
    const b = e.target.closest("[data-om]"); if (!b) return;
    const act = b.dataset.om, tile = b.closest(".om-tile"), id = tile && tile.dataset.omId, i = cur.findIndex(f => f.id === id);
    if (act === "view") { if (!dragged) show(cur.slice(), +b.dataset.omI, true); }
    else if (act === "more") fileInput.click();
    else if (act === "left" || act === "right") { move(id, i + (act === "left" ? -1 : 1)); const t = area.querySelector(`[data-om-id="${CSS.escape(id)}"]`), again = t && t.querySelector(`[data-om="${act}"]`); if (t) (again.disabled ? t.querySelector(`[data-om="${act === "left" ? "right" : "left"}"]`) : again).focus(); }
    else if (act === "remove") remove(id);
    else if (act === "swap") { swapId = id; fileInput.click(); }
    else if (act === "ok") { problems.splice(+b.dataset.omI, 1); paint(); }
    else if (act === "pick") pickFromLibrary();
    else if (act === "link") { linkOpen = !linkOpen || !!linkInput.value.trim(); paintLink(); if (!$("om-link").hidden) linkInput.focus(); }
    else if (act === "unlink") { linkInput.value = ""; linkOpen = false; changed(); fileInput.focus(); }
    else if (act === "cropit") show(cur.slice(), +b.dataset.omI, true).then(openCrop);
    else if (act === "type") { const t = $("p-type"); window.OmniDesk?.freeType(); t.value = b.dataset.omV; t.dispatchEvent(new Event("change", { bubbles: true })); toast("Post type set to " + t.selectedOptions[0].textContent); }
  });
  document.addEventListener("click", async e => {
    const b = e.target instanceof Element && e.target.closest("[data-om],[data-om-post]"); if (!b || area.contains(b)) return;
    const act = b.dataset.om;
    if (b.dataset.omPost) { const p = posts.find(x => x.id === +b.dataset.omPost); if (p) show(clean(p.files), +b.dataset.omI); return; }
    if (act === "cover") setCover();
    else if (act === "vcrop") openCrop(); else if (act === "cropno") show(shown.list, shown.i, true); else if (act === "cropok") saveCrop();
    else if (act === "shape" && cut) { cut.ratio = +b.dataset.omV; cut.x = cut.y = .5; paintCrop(); }
    else if (/^v(left|right|swap|remove)$/.test(act) && shown && shown.edit) {
      const id = shown.list[shown.i].id, i = cur.findIndex(f => f.id === id); if (i < 0) return;
      if (act === "vswap") { $("om-view").close(); swapId = id; fileInput.click(); }
      else if (act === "vremove") { $("om-view").close(); remove(id); }
      else { const to = i + (act === "vleft" ? -1 : 1); move(id, to); show(cur.slice(), to, true); }
    }
    else if (act === "prev") step(-1); else if (act === "next") step(1);
    else if (act === "down" && shown) download([shown.list[shown.i]]);
    else if (act === "downall" && shown) download(shown.list);
    else if (act === "share" && shown) { const f = shown.list[shown.i]; navigator.share({ files: [new File([shown.blob], f.name, { type: f.mime })] }).catch(() => {}); }
    else if (act === "keep" && shown) { if (saveLibrary([{ ...shown.list[shown.i], at: Date.now() }, ...library()])) { b.hidden = true; paintLibrary(); toast("Saved to the library"); } }
    else if (act === "queue") openSection("queue");
    else if (act === "libview") { const r = rowOf(b.dataset.omK); if (!r) return; const f = r.f.id ? r.f : await fileOf(r).catch(() => null); if (f) show([f], 0, false, r); else toast("This file could not be opened"); }
    else if (act === "vuse" && shown) { const f = shown.list[shown.i]; $("om-view").close(); openSection("composer"); await useRows([{ f }]); }
    else if (act === "libadd") $("om-lib-file").click();
    else if (act === "libuse") { const r = rowOf(b.dataset.omK); if (!r) return; openSection("composer"); await useRows([r]); }
    else if (act === "pickok") { const rows = picked().map(rowOf).filter(Boolean); $("om-pick").close(); await useRows(rows); }
    else if (act === "uselink") { $("om-pick").close(); useMediaInComposer(b.dataset.omV); }
  });
  /* Deleting posts: the files go only if nothing else uses them once the undo time is over. */
  document.addEventListener("click", e => {
    const b = e.target instanceof Element && e.target.closest('[data-act="delPost"],[data-act="bulkDelete"]'); if (!b) return;
    let ids = [...selectedPosts]; if (b.dataset.act === "delPost") try { ids = JSON.parse(b.dataset.args); } catch { return; }
    release(posts.filter(p => ids.includes(p.id)).flatMap(p => [...(p.files || []), ...OmniPostParts.optFiles(p)].map(f => f.id)));
  }, true);

  /* Drag a tile with the mouse. Touch and keyboard use the arrow buttons. */
  let drag = null, dragged = false;
  area.addEventListener("pointerdown", e => { dragged = false; const t = e.target.closest(".om-tile[data-om-id]"); if (e.button || e.pointerType === "touch" || !t || e.target.closest(".om-ctl,.om-del,.om-plus") || cur.length < 2) return; drag = { t, x: e.clientX, y: e.clientY, on: false }; });
  document.addEventListener("pointermove", e => {
    if (!drag) return;
    if (!drag.on) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return; drag.on = true; drag.t.classList.add("om-drag"); }
    e.preventDefault();
    const over = document.elementsFromPoint(e.clientX, e.clientY).map(x => x.closest(".om-tile[data-om-id]")).find(x => x && x !== drag.t); if (!over) return;
    if (over.classList.contains("om-plus")) return; if (drag.t.compareDocumentPosition(over) & Node.DOCUMENT_POSITION_FOLLOWING) over.after(drag.t); else over.before(drag.t);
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
  window.addEventListener("omni-post-part", async e => {
    const { action, id } = e.detail; if (!/^om-/.test(action)) return; const p = posts.find(x => x.id === id), files = p ? clean(p.files) : []; if (!files.length) return;
    closeMoreMenus(); if (action === "om-view") show(files, 0); else download(files);
  });

  window.addEventListener("beforeunload", e => { if (busy) { e.preventDefault(); e.returnValue = ""; } });

  /* Files and words shared from the phone (sw.js kept them) go into the post that is open. */
  async function takeShared() {
    const u = new URL(location.href); if (u.searchParams.get("shared") !== "1" || !("caches" in window)) return;
    u.searchParams.delete("shared"); history.replaceState(history.state, "", u);
    try {
      const box = await caches.open("omni-share"), files = []; let text = "";
      for (const k of await box.keys()) { const r = await box.match(k); if (k.url.endsWith("/share-text")) text = await r.text(); else { const b = await r.blob(); files.push(new File([b], decodeURIComponent(r.headers.get("X-Name") || "Shared file"), { type: b.type })); } }
      await caches.delete("omni-share"); openSection("composer");
      const el = $("p-text"); if (text && !el.value.includes(text)) { el.value = el.value.trim() ? el.value.trimEnd() + "\n" + text : text; el.dispatchEvent(new Event("input", { bubbles: true })); }
      if (files.length) await addFiles(files);
    } catch (err) { toast("The shared files could not be opened"); }
  }
  if (document.readyState === "complete") takeShared(); else addEventListener("load", takeShared, { once: true });
  window.OmniMedia = {
    has: () => cur.length > 0, saved: () => run("readonly", s => s.count()),
    onPreview() { mountPreview(); paintLink(); paintNote(); },
    count: () => cur.length, kinds: () => cur.map(f => f.kind), pick: () => fileInput.click(), library: pickFromLibrary, icon: ICON, size, saveDoc: storeDoc,
    /* A picture kept for a choice, such as the thumbnail for YouTube. */
    async savePicture(file) { const r = await store1(file, String(file.name || "Picture")); if (r.kind !== "image") { release([r.id]); throw new Error("Choose a JPG or PNG picture."); } return { id: r.id, name: r.name, size: r.size, mime: r.mime }; },
    download: p => download([...clean(p.files), ...OmniPostParts.optFiles(p)]),
    edit, addFiles, okToSave, renderLibrary: paintLibrary, backup, isPack, openPack, migrate, release,
    /* fn() returns (or resolves to) saved data kept outside localStorage; a file named in it is never deleted. */
    addKeeper: fn => { keepers.push(fn); },
    filesIn: list => list.flatMap(p => (p.files || []).map(f => f.id)),
    /* for the sync: the saved file with this id, and a file that came from the server */
    fileStore: { get: id => getRec(id), put: rec => run("readwrite", s => { s.put(rec); }).then(() => { thumbs.delete(rec.id); document.querySelectorAll("[data-om-th].on").forEach(el => { if (el.dataset.omTh === rec.id) el.classList.remove("on"); }); hydrateSoon(); }) },
    afterImport(oldIds) { release(oldIds); forgetMissing(); paintLibrary(); migrate(); },
    /* Copies the files of these posts to the media library of the server, so it has them when a post is due. Every file goes up once.
       at(post): which server and team. Resolves to the number of files that are still only here. */
    async toServer(list, at) {
      const done = new Map(); let left = 0;
      for (const p of list) for (const f of Array.isArray(p.files) ? p.files : []) {
        const place = at(p), key = f.id + "|" + place;
        if (f.asset && f.asset_at === place) continue;
        try {
          if (!done.has(key)) {
            const blob = await blobOf(await getRec(f.id)); if (!blob) throw new Error("This file is not on this device");
            const fd = new FormData(), ws = serverId(p.workspace_id); fd.append("file", new File([blob], f.name, { type: f.mime || blob.type })); if (f.alt) fd.append("alt_text", f.alt);
            const res = await fetch(backend.url.trim().replace(/\/$/, "") + "/api/media" + (ws ? "?workspace_id=" + ws : ""), { method: "POST", headers: { Authorization: "Bearer " + backend.token }, body: fd });
            const d = await res.json().catch(() => ({})); if (!res.ok || !d.item) throw new Error(d.error || "The upload failed");
            done.set(key, d.item.id);
          }
          Object.assign(f, { asset: done.get(key), asset_at: place });
        } catch (e) { left++; console.warn("A file was not sent to the server", e); }
      }
      return left;
    },
    /* After "Clear all data": deletes every file that the data still left in this browser does not mention. */
    async clearAll() { try { const use = await usage(false), gone = (await allRecs()).map(r => r.id).filter(id => !use(id)); if (gone.length) await drop(gone); } catch (e) { console.warn("Media files were not cleared", e); } }
  };

  OmniPostParts.add({
    key: "files",
    read: () => cur.length ? cur.slice() : null,
    write(v) {
      const next = clean(v), old = cur.filter(f => !next.some(n => n.id === f.id)).map(f => f.id);
      session++; busy = 0; problems = []; linkOpen = false; cur = next; release(old); paint(); adoptOldPhoto();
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

/* ---------- Write a post: the desk ----------
   Tools under the text, own text for a platform, choices for each platform, the preview cards and the bar at the bottom.
   app.js keeps the accounts, saves the draft and the posts, and calls OmniDesk when something changed. */
(() => {
  "use strict";
  const $ = id => document.getElementById(id), P = OmniPostParts, M = OmniMedia;
  const page = $("s-composer"), text = $("p-text"), own = $("cx-own-text"), tools = $("cx-tools"), sheet = page && page.querySelector(".cx-sheet");
  if (!sheet || !tools) return;
  const svg = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const I = { ...M.icon,
    write: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13 7 4 4"/>'), emoji: svg('<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>'),
    tags: svg('<path d="M5 9h15M4 15h15M10 4 8 20M16 4l-2 16"/>'), mention: svg('<circle cx="12" cy="12" r="4"/><path d="M16 8v5a3 3 0 0 0 5 1.5V12a9 9 0 1 0-3.5 7"/>'),
    saved: svg('<path d="M6 4h12v16l-6-4-6 4z"/>'), link: svg('<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.700l-1.5 1.5"/><path d="M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.700l1.5-1.5"/>'),
    place: svg('<path d="M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>'), library: svg('<path d="M4 5h6l2 3h8v11H4z"/>'),
    doc: svg('<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>'), more: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="5" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="19" r="1.8" fill="currentColor"/></svg>',
    heart: svg('<path d="M12 20s-8-5-8-11a4.5 4.5 0 0 1 8-2.500A4.5 4.5 0 0 1 20 9c0 6-8 11-8 11z"/>'), talk: svg('<path d="M4 5h16v11H10l-5 4v-4H4z"/>'), send: svg('<path d="M21 3 3 10l7 3 3 7z"/>'), again: svg('<path d="M4 9h13l-3-3M20 15H7l3 3"/>') };
  I.copy = svg('<path d="M9 9h11v11H9z"/><path d="M5 15H4V4h11v1"/>'); I.lines = svg('<path d="M4 6h16M4 12h10M4 18h7"/>');
  const isLinkedIn = p => /^LinkedIn/.test(p), slug = p => p.replace(/\W+/g, "");
  const names = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  const keep = () => { if (window.__saveComposerDraft) window.__saveComposerDraft(); };
  const setHTML = (el, html) => { if (el.__html !== html) { el.__html = html; el.innerHTML = html; return true; } return false; };
  const setText = (el, t) => { if (el && el.textContent !== t) el.textContent = t; };
  const coarse = () => matchMedia("(pointer:coarse)").matches;

  /* ---------- writing into the text, at the cursor ---------- */
  let tab = ""; // "" = the text for all, or the key of one account
  const field = () => tab ? own : text;
  /* gap = keep a space around it, for names and hashtags */
  function put(str, gap) {
    const f = field(), a = f.selectionStart ?? f.value.length, b = f.selectionEnd ?? a, back = document.activeElement;
    const ins = (gap && a && !/\s/.test(f.value[a - 1]) ? " " : "") + str + (gap && !/^\s/.test(f.value.slice(b)) ? " " : "");
    let done = false;
    if (!coarse()) { f.focus({ preventScroll: true }); f.setSelectionRange(a, b); try { done = document.execCommand("insertText", false, ins); } catch { /* the next line does it */ } }
    if (!done) { f.setRangeText(ins, a, b, "end"); f.dispatchEvent(new Event("input", { bubbles: true })); }
    if (back && back !== f && back.isConnected) back.focus({ preventScroll: true });
  }
  function replaceText(value, msg) {
    const f = field(), before = f.value, at = tab; f.value = value; f.dispatchEvent(new Event("input", { bubbles: true }));
    toast(msg, () => { if (tab !== at) show(at); f.value = before; f.dispatchEvent(new Event("input", { bubbles: true })); });
  }

  /* ---------- the small windows of the tools ---------- */
  let pop = null, popBtn = null, popKind = "";
  function closePop(back) {
    if (!pop) return; const b = popBtn;
    if (popKind === "saved") savedBox.append($("p-bar-wrap"), ...[$("st-endings"), $("templates")].filter(Boolean));
    pop.remove(); pop = popBtn = null; popKind = ""; if (b) { b.setAttribute("aria-expanded", "false"); if (back) b.focus({ preventScroll: true }); }
  }
  function openPop(kind, btn) {
    if (popKind === kind) return closePop(true);
    closePop(); togglePlatformDropdown(false);
    const [title, draw] = POPS[kind];
    pop = document.createElement("div"); pop.className = "cx-pop cx-pop-" + kind; pop.setAttribute("role", "dialog"); pop.setAttribute("aria-label", title); pop.tabIndex = -1;
    pop.innerHTML = `<div class="cx-pop-head"><b>${title}</b><button type="button" class="ghost v-quiet cx-close" data-cx="close" aria-label="Close">${I.x}</button></div><div class="cx-pop-body"></div>`;
    pop.addEventListener("keydown", loop); popBtn = btn; popKind = kind; sheet.append(pop); toTop(pop, true); new ResizeObserver(placePop).observe(pop); btn.setAttribute("aria-expanded", "true");
    if (phone()) pop.setAttribute("aria-modal", "true");
    draw(pop.querySelector(".cx-pop-body")); placePop();
    (!coarse() && pop.querySelector("[data-first]") || pop).focus({ preventScroll: true });
  }
  const phone = () => innerWidth <= 760;
  /* On a phone these windows are sheets over the page, so Tab stays inside. */
  function loop(e) {
    const el = e.currentTarget; if (e.key !== "Tab" || !phone()) return;
    const all = [...el.querySelectorAll("button,input,select,textarea,a[href],summary")].filter(x => !x.disabled && x.tabIndex >= 0 && x.checkVisibility()); if (!all.length) return;
    const to = e.shiftKey ? all[0] : all.at(-1); if (document.activeElement !== to && document.activeElement !== el) return; if (document.activeElement === el && !e.shiftKey) return;
    e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0]).focus();
  }
  const toTop = (el, on) => { if (!el.showPopover) return; el.popover = "manual"; if (el.matches(":popover-open") !== on) el[on ? "showPopover" : "hidePopover"](); };
  /* Under its button, or above it when there is more room. On a phone the style sheet puts it at the bottom. */
  function placeAt(el, by) {
    const s = sheet.getBoundingClientRect(), b = by.getBoundingClientRect(), low = innerHeight - b.bottom - 16, high = b.top - 16, up = low < 300 && high > low;
    el.style.setProperty("--cx-h", Math.round(Math.max(200, up ? high : low)) + "px");
    const w = el.offsetWidth, h = el.offsetHeight;
    el.style.setProperty("--cx-x", Math.round(Math.max(8, Math.min(b.left, s.right - w - 8, innerWidth - w - 8))) + "px"); el.style.setProperty("--cx-y", Math.round(up ? b.top - h - 6 : b.bottom + 6) + "px");
  }
  const listBox = $("platform-dd-panel"), listBtn = $("platform-dd-btn");
  listBox.tabIndex = -1; listBox.addEventListener("keydown", loop);
  listBox.insertAdjacentHTML("afterbegin", `<div class="cx-pop-head"><b>Post to</b><button type="button" class="ghost v-quiet cx-close" aria-label="Close">${I.x}</button></div>`);
  listBox.querySelector(".cx-close").addEventListener("click", () => { togglePlatformDropdown(false); listBtn.focus({ preventScroll: true }); });
  const placePop = () => { if (pop) placeAt(pop, popBtn); if (!listBox.hidden) placeAt(listBox, listBtn); };
  document.addEventListener("pointerdown", e => { if (pop && !pop.contains(e.target) && !popBtn.contains(e.target) && !e.target.closest("dialog,.dp-pop,#toast")) closePop(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && pop && !document.querySelector("dialog[open]")) { e.stopPropagation(); closePop(true); } }, true);
  window.addEventListener("resize", placePop); document.addEventListener("scroll", e => { if (!e.target.closest || !e.target.closest(".cx-pop,.cx-panel")) placePop(); }, { capture: true, passive: true });

  /* Emoji: the character, then the words it can be found by */
  const EMOJI = `😀 smile happy|😃 happy|😄 laugh happy|😁 grin|😅 sweat relief|😂 laugh tears funny|🤣 laughing|🙂 smile|😉 wink|😊 warm smile|😍 love eyes|🥰 love|😘 kiss|😋 tasty food|😎 cool sunglasses|🤩 wow star|🥳 party birthday|🤔 think|🤫 secret quiet|🙄 eyes roll|😴 sleep|😮 surprised|😱 shock|😭 cry|😢 sad|😡 angry|🤯 mind blown|🥹 touched|🫶 hands heart love|🙏 thanks please dua|👏 clap well done|🙌 hands up celebrate|👍 yes good like|👎 no|👌 ok perfect|✌️ peace|🤝 deal handshake|💪 strong gym|👋 hello wave|👉 point right|👇 point down below|👆 point up|☝️ one up|✍️ write|👀 eyes look|🧠 brain idea|❤️ heart red love|🧡 heart orange|💛 heart yellow|💚 heart green|💙 heart blue|💜 heart purple|🖤 heart black|🤍 heart white|💔 broken heart|💕 hearts|💯 hundred perfect|✨ sparkle shine new|⭐ star|🌟 star glow|🔥 fire hot|💥 boom|⚡ fast power|🎉 celebrate party|🎊 confetti|🎁 gift present|🎂 birthday cake|🏆 trophy win award|🥇 first gold medal|🎯 target goal|🚀 launch rocket grow|📈 growth chart up|📉 chart down|📊 chart numbers|💡 idea tip|📌 pin|📍 place location|🔗 link|📎 clip attach|✅ done check yes|☑️ check|❌ no wrong cross|❗ important|❓ question|⚠️ warning careful|🚫 not allowed|🔔 bell reminder|📢 announce news|📣 megaphone|🗓️ calendar date|⏰ alarm time|⏳ time waiting|🕒 clock|📱 phone mobile|💻 laptop work|🖥️ computer|⌨️ keyboard|📷 camera photo|📸 photo flash|🎥 video film|🎬 film edit clapper|🎞️ film reel|🎧 headphones music|🎵 music note|🎤 mic podcast|🎨 art design paint|✏️ pencil|📝 note write|📚 books learn|📖 read book|🎓 graduate course|💼 business work|🏢 office|🏠 home house|🏡 home garden property|🔑 key|🛒 shop cart|🛍️ shopping bags sale|💰 money|💵 cash|💳 card pay|🏷️ price tag sale|📦 delivery box order|🚚 delivery truck|✈️ travel plane|🌍 world|🗺️ map|🏖️ beach holiday|🏔️ mountain|🌅 sunrise|☀️ sun summer|🌙 moon night ramadan|🌧️ rain|❄️ snow winter|🌈 rainbow|🌸 flower spring|🌹 rose|🌻 sunflower|🌿 leaf natural|🌱 plant grow|🌳 tree|🍀 luck|🐱 cat|🐶 dog|🦋 butterfly|🐐 goat eid|🍕 pizza|🍔 burger|🍟 fries|🍛 curry biryani rice|🥗 salad healthy|🍰 cake dessert|🍩 donut|🍫 chocolate|🍪 cookie|🍎 apple|🥭 mango|🍓 strawberry|☕ coffee tea chai|🍵 tea|🥤 drink|🍽️ dinner restaurant|👗 dress fashion|👠 heels|👟 shoes sneakers|💄 makeup lipstick beauty|💅 nails|💍 ring wedding|👰 bride wedding|🤵 groom wedding|👶 baby|👨‍👩‍👧 family|🕌 mosque|🕋 kaaba|⚽ football|🏏 cricket|🏋️ gym lift|🧘 yoga calm|🚗 car|🛠️ tools fix|⚙️ settings|🔒 lock safe|🆕 new|🆓 free|1️⃣ one|2️⃣ two|3️⃣ three|4️⃣ four|5️⃣ five|➡️ arrow right|⬇️ arrow down|🇵🇰 pakistan flag|🇦🇪 uae dubai flag|🇬🇧 uk flag|🇺🇸 usa flag|🇸🇦 saudi flag`.split("|").map(x => { const i = x.indexOf(" "); return [x.slice(0, i), x.slice(i + 1)]; });
  const usedEmoji = () => { const v = appPrefs().emojiUsed; return (Array.isArray(v) ? v : []).filter(e => EMOJI.some(x => x[0] === e)).slice(0, 16); };
  function popEmoji(body) {
    body.innerHTML = `<input type="search" data-first aria-label="Search emoji" placeholder="Search, for example gift" autocomplete="off"><div class="cx-emoji" data-list></div>`;
    const list = body.querySelector("[data-list]"), q = body.querySelector("input");
    const cell = ([e, w]) => `<button type="button" data-emoji="${e}" aria-label="${esc(w)}" title="${esc(w.split(" ")[0])}">${e}</button>`;
    const draw = () => { const s = searchFold(q.value.trim()), used = usedEmoji(), hit = EMOJI.filter(x => !s || searchFold(x[1]).includes(s));
      list.innerHTML = (!s && used.length ? `<p class="cx-list-t">Used often</p><div class="cx-emoji-g">${used.map(e => cell(EMOJI.find(x => x[0] === e))).join("")}</div><p class="cx-list-t">All</p>` : "") + (hit.length ? `<div class="cx-emoji-g">${hit.map(cell).join("")}</div>` : '<p class="cx-none">No emoji for that word.</p>'); };
    q.addEventListener("input", draw); draw();
    list.addEventListener("click", e => { const b = e.target.closest("[data-emoji]"); if (!b) return; put(b.dataset.emoji); store.set("sm-prefs", { ...appPrefs(), emojiUsed: [b.dataset.emoji, ...usedEmoji().filter(x => x !== b.dataset.emoji)].slice(0, 16) }); });
  }
  function popTags(body) {
    body.innerHTML = `<form class="cx-line" novalidate><input data-first aria-label="Hashtags to add" placeholder="Type hashtags" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="600"><button type="submit" class="ghost">Add</button></form><div data-list></div>`;
    const used = new Map(); posts.forEach(p => tagsIn(effectiveVariant(p) + " " + (p.comment || "")).forEach(t => used.set(t, (used.get(t) || 0) + 1)));
    const top = [...used].sort((a, b) => b[1] - a[1]).slice(0, 14).map(x => x[0]), sets = [...customItems.filter(x => x.kind === "hashtag").slice(0, 60).map(x => [x.name, x.content])];
    const list = body.querySelector("[data-list]"), here = () => tagsIn(field().value);
    const draw = () => { const now = here(), low = now.map(t => t.toLowerCase());
      list.innerHTML = (top.length ? `<p class="cx-list-t">You used before</p><div class="chips">${top.map(t => `<button type="button" class="chipbtn" data-tag="${esc(t)}" aria-pressed="${low.includes(t.toLowerCase())}">${esc(t)}</button>`).join("")}</div>` : "")
        + (sets.length ? "" : '<button type="button" class="ghost" data-new-set>Save a hashtag set</button>') + `<p class="cx-list-t"${sets.length ? "" : " hidden"}>Sets</p><div class="cx-menu-l">${sets.map(([n, t]) => `<button type="button" data-set="${esc(t)}"><b>${esc(n)}</b><span>${esc(t)}</span></button>`).join("")}</div>`
        + `<p class="v-meta">${now.length ? plural(now.length, "hashtag", "hashtags") + " in this text." : "Instagram allows 5 in one post, Threads uses 1."}</p>` + (now.length > 1 ? '<button type="button" class="ghost" data-save-set>Save these as a set</button>' : ""); };
    const add = v => { const parsed = parseTags(v), all = parsed.tags, low = here().map(t => t.toLowerCase()), fresh = all.filter(t => !low.includes(t.toLowerCase())); if (!all.length) return toast("Type a hashtag first"); if (fresh.length) put(fresh.join(" "), true); else toast("Already in the text"); draw(); };
    body.querySelector("form").addEventListener("submit", e => { e.preventDefault(); const i = e.target.querySelector("input"); add(i.value); i.value = ""; });
    list.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.tag) add(b.dataset.tag); else if (b.dataset.set) add(b.dataset.set); else if (b.dataset.newSet !== undefined) { closePop(); newLibItem("hashtag"); } else { const now = here().join(" "); closePop(); newLibItem("hashtag", { content: now }); } });
    draw();
  }
  function people() {
    const seen = new Map(), add = (h, who) => { h = String(h || "").trim().replace(/^@+/, ""); if (/^[\p{L}\p{N}_.-]{2,40}$/u.test(h) && !seen.has(h.toLowerCase())) seen.set(h.toLowerCase(), [h, who || ""]); };
    const saved = store.get("sm-contacts", []); (Array.isArray(saved) ? saved : saved.contacts || saved.rows || []).slice(0, 3000).forEach(c => c && add(c.handle, c.name || "Contact"));
    outreach.slice(0, 1000).forEach(o => { if (/^@/.test(o.brand || "")) add(o.brand, "Brand outreach"); }); competitors.forEach(c => add(c.handle, c.name));
    posts.forEach(p => (effectiveVariant(p).match(/(?<![\p{L}\p{N}_.])@[\p{L}\p{N}_.]{2,40}/gu) || []).forEach(h => add(h.replace(/\.$/, ""), "In an earlier post")));
    return [...seen.values()];
  }
  function popMention(body) {
    body.innerHTML = `<form class="cx-line" novalidate><input data-first aria-label="Name to mention" placeholder="@name" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="60"><button type="submit" class="ghost">Add</button></form><div class="cx-menu-l" data-list></div><p class="v-meta">It becomes a link only if the platform has an account with this name.</p>`;
    const q = body.querySelector("input"), list = body.querySelector("[data-list]"), all = people();
    const draw = () => { const s = searchFold(q.value.trim().replace(/^@/, "")), hit = all.filter(([h, w]) => !s || searchFold(h + " " + w).includes(s)).slice(0, 30);
      list.innerHTML = hit.map(([h, w]) => `<button type="button" data-name="${esc(h)}"><b>@${esc(h)}</b><span>${esc(w)}</span></button>`).join("") || (all.length ? "" : '<p class="cx-none">People from Contacts, Brand outreach and Competitors show here.</p>'); };
    q.addEventListener("input", draw); draw();
    const add = h => { h = h.trim().replace(/^@+/, "").replace(/\s+/g, ""); if (!h) return q.focus(); put("@" + h, true); closePop(true); };
    body.querySelector("form").addEventListener("submit", e => { e.preventDefault(); add(q.value); });
    list.addEventListener("click", e => { const b = e.target.closest("[data-name]"); if (b) add(b.dataset.name); });
  }
  /* Templates, saved captions and the endings from Settings live here while the window is closed. */
  const savedBox = document.createElement("div"); savedBox.hidden = true; page.append(savedBox); savedBox.append($("p-bar-wrap"));
  function popSaved(body) {
    const ends = $("st-endings"), tpl = $("templates"); tpl.hidden = false;
    body.innerHTML = `<div class="cx-pop-acts"><button type="button" class="ghost" data-cx="save-caption">Save this text</button><button type="button" class="ghost v-quiet" data-cx="library-page">Open Library</button></div>`;
    if (ends && !ends.hidden) { body.insertAdjacentHTML("beforeend", '<p class="cx-list-t">Endings</p>'); body.append(ends); }
    body.insertAdjacentHTML("beforeend", '<p class="cx-list-t">Captions and templates</p>'); body.append(tpl);
  }
  $("templates").addEventListener("click", () => setTimeout(() => closePop(), 0));
  function popLink(body) {
    body.innerHTML = `<form class="cx-line" novalidate><input data-first type="url" inputmode="url" aria-label="Link to add to the text" placeholder="https://" autocomplete="off" autocapitalize="off" spellcheck="false"><button type="submit" class="ghost">Add</button></form><p class="field-error" hidden></p>
      ${selectedPlatforms().some(p => /^Instagram/.test(p)) ? '<p class="v-meta">Links in an Instagram caption cannot be pressed. Put it in your profile and say so in the text.</p>' : ""}
      <button type="button" class="ghost v-quiet" data-cx="utm">Add tracking to the link in the text</button>`;
    body.querySelector("form").addEventListener("submit", e => { e.preventDefault(); const i = e.target.querySelector("input"), raw = i.value.trim(), url = safeUrl(raw), err = body.querySelector(".field-error");
      if (!raw || !url || !/^https?:/i.test(url) || !/\./.test(url)) { err.textContent = "This link does not look right. It should start with https://"; err.hidden = false; i.setAttribute("aria-invalid", "true"); return i.focus(); }
      put(url.replace(/\/$/, raw.endsWith("/") ? "/" : ""), true); closePop(true); });
  }
  function popPlace(body) {
    const insta = selectedPlatforms().filter(p => (P.OPTIONS[p] || []).some(f => f.k === "place"));
    body.innerHTML = `<form class="cx-line" novalidate><input data-first aria-label="Name of the place" placeholder="For example Lahore Fort" autocomplete="off" maxlength="160" value="${esc(insta.length ? (opts[insta[0]] || {}).place || "" : "")}"><button type="submit" class="ghost">Add</button></form><p class="v-meta">${insta.length ? "Saved as the place for " + esc(names(insta)) + ". You choose it from the list in the app when you post." : "Added to the text. Only Instagram has a separate field for a place here."}</p>`;
    body.querySelector("form").addEventListener("submit", e => { e.preventDefault(); const v = e.target.querySelector("input").value.trim();
      if (insta.length) { insta.forEach(p => setOpt(p, "place", v || undefined)); redraw(insta); toast(v ? "Place saved for " + names(insta) : "Place removed"); } else if (v) put(v, true); else return; closePop(true); });
  }
  /* Help me write: patterns that work without internet, or the model on this computer when one was set up. */
  let spec = { topic: "", tone: "", lang: "en", short: false, n: 0 }, wrote = "";
  function popWrite(body) {
    const A = window.OmniAnswers, model = A && A.modelName ? A.modelName() : "";
    body.innerHTML = `<form novalidate class="cx-write"><label class="flabel" for="cx-topic">What is the post about?</label><input id="cx-topic" data-first maxlength="200" autocomplete="off" placeholder="For example a wedding film in Lahore" value="${esc(spec.topic)}">
      <div class="cx-two"><div><label class="flabel" for="cx-tone">Tone</label><select id="cx-tone">${[["", "Friendly"], ["funny", "Funny"], ["formal", "Professional"], ["warm", "Warm"], ["luxe", "Calm and premium"]].map(([v, l]) => `<option value="${v}"${spec.tone === v ? " selected" : ""}>${l}</option>`).join("")}</select></div>
      <div><label class="flabel" for="cx-lang">Language</label><select id="cx-lang"><option value="en">English</option><option value="ur"${spec.lang === "ur" ? " selected" : ""}>Roman Urdu</option></select></div></div>
      <label class="cx-check"><input type="checkbox" id="cx-short"${spec.short ? " checked" : ""}> Keep it short</label><button type="submit" class="ghost">Write a draft</button></form>
      <div class="cx-wrote" data-out role="status"></div>${model ? `<p class="v-meta">Written by ${esc(model)} on this computer.</p>` : '<p class="v-meta cx-ai"><span>Better drafts with an AI model</span><button type="button" class="ghost small" data-cx="ai-settings">Connect</button></p>'}`;
    const out = body.querySelector("[data-out]"), read = () => ({ topic: $("cx-topic").value.trim(), tone: $("cx-tone").value, lang: $("cx-lang").value, short: $("cx-short").checked, n: spec.n, platform: (target(tab) || {}).platform || strictest() });
    const draw = (t, note) => { wrote = t; out.innerHTML = `<p class="cx-wrote-t" dir="auto">${esc(t)}</p>${note ? `<p class="v-meta">${esc(note)}</p>` : ""}<div class="cx-pop-acts"><button type="button" class="ghost" data-use>Use it</button><button type="button" class="ghost v-quiet" data-again>Another one</button></div>`; };
    const run = async again => { const s = read(); if (!A) return toast("Help is still loading. Try again in a moment"); if (!s.topic) { $("cx-topic").setAttribute("aria-invalid", "true"); $("cx-topic").focus(); return toast("Say what the post is about first"); }
      spec = { ...s, n: again ? spec.n + 1 : 0 }; const mine = spec; let r = null;
      if (model) { out.innerHTML = '<p class="v-meta">Writing. This can take a while.</p>'; r = await A.modelCaption(mine).catch(() => null); if (mine !== spec || !out.isConnected) return; }
      if (r) draw(r.text, ""); else { const c = A.writeCaption(mine); draw(c.text, model ? "The model did not answer, so this comes from patterns. " + c.note : c.note); } };
    body.querySelector("form").addEventListener("submit", e => { e.preventDefault(); $("cx-topic").removeAttribute("aria-invalid"); run(false); });
    out.addEventListener("click", e => { if (e.target.closest("[data-again]")) run(true); else if (e.target.closest("[data-use]")) { const t = wrote; closePop(); replaceText(t, "Draft put in the text. Change it into your own words"); field().focus(); } });
    if (text.value.trim() && !spec.topic) $("cx-topic").value = sliceChars(text.value.trim().split("\n")[0].replace(/#\S+/g, "").trim(), 80);
  }
  function popMore(body) {
    const item = (cx, icon, label, cls) => `<button type="button" class="${cls || ""}" ${cx}>${icon}<span>${label}</span></button>`;
    body.innerHTML = `<div class="cx-menu-l one">${item('data-cx="link"', I.link, "Add a link", "narrow")}${item('data-cx="place"', I.place, "Add a place", "narrow")}${item('data-om="pick"', I.library, "Photo from library")}${selectedPlatforms().some(isLinkedIn) ? item('data-cx="doc"', I.doc, "Document for LinkedIn", "narrow") : ""}
      ${item('data-om="link" aria-expanded="false"', I.photo, "Photo from a link")}${item('data-cx="hook"', I.lines, "Better first line")}${item('data-cx="copy"', I.copy, "Copy for all platforms")}${item('data-cx="discard"', I.x, "Discard draft")}</div>`;
    [...body.querySelectorAll("button")].find(b => b.checkVisibility()).setAttribute("data-first", "");
  }
  function popCount(body) {
    const draw = () => { body.innerHTML = `<ul class="cx-counts">${textCheck().map(x => `<li class="${x.over ? "over" : ""}">${platIcon(x.p)}<span>${esc(x.name)}${x.own ? ", own text" : ""}</span><b>${x.n.toLocaleString("en")} / ${x.lim.toLocaleString("en")}</b></li>`).join("")}</ul>`; };
    body.__draw = draw; draw();
  }
  const POPS = { write: ["Help me write", popWrite], emoji: ["Emoji", popEmoji], tags: ["Hashtags", popTags], mention: ["Mention someone", popMention], saved: ["Saved text", popSaved], link: ["Add a link", popLink], place: ["Add a place", popPlace], more: ["More", popMore], count: ["Characters", popCount] };

  const tool = (kind, label, cls) => `<button type="button" class="cx-tool ${cls || ""}" data-cx="${kind}" aria-haspopup="dialog" aria-expanded="false" aria-label="${label}" title="${label}">${I[kind]}</button>`;
  tools.setAttribute("role", "group"); tools.setAttribute("aria-label", "Add to the post");
  tools.querySelector(".filepick-btn").innerHTML = I.photo + "<span>Photo or video</span>";
  tools.insertAdjacentHTML("beforeend", `<button type="button" class="cx-tool wide" data-cx="doc" aria-label="Document for LinkedIn" title="Document for LinkedIn" hidden>${I.doc}</button><i class="cx-gap" aria-hidden="true"></i>`
    + `<button type="button" class="cx-tool cx-help" data-cx="write" aria-haspopup="dialog" aria-expanded="false" aria-label="Help me write" title="Help me write">${I.write}<span>Help me write</span></button>` + tool("emoji", "Emoji") + tool("tags", "Hashtags") + tool("mention", "Mention someone") + tool("saved", "Saved text") + tool("link", "Add a link", "wide") + tool("place", "Add a place", "wide") + tool("more", "More"));
  tools.append($("cx-count")); $("cx-count").dataset.cx = "count";

  sheet.addEventListener("click", e => {
    const b = e.target.closest("[data-cx]"); if (!b) return; const k = b.dataset.cx;
    if (k === "close") closePop(true);
    else if (k === "own") { closePop(); show(b.dataset.p); own.focus(); }
    else if (k === "same") { const t = target(b.dataset.p); if (!t) return; const was = ownFor(t); setOwnFor(t, ""); own.value = text.value; changed(); toast(targetName(t) + " uses the text for all", () => { setOwnFor(t, was); show(targetKey(t)); changed(); }); }
    else if (k === "save-caption") { const t = field().value.trim(); if (!t) return toast("Write the text first"); closePop(); newLibItem("caption", { content: t }); }
    else if (k === "library-page") { closePop(); openSection("library"); }
    else if (k === "ai-settings") { closePop(); openSection("settings/ai"); }
    else if (k === "utm") { closePop(); show(""); addUtm(); }
    else if (k === "hook") { closePop(); show(""); hookHelp(); $("hook-panel").querySelector("button")?.focus(); }
    else if (k === "copy") { closePop(true); copyAllPlatforms(); }
    else if (k === "discard") { closePop(true); ACTIONS.discardDraft(); }
    else if (k === "doc") { closePop(); pickFile(selectedPlatforms().filter(isLinkedIn), "doc"); }
    else if (POPS[k]) { const at = pop && pop.contains(b) ? tools.querySelector('[data-cx="more"]') : b; if (pop && pop.contains(b)) closePop(); openPop(k, at); }
  });
  sheet.addEventListener("click", e => { if (pop && pop.contains(e.target) && e.target.closest('[data-om="pick"],[data-om="link"]')) setTimeout(() => closePop(), 0); });

  /* ---------- own text for an account: one tab for all, one for each account ---------- */
  const target = key => key && pickedAccounts().find(t => targetKey(t) === key);
  const changed = () => { updateCount(); renderPreview(); keep(); };
  const strictest = () => textCheck().reduce((a, b) => b.lim < a.lim ? b : a).p;
  let apart = false; // "Post separately": every account can get its own text
  const strip = $("cx-tabs"), forRow = strip.parentElement;
  // One line says who gets the text. The accounts follow under it only when each has its own.
  strip.insertAdjacentHTML("beforebegin", '<label class="cx-apart"><span>Post separately</span><input type="checkbox" role="switch" class="cdm-switch" id="cx-apart"></label><div class="cx-rail"><button type="button" class="cx-arr" data-dir="-1" aria-label="Accounts before" hidden>‹</button><button type="button" class="cx-arr" data-dir="1" aria-label="More accounts" hidden>›</button></div>');
  const rail = forRow.querySelector(".cx-rail"); rail.firstElementChild.after(strip);
  function arrows() { const room = strip.scrollWidth - strip.clientWidth, x = Math.abs(strip.scrollLeft); forRow.querySelectorAll(".cx-arr").forEach(b => { b.hidden = room < 4 || (b.dataset.dir < 0 ? x < 4 : x > room - 4); }); }
  forRow.addEventListener("click", e => { const b = e.target.closest(".cx-arr"); if (b) strip.scrollBy({ left: b.dataset.dir * strip.clientWidth * .8, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); });
  strip.addEventListener("scroll", arrows, { passive: true });
  new ResizeObserver(arrows).observe(strip);
  $("cx-apart").addEventListener("change", e => {
    const list = pickedAccounts();
    if (e.target.checked) { apart = true; show(targetKey(list[0])); return own.focus(); }
    const had = list.filter(ownFor).map(t => [t, ownFor(t)]), one = !text.value.trim() && had.length ? had[0][1] : ""; // nothing written for all: the first text is kept for all
    apart = false; had.forEach(([t]) => setOwnFor(t, "")); if (one) text.value = one; show(""); changed();
    if (had.length) toast("All accounts get the same text now", () => { if (one) text.value = ""; apart = true; had.forEach(([t, v]) => setOwnFor(t, v)); show(targetKey(had[0][0])); changed(); });
  });
  function show(key) { const t = target(key); tab = t ? key : ""; if (t) apart = true; own.value = t ? composerText(t) : ""; updateCount(); renderPreview(); }
  function paintTabs() {
    const list = pickedAccounts(), box = $("cx-tabs"), on = list.length > 1 || list.some(ownFor);
    if (!on) apart = false; else if (list.some(ownFor)) apart = true;
    if (!on || !apart || !target(tab)) tab = "";
    $("cx-apart").checked = apart; rail.hidden = !apart; forRow.firstElementChild.textContent = apart ? "Own text for each account" : list.length === 2 ? "Same text for both" : `Same text for all ${list.length}`;
    const had = box.contains(document.activeElement);
    forRow.hidden = !on;
    if (setHTML(box, apart ? [null, ...list].map(t => { const key = t ? targetKey(t) : "", name = !t ? "All accounts" : namedAccount(t.platform, t.account) ? t.account : t.platform; return `<button type="button" role="tab" data-tab="${esc(key)}" aria-selected="${key === tab}" aria-controls="${t ? "cx-own-text" : "p-text"}" tabindex="${key === tab ? 0 : -1}"${t ? ` title="${esc(t.platform + ", " + t.account)}"` : ""}>${t ? namedAccount(t.platform, t.account) ? faceChip(t.account, t.platform, "s") : platIcon(t.platform) : ""}<span class="cx-name">${esc(name)}</span>${t && name !== t.platform ? `<span class="sr-only">, ${esc(t.platform)}</span>` : ""}${t && ownFor(t) ? '<i class="cx-dot" aria-hidden="true"></i><span class="sr-only">, own text</span>' : ""}</button>`; }).join("") : "") && had) box.querySelector('[aria-selected="true"]')?.focus();
    text.hidden = !!tab; own.hidden = !tab;
    const cur = strip.querySelector('[aria-selected="true"]'); if (cur && cur.dataset.tab !== strip.dataset.at) { const a = cur.getBoundingClientRect(), s = strip.getBoundingClientRect(); if (a.left < s.left || a.right > s.right) strip.scrollLeft += a.left - s.left - 24; }
    strip.dataset.at = tab; arrows();
    if (tab) { const t = target(tab); own.setAttribute("aria-label", "Text for " + targetName(t) + " only"); if (document.activeElement !== own) own.value = composerText(t); }
  }
  $("cx-tabs").addEventListener("click", e => { const b = e.target.closest("[data-tab]"); if (b) { show(b.dataset.tab); $("cx-tabs").querySelector('[aria-selected="true"]').focus(); } });
  $("cx-tabs").addEventListener("keydown", e => {
    const all = [...$("cx-tabs").querySelectorAll("[data-tab]")], i = all.indexOf(document.activeElement), to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: all.length - 1 }[e.key]; if (i < 0 || to === undefined) return;
    e.preventDefault(); show(all[(to + all.length) % all.length].dataset.tab); $("cx-tabs").querySelector('[aria-selected="true"]').focus(); });
  own.addEventListener("input", () => { const t = target(tab); if (!t) return; setOwnFor(t, own.value === text.value ? "" : own.value); changed(); });
  [text, own].forEach(f => f.addEventListener("input", grow));
  function grow() { const f = field(); f.style.setProperty("height", "auto"); f.style.setProperty("height", Math.min(520, Math.max(120, f.scrollHeight + 2)) + "px"); }

  /* Notes beside the text: too long, too many hashtags, whose text this is. */
  function paintNotes() {
    const list = textCheck(), rows = [];
    list.filter(x => x.over).slice(0, 3).forEach(x => rows.push([`${x.name}: ${plural(x.over, "character", "characters")} too long.`, x.key !== tab && (x.own || pickedAccounts().length > 1) ? ["own", x.key, x.own ? "Open its text" : "Write own text"] : null, "bad"]));
    list.forEach(x => { const max = TAG_LIMITS[x.p], n = max ? tagsIn(composerText(x.t)).length : 0; if (n > max) rows.push([x.p === "Threads" ? `Threads turns only 1 hashtag into a link, this text has ${n}.` : x.p === "YouTube" ? `YouTube ignores all hashtags above ${max}, this text has ${n}.` : `${x.name} allows ${max} hashtags, this text has ${n}.`]); });
    if (tab) { const t = target(tab), who = targetName(t); rows.push(ownFor(t) ? [`Only ${who} gets this text.`, ["same", tab, "Use the text for all"]] : [`A change here is only for ${who}.`]); }
    setHTML($("cx-warn"), rows.map(([t, b, c]) => `<p class="cx-note ${c || ""}"><span>${esc(t)}</span>${b ? ` <button type="button" class="plain" data-cx="${b[0]}" data-p="${esc(b[1])}">${esc(b[2])}</button>` : ""}</p>`).join(""));
  }

  /* ---------- the choices of each platform ---------- */
  let opts = {}; // as typed; P.cleanOpts makes the saved form
  const LOOK = { "Instagram": "Reel, Story, collaborators, place", "Instagram Standalone": "Reel, Story, collaborators, place", "Facebook Page": "Reel or Story", "LinkedIn Profile": "Poll, document, who can see it", "LinkedIn Page": "Poll or document",
    "YouTube": "Title, Short, who can see it, tags", "TikTok": "Who can see it, comments, paid content", "TikTok Business": "Who can see it, comments, paid content", "X (Twitter)": "Who can reply, thread", "Threads": "Who can reply, topic, thread", "Pinterest": "Board, title, link",
    "Google Business Profile": "Event, offer, button", "Telegram Channel": "Send without sound", "Discord": "Send without a notification", "Reddit": "Community, title", "Mastodon": "Content warning", "Listmonk": "Subject", "Dev.to": "Title, tags", "Hashnode": "Title, tags", "Medium": "Title, tags", "Tumblr": "Title, tags" };
  const cleaned = p => (P.cleanOpts({ [p]: opts[p] || {} }) || {})[p] || {};
  const optBox = $("cx-opts"), panel = p => [...optBox.children].find(d => d.dataset.plat === p);
  const fid = (p, k) => "cx-o-" + slug(p) + "-" + k, fieldOf = (p, k) => (P.OPTIONS[p] || []).find(f => f.k === k);
  function setOpt(p, k, v) { const o = opts[p] = { ...(opts[p] || {}) }; if (v === undefined || v === "" || v === false) delete o[k]; else o[k] = v; if (!Object.keys(o).length) delete opts[p]; }
  const typeNow = p => P.typeFor(p, opts[p], $("p-type").value);
  /* Reel, Story and so on: the person's own choice, or what the post type says. */
  function asNow(p) { const f = fieldOf(p, "as"); if (!f) return ""; const v = (opts[p] || {}).as, t = $("p-type").value, has = x => f.of.some(c => c[0] === x); return v || (has(t) ? t : t === "reel" && has("short") ? "short" : f.of[0][0]); }
  const nowOf = (p, f) => f.k === "as" ? asNow(p) : (opts[p] || {})[f.k] || f.of[0][0];
  function fieldHTML(p, f) {
    const id = fid(p, f.k), v = (opts[p] || {})[f.k], hint = f.hint ? `<p class="v-meta cx-hint">${esc(f.hint)}</p>` : "", err = `<p class="field-error" id="${id}-e" hidden></p>`;
    const label = `<label class="flabel" for="${id}">${esc(f.l)}</label>`, wide = ["poll", "thread", "file"].includes(f.t) ? " wide" : "", lim = f.t === "text" && f.max <= 300;
    let c = "";
    if (f.t === "pick" && (f.k === "as" || f.k === "kind")) return `<fieldset class="field wide" data-k="${f.k}"><legend class="flabel">${esc(f.l)}</legend><div class="cx-seg">${f.of.map(([x, l]) => `<label><input type="radio" name="${id}" value="${x}"${nowOf(p, f) === x ? " checked" : ""}><span>${esc(l)}</span></label>`).join("")}</div></fieldset>`;
    if (f.t === "on") return `<div class="field" data-k="${f.k}"><label class="cx-check"><input type="checkbox" id="${id}"${v ? " checked" : ""}> ${esc(f.l)}</label></div>`;
    if (f.t === "pick") c = `<select id="${id}">${f.of.map(([x, l]) => `<option value="${x}"${(v || "") === x ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>`;
    else if (f.t === "text") c = f.max > 300 ? `<textarea id="${id}" rows="2" maxlength="${f.max}">${esc(v || "")}</textarea>` : `<input id="${id}" maxlength="${f.max}" autocomplete="off" value="${esc(v || "")}"${f.k === "sub" ? ' placeholder="r/"' : ""}>`;
    else if (f.t === "url") c = `<input id="${id}" type="url" inputmode="url" maxlength="500" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://" value="${esc(v || "")}">`;
    else if (f.t === "date") c = `<input id="${id}" type="date" aria-label="${esc(f.l)}" value="${esc(v || "")}">`;
    else if (f.t === "names") c = `<input id="${id}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${f.at ? "@name, @name" : "First, second"}" value="${esc(Array.isArray(v) ? v.map(x => (f.at ? "@" : "") + x).join(", ") : v || "")}">`;
    else return `<div class="field${wide}" data-k="${f.k}"><div data-inner></div>${err}</div>`;
    return `<div class="field" data-k="${f.k}">${lim ? `<div class="cx-lrow">${label}<span class="cx-lim" aria-hidden="true"></span></div>` : label}${c}${hint}${err}</div>`;
  }
  /* Fields that grow: a file, a poll, a thread */
  function drawInner(p, f, box) {
    const id = fid(p, f.k), v = (opts[p] || {})[f.k], inner = box.querySelector("[data-inner]");
    if (f.t === "file") inner.innerHTML = `<span class="flabel">${esc(f.l)}</span>` + (v ? `<div class="cx-file">${f.k === "thumb" ? I.photo : I.doc}<span><b>${esc(v.name)}</b><span class="v-meta">${v.size ? M.size(v.size) : ""}</span></span><button type="button" class="ghost v-quiet" id="${id}" data-file>Replace</button><button type="button" class="ghost v-quiet cx-sq" data-file-x aria-label="Remove ${esc(v.name)}">${I.x}</button></div>`
      : `<button type="button" class="ghost" id="${id}" data-file aria-label="Choose a file: ${esc(f.l)}" aria-describedby="${id}-h">Choose a file</button><p class="v-meta" id="${id}-h">${esc(f.hint)}</p>`);
    if (f.t === "poll") inner.innerHTML = `<label class="cx-check"><input type="checkbox" id="${id}" data-poll-on${v ? " checked" : ""}> Add a poll</label>` + (v ? `<div class="cx-poll"><label class="flabel" for="${id}-q">Question</label><input id="${id}-q" data-poll-q maxlength="140" autocomplete="off" value="${esc(v.q || "")}">
      ${v.a.map((a, i) => `<div class="cx-line"><input data-poll-a="${i}" maxlength="30" autocomplete="off" aria-label="Answer ${i + 1}" placeholder="Answer ${i + 1}" value="${esc(a || "")}">${i > 1 ? `<button type="button" class="ghost v-quiet cx-sq" data-poll-x="${i}" aria-label="Remove answer ${i + 1}">${I.x}</button>` : ""}</div>`).join("")}
      <div class="cx-pop-acts">${v.a.length < 4 ? '<button type="button" class="ghost" data-poll-add>Add an answer</button>' : ""}<label class="cx-days">Open for <select data-poll-days aria-label="Open for">${P.POLL_DAYS.map(([d, l]) => `<option value="${d}"${v.days === d ? " selected" : ""}>${l}</option>`).join("")}</select></label></div></div>` : "");
    if (f.t === "thread") { const list = Array.isArray(v) ? v : []; inner.innerHTML = `<span class="flabel">Thread</span>${list.map((t, i) => `<div class="cx-th"><textarea rows="2" data-th="${i}"${i ? "" : ` id="${id}"`} aria-label="Post ${i + 2} of the thread" placeholder="Post ${i + 2}">${esc(t)}</textarea><div><span class="cx-lim"></span><button type="button" class="ghost v-quiet cx-sq" data-th-x="${i}" aria-label="Remove post ${i + 2}">${I.x}</button></div></div>`).join("")}${list.length < 24 ? `<button type="button" class="ghost" data-th-add>${list.length ? "Add another post" : "Add a post after this one"}</button>` : ""}`; }
  }
  const FAIL = new Map(); // "platform|field" -> message, only after an attempt
  function paintPanel(p) {
    const d = panel(p); if (!d) return; const o = opts[p] || {}, c = cleaned(p), as = fieldOf(p, "as"), now = as ? { ...o, as: asNow(p) } : o;
    P.OPTIONS[p].forEach(f => {
      const box = d.querySelector(`[data-k="${f.k}"]`), e = $(fid(p, f.k) + "-e") || box.querySelector(".field-error"), msg = FAIL.get(p + "|" + f.k) || "", ctl = box.querySelector("input,select,textarea");
      box.hidden = !P.optShown(f, now);
      if (e) { setText(e, msg); e.hidden = !msg; if (ctl) { if (msg) ctl.setAttribute("aria-invalid", "true"); else ctl.removeAttribute("aria-invalid"); } }
      const lim = f.t === "text" && box.querySelector(".cx-lim"); if (lim) setText(lim, o[f.k] ? charCount(o[f.k]) + "/" + f.max : "");
      if (f.t === "thread") box.querySelectorAll(".cx-th").forEach((x, i) => { const n = charCount((o[f.k] || [])[i] || ""), l = x.querySelector(".cx-lim"); setText(l, n ? n + "/" + f.max : ""); l.classList.toggle("over", n > f.max); }); });
    const label = as ? as.of.find(x => x[0] === asNow(p))[1] : "", rest = P.optShort({ platform: p, opts: { [p]: { ...c, as: undefined } } });
    const val = d.querySelector(".cx-val"), chosen = [as && asNow(p) !== as.of[0][0] ? label : "", rest].filter(Boolean).join(", ");
    setText(val, chosen || LOOK[p] || "Title"); val.classList.toggle("set", !!chosen);
    const hand = pickedAccounts().some(t => t.platform === p && !autoPosts(t.platform, t.account));
    setText(d.querySelector(".cx-hand"), hand ? "You post to " + p + " yourself. These choices are listed with the post, so you can set them in the app." : "");
  }
  function makePanel(p) {
    const d = document.createElement("details"); d.className = "cx-row"; d.dataset.plat = p;
    d.innerHTML = `<summary>${platIcon(p)}<b>${esc(p)}</b><span class="cx-val"></span></summary><div class="cx-body cx-grid">${P.OPTIONS[p].map(f => fieldHTML(p, f)).join("")}<p class="v-meta cx-hand wide"></p></div>`;
    P.OPTIONS[p].filter(f => ["file", "poll", "thread"].includes(f.t)).forEach(f => drawInner(p, f, d.querySelector(`[data-k="${f.k}"]`)));
    return d;
  }
  function paintOpts() {
    const list = selectedPlatforms().filter(p => P.OPTIONS[p]);
    [...optBox.children].forEach(d => { if (!list.includes(d.dataset.plat)) d.remove(); });
    list.forEach((p, i) => { const d = panel(p) || makePanel(p); if (optBox.children[i] !== d) optBox.insertBefore(d, optBox.children[i] || null); paintPanel(p); });
    tools.querySelector('.cx-tool[data-cx="doc"]').hidden = !list.some(isLinkedIn);
    /* When every platform has its own "Post this as", one more type beside it could only contradict it. */
    const all = selectedPlatforms(), own = all.length > 0 && all.every(p => fieldOf(p, "as")); $("p-type").closest(".field").hidden = own;
    setText($("cx-more").querySelector("summary b"), own ? "Repeat and team" : "Type, team and repeat");
  }
  /* Draw some panels again, for example after a value came from somewhere else. */
  function redraw(list) { list.forEach(p => { const d = panel(p); if (!d) return; const next = makePanel(p); next.open = d.open; d.replaceWith(next); }); paintOpts(); renderPreview(); keep(); }
  const at = e => { const box = e.target.closest("[data-k]"), d = e.target.closest("[data-plat]"); return box && d ? { p: d.dataset.plat, box, f: fieldOf(d.dataset.plat, box.dataset.k) } : null; };
  const optChanged = (p, k) => { FAIL.delete(p + "|" + k); paintPanel(p); renderPreview(); keep(); };
  optBox.addEventListener("input", e => {
    const w = at(e); if (!w) return; const { p, f } = w, el = e.target, o = opts[p] || {};
    if (f.t === "file") return;
    if (f.t === "poll") { if (!o.poll) return; const v = { ...o.poll, a: [...o.poll.a] };
      if (el.dataset.pollQ !== undefined) v.q = el.value; else if (el.dataset.pollA) v.a[+el.dataset.pollA] = el.value; else if (el.dataset.pollDays !== undefined) v.days = +el.value; else return; setOpt(p, "poll", v); }
    else if (f.t === "thread") { if (!el.dataset.th) return; const v = [...(o.thread || [])]; v[+el.dataset.th] = el.value; setOpt(p, "thread", v); }
    else setOpt(p, f.k, f.t === "on" ? el.checked : el.value);
    optChanged(p, f.k);
  });
  optBox.addEventListener("change", e => {
    const w = at(e); if (!w) return; const { p, f, box } = w, el = e.target;
    if (el.dataset.pollOn !== undefined) { const was = (opts[p] || {}).poll; setOpt(p, "poll", el.checked ? { q: "", a: ["", ""], days: 7 } : undefined);
      if (!el.checked && was && (was.q || was.a.some(Boolean))) toast("Poll removed", () => { setOpt(p, "poll", was); redraw([p]); });
      drawInner(p, f, box); optChanged(p, "poll"); (box.querySelector("[data-poll-q]") || box.querySelector("[data-poll-on]")).focus(); }
    if (f.t === "url" && el.value.trim() && !cleaned(p)[f.k]) { FAIL.set(p + "|" + f.k, "This link does not look right. It should start with https://"); paintPanel(p); }
    if (f.t === "names" && el.value.split(",").filter(x => x.trim()).length > f.many) { FAIL.set(p + "|" + f.k, "Only the first " + f.many + " are kept."); paintPanel(p); }
  });
  optBox.addEventListener("click", e => {
    const b = e.target.closest("button"), w = b && at(e); if (!w) return;
    const { p, f, box } = w, o = opts[p] || {}, d = b.dataset, again = sel => { drawInner(p, f, box); optChanged(p, f.k); (box.querySelector(sel) || box.querySelector("button,input,textarea"))?.focus(); };
    if (d.pollAdd !== undefined) { const n = o.poll.a.length; setOpt(p, "poll", { ...o.poll, a: [...o.poll.a, ""] }); again(`[data-poll-a="${n}"]`); }
    else if (d.pollX) { setOpt(p, "poll", { ...o.poll, a: o.poll.a.filter((x, i) => i !== +d.pollX) }); again("[data-poll-add]"); }
    else if (d.thAdd !== undefined) { const n = (o.thread || []).length; setOpt(p, "thread", [...(o.thread || []), ""]); again(`[data-th="${n}"]`); }
    else if (d.thX) { const was = o.thread, i = +d.thX; setOpt(p, "thread", was.length > 1 ? was.filter((x, n) => n !== i) : undefined); again("[data-th-add]"); if (was[i].trim()) toast("Post removed from the thread", () => { setOpt(p, "thread", was); redraw([p]); }); }
    else if (d.file !== undefined) pickFile([p], f.k);
    else if (d.fileX !== undefined) { const was = o[f.k]; setOpt(p, f.k, undefined); M.release([was.id]); again("[data-file]"); toast("File removed", () => { setOpt(p, f.k, was); redraw([p]); }); }
  });
  /* One hidden file field for documents and thumbnails */
  const picker = document.createElement("input"); picker.type = "file"; picker.id = "cx-file"; picker.hidden = true; picker.setAttribute("aria-label", "Choose a file"); page.append(picker); let pickFor = null;
  function pickFile(list, k) { if (!list.length) return; pickFor = { list, k }; picker.accept = fieldOf(list[0], k).accept; picker.value = ""; picker.click(); }
  picker.addEventListener("change", async () => {
    const file = picker.files[0], w = pickFor; pickFor = null; if (!file || !w) return; const { list, k } = w;
    try { const saved = await (k === "doc" ? M.saveDoc(file) : M.savePicture(file)); list.forEach(p => { const old = (opts[p] || {})[k]; setOpt(p, k, saved); if (old) M.release([old.id]); FAIL.delete(p + "|" + k); }); redraw(list); toast("Added " + saved.name); }
    catch (err) { list.forEach(p => { FAIL.set(p + "|" + k, err.message); paintPanel(p); }); toast(err.message); }
    if (panel(list[0])) panel(list[0]).open = true;
  });
  /* Asked when a post is about to be planned: writes the message at every field and returns the first one. */
  function missing(plats) {
    let first = null; FAIL.clear();
    for (const p of plats.filter(p => P.OPTIONS[p])) {
      const c = cleaned(p), raw = opts[p] || {}, bad = new Map(P.optMissing(p, c));
      P.OPTIONS[p].forEach(f => {
        if (f.t === "url" && P.optShown(f, c) && String(raw[f.k] || "").trim() && !c[f.k]) bad.set(f.k, "This link does not look right. It should start with https://");
        if (f.t === "thread" && (c.thread || []).some(t => charCount(t) > f.max)) bad.set(f.k, "A post in the thread is over " + f.max + " characters.");
        if (f.t === "poll" && c.poll && (M.count() || c.doc)) bad.set(f.k, "LinkedIn does not take a poll together with photos, videos or a document. Remove one of them."); });
      bad.forEach((m, k) => FAIL.set(p + "|" + k, m)); paintPanel(p);
      if (bad.size && !first) { const [k, m] = [...bad][0], box = panel(p) && panel(p).querySelector(`[data-k="${k}"]`); first = { text: m.startsWith(p.split(" ")[0]) ? m : p + ": " + m, el: box && box.querySelector("input,textarea,button,select") }; }
    }
    return first;
  }

  /* ---------- the preview ---------- */
  const unfolded = new Set(), FOLD = { "Instagram": 125, "Instagram Standalone": 125, "LinkedIn Profile": 210, "LinkedIn Page": 210, "Facebook Page": 400, "Facebook Group": 400, "TikTok": 90, "TikTok Business": 90 };
  function shape(p) {
    const t = typeNow(p);
    if (/^TikTok|^Snapchat/.test(p) || (/^Instagram|^Facebook Page/.test(p) && ["reel", "story"].includes(t)) || (p === "YouTube" && t === "reel")) return "tall";
    return /^Instagram/.test(p) ? "insta" : p === "YouTube" ? "video" : /^X \(|^Threads|^Bluesky|^Mastodon|^Farcaster|^Nostr|^Moltbook/.test(p) ? "micro" : p === "Pinterest" ? "pin" : /^Telegram|^WhatsApp|^Discord|^Slack/.test(p) ? "chat"
      : /^WordPress|^Dev\.to|^Hashnode|^Medium|^Listmonk|^Lemmy|^Reddit|^Dribbble|^Tumblr/.test(p) ? "article" : "feed";
  }
  const media = (p, mode, ratio, cls) => M.count() ? `<div data-om-preview="${esc(p)}" data-om-mode="${mode}" data-om-ratio="${ratio}"></div>` : picLink($("p-media").value) ? `<img class="px-pic" src="${esc(picLink($("p-media").value))}" alt="">` : `<button type="button" class="px-empty ${cls}" data-px="pick">${I.photo}<span>${p === "YouTube" ? "Add a video" : "Add a photo or video"}</span></button>`;
  function body(who, foldable) {
    const p = who.platform, key = targetKey(who), t = composerText(who), lim = LIMITS[p] || 2200, fold = foldable && FOLD[p], n = charCount(t);
    if (!hasVisible(t)) return '<span class="px-ghost">Your text shows here</span>';
    if (n > lim) { const ok = sliceChars(t, lim); return pvTags(ok) + `<span class="pv-cut" title="Over the limit">${esc(sliceChars(t.slice(ok.length), 280))}</span>`; }
    if (fold && n > fold && !unfolded.has(key)) return pvTags(sliceChars(t, fold).replace(/\s+$/, "")) + `<button type="button" class="px-more" data-px="more" data-p="${esc(key)}">... more</button>`;
    return pvTags(t);
  }
  const acts = (...i) => `<div class="px-acts" aria-hidden="true">${i.map(x => /^</.test(x) ? x : `<span>${x}</span>`).join("")}</div>`;
  function card(t) {
    const p = t.platform, o = cleaned(p), kind = shape(p), known = namedAccount(p, t.account), who = known ? t.account.replace(/^@/, "") : "Your account", ava = known ? avaChip(who) : `<span class="px-ava">${platIcon(p) || esc(p.slice(0, 1))}</span>`, when = whenLine() || "Now", story = typeNow(p) === "story";
    const head = sub => `<div class="px-head">${ava}<span><b>${esc(who)}</b><span>${esc(sub || when)}</span></span></div>`, comment = $("p-comment").value.trim(), txt = fold => `<div class="px-text" dir="auto">${body(t, fold)}</div>`;
    const title = ph => `<p class="px-title" dir="auto">${o.title ? esc(o.title) : `<span class="px-ghost">${ph}</span>`}</p>`, file = m => M.count() ? media(p, m, "", "") : "";
    const poll = o.poll ? `<div class="px-poll"><b>${esc(o.poll.q || "Your question")}</b>${o.poll.a.map((a, i) => `<span>${esc(a || "Answer " + (i + 1))}</span>`).join("")}</div>` : "";
    const doc = o.doc ? `<div class="px-doc">${I.doc}<b>${esc(o.docTitle || o.doc.name)}</b></div>` : "";
    const thread = (o.thread || []).filter(x => x.trim()).map(x => `<div class="px-reply">${ava}<div><b>${esc(who)}</b><div class="px-text" dir="auto">${pvTags(x)}</div></div></div>`).join("");
    let html = "";
    if (kind === "tall") html = `<div class="px-tall">${media(p, "one", ".5625", "r916")}<div class="px-over"><b>${esc(who)}</b>${story ? "" : p === "YouTube" ? title("The title goes here") : txt(true)}</div></div>${story ? '<p class="v-meta px-pad">A Story shows no caption. Put the words in the picture.</p>' : ""}`;
    else if (kind === "insta") html = head([o.place, o.with ? "with " + o.with.map(x => "@" + x).join(", ") : ""].filter(Boolean).join(", ")) + media(p, "strip", "", "r45") + acts(I.heart, I.talk, I.send) + `<div class="px-text px-pad" dir="auto"><b>${esc(who)}</b> ${body(t, true)}</div>`;
    else if (kind === "video") html = media(p, "one", "1.7778", "r169") + `<div class="px-pad px-top">${title("The title goes here")}</div>` + head(o.who === "private" ? "Private" : o.who === "unlisted" ? "Unlisted" : "") + `<div class="px-pad">${txt(false)}</div>`;
    else if (kind === "micro") html = `<div class="px-micro">${ava}<div><p class="px-line"><b>${esc(who)}</b> <span>${esc(when)}</span></p>${o.warning ? `<p class="v-meta">${esc(o.warning)}</p>` : ""}${txt(false)}${file(p === "Threads" ? "strip" : "grid")}${acts(I.talk, I.again, I.heart, I.send)}${thread}</div></div>`;
    else if (kind === "pin") html = `<div class="px-pin">${media(p, "strip", "", "r23")}</div><div class="px-pad">${title("The title goes here")}${txt(false)}${o.link ? `<p class="v-meta">${esc(o.link.replace(/^https?:\/\/(www\.)?/, ""))}</p>` : ""}</div>`;
    else if (kind === "chat") html = `<div class="px-chat"><div class="px-bubble">${file("grid")}<b>${esc(who)}</b>${txt(false)}<span class="v-meta">${esc(when)}</span></div></div>`;
    else if (kind === "article") html = head() + `<div class="px-pad">${title(p === "Listmonk" ? "The subject goes here" : "The title goes here")}</div>${file("strip")}<div class="px-pad">${txt(false)}</div>`;
    else html = head(o.kind === "event" ? "Event" : o.kind === "offer" ? "Offer" : "") + `<div class="px-pad">${o.title ? title("") : ""}${txt(true)}</div>` + (poll || doc || media(p, "grid", "", "r11")) + (o.button && o.kind !== "offer" ? `<div class="px-pad"><span class="px-btn">${esc(fieldOf(p, "button").of.find(x => x[0] === o.button)[1])}</span></div>` : "") + (isLinkedIn(p) ? acts("Like", "Comment", "Repost", "Send") : /^Facebook/.test(p) ? acts("Like", "Comment", "Share") : "");
    if (comment && kind !== "chat" && !story) html += `<p class="px-com px-pad" dir="auto"><b>${esc(who)}</b> ${pvTags(sliceChars(comment, firstCommentLimit(p)))}</p>`;
    const as = fieldOf(p, "as"), what = as && asNow(p) !== as.of[0][0] ? ", " + as.of.find(x => x[0] === asNow(p))[1] : "";
    return `<figure class="px-card ${kind}"><figcaption>${platIcon(p)}<span>${esc((ownFor(t) ? targetName(t) : p) + what)}</span></figcaption><div class="px-post">${html}</div></figure>`;
  }
  function preview() {
    /* A phone shows one platform at a time; a stack of cards would be metres long. */
    const plats = selectedPlatforms(), all = pickedAccounts(), single = phone() && plats.length > 1, one = previewPlatform || (single ? plats[0] : null), box = $("pv-body");
    /* One card for each platform, and one for each account with a text of its own. The account being written for comes alone. */
    const seen = new Set(), only = target(tab), show1 = all.filter(t => !one || t.platform === one).filter(t => ownFor(t) || !seen.has(t.platform) && seen.add(t.platform));
    const list = only && (!one || only.platform === one) ? [only] : show1.length ? show1 : [one ? { platform: one, account: usualAccount(one) } : mainTarget()];
    const had = document.activeElement && box.contains(document.activeElement) ? document.activeElement.dataset.px : "";
    setHTML($("px-tabs"), plats.length > 1 || one ? [...(single ? [] : [["", "All"]]), ...plats.map(p => [p, p])].map(([v, l]) => `<button type="button" data-pv="${esc(v)}" aria-pressed="${(one || "") === v}"${v ? ` aria-label="${esc(l)}" title="${esc(l)}"` : ""}>${v ? platIcon(v) || esc(l.slice(0, 1)) : "All"}</button>`).join("") : "");
    paintWhen(); box.innerHTML = list.map(card).join(""); if (had) box.querySelector(`[data-px="${had}"]`)?.focus({ preventScroll: true });
    setText($("pv-when"), whenLine() || "");
    paintRows(); bar();
  }
  $("px-tabs").addEventListener("click", e => { const b = e.target.closest("[data-pv]"); if (!b) return; previewPlatform = b.dataset.pv || null; renderPreview(); $("px-tabs").querySelector('[aria-pressed="true"]')?.focus(); });
  $("pv-body").addEventListener("click", e => { const b = e.target.closest("[data-px]"); if (!b) return; if (b.dataset.px === "pick") M.pick(); else { unfolded.add(b.dataset.p); renderPreview(); } });

  /* ---------- the quiet rows under the text ---------- */
  const allAuto = () => { const all = pickedAccounts(); return all.length > 0 && all.every(t => autoPosts(t.platform, t.account)); };
  function paintRows() {
    const c = $("p-comment").value.trim(), plats = selectedPlatforms(), sel = id => $(id).selectedOptions[0]?.textContent || "";
    setText($("cx-comment-val"), c ? c.replace(/\s+/g, " ") : "A link or hashtags under the post"); $("cx-comment-val").classList.toggle("set", !!c);
    setText($("cx-comment-on"), plats.length ? "For " + names(plats) + "." + (allAuto() ? "" : " Where you post yourself, you also add this yourself.") : "");
    const more = [$("p-type").value !== "post" && !$("p-type").closest(".field").hidden ? sel("p-type") : "", $("p-recycle").value !== "0" ? sel("p-recycle") + (validDate($("p-recycle-until").value) ? " until " + repeatDay($("p-recycle-until").value) : "") : "", $("p-workspace").value ? sel("p-workspace").replace(/ \([^)]*\)$/, "") : "", $("p-assignee").value ? sel("p-assignee") : ""].filter(Boolean).join(", ");
    setText($("cx-more-val"), more || ($("p-type").closest(".field").hidden ? "Once only, personal" : "Post, once only, personal")); $("cx-more-val").classList.toggle("set", !!more);
    const ws = +$("p-workspace").value, who = $("p-assignee").value;
    setText($("p-assignee-hint"), ws ? (who && !serverAssignee(who, ws) ? "This person has no login in this team, so only you see it." : "Everyone in this team sees who has the post.") : window.OmniSync?.on?.() ? "" : "For your own posts this stays in this browser.");
  }

  /* ---------- when: the next free time, a date, or now ---------- */
  let whenPick = "", kept = ["", ""], slot = null; // whenPick = what was pressed; empty = the date says it
  const reviewer = () => { const id = $("p-workspace").value, w = id && workspaces.find(x => String(x.id) === id); return !!w && w.role === "editor"; };
  /* A new post, or a saved draft that is opened again: the main button plans it, the other one keeps it as a draft. */
  const fresh = () => !editId || (posts.find(p => p.id === editId) || {}).status === "draft";
  const intent = () => { const v = $("p-status").value, to = v === "draft" && fresh() ? "ready" : editId && whenPick === "now" ? "ready" : v; return to === "ready" && reviewer() ? "review" : to; };
  const when = () => intent() === "posted" ? "date" : whenPick === "now" ? "now" : $("p-date").value || whenPick === "date" ? "date" : whenPick === "slot" || !editId || intent() === "ready" ? "slot" : "";
  const whenLine = () => when() === "date" ? $("p-date").value && composerWhen() : when() === "slot" && slot ? whenText({ ...slot, timezone: $("p-tz").value }) : "";
  function paintWhen() {
    const w = when(); slot = w === "slot" ? nextFreeSlot() : null;
    page.querySelectorAll("[data-when]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.when === w)));
    const out = intent() === "posted"; page.querySelector(".cx-when-h .cx-seg").hidden = page.querySelector(".cx-when-b").hidden = out; setText($("cx-when-t"), out ? "Posted on" : "When");
    $("cx-when-f").hidden = w !== "date"; $("slot-hint").hidden = w !== "slot"; window.__renderSlotHint?.(); // the account may have times of its own
    setText($("cx-when-say"), w === "slot" ? (slot ? whenLine() : noSlotText() + ".") : w === "now" ? (allAuto() ? "Goes out as soon as it is saved." : "Saved first, then the text and files are ready for you to post.") : "");
    $("cx-when-say").hidden = !["slot", "now"].includes(w);
  }
  page.querySelectorAll("[data-when]").forEach(b => b.addEventListener("click", () => {
    const to = b.dataset.when, d = $("p-date"), t = $("p-time"); if (to === when()) return; fieldError("");
    if (to === "date") { [d.value, t.value] = kept; whenPick = "date"; } else { if (d.value) kept = [d.value, t.value]; d.value = t.value = ""; whenPick = to; }
    renderPreview(); keep(); if (to === "date") d.focus();
  }));

  /* ---------- the bar: what really happens when it is pressed ---------- */
  /* Before a save: which status the post gets and its time. Returns how to undo that, or null to stop. */
  let nowHad = null;
  function plan(as) {
    const st = $("p-status"), d = $("p-date"), t = $("p-time"), was = [st.value, d.value, t.value], w = when(), want = as || intent(); closePop(); nowHad = null;
    st.value = want;
    if (want === "ready" && w === "date" && !d.value) { st.value = was[0]; fieldError("Choose a date, or take the next free time.", d); return null; }
    if (w === "slot" && !d.value && (want === "ready" || whenPick === "slot") && !setNextSlot(true)) { st.value = was[0]; return null; }
    if (w === "now" && want === "ready") { const now = wallAt(Date.now(), $("p-tz").value); d.value = now.date; t.value = now.time; composerNow = true; nowHad = new Set(posts.map(p => p.id)); if (editId) nowHad.delete(editId); }
    return () => { [st.value, d.value, t.value] = was; };
  }
  /* After a save that was meant for now: the first post that the person has to post by hand opens with its text and files. */
  function after(ok) {
    const had = nowHad; nowHad = null; composerNow = false; if (ok) { whenPick = ""; kept = ["", ""]; } renderPreview();
    if (ok && had) { const hand = posts.filter(p => !had.has(p.id) && !goesOutByItself(p)); if (hand.length) { toastBox?.classList.remove("show", "action"); postNow(hand[0].id, hand.slice(1).map(p => p.id)); } } /* the window itself says what is next */
  }
  function bar() {
    const all = pickedAccounts(), n = all.length, st = intent(), w = when(), auto = all.filter(t => autoPosts(t.platform, t.account)).length, at = whenLine();
    setText($("add-post-btn"), st === "ready" && w === "now" ? (auto ? "Post now" : "Post by hand") : !fresh() ? (n > 1 ? "Update and add " + (n - 1) + " more" : "Update post") : st === "review" ? "Save for review" : st === "posted" ? "Save as posted" : n && auto === n ? "Schedule" : "Add to queue");
    const how = auto === n ? "Goes out on its own" : auto ? auto + " of " + n + " go out on their own, you post the rest" : "You post it yourself" + (n === 1 && isConnectedAccount(all[0].platform, all[0].account) && autoState(all[0].platform, all[0].account).step ? ". To change that: " + autoState(all[0].platform, all[0].account).step : "");
    setText($("cx-says"), !n ? "No account chosen" : st === "review" ? "Waits in Queue for approval" : st === "posted" ? "Kept in Queue as already posted" : st === "draft" ? "Draft" + (at ? ", " + at : "") : w === "now" ? how : at ? (w === "slot" ? "Queue time: " : "") + at + ". " + how : "Choose a date");
    $("cx-draft").hidden = !fresh(); page.querySelector(".cx-split details").hidden = reviewer() && fresh(); /* nothing else to choose */
  }
  function paintMenu() {
    const st = fresh() ? intent() : $("p-status").value;
    $("cx-menu").innerHTML = (!fresh() ? [["draft", "Save as draft"], ["review", "Save for review"], ["ready", "Save as ready"], ["posted", "Save as posted"]] : [["ready", "Add to queue"], ["review", "Save for review"], ["posted", "It is already posted"]]).filter(x => x[0] !== st && !(reviewer() && ["ready", "posted"].includes(x[0]))).map(([as, l]) => `<button type="button" class="ghost" data-as="${as}">${l}</button>`).join("");
  }
  const split = page.querySelector(".cx-split details");
  split.querySelector("summary").addEventListener("click", paintMenu); split.addEventListener("toggle", () => { if (split.open && !$("cx-menu").children.length) paintMenu(); });
  $("cx-menu").addEventListener("click", e => { const b = e.target.closest("[data-as]"); if (b) { split.open = false; addPost(b.dataset.as); } });
  /* Escape and phones: the rule for every menu in app.js. With a mouse a press beside it, or leaving it with Tab, closes it. */
  document.addEventListener("pointerdown", e => { if (split.open && !phone() && !split.contains(e.target)) split.open = false; });
  split.addEventListener("focusout", e => { if (split.open && !phone() && e.relatedTarget && !split.contains(e.relatedTarget)) split.open = false; });
  $("cx-draft").addEventListener("click", () => addPost("draft"));
  ["p-status", "p-workspace", "p-tz", "p-recycle", "p-recycle-until", "p-assignee", "p-account"].forEach(id => $(id).addEventListener("change", () => renderPreview()));
  $("p-type").addEventListener("change", () => redraw(selectedPlatforms().filter(p => fieldOf(p, "as"))));
  $("p-comment").addEventListener("input", () => renderPreview());

  /* Add many posts */
  const bulk = $("cx-bulk"); $("cx-bulk-t").insertAdjacentHTML("afterend", `<button type="button" class="ghost v-quiet cx-close" data-cx-close aria-label="Close">${I.x}</button>`);
  $("cx-bulk-open").addEventListener("click", () => { const day = addDaysISO(todayInTz($("p-tz").value || "Asia/Karachi"), 1); $("bulk-text").placeholder = day + " | Instagram | Before and after\n" + addDaysISO(day, 1) + " | LinkedIn | What we learned\nNo date makes it a draft"; bulk.showModal(); $("bulk-text").focus(); });
  bulk.addEventListener("click", e => { if (e.target === bulk || e.target.closest("[data-cx-close]")) bulk.close();
    else if (e.target.closest('[data-act="bulkAdd"]')) setTimeout(() => { if (!$("bulk-text").value.trim() && !$("bulk-skipped").textContent.trim()) bulk.close(); }, 0); });

  const files = () => Object.values(opts).flatMap(o => [o.doc, o.thumb].filter(Boolean).map(f => f.id));
  function toError(msg) { const e = $("cx-to-error"); setText(e, msg); e.hidden = !msg; if (msg) $("platform-dd-btn").setAttribute("aria-invalid", "true"); else $("platform-dd-btn").removeAttribute("aria-invalid"); }
  P.add({
    key: "opts",
    read: () => P.cleanOpts(opts),
    write(v) { const old = files(), next = P.cleanOpts(v); opts = next ? JSON.parse(JSON.stringify(next)) : {}; const now = files(); M.release(old.filter(id => !now.includes(id)));
      FAIL.clear(); unfolded.clear(); optBox.replaceChildren(); $("hook-panel").replaceChildren(); tab = ""; apart = false; whenPick = ""; kept = ["", ""]; toError(""); paintOpts(); },
    badge: post => { const t = P.optShort(post); return t ? `<p class="cx-badge">${esc(t)}</p>` : ""; }
  });
  M.addKeeper(files);

  window.OmniDesk = {
    list(open) { toTop(listBox, open); placePop(); }, // the list of accounts opened or closed
    story: () => selectedPlatforms().length > 0 && selectedPlatforms().every(p => typeNow(p) === "story"),
    tab: () => tab, bar, plan, after, preview, missing, typeNow, asNow, toError,
    freeType() { selectedPlatforms().forEach(p => { if (fieldOf(p, "as")) setOpt(p, "as", undefined); }); }, // "Set type to ..." counts for every platform
    showText(key) { show(key || ""); },
    /* the text, the accounts or a limit changed */
    text() { if (selectedPlatforms().length) toError(""); paintTabs(); paintNotes(); paintOpts(); if (popKind === "count") pop.querySelector(".cx-pop-body").__draw(); grow(); },
    /* a saved post was opened for editing */
    opened() { closePop(); tab = ""; apart = false; updateCount(); renderPreview(); }
  };
  /* Nothing chosen and nothing written yet: start with an account the person really has, the one used last first. Without any, ask. */
  let chose = false; ["change", "click"].forEach(t => listBox.addEventListener(t, e => { if (e.target.closest("[data-cross],[data-group],#cx-clear,#cx-all")) chose = true; }, true));
  function settle() {
    if (chose || editId || draftHasContent(collectComposerDraft()) || pickedAccounts().some(t => namedAccount(t.platform, t.account))) return;
    const mine = window.__ownAccounts?.() || [], last = store.get("sm-recent-platforms", []), rank = t => { const i = (Array.isArray(last) ? last : []).indexOf(t.platform); return i < 0 ? 99 : i; };
    if (mine.length) { const t = mine.slice().sort((a, b) => rank(a) - rank(b))[0]; chooseAccounts([{ platform: t.platform, account: usualAccount(t.platform) || t.account }]); }
    else if (rank({ platform: last[0] }) === 0 && LIMITS[last[0]]) { if (postToNone || $("p-platform").value !== last[0]) chooseAccounts([{ platform: last[0], account: usualAccount(last[0]) }]); }
    else if (!postToNone) setPostTo([], true);
  }
  /* app.js restored the draft before this file was ready */
  if (!editId) { const d = store.get("sm-composer-draft-v2", null); if (d) opts = P.cleanOpts(d.opts) || {}; }
  settle(); if (window.__renderCross) window.__renderCross(); updateCount(); renderPreview(); paintDraftState();
  if (posts.some(p => p.opts)) renderPosts();
  new MutationObserver(() => { if (page.classList.contains("active")) { settle(); grow(); renderPreview(); } else { closePop(); split.open = false; } }).observe(page, { attributes: true, attributeFilter: ["class"] });
})();
