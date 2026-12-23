// Sites & Funnels: page editor, publish check and project store. The funnel map lives in funnel-flow.js.
// Pages are built from blocks, shown in a preview frame without scripts, and downloaded as plain HTML
// files or a ZIP. Pictures and files stay in IndexedDB; the project data only holds their ids.
(() => {
  "use strict";
  const KEY = "sm-sites", SELECTION_KEY = "sm-sites-selection-v1";
  const MAX_PROJECTS = 100, MAX_PAGES = 30, MAX_BLOCKS = 60, MAX_ITEMS = 24, MAX_FIELDS = 12;
  let siteSnapshot, staleSave;
  const exportBase = (value, fallback) => String(value || "")
    .toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64) || fallback;
  const BIO_PROJECT_ID = "site-link-in-bio";
  const $ = id => document.getElementById(id);
  const escH = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const word = n => (Array.isArray(n) ? n.length : n) === 1 ? "" : "s";

  const BLOCK_LABELS = {
    hero: "Headline", text: "Text", image: "Picture", gallery: "Gallery", video: "Video",
    features: "Benefits", proof: "Testimonials", pricing: "Prices", faq: "Questions",
    form: "Lead form", button: "Button", whatsapp: "WhatsApp button", cta: "Banner", countdown: "Countdown",
    divider: "Space or line", "bio-profile": "Bio header", "bio-links": "Bio links", "bio-posts": "Recent posts"
  };
  const BLOCK_HINTS = {
    hero: "Big title, text, picture, button", text: "Title and paragraphs", image: "One picture with a caption", gallery: "Several pictures in a grid",
    video: "YouTube or Vimeo", features: "What people get", proof: "What clients say", pricing: "Plans side by side", faq: "Answers that open",
    form: "Collect names and emails", button: "Goes where you choose", whatsapp: "Opens a chat with you", cta: "Strong ending with a button", countdown: "Time left until a date",
    divider: "Room between blocks", "bio-profile": "Name, handle and photo", "bio-links": "List of links", "bio-posts": "Your latest posts"
  };
  const STANDARD_BLOCK_TYPES = ["hero", "text", "image", "gallery", "video", "features", "proof", "pricing", "faq", "form", "button", "whatsapp", "cta", "countdown", "divider"];
  const BIO_BLOCK_TYPES = ["bio-profile", "bio-links", "bio-posts", "text", "image", "gallery", "video", "form", "button", "whatsapp", "proof", "cta", "divider"];

  const inDays = n => { const d = new Date(Date.now() + n * 864e5); d.setHours(23, 59, 0, 0); return d.toISOString(); };
  const listed = block => ({ ...block, body: itemsText(block.type, block.items) });
  const BLOCK_DEFAULTS = {
    hero: () => ({ id: uid("b"), type: "hero", heading: "Turn viewers into booked clients", body: "Weekly short-form edits, clear flat pricing, and steady turnaround times.", cta: "Book a call" }),
    text: () => ({ id: uid("b"), type: "text", heading: "How it works", body: "Tell us what you need. We plan it, make it and send it to you for approval." }),
    image: () => ({ id: uid("b"), type: "image", heading: "", body: "", image: "", alt: "", size: "large" }),
    gallery: () => ({ id: uid("b"), type: "gallery", heading: "Recent work", body: "", items: [] }),
    video: () => ({ id: uid("b"), type: "video", heading: "See how it works", body: "", url: "", image: "" }),
    features: () => listed({ id: uid("b"), type: "features", heading: "What's included", items: [
      { title: "Short-form video editing", text: "Hook, captions and music for every platform." },
      { title: "Weekly content calendar", text: "You always know what goes out next." },
      { title: "Review on WhatsApp", text: "Send changes where you already talk." }] }),
    proof: () => listed({ id: uid("b"), type: "proof", heading: "What clients say", items: [{ text: "Paste a real client quote here, with their permission.", name: "Client name", role: "Company" }] }),
    pricing: () => listed({ id: uid("b"), type: "pricing", heading: "Simple monthly plans", cta: "Get started", items: [
      { title: "Starter", price: "$450", note: "per month", text: "6 short videos\n2 carousels\nMonthly review" },
      { title: "Growth", price: "$750", note: "per month", text: "12 short videos\n4 carousels\nReview every two weeks\nCancel anytime", best: true }] }),
    faq: () => listed({ id: uid("b"), type: "faq", heading: "Common questions", items: [
      { title: "How fast do I get my videos?", text: "Most edits are ready in 48 hours." },
      { title: "Do I approve before posting?", text: "Always. Nothing goes out without your yes." }] }),
    form: () => ({ id: uid("b"), type: "form", heading: "Ask for a free review", body: "Tell us where to reach you. We reply within one business day.", cta: "Send request", formAction: "",
      fields: [{ type: "name", label: "Name", required: true }, { type: "email", label: "Email", required: true }] }),
    button: () => ({ id: uid("b"), type: "button", heading: "", body: "", cta: "Book a call", to: "" }),
    whatsapp: () => {
      const saved = /wa\.me\/(\d+)/.exec(window.OmniWhatsAppHub?.link?.() || "");
      return { id: uid("b"), type: "whatsapp", heading: "Questions? Ask us on WhatsApp", body: "", cta: "Chat on WhatsApp", phone: saved ? "+" + saved[1] : "", message: "Hi, I saw your page and have a question." };
    },
    cta: () => ({ id: uid("b"), type: "cta", heading: "Book a spot for this month", body: "Grab an open spot and we'll map out your schedule.", cta: "Reserve a spot" }),
    countdown: () => ({ id: uid("b"), type: "countdown", heading: "Offer ends soon", body: "", cta: "", until: inDays(7), done: "This offer has ended." }),
    divider: () => ({ id: uid("b"), type: "divider", heading: "", body: "", size: "medium", line: false }),
    "bio-profile": () => ({ id: uid("b"), type: "bio-profile", heading: "Your Studio", handle: "@yourstudio", body: "Short-form video, social content, and quick booking links." }),
    "bio-links": () => ({ id: uid("b"), type: "bio-links", heading: "Links", body: "Book a quick call | https://cal.example.com/intro\nPortfolio and recent work | https://portfolio.example.com\nEmail us | mailto:hello@studio.example" }),
    "bio-posts": () => ({ id: uid("b"), type: "bio-posts", heading: "Recent posts", body: "Instagram | 2026-12-14 | Behind the scenes of how we plan a week of short videos" })
  };

  // Sample claims must be replaced before a page goes public. Older projects may still hold the first texts.
  const SAMPLE_CLAIMS = new Set([
    BLOCK_DEFAULTS["bio-links"]().body,
    "Paste a real client quote here, with their name and permission.",
    "12 short-form videos | 4 carousels | Monthly review | Cancel anytime",
    "\"We finally stick to a weekly posting schedule without spending Sundays editing.\" — Studio Client"
  ]);
  const claimOf = (type, item) => type + "|" + String(item.price || "") + "|" + String(item.text || "");
  const SAMPLE_ITEMS = new Set(["proof", "pricing"].flatMap(type => BLOCK_DEFAULTS[type]().items.map(item => claimOf(type, item))));
  const isSample = b => SAMPLE_CLAIMS.has(b.body) || itemsOf(b).some(item => SAMPLE_ITEMS.has(claimOf(b.type, item)));

  function safeFormActionUrl(raw) {
    const t = String(raw || "").trim();
    if (!t || t.includes("\\")) return "";
    const mail = /^mailto:([^\s@:/]+@[^\s@:/]+\.[A-Za-z]{2,})$/i.exec(t) || /^([^\s@:/]+@[^\s@:/]+\.[A-Za-z]{2,})$/.exec(t);
    if (mail) return "mailto:" + mail[1].toLowerCase();
    try {
      const u = new URL(t);
      return (u.protocol === "https:" || u.protocol === "http:") && !u.username && !u.password ? u.href : "";
    } catch { return ""; }
  }

  function safeExternalUrl(raw) {
    const t = String(raw || "").trim();
    if (!t || t.includes("\\")) return "";
    const mail = /^mailto:([^\s@:/]+@[^\s@:/]+\.[A-Za-z]{2,})$/i.exec(t) || /^([^\s@:/]+@[^\s@:/]+\.[A-Za-z]{2,})$/.exec(t);
    if (mail) return "mailto:" + mail[1].toLowerCase();
    const tel = /^tel:(\+?[0-9][0-9\s-]{5,18}[0-9])$/i.exec(t) || /^(\+[0-9][0-9\s-]{5,18}[0-9])$/.exec(t);
    if (tel) return "tel:" + tel[1].replace(/[\s-]/g, "");
    try {
      const bare = !/^[A-Za-z][A-Za-z0-9+.-]*:/.test(t) && /^(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}(?:[/?#].*)?$/.test(t) ? "https://" + t : t;
      const u = new URL(bare);
      return (u.protocol === "https:" || u.protocol === "http:") && !u.username && !u.password ? u.href : "";
    } catch { return ""; }
  }

  // What a saved form destination means: which service it is, and whether the page can confirm a sent form.
  function formTarget(raw) {
    if (String(raw || "").trim() === "netlify") return { kind: "netlify", url: "", post: "/" };
    const url = safeFormActionUrl(raw);
    if (!url) return { kind: "disabled", url: "" };
    if (url.startsWith("mailto:")) return { kind: "email", url };
    const u = new URL(url), host = u.hostname.replace(/^www\./, "");
    const number = /^\/(\d{8,15})\/?$/.exec(u.pathname);
    if (host === "wa.me" && number) return { kind: "whatsapp", url: "https://wa.me/" + number[1] };
    if (u.protocol === "https:" && /(^|\.)formspree\.io$/.test(host)) return { kind: "web", service: "formspree", url, post: url };
    if (u.protocol === "https:" && host === "formsubmit.co" && u.pathname.length > 1)
      return { kind: "web", service: "formsubmit", url, post: "https://formsubmit.co/ajax/" + u.pathname.replace(/^\/(ajax\/)?/, "") };
    return { kind: "web", service: "other", url };
  }

  function readSavedBioLinks() {
    try {
      const raw = JSON.parse(localStorage.getItem("sm-bio") || "[]");
      if (!Array.isArray(raw)) return [];
      return raw
        .filter(x => x && typeof x === "object" && !x.hidden && String(x.name || "").trim() && safeExternalUrl(x.url))
        .sort((a, b) => (Number(a.sort) || 0) - (Number(b.sort) || 0))
        .slice(0, 24)
        .map(x => ({
          name: String(x.name).replace(/[\r\n|]+/g, " ").trim().slice(0, 100),
          url: safeExternalUrl(x.url)
        }));
    } catch { return []; }
  }

  function readRecentPosts() {
    try {
      const raw = JSON.parse(localStorage.getItem("sm-posts") || "[]");
      if (!Array.isArray(raw)) return [];
      const rank = { posted: 0, ready: 1, review: 2, draft: 3 };
      return raw
        .filter(p => p && typeof p === "object" && String(p.text || "").trim())
        .slice()
        .sort((a, b) => {
          const da = String(a.date || ""), db = String(b.date || "");
          if (da !== db) return db.localeCompare(da);
          return (rank[a.status] ?? 4) - (rank[b.status] ?? 4);
        })
        .slice(0, 4)
        .map(p => {
          const mediaRaw = typeof p.media === "string" ? p.media.trim() : "";
          const safeMedia = /^https:\/\//i.test(mediaRaw) || (/^data:image\/(png|jpeg|webp|gif);base64,/i.test(mediaRaw) && mediaRaw.length <= 45000)
            ? mediaRaw : "";
          return {
            platform: String(p.platform || "Post").replace(/[\r\n|]+/g, " ").trim().slice(0, 40),
            date: String(p.date || "").replace(/[\r\n|]+/g, " ").trim().slice(0, 20),
            text: String(p.text || "").replace(/[\r\n|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 110),
            account: String(p.account || "").trim().slice(0, 60),
            media: safeMedia
          };
        });
    } catch { return []; }
  }

  function isRealHandle(h) {
    const s = String(h || "").trim();
    return Boolean(s && !/lagana hai$/i.test(s) && !["Account", "Channel"].includes(s));
  }

  function projectKindLabel(kind) {
    if (kind === "funnel") return "Funnel";
    if (kind === "bio") return "Link in Bio";
    return "Website";
  }

  function cloneBlocks(list) {
    return (Array.isArray(list) ? list : []).map(b => ({ ...JSON.parse(JSON.stringify(b)), id: uid("b") }));
  }

  function ensureAb(pg) {
    if (!pg.ab || typeof pg.ab !== "object") {
      pg.ab = { active: "A", variantB: null, notes: { A: "", B: "" }, leads: { A: pg.leads || 0, B: 0 } };
    }
    if (pg.ab.active !== "B") pg.ab.active = "A";
    if (!pg.ab.notes || typeof pg.ab.notes !== "object") pg.ab.notes = { A: "", B: "" };
    if (!pg.ab.leads || typeof pg.ab.leads !== "object") pg.ab.leads = { A: pg.leads || 0, B: 0 };
    return pg.ab;
  }

  function getActiveVariant(proj, pg) {
    if (proj?.kind === "funnel" && pg?.ab && pg.ab.active === "B" && Array.isArray(pg.ab.variantB)) return "B";
    return "A";
  }

  function getEditableBlocks(proj, pg) {
    if (!pg) return [];
    if (getActiveVariant(proj, pg) === "B") return pg.ab.variantB;
    if (!Array.isArray(pg.blocks)) pg.blocks = [];
    return pg.blocks;
  }

  function summarizeVariant(blocks) {
    const list = Array.isArray(blocks) ? blocks : [];
    const hero = list.find(b => b.type === "hero") || list[0];
    const ctaBlk = list.find(b => b.cta) || list.find(b => b.type === "form");
    const price = list.find(b => b.type === "pricing");
    return {
      heading: (hero?.heading || "").trim() || "None",
      cta: (ctaBlk?.cta || "").trim() || "None",
      offer: (price?.heading || "").trim() || "None"
    };
  }

  function defaultProjects() {
    return [
      {
        id: "site-starter-funnel",
        name: "Lead Magnet Funnel",
        kind: "funnel",
        domain: "",
        accent: "#6d28d9",
        look: {},
        versions: [],
        pages: [
          {
            id: "pg-optin", title: "Opt-in Step", slug: "opt-in", seoDesc: "Get our free social content checklist",
            mode: "visual", leads: 0,
            blocks: [
              { id: uid("b"), type: "hero", heading: "Free 30 day content checklist", body: "Plan a month of posts in one sitting. Leave your email and get it now.", cta: "Get the checklist" },
              BLOCK_DEFAULTS.features(),
              { ...BLOCK_DEFAULTS.form(), heading: "Where should we send it?", body: "", cta: "Send me the checklist" }
            ],
            customHtml: "", customCss: "", customJs: ""
          },
          {
            id: "pg-thanks", title: "Thank You Step", slug: "thank-you", seoDesc: "Confirmation and next steps",
            mode: "visual", leads: 0,
            blocks: [
              { id: uid("b"), type: "hero", heading: "You're on the list", body: "We have your details. Download the checklist below.", cta: "Download the checklist" }
            ],
            customHtml: "", customCss: "", customJs: ""
          }
        ]
      }
    ];
  }

  let projects = [];
  let activeProjId = "";
  let activePageId = "";
  let selectionRead = false, selectionPinned = false;
  let viewport = "mobile"; // desktop | tablet | mobile
  let abCompare = false;
  let openBlock = "", openNew = "", editTab = "blocks", hostTab = "netlify", destPick = null, previewNote = "";
  const VIEW_KEY = "sm-sites-view-v1", VIEWS = ["flow", "edit", "publish"];
  let view = "flow";
  try { const saved = sessionStorage.getItem(VIEW_KEY); if (VIEWS.includes(saved)) view = saved; } catch {}

  /* ---- Pictures and files ---- */
  const PIC_DB = "omnisocial-site-images-v1", PIC_STORE = "images", PIC_ID = /^im[0-9a-f]{16}$/, PIC_REF = /\bim[0-9a-f]{16}\b/g;
  const FILE_TYPES = ["pdf", "zip", "epub", "doc", "docx", "xls", "xlsx", "ppt", "pptx", "csv", "txt", "mp3", "png", "jpg", "jpeg"];
  const pics = new Map(), picsMissing = new Set();
  let picDb = null;
  function openPics() {
    if (!picDb) {
      picDb = new Promise((done, fail) => {
        if (typeof indexedDB === "undefined") return fail(new Error("No picture storage"));
        const req = indexedDB.open(PIC_DB, 1);
        req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(PIC_STORE)) req.result.createObjectStore(PIC_STORE, { keyPath: "id" }); };
        req.onsuccess = () => { req.result.onversionchange = () => { req.result.close(); picDb = null; }; done(req.result); };
        req.onerror = () => fail(req.error);
        req.onblocked = () => fail(new Error("Picture storage is busy"));
      });
      picDb.catch(() => { picDb = null; });
    }
    return picDb;
  }
  async function picStore(mode, run) {
    const db = await openPics();
    return new Promise((done, fail) => {
      const tx = db.transaction(PIC_STORE, mode), req = run(tx.objectStore(PIC_STORE));
      tx.oncomplete = () => done(req?.result);
      tx.onerror = tx.onabort = () => fail(tx.error || new Error("Picture storage failed"));
    });
  }
  function keepPic(rec) {
    const old = pics.get(rec.id);
    if (old) URL.revokeObjectURL(old.src);
    pics.set(rec.id, { ...rec, src: URL.createObjectURL(rec.blob) });
    picsMissing.delete(rec.id);
  }
  async function savePic(rec) {
    const id = rec.id || "im" + Array.from(crypto.getRandomValues(new Uint8Array(8)), n => n.toString(16).padStart(2, "0")).join("");
    const row = { ...rec, id, at: new Date().toISOString() };
    await picStore("readwrite", store => store.put(row));
    keepPic(row);
    return id;
  }
  // Every picture or file id that appears anywhere in this value.
  const picIds = value => [...new Set(JSON.stringify(value || "").match(PIC_REF) || [])];
  async function loadPics(ids) {
    const need = ids.filter(id => !pics.has(id) && !picsMissing.has(id));
    if (!need.length) return false;
    await Promise.all(need.map(async id => {
      try { const rec = await picStore("readonly", store => store.get(id)); if (rec?.blob) keepPic(rec); else picsMissing.add(id); }
      catch { picsMissing.add(id); }
    }));
    return true;
  }
  const fileExt = name => (/\.([a-z0-9]{1,5})$/i.exec(String(name || "")) || [, ""])[1].toLowerCase();
  const picExt = rec => rec.kind === "file" ? fileExt(rec.name) || "bin" : { "image/png": "png", "image/webp": "webp", "image/gif": "gif" }[rec.type] || "jpg";
  const fileSize = n => n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";

  // Sizes that look sharp on a phone and a laptop without making the page slow.
  const PIC_USES = { photo: { w: 1600, h: 1600 }, logo: { w: 520, h: 200, png: true }, icon: { w: 192, h: 192, png: true, box: true }, share: { w: 1200, h: 630, cover: true }, face: { w: 240, h: 240, cover: true } };
  async function shrinkPicture(file, use) {
    const rule = PIC_USES[use] || PIC_USES.photo, url = URL.createObjectURL(file), img = new Image();
    try {
      img.src = url;
      await img.decode();
      const iw = img.naturalWidth || 512, ih = img.naturalHeight || 512;
      if (file.type === "image/gif" && use === "photo" && file.size <= 3145728) return { blob: file, type: file.type, w: iw, h: ih };
      const fit = rule.cover ? Math.max(rule.w / iw, rule.h / ih) : Math.min(rule.w / iw, rule.h / ih, file.type === "image/svg+xml" ? 9 : 1);
      const dw = Math.max(1, Math.round(iw * fit)), dh = Math.max(1, Math.round(ih * fit));
      const canvas = document.createElement("canvas");
      canvas.width = rule.cover || rule.box ? rule.w : dw;
      canvas.height = rule.cover || rule.box ? rule.h : dh;
      const ctx = canvas.getContext("2d");
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
      let clear = false;
      if (file.type !== "image/jpeg") {
        const probe = document.createElement("canvas");
        probe.width = probe.height = 48;
        const small = probe.getContext("2d", { willReadFrequently: true });
        small.drawImage(canvas, 0, 0, 48, 48);
        const px = small.getImageData(0, 0, 48, 48).data;
        for (let i = 3; i < px.length; i += 4) if (px[i] < 250) { clear = true; break; }
      }
      const type = rule.png ? "image/png" : clear ? "image/webp" : "image/jpeg";
      const blob = await new Promise(done => canvas.toBlob(done, type, .84));
      if (!blob) throw new Error("empty");
      const same = fit >= 1 && !rule.cover && !rule.box && file.size <= blob.size && ["image/jpeg", "image/png", "image/webp"].includes(file.type);
      return same ? { blob: file, type: file.type, w: iw, h: ih } : { blob, type: blob.type, w: canvas.width, h: canvas.height };
    } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }
  const dataUrl = blob => new Promise((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => done(String(reader.result));
    reader.onerror = () => fail(reader.error);
    reader.readAsDataURL(blob);
  });
  function purgeImages() {
    pics.forEach(p => URL.revokeObjectURL(p.src));
    pics.clear(); picsMissing.clear();
    const kept = new Set(picIds((window.OmniWorkspaces?.hidden?.() || []).map(([, value]) => value)));
    return picStore("readwrite", store => {
      const req = store.openKeyCursor();
      req.onsuccess = () => { const at = req.result; if (!at) return; if (!kept.has(at.primaryKey)) store.delete(at.primaryKey); at.continue(); };
      return req;
    }).then(() => true, () => false);
  }

  /* ---- Saved data: every field is checked when it is read ---- */
  const text = (value, max) => String(value ?? "").slice(0, max);
  const oneOf = (value, list, fallback) => list.includes(value) ? value : fallback;
  const picId = value => PIC_ID.test(String(value || "")) ? String(value) : "";
  const cleanTo = value => /^(form$|page:|url:|file:im[0-9a-f]{16}$)/.test(String(value || "")) ? String(value).slice(0, 1000) : "";
  const isoDate = value => Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : "";
  const FORM_FIELDS = { name: "Name", email: "Email", phone: "Phone or WhatsApp", contact: "Email or WhatsApp", message: "Message", text: "Your question", consent: "I agree to be contacted about my request." };

  function sanitizeItem(type, raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const item = {};
    for (const [key, max] of [["title", 200], ["text", 2000], ["name", 120], ["role", 120], ["price", 60], ["note", 120], ["cta", 120], ["url", 1000], ["alt", 300]])
      if (raw[key] !== undefined && raw[key] !== null) item[key] = text(raw[key], max);
    if (picId(raw.image)) item.image = picId(raw.image);
    if (raw.best === true) item.best = true;
    return Object.keys(item).length ? item : null;
  }

  function sanitizeSiteBlock(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const type = Object.hasOwn(BLOCK_LABELS, raw.type) ? raw.type : "cta";
    const block = {
      id: typeof raw.id === "string" && raw.id.trim() ? raw.id.trim().slice(0, 64) : uid("b"),
      type,
      heading: String(raw.heading ?? "").slice(0, 300),
      body: String(raw.body ?? "").slice(0, 8000)
    };
    if ("cta" in raw) block.cta = String(raw.cta ?? "").slice(0, 120);
    if (type === "bio-profile" || "handle" in raw) block.handle = String(raw.handle ?? "").slice(0, 120);
    if (type === "form" || "formAction" in raw) block.formAction = String(raw.formAction ?? "").slice(0, 1000);
    if (cleanTo(raw.to)) block.to = cleanTo(raw.to);
    if (raw.hidden === true) block.hidden = true;
    if (raw.tone === "soft") block.tone = "soft";
    if (picId(raw.image)) block.image = picId(raw.image);
    if (raw.line === true) block.line = true;
    for (const [key, max] of [["alt", 300], ["intro", 1000], ["url", 1000], ["phone", 40], ["message", 500], ["done", 300], ["toName", 200]])
      if (raw[key]) block[key] = text(raw[key], max);
    if (type === "image" || type === "divider") block.size = oneOf(raw.size, ["small", "medium", "large"], type === "image" ? "large" : "medium");
    if (type === "hero" && ["left", "below"].includes(raw.side)) block.side = raw.side;
    if (type === "features" && raw.layout === "list") block.layout = "list";
    if (type === "countdown") block.until = isoDate(raw.until) || inDays(7);
    if (Array.isArray(raw.items)) {
      const items = raw.items.slice(0, MAX_ITEMS).map(item => sanitizeItem(type, item)).filter(Boolean);
      // A list that lost its texts on the way falls back to the plain text kept next to it.
      if (items.length || !block.body) block.items = items;
    }
    if (type === "form" && Array.isArray(raw.fields)) {
      const fields = raw.fields.slice(0, MAX_FIELDS).filter(f => f && typeof f === "object" && Object.hasOwn(FORM_FIELDS, f.type))
        .map(f => ({ type: f.type, label: text(f.label ?? FORM_FIELDS[f.type], 300), required: f.required !== false }));
      if (fields.length) block.fields = fields;
    }
    if (type === "form" && raw.tested && typeof raw.tested === "object" && isoDate(raw.tested.at)) block.tested = { to: text(raw.tested.to, 1000), at: isoDate(raw.tested.at) };
    return block;
  }

  function sanitizeLook(raw) {
    const src = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {}, look = {};
    if (src.theme === "dark") look.theme = "dark";
    if (Object.hasOwn(FONTS, src.font) && src.font !== "clean") look.font = src.font;
    if (["square", "round"].includes(src.corners)) look.corners = src.corners;
    for (const key of ["logo", "icon", "share"]) if (picId(src[key])) look[key] = picId(src[key]);
    if (src.footer) look.footer = text(src.footer, 500);
    if (src.privacy) look.privacy = text(src.privacy, 500);
    if (src.steps === false) look.steps = false;
    return look;
  }

  function sanitizeSitePage(raw, idx) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const leads = siteTestCount(Number(raw.leads));
    const blocks = Array.isArray(raw.blocks) ? raw.blocks.slice(0, MAX_BLOCKS).map(sanitizeSiteBlock).filter(Boolean) : [];
    const pg = {
      id: typeof raw.id === "string" && raw.id.trim() ? raw.id.trim().slice(0, 64) : uid("pg"),
      title: String(raw.title ?? ("Page " + (idx + 1))).slice(0, 160),
      slug: String(raw.slug ?? ("page-" + (idx + 1))).slice(0, 120),
      seoDesc: String(raw.seoDesc ?? "").slice(0, 400),
      mode: raw.mode === "code" ? "code" : "visual",
      leads,
      blocks,
      customHtml: String(raw.customHtml ?? "").slice(0, 50000),
      customCss: String(raw.customCss ?? "").slice(0, 30000),
      customJs: String(raw.customJs ?? "").slice(0, 30000)
    };
    if (raw.seoTitle) pg.seoTitle = text(raw.seoTitle, 200);
    // Where a funnel step leads: "" follows the order, "none", "step:<page id>" or "url:<address>".
    if (typeof raw.next === "string" && /^(none$|step:|url:)/.test(raw.next)) pg.next = raw.next.slice(0, 1000);
    if (raw.ab && typeof raw.ab === "object" && !Array.isArray(raw.ab)) {
      pg.ab = {
        active: raw.ab.active === "B" ? "B" : "A",
        variantB: Array.isArray(raw.ab.variantB) ? raw.ab.variantB.slice(0, MAX_BLOCKS).map(sanitizeSiteBlock).filter(Boolean) : null,
        notes: {
          A: String(raw.ab.notes?.A ?? "").slice(0, 500),
          B: String(raw.ab.notes?.B ?? "").slice(0, 500)
        },
        leads: {
          A: siteTestCount(Number(raw.ab.leads?.A ?? leads)),
          B: siteTestCount(Number(raw.ab.leads?.B ?? 0))
        }
      };
    }
    return pg;
  }

  const hexColour = value => /^#[0-9a-f]{6}$/i.test(String(value || "")) ? String(value) : "#6d28d9";

  function sanitizeSiteVersion(raw, idx) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const rawNum = Number(raw.num);
    const num = Number.isSafeInteger(rawNum) && rawNum > 0 ? rawNum : (idx + 1);
    let snap = null;
    if (Array.isArray(raw.snapshot)) {
      const pages = raw.snapshot.slice(0, MAX_PAGES).map((p, i) => sanitizeSitePage(p, i)).filter(Boolean);
      if (pages.length) snap = { name: "", domain: "", pages };
    } else if (raw.snapshot && typeof raw.snapshot === "object" && Array.isArray(raw.snapshot.pages)) {
      const pages = raw.snapshot.pages.slice(0, MAX_PAGES).map((p, i) => sanitizeSitePage(p, i)).filter(Boolean);
      if (pages.length) {
        snap = {
          name: String(raw.snapshot.name ?? "").slice(0, 160),
          domain: String(raw.snapshot.domain ?? "").slice(0, 200),
          pages
        };
        // Versions saved before the Look settings existed have no colours to bring back.
        if (raw.snapshot.accent) snap.accent = hexColour(raw.snapshot.accent);
        if (raw.snapshot.look) snap.look = sanitizeLook(raw.snapshot.look);
      }
    }
    return {
      id: typeof raw.id === "string" && raw.id.trim() ? raw.id.trim().slice(0, 64) : uid("v"),
      num,
      at: typeof raw.at === "string" ? raw.at.slice(0, 64) : new Date().toISOString(),
      note: String(raw.note ?? "").slice(0, 300),
      ...(snap && snap.pages.length ? { snapshot: snap } : {})
    };
  }

  function sanitizeSiteProject(raw) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const pages = Array.isArray(raw.pages) ? raw.pages.slice(0, MAX_PAGES).map((p, i) => sanitizeSitePage(p, i)).filter(Boolean) : [];
    const versions = Array.isArray(raw.versions) ? raw.versions.slice(0, 50).map((v, i) => sanitizeSiteVersion(v, i)).filter(Boolean) : [];
    const proj = {
      id: typeof raw.id === "string" && raw.id.trim() ? raw.id.trim().slice(0, 64) : uid("site"),
      name: String(raw.name ?? "Untitled project").slice(0, 160),
      kind: ["website", "funnel", "bio"].includes(raw.kind) ? raw.kind : "website",
      domain: String(raw.domain ?? "").slice(0, 200),
      accent: hexColour(raw.accent),
      look: sanitizeLook(raw.look),
      versions,
      pages
    };
    // When this project was last downloaded, and what it looked like then.
    if (raw.exported && typeof raw.exported === "object" && isoDate(raw.exported.at))
      proj.exported = { at: isoDate(raw.exported.at), sig: text(raw.exported.sig, 40) };
    return proj;
  }

  function readSiteProjects(snapshot) {
    const raw = JSON.parse(snapshot || "null");
    if (raw !== null && !Array.isArray(raw)) throw new Error("Invalid site data");
    // An empty list means the last project was deleted on purpose.
    if (Array.isArray(raw) && !raw.length) return [];
    const cleaned = Array.isArray(raw) ? raw.slice(0, MAX_PROJECTS).map(sanitizeSiteProject).filter(p => p && p.pages.length) : [];
    return cleaned.length ? cleaned : defaultProjects();
  }
  function load() {
    try {
      siteSnapshot = localStorage.getItem(KEY);
      projects = readSiteProjects(siteSnapshot);
    } catch { projects = defaultProjects(); siteSnapshot = undefined; }
    if (!selectionRead) {
      selectionRead = true;
      try {
        const saved = sessionStorage.getItem(SELECTION_KEY);
        if (saved !== null) {
          selectionPinned = true;
          const pair = JSON.parse(saved);
          if (Array.isArray(pair) && pair.length === 2 && pair.every(id => typeof id === "string" && id.length > 0 && id.length <= 64))
            [activeProjId, activePageId] = pair;
        }
      } catch { /* No readable selection prefs cannot interfere with project data. */ }
    }
    if (!selectionPinned) {
      if (!projects.some(p => p.id === activeProjId)) activeProjId = projects[0]?.id || "";
      const proj = currentProject();
      if (proj && !proj.pages.some(pg => pg.id === activePageId)) activePageId = proj.pages[0]?.id || "";
    }
    return projects;
  }
  function save() {
    staleSave = false;
    try {
      const json = JSON.stringify(projects);
      if (localStorage.getItem(KEY) !== siteSnapshot) {
        staleSave = true;
        return false;
      }
      localStorage.setItem(KEY, json);
      siteSnapshot = json;
      if (typeof window.recordBackupBaselineKey === "function") window.recordBackupBaselineKey(KEY, json);
      else window.recordBackupBaseline?.(KEY, json);
      return true;
    } catch { return false; }
  }
  function siteSaveError(fallback) {
    return staleSave ? "Sites changed in another tab. Copy any unsaved edits, then reload before editing." : fallback;
  }
  function rememberSelection() {
    selectionPinned = true;
    try { sessionStorage.setItem(SELECTION_KEY, JSON.stringify([activeProjId, activePageId])); }
    catch {
      // Do not leave a previous selection to be mistaken for this one after reload.
      try { sessionStorage.removeItem(SELECTION_KEY); } catch {}
    }
  }
  function resetSelection() {
    activeProjId = ""; activePageId = ""; selectionPinned = false; selectionRead = true;
    try { sessionStorage.removeItem(SELECTION_KEY); } catch {}
    if ($("s-sites")?.classList.contains("active")) render();
  }
  function exactItem(rows, id) {
    const matches = rows.filter(row => row?.id === id);
    return matches.length === 1 ? matches[0] : null;
  }
  function currentProject() {
    return exactItem(projects, activeProjId) || (selectionPinned ? null : projects[0] || null);
  }
  function currentPage() {
    const p = currentProject();
    return p ? exactItem(p.pages, activePageId) || (selectionPinned ? null : p.pages[0] || null) : null;
  }
  function selectedExportAvailable() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw === siteSnapshot) return true;
      const list = JSON.parse(raw || "[]");
      const proj = Array.isArray(list) ? exactItem(list, activeProjId) : null;
      if ($("site-form-review").dataset.unsaved || (Array.isArray(proj?.pages) && exactItem(proj.pages, activePageId))) {
        toast("Sites changed in another tab. Copy any unsaved edits. Reload before downloading.");
        return false;
      }
      render();
      if (!currentPage()) $(currentProject() ? "site-page-select" : "site-project-select")?.focus();
      else toast("The project selection changed. Review it before downloading.");
      return false;
    } catch {
      toast("Could not check the selected project. Reload before downloading.");
      return false;
    }
  }

  // kit holds what the compiler can't know itself: css, img(id) and file(id). It stays empty in a plain compile.
  function compilePageHtml(proj, pg, forExport = false, exportPaths = null, kit = null) {
    const cssHref = new URL("site-preview.css", location.href).href;
    const safeHref = safeExternalUrl;
    const safeImg = raw => {
      const t = String(raw || "").trim();
      if (!t || t.includes("\\")) return "";
      if (/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(t) && t.length <= 60000) return t;
      try {
        const u = new URL(t);
        return u.protocol === "https:" && !u.username && !u.password ? u.href : "";
      } catch { return ""; }
    };
    const monogram = name => {
      const words = String(name || "OS").trim().split(/\s+/).filter(Boolean);
      const chars = words.length >= 2 ? words[0][0] + words[1][0] : String(words[0] || "OS").slice(0, 2);
      return chars.toUpperCase();
    };

    const previewStyleSrc = /^https?:\/\//i.test(cssHref) ? cssHref : "'self'";
    const previewCsp = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${escH(previewStyleSrc)}; img-src https: data: blob:;">`;

    if (pg.mode === "code") {
      const title = pg.seoTitle || pg.title;
      if (forExport) {
        const safeCss = String(pg.customCss || "").replace(/<\/style/gi, "<\\/style");
        return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escH(title)}</title><meta name="description" content="${escH(pg.seoDesc || "")}"><style>${safeCss}</style></head><body>${pg.customHtml || "<p>Add HTML in the editor to see your page here.</p>"}${pg.customJs ? `<script>${String(pg.customJs).replace(/<\/script/gi, "<\\/script")}<\/script>` : ""}</body></html>`;
      }
      const safeCustomHtml = String(pg.customHtml || "")
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
        .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
        .replace(/\s+style\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
        .trim();
      return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">${previewCsp}<meta name="viewport" content="width=device-width,initial-scale=1"><title>${escH(title)}</title><link rel="stylesheet" href="${escH(cssHref)}"></head><body>${safeCustomHtml || '<div class="s-empty-preview">Paste or write HTML in the editor to preview it here.</div>'}</body></html>`;
    }

    const look = proj.look || {}, pages = proj.pages || [];
    const isBio = proj.kind === "bio", isFunnel = proj.kind === "funnel";
    const hasVariantB = isFunnel && pg.ab && Array.isArray(pg.ab.variantB);
    const activeVariant = hasVariantB && pg.ab.active === "B" ? "B" : "A";
    const blocks = shownBlocks(proj, pg);
    const next = nextStep(proj, pg);
    const nextHref = next?.page ? (exportPaths ? exportPaths.get(next.page.id) : "") : safeHref(next?.url);
    const canUseForm = b => b.type === "form" && formTarget(b.formAction).kind !== "disabled";
    const formAt = forExport ? blocks.findIndex(canUseForm) : blocks.findIndex(b => b.type === "form");

    const tick = '<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 8.5 3.2 3.2L13 4.8"/></svg>';
    const chat = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7.9 20A9 9 0 1 0 4 16.100L2 22Z"/></svg>';
    const pic = (id, alt, cls = "", eager = false) => {
      const found = kit?.img?.(id);
      return !found ? "" : `<img${cls ? ` class="${cls}"` : ""} src="${escH(found.src)}" alt="${escH(alt || "")}"${found.w && found.h ? ` width="${found.w}" height="${found.h}"` : ""}${eager ? "" : ' loading="lazy"'} decoding="async">`;
    };
    // In the preview a block can be clicked to open it in the editor.
    const mark = b => forExport || !b.id ? "" : ` data-b="${escH(b.id)}"`;
    const tone = b => b.tone === "soft" ? " s-tone is-soft" : "";
    const title = (b, tag = "h2") => b.heading ? `<${tag}>${escH(b.heading)}</${tag}>` : "";
    const lead = b => b.intro ? `<p class="s-lead">${escH(b.intro)}</p>` : "";
    const missing = words => forExport ? "" : `<div class="s-missing">${escH(words)}</div>`;

    const button = (label, b, before = "") => {
      if (!label) return "";
      const to = buttonTarget(proj, pg, b);
      if (!forExport) return `<span class="s-btn" data-go="${escH(to.go || "")}" data-say="${escH(to.say)}"${to.broken && !to.waiting ? " data-fix" : ""}>${before}${escH(label)}</span>`;
      let href = to.href || "", extra = "";
      if (to.page) {
        const path = to.page === pg ? "" : exportPaths?.get(to.page.id);
        href = path === undefined ? "" : path + (to.form ? "#lead-form" : "");
        if (isFunnel && path) extra = " data-step";
      } else if (to.file) {
        const file = kit?.file?.(to.file);
        href = file?.src || "";
        extra = file ? ` download="${escH(file.name)}"` : "";
      }
      return href ? `<a class="s-btn" href="${escH(href)}"${extra}>${before}${escH(label)}</a>` : "";
    };

    const fieldHtml = (f, prefix, i, names) => {
      const id = `${prefix}-${i}`, star = f.required ? "" : " <i>(optional)</i>", need = f.required ? " required" : "";
      const label = String(f.label || "").trim() || FIELD_KINDS[f.type]?.label || "Question";
      // In the preview the fields can be seen but not filled in.
      const live = forExport ? need : ' readonly tabindex="-1"';
      if (f.type === "consent") {
        const url = safeHref(look.privacy);
        const more = url ? ` <a ${forExport ? `href="${escH(url)}" target="_blank" rel="noopener"` : ""}>Privacy policy</a>` : "";
        return `<label class="s-check" for="${id}"><input id="${id}" type="checkbox" name="consent" value="Yes"${forExport ? need : " disabled"}><span>${escH(label)}${more}</span></label>`;
      }
      const kind = FIELD_KINDS[f.type] || FIELD_KINDS.text;
      const name = kind.name || askName(label, names);
      const attrs = `id="${id}" name="${escH(name)}"${kind.name ? "" : " data-ask"} data-label="${escH(label)}" maxlength="${kind.long ? 2000 : 300}"${kind.hint ? ` placeholder="${kind.hint}"` : ""}${kind.fill ? ` autocomplete="${kind.fill}"` : ""}${live}`;
      return `<div class="s-field"><label class="s-field-lbl" for="${id}">${escH(label)}${star}</label>${kind.long ? `<textarea ${attrs} rows="4"></textarea>` : `<input ${attrs} type="${kind.type}"${kind.extra || ""}>`}</div>`;
    };

    const formHtml = (b, i) => {
      const to = formTarget(b.formAction), works = to.kind !== "disabled";
      const prefix = "lf-" + String(b.id || i).replace(/[^a-z0-9_-]/gi, "");
      const anchor = i === formAt ? ' id="lead-form"' : "", names = new Set();
      const fields = (b.fields || LEGACY_FIELDS).map((f, n) => fieldHtml(f, prefix, n, names)).join("");
      const head = `${title(b)}${b.body ? `<p>${escH(b.body)}</p>` : ""}`;
      const send = escH(b.cta || "Send");
      if (!forExport) {
        const go = next?.page ? "page:" + next.page.id : "";
        const say = !works ? "Set where this form sends entries first. Until then the button is off."
          : next?.page ? `In the downloaded page this sends the form, then opens ${next.page.title || "the next step"}.` : "In the downloaded page this sends the form.";
        return `<section class="s-sec${tone(b)}"${anchor}${mark(b)}><div class="s-form" role="region" aria-label="Lead form preview">${head}${fields}<button type="button" data-go="${escH(go)}" data-say="${escH(say)}">${send}</button>${works ? "" : "<small>This form is off until you choose where entries go.</small>"}</div></section>`;
      }
      if (!works) return `<section class="s-sec${tone(b)}"${anchor}><div class="s-form" role="region" aria-label="Form not available">${head}<small>This form is not accepting entries.</small></div></section>`;
      const way = to.kind === "web" ? to.service : to.kind;
      const pagePath = next?.page && nextHref ? "/" + nextHref : "/";
      const attrs = way === "whatsapp" ? ` action="${escH(to.url)}" method="GET" target="_blank"`
        : way === "email" ? ` action="${escH(to.url)}" method="POST" enctype="text/plain"`
        : way === "netlify" ? ` name="${escH(netlifyName(proj, pg, i))}" action="${escH(pagePath)}" method="POST" data-netlify="true" netlify-honeypot="_gotcha"`
        : ` action="${escH(to.url)}" method="POST"${way === "formsubmit" ? ` data-post="${escH(to.post)}"` : ""}`;
      const base = safeHref(proj.domain);
      const hidden = way === "whatsapp" || way === "email" ? "" : [
        way === "netlify" ? `<input type="hidden" name="form-name" value="${escH(netlifyName(proj, pg, i))}">` : "",
        way === "formsubmit" ? `<input type="hidden" name="_subject" value="${escH("New lead: " + (proj.name || "your page"))}"><input type="hidden" name="_template" value="table">` : "",
        way === "formsubmit" && next && nextHref && (!next.page || base) ? `<input type="hidden" name="_next" value="${escH(next.page ? new URL(nextHref, base.replace(/\/?$/, "/")).href : nextHref)}">` : "",
        `<input type="hidden" name="source_project" value="${escH(proj.name)}"><input type="hidden" name="source_page" value="${escH(pg.title)}">`,
        hasVariantB ? `<input type="hidden" name="variant" value="${escH(activeVariant)}">` : "",
        '<input type="hidden" name="utm_source" data-utm><input type="hidden" name="utm_campaign" data-utm>',
        (b.fields || []).some(f => f.type === "text") && !(b.fields || []).some(f => f.type === "message") ? '<input type="hidden" name="note">' : "",
        // A box people never see. Only robots fill it in.
        way === "other" ? "" : `<div class="s-hp" aria-hidden="true"><label>Leave this empty <input type="text" name="${way === "formsubmit" ? "_honey" : "_gotcha"}" tabindex="-1" autocomplete="off"></label></div>`
      ].join("");
      const after = way === "other" ? "" : ` data-way="${way}" data-title="${escH(b.heading || proj.name)}" data-done="${escH(b.done || DONE_TEXT)}"${nextHref ? ` data-next="${escH(nextHref)}"${next.page ? " data-next-step" : ""}` : ""}`;
      const more = (way === "whatsapp" || way === "email") && nextHref ? `<a class="s-next" href="${escH(nextHref)}"${next.page ? " data-step" : ""}>Sent it? Continue</a>` : "";
      const note = way === "whatsapp" ? "Opens WhatsApp with your answers. Press send there."
        : way === "email" ? "Opens your email app. Press send there." : "";
      return `<section class="s-sec${tone(b)}"${anchor}><form class="s-form"${attrs}${after}>${head}${hidden}${fields}<button type="submit">${send}</button>${way === "other" ? "" : '<p class="s-status" role="status"></p>'}${note ? `<small>${note}</small>` : ""}${more}</form></section>`;
    };

    const drawn = blocks.map((b, i) => {
      const at = mark(b), items = itemsOf(b);
      if (b.type === "bio-profile") {
        const displayName = String(b.heading || proj.name || "Your Studio").trim();
        const handle = String(b.handle || "").trim();
        const face = pic(b.image || look.logo, displayName, "s-bio-avatar", true);
        return `<header class="s-bio-profile"${at}>${face || `<div class="s-bio-avatar" aria-hidden="true">${escH(monogram(displayName))}</div>`}<h1>${escH(displayName)}</h1>${handle ? `<span class="s-bio-handle">${escH(handle)}</span>` : ""}${b.body ? `<p>${escH(b.body)}</p>` : ""}</header>`;
      }
      if (b.type === "bio-links") {
        const rows = String(b.body || "").split(/\r?\n/).map(line => {
          const trimmed = line.trim();
          if (!trimmed) return null;
          const idx = trimmed.indexOf("|");
          const label = idx >= 0 ? trimmed.slice(0, idx).trim() : trimmed;
          const url = idx >= 0 ? safeHref(trimmed.slice(idx + 1).trim()) : safeHref(trimmed);
          return label && url ? { label, url } : null;
        }).filter(Boolean);
        return `<section class="s-sec"${at}>${title(b)}${rows.length ? `<div class="s-bio-stack">${rows.map(r => {
          const isExternal = r.url.startsWith("http://") || r.url.startsWith("https://");
          const host = hostLabel(r.url);
          return `<a class="s-bio-link"${forExport ? ` href="${escH(r.url)}"${isExternal ? ' target="_blank" rel="noopener noreferrer"' : ""}` : ` data-go="" data-say="${escH("Opens " + (host || "this link") + " in the downloaded page.")}"`}><span class="s-bio-link-main"><span>${escH(r.label)}</span>${host ? `<span class="s-bio-link-host">${escH(host)}</span>` : ""}</span><span class="s-bio-arrow" aria-hidden="true">↗</span></a>`;
        }).join("")}</div>` : missing("Add links in the editor, one per line as Label | URL.")}</section>`;
      }
      if (b.type === "bio-posts") {
        const rows = String(b.body || "").split(/\r?\n/).map(line => {
          const parts = line.split("|").map(x => x.trim());
          if (!parts[0] && !parts[2]) return null;
          const platform = parts.length >= 2 ? parts[0] : "Update";
          const date = parts.length >= 3 ? parts[1] : "";
          const words = parts.length >= 3 ? parts[2] : (parts[1] || parts[0]);
          const img = parts.length >= 4 ? safeImg(parts[3]) : "";
          return words ? { platform, date, words, img } : null;
        }).filter(Boolean);
        return `<section class="s-sec"${at}>${title(b)}${rows.length ? `<div class="s-bio-posts">${rows.map(it => `<article class="s-bio-post-card">${it.img ? `<img class="s-bio-post-img" src="${escH(it.img)}" alt="" loading="lazy">` : ""}<div class="s-bio-post-meta"><span class="s-bio-post-plat">${escH(it.platform)}</span>${it.date ? `<span>${escH(it.date)}</span>` : ""}</div><p class="s-bio-post-text">${escH(it.words)}</p></article>`).join("")}</div>` : missing("No recent posts added yet.")}</section>`;
      }
      if (b.type === "hero") {
        const art = b.image ? pic(b.image, b.alt, "", true) || missing("This picture is no longer in this browser.") : "";
        const words = `<div><h1>${escH(b.heading)}</h1>${b.body ? `<p>${escH(b.body)}</p>` : ""}${button(b.cta, b)}</div>`;
        return `<section class="s-hero${art ? " has-pic" + (b.side ? " pic-" + b.side : "") : ""}"${at}>${words}${art ? `<div class="s-hero-pic">${art}</div>` : ""}</section>`;
      }
      if (b.type === "text") return `<section class="s-sec s-text${tone(b)}"${at}>${title(b)}${String(b.body || "").split(/\n{2,}/).filter(x => x.trim()).map(x => `<p>${escH(x.trim())}</p>`).join("")}</section>`;
      if (b.type === "image") {
        const art = pic(b.image, b.alt);
        if (!art && forExport) return "";
        return `<section class="s-sec is-wide${tone(b)}"${at}>${title(b)}<figure class="s-pic is-${b.size || "large"}">${art || missing(b.image ? "This picture is no longer in this browser. Add it again." : "Your picture shows here.")}${b.body ? `<figcaption>${escH(b.body)}</figcaption>` : ""}</figure></section>`;
      }
      if (b.type === "gallery") {
        const shots = items.map(x => pic(x.image, x.alt)).filter(Boolean);
        if (!shots.length && forExport) return "";
        return `<section class="s-sec is-wide${tone(b)}"${at}>${title(b)}${lead(b)}${shots.length ? `<div class="s-gallery">${shots.join("")}</div>` : missing("Your pictures show here.")}</section>`;
      }
      if (b.type === "video") {
        const clip = videoOf(b.url), cover = pic(b.image, "");
        if (!clip && forExport) return "";
        const play = `<span class="s-play"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6c0 .8.9 1.3 1.6.8l10-6.8a1 1 0 0 0 0-1.6l-10-6.8C8.9 3.9 8 4.4 8 5.2Z"/></svg>Watch${clip ? ` on ${clip.site}` : ""}</span>`;
        const card = !clip ? `<div class="s-video is-empty">Paste a YouTube or Vimeo link in the editor.</div>`
          : forExport ? `<a class="s-video" href="${escH(clip.page)}" data-embed="${escH(clip.embed)}" data-title="${escH(b.heading || "Video")}" target="_blank" rel="noopener">${cover}${play}</a>`
          : `<div class="s-video" data-go="" data-say="${escH(`Plays from ${clip.site} in the downloaded page.`)}">${cover}${play}</div>`;
        return `<section class="s-sec${tone(b)}"${at}>${title(b)}${lead(b)}${card}</section>`;
      }
      if (b.type === "features") {
        const row = x => `${b.layout === "list" ? "<li>" : '<div class="s-card">'}<span class="s-tick">${tick}</span><b>${escH(x.title)}</b>${x.text ? `<p>${escH(x.text)}</p>` : ""}${b.layout === "list" ? "</li>" : "</div>"}`;
        const wrap = b.layout === "list" ? ["<ul class=\"s-list\">", "</ul>"] : ['<div class="s-grid">', "</div>"];
        return `<section class="s-sec${b.layout === "list" ? "" : " is-wide"}${tone(b)}"${at}>${title(b)}${lead(b)}${wrap[0]}${items.filter(x => x.title || x.text).map(row).join("")}${wrap[1]}</section>`;
      }
      if (b.type === "faq") {
        const rows = items.filter(x => x.title || x.text);
        return `<section class="s-sec${tone(b)}"${at}>${title(b)}${lead(b)}<div>${rows.map(x => x.text ? `<details class="s-faq"><summary>${escH(x.title)}</summary><p>${escH(x.text)}</p></details>` : `<div class="s-card"><span class="s-tick">${tick}</span><b>${escH(x.title)}</b></div>`).join("")}</div></section>`;
      }
      if (b.type === "proof") {
        return `<section class="s-sec is-wide${tone(b)}"${at}>${title(b)}${lead(b)}<div class="s-quotes">${items.filter(x => x.text).map(x => {
          const face = pic(x.image, "", "s-face");
          return `<figure class="s-quote-card"><blockquote>${escH(x.text)}</blockquote>${x.name || x.role || face ? `<figcaption>${face}<div>${x.name ? `<b>${escH(x.name)}</b>` : ""}${x.role ? `<span>${escH(x.role)}</span>` : ""}</div></figcaption>` : ""}</figure>`;
        }).join("")}</div></section>`;
      }
      if (b.type === "pricing") {
        const one = items.length === 1 && !items[0].title;
        const plans = items.map(x => {
          const perks = String(x.text || "").split("\n").map(p => p.trim()).filter(Boolean);
          const name = one ? title(b) : x.title ? `<h3>${escH(x.title)}</h3>` : "";
          return `<div class="s-price${x.best && items.length > 1 ? " is-best" : ""}">${x.best && items.length > 1 ? '<span class="s-tag">Most chosen</span>' : ""}${name}${x.price ? `<p class="s-amount">${escH(x.price)}${x.note ? `<small>${escH(x.note)}</small>` : ""}</p>` : ""}${perks.length ? `<ul>${perks.map(p => `<li>${tick}<span>${escH(p)}</span></li>`).join("")}</ul>` : ""}${button(x.cta || b.cta, x.url ? { ...b, to: "url:" + x.url } : b)}</div>`;
        }).join("");
        return `<section class="s-sec${items.length > 1 ? " is-wide" : ""}${tone(b)}"${at}>${one ? "" : title(b)}${lead(b)}<div class="s-plans">${plans}</div></section>`;
      }
      if (b.type === "form") return formHtml(b, i);
      if (b.type === "button") {
        const link = button(b.cta, b);
        return !link && forExport ? "" : `<section class="s-sec s-btn-row${tone(b)}"${at}>${title(b)}${link || missing("Add the words on this button.")}${b.body ? `<small>${escH(b.body)}</small>` : ""}</section>`;
      }
      if (b.type === "whatsapp") {
        const href = chatLink(b.phone, b.message);
        const link = forExport ? href && `<a class="s-btn" href="${escH(href)}" target="_blank" rel="noopener">${chat}${escH(b.cta || "Chat on WhatsApp")}</a>`
          : `<span class="s-btn" data-go="" data-say="${escH(href ? `Opens a WhatsApp chat with ${b.phone}.` : "Add your WhatsApp number to turn this button on.")}">${chat}${escH(b.cta || "Chat on WhatsApp")}</span>`;
        return !link ? "" : `<section class="s-sec s-btn-row s-wa${tone(b)}"${at}>${title(b)}${link}${b.body ? `<small>${escH(b.body)}</small>` : ""}</section>`;
      }
      if (b.type === "countdown") {
        const end = new Date(b.until), left = Math.max(0, Math.floor((end - Date.now()) / 1000));
        const parts = [["Days", Math.floor(left / 86400)], ["Hours", Math.floor(left / 3600) % 24], ["Minutes", Math.floor(left / 60) % 60], ["Seconds", left % 60]];
        const over = !left && !forExport;
        return `<section class="s-sec s-mid${tone(b)}"${at}>${title(b)}${b.body ? `<p class="s-lead">${escH(b.body)}</p>` : ""}${over ? `<p><b>${escH(b.done || "This offer has ended.")}</b></p>` : `<div class="s-count" role="timer"${forExport ? ` data-until="${escH(b.until)}" data-done="${escH(b.done || "This offer has ended.")}"` : ""}>${parts.map(([name, n]) => `<div><b>${n}</b><span>${name}</span></div>`).join("")}</div><p class="s-when">Ends <time datetime="${escH(b.until)}">${escH(isNaN(end) ? "" : end.toLocaleString("en-GB", { dateStyle: "long", timeStyle: "short" }))}</time></p>${button(b.cta, b)}`}</section>`;
      }
      if (b.type === "divider") return `<div class="s-gap is-${b.size || "medium"}${b.line ? " has-line" : ""}"${at}>${b.line ? "<hr>" : ""}</div>`;
      return `<section class="s-cta"${at}><h2>${escH(b.heading)}</h2>${b.body ? `<p>${escH(b.body)}</p>` : ""}${button(b.cta, b)}</section>`;
    }).filter(Boolean);

    // A funnel has no page menu: a visitor could skip the form and open the last step.
    const showNavigation = proj.kind === "website" && pages.length > 1 && (exportPaths || !forExport);
    const brand = pic(look.logo, proj.name, "s-logo", true) || `<strong>${escH(proj.name)}</strong>`;
    const stepWord = isFunnel && pages.length > 1 && look.steps !== false ? `<span class="s-step">Step ${pages.indexOf(pg) + 1} of ${pages.length}</span>` : "";
    const navHtml = isBio ? ""
      : showNavigation ? `<nav class="s-nav" aria-label="Pages">${brand}<div>${pages.map(x => {
        const on = x.id === pg.id ? ' class="on" aria-current="page"' : "";
        return forExport ? `<a href="${escH(exportPaths.get(x.id))}"${on}>${escH(x.title)}</a>` : `<span${on} data-go="page:${escH(x.id)}">${escH(x.title)}</span>`;
      }).join("")}</div></nav>`
      : `<header class="s-nav">${brand}${stepWord}</header>`;

    const privacy = safeHref(look.privacy);
    const footHtml = look.footer || privacy ? `<footer class="s-foot">${escH(look.footer || "")}${look.footer && privacy ? " · " : ""}${privacy ? `<a ${forExport ? `href="${escH(privacy)}"` : ""}>Privacy policy</a>` : ""}</footer>` : "";
    const spoken = blocks.some(b => b.type === "hero" || b.type === "bio-profile") ? "" : `<h1 class="s-hp">${escH(pg.title || proj.name)}</h1>`;
    const empty = drawn.length || forExport ? "" : '<div class="s-empty-preview">This page is empty. Add a block to start.</div>';
    const bodyHtml = `${navHtml}<main>${spoken}${drawn.join("")}${empty}</main>${footHtml}`;
    const bodyClass = [isBio ? "s-page-bio" : "", look.theme === "dark" ? "s-dark" : ""].filter(Boolean).join(" ");
    const words = blocks.map(b => b.heading + " " + b.body).join(" ");
    const rtl = (words.match(/[\u0600-\u06ff]/g) || []).length > (words.match(/[a-z]/gi) || []).length;
    const root = `<html lang="${!rtl ? "en" : /[ٹڈڑںےگچپ]/.test(words) ? "ur" : "ar"}"${rtl ? ' dir="rtl"' : ""}>`;
    const pageTitle = pg.seoTitle || [pg.title, proj.name].filter(Boolean).join(" | ");
    const bodyTag = bodyClass ? `<body class="${bodyClass}">` : "<body>";

    if (forExport) {
      const icon = kit?.img?.(look.icon), share = safeHref(proj.domain) && !kit?.single ? kit?.img?.(look.share) : null;
      const shareUrl = share ? new URL(share.src, safeHref(proj.domain).replace(/\/?$/, "/")).href : "";
      const meta = [
        `<meta name="description" content="${escH(pg.seoDesc || "")}">`,
        `<meta property="og:type" content="website"><meta property="og:title" content="${escH(pageTitle)}"><meta property="og:description" content="${escH(pg.seoDesc || "")}">`,
        shareUrl ? `<meta property="og:image" content="${escH(shareUrl)}"><meta name="twitter:card" content="summary_large_image">` : "",
        // Search engines should send people to the first step, not to the thank-you page.
        isFunnel && pages.indexOf(pg) > 0 ? '<meta name="robots" content="noindex">' : "",
        icon ? `<link rel="icon" type="image/png" href="${escH(icon.src)}"><link rel="apple-touch-icon" href="${escH(icon.src)}">` : ""
      ].join("");
      const look1 = pageLook(proj);
      const css = (kit?.css || "") + `:root{${Object.entries(look1).map(([key, value]) => `${key}:${value}`).join(";")}}`;
      const script = / data-(?:utm|step|way|until|embed)\b/.test(bodyHtml) ? `<script>(${pageScript.toString().replace(/^\s+/gm, "").replace(/^\/\/.*\n/gm, "")})();<\/script>` : "";
      return `<!DOCTYPE html>${root}<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escH(pageTitle)}</title>${meta}<style>${css}</style></head>${bodyTag}${bodyHtml}${script}</body></html>`;
    }
    return `<!DOCTYPE html>${root}<head><meta charset="UTF-8">${previewCsp}<meta name="viewport" content="width=device-width,initial-scale=1"><title>${escH(pageTitle)}</title><link rel="stylesheet" href="${escH(cssHref)}"></head>${bodyTag}${bodyHtml}</body></html>`;
  }

  const FONTS = {
    clean: ["Clean", 'system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif'],
    modern: ["Modern", '"Avenir Next",Avenir,"Century Gothic","Segoe UI",sans-serif'],
    friendly: ["Friendly", '"Trebuchet MS","Segoe UI",Candara,Verdana,sans-serif'],
    classic: ["Classic", 'Georgia,"Times New Roman",serif'],
    bookish: ["Bookish", '"Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif'],
    technical: ["Technical", 'ui-monospace,"Cascadia Mono",Consolas,Menlo,monospace']
  };
  const DONE_TEXT = "Thanks. We have your details and will reply soon.";
  const FIELD_KINDS = {
    name: { label: "Name", name: "name", type: "text", fill: "name" },
    email: { label: "Email", name: "email", type: "email", fill: "email", hint: "name@example.com" },
    phone: { label: "Phone or WhatsApp", name: "phone", type: "tel", fill: "tel", hint: "+92 300 1234567", extra: ' pattern="[0-9 +\\(\\)\\.\\-]{7,24}" title="A phone number, such as +92 300 1234567"' },
    contact: { label: "Email or WhatsApp", name: "contact", type: "text", fill: "email" },
    message: { label: "Message", name: "note", long: true },
    text: { label: "Your question", type: "text" },
    consent: { label: "I agree to be contacted about my request." }
  };
  const LEGACY_FIELDS = [{ type: "name", label: "Name", required: true }, { type: "contact", label: "Email or WhatsApp", required: true }];

  // A readable column name for a question of your own.
  function askName(label, used) {
    const base = String(label).toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);
    const taken = ["name", "email", "phone", "contact", "note", "consent", "variant"];
    let name = base && !taken.includes(base) ? base : "question";
    for (let n = 2; used.has(name); n++) name = (base || "question") + "_" + n;
    used.add(name);
    return name;
  }

  function netlifyName(proj, pg, i) {
    const slug = v => String(v || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    return [slug(proj.name) || "page", slug(pg.slug || pg.title), i ? i + 1 : ""].filter(Boolean).join("-").slice(0, 80);
  }

  function hostLabel(href) {
    if (href.startsWith("mailto:")) return href.slice(7);
    if (href.startsWith("tel:")) return href.slice(4);
    try { return new URL(href).hostname.replace(/^www\./, ""); } catch { return ""; }
  }

  function chatLink(phone, message) {
    const digits = String(phone || "").replace(/\D/g, "").replace(/^00/, "");
    if (digits.length < 8 || digits.length > 15 || digits.startsWith("0")) return "";
    return "https://wa.me/" + digits + (message ? "?text=" + encodeURIComponent(message) : "");
  }

  function videoOf(raw) {
    const url = safeExternalUrl(raw);
    if (!/^https?:/.test(url)) return null;
    const u = new URL(url), host = u.hostname.replace(/^(www|m|music)\./, "");
    let id = "";
    if (host === "youtu.be") id = u.pathname.slice(1);
    else if (/^youtube(-nocookie)?\.com$/.test(host)) id = u.searchParams.get("v") || (/^\/(?:shorts|embed|live)\/([^/?]+)/.exec(u.pathname) || [])[1] || "";
    if (/^[\w-]{11}$/.test(id)) return { site: "YouTube", page: "https://www.youtube.com/watch?v=" + id, embed: "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0" };
    const vimeo = /^\/(?:video\/)?(\d{6,12})/.exec(u.pathname);
    if (/(^|\.)vimeo\.com$/.test(host) && vimeo) return { site: "Vimeo", page: "https://vimeo.com/" + vimeo[1], embed: "https://player.vimeo.com/video/" + vimeo[1] + "?autoplay=1" };
    return null;
  }

  // Lists are kept as items. Older projects hold one line of text with | between the parts.
  function itemsOf(b) {
    if (Array.isArray(b.items)) return b.items;
    const parts = String(b.body || "").split("|").map(x => x.trim()).filter(Boolean);
    if (b.type === "features") return parts.map(part => ({ title: part }));
    if (b.type === "faq") return parts.map(part => {
      const cut = part.search(/[?؟]/);
      return cut < 0 ? { title: part } : { title: part.slice(0, cut + 1), text: part.slice(cut + 1).trim() };
    });
    if (b.type === "pricing") return [{ text: parts.join("\n") }];
    if (b.type === "proof" && String(b.body || "").trim()) {
      const signed = /^(["“][\s\S]*["”])\s*[—–-]\s*(.{2,80})$/.exec(b.body.trim());
      return [signed ? { text: signed[1], name: signed[2] } : { text: b.body.trim() }];
    }
    return [];
  }

  function itemsText(type, items) {
    const one = x => type === "faq" ? [x.title, x.text].filter(Boolean).join(" ")
      : type === "proof" ? [x.text, x.name].filter(Boolean).join(" — ")
      : type === "pricing" ? [x.title, x.price, ...String(x.text || "").split("\n")].filter(Boolean).join(" | ")
      : [x.title, x.text].filter(Boolean).join(": ");
    return (items || []).map(one).filter(Boolean).join(" | ").slice(0, 8000);
  }

  function shownBlocks(proj, pg) {
    if (!pg || pg.mode === "code") return [];
    const useB = proj.kind === "funnel" && pg.ab?.active === "B" && Array.isArray(pg.ab.variantB);
    return (useB ? pg.ab.variantB : pg.blocks || []).filter(b => !b.hidden);
  }

  // Where a button leads. `say` explains it in plain words, `go` is what the preview does.
  function buttonTarget(proj, pg, b) {
    const to = String(b.to || ""), pages = proj.pages || [], usable = page => shownBlocks(proj, page).some(x => x.type === "form" && formTarget(x.formAction).kind !== "disabled");
    const pageLink = (page, form) => ({ page, form, go: page === pg ? "form" : "page:" + page.id, say: page === pg ? "Goes to the form on this page." : `Opens ${page.title || "Untitled"}.` });
    const web = raw => {
      const href = safeExternalUrl(raw);
      return href ? { href, go: "", say: `Opens ${hostLabel(href)}.` } : { broken: true, say: "This button needs a working web address." };
    };
    if (to.startsWith("url:")) return web(to.slice(4));
    if (to.startsWith("file:")) return { file: to.slice(5), go: "", say: `Downloads ${b.toName || "your file"}.` };
    if (to.startsWith("page:")) {
      const page = pages.find(x => x.id === to.slice(5));
      return page && page !== pg ? pageLink(page, false) : { broken: true, say: "The page this button led to was removed." };
    }
    const hasForm = shownBlocks(proj, pg).some(x => x.type === "form");
    if (usable(pg)) return pageLink(pg, true);
    if (hasForm) return { broken: true, waiting: true, go: "form", say: "Goes to the form on this page once the form is connected." };
    if (to !== "form" && proj.kind === "funnel") {
      const next = nextStep(proj, pg);
      if (next?.page) return pageLink(next.page, false);
      if (next?.url) return web(next.url);
      return { broken: true, say: next?.missing ? "The next step was removed. Choose where this button goes." : "This button does not go anywhere yet." };
    }
    const other = pages.find(page => page !== pg && usable(page));
    return other ? pageLink(other, true) : { broken: true, waiting: pages.some(page => shownBlocks(proj, page).some(x => x.type === "form")), say: "This button needs a connected form, or a place of its own to go." };
  }

  // Where a funnel step leads. Null means the journey ends here.
  function nextStep(proj, pg) {
    if (proj.kind !== "funnel") return null;
    const pages = proj.pages || [], raw = String(pg.next || "");
    if (raw === "none") return null;
    if (raw.startsWith("url:")) return { url: raw.slice(4).trim() };
    if (raw.startsWith("step:")) {
      const page = pages.find(x => x.id === raw.slice(5));
      return page && page !== pg ? { page } : { missing: true };
    }
    const page = pages[pages.indexOf(pg) + 1];
    return page ? { page } : null;
  }

  // Colours that stay readable whatever colour the user picks.
  function rgbOf(hex) { return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); }
  function mixHex(a, b, part) {
    const from = rgbOf(a), to = rgbOf(b);
    return "#" + from.map((v, i) => Math.round(v + (to[i] - v) * part).toString(16).padStart(2, "0")).join("");
  }
  function contrast(a, b) {
    const light = hex => {
      const [r, g, bl] = rgbOf(hex).map(v => { const c = v / 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
      return .2126 * r + .7152 * g + .0722 * bl;
    };
    const x = light(a), y = light(b);
    return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
  }
  function pageLook(proj) {
    const look = proj.look || {}, dark = look.theme === "dark";
    const accent = /^#[0-9a-f]{6}$/i.test(proj.accent || "") ? proj.accent.toLowerCase() : "#6d28d9";
    const white = contrast(accent, "#ffffff"), black = contrast(accent, "#111113");
    const tint = dark ? mixHex(accent, "#17171a", .84) : mixHex(accent, "#ffffff", .92);
    const behind = dark ? ["#111113", "#1b1b1e", tint] : ["#ffffff", "#fafafa", tint];
    let link = accent;
    for (let step = .1; step <= 1 && behind.some(bg => contrast(link, bg) < 4.5); step += .1) link = mixHex(accent, dark ? "#ffffff" : "#000000", step);
    return {
      "--ac": accent, "--on": white >= 4.5 || white >= black ? "#ffffff" : "#111113", "--link": link, "--tint": tint,
      "--font": (FONTS[look.font] || FONTS.clean)[1],
      "--r": { square: "3px", round: "22px" }[look.corners] || "14px",
      "--rb": { square: "3px", round: "24px" }[look.corners] || "10px"
    };
  }

  // Runs only in downloaded pages. It is written into them as text, so it can't use anything from the app.
  function pageScript() {
    const query = location.search, params = new URLSearchParams(query);
    document.querySelectorAll("input[data-utm]").forEach(input => { input.value = (params.get(input.name) || "").slice(0, 120); });
    const withTags = href => { const cut = href.indexOf("#"); return cut < 0 ? href + query : href.slice(0, cut) + query + href.slice(cut); };
    if (query) document.querySelectorAll("a[data-step]").forEach(a => a.setAttribute("href", withTags(a.getAttribute("href"))));

    document.querySelectorAll("form[data-way]").forEach(form => {
      const way = form.dataset.way, button = form.querySelector("button[type=submit]"), status = form.querySelector("[role=status]"), more = form.querySelector(".s-next");
      const say = (words, bad) => { status.textContent = words; status.classList.toggle("is-bad", Boolean(bad)); };
      const finish = () => {
        if (form.dataset.next) { location.href = "nextStep" in form.dataset ? withTags(form.dataset.next) : form.dataset.next; return; }
        const box = document.createElement("div"), words = document.createElement("b");
        box.className = "s-done"; box.tabIndex = -1; words.textContent = form.dataset.done;
        box.append(words); form.replaceChildren(box); box.focus();
      };
      if (more) more.hidden = true;
      window.addEventListener("pageshow", () => { button.disabled = false; if (status.isConnected) say(""); });
      form.addEventListener("submit", event => {
        event.preventDefault();
        if (button.disabled) return;
        const data = new FormData(form);
        const answers = [...form.querySelectorAll("[data-label]")].filter(f => f.value.trim()).map(f => ({ own: "ask" in f.dataset, line: f.dataset.label + ": " + f.value.trim() }));
        if (way === "whatsapp" || way === "email") {
          const text = answers.map(a => a.line).join("\n"), to = form.getAttribute("action");
          if (way === "email") location.href = to + "?subject=" + encodeURIComponent(form.dataset.title) + "&body=" + encodeURIComponent(text);
          else {
            const link = to + "?text=" + encodeURIComponent(form.dataset.title + "\n" + text), tab = window.open(link, "_blank");
            if (tab) tab.opener = null; else location.href = link;
          }
          say(way === "email" ? "Your email app has the message. Press send there to finish." : "WhatsApp has your message. Press send there to finish.");
          if (more) more.hidden = false;
          return;
        }
        // Your own questions also go into the note, so they are not lost when leads are imported.
        const own = answers.filter(a => a.own).map(a => a.line);
        if (own.length) data.set("note", [data.get("note"), ...own].filter(Boolean).join("\n"));
        const options = { method: "POST", headers: { Accept: "application/json" }, body: data };
        if (way === "netlify") { options.headers = { "Content-Type": "application/x-www-form-urlencoded" }; options.body = new URLSearchParams(data).toString(); }
        button.disabled = true;
        say("Sending…");
        fetch(way === "netlify" ? "/" : form.dataset.post || form.getAttribute("action"), options).then(async answer => {
          if (!answer.ok) throw new Error("refused");
          if (way === "netlify" && !answer.headers.get("x-nf-request-id") && !/netlify/i.test(answer.headers.get("server") || "")) throw new Error("not on Netlify");
          if (way === "formsubmit" && String((await answer.json()).success) === "false") throw new Error("refused");
          finish();
        }).catch(() => { button.disabled = false; say("That did not send. Check your details and connection, then try again.", true); });
      });
    });

    document.querySelectorAll("[data-until]").forEach(box => {
      const end = Date.parse(box.dataset.until), cells = box.querySelectorAll("b"), part = box.parentNode, time = part.querySelector("time");
      if (!end) return;
      if (time) time.textContent = new Date(end).toLocaleString(undefined, { dateStyle: "long", timeStyle: "short" });
      const timer = setInterval(tick, 1000);
      function tick() {
        const left = Math.floor((end - Date.now()) / 1000);
        if (left <= 0) {
          clearInterval(timer);
          const words = document.createElement("p"), strong = document.createElement("b");
          strong.textContent = box.dataset.done; words.append(strong);
          part.querySelectorAll(".s-when,.s-btn").forEach(x => x.remove());
          box.replaceWith(words);
          return;
        }
        [Math.floor(left / 86400), Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60].forEach((n, i) => { cells[i].textContent = n; });
      }
      tick();
    });

    // The video loads only after a click, so the page stays fast and private.
    document.querySelectorAll("a[data-embed]").forEach(a => a.addEventListener("click", event => {
      if (location.protocol === "file:" || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      const box = document.createElement("div"), frame = document.createElement("iframe");
      box.className = "s-video";
      frame.title = a.dataset.title;
      frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      frame.allowFullscreen = true;
      frame.referrerPolicy = "strict-origin-when-cross-origin";
      frame.src = a.dataset.embed;
      box.append(frame); a.replaceWith(box); frame.focus();
    }));
  }

  /* ---- Preview ---- */
  const VIEW_WIDTH = { desktop: 1200, tablet: 768, mobile: 390 };
  const drawnFrom = new WeakMap();
  let frameReady = null, stageWatch = null;
  const previewKit = {
    img: id => pics.get(id) || null,
    file: id => pics.get(id) || null
  };

  function paintPreview() {
    const frame = $("site-preview-frame");
    const proj = currentProject(), pg = currentPage();
    if (!frame || !proj || !pg) return;
    $("s-sites").querySelectorAll("[data-site-vp]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.siteVp === viewport)));
    const html = compilePageHtml(proj, pg, false, null, previewKit);
    const live = pg.mode !== "code";
    if (live && frameReady === frame && frame.dataset.live === "yes") {
      const doc = frame.contentDocument;
      if (doc?.body) {
        refillFrame(doc, html);
        dressFrame(doc, proj);
        if (frame.dataset.page !== proj.id + pg.id) doc.scrollingElement.scrollTop = 0;
        frame.dataset.page = proj.id + pg.id;
        return fitPreview();
      }
    }
    if (frame.srcdoc === html && !live) return fitPreview();
    // Navigating a mounted iframe adds entries to the workspace's Back/Forward
    // history. Set the document before mounting a copy of it.
    const preview = frame.cloneNode(false);
    preview.className = "site-preview-frame";
    preview.dataset.live = live ? "yes" : "no";
    preview.dataset.page = proj.id + pg.id;
    // Scripts never run in either case. Block pages are built from escaped text only, so the app may
    // reach into them to set colours and follow clicks. Your own HTML stays fully closed off.
    preview.setAttribute("sandbox", live ? "allow-same-origin" : "");
    preview.srcdoc = html;
    frameReady = null;
    preview.addEventListener("load", () => {
      if (!preview.isConnected) return;
      frameReady = preview;
      const doc = live && preview.contentDocument;
      if (!doc?.body) return;
      doc.addEventListener("click", previewClick);
      paintPreview();
    });
    frame.replaceWith(preview);
    fitPreview();
  }

  // Only the parts that changed are swapped, so the preview does not jump while you type.
  function refillFrame(doc, html) {
    const fresh = new DOMParser().parseFromString(html, "text/html");
    const swap = (box, from) => {
      const now = [...box.children], want = [...from.children];
      want.forEach((el, i) => {
        if (now[i]?.tagName === "MAIN" && el.tagName === "MAIN") return swap(now[i], el);
        const source = el.outerHTML;
        if (now[i] && drawnFrom.get(now[i]) === source) return;
        const copy = doc.importNode(el, true);
        drawnFrom.set(copy, source);
        if (now[i]) now[i].replaceWith(copy); else box.append(copy);
      });
      now.slice(want.length).forEach(x => x.remove());
    };
    doc.documentElement.dir = fresh.documentElement.dir;
    doc.documentElement.lang = fresh.documentElement.lang;
    doc.body.className = fresh.body.className;
    swap(doc.body, fresh.body);
  }

  function dressFrame(doc, proj) {
    Object.entries(pageLook(proj)).forEach(([key, value]) => doc.documentElement.style.setProperty(key, value));
    doc.querySelectorAll(".is-picked").forEach(x => x.classList.remove("is-picked"));
    const picked = openBlock && editTab === "blocks" && doc.querySelector(`[data-b="${CSS.escape(openBlock)}"]`);
    if (picked) picked.classList.add("is-picked");
  }

  function scrollPreviewTo(id) {
    const doc = frameReady?.dataset.live === "yes" && frameReady.contentDocument;
    const el = doc && doc.querySelector(id === "form" ? "#lead-form" : `[data-b="${CSS.escape(id)}"]`);
    if (!el) return;
    const box = el.getBoundingClientRect(), tall = frameReady.clientHeight;
    if (box.top < 0 || box.bottom > tall) doc.scrollingElement.scrollTop += box.top - Math.max(16, (tall - box.height) / 2);
  }

  // Buttons lead to the next step, like in the real page. Anything else opens its block in the editor.
  function previewClick(event) {
    const go = event.target.closest?.("[data-go]"), summary = event.target.closest?.("summary");
    event.stopPropagation();
    if (summary) return;
    event.preventDefault();
    if (go) {
      const to = go.dataset.go;
      sayPreview(go.dataset.say || "");
      if ("fix" in go.dataset) {
        openInEditor(go.closest("[data-b]")?.dataset.b || "");
        return $("site-editor-pane").querySelector(".site-blk.is-open [data-blk-to]")?.focus();
      }
      if (to === "form") return scrollPreviewTo("form");
      if (to.startsWith("page:")) return choosePage(to.slice(5));
      return;
    }
    const block = event.target.closest?.("[data-b]");
    if (block) openInEditor(block.dataset.b);
  }

  function sayPreview(words) {
    previewNote = words;
    const note = $("site-preview-note");
    if (note) note.textContent = words || (currentPage()?.mode === "code" ? "Your own scripts do not run in this preview." : "Click a part of the page to edit it. Click a button to follow it.");
  }

  function fitPreview() {
    const frame = $("site-preview-frame"), stage = frame?.parentElement;
    if (!stage) return;
    const room = stage.clientWidth, width = VIEW_WIDTH[viewport] || VIEW_WIDTH.desktop;
    if (!room) return;
    const scale = Math.min(1, (room - (viewport === "desktop" ? 0 : 24)) / width);
    stage.style.setProperty("--pv-w", width + "px");
    stage.style.setProperty("--pv-s", scale.toFixed(4));
    stage.dataset.size = viewport;
    if (!stageWatch && typeof ResizeObserver === "function") {
      stageWatch = new ResizeObserver(() => fitPreview());
      stageWatch.observe(stage);
    }
  }

  function choosePage(id) {
    if (id === activePageId || !exactItem(currentProject()?.pages || [], id)) return;
    if ($("site-form-review").dataset.unsaved) return toast("Copy your unsaved changes before switching pages.");
    activePageId = id; abCompare = false; openBlock = "";
    rememberSelection(); render();
  }

  function updateAbSummaryInPlace(proj, pg) {
    if (!proj || !pg || proj.kind !== "funnel") return;
    const sumA = summarizeVariant(pg.blocks);
    const sumB = summarizeVariant(pg.ab?.variantB);
    const map = {
      "ab-sum-heading-A": sumA.heading,
      "ab-sum-cta-A": sumA.cta,
      "ab-sum-offer-A": sumA.offer,
      "ab-sum-heading-B": sumB.heading,
      "ab-sum-cta-B": sumB.cta,
      "ab-sum-offer-B": sumB.offer
    };
    Object.entries(map).forEach(([id, val]) => {
      const el = $(id);
      if (el) el.textContent = val;
    });
  }

  function hasProjectRoom() {
    if (projects.length < MAX_PROJECTS) return true;
    toast(`You can keep ${MAX_PROJECTS} projects in this browser. Download a copy before removing a project to make room.`);
    return false;
  }

  // Makes one change, saves it, and puts everything back if the browser could not save it.
  function change(edit, failed) {
    const before = JSON.stringify(projects), at = [activeProjId, activePageId];
    if (edit() === false) return false;
    if (save()) return true;
    projects = JSON.parse(before);
    [activeProjId, activePageId] = at;
    toast(siteSaveError(failed || "Not saved. Browser storage is unavailable or full."));
    return false;
  }

  // Undo works on the data as it is now, so a later edit elsewhere is not lost.
  function toastUndo(message, putBack) {
    toast(message, () => {
      load();
      if (change(putBack, "Could not undo this. Browser storage is unavailable or full.")) { rememberSelection(); render(); }
      else render();
    });
  }

  // Used by the starting templates. Returns the saved project, or null when it could not be saved.
  function addProject(raw, options = {}) {
    const keep = options.keep || (() => true); // "keep" leaves out the example funnel of an empty app
    if (projects.every(keep) && !hasProjectRoom()) return null;
    // A new project starts with the privacy link and bottom text from Settings, Sites & Funnels.
    if (options.fresh) raw = { ...raw, look: { privacy: appPrefs().sites?.privacy, footer: appPrefs().sites?.footer, ...raw.look } };
    const proj = sanitizeSiteProject({ ...raw, id: uid(raw?.kind === "funnel" ? "fun" : "site"), versions: raw?.versions || [] });
    if (!proj || !proj.pages.length) return null;
    if (!change(() => {
      projects = [proj, ...projects.filter(keep)];
      activeProjId = proj.id; activePageId = proj.pages[0].id;
    }, "Could not save the new project. Browser storage is unavailable or full.")) return null;
    abCompare = false; openBlock = ""; editTab = "blocks";
    if (VIEWS.includes(options.view)) view = options.view;
    if (options.message) toast(options.message);
    rememberSelection(); render();
    return exactItem(projects, proj.id);
  }

  function generateLinkInBio() {
    const existingBio = projects.find(p => p.id === BIO_PROJECT_ID || p.kind === "bio");
    if (!existingBio && !hasProjectRoom()) return;
    const savedLinks = readSavedBioLinks();
    const recentPosts = readRecentPosts();
    const firstHandle = recentPosts.map(p => p.account).find(isRealHandle) || "@yourstudio";
    const derivedName = firstHandle.startsWith("@")
      ? firstHandle.slice(1).replace(/[._-]+/g, " ").replace(/\b\w/g, c => c.toUpperCase())
      : firstHandle;

    const linksBody = savedLinks.length
      ? savedLinks.map(l => l.name + " | " + l.url).join("\n")
      : "Book a quick call | https://cal.example.com/intro\nPortfolio and recent work | https://portfolio.example.com\nEmail us | mailto:hello@studio.example";

    const postsBody = recentPosts
      .map(p => [p.platform, p.date || "Recent", p.text, p.media].filter((x, i) => i < 3 || Boolean(x)).join(" | "))
      .join("\n");

    const prevProjects = JSON.parse(JSON.stringify(projects));
    const prevProjId = activeProjId;
    const prevPageId = activePageId;
    const prevViewport = viewport;

    let bioProj = existingBio;
    if (bioProj) {
      const pg = bioProj.pages[0] || { id: uid("pg"), title: "Bio Page", slug: "bio", seoDesc: "Links, recent posts, and quick contact", mode: "visual", leads: 0, blocks: [], customHtml: "", customCss: "", customJs: "" };
      if (!bioProj.pages.length) bioProj.pages.push(pg);
      const existingProfile = (pg.blocks || []).find(b => b.type === "bio-profile");
      const existingForm = (pg.blocks || []).find(b => b.type === "form");
      const existingLinks = (pg.blocks || []).find(b => b.type === "bio-links");
      const preservedCustomBlocks = (pg.blocks || []).filter(b =>
        !["bio-profile", "bio-links", "bio-posts", "form"].includes(b.type)
      );

      const nextBlocks = [
        existingProfile || { id: uid("b"), type: "bio-profile", heading: derivedName || "Your Studio", handle: firstHandle, body: "Short-form video, social content, and quick booking links." },
        { id: existingLinks?.id || uid("b"), type: "bio-links", heading: existingLinks?.heading || "Links", body: savedLinks.length ? linksBody : (existingLinks?.body || linksBody) }
      ];
      if (postsBody) {
        nextBlocks.push({ id: uid("b"), type: "bio-posts", heading: "Recent posts", body: postsBody });
      }
      if (preservedCustomBlocks.length) {
        nextBlocks.push(...preservedCustomBlocks);
      }
      nextBlocks.push(existingForm || { id: uid("b"), type: "form", heading: "Stay in touch", body: "Drop your email or WhatsApp for collaborations or updates.", cta: "Send message", formAction: "" });
      if (nextBlocks.length > MAX_BLOCKS) return toast(`This bio page can hold ${MAX_BLOCKS} blocks. Remove a block before updating the page.`);

      pg.mode = "visual";
      pg.blocks = nextBlocks;
      activeProjId = bioProj.id;
      activePageId = pg.id;
    } else {
      const blocks = [
        { id: uid("b"), type: "bio-profile", heading: derivedName || "Your Studio", handle: firstHandle, body: "Short-form video, social content, and quick booking links." },
        { id: uid("b"), type: "bio-links", heading: "Links", body: linksBody }
      ];
      if (postsBody) {
        blocks.push({ id: uid("b"), type: "bio-posts", heading: "Recent posts", body: postsBody });
      }
      blocks.push({ id: uid("b"), type: "form", heading: "Stay in touch", body: "Drop your email or WhatsApp for collaborations or updates.", cta: "Send message", formAction: "" });

      bioProj = {
        id: BIO_PROJECT_ID,
        name: "Link in Bio",
        kind: "bio",
        domain: "",
        accent: "#6d28d9",
        versions: [],
        pages: [
          {
            id: "pg-bio-main",
            title: "Bio Page",
            slug: "bio",
            seoDesc: "Links, recent posts, and quick contact",
            mode: "visual",
            leads: 0,
            blocks,
            customHtml: "",
            customCss: "",
            customJs: ""
          }
        ]
      };
      projects.unshift(bioProj);
      activeProjId = bioProj.id;
      activePageId = bioProj.pages[0].id;
    }

    viewport = "mobile";
    if (!save()) {
      projects = prevProjects;
      activeProjId = prevProjId;
      activePageId = prevPageId;
      viewport = prevViewport;
      return toast(siteSaveError("Link in Bio was not saved. Browser storage is unavailable or full."));
    }
    rememberSelection();
    render();
    if (typeof toast === "function") {
      if (savedLinks.length) {
        toast("Updated Link in Bio with " + savedLinks.length + " link" + (savedLinks.length === 1 ? "" : "s") + (recentPosts.length ? " and " + recentPosts.length + " recent post" + (recentPosts.length === 1 ? "" : "s") : ""));
      } else {
        toast("Created a starter Link in Bio page. Add your own links in Library anytime.");
      }
    }
    return bioProj;
  }

  function formDestination(raw) {
    const to = formTarget(raw), typed = String(raw || "").trim();
    if (to.kind === "disabled") return typed
      ? { kind: "disabled", label: "Invalid address", hint: "This address does not look right, so the form stays off." }
      : { kind: "disabled", label: "No destination", hint: "The form stays off until you choose where entries go." };
    if (to.kind === "email") return { kind: "email", label: "Email draft", hint: "Opens the visitor’s email app with their answers. They still have to press send." };
    if (to.kind === "whatsapp") return { kind: "whatsapp", label: "Your WhatsApp", hint: "Opens WhatsApp with the answers written out. The visitor still has to press send." };
    if (to.kind === "netlify") return { kind: "netlify", label: "Netlify Forms", hint: "Works only on Netlify, with form detection turned on there." };
    if (to.service === "formspree") return { kind: "web", label: "Formspree", hint: "Entries arrive in your Formspree account and by email." };
    if (to.service === "formsubmit") return { kind: "web", label: "FormSubmit", hint: "Entries arrive in your email. The first one asks you to confirm the address." };
    const secure = to.url.startsWith("https:");
    return { kind: "web", label: secure ? "Your form service" : "HTTP form · not encrypted",
      hint: secure ? "The form is sent to this address. After sending, visitors see the page that service shows." : "HTTP sends contact details without encryption. Use an https:// address before sharing." };
  }
  const testable = b => { const to = formTarget(b.formAction); return to.kind === "web" ? to : null; };
  const wasTested = b => Boolean(b.tested && b.tested.to === String(b.formAction || "").trim());

  function reviewSiteForms(proj) {
    const counts = { disabled: 0, email: 0, web: 0, custom: 0, whatsapp: 0, netlify: 0 };
    const rows = [];
    proj.pages.forEach((page, pageIndex) => {
      const title = (proj.kind === "funnel" ? "Step " : "Page ") + (pageIndex + 1) + ": " + (page.title || "Untitled");
      if (page.mode === "code") {
        counts.custom++;
        rows.push(`<li>${escH(title)} · Your own code, not checked</li>`);
        return;
      }
      const variant = getActiveVariant(proj, page);
      const version = proj.kind === "funnel" && Array.isArray(page.ab?.variantB) ? " · Version " + variant : "";
      const blocks = variant === "B" ? page.ab.variantB : page.blocks;
      let formNumber = 0;
      if (!Array.isArray(blocks)) return;
      blocks.forEach((block, index) => {
        if (block.type !== "form" || block.hidden) return;
        const { kind, label } = formDestination(block.formAction);
        counts[kind]++;
        const name = escH(title + version + " · Form " + (++formNumber));
        rows.push(`<li><div class="row">
          <span>${name} · ${label}</span>
          <button type="button" class="ghost" data-form-page="${pageIndex}" data-form-block="${index}"
            aria-label="Change where ${name} sends entries">Change</button>
        </div></li>`);
      });
    });
    const review = $("site-form-review");
    review.hidden = !rows.length;
    const summary = [
      counts.disabled && counts.disabled + " off",
      counts.web && counts.web + " to a form service",
      counts.netlify && counts.netlify + " to Netlify",
      counts.whatsapp && counts.whatsapp + " to WhatsApp",
      counts.email && counts.email + " email draft" + word(counts.email),
      counts.custom && counts.custom + " page" + word(counts.custom) + " with your own code"
    ].filter(Boolean).join(" · ");
    review.querySelector("summary").textContent = "All forms: " + summary;
    review.querySelector("ul").innerHTML = rows.join("");
  }

  // What still stands between this draft and a page that can collect leads.
  function projectChecks(proj) {
    const funnel = proj.kind === "funnel";
    const forms = [], links = [], sample = [], seo = [], photos = [], trials = [];
    let formCount = 0, codePages = 0, trialCount = 0;
    proj.pages.forEach(page => {
      const name = page.title || "Untitled";
      const at = (text, focus, fix, block) => ({ text, fix, page: page.id, focus, block: block?.id });
      if (!String(page.seoDesc || "").trim()) seo.push(at(`${name} has no search description`, "#se-seo-desc", "Add description"));
      if (page.mode === "code") { codePages++; return; }
      const blocks = getEditableBlocks(proj, page), shown = blocks.filter(b => !b.hidden);
      const hasForm = shown.some(b => b.type === "form");
      const hasButton = shown.some(b => String(b.cta || "").trim() && !["form", "whatsapp"].includes(b.type) || itemsOf(b).some(x => x.cta));
      let plainAlt = 0, altAt = null;
      blocks.forEach((b, i) => {
        if (b.hidden) return;
        const label = BLOCK_LABELS[b.type], field = key => `[data-blk-idx="${i}"][data-blk-field="${key}"]`;
        const own = itemsOf(b);
        if (b.type === "form") {
          formCount++;
          const to = formTarget(b.formAction);
          if (to.kind === "disabled") forms.push(at(`${name}: the form has nowhere to send leads`, `[data-dest="${i}"]`, "Set destination", b));
          else {
            if (!(b.fields || LEGACY_FIELDS).some(f => ["email", "phone", "contact"].includes(f.type))) forms.push(at(`${name}: the form does not ask for an email or phone number`, `[data-field-add="${i}"]`, "Add a field", b));
            if (testable(b)) { trialCount++; if (!wasTested(b)) trials.push(at(`${name}: no test entry sent yet`, `[data-form-test="${i}"]`, "Send a test", b)); }
          }
        }
        if (isSample(b)) sample.push(at(`${name}: ${label} still has sample text`, Array.isArray(b.items) || !b.type.startsWith("bio") ? `[data-item="${i}:0"]` : field("body"), "Edit text", b));
        if (b.type === "whatsapp" && !chatLink(b.phone, "")) links.push(at(`${name}: the WhatsApp button has no working number`, field("phone"), "Add number", b));
        if (b.type === "video" && !videoOf(b.url)) links.push(at(`${name}: the video needs a YouTube or Vimeo link`, field("url"), "Add link", b));
        if (b.type === "countdown" && Date.parse(b.until) < Date.now()) links.push(at(`${name}: the countdown date has passed`, field("until"), "Change date", b));
        if (!["form", "whatsapp", "bio-links", "bio-posts", "bio-profile"].includes(b.type) && (String(b.cta || "").trim() || own.some(x => x.cta && !x.url))) {
          const to = buttonTarget(proj, page, b);
          const gone = to.file && picsMissing.has(to.file);
          if ((to.broken && !to.waiting) || gone) links.push(at(`${name}: “${b.cta || own.find(x => x.cta)?.cta}” ${gone ? "has lost its file" : "does not lead anywhere yet"}`, `[data-blk-to="${i}"]`, "Choose where it goes", b));
        }
        const used = [b.type !== "divider" && b.image ? [b.image, b.type === "video" || b.type === "bio-profile" ? "-" : b.alt] : null, ...own.map(x => x.image ? [x.image, b.type === "proof" ? "-" : x.alt] : null)].filter(Boolean);
        if (used.some(([id]) => picsMissing.has(id))) photos.push(at(`${name}: a picture is no longer in this browser`, `[data-pic-focus="${i}"]`, "Add it again", b));
        else if (b.type === "image" && !b.image || b.type === "gallery" && !own.some(x => x.image)) photos.push(at(`${name}: ${label} has no picture yet`, `[data-pic-focus="${i}"]`, "Add picture", b));
        const plain = used.filter(([, alt]) => !String(alt || "").trim()).length;
        if (plain) { plainAlt += plain; altAt ||= at("", `[data-blk="${i}"] [data-alt]`, "Describe it", b); }
      });
      if (plainAlt) photos.push({ ...altAt, text: `${name}: ${plainAlt} picture${word(plainAlt)} without a description for people who can’t see ${plainAlt === 1 ? "it" : "them"}` });
      if (!funnel) return;
      const next = nextStep(proj, page);
      if (next?.missing) links.push(at(`${name} leads to a step that was removed`, "#se-next-type", "Choose next step"));
      else if (next && !next.page && !safeExternalUrl(next.url)) links.push(at(`${name} needs a working web address to lead to`, "#se-next-url", "Add address"));
      else if (next && !hasForm && !hasButton) links.push(at(`${name} has no form or button, so visitors stop there`, `[data-add-block="button"]`, "Add a button"));
    });
    const lost = ["logo", "icon", "share"].filter(key => picsMissing.has(proj.look?.[key]));
    if (lost.length) photos.push({ text: `The ${lost.join(" and ")} picture is no longer in this browser`, fix: "Add it again", page: proj.pages[0]?.id, focus: `[data-pic-focus="${lost[0]}"]` });
    // Bio pages lead to links, and some funnels end in a WhatsApp chat. Neither needs a form.
    const toChat = !formCount && proj.pages.some(p => {
      const shown = p.mode === "code" ? [] : getEditableBlocks(proj, p).filter(b => !b.hidden);
      return shown.some(b => b.type === "whatsapp") || /^url:https:\/\/(?:wa\.me|api\.whatsapp\.com)\//.test(p.next || "")
        || /^url:\s*$/.test(p.next || "") && /whatsapp/i.test([p.title, ...shown.map(b => b.cta)].join(" "));
    }), noForm = !formCount && (toChat || proj.kind === "bio");
    if (!formCount && !codePages && !noForm) forms.push({ text: "No lead form yet, so this project can’t collect leads", fix: "Add a form", page: proj.pages[0]?.id, focus: '[data-add-block="form"]' });
    const checks = [{ id: "forms", label: "Lead form", done: noForm && !codePages ? toChat ? "Not needed, people write to you in WhatsApp" : "Not needed on a bio page" : codePages && !formCount ? "Pages with your own code aren’t checked" : "Every form knows where to send leads", problems: forms }];
    if (trialCount) checks.push({ id: "trial", label: "Form tested", done: "The form service accepted a test entry", problems: trials });
    checks.push({ id: "links", label: funnel ? "Steps connect" : "Buttons and links", done: funnel ? "Every step leads somewhere" : "Every button leads somewhere", problems: links });
    checks.push({ id: "sample", label: "Your own words", done: "No sample prices, quotes or links left", problems: sample });
    checks.push({ id: "photos", label: "Pictures", done: "Pictures are in place and described", problems: photos });
    checks.push({ id: "seo", label: "Search description", done: "Every page has one", problems: seo });
    checks.push({ id: "domain", label: "Web address", done: proj.domain,
      problems: safeExternalUrl(proj.domain) ? [] : [{ text: proj.domain ? "This web address doesn’t look right" : "Add it after you upload, to get share links", fix: "Add address", view: "publish", focus: "#site-domain" }] });
    return checks;
  }

  function showView(next, focusTab) {
    if (VIEWS.includes(next)) view = next;
    try { sessionStorage.setItem(VIEW_KEY, view); } catch {}
    const ready = Boolean(currentProject() && currentPage());
    for (const id of VIEWS) {
      const tab = $("site-tab-" + id), on = id === view;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      tab.disabled = !ready;
      $("site-view-" + id).hidden = !on || (!ready && id !== "edit");
      if (on && focusTab) tab.focus();
    }
    // A missing step still needs the step picker, so the choice can be repaired.
    if (!ready) $("site-view-edit").hidden = false;
    if (view === "edit") fitPreview();
  }

  const EDIT_TABS = [["blocks", "Blocks"], ["look", "Look"], ["page", "Page"], ["advanced", "Advanced"]];
  function showEditTab(id, focusTab) {
    editTab = EDIT_TABS.some(t => t[0] === id) ? id : "blocks";
    for (const [key] of EDIT_TABS) {
      const tab = $("se-tab-" + key), panel = $("se-panel-" + key), on = key === editTab;
      if (!tab || !panel) continue;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
      panel.hidden = !on;
      if (on && focusTab) tab.focus();
    }
    const doc = frameReady?.dataset.live === "yes" && frameReady.contentDocument;
    if (doc?.body && currentProject()) dressFrame(doc, currentProject());
  }

  function showBlock(id, scroll = true) {
    openBlock = id || "";
    $("site-editor-pane").querySelectorAll(".site-blk").forEach(card => {
      const on = card.dataset.id === openBlock;
      card.classList.toggle("is-open", on);
      card.querySelector("[data-blk-open]").setAttribute("aria-expanded", String(on));
      card.querySelector(".site-blk-body").hidden = !on;
    });
    const doc = frameReady?.dataset.live === "yes" && frameReady.contentDocument;
    if (doc?.body && currentProject()) dressFrame(doc, currentProject());
    if (openBlock && scroll) scrollPreviewTo(openBlock);
  }

  function openInEditor(id) {
    if (view !== "edit") return;
    showEditTab("blocks");
    showBlock(id, false);
    const card = $("site-editor-pane").querySelector(`.site-blk[data-id="${CSS.escape(id)}"]`);
    if (!card) return;
    card.querySelector("[data-blk-open]").focus({ preventScroll: true });
    card.scrollIntoView({ block: card.offsetHeight > innerHeight * .8 ? "start" : "center" });
  }

  // Makes a field visible before it gets the focus: its tab, its block and any closed section around it.
  function reveal(field) {
    const panel = field.closest("[data-se-panel]");
    if (panel?.hidden) showEditTab(panel.dataset.sePanel);
    const card = field.closest(".site-blk");
    if (card && card.dataset.id !== openBlock) showBlock(card.dataset.id);
    for (let box = field.parentElement; box && box.id !== "s-sites"; box = box.parentElement) if (box.tagName === "DETAILS") box.open = true;
  }

  // Opens the exact field a check or a funnel card talks about.
  function goTo(next, pageId, focus) {
    if (pageId && pageId !== activePageId) {
      if ($("site-form-review").dataset.unsaved) return toast("Copy your unsaved changes before switching pages.");
      if (!exactItem(currentProject()?.pages || [], pageId)) return;
      activePageId = pageId; abCompare = false; openBlock = "";
      rememberSelection();
    }
    view = next;
    render();
    let field = $("site-tab-" + next);
    if (focus) {
      field = $("s-sites").querySelector(focus);
      if (field) reveal(field);
      if (field && !field.getClientRects().length) field = field.closest(".site-blk, .site-f, .mod-card")?.querySelector("select, input, button") || field;
    }
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: focus ? "center" : "nearest" });
  }

  function openProject(id, next = "flow") {
    if (typeof openSection === "function") openSection("sites");
    const proj = exactItem(projects, id);
    if (!proj) return false;
    if (proj.id !== activeProjId) {
      activeProjId = proj.id; activePageId = proj.pages[0]?.id || ""; abCompare = false; openBlock = "";
      rememberSelection();
    }
    goTo(next);
    return true;
  }

  function saveDomain(value) {
    const proj = currentProject();
    if (!proj) return false;
    const previous = proj.domain;
    proj.domain = String(value || "").trim().slice(0, 200);
    if (!save()) {
      proj.domain = previous;
      toast(siteSaveError("The web address was not saved. Browser storage is unavailable or full."));
      return false;
    }
    render();
    return true;
  }

  const flowApi = {
    checks: projectChecks, nextStep, goTo, saveDomain, formDestination, addProject,
    blocks: getEditableBlocks, safeUrl: safeExternalUrl, slug: exportBase,
    addStep: () => { $("site-add-page").click(); }
  };

  /* ---- Files that go online ---- */
  let pageCssText = "";
  async function pageCss() {
    if (pageCssText) return pageCssText;
    let css = "";
    try {
      const answer = await fetch("site-preview.css");
      if (answer.ok) css = await answer.text();
    } catch { /* Offline: the preview frame still has the rules. */ }
    if (!css) {
      const sheet = frameReady?.contentDocument?.styleSheets?.[0];
      try { css = [...(sheet?.cssRules || [])].map(rule => rule.cssText).join("\n"); } catch {}
    }
    css = css.split("/* preview only")[0].replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").replace(/ ?([{};,>]) ?/g, "$1").replace(/;}/g, "}").trim();
    if (!css.includes(".s-hero")) throw new Error("The page styles could not be read");
    return pageCssText = css;
  }

  // Everything a downloaded page needs beside its text. In a single file the pictures are built in.
  async function exportKit(proj, pages, single) {
    const ids = picIds([proj.look, pages.map(page => shownBlocks(proj, page))]);
    await loadPics(ids);
    const css = await pageCss(), paths = new Map(), files = [], used = new Set();
    for (const id of ids) {
      const p = pics.get(id);
      if (!p) continue;
      const isFile = p.kind === "file", base = exportBase(String(p.name || "").replace(/\.[a-z0-9]+$/i, ""), isFile ? "file" : "picture").slice(0, 48);
      let name = `${base}.${picExt(p)}`;
      for (let n = 2; used.has(name); n++) name = `${base}-${n}.${picExt(p)}`;
      used.add(name);
      const path = (isFile ? "files/" : "images/") + name;
      paths.set(id, { src: single ? await dataUrl(p.blob) : path, w: p.w, h: p.h, name });
      files.push({ path, blob: p.blob });
    }
    const find = id => paths.get(id) || null;
    return { css, single, img: find, file: find, files };
  }

  // A short mark of how the project looks now, to notice changes made after a download.
  function markOf(proj) {
    const data = JSON.stringify([proj.name, proj.domain, proj.accent, proj.look, proj.pages], (key, value) => ["tested", "leads", "notes"].includes(key) ? undefined : value);
    let mark = 2166136261;
    for (let i = 0; i < data.length; i++) mark = Math.imul(mark ^ data.charCodeAt(i), 16777619);
    return (mark >>> 0).toString(36) + "-" + data.length;
  }

  function saveFile(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  const shortDate = value => new Date(value).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" });
  const HOSTS = {
    netlify: ["Netlify Drop", "Free and fastest", [
      "Download the ZIP and unpack it, so you have a normal folder.",
      'Open <a href="https://app.netlify.com/drop" target="_blank" rel="noopener">app.netlify.com/drop</a> and drag that folder onto the page.',
      "Create a free Netlify account when it asks, or the page is removed again after a short time.",
      "Copy the address Netlify gives you and save it below."]],
    cpanel: ["cPanel", "Hosting you already pay for", [
      "Download the ZIP. Leave it packed.",
      "Log in to cPanel and open File Manager, then the folder public_html. For a page beside your main site, make a new folder in it, such as offer.",
      "Press Upload and choose the ZIP. Then select it in the list and press Extract.",
      "Check that index.html sits directly in that folder, then save the address below. A folder called offer gives yourdomain.com/offer."]],
    other: ["Another host", "FTP, WordPress hosting or a developer", [
      "Download the ZIP and unpack it.",
      "Upload everything inside the folder, with the images folder, to the web folder of your site. It is often called public_html, www or htdocs.",
      "Do not replace an index.html you still need. Put the page in a new folder instead.",
      "Open the address in a private window to check it, then save it below."]]
  };

  function leadSteps(proj) {
    const kinds = new Set(proj.pages.flatMap(page => shownBlocks(proj, page)).filter(b => b.type === "form").map(b => { const to = formTarget(b.formAction); return to.service || to.kind; }));
    const rows = [];
    if (kinds.has("formspree")) rows.push("Formspree: open your form, then Submissions, and export them as CSV.");
    if (kinds.has("formsubmit")) rows.push("FormSubmit: entries come to your email. Add people by hand in Contacts, or copy them into a CSV file.");
    if (kinds.has("netlify")) rows.push("Netlify: open your site, then Forms, choose the form and download it as CSV.");
    if (kinds.has("other")) rows.push("Your form service: look for an export to CSV.");
    if (kinds.has("whatsapp")) rows.push("WhatsApp: the answers arrive as a chat message. Add the person from there.");
    if (kinds.has("email")) rows.push("Email: the answers arrive as a normal email. Add the person in Contacts.");
    if (["formspree", "netlify", "other", "formsubmit"].some(kind => kinds.has(kind))) rows.push(`Import the CSV file here. People land in Contacts, in this ${proj.kind === "funnel" ? "funnel" : "project"}.`);
    return rows;
  }

  function renderPublish(proj, pg) {
    const checks = projectChecks(proj), left = checks.filter(c => c.problems.length).length;
    $("site-check-count").textContent = left ? left + " left" : "All done";
    $("site-check-count").className = "mod-badge " + (left ? "warn" : "ok");
    $("site-checklist").innerHTML = checks.map(c => `<li class="site-check${c.problems.length ? "" : " is-done"}">
      <span class="site-check-mark" aria-hidden="true"></span>
      <div><b>${escH(c.label)}</b><span class="sr-only">${c.problems.length ? "Not done" : "Done"}</span>
        ${c.problems.length ? c.problems.slice(0, 6).map(x => `<div class="site-check-row"><span>${escH(x.text)}</span>
          <button type="button" class="plain" data-site-fix="${escH(x.view || "edit")}" data-fix-page="${escH(x.page || "")}" data-fix-focus="${escH(x.focus || "")}" aria-label="${escH(x.fix + ": " + x.text)}">${escH(x.fix)}</button></div>`).join("")
          + (c.problems.length > 6 ? `<p class="hintline">And ${c.problems.length - 6} more.</p>` : "")
          : `<p class="hintline">${escH(c.done)}</p>`}
      </div></li>`).join("");
    const many = proj.pages.length > 1;
    $("site-download-scope").textContent = (many
      ? `The ZIP has ${proj.pages.length === 2 ? "both" : "all " + proj.pages.length} ${proj.kind === "funnel" ? "steps" : "pages"}, linked together, with pictures and files. `
      : "The ZIP has your page with its pictures and files. ")
      + `“Only this page” saves “${pg.title || "Untitled"}” as one file with the pictures built in.`;
    const done = proj.exported, changed = done && done.sig !== markOf(proj);
    $("site-download-state").textContent = !done ? "" : changed
      ? `Last downloaded ${shortDate(done.at)}. You changed the project since then, so download it again and upload the new files.`
      : `Last downloaded ${shortDate(done.at)}. Nothing changed since then.`;
    $("site-download-state").classList.toggle("is-warn", Boolean(changed));
    $("site-host-tabs").querySelectorAll("[data-host]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.host === hostTab)));
    $("site-host-steps").innerHTML = `<p class="hintline">${escH(HOSTS[hostTab][1])}</p><ol>${HOSTS[hostTab][2].map(x => `<li>${x}</li>`).join("")}</ol>`;
    const input = $("site-domain"), url = safeExternalUrl(proj.domain), online = /^https?:/.test(url);
    if (document.activeElement !== input) input.value = proj.domain || "";
    $("site-address-acts").hidden = !online;
    $("site-domain-hint").textContent = online ? (url.startsWith("http:") ? "Turn on HTTPS at your host if you can. Browsers warn people about plain http pages." : "Used for share links, bio links and posts.")
      : proj.domain ? "This does not look like a web address. Try offers.yourdomain.com." : "Paste the address your host gave you.";
    if (online) $("site-open-live").href = url;
    const rows = leadSteps(proj);
    $("site-lead-steps").innerHTML = rows.length ? `<ol>${rows.map(x => `<li>${escH(x)}</li>`).join("")}</ol>`
      : '<p class="hintline">Connect a form first. Then this shows how each lead gets into Contacts.</p>';
  }

  /* ---- Editor ---- */
  const ICONS = {
    grip: '<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>',
    up: '<path d="m6 15 6-6 6 6"/>', down: '<path d="m6 9 6 6 6-6"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4V5a1 1 0 0 1 1-1h10v1"/>',
    eye: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
    off: '<path d="M4 4l16 16M9.9 5.700A9.6 9.6 0 0 1 12 5.500c6 0 9.5 6.5 9.5 6.500a16 16 0 0 1-3 3.700M6.3 7.300C3.8 9.2 2.5 12 2.5 12S6 18.5 12 18.500a9.4 9.4 0 0 0 4.1-.9"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>',
    photo: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="m4 18 5.5-5.5 4 4 2.5-2.5 4 4"/>'
  };
  const ico = name => `<svg class="site-ico" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
  const iconBtn = (name, label, attrs, off) => `<button type="button" class="site-icon-btn" ${attrs} aria-label="${escH(label)}" title="${escH(label.split(" of ")[0])}"${off ? " disabled" : ""}>${ico(name)}</button>`;
  const picSpecs = new Map();
  let filePick = "";

  function fieldRow(id, label, attrs, value, { hint = "", rows = 0, place = "", extra = "" } = {}) {
    const say = hint ? ` aria-describedby="${id}-hint"` : "", hold = place ? ` placeholder="${escH(place)}"` : "";
    return `<div class="site-f"><label class="flabel" for="${id}">${label}</label>${rows
      ? `<textarea id="${id}" rows="${rows}" ${attrs}${hold}${say}>${escH(value ?? "")}</textarea>`
      : `<input id="${id}" ${attrs}${hold}${say} value="${escH(value ?? "")}">`}${extra}${hint ? `<p class="hintline" id="${id}-hint">${hint}</p>` : ""}</div>`;
  }
  function pickRow(id, label, attrs, value, options, hint = "") {
    return `<div class="site-f"><label class="flabel" for="${id}">${label}</label><select id="${id}" ${attrs}${hint ? ` aria-describedby="${id}-hint"` : ""}>${options.map(([key, name]) => `<option value="${escH(key)}"${String(key) === String(value ?? "") ? " selected" : ""}>${escH(name)}</option>`).join("")}</select>${hint ? `<p class="hintline" id="${id}-hint">${escH(hint)}</p>` : ""}</div>`;
  }

  // ref says where the picture belongs: look:<key>, block:<block id>, item:<block id>:<n> or gallery:<block id>.
  function picField(ref, id, label, hint = "", mark = "") {
    picSpecs.set(ref, [ref, id, label, hint, mark]);
    const p = id && pics.get(id), gone = id && picsMissing.has(id), many = ref.startsWith("gallery:");
    return `<div class="site-pic" data-pic-drop="${escH(ref)}">
      <span class="site-pic-box">${p ? `<img src="${escH(p.src)}" alt="">` : ico("photo")}</span>
      <div><span class="flabel">${escH(label)}</span>
        <div class="row"><label class="ghost small site-pick"><span>${p ? "Change" : many ? "Add pictures" : "Choose picture"}</span><input type="file" class="sr-only" data-pic-input="${escH(ref)}"${mark ? ` data-pic-focus="${escH(mark)}"` : ""} accept="image/*"${many ? " multiple" : ""} aria-label="${escH(label)}: choose from this device"></label>
        ${id ? `<button type="button" class="plain small" data-pic-clear="${escH(ref)}" aria-label="Remove ${escH(label.toLowerCase())}">Remove</button>` : ""}</div>
        ${gone ? '<p class="hintline site-warn">This picture is no longer in this browser. Choose it again.</p>' : hint ? `<p class="hintline">${escH(hint)}</p>` : ""}</div></div>`;
  }

  function targetField(b, idx, proj, pg) {
    const auto = buttonTarget(proj, pg, { ...b, to: "" }), now = buttonTarget(proj, pg, b), to = String(b.to || "");
    const kind = filePick === b.id || to.startsWith("file:") ? "file" : to.startsWith("url:") ? "url" : to;
    const others = proj.pages.filter(x => x !== pg), hasForm = proj.pages.some(x => shownBlocks(proj, x).some(y => y.type === "form"));
    const auto1 = auto.broken && !auto.waiting ? "Automatic (nothing to open yet)" : auto.go === "form" ? "Automatic: the form on this page" : auto.page ? "Automatic: " + (auto.page.title || "Untitled") : "Automatic: " + (auto.href ? hostLabel(auto.href) : "a connected form");
    const list = [["", auto1], ...(hasForm ? [["form", "The lead form"]] : []), ...others.map(x => ["page:" + x.id, (proj.kind === "funnel" ? "Step: " : "Page: ") + (x.title || "Untitled")]),
      ["url", "A web address"], ["whatsapp", "A WhatsApp chat with you"], ["file", "A file to download"]];
    if (now.broken && to.startsWith("page:")) list.push([to, "Removed page"]);
    const say = kind === "file" && !to.startsWith("file:") ? "Choose the file people get. It goes into the ZIP." : now.say;
    return `<div class="site-target">${pickRow("se-to-" + idx, "This button opens", `data-blk-to="${idx}"`, kind, list, say)}
      ${kind === "url" ? fieldRow("se-tourl-" + idx, "Web address", `data-blk-tourl="${idx}" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false"`, to.slice(4), { place: "https://calendly.com/your-name" }) : ""}
      ${kind === "file" ? `<div class="site-f"><span class="flabel">File</span><div class="row"><label class="ghost small site-pick"><span>${to.startsWith("file:") ? "Change file" : "Choose file"}</span><input type="file" class="sr-only" data-file-input="${escH(b.id)}" accept="${FILE_TYPES.map(x => "." + x).join(",")}" aria-label="File to download: choose from this device"></label>
        <span class="site-file-name">${escH(b.toName || (to.startsWith("file:") ? "Your file" : "PDF, ZIP, Word, Excel or audio, up to 15 MB"))}</span></div></div>` : ""}</div>`;
  }

  const ITEM_WORDS = { features: ["Benefit", "Add a benefit"], proof: ["Quote", "Add a quote"], pricing: ["Plan", "Add a plan"], faq: ["Question", "Add a question"], gallery: ["Picture", ""] };
  function itemsField(b, idx) {
    const items = itemsOf(b), [one, add] = ITEM_WORDS[b.type];
    const at = (n, key) => `data-item="${idx}:${n}" data-key="${key}"`;
    const rows = items.map((x, n) => {
      const id = `se-i-${idx}-${n}-`, f = (key, label, more) => fieldRow(id + key, label, at(n, key), x[key], more);
      const body = b.type === "features" ? f("title", "Title") + f("text", "Explanation (optional)", { rows: 2 })
        : b.type === "faq" ? f("title", "Question") + f("text", "Answer", { rows: 3 })
        : b.type === "proof" ? f("text", "What they said", { rows: 3 }) + `<div class="site-pair">${f("name", "Name")}${f("role", "Company or role (optional)")}</div>` + picField(`item:${b.id}:${n}`, x.image, "Photo (optional)")
        : b.type === "gallery" ? picField(`item:${b.id}:${n}`, x.image, "Picture " + (n + 1)) + fieldRow(id + "alt", "What is in the picture", at(n, "alt") + " data-alt", x.alt, { place: "Two editors at a desk" })
        : `<div class="site-pair">${f("title", "Plan name", { place: "Starter" })}${f("price", "Price", { place: "$450" })}</div>${f("note", "Small text by the price", { place: "per month" })}${f("text", "What is included, one per line", { rows: 4 })}
          <div class="site-pair">${f("cta", "Own button text (optional)")}${f("url", "Own button link (optional)", { place: "https://" })}</div>
          <label class="site-check-line"><input type="checkbox" ${at(n, "best")}${x.best ? " checked" : ""}> Mark as “Most chosen”</label>`;
      return `<div class="site-sub" role="group" aria-label="${one} ${n + 1}"><div class="site-sub-head"><b>${one} ${n + 1}</b><span>
        ${iconBtn("up", `Move ${one.toLowerCase()} ${n + 1} up`, `data-item-act="up" data-at="${idx}:${n}"`, !n)}${iconBtn("down", `Move ${one.toLowerCase()} ${n + 1} down`, `data-item-act="down" data-at="${idx}:${n}"`, n === items.length - 1)}${iconBtn("trash", `Remove ${one.toLowerCase()} ${n + 1}`, `data-item-act="del" data-at="${idx}:${n}"`)}</span></div>${body}</div>`;
    }).join("");
    return `<div class="site-subs">${rows}</div>${b.type === "gallery" ? picField("gallery:" + b.id, "", "Gallery pictures", "You can choose several at once.", String(idx))
      : `<button type="button" class="ghost small" data-item-act="add" data-at="${idx}:${items.length}"${items.length >= MAX_ITEMS ? " disabled" : ""}>+ ${add}</button>`}`;
  }

  const DEST = {
    formspree: ["Your email, through Formspree", "Formspree form address", "https://formspree.io/f/your-id", 'Make a free form at <a href="https://formspree.io" target="_blank" rel="noopener">formspree.io</a> and copy its address here. Entries go to your email and stay in a list you can export.'],
    formsubmit: ["Your email, through FormSubmit", "Your email address", "you@yourdomain.com", "No account needed. FormSubmit sends one email first: press the activation link in it, then entries arrive. Your address can be read in the page code."],
    whatsapp: ["Your WhatsApp", "WhatsApp number with country code", "+92 300 1234567", "The answers open as a WhatsApp message to you. The visitor presses send."],
    netlify: ["Netlify Forms", "", "", "Only if you put the page on Netlify. There, open Forms, turn on form detection, then upload the page once more. Entries show up under Forms."],
    email: ["The visitor’s email app", "Your email address", "you@yourdomain.com", "Opens a ready email to you. The visitor still has to send it, so some people drop off."],
    other: ["Another form service or webhook", "Form address", "https://", "Paste the address your service gives you for the form. Visitors see that service’s own page after sending."]
  };
  function destKind(b) {
    if (destPick?.id === b.id) return destPick.kind;
    const raw = String(b.formAction || "").trim(), to = formTarget(raw);
    return !raw ? "" : to.kind === "disabled" ? "other" : to.service || to.kind;
  }
  function destShown(kind, raw) {
    const v = String(raw || "").trim();
    if (kind === "formsubmit") return v.replace(/^https:\/\/formsubmit\.co\/(ajax\/)?/i, "");
    if (kind === "email") return v.replace(/^mailto:/i, "");
    if (kind === "whatsapp") return v.replace(/^https:\/\/wa\.me\/(\d+).*$/i, "+$1");
    return v;
  }
  function destValue(kind, typed) {
    const v = String(typed || "").trim();
    if (!v || kind === "") return "";
    if (kind === "netlify") return "netlify";
    if (kind === "whatsapp") return chatLink(v, "") || v;
    if (kind === "formsubmit") return /^https?:/i.test(v) ? v : /^[^\s@/]+@[^\s@/]+\.[A-Za-z]{2,}$/.test(v) || /^[a-z0-9]{16,64}$/i.test(v) ? "https://formsubmit.co/" + v : v;
    return v;
  }
  function testLine(b) {
    if (!testable(b)) return "";
    return wasTested(b) ? `Test entry accepted ${shortDate(b.tested.at)}. Check that it reached you.` : "Send one test entry to be sure it arrives.";
  }

  function destHint(b, kind) {
    const raw = String(b.formAction || "").trim();
    if (raw && formTarget(raw).kind === "disabled") return kind === "whatsapp" ? "Start with the country code, such as +92, and leave out the first 0." : ["email", "formsubmit"].includes(kind) ? "This email address does not look right yet." : formDestination(raw).hint;
    return kind ? "" : "The form stays off until you choose where entries go.";
  }

  function formEditor(b, idx, proj, pg) {
    const kind = destKind(b), spec = DEST[kind], fields = b.fields || LEGACY_FIELDS, next = nextStep(proj, pg);
    const have = new Set(fields.map(f => f.type));
    return `<fieldset class="site-set"><legend>Where entries go</legend>
        ${pickRow("se-dest-" + idx, "Send entries to", `data-dest="${idx}"`, kind, [["", "Not connected yet"], ...Object.entries(DEST).map(([key, x]) => [key, x[0]])])}
        <div class="site-f"${spec?.[1] ? "" : " hidden"}><label class="flabel" for="se-form-action-${idx}">${escH(spec?.[1] || "Form address")}</label>
          <input id="se-form-action-${idx}" aria-describedby="form-action-hint-${idx}" type="text" inputmode="${["email", "formsubmit"].includes(kind) ? "email" : kind === "whatsapp" ? "tel" : "url"}" autocomplete="off" autocapitalize="off" spellcheck="false" data-blk-idx="${idx}" data-blk-field="formAction" data-kind="${kind}" value="${escH(destShown(kind, b.formAction))}" placeholder="${escH(spec?.[2] || "")}"></div>
        <p class="hintline site-warn" id="form-action-hint-${idx}" role="status">${escH(destHint(b, kind))}</p>
        ${spec ? `<p class="hintline">${spec[3]}</p>` : ""}
        <div class="row site-form-test" id="site-form-test-${idx}"${testable(b) ? "" : " hidden"}><button type="button" class="ghost small" data-form-test="${idx}">Send a test entry</button><span class="hintline" role="status">${escH(testLine(b))}</span></div>
      </fieldset>
      <fieldset class="site-set"><legend>What the form asks</legend>
        <div class="site-asks">${fields.map((f, n) => `<div class="site-ask">
          <input data-ff="${idx}:${n}" data-key="label" value="${escH(f.label)}" aria-label="${escH((FIELD_KINDS[f.type].label || "Field") + " field, words shown")}" placeholder="${escH(FIELD_KINDS[f.type].label)}">
          <label class="site-check-line"><input type="checkbox" data-ff="${idx}:${n}" data-key="required"${f.required ? " checked" : ""}> Must fill in</label>
          <span>${iconBtn("up", `Move ${f.label} up`, `data-ff-act="up" data-at="${idx}:${n}"`, !n)}${iconBtn("down", `Move ${f.label} down`, `data-ff-act="down" data-at="${idx}:${n}"`, n === fields.length - 1)}${iconBtn("trash", `Remove ${f.label}`, `data-ff-act="del" data-at="${idx}:${n}"`, fields.length < 2)}</span></div>`).join("")}</div>
        <div class="site-f"><label class="flabel" for="se-field-add-${idx}">Add a field</label><select id="se-field-add-${idx}" data-field-add="${idx}"${fields.length >= MAX_FIELDS ? " disabled" : ""}><option value="">Choose what to ask</option>
          ${[["name", "Name"], ["email", "Email"], ["phone", "Phone or WhatsApp"], ["message", "Message box"], ["text", "Your own question"], ["consent", "Agreement to tick"]].filter(([key]) => key === "text" || !have.has(key)).map(([key, name]) => `<option value="${key}">${name}</option>`).join("")}</select></div>
        <p class="hintline">Short forms get more answers. A name and one way to reach people is often enough.</p>
      </fieldset>
      ${next?.page || next?.url ? `<p class="hintline">After sending, visitors go to ${escH(next.page ? next.page.title || "the next step" : hostLabel(safeExternalUrl(next.url)) || "your link")}. <button type="button" class="plain small" data-site-fix="edit" data-fix-page="${escH(pg.id)}" data-fix-focus="#se-next-type">Change</button></p>`
        : fieldRow("se-done-" + idx, "Message after sending", `data-blk-idx="${idx}" data-blk-field="done"`, b.done || "", { place: DONE_TEXT })}`;
  }

  const localTime = iso => { const d = new Date(iso); return isNaN(d) ? "" : new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };

  function blockFields(b, idx, proj, pg) {
    const f = (key, label, more = {}) => fieldRow(`se-b-${idx}-${key}`, label, `data-blk-idx="${idx}" data-blk-field="${key}"${more.attrs ? " " + more.attrs : ""}`, more.value ?? b[key], more);
    const p = (key, label, list, hint) => pickRow(`se-b-${idx}-${key}`, label, `data-blk-idx="${idx}" data-blk-field="${key}"`, b[key] || "", list, hint);
    const url = 'inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false"';
    const cta = () => f("cta", "Button text", { place: "Leave empty for no button" }) + targetField(b, idx, proj, pg);
    const alt = () => b.image ? f("alt", "What is in the picture", { attrs: "data-alt", place: "Phone showing a content calendar", hint: "Read aloud to people who can’t see it." }) : "";
    const one = pic => picField("block:" + b.id, b.image, pic[0], pic[1] || "", String(idx));
    const parts = {
      hero: () => f("heading", "Headline", { rows: 2 }) + f("body", "Text below it", { rows: 3 }) + cta() + one(["Picture (optional)"]) + alt()
        + (b.image ? p("side", "Picture place", [["", "Right of the text"], ["left", "Left of the text"], ["below", "Below the text"]], "On a phone the picture always comes below the text.") : ""),
      text: () => f("heading", "Title (optional)") + f("body", "Text", { rows: 6, hint: "An empty line starts a new paragraph." }),
      image: () => one(["Picture", "JPG, PNG or WebP. Large photos are made smaller for you."]) + alt() + f("body", "Caption (optional)") + f("heading", "Title (optional)")
        + p("size", "Size", [["large", "Full width"], ["medium", "Medium"], ["small", "Small"]]),
      gallery: () => f("heading", "Title (optional)") + itemsField(b, idx),
      video: () => f("url", "YouTube or Vimeo link", { attrs: url, place: "https://www.youtube.com/watch?v=…", hint: b.url && !videoOf(b.url) ? '<span class="site-warn">This does not look like a YouTube or Vimeo video link.</span>' : "The video loads only when someone presses play." })
        + f("heading", "Title (optional)") + f("intro", "Text below it (optional)", { rows: 2 }) + one(["Cover picture (optional)"]),
      features: () => f("heading", "Title") + f("intro", "Text below it (optional)", { rows: 2 }) + itemsField(b, idx) + p("layout", "Show as", [["", "Cards"], ["list", "Simple list"]]),
      proof: () => f("heading", "Title") + itemsField(b, idx) + '<p class="hintline">Use real words from real people, with their permission.</p>',
      pricing: () => f("heading", "Title") + f("intro", "Text below it (optional)", { rows: 2 }) + itemsField(b, idx) + cta(),
      faq: () => f("heading", "Title") + itemsField(b, idx),
      form: () => f("heading", "Title") + f("body", "Text below it (optional)", { rows: 2 }) + f("cta", "Button text", { place: "Send" }) + formEditor(b, idx, proj, pg),
      button: () => f("cta", "Button text") + targetField(b, idx, proj, pg) + f("body", "Small text below it (optional)") + f("heading", "Title above it (optional)"),
      whatsapp: () => f("phone", "WhatsApp number with country code", { attrs: 'inputmode="tel" autocomplete="off"', place: "+92 300 1234567", hint: b.phone && !chatLink(b.phone, "") ? '<span class="site-warn">Start with the country code, such as +92, and leave out the first 0.</span>' : "" })
        + f("message", "Message already written for them", { rows: 2 }) + f("cta", "Button text") + f("heading", "Title above it (optional)") + f("body", "Small text below it (optional)"),
      cta: () => f("heading", "Title") + f("body", "Text", { rows: 2 }) + cta(),
      countdown: () => f("heading", "Title") + f("body", "Text (optional)", { rows: 2 }) + f("until", "Ends on", { attrs: 'type="datetime-local"', value: localTime(b.until), hint: "In your time zone. Visitors see it in theirs. Use a real end date." })
        + f("done", "Shown when it is over", { place: "This offer has ended." }) + cta(),
      divider: () => p("size", "Space", [["small", "Small"], ["medium", "Medium"], ["large", "Large"]]) + `<label class="site-check-line"><input type="checkbox" data-blk-idx="${idx}" data-blk-field="line"${b.line ? " checked" : ""}> Show a thin line</label>`,
      "bio-profile": () => f("heading", "Name") + f("handle", "Handle", { place: "@yourhandle" }) + f("body", "Short text", { rows: 2 }) + one(["Photo (optional)", "Without a photo, your logo or initials show."]),
      "bio-links": () => f("heading", "Title") + f("body", "Links", { rows: 6, hint: "One link per line: Label | https://… You can also use an email address or a phone number.", place: "Book a call | https://…" }),
      "bio-posts": () => f("heading", "Title") + f("body", "Posts", { rows: 6, hint: "One post per line: Platform | Date | Text. You can add | https://… for a picture.", place: "Instagram | 2026-12-14 | How we plan a week" })
    };
    const tone = ["hero", "cta", "divider", "bio-profile"].includes(b.type) ? "" : p("tone", "Background", [["", "Plain"], ["soft", "Light brand colour"]]);
    return parts[b.type]() + tone;
  }

  const pageProblems = (proj, pg) => projectChecks(proj).flatMap(c => c.problems).filter(x => x.page === pg.id && x.block);
  function blockBadge(b, problems) {
    const warn = !b.hidden && problems.find(x => x.block === b.id);
    return b.hidden ? '<span class="mod-badge">Hidden</span>' : warn ? `<span class="mod-badge warn">${escH(warn.fix)}</span>` : "";
  }

  function blockCard(b, idx, all, proj, pg, problems) {
    const label = BLOCK_LABELS[b.type], on = b.id === openBlock, first = itemsOf(b)[0];
    const about = (b.heading || (b.type === "divider" ? "" : b.cta || b.body || first?.title || first?.text) || BLOCK_HINTS[b.type]).split("\n")[0].slice(0, 90);
    return `<div class="site-blk${on ? " is-open" : ""}${b.hidden ? " is-hidden" : ""}" data-blk="${idx}" data-id="${escH(b.id)}">
      <div class="site-blk-head"><button type="button" class="site-icon-btn site-grip" data-blk-grip="${idx}" aria-label="Move ${escH(label)}, block ${idx + 1} of ${all.length}. Drag it, or press the up and down arrow keys." title="Drag to move">${ico("grip")}</button>
        <button type="button" class="site-blk-name" data-blk-open="${escH(b.id)}" aria-expanded="${on}"><b>${escH(label)}</b><span>${escH(about)}</span></button>
        ${blockBadge(b, problems)}</div>
      <div class="site-blk-body"${on ? "" : " hidden"}>
        <div class="site-blk-acts" role="group" aria-label="${escH(label)} block">
          ${iconBtn("up", `Move ${label} up`, `data-blk-move="${idx}:-1"`, !idx)}${iconBtn("down", `Move ${label} down`, `data-blk-move="${idx}:1"`, idx === all.length - 1)}
          ${iconBtn("copy", `Duplicate ${label}`, `data-blk-copy="${idx}"`)}${iconBtn(b.hidden ? "eye" : "off", (b.hidden ? "Show " : "Hide ") + label, `data-blk-hide="${idx}"`)}${iconBtn("trash", `Remove ${label}`, `data-blk-del="${idx}"`)}</div>
        ${blockFields(b, idx, proj, pg)}</div></div>`;
  }

  const SWATCHES = [["#6d28d9", "Violet"], ["#1d4ed8", "Blue"], ["#0f766e", "Teal"], ["#15803d", "Green"], ["#b45309", "Amber"], ["#c2410c", "Orange"], ["#be123c", "Red"], ["#be185d", "Pink"], ["#171717", "Black"]];
  function accentNote(proj) {
    const v = pageLook(proj), ratio = contrast(v["--ac"], v["--on"]);
    return `Button text is ${v["--on"] === "#ffffff" ? "white" : "black"} on this colour${ratio >= 4.5 ? ", which is easy to read." : ". It can be hard to read, so a darker colour is better."}${v["--link"] !== v["--ac"] ? " Links use a " + (proj.look?.theme === "dark" ? "lighter" : "darker") + " shade so they stay readable." : ""}`;
  }
  function lookPanel(proj) {
    const look = proj.look || {}, others = projects.filter(p => p !== proj);
    const radio = (name, list, now) => `<div class="mod-tabs nomargin" role="group" aria-label="${name}">${list.map(([key, label]) => `<button type="button" data-look="${list.key}" data-value="${key}" aria-pressed="${(now || "") === key}">${label}</button>`).join("")}</div>`;
    const theme = Object.assign([["", "Light"], ["dark", "Dark"]], { key: "theme" }), corners = Object.assign([["square", "Square"], ["", "Soft"], ["round", "Round"]], { key: "corners" });
    return `<p class="hintline">The look counts for every ${proj.kind === "funnel" ? "step" : "page"} of this project.</p>
      ${picField("look:logo", look.logo, "Logo", "Shown at the top of each page. Without one, the project name shows.", "logo")}
      <div class="site-f"><label class="flabel" for="se-accent">Main colour</label>
        <div class="site-colours"><input type="color" id="se-accent" value="${escH(proj.accent)}" aria-describedby="se-accent-hint"><input id="se-accent-hex" value="${escH(proj.accent)}" maxlength="7" spellcheck="false" autocomplete="off" aria-label="Main colour as a code">
          ${SWATCHES.map(([hex, name]) => `<button type="button" class="site-swatch" data-accent="${hex}" aria-label="${name}" title="${name}" aria-pressed="${proj.accent.toLowerCase() === hex}"></button>`).join("")}</div>
        <p class="hintline" id="se-accent-hint" role="status">${escH(accentNote(proj))}</p></div>
      <div class="site-f"><span class="flabel">Page</span>${radio("Page", theme, look.theme)}</div>
      <div class="site-f"><span class="flabel">Corners</span>${radio("Corners", corners, look.corners)}</div>
      <div class="site-f"><span class="flabel" id="se-font-label">Font</span><div class="site-fonts" role="group" aria-labelledby="se-font-label">${Object.entries(FONTS).map(([key, x]) => `<button type="button" data-look="font" data-value="${key}" aria-pressed="${(look.font || "clean") === key}"><b>Aa</b><span>${x[0]}</span></button>`).join("")}</div>
        <p class="hintline">These fonts are already on phones and computers, so pages open fast.</p></div>
      ${picField("look:icon", look.icon, "Small icon", "Shown on the browser tab. A square picture works best.", "icon")}
      ${picField("look:share", look.share, "Picture for shared links", "Shown when the link is shared in WhatsApp or on Facebook. It needs your web address, so download again after you save it.", "share")}
      ${fieldRow("se-footer", "Text at the bottom", 'data-look-text="footer"', look.footer, { rows: 2, place: "© 2026 Your Studio" })}
      ${fieldRow("se-privacy", "Privacy policy link", 'data-look-text="privacy" inputmode="url" autocapitalize="off" spellcheck="false"', look.privacy, { place: "https://yourdomain.com/privacy", hint: "Shown at the bottom and next to an agreement in your form." })}
      ${proj.kind === "funnel" ? `<label class="site-check-line"><input type="checkbox" id="se-steps"${look.steps === false ? "" : " checked"}> Show “Step 1 of ${proj.pages.length}” at the top</label>` : ""}
      ${others.length ? pickRow("se-look-from", "Use the look of another project", 'data-look-from', "", [["", "Choose a project"], ...others.map(p => [p.id, p.name])]) : ""}`;
  }

  function searchCard(proj, pg) {
    const url = safeExternalUrl(proj.domain), host = url ? hostLabel(url) : "yourdomain.com", at = proj.pages.indexOf(pg);
    return `<span>${escH(host + (at > 0 ? " › " + exportBase(pg.slug || pg.title, "page") : ""))}</span><b>${escH(pg.seoTitle || [pg.title, proj.name].filter(Boolean).join(" | "))}</b><p>${escH(pg.seoDesc || "Add a description, so people know what they get when they open this page.")}</p>`;
  }

  function pagePanel(proj, pg) {
    const position = proj.pages.indexOf(pg), step = proj.kind === "funnel";
    const nextRaw = String(pg.next || ""), nextIsUrl = nextRaw.startsWith("url:");
    const ordered = proj.pages[position + 1];
    const nextHtml = !step ? "" : `
      <div class="site-next-step">
        <div><label class="flabel" for="se-next-type">After this step</label>
          <select id="se-next-type" aria-describedby="se-next-hint">
            <option value=""${nextRaw ? "" : " selected"}>${ordered ? "Next in order: " + escH(ordered.title || "Untitled") : "End of the funnel"}</option>
            ${proj.pages.filter(x => x !== pg).map(x => `<option value="step:${escH(x.id)}"${nextRaw === "step:" + x.id ? " selected" : ""}>${escH(x.title || "Untitled")}</option>`).join("")}
            <option value="url"${nextIsUrl ? " selected" : ""}>A web link (booking, checkout)</option>
            <option value="whatsapp">WhatsApp chat with you</option>
            ${ordered ? `<option value="none"${nextRaw === "none" ? " selected" : ""}>End here</option>` : ""}
            ${nextStep(proj, pg)?.missing ? '<option value="' + escH(nextRaw) + '" selected>Removed step</option>' : ""}
          </select></div>
        <div id="se-next-url-field"${nextIsUrl ? "" : " hidden"}><label class="flabel" for="se-next-url">Web link</label>
          <input id="se-next-url" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" value="${escH(nextIsUrl ? nextRaw.slice(4) : "")}" placeholder="https://wa.me/923001234567"></div>
        <p class="hintline" id="se-next-hint" role="status"></p>
      </div>`;
    return `<div class="mod-form-grid mb4">
        <div><label class="flabel" for="se-proj-name">Project name</label><input id="se-proj-name" maxlength="160" value="${escH(proj.name)}"></div>
        <div><label class="flabel" for="se-page-title">${step ? "Step" : "Page"} name</label><input id="se-page-title" maxlength="160" value="${escH(pg.title)}"></div>
        <div><label class="flabel" for="se-page-slug">Ending of its address</label><input id="se-page-slug" maxlength="120" autocapitalize="off" spellcheck="false" value="${escH(pg.slug)}" aria-describedby="se-slug-hint"><p class="hintline" id="se-slug-hint">${position ? "Becomes " + escH(exportBase(pg.slug || pg.title, "page")) + ".html" : "The first " + (step ? "step" : "page") + " is always index.html"}</p></div>
        <div><label class="flabel" for="se-domain">Web address of the project</label><input id="se-domain" inputmode="url" autocapitalize="off" spellcheck="false" value="${escH(proj.domain || "")}" placeholder="offers.yourdomain.com"></div>
      </div>
      ${nextHtml}
      <fieldset class="site-set"><legend>Search and shared links</legend>
        ${fieldRow("se-seo-title", "Title", 'maxlength="200"', pg.seoTitle, { place: [pg.title, proj.name].filter(Boolean).join(" | ") })}
        ${fieldRow("se-seo-desc", "Search description", 'maxlength="400"', pg.seoDesc, { rows: 2, place: "What people get on this page, in one or two sentences" })}
        <div class="site-search-card" id="se-search-card" aria-label="How the page can look in search">${searchCard(proj, pg)}</div></fieldset>`;
  }

  function abPanel(proj, pg) {
    if (proj.kind !== "funnel" || pg.mode === "code") return "";
    const activeVar = getActiveVariant(proj, pg), hasB = Array.isArray(pg.ab?.variantB);
    const card = (key, blocks) => {
      const sum = summarizeVariant(blocks), note = pg.ab?.notes?.[key] || "";
      const count = siteTestCount(Number(pg.ab?.leads?.[key] ?? (key === "A" ? pg.leads : 0)));
      return `<div class="site-block-item"><div class="site-block-head"><span class="mod-badge${activeVar === key ? " accent" : ""}">Version ${key}${activeVar === key ? " · in use" : ""}</span><span class="meta-text">${count} practice lead${word(count)}</span></div>
        <div class="desc"><b>Headline:</b> <span id="ab-sum-heading-${key}">${escH(sum.heading)}</span></div>
        <div class="desc"><b>Button:</b> <span id="ab-sum-cta-${key}">${escH(sum.cta)}</span></div>
        <div class="desc"><b>Offer:</b> <span id="ab-sum-offer-${key}">${escH(sum.offer)}</span></div>
        <div><label class="flabel" for="se-ab-note-${key.toLowerCase()}">Your notes</label><input id="se-ab-note-${key.toLowerCase()}" data-ab-note="${key}" value="${escH(note)}" placeholder="14 clicks, 3 replies from Instagram"></div>
        <div class="row">${activeVar !== key ? `<button type="button" class="ghost small" data-ab-select="${key}">Use and edit version ${key}</button>` : ""}${key === "B" ? '<button type="button" class="ghost small" data-ab-promote>Keep B, replace A</button>' : ""}</div></div>`;
    };
    return `<fieldset class="site-set"><legend>Try two versions of this step</legend>
      <p class="hintline">Version A is the normal one. Make version B, change its headline or offer, and share each version for a few days to see which brings more leads. The download contains the version that is in use. It does not split visitors by itself.</p>
      <div class="row" id="site-ab-bar"><div class="mod-tabs nomargin" role="group" aria-label="Version of this step">
        <button type="button" data-ab-select="A" aria-pressed="${activeVar === "A"}">Version A</button>
        <button type="button" data-ab-select="B" aria-pressed="${activeVar === "B"}">${hasB ? "Version B" : "Make version B"}</button></div>
        ${hasB ? `<button type="button" class="plain small" data-ab-clone>Start B again from A</button><button type="button" class="plain small" data-ab-compare aria-pressed="${abCompare}">${abCompare ? "Hide comparison" : "Compare"}</button>` : ""}</div>
      ${abCompare && hasB ? `<div class="mod-grid-2" id="site-ab-compare">${card("A", pg.blocks)}${card("B", pg.ab.variantB)}</div>`
        : hasB ? fieldRow("se-ab-note-active", `Your notes on version ${activeVar}`, `data-ab-note="${activeVar}"`, pg.ab?.notes?.[activeVar], { place: "What worked, and where you shared it" }) : ""}</fieldset>`;
  }

  function codePanel(proj, pg) {
    const code = pg.mode === "code";
    return `<fieldset class="site-set"><legend>How this ${proj.kind === "funnel" ? "step" : "page"} is made</legend>
      <div class="mod-tabs nomargin" role="group" aria-label="How this page is made">
        <button type="button" data-site-mode="visual" aria-pressed="${!code}">Blocks</button>
        <button type="button" data-site-mode="code" aria-pressed="${code}">Your own code</button></div>
      <p class="hintline">${code ? "Your blocks are kept. Switch back at any time." : "Use your own code only if you have HTML from a developer or an AI assistant. Your blocks are kept."}</p></fieldset>
      ${code ? `<div class="site-ai-request">
          <label class="flabel" for="se-ai-prompt">Get this page written by your AI assistant</label>
          <textarea id="se-ai-prompt" rows="2" placeholder="Pricing section with 3 plans and a WhatsApp button"></textarea>
          <div class="row"><button type="button" class="ghost" id="se-ai-copy">Copy request</button>
            <span class="hintline">Paste it into any AI chat, then paste the answer below and check it.</span></div></div>
        <div class="field"><label class="flabel" for="se-custom-html">HTML</label><textarea id="se-custom-html" class="site-code-area">${escH(pg.customHtml || "")}</textarea></div>
        <div class="field"><label class="flabel" for="se-custom-css">CSS (used in the download, not in the preview)</label><textarea id="se-custom-css" class="site-code-area">${escH(pg.customCss || "")}</textarea></div>
        <div class="field"><label class="flabel" for="se-custom-js">JavaScript (runs only in the download)</label><textarea id="se-custom-js" class="site-code-area">${escH(pg.customJs || "")}</textarea></div>` : ""}`;
  }

  function renderEditor(proj, pg) {
    picSpecs.clear();
    const blocks = getEditableBlocks(proj, pg), code = pg.mode === "code", variant = getActiveVariant(proj, pg);
    const problems = pageProblems(proj, pg);
    const types = proj.kind === "bio" ? BIO_BLOCK_TYPES : STANDARD_BLOCK_TYPES;
    const full = blocks.length >= MAX_BLOCKS;
    const blocksPanel = code ? `<div class="empty"><b>This ${proj.kind === "funnel" ? "step" : "page"} uses your own code.</b> Its blocks are kept but not shown. <button type="button" class="ghost small" data-se-tab="advanced">Edit the code</button></div>` : `
      ${variant === "B" ? '<div class="mod-notice">You are editing version B. Version A stays as it was. <button type="button" class="plain small" data-ab-select="A">Back to version A</button></div>' : ""}
      <div class="site-blks" id="site-blks">${blocks.map((b, i) => blockCard(b, i, blocks, proj, pg, problems)).join("") || '<div class="empty"><b>This page is empty.</b> Add a headline first, then a form or a button.</div>'}</div>
      <details class="site-add"${blocks.length ? "" : " open"}><summary class="ghost">+ Add a block</summary>
        <div class="site-add-grid">${types.map(k => `<button type="button" data-add-block="${k}"${full ? " disabled" : ""}><b>${escH(BLOCK_LABELS[k])}</b><span>${escH(BLOCK_HINTS[k])}</span></button>`).join("")}</div>
        ${full ? `<p class="hintline">This page has ${MAX_BLOCKS} blocks. Remove one to add another.</p>` : ""}</details>`;
    const panels = { blocks: blocksPanel, look: lookPanel(proj), page: pagePanel(proj, pg), advanced: abPanel(proj, pg) + codePanel(proj, pg) };
    $("site-editor-pane").innerHTML = `<h2 class="sr-only">${proj.kind === "funnel" ? "Funnel step editor" : proj.kind === "bio" ? "Link in Bio editor" : "Page editor"}</h2>
      <div class="mod-tabs nomargin site-edit-tabs" role="tablist" aria-label="Editor">${EDIT_TABS.map(([key, name]) => `<button type="button" role="tab" id="se-tab-${key}" data-se-tab="${key}" aria-controls="se-panel-${key}">${name}</button>`).join("")}</div>
      ${EDIT_TABS.map(([key]) => `<div class="site-panel" role="tabpanel" id="se-panel-${key}" data-se-panel="${key}" aria-labelledby="se-tab-${key}" hidden>${panels[key]}</div>`).join("")}`;
    $("site-editor-pane").querySelectorAll("[data-accent]").forEach(x => x.style.setProperty("--dot", x.dataset.accent));
    $("site-editor-pane").querySelectorAll('[data-look="font"]').forEach(x => x.style.setProperty("--face", FONTS[x.dataset.value][1]));
    showEditTab(editTab);
    paintNextHint(proj, pg);
  }

  // Pictures come from IndexedDB a moment later. Only their boxes are drawn again, so typing is not disturbed.
  function repaintPics() {
    $("site-editor-pane").querySelectorAll("[data-pic-drop]").forEach(box => {
      const spec = picSpecs.get(box.dataset.picDrop);
      if (spec && !box.contains(document.activeElement)) box.outerHTML = picField(...spec);
    });
  }

  /* ---- Adding pictures and files ---- */
  function everyBlock(id) {
    for (const proj of projects) for (const pg of proj.pages) for (const list of [pg.blocks, pg.ab?.variantB || []]) {
      const at = list.findIndex(b => b.id === id);
      if (at >= 0) return { proj, pg, list, at, block: list[at] };
    }
    return null;
  }
  async function addPictures(ref, files) {
    const [where, id, n] = ref.split(":"), projId = currentProject()?.id;
    const list = [...files].filter(f => f.type.startsWith("image/") || /\.(jpe?g|png|webp|gif|avif|svg)$/i.test(f.name)).slice(0, where === "gallery" ? MAX_ITEMS : 1);
    if (!list.length) return toast("Choose a picture: JPG, PNG, WebP or GIF.");
    if ($("site-form-review").dataset.unsaved) return toast("Your last edits are not saved yet. Free up browser storage first.");
    const use = where === "look" ? id : where === "item" && everyBlock(id)?.block.type === "proof" ? "face" : everyBlock(id)?.block.type === "bio-profile" ? "face" : "photo";
    const saved = [];
    $("sites-mounted").setAttribute("aria-busy", "true");
    try {
      for (const file of list) {
        if (file.size > 40 * 1048576) { toast(`${file.name} is over 40 MB. Choose a smaller picture.`); continue; }
        let small;
        try { small = await shrinkPicture(file, use); }
        catch { toast(`${file.name} could not be opened. Save it as JPG or PNG and try again.`); continue; }
        try { saved.push(await savePic({ ...small, name: file.name.slice(0, 120), kind: "image" })); }
        catch { toast("The picture was not saved. This browser is out of space or blocks storage."); break; }
      }
    } finally { $("sites-mounted").removeAttribute("aria-busy"); }
    if (!saved.length) return;
    load();
    const ok = change(() => {
      if (where === "look") {
        const proj = exactItem(projects, projId);
        if (!proj) return false;
        proj.look = { ...proj.look, [id]: saved[0] };
        return;
      }
      const hit = everyBlock(id);
      if (!hit) return false;
      if (where === "block") { hit.block.image = saved[0]; return; }
      const items = listFor(hit.block);
      if (where === "gallery") items.push(...saved.slice(0, MAX_ITEMS - items.length).map(image => ({ image, alt: "" })));
      else if (items[n]) items[n].image = saved[0];
    }, "The picture was not added. Browser storage is unavailable or full.");
    render();
    if (ok) {
      const again = $("site-editor-pane").querySelector(`[data-pic-input="${CSS.escape(ref)}"]`);
      again?.focus({ preventScroll: true });
      toast(saved.length > 1 ? `${saved.length} pictures added` : "Picture added");
    }
  }
  function clearPicture(ref) {
    const [where, id, n] = ref.split(":"), projId = currentProject()?.id;
    let old = "";
    const swap = value => () => {
      const holder = where === "look" ? exactItem(projects, projId)?.look : where === "item" ? listFor(everyBlock(id)?.block || {})[n] : everyBlock(id)?.block;
      if (!holder) return false;
      const key = where === "look" ? id : "image";
      old ||= holder[key];
      if (value) holder[key] = value; else delete holder[key];
    };
    if (!change(swap(""))) return;
    render();
    toastUndo("Picture removed", () => swap(old)());
  }
  async function addFile(blockId, file) {
    if (!file) return;
    if (!FILE_TYPES.includes(fileExt(file.name))) return toast("Choose a PDF, ZIP, Word, Excel, PowerPoint, audio or picture file.");
    if (file.size > 15 * 1048576) return toast(`This file is ${fileSize(file.size)}. Keep it under 15 MB, or link to it with “A web address”.`);
    let id;
    try { id = await savePic({ blob: file, type: file.type, name: file.name.slice(0, 120), kind: "file" }); }
    catch { return toast("The file was not saved. This browser is out of space or blocks storage."); }
    filePick = "";
    load();
    const ok = change(() => { const hit = everyBlock(blockId); if (!hit) return false; hit.block.to = "file:" + id; hit.block.toName = file.name.slice(0, 200); });
    render();
    if (ok) toast(`${file.name} added, ${fileSize(file.size)}`);
  }

  // The list of a block, ready to be changed. Old projects get their list from the text first.
  function listFor(b) {
    if (!Array.isArray(b.items)) b.items = itemsOf(b).map(x => ({ ...x }));
    return b.items;
  }
  const mirror = b => { b.body = itemsText(b.type, b.items); };

  // Sends one clearly marked entry to the form service, straight from this browser.
  async function sendTest(idx) {
    const proj = currentProject(), pg = currentPage(), b = proj && pg && getEditableBlocks(proj, pg)[idx];
    const to = b && testable(b);
    if (!to) return toast("Connect the form first.");
    const box = $("site-form-test-" + idx), button = box.querySelector("button"), status = box.querySelector("[role=status]");
    const data = new FormData(), blockId = b.id, address = String(b.formAction).trim();
    for (const f of b.fields || LEGACY_FIELDS) {
      if (f.type === "consent") data.set("consent", "Yes");
      else data.set(FIELD_KINDS[f.type].name || askName(f.label, new Set()), { name: "Test entry", email: "test@example.com", contact: "test@example.com", phone: "+10000000000" }[f.type] || "This is a test from OmniSocial");
    }
    data.set("source_project", proj.name);
    data.set("source_page", pg.title);
    if (to.service === "formsubmit") data.set("_subject", "Test entry: " + proj.name);
    button.disabled = true;
    status.textContent = "Sending…";
    let words = "", ok = false;
    try {
      const answer = await fetch(to.post || to.url, { method: "POST", body: data, headers: { Accept: "application/json" }, signal: AbortSignal.timeout(20000) });
      const reply = await answer.json().catch(() => null);
      ok = answer.ok && String(reply?.success) !== "false";
      const why = String(reply?.message || reply?.error || reply?.errors?.[0]?.message || "").slice(0, 160);
      words = ok ? "" : /activat/i.test(why) ? "FormSubmit sent you an activation email. Press the link in it, then test again."
        : `The service did not take it (${answer.status})${why ? ": " + why : "."}`;
    } catch { words = to.service === "other" ? "This service does not answer this app, so the result is unknown. Send one entry from the live page to check." : "No answer. Check the address and your connection."; }
    if (ok) { load(); change(() => { const hit = everyBlock(blockId); if (!hit) return false; hit.block.tested = { to: address, at: new Date().toISOString() }; }); render(); }
    const now = $("site-form-test-" + idx);
    if (!now) return;
    now.querySelector("button").disabled = false;
    if (words) now.querySelector("[role=status]").textContent = words;
    if (now.isConnected && !now.querySelector("button").closest("[hidden]")) now.querySelector("button").focus({ preventScroll: true });
    toast(ok ? "Test entry accepted. Check that it reached you" : "The test entry was not confirmed");
  }

  function paintNextHint(proj, pg) {
    const hint = $("se-next-hint");
    if (!hint) return;
    const next = nextStep(proj, pg);
    const form = pg.mode === "code" ? null : getEditableBlocks(proj, pg).find(b => b.type === "form" && !b.hidden);
    const target = next?.page ? next.page.title || "the next step" : next?.url ? "that address" : "";
    const to = form ? formTarget(form.formAction) : null;
    hint.textContent = pg.mode === "code" ? "Pages with your own code keep the links you wrote."
      : next?.missing ? "That step was removed. Choose another one."
      : next && !next.page && !safeExternalUrl(next.url) ? "Enter a full web address, such as https://wa.me/923001234567."
      : !target ? (form ? "After sending, visitors see the thank-you message of the form." : "The journey ends here. Buttons set to Automatic are left out of the download.")
      : !form ? `Buttons on this step open ${target}.`
      : to.kind === "disabled" ? `After the form is sent, visitors go to ${target}. Connect the form first, under Blocks.`
      : ["email", "whatsapp"].includes(to.kind) ? `Visitors send the form in ${to.kind === "email" ? "their email app" : "WhatsApp"}. A link then takes them to ${target}.`
      : to.service !== "other" ? `After the form is sent, visitors go straight to ${target}.`
      : `This form service shows its own page after sending. ${next.page && safeExternalUrl(proj.domain) ? "Set this as its thank-you address: " + new URL(exportBase(next.page.slug || next.page.title, "page") + ".html", safeExternalUrl(proj.domain).replace(/\/?$/, "/")).href : `Set its thank-you address to the web address of ${target}.`}`;
  }

  // The ZIP library is only needed for this download, so it isn't loaded with the app.
  function loadZipLibrary() {
    if (window.fflate?.zipSync) return Promise.resolve();
    return new Promise(done => {
      const script = document.createElement("script");
      script.src = "vendor/fflate/fflate-0.8.4.min.js";
      script.onload = done;
      script.onerror = () => { script.remove(); done(); };
      document.head.append(script);
    });
  }

  function siteTestCount(value) {
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
  }

  const newPage = (title, slug, seoDesc, blocks, more = {}) => ({ id: uid("pg"), title, slug, seoDesc, mode: "visual", leads: 0, blocks, customHtml: "", customCss: "", customJs: "", ...more });

  function mount() {
    const sec = $("s-sites");
    if (!sec || $("sites-mounted")) return;
    sec.innerHTML = `
      <div id="sites-mounted">
        <div class="pagehead site-head">
          <div>
            <h1 class="pagetitle">Sites & Funnels</h1>
            <p class="sub">Bring people in, guide them step by step, and follow each lead into Contacts.</p>
          </div>
          <details id="site-new-project">
            <summary class="btn">New project</summary>
            <div class="site-project-choices">
              <div><button type="button" class="plain" id="site-new-funnel">+ New funnel</button>
                <p class="hintline">Opt-in, Offer and Thank You, already linked.</p></div>
              <div><button type="button" class="plain" id="site-new-website">+ New website</button>
                <p class="hintline">Start with Home, Services and Contact.</p></div>
              <div id="site-bio-gen-bar"><button type="button" class="plain" id="site-gen-bio-btn">Build Link in Bio</button>
                <p class="hintline" id="site-bio-gen-meta">Use saved links and recent posts on one mobile page.</p>
                <button type="button" class="plain" id="site-open-bio-lib">Edit bio links in Library</button></div>
              <div><label class="plain site-pick" id="site-open-copy"><span>Open a saved project file</span><input type="file" class="sr-only" id="site-open-copy-file" accept=".json,application/json"></label>
                <p class="hintline">A copy you saved with “Save as a file”.</p></div>
            </div>
          </details>
        </div>
        <div class="site-project-toolbar">
          <div class="site-project-picker">
            <label for="site-project-select">Project</label>
            <select id="site-project-select" aria-label="Select site or funnel"></select>
          </div>
          <details id="site-project-menu" class="site-menu">
            <summary class="ghost">Manage</summary>
            <div class="site-menu-list">
              <button type="button" class="plain" id="site-rename-proj">Rename</button>
              <button type="button" class="plain" id="site-duplicate-proj">Duplicate</button>
              <button type="button" class="plain" id="site-show-versions">Saved versions</button>
              <div><button type="button" class="plain" id="site-save-copy">Save as a file</button>
                <p class="hintline">With its pictures. The backup in Settings does not hold them.</p></div>
              <button type="button" class="plain danger-text" id="site-delete-proj">Delete project</button>
            </div>
          </details>
          <div class="mod-tabs nomargin site-views" role="tablist" aria-label="Project views">
            <button type="button" role="tab" id="site-tab-flow" data-site-view="flow" aria-controls="site-view-flow">Flow</button>
            <button type="button" role="tab" id="site-tab-edit" data-site-view="edit" aria-controls="site-view-edit">Edit</button>
            <button type="button" role="tab" id="site-tab-publish" data-site-view="publish" aria-controls="site-view-publish">Publish</button>
          </div>
        </div>
        <p class="mod-notice" id="site-selection-notice" role="status" hidden></p>
        <div class="empty" id="site-empty" hidden><b>No projects yet.</b> Make a funnel to collect leads, a small website, or one page for the link in your bio.
          <div class="row"><button type="button" class="btn" data-site-start="site-new-funnel">New funnel</button><button type="button" class="ghost" data-site-start="site-new-website">New website</button><button type="button" class="ghost" data-site-start="site-gen-bio-btn">Link in Bio</button></div></div>
        <div class="mod-notice" id="site-error-banner" role="alert" hidden></div>
        <div id="site-view-flow" role="tabpanel" aria-labelledby="site-tab-flow"></div>
        <div id="site-view-edit" role="tabpanel" aria-labelledby="site-tab-edit" hidden>
          <div class="site-page-bar">
            <div class="site-project-picker">
              <label for="site-page-select">Page or step</label>
              <select id="site-page-select" aria-label="Select page or funnel step"></select>
            </div>
            <div class="row site-page-actions" role="group" aria-label="Page actions">
              <button type="button" class="ghost small" id="site-add-page">+ Add page / step</button>
              <details class="site-menu" id="site-page-menu"><summary class="ghost small">More</summary>
                <div class="site-menu-list">
                  <button type="button" class="plain" id="site-duplicate-page" disabled>Duplicate page</button>
                  <div id="site-page-order" hidden>
                    <button type="button" class="plain" id="site-move-earlier">Move earlier</button>
                    <button type="button" class="plain" id="site-move-later">Move later</button>
                  </div>
                  <button type="button" class="plain danger-text" id="site-remove-page" disabled>Remove page</button>
                  <p class="hintline" id="site-page-position" role="status"></p>
                </div></details>
            </div>
          </div>
          <div id="site-selected-editor"><a class="plain site-to-preview" href="#site-preview-shell" data-in-page="site-preview-shell">See the preview</a><div class="mod-split">
            <div class="mod-card" id="site-editor-pane" tabindex="-1"></div>
            <div class="site-preview-shell" id="site-preview-shell" tabindex="-1">
              <div class="site-preview-bar">
                <a class="plain site-back-editor" href="#site-editor-pane" data-in-page="site-editor-pane">Back to editor</a>
                <div class="mod-tabs nomargin" role="group" aria-label="Preview size">
                  <button type="button" data-site-vp="mobile" aria-pressed="true">Phone</button>
                  <button type="button" data-site-vp="tablet" aria-pressed="false">Tablet</button>
                  <button type="button" data-site-vp="desktop" aria-pressed="false">Desktop</button>
                </div>
                <span class="mod-badge" id="site-mode-badge" hidden></span>
                <button type="button" class="ghost small" id="site-preview-wide" aria-pressed="false">Large preview</button>
              </div>
              <div class="site-steps" id="site-preview-steps" role="group" aria-label="Show in the preview"></div>
              <div class="site-preview-stage">
                <iframe id="site-preview-frame" class="site-preview-frame" title="Preview of the page" sandbox=""></iframe>
              </div>
              <p class="hintline site-preview-scope" id="site-preview-note" role="status"></p>
              <div class="site-preview-next" id="site-preview-next" hidden></div>
            </div>
          </div></div>
        </div>
        <div id="site-view-publish" role="tabpanel" aria-labelledby="site-tab-publish" hidden>
          <div class="site-publish-grid">
            <section class="mod-card" aria-labelledby="site-check-title">
              <div class="mod-card-head"><h2 id="site-check-title">Is it ready?</h2><span class="mod-badge" id="site-check-count"></span></div>
              <ul class="site-checks" id="site-checklist"></ul>
            </section>
            <section class="mod-card site-online" aria-labelledby="site-download-title">
              <div class="mod-card-head"><h2 id="site-download-title">Put it online</h2></div>
              <p class="hintline">OmniSocial makes the files. They go online at a web host, in three steps.</p>
              <h3>1. Download the files</h3>
              <div class="row site-file-actions" role="group" aria-label="Download">
                <button type="button" class="btn" id="site-download-project">Download project ZIP</button>
                <button type="button" class="ghost" id="site-download-btn">Only this page</button>
              </div>
              <p class="hintline" id="site-download-scope"></p>
              <p class="hintline" id="site-download-state" role="status"></p>
              <h3>2. Upload them to a host</h3>
              <div class="mod-tabs nomargin" id="site-host-tabs" role="group" aria-label="Where you upload">${Object.entries(HOSTS).map(([key, x]) => `<button type="button" data-host="${key}" aria-pressed="false">${x[0]}</button>`).join("")}</div>
              <div class="site-guide" id="site-host-steps"></div>
              <h3>3. Save the web address</h3>
              <form id="site-domain-form" novalidate><label class="flabel" for="site-domain">Web address of your page</label>
                <div class="site-inline"><input id="site-domain" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="offers.yourdomain.com" aria-describedby="site-domain-hint"><button type="submit" class="btn">Save</button></div>
                <p class="hintline" id="site-domain-hint" role="status"></p></form>
              <div class="row" id="site-address-acts" hidden>
                <a class="ghost small" id="site-open-live" target="_blank" rel="noopener">Open</a>
                <button type="button" class="ghost small" data-address="copy">Copy</button>
                <button type="button" class="ghost small" data-address="bio">Add to bio links</button>
                <button type="button" class="ghost small" data-address="post">Use in a post</button>
              </div>
            </section>
            <section class="mod-card" aria-labelledby="site-leads-title">
              <div class="mod-card-head"><h2 id="site-leads-title">Leads into Contacts</h2></div>
              <div class="site-guide" id="site-lead-steps"></div>
              <div class="row"><button type="button" class="ghost" id="site-lead-import">Import leads from CSV</button><button type="button" class="plain" id="site-lead-open">Open Contacts</button></div>
            </section>
            <div class="mod-card" id="site-versions-card"></div>
          </div>
          <details class="composer-tools" id="site-form-review" hidden>
            <summary></summary>
            <p class="hintline">Checks the addresses only. Send a test entry from the form’s own settings to be sure it arrives.</p>
            <ul class="mod-timeline"></ul>
          </details>
          <details class="composer-tools" id="site-practice"><summary>Practice lead count</summary>
            <form id="site-test-lead-form" novalidate>
              <div class="mod-card-head">
                <p class="hintline">Counts a sample entry for this page, to see how numbers look for each version. Nothing is sent and no contact is saved.</p>
                <span class="mod-badge accent" id="site-lead-count">0 tests</span>
              </div>
              <div class="mod-form-grid">
                <div><label class="flabel" for="sl-name">Lead name (optional)</label><input id="sl-name" placeholder="Sample name"></div>
                <div><label class="flabel" for="sl-email">Email</label><input id="sl-email" type="email" placeholder="sara@brand.example"></div>
                <div><label class="flabel" for="sl-phone">WhatsApp / Phone</label><input id="sl-phone" type="tel" placeholder="+92 300 5550101"></div>
                <div><label class="flabel" for="sl-utm-source">Where from (utm_source, optional)</label><input id="sl-utm-source" placeholder="instagram"></div>
                <div><label class="flabel" for="sl-utm-campaign">Campaign (utm_campaign, optional)</label><input id="sl-utm-campaign" placeholder="spring-offer"></div>
              </div>
              <div class="row mt3">
                <button type="submit" class="ghost" id="sl-submit">Count a practice lead</button>
              </div>
              <p class="hintline" id="sl-status" role="status" aria-live="polite"></p>
            </form></details>
        </div>
      </div>
    `;

    const creation = $("site-new-project");
    const finishCreation = () => {
      creation.open = false;
      editTab = "page";
      showView("edit");
      showEditTab("page");
      $("se-proj-name")?.select();
    };
    const menus = [creation, $("site-project-menu"), $("site-page-menu")];
    document.addEventListener("click", event => {
      menus.forEach(menu => { if (menu.open && !menu.contains(event.target)) menu.open = false; });
    });
    menus.forEach(menu => {
      menu.addEventListener("keydown", event => {
        if (event.key !== "Escape" || !menu.open) return;
        event.preventDefault();
        event.stopPropagation();
        menu.open = false;
        menu.querySelector("summary")?.focus();
      });
      if (menu !== creation) menu.addEventListener("click", event => { if (event.target.closest(".site-menu-list button")) menu.open = false; });
    });
    const arrowTabs = (event, list, now, go) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key], at = list.indexOf(now);
      const next = step ? (at + step + list.length) % list.length : event.key === "Home" ? 0 : event.key === "End" ? list.length - 1 : -1;
      if (next < 0) return;
      event.preventDefault();
      go(list[next]);
    };
    sec.querySelector(".site-views").addEventListener("click", event => {
      const tab = event.target.closest("[data-site-view]");
      if (!tab) return;
      view = tab.dataset.siteView;
      render();
    });
    sec.querySelector(".site-views").addEventListener("keydown", event => arrowTabs(event, VIEWS, view, next => { view = next; render(); showView(view, true); }));
    window.OmniFunnelFlow?.bind($("site-view-flow"), flowApi, currentProject);
    $("site-gen-bio-btn").addEventListener("click", () => {
      if (generateLinkInBio()) finishCreation();
    });
    $("site-open-bio-lib").addEventListener("click", () => {
      if (typeof openSection === "function") openSection("library");
      if (typeof showLibTab === "function") showLibTab("bio");
      const input=$("bio-name");
      if (!input?.closest("#s-library.active")) return;
      const form=input.closest("details");
      if (form) form.open=true;
      input.focus();
    });

    $("site-new-website").addEventListener("click", () => {
      if (addProject({ name: "Website " + (projects.length + 1), kind: "website", pages: [
        newPage("Home", "home", "", [BLOCK_DEFAULTS.hero(), BLOCK_DEFAULTS.features(), BLOCK_DEFAULTS.proof(), BLOCK_DEFAULTS.cta()]),
        newPage("Services", "services", "", [BLOCK_DEFAULTS.pricing(), BLOCK_DEFAULTS.faq()]),
        newPage("Contact", "contact", "", [BLOCK_DEFAULTS.form()])
      ] }, { view: "edit", fresh: true, message: "Created a new website" })) finishCreation();
    });

    $("site-new-funnel").addEventListener("click", () => {
      if (addProject({ name: "Offer funnel " + (projects.length + 1), kind: "funnel", pages: [
        newPage("Opt-in", "opt-in", "", [BLOCK_DEFAULTS.hero(), BLOCK_DEFAULTS.form()]),
        newPage("Offer", "offer", "", [BLOCK_DEFAULTS.pricing(), BLOCK_DEFAULTS.proof()]),
        newPage("Thank You", "thank-you", "", [{ id: uid("b"), type: "hero", heading: "Thanks, we have your details", body: "We’ll reply within one business day. Want to talk sooner? Send us a message.", cta: "Message us" }])
      ] }, { view: "edit", fresh: true, message: "Created a 3-step funnel" })) finishCreation();
    });

    $("site-empty").addEventListener("click", event => {
      const start = event.target.closest("[data-site-start]");
      if (start) $(start.dataset.siteStart).click();
    });

    $("site-project-select").addEventListener("change", e => {
      const p = exactItem(projects, e.target.value);
      if (!p) return;
      activeProjId = p.id; activePageId = p.pages[0]?.id || "";
      abCompare = false; openBlock = "";
      rememberSelection(); render();
    });
    $("site-page-select").addEventListener("change", e => {
      if (!exactItem(currentProject()?.pages || [], e.target.value)) return;
      activePageId = e.target.value; openBlock = ""; rememberSelection(); render();
    });

    $("site-form-review").addEventListener("click", e => {
      const edit = e.target.closest("[data-form-page]");
      if (!edit) return;
      const page = currentProject()?.pages[Number(edit.dataset.formPage)];
      if (!page) return;
      try {
        if (localStorage.getItem(KEY) !== siteSnapshot) return toast("Sites changed in another tab. Reload before editing.");
      } catch { return toast("Browser storage is unavailable. Copy your changes before reloading."); }
      goTo("edit", page.id, `[data-dest="${Number(edit.dataset.formBlock)}"]`);
    });

    /* ---- Project actions ---- */
    $("site-rename-proj").addEventListener("click", async () => {
      const proj = currentProject();
      if (!proj || typeof askPrompt !== "function") return;
      const name = await askPrompt("Project name", proj.name);
      if (name === null || !String(name).trim() || String(name).trim() === proj.name) return;
      const id = proj.id, was = proj.name, now = String(name).trim().slice(0, 160);
      load();
      if (!change(() => { const p = exactItem(projects, id); if (!p) return false; p.name = now; }, "The new name was not saved. Browser storage is unavailable or full.")) return;
      window.OmniContacts?.renameFunnel?.({ id, name: now }, was);
      render(); toast("Renamed to " + now);
    });

    $("site-duplicate-proj").addEventListener("click", () => {
      const proj = currentProject();
      if (!proj) return;
      if ($("site-form-review").dataset.unsaved) return toast("Copy your unsaved edits before duplicating this project.");
      const copy = JSON.parse(JSON.stringify(proj)), ids = new Map(copy.pages.map(pg => [pg.id, uid("pg")]));
      const point = value => String(value || "").replace(/^(step:|page:)(.+)$/, (all, kind, id) => kind + (ids.get(id) || id));
      const fresh = blocks => cloneBlocks(blocks).map(b => { if (b.to) b.to = point(b.to); delete b.tested; return b; });
      copy.pages.forEach(pg => {
        pg.id = ids.get(pg.id); pg.leads = 0; pg.blocks = fresh(pg.blocks);
        if (pg.next) pg.next = point(pg.next);
        if (pg.ab) { pg.ab.leads = { A: 0, B: 0 }; if (pg.ab.variantB) pg.ab.variantB = fresh(pg.ab.variantB); }
      });
      const forms = copy.pages.some(pg => pg.blocks.some(b => b.type === "form" && b.formAction));
      addProject({ ...copy, name: proj.name.slice(0, 150) + " (copy)", domain: "", versions: [], exported: null }, {
        message: "Project duplicated." + (forms ? " Its forms send to the same place. Change that if this is for someone else." : "") });
    });

    $("site-show-versions").addEventListener("click", () => {
      view = "publish"; render();
      $("site-versions-card").scrollIntoView({ block: "center" });
      $("site-publish-btn")?.focus({ preventScroll: true });
    });

    $("site-delete-proj").addEventListener("click", async () => {
      const proj = currentProject();
      if (!proj) return;
      const id = proj.id, openedOn = siteSnapshot;
      const ok = typeof askConfirm === "function"
        ? await askConfirm(`Delete "${proj.name || "this project"}" and its saved versions? You can undo this right after.`, { safeDefault: true, okLabel: "Delete project" })
        : true;
      if (!ok || currentProject()?.id !== id) return;
      if (openedOn !== siteSnapshot) return toast("This project changed while you were deciding. Check it before deleting.");
      const at = projects.findIndex(p => p.id === id), kept = JSON.parse(JSON.stringify(projects[at])), page = activePageId;
      if (!change(() => {
        projects.splice(at, 1);
        const next = projects[Math.min(at, projects.length - 1)];
        activeProjId = next?.id || ""; activePageId = next?.pages[0]?.id || "";
      }, "Project was not deleted. Browser storage is unavailable or full.")) return;
      abCompare = false; openBlock = "";
      if (projects.length) rememberSelection(); else { selectionPinned = false; try { sessionStorage.removeItem(SELECTION_KEY); } catch {} }
      render();
      toastUndo(`“${kept.name}” deleted.`, () => {
        if (exactItem(projects, kept.id) || projects.length >= MAX_PROJECTS) return false;
        projects.splice(Math.min(at, projects.length), 0, kept);
        activeProjId = kept.id; activePageId = page;
      });
    });

    // A project file holds the pictures too. The normal backup holds only the project text.
    $("site-save-copy").addEventListener("click", async () => {
      const proj = currentProject();
      if (!proj) return;
      const ids = picIds(proj);
      await loadPics(ids);
      const files = {};
      for (const id of ids) { const p = pics.get(id); if (p) files[id] = { name: p.name || "", kind: p.kind || "image", type: p.type || "", w: p.w || 0, h: p.h || 0, data: await dataUrl(p.blob) }; }
      saveFile(new Blob([JSON.stringify({ app: "omnisocial-site", version: 1, project: proj, files })], { type: "application/json" }), exportBase(proj.name, "project") + ".omnisocial-site.json");
      const lost = ids.filter(id => !pics.has(id)).length;
      toast("Project saved as a file" + (lost ? `. ${lost} picture${word(lost)} could not be included.` : ""));
    });
    $("site-open-copy-file").addEventListener("change", async e => {
      const file = e.target.files[0];
      e.target.value = "";
      creation.open = false;
      if (!file) return;
      if (file.size > 80 * 1048576) return toast("This file is over 80 MB, which is too large for a project file.");
      let data = null;
      try { data = JSON.parse(await file.text()); } catch { /* Not JSON: handled below. */ }
      if (data?.app !== "omnisocial-site" || !data.project) return toast("This is not a project file from OmniSocial.");
      if (!hasProjectRoom()) return;
      let textual = JSON.stringify(data.project), failed = 0;
      for (const [id, f] of Object.entries(data.files || {}).slice(0, 400)) {
        if (!PIC_ID.test(id) || !f || typeof f !== "object") continue;
        const parts = /^data:([\w.+/-]*);base64,([A-Za-z0-9+/=]+)$/.exec(String(f.data || ""));
        const kind = f.kind === "file" ? "file" : "image", type = String(parts?.[1] || "");
        if (!parts || (kind === "image" && !/^image\/(png|jpeg|webp|gif)$/.test(type)) || (kind === "file" && !FILE_TYPES.includes(fileExt(f.name)))) { failed++; continue; }
        try {
          const blob = new Blob([Uint8Array.from(atob(parts[2]), c => c.charCodeAt(0))], { type });
          const fresh = await savePic({ blob, type, kind, name: text(f.name, 120), w: Number(f.w) || 0, h: Number(f.h) || 0 });
          textual = textual.replaceAll(id, fresh);
        } catch { failed++; }
      }
      load();
      addProject(JSON.parse(textual), { view: "edit", message: "Project opened" + (failed ? `. ${failed} picture${word(failed)} could not be read.` : "") }) || toast("This project file could not be opened.");
    });

    /* ---- Page actions ---- */
    $("site-add-page").addEventListener("click", () => {
      const proj = currentProject();
      if (!proj) return;
      if (proj.pages.length >= MAX_PAGES) return toast(`This project can hold ${MAX_PAGES} pages or steps. Start another project to add more.`);
      let n = proj.pages.length + 1;
      const prefix = proj.kind === "funnel" ? "step-" : "page-";
      const usedSlugs = new Set(proj.pages.map(page => String(page.slug || "").trim().toLowerCase()));
      while (usedSlugs.has(prefix + n)) n++;
      const pg = newPage((proj.kind === "funnel" ? "Step " : "Page ") + n, prefix + n, "", [BLOCK_DEFAULTS.hero()]);
      const prevPageId = activePageId;
      proj.pages.push(pg); activePageId = pg.id;
      if (!save()) {
        proj.pages.pop();
        activePageId = prevPageId;
        return toast(siteSaveError("Could not save the new page. Browser storage is unavailable or full."));
      }
      view = "edit"; editTab = "page"; openBlock = "";
      rememberSelection(); render(); toast("Added " + pg.title);
      $("se-page-title")?.select();
    });

    $("site-duplicate-page").addEventListener("click", () => {
      const proj = currentProject(), source = currentPage();
      if (!proj || !source || proj.pages.length >= MAX_PAGES) return;
      const kind = proj.kind === "funnel" ? "step" : "page";
      if ($("site-form-review").dataset.unsaved) return toast(`Copy your unsaved edits before duplicating this ${kind}.`);
      const used = new Set(proj.pages.map(page => exportBase(page.slug || page.title, "page")));
      const base = exportBase(source.slug || source.title, kind).slice(0, 52);
      let slug = base + "-copy";
      for (let n = 2; used.has(slug); n++) slug = base + "-copy-" + n;
      const freshId = prefix => prefix + Array.from(crypto.getRandomValues(new Uint32Array(3)),
        n => n.toString(16).padStart(8, "0")).join("");
      const copyBlocks = blocks => JSON.parse(JSON.stringify(blocks)).map(({ tested, ...block }) => ({ ...block, id: freshId("b") }));
      const copy = { ...source, id: freshId("pg"), title: (source.title || "Untitled").slice(0,153) + " (copy)",
        slug, leads: 0, blocks: copyBlocks(source.blocks) };
      if (source.ab) copy.ab = { ...source.ab, notes: { ...source.ab.notes },
        variantB: Array.isArray(source.ab.variantB) ? copyBlocks(source.ab.variantB) : null, leads: { A: 0, B: 0 } };
      const pos = proj.pages.indexOf(source) + 1;
      if (!change(() => { proj.pages.splice(pos, 0, copy); activePageId = copy.id; }, `Could not duplicate this ${kind}. Browser storage is unavailable or full.`)) return;
      abCompare = false; openBlock = "";
      rememberSelection();
      render();
      $("site-page-select").focus({preventScroll:true});
      const hasForms = [copy.blocks,copy.ab?.variantB || []].some(blocks => blocks.some(block => block.type === "form" && block.formAction));
      toast((kind === "step" ? "Step" : "Page") + " duplicated." +
        (copy.mode === "code" ? " Review your own links and forms before downloading." : hasForms ? " Its form sends to the same place." : ""));
    });

    $("site-remove-page").addEventListener("click", () => {
      const proj = currentProject(), pg = currentPage();
      if (!proj || !pg || proj.pages.length < 2) return;
      const kind = proj.kind === "funnel" ? "step" : "page";
      if ($("site-form-review").dataset.unsaved) return toast("Copy your unsaved edits before removing this " + kind + ".");
      const projId = proj.id, index = proj.pages.indexOf(pg), kept = JSON.parse(JSON.stringify(pg));
      if (!change(() => { proj.pages.splice(index, 1); activePageId = proj.pages[Math.min(index, proj.pages.length - 1)].id; },
        "This " + kind + " was not removed. Browser storage is unavailable or full.")) return;
      abCompare = false; openBlock = "";
      rememberSelection();
      render();
      $("site-page-select").focus();
      toastUndo(`“${kept.title || "Untitled"}” removed.`, () => {
        const back = exactItem(projects, projId);
        if (!back || back.pages.length >= MAX_PAGES || exactItem(back.pages, kept.id)) return false;
        back.pages.splice(Math.min(index, back.pages.length), 0, kept);
        activeProjId = projId; activePageId = kept.id;
      });
    });

    function moveSelectedPage(offset) {
      const proj = currentProject(), pg = currentPage();
      if (!proj || !pg || $("site-form-review").dataset.unsaved) return toast("Copy unsaved edits before changing the page order.");
      const index = proj.pages.indexOf(pg), next = index + offset;
      if (index < 0 || next < 0 || next >= proj.pages.length) return;
      const swap = () => { const p = exactItem(projects, proj.id); if (!p) return false; [p.pages[index], p.pages[next]] = [p.pages[next], p.pages[index]]; };
      if (!change(swap, "Could not save the page order. Browser storage is unavailable or full.")) return;
      rememberSelection(); render();
      $("site-page-select").focus();
      const first = currentProject().pages[0].title || "Untitled";
      if (!index || !next) toastUndo(`${first} is now the first ${proj.kind === "funnel" ? "step" : "page"}.`, swap); else toast("Order saved");
    }
    $("site-move-earlier").addEventListener("click", () => moveSelectedPage(-1));
    $("site-move-later").addEventListener("click", () => moveSelectedPage(1));

    /* ---- Versions ---- */
    const makeVersion = (proj, note) => {
      const versions = proj.versions || [];
      const lastNumber = versions.reduce((max, v) => Number.isSafeInteger(v.num) ? Math.max(max, v.num) : max, 0);
      const ver = {
        id: uid("v"),
        num: lastNumber + 1,
        at: new Date().toISOString(),
        note,
        snapshot: {
          name: proj.name || "",
          domain: proj.domain || "",
          pages: JSON.parse(JSON.stringify(proj.pages))
        }
      };
      Object.assign(ver.snapshot, { accent: proj.accent, look: JSON.parse(JSON.stringify(proj.look || {})) });
      proj.versions = [ver, ...versions].slice(0, 20);
      return ver;
    };
    $("site-versions-card").addEventListener("submit", e => {
      e.preventDefault();
      const proj = currentProject();
      if (!proj) return;
      const pageWord = proj.pages.length === 1 ? "page" : "pages", note = $("site-version-note").value.trim().slice(0, 200);
      let ver;
      if (!change(() => { ver = makeVersion(proj, note || proj.pages.length + " " + pageWord); }, "Version not saved. Browser storage is unavailable or full.")) return;
      render();
      $("site-publish-btn").focus();
      toast("Saved version v" + ver.num + " in this browser. You can restore it anytime.");
    });

    /* ---- Downloads ---- */
    const showSiteErr = msg => {
      const errBox = $("site-error-banner");
      errBox.textContent = msg; errBox.hidden = !msg;
      if (msg) toast(msg);
    };
    $("site-download-btn").addEventListener("click", async () => {
      if (!selectedExportAvailable()) return;
      const proj = currentProject(), pg = currentPage();
      if (!proj || !pg) return;
      showSiteErr("");
      try {
        const kit = await exportKit(proj, [pg], true);
        const html = compilePageHtml(proj, pg, true, null, kit);
        const filename = exportBase(pg.slug || pg.title, "page") + (getActiveVariant(proj, pg) === "B" ? "-version-b" : "") + ".html";
        saveFile(new Blob([html], { type: "text/html;charset=utf-8" }), filename);
        toast("Downloaded " + filename);
      } catch { showSiteErr("The page could not be made. Reload and try again. Your work is safe."); }
    });

    $("site-download-project").addEventListener("click", async () => {
      await loadZipLibrary();
      if (!selectedExportAvailable() || !currentPage()) return;
      const proj = currentProject(), projId = proj.id;
      showSiteErr("");
      if (typeof window.fflate?.zipSync !== "function") {
        return showSiteErr("ZIP download is not available right now. Reload, or use “Only this page”.");
      }
      if (new Set(proj.pages.map(pg => pg.id)).size !== proj.pages.length) {
        return showSiteErr("Two pages of this project share one id, so they can’t be linked. Duplicate the project and download the copy.");
      }
      const rootEl = $("sites-mounted");
      rootEl?.setAttribute("aria-busy", "true");
      try {
        const filenames = new Map(), used = new Set(["index.html"]);
        proj.pages.forEach((pg, index) => {
          if (!index) return filenames.set(pg.id, "index.html");
          let base = exportBase(pg.slug || pg.title, "page");
          if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(base)) base = "page-" + base;
          let name = base + ".html";
          for (let suffix = 2; used.has(name); suffix++) name = base + "-" + suffix + ".html";
          used.add(name);
          filenames.set(pg.id, name);
        });
        const kit = await exportKit(proj, proj.pages, false), encoder = new TextEncoder(), entries = Object.create(null);
        let bytes = 0;
        for (const pg of proj.pages) {
          const data = encoder.encode(compilePageHtml(proj, pg, true, filenames, kit));
          bytes += data.byteLength;
          entries[filenames.get(pg.id)] = [data, { level: 6 }];
        }
        for (const f of kit.files) {
          const data = new Uint8Array(await f.blob.arrayBuffer());
          bytes += data.byteLength;
          entries[f.path] = [data, { level: 0 }];
        }
        if (bytes > 80 * 1048576) return showSiteErr(`This project is ${fileSize(bytes)}, and a ZIP can hold 80 MB. Use smaller files, or link to large ones.`);
        entries["README.txt"] = [encoder.encode([
          proj.name, "",
          "1. Unpack this ZIP. Keep all files and folders together.",
          "2. Open index.html on your computer to look at the first page.",
          "3. Upload everything to your web host. The Publish tab in OmniSocial has the steps for Netlify, cPanel and other hosts.",
          "4. Open the live address and send the form once yourself, to see that the entry arrives.",
          "", "Good to know",
          "- Links shared from OmniSocial carry utm_source and utm_campaign. The pages pass them on from step to step and send them with the form.",
          "- Each step is the version that was in use when you downloaded it.",
          "- To bring leads into Contacts, export a CSV from your form service and import it in the Publish or Flow tab.",
          "", "Pages", ...proj.pages.map(pg => filenames.get(pg.id) + ": " + pg.title)
        ].join("\r\n")), { level: 6 }];
        const zip = window.fflate.zipSync(entries);
        saveFile(new Blob([zip], { type: "application/zip" }), exportBase(proj.name, "site") + ".zip");
        const mark = markOf(proj);
        change(() => { const p = exactItem(projects, projId); if (!p) return false; p.exported = { at: new Date().toISOString(), sig: mark }; });
        renderPublish(currentProject(), currentPage());
        const open = projectChecks(currentProject()).filter(c => c.problems.length && !["domain", "seo"].includes(c.id)).map(c => c.label.toLowerCase());
        toast("Project ZIP downloaded." + (open.length ? ` Still open on the list: ${open.join(", ")}.` : " Unpack it and start with index.html."));
      } catch {
        showSiteErr("The project ZIP couldn’t be created. Your drafts weren’t changed.");
      } finally {
        rootEl?.removeAttribute("aria-busy");
      }
    });

    $("site-host-tabs").addEventListener("click", e => {
      const b = e.target.closest("[data-host]");
      if (!b) return;
      hostTab = b.dataset.host;
      renderPublish(currentProject(), currentPage());
    });
    $("site-domain").addEventListener("change", e => {
      const value = e.target.value.trim();
      if (/^https?:/.test(safeExternalUrl(value)) && value !== currentProject()?.domain && saveDomain(value)) toast("Web address saved");
    });
    $("site-domain-form").addEventListener("submit", e => {
      e.preventDefault();
      const input = $("site-domain"), value = input.value.trim();
      if (value && !/^https?:/.test(safeExternalUrl(value))) {
        $("site-domain-hint").textContent = "This does not look like a web address. Try offers.yourdomain.com.";
        return input.focus();
      }
      if (saveDomain(value)) toast(value ? "Web address saved" : "Web address removed");
    });
    $("site-address-acts").addEventListener("click", e => {
      const act = e.target.closest("[data-address]")?.dataset.address, proj = currentProject(), url = proj && safeExternalUrl(proj.domain);
      if (!act || !url) return;
      if (act === "copy") return copyText(url, "Address copied");
      // Same tags as the share links in Flow, so both count as one link.
      const link = new URL(url);
      link.searchParams.set("utm_source", act === "bio" ? "bio-link" : "post");
      link.searchParams.set("utm_medium", "social");
      link.searchParams.set("utm_campaign", exportBase(proj.name, "funnel"));
      if (act === "post") addLinkToPost(link.href); else addBioLink(proj.name, link.href);
    });
    $("site-lead-import").addEventListener("click", () => { const input = $("ff-import-file"); if (input) input.click(); else { view = "flow"; render(); } });
    $("site-lead-open").addEventListener("click", () => {
      const proj = currentProject();
      if (proj && window.OmniContacts?.showFunnel) window.OmniContacts.showFunnel(proj.id, ""); else if (typeof openSection === "function") openSection("contacts");
    });

    /* ---- Editor clicks ---- */
    const here = () => { const proj = currentProject(), pg = currentPage(); return proj && pg ? { proj, pg, blocks: getEditableBlocks(proj, pg) } : null; };
    // Saves a change to the blocks of this page, draws everything again and puts the focus back.
    const editBlocks = (run, failed, focus) => {
      const now = here();
      if (!now) return false;
      if ($("site-form-review").dataset.unsaved) { toast("Your last edits are not saved yet. Free up browser storage first."); return false; }
      if (!change(() => run(now.blocks, now), failed)) return false;
      render();
      const el = focus && $("site-editor-pane").querySelector(focus);
      if (el) { reveal(el); el.focus({ preventScroll: true }); }
      return true;
    };
    const moveIn = (list, from, to) => { const [x] = list.splice(from, 1); list.splice(to, 0, x); };

    sec.addEventListener("click", e => {
      if (e.target.closest("#se-ai-copy")) {
        const proj = currentProject(), pg = currentPage(), ask = $("se-ai-prompt").value.trim();
        if (!ask) { $("se-ai-prompt").focus(); return toast("Describe the page you want first"); }
        const next = nextStep(proj, pg);
        return copyText(`Write one web page section for "${pg.title}" in the project "${proj.name}".\n\nWhat I want: ${ask}\n\nRules:\n- Return two parts: HTML for inside <body>, then CSS. No frameworks and no external files.\n- Mobile first, readable at 360px wide, buttons at least 44px tall.\n- Accent colour ${proj.accent}.\n- Do not invent prices, reviews or results. Leave a clear placeholder where you need a fact from me.${next?.page ? `\n- The main button links to the next step, "${next.page.title}".` : ""}`, "Request copied. Paste it into your AI chat");
      }
      const fix = e.target.closest("[data-site-fix]");
      if (fix) return goTo(fix.dataset.siteFix, fix.dataset.fixPage, fix.dataset.fixFocus);
      const vpBtn = e.target.closest("[data-site-vp]");
      if (vpBtn) { viewport = vpBtn.dataset.siteVp; return paintPreview(); }
      if (e.target.closest("#site-preview-wide")) {
        const wide = $("site-view-edit").classList.toggle("is-wide"), b = $("site-preview-wide");
        b.setAttribute("aria-pressed", String(wide));
        b.textContent = wide ? "Show the editor" : "Large preview";
        return fitPreview();
      }
      const chip = e.target.closest("[data-preview-page]");
      if (chip) { const id = chip.dataset.previewPage; choosePage(id); return $("site-preview-steps").querySelector(`[data-preview-page="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }); }
      const tabBtn = e.target.closest("[data-se-tab]");
      if (tabBtn) { showEditTab(tabBtn.dataset.seTab, tabBtn.getAttribute("role") !== "tab"); return; }
      const modeBtn = e.target.closest("[data-site-mode]");
      if (modeBtn) {
        const pg = currentPage(); if (!pg) return;
        if (!change(() => { currentPage().mode = modeBtn.dataset.siteMode === "code" ? "code" : "visual"; }, "Mode change was not saved. Browser storage is unavailable or full.")) return;
        render();
        $("site-editor-pane").querySelector(`[data-site-mode="${modeBtn.dataset.siteMode}"]`)?.focus({ preventScroll: true });
        return;
      }
      const abSel = e.target.closest("[data-ab-select]");
      if (abSel) {
        const now = here();
        if (!now || now.proj.kind !== "funnel") return;
        const nextVar = abSel.dataset.abSelect === "B" ? "B" : "A";
        let createdB = false;
        if (!change(() => {
          const ab = ensureAb(currentPage());
          if (nextVar === "B" && !Array.isArray(ab.variantB)) { ab.variantB = cloneBlocks(currentPage().blocks); createdB = true; }
          ab.active = nextVar;
        }, "Version change was not saved. Browser storage is unavailable or full.")) return;
        openBlock = "";
        if (createdB) { editTab = "blocks"; toast("Version B made from version A. Change what you want to try."); }
        render();
        return;
      }
      if (e.target.closest("[data-ab-clone]")) {
        const now = here();
        if (!now || now.proj.kind !== "funnel") return;
        const old = JSON.parse(JSON.stringify(now.pg.ab?.variantB || null)), pageId = now.pg.id, projId = now.proj.id;
        if (!change(() => { const ab = ensureAb(currentPage()); ab.variantB = cloneBlocks(currentPage().blocks); ab.active = "B"; }, "Could not save version B. Browser storage is unavailable or full.")) return;
        abCompare = true;
        render();
        toastUndo("Version B now starts as a copy of A.", () => { const pg = exactItem(exactItem(projects, projId)?.pages || [], pageId); if (!pg?.ab) return false; pg.ab.variantB = old; });
        return;
      }
      if (e.target.closest("[data-ab-compare]")) { abCompare = !abCompare; render(); $("site-editor-pane").querySelector("[data-ab-compare]")?.focus({ preventScroll: true }); return; }
      if (e.target.closest("[data-ab-promote]")) {
        const now = here();
        if (!now || now.proj.kind !== "funnel" || !Array.isArray(now.pg.ab?.variantB)) return;
        const old = JSON.parse(JSON.stringify(now.pg.blocks)), used = now.pg.ab.active, pageId = now.pg.id, projId = now.proj.id;
        if (!change(() => { const pg = currentPage(); pg.blocks = cloneBlocks(pg.ab.variantB); pg.ab.active = "A"; }, "Could not keep version B. Browser storage is unavailable or full.")) return;
        render();
        toastUndo("Version B is now version A.", () => { const pg = exactItem(exactItem(projects, projId)?.pages || [], pageId); if (!pg) return false; pg.blocks = old; if (pg.ab) pg.ab.active = used; });
        return;
      }
      const opener = e.target.closest("[data-blk-open]");
      if (opener) return showBlock(opener.dataset.blkOpen === openBlock ? "" : opener.dataset.blkOpen);
      const addBlk = e.target.closest("[data-add-block]");
      if (addBlk) {
        const factory = Object.hasOwn(BLOCK_DEFAULTS, addBlk.dataset.addBlock) && BLOCK_DEFAULTS[addBlk.dataset.addBlock], now = here();
        if (!factory || !now) return;
        if (now.blocks.length >= MAX_BLOCKS) return toast(`This page can hold ${MAX_BLOCKS} blocks. Remove a block to add another.`);
        const block = factory();
        if (!change(() => { getEditableBlocks(currentProject(), currentPage()).push(block); }, "Could not add the block. Browser storage is unavailable or full.")) return;
        openBlock = block.id; editTab = "blocks";
        render();
        scrollPreviewTo(block.id);
        const card = $("site-editor-pane").querySelector(`.site-blk[data-id="${CSS.escape(block.id)}"]`);
        card?.querySelector(".site-blk-body :is(input, textarea, select)")?.focus({ preventScroll: true });
        card?.scrollIntoView({ block: "start" });
        return;
      }
      const mvBlk = e.target.closest("[data-blk-move]");
      if (mvBlk) {
        const [i, d] = mvBlk.dataset.blkMove.split(":").map(Number);
        editBlocks(blocks => { if (!blocks[i] || !blocks[i + d]) return false; moveIn(blocks, i, i + d); }, "Could not reorder blocks. Browser storage is unavailable or full.", `[data-blk-move="${i + d}:${d}"]:not(:disabled), [data-blk-open="${CSS.escape(here()?.blocks[i]?.id || "")}"]`);
        return;
      }
      const copyBlk = e.target.closest("[data-blk-copy]");
      if (copyBlk) {
        const i = Number(copyBlk.dataset.blkCopy), now = here();
        if (!now?.blocks[i]) return;
        if (now.blocks.length >= MAX_BLOCKS) return toast(`This page can hold ${MAX_BLOCKS} blocks. Remove a block to add another.`);
        const [copy] = cloneBlocks([now.blocks[i]]);
        delete copy.tested;
        openBlock = copy.id;
        if (editBlocks(blocks => { blocks.splice(i + 1, 0, copy); }, "Could not duplicate the block. Browser storage is unavailable or full.", `[data-blk-open="${CSS.escape(copy.id)}"]`)) { scrollPreviewTo(copy.id); toast(BLOCK_LABELS[copy.type] + " duplicated"); }
        return;
      }
      const hideBlk = e.target.closest("[data-blk-hide]");
      if (hideBlk) {
        const i = Number(hideBlk.dataset.blkHide);
        let hidden = false;
        if (editBlocks(blocks => { const b = blocks[i]; if (!b) return false; if (b.hidden) delete b.hidden; else b.hidden = hidden = true; }, "", `[data-blk-hide="${i}"]`)) toast(hidden ? "Hidden from the page. Your text is kept." : "Shown on the page again");
        return;
      }
      const delBlk = e.target.closest("[data-blk-del]");
      if (delBlk) {
        const idx = Number(delBlk.dataset.blkDel), now = here(), removed = now && JSON.parse(JSON.stringify(now.blocks[idx] || null));
        if (!removed) return;
        const [projId, pageId, variant] = [now.proj.id, now.pg.id, getActiveVariant(now.proj, now.pg)];
        openBlock = "";
        if (!editBlocks(blocks => { blocks.splice(idx, 1); }, "Could not delete block. Browser storage is unavailable or full.", `[data-blk="${Math.min(idx, now.blocks.length - 2)}"] [data-blk-open], .site-add summary`)) return;
        toastUndo(BLOCK_LABELS[removed.type] + " removed", () => {
          const pg = exactItem(exactItem(projects, projId)?.pages || [], pageId), list = variant === "B" ? pg?.ab?.variantB : pg?.blocks;
          if (!list || list.length >= MAX_BLOCKS) return false;
          list.splice(Math.min(idx, list.length), 0, removed);
          activeProjId = projId; activePageId = pageId; openBlock = removed.id;
        });
        return;
      }
      const itemAct = e.target.closest("[data-item-act]");
      if (itemAct) {
        const act = itemAct.dataset.itemAct, [i, n] = itemAct.dataset.at.split(":").map(Number), now = here(), b = now?.blocks[i];
        if (!b) return;
        const blank = { features: { title: "" }, faq: { title: "", text: "" }, proof: { text: "", name: "", role: "" }, pricing: { title: "", price: "", note: "per month", text: "" } }[b.type];
        const old = JSON.parse(JSON.stringify(itemsOf(b))), blockId = b.id;
        const to = act === "up" ? n - 1 : act === "down" ? n + 1 : n;
        const focus = act === "del" ? `[data-item="${i}:${Math.max(0, n - 1)}"], [data-item-act="add"][data-at^="${i}:"]` : act === "add" ? `[data-item="${i}:${n}"]` : `[data-item-act="${act}"][data-at="${i}:${to}"]:not(:disabled), [data-item="${i}:${to}"]`;
        if (!editBlocks(blocks => {
          const list = listFor(blocks[i]);
          if (act === "add") { if (list.length >= MAX_ITEMS || !blank) return false; list.push({ ...blank }); }
          else if (act === "del") list.splice(n, 1);
          else { if (!list[to]) return false; moveIn(list, n, to); }
          mirror(blocks[i]);
        }, "", focus)) return;
        if (act === "del") toastUndo(ITEM_WORDS[b.type][0] + " removed", () => { const hit = everyBlock(blockId); if (!hit) return false; hit.block.items = old; mirror(hit.block); });
        return;
      }
      const ffAct = e.target.closest("[data-ff-act]");
      if (ffAct) {
        const act = ffAct.dataset.ffAct, [i, n] = ffAct.dataset.at.split(":").map(Number), now = here(), b = now?.blocks[i];
        if (!b) return;
        const old = JSON.parse(JSON.stringify(b.fields || LEGACY_FIELDS)), blockId = b.id, to = act === "up" ? n - 1 : n + 1;
        if (!editBlocks(blocks => {
          const list = old.map(f => ({ ...f }));
          if (act === "del") { if (list.length < 2) return false; list.splice(n, 1); } else { if (!list[to]) return false; moveIn(list, n, to); }
          blocks[i].fields = list;
        }, "", act === "del" ? `[data-ff="${i}:${Math.max(0, n - 1)}"]` : `[data-ff-act="${act}"][data-at="${i}:${to}"]:not(:disabled), [data-ff="${i}:${to}"]`)) return;
        if (act === "del") toastUndo(`“${old[n].label}” removed from the form`, () => { const hit = everyBlock(blockId); if (!hit) return false; hit.block.fields = old; });
        return;
      }
      const test = e.target.closest("[data-form-test]");
      if (test) return void sendTest(Number(test.dataset.formTest));
      const clear = e.target.closest("[data-pic-clear]");
      if (clear) return clearPicture(clear.dataset.picClear);
      const accent = e.target.closest("[data-accent]");
      if (accent) return setLook(p => { p.accent = accent.dataset.accent; }, `[data-accent="${accent.dataset.accent}"]`);
      const lookBtn = e.target.closest("[data-look]");
      if (lookBtn) {
        const { look: key, value } = lookBtn.dataset;
        return setLook(p => { p.look = { ...p.look }; if (!value || (key === "font" && value === "clean")) delete p.look[key]; else p.look[key] = value; }, `[data-look="${key}"][data-value="${value}"]`);
      }
      const verDel = e.target.closest("[data-ver-del]");
      if (verDel) {
        const proj = currentProject(), at = (proj?.versions || []).findIndex(v => v.id === verDel.dataset.verDel);
        if (at < 0) return;
        const kept = JSON.parse(JSON.stringify(proj.versions[at])), id = proj.id;
        if (!change(() => { currentProject().versions.splice(at, 1); })) return;
        render(); $("site-publish-btn").focus();
        toastUndo(`Version v${kept.num} removed`, () => { const p = exactItem(projects, id); if (!p) return false; p.versions.splice(Math.min(at, p.versions.length), 0, kept); });
        return;
      }
      const restoreBtn = e.target.closest("[data-ver-restore]");
      if (restoreBtn) {
        const proj = currentProject(); if (!proj) return;
        const ver = (proj.versions || []).find(v => v.id === restoreBtn.dataset.verRestore);
        if (!ver) return;
        const snapPages = Array.isArray(ver.snapshot) ? ver.snapshot : ver.snapshot?.pages;
        if (!Array.isArray(snapPages) || !snapPages.length) {
          return toast("This version has no pages to bring back.");
        }
        const id = proj.id, was = JSON.parse(JSON.stringify({ name: proj.name, domain: proj.domain, accent: proj.accent, look: proj.look || {}, pages: proj.pages }));
        const put = from => {
          const p = exactItem(projects, id);
          if (!p) return false;
          p.pages = JSON.parse(JSON.stringify(from.pages));
          if (from.name?.trim()) p.name = from.name;
          if (typeof from.domain === "string") p.domain = from.domain;
          if (from.accent) p.accent = from.accent;
          if (from.look) p.look = JSON.parse(JSON.stringify(from.look));
          if (!p.pages.some(page => page.id === activePageId)) activePageId = p.pages[0].id;
        };
        const target = Array.isArray(ver.snapshot) ? { pages: snapPages } : { ...ver.snapshot, pages: snapPages };
        if (!change(() => put(target), "Version not restored. Browser storage is unavailable or full.")) return;
        const renamed = (from, to) => from !== to && window.OmniContacts?.renameFunnel?.({ id, name: to }, from);
        renamed(was.name, currentProject().name);
        abCompare = false; openBlock = "";
        rememberSelection();
        render();
        $("site-publish-btn").focus({ preventScroll: true });
        toastUndo(`Version v${ver.num} is back.`, () => { const now = exactItem(projects, id)?.name; if (put(was) === false) return false; renamed(now, was.name); });
      }
    });

    function setLook(run, focus) {
      if ($("site-form-review").dataset.unsaved) return toast("Your last edits are not saved yet. Free up browser storage first.");
      if (!change(() => run(currentProject()))) return;
      render();
      $("site-editor-pane").querySelector(focus)?.focus({ preventScroll: true });
    }

    /* ---- Typing in the editor ---- */
    const pane = $("site-editor-pane");
    pane.addEventListener("input", e => {
      const now = here(), t = e.target;
      if (!now || t.type === "file") return;
      const { proj, pg, blocks } = now, d = t.dataset, on = t.type === "checkbox";
      let redraw = "";
      if (t.id === "se-proj-name") {
        if (!d.was) d.was = proj.name;
        proj.name = t.value;
        const opt = $("site-project-select")?.selectedOptions?.[0];
        if (opt) opt.textContent = (proj.name || "Untitled") + " (" + projectKindLabel(proj.kind) + ")";
      } else if (t.id === "se-domain") proj.domain = t.value;
      else if (t.id === "se-page-title" || t.id === "se-page-slug") {
        if (t.id === "se-page-title") pg.title = t.value; else pg.slug = t.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-");
        const opt = $("site-page-select")?.selectedOptions?.[0];
        if (opt) opt.textContent = pg.title || "Untitled";
        const chip = $("site-preview-steps").querySelector(".is-on span");
        if (chip) chip.textContent = pg.title || "Untitled";
        if (proj.pages.indexOf(pg)) $("se-slug-hint").textContent = "Becomes " + exportBase(pg.slug || pg.title, "page") + ".html";
      } else if (t.id === "se-next-type") {
        if (t.value === "whatsapp") {
          // Same link as WhatsApp › Tools. Without a saved number, the field shows the format to type.
          const chat = window.OmniWhatsAppHub?.link?.() || "";
          t.value = "url";
          $("se-next-url").value = chat;
          if (!chat) toast("Add your number in WhatsApp, Tools. Or paste your chat link here.");
        }
        pg.next = t.value === "url" ? "url:" + $("se-next-url").value.trim() : t.value;
        $("se-next-url-field").hidden = t.value !== "url";
      } else if (t.id === "se-next-url") pg.next = "url:" + t.value.trim();
      else if (t.id === "se-seo-title") { if (t.value.trim()) pg.seoTitle = t.value; else delete pg.seoTitle; }
      else if (t.id === "se-seo-desc") pg.seoDesc = t.value;
      else if (t.id === "se-custom-html") pg.customHtml = t.value;
      else if (t.id === "se-custom-css") pg.customCss = t.value;
      else if (t.id === "se-custom-js") pg.customJs = t.value;
      else if (t.id === "se-accent" || t.id === "se-accent-hex") {
        const hex = /^#?[0-9a-f]{6}$/i.test(t.value.trim()) ? "#" + t.value.trim().replace("#", "").toLowerCase() : "";
        if (!hex) return;
        proj.accent = hex;
        if (t.id === "se-accent") $("se-accent-hex").value = hex; else $("se-accent").value = hex;
        $("se-accent-hint").textContent = accentNote(proj);
        pane.querySelectorAll("[data-accent]").forEach(x => x.setAttribute("aria-pressed", String(x.dataset.accent === hex)));
      } else if (t.id === "se-steps") { proj.look = { ...proj.look }; if (on && t.checked) delete proj.look.steps; else proj.look.steps = false; }
      else if (d.lookText) { proj.look = { ...proj.look }; if (t.value.trim()) proj.look[d.lookText] = t.value; else delete proj.look[d.lookText]; }
      else if ("lookFrom" in d) {
        const from = exactItem(projects, t.value), old = JSON.parse(JSON.stringify({ accent: proj.accent, look: proj.look || {} })), id = proj.id;
        if (!from) return;
        if (!change(() => { const p = exactItem(projects, id), src = exactItem(projects, from.id); p.accent = src.accent; p.look = { ...JSON.parse(JSON.stringify(src.look || {})), ...(proj.look?.steps === false ? { steps: false } : {}) }; })) return;
        render();
        return toastUndo(`Now looks like ${from.name}.`, () => { const p = exactItem(projects, id); if (!p) return false; Object.assign(p, old); });
      } else if (d.abNote) {
        const ab = ensureAb(pg);
        ab.notes[d.abNote === "B" ? "B" : "A"] = t.value;
      } else if (d.item) {
        const [i, n] = d.item.split(":").map(Number), list = blocks[i] && listFor(blocks[i]);
        if (!list?.[n]) return;
        if (d.key === "best") { list.forEach(x => delete x.best); if (t.checked) list[n].best = true; pane.querySelectorAll(`[data-item^="${i}:"][data-key="best"]`).forEach(x => { if (x !== t) x.checked = false; }); }
        else list[n][d.key] = t.value;
        mirror(blocks[i]);
      } else if (d.ff) {
        const [i, n] = d.ff.split(":").map(Number), b = blocks[i];
        if (!b) return;
        if (!b.fields) b.fields = LEGACY_FIELDS.map(f => ({ ...f }));
        if (!b.fields[n]) return;
        if (d.key === "required") b.fields[n].required = t.checked; else b.fields[n].label = t.value;
      } else if (d.fieldAdd !== undefined) {
        const b = blocks[Number(d.fieldAdd)], type = t.value;
        if (!b || !Object.hasOwn(FIELD_KINDS, type)) return;
        const list = (b.fields || LEGACY_FIELDS).map(f => ({ ...f })), at = type === "consent" ? list.length : list.findIndex(f => f.type === "consent");
        const add = { type, label: type === "text" ? "" : type === "consent" && String(appPrefs().sites?.consent || "").trim() || FIELD_KINDS[type].label, required: type !== "message" && type !== "text" };
        const where = at < 0 ? list.length : at;
        list.splice(where, 0, add);
        b.fields = list;
        redraw = `[data-ff="${d.fieldAdd}:${where}"]`;
      } else if (d.dest !== undefined) {
        const b = blocks[Number(d.dest)];
        if (!b) return;
        const shown = destShown(destKind(b), b.formAction), kind = t.value;
        destPick = { id: b.id, kind };
        // An email address or number already typed is kept when it also fits the new choice.
        const keep = kind === "whatsapp" ? (chatLink(shown, "") ? shown : (/wa\.me\/(\d+)/.exec(window.OmniWhatsAppHub?.link?.() || "") || [])[1] || "") : ["email", "formsubmit"].includes(kind) && /@/.test(shown) ? shown : "";
        b.formAction = kind === "netlify" ? "netlify" : destValue(kind, keep && kind === "whatsapp" && !keep.startsWith("+") ? "+" + keep : keep);
        redraw = ["", "netlify"].includes(kind) ? `[data-dest="${d.dest}"]` : "#se-form-action-" + d.dest;
      } else if (d.blkTo !== undefined) {
        const b = blocks[Number(d.blkTo)];
        if (!b) return;
        const chat = t.value === "whatsapp" ? window.OmniWhatsAppHub?.link?.() || "https://wa.me/" : "";
        filePick = t.value === "file" ? b.id : "";
        if (t.value === "file") delete b.to;
        else if (chat || t.value === "url") b.to = "url:" + chat;
        else if (t.value) b.to = t.value; else delete b.to;
        if (!b.to?.startsWith("file:")) delete b.toName;
        redraw = t.value === "url" || chat ? "#se-tourl-" + d.blkTo : t.value === "file" ? `[data-file-input="${CSS.escape(b.id)}"]` : `[data-blk-to="${d.blkTo}"]`;
        if (chat === "https://wa.me/") toast("Add your number after wa.me/ with the country code, such as 923001234567.");
      } else if (d.blkTourl !== undefined) {
        const b = blocks[Number(d.blkTourl)];
        if (!b) return;
        b.to = "url:" + t.value.trim();
        const hint = $("se-to-" + d.blkTourl + "-hint");
        if (hint) hint.textContent = buttonTarget(proj, pg, b).say;
      } else if (d.blkIdx !== undefined) {
        const b = blocks[Number(d.blkIdx)], key = d.blkField;
        if (!b || !key) return;
        if (key === "formAction") {
          if (destPick?.id !== b.id && !d.kind) destPick = null;
          b.formAction = destValue(d.kind || "other", t.value);
          const kind = d.kind || "other", hint = $("form-action-hint-" + d.blkIdx), box = $("site-form-test-" + d.blkIdx);
          destPick = { id: b.id, kind };
          if (hint) hint.textContent = destHint(b, kind);
          if (box) { box.hidden = !testable(b); box.querySelector("[role=status]").textContent = testLine(b); }
        } else if (key === "line") { if (t.checked) b.line = true; else delete b.line; }
        else if (key === "until") { const at = new Date(t.value); if (isNaN(at)) return; b.until = at.toISOString(); }
        else if (["tone", "side", "layout"].includes(key) && !t.value) delete b[key];
        else b[key] = t.value;
        if (["cta", "heading", "body"].includes(key)) updateAbSummaryInPlace(proj, pg);
      } else return;

      const saved = save();
      const review = $("site-form-review");
      if (!saved) {
        if (!review.dataset.unsaved) toast(siteSaveError("Edits not saved. Free up browser storage and edit again before leaving."));
        review.dataset.unsaved = "true";
      } else delete review.dataset.unsaved;
      if (redraw && saved) {
        render();
        const el = pane.querySelector(redraw);
        if (el) { reveal(el); el.focus({ preventScroll: true }); }
        return;
      }
      const card = t.closest(".site-blk"), b = card && blocks[Number(card.dataset.blk)];
      if (b) card.querySelector(".site-blk-name span").textContent = String(b.heading || b.cta || b.body || BLOCK_HINTS[b.type]).split("\n")[0].slice(0, 90);
      if (t.closest("#se-panel-page")) $("se-search-card").innerHTML = searchCard(proj, pg);
      if (t.id === "se-next-type" || t.id === "se-next-url" || d.blkField === "formAction") paintNextHint(proj, pg);
      paintPreview();
    });
    // Once a field is finished, the lists and badges around it catch up.
    pane.addEventListener("change", e => {
      const t = e.target, d = t.dataset;
      if (d.picInput) { const files = [...t.files]; t.value = ""; if (files.length) addPictures(d.picInput, files); return; }
      if (d.fileInput) { const file = t.files[0]; t.value = ""; addFile(d.fileInput, file); return; }
      const now = here();
      if (!now || $("site-form-review").dataset.unsaved) return;
      // People already in this funnel stay attached when it gets a new name.
      if (t.id === "se-proj-name" && d.was && now.proj.name.trim()) {
        window.OmniContacts?.renameFunnel?.({ id: now.proj.id, name: now.proj.name }, d.was);
        delete d.was;
      }
      if (t.id === "se-page-slug") t.value = now.pg.slug;
      refreshAround(now.proj, now.pg);
    });
    pane.addEventListener("keydown", e => {
      if (e.target.getAttribute("role") === "tab") return arrowTabs(e, EDIT_TABS.map(t => t[0]), editTab, next => showEditTab(next, true));
      const grip = e.target.closest("[data-blk-grip]"), step = { ArrowUp: -1, ArrowDown: 1 }[e.key];
      if (!grip || !step) return;
      e.preventDefault();
      const i = Number(grip.dataset.blkGrip);
      editBlocks(blocks => { if (!blocks[i + step]) return false; moveIn(blocks, i, i + step); }, "Could not reorder blocks. Browser storage is unavailable or full.", `[data-blk-grip="${i + step}"]`);
    });

    /* ---- Pictures dropped on their box ---- */
    ["dragover", "dragleave", "drop"].forEach(kind => pane.addEventListener(kind, e => {
      const box = e.target.closest?.("[data-pic-drop]");
      if (!box || !e.dataTransfer?.types.includes("Files")) return;
      e.preventDefault();
      box.classList.toggle("is-over", kind === "dragover");
      if (kind === "drop" && e.dataTransfer.files.length) addPictures(box.dataset.picDrop, e.dataTransfer.files);
    }));

    /* ---- Drag a block by its handle: mouse, pen or finger ---- */
    pane.addEventListener("pointerdown", e => {
      const grip = e.target.closest("[data-blk-grip]"), card = grip?.closest(".site-blk"), list = $("site-blks");
      if (!card || e.button || list.children.length < 2) return;
      e.preventDefault();
      grip.focus({ preventScroll: true });
      const from = Number(card.dataset.blk), startY = e.clientY, id = e.pointerId;
      let moving = false, y = startY, timer = 0, off = 0;
      const place = () => {
        const before = card.previousElementSibling, after = card.nextElementSibling, at = y + off;
        // The other blocks step aside. The dragged one stays where it is in the page, so the pointer is not lost.
        if (before && at < before.getBoundingClientRect().top + before.offsetHeight / 2) card.after(before);
        else if (after && at > after.getBoundingClientRect().top + after.offsetHeight / 2) card.before(after);
      };
      const move = ev => {
        if (ev.pointerId !== id) return;
        y = ev.clientY;
        if (!moving && Math.abs(y - startY) > 4) {
          moving = true;
          // Closing the open block moves the list. Scroll along, and remember the part the page could not scroll.
          const top = card.getBoundingClientRect().top;
          showBlock("");
          scrollBy({ top: card.getBoundingClientRect().top - top, behavior: "instant" });
          off = card.getBoundingClientRect().top - top;
          list.classList.add("is-sorting"); card.classList.add("is-moving");
          timer = setInterval(() => { const edge = y < 90 ? -14 : y > innerHeight - 90 ? 14 : 0; if (edge) { scrollBy(0, edge); place(); } }, 16);
        }
        if (moving) { ev.preventDefault(); place(); }
      };
      const stop = keep => {
        clearInterval(timer);
        ["pointermove", "pointerup", "pointercancel", "keydown"].forEach(n => document.removeEventListener(n, handlers[n], true));
        list.classList.remove("is-sorting"); card.classList.remove("is-moving");
        if (!moving) return;
        const to = [...list.children].indexOf(card);
        if (keep && to !== from) editBlocks(blocks => { moveIn(blocks, from, to); }, "Could not reorder blocks. Browser storage is unavailable or full.", `[data-blk-grip="${to}"]`);
        else render();
      };
      const handlers = { pointermove: move, pointerup: ev => ev.pointerId === id && stop(true), pointercancel: ev => ev.pointerId === id && stop(false),
        keydown: ev => { if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); stop(false); } } };
      Object.entries(handlers).forEach(([n, fn]) => document.addEventListener(n, fn, true));
    });

    $("site-test-lead-form").addEventListener("submit", e => {
      e.preventDefault();
      const proj = currentProject(), pg = currentPage();
      const status = $("sl-status");
      const fail = text => { status.textContent = text; };
      if (!proj || !pg || pg.mode === "code" || !getEditableBlocks(proj, pg).some(b => b.type === "form")) {
        return fail("Add a visual Lead form to this page or variant to run a test.");
      }
      const emailField = $("sl-email"), phoneField = $("sl-phone");
      const email = emailField.value.trim(), phone = phoneField.value.trim();
      if (!email && !phone) {
        emailField.focus();
        return fail("Enter a test email address or phone number.");
      }
      if (email && !emailField.validity.valid) {
        emailField.focus();
        return fail("Enter a valid test email address.");
      }
      if (phone && (!/^\+?[\d\s().-]+$/.test(phone) || !/^\d{7,15}$/.test(phone.replace(/\D/g, "")))) {
        phoneField.focus();
        return fail("Enter a test phone number with 7 to 15 digits.");
      }
      try {
        if (siteSnapshot === undefined) return fail("Site data couldn’t be loaded. Reload before testing.");
        if (localStorage.getItem(KEY) !== siteSnapshot) {
          return fail("Sites changed in another tab. Copy any unsaved edits, then reload before testing.");
        }
      } catch {
        return fail("Browser storage is unavailable. Nothing was saved.");
      }

      const variant = getActiveVariant(proj, pg);
      const source = $("sl-utm-source").value.trim() || (proj.kind === "bio" ? "link-in-bio" : proj.kind || "site");
      const campaign = $("sl-utm-campaign").value.trim() || pg.slug || "page";
      const previous = pg.leads;
      const previousAb = pg.ab ? structuredClone(pg.ab) : pg.ab;
      // Keep the existing counter schema for project exports; no test identities are stored.
      const ab = proj.kind === "funnel" ? ensureAb(pg) : null;
      pg.leads = siteTestCount(previous) + 1;
      if (ab) ab.leads[variant] = siteTestCount(ab.leads[variant]) + 1;
      if (!save()) {
        pg.leads = previous;
        if (previousAb === undefined) delete pg.ab; else pg.ab = previousAb;
        return fail(siteSaveError("Test count wasn’t saved. Check browser storage and try again."));
      }
      $("site-test-lead-form").reset();
      render();
      const variantNote = proj.kind === "funnel" ? " · Version " + variant : "";
      status.textContent = `Test recorded for ${pg.title}${variantNote} · ${source} / ${campaign}. No contact was saved and nothing was sent.`;
    });
  }

  // The parts around the editor that depend on its content.
  function refreshAround(proj, pg) {
    const problems = pageProblems(proj, pg);
    getEditableBlocks(proj, pg).forEach((b, i) => {
      const head = $("site-editor-pane").querySelector(`[data-blk="${i}"] .site-blk-head`);
      if (!head) return;
      head.querySelector(".mod-badge")?.remove();
      head.insertAdjacentHTML("beforeend", blockBadge(b, problems));
    });
    reviewSiteForms(proj);
    renderPublish(proj, pg);
    window.OmniFunnelFlow?.render($("site-view-flow"), proj, flowApi);
    const follow = nextStep(proj, pg)?.page;
    $("site-preview-next").hidden = !follow;
    $("site-preview-next").innerHTML = follow ? `<span>Then visitors see</span><button type="button" class="ghost small" data-preview-page="${escH(follow.id)}">${escH(follow.title || "Untitled")}</button>` : "";
  }

  function renderVersions(proj) {
    const vers = proj.versions || [];
    $("site-versions-card").innerHTML = `
      <div class="mod-card-head"><h2>Saved versions</h2></div>
      <p class="hintline">Keep a copy before a big change, and go back to it if you need to. The last 20 are kept in this browser.</p>
      <form class="site-inline" id="site-version-form"><input id="site-version-note" maxlength="200" aria-label="Name of this version (optional)" placeholder="Before the new offer"><button type="submit" class="ghost" id="site-publish-btn">Save version</button></form>
      ${vers.length
        ? `<div class="list">${vers.map((v, i) => { const vNum = Number.isSafeInteger(Number(v.num)) && Number(v.num) > 0 ? Number(v.num) : (i + 1); return `<div class="item"><div class="main"><div class="meta"><b>v${escH(vNum)}</b><span>${escH(shortDate(v.at))}</span></div><div class="desc">${escH(v.note)}</div></div><div class="acts"><button type="button" class="ghost small" data-ver-restore="${escH(v.id)}" aria-label="Go back to version ${escH(vNum)}">Go back to this</button><button type="button" class="plain small danger-text" data-ver-del="${escH(v.id)}" aria-label="Remove version ${escH(vNum)}">Remove</button></div></div>`; }).join("")}</div>`
        : '<p class="hintline">No saved versions yet.</p>'}`;
  }

  function render() {
    mount();
    load();
    const navCount = $("nav-sites");
    if (navCount) navCount.textContent = (siteSnapshot && projects.length) ? String(projects.length) : "";
    const proj = currentProject(), pg = currentPage();
    if (!$("site-editor-pane")) return;

    const savedBioCount = readSavedBioLinks().length;
    const recentPostCount = readRecentPosts().length;
    $("site-gen-bio-btn").textContent = projects.some(p => p.kind === "bio") ? "Update Link in Bio" : "Build Link in Bio";
    $("site-bio-gen-meta").textContent = savedBioCount || recentPostCount
      ? savedBioCount + " saved bio link" + word(savedBioCount) + " · " + recentPostCount + " recent post" + word(recentPostCount) + " ready to use"
      : "One mobile page with your links. You can edit it.";

    const none = !projects.length, missing = !proj || !pg;
    $("site-empty").hidden = !none;
    $("sites-mounted").classList.toggle("is-empty", none);
    const notice = $("site-selection-notice");
    notice.hidden = !missing || none;
    notice.textContent = !missing || none ? "" : !proj
      ? "The selected project is no longer available. Choose a project before editing or downloading."
      : "The selected page or step is no longer available. Choose a page or step before editing or downloading.";
    $("site-selected-editor").hidden = missing;
    showView(view);
    const position = !missing ? proj.pages.indexOf(pg) : -1, step = proj?.kind === "funnel" ? "step" : "page";
    $("site-page-order").hidden = position < 0 || proj.pages.length < 2;
    $("site-page-position").textContent = position < 0 ? "" :
      `${proj.kind === "funnel" ? "Step" : "Page"} ${position + 1} of ${proj.pages.length}. The first one opens first.`;
    $("site-move-earlier").disabled = position <= 0;
    $("site-move-later").disabled = position < 0 || position >= proj.pages.length - 1;
    const duplicatePage = $("site-duplicate-page");
    duplicatePage.textContent = "Duplicate " + step;
    duplicatePage.disabled = missing || proj.pages.length >= MAX_PAGES;
    duplicatePage.title = !missing && duplicatePage.disabled ? `This project already has ${MAX_PAGES} pages or steps` : "";
    const removePage = $("site-remove-page");
    removePage.textContent = "Remove " + step;
    removePage.disabled = missing || proj.pages.length < 2;
    removePage.title = !missing && removePage.disabled ? "Keep at least one page or step in the project" : "";
    $("site-add-page").textContent = "+ Add " + step;
    for (const id of ["site-add-page", "site-download-btn", "site-download-project", "site-delete-proj", "site-rename-proj", "site-duplicate-proj", "site-show-versions", "site-save-copy"])
      $(id).disabled = missing;
    $("site-project-select").innerHTML = (!proj ? `<option value="">${none ? "No projects yet" : "Choose a project"}</option>` : "")
      + projects.map(p => `<option value="${escH(p.id)}"${p === proj ? " selected" : ""}>${escH(p.name)} (${projectKindLabel(p.kind)})</option>`).join("");
    $("site-project-select").disabled = none;
    $("site-page-select").innerHTML = (!pg ? '<option value="">Choose a page or step</option>' : "")
      + (proj?.pages || []).map((x, i) => `<option value="${escH(x.id)}"${x === pg ? " selected" : ""}>${proj.kind === "funnel" ? i + 1 + ". " : ""}${escH(x.title || "Untitled")}</option>`).join("");
    $("site-page-select").disabled = !proj;
    if (missing) {
      $("site-form-review").hidden = true;
      $("site-editor-pane").replaceChildren();
      $("site-versions-card").replaceChildren();
      const frame = $("site-preview-frame");
      if (frame.hasAttribute("srcdoc")) {
        const blank = frame.cloneNode(false);
        blank.removeAttribute("srcdoc");
        frame.replaceWith(blank);
      }
      return;
    }

    const activeVar = getActiveVariant(proj, pg);
    const editableBlocks = getEditableBlocks(proj, pg);
    if (openBlock && !editableBlocks.some(b => b.id === openBlock)) openBlock = "";
    if (destPick && !editableBlocks.some(b => b.id === destPick.id)) destPick = null;
    const badge = $("site-mode-badge");
    badge.textContent = pg.mode === "code" ? "Your own code" : "Version B";
    badge.hidden = pg.mode !== "code" && activeVar !== "B";
    $("site-preview-steps").hidden = proj.pages.length < 2;
    $("site-preview-steps").innerHTML = proj.pages.map((x, i) => `<button type="button" data-preview-page="${escH(x.id)}"${x === pg ? ' class="is-on" aria-current="true"' : ""}>${proj.kind === "funnel" ? `<i>${i + 1}</i>` : ""}<span>${escH(x.title || "Untitled")}</span></button>`).join("");
    delete $("site-form-review").dataset.unsaved;
    const tests = siteTestCount(pg.leads);
    $("site-lead-count").textContent = tests + " test" + word(tests);
    const canTest = pg.mode !== "code" && editableBlocks.some(b => b.type === "form");
    $("sl-submit").disabled = !canTest;
    $("sl-status").textContent = canTest ? "" : "This page has no lead form, so there is nothing to count.";

    renderEditor(proj, pg);
    renderVersions(proj);
    refreshAround(proj, pg);
    paintPreview();
    sayPreview("");
    mountLibrarySitesHandoff();
    window.OmniOverviewGrowth?.refresh();

    const projId = proj.id;
    loadPics(picIds([proj.look, proj.pages])).then(changed => {
      const now = currentProject();
      if (!changed || now?.id !== projId || !currentPage()) return;
      repaintPics();
      paintPreview();
      renderPublish(now, currentPage());
    });
  }

  function mountLibrarySitesHandoff() {
    // FLOW-MAP V-10: Keep Library bio links intact for backup/copy, while linking clearly to Sites & Funnels as the visual Link-in-Bio home.
    const copyBioBtn = $("copy-bio-btn");
    if (!copyBioBtn || $("lib-open-sites-bio")) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ghost";
    btn.id = "lib-open-sites-bio";
    btn.textContent = "Build visual page in Sites";
    btn.addEventListener("click", () => {
      const bio = projects.find(p => p.kind === "bio");
      if (bio) return openProject(bio.id, "edit");
      if (typeof openSection === "function") openSection("sites");
      // After this click has finished, or it would close the menu again.
      setTimeout(() => { $("site-new-project").open = true; $("site-gen-bio-btn").focus(); });
    });
    copyBioBtn.after(btn);
  }

  window.OmniSites = {
    load,
    render,
    generateLinkInBio,
    resetSelection,
    openProject,
    addProject,
    purgeImages,
    /* for the backup with files */
    fileStore: { all: () => picStore("readonly", store => store.getAll()), put: rec => picStore("readwrite", store => store.put(rec)).then(() => { picsMissing.delete(rec.id); }) },
    listProjects: () => {
      try {
        return readSiteProjects(localStorage.getItem(KEY)).map(({ id, name, kind }) => ({ id, name, kind }));
      } catch { return []; }
    }
  };
  render();
})();
