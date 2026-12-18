// Composer Media, IndexedDB/OPFS Persistence, Multi-Slide Carousel,
// Reusable Media Library, Instagram 3x3 Visual Feed Grid Preview, and Quick Add Account.
(() => {
  "use strict";

  const LIB_KEY = "sm-media-library";
  const DB_NAME = "omnisocial-media-v1";
  const DB_VERSION = 1;
  const STORE_BLOBS = "blobs";
  const STORE_DRAFTS = "drafts";
  const OPFS_DIR = "omnisocial-media";
  const DRAFT_SLIDES_KEY = "composer-slides";

  const MAX_SLIDES = 10;
  const MAX_BYTES = 100 * 1024 * 1024; // 100 MB per file (1080p Reels/Shorts & HD Carousels)
  const INLINE_FALLBACK_MAX = 250 * 1024; // 250 KB tiny asset inline fallback
  const THUMB_MAX_CHARS = 120 * 1024; // <= 120 KB JPEG canvas thumbnail data URL
  const SMALL_VIDEO_DATA_MAX = 1500000; // <= 1.5 MB fallback data URL when blob: CSP is absent
  const MAX_LIBRARY_ITEMS = 40;
  const MAX_OBJECT_URLS = 48;

  const $ = id => document.getElementById(id);

  let slides = []; // [{ id, assetId, name, src, thumbSrc, blobUrl, kind, mime, size, width, height, duration, storage }]
  let activeIdx = 0;
  let draftRestoreGeneration = 0;
  let savingDeviceAttachment = false;

  let dbPromise = null;
  let opfsSupported = null;
  let persistChecked = false;
  let storagePersisted = null;

  let gridAccount = "";
  let gridWorkspace = "";
  let gridShowAll = false;
  let selectedGridKey = "";
  let gridRefreshTimer = null;

  const objectUrls = new Map(); // assetId -> blob: URL (LRU-bounded)

  const escH = s => String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

  const uid = () => "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  function notify(msg) {
    if (typeof toast === "function") toast(msg);
  }

  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
    if (n < 1024 * 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + " MB";
    return (n / (1024 * 1024 * 1024)).toFixed(2) + " GB";
  }

  function formatDuration(sec) {
    const n = Number(sec);
    if (!Number.isFinite(n) || n <= 0) return "";
    const total = Math.round(n);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return m + ":" + String(s).padStart(2, "0");
  }

  function thumbFingerprint(str) {
    const s = String(str || "");
    if (!s) return "";
    const sample = s.length > 1024 ? s.slice(0, 512) + s.slice(-512) : s;
    let h = 5381;
    for (let i = 0; i < sample.length; i++) {
      h = ((h << 5) + h + sample.charCodeAt(i)) >>> 0;
    }
    return s.length + ":" + h.toString(36);
  }

  function kindOf(src, mime) {
    const m = String(mime || "").toLowerCase();
    if (m.startsWith("video/")) return "video";
    if (m.startsWith("image/")) return "image";
    const s = String(src || "");
    if (/^data:video\//i.test(s) || /\.(mp4|webm|mov|m4v|ogv)(\?|#|$)/i.test(s)) return "video";
    if (/^data:image\//i.test(s) || /\.(png|jpe?g|gif|webp|avif|bmp)(\?|#|$)/i.test(s)) return "image";
    return "link";
  }

  function isSafeHttpsImage(url) {
    const u = String(url || "").trim();
    return /^https:\/\//i.test(u) && /\.(png|jpe?g|gif|webp|avif)(\?|#|$)/i.test(u);
  }

  function isEditingQueuedPost() {
    const cancel = $("cancel-edit");
    return Boolean(cancel && !cancel.hidden);
  }

  function cspAllowsBlob(directive) {
    try {
      const meta = document.querySelector('meta[http-equiv="Content-Security-Policy"]');
      if (!meta) return true;
      const content = meta.getAttribute("content") || "";
      const re = new RegExp("(?:^|;)\\s*" + directive + "\\s+([^;]+)", "i");
      const match = re.exec(content);
      if (match) return /\bblob:/i.test(match[1]);
      const fallback = /(?:^|;)\s*default-src\s+([^;]+)/i.exec(content);
      return fallback ? /\bblob:/i.test(fallback[1]) : true;
    } catch {
      return false;
    }
  }

  function mimeAllowed(file) {
    const type = String(file?.type || "").toLowerCase();
    if (typeof LOCAL_MEDIA_EXTENSIONS === "object" && LOCAL_MEDIA_EXTENSIONS) {
      return Object.hasOwn(LOCAL_MEDIA_EXTENSIONS, type);
    }
    return /^(image\/(png|jpeg|webp|gif|avif|bmp)|video\/(mp4|webm|ogg|quicktime|x-m4v))$/i.test(type);
  }

  function shortExtFromMime(mime, fallbackKind) {
    const m = String(mime || "").toLowerCase();
    if (typeof LOCAL_MEDIA_EXTENSIONS === "object" && LOCAL_MEDIA_EXTENSIONS && Object.hasOwn(LOCAL_MEDIA_EXTENSIONS, m)) {
      return LOCAL_MEDIA_EXTENSIONS[m].toUpperCase();
    }
    const sub = m.split("/")[1] || "";
    if (sub) return sub.replace(/^x-/, "").replace("quicktime", "mov").replace("jpeg", "jpg").toUpperCase();
    return fallbackKind === "video" ? "VIDEO" : "IMG";
  }

  // ---- Managed Object URL Lifecycle ----
  function registerObjectUrl(assetId, blob) {
    if (!assetId || !blob || typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return "";
    if (objectUrls.has(assetId)) {
      const existing = objectUrls.get(assetId);
      objectUrls.delete(assetId);
      objectUrls.set(assetId, existing);
      return existing;
    }
    let url = "";
    try {
      url = URL.createObjectURL(blob);
    } catch {
      return "";
    }
    objectUrls.set(assetId, url);
    if (objectUrls.size > MAX_OBJECT_URLS) {
      const oldestKey = objectUrls.keys().next().value;
      if (oldestKey && oldestKey !== assetId && !slides.some(s => s.assetId === oldestKey)) {
        revokeObjectUrl(oldestKey);
      }
    }
    return url;
  }

  function revokeObjectUrl(assetId) {
    if (!assetId || !objectUrls.has(assetId)) return;
    const url = objectUrls.get(assetId);
    objectUrls.delete(assetId);
    try { URL.revokeObjectURL(url); } catch {}
  }

  function revokeAllObjectUrls() {
    for (const url of objectUrls.values()) {
      try { URL.revokeObjectURL(url); } catch {}
    }
    objectUrls.clear();
  }

  window.addEventListener("pagehide", revokeAllObjectUrls);

  // ---- IndexedDB (omnisocial-media-v1) + OPFS Engine ----
  async function requestDurableStorage() {
    if (persistChecked) return storagePersisted;
    persistChecked = true;
    try {
      if (typeof navigator !== "undefined" && navigator.storage) {
        if (typeof navigator.storage.persisted === "function") {
          const already = await navigator.storage.persisted();
          if (already) {
            storagePersisted = true;
            return true;
          }
        }
        if (typeof navigator.storage.persist === "function") {
          storagePersisted = Boolean(await navigator.storage.persist());
          return storagePersisted;
        }
      }
    } catch {
      storagePersisted = false;
    }
    return storagePersisted;
  }

  async function getOpfsDir() {
    if (opfsSupported === false) return null;
    if (typeof navigator === "undefined" || !navigator.storage || typeof navigator.storage.getDirectory !== "function") {
      opfsSupported = false;
      return null;
    }
    try {
      const root = await navigator.storage.getDirectory();
      if (!root || typeof root.getDirectoryHandle !== "function") {
        opfsSupported = false;
        return null;
      }
      const dir = await root.getDirectoryHandle(OPFS_DIR, { create: true });
      opfsSupported = true;
      return dir;
    } catch {
      opfsSupported = false;
      return null;
    }
  }

  async function writeOpfsBlob(opfsName, blob) {
    const dir = await getOpfsDir();
    if (!dir || !opfsName || !blob) return false;
    try {
      const fh = await dir.getFileHandle(opfsName, { create: true });
      if (typeof fh.createWritable !== "function") return false;
      const writable = await fh.createWritable();
      await writable.write(blob);
      await writable.close();
      return true;
    } catch {
      return false;
    }
  }

  async function readOpfsBlob(opfsName) {
    const dir = await getOpfsDir();
    if (!dir || !opfsName) return null;
    try {
      const fh = await dir.getFileHandle(opfsName);
      return await fh.getFile();
    } catch {
      return null;
    }
  }

  async function deleteOpfsBlob(opfsName) {
    const dir = await getOpfsDir();
    if (!dir || !opfsName) return;
    try {
      await dir.removeEntry(opfsName);
    } catch {}
  }

  function openMediaDb() {
    if (dbPromise) return dbPromise;
    if (typeof indexedDB === "undefined") return Promise.resolve(null);
    dbPromise = new Promise(resolve => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_BLOBS)) {
            db.createObjectStore(STORE_BLOBS, { keyPath: "id" });
          }
          if (!db.objectStoreNames.contains(STORE_DRAFTS)) {
            db.createObjectStore(STORE_DRAFTS, { keyPath: "key" });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => { dbPromise = null; resolve(null); };
        req.onblocked = () => resolve(null);
      } catch {
        dbPromise = null;
        resolve(null);
      }
    });
    return dbPromise;
  }

  async function idbPut(storeName, value, stillCurrent) {
    const db = await openMediaDb();
    if (!db || (stillCurrent && !stillCurrent())) return false;
    return new Promise(resolve => {
      try {
        const tx = db.transaction(storeName, "readwrite");
        const request = tx.objectStore(storeName).put(value);
        if (stillCurrent) request.onsuccess = () => {
          if (!stillCurrent()) {
            try { tx.abort(); } catch { /* The transaction already ended. */ }
          }
        };
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
        tx.onabort = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  async function idbGet(storeName, key, onFailure = null) {
    const db = await openMediaDb();
    if (!db || !key) return onFailure;
    return new Promise(resolve => {
      try {
        const tx = db.transaction(storeName, "readonly");
        const req = tx.objectStore(storeName).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = tx.onabort = () => resolve(onFailure);
      } catch {
        resolve(onFailure);
      }
    });
  }

  async function idbDelete(storeName, key) {
    const db = await openMediaDb();
    if (!db || !key) return false;
    return new Promise(resolve => {
      try {
        const tx = db.transaction(storeName, "readwrite");
        tx.objectStore(storeName).delete(key);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      } catch {
        resolve(false);
      }
    });
  }

  async function idbGetAll(storeName) {
    const db = await openMediaDb();
    if (!db) return [];
    return new Promise(resolve => {
      try {
        const tx = db.transaction(storeName, "readonly");
        const req = tx.objectStore(storeName).getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  }

  async function storeBinaryAsset(file, extraMeta) {
    void requestDurableStorage();
    const assetId = extraMeta?.assetId || ("asset_" + uid());
    const opfsName = assetId + ".bin";
    let storage = "memory";
    let wroteOpfs = false;

    wroteOpfs = await writeOpfsBlob(opfsName, file);
    const baseRecord = {
      id: assetId,
      name: extraMeta?.name || file.name || "Uploaded media",
      kind: extraMeta?.kind || kindOf("", file.type),
      mime: String(file.type || ""),
      size: Number(file.size) || 0,
      width: Number(extraMeta?.width) || 0,
      height: Number(extraMeta?.height) || 0,
      duration: Number(extraMeta?.duration) || 0,
      thumbSrc: String(extraMeta?.thumbSrc || ""),
      thumbKey: thumbFingerprint(extraMeta?.thumbSrc || ""),
      opfsName: wroteOpfs ? opfsName : "",
      storage: wroteOpfs ? "opfs" : "idb",
      blob: wroteOpfs ? null : file,
      createdAt: new Date().toISOString()
    };

    const savedIdb = await idbPut(STORE_BLOBS, baseRecord);
    if (wroteOpfs && savedIdb) {
      storage = "opfs";
    } else if (savedIdb) {
      storage = "idb";
    } else {
      // Never leave an orphaned OPFS binary on disk when IndexedDB metadata failed.
      if (wroteOpfs) await deleteOpfsBlob(opfsName).catch(() => {});
      storage = "memory";
    }

    const blobUrl = registerObjectUrl(assetId, file);
    return { assetId, storage, blobUrl, metadataSaved: savedIdb };
  }

  async function resolveAssetBlob(assetId, knownRecord) {
    if (!assetId) return null;
    const rec = knownRecord || await idbGet(STORE_BLOBS, assetId);
    if (!rec) return null;
    if (rec.storage === "opfs" && rec.opfsName) {
      const opfsFile = await readOpfsBlob(rec.opfsName);
      // The generated .bin name yields a generic type. Recover the accepted upload MIME without changing any bytes.
      if (opfsFile) return mimeAllowed({type:rec.mime}) && rec.mime !== opfsFile.type
        ? opfsFile.slice(0, opfsFile.size, rec.mime) : opfsFile;
    }
    if (rec.blob instanceof Blob) return rec.blob;
    return null;
  }

  async function readStoredVideo(item) {
    if (!item?.assetId || item.kind !== "video" || !String(item.mime || "").startsWith("video/") || !mimeAllowed({type:item.mime})) return null;
    try {
      const rec = await idbGet(STORE_BLOBS, item.assetId);
      if (!rec || rec.kind !== "video" || rec.mime !== item.mime || rec.size !== item.size) return null;
      const blob = await resolveAssetBlob(item.assetId, rec);
      return blob && blob.type === item.mime && blob.size === item.size ? blob : null;
    } catch { return null; }
  }

  async function readStoredImage(item) {
    if (!item?.assetId || item.kind !== "image" || !String(item.mime || "").startsWith("image/") || !mimeAllowed({type:item.mime})) return null;
    try {
      const rec = await idbGet(STORE_BLOBS, item.assetId);
      if (!rec || rec.kind !== "image" || rec.storage !== item.storage || rec.mime !== item.mime || rec.size !== item.size) return null;
      const blob = await resolveAssetBlob(item.assetId, rec);
      return blob && blob.type === item.mime && blob.size === item.size ? blob : null;
    } catch { return null; }
  }

  async function resolveObjectUrl(assetId) {
    if (!assetId) return "";
    if (objectUrls.has(assetId)) return objectUrls.get(assetId);
    const blob = await resolveAssetBlob(assetId);
    if (!blob) return "";
    return registerObjectUrl(assetId, blob);
  }

  async function deleteAssetBinary(assetId, canReclaim) {
    if (!assetId) return;
    if (!canReclaim) revokeObjectUrl(assetId);
    const rec = await idbGet(STORE_BLOBS, assetId);
    if (canReclaim) {
      if (!rec || !await canReclaim()) return;
      revokeObjectUrl(assetId);
    }
    if (rec?.opfsName) await deleteOpfsBlob(rec.opfsName);
    await idbDelete(STORE_BLOBS, assetId);
  }

  function getSavedPostsList() {
    if (typeof posts !== "undefined" && Array.isArray(posts)) return posts;
    try {
      const raw = JSON.parse(localStorage.getItem("sm-posts") || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }

  function isAssetReferencedElsewhere(assetId, ignoreLibId) {
    if (!assetId) return false;
    if (slides.some(s => s.assetId === assetId)) return true;
    const lib = loadLibrary();
    if (lib.some(x => x.id !== ignoreLibId && x.assetId === assetId)) return true;
    const allPosts = getSavedPostsList();
    return allPosts.some(p =>
      Array.isArray(p?.media_items) && p.media_items.some(m => m && m.assetId === assetId)
    );
  }

  // Cleanup after removing a Library entry is separate from removing the record.
  // A cached Queue can lag behind another tab's saved post.
  async function canReclaimRemovedOriginal(assetId, currentScope) {
    if (!currentScope() || isAssetReferencedElsewhere(assetId)) return false;
    const unreadable = Symbol();
    const draft = await idbGet(STORE_DRAFTS, DRAFT_SLIDES_KEY, unreadable);
    const hasOriginal = items => Array.isArray(items) && items.some(item => item?.assetId === assetId);
    if (!currentScope() || draft === unreadable || (draft !== null &&
        (!Array.isArray(draft.items) || hasOriginal(draft.items)))) return false;
    if (typeof preEditDraft !== "undefined" && hasOriginal(preEditDraft?.draftSlides?.items)) return false;
    if (isAssetReferencedElsewhere(assetId)) return false;
    try {
      const library = readLibrarySnapshot();
      if (!library || library.rows.some(item => item?.assetId === assetId)) return false;
      const queue = JSON.parse(localStorage.getItem("sm-posts") ?? "[]");
      return Array.isArray(queue) && queue.every(post => post && typeof post === "object" &&
        !Array.isArray(post) && (post.media_items === undefined ||
          (Array.isArray(post.media_items) && !hasOriginal(post.media_items))));
    } catch {
      return false;
    }
  }

  // ---- Quota Measurement & Honest Indicator ----
  async function getQuotaInfo() {
    const records = await idbGetAll(STORE_BLOBS);
    let usedBytes = 0;
    let opfsCount = 0;
    let idbCount = 0;
    for (const r of records) {
      if (!r) continue;
      usedBytes += Number(r.size) || (r.blob && r.blob.size) || 0;
      if (r.storage === "opfs") opfsCount++;
      else idbCount++;
    }
    const lib = loadLibrary();
    let legacyBytes = 0;
    for (const item of lib) {
      if (!item.assetId && typeof item.src === "string" && /^data:/i.test(item.src)) {
        legacyBytes += Math.round(item.src.length * 0.75);
      }
    }
    usedBytes += legacyBytes;

    let browserUsageBytes = 0;
    let quotaBytes = 0;
    try {
      if (typeof navigator !== "undefined" && navigator.storage && typeof navigator.storage.estimate === "function") {
        const est = await navigator.storage.estimate();
        browserUsageBytes = Number(est?.usage) || 0;
        quotaBytes = Number(est?.quota) || 0;
      }
    } catch {}

    if (opfsSupported === null) {
      opfsSupported = Boolean(
        typeof navigator !== "undefined" &&
        navigator.storage &&
        typeof navigator.storage.getDirectory === "function"
      );
    }

    const engine = opfsSupported ? "IndexedDB/OPFS" : (typeof indexedDB !== "undefined" ? "IndexedDB" : "Browser storage");
    return {
      usedBytes,
      assetCount: records.length,
      opfsCount,
      idbCount,
      browserUsageBytes,
      quotaBytes,
      engine,
      persisted: storagePersisted
    };
  }

  async function updateQuotaBars() {
    const bars = document.querySelectorAll("[data-media-quota]");
    if (!bars.length) return;
    const info = await getQuotaInfo();
    const usedLabel = formatBytes(info.usedBytes);
    const fileLabel = info.assetCount
      ? " · " + info.assetCount + " " + (info.assetCount === 1 ? "file" : "files")
      : "";
    const quotaSuffix = info.quotaBytes > 0
      ? " · " + formatBytes(info.quotaBytes) + " available"
      : "";
    const pct = info.quotaBytes > 0
      ? Math.min(100, Math.max(info.usedBytes > 0 ? 1 : 0, Math.round((info.usedBytes / info.quotaBytes) * 100)))
      : 0;

    bars.forEach(bar => {
      const labelEl = bar.querySelector("[data-quota-label]");
      if (labelEl) {
        labelEl.innerHTML =
          "Saved in this browser · <b>" + escH(usedLabel) + "</b> used" +
          escH(fileLabel + quotaSuffix);
      }
      const prog = bar.querySelector("progress");
      if (prog) {
        prog.max = 100;
        prog.value = pct;
        prog.hidden = info.quotaBytes <= 0;
      }
    });
  }

  // ---- Canvas JPEG Thumbnail Generation (<= 120 KB, CSP-safe) ----
  function readAsDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result || ""));
      r.onerror = () => reject(new Error("Read failed"));
      r.onabort = () => reject(new Error("Read aborted"));
      r.readAsDataURL(blob);
    });
  }

  function canvasToJpegWithinLimit(canvas, maxChars) {
    const limit = maxChars || THUMB_MAX_CHARS;
    const qualities = [0.8, 0.68, 0.56, 0.44, 0.34];
    for (const q of qualities) {
      try {
        const out = canvas.toDataURL("image/jpeg", q);
        if (out && out.length <= limit) return out;
      } catch {
        break;
      }
    }
    try {
      const small = document.createElement("canvas");
      const scale = Math.min(1, 420 / Math.max(canvas.width || 1, canvas.height || 1));
      small.width = Math.max(1, Math.round((canvas.width || 1) * scale));
      small.height = Math.max(1, Math.round((canvas.height || 1) * scale));
      const ctx = small.getContext("2d");
      if (ctx) {
        ctx.drawImage(canvas, 0, 0, small.width, small.height);
        const out = small.toDataURL("image/jpeg", 0.55);
        small.width = 0;
        small.height = 0;
        return out;
      }
    } catch {}
    return "";
  }

  function makePlaceholderPoster(name, mime, size, kind, durationSec) {
    const canvas = document.createElement("canvas");
    canvas.width = 480;
    canvas.height = 360;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";
    ctx.fillStyle = "#19191b";
    ctx.fillRect(0, 0, 480, 360);
    ctx.strokeStyle = "#2e2e32";
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, 456, 336);

    // Subtle accent bar at top
    ctx.fillStyle = "#8b5cf6";
    ctx.fillRect(24, 24, 56, 4);

    if (kind === "video") {
      // Flat play triangle inside neutral circle
      ctx.fillStyle = "#232325";
      ctx.beginPath();
      ctx.arc(240, 152, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#3f3f46";
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = "#ededed";
      ctx.beginPath();
      ctx.moveTo(229, 136);
      ctx.lineTo(257, 152);
      ctx.lineTo(229, 168);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.strokeStyle = "#a1a1a6";
      ctx.lineWidth = 2;
      ctx.strokeRect(204, 124, 72, 54);
      ctx.beginPath();
      ctx.arc(224, 142, 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(208, 174);
      ctx.lineTo(232, 150);
      ctx.lineTo(250, 166);
      ctx.lineTo(260, 156);
      ctx.lineTo(272, 174);
      ctx.stroke();
    }

    const dur = formatDuration(durationSec);
    const meta = [shortExtFromMime(mime, kind), formatBytes(size), dur].filter(Boolean).join(" · ");
    ctx.fillStyle = "#a1a1a6";
    ctx.font = "500 15px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(meta, 240, 224);

    const rawName = String(name || (kind === "video" ? "Local video" : "Local image"));
    const shortName = rawName.length > 36 ? rawName.slice(0, 33) + "..." : rawName;
    ctx.fillStyle = "#ededed";
    ctx.font = "500 16px system-ui, -apple-system, sans-serif";
    ctx.fillText(shortName, 240, 256);

    ctx.fillStyle = "#85858b";
    ctx.font = "400 13px system-ui, -apple-system, sans-serif";
    ctx.fillText("Saved in this browser", 240, 290);

    const out = canvas.toDataURL("image/jpeg", 0.76);
    canvas.width = 0;
    canvas.height = 0;
    return out;
  }

  function decodeImageViaElement(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      let done = false;
      const finish = (ok, val) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        img.onload = img.onerror = null;
        if (ok) resolve(val);
        else reject(val || new Error("Image decode failed"));
      };
      const timer = setTimeout(() => finish(false, new Error("Image timeout")), 8000);
      img.onload = () => {
        if (img.naturalWidth > 0) finish(true, img);
        else finish(false, new Error("Zero dimensions"));
      };
      img.onerror = () => finish(false, new Error("Image error"));
      img.src = src;
    });
  }

  async function generateImageThumb(file, blobUrl, maxEdge) {
    const targetEdge = maxEdge || 720;
    const isAnimatedOrAlphaTiny =
      file.size <= 90 * 1024 && /^(image\/gif|image\/png|image\/webp)$/i.test(file.type || "");

    // Prefer createImageBitmap: decodes blobs of any size directly without touching img-src blob: CSP
    if (typeof createImageBitmap === "function") {
      let bitmap = null;
      try {
        bitmap = await createImageBitmap(file);
        const w = bitmap.width || 0;
        const h = bitmap.height || 0;
        if (w <= 0 || h <= 0) throw new Error("Invalid image");
        if (isAnimatedOrAlphaTiny) {
          const direct = await readAsDataUrl(file);
          if (direct.length <= THUMB_MAX_CHARS) {
            return { thumbSrc: direct, width: w, height: h };
          }
        }
        const scale = Math.min(1, targetEdge / Math.max(w, h));
        const cw = Math.max(1, Math.round(w * scale));
        const ch = Math.max(1, Math.round(h * scale));
        const canvas = document.createElement("canvas");
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Canvas unavailable");
        ctx.fillStyle = "#141415";
        ctx.fillRect(0, 0, cw, ch);
        ctx.drawImage(bitmap, 0, 0, cw, ch);
        const thumbSrc = canvasToJpegWithinLimit(canvas, THUMB_MAX_CHARS);
        canvas.width = 0;
        canvas.height = 0;
        if (!thumbSrc) throw new Error("Thumb export failed");
        return { thumbSrc, width: w, height: h };
      } catch {
        // Fall through to safe fallback below
      } finally {
        if (bitmap && typeof bitmap.close === "function") {
          try { bitmap.close(); } catch {}
        }
      }
    }

    // Fallback for small images (< 250 KB) via data URL (allowed under every CSP)
    if (file.size <= INLINE_FALLBACK_MAX) {
      try {
        const dataUrl = await readAsDataUrl(file);
        const img = await decodeImageViaElement(dataUrl);
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (dataUrl.length <= THUMB_MAX_CHARS) {
          return { thumbSrc: dataUrl, width: w, height: h };
        }
        const scale = Math.min(1, targetEdge / Math.max(w, h));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#141415";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const thumbSrc = canvasToJpegWithinLimit(canvas, THUMB_MAX_CHARS);
          canvas.width = 0;
          canvas.height = 0;
          if (thumbSrc) return { thumbSrc, width: w, height: h };
        }
        return { thumbSrc: dataUrl, width: w, height: h };
      } catch {
        return null;
      }
    }

    // Fallback when blob: img-src is explicitly allowed by CSP
    if (blobUrl && cspAllowsBlob("img-src")) {
      try {
        const img = await decodeImageViaElement(blobUrl);
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        const scale = Math.min(1, targetEdge / Math.max(w, h));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(w * scale));
        canvas.height = Math.max(1, Math.round(h * scale));
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#141415";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const thumbSrc = canvasToJpegWithinLimit(canvas, THUMB_MAX_CHARS);
          canvas.width = 0;
          canvas.height = 0;
          if (thumbSrc) return { thumbSrc, width: w, height: h };
        }
      } catch {
        return null;
      }
    }

    return null;
  }

  function extractVideoFrame(src) {
    return new Promise(resolve => {
      const video = document.createElement("video");
      video.muted = true;
      video.playsInline = true;
      video.preload = "metadata";
      let done = false;

      const finish = result => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        video.onloadedmetadata = video.onloadeddata = video.onseeked = video.onerror = null;
        video.removeAttribute("src");
        try { video.load(); } catch {}
        resolve(result);
      };

      const capture = () => {
        const w = video.videoWidth || 0;
        const h = video.videoHeight || 0;
        const duration = Number.isFinite(video.duration) ? video.duration : 0;
        if (w <= 0 || h <= 0) return finish(null);
        try {
          const scale = Math.min(1, 640 / Math.max(w, h));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(w * scale));
          canvas.height = Math.max(1, Math.round(h * scale));
          const ctx = canvas.getContext("2d");
          if (!ctx) return finish({ thumbSrc: "", width: w, height: h, duration });
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const thumbSrc = canvasToJpegWithinLimit(canvas, THUMB_MAX_CHARS);
          canvas.width = 0;
          canvas.height = 0;
          finish({ thumbSrc, width: w, height: h, duration });
        } catch {
          finish({ thumbSrc: "", width: w, height: h, duration });
        }
      };

      const timer = setTimeout(() => finish(null), 6000);
      video.onerror = () => finish(null);
      video.onloadedmetadata = () => {
        if (video.videoWidth <= 0) return finish(null);
        const seekTo = Number.isFinite(video.duration) && video.duration > 0.4
          ? Math.min(0.5, video.duration * 0.2)
          : 0;
        if (seekTo > 0) {
          video.onseeked = capture;
          try { video.currentTime = seekTo; } catch { capture(); }
        } else if (video.readyState >= 2) {
          capture();
        } else {
          video.onloadeddata = capture;
        }
      };
      video.src = src;
    });
  }

  async function generateVideoThumb(file, blobUrl) {
    let inlineVideoDataUrl = "";
    let probeSrc = "";
    if (blobUrl && cspAllowsBlob("media-src")) {
      probeSrc = blobUrl;
    } else if (file.size <= SMALL_VIDEO_DATA_MAX) {
      try {
        inlineVideoDataUrl = await readAsDataUrl(file);
        probeSrc = inlineVideoDataUrl;
      } catch {
        inlineVideoDataUrl = "";
      }
    }

    if (probeSrc) {
      const frame = await extractVideoFrame(probeSrc);
      if (frame && frame.width > 0) {
        const poster = frame.thumbSrc || makePlaceholderPoster(file.name, file.type, file.size, "video", frame.duration);
        return {
          thumbSrc: poster,
          inlineVideoDataUrl,
          width: frame.width,
          height: frame.height,
          duration: frame.duration
        };
      }
      // If small inline video failed browser decode, reject damaged file
      if (inlineVideoDataUrl && !cspAllowsBlob("media-src")) {
        return null;
      }
    }

    // Large video (> 1.5 MB) while media-src does not yet allow blob: or unsupported codec frame capture
    const poster = makePlaceholderPoster(file.name, file.type, file.size, "video", 0);
    return {
      thumbSrc: poster,
      inlineVideoDataUrl: "",
      width: 0,
      height: 0,
      duration: 0
    };
  }

  async function ingestMediaFile(file, opts) {
    const report = opts?.report || notify;
    if (!file) return null;
    if (!mimeAllowed(file)) {
      report("Choose a supported image or video. SVG files aren't supported.");
      return null;
    }
    if (!file.size || file.size <= 0) {
      report("That file is empty. Pick another image or video.");
      return null;
    }
    if (file.size > MAX_BYTES) {
      report("Files over 100 MB can't be saved in this browser. Compress the file or paste an HTTPS link instead.");
      return null;
    }

    const kind = kindOf("", file.type);
    const assetId = "asset_" + uid();
    const previewBlobUrl = registerObjectUrl(assetId, file);
    const maxEdge = opts?.isMultiSlide ? 560 : 720;

    let thumbSrc = "";
    let width = 0;
    let height = 0;
    let duration = 0;
    let primarySrc = "";

    if (kind === "image") {
      const res = await generateImageThumb(file, previewBlobUrl, maxEdge);
      if (!res || !res.thumbSrc) {
        revokeObjectUrl(assetId);
        report("Could not preview this file" + (file.name ? " (" + file.name + ")" : "") + ". Try another image.");
        return null;
      }
      thumbSrc = res.thumbSrc;
      width = res.width;
      height = res.height;
      primarySrc = thumbSrc;
    } else if (kind === "video") {
      const res = await generateVideoThumb(file, previewBlobUrl);
      if (!res || !res.thumbSrc) {
        revokeObjectUrl(assetId);
        report("Could not preview this file" + (file.name ? " (" + file.name + ")" : "") + ". Try another video.");
        return null;
      }
      thumbSrc = res.thumbSrc;
      width = res.width;
      height = res.height;
      duration = res.duration;
      // Preserve native data:video/... for small <= 1.5 MB videos so app.js Reel Ready check works under any CSP
      primarySrc = res.inlineVideoDataUrl || thumbSrc;
    } else {
      revokeObjectUrl(assetId);
      report("Choose a supported image or video");
      return null;
    }

    const stored = await storeBinaryAsset(file, {
      assetId,
      name: file.name || "Uploaded media",
      kind,
      width,
      height,
      duration,
      thumbSrc
    });

    if (opts?.requireSaved && !stored.metadataSaved) {
      revokeObjectUrl(stored.assetId);
      if (stored.storage === "opfs") void deleteOpfsBlob(stored.assetId + ".bin");
      report("Could not save the attachment in this browser. Try choosing it again.");
      return null;
    }

    if (stored.storage === "memory") {
      report("Browser storage isn't available right now. Your file stays attached until you close this tab.");
    }

    void updateQuotaBars();

    return {
      id: uid(),
      assetId: stored.assetId,
      name: file.name || "Uploaded media",
      src: primarySrc,
      thumbSrc,
      blobUrl: stored.blobUrl,
      kind,
      mime: String(file.type || ""),
      size: Number(file.size) || 0,
      width,
      height,
      duration,
      storage: stored.storage
    };
  }

  // ---- Media Library Metadata (lightweight in localStorage, full binaries in OPFS/IDB) ----
  function loadLibrary() {
    try {
      const raw = JSON.parse(localStorage.getItem(LIB_KEY) || "[]");
      return Array.isArray(raw) ? raw.filter(x => x && typeof x.src === "string") : [];
    } catch {
      return [];
    }
  }

  function compactLibraryItem(item) {
    const src = String(item.thumbSrc || item.src || "");
    const out = {
      id: item.id || uid(),
      name: String(item.name || "Saved media").slice(0, 120),
      src,
      kind: item.kind || kindOf(src, item.mime),
      savedAt: item.savedAt || new Date().toISOString()
    };
    if (item.assetId) out.assetId = String(item.assetId);
    if (item.mime) out.mime = String(item.mime);
    if (item.size) out.size = Number(item.size) || 0;
    if (item.width) out.width = Number(item.width) || 0;
    if (item.height) out.height = Number(item.height) || 0;
    if (item.duration) out.duration = Number(item.duration) || 0;
    if (item.storage) out.storage = String(item.storage);
    return out;
  }

  const libraryFull = "The Library is full. Remove an item before adding more. Nothing was added.";
  function saveLibrary(items, expectedRaw) {
    const valid = (Array.isArray(items) ? items : [])
      .filter(x => x && typeof (x.thumbSrc || x.src) === "string" && (x.thumbSrc || x.src));
    // Upload and Save to Library must never evict an existing reference or its original.
    // Check again here in case another addition completed while this batch was being read.
    if (valid.length > MAX_LIBRARY_ITEMS) {
      notify(libraryFull);
      return false;
    }
    const compacted = valid.map(compactLibraryItem);
    try {
      const raw = JSON.stringify(compacted);
      if (expectedRaw !== undefined && localStorage.getItem(LIB_KEY) !== expectedRaw) {
        notify("The Library changed. Review the current item before removing it.");
        return false;
      }
      localStorage.setItem(LIB_KEY, raw);
      if (typeof window.recordBackupBaselineKey === "function") window.recordBackupBaselineKey(LIB_KEY, raw);
      else window.recordBackupBaseline?.(LIB_KEY, raw);
      return true;
    } catch {
      notify("Browser storage is full. Delete a few older files from your library first.");
      return false;
    }
  }

  // ---- Draft Slide Persistence Across Reloads (IndexedDB drafts store) ----
  function serializeSlideLight(s) {
    const thumb = s.thumbSrc || s.src || "";
    const out = {
      id: s.id || uid(),
      name: s.name || "Slide",
      src: thumb,
      kind: s.kind || kindOf(thumb, s.mime)
    };
    if (s.assetId) out.assetId = s.assetId;
    if (s.mime) out.mime = s.mime;
    if (s.size) out.size = Number(s.size) || 0;
    if (s.width) out.width = Number(s.width) || 0;
    if (s.height) out.height = Number(s.height) || 0;
    if (s.duration) out.duration = Number(s.duration) || 0;
    if (s.storage) out.storage = s.storage;
    return out;
  }

  async function persistDraftSlides() {
    if (isEditingQueuedPost() || $("p-workspace")?.value) return;
    if (!slides.length) {
      await idbDelete(STORE_DRAFTS, DRAFT_SLIDES_KEY);
      return;
    }
    return persistDraftSlideSet(slides, activeIdx);
  }

  function persistDraftSlideSet(items, index, stillCurrent) {
    return idbPut(STORE_DRAFTS, {
      key: DRAFT_SLIDES_KEY,
      activeIdx: index,
      items: items.map(serializeSlideLight),
      updatedAt: Date.now()
    }, stillCurrent);
  }

  async function hydrateReferencedOriginals(list) {
    const scope = personalSyncScope(), epoch = authEpoch, editing = editId, workspace = $("p-workspace")?.value;
    const current = () => slides === list && scope === personalSyncScope() && epoch === authEpoch &&
      editing === editId && workspace === $("p-workspace")?.value;
    let changed = false;
    for (const item of list.slice()) {
      if (!current()) return;
      if (!item.originalCheckPending || !item.assetId) continue;
      const reference = item.assetId, src = item.src;
      // A preview or a matching thumbnail is not proof this is the original.
      const blob = item.kind === "video" ? await readStoredVideo(item) : await readStoredImage(item);
      if (!current()) return;
      if (!list.includes(item) || item.assetId !== reference || item.src !== src) continue;
      item.originalCheckPending = false;
      item.originalUnavailable = !blob;
      if (blob) item.blobUrl = registerObjectUrl(reference, blob);
      changed = true;
    }
    if (changed && current()) {
      renderCarouselStrip();
      syncAttachedMediaNote();
      void enhancePreviewMedia();
      scheduleGridRefresh();
    }
  }

  async function restoreDraftSlides() {
    if (isEditingQueuedPost() || slides.length || $("p-workspace")?.value) return;
    const generation = draftRestoreGeneration;
    const mediaInput = $("p-media");
    if (mediaInput && mediaInput.value.trim()) return;
    const saved = await idbGet(STORE_DRAFTS, DRAFT_SLIDES_KEY);
    if (!saved || !Array.isArray(saved.items) || !saved.items.length) return;
    // A typed URL has an extra preview in IndexedDB. The saved Personal
    // draft owns this field: replacing it with text must not reattach an
    // older link on reload. Never discard a file or a carousel here.
    const first = saved.items[0];
    if (saved.items.length === 1 && first?.name === "Media" && !first.assetId &&
        !first.storage && !first.mime && !/^(data|blob):/i.test(first.src)) {
      try {
        const draft = JSON.parse(readPersonalDraftRaw());
        if (draft?.media === "" && !draft.mediaDropped && !draft.workspace) return;
      } catch { /* Preserve the existing recovery path without a readable draft. */ }
    }
    const stillCurrent = () => generation === draftRestoreGeneration && !isEditingQueuedPost()
      && !slides.length && !$("p-workspace")?.value && !(mediaInput && mediaInput.value.trim());
    if (!stillCurrent()) return;

    const restored = [];
    for (const raw of saved.items.slice(0, MAX_SLIDES)) {
      if (!raw || !raw.src) continue;
      const blob = raw.assetId ? await resolveAssetBlob(raw.assetId) : null;
      const binaryRestored = Boolean(blob?.size && (!raw.size || Number(raw.size) === blob.size)
        && (!raw.mime || raw.mime === blob.type));
      restored.push({
        id: raw.id || uid(),
        assetId: raw.assetId || "",
        name: raw.name || "Slide",
        src: raw.src,
        thumbSrc: raw.src,
        blobUrl: binaryRestored ? registerObjectUrl(raw.assetId, blob) : "",
        originalUnavailable: Boolean(raw.assetId && !binaryRestored),
        kind: raw.kind || kindOf(raw.src, raw.mime),
        mime: raw.mime || "",
        size: Number(raw.size) || 0,
        width: Number(raw.width) || 0,
        height: Number(raw.height) || 0,
        duration: Number(raw.duration) || 0,
        storage: raw.storage || (raw.assetId ? "idb" : "")
      });
    }
    if (!restored.length || !stillCurrent()) return;
    slides = restored;
    // A usable preview is not proof its original file came back. Report
    // missing originals in the media field without throwing away previews.
    draftMediaNeedsReattach = false;
    activeIdx = Math.min(Math.max(0, Number(saved.activeIdx) || 0), slides.length - 1);
    if (mediaInput) mediaInput.value = slides[0].src;
    if (typeof localMediaName !== "undefined") {
      try { localMediaName = slides[0].name; } catch {}
    }
    const typeEl = $("p-type");
    if (slides.length >= 2 && typeEl && typeEl.value === "post") {
      typeEl.value = "carousel";
    }
    renderCarouselStrip();
    if (typeof renderPreview === "function") renderPreview();
    syncAttachedMediaNote();
    void enhancePreviewMedia();
    scheduleGridRefresh();
  }

  async function downloadFullAsset(assetId, fallbackSrc, fallbackName) {
    let href = "";
    let shouldRevoke = false;
    if (assetId) {
      const blob = await resolveAssetBlob(assetId);
      if (!blob) {
        notify("The original file isn't saved in this browser. The saved preview is not the original.");
        return;
      }
      href = URL.createObjectURL(blob);
      shouldRevoke = true;
    }
    if (!href && fallbackSrc && /^data:/i.test(fallbackSrc)) {
      href = fallbackSrc;
    }
    if (!href) {
      notify("The original file isn't saved in this browser anymore");
      return;
    }
    const a = document.createElement("a");
    a.href = href;
    a.download = String(fallbackName || "omnisocial-media").replace(/[\\/:*?"<>|]+/g, "-");
    document.body.appendChild(a);
    a.click();
    a.remove();
    if (shouldRevoke) setTimeout(() => { try { URL.revokeObjectURL(href); } catch {} }, 5000);
  }

  // ---- Attached Media Note & Preview Enhancement ----
  function storageBadgeText(storage) {
    if (storage === "memory") return "this tab only";
    return "saved in this browser";
  }

  function syncAttachedMediaNote() {
    const note = $("attached-media");
    const dlBtn = $("media-download-original");
    const current = slides[activeIdx] || slides[0] || null;

    if (dlBtn) {
      dlBtn.hidden = !(current?.assetId && !current.originalCheckPending);
    }
    if (!note || !slides.length) return;

    let text = "";
    if (slides.length >= 2) {
      const anyLocal = slides.some(s => Boolean(s.assetId) || /^data:/i.test(s.src));
      const totalSize = slides.reduce((sum, s) => sum + (Number(s.size) || 0), 0);
      const missingOriginals = slides.filter(s => s.originalUnavailable).length;
      const localNote = slides.some(s => s.originalCheckPending) ? "checking originals in this browser"
        : missingOriginals > 0
          ? (missingOriginals === 1 ? "1 original file unavailable in this browser" : missingOriginals + " original files unavailable in this browser")
          : slides.some(s => s.storage === "memory") ? "this tab only" : "saved in this browser";
      text = slides.length + " slides · Previewing slide " + (activeIdx + 1) +
        (totalSize > 0 ? " · " + formatBytes(totalSize) : "") +
        (anyLocal ? " · " + localNote : "");
    } else if (current && current.assetId) {
      const parts = [current.name];
      if (current.size > 0) parts.push(formatBytes(current.size));
      if (current.kind === "video" && current.duration > 0) parts.push(formatDuration(current.duration));
      text = parts.join(" · ") + " · " + (current.originalCheckPending ? "checking the original in this browser"
        : current.originalUnavailable ? "original file unavailable in this browser · saved preview only"
          : storageBadgeText(current.storage));
    }

    if (text && note.textContent !== text) {
      note.textContent = text;
    }
  }

  async function enhancePreviewMedia() {
    const pvBody = $("pv-body");
    if (!pvBody || !slides.length) return;
    const active = slides[activeIdx] || slides[0];
    if (!active || !active.assetId || active.originalCheckPending || active.originalUnavailable) return;
    const box = pvBody.querySelector(".pv-media-box");
    if (!box) return;

    const wantsVideo = active.kind === "video" && cspAllowsBlob("media-src");
    const wantsFullImg = active.kind === "image" && cspAllowsBlob("img-src");
    if (!wantsVideo && !wantsFullImg) return;

    const key = active.assetId + ":" + activeIdx + ":" + slides.length + ":" + (wantsVideo ? "v" : "i");
    if (box.dataset.omniEnhanced === key) return;

    const blobUrl = active.blobUrl || (await resolveObjectUrl(active.assetId));
    if (!blobUrl) return;
    active.blobUrl = blobUrl;

    // Re-check box is still current in DOM after async resolution
    const liveBox = $("pv-body")?.querySelector(".pv-media-box");
    if (liveBox !== box || (slides[activeIdx] || slides[0]) !== active || liveBox.dataset.omniEnhanced === key) return;
    liveBox.dataset.omniEnhanced = key;

    if (wantsVideo) {
      const existingVid = liveBox.querySelector("video.pv-img");
      if (existingVid) {
        if (existingVid.src !== blobUrl) existingVid.src = blobUrl;
        return;
      }
      const existingImg = liveBox.querySelector("img.pv-img");
      const vid = document.createElement("video");
      vid.className = "pv-img";
      vid.controls = true;
      vid.preload = "metadata";
      vid.playsInline = true;
      vid.setAttribute("aria-label", "Video preview: " + active.name);
      if (active.thumbSrc && /^data:image\//i.test(active.thumbSrc)) {
        vid.poster = active.thumbSrc;
      }
      vid.src = blobUrl;
      liveBox.classList.remove("pv-media-asset");
      liveBox.classList.add("pv-media-video");
      if (existingImg) existingImg.replaceWith(vid);
      else liveBox.prepend(vid);
    } else if (wantsFullImg) {
      const existingImg = liveBox.querySelector("img.pv-img");
      if (existingImg && existingImg.src !== blobUrl) {
        const fallbackThumb = active.thumbSrc || active.src;
        existingImg.addEventListener("error", () => {
          if (fallbackThumb && existingImg.src !== fallbackThumb) {
            existingImg.src = fallbackThumb;
          }
        }, { once: true });
        existingImg.src = blobUrl;
      }
    }
  }

  function primaryMediaKey(src = $("p-media")?.value || "", item = slides[0]) {
    return src ? item?.assetId && item.src === src ? item.assetId : src.trim() : "";
  }

  function previousDraftPrimaryMedia(){
    return primaryMediaKey()||(draftMediaNeedsReattach?"unrestored-media":"");
  }

  function syncPrimaryMedia({requireSavedDraft = false, persistSlides = true, previousPrimary = ""} = {}) {
    const mediaInput = $("p-media");
    if (!mediaInput) return;
    if (previousPrimary && previousPrimary !== primaryMediaKey(slides[0]?.src || "")) {
      clearComposerPrimaryAlt();
    }
    if (slides.length) {
      if (activeIdx >= slides.length) activeIdx = slides.length - 1;
      if (activeIdx < 0) activeIdx = 0;
      mediaInput.value = slides[0].src;
      if (typeof localMediaName !== "undefined") {
        try { localMediaName = slides[activeIdx]?.name || slides[0].name || ""; } catch {}
      }
      const typeEl = $("p-type");
      if (slides.length >= 2 && typeEl && typeEl.value === "post") {
        typeEl.value = "carousel";
      }
    }
    renderCarouselStrip();
    if (typeof renderPreview === "function") renderPreview();
    syncAttachedMediaNote();
    void enhancePreviewMedia();
    if (typeof saveComposerDraft === "function") saveComposerDraft();
    const persisted = !persistSlides ? Promise.resolve(true) : requireSavedDraft && (draftSaveFault || personalDraftConflict)
      ? Promise.resolve(false) : persistDraftSlides();
    scheduleGridRefresh();
    return persisted;
  }

  function paintDeviceAttachmentState(message) {
    const state = $("composer-attachment-state");
    if (state) state.textContent = message;
    $("media-dropzone")?.setAttribute("aria-busy", String(savingDeviceAttachment));
    paintComposerReview();
  }

  async function addFiles(fileList, append = false) {
    if (typeof activeComposerTeamVideo === "function" && activeComposerTeamVideo())
      return notify("Remove the private Team video before attaching a different file.");
    if ($("composer-media-field")?.classList.contains("team-carousel-media")) return;
    const files = [...(fileList || [])];
    if (!files.length) return;
    if (waitForDeviceAttachment()) return;
    if (addPostBusy || libraryCarouselBusy) return notify("Finish the current save before attaching more files.");

    const media = $("p-media"), workspace = $("p-workspace")?.value || "", editing = editId;
    const revision = mediaRevision, auth = authEpoch, owner = localOwnerScope();
    const personalDraft = !editing && !workspace;
    let failure = "", referencesSaved = false, installed = false;
    const staged = [];
    savingDeviceAttachment = true;
    paintDeviceAttachmentState("Saving attachment… You can keep editing the caption.");
    try {
      // Let an already-saved draft finish restoring before capturing its media.
      await window.OmniComposerMedia.draftReady;
      const prior = slides, priorItems = slides.slice(), original = media.value;
      const previousPrimary = previousDraftPrimaryMedia();
      const stillCurrent = () => {
        try {
          return editing === editId && workspace === ($("p-workspace")?.value || "")
            && revision === mediaRevision && auth === authEpoch && owner === localOwnerScope()
            && prior === slides && priorItems.length === slides.length && priorItems.every((item, index) => item === slides[index])
            && original === media.value && !storageRecoveryPending
            && !$("composer-media-field")?.classList.contains("team-carousel-media")
            && (!personalDraft || (!personalDraftConflict && readPersonalDraftRaw() === personalDraftBase));
        } catch { return false; }
      };
      const changed = "The draft or its media changed. The selected files were not added.";
      if (!stillCurrent()) { failure = changed; return; }

      const next = append ? priorItems.slice() : [];
      if (append && !next.length && original.trim()) {
        const src = original.trim();
        next.push({id: uid(), assetId: "", name: "Slide 1", src, thumbSrc: src, blobUrl: "",
          kind: kindOf(src), mime: "", size: 0, storage: ""});
      }
      if (next.length + files.length > MAX_SLIDES) {
        failure = "Choose up to " + (MAX_SLIDES - next.length) + " more slides. Your current media was kept.";
        return;
      }

      const report = msg => { failure = msg + " Your draft and previous media were kept."; };
      for (const file of files) {
        const item = await ingestMediaFile(file, {isMultiSlide: next.length + files.length > 1, requireSaved:true, report});
        if (!item) return;
        staged.push(item);
        if (!stillCurrent()) { failure = changed; return; }
      }
      next.push(...staged);
      const index = next.length - 1;
      if (personalDraft) {
        // Save the reference to the complete set before replacing old media in
        // the form. A failed put leaves the previous IndexedDB row intact.
        referencesSaved = await persistDraftSlideSet(next, index, stillCurrent);
        if (!referencesSaved) {
          if (stillCurrent()) report("Could not save the attachment in this browser. Try choosing it again.");
          else failure = changed;
          return;
        }
      }
      if (!stillCurrent()) { failure = changed; return; }
      draftRestoreGeneration++;
      mediaRevision++;
      draftMediaNeedsReattach = false;
      slides = next;
      activeIdx = index;
      installed = true;
      syncPrimaryMedia({persistSlides: !personalDraft, previousPrimary});
    } catch {
      failure = installed
        ? "The attachment was added, but the preview could not refresh. Keep this draft open and review it before saving."
        : "Could not save the attachment. Your draft and previous media were kept. Try choosing the file again.";
    } finally {
      // Only new staged assets are cleaned up, never the original being replaced.
      if (!installed && !referencesSaved) for (const item of staged) void deleteAssetBinary(item.assetId);
      savingDeviceAttachment = false;
      paintDeviceAttachmentState(failure || (installed ? (staged.length === 1 ? "Attachment saved." : staged.length + " attachments saved.") : ""));
    }
  }

  // ---- Carousel Strip & Media Library Renderers ----
  function renderMediaThumbMarkup(item, altText) {
    const thumb = item.thumbSrc || item.src || "";
    const isDataImg = /^data:image\//i.test(thumb);
    const isDataVid = /^data:video\//i.test(thumb);
    const allowBlobImg = cspAllowsBlob("img-src");
    const allowBlobVid = cspAllowsBlob("media-src");

    if (item.kind === "video") {
      if (isDataImg) {
        return `<img src="${escH(thumb)}" alt="${escH(altText)}">`;
      }
      if (isDataVid) {
        return `<video src="${escH(thumb)}" muted preload="metadata"></video>`;
      }
      if (allowBlobVid && item.blobUrl) {
        return `<video src="${escH(item.blobUrl)}" muted preload="metadata"></video>`;
      }
      return `<span class="meta-text">Video</span>`;
    }
    if (item.kind === "image") {
      const imgSrc = (allowBlobImg && item.blobUrl) ? item.blobUrl : thumb;
      if (imgSrc) return `<img src="${escH(imgSrc)}" alt="${escH(altText)}">`;
    }
    return `<span class="meta-text">Link</span>`;
  }

  function renderCarouselStrip() {
    const strip = $("carousel-strip");
    if (!strip) return;
    const saveBtn = $("media-save-lib");
    const mediaVal = $("p-media")?.value.trim() || "";
    if (saveBtn) saveBtn.hidden = !mediaVal && !slides.length;
    paintMediaPickerActions();
    if (slides.length < 2) {
      strip.hidden = true;
      strip.replaceChildren();
      return;
    }
    strip.hidden = false;
    strip.innerHTML = slides.map((s, idx) => `
      <div class="carousel-slide${idx === activeIdx ? " is-active" : ""}" data-slide-idx="${idx}">
        <button type="button" class="carousel-thumb" data-slide-select="${idx}" aria-pressed="${idx === activeIdx}" aria-label="Preview slide ${idx + 1} of ${slides.length}: ${escH(s.name)}" title="Preview slide ${idx + 1}: ${escH(s.name)}">
          ${renderMediaThumbMarkup(s, "Slide " + (idx + 1) + ": " + s.name)}
          <span class="carousel-index" aria-hidden="true">${idx + 1}/${slides.length}</span>
        </button>
        <div class="carousel-slide-bar">
          <button type="button" class="ghost" data-slide-move="${idx}:-1" aria-label="Move slide ${idx + 1} left"${idx === 0 ? " disabled" : ""}>←</button>
          <button type="button" class="ghost" data-slide-move="${idx}:1" aria-label="Move slide ${idx + 1} right"${idx === slides.length - 1 ? " disabled" : ""}>→</button>
          <button type="button" class="ghost" data-slide-del="${idx}" aria-label="Remove slide ${idx + 1}">×</button>
        </div>
      </div>
    `).join("");
  }

  function formatAssetMetaLine(item) {
    const parts = [];
    if (item.mime || item.kind) parts.push(shortExtFromMime(item.mime, item.kind));
    if (item.size > 0) parts.push(formatBytes(item.size));
    if (item.kind === "video" && item.duration > 0) parts.push(formatDuration(item.duration));
    return parts.join(" · ");
  }

  function paintMediaPickerActions() {
    const tray = $("media-lib-tray");
    if (!tray || tray.hidden) return;
    const canAppend = !!(slides.length || $("p-media").value.trim());
    const hasMedia = canAppend || collectComposerDraft().mediaDropped;
    tray.querySelectorAll("[data-lib-add]").forEach(btn => { btn.hidden = !canAppend; });
    tray.querySelectorAll("[data-lib-use]").forEach(btn => {
      const label = hasMedia ? "Replace media" : "Attach";
      if (btn.textContent === label && btn.hasAttribute("aria-label")) return;
      btn.textContent = label;
      btn.className = hasMedia ? "plain" : "ghost";
      btn.setAttribute("aria-label", label + ": " + btn.dataset.fileName);
    });
  }

  function renderMediaLibraryTray() {
    const tray = $("media-lib-tray");
    if (!tray || tray.hidden) return;
    const lib = loadLibrary();
    if (!lib.length) {
      tray.innerHTML = '<p class="hintline">Nothing saved yet. Attach an image or video, then choose Save to library to reuse it in other posts.</p>';
      return;
    }
    tray.innerHTML = `<div class="media-lib-grid">${lib.map(item => {
      const meta = formatAssetMetaLine(item);
      return `
      <div class="media-lib-card">
        ${renderMediaThumbMarkup(item, item.name)}
        <div class="media-lib-card-meta">
          <span class="media-lib-card-name" title="${escH(item.name)}">${escH(item.name)}</span>
          ${meta ? `<span class="meta-text">${escH(meta)}</span>` : ""}
          <div class="media-lib-card-acts row">
            <button type="button" class="ghost" data-lib-add="${escH(item.id)}" aria-label="Add slide: ${escH(item.name)}">Add slide</button>
            <button type="button" class="plain" data-lib-use="${escH(item.id)}" data-file-name="${escH(item.name)}">Replace media</button>
          </div>
        </div>
      </div>`;
    }).join("")}</div><div class="row mt2"><button type="button" class="plain" data-act="openSection" data-ev="click" data-args='["library"]'>Manage files in Library</button></div>`;
    paintMediaPickerActions();
  }

  const libraryCarouselSelection = new Set();
  let libraryCarouselBusy = false;

  function selectableCarouselOriginal(item) {
    return item.kind === "image" && Boolean(item.assetId) && /^data:image\//.test(item.src);
  }

  function paintLibraryCarousel(lib = loadLibrary()) {
    const order = $("lib-carousel-order");
    if (!order) return;
    const byId = new Map(lib.filter(selectableCarouselOriginal).map(item => [item.id, item]));
    for (const id of libraryCarouselSelection) if (!byId.has(id)) libraryCarouselSelection.delete(id);
    const selected = [...libraryCarouselSelection];
    $("lib-carousel-controls").hidden = !byId.size;
    order.replaceChildren(...selected.map(id => {
      const row = document.createElement("li");
      row.textContent = byId.get(id).name;
      return row;
    }));
    order.hidden = !selected.length;
    const go = $("lib-carousel-to-compose"), clear = $("lib-carousel-clear");
    go.disabled = libraryCarouselBusy || selected.length < 2;
    clear.disabled = libraryCarouselBusy || !selected.length;
    const count = $("lib-carousel-count");
    const countText = selected.length + " of " + MAX_SLIDES + " selected";
    if (count.textContent !== countText) count.textContent = countText;
    $("lib-media-assets")?.querySelectorAll("[data-lib-select]").forEach(button => {
      const index = selected.indexOf(button.dataset.libSelect);
      button.setAttribute("aria-pressed", String(index >= 0));
      button.disabled = libraryCarouselBusy;
      button.textContent = index < 0 ? "Select for carousel" : "Slide " + (index + 1);
    });
  }

  async function openLibraryCarousel() {
    if (waitForDeviceAttachment()) return;
    if (libraryCarouselBusy || libraryCarouselSelection.size < 2) return;
    const state = $("lib-carousel-state");
    const stop = message => { state.textContent = message; };
    const canEditDraft = () => currentSection === "library" && !editId
      && !$("p-workspace").value && $("p-status").value === "draft" && !needsWorkspaceSetup("composer");
    const changed = () => stop("The draft changed. Check the current Personal draft and try again.");
    if (!canEditDraft()) return stop("Open a new Personal draft before attaching these images. No draft was changed.");
    const snapshot = () => JSON.stringify([collectComposerDraft(), slides.map(serializeSlideLight), activeIdx]);
    libraryCarouselBusy = true;
    paintLibraryCarousel();
    stop("Checking the selected originals…");
    try {
      const raw = readPersonalDraftRaw(), library = localStorage.getItem(LIB_KEY);
      if (personalDraftConflict || raw !== personalDraftBase) return changed();
      const inputBefore = snapshot();
      const stillCurrent = () => canEditDraft() && snapshot() === inputBefore
        && readPersonalDraftRaw() === raw && !personalDraftConflict && localStorage.getItem(LIB_KEY) === library;
      const items = new Map(loadLibrary().map(item => [item.id, item]));
      const resolved = [];
      for (const id of libraryCarouselSelection) {
        const item = items.get(id);
        const source = item && selectableCarouselOriginal(item) ? await idbGet(STORE_BLOBS, item.assetId) : null;
        const original = source?.kind === "image" && mimeAllowed({type:source.mime}) ? await resolveAssetBlob(item.assetId, source) : null;
        if (!original || !original.size || original.size !== Number(source.size)
            || (item.size && Number(item.size) !== original.size)
            || (original.type && original.type !== source.mime) || !/^image\//.test(source.mime)) {
          return stop("Original unavailable: " + (item?.name || "selected image") + ". Upload it again or remove it from the selection.");
        }
        resolved.push({item, blob:original});
      }
      if (!stillCurrent()) return changed();
      if (slides.length || $("p-media").value.trim()) {
        const confirmed = await askConfirm("Replace the attachments in your Personal draft with " + resolved.length
          + " selected images? The caption, destinations and dates stay the same.", {safeDefault:true,okLabel:"Replace attachments"});
        if (!confirmed) return stop("Selection kept. The draft was not changed.");
        if (!stillCurrent()) return changed();
      }
      const attached = resolved.map(({item, blob}) => ({...item, id:uid(), thumbSrc:item.src,
        blobUrl:registerObjectUrl(item.assetId, blob)}));
      const previousPrimary = previousDraftPrimaryMedia();
      draftRestoreGeneration++;
      slides = attached;
      activeIdx = 0;
      $("p-type").value = "carousel";
      const persisted = syncPrimaryMedia({requireSavedDraft:true,previousPrimary});
      libraryCarouselSelection.clear();
      stop("");
      openSection("composer");
      $("p-text").focus();
      notify(attached.length + " original images attached in order. Review the draft before adding it to Queue.");
      if (await persisted !== true && currentSection === "composer" && slides === attached) {
        notify("This browser could not save the slide order. Keep this tab open until you add the draft to Queue.");
      }
    } catch {
      stop("Could not open the selected images. Check the saved files and browser storage.");
    } finally {
      libraryCarouselBusy = false;
      paintLibraryCarousel();
      if (currentSection === "library") $("lib-carousel-to-compose")?.focus();
    }
  }

  function renderLibrarySectionAssets() {
    const mount = $("lib-media-assets");
    if (!mount) return;
    const lib = loadLibrary();
    if (!lib.length) {
      paintLibraryCarousel(lib);
      mount.innerHTML = '<div class="empty"><b>No saved media yet.</b> Upload files here, or save an image or video from Compose to reuse it later.</div>';
      return;
    }
    mount.innerHTML = `<div class="media-lib-grid">${lib.map(item => {
      const meta = formatAssetMetaLine(item);
      return `
      <div class="media-lib-card">
        ${renderMediaThumbMarkup(item, item.name)}
        <div class="media-lib-card-meta">
          <span class="media-lib-card-name" title="${escH(item.name)}">${escH(item.name)}</span>
          ${meta ? `<span class="meta-text">${escH(meta)}</span>` : ""}
          <div class="media-lib-card-acts">
            <button type="button" class="ghost" data-lib-compose="${escH(item.id)}">Use in Compose</button>
            ${canRotateLibraryPhoto(item) ? `<button type="button" class="ghost" data-lib-rotate="${escH(item.id)}"
              aria-label="Rotate photo ${escH(item.name)}" aria-haspopup="dialog">Rotate photo</button>` : ""}
            ${selectableCarouselOriginal(item) ? `<button type="button" class="ghost" data-lib-select="${escH(item.id)}"
              aria-label="Select ${escH(item.name)} for carousel" aria-pressed="false">Select for carousel</button>` : ""}
            ${item.assetId ? `<button type="button" class="ghost" data-lib-dl="${escH(item.id)}">Download original</button>` : ""}
            <button type="button" class="plain" data-lib-del="${escH(item.id)}" aria-label="Delete ${escH(item.name)}">Delete</button>
          </div>
        </div>
      </div>`;
    }).join("")}</div>`;
    paintLibraryCarousel(lib);
  }

  async function slideFromLibraryItem(item) {
    let blobUrl = "";
    if (item.assetId) {
      blobUrl = await resolveObjectUrl(item.assetId);
    }
    return {
      id: uid(),
      assetId: item.assetId || "",
      name: item.name || "Saved media",
      src: item.src,
      thumbSrc: item.src,
      blobUrl,
      kind: item.kind || kindOf(item.src, item.mime),
      mime: item.mime || "",
      size: Number(item.size) || 0,
      width: Number(item.width) || 0,
      height: Number(item.height) || 0,
      duration: Number(item.duration) || 0,
      storage: item.storage || (item.assetId ? "idb" : "")
    };
  }

  async function removeLibraryItem(itemId) {
    const first = readLibrarySnapshot()?.rows.filter(item => item?.id === itemId);
    if (first?.length !== 1) return notify("Could not check this Library item. Nothing was removed.");
    const target = first[0], auth = authEpoch, owner = localOwnerScope();
    const currentScope = () => currentSection === "library" && auth === authEpoch && owner === localOwnerScope();
    const ok = await askConfirm(`Remove "${target.name}" from your saved media library?`, { safeDefault: true });
    if (!ok || !currentScope()) return;
    const latest = readLibrarySnapshot();
    const matches = latest?.rows.filter(item => item?.id === itemId);
    if (matches?.length !== 1 || JSON.stringify(matches[0]) !== JSON.stringify(target)) {
      renderLibrarySectionAssets();
      return notify("The Library item changed. Review the current item before removing it.");
    }
    if (latest.rows.some(item => !item || typeof item.src !== "string" || !item.src))
      return notify("Could not check the current Library. Nothing was removed.");
    if (!saveLibrary(latest.rows.filter(item => item.id !== itemId), latest.raw)) return;
    if (target.assetId)
      await deleteAssetBinary(target.assetId, () => canReclaimRemovedOriginal(target.assetId, currentScope));
    if (!currentScope()) return;
    renderMediaLibraryTray();
    renderLibrarySectionAssets();
    void updateQuotaBars();
    notify("Removed from your library");
  }

  // ---- Instagram 3x3 Visual Feed Grid Preview ----
  const SHORT_PLATFORMS = {
    "Instagram": "IG",
    "Facebook Page": "FB Page",
    "Facebook Group": "FB Group",
    "LinkedIn Profile": "LinkedIn",
    "LinkedIn Page": "LI Page",
    "YouTube": "YT",
    "TikTok": "TikTok",
    "X (Twitter)": "X",
    "Threads": "Threads",
    "Pinterest": "Pin",
    "Snapchat": "Snap",
    "WhatsApp Business": "WA",
    "Telegram Channel": "Telegram",
    "Discord": "Discord",
    "Reddit": "Reddit",
    "Google Business Profile": "GBP",
    "Bluesky": "Bluesky",
    "Mastodon": "Mastodon",
    "Tumblr": "Tumblr"
  };

  function shortPlatform(name) {
    return SHORT_PLATFORMS[name] || String(name || "Post");
  }

  function formatGridDate(ds, status) {
    if (!ds) return status === "draft" ? "Draft" : "No date";
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ds));
    if (!m) return String(ds);
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const mo = months[Number(m[2]) - 1] || m[2];
    return mo + " " + Number(m[3]);
  }

  function extractThumbFromPost(p) {
    const firstSlide = Array.isArray(p.media_items) && p.media_items.length ? p.media_items[0] : null;
    const candidate = firstSlide?.thumbSrc || firstSlide?.src || p.media || "";
    if (/^data:image\//i.test(candidate)) return candidate;
    if (isSafeHttpsImage(candidate)) return candidate;
    return "";
  }

  function postFormatTag(postType, slideCount, mediaSrc) {
    if (slideCount > 1) return slideCount + " slides";
    if (postType === "carousel") return "Carousel";
    if (postType === "reel") return "Reel";
    if (postType === "story") return "Story";
    if (postType === "video" || /^data:video\//i.test(mediaSrc || "")) return "Video";
    return "";
  }

  function statusTextFor(status) {
    if (typeof STATUS_LABEL === "object" && STATUS_LABEL && STATUS_LABEL[status]) {
      return STATUS_LABEL[status];
    }
    return { draft: "Draft", review: "In review", ready: "Ready", posted: "Posted" }[status] || String(status || "Draft");
  }

  const gridAccountKey = (platform, account) => {
    const handle = String(account || "").trim().replace(/^@+/, "").normalize("NFC").toLowerCase();
    return handle && !(typeof isPlaceholderHandle === "function" && isPlaceholderHandle(account))
      ? JSON.stringify([platform, handle]) : "";
  };
  const gridScope = () => $("cal-workspace")?.value || "personal";
  const gridTime = (date, time, timezone) => {
    if (!date) return null;
    const clock = globalThis.OmniPostClock?.classify(date, time || "09:00", timezone || "Asia/Karachi");
    return clock?.kind === "exact" ? clock.instants[0] : null;
  };

  function collectGridTiles(scope) {
    const allPosts = getSavedPostsList();
    const draftScope = $("p-workspace")?.value || "personal";
    const editing = isEditingQueuedPost();
    const draftTimeZone = $("p-tz")?.value;
    const draftText = ($("p-text")?.value || "").trim();
    const draftPlat = $("p-platform")?.value || "Instagram";
    const draftAcc = $("p-account")?.value || "";
    const draftDate = $("p-date")?.value || "";
    const draftTime = $("p-time")?.value || "";
    const draftStatus = $("p-status")?.value || "draft";
    const draftType = $("p-type")?.value || "post";
    const draftMediaVal = ($("p-media")?.value || "").trim();
    const hasDraft = Boolean(draftText || draftMediaVal || slides.length);

    const tiles = [];

    if (hasDraft && !editing && draftScope === scope && !(draftPlat === "Instagram" && draftType === "story")) {
      const lead = slides[0] || null;
      const thumb = (lead && /^data:image\//i.test(lead.thumbSrc || lead.src || ""))
        ? (lead.thumbSrc || lead.src)
        : (/^data:image\//i.test(draftMediaVal) || isSafeHttpsImage(draftMediaVal) ? draftMediaVal : "");
      const mediaInfoParts = [];
      if (slides.length > 1) mediaInfoParts.push(slides.length + " slides");
      else if (lead?.kind === "video") mediaInfoParts.push("Video");
      else if (thumb) mediaInfoParts.push("Image");
      if (lead?.size > 0) mediaInfoParts.push(formatBytes(lead.size));

      tiles.push({
        key: "draft-current",
        isDraft: true,
        postId: null,
        platform: draftPlat,
        platformShort: shortPlatform(draftPlat),
        account: draftAcc,
        status: draftStatus,
        statusLabel: "Current draft",
        date: draftDate,
        time: draftTime,
        timezone: draftTimeZone,
        dateLabel: draftDate ? formatGridDate(draftDate, draftStatus) : "Draft",
        formatTag: postFormatTag(draftType, slides.length, draftMediaVal),
        thumb,
        alt: "Current draft preview for " + draftPlat,
        caption: draftText,
        snippet: draftText ? (draftText.length > 72 ? draftText.slice(0, 72) + "..." : draftText) : "Untitled draft",
        mediaInfo: mediaInfoParts.join(" · ")
      });
    }

    const editingId = editing && typeof editId !== "undefined" ? Number(editId) : 0;
    for (const p of allPosts) {
      if (!p || typeof p !== "object" || String(p.workspace_id || "personal") !== scope) continue;
      const isLiveEdit = editingId > 0 && Number(p.id) === editingId && draftScope === scope;
      const platVal = isLiveEdit ? draftPlat : (p.platform || "Instagram");
      const accVal = isLiveEdit ? draftAcc : (p.account || "");
      const statusVal = isLiveEdit ? draftStatus : (p.status || "draft");
      const dateVal = isLiveEdit ? draftDate : (p.date || "");
      const timeVal = isLiveEdit ? draftTime : (p.time || "");
      const typeVal = isLiveEdit ? draftType : (p.post_type || "post");
      if (platVal === "Instagram" && typeVal === "story") continue;
      const mediaVal = isLiveEdit ? draftMediaVal : (p.media || "");
      const slideCount = isLiveEdit ? slides.length : (Array.isArray(p.media_items) ? p.media_items.length : 0);
      const leadEdit = isLiveEdit ? (slides[0] || null) : null;
      const thumb = isLiveEdit
        ? ((leadEdit && /^data:image\//i.test(leadEdit.thumbSrc || leadEdit.src || ""))
          ? (leadEdit.thumbSrc || leadEdit.src)
          : (/^data:image\//i.test(draftMediaVal) || isSafeHttpsImage(draftMediaVal) ? draftMediaVal : ""))
        : extractThumbFromPost(p);
      const caption = isLiveEdit ? draftText : String(typeof effectiveVariant === "function" ? effectiveVariant(p) : p.text || "").trim();
      const mediaInfoParts = [];
      if (slideCount > 1) mediaInfoParts.push(slideCount + " slides");
      else if (typeVal === "reel" || typeVal === "video" || /^data:video\//i.test(mediaVal)) mediaInfoParts.push("Video");
      else if (thumb) mediaInfoParts.push("Image");
      else if (mediaVal) mediaInfoParts.push("Media link");
      if (leadEdit?.size > 0) mediaInfoParts.push(formatBytes(leadEdit.size));

      tiles.push({
        key: "post-" + String(p.id),
        isDraft: false,
        postId: Number(p.id) || 0,
        platform: platVal,
        platformShort: shortPlatform(platVal),
        account: accVal,
        status: statusVal,
        statusLabel: isLiveEdit ? "Editing · " + statusTextFor(statusVal) : statusTextFor(statusVal),
        date: dateVal,
        time: timeVal,
        timezone: isLiveEdit ? draftTimeZone : p.timezone,
        editable: statusVal !== "posted" && (typeof canEditPost !== "function" || canEditPost(p)),
        dateLabel: formatGridDate(dateVal, statusVal),
        formatTag: postFormatTag(typeVal, slideCount, mediaVal),
        thumb,
        alt: platVal + " post thumbnail",
        caption,
        snippet: caption ? (caption.length > 72 ? caption.slice(0, 72) + "..." : caption) : "No caption",
        mediaInfo: mediaInfoParts.join(" · ")
      });
    }

    return tiles;
  }

  function orderedGridTiles(tiles) {
    // Sort selected profile only; never compare dates of different brands.
    for (const tile of tiles) tile.instant = gridTime(tile.date, tile.time, tile.timezone);
    const rank = tile => tile.status === "posted" ? 2 : tile.instant === null ? 1 : 0;
    return tiles.sort((a,b) => rank(a)-rank(b) || (b.instant ?? -Infinity)-(a.instant ?? -Infinity) || (b.postId || 0)-(a.postId || 0));
  }

  // Calendar remains a projection. Only a confirmed move or swap changes local draft times.
  function feedDraftChoices(id) {
    if (gridScope() !== "personal" || !gridAccount || !id) return [];
    const rows = posts.filter(p => !p.workspace_id && !p.workspace_name && p.platform === "Instagram"
      && gridAccountKey(p.platform, p.account) === gridAccount);
    const times = new Map(), counts = new Map();
    for (const row of rows) {
      const when = gridTime(row.date, row.time, row.timezone);
      times.set(row, when);
      counts.set(when, (counts.get(when) || 0) + 1);
    }
    const now = Date.now();
    const eligible = rows.filter(p => p.id !== editId && p.status === "draft" && p.post_type !== "story"
      && !p.server_id && canEditPost(p) && p.time && times.get(p) > now && counts.get(times.get(p)) === 1);
    const source = eligible.find(p => p.id === id);
    if (!source || !savedPostAccount(source)) return [];
    return [source, ...eligible.filter(p => p !== source && p.timezone === source.timezone)
      .sort((a,b) => times.get(a) - times.get(b))];
  }

  const feedDraftTime = p => p.date + " " + p.time;
  const feedDraftTitle = p => sliceChars(effectiveVariant(p).replace(/\s+/g, " "), 38);

  // Return the selected draft first and the destination last. Each remaining
  // draft will take its predecessor's slot, in either direction.
  function feedDraftRange(id, otherId, shift) {
    const [source, ...choices] = feedDraftChoices(id);
    const other = choices.find(p => p.id === otherId);
    if (!other) return [];
    if (!shift) return [source, other];
    const from = feedDraftTime(source), to = feedDraftTime(other);
    // Every eligible clock is exact and in the same zone. Leave other slots fixed.
    const between = choices.filter(p => {
      const at = feedDraftTime(p);
      return from < to ? at > from && at < to : at < from && at > to;
    });
    return [source, ...(from < to ? between : between.reverse()), other];
  }

  function feedDraftPicker(tile) {
    const [draft, ...others] = feedDraftChoices(tile.postId);
    if (!draft) return "";
    if (!others.length) return '<p class="hintline">To swap times, save a second draft for this account at a different future time in the same time zone.</p>';
    return `<div class="field mt2">
      <label class="flabel" for="ig-swap-target">Move to a draft time (${escH(draft.timezone)})</label>
      <select id="ig-swap-target" data-ig-swap-target>
        <option value="">Choose another draft</option>
        ${others.map(p => `<option value="${p.id}">${escH(feedDraftTime(p) + " · " + feedDraftTitle(p))}</option>`).join("")}
      </select>
      <div class="mt3" hidden>
        <label class="flabel" for="ig-move-mode">How to reorder</label>
        <select id="ig-move-mode" data-ig-mode aria-describedby="ig-move-note">
          <option value="swap">Swap two times</option>
          <option value="shift">Move and shift</option>
        </select>
        <p class="hintline" id="ig-move-note"></p>
      </div>
      <button type="button" class="ghost mt3" data-ig-swap="${draft.id}" disabled>Review swap</button>
    </div>`;
  }

  function updateFeedAction(panel, mode) {
    const button = panel.querySelector("[data-ig-swap]");
    const target = panel.querySelector("[data-ig-swap-target]");
    const method = panel.querySelector("[data-ig-mode]");
    const count = target.value ? feedDraftRange(Number(button.dataset.igSwap), Number(target.value), true).length : 0;
    method.parentElement.hidden = count < 3;
    method.value = count >= 3 && mode === "shift" ? "shift" : "swap";
    const shift = method.value === "shift";
    panel.querySelector("#ig-move-note").textContent = shift
      ? "Move this draft to the selected time. The other " + (count - 1) + " eligible drafts shift by one slot. All other times stay fixed."
      : "Only the two selected drafts will trade times. Choose Move and shift to keep the other drafts in sequence.";
    button.disabled = !count;
    button.textContent = shift ? "Review move" : "Review swap";
  }

  async function swapFeedDrafts(id, otherId, shift) {
    const stale = () => notify("The drafts changed. Reload and check their times before trying again.");
    const affected = feedDraftRange(id, otherId, shift);
    if (!affected.length || (shift && affected.length < 3) || selectedGridKey !== "post-" + id) return stale();
    const source = affected[0];
    let before, stored, accounts;
    try {
      accounts = localStorage.getItem("sm-accounts-list");
      before = localStorage.getItem("sm-posts");
      stored = JSON.parse(before);
    } catch { return stale(); }
    // A previously inserted row could change the range, even before review.
    if (accounts !== browserAccountListBase || !csvQueueMatches(before, {allowLegacy:true})
      || !Array.isArray(stored) || stored.some(row => !row || row.workspace_id || row.workspace_name)) return stale();
    const rowById = new Map();
    stored.forEach((row, index) => {
      const key = Number(row.id);
      rowById.set(key, rowById.has(key) ? -1 : index);
    });
    const indexes = affected.map(p => rowById.get(p.id));
    if (affected.some((p, i) => {
      const row = stored[indexes[i]];
      return !row || row.id !== p.id || row.server_id || row.status !== "draft" || row.platform !== "Instagram"
        || row.timezone !== p.timezone || row.time !== p.time || row.date !== p.date
        || JSON.stringify(sanitizePosts([row])) !== JSON.stringify(sanitizePosts([p]));
    })) return stale();
    const snapshot = JSON.stringify(posts);
    const current = (raw, memory) => {
      try {
        return JSON.stringify(posts) === memory && affected.every(p => posts.includes(p) && p.id !== editId)
          && localStorage.getItem("sm-accounts-list") === accounts && localStorage.getItem("sm-posts") === raw;
      } catch { return false; }
    };
    const original = affected.map(p => ({date:p.date, time:p.time, history:p.history}));
    const slots = [original[original.length - 1], ...original.slice(0, -1)];
    const review = affected.map((p,i) => feedDraftTitle(p) + "\n" + feedDraftTime(p) + " → " + feedDraftTime(slots[i]));
    const summary = shift ? affected.length + " posts will stay in Draft." : "Both posts will stay in Draft.";
    if (!await askConfirm(source.account + " · " + source.timezone + "\n\n" + review.join("\n\n")
      + "\n\n" + summary + " Nothing will publish.", {safeDefault:true, okLabel:shift ? "Move draft" : "Swap times"})) return;
    const refreshed = feedDraftRange(id, otherId, shift);
    if (selectedGridKey !== "post-" + id || refreshed.length !== affected.length || refreshed.some((p,i) => p !== affected[i])
      || !$("s-calendar")?.classList.contains("active") || !current(before, snapshot)) return stale();
    const moved = affected.map((p,i) => {
      const next = {date:slots[i].date, time:slots[i].time, history:[...(p.history || [])]};
      addHistory(next, "Draft time: " + feedDraftTime(p) + " → " + feedDraftTime(next));
      return next;
    });
    const updated = stored.slice();
    indexes.forEach((idx,i) => { updated[idx] = {...stored[idx], ...moved[i]}; });
    const refresh = values => {
      affected.forEach((p,i) => Object.assign(p, values[i]));
      renderCal(); renderPosts(); renderDash(); refreshOpenGridPanels();
    };
    if (!store.set("sm-posts", updated)) return;
    refresh(moved);
    const saved = JSON.stringify(updated), after = JSON.stringify(posts);
    toast(shift ? "Moved draft. " + affected.length + " times changed." : "Draft times swapped.", () => {
      if (!current(saved, after)) return stale();
      if (store.set("sm-posts", stored)) refresh(original);
    });
  }

  function renderIgGridPanel(panel, focusSelector = "") {
    if (!panel || panel.hidden) return;
    const scope = gridScope();
    if (gridWorkspace !== scope) {
      gridWorkspace = scope;
      gridAccount = "";
      gridShowAll = false;
      selectedGridKey = "";
    }
    const tiles = collectGridTiles(scope);
    const accounts = new Map();
    for (const tile of tiles) {
      const key = gridAccountKey(tile.platform, tile.account);
      if (key && !accounts.has(key)) accounts.set(key, tile.platform + " · " + tile.account);
    }
    if (!accounts.has(gridAccount)) gridAccount = "";
    const allTiles = gridAccount ? orderedGridTiles(tiles.filter(t => gridAccountKey(t.platform, t.account) === gridAccount)) : [];
    const totalCount = allTiles.length;
    const visibleTiles = gridShowAll ? allTiles : allTiles.slice(0, 9);

    if (selectedGridKey && !allTiles.some(t => t.key === selectedGridKey)) {
      selectedGridKey = "";
    }
    const selectedTile = selectedGridKey ? allTiles.find(t => t.key === selectedGridKey) : null;

    const headHtml = `
      <div class="mod-card-head">
        <div>
          <h3>3×3 feed preview</h3>
          <p class="hintline">Planning preview for one account in ${escH(scope === "personal" ? "Personal" : ($("cal-workspace")?.selectedOptions[0]?.textContent || "this team"))}. It does not fetch your live feed.</p>
        </div>
        <label class="flabel">Preview account
          <select data-ig-account ${accounts.size ? "" : "disabled"}>
            <option value="">${accounts.size ? "Choose an account" : "No posts with an account"}</option>
            ${[...accounts].map(([key,label]) => `<option value="${escH(key)}"${gridAccount === key ? " selected" : ""}>${escH(label)}</option>`).join("")}
          </select>
        </label>
      </div>
    `;

    let bodyHtml = "";
    if (!visibleTiles.length) {
      bodyHtml = `<div class="empty"><b>${accounts.size ? "Choose an account to preview." : "Nothing in this feed yet."}</b> ${accounts.size
        ? "Posts from other accounts are kept separate."
        : "Choose an account in Compose and add a feed post. Instagram Stories are not shown."}</div>`;
    } else {
      const cells = visibleTiles.map(tile => {
        const isSel = tile.key === selectedGridKey;
        const label = [
          tile.isDraft ? "Current draft" : tile.statusLabel,
          tile.platform,
          tile.formatTag,
          tile.dateLabel,
          tile.snippet
        ].filter(Boolean).join(" · ");

        if (tile.thumb) {
          return `
            <button type="button" class="ig-grid-cell${isSel ? " is-active" : ""}" data-ig-tile="${escH(tile.key)}" aria-pressed="${isSel}" aria-label="${escH(label)}">
              <img src="${escH(tile.thumb)}" alt="${escH(tile.alt)}">
              <span>${escH(tile.platformShort)}${tile.formatTag ? " · " + escH(tile.formatTag) : ""} · ${escH(tile.dateLabel)}</span>
            </button>`;
        }
        return `
          <button type="button" class="ig-grid-cell${isSel ? " is-active" : ""}" data-ig-tile="${escH(tile.key)}" aria-pressed="${isSel}" aria-label="${escH(label)}">
            <strong>${escH(tile.platformShort)}${tile.formatTag ? " · " + escH(tile.formatTag) : ""}</strong>
            <span>${escH(tile.snippet)}</span>
            <span class="meta-text">${escH(tile.dateLabel)}</span>
          </button>`;
      }).join("");

      const moreBar = totalCount > 9
        ? `<div class="row mt2">
            <span class="meta-text">Showing ${visibleTiles.length} of ${totalCount} posts</span>
            <button type="button" class="plain" data-ig-more>${gridShowAll ? "Show top 9" : "Show all " + totalCount}</button>
          </div>`
        : "";

      bodyHtml = `<div class="ig-grid-3x3" role="region" aria-label="3 by 3 feed preview">${cells}</div>${moreBar}`;
    }

    let inspectorHtml = "";
    if (selectedTile) {
      const metaBits = [
        selectedTile.statusLabel,
        selectedTile.date ? selectedTile.date + (selectedTile.time ? " " + selectedTile.time : "") : "No date",
        selectedTile.date && selectedTile.instant === null ? "Time needs review" : "",
        selectedTile.formatTag,
        selectedTile.mediaInfo
      ].filter(Boolean).join(" · ");

      inspectorHtml = `
        <div class="mod-card mt3" data-ig-inspector>
          <div class="mod-card-head">
            <div>
              <strong>${escH(selectedTile.platform)}${selectedTile.account ? " — " + escH(selectedTile.account) : ""}</strong>
              <p class="hintline">${escH(metaBits)}</p>
            </div>
            <div class="row">
              ${selectedTile.isDraft
                ? '<button type="button" class="ghost small" data-ig-focus-compose>Edit draft</button>'
                : selectedTile.editable
                  ? `<button type="button" class="ghost small" data-ig-edit-post="${selectedTile.postId}">Edit in Compose</button>`
                  : `<button type="button" class="ghost small" data-ig-view-post="${selectedTile.postId}">View post</button>`}
              <button type="button" class="plain" data-ig-close-inspector>Close</button>
            </div>
          </div>
          <p class="desc">${escH(selectedTile.caption || "No caption yet")}</p>
          ${feedDraftPicker(selectedTile)}
        </div>
      `;
    }

    const focused = document.activeElement;
    const priorTile = panel.contains(focused) ? focused.getAttribute("data-ig-tile") : null;
    const priorControl = panel.contains(focused)
      ? ["data-ig-account","data-ig-more","data-ig-swap-target","data-ig-mode","data-ig-swap","data-ig-close-inspector","data-ig-edit-post","data-ig-view-post","data-ig-focus-compose"].find(key => focused.hasAttribute(key))
      : "";
    const choice = panel.querySelector("[data-ig-swap-target]")?.value;
    const source = panel.querySelector("[data-ig-swap]")?.dataset.igSwap;
    const method = panel.querySelector("[data-ig-mode]")?.value;
    panel.innerHTML = headHtml + bodyHtml + inspectorHtml;
    const swap = panel.querySelector("[data-ig-swap]");
    if (choice && swap && source === swap.dataset.igSwap && (priorControl === "data-ig-swap-target" || priorControl === "data-ig-mode" || priorControl === "data-ig-swap")) {
      const picker = panel.querySelector("[data-ig-swap-target]");
      picker.value = choice;
      updateFeedAction(panel, method);
    }
    const target = focusSelector ? panel.querySelector(focusSelector)
      : priorTile ? [...panel.querySelectorAll("[data-ig-tile]")].find(node => node.dataset.igTile === priorTile)
      : priorControl ? panel.querySelector("["+priorControl+"]") : null;
    if (target) target.focus({preventScroll:true});
    else if (priorTile || priorControl) (panel.querySelector("[data-ig-account]:enabled") || $("cal-ig-grid-toggle"))?.focus();

  }

  function refreshOpenGridPanels() {
    document.querySelectorAll("[data-ig-grid-panel]").forEach(panel => {
      if (!panel.hidden) renderIgGridPanel(panel);
    });
  }

  function scheduleGridRefresh() {
    clearTimeout(gridRefreshTimer);
    gridRefreshTimer = setTimeout(refreshOpenGridPanels, 120);
  }

  function toggleGridPanel(btn) {
    const panelId = btn.getAttribute("aria-controls");
    const panel = panelId ? $(panelId) : null;
    if (!panel) return;
    const willOpen = panel.hidden;
    panel.hidden = !willOpen;
    btn.setAttribute("aria-expanded", String(willOpen));
    btn.setAttribute("aria-pressed", String(willOpen));
    btn.classList.toggle("is-active", willOpen);
    if (willOpen) renderIgGridPanel(panel);
  }

  function mountCalendarGrid() {
    const qSummary = $("q-summary");
    if (qSummary && !$("queue-ig-grid-toggle")) {
      const link = document.createElement("a");
      link.id = "queue-ig-grid-toggle";
      link.className = "ghost small";
      link.href = "#calendar";
      link.dataset.igJump = "queue";
      link.textContent = "Feed preview in Calendar";
      qSummary.appendChild(link);
    }

    const calWs = $("cal-workspace");
    const calEl = $("cal");
    if (calWs && calEl && !$("cal-ig-grid-toggle")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "cal-ig-grid-toggle";
      btn.className = "ig-grid-toggle";
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-pressed", "false");
      btn.setAttribute("aria-controls", "cal-ig-grid-panel");
      btn.textContent = "3×3 grid preview";
      calWs.after(btn);

      const panel = document.createElement("div");
      panel.id = "cal-ig-grid-panel";
      panel.className = "mod-card mb4";
      panel.dataset.igGridPanel = "calendar";
      panel.hidden = true;
      calEl.before(panel);
    }
  }

  // ---- Composer Dropzone Mount ----
  function mountComposerDropzone() {
    const fileEl = $("p-media-file");
    if (!fileEl || $("media-dropzone")) return;
    const field = fileEl.closest(".field");
    if (!field) return;

    // Keep the media hint plain and honest about the 100 MB local browser storage limit
    const legacyHint = field.querySelector("p.hintline");
    if (legacyHint && /1\.5\s*MB|IndexedDB\/OPFS/i.test(legacyHint.textContent || "")) {
      legacyHint.textContent = "Add images or videos up to 100 MB each (saved in this browser), or paste an HTTPS link";
    }

    const zone = document.createElement("div");
    zone.id = "media-dropzone";
    zone.className = "media-dropzone";
    zone.innerHTML = `
      <div class="media-dropzone-head">
        <span class="media-dropzone-title">Drop images or videos here (up to 100 MB each, up to 10 slides)</span>
        <div class="media-dropzone-actions">
          <button type="button" class="ghost small" id="media-choose-file">Choose file</button>
          <input id="p-carousel-files" type="file" accept="image/*,video/*" multiple hidden aria-label="Add carousel slides">
          <button type="button" class="ghost small" id="media-add-slides">Add carousel slides</button>
          <button type="button" class="ghost small" id="media-pick-lib" aria-expanded="false" aria-controls="media-lib-tray">Media library</button>
          <button type="button" class="ghost small" id="media-save-lib" hidden>Save to library</button>
          <a href="#calendar" class="ghost small" id="composer-ig-grid-toggle" data-ig-jump="composer">Feed preview in Calendar</a>
        </div>
      </div>
    `;
    fileEl.before(zone);
    fileEl.classList.add("sr-file");
    zone.appendChild(fileEl);
    const chooseBtn = $("media-choose-file");
    if (chooseBtn) chooseBtn.addEventListener("click", () => fileEl.click());

    const quotaBar = document.createElement("div");
    quotaBar.id = "composer-media-quota";
    quotaBar.className = "media-quota-bar";
    quotaBar.dataset.mediaQuota = "composer";
    quotaBar.setAttribute("role", "status");
    quotaBar.setAttribute("aria-live", "polite");
    quotaBar.innerHTML = '<span data-quota-label>Saved in this browser · <b>0 B</b> used</span><progress max="100" value="0" aria-label="Browser media storage used" hidden></progress>';
    zone.appendChild(quotaBar);
    const deviceState = document.createElement("span");
    deviceState.id = "composer-attachment-state";
    deviceState.className = "hintline";
    deviceState.setAttribute("role", "status");
    zone.after(deviceState);

    const strip = document.createElement("div");
    strip.id = "carousel-strip";
    strip.className = "carousel-strip";
    strip.hidden = true;
    zone.appendChild(strip);

    const tray = document.createElement("div");
    tray.id = "media-lib-tray";
    tray.className = "media-lib-tray";
    tray.hidden = true;
    zone.appendChild(tray);

    // Optional download original button next to #remove-media for full OPFS/IDB files
    const removeBtn = $("remove-media");
    if (removeBtn && !$("media-download-original")) {
      const dlBtn = document.createElement("button");
      dlBtn.type = "button";
      dlBtn.id = "media-download-original";
      dlBtn.className = "plain";
      dlBtn.hidden = true;
      dlBtn.textContent = "Download original";
      removeBtn.before(dlBtn);
      dlBtn.addEventListener("click", () => {
        const cur = slides[activeIdx] || slides[0];
        if (cur?.originalCheckPending) return;
        if (cur?.originalUnavailable)
          return notify("The original file isn't saved in this browser. The saved preview is not the original.");
        if (cur) void downloadFullAsset(cur.assetId, cur.src, cur.name);
      });
    }

    // Capture-phase interception on #p-media-file lifts app.js's legacy 1.5 MB limit to 100 MB via OPFS/IDB
    zone.addEventListener("change", e => {
      if (e.target !== fileEl) return;
      const files = fileEl.files ? [...fileEl.files] : [];
      if (!files.length) return;
      e.stopImmediatePropagation();
      e.stopPropagation();
      fileEl.value = "";
      void addFiles(files, false);
    }, true);

    // Drag & drop events
    zone.addEventListener("dragover", e => {
      e.preventDefault();
      zone.classList.add("is-dragover");
    });
    zone.addEventListener("dragleave", e => {
      if (!zone.contains(e.relatedTarget)) zone.classList.remove("is-dragover");
    });
    zone.addEventListener("drop", e => {
      e.preventDefault();
      zone.classList.remove("is-dragover");
      const files = e.dataTransfer?.files;
      if (files && files.length) {
        void addFiles(files, slides.length > 0 || Boolean($("p-media")?.value.trim()));
      }
    });

    // Multi-slide picker
    $("media-add-slides").addEventListener("click", () => $("p-carousel-files").click());
    $("p-carousel-files").addEventListener("change", e => {
      const files = e.target.files;
      if (files && files.length) void addFiles(files, true);
      e.target.value = "";
    });

    // Save current media to reusable library (stores light metadata + <= 120 KB thumb, binary stays in OPFS/IDB)
    $("media-save-lib").addEventListener("click", () => {
      const fallbackName = typeof localMediaName === "string" && localMediaName
        ? localMediaName
        : "Saved media " + new Date().toLocaleDateString("en");
      const mediaVal = $("p-media")?.value.trim() || "";
      const current = slides[activeIdx] || (mediaVal ? {
        id: uid(),
        assetId: "",
        name: fallbackName,
        src: mediaVal,
        thumbSrc: mediaVal,
        kind: kindOf(mediaVal),
        mime: "",
        size: 0,
        storage: ""
      } : null);
      if (!current) return;
      const lib = loadLibrary();
      const thumbOrSrc = current.thumbSrc || current.src;
      if (lib.some(x => (current.assetId && x.assetId === current.assetId) || x.src === thumbOrSrc)) {
        notify("Already in your library");
        return;
      }
      lib.unshift({
        id: uid(),
        assetId: current.assetId || "",
        name: current.name,
        src: thumbOrSrc,
        thumbSrc: thumbOrSrc,
        kind: current.kind,
        mime: current.mime || "",
        size: Number(current.size) || 0,
        width: Number(current.width) || 0,
        height: Number(current.height) || 0,
        duration: Number(current.duration) || 0,
        storage: current.storage || "",
        savedAt: new Date().toISOString()
      });
      if (saveLibrary(lib)) {
        renderMediaLibraryTray();
        renderLibrarySectionAssets();
        void updateQuotaBars();
        notify("Saved to your library");
      }
    });

    // Toggle library tray
    $("media-pick-lib").addEventListener("click", () => {
      const nextHidden = !tray.hidden;
      tray.hidden = nextHidden;
      $("media-pick-lib").setAttribute("aria-expanded", String(!nextHidden));
      if (!nextHidden) renderMediaLibraryTray();
    });

    // Slide strip actions
    strip.addEventListener("click", e => {
      if (e.target.closest("[data-slide-select], [data-slide-move], [data-slide-del]") && waitForDeviceAttachment()) return;
      const sel = e.target.closest("[data-slide-select]");
      if (sel) {
        activeIdx = Number(sel.dataset.slideSelect) || 0;
        renderCarouselStrip();
        if (typeof renderPreview === "function") renderPreview();
        syncAttachedMediaNote();
        void enhancePreviewMedia();
        void persistDraftSlides();
        scheduleGridRefresh();
        return;
      }
      const mv = e.target.closest("[data-slide-move]");
      if (mv) {
        const [iStr, dStr] = mv.dataset.slideMove.split(":");
        const i = Number(iStr);
        const j = i + Number(dStr);
        if (j >= 0 && j < slides.length) {
          const previousPrimary = previousDraftPrimaryMedia();
          const tmp = slides[i];
          slides[i] = slides[j];
          slides[j] = tmp;
          activeIdx = j;
          syncPrimaryMedia({previousPrimary});
        }
        return;
      }
      const del = e.target.closest("[data-slide-del]");
      if (del) {
        const i = Number(del.dataset.slideDel);
        const previousPrimary = previousDraftPrimaryMedia();
        slides.splice(i, 1);
        if (activeIdx >= slides.length) activeIdx = Math.max(0, slides.length - 1);
        if (!slides.length && $("p-media")) $("p-media").value = "";
        syncPrimaryMedia({previousPrimary});
      }
    });

    // Opening from Compose is a picker, not a second way to silently replace a draft.
    let trayBusy = false;
    tray.addEventListener("click", async e => {
      const useBtn = e.target.closest("[data-lib-use]");
      const addBtn = e.target.closest("[data-lib-add]");
      const delBtn = e.target.closest("[data-lib-del]");
      const target = useBtn || addBtn;
      if (trayBusy || tray.hidden || currentSection !== "composer") return;
      if (delBtn) {
        await removeLibraryItem(delBtn.dataset.libDel);
        return;
      }
      if (!target || addPostBusy || storageRecoveryPending || waitForDeviceAttachment()) return;
      if (typeof activeComposerTeamVideo === "function" && activeComposerTeamVideo())
        return notify("Remove the private Team video before using a different attachment.");
      const active = () => currentSection === "composer" && !tray.hidden && $("s-composer").classList.contains("active");
      const sameDraft = () => JSON.stringify([editId, mediaRevision, collectComposerDraft(),
        slides.map(slide => [slide.id, slide.src, slide.assetId])]);
      trayBusy = true;
      try {
        const mediaInput = $("p-media");
        const session = backend.token;
        const checkPersonal = !editId && !$("p-workspace").value;
        const personal = checkPersonal ? readPersonalDraftRaw() : null;
        const library = localStorage.getItem(LIB_KEY);
        if (checkPersonal && (personalDraftConflict || personal !== personalDraftBase)) {
          return notify("Open the latest Personal draft before changing its media.");
        }
        const item = loadLibrary().find(x => x.id === (useBtn?.dataset.libUse || addBtn?.dataset.libAdd));
        if (!item) return notify("This file is no longer in your library.");
        const original = sameDraft();
        const stillCurrent = () => active() && backend.token === session && !addPostBusy && !savingDeviceAttachment
          && !storageRecoveryPending && sameDraft() === original
          && localStorage.getItem(LIB_KEY) === library
          && (!checkPersonal || (!personalDraftConflict && readPersonalDraftRaw() === personal));
        const changed = () => notify("The draft or library changed. No attachments changed.");
        const count = slides.length || Number(!!(mediaInput.value.trim() || collectComposerDraft().mediaDropped));
        if (addBtn && count >= MAX_SLIDES) return notify("Carousels can hold up to " + MAX_SLIDES + " slides");
        if (useBtn && count && !await askConfirm(
          "Replace " + (count > 1 ? "all " + count + " slides" : "the current attachment") + " with " + item.name +
          "? The caption and destinations stay the same.", {safeDefault:true,okLabel:"Replace media"})) return;
        if (!stillCurrent()) return changed();
        const slide = await slideFromLibraryItem(item);
        if (!stillCurrent()) return changed();
        if (item.assetId && !slide.blobUrl) return notify("Original unavailable. Upload the file again before attaching it.");
        const next = addBtn ? [...slides] : [];
        if (addBtn && !next.length && mediaInput.value.trim()) {
          const src = mediaInput.value.trim();
          next.push({id:uid(), assetId:"", name:"Slide 1", src, thumbSrc:src, blobUrl:"",
            kind:kindOf(src), mime:"", size:0, storage:""});
        }
        next.push(slide);
        const previousPrimary = previousDraftPrimaryMedia();
        draftRestoreGeneration++;
        slides = next;
        activeIdx = slides.length - 1;
        if (useBtn && count > 1 && $("p-type").value === "carousel") {
          notify("Media replaced. Add another slide or choose a different post type.");
        } else {
          notify(addBtn ? "Added slide from your library" : "Attached from your library");
        }
        const persisted = await syncPrimaryMedia({requireSavedDraft:true,previousPrimary});
        if (checkPersonal && persisted !== true && active() && slides === next) {
          notify("The attachment could not be saved. Keep this tab open until you add the draft to Queue.");
        }
      } catch {
        notify("Could not attach this file. Check your browser storage and try again.");
      } finally {
        trayBusy = false;
        if (active() && target.isConnected && !target.hidden) target.focus({preventScroll:true});
      }
    });

    // Keep slides in sync when URL changes via native input
    $("p-media")?.addEventListener("input", () => {
      const val = $("p-media").value.trim();
      if (!val) {
        slides = [];
        activeIdx = 0;
      } else if (slides.length <= 1) {
        slides = [{
          id: uid(),
          assetId: "",
          name: "Media",
          src: val,
          thumbSrc: val,
          blobUrl: "",
          kind: kindOf(val),
          mime: "",
          size: 0,
          storage: ""
        }];
        activeIdx = 0;
      } else {
        slides[0].src = val;
        slides[0].thumbSrc = val;
        slides[0].assetId = "";
        slides[0].blobUrl = "";
        slides[0].originalCheckPending = false;
        slides[0].originalUnavailable = false;
        slides[0].kind = kindOf(val);
      }
      renderCarouselStrip();
      syncAttachedMediaNote();
      void persistDraftSlides();
      scheduleGridRefresh();
    });

    // Keep attached-media note & preview video/image upgrade synced after app.js renderPreview() runs
    const pvBody = $("pv-body");
    if (pvBody && typeof MutationObserver === "function") {
      new MutationObserver(() => {
        if (!slides.length) return;
        syncAttachedMediaNote();
        void enhancePreviewMedia();
      }).observe(pvBody, { childList: true });
    }

    // Keep open 3x3 grids live when Composer text/date/platform/type change
    const composerSec = $("s-composer");
    if (composerSec) {
      composerSec.addEventListener("input", scheduleGridRefresh);
      composerSec.addEventListener("change", scheduleGridRefresh);
    }

    // Keep open 3x3 grids live when Queue posts list updates
    const postsEl = $("posts");
    if (postsEl && typeof MutationObserver === "function") {
      new MutationObserver(scheduleGridRefresh).observe(postsEl, { childList: true });
    }
  }

  // ---- Library Section Saved Media Assets ----
  const PHOTO_COPY_BYTES = 20 * 1024 * 1024;
  const ROTATION_LABELS = ["Original orientation", "90° right", "180°", "90° left"];
  const PHOTO_COPY_TYPES = new Set(["image/png", "image/jpeg"]);

  function canRotateLibraryPhoto(item) {
    return item?.kind === "image" && !!item.assetId && PHOTO_COPY_TYPES.has(item.mime);
  }

  const boundedPhotoSize = (width, height) =>
    width > 0 && height > 0 && width <= 4096 && height <= 4096 && width * height <= 16000000;

  // Bound decode cost from the actual file header, rather than from Library
  // thumbnail metadata. APNG is not a still photo and must not be flattened.
  async function readPhotoDimensions(blob) {
    const view = new DataView(await blob.arrayBuffer());
    const size = view.byteLength;
    if (blob.type === "image/png" && size >= 33 && view.getUint32(0) === 0x89504e47
      && view.getUint32(4) === 0x0d0a1a0a && view.getUint32(8) === 13 && view.getUint32(12) === 0x49484452) {
      let hasPixels = false;
      for (let at = 8; at + 12 <= size;) {
        const length = view.getUint32(at);
        const type = view.getUint32(at + 4);
        const end = at + 12 + length;
        if (end > size) return null;
        if ([0x6163544c, 0x6663544c, 0x66644154].includes(type)) return null; // APNG
        if (type === 0x49444154) hasPixels = true;
        if (type === 0x49454e44) return hasPixels ? [view.getUint32(16), view.getUint32(20)] : null;
        at = end;
      }
    }
    if (blob.type !== "image/jpeg" || size < 4 || view.getUint16(0) !== 0xffd8) return null;
    for (let at = 2; at + 1 < size;) {
      if (view.getUint8(at++) !== 0xff) return null;
      while (at < size && view.getUint8(at) === 0xff) at++;
      if (at >= size) return null;
      const marker = view.getUint8(at++);
      if (marker === 0xd9 || marker === 0xda) return null;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (at + 2 > size) return null;
      const length = view.getUint16(at);
      if (length < 2 || at + length > size) return null;
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return length >= 8 ? [view.getUint16(at + 5), view.getUint16(at + 3)] : null;
      }
      at += length;
    }
    return null;
  }

  function drawPhotoRotation(canvas, bitmap, turn, maxEdge = Infinity) {
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));
    canvas.width = turn % 2 ? height : width;
    canvas.height = turn % 2 ? width : height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Image preview unavailable");
    if (turn === 1) ctx.setTransform(0, 1, -1, 0, height, 0);
    if (turn === 2) ctx.setTransform(-1, 0, 0, -1, width, height);
    if (turn === 3) ctx.setTransform(0, -1, 1, 0, 0, width);
    ctx.drawImage(bitmap, 0, 0, width, height);
  }

  function readLibrarySnapshot() {
    try {
      if (storageRecoveryPending || localStorage.getItem("sm-save-marker") !== null) return null;
      const raw = localStorage.getItem(LIB_KEY);
      const rows = JSON.parse(raw ?? "[]");
      return Array.isArray(rows) ? { raw, rows } : null;
    } catch { return null; }
  }

  function mountLibraryPhotoEditor(box) {
    const dialog = document.createElement("dialog");
    dialog.className = "employee-dialog";
    dialog.setAttribute("aria-labelledby", "lib-photo-rotation-title");
    dialog.setAttribute("aria-describedby", "lib-photo-rotation-help");
    dialog.innerHTML = `
      <div class="employee-form">
        <header>
          <h2 class="sheet-title" id="lib-photo-rotation-title">Rotate photo</h2>
          <p class="hintline" id="lib-photo-rotation-help">Save a separate PNG copy. Your original stays in Library.</p>
        </header>
        <p class="library-text" id="lib-photo-rotation-name"></p>
        <canvas class="library-photo-rotation-preview" hidden role="img" aria-label="Photo preview"></canvas>
        <p class="hintline" id="lib-photo-rotation-status" role="status"></p>
        <div class="row">
          <button class="ghost" type="button" data-photo-turn="-1" disabled>Rotate left</button>
          <button class="ghost" type="button" data-photo-turn="1" disabled>Rotate right</button>
        </div>
        <div class="ask-actions">
          <button class="ghost" type="button" data-photo-cancel>Cancel</button>
          <button class="btn" type="button" data-photo-save disabled>Save rotated copy</button>
        </div>
      </div>`;
    box.append(dialog);
    const canvas = dialog.querySelector("canvas"), state = $("lib-photo-rotation-status");
    const cancel = dialog.querySelector("[data-photo-cancel]"), save = dialog.querySelector("[data-photo-save]");
    const controls = [...dialog.querySelectorAll("[data-photo-turn]")];
    let current = null;
    const paint = message => {
      controls.forEach(button => { button.disabled = !current?.bitmap || current.saving; });
      save.disabled = !current?.bitmap || current.saving || !!current.savedId || !current.turn;
      state.textContent = message;
    };
    const active = view => current === view && dialog.open && currentSection === "library"
      && authEpoch === view.auth && localOwnerScope() === view.owner;
    const currentLibrary = view => {
      const snapshot = active(view) && readLibrarySnapshot();
      const matches = snapshot?.rows?.filter(row => row?.id === view.id);
      return matches?.length === 1 && JSON.stringify(matches[0]) === view.source ? snapshot : null;
    };
    const details = view => view.turn % 2
      ? ROTATION_LABELS[view.turn] + " · " + view.bitmap.height + " × " + view.bitmap.width + " pixels"
      : ROTATION_LABELS[view.turn] + " · " + view.bitmap.width + " × " + view.bitmap.height + " pixels";
    const paintPreview = view => {
      drawPhotoRotation(canvas, view.bitmap, view.turn, 640);
      const label = details(view);
      canvas.setAttribute("aria-label", "Photo preview · " + label);
      canvas.hidden = false;
      paint(label);
    };
    const focusCard = (attr, id) => [...box.querySelectorAll("[" + attr + "]")].find(button =>
      button.getAttribute(attr) === id && !button.closest(".media-lib-card")?.hidden);
    cancel.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
      const previous = current;
      current = null;
      previous?.bitmap?.close();
      canvas.width = canvas.height = 0;
      canvas.hidden = true;
      if (currentSection === "library")
        (focusCard("data-lib-compose", previous?.savedId) || focusCard("data-lib-rotate", previous?.id) || $("lib-search"))?.focus();
    });
    const closeOnLeave = () => {
      if (dialog.open && currentSection !== "library") dialog.close();
    };
    window.addEventListener("popstate", closeOnLeave);
    window.addEventListener("hashchange", closeOnLeave);
    window.addEventListener("storage", e => {
      if (dialog.open && (e.key === null || e.key === "sm-local-owner" || e.key === "sm-backend")) dialog.close();
    });

    for (const button of controls) button.addEventListener("click", () => {
      if (!current?.bitmap || current.saving) return;
      current.turn = (current.turn + Number(button.dataset.photoTurn) + 4) % 4;
      try { paintPreview(current); }
      catch {
        current.bitmap.close();
        current.bitmap = null;
        canvas.hidden = true;
        paint("Could not preview that rotation. Try another photo.");
      }
    });

    save.addEventListener("click", async () => {
      const view = current;
      if (!view?.bitmap || !view.turn || view.saving || view.savedId) return;
      const stale = "The original or library changed. Close this editor and reopen the photo.";
      const storageError = "Could not save the copy in browser storage. Your original is unchanged.";
      let snapshot = currentLibrary(view);
      if (!snapshot) return paint(stale);
      if (snapshot.rows.length >= MAX_LIBRARY_ITEMS) return paint("The Library is full. Remove an item before saving a copy.");
      view.saving = true;
      paint("Saving rotated copy…");
      let stored = null, committed = false, error = "";
      const explain = message => { error = message; throw new Error(message); };
      const output = document.createElement("canvas");
      try {
        drawPhotoRotation(output, view.bitmap, view.turn);
        const width = output.width, height = output.height;
        const pngThumb = canvas.toDataURL("image/png");
        const thumbSrc = pngThumb.length <= THUMB_MAX_CHARS ? pngThumb : canvasToJpegWithinLimit(canvas, THUMB_MAX_CHARS);
        if (!/^data:image\/(?:png|jpeg);base64,/.test(thumbSrc))
          explain("Could not prepare a preview. Try a smaller photo.");
        const encoded = await new Promise(resolve => output.toBlob(resolve, "image/png"));
        if (!active(view)) return;
        if (!encoded || encoded.type !== "image/png" || !encoded.size || encoded.size > MAX_BYTES)
          explain("Could not encode a PNG within the Library file limit. Try a smaller photo.");
        if (!currentLibrary(view)) explain(stale);
        const stem = view.name.replace(/\.[^.]*$/, "").trim().slice(0, 90) || "photo";
        const name = stem + "-rotated-" + view.turn * 90 + ".png";
        const file = new File([encoded], name, {type:"image/png"});
        stored = await storeBinaryAsset(file, {name, kind:"image", width, height, thumbSrc});
        if (!active(view)) return;
        if (!stored.metadataSaved) explain(storageError);
        snapshot = currentLibrary(view);
        if (!snapshot || localStorage.getItem(LIB_KEY) !== snapshot.raw) explain(stale);
        if (snapshot.rows.length >= MAX_LIBRARY_ITEMS) explain("The Library is full. Your original is unchanged.");
        const item = compactLibraryItem({name, src:thumbSrc, assetId:stored.assetId, kind:"image",
          mime:file.type, size:file.size, width, height, storage:stored.storage});
        const nextLibJson = JSON.stringify([item, ...snapshot.rows]);
        try {
          localStorage.setItem(LIB_KEY, nextLibJson);
          window.recordBackupBaseline?.(LIB_KEY, nextLibJson);
        }
        catch { explain(storageError); }
        committed = true;
        view.savedId = item.id;
        renderMediaLibraryTray();
        renderLibrarySectionAssets();
        renderLibrary();
        void updateQuotaBars();
        dialog.close();
        notify("Rotated copy saved. The original is unchanged.");
      } catch {
        error = committed ? "Copy saved. Reopen Library to see it." : (error || storageError);
      } finally {
        output.width = output.height = 0;
        if (stored && !committed) {
          if (stored.metadataSaved) void deleteAssetBinary(stored.assetId);
          else {
            revokeObjectUrl(stored.assetId);
            if (stored.storage === "opfs") void deleteOpfsBlob(stored.assetId + ".bin");
          }
        }
        view.saving = false;
        if (active(view)) paint(error || details(view));
      }
    });

    return async id => {
      if (dialog.open || current || currentSection !== "library") return;
      const snapshot = readLibrarySnapshot();
      const items = snapshot?.rows.filter(row => row?.id === id) || [];
      const item = items.length === 1 ? items[0] : null;
      if (!canRotateLibraryPhoto(item)) return notify("This photo is not available for rotation.");
      const view = {id, source:JSON.stringify(item), name:String(item.name || "Saved photo"),
        auth:authEpoch, owner:localOwnerScope(), turn:0, bitmap:null, saving:false};
      current = view;
      $("lib-photo-rotation-name").textContent = view.name;
      paint("Opening the original photo…");
      dialog.showModal();
      cancel.focus();
      let bitmap = null;
      try {
        const original = await resolveAssetBlob(item.assetId);
        if (!active(view)) return;
        if (!original) return paint("The original isn't saved in this browser. A preview cannot be used in its place.");
        if (original.type !== item.mime || !original.size || original.size > PHOTO_COPY_BYTES)
          return paint("Choose a saved PNG or JPEG of up to 20 MB.");
        const bounds = await readPhotoDimensions(original);
        if (!active(view)) return;
        if (!bounds) return paint("Choose a static PNG or JPEG. Animated or damaged files cannot be rotated here.");
        if (!boundedPhotoSize(...bounds))
          return paint("Choose a photo up to 4,096 pixels per side and 16 million pixels in total.");
        bitmap = await createImageBitmap(original, {imageOrientation:"from-image"});
        if (!active(view)) return;
        if (!boundedPhotoSize(bitmap.width, bitmap.height)) return paint("That photo is too large to rotate safely here.");
        if (!currentLibrary(view)) return paint("The original changed. Close this editor and reopen the photo.");
        view.bitmap = bitmap;
        bitmap = null;
        paintPreview(view);
      } catch {
        if (active(view)) {
          view.bitmap?.close();
          view.bitmap = null;
          canvas.hidden = true;
          paint("Could not open the original photo. Try another PNG or JPEG.");
        }
      } finally {
        bitmap?.close();
      }
    };
  }

  function mountLibrarySectionAssets() {
    const libSec = $("s-library");
    if (!libSec || $("lib-media-assets")) return;

    const box = document.createElement("div");
    box.className = "lib-device-inventory";
    box.setAttribute("aria-labelledby", "lib-device-title");
    box.innerHTML = `
      <div class="mod-card-head">
        <div>
          <h2 id="lib-device-title">Saved media on this device</h2>
          <p class="hintline">Reusable Compose attachments. Files stay in this browser, up to 100 MB each.</p>
        </div>
        <div>
          <input id="lib-upload-input" type="file" accept="image/*,video/*" multiple hidden aria-label="Upload media to library">
          <button type="button" class="ghost small" id="lib-upload-btn">Upload to device</button>
        </div>
      </div>
      <div class="media-quota-bar mb3" data-media-quota="library" role="status" aria-live="polite">
        <span data-quota-label>Saved in this browser · <b>0 B</b> used</span>
        <progress max="100" value="0" aria-label="Browser media storage used" hidden></progress>
      </div>
      <div id="lib-carousel-controls" class="mod-card mb3" aria-labelledby="lib-carousel-title" hidden>
        <h3 id="lib-carousel-title">Build a carousel</h3>
        <p class="hintline">Select 2–10 saved images in the order you want them. Review and reorder in your Personal draft.</p>
        <p class="hintline" id="lib-carousel-count" role="status"></p>
        <ol id="lib-carousel-order" class="desc library-text" hidden></ol>
        <div class="row mt2">
          <button id="lib-carousel-to-compose" type="button" class="ghost" disabled>Open carousel in Compose</button>
          <button id="lib-carousel-clear" type="button" class="ghost" disabled>Clear selection</button>
        </div>
        <p class="hintline mt2 library-text" id="lib-carousel-state" role="status"></p>
      </div>
      <div id="lib-media-assets"></div>
    `;
    const savedSearch = $("lib-search")?.closest(".toolbar");
    if (savedSearch) savedSearch.after(box);
    else libSec.appendChild(box);

    $("lib-upload-btn").addEventListener("click", () => $("lib-upload-input").click());
    $("lib-upload-input").addEventListener("change", async e => {
      const files = [...(e.target.files || [])];
      e.target.value = "";
      if (!files.length) return;
      const available = Math.max(0, MAX_LIBRARY_ITEMS - loadLibrary().length);
      if (files.length > available) {
        notify(available
          ? "The Library has room for "+available+" more "+(available===1?"item":"items")+". Choose fewer files or remove an item. Nothing was added."
          : libraryFull);
        return;
      }
      const incoming = [];
      for (const f of files) {
        const item = await ingestMediaFile(f, { isMultiSlide: false, requireSaved: true });
        if (item) {
          incoming.unshift({
            id: uid(),
            assetId: item.assetId,
            name: item.name,
            src: item.thumbSrc,
            thumbSrc: item.thumbSrc,
            kind: item.kind,
            mime: item.mime,
            size: item.size,
            width: item.width,
            height: item.height,
            duration: item.duration,
            storage: item.storage,
            savedAt: new Date().toISOString()
          });
        }
      }
      if (!incoming.length) return;
      const freshLib = [...incoming, ...loadLibrary()];
      if (saveLibrary(freshLib)) {
        renderLibrarySectionAssets();
        renderMediaLibraryTray();
        void updateQuotaBars();
        notify("Saved " + incoming.length + (incoming.length === 1 ? " file" : " files") + " to your library");
      } else {
        for (const item of incoming) {
          if (item?.assetId && !isAssetReferencedElsewhere(item.assetId, item.id)) {
            await deleteAssetBinary(item.assetId);
          }
        }
      }
    });

    const rotatePhoto = mountLibraryPhotoEditor(box);
    box.addEventListener("click", async e => {
      const rotate = e.target.closest("[data-lib-rotate]");
      if (rotate) { await rotatePhoto(rotate.dataset.libRotate); return; }
      const select = e.target.closest("[data-lib-select]");
      if (select && !libraryCarouselBusy) {
        const id = select.dataset.libSelect;
        if (libraryCarouselSelection.has(id)) libraryCarouselSelection.delete(id);
        else if (libraryCarouselSelection.size < MAX_SLIDES) libraryCarouselSelection.add(id);
        else {
          $("lib-carousel-state").textContent = "A carousel can hold up to " + MAX_SLIDES + " images. Deselect one before adding another.";
          return;
        }
        $("lib-carousel-state").textContent = "";
        paintLibraryCarousel();
        return;
      }
      if (e.target.closest("#lib-carousel-clear") && !libraryCarouselBusy) {
        libraryCarouselSelection.clear();
        $("lib-carousel-state").textContent = "";
        paintLibraryCarousel();
        $("lib-media-assets").querySelector("[data-lib-select]")?.focus();
        return;
      }
      if (e.target.closest("#lib-carousel-to-compose")) {
        await openLibraryCarousel();
        return;
      }
      const useBtn = e.target.closest("[data-lib-compose]");
      const dlBtn = e.target.closest("[data-lib-dl]");
      const delBtn = e.target.closest("[data-lib-del]");
      const lib = loadLibrary();
      if (useBtn) {
        if (waitForDeviceAttachment()) return;
        if (typeof needsWorkspaceSetup === "function" && needsWorkspaceSetup("composer")) {
          if (typeof openSection === "function") openSection("composer");
          return;
        }
        if ((typeof editId !== "undefined" && editId) || (typeof addPostBusy !== "undefined" && addPostBusy)) {
          notify("Finish or cancel the current post edit before attaching a Library file.");
          return;
        }
        if (typeof personalDraftConflict !== "undefined" && personalDraftConflict) {
          notify("Resolve the saved Composer draft conflict before replacing its media.");
          return;
        }
        if ($("p-workspace")?.value) {
          notify("Switch the Composer to Personal before attaching a local browser Library file.");
          return;
        }
        const item = lib.find(x => x.id === useBtn.dataset.libCompose);
        if (!item || useBtn.disabled) return;
        useBtn.disabled = true;
        try {
          if (isEditingQueuedPost()) {
            const okEdit = typeof askConfirm === "function"
              ? await askConfirm("You are currently editing a saved post in Compose. Replace its media with this library file?", { safeDefault: true })
              : true;
            if (!okEdit) return;
          } else if ((slides.length || $("p-media")?.value.trim()) &&
              !(await askConfirm("Replace the current attachment or slides in Compose with this file? Your caption will stay unchanged.", { safeDefault: true }))) return;
          const slide = await slideFromLibraryItem(item);
          if (item.assetId && !slide.blobUrl) {
            notify("The original saved file is unavailable on this device. Re-upload it before attaching.");
            return;
          }
          if (waitForDeviceAttachment() || (typeof editId !== "undefined" && editId) || $("p-workspace")?.value) return;
          const previousPrimary = previousDraftPrimaryMedia();
          slides = [slide];
          activeIdx = 0;
          syncPrimaryMedia({previousPrimary});
          if (typeof openSection === "function") openSection("composer");
          notify("Attached in Compose");
        } finally {
          useBtn.disabled = false;
        }
      } else if (dlBtn) {
        const item = lib.find(x => x.id === dlBtn.dataset.libDl);
        if (item) await downloadFullAsset(item.assetId, item.src, item.name);
      } else if (delBtn) {
        await removeLibraryItem(delBtn.dataset.libDel);
      }
    });

    renderLibrarySectionAssets();
  }

  // ---- Social accounts: the one editor for adding a browser draft identity ----
  function mountAccountEditor() {
    const sec = $("s-accounts");
    if (!sec || $("quick-account-form")) return;
    const opener = $("add-account-btn");
    const sampleNote = $("account-sample-note");
    if (!opener || !sampleNote) return;

    const dialog = document.createElement("dialog");
    dialog.id = "account-add-dialog";
    dialog.className = "employee-dialog";
    dialog.setAttribute("aria-labelledby", "account-add-title");
    const band = document.createElement("form");
    band.id = "quick-account-form";
    band.className = "employee-form account-editor";
    band.noValidate = true;
    const opts = PLATFORM_DEFS.map(d => `<option value="${escH(d.name)}">${escH(d.name)}</option>`).join("");
    band.innerHTML = `
      <h2 class="sectitle" id="account-add-title">Add account</h2>
      <p class="meta-text">Save a handle for drafts in this browser. Use Connections for publishing access.</p>
      <div class="account-editor-fields">
        <div>
          <label class="flabel" for="qa-platform">Platform</label>
          <select id="qa-platform" required autofocus><option value="">Choose platform</option>${opts}</select>
        </div>
        <div>
          <label class="flabel" for="qa-handle">Handle or username</label>
          <input id="qa-handle" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="@yourbrand" required>
        </div>
        <div>
          <label class="flabel" for="qa-url">Profile URL (optional)</label>
          <input id="qa-url" type="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://...">
        </div>
      </div>
      <p class="meta-text" role="status" id="qa-save-status" hidden></p>
      <div class="employee-form-actions">
        <button type="submit" class="btn">Save account</button>
        <button type="button" class="ghost" id="account-add-cancel">Cancel</button>
      </div>
    `;
    dialog.append(band);
    sec.append(dialog);

    // Sample cleanup remains available only for legacy accounts, not in Add account.
    const clearSamples = document.createElement("button");
    clearSamples.type = "button";
    clearSamples.id = "qa-clear-samples";
    clearSamples.className = "plain";
    clearSamples.textContent = "Remove sample accounts";
    sampleNote.after(clearSamples);
    const syncSamples = () => { clearSamples.hidden = sampleNote.hidden; };
    syncSamples();
    new MutationObserver(syncSamples).observe(sampleNote, { attributes: true, attributeFilter: ["hidden"] });

    const status = $("qa-save-status");
    let accountListAtOpen,returnToAccountEditorOpener=null;
    const clearStatus = () => { status.textContent = ""; status.hidden = true; };
    band.addEventListener("input", clearStatus);
    const report = (message, field) => {
      status.hidden = false;
      status.textContent = message;
      if (field) $(field).focus();
    };
    const platforms = PLATFORM_DEFS.map(def => def.name);
    function openAccountEditor(trigger,platform="") {
      if (dialog.open) return;
      band.reset();
      clearStatus();
      accountListAtOpen = browserAccountListBase;
      returnToAccountEditorOpener = trigger;
      const preselected = platforms.includes(platform);
      if (preselected) $("qa-platform").value = platform;
      dialog.showModal();
      if (preselected) $("qa-handle").focus();
    }
    opener.addEventListener("click", () => openAccountEditor(opener));
    $("account-add-cancel").addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
      if (dialog.open) return;
      returnToAccountEditorOpener?.focus({preventScroll:true});
      returnToAccountEditorOpener = null;
    });

    // These are platform choices, not saved accounts or connected identities.
    const first = ["Facebook Page","Instagram","Google Business Profile","LinkedIn Profile","TikTok",
      "YouTube","Pinterest","Threads","Bluesky"].filter(name => platforms.includes(name));
    const remainder = platforms.filter(name => !first.includes(name));
    const catalogue = document.createElement("section");
    catalogue.className = "account-platforms";
    catalogue.setAttribute("aria-labelledby", "available-account-platforms");
    const choices = names => '<ul class="account-platform-options">' + names.map(name =>
      `<li><button type="button" class="ghost" data-account-platform="${escH(name)}"
      aria-label="Add ${escH(name)} account"><span>${escH(name)}</span><span aria-hidden="true">+</span></button></li>`).join("") + '</ul>';
    catalogue.innerHTML = `<h2 class="sectitle" id="available-account-platforms">Available platforms</h2>
      <p class="sub">Choose a platform to add an account for drafts. This does not connect it.</p>
      ${choices(first)}
      ${remainder.length ? `<details><summary>${remainder.length} more platforms</summary>${choices(remainder)}</details>` : ""}`;
    catalogue.addEventListener("click", e => {
      const button = e.target.closest("button[data-account-platform]");
      if (button) openAccountEditor(button,button.dataset.accountPlatform);
    });
    sec.append(catalogue);

    band.addEventListener("submit", e => {
      e.preventDefault();
      const plat = $("qa-platform").value.trim();
      const user = $("qa-handle").value.trim();
      const urlVal = $("qa-url").value.trim();
      const resolved = plat && resolvePlatform(plat);
      if (!resolved) return report("Choose a platform first.", "qa-platform");
      if (!window.validHandle29(user)) return report("Enter a handle like @yourbrand, not a link or bare @.", "qa-handle");
      if (PLATFORMS.some(p => basePlatform(p.name) === resolved && sameAccount(p.user, user))
          || connFor(resolved, user)) {
        return report("That account is already in your list.", "qa-handle");
      }
      if (PLATFORMS.length >= 100) return report("This browser has 100 accounts. Remove an unused account before adding another.");
      const url = safeUrl(urlVal);
      if (urlVal && (!/^https:\/\//i.test(urlVal) || !url.startsWith("https:") || url.length > 500 || !profileMatchesHandle(resolved, user, url))) {
        return report("Use the HTTPS profile link for this account or leave it blank.", "qa-url");
      }
      const def = PLATFORM_DEFS.find(d => d.name === resolved);
      const label = resolved + " — " + user.replace(/^@+/, "");
      const candidate = {
        name: label.length <= 120 ? label : resolved,
        user,
        url,
        color: def.color
      };
      if (!candidate.url) candidate.url = profileUrl(candidate) || "";
      // Do not expose an unsaved account in Compose or erase the operator's input.
      try {
        if (!writeBrowserAccountList([...PLATFORMS, candidate], accountListAtOpen)) {
          return report("The account list changed in another tab. Copy your entries before reloading.");
        }
      } catch {
        return report("Could not save this account. Check browser storage and try again. Your entries are still here.");
      }
      PLATFORMS.push(candidate);
      revealSavedAccount();
      renderConnect();
      refreshAccountDropdowns();
      returnToAccountEditorOpener = null;
      dialog.close();
      const details = [...$("accounts-list").querySelectorAll("button[data-connection-platform]")]
        .find(btn => btn.dataset.connectionPlatform === resolved && sameAccount(btn.dataset.connectionHandle, user));
      details?.focus();
      notify("Account saved in this browser. It is not connected to a provider.");
    });

    clearSamples.addEventListener("click", () => {
      if (typeof PLATFORMS === "undefined") return;
      const before = PLATFORMS.length;
      const kept = PLATFORMS.filter(p => !isUnconnectedStarterAccount(p));
      if (kept.length === before) {
        syncSamples();
        return notify("No sample accounts left to remove");
      }
      try {
        if (!writeBrowserAccountList(kept)) return notify("The account list changed. Reload before removing samples.");
      } catch {
        return notify("Could not remove sample accounts. Nothing changed.");
      }
      PLATFORMS.splice(0, PLATFORMS.length, ...kept);
      if (typeof renderAccounts === "function") renderAccounts();
      if (typeof renderConnect === "function") renderConnect();
      if (typeof refreshAccountDropdowns === "function") refreshAccountDropdowns();
      syncSamples();
      notify("Removed " + (before - kept.length) + " sample " + (before - kept.length === 1 ? "account" : "accounts"));
    });
  }

  // ---- Delegated Click Handlers (Preview Carousel Nav + IG 3x3 Grid Preview) ----
  document.addEventListener("click", e => {
    const prev = e.target.closest("[data-pv-slide-step]");
    if (prev) {
      if (!slides.length) return;
      const keepFocus = document.activeElement === prev;
      const delta = Number(prev.dataset.pvSlideStep) || 0;
      activeIdx = (activeIdx + delta + slides.length) % slides.length;
      renderCarouselStrip();
      if (typeof renderPreview === "function") renderPreview();
      if (keepFocus) $("pv-body")?.querySelector(`[data-pv-slide-step="${delta}"]`)?.focus({preventScroll:true});
      syncAttachedMediaNote();
      void enhancePreviewMedia();
      return;
    }
    const dot = e.target.closest("[data-pv-slide-dot]");
    if (dot) {
      const idx = Number(dot.dataset.pvSlideDot);
      if (idx >= 0 && idx < slides.length) {
        activeIdx = idx;
        renderCarouselStrip();
        if (typeof renderPreview === "function") renderPreview();
        syncAttachedMediaNote();
        void enhancePreviewMedia();
      }
      return;
    }

    const gridToggle = e.target.closest(".ig-grid-toggle");
    if (gridToggle) {
      toggleGridPanel(gridToggle);
      return;
    }

    const jump = e.target.closest("[data-ig-jump]");
    if (jump && typeof openSection === "function" && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      const fromCompose = jump.dataset.igJump === "composer";
      const requested = $(fromCompose ? "p-workspace" : "q-workspace")?.value || "personal";
      openSection("calendar");
      const scopeField = $("cal-workspace");
      const panel = $("cal-ig-grid-panel");
      const toggle = $("cal-ig-grid-toggle");
      if (!scopeField || !panel || !toggle) return;
      scopeField.value = [...scopeField.options].some(o => o.value === requested) ? requested : "personal";
      if (typeof renderCal === "function") renderCal();
      if (fromCompose) {
        gridWorkspace = gridScope();
        gridAccount = gridAccountKey($("p-platform")?.value || "", $("p-account")?.value);
        gridShowAll = false;
        selectedGridKey = "";
      }
      if (panel.hidden) toggleGridPanel(toggle); else renderIgGridPanel(panel);
      toggle.focus();
      return;
    }

    const moreBtn = e.target.closest("[data-ig-more]");
    if (moreBtn) {
      gridShowAll = !gridShowAll;
      refreshOpenGridPanels();
      return;
    }

    const swap = e.target.closest("[data-ig-swap]");
    if (swap) {
      void swapFeedDrafts(Number(swap.dataset.igSwap), Number($("ig-swap-target")?.value), $("ig-move-mode")?.value === "shift");
      return;
    }

    const tileBtn = e.target.closest("[data-ig-tile]");
    if (tileBtn) {
      const key = tileBtn.dataset.igTile || "";
      selectedGridKey = selectedGridKey === key ? "" : key;
      refreshOpenGridPanels();
      return;
    }

    const closeInsp = e.target.closest("[data-ig-close-inspector]");
    if (closeInsp) {
      const prior = selectedGridKey;
      selectedGridKey = "";
      renderIgGridPanel($("cal-ig-grid-panel"), '[data-ig-tile="' + prior + '"]');
      return;
    }

    const focusCompose = e.target.closest("[data-ig-focus-compose]");
    if (focusCompose) {
      if (typeof openSection === "function") openSection("composer");
      $("p-text")?.focus();
      return;
    }

    const editTileBtn = e.target.closest("[data-ig-edit-post]");
    const viewTileBtn = e.target.closest("[data-ig-view-post]");
    if (editTileBtn || viewTileBtn) {
      const id = Number((editTileBtn || viewTileBtn).dataset[editTileBtn ? "igEditPost" : "igViewPost"]);
      const post = getSavedPostsList().find(p => Number(p.id) === id && String(p.workspace_id || "personal") === gridScope());
      if (post && viewTileBtn && typeof viewPost === "function") viewPost(post);
      if (post && editTileBtn && typeof editPost === "function") void editPost(id);
    }
  });

  document.addEventListener("change", e => {
    if (e.target.matches("[data-ig-swap-target], [data-ig-mode]")) {
      updateFeedAction(e.target.closest("[data-ig-inspector]"), e.target.matches("[data-ig-mode]") ? e.target.value : "swap");
      return;
    }
    if (e.target.matches("[data-ig-account]")) {
      gridAccount = e.target.value;
      gridShowAll = false;
      selectedGridKey = "";
      renderIgGridPanel($("cal-ig-grid-panel"), "[data-ig-account]");
    }
    if (e.target.id === "cal-workspace") refreshOpenGridPanels();
  });

  // ---- Buffer & Postiz Creator Parity: Ideas Board, Posting Streak, Signatures & Auto-UTM ----
  const IDEAS_KEY = "sm-ideas";
  const MAX_IDEAS = 200;
  const IDEA_STAGES = [
    { id: "unassigned", label: "Unassigned" },
    { id: "todo", label: "To do" },
    { id: "in_progress", label: "In progress" },
    { id: "ready", label: "Ready" }
  ];
  const IDEA_STAGE_MAP = Object.fromEntries(IDEA_STAGES.map(s => [s.id, s]));

  const STREAK_GOAL_KEY = "sm-streak-goal";
  const DEFAULT_WEEKLY_GOAL = 3;
  const MIN_WEEKLY_GOAL = 1;
  const MAX_WEEKLY_GOAL = 50;

  const SIG_KEY = "sm-signatures";
  const MAX_SIGNATURES = 50;

  const UTM_SOURCE_SLUGS = {
    "Instagram": "instagram",
    "Facebook Page": "facebook",
    "Facebook Group": "facebook-group",
    "LinkedIn Profile": "linkedin",
    "LinkedIn Page": "linkedin-page",
    "YouTube": "youtube",
    "TikTok": "tiktok",
    "X (Twitter)": "x",
    "Threads": "threads",
    "Pinterest": "pinterest",
    "Snapchat": "snapchat",
    "WhatsApp Business": "whatsapp",
    "Telegram Channel": "telegram",
    "Discord": "discord",
    "Reddit": "reddit",
    "Google Business Profile": "google-business",
    "Bluesky": "bluesky",
    "Mastodon": "mastodon",
    "Tumblr": "tumblr"
  };

  let paritySeq = 0;
  const nextParityId = prefix =>
    prefix + Date.now().toString(36) + (++paritySeq).toString(36) + Math.random().toString(36).slice(2, 5);

  function availablePlatformNames() {
    if (typeof PLATFORM_DEFS !== "undefined" && Array.isArray(PLATFORM_DEFS) && PLATFORM_DEFS.length) {
      return PLATFORM_DEFS.map(d => d.name).filter(Boolean);
    }
    return [
      "Instagram",
      "LinkedIn Profile",
      "Facebook Page",
      "YouTube",
      "TikTok",
      "X (Twitter)",
      "Threads",
      "Bluesky",
      "Mastodon"
    ];
  }

  function platformOptionsMarkup(emptyLabel) {
    const names = availablePlatformNames();
    return `<option value="">${escH(emptyLabel)}</option>` +
      names.map(n => `<option value="${escH(n)}">${escH(n)}</option>`).join("");
  }

  function platformUtmSlug(name) {
    if (name && Object.hasOwn(UTM_SOURCE_SLUGS, name)) return UTM_SOURCE_SLUGS[name];
    return String(name || "social")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "social";
  }

  function isValidIsoDate(ds) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ds || ""))) return false;
    const d = new Date(ds + "T00:00:00Z");
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === ds;
  }

  function todayIso() {
    if (typeof karachiDate === "function") {
      try {
        const kd = karachiDate();
        if (isValidIsoDate(kd)) return kd;
      } catch {}
    }
    const now = new Date();
    return String(now.getFullYear()).padStart(4, "0") + "-" +
      String(now.getMonth() + 1).padStart(2, "0") + "-" +
      String(now.getDate()).padStart(2, "0");
  }

  function addDaysIso(ds, deltaDays) {
    if (!isValidIsoDate(ds)) return "";
    const parts = ds.split("-").map(Number);
    const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + deltaDays));
    if (Number.isNaN(dt.getTime())) return "";
    return dt.toISOString().slice(0, 10);
  }

  function shortDateLabel(ds) {
    if (!isValidIsoDate(ds)) return "";
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const parts = ds.split("-").map(Number);
    return (months[parts[1] - 1] || "") + " " + parts[2];
  }

  function syncComposerTextChange(textEl) {
    if (!textEl) return;
    textEl.dispatchEvent(new Event("input", { bubbles: true }));
    if (typeof updateCount === "function") updateCount();
    if (typeof renderPreview === "function") renderPreview();
    if (typeof saveComposerDraft === "function") saveComposerDraft();
    scheduleGridRefresh();
  }

  function notifyWithUndo(msg, undoFn) {
    if (typeof toast === "function") {
      toast(msg, typeof undoFn === "function" ? undoFn : undefined, "Undo");
    } else {
      notify(msg);
    }
  }

  // ---- 1. Buffer-Style Ideas Board (sm-ideas, mounted inside #s-library) ----
  function normalizeIdeaStage(raw) {
    const k = String(raw || "").trim().toLowerCase().replace(/[\s-]+/g, "_");
    if (Object.hasOwn(IDEA_STAGE_MAP, k)) return k;
    return "unassigned";
  }

  function loadIdeas() {
    try {
      const raw = JSON.parse(localStorage.getItem(IDEAS_KEY) || "[]");
      if (!Array.isArray(raw)) return [];
      return raw
        .filter(x => x && typeof x === "object" && typeof x.title === "string" && x.title.trim())
        .slice(0, MAX_IDEAS)
        .map(x => ({
          id: typeof x.id === "string" && x.id.trim() ? x.id.trim() : nextParityId("idea_"),
          title: x.title.trim().slice(0, 160),
          channel: typeof x.channel === "string" ? x.channel.trim().slice(0, 80) : "",
          notes: typeof x.notes === "string" ? x.notes.trim().slice(0, 2000) : "",
          stage: normalizeIdeaStage(x.stage),
          createdAt: typeof x.createdAt === "string" ? x.createdAt : new Date().toISOString(),
          updatedAt: typeof x.updatedAt === "string" ? x.updatedAt : new Date().toISOString()
        }));
    } catch {
      return [];
    }
  }

  function saveIdeas(list) {
    const clean = (Array.isArray(list) ? list : [])
      .filter(x => x && typeof x.title === "string" && x.title.trim())
      .slice(0, MAX_IDEAS)
      .map(x => ({
        id: x.id || nextParityId("idea_"),
        title: x.title.trim().slice(0, 160),
        channel: String(x.channel || "").trim().slice(0, 80),
        notes: String(x.notes || "").trim().slice(0, 2000),
        stage: normalizeIdeaStage(x.stage),
        createdAt: x.createdAt || new Date().toISOString(),
        updatedAt: x.updatedAt || new Date().toISOString()
      }));
    try {
      const raw = JSON.stringify(clean);
      localStorage.setItem(IDEAS_KEY, raw);
      if (typeof recordPersonalIdeaBackupBaseline === "function") recordPersonalIdeaBackupBaseline(raw);
      return true;
    } catch {
      notify("Browser storage is full. Delete an older idea or export a backup first.");
      return false;
    }
  }

  function ideaIsDuplicate(list, { title, channel, notes }, exceptId = "") {
    const compare = value => value.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();
    const key = compare(title), noteKey = compare(notes);
    return list.some(item => item.id !== exceptId && item.channel === channel
      && compare(item.title) === key && compare(item.notes) === noteKey);
  }

  // Use the Personal backup shape, but keep the original rows rather than
  // normalizing the entire list on edit. Unreadable data stays untouched.
  function editableIdeaSnapshot() {
    try {
      if (storageRecoveryPending || localStorage.getItem("sm-save-marker") !== null) return null;
      const raw = localStorage.getItem(IDEAS_KEY);
      const rows = JSON.parse(raw ?? "[]");
      if (!validatePersonalIdeasBackup(rows)) return null;
      return { raw, rows, owner: localStorage.getItem("sm-local-owner") };
    } catch { return null; }
  }

  function mountIdeaEditor(board) {
    const dialog = document.createElement("dialog");
    dialog.className = "employee-dialog";
    dialog.id = "idea-edit-dialog";
    dialog.setAttribute("aria-labelledby", "idea-edit-heading");
    dialog.innerHTML = `
      <form class="employee-form" novalidate>
        <h2 class="sheet-title" id="idea-edit-heading">Edit idea</h2>
        <div>
          <label class="flabel" for="idea-edit-title">Idea title</label>
          <input id="idea-edit-title" autocomplete="off" maxlength="160" required dir="auto" aria-describedby="idea-edit-title-error">
          <p class="employee-error" id="idea-edit-title-error" hidden></p>
        </div>
        <div>
          <label class="flabel" for="idea-edit-channel">Channel tag</label>
          <select id="idea-edit-channel">${platformOptionsMarkup("Any channel")}</select>
        </div>
        <div>
          <label class="flabel" for="idea-edit-notes">Notes</label>
          <textarea id="idea-edit-notes" maxlength="2000" spellcheck="true" rows="4" dir="auto" aria-describedby="idea-edit-notes-error"></textarea>
          <p class="employee-error" id="idea-edit-notes-error" hidden></p>
        </div>
        <p class="employee-error" id="idea-edit-error" role="alert" hidden></p>
        <div class="ask-actions">
          <button class="ghost" type="button" data-idea-edit-cancel>Cancel</button>
          <button class="btn" type="submit">Save changes</button>
        </div>
      </form>`;
    board.after(dialog);

    const form = dialog.querySelector("form");
    const title = $("idea-edit-title"), channel = $("idea-edit-channel"), notes = $("idea-edit-notes");
    const error = $("idea-edit-error");
    const fields = [title, notes], editButtons = () => [...board.querySelectorAll("[data-idea-edit]")];
    const returnFocus = id => (editButtons().find(button => button.dataset.ideaEdit === id) || $("lib-search"))?.focus();
    const clearError = field => {
      field.removeAttribute("aria-invalid");
      const line = $(field.id + "-error");
      line.textContent = "";
      line.hidden = true;
    };
    const message = (text, field) => {
      const line = field ? $(field.id + "-error") : error;
      line.textContent = text;
      line.hidden = !text;
      if (field) {
        field.setAttribute("aria-invalid", "true");
        field.focus();
      }
    };
    let editing = null;
    for (const field of fields) field.addEventListener("input", () => clearError(field));
    dialog.querySelector("[data-idea-edit-cancel]").addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
      const id = editing?.idea.id;
      editing = null;
      form.reset();
      fields.forEach(clearError);
      message("");
      if (currentSection === "library") returnFocus(id);
    });
    const closeOutsideLibrary = () => {
      if (dialog.open && currentSection !== "library") dialog.close();
    };
    window.addEventListener("popstate", closeOutsideLibrary);
    window.addEventListener("hashchange", closeOutsideLibrary);
    window.addEventListener("storage", event => {
      if (dialog.open && (event.key === null || event.key === "sm-local-owner" || event.key === "sm-backend")) {
        dialog.close();
        notify("Browser access changed. The idea was not edited.");
      }
    });

    form.addEventListener("submit", event => {
      event.preventDefault();
      if (!dialog.open || !editing) return;
      fields.forEach(clearError);
      message("");
      const next = { title: title.value.trim(), channel: channel.value, notes: notes.value.trim() };
      if (!hasVisible(next.title)) return message("Enter an idea title.", title);
      if (next.title.length > 160 || hasBadChars(next.title)) return message("Use up to 160 characters without hidden controls.", title);
      if (next.notes.length > 2000 || hasBadChars(next.notes)) return message("Use up to 2,000 characters without hidden controls.", notes);
      const snapshot = editableIdeaSnapshot();
      if (!snapshot) return message("Could not read saved ideas safely. Keep this editor open and check browser storage.");
      if (currentSection !== "library" || authEpoch !== editing.auth || snapshot.owner !== editing.owner)
        return message("Browser access changed. Copy your text and reopen the idea before editing.");
      const idx = snapshot.rows.findIndex(row => row.id === editing.idea.id);
      if (idx < 0 || JSON.stringify(snapshot.rows[idx]) !== JSON.stringify(editing.idea))
        return message("This idea changed in another tab. Copy your text, then reopen the latest card.");
      const original = snapshot.rows[idx];
      if (next.title === original.title && next.channel === original.channel && next.notes === original.notes) {
        dialog.close();
        return;
      }
      if (ideaIsDuplicate(snapshot.rows, next, original.id))
        return message("An idea with this title, channel and notes is already saved.", title);
      snapshot.rows[idx] = { ...original, ...next, updatedAt: new Date().toISOString() };
      try {
        if (localStorage.getItem(IDEAS_KEY) !== snapshot.raw || localStorage.getItem("sm-save-marker") !== null)
          return message("Saved ideas changed. Your edit was kept here. Try saving again.");
        if (!store.set(IDEAS_KEY, snapshot.rows))
          return message("Could not save. Your edit is still here. Check browser storage and try again.");
      } catch {
        return message("Could not save. Your edit is still here. Check browser storage and try again.");
      }
      recordPersonalIdeaBackupBaseline(JSON.stringify(snapshot.rows));
      renderIdeasBoard();
      dialog.close();
      notify(editButtons().some(button => button.dataset.ideaEdit === original.id)
        ? "Idea updated." : "Idea updated. It no longer matches your search.");
    });

    return id => {
      if (dialog.open || editing || currentSection !== "library") return;
      const snapshot = editableIdeaSnapshot();
      if (!snapshot) return notify("Could not read saved ideas safely. No idea was edited.");
      const idea = snapshot.rows.find(row => row.id === id);
      if (!idea) {
        renderIdeasBoard();
        returnFocus(id);
        return notify("This idea is no longer on the board.");
      }
      editing = { idea, owner: snapshot.owner, auth: authEpoch };
      title.value = idea.title;
      notes.value = idea.notes;
      // A legitimate backup can contain an older/custom tag. Display and keep
      // it as a tag, not an account or a publishing destination.
      channel.innerHTML = platformOptionsMarkup("Any channel");
      if (idea.channel && ![...channel.options].some(o => o.value === idea.channel))
        channel.add(new Option(idea.channel, idea.channel));
      channel.value = idea.channel;
      dialog.showModal();
      title.focus();
    };
  }

  function renderIdeasBoard() {
    const board = $("ideas-board");
    if (!board) return;
    const all = loadIdeas();
    const rawQuery = ($("lib-search")?.value || "").trim().toLowerCase();
    const filtered = rawQuery
      ? all.filter(item => {
          const stageLbl = IDEA_STAGE_MAP[item.stage]?.label || "";
          return [item.title, item.channel, item.notes, stageLbl].join(" ").toLowerCase().includes(rawQuery);
        })
      : all;

    const countEl = $("ideas-total-count");
    if (countEl) {
      if (rawQuery) {
        countEl.textContent = filtered.length + " of " + all.length + " " + (all.length === 1 ? "idea" : "ideas");
      } else {
        countEl.textContent = all.length + " " + (all.length === 1 ? "idea" : "ideas");
      }
    }

    board.innerHTML = IDEA_STAGES.map((stage, stageIdx) => {
      const colItems = filtered.filter(item => item.stage === stage.id);
      const cardsHtml = colItems.length
        ? colItems.map(idea => {
            const stageOpts = IDEA_STAGES.map(opt =>
              `<option value="${opt.id}"${opt.id === idea.stage ? " selected" : ""}>${escH(opt.label)}</option>`
            ).join("");
            return `
              <article class="idea-card" data-idea-id="${escH(idea.id)}">
                <div class="meta">
                  <b>${escH(idea.title)}</b>
                  ${idea.channel ? `<span class="mod-badge accent">${escH(idea.channel)}</span>` : ""}
                </div>
                ${idea.notes ? `<p class="desc library-text">${escH(idea.notes)}</p>` : ""}
                <div class="row">
                  <select data-idea-stage-select="${escH(idea.id)}" aria-label="Stage for ${escH(idea.title)}">${stageOpts}</select>
                </div>
                <div class="row">
                  <button type="button" class="ghost small" data-idea-move="${escH(idea.id)}:-1" aria-label="Move ${escH(idea.title)} to previous stage"${stageIdx === 0 ? " disabled" : ""}>←</button>
                  <button type="button" class="ghost small" data-idea-move="${escH(idea.id)}:1" aria-label="Move ${escH(idea.title)} to next stage"${stageIdx === IDEA_STAGES.length - 1 ? " disabled" : ""}>→</button>
                  <button type="button" class="ghost small" data-idea-to-post="${escH(idea.id)}">Use in Personal draft</button>
                  <button type="button" class="ghost small" data-idea-edit="${escH(idea.id)}" aria-label="Edit ${escH(idea.title)}" aria-haspopup="dialog">Edit</button>
                  <button type="button" class="plain danger-text" data-idea-del="${escH(idea.id)}" aria-label="Delete ${escH(idea.title)}">Delete</button>
                </div>
              </article>
            `;
          }).join("")
        : `<p class="hintline">${rawQuery ? "No matching ideas" : "No ideas here yet"}</p>`;

      return `
        <div class="idea-col" data-idea-stage="${stage.id}">
          <div class="idea-col-head">
            <h3>${escH(stage.label)}</h3>
            <span class="mod-badge">${colItems.length}</span>
          </div>
          ${cardsHtml}
        </div>
      `;
    }).join("");
  }

  let ideaHandoffBusy = false;

  // Library idea and local feed imports share one guarded Personal caption handoff.
  async function usePersonalCaption({ caption, source, changedSource, confirm, stillCurrent, trigger, success }) {
    if (ideaHandoffBusy) return;
    const textEl = $("p-text");
    if (!textEl) return;
    if (editId || isEditingQueuedPost()) return notify("Finish the open edit in Compose before using " + source + ". The edit was kept.");
    const eligible = () => currentSection === "library" && !editId && !isEditingQueuedPost()
      && !$("p-workspace").value && $("p-status").value === "draft" && !needsWorkspaceSetup("composer");
    if (!eligible()) return notify("Open a Personal draft in Compose before using " + source + ". Nothing was changed.");
    const existing = textEl.value;
    const formSnapshot = () => JSON.stringify([collectComposerDraft(), window.OmniComposerMedia?.captureDraftState()]);
    const changedDraft = () => notify("The draft changed. Review the latest Personal draft before trying again.");
    ideaHandoffBusy = true;
    try {
      const raw = readPersonalDraftRaw();
      if (personalDraftConflict || raw !== personalDraftBase || storageRecoveryPending) return changedDraft();
      const before = formSnapshot(), scope = personalSyncScope();
      if (confirm && !await askConfirm(confirm.message, {safeDefault:true, okLabel:confirm.label, details:confirm.details})) return;
      if (!stillCurrent()) return notify(changedSource);
      if (!eligible() || formSnapshot() !== before || personalDraftConflict || readPersonalDraftRaw() !== raw
          || storageRecoveryPending || personalSyncScope() !== scope) return changedDraft();

      // A Library source changes only the caption, never the queue or posting settings.
      textEl.value = caption;
      saveComposerDraft();
      if (draftSaveFault || personalDraftConflict || JSON.parse(readPersonalDraftRaw() || "{}").text !== caption) {
        textEl.value = existing;
        paintDraftState();
        return notify("Could not save " + source + " in Compose. Your previous caption was kept.");
      }
      updateCount();
      renderPreview();
      scheduleGridRefresh();
      openSection("composer");
      textEl.focus();
      textEl.setSelectionRange(caption.length, caption.length);
      notify(success);
    } catch {
      if (currentSection === "library") textEl.value = existing;
      notify("Could not read the saved draft. Check browser storage before using " + source + ".");
    } finally {
      ideaHandoffBusy = false;
      if (currentSection === "library" && trigger?.isConnected) trigger.focus();
    }
  }

  function turnIdeaIntoPost(id, trigger) {
    const idea = loadIdeas().find(item => item.id === id);
    const textEl = $("p-text");
    if (!idea || !textEl) return;
    const caption = idea.notes ? idea.title + "\n\n" + idea.notes : idea.title;
    const tag = idea.channel ? " Channel tag: " + idea.channel + "." : "";
    return usePersonalCaption({
      caption, source: "an idea", trigger,
      changedSource: "The idea changed. Review it in Library before trying again.",
      confirm: textEl.value.trim() && textEl.value !== caption ? {
        message: 'Replace the main caption with the idea "' + idea.title + '"?' + tag
          + " The idea, destinations, time and other draft fields stay unchanged.",
        label: "Replace caption",
      } : null,
      stillCurrent: () => JSON.stringify(loadIdeas().find(item => item.id === id)) === JSON.stringify(idea),
      success: "Idea copied to your Personal draft." + tag + " Check destinations before saving to Queue.",
    });
  }

  const MAX_FEED_BYTES = 512 * 1024;
  const MAX_FEED_ENTRIES = 50;
  const ATOM = "http://www.w3.org/2005/Atom";
  const XINCLUDE = "http://www.w3.org/2001/XInclude";
  const childrenOf = (node, tag, namespace) => [...node.children]
    .filter(child => child.localName === tag && child.namespaceURI === namespace);

  function feedArticleUrl(value) {
    const input = value.trim();
    if (!/^https:\/\//i.test(input) || input.length > 2000 || /[\s\\<>]/.test(input) || hasBadChars(input)) return "";
    try {
      const url = new URL(input);
      return url.protocol === "https:" && url.hostname && !url.username && !url.password && url.href.length <= 2000 ? url.href : "";
    } catch { return ""; }
  }

  function parseFeedArticles(text) {
    // Remove the standard declaration for this check only; the parser still validates it.
    const withoutDeclaration = text.replace(/^<\?xml\s[^?]*\?>/, "")
      .replace(/<!\[CDATA\[[\s\S]*?\]\]>|<!--[\s\S]*?-->/g, "");
    if (/<!(?:doctype|entity)|<\?/i.test(withoutDeclaration))
      throw Error("This feed contains an unsupported XML declaration. Nothing was loaded.");
    const xml = new DOMParser().parseFromString(text, "application/xml");
    if (xml.querySelector("parsererror"))
      throw Error("This file is not valid XML. Choose an RSS 2.0 or Atom file.");
    if (xml.getElementsByTagNameNS(XINCLUDE, "*").length)
      throw Error("This feed uses external XML includes. Nothing was loaded.");
    const root = xml.documentElement;
    let entries, atom = false;
    if (root?.localName === "rss" && !root.namespaceURI && root.getAttribute("version") === "2.0") {
      const channels = childrenOf(root, "channel", null);
      if (channels.length === 1) entries = childrenOf(channels[0], "item", null);
    } else if (root?.localName === "feed" && root.namespaceURI === ATOM) {
      atom = true;
      entries = childrenOf(root, "entry", ATOM);
    }
    if (!entries) throw Error("Choose an RSS 2.0 or Atom feed file. OPML and other formats aren’t supported.");
    const namespace = atom ? ATOM : null;
    const articles = entries.slice(0, MAX_FEED_ENTRIES).flatMap(entry => {
      const title = childrenOf(entry, "title", namespace)[0]?.textContent.replace(/\s+/g, " ").trim() || "";
      if (!title || title.length > 300 || hasBadChars(title)) return [];
      const links = childrenOf(entry, "link", namespace);
      const url = (atom
        ? links.filter(link => !link.hasAttribute("rel") || link.getAttribute("rel") === "alternate")
          .map(link => feedArticleUrl(link.getAttribute("href") || ""))
        : links.map(link => feedArticleUrl(link.textContent))).find(Boolean);
      return url ? [{ title, url }] : [];
    });
    return { articles, capped: entries.length > MAX_FEED_ENTRIES };
  }

  function mountFeedImport() {
    const file = $("feed-import-file"), select = $("feed-import-article"), confirm = $("feed-import-copy");
    const preview = $("feed-import-preview"), result = $("feed-import-result");
    let articles = [], generation = 0, articleScope = "";
    const selected = () => select.value === "" ? null : articles[Number(select.value)];
    const resetPreview = () => {
      const entry = selected();
      confirm.disabled = !entry;
      preview.hidden = !entry;
      preview.textContent = entry ? entry.title + "\n\n" + entry.url : "";
    };
    const clearArticles = () => {
      articles = [];
      articleScope = "";
      select.replaceChildren(new Option("Choose an article", ""));
      $("feed-import-selection").hidden = true;
      resetPreview();
    };
    select.addEventListener("change", () => { generation++; resetPreview(); });
    file.addEventListener("change", async () => {
      const current = ++generation, scope = personalSyncScope();
      clearArticles();
      const chosen = file.files[0];
      file.value = "";
      result.textContent = "";
      if (!chosen) return;
      if (!chosen.size || chosen.size > MAX_FEED_BYTES) {
        result.textContent = "Choose a non-empty feed file no larger than 512 KB.";
        return;
      }
      result.textContent = "Reading the local file…";
      try {
        const buffer = await chosen.arrayBuffer();
        if (buffer.byteLength > MAX_FEED_BYTES) throw Error("The feed file is larger than 512 KB.");
        let text;
        try { text = new TextDecoder("utf-8", {fatal:true}).decode(buffer); }
        catch { throw Error("Choose a UTF-8 feed file. Nothing was loaded."); }
        if (current !== generation) return;
        if (currentSection !== "library" || scope !== personalSyncScope()) {
          result.textContent = "The workspace changed. Choose the file again.";
          return;
        }
        const parsed = parseFeedArticles(text);
        articles = parsed.articles;
        articleScope = scope;
        result.textContent = articles.length
          ? articles.length + (articles.length === 1 ? " article with an HTTPS link." : " articles with HTTPS links.")
             + (parsed.capped ? " Checked the first 50 entries." : "")
          : "No eligible articles found" + (parsed.capped ? " in the first 50 entries." : ".");
        if (!articles.length) return;
        select.append(...articles.map((entry, i) => new Option(entry.title, String(i))));
        $("feed-import-selection").hidden = false;
        select.focus();
      } catch (error) {
        if (current === generation) result.textContent = error?.message || "Could not read this feed file.";
      }
    });
    confirm.addEventListener("click", () => {
      const entry = selected(), current = generation;
      if (!entry) return;
      if (articleScope !== personalSyncScope()) {
        clearArticles();
        result.textContent = "The workspace changed. Choose the file again.";
        return;
      }
      const existing = $("p-text").value.trim();
      const detail = document.createElement("p");
      detail.className = "hintline library-text mb4";
      detail.dir = "auto";
      detail.textContent = entry.title + "\n" + entry.url;
      void usePersonalCaption({
        caption: entry.title + "\n\n" + entry.url, source: "a feed article", trigger: confirm,
        changedSource: "The feed article changed. Review it in Library before trying again.",
        confirm: {
          message: (existing ? "Replace the main caption with this article?" : "Use this article in your Personal caption?")
            + "\n\nOther draft fields stay unchanged. This does not schedule or publish a post.",
          label: "Use article", details:detail,
        },
        stillCurrent: () => generation === current && selected() === entry,
        success: "Article copied to your Personal draft. Nothing was added to Queue.",
      });
    });
  }

  function mountIdeasBoard() {
    const libSec = $("s-library");
    if (!libSec || $("ideas-board-band")) return;

    const band = document.createElement("div");
    band.id = "ideas-board-band";
    band.className = "workspace-form-band";
    const stageOptions = IDEA_STAGES.map(s => `<option value="${s.id}">${escH(s.label)}</option>`).join("");
    band.innerHTML = `
      <div class="mod-card-head">
        <div>
          <h2>Ideas board</h2>
          <p class="hintline">Save post ideas in this browser, move them across stages, and reuse them in a Personal draft.</p>
        </div>
        <span class="mod-badge" id="ideas-total-count">0 ideas</span>
      </div>
      <details class="library-disclosure" id="library-idea-form">
      <summary>Add an idea</summary>
      <form id="idea-add-form" novalidate>
        <div class="mod-form-grid">
          <div>
            <label class="flabel" for="idea-title">Idea title</label>
            <input id="idea-title" autocomplete="off" maxlength="160" placeholder="Opening hook or post topic" required>
          </div>
          <div>
            <label class="flabel" for="idea-channel">Channel tag</label>
            <select id="idea-channel">${platformOptionsMarkup("Any channel")}</select>
          </div>
          <div>
            <label class="flabel" for="idea-stage">Stage</label>
            <select id="idea-stage">${stageOptions}</select>
          </div>
          <div>
            <label class="flabel" for="idea-notes">Notes</label>
            <textarea id="idea-notes" spellcheck="true" rows="2" maxlength="2000" placeholder="Key points, angle, or rough lines"></textarea>
          </div>
        </div>
        <div class="row mt3">
          <button type="submit" class="btn small" id="idea-add-btn">Add idea</button>
        </div>
      </form>
      </details>
      <details class="library-disclosure mb4">
        <summary>Import a feed file</summary>
        <div class="mt3">
          <p class="hintline" id="feed-import-help">Choose a UTF-8 RSS 2.0 or Atom file up to 512 KB. This only reads your file; no feed URL is fetched.</p>
          <label class="flabel" for="feed-import-file">RSS or Atom file</label>
          <input id="feed-import-file" type="file" accept=".xml,.rss,.atom,application/xml,text/xml,application/rss+xml,application/atom+xml" aria-describedby="feed-import-help">
          <p class="hintline" id="feed-import-result" role="status"></p>
          <div class="mt3" id="feed-import-selection" hidden>
            <label class="flabel" for="feed-import-article">Choose an article</label>
            <select id="feed-import-article"></select>
            <p class="hintline library-text" id="feed-import-preview" dir="auto" hidden></p>
            <div class="row mt3"><button type="button" class="ghost" id="feed-import-copy" disabled>Use article in Personal draft</button></div>
          </div>
        </div>
      </details>
      <div class="ideas-board" id="ideas-board" role="region" aria-label="Content ideas board"></div>
    `;

    const toolbar = $("lib-search")?.closest(".toolbar");

    if (toolbar) (toolbar.parentElement.querySelector(".lib-device-inventory")||toolbar).after(band);

    else libSec.appendChild(band);

    $("idea-add-form").addEventListener("submit", e => {
      e.preventDefault();
      const titleEl = $("idea-title");
      const channelEl = $("idea-channel");
      const stageEl = $("idea-stage");
      const notesEl = $("idea-notes");
      const title = (titleEl?.value || "").trim();
      if (!title) {
        titleEl?.focus();
        notify("Enter an idea title first");
        return;
      }
      const channel = (channelEl?.value || "").trim();
      const notes = (notesEl?.value || "").trim();
      if (hasBadChars(title) || hasBadChars(notes)) {
        notify("Remove hidden control characters from the idea before saving.");
        return;
      }
      const list = loadIdeas();
      if (ideaIsDuplicate(list, { title, channel, notes })) {
        titleEl.focus();
        notify("This idea is already saved. Add different notes or pick another channel for a new idea.");
        return;
      }
      if (list.length >= MAX_IDEAS) {
        notify("Ideas board is full (200 ideas). Delete an older idea first");
        return;
      }
      const nowIso = new Date().toISOString();
      const stage = normalizeIdeaStage(stageEl?.value);
      list.unshift({
        id: nextParityId("idea_"),
        title: title.slice(0, 160),
        channel,
        notes: notes.slice(0, 2000),
        stage,
        createdAt: nowIso,
        updatedAt: nowIso
      });
      if (saveIdeas(list)) {
        if (titleEl) titleEl.value = "";
        if (notesEl) notesEl.value = "";
        renderIdeasBoard();
        titleEl?.focus();
        notify("Saved idea to " + (IDEA_STAGE_MAP[stage]?.label || "Unassigned"));
      }
    });

    mountFeedImport();

    const boardEl = $("ideas-board");
    const editIdea = mountIdeaEditor(boardEl);
    boardEl.addEventListener("change", e => {
      const sel = e.target.closest("[data-idea-stage-select]");
      if (!sel) return;
      const id = sel.dataset.ideaStageSelect;
      const nextStage = normalizeIdeaStage(sel.value);
      const list = loadIdeas();
      const target = list.find(x => x.id === id);
      if (!target || target.stage === nextStage) return;
      const previous = target.stage;
      target.stage = nextStage;
      target.updatedAt = new Date().toISOString();
      if (saveIdeas(list)) {
        renderIdeasBoard();
        const next = [...boardEl.querySelectorAll("[data-idea-stage-select]")]
          .find(item => item.dataset.ideaStageSelect === id);
        (next || $("lib-search"))?.focus();
        notify("Moved idea to " + (IDEA_STAGE_MAP[nextStage]?.label || nextStage));
      } else {
        sel.value = previous;
      }
    });

    boardEl.addEventListener("click", e => {
      const editBtn = e.target.closest("[data-idea-edit]");
      if (editBtn) { editIdea(editBtn.dataset.ideaEdit); return; }
      const moveBtn = e.target.closest("[data-idea-move]");
      if (moveBtn) {
        const [id, dirStr] = String(moveBtn.dataset.ideaMove || "").split(":");
        const delta = Number(dirStr) || 0;
        const list = loadIdeas();
        const target = list.find(x => x.id === id);
        if (!target) return;
        const curIdx = IDEA_STAGES.findIndex(s => s.id === target.stage);
        const nextIdx = curIdx + delta;
        if (nextIdx < 0 || nextIdx >= IDEA_STAGES.length) return;
        target.stage = IDEA_STAGES[nextIdx].id;
        target.updatedAt = new Date().toISOString();
        if (saveIdeas(list)) {
          renderIdeasBoard();
          notify("Moved idea to " + IDEA_STAGES[nextIdx].label);
        }
        return;
      }

      const postBtn = e.target.closest("[data-idea-to-post]");
      if (postBtn) {
        const id = postBtn.dataset.ideaToPost;
        void turnIdeaIntoPost(id, postBtn);
        return;
      }

      const delBtn = e.target.closest("[data-idea-del]");
      if (delBtn) {
        const id = delBtn.dataset.ideaDel;
        const list = loadIdeas();
        const idx = list.findIndex(x => x.id === id);
        if (idx < 0) return;
        const removed = list[idx];
        const next = list.filter(x => x.id !== id);
        if (saveIdeas(next)) {
          renderIdeasBoard();
          notifyWithUndo("Idea deleted", () => {
            const cur = loadIdeas();
            if (cur.some(x => x.id === removed.id)) return;
            cur.splice(Math.min(idx, cur.length), 0, removed);
            if (saveIdeas(cur)) renderIdeasBoard();
          });
        }
      }
    });

    const libSearch = $("lib-search");
    if (libSearch) {
      libSearch.addEventListener("input", renderIdeasBoard);
    }

    renderIdeasBoard();
  }

  // ---- 2. Buffer-Style Posting Streak & Weekly Habit Goal (sm-streak-goal, mounted inside #s-dashboard) ----
  function clampWeeklyGoal(raw) {
    const n = Number.parseInt(String(raw ?? ""), 10);
    if (!Number.isFinite(n)) return DEFAULT_WEEKLY_GOAL;
    return Math.min(MAX_WEEKLY_GOAL, Math.max(MIN_WEEKLY_GOAL, n));
  }

  function loadStreakGoal() {
    try {
      const raw = localStorage.getItem(STREAK_GOAL_KEY);
      if (raw === null || raw === "") return DEFAULT_WEEKLY_GOAL;
      const parsed = JSON.parse(raw);
      if (typeof parsed === "number" || typeof parsed === "string") return clampWeeklyGoal(parsed);
      if (parsed && typeof parsed === "object" && parsed.weeklyGoal !== undefined) {
        return clampWeeklyGoal(parsed.weeklyGoal);
      }
      return DEFAULT_WEEKLY_GOAL;
    } catch {
      return DEFAULT_WEEKLY_GOAL;
    }
  }

  function saveStreakGoal(val) {
    const clean = clampWeeklyGoal(val);
    try {
      const raw = String(clean);
      localStorage.setItem(STREAK_GOAL_KEY, raw);
      window.recordBackupBaseline?.(STREAK_GOAL_KEY, raw);
      return clean;
    } catch {
      notify("Could not save weekly goal in browser storage");
      return null;
    }
  }

  function computeStreakStats() {
    const allPosts = getSavedPostsList();
    const goal = loadStreakGoal();
    const today = todayIso();
    const parts = today.split("-").map(Number);
    const todayUtc = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
    const mondayOffset = (todayUtc.getUTCDay() + 6) % 7;
    const weekStart = addDaysIso(today, -mondayOffset);
    const weekEnd = addDaysIso(weekStart, 6);

    const activePosts = allPosts.filter(
      p => p && (p.status === "posted" || p.status === "ready") && isValidIsoDate(p.date)
    );
    const totalPosted = allPosts.filter(p => p && p.status === "posted").length;
    const weekPosts = activePosts.filter(p => p.date >= weekStart && p.date <= weekEnd);
    const weekCount = weekPosts.length;
    const weekPosted = weekPosts.filter(p => p.status === "posted").length;
    const weekReady = weekPosts.filter(p => p.status === "ready").length;

    const activeDates = new Set(activePosts.map(p => p.date));
    const yesterday = addDaysIso(today, -1);

    let currentStreak = 0;
    let cursor = activeDates.has(today) ? today : (activeDates.has(yesterday) ? yesterday : "");
    while (cursor && activeDates.has(cursor)) {
      currentStreak++;
      cursor = addDaysIso(cursor, -1);
    }

    const sortedDates = [...activeDates].sort();
    let bestStreak = 0;
    let run = 0;
    let prevDate = "";
    for (const ds of sortedDates) {
      if (prevDate && addDaysIso(prevDate, 1) === ds) {
        run++;
      } else {
        run = 1;
      }
      if (run > bestStreak) bestStreak = run;
      prevDate = ds;
    }

    const hasAnyRealActivity = activePosts.length > 0 || totalPosted > 0;
    let statusLabel = "Not started";
    let statusCls = "";
    let summary = "No Ready or Posted items yet. Mark a dated post Ready or Posted to start tracking";

    if (hasAnyRealActivity) {
      if (weekCount >= goal) {
        statusLabel = "Goal met";
        statusCls = "ok";
        summary = weekCount + " of " + goal + " this week (" + weekPosted + " posted, " + weekReady + " ready)";
      } else if (weekCount > 0) {
        statusLabel = "In progress";
        statusCls = "accent";
        const remaining = goal - weekCount;
        summary = weekCount + " of " + goal + " this week (" + remaining + " more to reach your goal)";
      } else {
        statusLabel = "0 this week";
        statusCls = "warn";
        summary = "0 of " + goal + " this week. Mark a dated post Ready or Posted to stay on pace";
      }
    }

    return {
      goal,
      today,
      weekStart,
      weekEnd,
      weekRangeLabel: shortDateLabel(weekStart) + " – " + shortDateLabel(weekEnd),
      weekCount,
      weekPosted,
      weekReady,
      totalPosted,
      currentStreak,
      bestStreak,
      hasAnyRealActivity,
      statusLabel,
      statusCls,
      summary
    };
  }

  function renderPostingStreak() {
    const strip = $("streak-strip");
    if (!strip) return;
    const stats = computeStreakStats();

    const badge = $("streak-status-badge");
    if (badge) {
      badge.className = "mod-badge" + (stats.statusCls ? " " + stats.statusCls : "");
      badge.textContent = stats.statusLabel;
    }

    const weeklyVal = $("streak-weekly-val");
    if (weeklyVal) weeklyVal.textContent = stats.weekCount + " / " + stats.goal;
    const weeklyLbl = $("streak-weekly-lbl");
    if (weeklyLbl) weeklyLbl.textContent = "This week (" + stats.weekRangeLabel + ")";

    const daysVal = $("streak-days-val");
    if (daysVal) {
      daysVal.textContent = stats.currentStreak
        ? stats.currentStreak + (stats.currentStreak === 1 ? " day" : " days")
        : "0";
    }

    const bestVal = $("streak-best-val");
    if (bestVal) {
      bestVal.textContent = stats.bestStreak
        ? stats.bestStreak + (stats.bestStreak === 1 ? " day" : " days")
        : "—";
    }

    const postedVal = $("streak-posted-val");
    if (postedVal) {
      postedVal.textContent = stats.hasAnyRealActivity ? String(stats.totalPosted) : "—";
    }

    const summaryEl = $("streak-goal-summary");
    if (summaryEl) summaryEl.textContent = stats.summary;

    const prog = $("streak-progress");
    if (prog) {
      prog.max = stats.goal;
      prog.value = Math.min(stats.weekCount, stats.goal);
    }

    const goalInput = $("streak-goal-input");
    if (goalInput && document.activeElement !== goalInput) {
      goalInput.value = String(stats.goal);
    }
  }

  function mountPostingStreak() {
    const dash = $("s-dashboard") || $("overview");
    if (!dash || $("overview-streak-card")) return;

    const card = document.createElement("details");
    card.id = "overview-streak-card";
    card.className = "overview-aid";
    card.innerHTML = `
      <summary>Weekly posting goal</summary>
      <div class="workspace-surface-head">
        <div>
          <h2 id="overview-streak-title">Posting streak</h2>
          <p>Based on dated posts marked Ready or Posted</p>
        </div>
        <span class="mod-badge" id="streak-status-badge">Not started</span>
      </div>
      <div class="streak-strip mod-kpi-strip" id="streak-strip" role="region" aria-label="Posting streak and weekly habit goal">
        <div class="mod-kpi">
          <div class="mod-kpi-val" id="streak-weekly-val">0 / 3</div>
          <div class="mod-kpi-lbl" id="streak-weekly-lbl">This week</div>
        </div>
        <div class="mod-kpi">
          <div class="mod-kpi-val" id="streak-days-val">0</div>
          <div class="mod-kpi-lbl">Consecutive active days</div>
        </div>
        <div class="mod-kpi">
          <div class="mod-kpi-val" id="streak-best-val">—</div>
          <div class="mod-kpi-lbl">Longest active run</div>
        </div>
        <div class="mod-kpi">
          <div class="mod-kpi-val" id="streak-posted-val">—</div>
          <div class="mod-kpi-lbl">Posts marked as posted</div>
        </div>
      </div>
      <div class="media-quota-bar mt3" id="streak-goal-bar">
        <span id="streak-goal-summary">No Ready or Posted items yet</span>
        <progress id="streak-progress" max="3" value="0" aria-label="Weekly posting goal progress"></progress>
        <form class="row" id="streak-goal-form" novalidate>
          <label class="meta-text" for="streak-goal-input">Weekly goal</label>
          <input id="streak-goal-input" type="number" min="${MIN_WEEKLY_GOAL}" max="${MAX_WEEKLY_GOAL}" step="1" inputmode="numeric" value="${DEFAULT_WEEKLY_GOAL}" aria-label="Weekly posting goal">
          <button type="submit" class="ghost small" id="streak-goal-save">Save goal</button>
        </form>
      </div>
    `;

    const grid = dash.querySelector(".overview-grid");
    if (grid) grid.appendChild(card);
    else dash.appendChild(card);

    const commitGoal = announceAlways => {
      const inp = $("streak-goal-input");
      if (!inp) return;
      const prevGoal = loadStreakGoal();
      const saved = saveStreakGoal(inp.value);
      if (saved !== null) {
        inp.value = String(saved);
        renderPostingStreak();
        if (announceAlways || saved !== prevGoal) {
          notify("Weekly goal saved: " + saved + (saved === 1 ? " post per week" : " posts per week"));
        }
      }
    };

    $("streak-goal-form").addEventListener("submit", e => {
      e.preventDefault();
      commitGoal(true);
    });
    $("streak-goal-input").addEventListener("change", () => commitGoal(false));

    const dashStats = $("dash-stats");
    if (dashStats && typeof MutationObserver === "function") {
      new MutationObserver(renderPostingStreak).observe(dashStats, { childList: true });
    }

    renderPostingStreak();
  }

  // ---- 3. Postiz Reusable Signatures (sm-signatures) + Auto-UTM Link Builder (mounted inside #s-composer) ----
  let utmSourceTouched = false;
  let lastAutoUtmSource = "";

  function loadSignatures() {
    try {
      const raw = JSON.parse(localStorage.getItem(SIG_KEY) || "[]");
      if (!Array.isArray(raw)) return [];
      return raw
        .filter(x => x && typeof x === "object" && typeof x.name === "string" && x.name.trim() && typeof x.body === "string" && x.body.trim())
        .slice(0, MAX_SIGNATURES)
        .map(x => ({
          id: typeof x.id === "string" && x.id.trim() ? x.id.trim() : nextParityId("sig_"),
          name: x.name.trim().slice(0, 80),
          channel: typeof x.channel === "string" ? x.channel.trim().slice(0, 80) : "",
          body: x.body.trim().slice(0, 1000),
          createdAt: typeof x.createdAt === "string" ? x.createdAt : new Date().toISOString()
        }));
    } catch {
      return [];
    }
  }

  function saveSignatures(list) {
    const clean = (Array.isArray(list) ? list : [])
      .filter(x => x && typeof x.name === "string" && x.name.trim() && typeof x.body === "string" && x.body.trim())
      .slice(0, MAX_SIGNATURES)
      .map(x => ({
        id: x.id || nextParityId("sig_"),
        name: x.name.trim().slice(0, 80),
        channel: String(x.channel || "").trim().slice(0, 80),
        body: x.body.trim().slice(0, 1000),
        createdAt: x.createdAt || new Date().toISOString()
      }));
    try {
      const json = JSON.stringify(clean);
      localStorage.setItem(SIG_KEY, json);
      window.recordBackupBaseline?.(SIG_KEY, json);
      return true;
    } catch {
      notify("Browser storage is full. Delete an older signature first.");
      return false;
    }
  }

  function cleanUtmParam(raw) {
    return String(raw || "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9._-]+/g, "")
      .slice(0, 120);
  }

  function buildUtmUrl(rawUrl, source, medium, campaign) {
    const trimmed = String(rawUrl || "").trim();
    if (!trimmed) return { ok: false, url: "", error: "" };
    if (/\\/.test(trimmed)) {
      return { ok: false, url: "", error: "Enter a valid http or https URL without backslashes" };
    }
    const candidate = /^[a-z][a-z0-9+.-]*:/i.test(trimmed)
      ? trimmed
      : (/^(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:[/?#].*)?$/i.test(trimmed) ? "https://" + trimmed : trimmed);

    let parsed;
    try {
      parsed = new URL(candidate);
    } catch {
      return { ok: false, url: "", error: "Enter a valid URL such as https://example.com/offer" };
    }
    if ((parsed.protocol !== "https:" && parsed.protocol !== "http:") || parsed.username || parsed.password) {
      return { ok: false, url: "", error: "Use a standard http or https link without credentials" };
    }

    const src = cleanUtmParam(source);
    const med = cleanUtmParam(medium);
    const cmp = cleanUtmParam(campaign);
    if (src) parsed.searchParams.set("utm_source", src);
    else parsed.searchParams.delete("utm_source");
    if (med) parsed.searchParams.set("utm_medium", med);
    else parsed.searchParams.delete("utm_medium");
    if (cmp) parsed.searchParams.set("utm_campaign", cmp);
    else parsed.searchParams.delete("utm_campaign");

    return { ok: true, url: parsed.toString(), error: "" };
  }

  function currentComposerPlatform() {
    return $("p-platform")?.value || "Instagram";
  }

  function syncUtmSourceDefault(force) {
    const srcEl = $("utm-source");
    if (!srcEl) return;
    const autoSlug = platformUtmSlug(currentComposerPlatform());
    const cur = srcEl.value.trim();
    if (force || !utmSourceTouched || !cur || cur === lastAutoUtmSource) {
      srcEl.value = autoSlug;
      utmSourceTouched = false;
    }
    lastAutoUtmSource = autoSlug;
    updateUtmPreview();
  }

  function updateUtmPreview() {
    const preview = $("utm-preview");
    const copyBtn = $("utm-copy-btn");
    if (!preview) return;
    const res = buildUtmUrl(
      $("utm-url")?.value || "",
      $("utm-source")?.value || "",
      $("utm-medium")?.value || "",
      $("utm-campaign")?.value || ""
    );
    if (res.ok) {
      preview.textContent = res.url;
      preview.classList.remove("danger-text");
      if (copyBtn) copyBtn.disabled = false;
    } else if (res.error) {
      preview.textContent = res.error;
      preview.classList.add("danger-text");
      if (copyBtn) copyBtn.disabled = true;
    } else {
      preview.textContent = "Enter a destination URL above to preview the tagged link";
      preview.classList.remove("danger-text");
      if (copyBtn) copyBtn.disabled = true;
    }
  }

  function renderSignaturesList() {
    const listEl = $("sig-list");
    const countBadge = $("sig-count-badge");
    const summaryBadge = $("sig-utm-badge");
    if (!listEl) return;

    const all = loadSignatures();
    const curPlat = currentComposerPlatform();

    if (countBadge) {
      countBadge.textContent = all.length + " saved";
    }
    if (summaryBadge) {
      summaryBadge.textContent = all.length + " saved";
    }

    if (!all.length) {
      listEl.innerHTML = '<p class="hintline">No saved signatures yet. Add a channel or global sign-off below.</p>';
      return;
    }

    const sorted = [...all].sort((a, b) => {
      const rank = item => (item.channel === curPlat ? 0 : item.channel === "" ? 1 : 2);
      return rank(a) - rank(b);
    });

    listEl.innerHTML = sorted.map(sig => {
      const isCurrent = Boolean(sig.channel && sig.channel === curPlat);
      const scopeLabel = sig.channel ? sig.channel : "Global";
      return `
        <div class="item" data-sig-id="${escH(sig.id)}">
          <div class="main">
            <div class="title">
              <span>${escH(sig.name)}</span>
              <span class="mod-badge${isCurrent ? " accent" : ""}">${escH(scopeLabel)}</span>
            </div>
            <div class="desc library-text">${escH(sig.body)}</div>
          </div>
          <div class="acts">
            <button type="button" class="ghost small" data-sig-insert="${escH(sig.id)}">Insert signature</button>
            <button type="button" class="plain danger-text" data-sig-del="${escH(sig.id)}" aria-label="Delete signature ${escH(sig.name)}">Delete</button>
          </div>
        </div>
      `;
    }).join("");
  }

  function insertSignatureIntoComposer(sig) {
    const textEl = $("p-text");
    if (!textEl || !sig) return;
    const prev = textEl.value;
    const trimmedPrev = prev.trimEnd();
    if (trimmedPrev.endsWith(sig.body)) {
      notify("That signature is already at the end of your caption");
      return;
    }
    const next = trimmedPrev ? (trimmedPrev + "\n\n" + sig.body) : sig.body;
    textEl.value = next;
    syncComposerTextChange(textEl);
    textEl.focus();
    try {
      textEl.setSelectionRange(next.length, next.length);
    } catch {}
    notifyWithUndo("Inserted signature: " + sig.name, () => {
      textEl.value = prev;
      syncComposerTextChange(textEl);
    });
  }

  function mountSignaturesAndUtm() {
    const composerSec = $("s-composer");
    if (!composerSec || $("sig-utm-bar")) return;
    const composerMain = composerSec.querySelector(".composer-main");
    if (!composerMain) return;

    const bar = document.createElement("details");
    bar.id = "sig-utm-bar";
    bar.className = "sig-utm-bar";
    bar.innerHTML = `
      <summary id="sig-utm-summary"><span>Signatures and UTM link builder</span><span class="meta-text" id="sig-utm-badge"></span></summary>
      <div class="sig-utm-body mt2">
        <div class="mod-card mb3" id="sig-panel">
          <div class="mod-card-head">
            <div>
              <h3>Reusable signatures</h3>
              <p class="hintline">Save reusable channel or global footers in this browser and append them to your caption</p>
            </div>
            <span class="mod-badge" id="sig-count-badge">0 saved</span>
          </div>
          <div class="list mb3" id="sig-list"></div>
          <form id="sig-add-form" novalidate>
            <div class="mod-form-grid">
              <div>
                <label class="flabel" for="sig-name">Signature name</label>
                <input id="sig-name" autocomplete="off" maxlength="80" placeholder="Newsletter CTA or agency footer" required>
              </div>
              <div>
                <label class="flabel" for="sig-channel">Channel</label>
                <select id="sig-channel">${platformOptionsMarkup("Global (all channels)")}</select>
              </div>
            </div>
            <div class="mt2">
              <label class="flabel" for="sig-body">Sign-off text</label>
              <textarea id="sig-body" rows="2" maxlength="1000" placeholder="Write the footer, CTA, or link you reuse across posts" required></textarea>
            </div>
            <div class="row mt2">
              <button type="submit" class="ghost small" id="sig-save-btn">Save signature</button>
            </div>
          </form>
        </div>
        <div class="mod-card" id="utm-panel">
          <div class="mod-card-head">
            <div>
              <h3>Auto-UTM link builder</h3>
              <p class="hintline">Tag a link with your active platform as the default source and insert it into the caption</p>
            </div>
          </div>
          <form id="utm-builder-form" novalidate>
            <div class="mod-form-grid">
              <div>
                <label class="flabel" for="utm-url">Destination URL</label>
                <input id="utm-url" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://example.com/offer">
              </div>
              <div>
                <label class="flabel" for="utm-source">utm_source</label>
                <input id="utm-source" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="instagram">
              </div>
              <div>
                <label class="flabel" for="utm-medium">utm_medium</label>
                <input id="utm-medium" autocomplete="off" autocapitalize="off" spellcheck="false" value="social" placeholder="social">
              </div>
              <div>
                <label class="flabel" for="utm-campaign">utm_campaign</label>
                <input id="utm-campaign" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="spring-launch">
              </div>
            </div>
            <p class="desc mt2" id="utm-preview" role="status" aria-live="polite">Enter a destination URL above to preview the tagged link</p>
            <div class="row mt2">
              <button type="submit" class="btn small" id="utm-insert-btn">Insert link</button>
              <button type="button" class="ghost small" id="utm-copy-btn" disabled>Copy link</button>
              <button type="button" class="plain" id="utm-reset-btn">Clear</button>
            </div>
          </form>
        </div>
      </div>
    `;

    const reviewJump = composerMain.querySelector(".composer-review-jump");
    const feedback = composerMain.querySelector(".composer-feedback");
    if (reviewJump) reviewJump.after(bar);
    else if (feedback) feedback.after(bar);
    else composerMain.appendChild(bar);

    $("sig-add-form").addEventListener("submit", e => {
      e.preventDefault();
      const nameEl = $("sig-name");
      const channelEl = $("sig-channel");
      const bodyEl = $("sig-body");
      const name = (nameEl?.value || "").trim();
      const body = (bodyEl?.value || "").trim();
      if (!name) {
        nameEl?.focus();
        notify("Enter a signature name first");
        return;
      }
      if (!body) {
        bodyEl?.focus();
        notify("Enter the sign-off text first");
        return;
      }
      const list = loadSignatures();
      if (list.length >= MAX_SIGNATURES) {
        notify("Signature list is full (50 saved). Delete an older signature first");
        return;
      }
      list.unshift({
        id: nextParityId("sig_"),
        name: name.slice(0, 80),
        channel: (channelEl?.value || "").trim(),
        body: body.slice(0, 1000),
        createdAt: new Date().toISOString()
      });
      if (saveSignatures(list)) {
        if (nameEl) nameEl.value = "";
        if (bodyEl) bodyEl.value = "";
        renderSignaturesList();
        notify("Saved signature: " + name);
      }
    });

    $("sig-list").addEventListener("click", e => {
      const insertBtn = e.target.closest("[data-sig-insert]");
      if (insertBtn) {
        const sig = loadSignatures().find(x => x.id === insertBtn.dataset.sigInsert);
        if (sig) insertSignatureIntoComposer(sig);
        return;
      }
      const delBtn = e.target.closest("[data-sig-del]");
      if (delBtn) {
        const id = delBtn.dataset.sigDel;
        const list = loadSignatures();
        const idx = list.findIndex(x => x.id === id);
        if (idx < 0) return;
        const removed = list[idx];
        const next = list.filter(x => x.id !== id);
        if (saveSignatures(next)) {
          renderSignaturesList();
          notifyWithUndo("Signature deleted", () => {
            const cur = loadSignatures();
            if (cur.some(x => x.id === removed.id)) return;
            cur.splice(Math.min(idx, cur.length), 0, removed);
            if (saveSignatures(cur)) renderSignaturesList();
          });
        }
      }
    });

    $("utm-source").addEventListener("input", () => {
      const val = $("utm-source").value.trim();
      utmSourceTouched = Boolean(val && val !== lastAutoUtmSource);
      updateUtmPreview();
    });
    for (const id of ["utm-url", "utm-medium", "utm-campaign"]) {
      $(id)?.addEventListener("input", updateUtmPreview);
    }

    $("utm-builder-form").addEventListener("submit", e => {
      e.preventDefault();
      const rawUrl = ($("utm-url")?.value || "").trim();
      const res = buildUtmUrl(
        rawUrl,
        $("utm-source")?.value || "",
        $("utm-medium")?.value || "",
        $("utm-campaign")?.value || ""
      );
      if (!res.ok) {
        $("utm-url")?.focus();
        notify(res.error || "Enter a valid URL starting with https://");
        return;
      }
      const textEl = $("p-text");
      if (!textEl) return;
      const prev = textEl.value;
      const previousEdit = typeof editId !== "undefined" ? editId : null;
      const scope = typeof personalSyncScope === "function" ? personalSyncScope() : "";
      let next;
      if (rawUrl && prev.includes(rawUrl)) {
        next = prev.replace(rawUrl, res.url);
      } else {
        next = prev ? (/\s$/.test(prev) ? prev + res.url : prev + "\n" + res.url) : res.url;
      }
      textEl.value = next;
      syncComposerTextChange(textEl);
      textEl.focus();
      try {
        textEl.setSelectionRange(next.length, next.length);
      } catch {}
      notifyWithUndo("Inserted tagged link into caption", () => {
        if (textEl.value !== next || (typeof editId !== "undefined" && editId !== previousEdit)
            || (typeof personalSyncScope === "function" && personalSyncScope() !== scope)) {
          notify("The draft changed. The newer caption was kept.");
          return;
        }
        textEl.value = prev;
        syncComposerTextChange(textEl);
      });
    });

    $("utm-copy-btn").addEventListener("click", () => {
      const res = buildUtmUrl(
        $("utm-url")?.value || "",
        $("utm-source")?.value || "",
        $("utm-medium")?.value || "",
        $("utm-campaign")?.value || ""
      );
      if (!res.ok) {
        notify(res.error || "Enter a valid URL first");
        return;
      }
      if (typeof copyText === "function") {
        copyText(res.url, "Tagged link copied");
      } else if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(res.url)
          .then(() => notify("Tagged link copied"))
          .catch(() => notify("Could not copy link automatically"));
      }
    });

    $("utm-reset-btn").addEventListener("click", () => {
      if ($("utm-url")) $("utm-url").value = "";
      if ($("utm-campaign")) $("utm-campaign").value = "";
      if ($("utm-medium")) $("utm-medium").value = "social";
      utmSourceTouched = false;
      syncUtmSourceDefault(true);
      $("utm-url")?.focus();
    });

    // Keep utm_source default and signature ordering synced when platform changes
    $("p-platform")?.addEventListener("change", () => {
      syncUtmSourceDefault(false);
      renderSignaturesList();
    });
    $("p-platform")?.addEventListener("destinationchange", () => {
      syncUtmSourceDefault(false);
      renderSignaturesList();
    });

    syncUtmSourceDefault(true);
    renderSignaturesList();
  }

  window.addEventListener("storage", e => {
    if (!e || e.key === null || e.key === IDEAS_KEY) renderIdeasBoard();
    if (!e || e.key === null || e.key === "sm-posts" || e.key === STREAK_GOAL_KEY) renderPostingStreak();
    if (!e || e.key === null || e.key === SIG_KEY) renderSignaturesList();
  });

  // ---- Public Module Contract ----
  window.OmniComposerMedia = {
    isSavingDeviceAttachment: () => savingDeviceAttachment,
    getItems: () => slides.map(serializeSlideLight),
    readStoredVideo,
    readStoredImage,
    setItems: items => {
      draftRestoreGeneration++;
      slides = Array.isArray(items)
        ? items.filter(x => x && typeof x.src === "string" && x.src).slice(0, MAX_SLIDES).map((x, i) => ({
            id: x.id || uid(),
            assetId: x.assetId || "",
            name: x.name || "Slide " + (i + 1),
            src: x.src,
            thumbSrc: x.thumbSrc || x.src,
            blobUrl: "",
            originalCheckPending: Boolean(x.assetId),
            kind: x.kind || kindOf(x.src, x.mime),
            mime: x.mime || "",
            size: Number(x.size) || 0,
            width: Number(x.width) || 0,
            height: Number(x.height) || 0,
            duration: Number(x.duration) || 0,
            storage: x.storage || ""
          }))
        : [];
      activeIdx = 0;
      renderCarouselStrip();
      syncAttachedMediaNote();
      void hydrateReferencedOriginals(slides);
      scheduleGridRefresh();
    },
    syncSingle: (src, name) => {
      draftRestoreGeneration++;
      if (!src) {
        slides = [];
        activeIdx = 0;
      } else {
        slides = [{
          id: uid(),
          assetId: "",
          name: name || "Uploaded media",
          src,
          thumbSrc: src,
          blobUrl: "",
          kind: kindOf(src),
          mime: "",
          size: 0,
          storage: ""
        }];
        activeIdx = 0;
      }
      renderCarouselStrip();
      syncAttachedMediaNote();
      scheduleGridRefresh();
    },
    captureDraftState: () => ({items:slides.map(serializeSlideLight),activeIdx}),
    restoreDraftState: state => {
      if ($("p-workspace")?.value || isEditingQueuedPost() || !state?.items?.length) return;
      window.OmniComposerMedia.setItems(state.items);
      activeIdx = Math.min(Math.max(0, Number(state.activeIdx) || 0), slides.length - 1);
      syncPrimaryMedia();
    },
    clear: ({keepDraftSlides=false}={}) => {
      draftRestoreGeneration++;
      slides = [];
      activeIdx = 0;
      renderCarouselStrip();
      const dlBtn = $("media-download-original");
      if (dlBtn) dlBtn.hidden = true;
      if (!keepDraftSlides && !isEditingQueuedPost() && !$("p-workspace")?.value) void idbDelete(STORE_DRAFTS, DRAFT_SLIDES_KEY);
      scheduleGridRefresh();
    },
    activeSlide: () => slides.length ? { item: slides[activeIdx] || slides[0], index: activeIdx, total: slides.length } : null,
    loadLibrary,
    saveLibrary,
    refreshLibrary: () => {
      renderMediaLibraryTray();
      renderLibrarySectionAssets();
      renderIdeasBoard();
      renderPostingStreak();
      renderSignaturesList();
      void updateQuotaBars();
    },
    getQuotaInfo,
    resolveAssetUrl: resolveObjectUrl,
    downloadFullAsset,
    refreshGrid: refreshOpenGridPanels,
    loadIdeas,
    saveIdeas,
    refreshIdeas: renderIdeasBoard,
    loadStreakGoal,
    saveStreakGoal,
    computeStreakStats,
    refreshStreak: renderPostingStreak,
    loadSignatures,
    saveSignatures,
    refreshSignatures: renderSignaturesList,
    buildUtmUrl,
    purgeLocalMedia: async () => {
      revokeAllObjectUrls();
      slides = [];
      activeIdx = 0;
      const done = [];
      if (typeof indexedDB !== "undefined") {
        done.push(new Promise(resolve => {
          const timer = setTimeout(resolve, 1500);
          const finish = () => { clearTimeout(timer); resolve(); };
          Promise.resolve(dbPromise).then(db => {
            try { if (db && typeof db.close === "function") db.close(); } catch {}
            dbPromise = null;
            try {
              const req = indexedDB.deleteDatabase(DB_NAME);
              req.onsuccess = finish;
              req.onerror = finish;
              req.onblocked = finish;
            } catch { finish(); }
          }).catch(finish);
        }));
      }
      if (typeof navigator !== "undefined" && navigator.storage && typeof navigator.storage.getDirectory === "function") {
        done.push((async () => {
          try {
            const root = await navigator.storage.getDirectory();
            if (root && typeof root.removeEntry === "function") {
              await root.removeEntry(OPFS_DIR, { recursive: true });
            }
          } catch {}
        })());
      }
      await Promise.allSettled(done);
    }
  };

  mountComposerDropzone();
  mountLibrarySectionAssets();
  mountAccountEditor();
  mountCalendarGrid();
  mountIdeasBoard();
  mountPostingStreak();
  mountSignaturesAndUtm();
  void updateQuotaBars();
  window.OmniComposerMedia.draftReady = restoreDraftSlides().then(() => true, () => false).finally(() => {
    draftMediaRestorePending = false;
    paintDraftState();
    paintComposerMedia($("p-media")?.value || "");
    syncAttachedMediaNote();
  });
})();
