// Phase 3+: Competitor Intelligence — You vs. Competitors Improvement Playbook,
// niche benchmarks matched to active workspace channels, public API sources,
// optional live Bluesky public profile lookup, editable content pillars and hook notes,
// honest side-by-side comparison (missing != 0), CSV export, and 1-click Compose drafts.
(() => {
  "use strict";
  const KEY = "sm-competitors";
  const META_KEY = "sm-competitors-meta";
  const BSKY_PROFILE_ENDPOINT = "https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile";
  const $ = id => document.getElementById(id);
  const escH = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const uid = () => "comp" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

  const FORMAT_TO_TYPE = {
    "Reel / Short": "reel",
    "Carousel": "carousel",
    "Story": "story",
    "Long video": "video",
    "Text only": "text",
    "Post": "post"
  };

  const PUBLIC_API_CONNECTORS = [
    {
      id: "youtube-public",
      name: "YouTube Data API v3 and public RSS",
      status: "BYO key / RSS ready",
      badgeCls: "ok",
      quota: "$0 tier · 1 unit/call + free RSS",
      summary: "Reads public subscriber counts, view totals, and upload pace through channels.list and public channel RSS feeds.",
      access: "Free tier · bring your own API key or RSS feed"
    },
    {
      id: "ig-business-discovery",
      name: "Instagram Business Discovery API",
      status: "Hosted Meta OAuth",
      badgeCls: "accent",
      quota: "$0 · Meta Graph v27.0",
      summary: "Official Meta Graph lookup for public Business and Creator accounts: followers, post count, and public media. Personal accounts and Stories aren't included.",
      access: "Needs a linked Facebook Page and hosted Meta sign-in"
    },
    {
      id: "meta-ad-library",
      name: "Meta Ad Library",
      status: "Verified Meta app",
      badgeCls: "accent",
      quota: "$0 · Public archive",
      summary: "Looks up active public ad copy and creatives across Meta placements via the official ads_archive endpoint.",
      access: "Free archive · needs a verified Meta app"
    },
    {
      id: "open-protocol-feeds",
      name: "Bluesky and Mastodon public feeds",
      status: "Live public read",
      badgeCls: "ok",
      quota: "$0 · Open protocol",
      summary: "Reads open ATProto and Mastodon public profiles and feeds directly without scraping or paid read credits.",
      access: "Bluesky handle lookup works right below"
    }
  ];

  const SUGGESTION_BANK = {
    "Creative & Video Agency": [
      {
        id: "sug-ig-edit",
        name: "Short-Form Studio Benchmark",
        handle: "@studio_benchmark_ref",
        platform: "Instagram",
        format: "Reel / Short",
        reason: "Shows how quick 3-second before/after edit breakdowns hold viewers on Instagram Reels.",
        hook: "Before vs after edit breakdown: 3 pacing cuts that kept viewers watching past 10 seconds.",
        contentPillars: ["Before/after edits", "Retention hooks", "Client reels"]
      },
      {
        id: "sug-li-agency",
        name: "B2B Creative Agency Benchmark",
        handle: "Creative Ops Benchmark",
        platform: "LinkedIn Profile",
        format: "Carousel",
        reason: "Uses weekly teardown carousels of client landing pages to show expertise instead of pitching.",
        hook: "We reviewed 10 client homepages this week. Three small layout issues showed up on almost all of them:",
        contentPillars: ["Landing page audits", "Conversion teardowns", "Agency ops"]
      },
      {
        id: "sug-tt-creator",
        name: "Creator Editing Workflow Benchmark",
        handle: "@creator_ops_ref",
        platform: "TikTok",
        format: "Reel / Short",
        reason: "Short behind-the-scenes clips with an on-screen checklist that viewers save and revisit.",
        hook: "How I cut a 4-hour reel edit down to 45 minutes with a 3-step timeline setup.",
        contentPillars: ["Editing workflow", "Tool checklists", "Behind the scenes"]
      }
    ],
    "SaaS & Tech": [
      {
        id: "sug-x-saas",
        name: "Indie SaaS Founder Benchmark",
        handle: "@saas_build_ref",
        platform: "X (Twitter)",
        format: "Post",
        reason: "Turns weekly shipping notes and short product clips into steady updates on X.",
        hook: "Three small fixes we shipped this week straight from user screenshots:",
        contentPillars: ["Build in public", "Weekly changelogs", "Product demos"]
      },
      {
        id: "sug-yt-saas",
        name: "Product Walkthrough Benchmark",
        handle: "@product_demos_ref",
        platform: "YouTube",
        format: "Long video",
        reason: "5-minute walkthroughs that start with one clear problem and end with the finished setup.",
        hook: "How to schedule 19 social channels from one workspace without juggling five apps",
        contentPillars: ["Product walkthroughs", "Stack comparisons", "Setup guides"]
      }
    ],
    "E-commerce & Brand": [
      {
        id: "sug-ig-ecom",
        name: "D2C Product Storytelling Benchmark",
        handle: "@d2c_brand_ref",
        platform: "Instagram",
        format: "Carousel",
        reason: "Pairs real customer photos with side-by-side fit guides buyers swipe through before ordering.",
        hook: "Not sure which fit works best for everyday wear? Swipe through our side-by-side comparison:",
        contentPillars: ["Fit guides", "Customer proof", "Material close-ups"]
      },
      {
        id: "sug-fb-ecom",
        name: "Offer & Bundle Page Benchmark",
        handle: "Storefront Offer Benchmark",
        platform: "Facebook Page",
        format: "Post",
        reason: "Answers common sizing questions upfront alongside short weekend bundle posts.",
        hook: "The three sizing questions we get asked most, answered in 30 seconds, plus this weekend's bundle.",
        contentPillars: ["Sizing FAQs", "Seasonal bundles", "Order updates"]
      }
    ],
    "Personal Brand & Creator": [
      {
        id: "sug-ig-pers",
        name: "Creator Playbook Benchmark",
        handle: "@creator_notes_ref",
        platform: "Instagram",
        format: "Reel / Short",
        reason: "Direct-to-camera lessons with clean captions that focus on one clear takeaway per video.",
        hook: "One habit that kept my posting stuck for six months, and the simple change that fixed it.",
        contentPillars: ["Creator lessons", "Workflow systems", "Weekly recaps"]
      },
      {
        id: "sug-th-pers",
        name: "Daily Notes Benchmark",
        handle: "@daily_builder_ref",
        platform: "Threads",
        format: "Post",
        reason: "Short two-line reflections on Threads that make it easy for readers to reply.",
        hook: "Showing up three times a week beats chasing one viral spike every month.",
        contentPillars: ["Daily reflections", "Contrarian takes", "Reply prompts"]
      }
    ]
  };

  let items = [];
  let meta = { niche: "Creative & Video Agency", dismissed: [] };
  let editingId = "";
  let bskyState = { loading: false, error: "", profile: null };
  let bskyLookupSeq = 0;
  let pendingApiSource = null;
  let playbookDrafts = new Map();

  function todayIso() {
    if (typeof karachiDate === "function") return karachiDate();
    return new Date().toISOString().slice(0, 10);
  }

  function parseIsoDateUtc(ds) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ds || "").trim());
    if (!m) return null;
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    const ms = Date.UTC(y, mo - 1, d);
    const check = new Date(ms);
    if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) return null;
    return ms;
  }

  function diffDaysIso(targetIso, baseIso) {
    const a = parseIsoDateUtc(targetIso);
    const b = parseIsoDateUtc(baseIso);
    if (a === null || b === null) return null;
    return Math.round((a - b) / 86400000);
  }

  function parseOptionalMetric(raw, max) {
    if (raw === null || raw === undefined || raw === "") return null;
    if (typeof raw === "boolean") return null;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0) return null;
    if (max !== undefined && n > max) return null;
    return n;
  }

  function parsePillars(raw) {
    const list = Array.isArray(raw) ? raw : String(raw || "").split(/[,;\n]+/);
    const seen = new Set();
    const out = [];
    for (const entry of list) {
      const clean = String(entry ?? "").replace(/\s+/g, " ").trim().slice(0, 40);
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(clean);
      if (out.length >= 12) break;
    }
    return out;
  }

  function fmtCount(n) {
    return n !== null && n !== undefined && Number.isFinite(Number(n))
      ? Number(n).toLocaleString("en")
      : "—";
  }

  function fmtPace(n) {
    if (n === null || n === undefined || !Number.isFinite(Number(n))) return "—";
    const num = Number(n);
    const rounded = Math.round(num * 10) / 10;
    return (Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1)) + "/wk";
  }

  function pluralWord(n, one, many) {
    return n + " " + (n === 1 ? one : many);
  }

  function pluralFormat(n, format, prefix) {
    const pre = prefix ? prefix + " " : "";
    if (n === 1) return "1 " + pre + format;
    const map = {
      "Reel / Short": "Reels / Shorts",
      "Carousel": "Carousels",
      "Story": "Stories",
      "Long video": "Long videos",
      "Text only": "Text-only posts",
      "Post": "Posts"
    };
    return n + " " + pre + (map[format] || format + "s");
  }

  function truncateText(text, max) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return "";
    return clean.length > max ? clean.slice(0, max - 1).trimEnd() + "…" : clean;
  }

  function normalizeHandleKey(handle) {
    return String(handle || "").trim().replace(/^@+/, "").toLowerCase();
  }

  function resolvePlatformSafe(raw) {
    const s = String(raw || "").trim();
    if (!s) return "";
    if (typeof resolvePlatform === "function") {
      return resolvePlatform(s) || s;
    }
    return s.split(" — ")[0].trim();
  }

  function normalizeFormatLabel(raw) {
    const k = String(raw || "").trim().toLowerCase().replace(/[\s/_-]+/g, "");
    if (!k) return "Post";
    if (k === "reel" || k === "reels" || k === "short" || k === "shorts" || k === "reelshort") return "Reel / Short";
    if (k === "carousel" || k === "carouselpost") return "Carousel";
    if (k === "video" || k === "longvideo" || k === "videopost") return "Long video";
    if (k === "story" || k === "stories" || k === "storypost") return "Story";
    if (k === "text" || k === "textonly" || k === "textpost") return "Text only";
    return "Post";
  }

  function isPlaceholderAccountHandle(h) {
    const s = String(h || "").trim();
    if (!s) return true;
    if (typeof isPlaceholderHandle === "function" && isPlaceholderHandle(s)) return true;
    return /lagana hai$/i.test(s) || [
      "account",
      "channel",
      "group name",
      "no account configured",
      "no channel configured",
      "no group configured",
      "no server configured",
      "no blog configured"
    ].includes(s.toLowerCase());
  }

  function readStorageJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  }

  const isStarter = item => item?.starter === true || /^Starter benchmark\b/i.test(String(item?.source || ""));

  function publicLink(raw) {
    if (typeof raw !== "string") return "";
    const value = raw.trim();
    if (!/^https:\/\/[^/?#]/i.test(value) || /[\s\\\u0000-\u001f\u007f]/.test(value)) return "";
    try {
      const url = new URL(value);
      return url.hostname && !url.username && !url.password ? value : "";
    } catch { return ""; }
  }

  function validObservationDate(value) {
    return typeof value === "string" && value === value.trim()
      && parseIsoDateUtc(value) !== null && value <= todayIso();
  }

  function evidenceFields(prefix, c = {}) {
    if (isStarter(c)) return "";
    const id = escH(prefix);
    return `
      <p class="hintline mt3" id="${id}-hint">Optional: link to a public post and record the day you saw it. Links aren’t verified.</p>
      <div class="mod-form-grid mt2">
        <div>
          <label class="flabel" for="${id}-source">Public source URL</label>
          <input type="url" name="evidenceUrl" id="${id}-source" value="${escH(c.evidenceUrl)}" placeholder="https://…" aria-describedby="${id}-hint ${id}-source-error">
          <p class="field-error" hidden id="${id}-source-error" role="alert"></p>
        </div>
        <div>
          <label class="flabel" for="${id}-date">Observed on</label>
          <input type="date" name="observedAt" id="${id}-date" value="${escH(c.observedAt)}" max="${todayIso()}" aria-describedby="${id}-hint ${id}-date-error">
          <p class="field-error" hidden id="${id}-date-error" role="alert"></p>
        </div>
      </div>`;
  }

  function readEvidence(form, focusError = true) {
    const source = form.elements.namedItem("evidenceUrl");
    const date = form.elements.namedItem("observedAt");
    if (!source || !date) return {};
    const evidenceUrl = source.value.trim(), observedAt = date.value;
    let invalid;
    function mark(field, message) {
      field.setAttribute("aria-invalid", message ? "true" : "false");
      const error = $(field.id + "-error");
      error.hidden = !message;
      error.textContent = message;
      if (message && !invalid) invalid = field;
    }
    mark(source, evidenceUrl && !publicLink(evidenceUrl) ? "Use a complete HTTPS link without login details."
      : !evidenceUrl && observedAt ? "Add the public source link or clear the date." : "");
    mark(date, date.validity.badInput || (observedAt && !validObservationDate(observedAt))
      ? "Choose a valid date no later than today."
      : evidenceUrl && !observedAt ? "Add the day you saw this source." : "");
    if (!invalid) return { evidenceUrl, observedAt };
    if (focusError) invalid.focus();
    return null;
  }

  function citation(c) {
    const record = escH(c.source) + (c.checkedAt ? " · Recorded " + escH(c.checkedAt) : "");
    if (!c.evidenceUrl) return record + " · No citation";
    return record + ` · <a data-comp-evidence href="${escH(c.evidenceUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Open public source for ${escH(c.name)} in a new tab">Public source</a> · Observed ${escH(c.observedAt)}`;
  }

  function normalizeItem(x) {
    if (!x || typeof x !== "object" || !x.id) return null;
    const note = String(x.topHookNote ?? x.hook ?? "").trim().slice(0, 500);
    const evidenceUrl = !isStarter(x) && validObservationDate(x.observedAt) ? publicLink(x.evidenceUrl) : "";
    return {
      id: String(x.id),
      name: String(x.name || "").trim(),
      platform: String(x.platform || "Instagram").trim(),
      handle: String(x.handle || "").trim(),
      url: publicLink(x.url),
      evidenceUrl,
      observedAt: evidenceUrl ? x.observedAt : "",
      followers: parseOptionalMetric(x.followers),
      cadence: parseOptionalMetric(x.cadence, 100),
      format: String(x.format || "Post").trim(),
      hook: note,
      topHookNote: note,
      contentPillars: parsePillars(x.contentPillars),
      source: String(x.source || "Manual public note").trim(),
      starter: isStarter(x),
      checkedAt: isStarter(x) ? "" : String(x.checkedAt || "").trim()
    };
  }

  function normalizeBskyActor(raw) {
    let val = String(raw || "").trim();
    const profileMatch = /^https?:\/\/(?:www\.)?bsky\.app\/profile\/([^/?#]+)/i.exec(val);
    if (profileMatch) {
      try { val = decodeURIComponent(profileMatch[1]); } catch { val = profileMatch[1]; }
    }
    const clean = val.replace(/^@+/, "").toLowerCase();
    if (!clean || clean.length > 253) return "";
    if (/^did:(?:plc|web):[a-z0-9._:%-]+$/i.test(clean)) return clean;
    if (/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(clean)) return clean;
    return "";
  }

  function csvCell(value) {
    if (value === null || value === undefined) return "";
    let s = String(value).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    if (/^'?\s*[=+\-@|]|^'?[\t\r]/.test(s)) s = "'" + s;
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) || "[]");
      items = Array.isArray(raw) ? raw.map(normalizeItem).filter(Boolean) : [];
    } catch { items = []; }
    try {
      const m = JSON.parse(localStorage.getItem(META_KEY) || "null");
      if (m && typeof m === "object") {
        meta = {
          niche: Object.hasOwn(SUGGESTION_BANK, m.niche) ? m.niche : "Creative & Video Agency",
          dismissed: Array.isArray(m.dismissed) ? m.dismissed : []
        };
      }
    } catch {}
  }

  function saveItems(next) {
    if (next.length > 200) {
      toast("Competitor not saved. Remove a record before adding another. This browser holds up to 200.");
      return false;
    }
    try {
      const raw = JSON.stringify(next);
      localStorage.setItem(KEY, raw);
      window.recordBackupBaselineKey?.(KEY, raw);
      items = next;
      return true;
    } catch {
      toast("Changes not saved. Check browser storage and try again.");
      return false;
    }
  }

  function saveMeta() {
    try {
      const raw = JSON.stringify(meta);
      localStorage.setItem(META_KEY, raw);
      window.recordBackupBaselineKey?.(META_KEY, raw);
      return true;
    } catch {
      toast("Preferences not saved. Check browser storage and try again.");
      return false;
    }
  }

  // ---- Read honest local workspace signals (sm-posts, sm-accounts / accounts list, sm-stats) ----
  const ownedBenchmarkSelection = new Map();

  function benchmarkScope() {
    return String($("p-workspace")?.value || "");
  }

  function benchmarkAccounts(platform, scope = benchmarkScope()) {
    if (scope) {
      if (!backend.token || String(workspaceId) !== scope || !currentDraftMembership(scope)) return [];
      return (typeof connections !== "undefined" ? connections : [])
        .filter(row => row.platform === platform && row.handle && isConnectedAccount(platform, row.handle))
        .map(row => row.handle)
        .filter((handle, index, roster) => !isPlaceholderAccountHandle(handle) && roster.findIndex(x => sameAccount(x, handle)) === index);
    }
    return accountsForPlatform(platform, { withFallback: false }).filter(handle =>
      !isPlaceholderAccountHandle(handle) &&
      (!!savedPostAccount({ platform, account: handle }) || isConnectedAccount(platform, handle)) &&
      !PLATFORMS.some(row => basePlatform(row.name) === platform && sameAccount(row.user, handle) && isUnconnectedStarterAccount(row)));
  }

  function benchmarkScopeKey(platform, scope) {
    return scope + "|" + platform;
  }

  function selectedBenchmarkAccount(platform, roster, scope) {
    const key = benchmarkScopeKey(platform, scope);
    const selected = ownedBenchmarkSelection.get(key);
    if (selected) return roster.find(handle => sameAccount(handle, selected)) || "";
    return roster.length === 1 ? roster[0] : "";
  }

  function collectWorkspaceSignals() {
    const today = todayIso();
    const workspace = benchmarkScope();
    const byPlatform = new Map();
    const ensure = plat => {
      if (!byPlatform.has(plat)) {
        const roster = benchmarkAccounts(plat, workspace);
        byPlatform.set(plat, {
          platform: plat,
          accounts: roster.map(handle => ({ handle })),
          focusAccount: selectedBenchmarkAccount(plat, roster, workspace),
          workspace,
          postsCount: 0,
          draftCount: 0,
          reviewCount: 0,
          readyCount: 0,
          postedCount: 0,
          datedCount: 0,
          last7dCount: 0,
          next7dCount: 0,
          formatCounts: new Map(),
          texts: [],
          followers: null,
          reach: null,
          engagement: null,
          posts7d: null,
          engagementRate: null,
          statDate: "",
          statSource: ""
        });
      }
      return byPlatform.get(plat);
    };

    for (const plat of Object.keys(LIMITS)) {
      if (benchmarkAccounts(plat, workspace).length) ensure(plat);
    }

    const personalPosts = readStorageJson("sm-posts", []);
    const allPosts = workspace
      ? posts.filter(post => String(post.workspace_id || "") === workspace)
      : (Array.isArray(personalPosts) ? personalPosts : []).filter(post => post && !post.workspace_id);
    let totalPosts = 0;
    for (const p of allPosts) {
      if (!p || typeof p !== "object" || !p.platform) continue;
      const plat = resolvePlatformSafe(p.platform);
      if (!plat) continue;
      const bucket = ensure(plat);
      if (bucket.focusAccount && !sameAccount(bucket.focusAccount, p.account)) continue;
      totalPosts++;
      bucket.postsCount++;
      const status = String(p.status || "draft").toLowerCase();
      if (status === "posted") bucket.postedCount++;
      else if (status === "ready") bucket.readyCount++;
      else if (status === "review") bucket.reviewCount++;
      else bucket.draftCount++;

      const fmt = normalizeFormatLabel(p.post_type ?? p.type ?? p.format);
      bucket.formatCounts.set(fmt, (bucket.formatCounts.get(fmt) || 0) + 1);

      const caption = String(p.text || "").trim();
      if (caption) bucket.texts.push(caption.toLowerCase());

      if (p.date) {
        const delta = diffDaysIso(p.date, today);
        if (delta !== null) {
          bucket.datedCount++;
          if (delta <= 0 && delta >= -6) bucket.last7dCount++;
          if (delta >= 0 && delta <= 6 && status !== "posted") bucket.next7dCount++;
        }
      }
    }

    // Analytics in this build is personal; do not use it as evidence for a team.
    const rawStats = workspace ? [] : readStorageJson("sm-stats", []);
    const statsByPlat = new Map();
    if (Array.isArray(rawStats)) {
      rawStats.forEach((s, idx) => {
        if (!s || typeof s !== "object" || !s.platform) return;
        const dStr = String(s.date || "").trim();
        if (parseIsoDateUtc(dStr) === null || dStr > today) return;
        const plat = resolvePlatformSafe(s.platform);
        if (!plat) return;
        const selected = ensure(plat).focusAccount;
        if (selected ? !sameAccount(selected, s.account) : !!String(s.account || "").trim()) return;
        if (!statsByPlat.has(plat)) statsByPlat.set(plat, []);
        statsByPlat.get(plat).push({ s, idx });
      });
    }
    for (const [plat, rows] of statsByPlat.entries()) {
      rows.sort((a, b) => String(b.s.date || "").localeCompare(String(a.s.date || "")) || b.idx - a.idx);
      const latest = rows[0].s;
      const bucket = ensure(plat);
      bucket.followers = parseOptionalMetric(latest.followers);
      bucket.reach = parseOptionalMetric(latest.reach);
      bucket.engagement = parseOptionalMetric(latest.engagement);
      bucket.posts7d = parseOptionalMetric(latest.posts_count ?? latest.posts);
      bucket.engagementRate = bucket.reach > 0 && bucket.engagement !== null
        ? Math.round((bucket.engagement / bucket.reach) * 1000) / 10
        : null;
      bucket.statDate = String(latest.date || "").trim();
      bucket.statSource = analyticsSource(latest.source);
    }

    // Finalize derived fields per platform
    const activePlatforms = new Set();
    let savedAccountsCount = 0;
    for (const [plat, b] of byPlatform.entries()) {
      const sortedFormats = [...b.formatCounts.entries()].sort((a, c) => c[1] - a[1] || a[0].localeCompare(c[0]));
      b.formats = sortedFormats;
      b.primaryFormat = sortedFormats.length ? sortedFormats[0][0] + " (" + sortedFormats[0][1] + ")" : "";
      b.accountName = b.focusAccount || "Platform total";
      b.weeklyPace = b.posts7d;
      b.weeklyPaceSource = b.posts7d === null ? "no recorded cadence" : "Analytics 7-day record";
      if (b.postsCount > 0 || b.accounts.length > 0 || b.followers !== null) {
        activePlatforms.add(plat);
      }
      savedAccountsCount += b.accounts.length;
    }

    return { byPlatform, totalPosts, savedAccountsCount, activePlatforms };
  }

  function ownSnapshot(platform, signals) {
    const sig = signals || collectWorkspaceSignals();
    const b = sig.byPlatform.get(resolvePlatformSafe(platform));
    if (!b) {
      return {
        platform,
        accountName: "Platform total",
        focusAccount: "",
        workspace: benchmarkScope(),
        accounts: [],
        statSource: "",
        followers: null,
        reach: null,
        engagement: null,
        posts7d: null,
        engagementRate: null,
        statDate: "",
        postsCount: 0,
        draftCount: 0,
        reviewCount: 0,
        readyCount: 0,
        postedCount: 0,
        datedCount: 0,
        last7dCount: 0,
        next7dCount: 0,
        formatCounts: new Map(),
        formats: [],
        primaryFormat: "",
        texts: [],
        weeklyPace: null,
        weeklyPaceSource: "no recorded cadence"
      };
    }
    return b;
  }

  const PILLAR_STOPWORDS = new Set([
    "before", "after", "behind", "build", "public", "page", "pages", "weekly", "daily",
    "monthly", "client", "clients", "short", "long", "quick", "simple", "real", "your",
    "with", "from", "that", "this", "about", "into", "more", "best", "most", "every",
    "post", "posts", "content", "video", "videos", "story", "stories", "social", "media"
  ]);

  function stemPillarWord(w) {
    if (w.length >= 5 && w.endsWith("ies")) return w.slice(0, -3) + "y";
    if (w.length >= 5 && /(?:ses|xes|zes|ches|shes)$/.test(w)) return w.slice(0, -2);
    if (w.length >= 4 && w.endsWith("s") && !/(?:ss|us|is)$/.test(w)) return w.slice(0, -1);
    return w;
  }

  function tokenizeWords(text) {
    return String(text || "")
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter(w => w.length >= 3)
      .map(stemPillarWord);
  }

  function isPillarCovered(pillar, texts) {
    if (!pillar || !texts || !texts.length) return false;
    const clean = String(pillar).toLowerCase().trim();
    if (!clean) return false;
    const escPhrase = clean.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
    const exactRe = new RegExp("(?:^|[^a-z0-9])" + escPhrase + "(?:$|[^a-z0-9])", "i");
    if (texts.some(t => exactRe.test(t))) return true;

    const rawTokens = clean.split(/[^a-z0-9]+/).filter(w => w.length >= 3);
    const uniqueStems = [...new Set(rawTokens.map(stemPillarWord))];
    if (!uniqueStems.length) return false;
    const distinctive = [...new Set(rawTokens.filter(w => !PILLAR_STOPWORDS.has(w)).map(stemPillarWord))];

    return texts.some(t => {
      const words = new Set(tokenizeWords(t));
      if (uniqueStems.length === 1) return words.has(uniqueStems[0]);
      const matchedTotal = uniqueStems.filter(tok => words.has(tok)).length;
      const matchedDistinctive = distinctive.filter(tok => words.has(tok)).length;
      if (distinctive.length === 0) return matchedTotal >= 2;
      if (distinctive.length === 1) return matchedDistinctive === 1 && matchedTotal >= 2;
      return matchedDistinctive >= 2 || (matchedDistinctive >= 1 && matchedTotal >= 2);
    });
  }

  function buildCounterDraft(platform, format, leadComp, untappedPillar, leadHook) {
    const limit = (typeof LIMITS !== "undefined" && LIMITS && Number.isFinite(LIMITS[platform]))
      ? LIMITS[platform]
      : 2200;
    const refName = leadComp ? leadComp.name : "tracked competitor";

    if (limit <= 500) {
      if (untappedPillar) {
        return untappedPillar + ": [Share one specific observation or proof point here]\n\n[Close with one direct question to invite replies]";
      }
      if (leadHook) {
        return "My take on \"" + truncateText(leadHook, 110) + "\":\n[Add one honest example from your own work]";
      }
      return "[Share one specific lesson or behind-the-scenes update for " + platform + "]\n\n[End with a simple question]";
    }

    let opener = "";
    let structure = "";
    if (format === "Reel / Short") {
      opener = untappedPillar
        ? "Opening 3 seconds (visual hook): Show the real outcome of " + untappedPillar + " before explaining how you got there."
        : "Opening 3 seconds (visual hook): Show the finished result before walking through the steps.";
      structure = "Middle (15–30s): Break down 2–3 clear steps on screen with readable captions.\nClose: Ask one simple question in the caption to spark comments.";
    } else if (format === "Carousel") {
      opener = untappedPillar
        ? "Slide 1 (cover line): Three practical lessons from " + untappedPillar + " most people miss."
        : "Slide 1 (cover line): A quick step-by-step teardown from a real project.";
      structure = "Slides 2–4: Show one concrete before/after or real example per slide.\nLast slide: Invite readers to save this for later or reply with their setup.";
    } else if (format === "Long video") {
      opener = untappedPillar
        ? "First 15 seconds: Name the exact problem in " + untappedPillar + " and preview the finished setup."
        : "First 15 seconds: Show the end result upfront, then walk through how to build it.";
      structure = "Walkthrough: Cover the 3 key steps without filler.\nClose: Point viewers to one clear next step or question in the comments.";
    } else if (format === "Story") {
      opener = untappedPillar
        ? "Frame 1 (quick poll): Ask your audience what trips them up most about " + untappedPillar + "."
        : "Frame 1 (quick poll): Ask a short either/or question tied to your work this week.";
      structure = "Frame 2: Share your own quick clip or screenshot answer.\nFrame 3: Invite direct replies.";
    } else {
      opener = untappedPillar
        ? "Opening line: Share one real lesson or result from your own work on " + untappedPillar + "."
        : "Opening line: Start with one specific result, lesson, or observation from this week.";
      structure = "Body: Back it up with one real number, screenshot, or client example.\nClose: End with an honest question instead of a pitch.";
    }

    const refLines = [];
    if (untappedPillar) refLines.push("Focus pillar: " + untappedPillar);
    if (leadHook) refLines.push("Angle to beat (" + refName + "): " + truncateText(leadHook, 180));
    else refLines.push("Reference competitor: " + refName);

    return opener + "\n\n" + structure + "\n\n" + refLines.join("\n");
  }

  function buildPlaybookEntries(shownItems, signals) {
    const entries = [];
    const platforms = [...new Set(shownItems.map(x => x.platform))];

    for (const plat of platforms) {
      const comps = shownItems.filter(x => x.platform === plat);
      if (!comps.length) continue;
      const own = ownSnapshot(plat, signals);

      // Aggregate competitor formats
      const compFormatCounts = new Map();
      for (const c of comps) {
        const f = normalizeFormatLabel(c.format);
        compFormatCounts.set(f, (compFormatCounts.get(f) || 0) + 1);
      }
      const sortedCompFormats = [...compFormatCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      const topFormat = sortedCompFormats[0][0];

      // Aggregate competitor cadence
      const withCadence = comps.filter(c => c.cadence !== null && Number.isFinite(c.cadence));
      const cadenceLeader = withCadence.length
        ? withCadence.slice().sort((a, b) => b.cadence - a.cadence)[0]
        : null;
      const maxCadence = cadenceLeader ? cadenceLeader.cadence : null;
      const avgCadence = withCadence.length
        ? Math.round((withCadence.reduce((sum, c) => sum + c.cadence, 0) / withCadence.length) * 10) / 10
        : null;

      // Aggregate competitor followers
      const withFollowers = comps.filter(c => c.followers !== null && Number.isFinite(c.followers));
      const followerLeader = withFollowers.length
        ? withFollowers.slice().sort((a, b) => b.followers - a.followers)[0]
        : null;

      // Aggregate pillars and hooks
      const allPillars = [];
      const pillarSeen = new Set();
      for (const c of comps) {
        for (const p of c.contentPillars || []) {
          const k = p.toLowerCase();
          if (pillarSeen.has(k)) continue;
          pillarSeen.add(k);
          allPillars.push(p);
        }
      }
      const hooks = comps
        .map(c => ({ comp: c, text: String(c.topHookNote || c.hook || "").trim() }))
        .filter(h => h.text);

      // Choose lead competitor for attribution
      const leadComp = cadenceLeader
        || comps.find(c => normalizeFormatLabel(c.format) === topFormat && (c.topHookNote || c.hook))
        || comps.find(c => normalizeFormatLabel(c.format) === topFormat)
        || comps[0];
      const leadHookObj = hooks.find(h => h.comp.id === leadComp.id) || hooks[0] || null;
      const leadHook = leadHookObj ? leadHookObj.text : "";

      // Detect untapped pillars against real sm-posts captions
      const untappedPillars = allPillars.filter(p => !isPillarCovered(p, own.texts));
      const focusPillar = untappedPillars[0] || allPillars[0] || "";

      // Column 1: What you're doing (strictly from real local signals)
      let ownPrimary = "";
      let ownFormatsLine = "";
      if (own.postsCount === 0) {
        ownPrimary = "No posts in this queue.";
      } else {
        const statusParts = [];
        if (own.readyCount) statusParts.push(own.readyCount + " ready");
        if (own.draftCount) statusParts.push(own.draftCount + " " + (own.draftCount === 1 ? "draft" : "drafts"));
        if (own.reviewCount) statusParts.push(own.reviewCount + " in review");
        if (own.postedCount) statusParts.push(own.postedCount + " posted");
        const paceNote = own.next7dCount > 0
          ? "; " + own.next7dCount + " dated in the next 7 days"
          : (own.last7dCount > 0 ? "; " + own.last7dCount + " dated in the last 7 days" : own.datedCount ? "" : "; no posting dates set yet");
        ownPrimary = pluralWord(own.postsCount, "post", "posts") + " in your " + plat + " queue"
          + (statusParts.length ? " (" + statusParts.join(", ") + paceNote + ")." : ".");
        const fmtList = own.formats.map(([f, n]) => f + " (" + n + ")").join(", ");
        const missingTopFormat = (own.formatCounts.get(topFormat) || 0) === 0;
        ownFormatsLine = "Formats used: " + fmtList + (missingTopFormat ? ". No " + topFormat + " in this queue." : ".");
      }

      const engLabel = own.engagementRate !== null ? own.engagementRate + "%" : "—";
      const ownMetricsLine = !own.statDate ? "" : "Followers: " + fmtCount(own.followers)
        + " · 7-day posts: " + fmtCount(own.posts7d)
        + " · Reach: " + fmtCount(own.reach)
        + " · Engagement by reach: " + engLabel;

      // Column 2: What competitors are doing
      let compPrimary = "";
      if (comps.length === 1) {
        const only = comps[0];
        compPrimary = only.name + " focuses on " + topFormat
          + (only.cadence !== null ? " at " + fmtPace(only.cadence) + "." : " (posting pace not logged yet).");
      } else {
        const topCount = sortedCompFormats[0][1];
        const cadencePart = maxCadence !== null
          ? " Logged pace averages " + fmtPace(avgCadence) + (maxCadence > avgCadence ? " (up to " + fmtPace(maxCadence) + " from " + cadenceLeader.name + ")." : ".")
          : " Posting pace isn't logged on these accounts yet.";
        compPrimary = topCount + " of " + comps.length + " tracked accounts lean on " + topFormat + "." + cadencePart;
      }

      const compHookLine = leadHook
        ? "Hook noted (" + (leadHookObj ? leadHookObj.comp.name : leadComp.name) + "): \"" + truncateText(leadHook, 140) + "\""
        : "";
      const compMetricsLine = !followerLeader ? ""
        : (comps.length === 1 ? "Followers: " : "Most followers recorded: " + followerLeader.name + " · ")
          + fmtCount(followerLeader.followers);

      // Column 3: How to improve (concrete, specific gap analysis)
      const ownTopFormatCount = own.formatCounts.get(topFormat) || 0;
      const missingFormat = ownTopFormatCount === 0;
      const hasCadenceGap = maxCadence !== null && own.weeklyPace !== null && own.weeklyPace < maxCadence;
      const hasUntappedPillar = untappedPillars.length > 0;

      let improveHeadline = "";
      let improveDetail = "";

      if (own.postsCount === 0) {
        // Analytics describes a past week. Queue contents alone cannot establish
        // whether this account is active or whether it has ever published.
        improveHeadline = "Try a " + topFormat + " on " + plat + (focusPillar ? " about " + focusPillar : "") + ".";
        improveDetail = own.accounts.length
          ? "The draft opens in Compose without a publishing date."
          : "Add your " + plat + " handle in Accounts before scheduling.";
      } else if (missingFormat && hasCadenceGap) {
        const addCount = own.weeklyPace !== null ? Math.min(3, Math.max(1, Math.ceil(maxCadence - own.weeklyPace))) : 2;
        improveHeadline = "Add " + pluralFormat(addCount, topFormat) + " to close the format and " + fmtPace(maxCadence) + " pace gap.";
        improveDetail = "You have " + own.formats.map(([f, n]) => pluralFormat(n, f)).join(", ") + " queued, with no " + topFormat + " yet. "
          + (own.weeklyPace !== null
            ? "Your pace is " + fmtPace(own.weeklyPace) + " vs " + fmtPace(maxCadence) + "."
            : "Your drafts don't have dates yet while " + cadenceLeader.name + " posts " + fmtPace(maxCadence) + ".")
          + (hasUntappedPillar ? " Start with " + untappedPillars[0] + "; none of your drafts cover it yet." : "");
      } else if (missingFormat) {
        improveHeadline = "Test a " + topFormat + " on " + plat + (hasUntappedPillar ? " using " + untappedPillars[0] : "") + ".";
        improveDetail = "Your current " + plat + " posts use " + own.formats.map(([f, n]) => f + " (" + n + ")").join(", ")
          + ", while " + leadComp.name + " relies on " + topFormat + ". Mixing in one " + topFormat + " lets you compare real reach in Analytics.";
      } else if (hasCadenceGap) {
        if (own.weeklyPace === null) {
          improveHeadline = "Put dates on your " + pluralWord(own.postsCount, plat + " draft", plat + " drafts") + " to build weekly rhythm.";
          improveDetail = cadenceLeader.name + " posts " + fmtPace(maxCadence) + ", while your queued " + plat + " drafts aren't scheduled yet."
            + (hasUntappedPillar ? " Pair your next dated slot with " + untappedPillars[0] + "." : "");
        } else {
          const addCount = Math.min(3, Math.max(1, Math.ceil(maxCadence - own.weeklyPace)));
          improveHeadline = "Move from " + fmtPace(own.weeklyPace) + " toward " + fmtPace(maxCadence) + " by scheduling " + pluralFormat(addCount, topFormat, "more") + ".";
          improveDetail = "You already use " + topFormat + ", so pace is the main gap (" + own.weeklyPaceSource + ")."
            + (hasUntappedPillar ? " Use the extra slot for " + untappedPillars[0] + ", which isn't in your queue yet." : "");
        }
      } else if (hasUntappedPillar) {
        improveHeadline = "Cover " + untappedPillars[0] + " in your next " + topFormat + ".";
        improveDetail = "None of your " + pluralWord(own.postsCount, plat + " post", plat + " posts") + " touch " + untappedPillars[0] + " yet, even though tracked competitors return to it."
          + (maxCadence === null ? " Log posts/week on " + leadComp.name + " to compare pace too." : "");
      } else {
        improveHeadline = "You're already using " + topFormat + " on " + plat + ". Test a sharper opening line.";
        improveDetail = (maxCadence !== null && own.weeklyPace !== null
          ? "Your pace (" + fmtPace(own.weeklyPace) + ") matches or beats tracked competitors (" + fmtPace(maxCadence) + "). "
          : "")
          + (leadHook
            ? "Publish your own proof-backed counter-take to " + (leadHookObj?.comp || leadComp).name + "'s hook."
            : "Log a top hook note or weekly cadence on " + leadComp.name + " below to spot narrower gaps.");
      }

      const id = "pb-" + plat.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const draftText = buildCounterDraft(plat, topFormat, leadHookObj?.comp || leadComp, focusPillar, leadHook);
      const channelAccountLabel = own.focusAccount || (own.accounts.length ? "Platform total" : "No saved account");
      const metricsProvenance = own.workspace ? "Personal Analytics is not included in Team comparisons."
        : own.statDate ? own.statSource + " · " + own.statDate
        : "No Analytics record for this scope.";

      entries.push({
        id,
        platform: plat,
        compCountLabel: pluralWord(comps.length, "competitor", "competitors"),
        channelAccountLabel,
        accounts: own.accounts,
        account: own.focusAccount,
        metricsProvenance,
        competitors: comps,
        ownPrimary,
        ownFormatsLine,
        ownMetricsLine,
        compPrimary,
        compPillars: allPillars,
        compHookLine,
        compMetricsLine,
        improveHeadline,
        improveDetail,
        draftPlan: {
          platform: plat,
          account: own.focusAccount,
          workspace: own.workspace,
          format: topFormat,
          draftText,
          sourceLabel: (leadHookObj?.comp || leadComp).name,
          pillars: focusPillar ? [focusPillar] : allPillars.slice(0, 3)
        }
      });
    }

    return entries;
  }

  async function sendDraftToCompose(platform, format, hookText, sourceName, pillars, opts) {
    const isCounter = Boolean(opts?.counterPost);
    const platEl = $("p-platform");
    const textEl = $("p-text");
    if (!textEl || !platEl || ![...platEl.options].some(o => o.value === platform)) {
      return toast("This platform is not available in Compose.");
    }
    if (needsWorkspaceSetup("composer")) {
      openSection("composer");
      return toast("Set up Compose first, then return to the Competitors page to use this idea.");
    }
    if (editId) {
      openSection("composer");
      textEl.focus();
      return toast("Finish or cancel the queued post edit before opening a competitor draft. Your edit is unchanged.");
    }

    const current = collectComposerDraft();
    if (current.workspace && !currentDraftMembership(current.workspace)) {
      return toast("Choose Personal or a workspace where you can edit before opening this draft.");
    }
    const scope = String(current.workspace || "");
    if (isCounter && opts.workspace !== scope) return toast("Workspace changed. Refresh the comparison before drafting.");
    const roster = benchmarkAccounts(platform, scope);
    let destination = opts?.account || selectedBenchmarkAccount(platform, roster, scope);
    if (!destination && roster.length > 1) {
      if (isCounter) {
        const picker = document.querySelector(`[data-benchmark-account="${CSS.escape(platform)}"]`);
        picker?.focus();
        return toast("Choose the account to compare before drafting a counter-post.");
      }
      destination = await askChoice("Choose the account for this " + platform + " draft.", "", roster);
      if (!destination) return;
      if (editId || JSON.stringify(collectComposerDraft()) !== JSON.stringify(current)) {
        return toast("Your current draft changed. Review it and try again.");
      }
    }
    if (draftHasContent({ ...current, workspace: "" })) {
      const label = current.workspace ? "workspace" : "Personal";
      const ok = await askConfirm(
        "Replace your current " + label + " draft with this competitor idea? Existing caption, media, schedule and post settings will be cleared. Posts in the queue will not change.",
        { safeDefault: true, okLabel: "Replace draft" }
      );
      if (!ok) return;
      if (editId || JSON.stringify(collectComposerDraft()) !== JSON.stringify(current)) {
        return toast("Your draft changed while the confirmation was open. Review it and try again.");
      }
      if (current.workspace && !currentDraftMembership(current.workspace)) {
        return toast("Your workspace access changed. Your draft was not replaced.");
      }
    }

    if (destination && !benchmarkAccounts(platform, scope).some(handle => sameAccount(handle, destination))) {
      return toast("That account is no longer available. Your draft was not replaced.");
    }
    let body = String(hookText || "").trim();
    if (!isCounter) {
      const cleanPillars = parsePillars(pillars);
      const limit = Number.isFinite(LIMITS[platform]) ? LIMITS[platform] : 2200;
      const pillarBlock = cleanPillars.length ? "\n\nContent pillars: " + cleanPillars.join(", ") : "";
      const tail = "\n\n[Add your own proof, example, and closing question (reference: " + sourceName + ")]";
      if (body.length + pillarBlock.length + tail.length <= limit) body += pillarBlock + tail;
      else if (body.length + tail.length <= limit) body += tail;
    }
    resetComposerSettings();
    applyComposerDraft({ platform, account: destination || "", type: FORMAT_TO_TYPE[format] || "post", text: body, workspace: current.workspace });
    openSection("composer");
    saveComposerDraft();
    textEl.focus();
    toast((isCounter ? "Counter-post idea" : "Competitor idea") + " opened as an unscheduled draft for " + platform + (destination ? " · " + destination : " (no account selected)") + ".");
  }

  function renderBskyResult() {
    const box = $("comp-bsky-result");
    const btn = $("comp-bsky-btn");
    if (btn) {
      btn.disabled = bskyState.loading;
      btn.textContent = bskyState.loading ? "Looking up…" : "Look up profile";
      btn.setAttribute("aria-busy", String(bskyState.loading));
    }
    if (!box) return;
    if (bskyState.loading) {
      box.innerHTML = '<p class="hintline">Checking Bluesky public profile…</p>';
      return;
    }
    if (bskyState.error) {
      box.innerHTML = `<p class="hintline">${escH(bskyState.error)}</p>`;
      return;
    }
    const p = bskyState.profile;
    if (!p) {
      box.innerHTML = "";
      return;
    }
    box.innerHTML = `
      <div class="comp-api-card mt3">
        <div class="meta">
          <strong>${escH(p.displayName)}</strong>
          <span class="meta-text">${escH(p.handle)}</span>
          <span class="mod-badge ok">Bluesky public API</span>
        </div>
        <p class="desc">Followers: ${fmtCount(p.followers)} · Public posts: ${fmtCount(p.postsCount)} · Posts per week: —</p>
        <div class="row">
          <button type="button" class="btn" data-bsky-track>Track profile</button>
          <button type="button" class="ghost small" data-bsky-fill>Fill form below</button>
          <button type="button" class="plain" data-bsky-clear>Clear</button>
        </div>
      </div>
    `;
  }

  async function lookupBlueskyProfile() {
    const input = $("comp-bsky-handle");
    const actor = normalizeBskyActor(input?.value || "");
    if (!actor) {
      bskyState = {
        loading: false,
        error: "Enter a Bluesky handle (like bsky.app or creator.bsky.social) or a profile URL.",
        profile: null
      };
      renderBskyResult();
      input?.focus();
      return;
    }
    const seq = ++bskyLookupSeq;
    bskyState = { loading: true, error: "", profile: null };
    renderBskyResult();
    const controller = typeof AbortController === "function" ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
    try {
      const url = BSKY_PROFILE_ENDPOINT + "?actor=" + encodeURIComponent(actor);
      const res = await fetch(url, {
        method: "GET",
        headers: { Accept: "application/json" },
        credentials: "omit",
        cache: "no-store",
        referrerPolicy: "no-referrer",
        redirect: "error",
        signal: controller ? controller.signal : undefined
      });
      if (seq !== bskyLookupSeq) return;
      if (!res.ok) {
        bskyState = {
          loading: false,
          error: res.status === 400 || res.status === 404
            ? "Couldn't find a public Bluesky profile for @" + actor + ". Check the handle or log notes manually below."
            : "Bluesky's public API returned status " + res.status + ". Try again later or enter notes manually below.",
          profile: null
        };
        renderBskyResult();
        return;
      }
      const rawText = await res.text();
      if (rawText.length > 524288) throw new Error("Response too large");
      const data = JSON.parse(rawText);
      if (seq !== bskyLookupSeq) return;
      const cleanHandle = String(data?.handle || actor).trim().replace(/^@+/, "");
      const displayName = String(data?.displayName || cleanHandle).trim();
      const followers = parseOptionalMetric(data?.followersCount);
      const postsCount = parseOptionalMetric(data?.postsCount);
      bskyState = {
        loading: false,
        error: "",
        profile: {
          displayName,
          handle: "@" + cleanHandle,
          url: "https://bsky.app/profile/" + encodeURIComponent(cleanHandle),
          followers,
          postsCount,
          source: "Bluesky public API (app.bsky.actor.getProfile)"
        }
      };
      renderBskyResult();
    } catch (err) {
      if (seq !== bskyLookupSeq) return;
      const timedOut = err && err.name === "AbortError";
      bskyState = {
        loading: false,
        error: timedOut
          ? "Bluesky lookup timed out after 8 seconds. You can still log public notes manually below."
          : "Couldn't reach public.api.bsky.app. You may be offline or blocked. Enter public notes manually below.",
        profile: null
      };
      renderBskyResult();
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  function exportCompetitorsCsv() {
    const pf = $("comp-filter-plat")?.value || "";
    const shown = pf ? items.filter(x => x.platform === pf) : items;
    if (!shown.length) {
      if (typeof toast === "function") toast("No tracked competitors to export yet.");
      return;
    }
    const signals = collectWorkspaceSignals();
    const header = [
      "row_type",
      "account",
      "handle",
      "platform",
      "followers",
      "cadence_or_volume",
      "primary_format",
      "content_pillars",
      "top_hook_note",
      "source",
      "public_url",
      "checked_at",
      "evidence_url",
      "observed_at"
    ];
    const rows = [header.join(",")];
    const platforms = [...new Set(shown.map(x => x.platform))];
    for (const plat of platforms) {
      const own = ownSnapshot(plat, signals);
      rows.push([
        "workspace",
        "You (" + own.accountName + ")",
        "",
        plat,
        own.followers !== null && Number.isFinite(own.followers) ? String(own.followers) : "—",
        own.posts7d !== null ? own.posts7d + "/wk (" + own.postsCount + " queued)" : own.postsCount + " queued",
        own.primaryFormat || "—",
        "—",
        "—",
        own.statSource || "Queue only; no Analytics for this scope",
        "",
        own.statDate || "—",
        "",
        ""
      ].map(csvCell).join(","));
      for (const c of shown.filter(x => x.platform === plat)) {
        rows.push([
          isStarter(c) ? "starter_example" : "competitor",
          c.name,
          c.handle,
          c.platform,
          c.followers !== null && Number.isFinite(c.followers) ? String(c.followers) : "—",
          c.cadence !== null && Number.isFinite(c.cadence) ? c.cadence + "/wk" : "—",
          c.format || "—",
          c.contentPillars.length ? c.contentPillars.join(" | ") : "—",
          c.topHookNote || "—",
          c.source || "Manual public note",
          c.url || "",
          c.checkedAt || "—",
          c.evidenceUrl,
          c.observedAt
        ].map(csvCell).join(","));
      }
    }
    const csv = "\uFEFF" + rows.join("\n") + "\n";
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    const slug = pf ? "-" + pf.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : "";
    a.href = URL.createObjectURL(blob);
    a.download = "omnisocial-competitors" + slug + "-" + todayIso() + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    if (typeof toast === "function") {
      toast("Competitor records and any saved examples exported as CSV.");
    }
  }

  function mountWikipediaRankings() {
    const HOST = "https://wikimedia.org";
    const BASE = HOST + "/api/rest_v1/metrics/pageviews/top/en.wikipedia.org/all-access/";
    const DOC = "https://github.com/AsadDev42/OmniSocial";
    const form = $("comp-wiki-form"), date = $("comp-wiki-date"), status = $("comp-wiki-status");
    const results = $("comp-wiki-results"), list = $("comp-wiki-list"), source = $("comp-wiki-source");
    const button = form.querySelector("button"), download = $("comp-wiki-export");
    const minimum = "2015-07-01", dayMs = 86400000, maxBytes = 512 * 1024;
    const maximum = () => new Date(Date.now() - dayMs).toISOString().slice(0, 10);
    let snapshot = null, request = null;
    date.min = minimum;
    date.max = maximum();
    date.value = new Date(Date.now() - 2 * dayMs).toISOString().slice(0, 10);

    function reset() {
      if (request) request.abort();
      request = null;
      button.disabled = false;
      snapshot = null;
      results.hidden = true;
      source.removeAttribute("href");
      list.replaceChildren();
    }

    function readRankings(data, day) {
      const item = data?.items?.[0], [year, month, dd] = day.split("-");
      if (data?.items?.length !== 1 || !item || item.project !== "en.wikipedia" || item.access !== "all-access" ||
          item.year !== year || item.month !== month || item.day !== dd ||
          !Array.isArray(item.articles) || item.articles.length > 1000) throw new Error("source");
      const rankings = new Map();
      for (const row of item.articles) {
        if (!row || !Number.isSafeInteger(row.rank) || row.rank < 1 || row.rank > 1000 ||
            !Number.isSafeInteger(row.views) || row.views < 0 ||
            typeof row.article !== "string" || !row.article || row.article.length > 500 ||
            rankings.has(row.article)) throw new Error("source");
        rankings.set(row.article, { rank: row.rank, title: row.article, views: row.views });
      }
      return [...rankings.values()].filter(row => !/^(?:Main_Page$|Special:|Wikipedia:|Portal:|Talk:|Help:|File:|Category:|Draft:|Template:|User:)/i.test(row.title) &&
        !/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069\ud800-\udfff]/u.test(row.title))
        .sort((a, b) => a.rank - b.rank).slice(0, 20);
    }

    async function boundedJson(response) {
      const declared = Number(response.headers.get("Content-Length") || 0);
      if (!response.body || declared > maxBytes || !/^application\/json\b/i.test(response.headers.get("Content-Type") || ""))
        throw new Error("source");
      const reader = response.body.getReader(), decoder = new TextDecoder("utf-8", { fatal: true });
      let bytes = 0, text = "";
      try {
        for (;;) {
          const chunk = await reader.read();
          if (chunk.done) break;
          bytes += chunk.value.byteLength;
          if (bytes > maxBytes) throw new Error("source");
          text += decoder.decode(chunk.value, { stream: true });
        }
        return JSON.parse(text + decoder.decode());
      } catch (err) {
        reader.cancel().catch(() => {});
        throw err;
      }
    }

    date.addEventListener("input", () => {
      reset();
      status.textContent = "Date changed. Load Wikipedia rankings for this day.";
    });
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (request) return;
      reset();
      const day = date.value;
      date.max = maximum();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day < minimum || day > date.max || !date.validity.valid) {
        status.textContent = "Choose a completed UTC day from July 1, 2015 onward.";
        date.focus();
        return;
      }
      const url = BASE + day.replaceAll("-", "/");
      const controller = new AbortController();
      request = controller;
      button.disabled = true;
      status.textContent = "Loading English Wikipedia rankings…";
      const timer = setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch(url, {
          method: "GET", mode: "cors", credentials: "omit", referrerPolicy: "no-referrer",
          redirect: "error", headers: { Accept: "application/json", "Api-User-Agent": `OmniSocial Wikipedia rankings/1.0 (${DOC})` },
          signal: controller.signal
        });
        if (response.status === 404) throw new Error("date");
        if (response.status === 429) throw new Error("rate");
        if (!response.ok) throw new Error("http");
        const rows = readRankings(await boundedJson(response), day);
        if (request !== controller || date.value !== day) return;
        if (!rows.length) {
          status.textContent = "Wikimedia returned no ranked articles for this date. Try an earlier day.";
          return;
        }
        const obtained = new Date().toISOString(), localRows = document.createDocumentFragment();
        rows.forEach(row => {
          const el = document.createElement("li"), title = document.createElement("a"), views = document.createElement("span");
          title.href = "https://en.wikipedia.org/wiki/" + encodeURIComponent(row.title);
          title.rel = "noopener noreferrer";
          title.target = "_blank";
          title.textContent = row.title.replaceAll("_", " ");
          views.textContent = row.views.toLocaleString("en-US") + " views";
          el.value = row.rank;
          el.append(title, views);
          localRows.append(el);
        });
        list.replaceChildren(localRows);
        source.href = url;
        snapshot = { rows, day, obtained, url };
        results.hidden = false;
        status.textContent = `${rows.length} pages · ${day} UTC · Loaded ${obtained.slice(0, 16).replace("T", " ")} UTC. Main Page and common non-article entries are omitted; ranks are Wikimedia's.`;
      } catch (err) {
        if (request !== controller || date.value !== day) return;
        status.textContent = err.message === "date" ? "Wikimedia has no rankings for this day. Try an earlier date."
          : err.message === "rate" ? "Wikimedia is limiting requests. Wait before trying again."
          : err.message === "source" || err instanceof SyntaxError ? "Wikimedia returned an unexpected response. No rankings were shown."
          : controller.signal.aborted ? "Wikimedia did not respond in time. Try again."
          : "Wikipedia rankings could not load. Check your connection and try again.";
      } finally {
        clearTimeout(timer);
        if (request === controller) { request = null; button.disabled = false; }
      }
    });

    const csvCell = value => {
      const raw = String(value);
      return '"' + (/^'?\s*[=+\-@|]|^'?[\t\r]/.test(raw) ? "'" : "") + raw.replaceAll('"', '""') + '"';
    };
    download.addEventListener("click", () => {
      if (!snapshot || snapshot.day !== date.value) return;
      const { rows, day, obtained, url } = snapshot;
      const csv = [["Source", "Project", "Scope", "Date (UTC)", "Retrieved at (UTC)", "Rank", "Article", "Page views", "Source URL"],
        ...rows.map(row => ["Wikimedia Analytics API", "English Wikipedia", "Worldwide", day, obtained, row.rank, row.title, row.views, url])]
        .map(row => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
      const file = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = file;
      link.download = "omnisocial-wikipedia-" + day + ".csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(file), 4000);
    });
  }

  function mount() {
    const sec = $("s-competitors");
    if (!sec || $("comp-mounted")) return;
    const platOpts = (typeof PLATFORM_DEFS !== "undefined" ? PLATFORM_DEFS : [{ name: "Instagram" }])
      .map(p => `<option value="${escH(p.name)}">${escH(p.name)}</option>`).join("");
    const nicheOpts = Object.keys(SUGGESTION_BANK)
      .map(n => `<option value="${escH(n)}">${escH(n)}</option>`).join("");
    const apiCardsHtml = PUBLIC_API_CONNECTORS.map(conn => `
      <article class="comp-api-card">
        <div class="meta">
          <span class="mod-badge ${escH(conn.badgeCls)}">${escH(conn.status)}</span>
          <span class="meta-text">${escH(conn.quota)}</span>
        </div>
        <h3>${escH(conn.name)}</h3>
        <p class="desc">${escH(conn.summary)}</p>
        <div class="row"><span class="meta-text">${escH(conn.access)}</span></div>
      </article>
    `).join("");

    sec.innerHTML = `
      <div id="comp-mounted">
        <div class="pagehead">
          <div>
            <h1 class="pagetitle">Competitor intelligence</h1>
            <p class="sub">Keep notes on public accounts in your niche, compare them with your own queue and metrics, and turn real gaps into post drafts.</p>
          </div>
          <div class="row shell-page-actions">
            <label class="row"><span class="meta-text">Niche</span>
              <select id="comp-niche" aria-label="Workspace niche for competitor suggestions" class="sel-auto">${nicheOpts}</select>
            </label>
          </div>
        </div>
        <div class="mod-notice"><b>No guesswork:</b> OmniSocial doesn't invent private numbers or turn blanks into zero. Anything you haven't recorded or pulled from an official public source stays <code>—</code>.</div>
        <section class="mod-card mb4" id="comp-playbook-card" aria-labelledby="comp-playbook-title">
          <div class="mod-card-head">
            <div>
              <h2 id="comp-playbook-title">Compare your accounts</h2>
              <p class="hintline">Queue items are plans and saved posts. Analytics shows the latest record for your selection.</p>
            </div>
            <span class="meta-text" id="comp-playbook-scope">All platforms</span>
          </div>
          <div id="comp-playbook"></div>
        </section>
        <div class="mod-card mb4">
          <div class="mod-card-head">
            <div>
              <h2>Public API sources</h2>
              <p class="hintline">Official public sources that don't rely on scraping, across local and hosted modes.</p>
            </div>
          </div>
          <details id="comp-wiki" class="comp-wiki">
            <summary>Wikipedia page views</summary>
            <p class="hintline">See the most-viewed pages on English Wikipedia worldwide for a UTC day. These are page views, not search volume, unique readers, or a country ranking.</p>
            <form id="comp-wiki-form">
              <div><label class="flabel" for="comp-wiki-date">Wikipedia date (UTC)</label><input id="comp-wiki-date" type="date" required></div>
              <button type="submit" class="btn">Load Wikipedia rankings</button>
            </form>
            <p class="hintline" id="comp-wiki-status" role="status" aria-live="polite">Nothing loaded. Loading sends only the selected date to Wikimedia, not your workspace data.</p>
            <div id="comp-wiki-results" hidden>
              <div class="comp-wiki-actions">
                <a id="comp-wiki-source" target="_blank" rel="noopener noreferrer">Source: Wikimedia Analytics API</a>
                <button type="button" id="comp-wiki-export" class="ghost small">Export Wikipedia CSV</button>
              </div>
              <ol id="comp-wiki-list" aria-label="Wikipedia article rankings"></ol>
            </div>
          </details>
          <div class="comp-api-grid" id="comp-api-grid">${apiCardsHtml}</div>
          <p class="hintline mt3"><b>What's excluded:</b> TikTok's Research API is academic-only, X charges per-read credits, and automated scraping stays off. Log public notes manually on those channels and leave unknown figures as <code>—</code>.</p>
          <form class="mt3" id="comp-bsky-form" novalidate>
            <label class="flabel" for="comp-bsky-handle">Look up a public Bluesky profile (optional)</label>
            <div class="row">
              <input id="comp-bsky-handle" class="flex1" autocomplete="off" spellcheck="false" placeholder="bsky.app or creator.bsky.social">
              <button type="submit" class="ghost small" id="comp-bsky-btn">Look up profile</button>
            </div>
          </form>
          <div id="comp-bsky-result" class="mt2" role="status" aria-live="polite"></div>
        </div>
        <div class="mod-card mb4">
          <div class="mod-card-head">
            <div>
              <h2>Starter benchmarks for your niche</h2>
              <p class="hintline">Picked from your chosen niche, with your active channels listed first. Accept one to swap in a real handle, or dismiss it.</p>
            </div>
            <button type="button" class="plain" id="comp-reset-sug">Restore dismissed</button>
          </div>
          <div class="mod-grid-3" id="comp-suggestions"></div>
        </div>
        <form class="workspace-form-band" id="comp-add-form" novalidate>
          <h2>Track a competitor</h2>
          <div class="mod-form-grid">
            <div><label class="flabel" for="comp-name">Brand or creator name</label><input id="comp-name" placeholder="Acme Creative" required></div>
            <div><label class="flabel" for="comp-platform">Platform</label><select id="comp-platform">${platOpts}</select></div>
            <div><label class="flabel" for="comp-handle">Public handle</label><input id="comp-handle" placeholder="@handle" required></div>
            <div><label class="flabel" for="comp-url">Public profile URL (optional)</label><input id="comp-url" type="url" placeholder="https://instagram.com/..."></div>
          </div>
          <div class="mod-form-grid mt3">
            <div><label class="flabel" for="comp-followers">Followers (if known)</label><input id="comp-followers" type="number" min="0" placeholder="Unknown"></div>
            <div><label class="flabel" for="comp-cadence">Posts per week (if known)</label><input id="comp-cadence" type="number" min="0" max="100" placeholder="Unknown"></div>
            <div><label class="flabel" for="comp-format">Main format</label>
              <select id="comp-format"><option>Reel / Short</option><option>Carousel</option><option>Post</option><option>Long video</option><option>Story</option><option>Text only</option></select>
            </div>
            <div><label class="flabel" for="comp-pillars">Pillars (use commas)</label><input id="comp-pillars" placeholder="Edits, case studies"></div>
            <div><label class="flabel" for="comp-hook">Hook note or angle</label><input id="comp-hook" placeholder="What drew you in?"></div>
          </div>
          ${evidenceFields("comp-evidence")}
          <div class="row mt3"><button type="submit" class="btn">Add competitor</button></div>
        </form>
        <div class="mod-card mb4">
          <div class="mod-card-head">
            <div>
              <h2>Side-by-side channel comparison</h2>
              <p class="hintline">Puts your saved Analytics figures and queue volume next to tracked competitors on the same channel.</p>
            </div>
            <div class="row">
              <select id="comp-filter-plat" class="sel-auto" aria-label="Filter comparison by platform"><option value="">All platforms</option>${platOpts}</select>
              <button type="button" class="ghost small" id="comp-export-csv">Export CSV</button>
            </div>
          </div>
          <div class="mod-table-wrap" id="comp-table-wrap"></div>
        </div>
        <div class="mod-card">
          <div class="mod-card-head">
            <div>
              <h2>Tracked competitors and notes</h2>
              <p class="hintline">Edit each account’s notes and sources here. These records stay in this browser unless you export them.</p>
            </div>
            <span class="resultcount" id="comp-count" role="status"></span>
          </div>
          <div class="list" id="comp-list"></div>
        </div>
      </div>
    `;

    mountWikipediaRankings();

    sec.addEventListener("focusout", e => {
      // Submitting validates both fields. Do not move the button between a pointer press and release.
      if (e.relatedTarget?.matches('button[type="submit"]')) return;
      if (e.target.matches('input[name="evidenceUrl"], input[name="observedAt"]')) {
        readEvidence(e.target.form, false);
      }
    });
    $("comp-niche").addEventListener("change", e => { meta.niche = e.target.value; saveMeta(); render(); });
    $("comp-reset-sug").addEventListener("click", () => {
      const bankIds = new Set((SUGGESTION_BANK[meta.niche] || []).map(s => s.id));
      const hadDismissed = meta.dismissed.some(id => bankIds.has(id));
      if (!hadDismissed && !meta.dismissed.length) {
        return toast("All suggestions for this niche are already shown.");
      }
      meta.dismissed = [];
      if (!saveMeta()) return;
      render();
      toast("Dismissed suggestions restored.");
    });
    $("comp-filter-plat").addEventListener("change", render);
    $("comp-export-csv").addEventListener("click", exportCompetitorsCsv);
    $("comp-bsky-form").addEventListener("submit", e => {
      e.preventDefault();
      lookupBlueskyProfile();
    });

    const clearPendingIfEdited = () => {
      if (!pendingApiSource) return;
      const curHandle = normalizeHandleKey($("comp-handle")?.value);
      const curPlat = $("comp-platform")?.value || "";
      if (curHandle !== normalizeHandleKey(pendingApiSource.handle) || curPlat !== pendingApiSource.platform) {
        pendingApiSource = null;
      }
    };
    $("comp-handle").addEventListener("input", clearPendingIfEdited);
    $("comp-platform").addEventListener("change", clearPendingIfEdited);
    for (const id of ["comp-url", "comp-followers"]) {
      $(id).addEventListener("input", () => { pendingApiSource = null; });
    }

    $("comp-add-form").addEventListener("submit", e => {
      e.preventDefault();
      const name = $("comp-name").value.trim();
      const handle = $("comp-handle").value.trim();
      if (!name) { $("comp-name").focus(); return toast("Enter both a name and a handle."); }
      if (!handle) { $("comp-handle").focus(); return toast("Enter both a name and a handle."); }
      const url = $("comp-url").value.trim();
      if (url && !publicLink(url)) { $("comp-url").focus(); return toast("Use an HTTPS profile link without login details, or leave it blank."); }
      const evidence = readEvidence(e.currentTarget);
      if (!evidence) return;
      const fRaw = $("comp-followers").value.trim();
      const cRaw = $("comp-cadence").value.trim();
      const followers = fRaw === "" ? null : Number(fRaw);
      const cadence = cRaw === "" ? null : Number(cRaw);
      if (followers !== null && (!Number.isFinite(followers) || followers < 0)) {
        $("comp-followers").focus(); return toast("Followers must be 0 or higher, or left blank.");
      }
      if (cadence !== null && (!Number.isFinite(cadence) || cadence < 0 || cadence > 100)) {
        $("comp-cadence").focus(); return toast("Posts per week must be between 0 and 100, or left blank.");
      }
      const platform = $("comp-platform").value;
      const topHookNote = $("comp-hook").value.trim().slice(0, 500);
      const contentPillars = parsePillars($("comp-pillars").value);
      const matchedSource = pendingApiSource
        && pendingApiSource.platform === platform
        && normalizeHandleKey(pendingApiSource.handle) === normalizeHandleKey(handle)
        ? pendingApiSource.source
        : "Manual public note";
      if (!saveItems([{
        id: uid(),
        name,
        platform,
        handle,
        url,
        ...evidence,
        followers,
        cadence,
        format: $("comp-format").value,
        hook: topHookNote,
        topHookNote,
        contentPillars,
        source: matchedSource,
        checkedAt: todayIso()
      }, ...items])) return;
      pendingApiSource = null;
      $("comp-add-form").reset();
      if ($("comp-filter-plat").value && $("comp-filter-plat").value !== platform) {
        $("comp-filter-plat").value = platform;
      }
      render();
      toast("Added " + name + " to your tracked list.");
    });

    sec.addEventListener("submit", e => {
      const form = e.target.closest("[data-comp-edit-form]");
      if (!form) return;
      e.preventDefault();
      const id = form.dataset.compEditForm;
      const c = items.find(x => x.id === id);
      if (!c) return;
      const pillarsEl = form.querySelector('[name="pillars"]');
      const hookEl = form.querySelector('[name="topHookNote"]');
      const folEl = form.querySelector('[name="followers"]');
      const cadEl = form.querySelector('[name="cadence"]');
      const fRaw = (folEl?.value || "").trim();
      const cRaw = (cadEl?.value || "").trim();
      const followers = fRaw === "" ? null : Number(fRaw);
      const cadence = cRaw === "" ? null : Number(cRaw);
      if (followers !== null && (!Number.isFinite(followers) || followers < 0)) {
        folEl?.focus(); return toast("Followers must be 0 or higher, or left blank.");
      }
      if (cadence !== null && (!Number.isFinite(cadence) || cadence < 0 || cadence > 100)) {
        cadEl?.focus(); return toast("Posts per week must be between 0 and 100, or left blank.");
      }
      const evidence = readEvidence(form);
      if (!evidence) return;
      const metricsChanged = c.followers !== followers || c.cadence !== cadence;
      const note = (hookEl?.value || "").trim().slice(0, 500);
      const revised = {
        ...c, ...evidence, followers, cadence, hook: note, topHookNote: note,
        contentPillars: parsePillars(pillarsEl?.value || "")
      };
      if (metricsChanged && !isStarter(c)) {
        revised.checkedAt = todayIso();
        revised.source = "Manual public note";
      }
      if (!saveItems(items.map(item => item === c ? revised : item))) return;
      editingId = "";
      render();
      sec.querySelector(`[data-comp-edit="${CSS.escape(id)}"]`)?.focus();
      toast("Saved notes for " + c.name + ".");
    });

    sec.addEventListener("keydown", e => {
      if (e.key !== "Escape") return;
      const form = e.target.closest("[data-comp-edit-form]");
      if (!form) return;
      const id = form.dataset.compEditForm;
      editingId = "";
      render();
      sec.querySelector(`[data-comp-edit="${CSS.escape(id)}"]`)?.focus();
    });

    sec.addEventListener("change", e => {
      const picker = e.target.closest("[data-benchmark-account]");
      if (!picker) return;
      const platform = picker.dataset.benchmarkAccount;
      const scope = benchmarkScope();
      const key = benchmarkScopeKey(platform, scope);
      if (picker.value && benchmarkAccounts(platform, scope).includes(picker.value)) ownedBenchmarkSelection.set(key, picker.value);
      else ownedBenchmarkSelection.delete(key);
      render();
      sec.querySelector(`[data-benchmark-account="${CSS.escape(platform)}"]`)?.focus();
    });

    sec.addEventListener("click", e => {
      if (e.target.closest("#comp-clear-plat, #comp-playbook-clear-plat")) {
        if ($("comp-filter-plat")) $("comp-filter-plat").value = "";
        render();
        return;
      }
      const pbBtn = e.target.closest("[data-playbook-draft]");
      if (pbBtn) {
        const plan = playbookDrafts.get(pbBtn.dataset.playbookDraft);
        if (!plan) return;
        sendDraftToCompose(plan.platform, plan.format, plan.draftText, plan.sourceLabel, plan.pillars, { counterPost: true, account: plan.account, workspace: plan.workspace });
        return;
      }
      if (e.target.closest("[data-bsky-clear]")) {
        bskyState = { loading: false, error: "", profile: null };
        renderBskyResult();
        return;
      }
      if (e.target.closest("[data-bsky-fill]")) {
        const p = bskyState.profile;
        if (!p) return;
        $("comp-name").value = p.displayName;
        if ([...$("comp-platform").options].some(o => o.value === "Bluesky")) {
          $("comp-platform").value = "Bluesky";
        }
        $("comp-handle").value = p.handle;
        $("comp-url").value = p.url;
        $("comp-evidence-source").value = "";
        $("comp-evidence-date").value = "";
        readEvidence($("comp-add-form"), false);
        $("comp-followers").value = p.followers !== null ? String(p.followers) : "";
        $("comp-cadence").value = "";
        $("comp-format").value = "Post";
        pendingApiSource = { handle: p.handle, platform: $("comp-platform").value, source: p.source };
        $("comp-pillars")?.focus();
        toast("Loaded Bluesky profile into the form below.");
        return;
      }
      if (e.target.closest("[data-bsky-track]")) {
        const p = bskyState.profile;
        if (!p) return;
        const targetKey = normalizeHandleKey(p.handle);
        const existing = items.find(x => x.platform === "Bluesky" && normalizeHandleKey(x.handle) === targetKey);
        if (existing) {
          const updated = {
            ...existing, name: p.displayName || existing.name, url: p.url,
            followers: p.followers, source: p.source, checkedAt: todayIso()
          };
          if (!saveItems(items.map(item => item === existing ? updated : item))) return;
          render();
          toast("Updated " + updated.name + " from Bluesky.");
        } else {
          if (!saveItems([{
            id: uid(),
            name: p.displayName,
            platform: "Bluesky",
            handle: p.handle,
            url: p.url,
            followers: p.followers,
            cadence: null,
            format: "Post",
            hook: "",
            topHookNote: "",
            contentPillars: [],
            source: p.source,
            checkedAt: todayIso()
          }, ...items])) return;
          render();
          toast("Added " + p.displayName + " from Bluesky.");
        }
        return;
      }
      if (e.target.closest("[data-comp-edit-cancel]")) {
        const prev = editingId;
        editingId = "";
        render();
        if (prev) sec.querySelector(`[data-comp-edit="${CSS.escape(prev)}"]`)?.focus();
        return;
      }
      const editBtn = e.target.closest("[data-comp-edit]");
      if (editBtn) {
        const id = editBtn.dataset.compEdit;
        editingId = editingId === id ? "" : id;
        render();
        if (editingId) {
          sec.querySelector(`[data-comp-edit-form="${CSS.escape(editingId)}"] [name="pillars"]`)?.focus();
        }
        return;
      }
      const acc = e.target.closest("[data-sug-accept]");
      const dis = e.target.closest("[data-sug-dismiss]");
      const draft = e.target.closest("[data-comp-draft]");
      const del = e.target.closest("[data-comp-del]");
      const listSugs = SUGGESTION_BANK[meta.niche] || [];
      if (acc) {
        const s = listSugs.find(x => x.id === acc.dataset.sugAccept);
        if (!s) return;
        if (!saveItems([{
          id: uid(),
          name: s.name,
          platform: s.platform,
          handle: s.handle,
          url: "",
          followers: null,
          cadence: null,
          format: s.format,
          hook: s.hook,
          topHookNote: s.hook,
          contentPillars: parsePillars(s.contentPillars),
          source: "Starter benchmark (" + meta.niche + "), example only",
          starter: true,
          checkedAt: ""
        }, ...items])) return;
        meta.dismissed = [...new Set([...meta.dismissed, s.id])];
        const savedPreference = saveMeta();
        render();
        if (!savedPreference) return;
        (sec.querySelector("[data-sug-accept]") || $("comp-reset-sug"))?.focus();
        toast("Example saved for inspiration. Add a real account separately to compare competitors.");
      } else if (dis) {
        meta.dismissed = [...new Set([...meta.dismissed, dis.dataset.sugDismiss])];
        saveMeta(); render();
        (sec.querySelector("[data-sug-accept]") || $("comp-reset-sug"))?.focus();
      } else if (draft) {
        const c = items.find(x => x.id === draft.dataset.compDraft);
        if (!c) return;
        const angle = c.topHookNote || c.hook || ("New " + c.format + " angle comparing against " + c.name);
        sendDraftToCompose(c.platform, c.format, angle, c.name, c.contentPillars);
      } else if (del) {
        const delId = del.dataset.compDel;
        const removed = items.find(x => x.id === delId);
        if (!saveItems(items.filter(x => x.id !== delId))) return;
        if (editingId === delId) editingId = "";
        render();
        (sec.querySelector("[data-comp-draft]") || $("comp-name"))?.focus();
        toast(removed ? "Removed " + removed.name + "." : "Competitor removed.");
      }
    });

    window.addEventListener("storage", e => {
      if (!e || !e.key || [KEY, META_KEY, "sm-posts", "sm-stats", "sm-accounts", "sm-accounts-list", "sm-custom-accounts", "sm-connected"].includes(e.key)) {
        render();
      }
    });
  }

  function renderPlaybook(shown, pf, signals) {
    const box = $("comp-playbook");
    const scopeEl = $("comp-playbook-scope");
    if (!box) return;
    playbookDrafts = new Map();
    const showExamples = shown.some(isStarter);
    shown = shown.filter(c => !isStarter(c));

    if (scopeEl) {
      if (pf) {
        scopeEl.textContent = pf;
      } else {
        const platCount = new Set(shown.map(x => x.platform)).size;
        scopeEl.textContent = platCount ? pluralWord(platCount, "channel", "channels") + " compared" : "All platforms";
      }
    }

    if (!shown.length) {
      if (showExamples) {
        box.innerHTML = '<div class="empty"><b>Add a real competitor to build your playbook.</b> Starter examples aren’t observed competitor activity. You can still turn them into draft ideas below.</div>';
      } else if (items.length === 0) {
        const activeList = [...signals.activePlatforms];
        const wsSummary = signals.totalPosts > 0 || signals.savedAccountsCount > 0
          ? " Your workspace has " + pluralWord(signals.totalPosts, "queued post", "queued posts")
            + " and " + pluralWord(signals.savedAccountsCount, "saved account", "saved accounts")
            + (activeList.length ? " (" + activeList.slice(0, 3).join(", ") + (activeList.length > 3 ? " +" + (activeList.length - 3) + " more" : "") + ")" : "")
            + "."
          : " You have no posts queued yet.";
        box.innerHTML = `<div class="empty"><b>Add a competitor to build your playbook.</b>${escH(wsSummary)} Track a real competitor below to compare pace, formats, and hooks side by side.</div>`;
      } else {
        const own = ownSnapshot(pf, signals);
        const ownNote = own.postsCount > 0
          ? " You have " + pluralWord(own.postsCount, "post", "posts") + " queued on " + pf + "."
          : " No posts queued yet for this platform.";
        box.innerHTML = `<div class="empty"><b>No tracked competitors on ${escH(pf)} yet.</b>${escH(ownNote)}<div class="emptyact"><button type="button" class="ghost small" id="comp-playbook-clear-plat">Show all platforms</button></div></div>`;
      }
      return;
    }

    const entries = buildPlaybookEntries(shown, signals);
    for (const entry of entries) {
      playbookDrafts.set(entry.id, entry.draftPlan);
    }

    const trackedPlatSet = new Set(items.filter(x => !isStarter(x)).map(x => x.platform));
    const untrackedActive = !pf
      ? [...signals.activePlatforms].filter(p => !trackedPlatSet.has(p))
      : [];

    const cardsHtml = entries.map((entry, idx) => {
      const citations = entry.competitors.map(c =>
        `<div class="desc hintline">${escH(c.name)} (${escH(c.handle)}) · ${citation(c)}</div>`).join("");
      const references = entry.competitors.length === 1 ? citations
        : `<details><summary>Sources (${entry.competitors.filter(c => c.evidenceUrl).length} of ${entry.competitors.length} cited)</summary>${citations}</details>`;
      const shownPillars = entry.compPillars.slice(0, 6);
      const extraPillars = entry.compPillars.length - shownPillars.length;
      const pillarsHtml = shownPillars.length
        ? `<ul class="comp-pillar-list" aria-label="Competitor content pillars">${shownPillars.map(p => `<li>${escH(p)}</li>`).join("")}${extraPillars > 0 ? `<li class="meta-text">+${extraPillars} more</li>` : ""}</ul>`
        : "";
      return `
        <article class="mod-panel${idx < entries.length - 1 ? " mb6" : ""}" data-playbook-platform="${escH(entry.platform)}">
          <div class="meta mb3">
            <h3>${escH(entry.platform)}</h3>
            <span class="desc">${escH(entry.compCountLabel)}${entry.accounts.length > 1 ? "" : " · " + escH(entry.channelAccountLabel)}</span>
          </div>
          ${entry.accounts.length > 1 ? `<div class="field mb3"><label class="flabel" for="${escH(entry.id)}-account">Your ${escH(entry.platform)} account</label><select id="${escH(entry.id)}-account" data-benchmark-account="${escH(entry.platform)}"><option value="">Platform total</option>${entry.accounts.map(({handle})=>`<option value="${escH(handle)}"${handle===entry.account ? " selected" : ""}>${escH(handle)}</option>`).join("")}</select></div>` : ""}
          <div class="mod-grid-2">
            <div>
              <strong>Your records</strong>
              <p class="desc hintline">${escH(entry.metricsProvenance)}</p>
              ${entry.ownMetricsLine ? `<p class="desc hintline">${escH(entry.ownMetricsLine)}</p>` : ""}
              <p class="desc hintline">${escH(entry.ownPrimary)}</p>
              ${entry.ownFormatsLine ? `<p class="desc">${escH(entry.ownFormatsLine)}</p>` : ""}
            </div>
            <div>
              <strong>Competitor notes</strong>
              <p class="desc hintline">${escH(entry.compPrimary)}</p>
              ${pillarsHtml}
              ${entry.compHookLine ? `<p class="desc">${escH(entry.compHookLine)}</p>` : ""}
              ${entry.compMetricsLine ? `<p class="desc hintline">${escH(entry.compMetricsLine)}</p>` : ""}
              ${references}
            </div>
          </div>
          <div class="mt4">
            <p class="library-text"><strong>${escH(entry.improveHeadline)}</strong></p>
            <p class="desc hintline">${escH(entry.improveDetail)}</p>
            <div class="row mt3">
              <button type="button" class="btn" data-playbook-draft="${escH(entry.id)}" aria-label="Draft counter-post for ${escH(entry.platform)}">Draft counter-post</button>
            </div>
          </div>
        </article>
      `;
    }).join("");

    const coverageHint = untrackedActive.length
      ? `<p class="hintline mt4">You also have saved channels or posts on ${escH(untrackedActive.slice(0, 4).join(", "))}${untrackedActive.length > 4 ? " and " + (untrackedActive.length - 4) + " more" : ""} with no competitors tracked there yet.</p>`
      : "";

    box.innerHTML = cardsHtml + coverageHint;
  }

  function render() {
    mount();
    load();
    const navCount = $("nav-competitors");
    if (navCount) navCount.textContent = items.length ? String(items.length) : "";
    if (!$("comp-suggestions")) return;

    const signals = collectWorkspaceSignals();
    $("comp-niche").value = meta.niche;
    const sugs = (SUGGESTION_BANK[meta.niche] || [])
      .filter(s => !meta.dismissed.includes(s.id))
      .slice()
      .sort((a, b) => Number(signals.activePlatforms.has(b.platform)) - Number(signals.activePlatforms.has(a.platform)));

    $("comp-suggestions").innerHTML = sugs.length
      ? sugs.map(s => {
          const isActiveChannel = signals.activePlatforms.has(s.platform);
          return `
            <div class="mod-card">
              <div class="meta">
                <span class="mod-badge accent">${escH(s.platform)}</span>
                <span class="mod-badge">${escH(s.format)}</span>
                ${isActiveChannel ? '<span class="mod-badge ok">Active channel</span>' : ""}
              </div>
              <div class="fwmed mt2">${escH(s.name)}</div>
              <p class="hintline">${escH(s.reason)}</p>
              ${s.contentPillars?.length ? `<ul class="comp-pillar-list" aria-label="Content pillars">${s.contentPillars.map(p => `<li>${escH(p)}</li>`).join("")}</ul>` : ""}
              <div class="row mt3">
                <button type="button" class="btn" data-sug-accept="${escH(s.id)}" aria-label="Accept benchmark ${escH(s.name)}">Accept</button>
                <button type="button" class="plain" data-sug-dismiss="${escH(s.id)}" aria-label="Dismiss benchmark ${escH(s.name)}">Dismiss</button>
              </div>
            </div>
          `;
        }).join("")
      : '<p class="hintline">No pending suggestions in this niche. Add a real competitor below or switch niche.</p>';

    const pf = $("comp-filter-plat")?.value || "";
    const shown = pf ? items.filter(x => x.platform === pf) : items;
    const observed = shown.filter(c => !isStarter(c));
    const examples = shown.length - observed.length;
    $("comp-count").textContent = observed.length + " tracked" + (examples ? " · " + pluralWord(examples, "example", "examples") : "");
    const exportBtn = $("comp-export-csv");
    if (exportBtn) {
      exportBtn.disabled = shown.length === 0;
      exportBtn.textContent = shown.length ? "Export CSV (" + shown.length + ")" : "Export CSV";
    }

    renderPlaybook(shown, pf, signals);

    // Examples remain available as draft prompts, not side-by-side evidence.
    if (!observed.length) {
      $("comp-table-wrap").innerHTML = !pf || examples
        ? '<div class="empty"><b>No observed competitors in this view.</b> Add a real competitor to compare side by side.</div>'
        : `<div class="empty"><b>No tracked competitors on ${escH(pf)}.</b><div class="emptyact"><button type="button" class="ghost small" id="comp-clear-plat">Show all platforms</button></div></div>`;
    } else {
      const platforms = [...new Set(observed.map(x => x.platform))];
      let rowsHtml = "";
      for (const plat of platforms) {
        const own = ownSnapshot(plat, signals);
        const ownVolumeLabel = own.posts7d !== null
          ? own.posts7d + "/wk · " + own.postsCount + " queued"
          : own.postsCount + " queued";
        const ownFormatLabel = own.primaryFormat || "No posts yet";
        rowsHtml += `<tr><td><b>You (${escH(own.accountName)})</b></td><td>${escH(plat)}</td><td class="num">${fmtCount(own.followers)}</td><td class="num">${escH(ownVolumeLabel)}</td><td>${escH(ownFormatLabel)}</td><td class="meta-text">—</td><td class="meta-text">${escH(own.statDate ? own.statSource + " · " + own.statDate : "—")}</td></tr>`;
        for (const c of observed.filter(x => x.platform === plat)) {
          const cadenceLabel = c.cadence !== null && Number.isFinite(c.cadence) ? c.cadence + "/wk" : "—";
          const pillarSummary = c.contentPillars.length ? escH(c.contentPillars.join(", ")) : "—";
          rowsHtml += `<tr><td>${escH(c.name)} <span class="meta-text">${escH(c.handle)}</span></td><td>${escH(c.platform)}</td><td class="num">${fmtCount(c.followers)}</td><td class="num">${cadenceLabel}</td><td>${escH(c.format)}</td><td>${pillarSummary}</td><td class="meta-text">${citation(c)}</td></tr>`;
        }
      }
      $("comp-table-wrap").innerHTML = `<table class="mod-table"><caption class="sr-only">Side-by-side channel comparison</caption><thead><tr><th scope="col">Account</th><th scope="col">Platform</th><th scope="col" class="num">Followers</th><th scope="col" class="num">Cadence / Volume</th><th scope="col">Main format</th><th scope="col">Content pillars</th><th scope="col">Source and date</th></tr></thead><tbody>${rowsHtml}</tbody></table>`;
    }

    $("comp-list").innerHTML = shown.length
      ? shown.map(c => {
          const isEditing = editingId === c.id;
          const hookNote = c.topHookNote || c.hook || "";
          const pillarsHtml = c.contentPillars.length
            ? `<ul class="comp-pillar-list" aria-label="Content pillars">${c.contentPillars.map(p => `<li>${escH(p)}</li>`).join("")}</ul>`
            : '<div class="desc mt2">No content pillars logged yet</div>';
          const editFormHtml = isEditing ? `
            <form class="mt3" data-comp-edit-form="${escH(c.id)}" novalidate>
              <div class="mod-form-grid">
                <div>
                  <label class="flabel" for="comp-edit-pillars-${escH(c.id)}">Pillars (use commas)</label>
                  <input id="comp-edit-pillars-${escH(c.id)}" name="pillars" value="${escH(c.contentPillars.join(", "))}" placeholder="Edits, case studies">
                </div>
                <div>
                  <label class="flabel" for="comp-edit-hook-${escH(c.id)}">Hook note</label>
                  <input id="comp-edit-hook-${escH(c.id)}" name="topHookNote" value="${escH(hookNote)}" placeholder="What drew you in?">
                </div>
                <div>
                  <label class="flabel" for="comp-edit-followers-${escH(c.id)}">Followers (if known)</label>
                  <input id="comp-edit-followers-${escH(c.id)}" name="followers" type="number" min="0" value="${c.followers !== null && Number.isFinite(c.followers) ? escH(String(c.followers)) : ""}" placeholder="Unknown">
                </div>
                <div>
                  <label class="flabel" for="comp-edit-cadence-${escH(c.id)}">Posts per week (if known)</label>
                  <input id="comp-edit-cadence-${escH(c.id)}" name="cadence" type="number" min="0" max="100" value="${c.cadence !== null && Number.isFinite(c.cadence) ? escH(String(c.cadence)) : ""}" placeholder="Unknown">
                </div>
              </div>
              ${evidenceFields("comp-edit-evidence", c)}
              <div class="row mt3">
                <button type="submit" class="btn">Save notes</button>
                <button type="button" class="plain" data-comp-edit-cancel>Cancel</button>
              </div>
            </form>
          ` : "";
          return `
            <div class="item">
              <div class="main">
                <div class="meta"><b>${escH(c.name)}</b><span>${escH(c.handle)}</span><span class="mod-badge accent">${escH(c.platform)}</span><span class="mod-badge">${escH(c.format)}</span></div>
                ${pillarsHtml}
                ${hookNote ? `<div class="text mt2">${escH(hookNote)}</div>` : ""}
                <div class="desc mt2">${isStarter(c) ? escH(c.source) + " · Not observed" : citation(c)}${c.url ? ` · <a href="${escH(c.url)}" target="_blank" rel="noopener noreferrer">Open public profile</a>` : ""}</div>
                ${editFormHtml}
              </div>
              <div class="acts">
                <button type="button" class="btn" data-comp-draft="${escH(c.id)}" aria-label="Create post draft from ${escH(c.name)}">Create post draft</button>
                <button type="button" class="ghost small" data-comp-edit="${escH(c.id)}" aria-expanded="${isEditing ? "true" : "false"}" aria-label="${isEditing ? "Close editor for" : "Edit notes and sources for"} ${escH(c.name)}">${isEditing ? "Close editor" : "Edit notes & sources"}</button>
                <button type="button" class="plain" data-comp-del="${escH(c.id)}" aria-label="Remove ${escH(c.name)}">Remove</button>
              </div>
            </div>
          `;
        }).join("")
      : (items.length === 0
        ? '<div class="empty"><b>No competitors in this view.</b> Add one above to keep track of pillars, hooks, and gaps.</div>'
        : `<div class="empty"><b>No competitors tracked on ${escH(pf)}.</b> Switch the platform filter to see all ${items.length} tracked competitor(s).</div>`);
    renderBskyResult();
    window.OmniOverviewGrowth?.refresh();
  }

  window.OmniCompetitors = { load, render, exportCsv: exportCompetitorsCsv };
  render();
})();
