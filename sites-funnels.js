// Sites & Funnels: a funnel map (people in, steps, leads out), a page editor and a publish
// check. Multi-page websites, multi-step funnels with
// A/B step variants, 1-click Link-in-Bio micro-site generator, visual block editor,
// isolated custom HTML/CSS/JS preview (sandboxed iframe), live Desktop/Tablet/Mobile
// preview, working exported forms, local-only lead and attribution tests, and
// immutable version publishing with rollback.
(() => {
  "use strict";
  const KEY = "sm-sites", SELECTION_KEY = "sm-sites-selection-v1";
  const MAX_PROJECTS = 100, MAX_PAGES = 30, MAX_BLOCKS = 60;
  let siteSnapshot, staleSave;
  const exportBase = (value, fallback) => String(value || "")
    .toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 64) || fallback;
  const BIO_PROJECT_ID = "site-link-in-bio";
  const $ = id => document.getElementById(id);
  const escH = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

  const BLOCK_LABELS = {
    hero: "Hero",
    features: "Features",
    proof: "Proof",
    pricing: "Pricing",
    faq: "FAQ",
    form: "Lead form",
    cta: "Call to action",
    "bio-profile": "Bio header",
    "bio-links": "Bio links",
    "bio-posts": "Recent posts"
  };

  const STANDARD_BLOCK_TYPES = ["hero", "features", "proof", "pricing", "faq", "form", "cta"];
  const BIO_BLOCK_TYPES = ["bio-profile", "bio-links", "bio-posts", "form", "proof", "cta"];

  const BLOCK_DEFAULTS = {
    hero: () => ({ id: uid("b"), type: "hero", heading: "Turn viewers into booked clients", body: "Weekly short-form edits, clear flat pricing, and steady turnaround times.", cta: "Book a call" }),
    features: () => ({ id: uid("b"), type: "features", heading: "What's included", body: "Short-form video editing | Weekly content calendar | Direct WhatsApp review" }),
    proof: () => ({ id: uid("b"), type: "proof", heading: "What clients say", body: "Paste a real client quote here, with their name and permission." }),
    pricing: () => ({ id: uid("b"), type: "pricing", heading: "Monthly retainer: $750/mo", body: "12 short-form videos | 4 carousels | Monthly review | Cancel anytime", cta: "Get started" }),
    faq: () => ({ id: uid("b"), type: "faq", heading: "Common questions", body: "How fast is turnaround? 48 hours for standard edits. | Do I approve before posting? Always." }),
    form: () => ({ id: uid("b"), type: "form", heading: "Ask for a free review", body: "Share your handle and what you're working on. We'll reply within one business day.", cta: "Send request", formAction: "" }),
    cta: () => ({ id: uid("b"), type: "cta", heading: "Book a spot for this month", body: "Grab an open spot and we'll map out your schedule.", cta: "Reserve a spot" }),
    "bio-profile": () => ({ id: uid("b"), type: "bio-profile", heading: "Your Studio", handle: "@yourstudio", body: "Short-form video, social content, and quick booking links." }),
    "bio-links": () => ({ id: uid("b"), type: "bio-links", heading: "Links", body: "Book a quick call | https://cal.example.com/intro\nPortfolio and recent work | https://portfolio.example.com\nEmail us | mailto:hello@studio.example" }),
    "bio-posts": () => ({ id: uid("b"), type: "bio-posts", heading: "Recent posts", body: "Instagram | 2026-12-14 | Behind the scenes of how we plan a week of short videos" })
  };

  // Sample claims must be replaced before a page goes public. Older projects may still hold the first quote.
  const SAMPLE_CLAIMS = new Set([
    ...["proof", "pricing", "bio-links"].map(type => BLOCK_DEFAULTS[type]().body),
    "\"We finally stick to a weekly posting schedule without spending Sundays editing.\" — Studio Client"
  ]);

  function safeExternalUrl(raw) {
    const t = String(raw || "").trim();
    if (!t || t.includes("\\")) return "";
    const mail = /^mailto:([^\s@]+@[^\s@]+\.[A-Za-z]{2,})$/i.exec(t) || /^([^\s@]+@[^\s@]+\.[A-Za-z]{2,})$/.exec(t);
    if (mail) return "mailto:" + mail[1].toLowerCase();
    const tel = /^tel:(\+?[0-9][0-9\s-]{5,18}[0-9])$/i.exec(t) || /^(\+[0-9][0-9\s-]{5,18}[0-9])$/.exec(t);
    if (tel) return "tel:" + tel[1].replace(/[\s-]/g, "");
    try {
      const bare = !/^[A-Za-z][A-Za-z0-9+.-]*:/.test(t) && /^(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}(?:[/?#].*)?$/.test(t) ? "https://" + t : t;
      const u = new URL(bare);
      return (u.protocol === "https:" || u.protocol === "http:") && !u.username && !u.password ? u.href : "";
    } catch { return ""; }
  }

  function safeFormActionUrl(raw) {
    const t = String(raw || "").trim();
    if (!t || t.includes("\\")) return "";
    const mail = /^mailto:([^\s@]+@[^\s@]+\.[A-Za-z]{2,})$/i.exec(t) || /^([^\s@]+@[^\s@]+\.[A-Za-z]{2,})$/.exec(t);
    if (mail) return "mailto:" + mail[1].toLowerCase();
    try {
      const u = new URL(t);
      return (u.protocol === "https:" || u.protocol === "http:") && !u.username && !u.password ? u.href : "";
    } catch { return ""; }
  }

  function readSavedBioLinks() {
    try {
      const raw = JSON.parse(localStorage.getItem("sm-bio") || "[]");
      if (!Array.isArray(raw)) return [];
      return raw
        .filter(x => x && typeof x === "object" && String(x.name || "").trim() && safeExternalUrl(x.url))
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
      heading: (hero?.heading || "").trim() || "—",
      cta: (ctaBlk?.cta || "").trim() || "—",
      offer: (price?.heading || "").trim() || "—"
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
        versions: [],
        pages: [
          {
            id: "pg-optin", title: "Opt-in Step", slug: "opt-in", seoDesc: "Get our free social content checklist",
            mode: "visual", leads: 0,
            blocks: [BLOCK_DEFAULTS.hero(), BLOCK_DEFAULTS.features(), BLOCK_DEFAULTS.form()],
            customHtml: "<section class=\"custom-hero\"><h1>Custom HTML preview</h1><p>Runs in its own sandbox, separate from your workspace data.</p></section>",
            customCss: ".custom-hero{padding:48px 24px;text-align:center;font-family:system-ui;background:#171717;color:#ededed;border-radius:16px;}",
            customJs: ""
          },
          {
            id: "pg-thanks", title: "Thank You Step", slug: "thank-you", seoDesc: "Confirmation and next steps",
            mode: "visual", leads: 0,
            blocks: [
              { id: uid("b"), type: "hero", heading: "You're on the list", body: "We got your details. Pick a time to chat or browse our recent work below.", cta: "See recent work" },
              BLOCK_DEFAULTS.proof()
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
  let viewport = "desktop"; // desktop | tablet | mobile
  let abCompare = false;
  const VIEW_KEY = "sm-sites-view-v1", VIEWS = ["flow", "edit", "publish"];
  let view = "flow";
  try { const saved = sessionStorage.getItem(VIEW_KEY); if (VIEWS.includes(saved)) view = saved; } catch {}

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
    return block;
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
    return {
      id: typeof raw.id === "string" && raw.id.trim() ? raw.id.trim().slice(0, 64) : uid("site"),
      name: String(raw.name ?? "Untitled project").slice(0, 160),
      kind: ["website", "funnel", "bio"].includes(raw.kind) ? raw.kind : "website",
      domain: String(raw.domain ?? "").slice(0, 200),
      accent: /^#[0-9a-f]{6}$/i.test(String(raw.accent || "")) ? String(raw.accent) : "#6d28d9",
      versions,
      pages
    };
  }

  function readSiteProjects(snapshot) {
    const raw = JSON.parse(snapshot || "null");
    if (raw !== null && !Array.isArray(raw)) throw new Error("Invalid site data");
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

  function compilePageHtml(proj, pg, forExport = false, exportPaths = null) {
    const cssHref = new URL("site-preview.css", location.href).href;
    const safeHref = raw => {
      const t = String(raw || "").trim();
      if (!t || t.includes("\\")) return "";
      const mail = /^mailto:([^\s@]+@[^\s@]+\.[A-Za-z]{2,})$/i.exec(t) || /^([^\s@]+@[^\s@]+\.[A-Za-z]{2,})$/.exec(t);
      if (mail) return "mailto:" + mail[1].toLowerCase();
      const tel = /^tel:(\+?[0-9][0-9\s-]{5,18}[0-9])$/i.exec(t) || /^(\+[0-9][0-9\s-]{5,18}[0-9])$/.exec(t);
      if (tel) return "tel:" + tel[1].replace(/[\s-]/g, "");
      try {
        const bare = !/^[A-Za-z][A-Za-z0-9+.-]*:/.test(t) && /^(?:[A-Za-z0-9-]+\.)+[A-Za-z]{2,}(?:[/?#].*)?$/.test(t) ? "https://" + t : t;
        const u = new URL(bare);
        return (u.protocol === "https:" || u.protocol === "http:") && !u.username && !u.password ? u.href : "";
      } catch { return ""; }
    };
    const safeImg = raw => {
      const t = String(raw || "").trim();
      if (!t || t.includes("\\")) return "";
      if (/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(t) && t.length <= 60000) return t;
      try {
        const u = new URL(t);
        return u.protocol === "https:" && !u.username && !u.password ? u.href : "";
      } catch { return ""; }
    };
    const hostLabel = href => {
      if (href.startsWith("mailto:")) return href.slice(7);
      if (href.startsWith("tel:")) return href.slice(4);
      try { return new URL(href).hostname.replace(/^www\./, ""); } catch { return ""; }
    };
    const monogram = name => {
      const words = String(name || "OS").trim().split(/\s+/).filter(Boolean);
      const chars = words.length >= 2 ? words[0][0] + words[1][0] : String(words[0] || "OS").slice(0, 2);
      return chars.toUpperCase();
    };

    const previewStyleSrc = /^https?:\/\//i.test(cssHref) ? cssHref : "'self'";
    const previewCsp = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${escH(previewStyleSrc)}; img-src https: data:;">`;

    if (pg.mode === "code") {
      if (forExport) {
        const safeCss = String(pg.customCss || "").replace(/<\/style/gi, "<\\/style");
        return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escH(pg.title)}</title><meta name="description" content="${escH(pg.seoDesc || "")}"><style>${safeCss}</style></head><body>${pg.customHtml || "<p>Add HTML in the editor to see your page here.</p>"}${pg.customJs ? `<script>${String(pg.customJs).replace(/<\/script/gi, "<\\/script")}<\/script>` : ""}</body></html>`;
      }
      const safeCustomHtml = String(pg.customHtml || "")
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
        .replace(/\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
        .replace(/\s+style\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
        .trim();
      return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">${previewCsp}<meta name="viewport" content="width=device-width,initial-scale=1"><title>${escH(pg.title)}</title><link rel="stylesheet" href="${escH(cssHref)}"></head><body>${safeCustomHtml || '<div class="s-empty-preview">Paste or write HTML in the editor to preview it here.</div>'}</body></html>`;
    }

    const isBio = proj.kind === "bio";
    const hasVariantB = proj.kind === "funnel" && pg.ab && Array.isArray(pg.ab.variantB);
    const activeVariant = hasVariantB && pg.ab.active === "B" ? "B" : "A";
    const activeBlocks = activeVariant === "B" ? pg.ab.variantB : (pg.blocks || []);

    const firstFormIdx = activeBlocks.findIndex(b => b.type === "form");
    const isFunnel = proj.kind === "funnel";
    const next = nextStep(proj, pg);
    const nextHref = next?.page ? (exportPaths ? exportPaths.get(next.page.id) : "") : safeHref(next?.url);
    const firstExportForm = (proj.pages || []).find(page => {
      if (page.mode === "code") return false;
      const blocks = proj.kind === "funnel" && page.ab?.active === "B" && Array.isArray(page.ab.variantB)
        ? page.ab.variantB : (page.blocks || []);
      return blocks.some(block => block.type === "form" && safeFormActionUrl(block.formAction));
    });
    const hasCurrentForm = activeBlocks.some(block => block.type === "form" && safeFormActionUrl(block.formAction));
    // On a funnel step, a button opens the form on that step, or moves the visitor to the next step.
    const leadHref = hasCurrentForm ? "#lead-form"
      : isFunnel ? (firstFormIdx >= 0 ? "" : nextHref)
      : exportPaths && firstExportForm ? exportPaths.get(firstExportForm.id) + "#lead-form" : "";
    const stepAttr = !hasCurrentForm && isFunnel && next?.page ? " data-step" : "";
    const ctaLink = label => {
      if (!label || (forExport && !leadHref)) return "";
      if (forExport) return `<a class="s-btn" href="${escH(leadHref)}"${stepAttr}>${escH(label)}</a>`;
      // A fragment in srcdoc would load the parent app inside the preview.
      const hint = hasCurrentForm
        ? "Preview only. In the exported page, this button opens the lead form below."
        : firstFormIdx >= 0
          ? "Preview only. Set a lead form destination to include this button in the page export."
          : isFunnel
            ? next?.page
              ? `Preview only. In the project ZIP, this button opens ${escH(next.page.title || "the next step")}.`
              : nextHref
                ? `Preview only. In the export, this button opens ${escH(hostLabel(nextHref))}.`
                : "This button is left out of the export until you choose where it goes under After this step."
            : firstExportForm
              ? `Preview only. In the project ZIP, this button opens the lead form on ${escH(firstExportForm.title || "another page")}.`
              : "Preview only. Set a lead form destination to include this button in the page export.";
      return `<details><summary class="s-btn">${escH(label)}</summary><div><small>${hint}</small></div></details>`;
    };

    // A funnel has no page menu: a visitor could skip the form and open the last step.
    const showNavigation = !isFunnel && (proj.pages || []).length > 1 && (exportPaths || (!forExport && proj.kind === "website"));
    const navHtml = isBio
      ? ""
      : showNavigation
        ? `<nav class="s-nav" aria-label="Project pages"><strong>${escH(proj.name)}</strong><div>${proj.pages.map(x => {
          const isCurrent = x.id === pg.id;
          return exportPaths
            ? `<a href="${escH(exportPaths.get(x.id))}"${isCurrent ? ' class="on" aria-current="page"' : ""}>${escH(x.title)}</a>`
            : `<span${isCurrent ? ' class="on" aria-current="page"' : ""}>${escH(x.title)}</span>`;
        }).join("")}</div></nav>`
        : `<header class="s-nav"><strong>${escH(proj.name)}</strong><span class="s-step">${isFunnel && proj.pages.length > 1 ? `Step ${proj.pages.indexOf(pg) + 1} of ${proj.pages.length}` : escH(pg.title)}${hasVariantB && !forExport ? " · Variant " + activeVariant : ""}</span></header>`;

    const blocksHtml = activeBlocks.map((b, bIdx) => {
      if (b.type === "bio-profile") {
        const displayName = String(b.heading || proj.name || "Your Studio").trim();
        const handle = String(b.handle || "").trim();
        return `<header class="s-bio-profile"><div class="s-bio-avatar" aria-hidden="true">${escH(monogram(displayName))}</div><h1>${escH(displayName)}</h1>${handle ? `<span class="s-bio-handle">${escH(handle)}</span>` : ""}${b.body ? `<p>${escH(b.body)}</p>` : ""}</header>`;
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
        return `<section class="s-sec">${b.heading ? `<h2>${escH(b.heading)}</h2>` : ""}${rows.length ? `<div class="s-bio-stack">${rows.map(r => {
          const isExternal = r.url.startsWith("http://") || r.url.startsWith("https://");
          const host = hostLabel(r.url);
          return `<a class="s-bio-link" href="${escH(r.url)}"${isExternal ? ' target="_blank" rel="noopener noreferrer"' : ""}><span class="s-bio-link-main"><span>${escH(r.label)}</span>${host ? `<span class="s-bio-link-host">${escH(host)}</span>` : ""}</span><span class="s-bio-arrow" aria-hidden="true">↗</span></a>`;
        }).join("")}</div>` : '<div class="s-bio-empty">Add links in the editor, one per line as Label | URL.</div>'}</section>`;
      }
      if (b.type === "bio-posts") {
        const items = String(b.body || "").split(/\r?\n/).map(line => {
          const parts = line.split("|").map(x => x.trim());
          if (!parts[0] && !parts[2]) return null;
          const platform = parts.length >= 2 ? parts[0] : "Update";
          const date = parts.length >= 3 ? parts[1] : "";
          const text = parts.length >= 3 ? parts[2] : (parts[1] || parts[0]);
          const img = parts.length >= 4 ? safeImg(parts[3]) : "";
          return text ? { platform, date, text, img } : null;
        }).filter(Boolean);
        return `<section class="s-sec">${b.heading ? `<h2>${escH(b.heading)}</h2>` : ""}${items.length ? `<div class="s-bio-posts">${items.map(it => `<article class="s-bio-post-card">${it.img ? `<img class="s-bio-post-img" src="${escH(it.img)}" alt="${escH(it.platform)} preview" loading="lazy">` : ""}<div class="s-bio-post-meta"><span class="s-bio-post-plat">${escH(it.platform)}</span>${it.date ? `<span>${escH(it.date)}</span>` : ""}</div><p class="s-bio-post-text">${escH(it.text)}</p></article>`).join("")}</div>` : '<div class="s-bio-empty">No recent posts added yet.</div>'}</section>`;
      }
      if (b.type === "hero") {
        return `<section class="s-hero"><h1>${escH(b.heading)}</h1><p>${escH(b.body)}</p>${ctaLink(b.cta)}</section>`;
      }
      if (b.type === "features" || b.type === "faq") {
        const parts = String(b.body || "").split("|").map(x => x.trim()).filter(Boolean);
        return `<section class="s-sec"><h2>${escH(b.heading)}</h2><div class="s-grid">${parts.map(pt => `<div class="s-card">${escH(pt)}</div>`).join("")}</div></section>`;
      }
      if (b.type === "proof") {
        return `<section class="s-sec s-quote"><h2>${escH(b.heading)}</h2><blockquote>${escH(b.body)}</blockquote></section>`;
      }
      if (b.type === "pricing") {
        const perks = String(b.body || "").split("|").map(x => x.trim()).filter(Boolean);
        return `<section class="s-sec"><div class="s-price"><h2>${escH(b.heading)}</h2><ul>${perks.map(pt => `<li>${escH(pt)}</li>`).join("")}</ul>${ctaLink(b.cta)}</div></section>`;
      }
      if (b.type === "form") {
        const actionUrl = safeFormActionUrl(b.formAction);
        const isMailto = actionUrl.startsWith("mailto:");
        const fieldId = "lf-" + String(b.id || bIdx).replace(/[^a-z0-9_-]/gi, "");
        const linkTarget = forExport
          ? activeBlocks.findIndex(block => block.type === "form" && safeFormActionUrl(block.formAction))
          : firstFormIdx;
        const secIdAttr = bIdx === linkTarget ? ' id="lead-form"' : "";
        if (forExport && actionUrl) {
          const actionAttr = ` action="${escH(actionUrl)}"`;
          const encAttr = isMailto ? ' enctype="text/plain"' : "";
          const hiddenMeta = !isMailto
            ? `<input type="hidden" name="source_project" value="${escH(proj.name)}"><input type="hidden" name="source_page" value="${escH(pg.title)}">${hasVariantB ? `<input type="hidden" name="variant" value="${escH(activeVariant)}">` : ""}<input type="hidden" name="utm_source" data-utm><input type="hidden" name="utm_campaign" data-utm>`
            : "";
          // Formspree accepts a script submission on every plan, so the visitor can go straight to the next step.
          const followAttr = nextHref && servesNextStep(actionUrl) ? ` data-next="${escH(nextHref)}"${next.page ? " data-next-step" : ""}` : "";
          const continueLink = isMailto && nextHref
            ? `<a class="s-next" href="${escH(nextHref)}"${next.page ? " data-step" : ""}>Sent it? Continue</a>` : "";
          const footerNote = isMailto
            ? `<small>Opens your email app. Review the draft before you send it.</small>`
            : `<small>Sends directly to ${escH(hostLabel(actionUrl))}.</small>`;
          return `<section class="s-sec"${secIdAttr}><form class="s-form"${actionAttr} method="POST"${encAttr}${followAttr}><h2>${escH(b.heading)}</h2><p>${escH(b.body)}</p>${hiddenMeta}<label class="s-field" for="${escH(fieldId)}-name"><span class="s-field-lbl">Name</span><input id="${escH(fieldId)}-name" type="text" name="name" placeholder="Your name" autocomplete="name" required></label><label class="s-field" for="${escH(fieldId)}-contact"><span class="s-field-lbl">Email or WhatsApp</span><input id="${escH(fieldId)}-contact" type="text" name="contact" placeholder="Email or WhatsApp" autocomplete="email" required></label><button type="submit">${escH(b.cta || "Submit")}</button>${followAttr ? '<p class="s-status" role="status"></p>' : ""}${footerNote}${continueLink}</form></section>`;
        }
        const note = forExport
          ? "This form is not accepting submissions."
          : actionUrl
            ? `Preview only. The exported form uses ${hostLabel(actionUrl)}. Use Test lead capture to check this page without sending anything.`
            : "Preview only. Add a destination before exporting a working form.";
        return `<section class="s-sec"${secIdAttr}><div class="s-form" role="region" aria-label="${forExport ? "Lead form unavailable" : "Lead form preview"}"><h2>${escH(b.heading)}</h2><p>${escH(b.body)}</p><label class="s-field" for="${escH(fieldId)}-name"><span class="s-field-lbl">Name</span><input id="${escH(fieldId)}-name" type="text" placeholder="Your name" disabled></label><label class="s-field" for="${escH(fieldId)}-contact"><span class="s-field-lbl">Email or WhatsApp</span><input id="${escH(fieldId)}-contact" type="text" placeholder="Email or WhatsApp" disabled></label><button type="button" disabled>${escH(b.cta || "Submit")}</button><small>${escH(note)}</small></div></section>`;
      }
      return `<section class="s-sec s-cta"><h2>${escH(b.heading)}</h2><p>${escH(b.body)}</p>${ctaLink(b.cta)}</section>`;
    }).join("");

    const bodyTag = isBio ? '<body class="s-page-bio">' : "<body>";

    if (forExport) {
      const accent = /^#[0-9a-f]{6}$/i.test(proj.accent || "") ? proj.accent : "#6d28d9";
      const exportCss = `*,*::before,*::after{box-sizing:border-box;margin:0}body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:#fafafa;color:#171717;font-size:15px;line-height:1.55;-webkit-font-smoothing:antialiased;overflow-wrap:anywhere}:focus-visible{outline:2px solid ${accent};outline-offset:2px}.s-nav{display:flex;justify-content:space-between;align-items:center;padding:16px 24px;background:#ffffff;border-bottom:1px solid rgba(23,23,23,.08);flex-wrap:wrap;gap:8px 16px}.s-nav>div{display:flex;flex-wrap:wrap;align-items:center;gap:16px}.s-nav strong{font-size:15px;font-weight:600;color:#171717}.s-nav a{color:#525252;text-decoration:none;font-size:14px;padding:4px 0}.s-nav a:hover{color:#171717}.s-nav a.on{color:${accent};font-weight:500;box-shadow:inset 0 -2px 0 ${accent}}.s-step{font-size:12px;font-weight:500;color:#4c1d95;background:#f5f3ff;border:1px solid rgba(91,33,182,.16);padding:4px 8px;border-radius:6px;font-variant-numeric:tabular-nums}.s-hero{padding:48px 24px 32px;text-align:center;max-width:720px;margin:0 auto}.s-hero h1{font-size:clamp(28px,4.5vw,44px);font-weight:500;line-height:1.12;letter-spacing:-0.02em;color:#171717;margin-bottom:16px;text-wrap:balance}.s-hero p{color:#525252;font-size:16px;line-height:1.55;max-width:56ch;margin:0 auto 24px}.s-btn{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:12px 20px;border:1px solid transparent;border-radius:8px;background:${accent};color:#ffffff;text-decoration:none;font-weight:500;font-size:14px;cursor:pointer}.s-sec{max-width:784px;margin:0 auto;padding:24px}.s-sec h2{font-size:20px;font-weight:500;line-height:1.3;color:#171717;margin-bottom:16px}.s-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,200px),1fr));gap:12px}.s-card{background:#ffffff;border:1px solid rgba(23,23,23,.10);border-radius:12px;padding:16px;font-size:14px;color:#171717;box-shadow:0 1px 2px rgba(23,23,23,.05)}.s-quote blockquote{background:#ffffff;border:1px solid rgba(23,23,23,.10);border-left:3px solid ${accent};padding:20px 24px;border-radius:12px;color:#262626;font-size:15px;line-height:1.6}.s-price,.s-form{background:#ffffff;border:1px solid rgba(23,23,23,.10);border-radius:16px;padding:24px;box-shadow:0 1px 2px rgba(23,23,23,.05)}.s-price{font-variant-numeric:tabular-nums}.s-price ul{margin:0 0 20px 20px;color:#404040;font-size:14px;line-height:1.6}.s-price li{margin-bottom:8px}.s-form{display:grid;gap:12px}.s-form h2{margin-bottom:0}.s-form p{font-size:14px;color:#525252}.s-field{display:grid;gap:4px}.s-field-lbl{font-size:13px;font-weight:500;color:#171717}.s-form input{width:100%;min-height:44px;padding:12px;border:1px solid rgba(23,23,23,.26);border-radius:8px;font:inherit;font-size:14px;color:#171717;background:#ffffff}.s-form button{display:inline-flex;align-items:center;justify-content:center;min-height:44px;padding:12px 20px;border:1px solid transparent;border-radius:8px;background:${accent};color:#ffffff;font:inherit;font-weight:500;font-size:14px;cursor:pointer}.s-form button:disabled{opacity:.6;cursor:progress}.s-form small{color:#525252;font-size:13px}.s-form .s-status:empty{display:none}.s-next{color:${accent};font-size:14px;font-weight:500}.s-cta{text-align:center;background:#171717;color:#ededed;border-radius:16px;margin:24px auto 32px;max-width:min(736px,calc(100% - 32px));padding:32px 24px}.s-cta h2{color:#ededed;margin-bottom:8px}.s-cta p{color:#c4c4c9;margin:0 auto 20px;max-width:52ch}.s-cta .s-btn{background:#ededed;color:#171717}body.s-page-bio{padding:16px 0 40px}body.s-page-bio .s-sec{max-width:480px;padding:16px}body.s-page-bio .s-sec h2{font-size:16px;margin-bottom:12px}.s-bio-profile{max-width:480px;margin:0 auto;padding:24px 16px 16px;text-align:center;display:grid;justify-items:center;gap:8px}.s-bio-avatar{width:56px;height:56px;border-radius:16px;background:#171717;color:#ffffff;font-size:18px;font-weight:600;display:grid;place-items:center}.s-bio-profile h1{font-size:24px;font-weight:600;line-height:1.2;color:#171717}.s-bio-handle{font-size:14px;color:#525252}.s-bio-profile p{font-size:14px;color:#525252;max-width:38ch}.s-bio-stack{display:grid;gap:12px}.s-bio-link{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;padding:12px 16px;background:#ffffff;border:1px solid rgba(23,23,23,.14);border-radius:12px;color:#171717;text-decoration:none;font-size:15px;font-weight:500}.s-bio-link-main{min-width:0;display:grid;gap:2px}.s-bio-link-host{font-size:12px;font-weight:400;color:#666666}.s-bio-arrow{color:${accent};font-size:15px;flex:none}.s-bio-posts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.s-bio-post-card{background:#ffffff;border:1px solid rgba(23,23,23,.10);border-radius:12px;padding:12px;display:grid;gap:8px;align-content:start}.s-bio-post-img{width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:6px;display:block;background:#f4f4f5}.s-bio-post-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12px;color:#525252;font-variant-numeric:tabular-nums}.s-bio-post-plat{font-weight:500;color:#4c1d95;background:#f5f3ff;padding:2px 8px;border-radius:4px}.s-bio-post-text{font-size:13px;line-height:1.45;color:#171717}.s-bio-empty{font-size:14px;color:#525252;padding:16px;border:1px dashed rgba(23,23,23,.18);border-radius:12px;background:#ffffff;text-align:center}@media(max-width:480px){.s-nav{padding:12px 16px}.s-hero{padding:32px 16px 24px}.s-sec{padding:16px}.s-price,.s-form{padding:16px}.s-cta{padding:24px 16px;margin:16px auto 24px}}@media(max-width:340px){.s-bio-posts{grid-template-columns:minmax(0,1fr)}}`;
      return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escH(pg.title)} — ${escH(proj.name)}</title><meta name="description" content="${escH(pg.seoDesc || "")}"><style>${exportCss}</style></head>${bodyTag}${navHtml}${blocksHtml}${/ data-(?:utm|step|next)\b/.test(blocksHtml) ? exportScript() : ""}</body></html>`;
    }
    return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8">${previewCsp}<meta name="viewport" content="width=device-width,initial-scale=1"><title>${escH(pg.title)} — ${escH(proj.name)}</title><link rel="stylesheet" href="${escH(cssHref)}"></head>${bodyTag}${navHtml}${blocksHtml}</body></html>`;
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

  function servesNextStep(actionUrl) {
    try {
      const u = new URL(actionUrl);
      return u.protocol === "https:" && /(^|\.)formspree\.io$/.test(u.hostname);
    } catch { return false; }
  }

  // Runs only in downloaded pages: keeps campaign tags between steps and moves on after a sent form.
  function exportScript() {
    return `<script>(function(){var q=location.search,p=new URLSearchParams(q);document.querySelectorAll("input[data-utm]").forEach(function(i){i.value=(p.get(i.name)||"").slice(0,120)});if(q)document.querySelectorAll("a[data-step]").forEach(function(a){a.setAttribute("href",a.getAttribute("href")+q)});document.querySelectorAll("form[data-next]").forEach(function(f){f.addEventListener("submit",function(e){e.preventDefault();var b=f.querySelector("button[type=submit]"),s=f.querySelector("[role=status]"),n=f.getAttribute("data-next");if(b.disabled)return;b.disabled=true;s.textContent="Sending…";fetch(f.getAttribute("action"),{method:"POST",body:new FormData(f),headers:{Accept:"application/json"}}).then(function(r){if(!r.ok)throw new Error();location.href=f.hasAttribute("data-next-step")?n+q:n}).catch(function(){b.disabled=false;s.textContent="That did not send. Check your details and connection, then try again."})})})})();<\/script>`;
  }

  function paintPreview() {
    const frame = $("site-preview-frame");
    const proj = currentProject(), pg = currentPage();
    if (!frame || !proj || !pg) return;
    // Navigating a mounted iframe adds entries to the workspace's Back/Forward
    // history. Set the document before mounting; clone the existing sandbox.
    const html = compilePageHtml(proj, pg, false);
    const preview = frame.srcdoc === html ? frame : frame.cloneNode(false);
    preview.className = "site-preview-frame" + (viewport === "tablet" ? " vp-tablet" : viewport === "mobile" ? " vp-mobile" : "");
    if (preview !== frame) {
      preview.srcdoc = html;
      frame.replaceWith(preview);
    }
    const sec = $("s-sites");
    if (sec) {
      sec.querySelectorAll("[data-site-vp]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.siteVp === viewport)));
    }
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
    const url = safeFormActionUrl(raw);
    if (!url) return String(raw || "").trim()
      ? { kind: "disabled", label: "Invalid address", hint: "This form will be disabled. Enter an HTTPS address or an email address." }
      : { kind: "disabled", label: "No destination", hint: "Leave blank to disable submissions in the exported page." };
    if (url.startsWith("mailto:")) return {
      kind: "email", label: "Email draft", hint: "Opens the visitor’s email app. They still need to send the draft."
    };
    const secure = url.startsWith("https:");
    return {
      kind: "web", label: secure ? "HTTPS form" : "HTTP form · not encrypted",
      hint: secure ? "The form will submit to this URL. Delivery hasn’t been tested."
        : "HTTP sends contact details without encryption. Use HTTPS before sharing."
    };
  }

  function reviewSiteForms(proj) {
    const counts = { disabled: 0, email: 0, web: 0, custom: 0 };
    const rows = [];
    proj.pages.forEach((page, pageIndex) => {
      const title = "Page " + (pageIndex + 1) + ": " + (page.title || "Untitled");
      if (page.mode === "code") {
        counts.custom++;
        rows.push(`<li>${escH(title)} · Custom code not checked</li>`);
        return;
      }
      const variant = getActiveVariant(proj, page);
      const version = proj.kind === "funnel" && Array.isArray(page.ab?.variantB) ? " · Variant " + variant : "";
      const blocks = variant === "B" ? page.ab.variantB : page.blocks;
      let formNumber = 0;
      if (!Array.isArray(blocks)) return;
      blocks.forEach((block, index) => {
        if (block.type !== "form") return;
        const { kind, label } = formDestination(block.formAction);
        counts[kind]++;
        const name = escH(title + version + " · Form " + (++formNumber));
        rows.push(`<li><div class="row">
          <span>${name} · ${label}</span>
          <button type="button" class="ghost" data-form-page="${pageIndex}" data-form-block="${index}"
            aria-label="Edit destination for ${name}">Edit destination</button>
        </div></li>`);
      });
    });
    const review = $("site-form-review");
    review.hidden = !rows.length;
    const summary = [
      counts.disabled && counts.disabled + " disabled",
      counts.web && counts.web + " web " + (counts.web === 1 ? "address" : "addresses"),
      counts.email && counts.email + " email draft" + (counts.email === 1 ? "" : "s"),
      counts.custom && counts.custom + " unchecked " + (counts.custom === 1 ? "page" : "pages")
    ].filter(Boolean).join(" · ");
    review.querySelector("summary").textContent = "Project forms: " + summary;
    review.querySelector("ul").innerHTML = rows.join("");
  }

  // What still stands between this draft and a page that can collect leads.
  function projectChecks(proj) {
    const funnel = proj.kind === "funnel";
    const forms = [], links = [], sample = [], seo = [];
    let formCount = 0, codePages = 0;
    proj.pages.forEach(page => {
      const name = page.title || "Untitled";
      const at = (text, focus, fix) => ({ text, fix, page: page.id, focus });
      if (!String(page.seoDesc || "").trim()) seo.push(at(`${name} has no search description`, "#se-seo-desc", "Add description"));
      if (page.mode === "code") { codePages++; return; }
      const blocks = getEditableBlocks(proj, page);
      const hasForm = blocks.some(b => b.type === "form"), button = blocks.find(b => String(b.cta || "").trim());
      blocks.forEach((b, i) => {
        if (b.type === "form") {
          formCount++;
          if (formDestination(b.formAction).kind === "disabled") forms.push(at(`${name}: the form has nowhere to send leads`, "#se-form-action-" + i, "Set destination"));
        }
        if (SAMPLE_CLAIMS.has(b.body)) sample.push(at(`${name}: ${BLOCK_LABELS[b.type]} still has sample text`, `[data-blk-idx="${i}"][data-blk-field="body"]`, "Edit text"));
      });
      if (!funnel) return;
      const next = nextStep(proj, page);
      if (next?.missing) links.push(at(`${name} leads to a step that was removed`, "#se-next-type", "Choose next step"));
      else if (next && !next.page && !safeExternalUrl(next.url)) links.push(at(`${name} needs a working web address to lead to`, "#se-next-url", "Add address"));
      else if (!next && !hasForm && button) links.push(at(`${name}: “${button.cta}” does not go anywhere yet`, "#se-next-type", "Choose where it goes"));
      else if (next && !hasForm && !button) links.push(at(`${name} has no form or button, so visitors stop there`, `[data-add-block="cta"]`, "Add a button"));
    });
    if (!formCount && !codePages) forms.push({ text: "No lead form yet, so this project can’t collect leads", fix: "Add a form", page: proj.pages[0]?.id, focus: '[data-add-block="form"]' });
    const checks = [{ id: "forms", label: "Lead form", done: codePages && !formCount ? "Custom code pages aren’t checked" : "Every form has a destination", problems: forms }];
    if (funnel) checks.push({ id: "links", label: "Steps connect", done: "Every step leads somewhere", problems: links });
    checks.push({ id: "sample", label: "Your own words", done: "No sample prices, quotes or links left", problems: sample });
    checks.push({ id: "seo", label: "Search description", done: "Every page has one", problems: seo });
    checks.push({ id: "domain", label: "Web address", done: proj.domain,
      problems: safeExternalUrl(proj.domain) ? [] : [{ text: proj.domain ? "This web address doesn’t look right" : "Add it after you upload, to get share links", fix: "Add address", view: "flow", focus: "#ff-domain" }] });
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
  }

  // Opens the exact field a check or a funnel card talks about.
  function goTo(next, pageId, focus) {
    if (pageId && pageId !== activePageId) {
      if ($("site-form-review").dataset.unsaved) return toast("Copy your unsaved changes before switching pages.");
      if (!exactItem(currentProject()?.pages || [], pageId)) return;
      activePageId = pageId; abCompare = false;
      rememberSelection();
    }
    view = next;
    render();
    const field = focus ? $("s-sites").querySelector(focus) : $("site-tab-" + next);
    field?.focus({ preventScroll: true });
    field?.scrollIntoView({ block: focus ? "center" : "nearest" });
  }

  function openProject(id, next = "flow") {
    if (typeof openSection === "function") openSection("sites");
    const proj = exactItem(projects, id);
    if (!proj) return false;
    if (proj.id !== activeProjId) {
      activeProjId = proj.id; activePageId = proj.pages[0]?.id || ""; abCompare = false;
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
    checks: projectChecks, nextStep, goTo, saveDomain, formDestination,
    blocks: getEditableBlocks, safeUrl: safeExternalUrl, slug: exportBase,
    addStep: () => { $("site-add-page").click(); }
  };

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
    $("site-download-project").classList.toggle("btn", many);
    $("site-download-project").classList.toggle("ghost", !many);
    $("site-download-btn").classList.toggle("btn", !many);
    $("site-download-btn").classList.toggle("ghost", many);
    $("site-download-scope").textContent = many
      ? `The ZIP has all ${proj.pages.length} ${proj.kind === "funnel" ? "steps, linked together" : "pages, linked together"}. Download HTML gives you only “${pg.title || "Untitled"}”.`
      : "One HTML file, ready to upload.";
  }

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
            </div>
          </details>
        </div>
        <div class="site-project-toolbar">
          <div class="site-project-picker">
            <label for="site-project-select">Project</label>
            <select id="site-project-select" aria-label="Select site or funnel"></select>
          </div>
          <div class="mod-tabs nomargin site-views" role="tablist" aria-label="Project views">
            <button type="button" role="tab" id="site-tab-flow" data-site-view="flow" aria-controls="site-view-flow">Flow</button>
            <button type="button" role="tab" id="site-tab-edit" data-site-view="edit" aria-controls="site-view-edit">Edit</button>
            <button type="button" role="tab" id="site-tab-publish" data-site-view="publish" aria-controls="site-view-publish">Publish</button>
          </div>
        </div>
        <p class="mod-notice" id="site-selection-notice" role="status" hidden></p>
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
              <button type="button" class="ghost small" id="site-duplicate-page" disabled>Duplicate page</button>
              <button type="button" class="plain small danger-text" id="site-remove-page" disabled>Remove page</button>
            </div>
          </div>
          <details id="site-page-order" class="composer-tools" hidden>
            <summary>Page order</summary>
            <p class="hintline" id="site-page-position" role="status"></p>
            <div class="row">
              <button type="button" class="ghost" id="site-move-earlier">Move earlier</button>
              <button type="button" class="ghost" id="site-move-later">Move later</button>
            </div>
          </details>
          <div id="site-selected-editor"><div class="mod-split">
            <div class="mod-card" id="site-editor-pane" tabindex="-1"></div>
            <div class="site-preview-shell">
              <div class="site-preview-bar">
                <a class="plain site-back-editor" href="#site-editor-pane" data-in-page="site-editor-pane">Back to editor</a>
                <div class="mod-tabs nomargin" role="group" aria-label="Preview viewport">
                  <button type="button" data-site-vp="desktop" aria-pressed="true">Desktop</button>
                  <button type="button" data-site-vp="tablet" aria-pressed="false">Tablet</button>
                  <button type="button" data-site-vp="mobile" aria-pressed="false">Mobile</button>
                </div>
                <span class="mod-badge" id="site-mode-badge">Visual blocks</span>
              </div>
              <p class="hintline site-preview-scope">Sandboxed preview. Custom scripts do not run here. Nothing is publicly hosted.</p>
              <div class="site-preview-stage">
                <iframe id="site-preview-frame" class="site-preview-frame" title="Site or funnel live preview" sandbox=""></iframe>
              </div>
              <div class="site-preview-next" id="site-preview-next" hidden></div>
            </div>
          </div></div>
        </div>
        <div id="site-view-publish" role="tabpanel" aria-labelledby="site-tab-publish" hidden>
          <div class="site-publish-grid">
            <section class="mod-card" aria-labelledby="site-check-title">
              <div class="mod-card-head"><h2 id="site-check-title">Before you publish</h2><span class="mod-badge" id="site-check-count"></span></div>
              <ul class="site-checks" id="site-checklist"></ul>
            </section>
            <section class="mod-card" aria-labelledby="site-download-title">
              <div class="mod-card-head"><h2 id="site-download-title">Put it online</h2></div>
              <p class="hintline">OmniSocial doesn’t host pages. Download the files, upload them to your web host, then add the web address in Flow.</p>
              <div class="row site-file-actions" role="group" aria-label="Version and export">
                <button type="button" class="btn" id="site-download-project">Download project ZIP</button>
                <button type="button" class="ghost" id="site-download-btn">Download HTML</button>
              </div>
              <p class="hintline" id="site-download-scope"></p>
            </section>
          </div>
          <details class="composer-tools" id="site-form-review" hidden>
            <summary></summary>
            <p class="hintline">The ZIP includes every page’s active version. HTML includes only the selected page. This check reads addresses without testing delivery.</p>
            <ul class="mod-timeline"></ul>
          </details>
          <div class="site-publish-grid">
            <div class="mod-card" id="site-versions-card"></div>
            <form class="mod-card" id="site-test-lead-form" novalidate>
              <div class="mod-card-head">
                <div><h2>Test lead capture</h2><p class="hintline">Submit a sample entry to check page, variant and attribution. Only the count is saved.</p></div>
                <span class="mod-badge accent" id="site-lead-count">0 tests</span>
              </div>
              <div class="mod-form-grid">
                <div><label class="flabel" for="sl-name">Lead name (optional)</label><input id="sl-name" placeholder="Sample name"></div>
                <div><label class="flabel" for="sl-email">Email</label><input id="sl-email" type="email" placeholder="sara@brand.example"></div>
                <div><label class="flabel" for="sl-phone">WhatsApp / Phone</label><input id="sl-phone" type="tel" placeholder="+92 300 5550101"></div>
                <div><label class="flabel" for="sl-utm-source">UTM source (optional)</label><input id="sl-utm-source" placeholder="instagram"></div>
                <div><label class="flabel" for="sl-utm-campaign">UTM campaign (optional)</label><input id="sl-utm-campaign" placeholder="spring-offer"></div>
              </div>
              <div class="row mt3">
                <button type="submit" class="ghost" id="sl-submit">Run lead test</button>
              </div>
              <p class="hintline" id="sl-status" role="status" aria-live="polite"></p>
            </form>
          </div>
          <div class="row site-danger"><button type="button" class="plain danger-text" id="site-delete-proj">Delete project</button></div>
        </div>
      </div>
    `;

    const creation = $("site-new-project");
    const finishCreation = () => {
      creation.open = false;
      showView("edit");
      $("se-proj-name")?.focus();
    };
    document.addEventListener("click", event => {
      if (creation.open && !creation.contains(event.target)) creation.open = false;
    });
    sec.querySelector(".site-views").addEventListener("click", event => {
      const tab = event.target.closest("[data-site-view]");
      if (!tab) return;
      view = tab.dataset.siteView;
      render();
    });
    sec.querySelector(".site-views").addEventListener("keydown", event => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      const at = VIEWS.indexOf(view);
      const next = step ? (at + step + VIEWS.length) % VIEWS.length : event.key === "Home" ? 0 : event.key === "End" ? VIEWS.length - 1 : -1;
      if (next < 0) return;
      event.preventDefault();
      view = VIEWS[next];
      render();
      showView(view, true);
    });
    window.OmniFunnelFlow?.bind($("site-view-flow"), flowApi, currentProject);
    creation.addEventListener("keydown", event => {
      if (event.key !== "Escape" || !creation.open) return;
      event.preventDefault();
      event.stopPropagation();
      creation.open = false;
      creation.querySelector("summary")?.focus();
    });
    $("site-gen-bio-btn").addEventListener("click", () => {
      if (generateLinkInBio()) finishCreation();
    });
    $("site-open-bio-lib").addEventListener("click", () => {
      if (typeof openSection === "function") openSection("library");
      const input=$("bio-name");
      if (!input?.closest("#s-library.active")) return;
      const form=input.closest("details");
      if (form) form.open=true;
      input.focus();
    });

    $("site-new-website").addEventListener("click", () => {
      if (!hasProjectRoom()) return;
      const p = {
        id: uid("site"), name: "Website " + (projects.length + 1), kind: "website", domain: "", accent: "#6d28d9", versions: [],
        pages: [
          { id: uid("pg"), title: "Home", slug: "home", seoDesc: "Studio homepage", mode: "visual", leads: 0, blocks: [BLOCK_DEFAULTS.hero(), BLOCK_DEFAULTS.features(), BLOCK_DEFAULTS.proof(), BLOCK_DEFAULTS.cta()], customHtml: "", customCss: "", customJs: "" },
          { id: uid("pg"), title: "Services", slug: "services", seoDesc: "Services and pricing", mode: "visual", leads: 0, blocks: [BLOCK_DEFAULTS.pricing(), BLOCK_DEFAULTS.faq()], customHtml: "", customCss: "", customJs: "" },
          { id: uid("pg"), title: "Contact", slug: "contact", seoDesc: "Get in touch", mode: "visual", leads: 0, blocks: [BLOCK_DEFAULTS.form()], customHtml: "", customCss: "", customJs: "" }
        ]
      };
      const previous = [activeProjId, activePageId, abCompare];
      projects.unshift(p); activeProjId = p.id; activePageId = p.pages[0].id;
      abCompare = false;
      if (!save()) {
        projects.shift();
        [activeProjId, activePageId, abCompare] = previous;
        return toast(siteSaveError("Could not save the new website. Browser storage is unavailable or full."));
      }
      rememberSelection(); render(); finishCreation(); toast("Created a new website");
    });

    $("site-new-funnel").addEventListener("click", () => {
      if (!hasProjectRoom()) return;
      const p = {
        id: uid("fun"), name: "Offer funnel " + (projects.length + 1), kind: "funnel", domain: "", accent: "#6d28d9", versions: [],
        pages: [
          { id: uid("pg"), title: "Opt-in", slug: "opt-in", seoDesc: "", mode: "visual", leads: 0, blocks: [BLOCK_DEFAULTS.hero(), BLOCK_DEFAULTS.form()], customHtml: "", customCss: "", customJs: "" },
          { id: uid("pg"), title: "Offer", slug: "offer", seoDesc: "", mode: "visual", leads: 0, blocks: [BLOCK_DEFAULTS.pricing(), BLOCK_DEFAULTS.proof()], customHtml: "", customCss: "", customJs: "" },
          { id: uid("pg"), title: "Thank You", slug: "thank-you", seoDesc: "", mode: "visual", leads: 0, blocks: [{ id: uid("b"), type: "hero", heading: "Thanks, we have your details", body: "We’ll reply within one business day. Want to talk sooner? Send us a message.", cta: "Message us" }], customHtml: "", customCss: "", customJs: "" }
        ]
      };
      const previous = [activeProjId, activePageId, abCompare];
      projects.unshift(p); activeProjId = p.id; activePageId = p.pages[0].id;
      abCompare = false;
      if (!save()) {
        projects.shift();
        [activeProjId, activePageId, abCompare] = previous;
        return toast(siteSaveError("Could not save the new funnel. Browser storage is unavailable or full."));
      }
      rememberSelection(); render(); finishCreation(); toast("Created a 3-step funnel");
    });

    $("site-project-select").addEventListener("change", e => {
      const p = exactItem(projects, e.target.value);
      if (!p) return;
      activeProjId = p.id; activePageId = p.pages[0]?.id || "";
      if (p.kind === "bio") viewport = "mobile";
      abCompare = false;
      rememberSelection(); render();
    });
    $("site-page-select").addEventListener("change", e => {
      if (!exactItem(currentProject()?.pages || [], e.target.value)) return;
      activePageId = e.target.value; rememberSelection(); render();
    });

    $("site-form-review").addEventListener("click", e => {
      const edit = e.target.closest("[data-form-page]");
      if (!edit) return;
      const page = currentProject()?.pages[Number(edit.dataset.formPage)];
      if (!page) return;
      try {
        if (localStorage.getItem(KEY) !== siteSnapshot) return toast("Sites changed in another tab. Reload before editing.");
      } catch { return toast("Browser storage is unavailable. Copy your changes before reloading."); }
      if (page.id !== activePageId) {
        if ($("site-form-review").dataset.unsaved) return toast("Copy your unsaved changes before switching pages.");
        activePageId = page.id;
        rememberSelection(); render();
      }
      showView("edit");
      const field = $("se-form-action-" + edit.dataset.formBlock);
      field?.focus({ preventScroll: true });
      field?.scrollIntoView({ block: "center" });
    });

    $("site-add-page").addEventListener("click", () => {
      const proj = currentProject();
      if (!proj) return;
      if (proj.pages.length >= MAX_PAGES) return toast(`This project can hold ${MAX_PAGES} pages or steps. Start another project to add more.`);
      let n = proj.pages.length + 1;
      const prefix = proj.kind === "funnel" ? "step-" : "page-";
      const usedSlugs = new Set(proj.pages.map(page => String(page.slug || "").trim().toLowerCase()));
      while (usedSlugs.has(prefix + n)) n++;
      const pg = {
        id: uid("pg"),
        title: proj.kind === "funnel" ? "Step " + n : "Page " + n,
        slug: prefix + n,
        seoDesc: "", mode: "visual", leads: 0, blocks: [BLOCK_DEFAULTS.hero()], customHtml: "", customCss: "", customJs: ""
      };
      const prevPageId = activePageId;
      proj.pages.push(pg); activePageId = pg.id;
      if (!save()) {
        proj.pages.pop();
        activePageId = prevPageId;
        return toast(siteSaveError("Could not save the new page. Browser storage is unavailable or full."));
      }
      view = "edit";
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
      const copyBlocks = blocks => blocks.map(block => ({
        ...block, id: freshId("b"), ...(Object.hasOwn(block, "formAction") ? {formAction: ""} : {})
      }));
      const copy = { ...source, id: freshId("pg"), title: (source.title || "Untitled").slice(0,153) + " (copy)",
        slug, leads: 0, blocks: copyBlocks(source.blocks) };
      if (source.ab) copy.ab = { ...source.ab, notes: { ...source.ab.notes },
        variantB: Array.isArray(source.ab.variantB) ? copyBlocks(source.ab.variantB) : null, leads: { A: 0, B: 0 } };
      const pos = proj.pages.indexOf(source) + 1, previous = activePageId, previousCompare = abCompare;
      proj.pages.splice(pos, 0, copy);
      activePageId = copy.id;
      abCompare = false;
      if (!save()) {
        proj.pages.splice(pos, 1);
        activePageId = previous;
        abCompare = previousCompare;
        return toast(siteSaveError(`Could not duplicate this ${kind}. Browser storage is unavailable or full.`));
      }
      rememberSelection();
      render();
      $("site-page-select").focus({preventScroll:true});
      const hasForms = [copy.blocks,copy.ab?.variantB || []].some(blocks => blocks.some(block => block.type === "form"));
      toast((kind === "step" ? "Step" : "Page") + " duplicated." +
        (copy.mode === "code" ? " Review custom links and forms before exporting." : hasForms ? " Set new form destinations before using the copy." : ""));
    });

    $("site-remove-page").addEventListener("click", async () => {
      const proj = currentProject(), pg = currentPage();
      if (!proj || !pg || proj.pages.length < 2 || typeof askConfirm !== "function") return;
      const kind = proj.kind === "funnel" ? "step" : "page";
      if ($("site-form-review").dataset.unsaved) return toast("Copy your unsaved edits before removing this " + kind + ".");
      const openedOn = siteSnapshot;
      const agreed = await askConfirm(`Remove ${kind} "${pg.title || "Untitled"}" (/${pg.slug || "untitled"}) from this draft? Saved versions are unchanged.`,
        { safeDefault: true, okLabel: "Remove " + kind });
      if (!agreed) return;
      if (currentProject() !== proj || currentPage() !== pg || siteSnapshot !== openedOn || proj.pages.length < 2)
        return toast("The selected page changed. Review it before removing anything.");
      const index = proj.pages.indexOf(pg);
      if (index < 0) return;
      const previousPages = proj.pages, previousPage = activePageId, previousCompare = abCompare;
      proj.pages = previousPages.filter(page => page !== pg);
      activePageId = proj.pages[Math.min(index, proj.pages.length - 1)].id;
      abCompare = false;
      if (!save()) {
        proj.pages = previousPages;
        activePageId = previousPage;
        abCompare = previousCompare;
        return toast(siteSaveError("This " + kind + " was not removed. Browser storage is unavailable or full."));
      }
      rememberSelection();
      render();
      $("site-page-select").focus();
      toast((kind === "step" ? "Step" : "Page") + " removed from this draft.");
    });

    async function moveSelectedPage(offset, control) {
      const proj = currentProject(), pg = currentPage();
      if (!proj || !pg || $("site-form-review").dataset.unsaved) {
        return toast("Copy unsaved edits before changing the page order.");
      }
      const index = proj.pages.indexOf(pg), next = index + offset;
      if (index < 0 || next < 0 || next >= proj.pages.length) return;
      if (index === 0 || next === 0) {
        const entry = proj.pages[index === 0 ? next : index];
        const openedOn = siteSnapshot;
        if (typeof askConfirm !== "function") return;
        if (!await askConfirm(`Make ${entry.title || "Untitled"} (/${entry.slug || "untitled"}) the first page? It will export as index.html. Update any links you wrote by hand if needed.`,
            {safeDefault:true, okLabel:"Change first page"})) return;
        if (currentProject() !== proj || currentPage() !== pg || siteSnapshot !== openedOn)
          return toast("The page order changed. Review it before moving a page.");
      }
      const previous = proj.pages;
      const ordered = previous.slice();
      [ordered[index], ordered[next]] = [ordered[next], ordered[index]];
      proj.pages = ordered;
      if (!save()) {
        proj.pages = previous;
        return toast(siteSaveError("Could not save the page order. Browser storage is unavailable or full."));
      }
      rememberSelection();
      render();
      (control.disabled ? $("site-page-select") : control).focus();
      toast("Order saved.");
    }
    $("site-move-earlier").addEventListener("click", e => moveSelectedPage(-1, e.currentTarget));
    $("site-move-later").addEventListener("click", e => moveSelectedPage(1, e.currentTarget));

    $("site-versions-card").addEventListener("click", e => {
      if (!e.target.closest("#site-publish-btn")) return;
      const proj = currentProject(), pg = currentPage();
      if (!proj || !pg) return;
      const activeVar = getActiveVariant(proj, pg);
      const hasB = proj.kind === "funnel" && Array.isArray(pg.ab?.variantB);
      const pageWord = proj.pages.length === 1 ? "page" : "pages";
      const previousVersions = proj.versions || [];
      const lastNumber = previousVersions.reduce((max, v) => Number.isSafeInteger(v.num) ? Math.max(max, v.num) : max, 0);
      const ver = {
        id: uid("v"),
        num: lastNumber + 1,
        at: new Date().toISOString(),
        note: "Saved " + proj.pages.length + " " + pageWord + " (" + (pg.mode === "code" ? "custom code" : "visual blocks") + (hasB ? ", Variant " + activeVar : "") + ")",
        snapshot: {
          name: proj.name || "",
          domain: proj.domain || "",
          pages: JSON.parse(JSON.stringify(proj.pages))
        }
      };
      proj.versions = [ver, ...previousVersions].slice(0, 20);
      if (!save()) {
        proj.versions = previousVersions;
        return toast(siteSaveError("Version not saved. Browser storage is unavailable or full."));
      }
      render();
      $("site-publish-btn").focus();
      toast("Saved version v" + ver.num + " in this browser. You can restore it anytime.");
    });

    $("site-download-btn").addEventListener("click", () => {
      if (!selectedExportAvailable()) return;
      const proj = currentProject(), pg = currentPage();
      if (!proj || !pg) return;
      const activeVar = getActiveVariant(proj, pg);
      const html = compilePageHtml(proj, pg, true);
      const filename = (pg.slug || "page") + (activeVar === "B" ? "-variant-b" : "") + ".html";
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
      a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      toast("Downloaded " + filename);
    });

    $("site-download-project").addEventListener("click", async () => {
      await loadZipLibrary();
      if (!selectedExportAvailable() || !currentPage()) return;
      const proj = currentProject();
      const errBox = $("site-error-banner");
      const showSiteErr = (msg) => {
        if (errBox) { errBox.textContent = msg; errBox.hidden = !msg; }
        if (msg) toast(msg);
      };
      showSiteErr("");
      if (typeof window.fflate?.zipSync !== "function") {
        return showSiteErr("ZIP export isn’t available. Reload this page or download an individual HTML page.");
      }
      if (proj.pages.length > 100 || new Set(proj.pages.map(pg => pg.id)).size !== proj.pages.length) {
        return showSiteErr("The project couldn’t be packaged. Use individual HTML downloads for oversized or inconsistent projects.");
      }
      const rootEl = $("sites-mounted");
      rootEl?.setAttribute("aria-busy", "true");
      try {
        const filenames = new Map();
        const used = new Set(["index.html"]);
      proj.pages.forEach((pg, index) => {
        if (!index) {
          filenames.set(pg.id, "index.html");
          return;
        }
        let base = exportBase(pg.slug || pg.title, "page");
        if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/.test(base)) base = "page-" + base;
        let name = base + ".html";
        for (let suffix = 2; used.has(name); suffix++) name = base + "-" + suffix + ".html";
        used.add(name);
        filenames.set(pg.id, name);
      });
      const encoder = new TextEncoder();
      const entries = Object.create(null);
      try {
        let bytes = 0;
        for (const pg of proj.pages) {
          const data = encoder.encode(compilePageHtml(proj, pg, true, filenames));
          bytes += data.byteLength;
          if (bytes > 12 * 1024 * 1024) return toast("This project exceeds the 12 MB export limit. Download individual HTML pages instead.");
          entries[filenames.get(pg.id)] = data;
        }
        entries["README.txt"] = encoder.encode([
          "Open index.html or upload all the HTML files together to your static host.",
          "Funnel buttons and forms lead to the step you chose in OmniSocial. Custom HTML pages keep their own links and code.",
          "The utm_source and utm_campaign in a shared link are kept from step to step and sent with the form.",
          "The package contains the active variant of each funnel step, not an A/B router.",
          "Visual forms use the configured web address or open an email draft. Disabled forms cannot submit. Delivery is not verified.",
          "This export does not deploy a website, connect Contacts, or include a hosted service. To bring leads in, export a CSV from your form service and choose Import leads in the funnel's Flow tab.",
          "", "Pages:", ...proj.pages.map(pg => filenames.get(pg.id) + " — " + pg.title)
        ].join("\n"));
        const zip = window.fflate.zipSync(entries, { level: 0 });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([zip], { type: "application/zip" }));
        a.download = exportBase(proj.name, "site") + ".zip";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        toast("Project ZIP downloaded. Start with index.html.");
      } catch {
        showSiteErr("The project ZIP couldn’t be created. Your drafts weren’t changed.");
      }
      } finally {
        rootEl?.removeAttribute("aria-busy");
      }
    });

    $("site-delete-proj").addEventListener("click", async () => {
      if (projects.length <= 1) return toast("Keep at least one project, or start a new one first.");
      const proj = currentProject();
      if (!proj || !currentPage()) return;
      const openedOn = siteSnapshot;
      const ok = typeof askConfirm === "function"
        ? await askConfirm(`Delete "${proj?.name || "this project"}" and its saved versions?`, { safeDefault: true })
        : true;
      if (!ok || currentProject()?.id !== proj.id) return;
      if (openedOn !== siteSnapshot) return toast("This project changed during confirmation. Review the current project before deleting.");
      const prevProjects = projects.slice();
      const prevProjId = activeProjId;
      const prevPageId = activePageId;
      const prevCompare = abCompare;
      projects = projects.filter(p => p.id !== activeProjId);
      activeProjId = projects[0].id; activePageId = projects[0].pages[0]?.id || "";
      abCompare = false;
      if (!save()) {
        projects = prevProjects;
        activeProjId = prevProjId;
        activePageId = prevPageId;
        abCompare = prevCompare;
        return toast(siteSaveError("Project was not deleted. Browser storage is unavailable or full."));
      }
      rememberSelection(); render();
      const next = currentProject();
      toast(next ? "Project deleted. Now editing " + next.name + "." : "Project deleted. Choose another project.");
    });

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
      if (vpBtn) {
        viewport = vpBtn.dataset.siteVp;
        paintPreview();
        return;
      }
      const modeBtn = e.target.closest("[data-site-mode]");
      if (modeBtn) {
        const pg = currentPage(); if (!pg) return;
        const prevMode = pg.mode;
        pg.mode = modeBtn.dataset.siteMode;
        if (!save()) {
          pg.mode = prevMode;
          return toast(siteSaveError("Mode change was not saved. Browser storage is unavailable or full."));
        }
        render();
        return;
      }
      const abSel = e.target.closest("[data-ab-select]");
      if (abSel) {
        const proj = currentProject(), pg = currentPage();
        if (!proj || !pg || proj.kind !== "funnel") return;
        const prevAb = pg.ab ? JSON.parse(JSON.stringify(pg.ab)) : undefined;
        const ab = ensureAb(pg);
        const nextVar = abSel.dataset.abSelect === "B" ? "B" : "A";
        let createdB = false;
        if (nextVar === "B" && !Array.isArray(ab.variantB)) {
          ab.variantB = cloneBlocks(pg.blocks);
          createdB = true;
        }
        ab.active = nextVar;
        if (!save()) {
          if (prevAb === undefined) delete pg.ab; else pg.ab = prevAb;
          return toast(siteSaveError("Variant change was not saved. Browser storage is unavailable or full."));
        }
        if (createdB) toast("Created Variant B from Variant A");
        render();
        return;
      }
      if (e.target.closest("[data-ab-clone]")) {
        const proj = currentProject(), pg = currentPage();
        if (!proj || !pg || proj.kind !== "funnel") return;
        const prevAb = pg.ab ? JSON.parse(JSON.stringify(pg.ab)) : undefined;
        const prevCompare = abCompare;
        const ab = ensureAb(pg);
        ab.variantB = cloneBlocks(pg.blocks);
        ab.active = "B";
        abCompare = true;
        if (!save()) {
          if (prevAb === undefined) delete pg.ab; else pg.ab = prevAb;
          abCompare = prevCompare;
          return toast(siteSaveError("Could not save Variant B. Browser storage is unavailable or full."));
        }
        render();
        toast("Copied Variant A to Variant B for comparison");
        return;
      }
      if (e.target.closest("[data-ab-compare]")) {
        const proj = currentProject(), pg = currentPage();
        if (!proj || !pg || proj.kind !== "funnel") return;
        const prevAb = pg.ab ? JSON.parse(JSON.stringify(pg.ab)) : undefined;
        const prevCompare = abCompare;
        const ab = ensureAb(pg);
        if (!Array.isArray(ab.variantB)) {
          ab.variantB = cloneBlocks(pg.blocks);
        }
        abCompare = !abCompare;
        if (!save()) {
          if (prevAb === undefined) delete pg.ab; else pg.ab = prevAb;
          abCompare = prevCompare;
          return toast(siteSaveError("Could not update comparison state. Browser storage is unavailable or full."));
        }
        render();
        return;
      }
      if (e.target.closest("[data-ab-promote]")) {
        const proj = currentProject(), pg = currentPage();
        if (!proj || !pg || proj.kind !== "funnel" || !Array.isArray(pg.ab?.variantB)) return;
        const prevBlocks = cloneBlocks(pg.blocks);
        const prevActive = pg.ab.active;
        pg.blocks = cloneBlocks(pg.ab.variantB);
        pg.ab.active = "A";
        if (!save()) {
          pg.blocks = prevBlocks;
          pg.ab.active = prevActive;
          return toast(siteSaveError("Could not promote Variant B. Browser storage is unavailable or full."));
        }
        render();
        toast("Variant B is now Variant A");
        return;
      }
      const addBlk = e.target.closest("[data-add-block]");
      if (addBlk) {
        const proj = currentProject(), pg = currentPage();
        if (!proj || !pg) return;
        const factory = BLOCK_DEFAULTS[addBlk.dataset.addBlock];
        if (factory) {
          const blocks = getEditableBlocks(proj, pg);
          if (blocks.length >= MAX_BLOCKS) return toast(`This page or variant can hold ${MAX_BLOCKS} blocks. Remove a block to add another.`);
          blocks.push(factory());
          if (!save()) {
            blocks.pop();
            return toast(siteSaveError("Could not add block. Browser storage is unavailable or full."));
          }
          render();
        }
        return;
      }
      const mvBlk = e.target.closest("[data-blk-move]");
      if (mvBlk) {
        const proj = currentProject(), pg = currentPage();
        if (!proj || !pg) return;
        const blocks = getEditableBlocks(proj, pg);
        const [iS, dS] = mvBlk.dataset.blkMove.split(":");
        const i = Number(iS), j = i + Number(dS);
        if (j >= 0 && j < blocks.length) {
          const tmp = blocks[i]; blocks[i] = blocks[j]; blocks[j] = tmp;
          if (!save()) {
            const rev = blocks[i]; blocks[i] = blocks[j]; blocks[j] = rev;
            return toast(siteSaveError("Could not reorder blocks. Browser storage is unavailable or full."));
          }
          render();
        }
        return;
      }
      const delBlk = e.target.closest("[data-blk-del]");
      if (delBlk) {
        const proj = currentProject(), pg = currentPage();
        if (!proj || !pg) return;
        const blocks = getEditableBlocks(proj, pg);
        const idx = Number(delBlk.dataset.blkDel);
        if (idx < 0 || idx >= blocks.length) return;
        const [removed] = blocks.splice(idx, 1);
        if (!save()) {
          blocks.splice(idx, 0, removed);
          return toast(siteSaveError("Could not delete block. Browser storage is unavailable or full."));
        }
        render();
        return;
      }
      const restoreBtn = e.target.closest("[data-ver-restore]");
      if (restoreBtn) {
        const proj = currentProject(); if (!proj) return;
        const ver = (proj.versions || []).find(v => v.id === restoreBtn.dataset.verRestore);
        if (!ver) return;
        const snapPages = Array.isArray(ver.snapshot) ? ver.snapshot : ver.snapshot?.pages;
        if (!Array.isArray(snapPages) || !snapPages.length) {
          return toast("This version has no restorable page snapshot.");
        }
        const previousPages = proj.pages;
        const previousName = proj.name;
        const previousDomain = proj.domain;
        const renamed = () => proj.name !== previousName && window.OmniContacts?.renameFunnel?.({ id: proj.id, name: proj.name }, previousName);
        proj.pages = JSON.parse(JSON.stringify(snapPages));
        if (!Array.isArray(ver.snapshot) && ver.snapshot && typeof ver.snapshot === "object") {
          if (typeof ver.snapshot.name === "string" && ver.snapshot.name.trim()) proj.name = ver.snapshot.name;
          if (typeof ver.snapshot.domain === "string") proj.domain = ver.snapshot.domain;
        }
        if (!save()) {
          proj.pages = previousPages;
          proj.name = previousName;
          proj.domain = previousDomain;
          return toast(siteSaveError("Version not restored. Browser storage is unavailable or full."));
        }
        renamed();
        if (!proj.pages.some(page => page.id === activePageId)) rememberSelection();
        render();
        $("site-page-select").focus();
        toast("Restored v" + ver.num);
      }
    });

    $("site-editor-pane").addEventListener("input", e => {
      const proj = currentProject(), pg = currentPage();
      if (!proj || !pg) return;
      const t = e.target;
      if (t.id === "se-proj-name") {
        if (!t.dataset.was) t.dataset.was = proj.name;
        proj.name = t.value;
        const opt = $("site-project-select")?.selectedOptions?.[0];
        if (opt) opt.textContent = (proj.name || "Untitled") + " (" + projectKindLabel(proj.kind) + ")";
      } else if (t.id === "se-domain") {
        proj.domain = t.value;
      } else if (t.id === "se-page-title") {
        pg.title = t.value;
        const opt = $("site-page-select")?.selectedOptions?.[0];
        if (opt) opt.textContent = (pg.title || "Untitled") + " (/" + (pg.slug || "") + ")";
      } else if (t.id === "se-page-slug") {
        pg.slug = t.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-");
        const opt = $("site-page-select")?.selectedOptions?.[0];
        if (opt) opt.textContent = (pg.title || "Untitled") + " (/" + (pg.slug || "") + ")";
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
      else if (t.id === "se-seo-desc") pg.seoDesc = t.value;
      else if (t.id === "se-custom-html") pg.customHtml = t.value;
      else if (t.id === "se-custom-css") pg.customCss = t.value;
      else if (t.id === "se-custom-js") pg.customJs = t.value;
      else if (t.dataset.abNote) {
        const ab = ensureAb(pg);
        ab.notes[t.dataset.abNote === "B" ? "B" : "A"] = t.value;
      } else if (t.dataset.blkIdx !== undefined) {
        const blocks = getEditableBlocks(proj, pg);
        const b = blocks[Number(t.dataset.blkIdx)];
        if (b && t.dataset.blkField) {
          b[t.dataset.blkField] = t.value;
          if (t.dataset.blkField === "formAction") {
            const hint = $("form-action-hint-" + t.dataset.blkIdx);
            if (hint) hint.textContent = formDestination(t.value).hint;
          }
          updateAbSummaryInPlace(proj, pg);
        }
      }
      const saved = save();
      const review = $("site-form-review");
      if (!saved) {
        if (!review.dataset.unsaved) toast(siteSaveError("Edits not saved. Free up browser storage and edit again before leaving."));
        review.dataset.unsaved = "true";
      } else delete review.dataset.unsaved;
      if (t.id === "se-page-title" || t.dataset.blkField === "formAction") reviewSiteForms(proj);
      if (t.id === "se-next-type" || t.id === "se-next-url" || t.dataset.blkField === "formAction") paintNextHint(proj, pg);
      paintPreview();
    });
    // People already in this funnel stay attached when it gets a new name.
    $("site-editor-pane").addEventListener("change", e => {
      const proj = currentProject(), t = e.target;
      if (t.id !== "se-proj-name" || !proj || !t.dataset.was || $("site-form-review").dataset.unsaved) return;
      if (proj.name.trim()) {
        window.OmniContacts?.renameFunnel?.({ id: proj.id, name: proj.name }, t.dataset.was);
        delete t.dataset.was;
      }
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
      const variantNote = proj.kind === "funnel" ? " · Variant " + variant : "";
      status.textContent = `Test recorded for ${pg.title}${variantNote} · ${source} / ${campaign}. No contact was saved and nothing was sent.`;
    });
  }

  function paintNextHint(proj, pg) {
    const hint = $("se-next-hint");
    if (!hint) return;
    const next = nextStep(proj, pg);
    const form = pg.mode === "code" ? null : getEditableBlocks(proj, pg).find(b => b.type === "form");
    const target = next?.page ? next.page.title || "the next step" : next?.url ? "that address" : "";
    const url = form ? safeFormActionUrl(form.formAction) : "";
    hint.textContent = pg.mode === "code" ? "Custom code pages keep the links you wrote."
      : next?.missing ? "That step was removed. Choose another one."
      : next && !next.page && !safeExternalUrl(next.url) ? "Enter a full web address, such as https://wa.me/923001234567."
      : !target ? (form ? "After sending, visitors see your form service’s own thank-you page." : "The journey ends here. Buttons on this step are left out of the export.")
      : !form ? `Buttons on this step open ${target}.`
      : !url ? `After the form is sent, visitors go to ${target}. Set the form destination below first.`
      : url.startsWith("mailto:") ? `The form opens an email draft, with a link to continue to ${target}.`
      : servesNextStep(url) ? `After the form is sent, visitors go straight to ${target}.`
      : `This form service shows its own page after sending. Set its redirect to the web address of ${target}.`;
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

  function render() {
    mount();
    load();
    const navCount = $("nav-sites");
    if (navCount) navCount.textContent = (siteSnapshot && projects.length) ? String(projects.length) : "";
    const proj = currentProject(), pg = currentPage();
    if (!$("site-editor-pane")) return;

    const savedBioCount = readSavedBioLinks().length;
    const recentPostCount = readRecentPosts().length;
    const bioMeta = $("site-bio-gen-meta");
    if (bioMeta) {
      $("site-gen-bio-btn").textContent = projects.some(p => p.kind === "bio") ? "Update Link in Bio" : "Build Link in Bio";
      if (savedBioCount || recentPostCount) {
        bioMeta.textContent = savedBioCount + " saved bio link" + (savedBioCount === 1 ? "" : "s") + " · " + recentPostCount + " recent post" + (recentPostCount === 1 ? "" : "s") + " ready to pull in";
      } else {
        bioMeta.textContent = "No bio links in Library yet · builds a starter mobile page you can edit";
      }
    }

    const missing = !proj || !pg;
    const notice = $("site-selection-notice");
    notice.hidden = !missing;
    notice.textContent = !missing ? "" : !proj
      ? "The selected project is no longer available. Choose a project before editing or downloading."
      : "The selected page or step is no longer available. Choose a page or step before editing or downloading.";
    $("site-selected-editor").hidden = missing;
    showView(view);
    const position = !missing ? proj.pages.indexOf(pg) : -1;
    $("site-page-order").hidden = position < 0;
    $("site-page-order").querySelector("summary").textContent = proj?.kind === "funnel" ? "Step order" : "Page order";
    $("site-page-position").textContent = position < 0 ? "" :
      `${proj.kind === "funnel" ? "Step" : "Page"} ${position + 1} of ${proj.pages.length}. The first page exports as index.html.`;
    $("site-move-earlier").disabled = position <= 0;
    $("site-move-later").disabled = position < 0 || position >= proj.pages.length - 1;
    const duplicatePage = $("site-duplicate-page");
    duplicatePage.textContent = proj?.kind === "funnel" ? "Duplicate step" : "Duplicate page";
    duplicatePage.disabled = missing || proj.pages.length >= MAX_PAGES;
    duplicatePage.title = !missing && duplicatePage.disabled ? `This project already has ${MAX_PAGES} pages or steps` : "";
    const removePage = $("site-remove-page");
    removePage.textContent = proj?.kind === "funnel" ? "Remove step" : "Remove page";
    removePage.disabled = missing || proj.pages.length < 2;
    removePage.title = !missing && removePage.disabled ? "Keep at least one page or step in the project" : "";
    $("site-add-page").textContent = proj?.kind === "funnel" ? "+ Add step" : "+ Add page";
    for (const id of ["site-add-page", "site-download-btn", "site-download-project", "site-delete-proj"])
      $(id).disabled = missing;
    $("site-project-select").innerHTML = (!proj ? '<option value="">Choose a project</option>' : "")
      + projects.map(p => `<option value="${escH(p.id)}"${p === proj ? " selected" : ""}>${escH(p.name)} (${projectKindLabel(p.kind)})</option>`).join("");
    $("site-page-select").innerHTML = (!pg ? '<option value="">Choose a page or step</option>' : "")
      + (proj?.pages || []).map(x => `<option value="${escH(x.id)}"${x === pg ? " selected" : ""}>${escH(x.title)} (/${escH(x.slug)})</option>`).join("");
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
    const hasVariantB = proj.kind === "funnel" && Array.isArray(pg.ab?.variantB);
    const editableBlocks = getEditableBlocks(proj, pg);
    const addableBlockTypes = proj.kind === "bio" ? BIO_BLOCK_TYPES : STANDARD_BLOCK_TYPES;
    $("site-mode-badge").textContent = (pg.mode === "code" ? "Custom code (sandboxed)" : "Visual blocks") + (hasVariantB ? " · Variant " + activeVar : "");
    delete $("site-form-review").dataset.unsaved;
    reviewSiteForms(proj);
    const tests = siteTestCount(pg.leads);
    $("site-lead-count").textContent = tests + " test" + (tests === 1 ? "" : "s");
    const canTest = pg.mode !== "code" && editableBlocks.some(b => b.type === "form");
    $("sl-submit").disabled = !canTest;
    $("sl-status").textContent = canTest ? "" : "Add a visual Lead form to this page or variant to run a test.";

    let abSectionHtml = "";
    if (proj.kind === "funnel" && pg.mode !== "code") {
      const sumA = summarizeVariant(pg.blocks);
      const sumB = summarizeVariant(pg.ab?.variantB);
      const leadsA = siteTestCount(Number(pg.ab?.leads?.A ?? pg.leads));
      const leadsB = siteTestCount(Number(pg.ab?.leads?.B ?? 0));
      const noteA = pg.ab?.notes?.A || "";
      const noteB = pg.ab?.notes?.B || "";
      abSectionHtml = `
        <div class="ab-variant-bar" id="site-ab-bar">
          <div class="row" role="group" aria-label="Funnel step A/B variant">
            <button type="button" class="ghost small" data-ab-select="A" aria-pressed="${activeVar === "A"}">Variant A</button>
            <button type="button" class="ghost small" data-ab-select="B" aria-pressed="${activeVar === "B"}">Variant B${hasVariantB ? "" : " (new)"}</button>
          </div>
          <div class="row">
            <button type="button" class="ghost small" data-ab-clone>Copy A → B</button>
            <button type="button" class="ghost small" data-ab-compare aria-pressed="${abCompare && hasVariantB}">Compare A / B</button>
          </div>
        </div>
        ${abCompare && hasVariantB ? `
          <div class="mod-grid-2 mb4" id="site-ab-compare">
            <div class="site-block-item">
              <div class="site-block-head">
                <span class="mod-badge${activeVar === "A" ? " accent" : ""}">Variant A${activeVar === "A" ? " · Editing" : ""}</span>
                <span class="meta-text">${escH(leadsA)} test lead${leadsA === 1 ? "" : "s"}</span>
              </div>
              <div class="desc"><b>Headline:</b> <span id="ab-sum-heading-A">${escH(sumA.heading)}</span></div>
              <div class="desc"><b>CTA:</b> <span id="ab-sum-cta-A">${escH(sumA.cta)}</span></div>
              <div class="desc"><b>Offer:</b> <span id="ab-sum-offer-A">${escH(sumA.offer)}</span></div>
              <div>
                <label class="flabel" for="se-ab-note-a">Test notes (Variant A)</label>
                <input id="se-ab-note-a" data-ab-note="A" value="${escH(noteA)}" placeholder="14 clicks, 3 replies from Instagram bio">
              </div>
              ${activeVar !== "A" ? `<div class="row"><button type="button" class="ghost small" data-ab-select="A">Edit Variant A</button></div>` : ""}
            </div>
            <div class="site-block-item">
              <div class="site-block-head">
                <span class="mod-badge${activeVar === "B" ? " accent" : ""}">Variant B${activeVar === "B" ? " · Editing" : ""}</span>
                <span class="meta-text">${escH(leadsB)} test lead${leadsB === 1 ? "" : "s"}</span>
              </div>
              <div class="desc"><b>Headline:</b> <span id="ab-sum-heading-B">${escH(sumB.heading)}</span></div>
              <div class="desc"><b>CTA:</b> <span id="ab-sum-cta-B">${escH(sumB.cta)}</span></div>
              <div class="desc"><b>Offer:</b> <span id="ab-sum-offer-B">${escH(sumB.offer)}</span></div>
              <div>
                <label class="flabel" for="se-ab-note-b">Test notes (Variant B)</label>
                <input id="se-ab-note-b" data-ab-note="B" value="${escH(noteB)}" placeholder="Shorter headline got more replies">
              </div>
              <div class="row">
                ${activeVar !== "B" ? `<button type="button" class="ghost small" data-ab-select="B">Edit Variant B</button>` : ""}
                <button type="button" class="ghost small" data-ab-promote>Use B as Variant A</button>
              </div>
            </div>
          </div>
        ` : hasVariantB ? `
          <div class="field mb4">
            <label class="flabel" for="se-ab-note-active">Test notes (Variant ${activeVar})</label>
            <input id="se-ab-note-active" data-ab-note="${activeVar}" value="${escH(activeVar === "B" ? noteB : noteA)}" placeholder="Jot down what worked for Variant ${activeVar} (saved in this browser)">
          </div>
        ` : ""}
      `;
    }

    const nextRaw = String(pg.next || ""), nextIsUrl = nextRaw.startsWith("url:");
    const ordered = proj.pages[position + 1];
    const nextHtml = proj.kind !== "funnel" ? "" : `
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

    const editorTitle = proj.kind === "funnel"
      ? "Funnel step editor"
      : proj.kind === "bio"
        ? "Link in Bio editor"
        : "Page editor";

    const editorHtml = `
      <div class="mod-card-head">
        <h2>${editorTitle}</h2>
        <div class="mod-tabs nomargin" role="group" aria-label="Builder mode">
          <button type="button" data-site-mode="visual" aria-pressed="${pg.mode !== "code"}">Visual blocks</button>
          <button type="button" data-site-mode="code" aria-pressed="${pg.mode === "code"}">Custom code</button>
        </div>
      </div>
      ${abSectionHtml}
      <div class="mod-form-grid mb4">
        <div><label class="flabel" for="se-proj-name">Project name</label><input id="se-proj-name" value="${escH(proj.name)}"></div>
        <div><label class="flabel" for="se-page-title">Page / step title</label><input id="se-page-title" value="${escH(pg.title)}"></div>
        <div><label class="flabel" for="se-page-slug">URL slug</label><input id="se-page-slug" value="${escH(pg.slug)}"></div>
        <div><label class="flabel" for="se-domain">Web address (optional)</label><input id="se-domain" inputmode="url" autocapitalize="off" spellcheck="false" value="${escH(proj.domain || "")}" placeholder="offers.yourdomain.com"></div>
      </div>
      <div class="field"><label class="flabel" for="se-seo-desc">Search description</label><input id="se-seo-desc" value="${escH(pg.seoDesc || "")}" placeholder="Short summary for search results"></div>
      ${nextHtml}
      ${pg.mode === "code" ? `
        <div class="site-ai-request">
          <label class="flabel" for="se-ai-prompt">Get this page written by your AI assistant</label>
          <textarea id="se-ai-prompt" rows="2" placeholder="Pricing section with 3 plans and a WhatsApp button"></textarea>
          <div class="row"><button type="button" class="ghost" id="se-ai-copy">Copy request</button>
            <span class="hintline">Paste it into any AI chat, then paste the answer below and check it.</span></div>
        </div>
        <div class="field"><label class="flabel" for="se-custom-html">Custom HTML (previewed in a sandbox, included in export)</label><textarea id="se-custom-html" class="site-code-area">${escH(pg.customHtml || "")}</textarea></div>
        <div class="field"><label class="flabel" for="se-custom-css">Custom CSS (included in exported HTML; preview uses default styles)</label><textarea id="se-custom-css" class="site-code-area">${escH(pg.customCss || "")}</textarea></div>
        <div class="field"><label class="flabel" for="se-custom-js">Custom JS (included in exported HTML only; doesn't run in preview)</label><textarea id="se-custom-js" class="site-code-area">${escH(pg.customJs || "")}</textarea></div>
      ` : `
        <div class="row mb4">
          <span class="meta-text">Add block${hasVariantB ? " (" + activeVar + ")" : ""}:</span>
          ${addableBlockTypes.map(k => `<button type="button" class="ghost small" data-add-block="${k}">+ ${escH(BLOCK_LABELS[k] || k)}</button>`).join("")}
        </div>
        <div class="list">
          ${editableBlocks.length ? editableBlocks.map((b, idx) => {
            const label = BLOCK_LABELS[b.type] || b.type;
            const bodyPlaceholder = b.type === "bio-links"
              ? "One link per line: Label | https://..."
              : b.type === "bio-posts"
                ? "One post per line: Platform | Date | Text"
                : b.type === "bio-profile"
                  ? "Short 1-2 line bio"
                  : (b.type === "features" || b.type === "pricing" || b.type === "faq")
                    ? "Separate items with |"
                    : "Body text";
            return `
            <div class="site-block-item">
              <div class="site-block-head">
                <span class="mod-badge accent">${escH(label)}</span>
                <div class="row">
                  <button type="button" class="plain" data-blk-move="${idx}:-1" aria-label="Move ${escH(label)} block up"${idx === 0 ? " disabled" : ""}>↑</button>
                  <button type="button" class="plain" data-blk-move="${idx}:1" aria-label="Move ${escH(label)} block down"${idx === editableBlocks.length - 1 ? " disabled" : ""}>↓</button>
                  <button type="button" class="plain" data-blk-del="${idx}" aria-label="Remove ${escH(label)} block">Remove</button>
                </div>
              </div>
              <input data-blk-idx="${idx}" data-blk-field="heading" value="${escH(b.heading || "")}" placeholder="${b.type === "bio-profile" ? "Display name or studio" : "Section heading"}" aria-label="${escH(label)} block ${idx + 1} heading">
              ${b.type === "bio-profile" ? `<input data-blk-idx="${idx}" data-blk-field="handle" value="${escH(b.handle || "")}" placeholder="@yourhandle" aria-label="${escH(label)} block ${idx + 1} profile handle">` : ""}
              <textarea data-blk-idx="${idx}" data-blk-field="body" aria-label="${escH(label)} block ${idx + 1} content" placeholder="${bodyPlaceholder}">${escH(b.body || "")}</textarea>
              ${b.type === "bio-links" ? '<p class="hintline">One link per line: Label | URL (https://, mailto:, or tel:)</p>' : ""}
              ${b.type === "bio-posts" ? '<p class="hintline">One post per line: Platform | Date | Text (add | image URL if needed)</p>' : ""}
              ${"cta" in b ? `<input data-blk-idx="${idx}" data-blk-field="cta" value="${escH(b.cta || "")}" placeholder="Button label (optional)" aria-label="${escH(label)} block ${idx + 1} button label">` : ""}
              ${b.type === "form" ? `
                <div>
                  <label class="flabel" for="se-form-action-${idx}">Form destination URL (optional: Formspree, webhook, or mailto:)</label>
                  <input id="se-form-action-${idx}" aria-describedby="form-action-hint-${idx}" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" data-blk-idx="${idx}" data-blk-field="formAction" value="${escH(b.formAction || "")}" placeholder="https://formspree.io/f/your-id or mailto:hello@domain.com">
                  <p class="hintline" id="form-action-hint-${idx}">${escH(formDestination(b.formAction).hint)}</p>
                </div>
              ` : ""}
            </div>
          `;
          }).join("") : '<div class="empty"><b>This page is empty.</b> Pick a block above to start building.</div>'}
        </div>
      `}
    `;
    $("site-editor-pane").innerHTML = editorHtml;
    paintNextHint(proj, pg);
    const follow = nextStep(proj, pg)?.page;
    $("site-preview-next").hidden = !follow;
    $("site-preview-next").innerHTML = follow ? `<span>Then visitors see</span><button type="button" class="ghost small" data-site-fix="edit" data-fix-page="${escH(follow.id)}" data-fix-focus="#site-page-select">${escH(follow.title || "Untitled")}</button>` : "";
    renderPublish(proj, pg);
    window.OmniFunnelFlow?.render($("site-view-flow"), proj, flowApi);

    const vers = proj.versions || [];
    $("site-versions-card").innerHTML = `
      <div class="mod-card-head">
        <div><h2>Saved versions</h2><p class="hintline">Keep a copy before a big change. Stored in this browser only.</p></div>
        <button type="button" class="ghost small" id="site-publish-btn">Save version</button>
      </div>
      ${vers.length
        ? `<div class="list">${vers.map((v, i) => { const vNum = Number.isSafeInteger(Number(v.num)) && Number(v.num) > 0 ? Number(v.num) : (i + 1); return `<div class="item"><div class="main"><div class="meta"><b>v${escH(vNum)}</b><span>${escH(new Date(v.at).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" }))}</span></div><div class="desc">${escH(v.note)}</div></div><div class="acts"><button type="button" class="ghost small" data-ver-restore="${escH(v.id)}">Restore</button></div></div>`; }).join("")}</div>`
        : '<p class="hintline">No saved versions yet.</p>'}
    `;
    paintPreview();
    mountLibrarySitesHandoff();
    window.OmniOverviewGrowth?.refresh();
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
    listProjects: () => {
      try {
        return readSiteProjects(localStorage.getItem(KEY)).map(({ id, name, kind }) => ({ id, name, kind }));
      } catch { return []; }
    }
  };
  render();
})();
