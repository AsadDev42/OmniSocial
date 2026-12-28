/* OmniSocial Phase 3 Media Studio & Pure-Canvas Design Editor (window.OmniMediaStudio).
   Standalone JS-mounted module targeting #s-library plus openPickerModal(onSelect) for Compose.
   1-to-1 contract aligned with backend/src/media-routes.js:
   - PZ-082, PZ-084, PZ-085: Searchable server-backed Media Library with magic-byte/size precheck,
     offline IndexedDB fallback, inline alt-text editing (PATCH /api/media/:id), storage backend
     badge (Local Disk / Cloudflare R2), and delete confirmation.
   - PZ-079: Pure-Canvas $0 Design Editor (1:1 1080x1080, 4:5 1080x1350, 9:16 1080x1920,
     16:9 1920x1080 presets, solid/gradient backgrounds, text layers with weight/size/align/swatches,
     geometric shapes/badges, image overlay placement, undo/redo stack, 1-click PNG export).
   - PZ-085: Interactive Video Thumbnail Scrubber (<video> + range scrubber + <canvas> JPEG poster
     capture + POST /api/media/:id/thumbnail upload or server FFmpeg extract).
   - PZ-080, PZ-087: Tabbed BYOK Stock Media Picker (Unsplash/Pexels/Giphy via GET /api/media/stock)
     with graceful BYOK setup guidance + Canva Export Import Bridge.
   Strict Zero-CDN CSP: pure DOM createElement/textContent/addEventListener + Canvas 2D API only. */
(() => {
  "use strict";

  const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;

  const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
  const MAX_VIDEO_BYTES = 1024 * 1024 * 1024; // 1 GB
  const MAX_OFFLINE_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB offline IndexedDB cap
  const MAX_HISTORY_STEPS = 40;
  const MAX_OBJECT_URLS = 64;

  const IDB_NAME = "omnisocial-media-studio-v1";
  const IDB_VERSION = 1;
  const IDB_STORE = "assets";

  const ALLOWED_IMAGE_MIMES = new Set([
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif",
  ]);
  const ALLOWED_VIDEO_MIMES = new Set([
    "video/mp4",
    "video/quicktime",
    "video/webm",
  ]);

  const DESIGN_PRESETS = Object.freeze([
    { id: "square", label: "1:1 Square", sub: "1080×1080", width: 1080, height: 1080 },
    { id: "portrait", label: "4:5 Portrait", sub: "1080×1350", width: 1080, height: 1350 },
    { id: "reel", label: "9:16 Reel/Story", sub: "1080×1920", width: 1080, height: 1920 },
    { id: "landscape", label: "16:9 Landscape", sub: "1920×1080", width: 1920, height: 1080 },
  ]);

  const SWATCH_COLORS = Object.freeze([
    { key: "violet", label: "Violet", hex: "#6938dc" },
    { key: "indigo", label: "Indigo", hex: "#4f46e5" },
    { key: "blue", label: "Blue", hex: "#2563eb" },
    { key: "teal", label: "Teal", hex: "#0d9488" },
    { key: "emerald", label: "Emerald", hex: "#059669" },
    { key: "amber", label: "Amber", hex: "#d97706" },
    { key: "rose", label: "Rose", hex: "#e11d48" },
    { key: "slate", label: "Graphite", hex: "#18181b" },
    { key: "slate", label: "White", hex: "#ffffff" },
  ]);

  const BG_PRESETS = Object.freeze([
    { id: "violet-night", label: "Violet Dusk", mode: "linear", angle: 135, colorA: "#18181b", colorB: "#4c1d95" },
    { id: "studio-light", label: "Studio Paper", mode: "linear", angle: 135, colorA: "#ffffff", colorB: "#f4f4f5" },
    { id: "royal-violet", label: "Omni Violet", mode: "linear", angle: 135, colorA: "#6938dc", colorB: "#3b0764" },
    { id: "ocean-slate", label: "Ocean Slate", mode: "linear", angle: 135, colorA: "#0f172a", colorB: "#1d4ed8" },
    { id: "emerald-deep", label: "Emerald Deep", mode: "linear", angle: 135, colorA: "#022c22", colorB: "#059669" },
    { id: "sunset-rose", label: "Warm Sunset", mode: "linear", angle: 135, colorA: "#9f1239", colorB: "#d97706" },
    { id: "radial-glow", label: "Radial Studio", mode: "radial", angle: 0, colorA: "#6938dc", colorB: "#18181b" },
    { id: "pure-ink", label: "Graphite Ink", mode: "solid", angle: 0, colorA: "#18181b", colorB: "#18181b" },
  ]);

  const STOCK_PROVIDERS = Object.freeze([
    {
      id: "unsplash",
      label: "Unsplash",
      envVar: "UNSPLASH_ACCESS_KEY",
      kind: "Photos",
      placeholder: "Search high-res photography (e.g. minimal workspace)",
    },
    {
      id: "pexels",
      label: "Pexels",
      envVar: "PEXELS_API_KEY",
      kind: "Photos & Video",
      placeholder: "Search stock photos & clips (e.g. product launch)",
    },
    {
      id: "giphy",
      label: "Giphy",
      envVar: "GIPHY_API_KEY",
      kind: "GIFs",
      placeholder: "Search reaction GIFs (e.g. celebration)",
    },
  ]);

  // ---------- Module Runtime State ----------

  let booted = false;
  let activeTab = "library"; // library | editor | scrubber | stock
  let activeModal = null;
  let activeModalOpener = null;
  let activeModalRenderFn = null;

  // Media Library state
  let serverAssets = [];
  let serverTotal = 0;
  let offlineAssets = [];
  let libraryLoading = false;
  let libraryError = "";
  let searchQuery = "";
  let mimeFilter = "";
  let searchTimer = null;
  const browserStorageConfig = () => ({
    driver: "local_browser",
    label: "Browser Offline (IndexedDB)",
    costTier: "$0",
    signedUrlTtlSeconds: 900,
    maxImageBytes: MAX_IMAGE_BYTES,
    maxVideoBytes: MAX_OFFLINE_VIDEO_BYTES,
    sharpAvailable: false,
    ffmpegAvailable: false,
    r2Configured: false,
    stockProviders: {
      unsplash: { configured: false },
      pexels: { configured: false },
      giphy: { configured: false },
    },
  });
  let storageConfig = browserStorageConfig();
  let inventoryPicker = null;
  let studioWasVisible = false;
  let observedMediaSession = null;
  let storageRead = 0;
  let inventoryRead = 0;
  let uploadStatusText = "";
  let uploadBusy = false;

  // IndexedDB & Object URL lifecycle
  let idbPromise = null;
  const objectUrls = new Map();

  // Design Editor state
  let designDoc = createTemplateDoc("announcement", "square");
  let designHistory = [];
  let designFuture = [];
  let designSelectedId = "";
  let designShowGuides = true;
  let designDrag = null;
  let designExportAlt = "";
  let designExportBusy = false;
  const designImageCache = new Map();

  // Video Thumbnail Scrubber state
  let scrubberAssetId = "";
  let scrubberAssetName = "";
  let scrubberIsServer = false;
  let scrubberSourceUrl = "";
  let scrubberLocalBlobUrl = "";
  let scrubberDuration = 0;
  let scrubberCurrentTime = 0;
  let scrubberVideoW = 0;
  let scrubberVideoH = 0;
  let scrubberQuality = 0.88;
  let scrubberCapturedBlob = null;
  let scrubberCapturedDataUrl = "";
  let scrubberCapturedTime = 0;
  let scrubberStatus = "";
  let scrubberBusy = false;
  let scrubberCandidates = []; // [{ time, dataUrl, blob }]

  // Stock & Canva state
  let stockProvider = "unsplash";
  let stockQuery = "";
  let stockPage = 1;
  let stockTotal = 0;
  let stockResults = [];
  let stockConfigured = null; // null | true | false
  let stockSetupInfo = null; // { env_var, message }
  let stockStatusMsg = "";
  let stockLoading = false;

  let canvaFile = null;
  let canvaFileMeta = null;
  let canvaPreviewUrl = "";
  let canvaName = "";
  let canvaAlt = "";
  let canvaOpenCompose = true;
  let canvaStatus = "";
  let canvaBusy = false;

  // ---------- Utilities ----------

  function hooks() {
    return window.OmniAppHooks || null;
  }

  function composerMedia() {
    return window.OmniComposerMedia || null;
  }

  function isSignedIn() {
    return Boolean(hooks()?.getBackend?.()?.token);
  }

  function mediaSession() {
    const b = hooks()?.getBackend?.();
    const inComposer = document.getElementById("s-composer")?.classList.contains("active");
    const workspace = inComposer ? activeWorkspaceId() : hooks()?.getWorkspaceId?.();
    return { token: b?.token || "", url: b?.url || "", workspace: b?.token ? String(workspace || "") : "" };
  }

  function sameMediaSession(left, right = mediaSession()) {
    return Boolean(left && left.token === right.token && left.url === right.url && left.workspace === right.workspace);
  }

  function activeWorkspaceId() {
    const compWs = document.getElementById("p-workspace")?.value;
    if (compWs) return Number(compWs) || compWs;
    return hooks()?.getWorkspaceId?.() || null;
  }

  function backendBaseUrl() {
    const raw = String(hooks()?.getBackend?.()?.url || "").trim().replace(/\/+$/, "");
    if (!raw) return "";
    try {
      const u = new URL(raw);
      const isLocal = u.protocol === "http:" && ["localhost", "127.0.0.1"].includes(u.hostname);
      if ((u.protocol !== "https:" && !isLocal) || u.username || u.password || u.search || u.hash) {
        return "";
      }
      return u.origin + (u.pathname === "/" ? "" : u.pathname.replace(/\/+$/, ""));
    } catch {
      return "";
    }
  }

  function wsQueryParams(extra = {}, ws = activeWorkspaceId()) {
    const params = new URLSearchParams();
    if (ws) params.set("workspace_id", String(ws));
    for (const [k, v] of Object.entries(extra)) {
      if (v !== undefined && v !== null && String(v).trim() !== "") {
        params.set(k, String(v).trim());
      }
    }
    const qs = params.toString();
    return qs ? "?" + qs : "";
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null && text !== "") {
      node.textContent = String(text);
    }
    return node;
  }

  function button(label, className, onClick, opts = {}) {
    const b = el("button", className || "ghost small", label);
    b.type = opts.type || "button";
    if (opts.disabled) b.disabled = true;
    if (opts.title) b.title = opts.title;
    if (opts.ariaLabel) b.setAttribute("aria-label", opts.ariaLabel);
    if (opts.ariaPressed !== undefined) b.setAttribute("aria-pressed", String(Boolean(opts.ariaPressed)));
    if (opts.ariaSelected !== undefined) b.setAttribute("aria-selected", String(Boolean(opts.ariaSelected)));
    if (typeof onClick === "function") {
      b.addEventListener("click", onClick);
    }
    return b;
  }

  function cleanStr(val, max = 300) {
    return String(val == null ? "" : val).replace(CONTROL_RE, "").trim().slice(0, max);
  }

  function genId(prefix = "ms_") {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return prefix + crypto.randomUUID().slice(0, 12);
    }
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function notify(msg) {
    if (typeof hooks()?.toast === "function") {
      hooks().toast(msg);
    }
  }

  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KB";
    if (n < 1024 * 1024 * 1024) return (n / (1024 * 1024)).toFixed(1) + " MB";
    return (n / (1024 * 1024 * 1024)).toFixed(2) + " GB";
  }

  function formatTimecode(sec) {
    const n = Number(sec);
    if (!Number.isFinite(n) || n < 0) return "00:00.00";
    const mins = Math.floor(n / 60);
    const rem = n % 60;
    const whole = Math.floor(rem);
    const hundredths = Math.floor((rem - whole) * 100);
    return (
      String(mins).padStart(2, "0") +
      ":" +
      String(whole).padStart(2, "0") +
      "." +
      String(hundredths).padStart(2, "0")
    );
  }

  function shortMimeTag(mime) {
    const m = String(mime || "").toLowerCase();
    if (m === "image/jpeg") return "JPG";
    if (m === "image/png") return "PNG";
    if (m === "image/webp") return "WEBP";
    if (m === "image/gif") return "GIF";
    if (m === "video/mp4") return "MP4";
    if (m === "video/quicktime") return "MOV";
    if (m === "video/webm") return "WEBM";
    const part = m.split("/")[1];
    return part ? part.toUpperCase().slice(0, 8) : "MEDIA";
  }

  function sanitizeFilename(name, fallbackExt = "png") {
    const cleaned = cleanStr(name, 120).replace(/[\\/:*?"<>|]+/g, "-").replace(/\s+/g, "-");
    if (!cleaned) return "omnisocial-media." + fallbackExt;
    return cleaned;
  }

  function isSafeRenderUrl(raw) {
    const u = String(raw || "").trim();
    if (!u) return false;
    if (/^(blob:|data:image\/(png|jpeg|webp|gif);base64,)/i.test(u)) return true;
    if (u.startsWith("/api/")) return true;
    try {
      const parsed = new URL(u);
      const isLocal = parsed.protocol === "http:" && ["localhost", "127.0.0.1"].includes(parsed.hostname);
      return parsed.protocol === "https:" || isLocal;
    } catch {
      return false;
    }
  }

  function resolveRenderUrl(raw) {
    const u = String(raw || "").trim();
    if (!u || !isSafeRenderUrl(u)) return "";
    if (u.startsWith("/api/")) {
      const base = backendBaseUrl();
      return base ? base + u : u;
    }
    return u;
  }

  function safeExternalHttpsUrl(raw) {
    const u = String(raw || "").trim();
    if (!u || u.length > 2048 || /[\s\\]/.test(u)) return "";
    try {
      const parsed = new URL(u);
      if (parsed.protocol !== "https:" || parsed.username || parsed.password) return "";
      const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
      if (!host.includes(".") || /^[\d.]+$/.test(host)) return "";
      if (/\.(localhost|local|internal|lan|home|onion)$/i.test(host)) return "";
      return parsed.href;
    } catch {
      return "";
    }
  }

  function registerObjectUrl(key, blob) {
    if (!key || !blob || typeof URL === "undefined" || typeof URL.createObjectURL !== "function") return "";
    if (objectUrls.has(key)) {
      return objectUrls.get(key);
    }
    let url = "";
    try {
      url = URL.createObjectURL(blob);
    } catch {
      return "";
    }
    objectUrls.set(key, url);
    if (objectUrls.size > MAX_OBJECT_URLS) {
      const oldest = objectUrls.keys().next().value;
      if (oldest && oldest !== key) {
        revokeObjectUrl(oldest);
      }
    }
    return url;
  }

  function revokeObjectUrl(key) {
    if (!key || !objectUrls.has(key)) return;
    const url = objectUrls.get(key);
    objectUrls.delete(key);
    try { URL.revokeObjectURL(url); } catch { /* ignore */ }
  }

  function revokeAllObjectUrls() {
    for (const url of objectUrls.values()) {
      try { URL.revokeObjectURL(url); } catch { /* ignore */ }
    }
    objectUrls.clear();
    if (scrubberLocalBlobUrl) {
      try { URL.revokeObjectURL(scrubberLocalBlobUrl); } catch { /* ignore */ }
      scrubberLocalBlobUrl = "";
    }
    if (canvaPreviewUrl) {
      try { URL.revokeObjectURL(canvaPreviewUrl); } catch { /* ignore */ }
      canvaPreviewUrl = "";
    }
  }

  function copyText(text, triggerBtn, okMsg) {
    const done = () => {
      if (triggerBtn && triggerBtn.isConnected) {
        const orig = triggerBtn.dataset.origLabel || triggerBtn.textContent;
        triggerBtn.dataset.origLabel = orig;
        triggerBtn.textContent = "Copied";
        setTimeout(() => {
          if (triggerBtn.isConnected) triggerBtn.textContent = orig;
        }, 1500);
      }
      notify(okMsg || "Copied to clipboard.");
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(String(text || "")).then(done).catch(() => {
        notify("Could not access clipboard.");
      });
    } else {
      notify("Clipboard is unavailable in this browser context.");
    }
  }

  function triggerBlobDownload(blob, filename) {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = sanitizeFilename(filename);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => {
      try { URL.revokeObjectURL(url); } catch { /* ignore */ }
    }, 3000);
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.addEventListener("load", () => {
        const res = String(reader.result || "");
        const idx = res.indexOf(",");
        resolve(idx >= 0 ? res.slice(idx + 1) : res);
      }, { once: true });
      reader.addEventListener("error", () => reject(new Error("Could not read file bytes.")), { once: true });
      reader.readAsDataURL(blob);
    });
  }

  async function computeSha256Hex(blob) {
    if (!blob || blob.size > 50 * 1024 * 1024) return "";
    if (typeof crypto === "undefined" || !crypto.subtle || typeof crypto.subtle.digest !== "function") return "";
    try {
      const buf = await blob.arrayBuffer();
      const digest = await crypto.subtle.digest("SHA-256", buf);
      return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
    } catch {
      return "";
    }
  }

  function captureActiveInputFocus() {
    const active = document.activeElement;
    if (!active || !active.id) return null;
    if (!["ms-lib-search", "ms-stock-search", "ms-library-tool", "ms-lib-alt", "ms-upload-details"].includes(active.id)) return null;
    return {
      id: active.id,
      start: typeof active.selectionStart === "number" ? active.selectionStart : null,
      end: typeof active.selectionEnd === "number" ? active.selectionEnd : null,
    };
  }

  function restoreActiveInputFocus(snap) {
    if (!snap || !snap.id) return;
    const target = document.getElementById(snap.id);
    if (!target || typeof target.focus !== "function") return;
    target.focus();
    if (snap.start !== null && typeof target.setSelectionRange === "function") {
      try { target.setSelectionRange(snap.start, snap.end ?? snap.start); } catch { /* ignore */ }
    }
  }

  // ---------- Magic-Byte Sniffing & Media File Precheck ----------

  function detectMagicMime(bytes) {
    if (!(bytes instanceof Uint8Array) || bytes.length < 4) return "";
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      bytes.length >= 8 &&
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
      bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
    ) {
      return "image/png";
    }
    // JPEG: FF D8 FF
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      return "image/jpeg";
    }
    // GIF: GIF87a / GIF89a
    if (
      bytes.length >= 6 &&
      bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38 &&
      (bytes[4] === 0x37 || bytes[4] === 0x39) && bytes[5] === 0x61
    ) {
      return "image/gif";
    }
    // WebP: RIFF....WEBP
    if (
      bytes.length >= 12 &&
      bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
    ) {
      return "image/webp";
    }
    // WebM / EBML: 1A 45 DF A3
    if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
      return "video/webm";
    }
    // ISO BMFF (MP4 / MOV): ....ftyp
    if (
      bytes.length >= 12 &&
      bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70
    ) {
      const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
      if (brand === "qt  ") return "video/quicktime";
      return "video/mp4";
    }
    return "";
  }

  async function probeMediaDimensions(blob, mime) {
    if (!blob || typeof document === "undefined") return { width: 0, height: 0, duration: 0 };
    const url = URL.createObjectURL(blob);
    try {
      if (mime.startsWith("image/")) {
        return await new Promise((resolve) => {
          const img = new Image();
          const timer = setTimeout(() => resolve({ width: 0, height: 0, duration: 0 }), 5000);
          img.addEventListener("load", () => {
            clearTimeout(timer);
            resolve({ width: img.naturalWidth || 0, height: img.naturalHeight || 0, duration: 0 });
          }, { once: true });
          img.addEventListener("error", () => {
            clearTimeout(timer);
            resolve({ width: 0, height: 0, duration: 0 });
          }, { once: true });
          img.src = url;
        });
      }
      if (mime.startsWith("video/")) {
        return await new Promise((resolve) => {
          const vid = document.createElement("video");
          vid.preload = "metadata";
          vid.muted = true;
          const timer = setTimeout(() => resolve({ width: 0, height: 0, duration: 0 }), 6000);
          vid.addEventListener("loadedmetadata", () => {
            clearTimeout(timer);
            resolve({
              width: vid.videoWidth || 0,
              height: vid.videoHeight || 0,
              duration: Number.isFinite(vid.duration) ? Math.round(vid.duration * 100) / 100 : 0,
            });
          }, { once: true });
          vid.addEventListener("error", () => {
            clearTimeout(timer);
            resolve({ width: 0, height: 0, duration: 0 });
          }, { once: true });
          vid.src = url;
        });
      }
      return { width: 0, height: 0, duration: 0 };
    } finally {
      try { URL.revokeObjectURL(url); } catch { /* ignore */ }
    }
  }

  async function generateImageThumbDataUrl(blob, maxDim = 420) {
    if (!blob || typeof document === "undefined") return "";
    const url = URL.createObjectURL(blob);
    try {
      return await new Promise((resolve) => {
        const img = new Image();
        const timer = setTimeout(() => resolve(""), 5000);
        img.addEventListener("load", () => {
          clearTimeout(timer);
          try {
            const w = img.naturalWidth || 1;
            const h = img.naturalHeight || 1;
            const scale = Math.min(1, maxDim / Math.max(w, h));
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(w * scale));
            canvas.height = Math.max(1, Math.round(h * scale));
            const ctx = canvas.getContext("2d");
            if (!ctx) return resolve("");
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL("image/jpeg", 0.8));
          } catch {
            resolve("");
          }
        }, { once: true });
        img.addEventListener("error", () => {
          clearTimeout(timer);
          resolve("");
        }, { once: true });
        img.src = url;
      });
    } finally {
      try { URL.revokeObjectURL(url); } catch { /* ignore */ }
    }
  }

  async function validateMediaFile(file, opts = {}) {
    if (!file || typeof file.slice !== "function") {
      return { ok: false, error: "Choose a valid image or video file." };
    }
    if (!file.size || file.size <= 0) {
      return { ok: false, error: "The selected file is empty (0 bytes)." };
    }
    let headerBytes;
    try {
      const ab = await file.slice(0, 16).arrayBuffer();
      headerBytes = new Uint8Array(ab);
    } catch {
      return { ok: false, error: "Could not read file header bytes." };
    }

    const detectedMime = detectMagicMime(headerBytes);
    if (!detectedMime) {
      return {
        ok: false,
        error: "Blocked: file magic bytes do not match PNG, JPEG, WebP, GIF, MP4, MOV, or WebM (spoofed or unsupported format).",
      };
    }

    const isImage = ALLOWED_IMAGE_MIMES.has(detectedMime);
    const isVideo = ALLOWED_VIDEO_MIMES.has(detectedMime);
    if (!isImage && !isVideo) {
      return { ok: false, error: "Unsupported media format: " + detectedMime };
    }
    if (opts.onlyKind === "image" && !isImage) {
      return { ok: false, error: "Please choose a PNG, JPEG, WebP, or GIF image." };
    }
    if (opts.onlyKind === "video" && !isVideo) {
      return { ok: false, error: "Please choose an MP4, MOV, or WebM video." };
    }

    const maxImg = storageConfig.maxImageBytes || MAX_IMAGE_BYTES;
    const maxVid = opts.offlineOnly ? MAX_OFFLINE_VIDEO_BYTES : (storageConfig.maxVideoBytes || MAX_VIDEO_BYTES);
    if (isImage && file.size > maxImg) {
      return {
        ok: false,
        error: "Image exceeds the " + formatBytes(maxImg) + " limit (" + formatBytes(file.size) + ").",
      };
    }
    if (isVideo && file.size > maxVid) {
      return {
        ok: false,
        error: "Video exceeds the " + formatBytes(maxVid) + " limit (" + formatBytes(file.size) + ").",
      };
    }

    const dims = await probeMediaDimensions(file, detectedMime);
    return {
      ok: true,
      mime: detectedMime,
      kind: isVideo ? "video" : "image",
      size: file.size,
      width: dims.width,
      height: dims.height,
      duration: dims.duration,
    };
  }

  // ---------- Offline IndexedDB Store ----------

  function openStudioDb() {
    if (idbPromise) return idbPromise;
    if (typeof indexedDB === "undefined") return Promise.resolve(null);
    idbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(IDB_NAME, IDB_VERSION);
        req.addEventListener("upgradeneeded", () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) {
            db.createObjectStore(IDB_STORE, { keyPath: "id" });
          }
        });
        req.addEventListener("success", () => resolve(req.result));
        req.addEventListener("error", () => {
          idbPromise = null;
          resolve(null);
        });
        req.addEventListener("blocked", () => resolve(null));
      } catch {
        idbPromise = null;
        resolve(null);
      }
    });
    return idbPromise;
  }

  async function idbGetAllAssets() {
    const db = await openStudioDb();
    if (!db) return [];
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).getAll();
        req.addEventListener("success", () => {
          const list = Array.isArray(req.result) ? req.result : [];
          list.sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
          resolve(list);
        });
        req.addEventListener("error", () => resolve([]));
      } catch {
        resolve([]);
      }
    });
  }

  async function idbPutAsset(record) {
    const db = await openStudioDb();
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).put(record);
        tx.addEventListener("complete", () => resolve(true));
        tx.addEventListener("error", () => resolve(false));
        tx.addEventListener("abort", () => resolve(false));
      } catch {
        resolve(false);
      }
    });
  }

  async function idbDeleteAsset(id) {
    const db = await openStudioDb();
    if (!db || !id) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).delete(id);
        tx.addEventListener("complete", () => resolve(true));
        tx.addEventListener("error", () => resolve(false));
        tx.addEventListener("abort", () => resolve(false));
      } catch {
        resolve(false);
      }
    });
  }

  async function idbGetAsset(id) {
    const db = await openStudioDb();
    if (!db || !id) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).get(id);
        req.addEventListener("success", () => resolve(req.result || null));
        req.addEventListener("error", () => resolve(null));
      } catch {
        resolve(null);
      }
    });
  }

  async function saveOfflineAsset(fileOrBlob, meta = {}) {
    const id = meta.id || genId("loc_");
    const mime = meta.mime || fileOrBlob.type || "image/png";
    const isVideo = mime.startsWith("video/");
    const thumbDataUrl = meta.thumbnail_data_url || (isVideo ? "" : await generateImageThumbDataUrl(fileOrBlob));
    const sha256 = meta.sha256 || (await computeSha256Hex(fileOrBlob));
    const durationSec = Number(meta.duration_sec) || 0;
    const record = {
      id,
      filename: cleanStr(meta.filename || fileOrBlob.name || ("media." + shortMimeTag(mime).toLowerCase()), 160),
      mime_type: mime,
      media_kind: isVideo ? "video" : "image",
      size_bytes: Number(meta.size_bytes || fileOrBlob.size) || 0,
      width: Number(meta.width) || 0,
      height: Number(meta.height) || 0,
      duration_ms: Math.round(durationSec * 1000),
      alt_text: cleanStr(meta.alt_text || "", 1000),
      tags: Array.isArray(meta.tags) ? meta.tags : [],
      storage_driver: "local_browser",
      status: "ready",
      source: meta.source || "upload",
      sha256,
      thumbnail_data_url: thumbDataUrl,
      blob: fileOrBlob,
      created_at: new Date().toISOString(),
      is_offline: true,
    };
    const saved = await idbPutAsset(record);
    if (!saved) {
      throw new Error("Could not write asset to offline IndexedDB storage.");
    }
    await loadOfflineAssets();
    return normalizeAsset(record);
  }

  async function loadOfflineAssets() {
    const rows = await idbGetAllAssets();
    offlineAssets = rows.map(normalizeAsset).filter(Boolean);
    return offlineAssets;
  }

  // ---------- Server API Normalization & Requests (1-to-1 media-routes.js) ----------

  function storageDriverLabel(driver) {
    const d = String(driver || "").toLowerCase();
    if (d === "s3_r2" || d === "r2" || d === "s3" || d === "s3_compatible" || d === "cloudflare_r2") {
      return "Cloudflare R2";
    }
    if (d === "local_disk" || d === "local" || d === "disk") {
      return "Local Disk";
    }
    return "Browser Offline";
  }

  function storageDriverIsR2(driver) {
    const d = String(driver || "").toLowerCase();
    return d === "s3_r2" || d === "r2" || d === "s3" || d === "s3_compatible" || d === "cloudflare_r2";
  }

  function normalizeAsset(raw) {
    if (!raw || typeof raw !== "object") return null;
    const id = String(raw.id || raw.asset_id || genId("med_"));
    const mime = String(raw.mime_type || raw.mime || raw.content_type || "").toLowerCase();
    const isOffline = Boolean(raw.is_offline || raw.storage_driver === "local_browser");
    let blobUrl = "";
    if (raw.blob instanceof Blob) {
      blobUrl = registerObjectUrl(id, raw.blob);
    }
    const rawUrl = raw.url || raw.signed_url || raw.blob_url || raw.public_url || "";
    const resolvedUrl = blobUrl || resolveRenderUrl(rawUrl) || (!isOffline && id ? resolveRenderUrl("/api/media/" + encodeURIComponent(id) + "/blob") : "");
    const rawThumb = raw.thumbnail_url || raw.thumb_url || raw.thumbnail_data_url || raw.poster_url || "";
    const resolvedThumb = resolveRenderUrl(rawThumb) || (mime.startsWith("image/") ? resolvedUrl : "");
    const kind = raw.media_kind === "video" || raw.media_kind === "image"
      ? raw.media_kind
      : (mime.startsWith("video/") ? "video" : "image");

    const durMs = Number(raw.duration_ms);
    const durSec = Number.isFinite(durMs) && durMs > 0
      ? Math.round((durMs / 1000) * 100) / 100
      : (Number(raw.duration_sec ?? raw.duration ?? 0) || 0);

    return {
      id,
      workspace_id: raw.workspace_id ?? null,
      filename: cleanStr(raw.filename || raw.original_name || raw.name || "Untitled media", 180),
      mime_type: mime || "application/octet-stream",
      kind,
      media_kind: kind,
      size_bytes: Number(raw.size_bytes ?? raw.size ?? 0) || 0,
      width: Number(raw.width ?? 0) || 0,
      height: Number(raw.height ?? 0) || 0,
      duration_sec: durSec,
      duration_ms: Math.round(durSec * 1000),
      alt_text: cleanStr(raw.alt_text ?? raw.altText ?? "", 1000),
      tags: Array.isArray(raw.tags) ? raw.tags.map((t) => cleanStr(t, 40)).filter(Boolean) : [],
      storage_driver: String(raw.storage_driver || raw.driver || (isOffline ? "local_browser" : storageConfig.driver || "local_disk")),
      status: String(raw.status || "ready").toLowerCase(),
      sha256: String(raw.sha256 || ""),
      source: String(raw.source || "upload"),
      url: resolvedUrl,
      signed_url_expires_at: raw.signed_url_expires_at || "",
      thumbnail_url: resolvedThumb,
      created_at: raw.created_at || raw.createdAt || "",
      updated_at: raw.updated_at || raw.updatedAt || "",
      is_offline: isOffline,
    };
  }

  function getCombinedAssets() {
    const merged = [];
    const seen = new Set();
    for (const a of serverAssets) {
      if (a && !seen.has(a.id)) {
        seen.add(a.id);
        merged.push(a);
      }
    }
    for (const a of offlineAssets) {
      if (a && !seen.has(a.id)) {
        seen.add(a.id);
        merged.push(a);
      }
    }
    return merged;
  }

  function filterAssetsLocal(list) {
    const q = searchQuery.trim().toLowerCase();
    const mf = mimeFilter.trim().toLowerCase();
    return list.filter((a) => {
      if (mf) {
        if (mf === "image/" || mf === "video/") {
          if (!a.mime_type.startsWith(mf)) return false;
        } else if (a.mime_type !== mf) {
          return false;
        }
      }
      if (!q) return true;
      const tagsTxt = Array.isArray(a.tags) ? a.tags.join(" ") : "";
      const hay = (a.filename + " " + a.alt_text + " " + a.mime_type + " " + tagsTxt + " " + storageDriverLabel(a.storage_driver)).toLowerCase();
      return hay.includes(q);
    });
  }

  async function loadStorageConfig() {
    const session = mediaSession(), read = ++storageRead;
    const current = () => read === storageRead && sameMediaSession(session);
    if (!session.token || !session.workspace || !hooks()?.beFetch) {
      storageConfig = browserStorageConfig();
      return storageConfig;
    }
    try {
      const res = await hooks().beFetch("/api/media/storage-config" + wsQueryParams({}, session.workspace));
      if (!current()) return storageConfig;
      const driver = String(res?.driver || res?.storage_driver || "local_disk");
      const limits = res?.limits || {};
      const caps = res?.capabilities || {};
      const stockProvs = res?.stock_providers || {};
      storageConfig = {
        driver,
        label: res?.label || storageDriverLabel(driver),
        costTier: res?.cost_tier || "$0",
        signedUrlTtlSeconds: Number(res?.signed_url_ttl_seconds) || 900,
        maxImageBytes: Number(limits.image_max_bytes || res?.max_image_bytes || MAX_IMAGE_BYTES),
        maxVideoBytes: Number(limits.video_max_bytes || res?.max_video_bytes || MAX_VIDEO_BYTES),
        sharpAvailable: Boolean(caps.sharp),
        ffmpegAvailable: Boolean(caps.ffmpeg),
        r2Configured: storageDriverIsR2(driver),
        stockProviders: {
          unsplash: { configured: Boolean(stockProvs.unsplash?.configured) },
          pexels: { configured: Boolean(stockProvs.pexels?.configured) },
          giphy: { configured: Boolean(stockProvs.giphy?.configured) },
        },
      };
      return storageConfig;
    } catch {
      if (!current()) return storageConfig;
      storageConfig = {
        driver: "local_disk",
        label: "Local Disk",
        costTier: "$0",
        signedUrlTtlSeconds: 900,
        maxImageBytes: MAX_IMAGE_BYTES,
        maxVideoBytes: MAX_VIDEO_BYTES,
        sharpAvailable: false,
        ffmpegAvailable: false,
        r2Configured: false,
        stockProviders: {
          unsplash: { configured: false },
          pexels: { configured: false },
          giphy: { configured: false },
        },
      };
      return storageConfig;
    }
  }

  async function loadServerAssets() {
    const session = mediaSession(), read = ++inventoryRead;
    const current = () => read === inventoryRead && sameMediaSession(session);
    if (!session.token || !session.workspace || !hooks()?.beFetch) {
      serverAssets = [];
      serverTotal = 0;
      libraryError = "";
      return [];
    }
    libraryLoading = true;
    libraryError = "";
    renderStudio();
    try {
      const queryObj = {
        q: searchQuery.trim() || undefined,
        limit: 100,
        offset: 0,
      };
      if (mimeFilter === "image/") queryObj.kind = "image";
      else if (mimeFilter === "video/") queryObj.kind = "video";
      else if (mimeFilter) queryObj.mime = mimeFilter;

      const res = await hooks().beFetch("/api/media" + wsQueryParams(queryObj, session.workspace));
      if (!current()) return [];
      if (res?.storage_driver) {
        storageConfig.driver = String(res.storage_driver);
        storageConfig.label = storageDriverLabel(res.storage_driver);
        storageConfig.r2Configured = storageDriverIsR2(res.storage_driver);
      }
      const list = Array.isArray(res?.items)
        ? res.items
        : Array.isArray(res?.media)
          ? res.media
          : Array.isArray(res?.assets)
            ? res.assets
            : [];
      serverAssets = list.map(normalizeAsset).filter(Boolean);
      serverTotal = Number(res?.total ?? serverAssets.length) || serverAssets.length;
      return serverAssets;
    } catch (err) {
      if (!current()) return [];
      libraryError = err?.message || "Could not load server media. Showing offline browser assets.";
      serverAssets = [];
      serverTotal = 0;
      return [];
    } finally {
      if (current()) {
        libraryLoading = false;
        renderStudio();
      }
    }
  }

  async function uploadRawMultipart(path, fileOrBlob, fields = {}) {
    const base = backendBaseUrl();
    const token = hooks()?.getBackend?.()?.token || "";
    if (!base || !token) throw new Error("Server session unavailable.");
    const fd = new FormData();
    fd.append("file", fileOrBlob, sanitizeFilename(fields.filename || fileOrBlob.name || "upload.bin"));
    for (const [k, v] of Object.entries(fields)) {
      if (v !== undefined && v !== null && String(v) !== "") {
        fd.append(k, String(v));
      }
    }
    const res = await fetch(base + path, {
      method: "POST",
      headers: { Authorization: "Bearer " + token },
      body: fd,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw Object.assign(new Error(data?.error || "Upload failed (" + res.status + ")."), {
        status: res.status,
        code: data?.code,
      });
    }
    return data;
  }

  async function uploadMediaAsset(fileOrBlob, opts = {}) {
    const validation = await validateMediaFile(fileOrBlob, {
      onlyKind: opts.onlyKind,
      offlineOnly: !isSignedIn(),
    });
    if (!validation.ok) {
      throw new Error(validation.error);
    }

    const filename = sanitizeFilename(
      opts.filename || fileOrBlob.name || ("media." + shortMimeTag(validation.mime).toLowerCase()),
      shortMimeTag(validation.mime).toLowerCase()
    );
    const altText = cleanStr(opts.altText || "", 1000);
    const canonicalSource = ["upload", "canvas", "stock", "canva", "ai", "clip"].includes(opts.source)
      ? opts.source
      : "upload";
    const tags = Array.isArray(opts.tags) ? opts.tags.map((t) => cleanStr(t, 40)).filter(Boolean) : [];
    const ws = activeWorkspaceId();

    if (isSignedIn() && hooks()?.beFetch) {
      try {
        const useMultipartFirst = fileOrBlob.size > 12 * 1024 * 1024;
        let data = null;
        if (useMultipartFirst) {
          data = await uploadRawMultipart("/api/media" + wsQueryParams(), fileOrBlob, {
            filename,
            alt_text: altText,
            source: canonicalSource,
            workspace_id: ws || "",
            tags: tags.length ? JSON.stringify(tags) : "",
          });
        } else {
          const base64 = await blobToBase64(fileOrBlob);
          data = await hooks().beFetch("/api/media" + wsQueryParams(), {
            method: "POST",
            body: JSON.stringify({
              workspace_id: ws || undefined,
              filename,
              mime_type: validation.mime,
              alt_text: altText,
              tags,
              source: canonicalSource,
              content_base64: base64,
            }),
          });
        }
        const rawAsset = data?.item || data?.media || data?.asset || data;
        const normalized = normalizeAsset(rawAsset);
        if (normalized) {
          serverAssets = [normalized, ...serverAssets.filter((a) => a.id !== normalized.id)];
          serverTotal = Math.max(serverTotal + 1, serverAssets.length);
          renderStudio();
          return { asset: normalized, mode: "server" };
        }
      } catch (serverErr) {
        // Reject hard validation errors (magic bytes, spoofed ext, file too large) without silently hiding them
        if (
          serverErr?.status === 400 ||
          serverErr?.status === 413 ||
          serverErr?.status === 415 ||
          ["INVALID_MAGIC_BYTES", "SPOOFED_EXTENSION", "FILE_TOO_LARGE"].includes(serverErr?.code)
        ) {
          throw serverErr;
        }
        if (serverErr?.status === 401 || serverErr?.status === 403) {
          throw new Error("Your server did not take the file. Log in again, then add it once more.");
        }
        // Offline / network fallback to IndexedDB when server is unreachable
        if (validation.kind === "video" && fileOrBlob.size > MAX_OFFLINE_VIDEO_BYTES) {
          throw new Error("Server upload failed and video exceeds the 100 MB offline browser fallback limit.");
        }
        const savedOffline = await saveOfflineAsset(fileOrBlob, {
          filename,
          mime: validation.mime,
          size_bytes: validation.size,
          width: validation.width,
          height: validation.height,
          duration_sec: validation.duration,
          alt_text: altText,
          tags,
          source: canonicalSource,
        });
        renderStudio();
        return {
          asset: savedOffline,
          mode: "offline_fallback",
          notice: serverErr?.status ? "Your server had a problem, so the file is only in this browser." : "Your server could not be reached, so the file is only in this browser.",
        };
      }
    }

    const offline = await saveOfflineAsset(fileOrBlob, {
      filename,
      mime: validation.mime,
      size_bytes: validation.size,
      width: validation.width,
      height: validation.height,
      duration_sec: validation.duration,
      alt_text: altText,
      tags,
      source: canonicalSource,
    });
    renderStudio();
    return { asset: offline, mode: "offline" };
  }

  async function updateAssetAltText(asset, nextAlt) {
    const cleanAlt = cleanStr(nextAlt, 1000);
    if (asset.is_offline) {
      const rec = await idbGetAsset(asset.id);
      if (!rec) throw new Error("Offline asset not found.");
      rec.alt_text = cleanAlt;
      await idbPutAsset(rec);
      await loadOfflineAssets();
      renderStudio();
      return normalizeAsset(rec);
    }
    const res = await hooks().beFetch("/api/media/" + encodeURIComponent(asset.id) + wsQueryParams(), {
      method: "PATCH",
      body: JSON.stringify({
        alt_text: cleanAlt,
      }),
    });
    const updated = normalizeAsset(res?.item || res?.media || res?.asset || { ...asset, alt_text: cleanAlt });
    serverAssets = serverAssets.map((a) => (a.id === asset.id ? updated : a));
    renderStudio();
    return updated;
  }

  async function deleteAsset(asset) {
    const ok = typeof hooks()?.askConfirm === "function"
      ? await hooks().askConfirm("Delete \"" + asset.filename + "\" from your Media Library? This cannot be undone.", { safeDefault: true })
      : await openInlineConfirm("Delete media asset?", "Delete \"" + asset.filename + "\" permanently from " + storageDriverLabel(asset.storage_driver) + "?");
    if (!ok) return false;

    if (asset.is_offline) {
      revokeObjectUrl(asset.id);
      await idbDeleteAsset(asset.id);
      await loadOfflineAssets();
      renderStudio();
      notify("Deleted from offline Media Library.");
      return true;
    }

    await hooks().beFetch("/api/media/" + encodeURIComponent(asset.id) + wsQueryParams(), {
      method: "DELETE",
    });
    serverAssets = serverAssets.filter((a) => a.id !== asset.id);
    serverTotal = Math.max(0, serverTotal - 1);
    renderStudio();
    notify("Media asset deleted.");
    return true;
  }

  async function attachVideoThumbnail(assetId, isOffline, jpegBlob, timestampSec, width) {
    const dataUrl = "data:image/jpeg;base64," + (await blobToBase64(jpegBlob));
    if (isOffline) {
      const rec = await idbGetAsset(assetId);
      if (!rec) throw new Error("Offline video asset not found.");
      rec.thumbnail_data_url = dataUrl;
      await idbPutAsset(rec);
      await loadOfflineAssets();
      renderStudio();
      return { ok: true, thumbnail_url: dataUrl, method: "offline" };
    }

    const base64 = dataUrl.split(",")[1] || "";
    const res = await hooks().beFetch("/api/media/" + encodeURIComponent(assetId) + "/thumbnail" + wsQueryParams(), {
      method: "POST",
      body: JSON.stringify({
        content_base64: base64,
        mime_type: "image/jpeg",
        timestamp_seconds: Number(timestampSec) || 0,
        width: width || undefined,
      }),
    });
    const updatedItem = res?.item ? normalizeAsset(res.item) : null;
    const thumbUrl = resolveRenderUrl(res?.thumbnail_url || updatedItem?.thumbnail_url || "") || dataUrl;
    serverAssets = serverAssets.map((a) => (a.id === assetId ? (updatedItem || { ...a, thumbnail_url: thumbUrl }) : a));
    renderStudio();
    return { ok: true, thumbnail_url: thumbUrl, method: res?.method || "upload" };
  }

  async function extractVideoThumbnailServerFfmpeg(assetId, timestampSec, width) {
    const res = await hooks().beFetch("/api/media/" + encodeURIComponent(assetId) + "/thumbnail" + wsQueryParams(), {
      method: "POST",
      body: JSON.stringify({
        timestamp_seconds: Math.max(0, Number(timestampSec) || 0),
        width: width || undefined,
      }),
    });
    const updatedItem = res?.item ? normalizeAsset(res.item) : null;
    const thumbUrl = resolveRenderUrl(res?.thumbnail_url || updatedItem?.thumbnail_url || "");
    serverAssets = serverAssets.map((a) => (a.id === assetId ? (updatedItem || { ...a, thumbnail_url: thumbUrl }) : a));
    renderStudio();
    return { ok: true, thumbnail_url: thumbUrl, method: res?.method || "ffmpeg" };
  }

  // ---------- Compose Attachment Bridge ----------

  async function attachAssetToCompose(asset, opts = {}) {
    if (!asset) return false;
    if (!asset.is_offline && asset.media_kind === "video" && asset.workspace_id && asset.id) {
      if (opts.appendSlide) { notify("Use the private video in a Team Reel draft, not as a carousel slide."); return false; }
      return (await hooks()?.attachTeamVideoFromStudio?.(asset)) === true;
    }
    if (hooks()?.hasPrivateVideoDraft?.()) {
      notify("Remove the private Team video before using a different attachment.");
      return false;
    }
    const mediaInput = document.getElementById("p-media");
    const targetSrc = asset.is_offline ? (asset.thumbnail_url || asset.url) : asset.url;
    if (mediaInput && targetSrc) {
      mediaInput.value = targetSrc;
      mediaInput.dispatchEvent(new Event("input", { bubbles: true }));
      mediaInput.dispatchEvent(new Event("change", { bubbles: true }));
    }

    const cm = composerMedia();
    if (cm && typeof cm.setItems === "function" && targetSrc) {
      const existing = typeof cm.getItems === "function" ? cm.getItems() : [];
      const nextItem = {
        id: genId("sl_"),
        assetId: "",
        name: asset.filename || "Media Studio asset",
        src: targetSrc,
        thumbSrc: asset.thumbnail_url || targetSrc,
        kind: asset.kind || (asset.mime_type?.startsWith("video/") ? "video" : "image"),
        mime: asset.mime_type || "",
        size: asset.size_bytes || 0,
        width: asset.width || 0,
        height: asset.height || 0,
        duration: asset.duration_sec || 0,
        storage: asset.storage_driver || "",
      };
      if (opts.appendSlide && existing.length > 0 && existing.length < 10) {
        cm.setItems([...existing, nextItem]);
      } else {
        cm.setItems([nextItem]);
      }
    }

    if (asset.alt_text) {
      const altInput = document.getElementById("cr-main-alt");
      if (altInput && !altInput.value.trim()) {
        altInput.value = asset.alt_text;
        altInput.dispatchEvent(new Event("input", { bubbles: true }));
      }
    }

    hooks()?.renderPreview?.();
    hooks()?.saveComposerDraft?.();
    hooks()?.updateCount?.();
    if (opts.openCompose !== false) {
      hooks()?.openSection?.("composer");
    }
    notify("Attached \"" + asset.filename + "\" in Compose.");
    return true;
  }

  // ---------- Accessible Dialog Helpers ----------

  function closeModal() {
    if (!activeModal) return;
    const dlg = activeModal;
    activeModalRenderFn = null;
    if (dlg.open) dlg.close();
    dlg.remove();
    activeModal = null;
    if (inventoryPicker === dlg) {
      inventoryPicker = null;
      refreshStudioOnDemand();
    }
    if (activeModalOpener && typeof activeModalOpener.focus === "function" && activeModalOpener.isConnected) {
      activeModalOpener.focus();
    }
    activeModalOpener = null;
  }

  function openModal(titleText, subtitleText, buildBody, opener, extraClass = "") {
    closeModal();
    activeModalOpener = opener || document.activeElement;
    const dlg = el("dialog", ("ask cr-dialog ta-hitl-dialog " + extraClass).trim());
    dlg.setAttribute("aria-labelledby", "ms-modal-title");
    activeModal = dlg;

    const pad = el("div", "ask-pad");
    const head = el("div", "cr-modal-head");
    const titleWrap = el("div");
    const h2 = el("h2", "sheet-title", titleText);
    h2.id = "ms-modal-title";
    titleWrap.appendChild(h2);
    if (subtitleText) titleWrap.appendChild(el("p", "sub", subtitleText));
    const closeBtn = button("Close", "ghost small", closeModal);
    head.append(titleWrap, closeBtn);

    const body = el("div", "cr-modal-body");
    const renderBody = () => {
      const focusSnap = captureActiveInputFocus();
      body.replaceChildren();
      buildBody(body, closeModal, renderBody);
      restoreActiveInputFocus(focusSnap);
    };
    activeModalRenderFn = renderBody;
    renderBody();

    pad.append(head, body);
    dlg.appendChild(pad);
    dlg.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeModal();
    });
    document.body.appendChild(dlg);
    dlg.showModal();
    return dlg;
  }

  function openInlineConfirm(titleText, messageText) {
    return new Promise((resolve) => {
      let settled = false;
      const finish = (val) => {
        if (settled) return;
        settled = true;
        closeModal();
        resolve(val);
      };
      openModal(titleText, "", (body) => {
        body.appendChild(el("p", "desc", messageText));
        const actions = el("div", "ask-actions");
        actions.append(
          button("Cancel", "ghost", () => finish(false)),
          button("Confirm delete", "ghost danger-text", () => finish(true))
        );
        body.appendChild(actions);
      });
    });
  }

  // ---------- Pure-Canvas $0 Design Editor Engine (PZ-079) ----------

  function findPreset(presetId) {
    return DESIGN_PRESETS.find((p) => p.id === presetId) || DESIGN_PRESETS[0];
  }

  function cloneDoc(doc) {
    return JSON.parse(JSON.stringify(doc));
  }

  function createTemplateDoc(templateName, presetId = "square") {
    const preset = findPreset(presetId);
    const w = preset.width;
    const h = preset.height;
    const scale = Math.min(w, h) / 1080;

    if (templateName === "quote") {
      return {
        presetId: preset.id,
        width: w,
        height: h,
        bg: { mode: "linear", angle: 135, colorA: "#18181b", colorB: "#3b0764" },
        layers: [
          {
            id: genId("ly_"),
            type: "shape",
            shape: "line",
            label: "Accent Rule",
            x: Math.round(w * 0.1),
            y: Math.round(h * 0.24),
            w: Math.round(120 * scale),
            h: Math.round(8 * scale),
            radius: 4,
            fill: "#a78bfa",
            stroke: "",
            opacity: 1,
            badgeText: "",
          },
          {
            id: genId("ly_"),
            type: "text",
            role: "headline",
            label: "Quote Headline",
            text: "Consistency beats intensity every single week.",
            x: Math.round(w * 0.1),
            y: Math.round(h * 0.34),
            maxWidth: Math.round(w * 0.8),
            fontSize: Math.round(68 * scale),
            fontWeight: "700",
            fontFamily: "Geist, system-ui, sans-serif",
            align: "left",
            color: "#ffffff",
            bgFill: "",
            paddingX: 0,
            paddingY: 0,
            radius: 0,
          },
          {
            id: genId("ly_"),
            type: "text",
            role: "subhead",
            label: "Attribution",
            text: "— OmniSocial Creator Playbook",
            x: Math.round(w * 0.1),
            y: Math.round(h * 0.72),
            maxWidth: Math.round(w * 0.8),
            fontSize: Math.round(32 * scale),
            fontWeight: "500",
            fontFamily: "Geist, system-ui, sans-serif",
            align: "left",
            color: "#d4d4d8",
            bgFill: "",
            paddingX: 0,
            paddingY: 0,
            radius: 0,
          },
        ],
      };
    }

    if (templateName === "feature") {
      return {
        presetId: preset.id,
        width: w,
        height: h,
        bg: { mode: "linear", angle: 135, colorA: "#ffffff", colorB: "#f4f4f5" },
        layers: [
          {
            id: genId("ly_"),
            type: "shape",
            shape: "badge",
            label: "Category Badge",
            x: Math.round(w * 0.1),
            y: Math.round(h * 0.16),
            w: Math.round(280 * scale),
            h: Math.round(54 * scale),
            radius: 999,
            fill: "#6938dc",
            stroke: "",
            opacity: 1,
            badgeText: "NEW RELEASE",
            textColor: "#ffffff",
          },
          {
            id: genId("ly_"),
            type: "text",
            role: "headline",
            label: "Feature Headline",
            text: "Plan 30 days of content in 15 minutes",
            x: Math.round(w * 0.1),
            y: Math.round(h * 0.3),
            maxWidth: Math.round(w * 0.8),
            fontSize: Math.round(72 * scale),
            fontWeight: "800",
            fontFamily: "Geist, system-ui, sans-serif",
            align: "left",
            color: "#18181b",
            bgFill: "",
            paddingX: 0,
            paddingY: 0,
            radius: 0,
          },
          {
            id: genId("ly_"),
            type: "text",
            role: "subhead",
            label: "Subhead",
            text: "Local-first scheduling, visual carousel studio, and zero monthly lock-in.",
            x: Math.round(w * 0.1),
            y: Math.round(h * 0.62),
            maxWidth: Math.round(w * 0.78),
            fontSize: Math.round(34 * scale),
            fontWeight: "400",
            fontFamily: "Geist, system-ui, sans-serif",
            align: "left",
            color: "#52525b",
            bgFill: "",
            paddingX: 0,
            paddingY: 0,
            radius: 0,
          },
          {
            id: genId("ly_"),
            type: "text",
            role: "cta",
            label: "CTA Pill",
            text: "Try it free today ->",
            x: Math.round(w * 0.1),
            y: Math.round(h * 0.8),
            maxWidth: Math.round(w * 0.6),
            fontSize: Math.round(30 * scale),
            fontWeight: "600",
            fontFamily: "Geist, system-ui, sans-serif",
            align: "left",
            color: "#ffffff",
            bgFill: "#6938dc",
            paddingX: Math.round(28 * scale),
            paddingY: Math.round(16 * scale),
            radius: Math.round(14 * scale),
          },
        ],
      };
    }

    if (templateName === "blank") {
      return {
        presetId: preset.id,
        width: w,
        height: h,
        bg: { mode: "solid", angle: 0, colorA: "#ffffff", colorB: "#f4f4f5" },
        layers: [],
      };
    }

    return {
      presetId: preset.id,
      width: w,
      height: h,
      bg: { mode: "linear", angle: 135, colorA: "#18181b", colorB: "#4c1d95" },
      layers: [
        {
          id: genId("ly_"),
          type: "shape",
          shape: "badge",
          label: "Top Badge",
          x: Math.round(w * 0.5 - 150 * scale),
          y: Math.round(h * 0.16),
          w: Math.round(300 * scale),
          h: Math.round(52 * scale),
          radius: 999,
          fill: "#6938dc",
          stroke: "#a78bfa",
          opacity: 0.96,
          badgeText: "STUDIO UPDATE",
          textColor: "#ffffff",
        },
        {
          id: genId("ly_"),
          type: "text",
          role: "headline",
          label: "Headline",
          text: "Design crisp social graphics in seconds",
          x: Math.round(w * 0.5),
          y: Math.round(h * 0.36),
          maxWidth: Math.round(w * 0.82),
          fontSize: Math.round(74 * scale),
          fontWeight: "800",
          fontFamily: "Geist, system-ui, sans-serif",
          align: "center",
          color: "#ffffff",
          bgFill: "",
          paddingX: 0,
          paddingY: 0,
          radius: 0,
        },
        {
          id: genId("ly_"),
          type: "text",
          role: "subhead",
          label: "Subhead",
          text: "100% browser-native Canvas studio · Zero watermarks · Export to Compose",
          x: Math.round(w * 0.5),
          y: Math.round(h * 0.62),
          maxWidth: Math.round(w * 0.76),
          fontSize: Math.round(32 * scale),
          fontWeight: "400",
          fontFamily: "Geist, system-ui, sans-serif",
          align: "center",
          color: "#e4e4e7",
          bgFill: "",
          paddingX: 0,
          paddingY: 0,
          radius: 0,
        },
        {
          id: genId("ly_"),
          type: "text",
          role: "cta",
          label: "CTA Button",
          text: "Read the guide ->",
          x: Math.round(w * 0.5),
          y: Math.round(h * 0.79),
          maxWidth: Math.round(w * 0.6),
          fontSize: Math.round(32 * scale),
          fontWeight: "600",
          fontFamily: "Geist, system-ui, sans-serif",
          align: "center",
          color: "#18181b",
          bgFill: "#ffffff",
          paddingX: Math.round(34 * scale),
          paddingY: Math.round(18 * scale),
          radius: 999,
        },
      ],
    };
  }

  function pushHistorySnapshot() {
    designHistory.push(cloneDoc(designDoc));
    if (designHistory.length > MAX_HISTORY_STEPS) {
      designHistory.shift();
    }
    designFuture = [];
  }

  function undoDesign() {
    if (!designHistory.length) return;
    designFuture.push(cloneDoc(designDoc));
    designDoc = designHistory.pop();
    if (!designDoc.layers.some((l) => l.id === designSelectedId)) {
      designSelectedId = designDoc.layers[0]?.id || "";
    }
    redrawAllEditorCanvases();
    renderStudio();
  }

  function redoDesign() {
    if (!designFuture.length) return;
    designHistory.push(cloneDoc(designDoc));
    designDoc = designFuture.pop();
    if (!designDoc.layers.some((l) => l.id === designSelectedId)) {
      designSelectedId = designDoc.layers[0]?.id || "";
    }
    redrawAllEditorCanvases();
    renderStudio();
  }

  function switchDesignPreset(presetId) {
    const next = findPreset(presetId);
    if (!next || next.id === designDoc.presetId) return;
    pushHistorySnapshot();
    const rx = next.width / (designDoc.width || 1080);
    const ry = next.height / (designDoc.height || 1080);
    const rMin = Math.min(rx, ry);
    designDoc.presetId = next.id;
    designDoc.width = next.width;
    designDoc.height = next.height;
    for (const layer of designDoc.layers) {
      layer.x = Math.round(layer.x * rx);
      layer.y = Math.round(layer.y * ry);
      if (layer.maxWidth) layer.maxWidth = Math.round(layer.maxWidth * rx);
      if (layer.w) layer.w = Math.round(layer.w * rMin);
      if (layer.h) layer.h = Math.round(layer.h * rMin);
      if (layer.fontSize) layer.fontSize = Math.max(18, Math.round(layer.fontSize * rMin));
    }
    redrawAllEditorCanvases();
    renderStudio();
  }

  function loadDesignImage(src) {
    if (!src) return Promise.resolve(null);
    const cached = designImageCache.get(src);
    if (cached && cached.complete && cached.naturalWidth > 0) {
      return Promise.resolve(cached);
    }
    return new Promise((resolve) => {
      const img = new Image();
      if (!src.startsWith("data:") && !src.startsWith("blob:")) {
        img.crossOrigin = "anonymous";
      }
      img.addEventListener("load", () => {
        designImageCache.set(src, img);
        if (designImageCache.size > 60) designImageCache.delete(designImageCache.keys().next().value);
        resolve(img);
      }, { once: true });
      img.addEventListener("error", () => resolve(null), { once: true });
      img.src = src;
    });
  }

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    const radius = Math.max(0, Math.min(r || 0, Math.min(w, h) / 2));
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function wrapCanvasLines(ctx, text, maxWidth) {
    const rawLines = String(text || "").split("\n");
    const lines = [];
    const limit = Math.max(80, Number(maxWidth) || 800);
    for (const raw of rawLines) {
      const words = raw.split(/\s+/).filter(Boolean);
      if (!words.length) {
        lines.push("");
        continue;
      }
      let current = words[0];
      for (let i = 1; i < words.length; i++) {
        const candidate = current + " " + words[i];
        if (ctx.measureText(candidate).width <= limit) {
          current = candidate;
        } else {
          lines.push(current);
          current = words[i];
        }
      }
      lines.push(current);
    }
    return lines.length ? lines : [""];
  }

  function computeLayerBounds(ctx, layer) {
    if (layer.type === "shape" || layer.type === "image") {
      return {
        x: layer.x,
        y: layer.y,
        w: Math.max(24, Number(layer.w) || 200),
        h: Math.max(12, Number(layer.h) || 120),
      };
    }
    if (layer.type === "text") {
      const size = Math.max(14, Number(layer.fontSize) || 48);
      const weight = layer.fontWeight || "700";
      const family = layer.fontFamily || "Geist, system-ui, sans-serif";
      ctx.save();
      ctx.font = weight + " " + size + "px " + family;
      const lines = wrapCanvasLines(ctx, layer.text || "", layer.maxWidth || 800);
      let widest = 60;
      for (const line of lines) {
        widest = Math.max(widest, ctx.measureText(line).width);
      }
      ctx.restore();
      const lineH = Math.round(size * 1.24);
      const padX = Number(layer.paddingX) || 0;
      const padY = Number(layer.paddingY) || 0;
      const boxW = Math.round(widest + padX * 2);
      const boxH = Math.round(lines.length * lineH + padY * 2);
      let bx = layer.x - padX;
      if (layer.align === "center") bx = layer.x - boxW / 2;
      else if (layer.align === "right") bx = layer.x - boxW + padX;
      return { x: Math.round(bx), y: Math.round(layer.y - padY), w: boxW, h: boxH, lines, lineH };
    }
    return { x: 0, y: 0, w: 0, h: 0 };
  }

  function drawDesignOnCanvas(canvas, doc, opts = {}) {
    if (!canvas || !doc) return;
    const w = doc.width || 1080;
    const h = doc.height || 1080;
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);

    // 1. Background
    const bg = doc.bg || { mode: "solid", colorA: "#18181b", colorB: "#4c1d95", angle: 135 };
    if (bg.mode === "linear") {
      const rad = ((Number(bg.angle) || 0) * Math.PI) / 180;
      const cx = w / 2;
      const cy = h / 2;
      const len = Math.hypot(w, h) / 2;
      const dx = Math.cos(rad) * len;
      const dy = Math.sin(rad) * len;
      const grad = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
      grad.addColorStop(0, bg.colorA || "#18181b");
      grad.addColorStop(1, bg.colorB || "#4c1d95");
      ctx.fillStyle = grad;
    } else if (bg.mode === "radial") {
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.42, w * 0.05, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
      grad.addColorStop(0, bg.colorA || "#6938dc");
      grad.addColorStop(1, bg.colorB || "#18181b");
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = bg.colorA || "#ffffff";
    }
    ctx.fillRect(0, 0, w, h);

    // 2. Layers
    for (const layer of doc.layers || []) {
      if (layer.hidden) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0.05, Math.min(1, Number(layer.opacity ?? 1)));

      if (layer.type === "image") {
        const img = designImageCache.get(layer.src);
        const lw = Math.max(40, Number(layer.w) || 400);
        const lh = Math.max(40, Number(layer.h) || 400);
        drawRoundedRectPath(ctx, layer.x, layer.y, lw, lh, Number(layer.radius) || 0);
        ctx.clip();
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, layer.x, layer.y, lw, lh);
        } else {
          ctx.fillStyle = "#27272a";
          ctx.fillRect(layer.x, layer.y, lw, lh);
          ctx.fillStyle = "#a1a1aa";
          ctx.font = "600 28px Geist, system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("Loading image…", layer.x + lw / 2, layer.y + lh / 2);
          void loadDesignImage(layer.src).then((loaded) => {
            if (loaded) redrawAllEditorCanvases();
          });
        }
      } else if (layer.type === "shape") {
        const lw = Math.max(16, Number(layer.w) || 240);
        const lh = Math.max(6, Number(layer.h) || 80);
        if (layer.shape === "circle") {
          ctx.beginPath();
          ctx.ellipse(layer.x + lw / 2, layer.y + lh / 2, lw / 2, lh / 2, 0, 0, Math.PI * 2);
          ctx.closePath();
        } else {
          const rad = layer.shape === "badge" ? Math.min(lw, lh) / 2 : (Number(layer.radius) || 0);
          drawRoundedRectPath(ctx, layer.x, layer.y, lw, lh, rad);
        }
        if (layer.fill) {
          ctx.fillStyle = layer.fill;
          ctx.fill();
        }
        if (layer.stroke) {
          ctx.strokeStyle = layer.stroke;
          ctx.lineWidth = Math.max(2, Math.round(Math.min(w, h) / 360));
          ctx.stroke();
        }
        if (layer.shape === "badge" && layer.badgeText) {
          ctx.fillStyle = layer.textColor || "#ffffff";
          const fs = Math.max(16, Math.round(lh * 0.44));
          ctx.font = "700 " + fs + "px Geist, system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(layer.badgeText, layer.x + lw / 2, layer.y + lh / 2 + 1, lw - 24);
        }
      } else if (layer.type === "text") {
        const size = Math.max(14, Number(layer.fontSize) || 48);
        const weight = layer.fontWeight || "700";
        const family = layer.fontFamily || "Geist, system-ui, sans-serif";
        const bounds = computeLayerBounds(ctx, layer);
        if (layer.bgFill) {
          drawRoundedRectPath(ctx, bounds.x, bounds.y, bounds.w, bounds.h, Number(layer.radius) || 16);
          ctx.fillStyle = layer.bgFill;
          ctx.fill();
        }
        ctx.font = weight + " " + size + "px " + family;
        ctx.fillStyle = layer.color || "#ffffff";
        ctx.textAlign = layer.align || "left";
        ctx.textBaseline = "top";
        const lines = bounds.lines || [layer.text || ""];
        const lineH = bounds.lineH || Math.round(size * 1.24);
        for (let i = 0; i < lines.length; i++) {
          ctx.fillText(lines[i], layer.x, layer.y + i * lineH);
        }
      }
      ctx.restore();
    }

    // 3. Preview guides & selection box (never included in final PNG export)
    if (!opts.forExport && opts.showGuides) {
      ctx.save();
      ctx.strokeStyle = "rgba(167, 139, 250, 0.35)";
      ctx.lineWidth = 2;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.moveTo(w / 3, 0); ctx.lineTo(w / 3, h);
      ctx.moveTo((2 * w) / 3, 0); ctx.lineTo((2 * w) / 3, h);
      ctx.moveTo(0, h / 3); ctx.lineTo(w, h / 3);
      ctx.moveTo(0, (2 * h) / 3); ctx.lineTo(w, (2 * h) / 3);
      ctx.stroke();
      const padX = Math.round(w * 0.07);
      const padTop = Math.round(h * (doc.presetId === "reel" ? 0.12 : 0.07));
      const padBottom = Math.round(h * (doc.presetId === "reel" ? 0.2 : 0.07));
      ctx.strokeRect(padX, padTop, w - padX * 2, h - padTop - padBottom);
      ctx.restore();
    }

    if (!opts.forExport && opts.selectedId) {
      const sel = (doc.layers || []).find((l) => l.id === opts.selectedId && !l.hidden);
      if (sel) {
        const b = computeLayerBounds(ctx, sel);
        ctx.save();
        ctx.strokeStyle = "#a78bfa";
        ctx.lineWidth = 4;
        ctx.setLineDash([10, 6]);
        ctx.strokeRect(b.x - 8, b.y - 8, b.w + 16, b.h + 16);
        ctx.restore();
      }
    }
  }

  function redrawAllEditorCanvases() {
    document.querySelectorAll("canvas[data-ms-design-canvas]").forEach((c) => {
      drawDesignOnCanvas(c, designDoc, {
        forExport: false,
        showGuides: designShowGuides,
        selectedId: designSelectedId,
      });
    });
  }

  function drawBgPresetPreview(canvas, preset) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    if (preset.mode === "linear") {
      const rad = ((preset.angle || 0) * Math.PI) / 180;
      const dx = Math.cos(rad) * (w / 2);
      const dy = Math.sin(rad) * (h / 2);
      const g = ctx.createLinearGradient(w / 2 - dx, h / 2 - dy, w / 2 + dx, h / 2 + dy);
      g.addColorStop(0, preset.colorA);
      g.addColorStop(1, preset.colorB);
      ctx.fillStyle = g;
    } else if (preset.mode === "radial") {
      const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w * 0.7);
      g.addColorStop(0, preset.colorA);
      g.addColorStop(1, preset.colorB);
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = preset.colorA;
    }
    ctx.fillRect(0, 0, w, h);
  }

  function suggestAltFromDesign() {
    const texts = (designDoc.layers || [])
      .filter((l) => !l.hidden && ((l.type === "text" && l.text) || (l.type === "shape" && l.badgeText)))
      .map((l) => cleanStr(l.type === "text" ? l.text : l.badgeText, 120))
      .filter(Boolean);
    return texts.join(" — ").slice(0, 260) || ("OmniSocial graphic (" + designDoc.width + "x" + designDoc.height + ")");
  }

  async function exportDesignBlob() {
    for (const layer of designDoc.layers || []) {
      if (layer.type === "image" && layer.src && !layer.hidden) {
        await loadDesignImage(layer.src);
      }
    }
    const offscreen = document.createElement("canvas");
    offscreen.width = designDoc.width || 1080;
    offscreen.height = designDoc.height || 1080;
    drawDesignOnCanvas(offscreen, designDoc, { forExport: true, showGuides: false, selectedId: "" });
    return new Promise((resolve, reject) => {
      try {
        offscreen.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error("Canvas export returned empty PNG (check cross-origin overlay image)."));
        }, "image/png");
      } catch (err) {
        reject(new Error("Canvas PNG export blocked: " + (err?.message || "tainted image source.")));
      }
    });
  }

  function bindDesignCanvasInteractions(canvas) {
    const getCanvasPoint = (ev) => {
      const rect = canvas.getBoundingClientRect();
      const sx = canvas.width / (rect.width || canvas.width);
      const sy = canvas.height / (rect.height || canvas.height);
      return {
        x: (ev.clientX - rect.left) * sx,
        y: (ev.clientY - rect.top) * sy,
      };
    };

    canvas.addEventListener("pointerdown", (ev) => {
      const pt = getCanvasPoint(ev);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      let hit = null;
      const layers = designDoc.layers || [];
      for (let i = layers.length - 1; i >= 0; i--) {
        const l = layers[i];
        if (l.hidden) continue;
        const b = computeLayerBounds(ctx, l);
        if (pt.x >= b.x - 12 && pt.x <= b.x + b.w + 12 && pt.y >= b.y - 12 && pt.y <= b.y + b.h + 12) {
          hit = l;
          break;
        }
      }
      if (hit) {
        designSelectedId = hit.id;
        designDrag = {
          layerId: hit.id,
          startX: pt.x,
          startY: pt.y,
          origX: hit.x,
          origY: hit.y,
          moved: false,
        };
        if (typeof canvas.setPointerCapture === "function") {
          try { canvas.setPointerCapture(ev.pointerId); } catch { /* ignore */ }
        }
        redrawAllEditorCanvases();
      } else {
        designSelectedId = "";
        redrawAllEditorCanvases();
        renderStudio();
      }
    });

    canvas.addEventListener("pointermove", (ev) => {
      if (!designDrag) return;
      const layer = (designDoc.layers || []).find((l) => l.id === designDrag.layerId);
      if (!layer) return;
      const pt = getCanvasPoint(ev);
      const dx = Math.round(pt.x - designDrag.startX);
      const dy = Math.round(pt.y - designDrag.startY);
      if (!designDrag.moved && (Math.abs(dx) > 2 || Math.abs(dy) > 2)) {
        pushHistorySnapshot();
        designDrag.moved = true;
      }
      if (designDrag.moved) {
        layer.x = designDrag.origX + dx;
        layer.y = designDrag.origY + dy;
        redrawAllEditorCanvases();
      }
    });

    const endDrag = () => {
      if (!designDrag) return;
      designDrag = null;
      renderStudio();
    };
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);
  }

  function addDesignTextLayer(role) {
    pushHistorySnapshot();
    const w = designDoc.width || 1080;
    const h = designDoc.height || 1080;
    const scale = Math.min(w, h) / 1080;
    const defaults = {
      headline: {
        label: "Headline",
        text: "Your headline here",
        fontSize: Math.round(68 * scale),
        fontWeight: "800",
        y: Math.round(h * 0.35),
        bgFill: "",
        color: "#ffffff",
        paddingX: 0,
        paddingY: 0,
        radius: 0,
      },
      subhead: {
        label: "Subhead",
        text: "Supporting subtitle with clear value",
        fontSize: Math.round(34 * scale),
        fontWeight: "500",
        y: Math.round(h * 0.56),
        bgFill: "",
        color: "#e4e4e7",
        paddingX: 0,
        paddingY: 0,
        radius: 0,
      },
      cta: {
        label: "CTA Button",
        text: "Learn more ->",
        fontSize: Math.round(30 * scale),
        fontWeight: "600",
        y: Math.round(h * 0.78),
        bgFill: "#6938dc",
        color: "#ffffff",
        paddingX: Math.round(30 * scale),
        paddingY: Math.round(16 * scale),
        radius: 999,
      },
    };
    const d = defaults[role] || defaults.headline;
    const layer = {
      id: genId("ly_"),
      type: "text",
      role: role || "headline",
      label: d.label,
      text: d.text,
      x: Math.round(w * 0.5),
      y: d.y,
      maxWidth: Math.round(w * 0.8),
      fontSize: d.fontSize,
      fontWeight: d.fontWeight,
      fontFamily: "Geist, system-ui, sans-serif",
      align: "center",
      color: d.color,
      bgFill: d.bgFill,
      paddingX: d.paddingX,
      paddingY: d.paddingY,
      radius: d.radius,
    };
    designDoc.layers.push(layer);
    designSelectedId = layer.id;
    redrawAllEditorCanvases();
    renderStudio();
  }

  function addDesignShapeLayer(shapeKind) {
    pushHistorySnapshot();
    const w = designDoc.width || 1080;
    const h = designDoc.height || 1080;
    const scale = Math.min(w, h) / 1080;
    const shapes = {
      badge: {
        label: "Badge Pill",
        w: Math.round(280 * scale),
        h: Math.round(54 * scale),
        radius: 999,
        fill: "#6938dc",
        stroke: "#a78bfa",
        badgeText: "FEATURED",
        textColor: "#ffffff",
      },
      rect: {
        label: "Rounded Card",
        w: Math.round(520 * scale),
        h: Math.round(240 * scale),
        radius: Math.round(24 * scale),
        fill: "#27272a",
        stroke: "#52525b",
        badgeText: "",
        textColor: "#ffffff",
      },
      circle: {
        label: "Accent Circle",
        w: Math.round(220 * scale),
        h: Math.round(220 * scale),
        radius: 999,
        fill: "#6938dc",
        stroke: "",
        badgeText: "",
        textColor: "#ffffff",
      },
      line: {
        label: "Divider Line",
        w: Math.round(240 * scale),
        h: Math.round(8 * scale),
        radius: 4,
        fill: "#a78bfa",
        stroke: "",
        badgeText: "",
        textColor: "#ffffff",
      },
    };
    const s = shapes[shapeKind] || shapes.badge;
    const layer = {
      id: genId("ly_"),
      type: "shape",
      shape: shapeKind || "badge",
      label: s.label,
      x: Math.round((w - s.w) / 2),
      y: Math.round((h - s.h) / 2),
      w: s.w,
      h: s.h,
      radius: s.radius,
      fill: s.fill,
      stroke: s.stroke,
      opacity: 0.95,
      badgeText: s.badgeText,
      textColor: s.textColor,
    };
    designDoc.layers.push(layer);
    designSelectedId = layer.id;
    redrawAllEditorCanvases();
    renderStudio();
  }

  async function addDesignImageOverlay(src, label, naturalW, naturalH) {
    if (!src) return;
    const loaded = await loadDesignImage(src);
    const iw = naturalW || loaded?.naturalWidth || 600;
    const ih = naturalH || loaded?.naturalHeight || 600;
    pushHistorySnapshot();
    const cw = designDoc.width || 1080;
    const ch = designDoc.height || 1080;
    const targetMax = Math.round(Math.min(cw, ch) * 0.56);
    const scale = Math.min(targetMax / iw, targetMax / ih);
    const w = Math.max(80, Math.round(iw * scale));
    const h = Math.max(80, Math.round(ih * scale));
    const layer = {
      id: genId("ly_"),
      type: "image",
      label: cleanStr(label || "Image Overlay", 60),
      src,
      x: Math.round((cw - w) / 2),
      y: Math.round((ch - h) / 2),
      w,
      h,
      naturalW: iw,
      naturalH: ih,
      radius: 20,
      opacity: 1,
    };
    designDoc.layers.push(layer);
    designSelectedId = layer.id;
    redrawAllEditorCanvases();
    renderStudio();
  }

  // ---------- Stock Media API (PZ-087 — 1-to-1 media-routes.js) ----------

  async function runStockSearch(page = 1) {
    const q = stockQuery.trim();
    if (!q) {
      stockStatusMsg = "Enter a keyword to search " + stockProvider + ".";
      renderStudio();
      return;
    }
    stockPage = Math.max(1, Number(page) || 1);

    if (!isSignedIn() || !hooks()?.beFetch) {
      const prov = STOCK_PROVIDERS.find((p) => p.id === stockProvider) || STOCK_PROVIDERS[0];
      stockConfigured = false;
      stockSetupInfo = {
        env_var: prov.envVar,
        message: "Sign in to your OmniSocial server with " + prov.envVar + " set in .env to search " + prov.label + ".",
      };
      stockResults = [];
      stockTotal = 0;
      stockStatusMsg = stockSetupInfo.message;
      renderStudio();
      return;
    }

    stockLoading = true;
    stockStatusMsg = "";
    stockSetupInfo = null;
    renderStudio();
    try {
      const qs = wsQueryParams({
        provider: stockProvider,
        q,
        page: stockPage,
        per_page: 20,
      });
      const res = await hooks().beFetch("/api/media/stock" + qs);
      if (res?.configured === false) {
        stockConfigured = false;
        stockSetupInfo = res.setup || null;
        stockResults = [];
        stockTotal = 0;
        stockStatusMsg = res?.setup?.message || "Provider is not configured on the server yet.";
      } else {
        stockConfigured = true;
        stockSetupInfo = null;
        stockTotal = Number(res?.total) || 0;
        const rawItems = Array.isArray(res?.items) ? res.items : [];
        stockResults = rawItems.map((item, idx) => ({
          id: String(item.id || genId("stk_" + idx + "_")),
          provider: String(item.provider || stockProvider),
          kind: String(item.kind || (stockProvider === "giphy" ? "gif" : "image")),
          title: cleanStr(item.title || item.alt_text || (stockProvider + " media"), 120),
          alt_text: cleanStr(item.alt_text || item.title || "", 280),
          author_name: cleanStr(item.author_name || "", 80),
          author_url: safeExternalHttpsUrl(item.author_url || ""),
          attribution: cleanStr(item.attribution || "", 200),
          preview_url: safeExternalHttpsUrl(item.preview_url || item.full_url || ""),
          full_url: safeExternalHttpsUrl(item.full_url || item.preview_url || ""),
          mime_type: String(item.mime_type || (stockProvider === "giphy" ? "image/gif" : "image/jpeg")),
          width: Number(item.width) || 0,
          height: Number(item.height) || 0,
        })).filter((x) => x.full_url || x.preview_url);
        if (!stockResults.length) {
          stockStatusMsg = "No stock results found for \"" + q + "\". Try another keyword.";
        }
      }
    } catch (err) {
      if (err?.status === 501 || err?.status === 503 || /unconfigured|not configured|api key/i.test(err?.message || "")) {
        stockConfigured = false;
        stockResults = [];
        stockStatusMsg = err?.message || "BYOK API key is not configured on this server.";
      } else {
        stockStatusMsg = err?.message || "Stock search failed.";
      }
    } finally {
      stockLoading = false;
      renderStudio();
    }
  }

  async function importStockItem(item, openInCompose = false) {
    if (!item || !item.full_url) return null;
    const altParts = [item.alt_text || item.title];
    if (item.attribution) altParts.push(item.attribution);
    else if (item.author_name) altParts.push("By " + item.author_name + " via " + item.provider);
    const fullAlt = cleanStr(altParts.filter(Boolean).join(" · "), 400);

    try {
      const resp = await fetch(item.full_url);
      if (resp.ok) {
        const blob = await resp.blob();
        const check = await validateMediaFile(blob, { onlyKind: "image" });
        if (check.ok) {
          const ext = shortMimeTag(check.mime).toLowerCase();
          const uploaded = await uploadMediaAsset(blob, {
            filename: sanitizeFilename((item.provider + "-" + item.id).slice(0, 60) + "." + ext, ext),
            altText: fullAlt,
            tags: ["stock", item.provider],
            source: "stock",
          });
          notify("Imported stock asset to Media Library.");
          if (openInCompose) {
            await attachAssetToCompose(uploaded.asset, { openCompose: true });
          }
          return uploaded.asset;
        }
      }
    } catch {
      // Fall through to safe HTTPS URL handoff if external host blocks browser fetch CORS
    }

    const fallbackAsset = {
      id: genId("stk_"),
      filename: item.title || (item.provider + " media"),
      mime_type: item.mime_type || "image/jpeg",
      kind: "image",
      media_kind: "image",
      size_bytes: 0,
      width: item.width || 0,
      height: item.height || 0,
      alt_text: fullAlt,
      tags: ["stock", item.provider],
      storage_driver: "external_https",
      url: item.full_url,
      thumbnail_url: item.preview_url || item.full_url,
      is_offline: false,
    };
    if (openInCompose) {
      await attachAssetToCompose(fallbackAsset, { openCompose: true });
    } else {
      copyText(item.full_url, null, "Stock HTTPS URL copied (provider CORS blocked direct blob copy).");
    }
    return fallbackAsset;
  }

  // ---------- UI Builders: Tab 1 — Media Library ----------

  function buildStorageBadgeNode() {
    const isR2 = storageDriverIsR2(storageConfig.driver);
    const isDisk = storageConfig.driver === "local_disk" || storageConfig.driver === "local";
    const cls = isR2 ? "mod-badge accent" : isDisk ? "mod-badge ok" : "mod-badge";
    const badge = el("span", cls, "Storage: " + storageConfig.label);
    badge.dataset.storageDriver = storageConfig.driver;
    return badge;
  }

  let libraryOptionsOpen = false;
  let libraryUploadAlt = "";
  function buildLibraryPane(pickerOnSelect, mainLibrary = false) {
    const wrap = el("div", "ah-hub-root");

    // Capabilities & Storage Backend Badges
    const statusRow = el("div", "ah-pill-row");
    statusRow.appendChild(buildStorageBadgeNode());
    if (storageConfig.sharpAvailable) {
      statusRow.appendChild(el("span", "mod-badge ok", "sharp optimizer"));
    }
    if (storageConfig.ffmpegAvailable) {
      statusRow.appendChild(el("span", "mod-badge ok", "FFmpeg ready"));
    }
    statusRow.appendChild(
      el(
        "span",
        "au-meta-pill",
        "Limits: " + formatBytes(storageConfig.maxImageBytes) + " img · " + formatBytes(storageConfig.maxVideoBytes) + " video"
      )
    );
    if (!mainLibrary) wrap.appendChild(statusRow);

    if (!isSignedIn()) {
      const notice = el("div", "mod-notice");
      notice.append(
        el("strong", "", "Offline Local-First Mode: "),
        document.createTextNode(
          "Uploads save to browser IndexedDB with magic-byte prechecks. Sign in under Settings for server-backed Local Disk or Cloudflare R2 storage and 15-minute signed pull URLs."
        )
      );
      if (!mainLibrary) wrap.appendChild(notice);
    }

    if (libraryError) {
      const errNotice = el("div", "ta-verify-banner");
      errNotice.dataset.state = "err";
      errNotice.appendChild(el("p", "dc-status-msg", libraryError));
      wrap.appendChild(errNotice);
    }

    // Upload Dropzone
    const dropzone = el("div", "media-dropzone");
    const dzHead = el("div", "media-dropzone-head");
    const dzTitle = el(
      "span",
      "media-dropzone-title",
      "Upload images (PNG/JPEG/WebP/GIF up to " + formatBytes(storageConfig.maxImageBytes) + ") or videos (MP4/MOV/WebM up to " + formatBytes(storageConfig.maxVideoBytes) + ")"
    );
    const dzActs = el("div", "media-dropzone-actions");
    const fileInput = el("input", "sr-file");
    fileInput.type = "file";
    fileInput.accept = "image/png,image/jpeg,image/webp,image/gif,video/mp4,video/quicktime,video/webm";
    fileInput.multiple = true;
    fileInput.setAttribute("aria-label", "Upload media files to Media Studio");

    const uploadBtn = button(uploadBusy ? "Uploading…" : "Upload files", "btn", () => fileInput.click(), {
      disabled: uploadBusy,
    });
    const newDesignBtn = button("New Canvas design", "ghost small", () => {
      if (pickerOnSelect) {
        openDesignEditor({ onExport: (asset) => pickerOnSelect(asset) });
      } else {
        setActiveTab("editor");
      }
    });
    const refreshBtn = button("Refresh", "ghost small", () => void refreshAll());
    if (mainLibrary) {
      refreshBtn.className = "plain";
      dzActs.append(uploadBtn, refreshBtn);
      dzHead.append(dzActs);
      dzHead.append(el("p", "hintline", isSignedIn() ? "Workspace storage when available." : "Files save in this browser."));
    } else {
      dzActs.append(uploadBtn, newDesignBtn, refreshBtn);
      dzHead.append(dzTitle, dzActs);
    }

    const altInitRow = el("div", "row mt2");
    const initAltInput = el("input", "flex1");
    initAltInput.type = "text";
    initAltInput.placeholder = "Optional default alt text for uploaded files (accessibility)";
    initAltInput.setAttribute("aria-label", "Default alt text for upload");
    altInitRow.appendChild(initAltInput);
    if (mainLibrary) {
      initAltInput.id = "ms-lib-alt";
      initAltInput.value = libraryUploadAlt;
      initAltInput.addEventListener("input", () => { libraryUploadAlt = initAltInput.value; });
    }

    const statusLine = el("p", "hintline", uploadStatusText || (mainLibrary ? "" : "Client-side magic-byte & size precheck runs before upload."));
    statusLine.setAttribute("role", "status");

    const handleFiles = async (fileList) => {
      const files = Array.from(fileList || []);
      if (!files.length || uploadBusy) return;
      uploadBusy = true;
      let okCount = 0;
      const errors = [];
      let fallbackUsed = false;
      uploadStatusText = "Checking magic bytes & uploading " + files.length + " file(s)…";
      renderStudio();

      for (const f of files) {
        try {
          const res = await uploadMediaAsset(f, { altText: initAltInput.value, source: "upload" });
          okCount++;
          if (res.mode === "offline_fallback") fallbackUsed = true;
          if (pickerOnSelect && files.length === 1 && res.asset) {
            pickerOnSelect(res.asset);
            closeModal();
            uploadBusy = false;
            return;
          }
        } catch (err) {
          errors.push((f.name || "file") + ": " + (err?.message || "Upload failed"));
        }
      }

      uploadBusy = false;
      if (errors.length) {
        uploadStatusText = (okCount ? okCount + " uploaded. " : "") + "Blocked/Failed: " + errors.join(" | ");
        notify(errors[0]);
      } else if (fallbackUsed) {
        uploadStatusText = okCount + " file(s) saved to offline IndexedDB fallback (server unreachable).";
        notify("Saved to offline IndexedDB fallback.");
      } else {
        uploadStatusText = okCount + " file(s) uploaded and verified.";
        notify(uploadStatusText);
      }
      renderStudio();
    };

    fileInput.addEventListener("change", () => {
      void handleFiles(fileInput.files);
      fileInput.value = "";
    });
    dropzone.addEventListener("dragover", (e) => {
      e.preventDefault();
      dropzone.classList.add("is-dragover");
    });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("is-dragover"));
    dropzone.addEventListener("drop", (e) => {
      e.preventDefault();
      dropzone.classList.remove("is-dragover");
      void handleFiles(e.dataTransfer?.files);
    });

    if (mainLibrary) {
      const details = el("details", "ms-upload-options");
      const summary = el("summary", "", "Upload options");
      summary.id = "ms-upload-details";
      details.open = libraryOptionsOpen;
      details.addEventListener("toggle", () => { if (details.isConnected) libraryOptionsOpen = details.open; });
      details.append(summary, dzTitle, altInitRow, statusRow);
      dropzone.append(dzHead, fileInput, statusLine, details);
    } else {
      dropzone.append(dzHead, fileInput, altInitRow, statusLine);
    }
    wrap.appendChild(dropzone);

    // Search + MIME Filter Toolbar
    const toolbar = el("div", "toolbar");
    const searchInput = el("input");
    searchInput.id = "ms-lib-search";
    searchInput.type = "search";
    searchInput.value = searchQuery;
    searchInput.placeholder = "Search by filename, alt text, tags, or MIME type…";
    searchInput.setAttribute("aria-label", "Search Media Library");
    searchInput.addEventListener("input", () => {
      searchQuery = searchInput.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        if (isSignedIn()) void loadServerAssets();
        else renderStudio();
      }, 240);
    });

    const mimeSelect = el("select");
    mimeSelect.setAttribute("aria-label", "Filter by MIME type");
    const mimeOpts = [
      ["", "All media types"],
      ["image/", "All images"],
      ["video/", "All videos"],
      ["image/png", "PNG"],
      ["image/jpeg", "JPEG"],
      ["image/webp", "WebP"],
      ["image/gif", "GIF"],
      ["video/mp4", "MP4 video"],
      ["video/webm", "WebM video"],
      ["video/quicktime", "MOV video"],
    ];
    for (const [val, label] of mimeOpts) {
      const opt = el("option", "", label);
      opt.value = val;
      if (val === mimeFilter) opt.selected = true;
      mimeSelect.appendChild(opt);
    }
    mimeSelect.addEventListener("change", () => {
      mimeFilter = mimeSelect.value;
      if (isSignedIn()) void loadServerAssets();
      else renderStudio();
    });

    const filtered = filterAssetsLocal(getCombinedAssets());
    const countLabel = el(
      "span",
      "resultcount",
      libraryLoading
        ? "Loading…"
        : filtered.length + " asset" + (filtered.length === 1 ? "" : "s") + (serverTotal > filtered.length ? " of " + serverTotal : "")
    );
    countLabel.setAttribute("role", "status");
    toolbar.append(searchInput, mimeSelect, countLabel);
    wrap.appendChild(toolbar);

    // Asset Grid
    if (!filtered.length) {
      const empty = el("div", "empty");
      empty.append(
        el("strong", "", searchQuery || mimeFilter ? "No matching media assets" : "Your Media Studio library is empty"),
        el(
          "p",
          "",
          searchQuery || mimeFilter
            ? "Try clearing your search or MIME filter."
            : "Upload images or videos above, design a $0 graphic in the Pure-Canvas Editor, or import from Stock / Canva."
        )
      );
      wrap.appendChild(empty);
      return wrap;
    }

    const grid = el("div", "dc-grid");
    for (const asset of filtered) {
      grid.appendChild(buildAssetCard(asset, pickerOnSelect));
    }
    wrap.appendChild(grid);
    return wrap;
  }

  function buildAssetCard(asset, pickerOnSelect) {
    const card = el("article", "dc-card");
    card.dataset.mediaId = asset.id;

    if (asset.kind === "video") {
      if (asset.thumbnail_url) {
        const img = el("img", "library-photo-rotation-preview");
        img.src = asset.thumbnail_url;
        img.alt = asset.alt_text || asset.filename;
        img.loading = "lazy";
        card.appendChild(img);
      } else if (asset.url) {
        const vid = el("video", "library-photo-rotation-preview");
        vid.src = asset.url;
        vid.muted = true;
        vid.preload = "metadata";
        vid.setAttribute("aria-label", asset.alt_text || asset.filename);
        card.appendChild(vid);
      }
    } else if (asset.thumbnail_url || asset.url) {
      const img = el("img", "library-photo-rotation-preview");
      img.src = asset.thumbnail_url || asset.url;
      img.alt = asset.alt_text || asset.filename;
      img.loading = "lazy";
      card.appendChild(img);
    }

    const top = el("div", "dc-card-top");
    top.appendChild(el("h3", "dc-card-title", asset.filename));
    const badges = el("div", "dc-badges");
    badges.appendChild(el("span", "mod-badge", shortMimeTag(asset.mime_type)));
    const drvLabel = storageDriverLabel(asset.storage_driver);
    badges.appendChild(
      el(
        "span",
        storageDriverIsR2(asset.storage_driver) ? "mod-badge accent" : asset.is_offline ? "mod-badge" : "mod-badge ok",
        drvLabel
      )
    );
    if (asset.status && asset.status !== "ready") {
      badges.appendChild(el("span", asset.status === "failed" ? "mod-badge danger" : "mod-badge warn", asset.status));
    }
    top.appendChild(badges);
    card.appendChild(top);

    const metaParts = [];
    if (asset.size_bytes) metaParts.push(formatBytes(asset.size_bytes));
    if (asset.width && asset.height) metaParts.push(asset.width + "×" + asset.height);
    if (asset.duration_sec) metaParts.push(formatTimecode(asset.duration_sec));
    if (asset.source && asset.source !== "upload") metaParts.push(asset.source);
    card.appendChild(el("p", "meta-text", metaParts.join(" · ") || asset.mime_type));

    // Inline Alt-Text Editor (PATCH /api/media/:id)
    const altForm = el("div", "cr-inline-combo");
    const altInput = el("input");
    altInput.type = "text";
    altInput.value = asset.alt_text || "";
    altInput.placeholder = "Add accessibility alt text…";
    altInput.setAttribute("aria-label", "Alt text for " + asset.filename);
    const saveAltBtn = button("Save alt", "ghost small", async () => {
      saveAltBtn.disabled = true;
      try {
        await updateAssetAltText(asset, altInput.value);
        notify("Alt text saved.");
      } catch (err) {
        notify(err?.message || "Could not update alt text.");
      } finally {
        if (saveAltBtn.isConnected) saveAltBtn.disabled = false;
      }
    });
    altInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        saveAltBtn.click();
      }
    });
    altForm.append(altInput, saveAltBtn);
    card.appendChild(altForm);

    const actions = el("div", "dc-actions");
    if (typeof pickerOnSelect === "function") {
      actions.appendChild(
        button("Select asset", "btn", () => {
          pickerOnSelect(asset);
          closeModal();
        })
      );
    } else {
      actions.appendChild(
        button("Use in Compose", "btn", () => {
          void attachAssetToCompose(asset, { openCompose: true });
        })
      );
    }

    if (asset.kind === "video") {
      actions.appendChild(
        button("Set thumbnail", "ghost small", () => {
          loadAssetIntoScrubber(asset);
          if (pickerOnSelect) {
            closeModal();
            hooks()?.openSection?.("library");
          }
          setActiveTab("scrubber");
        })
      );
    } else if (asset.url) {
      actions.appendChild(
        button("Edit in Canvas", "ghost small", () => {
          void addDesignImageOverlay(asset.url, asset.filename, asset.width, asset.height);
          if (pickerOnSelect) {
            closeModal();
            hooks()?.openSection?.("library");
          }
          setActiveTab("editor");
        })
      );
    }

    if (!asset.is_offline && asset.url) {
      const copyBtn = button("Copy URL", "ghost small", () => copyText(asset.url, copyBtn, "Media URL copied."));
      actions.appendChild(copyBtn);
    }

    actions.appendChild(
      button("Delete", "ghost small danger-text", async () => {
        try {
          await deleteAsset(asset);
        } catch (err) {
          notify(err?.message || "Could not delete asset.");
        }
      })
    );

    card.appendChild(actions);
    return card;
  }

  // ---------- UI Builders: Tab 2 — Pure-Canvas $0 Design Editor (PZ-079) ----------

  function buildDesignEditorUI(opts = {}) {
    const root = el("div", "ah-hub-root");

    const topCard = el("div", "panel ah-card");
    const headRow = el("div", "dc-head");
    const titleBox = el("div");
    titleBox.append(
      el("h2", "", "Pure-Canvas Design Studio ($0)"),
      el("p", "sub", "Drag layers directly on the canvas. Zero watermarks, zero external CDNs, full-resolution PNG export.")
    );
    const histActs = el("div", "row");
    histActs.append(
      button("Undo (" + designHistory.length + ")", "ghost small", undoDesign, { disabled: designHistory.length === 0 }),
      button("Redo (" + designFuture.length + ")", "ghost small", redoDesign, { disabled: designFuture.length === 0 }),
      button(designShowGuides ? "Guides: On" : "Guides: Off", "ghost small", () => {
        designShowGuides = !designShowGuides;
        redrawAllEditorCanvases();
        renderStudio();
      }, { ariaPressed: designShowGuides })
    );
    headRow.append(titleBox, histActs);
    topCard.appendChild(headRow);

    const presetRow = el("div", "chips");
    presetRow.setAttribute("role", "group");
    presetRow.setAttribute("aria-label", "Canvas aspect ratio presets");
    for (const p of DESIGN_PRESETS) {
      presetRow.appendChild(
        button(p.label + " · " + p.sub, "chipbtn", () => switchDesignPreset(p.id), {
          ariaPressed: designDoc.presetId === p.id,
        })
      );
    }
    topCard.appendChild(presetRow);

    const tplRow = el("div", "row");
    tplRow.appendChild(el("span", "meta-text", "Starter templates:"));
    for (const [tid, tlabel] of [
      ["announcement", "Announcement"],
      ["quote", "Quote Card"],
      ["feature", "Product Feature"],
      ["blank", "Blank"],
    ]) {
      tplRow.appendChild(
        button(tlabel, "ghost small", () => {
          pushHistorySnapshot();
          designDoc = createTemplateDoc(tid, designDoc.presetId);
          designSelectedId = designDoc.layers[0]?.id || "";
          designExportAlt = suggestAltFromDesign();
          redrawAllEditorCanvases();
          renderStudio();
        })
      );
    }
    topCard.appendChild(tplRow);
    root.appendChild(topCard);

    const split = el("div", "mod-split");

    // Left Column: Live Canvas & 1-Click Export
    const previewCol = el("div", "panel ah-card");
    const canvas = el("canvas", "library-photo-rotation-preview");
    canvas.dataset.msDesignCanvas = "1";
    canvas.width = designDoc.width;
    canvas.height = designDoc.height;
    canvas.setAttribute("aria-label", "Interactive design canvas (" + designDoc.width + " by " + designDoc.height + ")");
    bindDesignCanvasInteractions(canvas);
    drawDesignOnCanvas(canvas, designDoc, {
      forExport: false,
      showGuides: designShowGuides,
      selectedId: designSelectedId,
    });

    const dimMeta = el(
      "p",
      "meta-text",
      "Output resolution: " + designDoc.width + " × " + designDoc.height + " px PNG · Click or drag layers to reposition"
    );

    const altField = el("div", "field");
    altField.appendChild(el("label", "flabel", "Export alt text (auto-suggested from canvas copy)"));
    const altIn = el("input");
    altIn.type = "text";
    altIn.value = designExportAlt || suggestAltFromDesign();
    altIn.placeholder = "Describe this graphic for screen readers";
    altIn.addEventListener("input", () => {
      designExportAlt = altIn.value;
    });
    altField.appendChild(altIn);

    const exportStatus = el("p", "hintline", "");
    exportStatus.setAttribute("role", "status");

    const exportActs = el("div", "dc-actions");
    const runExport = async (target) => {
      if (designExportBusy) return;
      designExportBusy = true;
      exportStatus.textContent = "Rendering full-resolution PNG…";
      try {
        const pngBlob = await exportDesignBlob();
        const fileName = "omnisocial-" + designDoc.presetId + "-" + Date.now().toString(36) + ".png";
        if (target === "download") {
          triggerBlobDownload(pngBlob, fileName);
          exportStatus.textContent = "Downloaded " + fileName + " (" + formatBytes(pngBlob.size) + ").";
          notify("PNG downloaded.");
          return;
        }
        const saved = await uploadMediaAsset(pngBlob, {
          filename: fileName,
          altText: altIn.value || suggestAltFromDesign(),
          tags: ["canvas", designDoc.presetId],
          source: "canvas",
        });
        exportStatus.textContent = "Exported to Media Library (" + formatBytes(pngBlob.size) + ").";
        if (typeof opts.onExport === "function") {
          opts.onExport(saved.asset);
          closeModal();
          return;
        }
        if (target === "compose") {
          await attachAssetToCompose(saved.asset, { openCompose: true });
        } else {
          notify("PNG exported to Media Library.");
        }
      } catch (err) {
        exportStatus.textContent = err?.message || "Export failed.";
        notify(exportStatus.textContent);
      } finally {
        designExportBusy = false;
      }
    };

    exportActs.append(
      button("Export PNG to Library", "ghost", () => void runExport("library"), { disabled: designExportBusy }),
      button("Export PNG to Compose", "btn", () => void runExport("compose"), { disabled: designExportBusy }),
      button("Download PNG", "ghost small", () => void runExport("download"), { disabled: designExportBusy })
    );

    previewCol.append(canvas, dimMeta, altField, exportActs, exportStatus);
    split.appendChild(previewCol);

    // Right Column: Background, Add Layers, Layer Stack, Inspector
    const ctrlCol = el("div", "ah-hub-root");

    const bgCard = el("div", "panel ah-card");
    bgCard.appendChild(el("h3", "ah-card-title", "Background"));

    const bgModeRow = el("div", "chips");
    for (const [modeId, modeLbl] of [["solid", "Solid"], ["linear", "Linear Gradient"], ["radial", "Radial"]]) {
      bgModeRow.appendChild(
        button(modeLbl, "chipbtn", () => {
          pushHistorySnapshot();
          designDoc.bg.mode = modeId;
          redrawAllEditorCanvases();
          renderStudio();
        }, { ariaPressed: designDoc.bg.mode === modeId })
      );
    }
    bgCard.appendChild(bgModeRow);

    const bgSwatchRow = el("div", "chips");
    for (const bp of BG_PRESETS) {
      const swBtn = el("button", "chipbtn");
      swBtn.type = "button";
      swBtn.title = bp.label;
      swBtn.setAttribute("aria-label", "Background preset " + bp.label);
      const mini = el("canvas");
      mini.width = 28;
      mini.height = 16;
      mini.setAttribute("aria-hidden", "true");
      drawBgPresetPreview(mini, bp);
      swBtn.append(mini, el("span", "", " " + bp.label));
      swBtn.addEventListener("click", () => {
        pushHistorySnapshot();
        designDoc.bg = { mode: bp.mode, angle: bp.angle, colorA: bp.colorA, colorB: bp.colorB };
        redrawAllEditorCanvases();
        renderStudio();
      });
      bgSwatchRow.appendChild(swBtn);
    }
    bgCard.appendChild(bgSwatchRow);

    const bgColorGrid = el("div", "cr-grid-2");
    const c1Field = el("div", "field");
    c1Field.appendChild(el("label", "flabel", designDoc.bg.mode === "solid" ? "Fill color" : "Color start"));
    const c1Input = el("input");
    c1Input.type = "color";
    c1Input.value = designDoc.bg.colorA || "#18181b";
    c1Input.addEventListener("change", () => {
      pushHistorySnapshot();
      designDoc.bg.colorA = c1Input.value;
      redrawAllEditorCanvases();
    });
    c1Field.appendChild(c1Input);
    bgColorGrid.appendChild(c1Field);

    if (designDoc.bg.mode !== "solid") {
      const c2Field = el("div", "field");
      c2Field.appendChild(el("label", "flabel", "Color end"));
      const c2Input = el("input");
      c2Input.type = "color";
      c2Input.value = designDoc.bg.colorB || "#4c1d95";
      c2Input.addEventListener("change", () => {
        pushHistorySnapshot();
        designDoc.bg.colorB = c2Input.value;
        redrawAllEditorCanvases();
      });
      c2Field.appendChild(c2Input);
      bgColorGrid.appendChild(c2Field);
    }
    bgCard.appendChild(bgColorGrid);

    if (designDoc.bg.mode === "linear") {
      const angleField = el("div", "field");
      angleField.appendChild(el("label", "flabel", "Gradient angle: " + (designDoc.bg.angle || 0) + "°"));
      const angleRange = el("input");
      angleRange.type = "range";
      angleRange.min = "0";
      angleRange.max = "360";
      angleRange.step = "15";
      angleRange.value = String(designDoc.bg.angle || 0);
      angleRange.addEventListener("input", () => {
        designDoc.bg.angle = Number(angleRange.value) || 0;
        redrawAllEditorCanvases();
      });
      angleRange.addEventListener("change", () => renderStudio());
      angleField.appendChild(angleRange);
      bgCard.appendChild(angleField);
    }
    ctrlCol.appendChild(bgCard);

    const addCard = el("div", "panel ah-card");
    addCard.appendChild(el("h3", "ah-card-title", "Add Layers"));
    const addRow = el("div", "row");
    addRow.append(
      button("+ Headline", "ghost small", () => addDesignTextLayer("headline")),
      button("+ Subhead", "ghost small", () => addDesignTextLayer("subhead")),
      button("+ CTA Pill", "ghost small", () => addDesignTextLayer("cta")),
      button("+ Badge", "ghost small", () => addDesignShapeLayer("badge")),
      button("+ Card", "ghost small", () => addDesignShapeLayer("rect")),
      button("+ Circle", "ghost small", () => addDesignShapeLayer("circle")),
      button("+ Line", "ghost small", () => addDesignShapeLayer("line"))
    );
    const imgOverlayInput = el("input", "sr-file");
    imgOverlayInput.type = "file";
    imgOverlayInput.accept = "image/png,image/jpeg,image/webp,image/gif";
    imgOverlayInput.setAttribute("aria-label", "Upload image overlay");
    imgOverlayInput.addEventListener("change", async () => {
      const f = imgOverlayInput.files?.[0];
      imgOverlayInput.value = "";
      if (!f) return;
      const check = await validateMediaFile(f, { onlyKind: "image" });
      if (!check.ok) {
        notify(check.error);
        return;
      }
      const url = registerObjectUrl(genId("ov_"), f);
      await addDesignImageOverlay(url, f.name, check.width, check.height);
    });
    addRow.append(
      button("+ Image overlay", "ghost small", () => imgOverlayInput.click()),
      button("+ From Library", "ghost small", () => {
        openPickerModal((asset) => {
          if (asset.kind === "image" && (asset.url || asset.thumbnail_url)) {
            void addDesignImageOverlay(asset.url || asset.thumbnail_url, asset.filename, asset.width, asset.height);
          } else {
            notify("Choose an image asset for canvas overlays.");
          }
        }, { onlyImages: true });
      })
    );
    addCard.append(addRow, imgOverlayInput);
    ctrlCol.appendChild(addCard);

    const layersCard = el("div", "panel ah-card");
    layersCard.appendChild(el("h3", "ah-card-title", "Layers (" + designDoc.layers.length + ")"));
    if (!designDoc.layers.length) {
      layersCard.appendChild(el("p", "meta-text", "No layers yet. Add text, a shape, or an image overlay above."));
    } else {
      const list = el("div", "list");
      for (let idx = designDoc.layers.length - 1; idx >= 0; idx--) {
        const layer = designDoc.layers[idx];
        const row = el("div", "item" + (layer.id === designSelectedId ? " selected" : ""));
        const main = el("div", "main");
        main.append(
          el("div", "title", (layer.label || layer.type) + (layer.type === "text" ? ": " + cleanStr(layer.text, 32) : "")),
          el("div", "meta-text", layer.type.toUpperCase() + (layer.hidden ? " · hidden" : ""))
        );
        const acts = el("div", "acts");
        acts.append(
          button(layer.id === designSelectedId ? "Selected" : "Edit", "ghost small", () => {
            designSelectedId = layer.id;
            redrawAllEditorCanvases();
            renderStudio();
          }),
          button("Up", "plain", () => {
            if (idx >= designDoc.layers.length - 1) return;
            pushHistorySnapshot();
            [designDoc.layers[idx], designDoc.layers[idx + 1]] = [designDoc.layers[idx + 1], designDoc.layers[idx]];
            redrawAllEditorCanvases();
            renderStudio();
          }, { disabled: idx >= designDoc.layers.length - 1 }),
          button("Down", "plain", () => {
            if (idx <= 0) return;
            pushHistorySnapshot();
            [designDoc.layers[idx], designDoc.layers[idx - 1]] = [designDoc.layers[idx - 1], designDoc.layers[idx]];
            redrawAllEditorCanvases();
            renderStudio();
          }, { disabled: idx <= 0 }),
          button("Remove", "plain danger-text", () => {
            pushHistorySnapshot();
            designDoc.layers.splice(idx, 1);
            if (designSelectedId === layer.id) {
              designSelectedId = designDoc.layers[0]?.id || "";
            }
            redrawAllEditorCanvases();
            renderStudio();
          })
        );
        row.append(main, acts);
        list.appendChild(row);
      }
      layersCard.appendChild(list);
    }
    ctrlCol.appendChild(layersCard);

    const selectedLayer = designDoc.layers.find((l) => l.id === designSelectedId);
    if (selectedLayer) {
      ctrlCol.appendChild(buildLayerInspector(selectedLayer));
    }

    split.appendChild(ctrlCol);
    root.appendChild(split);
    return root;
  }

  function buildColorSwatchRow(currentHex, onPick) {
    const row = el("div", "chips");
    for (const sw of SWATCH_COLORS) {
      const b = el("button", "chipbtn cr-tag-chip", sw.label);
      b.type = "button";
      b.dataset.tagColor = sw.key;
      b.setAttribute("aria-pressed", String(String(currentHex || "").toLowerCase() === sw.hex.toLowerCase()));
      b.addEventListener("click", () => onPick(sw.hex));
      row.appendChild(b);
    }
    return row;
  }

  function buildLayerInspector(layer) {
    const card = el("div", "panel ah-card");
    card.appendChild(el("h3", "ah-card-title", "Inspector · " + (layer.label || layer.type)));

    const posGrid = el("div", "cr-grid-2");
    const xField = el("div", "field");
    xField.appendChild(el("label", "flabel", "X position"));
    const xIn = el("input");
    xIn.type = "number";
    xIn.value = String(layer.x);
    xIn.addEventListener("change", () => {
      pushHistorySnapshot();
      layer.x = Number(xIn.value) || 0;
      redrawAllEditorCanvases();
    });
    xField.appendChild(xIn);

    const yField = el("div", "field");
    yField.appendChild(el("label", "flabel", "Y position"));
    const yIn = el("input");
    yIn.type = "number";
    yIn.value = String(layer.y);
    yIn.addEventListener("change", () => {
      pushHistorySnapshot();
      layer.y = Number(yIn.value) || 0;
      redrawAllEditorCanvases();
    });
    yField.appendChild(yIn);
    posGrid.append(xField, yField);
    card.appendChild(posGrid);

    if (layer.type === "text") {
      const txtField = el("div", "field");
      txtField.appendChild(el("label", "flabel", "Text content"));
      const ta = el("textarea");
      ta.rows = 3;
      ta.value = layer.text || "";
      ta.addEventListener("input", () => {
        layer.text = ta.value;
        redrawAllEditorCanvases();
      });
      ta.addEventListener("change", () => {
        designExportAlt = suggestAltFromDesign();
      });
      txtField.appendChild(ta);
      card.appendChild(txtField);

      const styleGrid = el("div", "cr-grid-2");
      const sizeField = el("div", "field");
      sizeField.appendChild(el("label", "flabel", "Font size (" + layer.fontSize + "px)"));
      const sizeIn = el("input");
      sizeIn.type = "range";
      sizeIn.min = "18";
      sizeIn.max = "140";
      sizeIn.value = String(layer.fontSize || 48);
      sizeIn.addEventListener("input", () => {
        layer.fontSize = Number(sizeIn.value) || 48;
        redrawAllEditorCanvases();
      });
      sizeIn.addEventListener("change", () => renderStudio());
      sizeField.appendChild(sizeIn);

      const weightField = el("div", "field");
      weightField.appendChild(el("label", "flabel", "Font weight"));
      const weightSel = el("select");
      for (const [wVal, wLbl] of [["400", "Regular 400"], ["500", "Medium 500"], ["600", "SemiBold 600"], ["700", "Bold 700"], ["800", "ExtraBold 800"]]) {
        const o = el("option", "", wLbl);
        o.value = wVal;
        if (String(layer.fontWeight) === wVal) o.selected = true;
        weightSel.appendChild(o);
      }
      weightSel.addEventListener("change", () => {
        pushHistorySnapshot();
        layer.fontWeight = weightSel.value;
        redrawAllEditorCanvases();
      });
      weightField.appendChild(weightSel);
      styleGrid.append(sizeField, weightField);
      card.appendChild(styleGrid);

      const alignRow = el("div", "chips");
      for (const al of ["left", "center", "right"]) {
        alignRow.appendChild(
          button("Align " + al, "chipbtn", () => {
            pushHistorySnapshot();
            layer.align = al;
            redrawAllEditorCanvases();
            renderStudio();
          }, { ariaPressed: layer.align === al })
        );
      }
      card.appendChild(alignRow);

      const colorField = el("div", "field");
      colorField.appendChild(el("label", "flabel", "Text color"));
      const colorPick = el("input");
      colorPick.type = "color";
      colorPick.value = layer.color || "#ffffff";
      colorPick.addEventListener("change", () => {
        pushHistorySnapshot();
        layer.color = colorPick.value;
        redrawAllEditorCanvases();
        renderStudio();
      });
      colorField.append(
        buildColorSwatchRow(layer.color, (hex) => {
          pushHistorySnapshot();
          layer.color = hex;
          redrawAllEditorCanvases();
          renderStudio();
        }),
        colorPick
      );
      card.appendChild(colorField);

      const pillRow = el("div", "row");
      pillRow.appendChild(
        button(layer.bgFill ? "Remove pill fill" : "Add CTA pill fill", "ghost small", () => {
          pushHistorySnapshot();
          if (layer.bgFill) {
            layer.bgFill = "";
            layer.paddingX = 0;
            layer.paddingY = 0;
          } else {
            layer.bgFill = "#6938dc";
            layer.paddingX = 28;
            layer.paddingY = 14;
            layer.radius = 999;
          }
          redrawAllEditorCanvases();
          renderStudio();
        })
      );
      if (layer.bgFill) {
        const bgPick = el("input");
        bgPick.type = "color";
        bgPick.value = layer.bgFill;
        bgPick.setAttribute("aria-label", "Pill background color");
        bgPick.addEventListener("change", () => {
          pushHistorySnapshot();
          layer.bgFill = bgPick.value;
          redrawAllEditorCanvases();
        });
        pillRow.appendChild(bgPick);
      }
      card.appendChild(pillRow);
    } else if (layer.type === "shape") {
      const dimGrid = el("div", "cr-grid-2");
      const wF = el("div", "field");
      wF.appendChild(el("label", "flabel", "Width"));
      const wIn = el("input");
      wIn.type = "number";
      wIn.value = String(layer.w || 200);
      wIn.addEventListener("change", () => {
        pushHistorySnapshot();
        layer.w = Math.max(16, Number(wIn.value) || 200);
        redrawAllEditorCanvases();
      });
      wF.appendChild(wIn);

      const hF = el("div", "field");
      hF.appendChild(el("label", "flabel", "Height"));
      const hIn = el("input");
      hIn.type = "number";
      hIn.value = String(layer.h || 60);
      hIn.addEventListener("change", () => {
        pushHistorySnapshot();
        layer.h = Math.max(4, Number(hIn.value) || 60);
        redrawAllEditorCanvases();
      });
      hF.appendChild(hIn);
      dimGrid.append(wF, hF);
      card.appendChild(dimGrid);

      if (layer.shape === "badge") {
        const bTextF = el("div", "field");
        bTextF.appendChild(el("label", "flabel", "Badge label"));
        const bIn = el("input");
        bIn.type = "text";
        bIn.value = layer.badgeText || "";
        bIn.addEventListener("input", () => {
          layer.badgeText = bIn.value;
          redrawAllEditorCanvases();
        });
        bTextF.appendChild(bIn);
        card.appendChild(bTextF);
      }

      const fillF = el("div", "field");
      fillF.appendChild(el("label", "flabel", "Fill color"));
      const fillIn = el("input");
      fillIn.type = "color";
      fillIn.value = layer.fill || "#6938dc";
      fillIn.addEventListener("change", () => {
        pushHistorySnapshot();
        layer.fill = fillIn.value;
        redrawAllEditorCanvases();
        renderStudio();
      });
      fillF.append(
        buildColorSwatchRow(layer.fill, (hex) => {
          pushHistorySnapshot();
          layer.fill = hex;
          redrawAllEditorCanvases();
          renderStudio();
        }),
        fillIn
      );
      card.appendChild(fillF);
    } else if (layer.type === "image") {
      const sizeF = el("div", "field");
      sizeF.appendChild(el("label", "flabel", "Overlay width (" + layer.w + "px)"));
      const scaleRange = el("input");
      scaleRange.type = "range";
      scaleRange.min = "100";
      scaleRange.max = String(designDoc.width || 1080);
      scaleRange.value = String(layer.w || 400);
      scaleRange.addEventListener("input", () => {
        const nextW = Number(scaleRange.value) || 400;
        const aspect = (layer.naturalH || layer.h || 1) / (layer.naturalW || layer.w || 1);
        layer.w = nextW;
        layer.h = Math.max(40, Math.round(nextW * aspect));
        redrawAllEditorCanvases();
      });
      scaleRange.addEventListener("change", () => renderStudio());
      sizeF.appendChild(scaleRange);

      const radF = el("div", "field");
      radF.appendChild(el("label", "flabel", "Corner radius (" + (layer.radius || 0) + "px)"));
      const radRange = el("input");
      radRange.type = "range";
      radRange.min = "0";
      radRange.max = "200";
      radRange.value = String(layer.radius || 0);
      radRange.addEventListener("input", () => {
        layer.radius = Number(radRange.value) || 0;
        redrawAllEditorCanvases();
      });
      radF.appendChild(radRange);

      const fitBtn = button("Cover full canvas", "ghost small", () => {
        pushHistorySnapshot();
        layer.x = 0;
        layer.y = 0;
        layer.w = designDoc.width;
        layer.h = designDoc.height;
        layer.radius = 0;
        redrawAllEditorCanvases();
        renderStudio();
      });
      card.append(sizeF, radF, fitBtn);
    }

    const opF = el("div", "field");
    opF.appendChild(el("label", "flabel", "Opacity (" + Math.round((layer.opacity ?? 1) * 100) + "%)"));
    const opRange = el("input");
    opRange.type = "range";
    opRange.min = "10";
    opRange.max = "100";
    opRange.value = String(Math.round((layer.opacity ?? 1) * 100));
    opRange.addEventListener("input", () => {
      layer.opacity = Math.max(0.1, Math.min(1, Number(opRange.value) / 100));
      redrawAllEditorCanvases();
    });
    opF.appendChild(opRange);
    card.appendChild(opF);

    return card;
  }

  // ---------- UI Builders: Tab 3 — Interactive Video Thumbnail Scrubber (PZ-085) ----------

  function loadAssetIntoScrubber(asset) {
    if (!asset) return;
    scrubberAssetId = asset.id;
    scrubberAssetName = asset.filename;
    scrubberIsServer = !asset.is_offline;
    scrubberSourceUrl = asset.url || "";
    scrubberDuration = asset.duration_sec || 0;
    scrubberVideoW = asset.width || 0;
    scrubberVideoH = asset.height || 0;
    scrubberCurrentTime = 0;
    scrubberCapturedBlob = null;
    scrubberCapturedDataUrl = "";
    scrubberCandidates = [];
    scrubberStatus = "Loaded \"" + asset.filename + "\". Scrub to pick the exact cover frame.";
  }

  function seekVideoOnce(videoEl, timeSec) {
    return new Promise((resolve) => {
      const target = Math.max(0, Math.min(videoEl.duration || timeSec, timeSec));
      const timer = setTimeout(() => resolve(false), 3000);
      videoEl.addEventListener("seeked", () => {
        clearTimeout(timer);
        resolve(true);
      }, { once: true });
      videoEl.currentTime = target;
    });
  }

  function buildScrubberPane() {
    const root = el("div", "ah-hub-root");

    const sourceCard = el("div", "panel ah-card");
    sourceCard.append(
      el("h2", "", "Interactive Video Thumbnail Scrubber"),
      el("p", "sub", "Scrub any library or local video frame-by-frame, capture a crisp JPEG poster onto Canvas, and attach it via POST /api/media/:id/thumbnail.")
    );

    const videoAssets = getCombinedAssets().filter((a) => a.kind === "video");
    const pickerRow = el("div", "row");

    const select = el("select", "flex1");
    select.setAttribute("aria-label", "Choose a video from Media Library");
    select.appendChild(el("option", "", videoAssets.length ? "Select a video from Media Library…" : "No videos in Media Library yet"));
    for (const v of videoAssets) {
      const opt = el("option", "", v.filename + (v.duration_sec ? " (" + formatTimecode(v.duration_sec) + ")" : ""));
      opt.value = v.id;
      if (v.id === scrubberAssetId) opt.selected = true;
      select.appendChild(opt);
    }
    select.addEventListener("change", () => {
      const found = videoAssets.find((v) => v.id === select.value);
      if (found) {
        loadAssetIntoScrubber(found);
        renderStudio();
      }
    });

    const localVidInput = el("input", "sr-file");
    localVidInput.type = "file";
    localVidInput.accept = "video/mp4,video/quicktime,video/webm";
    localVidInput.setAttribute("aria-label", "Load local video into thumbnail scrubber");
    localVidInput.addEventListener("change", async () => {
      const f = localVidInput.files?.[0];
      localVidInput.value = "";
      if (!f) return;
      const check = await validateMediaFile(f, { onlyKind: "video" });
      if (!check.ok) {
        scrubberStatus = check.error;
        notify(check.error);
        renderStudio();
        return;
      }
      if (scrubberLocalBlobUrl) {
        try { URL.revokeObjectURL(scrubberLocalBlobUrl); } catch { /* ignore */ }
      }
      scrubberLocalBlobUrl = URL.createObjectURL(f);
      scrubberAssetId = "";
      scrubberAssetName = f.name || "local-video.mp4";
      scrubberIsServer = false;
      scrubberSourceUrl = scrubberLocalBlobUrl;
      scrubberDuration = check.duration || 0;
      scrubberVideoW = check.width || 0;
      scrubberVideoH = check.height || 0;
      scrubberCurrentTime = 0;
      scrubberCapturedBlob = null;
      scrubberCapturedDataUrl = "";
      scrubberCandidates = [];
      scrubberStatus = "Loaded local video \"" + scrubberAssetName + "\" (" + formatBytes(f.size) + ").";
      renderStudio();
    });

    pickerRow.append(select, button("Load local video", "ghost", () => localVidInput.click()), localVidInput);
    sourceCard.appendChild(pickerRow);
    root.appendChild(sourceCard);

    if (!scrubberSourceUrl) {
      const empty = el("div", "empty");
      empty.append(
        el("strong", "", "Choose a video to scrub"),
        el("p", "", "Select a video from your Media Library above or load a local MP4, MOV, or WebM file.")
      );
      root.appendChild(empty);
      return root;
    }

    const split = el("div", "mod-split");

    // Left: Video player + Range Scrubber
    const playerCard = el("div", "panel ah-card");
    playerCard.appendChild(el("h3", "ah-card-title", scrubberAssetName || "Video source"));

    const videoEl = el("video", "library-photo-rotation-preview");
    videoEl.controls = true;
    videoEl.muted = true;
    videoEl.playsInline = true;
    videoEl.preload = "auto";
    if (!scrubberSourceUrl.startsWith("blob:") && !scrubberSourceUrl.startsWith("data:")) {
      videoEl.crossOrigin = "anonymous";
    }
    videoEl.src = scrubberSourceUrl;

    const timeReadout = el(
      "span",
      "ah-mono-chip",
      formatTimecode(scrubberCurrentTime) + " / " + formatTimecode(scrubberDuration)
    );
    const resBadge = el(
      "span",
      "mod-badge",
      scrubberVideoW && scrubberVideoH ? scrubberVideoW + "×" + scrubberVideoH : "Detecting resolution…"
    );
    const metaRow = el("div", "ah-pill-row");
    metaRow.append(timeReadout, resBadge);

    const rangeField = el("div", "field");
    rangeField.appendChild(el("label", "flabel", "Frame timestamp scrubber"));
    const range = el("input");
    range.type = "range";
    range.min = "0";
    range.max = String(scrubberDuration > 0 ? scrubberDuration : 10);
    range.step = "0.05";
    range.value = String(scrubberCurrentTime || 0);
    range.setAttribute("aria-label", "Scrub video frame timestamp");
    rangeField.appendChild(range);

    videoEl.addEventListener("loadedmetadata", () => {
      const dur = Number.isFinite(videoEl.duration) ? videoEl.duration : 0;
      scrubberDuration = dur;
      scrubberVideoW = videoEl.videoWidth || scrubberVideoW;
      scrubberVideoH = videoEl.videoHeight || scrubberVideoH;
      range.max = String(dur > 0 ? dur : 10);
      timeReadout.textContent = formatTimecode(videoEl.currentTime) + " / " + formatTimecode(dur);
      if (scrubberVideoW && scrubberVideoH) {
        resBadge.textContent = scrubberVideoW + "×" + scrubberVideoH;
      }
    });

    videoEl.addEventListener("timeupdate", () => {
      scrubberCurrentTime = videoEl.currentTime || 0;
      range.value = String(scrubberCurrentTime);
      timeReadout.textContent = formatTimecode(scrubberCurrentTime) + " / " + formatTimecode(scrubberDuration);
    });

    range.addEventListener("input", () => {
      const t = Math.max(0, Math.min(scrubberDuration || 10, Number(range.value) || 0));
      scrubberCurrentTime = t;
      videoEl.currentTime = t;
      timeReadout.textContent = formatTimecode(t) + " / " + formatTimecode(scrubberDuration);
    });

    const nudge = (delta) => {
      const maxT = scrubberDuration || videoEl.duration || 0;
      const next = Math.max(0, Math.min(maxT, (videoEl.currentTime || 0) + delta));
      videoEl.currentTime = next;
      scrubberCurrentTime = next;
      range.value = String(next);
      timeReadout.textContent = formatTimecode(next) + " / " + formatTimecode(maxT);
    };

    const previewCanvas = el("canvas", "library-photo-rotation-preview");
    previewCanvas.width = scrubberVideoW || 640;
    previewCanvas.height = scrubberVideoH || 360;
    previewCanvas.setAttribute("aria-label", "Captured JPEG poster frame");

    const drawCurrentToBlob = async (targetCanvas) => {
      const vw = videoEl.videoWidth || scrubberVideoW;
      const vh = videoEl.videoHeight || scrubberVideoH;
      if (!vw || !vh) throw new Error("Wait for video metadata to load before capturing a frame.");
      targetCanvas.width = vw;
      targetCanvas.height = vh;
      const ctx = targetCanvas.getContext("2d");
      if (!ctx) throw new Error("2D canvas context unavailable.");
      ctx.drawImage(videoEl, 0, 0, vw, vh);
      const blob = await new Promise((resolve, reject) => {
        targetCanvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("Could not encode JPEG frame."))),
          "image/jpeg",
          scrubberQuality
        );
      });
      return {
        blob,
        dataUrl: targetCanvas.toDataURL("image/jpeg", scrubberQuality),
        width: vw,
        height: vh,
        time: videoEl.currentTime || 0,
      };
    };

    const captureCurrentFrame = async () => {
      try {
        const cap = await drawCurrentToBlob(previewCanvas);
        scrubberCapturedBlob = cap.blob;
        scrubberCapturedDataUrl = cap.dataUrl;
        scrubberCapturedTime = cap.time;
        scrubberVideoW = cap.width;
        scrubberVideoH = cap.height;
        scrubberStatus = "Captured " + cap.width + "×" + cap.height + " JPEG at " + formatTimecode(cap.time) + " (" + formatBytes(cap.blob.size) + ").";
        renderStudio();
      } catch (err) {
        scrubberStatus = "Frame capture blocked: " + (err?.message || "video stream does not allow CORS canvas read.");
        notify(scrubberStatus);
        renderStudio();
      }
    };

    const sampleCandidateFrames = async () => {
      const dur = videoEl.duration || scrubberDuration;
      if (!dur || dur <= 0 || scrubberBusy) {
        notify("Wait for video metadata to load before picking frames.");
        return;
      }
      scrubberBusy = true;
      scrubberCandidates = [];
      const tempCanvas = document.createElement("canvas");
      const stamps = [dur * 0.15, dur * 0.5, dur * 0.85];
      try {
        for (const t of stamps) {
          await seekVideoOnce(videoEl, t);
          const cap = await drawCurrentToBlob(tempCanvas);
          scrubberCandidates.push({ time: cap.time, dataUrl: cap.dataUrl, blob: cap.blob });
        }
        scrubberStatus = "3 frames are ready. Choose one.";
      } catch (err) {
        scrubberStatus = err?.message || "Could not read the frames.";
      } finally {
        scrubberBusy = false;
        renderStudio();
      }
    };

    const nudgeRow = el("div", "row");
    nudgeRow.append(
      button("-1s", "ghost small", () => nudge(-1)),
      button("-0.1s", "ghost small", () => nudge(-0.1)),
      button("+0.1s", "ghost small", () => nudge(0.1)),
      button("+1s", "ghost small", () => nudge(1)),
      button("Capture frame", "btn", () => void captureCurrentFrame()),
      button("Show 3 frames", "ghost small", () => void sampleCandidateFrames(), { disabled: scrubberBusy })
    );

    playerCard.append(videoEl, metaRow, rangeField, nudgeRow);

    if (scrubberCandidates.length) {
      const candGrid = el("div", "mod-grid-3");
      for (const c of scrubberCandidates) {
        const cCard = el("div", "media-lib-card");
        const cImg = el("img");
        cImg.src = c.dataUrl;
        cImg.alt = "Candidate frame at " + formatTimecode(c.time);
        const cMeta = el("div", "media-lib-card-meta");
        cMeta.appendChild(el("span", "media-lib-card-name", formatTimecode(c.time)));
        const cActs = el("div", "media-lib-card-acts");
        cActs.appendChild(
          button("Use frame", "ghost small", () => {
            scrubberCapturedBlob = c.blob;
            scrubberCapturedDataUrl = c.dataUrl;
            scrubberCapturedTime = c.time;
            scrubberStatus = "Selected candidate frame at " + formatTimecode(c.time) + " (" + formatBytes(c.blob.size) + ").";
            renderStudio();
          })
        );
        cMeta.appendChild(cActs);
        cCard.append(cImg, cMeta);
        candGrid.appendChild(cCard);
      }
      playerCard.appendChild(candGrid);
    }

    split.appendChild(playerCard);

    // Right: Captured Poster Preview + Export / Attach Actions
    const posterCard = el("div", "panel ah-card");
    posterCard.appendChild(el("h3", "ah-card-title", "Captured JPEG Poster"));

    const qualField = el("div", "field");
    qualField.appendChild(el("label", "flabel", "JPEG quality (" + Math.round(scrubberQuality * 100) + "%)"));
    const qualSel = el("select");
    for (const [qVal, qLbl] of [["0.75", "75% — Smaller file"], ["0.88", "88% — Balanced (Recommended)"], ["0.94", "94% — High detail"]]) {
      const o = el("option", "", qLbl);
      o.value = qVal;
      if (Math.abs(scrubberQuality - Number(qVal)) < 0.02) o.selected = true;
      qualSel.appendChild(o);
    }
    qualSel.addEventListener("change", () => {
      scrubberQuality = Number(qualSel.value) || 0.88;
    });
    qualField.appendChild(qualSel);
    posterCard.appendChild(qualField);

    if (scrubberCapturedDataUrl) {
      const img = el("img", "library-photo-rotation-preview");
      img.src = scrubberCapturedDataUrl;
      img.alt = "Captured video poster frame at " + formatTimecode(scrubberCapturedTime);
      posterCard.appendChild(img);
    } else {
      posterCard.appendChild(previewCanvas);
    }

    const scStatus = el("p", "hintline", scrubberStatus || "Click Capture frame to extract a JPEG thumbnail.");
    scStatus.setAttribute("role", "status");
    posterCard.appendChild(scStatus);

    const posterActs = el("div", "dc-actions");
    posterActs.appendChild(
      button(
        scrubberBusy ? "Saving…" : "Attach as video thumbnail",
        "btn",
        async () => {
          if (!scrubberCapturedBlob || !scrubberAssetId || scrubberBusy) return;
          scrubberBusy = true;
          renderStudio();
          try {
            await attachVideoThumbnail(
              scrubberAssetId,
              !scrubberIsServer,
              scrubberCapturedBlob,
              scrubberCapturedTime,
              scrubberVideoW
            );
            scrubberStatus = "Thumbnail attached to \"" + scrubberAssetName + "\" via " + (scrubberIsServer ? "POST /api/media/:id/thumbnail" : "IndexedDB") + ".";
            notify("Video thumbnail updated.");
          } catch (err) {
            scrubberStatus = err?.message || "Could not attach thumbnail.";
            notify(scrubberStatus);
          } finally {
            scrubberBusy = false;
            renderStudio();
          }
        },
        { disabled: !scrubberCapturedBlob || !scrubberAssetId || scrubberBusy }
      )
    );

    if (scrubberIsServer && scrubberAssetId && storageConfig.ffmpegAvailable) {
      posterActs.appendChild(
        button(
          "Extract via Server FFmpeg",
          "ghost small",
          async () => {
            if (scrubberBusy) return;
            scrubberBusy = true;
            renderStudio();
            try {
              const res = await extractVideoThumbnailServerFfmpeg(scrubberAssetId, scrubberCurrentTime, scrubberVideoW);
              if (res.thumbnail_url) scrubberCapturedDataUrl = res.thumbnail_url;
              scrubberStatus = "Server FFmpeg extracted thumbnail at " + formatTimecode(scrubberCurrentTime) + ".";
              notify("Server FFmpeg thumbnail attached.");
            } catch (err) {
              scrubberStatus = err?.message || "Server FFmpeg extract failed.";
              notify(scrubberStatus);
            } finally {
              scrubberBusy = false;
              renderStudio();
            }
          },
          { disabled: scrubberBusy }
        )
      );
    }

    posterActs.append(
      button(
        "Save JPEG to Library",
        "ghost small",
        async () => {
          if (!scrubberCapturedBlob || scrubberBusy) return;
          scrubberBusy = true;
          renderStudio();
          try {
            const baseName = sanitizeFilename(scrubberAssetName.replace(/\.[^.]+$/, "") + "-poster.jpg", "jpg");
            await uploadMediaAsset(scrubberCapturedBlob, {
              filename: baseName,
              altText: "Video cover frame for " + scrubberAssetName + " at " + formatTimecode(scrubberCapturedTime),
              tags: ["thumbnail"],
              source: "upload",
            });
            notify("Saved JPEG poster to Media Library.");
          } catch (err) {
            notify(err?.message || "Could not save JPEG poster.");
          } finally {
            scrubberBusy = false;
            renderStudio();
          }
        },
        { disabled: !scrubberCapturedBlob || scrubberBusy }
      ),
      button(
        "Download JPEG",
        "ghost small",
        () => {
          if (!scrubberCapturedBlob) return;
          const baseName = sanitizeFilename(scrubberAssetName.replace(/\.[^.]+$/, "") + "-poster.jpg", "jpg");
          triggerBlobDownload(scrubberCapturedBlob, baseName);
        },
        { disabled: !scrubberCapturedBlob }
      )
    );

    if (!scrubberAssetId) {
      posterCard.appendChild(
        el("p", "meta-text", "Tip: upload this local video to your Media Library first to attach the poster directly via POST /api/media/:id/thumbnail.")
      );
    }
    posterCard.appendChild(posterActs);
    split.appendChild(posterCard);

    root.appendChild(split);
    return root;
  }

  // ---------- UI Builders: Tab 4 — BYOK Stock Media & Canva Import Bridge (PZ-080, PZ-087) ----------

  function aspectMatchLabel(w, h) {
    if (!w || !h) return "";
    const ratio = w / h;
    if (Math.abs(ratio - 1) < 0.04) return "Matches 1:1 Square";
    if (Math.abs(ratio - 0.8) < 0.04) return "Matches 4:5 Portrait";
    if (Math.abs(ratio - 9 / 16) < 0.04) return "Matches 9:16 Reel/Story";
    if (Math.abs(ratio - 16 / 9) < 0.05) return "Matches 16:9 Landscape";
    return w + "×" + h + " custom ratio";
  }

  function buildStockAndCanvaPane(pickerOnSelect) {
    const root = el("div", "ah-hub-root");

    // Section A: BYOK Stock Media Picker
    const stockCard = el("div", "panel ah-card");
    stockCard.append(
      el("h2", "", "BYOK Stock Media Picker"),
      el("p", "sub", "Search Unsplash, Pexels, or Giphy via your server's SSRF-guarded /api/media/stock proxy. API keys stay strictly server-side.")
    );

    const tabBar = el("div", "mod-tabs");
    tabBar.setAttribute("role", "tablist");
    tabBar.setAttribute("aria-label", "Stock media providers");
    for (const p of STOCK_PROVIDERS) {
      const cfgState = storageConfig.stockProviders?.[p.id]?.configured;
      const suffix = cfgState ? " (Ready)" : " (BYOK)";
      const tb = button(p.label + " · " + p.kind + suffix, "", () => {
        if (stockProvider === p.id) return;
        stockProvider = p.id;
        stockPage = 1;
        stockTotal = 0;
        stockResults = [];
        stockConfigured = null;
        stockSetupInfo = null;
        stockStatusMsg = "";
        renderStudio();
        if (stockQuery.trim()) void runStockSearch(1);
      }, { ariaSelected: stockProvider === p.id });
      tb.setAttribute("role", "tab");
      tabBar.appendChild(tb);
    }
    stockCard.appendChild(tabBar);

    const activeProv = STOCK_PROVIDERS.find((p) => p.id === stockProvider) || STOCK_PROVIDERS[0];

    const searchForm = el("form", "toolbar");
    const qInput = el("input");
    qInput.id = "ms-stock-search";
    qInput.type = "search";
    qInput.value = stockQuery;
    qInput.placeholder = activeProv.placeholder;
    qInput.setAttribute("aria-label", "Search " + activeProv.label);
    qInput.addEventListener("input", () => {
      stockQuery = qInput.value;
    });
    const searchBtn = button(stockLoading ? "Searching…" : "Search " + activeProv.label, "btn", null, {
      type: "submit",
      disabled: stockLoading,
    });
    searchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      stockQuery = qInput.value;
      void runStockSearch(1);
    });
    searchForm.append(qInput, searchBtn);
    stockCard.appendChild(searchForm);

    const provKnownUnconfigured =
      stockConfigured === false ||
      (stockConfigured === null && isSignedIn() && storageConfig.stockProviders?.[activeProv.id]?.configured === false);

    if (provKnownUnconfigured) {
      const envName = stockSetupInfo?.env_var || activeProv.envVar;
      const setup = el("div", "mod-notice");
      setup.append(
        el("strong", "", activeProv.label + " BYOK setup: "),
        document.createTextNode("Set "),
        el("code", "", envName),
        document.createTextNode(" in your backend "),
        el("code", "", ".env"),
        document.createTextNode(" file and restart the server. Keys stay strictly server-side and are never stored in browser storage.")
      );
      if (stockSetupInfo?.message || stockStatusMsg) {
        setup.appendChild(el("p", "hintline", stockSetupInfo?.message || stockStatusMsg));
      }
      if (!isSignedIn()) {
        const signInRow = el("div", "mt2");
        signInRow.appendChild(
          button("Open Server Settings", "ghost small", () => {
            if (pickerOnSelect) closeModal();
            hooks()?.openSettings?.(true);
          })
        );
        setup.appendChild(signInRow);
      }
      stockCard.appendChild(setup);
    } else if (stockStatusMsg) {
      const st = el("p", "hintline", stockStatusMsg);
      st.setAttribute("role", "status");
      stockCard.appendChild(st);
    }

    if (stockResults.length) {
      const grid = el("div", "dc-grid");
      for (const item of stockResults) {
        const card = el("article", "dc-card");
        if (item.preview_url || item.full_url) {
          const img = el("img", "library-photo-rotation-preview");
          img.src = item.preview_url || item.full_url;
          img.alt = item.alt_text || item.title;
          img.loading = "lazy";
          card.appendChild(img);
        }
        card.appendChild(el("h3", "dc-card-title", item.title));
        const metaTxt = [
          item.attribution || (item.author_name ? "By " + item.author_name : ""),
          item.width && item.height ? item.width + "×" + item.height : "",
          activeProv.label,
        ].filter(Boolean).join(" · ");
        card.appendChild(el("p", "meta-text", metaTxt));

        const acts = el("div", "dc-actions");
        acts.append(
          button(pickerOnSelect ? "Select" : "Import to Library", "btn", async () => {
            const imported = await importStockItem(item, false);
            if (pickerOnSelect && imported) {
              pickerOnSelect(imported);
              closeModal();
            }
          }),
          button("Use in Compose", "ghost small", async () => {
            const imported = await importStockItem(item, !pickerOnSelect);
            if (pickerOnSelect && imported) {
              pickerOnSelect(imported);
              closeModal();
            }
          }),
          button("Edit in Canvas", "ghost small", () => {
            if (item.full_url) {
              void addDesignImageOverlay(item.full_url, item.title, item.width, item.height);
              if (pickerOnSelect) closeModal();
              setActiveTab("editor");
            }
          })
        );
        card.appendChild(acts);
        grid.appendChild(card);
      }
      stockCard.appendChild(grid);

      const pager = el("div", "row mt3");
      pager.append(
        button("Previous page", "ghost small", () => void runStockSearch(stockPage - 1), {
          disabled: stockPage <= 1 || stockLoading,
        }),
        el("span", "meta-text", "Page " + stockPage + (stockTotal > 0 ? " · " + stockTotal + " total" : "")),
        button("Next page", "ghost small", () => void runStockSearch(stockPage + 1), {
          disabled: stockLoading,
        })
      );
      stockCard.appendChild(pager);
    }
    root.appendChild(stockCard);

    // Section B: Canva Export Import Bridge (PZ-080)
    const canvaCard = el("div", "panel ah-card");
    canvaCard.append(
      el("h2", "", "Canva Export Import Bridge"),
      el(
        "p",
        "sub",
        "Export your design from Canva as PNG, JPEG, WebP, or MP4 and drop it here for magic-byte verification, aspect-ratio checks, alt-text tagging, and 1-click handoff into Library or Compose."
      )
    );

    const drop = el("div", "media-dropzone");
    const dropHead = el("div", "media-dropzone-head");
    dropHead.appendChild(el("span", "media-dropzone-title", "Drop a Canva export file (PNG, JPEG, WebP, or MP4)"));
    const canvaInput = el("input", "sr-file");
    canvaInput.type = "file";
    canvaInput.accept = "image/png,image/jpeg,image/webp,video/mp4";
    canvaInput.setAttribute("aria-label", "Choose Canva export file");

    const stageCanvaFile = async (file) => {
      if (!file) return;
      const check = await validateMediaFile(file);
      if (!check.ok) {
        canvaStatus = check.error;
        notify(check.error);
        renderStudio();
        return;
      }
      if (canvaPreviewUrl) {
        try { URL.revokeObjectURL(canvaPreviewUrl); } catch { /* ignore */ }
      }
      canvaFile = file;
      canvaFileMeta = check;
      canvaPreviewUrl = URL.createObjectURL(file);
      canvaName = file.name || "canva-export." + shortMimeTag(check.mime).toLowerCase();
      if (!canvaAlt) {
        canvaAlt = "Canva design: " + cleanStr(canvaName.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " "), 120);
      }
      canvaStatus = "Verified " + shortMimeTag(check.mime) + " (" + formatBytes(check.size) + ") · " + aspectMatchLabel(check.width, check.height);
      renderStudio();
    };

    canvaInput.addEventListener("change", () => {
      void stageCanvaFile(canvaInput.files?.[0]);
      canvaInput.value = "";
    });
    drop.addEventListener("dragover", (e) => {
      e.preventDefault();
      drop.classList.add("is-dragover");
    });
    drop.addEventListener("dragleave", () => drop.classList.remove("is-dragover"));
    drop.addEventListener("drop", (e) => {
      e.preventDefault();
      drop.classList.remove("is-dragover");
      void stageCanvaFile(e.dataTransfer?.files?.[0]);
    });

    dropHead.appendChild(button("Choose Canva export", "ghost small", () => canvaInput.click()));
    drop.append(dropHead, canvaInput);
    canvaCard.appendChild(drop);

    if (canvaFile && canvaFileMeta) {
      if (canvaFileMeta.kind === "image" && canvaPreviewUrl) {
        const preview = el("img", "library-photo-rotation-preview");
        preview.src = canvaPreviewUrl;
        preview.alt = canvaAlt || canvaName;
        canvaCard.appendChild(preview);
      } else if (canvaFileMeta.kind === "video" && canvaPreviewUrl) {
        const preview = el("video", "library-photo-rotation-preview");
        preview.src = canvaPreviewUrl;
        preview.controls = true;
        preview.muted = true;
        canvaCard.appendChild(preview);
      }

      const badges = el("div", "ah-pill-row");
      badges.append(
        el("span", "mod-badge accent", "Canva Handoff"),
        el("span", "mod-badge ok", aspectMatchLabel(canvaFileMeta.width, canvaFileMeta.height) || shortMimeTag(canvaFileMeta.mime))
      );
      canvaCard.appendChild(badges);

      const formGrid = el("div", "cr-grid-2");
      const nField = el("div", "field");
      nField.appendChild(el("label", "flabel", "Asset filename"));
      const nIn = el("input");
      nIn.type = "text";
      nIn.value = canvaName;
      nIn.addEventListener("input", () => { canvaName = nIn.value; });
      nField.appendChild(nIn);

      const aField = el("div", "field");
      aField.appendChild(el("label", "flabel", "Alt text"));
      const aIn = el("input");
      aIn.type = "text";
      aIn.value = canvaAlt;
      aIn.placeholder = "Describe this Canva graphic";
      aIn.addEventListener("input", () => { canvaAlt = aIn.value; });
      aField.appendChild(aIn);
      formGrid.append(nField, aField);
      canvaCard.appendChild(formGrid);

      const checkLbl = el("label", "dc-check");
      const checkBox = el("input");
      checkBox.type = "checkbox";
      checkBox.checked = canvaOpenCompose;
      checkBox.addEventListener("change", () => { canvaOpenCompose = checkBox.checked; });
      checkLbl.append(checkBox, el("span", "", "Attach in Compose immediately after import"));
      canvaCard.appendChild(checkLbl);

      const acts = el("div", "dc-actions");
      acts.append(
        button(canvaBusy ? "Importing…" : "Import Canva export", "btn", async () => {
          if (!canvaFile || canvaBusy) return;
          canvaBusy = true;
          renderStudio();
          try {
            const res = await uploadMediaAsset(canvaFile, {
              filename: canvaName || canvaFile.name,
              altText: canvaAlt,
              tags: ["canva"],
              source: "canva",
            });
            canvaFile = null;
            canvaFileMeta = null;
            canvaStatus = "Imported \"" + res.asset.filename + "\" into Media Library.";
            notify("Canva export imported.");
            if (pickerOnSelect) {
              pickerOnSelect(res.asset);
              closeModal();
              return;
            }
            if (canvaOpenCompose) {
              await attachAssetToCompose(res.asset, { openCompose: true });
            }
          } catch (err) {
            canvaStatus = err?.message || "Import failed.";
            notify(canvaStatus);
          } finally {
            canvaBusy = false;
            renderStudio();
          }
        }, { disabled: canvaBusy })
      );
      if (canvaFileMeta.kind === "image" && canvaPreviewUrl) {
        acts.appendChild(
          button("Open in Canvas Editor", "ghost small", () => {
            void addDesignImageOverlay(canvaPreviewUrl, canvaName, canvaFileMeta.width, canvaFileMeta.height);
            setActiveTab("editor");
          })
        );
      }
      acts.appendChild(
        button("Clear", "plain", () => {
          canvaFile = null;
          canvaFileMeta = null;
          canvaStatus = "";
          renderStudio();
        })
      );
      canvaCard.appendChild(acts);
    }

    if (canvaStatus) {
      const st = el("p", "hintline", canvaStatus);
      st.setAttribute("role", "status");
      canvaCard.appendChild(st);
    }

    root.appendChild(canvaCard);
    return root;
  }

  // ---------- Main Studio Mount & Render (#s-library + Active Modal Sync) ----------

  function setActiveTab(tabId) {
    if (!["library", "editor", "scrubber", "stock"].includes(tabId)) return;
    activeTab = tabId;
    renderStudio();
  }

  function ensureStudioMount() {
    const libSec = document.getElementById("s-library");
    if (!libSec) return null;
    let root = document.getElementById("media-studio-root");
    if (root) return root;

    root = el("section");
    root.id = "media-studio-root";
    root.setAttribute("aria-label", "Media Studio");

    const libContent = document.getElementById("library-content");
    const pageHead = libContent?.querySelector(".pagehead");
    if (pageHead && pageHead.parentNode) {
      pageHead.after(root);
    } else if (libContent) {
      libContent.prepend(root);
    } else {
      libSec.prepend(root);
    }
    return root;
  }

  function renderStudio() {
    const focusSnap = captureActiveInputFocus();
    const root = ensureStudioMount();
    if (root) {
      root.replaceChildren();

      const head = el("div", "ms-library-head");
      const heading = el("h2", "sectitle", "Media Studio");
      const tools = el("label", "ms-library-tools");
      const picker = el("select");
      picker.id = "ms-library-tool";
      tools.append(el("span", "sr-only", "Media Studio tools"), picker);
      for (const [id, label] of [
        ["library", "Media Library"],
        ["editor", "Design Editor ($0)"],
        ["scrubber", "Video Thumbnail"],
        ["stock", "Stock & Canva"],
      ]) {
        const opt = el("option", "", label);
        opt.value = id;
        picker.append(opt);
      }
      picker.value = activeTab;
      picker.addEventListener("change", () => setActiveTab(picker.value));
      head.append(heading, tools);
      root.appendChild(head);

      const pane = el("div");
      if (activeTab === "library") {
        pane.appendChild(buildLibraryPane(null, true));
      } else if (activeTab === "editor") {
        pane.appendChild(buildDesignEditorUI());
      } else if (activeTab === "scrubber") {
        pane.appendChild(buildScrubberPane());
      } else {
        pane.appendChild(buildStockAndCanvaPane(null));
      }
      root.appendChild(pane);
    }

    if (activeModal && activeModal.open && typeof activeModalRenderFn === "function") {
      activeModalRenderFn();
    } else {
      restoreActiveInputFocus(focusSnap);
    }
  }

  // ---------- Compose Quick Action Buttons + Picker & Editor Modals ----------

  function mountComposeButtons() {
    const target =
      document.querySelector("#media-dropzone .media-dropzone-actions") ||
      document.getElementById("composer-media-field");
    if (!target || document.getElementById("ms-compose-picker-btn")) return;

    const pickBtn = button("Media Studio", "ghost small", (ev) => {
      openPickerModal((asset) => {
        void attachAssetToCompose(asset, { openCompose: false });
      }, { opener: ev.currentTarget });
    });
    pickBtn.id = "ms-compose-picker-btn";

    const designBtn = button("Design graphic", "ghost small", (ev) => {
      openDesignEditor({
        opener: ev.currentTarget,
        onExport: (asset) => {
          void attachAssetToCompose(asset, { openCompose: false });
        },
      });
    });
    designBtn.id = "ms-compose-design-btn";

    target.append(pickBtn, designBtn);
  }

  function openPickerModal(onSelect, opts = {}) {
    const callback = typeof onSelect === "function"
      ? onSelect
      : (asset) => { void attachAssetToCompose(asset, { openCompose: false }); };

    let modalTab = opts.initialTab || "library";
    if (opts.onlyImages) {
      mimeFilter = "image/";
    }

    inventoryPicker = openModal(
      "Media Studio Picker",
      "Choose an uploaded asset, upload a new file, or import from Stock / Canva.",
      (body, _close, rerender) => {
        const tabs = el("div", "mod-tabs");
        tabs.setAttribute("role", "tablist");
        for (const [id, label] of [["library", "Media Library"], ["stock", "Stock & Canva"]]) {
          const tb = button(label, "", () => {
            modalTab = id;
            rerender();
          }, { ariaSelected: modalTab === id });
          tb.setAttribute("role", "tab");
          tabs.appendChild(tb);
        }
        body.appendChild(tabs);
        if (modalTab === "library") {
          body.appendChild(buildLibraryPane(callback));
        } else {
          body.appendChild(buildStockAndCanvaPane(callback));
        }
      },
      opts.opener
    );

    refreshStudioOnDemand();
  }

  function openDesignEditor(opts = {}) {
    if (opts.presetId) {
      switchDesignPreset(opts.presetId);
    }
    if (opts.initialImageUrl) {
      void addDesignImageOverlay(opts.initialImageUrl, opts.initialImageName || "Overlay");
    }
    openModal(
      "Pure-Canvas Design Editor ($0)",
      "Create social graphics at full native resolution and export PNG straight to Library or Compose.",
      (body) => {
        body.appendChild(buildDesignEditorUI({ onExport: opts.onExport }));
      },
      opts.opener
    );
  }

  function openThumbnailScrubber(asset, opener) {
    if (asset) loadAssetIntoScrubber(asset);
    openModal(
      "Video Thumbnail Scrubber",
      "Scrub to the exact frame and export a JPEG poster.",
      (body) => {
        body.appendChild(buildScrubberPane());
      },
      opener
    );
  }

  // ---------- Refresh & Lifecycle Boot ----------

  function visibleInventory() {
    return Boolean(document.getElementById("s-library")?.classList.contains("active") || inventoryPicker?.open);
  }

  function refreshStudioOnDemand() {
    const session = mediaSession();
    const changed = !sameMediaSession(observedMediaSession, session);
    if (changed) {
      observedMediaSession = session;
      storageRead++;
      inventoryRead++;
      serverAssets = [];
      serverTotal = 0;
      libraryLoading = false;
      libraryError = "";
      storageConfig = browserStorageConfig();
      renderStudio();
    }
    const visible = visibleInventory();
    if (visible && (!studioWasVisible || changed)) void refreshAll(true);
    studioWasVisible = visible;
  }

  async function refreshAll(visibleOnly = false) {
    const session = mediaSession();
    const stillNeeded = () => sameMediaSession(session) && (!visibleOnly || visibleInventory());
    await loadOfflineAssets();
    if (!stillNeeded()) return;
    // A cold deep link waits for the real workspace instead of reading the server default.
    if (session.token && !session.workspace) {
      renderStudio();
      return;
    }
    await loadStorageConfig();
    if (!stillNeeded()) return;
    if (session.token) {
      await loadServerAssets();
    } else {
      serverAssets = [];
      serverTotal = 0;
      renderStudio();
    }
  }

  function boot() {
    if (booted) return;
    if (!document.getElementById("s-library") && !document.getElementById("s-composer")) return;
    booted = true;
    designSelectedId = designDoc.layers[0]?.id || "";
    designExportAlt = suggestAltFromDesign();

    ensureStudioMount();
    mountComposeButtons();
    renderStudio();
    refreshStudioOnDemand();

    const libSec = document.getElementById("s-library");
    if (libSec && typeof MutationObserver === "function") {
      new MutationObserver(refreshStudioOnDemand).observe(libSec, { attributes: true, attributeFilter: ["class"] });
    }

    const workspaceSelect = document.getElementById("p-workspace");
    if (workspaceSelect) {
      workspaceSelect.addEventListener("change", refreshStudioOnDemand);
      if (typeof MutationObserver === "function") {
        new MutationObserver(refreshStudioOnDemand).observe(workspaceSelect, { childList: true });
      }
    }

    const compMediaField = document.getElementById("composer-media-field");
    if (compMediaField && typeof MutationObserver === "function") {
      new MutationObserver(() => mountComposeButtons()).observe(compMediaField, {
        childList: true,
        subtree: true,
      });
    }

    const settingsSec = document.getElementById("s-settings");
    if (settingsSec && typeof MutationObserver === "function") {
      new MutationObserver(refreshStudioOnDemand).observe(settingsSec, { attributes: true, attributeFilter: ["data-signed-in"] });
    }

    if (typeof window !== "undefined") {
      window.addEventListener("omni:inbox-context-change", refreshStudioOnDemand);
      window.addEventListener("pagehide", revokeAllObjectUrls);
      window.addEventListener("keydown", (ev) => {
        const tag = ev.target?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        const editorVisible =
          (activeTab === "editor" && document.getElementById("s-library")?.classList.contains("active")) ||
          Boolean(activeModal && activeModal.querySelector("canvas[data-ms-design-canvas]"));
        if (!editorVisible) return;
        if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "z") {
          ev.preventDefault();
          if (ev.shiftKey) redoDesign();
          else undoDesign();
        } else if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "y") {
          ev.preventDefault();
          redoDesign();
        }
      });
    }
  }

  window.OmniMediaStudio = Object.freeze({
    init: boot,
    refresh: refreshAll,
    openTab: setActiveTab,
    openPickerModal,
    closeModal,
    openDesignEditor,
    openThumbnailScrubber,
    validateMediaFile,
    detectMagicMime,
    getStorageConfig: () => ({ ...storageConfig }),
    getAssets: () => getCombinedAssets(),
    getDesignPresets: () => DESIGN_PRESETS.slice(),
    exportDesignBlob,
    attachAssetToCompose,
  });

  if (typeof window !== "undefined") {
    window.addEventListener("omni:app-hooks-ready", () => {
      boot();
      refreshStudioOnDemand();
    });
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", boot, { once: true });
    } else {
      boot();
    }
  }
})();
