/* OmniSocial Phase 5 Multi-Agent Social OS Copilot Drawer, AI Creation Workbench,
   AI Media/Shorts Job Monitor & Blocking HITL Approval Reasoning Cards (window.OmniCopilotUI).
   Mounted into #s-composer, #s-campaigns, and #s-queue with zero
   changes to index.html or CSS files.
   Strict Zero-CDN CSP: pure DOM construction via createElement + textContent + addEventListener,
   existing shadcn.css / modules.css classes only, zero external CDN URLs, and zero browser-storage
   secret persistence. */
(() => {
  "use strict";

  const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;
  const JOB_POLL_INTERVAL_MS = 5000;
  const MAX_JOB_POLL_TICKS = 24;

  const PIPELINE_STAGES = Object.freeze([
    {
      id: "sanitizer",
      label: "1. Sanitizer",
      shortLabel: "Sanitizer",
      desc: "Untrusted input firewall and structured brief extraction",
    },
    {
      id: "orchestrator",
      label: "2. Orchestrator",
      shortLabel: "Orchestrator",
      desc: "Task ledger, budget ceiling, and branch routing",
    },
    {
      id: "fanout",
      label: "3. Fan-Out",
      shortLabel: "Fan-Out",
      desc: "Research, growth slots, media, and repurpose prep",
    },
    {
      id: "evaluator",
      label: "4. Evaluator-Optimizer",
      shortLabel: "Evaluator-Optimizer",
      desc: "Policy, weighted char limits, and bounded quality loop",
    },
    {
      id: "hitl",
      label: "5. HITL",
      shortLabel: "HITL",
      desc: "Draft-first checkpoint and blocking approval gate",
    },
  ]);

  const DEFAULT_PROVIDERS = Object.freeze([
    { id: "ollama", label: "Local Ollama", costTier: "$0", configured: true, defaultModel: "llama3.2" },
    { id: "rule_fallback", label: "Deterministic Rules", costTier: "$0", configured: true, defaultModel: "rule-based/deterministic-v1" },
    { id: "openai", label: "OpenAI", costTier: "BYOK", configured: false, defaultModel: "gpt-4o-mini" },
    { id: "anthropic", label: "Anthropic", costTier: "BYOK", configured: false, defaultModel: "claude-3-5-haiku-latest" },
    { id: "gemini", label: "Google Gemini", costTier: "BYOK", configured: false, defaultModel: "gemini-2.5-flash" },
    { id: "groq", label: "Groq", costTier: "BYOK", configured: false, defaultModel: "llama-3.3-70b-versatile" },
  ]);

  const TARGET_PLATFORMS = Object.freeze([
    "Instagram",
    "LinkedIn",
    "Bluesky",
    "Threads",
    "X (Twitter)",
    "Mastodon",
    "Facebook",
    "YouTube",
    "TikTok",
    "WordPress",
  ]);

  const THREAD_PLATFORMS = Object.freeze([
    { id: "x", name: "X (Twitter)", maxChars: 280, label: "X (Twitter) · 280 chars" },
    { id: "bluesky", name: "Bluesky", maxChars: 300, label: "Bluesky · 300 chars" },
    { id: "threads", name: "Threads", maxChars: 500, label: "Threads · 500 chars" },
    { id: "mastodon", name: "Mastodon", maxChars: 500, label: "Mastodon · 500 chars" },
    { id: "linkedin", name: "LinkedIn", maxChars: 3000, label: "LinkedIn · 3,000 chars" },
  ]);

  const CONNECTOR_DEFS = Object.freeze([
    {
      id: "heygen",
      label: "HeyGen",
      subtitle: "BYOK Avatar Video Studio",
      desc: "Generate talking-head explainer clips and product walkthrough avatars using your HeyGen API key.",
      defaultAction: "generate_avatar_video",
      sampleParams: {
        title: "Weekly product update",
        script: "Here are three workflow upgrades shipping this week.",
        aspect_ratio: "9:16",
      },
    },
    {
      id: "reelfarm",
      label: "Reel.Farm",
      subtitle: "BYOK UGC Reels Pipeline",
      desc: "Produce short-form UGC hook reels and visual slide variations with workspace BYOK credentials.",
      defaultAction: "create_ugc_reel",
      sampleParams: {
        hook: "Three scheduling bottlenecks slowing creator teams down",
        body: "Use per-channel slots and detached captions to cut handoff time.",
        aspect_ratio: "9:16",
      },
    },
    {
      id: "hubspot",
      label: "HubSpot",
      subtitle: "BYOK CRM Campaign Sync",
      desc: "Sync brand outreach campaigns and draft attribution metadata to HubSpot without client-side secrets.",
      defaultAction: "sync_campaign",
      sampleParams: {
        campaign_name: "Q4 Creator Launch",
        channel: "LinkedIn",
        status: "draft",
      },
    },
  ]);

  const WORKBENCH_TABS = Object.freeze([
    { id: "research", label: "Research-to-Post" },
    { id: "url", label: "URL Extractor" },
    { id: "thread", label: "Thread Splitter" },
    { id: "media", label: "AI Media, Shorts & Connectors" },
    { id: "hitl", label: "HITL Approvals" },
  ]);

  const COPILOT_STARTERS = Object.freeze([
    { label: "3-channel launch drafts", prompt: "Draft 3 launch posts for Instagram, LinkedIn, and Bluesky announcing our new workflow feature with clear hooks and draft status." },
    { label: "Tighten hook & CTA", prompt: "Rewrite my product announcement with a sharper first line, plain English, zero hype, and a single clear CTA." },
    { label: "Weekly cadence plan", prompt: "Propose a 5-day content plan with suggested posting times and platform variants saved strictly as drafts." },
  ]);

  // ---------- Runtime State (Zero secrets persisted to browser storage) ----------

  let booted = false;
  let drawerOpen = false;
  let drawerOpener = null;
  let drawerDialog = null;
  let traceDialog = null;
  let traceDialogOpener = null;

  let campStudioActive = false;
  let activeWorkbenchTab = "research"; // research | url | thread | media | hitl
  let campObserver = null;
  let queueObserver = null;
  let queueMutationGuard = false;

  // Providers & Copilot drawer state
  let providers = DEFAULT_PROVIDERS.map((p) => ({ ...p }));
  let selectedProvider = "ollama";
  let selectedModel = "";
  let threads = [];
  let threadsLoaded = false;
  let activeThreadId = "";
  let activeThread = null;
  let threadMessages = [];
  let copilotBusy = false;
  let copilotError = "";
  let showNewThreadForm = false;
  let copilotPlatform = "Instagram";
  let copilotAction = "draft";
  let copilotSaveDrafts = true;
  let copilotPromptDraft = "";
  let conversationScope = "";
  let conversationRevision = 0;
  let lastPipelineStages = createIdleStages();
  let lastPipelineMeta = null; // { trace_id, provider, model, degraded, cost_usd, evaluator, hitl_approval }

  // Research-to-Post state (PZ-072)
  let researchState = {
    topic: "",
    platforms: ["Instagram", "LinkedIn", "Bluesky"],
    voice: "Direct, plain English, practical, zero hype",
    format: "post",
    searchProvider: "none",
    saveDrafts: false,
    busy: false,
    error: "",
    result: null,
  };

  // URL Extractor state (PZ-074)
  let urlState = {
    url: "",
    platforms: ["LinkedIn", "Bluesky", "X (Twitter)"],
    variations: 2,
    saveDrafts: false,
    busy: false,
    error: "",
    result: null,
  };

  // Thread Splitter state (PZ-073)
  let threadSplitState = {
    text: "",
    platform: "x",
    includeHook: true,
    includeCta: true,
    ctaText: "",
    numbering: "fraction",
    busy: false,
    error: "",
    result: null,
  };

  // AI Media, Shorts & Connectors state (PZ-075..078, PZ-081)
  let mediaState = {
    imgPrompt: "",
    imgProvider: "openai",
    imgSize: "1024x1024",
    imgAlt: "",
    imgExpand: true,
    imgBusy: false,
    imgError: "",
    imgResult: null,

    vidPrompt: "",
    vidProvider: "seedance",
    vidAspect: "9:16",
    vidDuration: 5,
    vidBusy: false,
    vidError: "",
    vidResult: null,

    slidePrompt: "",
    slideLines: "Hook: 3 steps to calmer publishing\nStep 1: Batch channel-specific drafts\nStep 2: Run policy and limit checks\nStep 3: Approve with full reasoning trace",
    slideAspect: "9:16",
    slideCrossfade: 0.5,
    slideBusy: false,
    slideError: "",
    slideResult: null,

    ytUrl: "",
    ytPipeline: "local_ffmpeg",
    ytFitMode: "blur",
    ytBurnCaptions: true,
    ytCaptionFormat: "ass",
    ytMaxClips: 3,
    ytChannels: ["TikTok", "YouTube", "Instagram"],
    ytSaveDrafts: true,
    ytBusy: false,
    ytError: "",
    ytResult: null,

    connectors: {
      heygen: { loaded: false, busy: false, configured: false, label: "HeyGen", capabilities: [], key_source: "", error: "", lastResult: null },
      reelfarm: { loaded: false, busy: false, configured: false, label: "Reel.Farm", capabilities: [], key_source: "", error: "", lastResult: null },
      hubspot: { loaded: false, busy: false, configured: false, label: "HubSpot", capabilities: [], key_source: "", error: "", lastResult: null },
    },
  };

  // Pipeline Runs & Job Monitor state
  let runsList = [];
  let jobsList = [];
  let runsLoaded = false;
  let runsBusy = false;
  let runsError = "";
  let runsStatusFilter = "all";
  let jobPollTimer = null;
  let jobPollTicks = 0;

  // Blocking HITL Approvals state
  let approvals = [];
  let approvalsLoaded = false;
  let approvalsBusy = false;
  let approvalsError = "";
  let approvalStatusFilter = "pending";
  let decidingIds = new Set();
  const approvalNotes = new Map(); // in-memory draft reviewer notes by approval ID

  // Ephemeral memory-only connector override keys (cleared immediately after invoke and on pagehide)
  const ephemeralConnectorKeys = new Map();

  // ---------- Core Helpers ----------

  function hooks() {
    return window.OmniAppHooks || null;
  }

  function rich() {
    return window.OmniComposerRich || null;
  }

  function autoUi() {
    return window.OmniAutomationsUI || null;
  }

  function isSignedIn() {
    return Boolean(hooks()?.getBackend?.()?.token);
  }

  function activeWorkspaceId() {
    return hooks()?.getWorkspaceId?.() || null;
  }

  function syncConversationScope() {
    const backend = hooks()?.getBackend?.();
    const next = JSON.stringify([backend?.url || "", backend?.email || "", backend?.token || "",
      hooks()?.getSessionEpoch?.() ?? null, activeWorkspaceId()]);
    if (next === conversationScope) return conversationRevision;
    conversationScope = next;
    threads = [];
    threadsLoaded = false;
    activeThreadId = "";
    activeThread = null;
    threadMessages = [];
    copilotBusy = false;
    copilotError = "";
    copilotPromptDraft = "";
    showNewThreadForm = false;
    lastPipelineStages = createIdleStages();
    lastPipelineMeta = null;
    approvals = [];
    approvalsLoaded = false;
    approvalsError = "";
    approvalsBusy = false;
    approvalNotes.clear();
    decidingIds.clear();
    return ++conversationRevision;
  }

  function wsParams(extra = {}) {
    const params = new URLSearchParams();
    const ws = activeWorkspaceId();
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

  function cleanStr(v, max = 2000) {
    return String(v == null ? "" : v).replace(CONTROL_RE, "").trim().slice(0, max);
  }

  function notify(msg) {
    hooks()?.toast?.(msg);
  }

  function safeParseJson(val, fallback) {
    if (val === null || val === undefined) return fallback;
    if (typeof val === "object") return val;
    if (typeof val === "string") {
      try {
        return JSON.parse(val);
      } catch {
        return fallback;
      }
    }
    return fallback;
  }

  function safeArray(val) {
    const parsed = safeParseJson(val, null);
    return Array.isArray(parsed) ? parsed : [];
  }

  function safeMediaUrl(raw) {
    const s = String(raw || "").trim();
    if (!s) return "";
    if (s.startsWith("/api/") || s.startsWith("./")) return s;
    try {
      const u = new URL(s);
      if (u.protocol === "https:") return u.href;
      if (u.protocol === "http:" && ["localhost", "127.0.0.1"].includes(u.hostname)) return u.href;
      return "";
    } catch {
      return "";
    }
  }

  function validatePublicArticleUrl(raw) {
    const s = String(raw || "").trim();
    if (!s) return { ok: false, error: "Enter a public article URL first." };
    let u;
    try {
      u = new URL(s);
    } catch {
      return { ok: false, error: "Enter a valid URL starting with https://." };
    }
    if (!["https:", "http:"].includes(u.protocol)) {
      return { ok: false, error: "Only public http:// or https:// URLs are supported." };
    }
    const host = u.hostname.toLowerCase();
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host === "[::1]" ||
      host.endsWith(".local") ||
      host.endsWith(".internal") ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return { ok: false, error: "Private, loopback, and local network addresses are blocked for SSRF safety." };
    }
    return { ok: true, url: u.href };
  }

  function formatDateTime(iso) {
    if (!iso) return "—";
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return String(iso);
      return d.toLocaleString("en", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return String(iso);
    }
  }

  function formatLatency(ms) {
    const n = Number(ms);
    if (!Number.isFinite(n) || n < 0) return "—";
    if (n < 1000) return `${Math.round(n)} ms`;
    return `${(n / 1000).toFixed(2)} s`;
  }

  function formatCostUsd(cost) {
    const n = Number(cost);
    if (!Number.isFinite(n) || n <= 0) return "$0.00";
    if (n < 0.0001) return "<$0.0001";
    if (n < 0.01) return `$${n.toFixed(4)}`;
    return `$${n.toFixed(3)}`;
  }

  function formatScore(val) {
    const n = Number(val);
    if (!Number.isFinite(n)) return "—";
    return Math.max(0, Math.min(1, n)).toFixed(2);
  }

  function formatSeconds(sec) {
    const n = Math.max(0, Math.floor(Number(sec) || 0));
    const m = Math.floor(n / 60);
    const s = n % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function shortId(id, len = 14) {
    const s = String(id || "").trim();
    if (!s) return "—";
    return s.length > len + 3 ? s.slice(0, len) + "…" : s;
  }

  function copyText(text, btn, okMsg) {
    const done = () => {
      if (btn) {
        const orig = btn.dataset.origLabel || btn.textContent;
        btn.dataset.origLabel = orig;
        btn.textContent = "Copied";
        setTimeout(() => {
          if (btn.isConnected) btn.textContent = orig;
        }, 1600);
      }
      notify(okMsg || "Copied to clipboard.");
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(String(text || "")).then(done).catch(() => notify("Could not access clipboard."));
    } else {
      notify("Clipboard unavailable in this browser.");
    }
  }

  function clearEphemeralSecrets() {
    ephemeralConnectorKeys.clear();
  }

  async function apiRequest(path, opts = {}) {
    if (!isSignedIn() || typeof hooks()?.beFetch !== "function") {
      const err = new Error("Sign in to your workspace server in Settings to run server-backed AI tools.");
      err.code = "SIGNED_OUT";
      throw err;
    }
    return hooks().beFetch(path, opts);
  }

  function createBadge(text, variant = "") {
    return el("span", variant ? `mod-badge ${variant}` : "mod-badge", text);
  }

  function providerDisplayMeta(providerId, modelName) {
    const raw = String(providerId || "ollama").toLowerCase().trim();
    const found = providers.find((p) => p.id === raw);
    const model = cleanStr(modelName || found?.defaultModel || "", 80);
    if (raw === "ollama" || raw === "local") {
      return {
        label: model ? `Local Ollama $0 · ${model}` : "Local Ollama $0",
        short: "Local Ollama $0",
        variant: "ok",
        isZeroCost: true,
      };
    }
    if (raw === "rule_fallback" || raw === "deterministic" || raw === "rules") {
      return {
        label: "Deterministic Rules $0",
        short: "Local Rules $0",
        variant: "ok",
        isZeroCost: true,
      };
    }
    const baseName = found?.label || raw.toUpperCase();
    return {
      label: model ? `BYOK ${baseName} · ${model}` : `BYOK ${baseName}`,
      short: `BYOK ${baseName}`,
      variant: "accent",
      isZeroCost: false,
    };
  }

  function createProviderBadge(providerId, modelName, compact = false) {
    const meta = providerDisplayMeta(providerId, modelName);
    const badge = createBadge(compact ? meta.short : meta.label, meta.variant);
    badge.title = meta.isZeroCost
      ? "Zero-spend local or deterministic execution ($0.00)"
      : "Opt-in BYOK cloud LLM configured on your workspace server";
    return badge;
  }

  function createScorePill(label, rawVal, highMin = 0.8, modMin = 0.7) {
    const n = Number(rawVal);
    if (!Number.isFinite(n)) {
      const b = el("span", "ta-trust-badge", `${label}: —`);
      b.dataset.trustLevel = "NONE";
      return b;
    }
    const clamped = Math.max(0, Math.min(1, n));
    let level = "LOW";
    if (clamped >= highMin) level = "HIGH";
    else if (clamped >= modMin) level = "MODERATE";
    const b = el("span", "ta-trust-badge", `${label} ${clamped.toFixed(2)}`);
    b.dataset.trustLevel = level;
    return b;
  }

  function createLabeledField(labelText, control, hintText) {
    const wrap = el("div", "field");
    if (labelText) {
      const lbl = el("label", "flabel", labelText);
      if (control.id) lbl.htmlFor = control.id;
      wrap.appendChild(lbl);
    }
    wrap.appendChild(control);
    if (hintText) wrap.appendChild(el("p", "hintline", hintText));
    return wrap;
  }

  function createPlatformCheckboxes(selectedList, onChange, prefix) {
    const grid = el("div", "cr-check-grid");
    grid.setAttribute("role", "group");
    grid.setAttribute("aria-label", "Target platforms");
    for (const plat of TARGET_PLATFORMS) {
      const lbl = el("label", "dc-check ah-check-compact");
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.id = `${prefix}-${plat.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
      cb.value = plat;
      cb.checked = selectedList.includes(plat);
      cb.addEventListener("change", () => {
        const next = new Set(selectedList);
        if (cb.checked) next.add(plat);
        else next.delete(plat);
        onChange([...next]);
      });
      lbl.append(cb, el("span", "", plat));
      grid.appendChild(lbl);
    }
    return grid;
  }

  function createProviderSelect(id, value, onChange) {
    const sel = document.createElement("select");
    sel.id = id;
    sel.setAttribute("aria-label", "AI model provider");
    for (const p of providers) {
      const opt = document.createElement("option");
      opt.value = p.id;
      const tier = p.costTier || (p.id === "ollama" || p.id === "rule_fallback" ? "$0" : "BYOK");
      const statusSuffix = p.configured === false && tier === "BYOK" ? " (BYOK not set)" : "";
      opt.textContent = `${p.label} (${tier})${statusSuffix}`;
      sel.appendChild(opt);
    }
    sel.value = providers.some((p) => p.id === value) ? value : "ollama";
    sel.addEventListener("change", () => onChange(sel.value));
    return sel;
  }

  // ---------- Pipeline Stage & Response Normalizers ----------

  function createIdleStages() {
    return PIPELINE_STAGES.map((s) => ({
      id: s.id,
      label: s.label,
      shortLabel: s.shortLabel,
      status: "idle",
      latency_ms: null,
      detail: s.desc,
    }));
  }

  function canonicalStageId(rawName) {
    const n = String(rawName || "").toLowerCase().trim();
    if (n.includes("sanit")) return "sanitizer";
    if (n.includes("orch") || n.includes("synth") || n.includes("plan")) return "orchestrator";
    if (n.includes("fan") || n.includes("research") || n.includes("growth") || n.includes("media") || n.includes("prep") || n.includes("gen")) return "fanout";
    if (n.includes("eval") || n.includes("optim") || n.includes("policy")) return "evaluator";
    if (n.includes("hitl") || n.includes("approv") || n.includes("gate") || n.includes("human")) return "hitl";
    return "";
  }

  function normalizePipelineStages(rawStages, evaluatorObj, hitlObj) {
    const byId = new Map();
    const list = Array.isArray(rawStages) ? rawStages : [];
    for (const item of list) {
      if (!item || typeof item !== "object") continue;
      const cid = canonicalStageId(item.stage || item.id || item.name || item.agent_id);
      if (!cid) continue;
      const prev = byId.get(cid);
      const latency = Number.isFinite(Number(item.latency_ms))
        ? (prev && Number.isFinite(prev.latency_ms) ? prev.latency_ms + Number(item.latency_ms) : Number(item.latency_ms))
        : (prev?.latency_ms ?? null);
      const status = cleanStr(item.status || "completed", 40).toLowerCase();
      const parts = [];
      if (item.score !== undefined && item.score !== null) parts.push(`Score ${formatScore(item.score)}`);
      if (item.iterations !== undefined && item.iterations !== null) parts.push(`${item.iterations} iter${Number(item.iterations) === 1 ? "" : "s"}`);
      if (item.approval_id) parts.push(`Gate #${item.approval_id}`);
      if (item.detail) parts.push(cleanStr(item.detail, 120));
      byId.set(cid, {
        status: status || "completed",
        latency_ms: latency,
        detail: parts.join(" · ") || prev?.detail || "",
      });
    }

    return PIPELINE_STAGES.map((stage) => {
      const hit = byId.get(stage.id);
      let status = hit?.status || (list.length ? "completed" : "idle");
      let detail = hit?.detail || stage.desc;
      if (stage.id === "evaluator" && evaluatorObj && typeof evaluatorObj === "object") {
        const sc = formatScore(evaluatorObj.score);
        const iters = evaluatorObj.iterations ? ` · ${evaluatorObj.iterations} iter` : "";
        if (!hit?.detail) detail = `Score ${sc}${iters}${evaluatorObj.pass === false ? " · Escalated" : ""}`;
        if (!hit) status = evaluatorObj.pass === false ? "escalated" : "passed";
      }
      if (stage.id === "hitl" && hitlObj && typeof hitlObj === "object") {
        if (!hit) status = "pending";
        if (!hit?.detail) detail = `Blocking approval #${hitlObj.id || "pending"} (${hitlObj.status || "pending"})`;
      }
      return {
        id: stage.id,
        label: stage.label,
        shortLabel: stage.shortLabel,
        status,
        latency_ms: hit?.latency_ms ?? null,
        detail,
      };
    });
  }

  function stageBadgeVariant(status) {
    const s = String(status || "idle").toLowerCase();
    if (["passed", "pass", "completed", "ok", "success", "clean", "approved"].includes(s)) return "ok";
    if (["running", "active", "queued", "in_progress"].includes(s)) return "accent";
    if (["pending", "degraded", "escalated", "warn", "warning", "hold", "waiting"].includes(s)) return "warn";
    if (["failed", "error", "blocked", "quarantined", "rejected", "denied"].includes(s)) return "danger";
    return "";
  }

  function normalizeDraft(raw, fallbackPlatform) {
    if (!raw) return null;
    if (typeof raw === "string") {
      return {
        id: "",
        platform: fallbackPlatform || "Instagram",
        text: cleanStr(raw, 12000),
        status: "draft",
        thread_items: [],
        hashtags: "",
        media_url: "",
        suggested_date: "",
        suggested_time: "",
        timezone: "",
        evaluator_score: null,
      };
    }
    const text = cleanStr(raw.text ?? raw.caption ?? raw.content ?? raw.body ?? "", 12000);
    if (!text) return null;
    const threadRaw = Array.isArray(raw.thread_items)
      ? raw.thread_items
      : Array.isArray(raw.segments)
        ? raw.segments
        : [];
    return {
      id: raw.id ? String(raw.id) : "",
      platform: cleanStr(raw.platform || raw.channel || fallbackPlatform || "Instagram", 60),
      text,
      status: raw.status === "review" ? "review" : "draft",
      thread_items: threadRaw.map((it) =>
        typeof it === "string"
          ? { text: cleanStr(it, 5000), media: "", alt_text: "" }
          : {
              text: cleanStr(it?.text ?? it?.content ?? "", 5000),
              media: safeMediaUrl(it?.media || it?.media_url || ""),
              alt_text: cleanStr(it?.alt_text || "", 500),
            }
      ).filter((it) => it.text),
      hashtags: Array.isArray(raw.hashtags)
        ? raw.hashtags.join(" ")
        : cleanStr(raw.first_comment || raw.hashtags || "", 500),
      media_url: safeMediaUrl(raw.media_url || raw.media || raw.asset_url || ""),
      suggested_date: cleanStr(raw.suggested_date || raw.date || "", 20),
      suggested_time: cleanStr(raw.suggested_time || raw.time || "", 20),
      timezone: cleanStr(raw.timezone || "", 60),
      evaluator_score: Number.isFinite(Number(raw.evaluator_score ?? raw.score))
        ? Number(raw.evaluator_score ?? raw.score)
        : null,
    };
  }

  function normalizeMessage(raw) {
    if (!raw || typeof raw !== "object") return null;
    const rawDrafts = safeArray(raw.drafts ?? raw.drafts_json);
    const drafts = rawDrafts.map((d) => normalizeDraft(d, copilotPlatform)).filter(Boolean);
    const rawStages = safeArray(raw.pipeline_stages ?? raw.pipeline_stages_json ?? raw.stages);
    return {
      id: String(raw.id || Math.random().toString(36).slice(2, 10)),
      thread_id: String(raw.thread_id || activeThreadId || ""),
      role: String(raw.role || "assistant").toLowerCase() === "user" ? "user" : "assistant",
      content: cleanStr(raw.content ?? raw.text ?? "", 16000),
      trace_id: cleanStr(raw.trace_id || "", 120),
      provider: cleanStr(raw.provider || "", 40),
      model: cleanStr(raw.model || "", 80),
      degraded: Boolean(raw.degraded),
      pipeline_stages: rawStages,
      drafts,
      hitl_approval_id: raw.hitl_approval_id ? String(raw.hitl_approval_id) : "",
      created_at: raw.created_at || "",
    };
  }

  function normalizeApproval(raw) {
    if (!raw || typeof raw !== "object") return null;
    const altsRaw = safeParseJson(raw.alternatives_considered ?? raw.alternatives_json ?? raw.alternatives, []);
    const alternatives = Array.isArray(altsRaw)
      ? altsRaw.map((a) => {
          if (typeof a === "string") return { label: cleanStr(a, 240), reason: "" };
          return {
            label: cleanStr(a?.option || a?.label || a?.title || a?.action || JSON.stringify(a), 240),
            reason: cleanStr(a?.why_rejected || a?.reason || a?.tradeoff || a?.rejected_reason || "", 320),
          };
        })
      : [];

    const blastRaw = safeParseJson(raw.blast_radius ?? raw.blast_radius_json, raw.blast_radius ?? raw.blast_radius_json);
    const consRaw = safeParseJson(raw.consequence ?? raw.consequence_json, raw.consequence ?? raw.consequence_json);
    let blastSummary = "";
    let blastSeverity = "medium";
    let destination = "";
    let approveConsequence = "";
    let rejectConsequence = "Remains safely held in draft/review with zero external send.";
    if (blastRaw && typeof blastRaw === "object" && !Array.isArray(blastRaw)) {
      blastSeverity = cleanStr(blastRaw.severity || blastRaw.level || "medium", 24).toLowerCase();
      blastSummary = cleanStr(blastRaw.summary || blastRaw.description || blastRaw.scope || "", 400);
      destination = cleanStr(
        [blastRaw.platform, blastRaw.account || blastRaw.handle, blastRaw.workspace, blastRaw.scheduled_at]
          .filter(Boolean)
          .join(" · "),
        240
      );
      approveConsequence = cleanStr(blastRaw.approve_consequence || blastRaw.on_approve || "", 300);
      if (blastRaw.reject_consequence || blastRaw.on_reject) {
        rejectConsequence = cleanStr(blastRaw.reject_consequence || blastRaw.on_reject, 300);
      }
    } else {
      blastSummary = cleanStr(blastRaw || "", 400);
      if (/high|critical|irreversible|spend|blast|public/i.test(blastSummary)) blastSeverity = "high";
    }
    if (consRaw && typeof consRaw === "object" && !Array.isArray(consRaw)) {
      if (!approveConsequence && (consRaw.on_approve || consRaw.approve || consRaw.approve_consequence)) {
        approveConsequence = cleanStr(consRaw.on_approve || consRaw.approve || consRaw.approve_consequence, 300);
      }
      if (consRaw.on_reject || consRaw.reject || consRaw.reject_consequence) {
        rejectConsequence = cleanStr(consRaw.on_reject || consRaw.reject || consRaw.reject_consequence, 300);
      }
      if (!blastSummary && (consRaw.summary || consRaw.description)) {
        blastSummary = cleanStr(consRaw.summary || consRaw.description, 400);
      }
    } else if (!blastSummary && typeof consRaw === "string") {
      blastSummary = cleanStr(consRaw, 400);
    }

    const traceRaw = safeParseJson(raw.reasoning_trace ?? raw.reasoning_trace_json, raw.reasoning_trace ?? raw.reasoning_trace_json);
    let reasoningText = "";
    let reasoningSteps = [];
    if (Array.isArray(traceRaw)) {
      reasoningSteps = traceRaw.map((s) =>
        typeof s === "string"
          ? cleanStr(s, 360)
          : cleanStr([s?.step || s?.stage || s?.agent, s?.thought || s?.reason || s?.summary || s?.detail].filter(Boolean).join(": "), 360)
      ).filter(Boolean);
    } else if (traceRaw && typeof traceRaw === "object") {
      reasoningText = cleanStr(traceRaw.summary || traceRaw.why || traceRaw.rationale || JSON.stringify(traceRaw), 1200);
      if (Array.isArray(traceRaw.steps)) {
        reasoningSteps = traceRaw.steps.map((s) => cleanStr(typeof s === "string" ? s : JSON.stringify(s), 320)).filter(Boolean);
      }
    } else {
      reasoningText = cleanStr(traceRaw || raw.reasoning || raw.rationale || raw.trigger_reason || "", 1200);
    }
    if (!reasoningText && raw.trigger_reason) {
      reasoningText = cleanStr(raw.trigger_reason, 400);
    }

    const failureReasons = safeArray(raw.failure_reasons || raw.evaluator_failure_reasons).map((x) => cleanStr(x, 240)).filter(Boolean);
    const conf = raw.confidence ?? raw.confidence_score;
    const evalScore = raw.evaluator_score ?? raw.eval_score;

    return {
      id: String(raw.id || ""),
      trace_id: cleanStr(raw.trace_id || "", 120),
      workspace_id: raw.workspace_id ?? null,
      post_id: raw.post_id ? String(raw.post_id) : "",
      action_type: cleanStr(raw.action_type || raw.gate_type || "publish_gate", 80),
      status: cleanStr(raw.status || "pending", 32).toLowerCase(),
      decision_summary: cleanStr(raw.decision_summary || raw.recommended_action || raw.title || raw.summary || "Agent action awaiting human approval", 320),
      reasoning_text: reasoningText,
      reasoning_steps: reasoningSteps,
      alternatives,
      blast_summary: blastSummary || "Review destination, copy, and timing before approving.",
      blast_severity: blastSeverity,
      destination: destination || cleanStr([raw.platform, raw.account].filter(Boolean).join(" · "), 200),
      approve_consequence: approveConsequence || "Allows the proposed state transition through the workspace trust gate.",
      reject_consequence: rejectConsequence,
      confidence: Number.isFinite(Number(conf)) ? Number(conf) : null,
      evaluator_score: Number.isFinite(Number(evalScore)) ? Number(evalScore) : null,
      failure_reasons: failureReasons,
      timeout_default: cleanStr(raw.timeout_default || "default_reject", 40),
      expires_at: raw.expires_at || "",
      decided_by: cleanStr(raw.decided_by || "", 120),
      decided_at: raw.decided_at || "",
      decision_note: cleanStr(raw.decision_note || "", 400),
      created_at: raw.created_at || "",
      draft_text: cleanStr(raw.draft_text || raw.proposed_text || "", 8000),
      platform: cleanStr(raw.platform || "", 60),
    };
  }

  // ---------- 1-Click Load Draft into Compose ----------

  function matchPlatformOption(platformName) {
    const sel = document.getElementById("p-platform");
    if (!sel || !platformName) return "";
    const resolved = hooks()?.resolvePlatform?.(platformName) || platformName;
    const target = String(resolved).toLowerCase().trim();
    const opts = [...sel.options];
    const exact = opts.find((o) => o.value.toLowerCase() === target || o.textContent.toLowerCase() === target);
    if (exact) return exact.value;
    const partial = opts.find(
      (o) =>
        o.value.toLowerCase().includes(target) ||
        target.includes(o.value.toLowerCase()) ||
        o.textContent.toLowerCase().includes(target)
    );
    return partial ? partial.value : "";
  }

  function loadDraftIntoComposer(draftInput) {
    const draft = normalizeDraft(draftInput, copilotPlatform);
    if (!draft) {
      notify("No draft text available to load into Compose.");
      return false;
    }

    if (drawerOpen) closeDrawer();
    hooks()?.openSection?.("composer");

    const platSel = document.getElementById("p-platform");
    if (platSel && draft.platform) {
      const matched = matchPlatformOption(draft.platform);
      if (matched) {
        platSel.value = matched;
        platSel.dispatchEvent(new Event("change", { bubbles: true }));
      }
    }

    const textEl = document.getElementById("p-text");
    if (textEl) {
      textEl.value = draft.text;
      textEl.dispatchEvent(new Event("input", { bubbles: true }));
    }

    const commentEl = document.getElementById("p-comment");
    if (commentEl && draft.hashtags) {
      commentEl.value = draft.hashtags;
      commentEl.dispatchEvent(new Event("input", { bubbles: true }));
    }

    const mediaEl = document.getElementById("p-media");
    if (mediaEl && draft.media_url) {
      mediaEl.value = draft.media_url;
      mediaEl.dispatchEvent(new Event("input", { bubbles: true }));
    }

    const dateEl = document.getElementById("p-date");
    if (dateEl && draft.suggested_date && hooks()?.validDate?.(draft.suggested_date)) {
      dateEl.value = draft.suggested_date;
      dateEl.dispatchEvent(new Event("change", { bubbles: true }));
    }

    const timeEl = document.getElementById("p-time");
    if (timeEl && draft.suggested_time && hooks()?.validTime?.(draft.suggested_time)) {
      timeEl.value = draft.suggested_time;
      timeEl.dispatchEvent(new Event("change", { bubbles: true }));
    }

    // Draft-first safety invariant: never auto-promote to ready or posted from AI
    const statusEl = document.getElementById("p-status");
    if (statusEl) {
      statusEl.value = draft.status === "review" ? "review" : "draft";
      statusEl.dispatchEvent(new Event("change", { bubbles: true }));
    }

    if (draft.thread_items.length && typeof rich()?.setPostFields === "function") {
      rich().setPostFields({
        thread_items: draft.thread_items,
      });
      const threadDetails = document.getElementById("cr-thread-panel");
      if (threadDetails && "open" in threadDetails) {
        threadDetails.open = true;
      }
    }

    hooks()?.saveComposerDraft?.();
    hooks()?.renderPreview?.();
    hooks()?.updateCount?.();
    hooks()?.paintComposerReview?.();

    requestAnimationFrame(() => {
      textEl?.focus();
    });

    const threadSuffix = draft.thread_items.length
      ? ` (+${draft.thread_items.length} thread item${draft.thread_items.length === 1 ? "" : "s"})`
      : "";
    notify(`Draft loaded into Compose (${draft.platform}${threadSuffix}) as ${draft.status === "review" ? "In review" : "Draft"}.`);
    return true;
  }

  // ---------- Backend Fetchers ----------

  async function loadThreads() {
    const scope = syncConversationScope();
    if (!isSignedIn()) {
      threads = [];
      threadsLoaded = false;
      renderDrawerBody();
      return [];
    }
    try {
      const res = await apiRequest("/api/copilot/threads" + wsParams());
      if (scope !== syncConversationScope()) return [];
      if (Array.isArray(res?.providers) && res.providers.length) {
        providers = res.providers.map((p) => ({
          id: cleanStr(p.id, 40),
          label: cleanStr(p.label || p.id, 80),
          costTier: cleanStr(p.costTier || (p.id === "ollama" || p.id === "rule_fallback" ? "$0" : "BYOK"), 20),
          configured: p.configured !== false,
          defaultModel: cleanStr(p.defaultModel || "", 80),
        }));
      }
      threads = Array.isArray(res?.threads) ? res.threads : [];
      threadsLoaded = true;
      if (activeThreadId && !threads.some((t) => String(t.id) === String(activeThreadId))) {
        activeThreadId = "";
        activeThread = null;
        threadMessages = [];
      }
      if (!activeThreadId && threads.length) {
        activeThreadId = String(threads[0].id);
        activeThread = threads[0];
        await loadThreadMessages(activeThreadId);
        return threads;
      }
      copilotError = "";
    } catch (err) {
      if (scope !== syncConversationScope()) return [];
      copilotError = err?.message || "Could not load copilot threads.";
    }
    renderDrawerBody();
    return threads;
  }

  async function createThread(title) {
    const scope = syncConversationScope();
    const body = {
      title: cleanStr(title || "Social OS Copilot Session", 120),
      channel_scope: copilotPlatform,
      provider: selectedProvider,
      ...(selectedModel ? { model: selectedModel } : {}),
    };
    const res = await apiRequest("/api/copilot/threads" + wsParams(), {
      method: "POST",
      body: JSON.stringify(body),
    });
    if (scope !== syncConversationScope()) return null;
    const created = res?.thread;
    if (created && created.id) {
      threads = [created, ...threads.filter((t) => String(t.id) !== String(created.id))];
      activeThreadId = String(created.id);
      activeThread = created;
      threadMessages = [];
      lastPipelineStages = createIdleStages();
      lastPipelineMeta = null;
      showNewThreadForm = false;
      notify("Created new Copilot thread.");
      renderDrawerBody();
      return created;
    }
    return null;
  }

  async function loadThreadMessages(threadId) {
    const scope = syncConversationScope();
    if (!threadId || !isSignedIn()) {
      threadMessages = [];
      renderDrawerBody();
      return [];
    }
    const wanted = String(threadId);
    activeThreadId = wanted;
    threadMessages = [];
    lastPipelineStages = createIdleStages();
    lastPipelineMeta = null;
    renderDrawerBody();
    try {
      const res = await apiRequest(`/api/copilot/threads/${encodeURIComponent(wanted)}/messages` + wsParams());
      if (scope !== syncConversationScope() || activeThreadId !== wanted) return [];
      if (res?.thread) activeThread = res.thread;
      const list = Array.isArray(res?.messages) ? res.messages : [];
      threadMessages = list.map(normalizeMessage).filter(Boolean);
      const lastAsst = [...threadMessages].reverse().find((m) => m.role === "assistant");
      if (lastAsst) {
        lastPipelineStages = normalizePipelineStages(lastAsst.pipeline_stages, null, null);
        lastPipelineMeta = {
          trace_id: lastAsst.trace_id,
          provider: lastAsst.provider || activeThread?.provider || selectedProvider,
          model: lastAsst.model || activeThread?.model || "",
          degraded: lastAsst.degraded,
          cost_usd: 0,
        };
      } else {
        lastPipelineStages = createIdleStages();
        lastPipelineMeta = null;
      }
      copilotError = "";
    } catch (err) {
      if (scope !== syncConversationScope() || activeThreadId !== wanted) return [];
      copilotError = err?.message || "Could not load thread messages.";
    }
    renderDrawerBody();
    return threadMessages;
  }

  async function sendCopilotMessage(content) {
    const scope = syncConversationScope();
    const clean = cleanStr(content, 8000);
    if (!clean) {
      notify("Enter a prompt for Social OS Copilot first.");
      return;
    }
    copilotBusy = true;
    copilotError = "";
    lastPipelineStages = PIPELINE_STAGES.map((s, idx) => ({
      id: s.id,
      label: s.label,
      shortLabel: s.shortLabel,
      status: idx === 0 ? "running" : "queued",
      latency_ms: null,
      detail: idx === 0 ? "Checking prompt-injection rules and extracting intent…" : s.desc,
    }));
    renderDrawerBody();

    // Graceful signed-out local deterministic preview
    if (!isSignedIn()) {
      const localDraft = buildLocalDeterministicDraft(clean, copilotPlatform);
      const nowIso = new Date().toISOString();
      threadMessages = [
        ...threadMessages,
        { id: "u-" + Date.now(), thread_id: "local", role: "user", content: clean, trace_id: "", provider: "", model: "", degraded: false, pipeline_stages: [], drafts: [], hitl_approval_id: "", created_at: nowIso },
        {
          id: "a-" + Date.now(),
          thread_id: "local",
          role: "assistant",
          content: "Offline deterministic preview generated in this browser. Sign in to your workspace server in Settings for persistent threads, Ollama/BYOK LLM orchestration, and server HITL records.",
          trace_id: "local-preview",
          provider: "rule_fallback",
          model: "rule-based/deterministic-v1",
          degraded: true,
          pipeline_stages: [],
          drafts: [localDraft],
          hitl_approval_id: "",
          created_at: nowIso,
        },
      ];
      lastPipelineStages = PIPELINE_STAGES.map((s) => ({
        id: s.id,
        label: s.label,
        shortLabel: s.shortLabel,
        status: s.id === "hitl" ? "pending" : "degraded",
        latency_ms: 1,
        detail: s.id === "hitl" ? "Local draft-only preview · review in Compose" : "Local fallback mode (signed out)",
      }));
      lastPipelineMeta = {
        trace_id: "local-preview",
        provider: "rule_fallback",
        model: "rule-based/deterministic-v1",
        degraded: true,
        cost_usd: 0,
      };
      copilotPromptDraft = "";
      copilotBusy = false;
      renderDrawerBody();
      return;
    }

    try {
      let tid = activeThreadId;
      if (!tid) {
        const created = await createThread(clean.slice(0, 54));
        if (scope !== syncConversationScope()) return;
        tid = created?.id ? String(created.id) : "";
      }
      if (!tid) throw new Error("Could not create a Copilot thread.");

      // Advance visible pipeline preview cleanly while server executes
      lastPipelineStages = PIPELINE_STAGES.map((s, idx) => ({
        id: s.id,
        label: s.label,
        shortLabel: s.shortLabel,
        status: idx < 2 ? "passed" : idx === 2 ? "running" : "queued",
        latency_ms: null,
        detail: idx === 2 ? "Running multi-agent fan-out and evaluator checks…" : s.desc,
      }));
      renderDrawerBody();

      const res = await apiRequest(`/api/copilot/threads/${encodeURIComponent(tid)}/messages` + wsParams(), {
        method: "POST",
        body: JSON.stringify({
          content: clean,
          platforms: [copilotPlatform],
          action: copilotAction,
          provider: selectedProvider,
          ...(selectedModel ? { model: selectedModel } : {}),
          save_drafts: copilotSaveDrafts,
        }),
      });
      if (scope !== syncConversationScope() || tid !== activeThreadId) return;

      const uMsg = normalizeMessage(res?.user_message) || {
        id: "u-" + Date.now(),
        thread_id: tid,
        role: "user",
        content: clean,
        trace_id: res?.trace_id || "",
        provider: "",
        model: "",
        degraded: false,
        pipeline_stages: [],
        drafts: [],
        hitl_approval_id: "",
        created_at: new Date().toISOString(),
      };

      const rawAsst = res?.assistant_message || {};
      const draftsList = Array.isArray(res?.drafts)
        ? res.drafts
        : Array.isArray(rawAsst.drafts)
          ? rawAsst.drafts
          : [];
      const aMsg = normalizeMessage({
        ...rawAsst,
        role: "assistant",
        content: rawAsst.content || res?.summary || "Draft bundle prepared.",
        trace_id: res?.trace_id || rawAsst.trace_id || "",
        provider: res?.provider || rawAsst.provider || selectedProvider,
        model: res?.model || rawAsst.model || "",
        degraded: Boolean(res?.degraded ?? rawAsst.degraded),
        pipeline_stages: res?.pipeline_stages || rawAsst.pipeline_stages || [],
        drafts: draftsList,
        hitl_approval_id: res?.hitl_approval?.id || rawAsst.hitl_approval_id || "",
      });

      threadMessages = [...threadMessages, uMsg, aMsg].filter(Boolean);
      lastPipelineStages = normalizePipelineStages(res?.pipeline_stages || aMsg?.pipeline_stages, res?.evaluator, res?.hitl_approval);
      lastPipelineMeta = {
        trace_id: cleanStr(res?.trace_id || aMsg?.trace_id || "", 120),
        provider: cleanStr(res?.provider || selectedProvider, 40),
        model: cleanStr(res?.model || "", 80),
        degraded: Boolean(res?.degraded),
        cost_usd: Number(res?.cost_usd || 0),
        evaluator: res?.evaluator || null,
        hitl_approval: res?.hitl_approval ? normalizeApproval(res.hitl_approval) : null,
      };
      copilotPromptDraft = "";

      if (res?.hitl_approval) {
        void loadApprovals();
      }
      if (Array.isArray(res?.saved_posts) && res.saved_posts.length) {
        hooks()?.reloadTeamPosts?.();
      }
      void loadRuns();
    } catch (err) {
      if (scope !== syncConversationScope()) return;
      copilotError = err?.message || "Copilot request failed.";
      lastPipelineStages = PIPELINE_STAGES.map((s, idx) => ({
        id: s.id,
        label: s.label,
        shortLabel: s.shortLabel,
        status: idx === 1 ? "failed" : "idle",
        latency_ms: null,
        detail: idx === 1 ? copilotError : s.desc,
      }));
    } finally {
      if (scope === syncConversationScope()) {
        copilotBusy = false;
        renderDrawerBody();
      }
    }
  }

  function buildLocalDeterministicDraft(prompt, platform) {
    const limit = hooks()?.platformLimit?.(platform) || 2200;
    const summary = cleanStr(prompt, 320).replace(/\s+/g, " ");
    const lines = [
      `${summary}`,
      "",
      "Key takeaway: Review this draft in Compose, verify channel formatting, and pick your target slot.",
      "Next step: Edit the opening hook or add media before moving to review.",
    ];
    const body = lines.join("\n").slice(0, Math.max(120, limit - 20));
    return normalizeDraft({
      platform,
      text: body,
      status: "draft",
      evaluator_score: 0.78,
    }, platform);
  }

  async function loadApprovals() {
    const scope = syncConversationScope();
    if (!isSignedIn()) {
      approvals = [];
      approvalsLoaded = false;
      updateBadgesAndQueueHitl();
      renderWorkbenchBody();
      return [];
    }
    approvalsBusy = true;
    try {
      const extra = approvalStatusFilter && approvalStatusFilter !== "all" ? { status: approvalStatusFilter } : {};
      const res = await apiRequest("/api/hitl/approvals" + wsParams(extra));
      if (scope !== syncConversationScope()) return [];
      const raw = Array.isArray(res?.approvals) ? res.approvals : [];
      approvals = raw.map(normalizeApproval).filter(Boolean);
      approvalsLoaded = true;
      approvalsError = "";
    } catch (err) {
      if (scope === syncConversationScope()) approvalsError = err?.message || "Could not load HITL approvals.";
    } finally {
      if (scope === syncConversationScope()) {
        approvalsBusy = false;
        updateBadgesAndQueueHitl();
        renderWorkbenchBody();
        if (drawerOpen) renderDrawerBody();
      }
    }
    return approvals;
  }

  async function decideApproval(id, decision, noteOverride) {
    const scope = syncConversationScope();
    const cleanId = String(id || "").trim();
    const act = decision === "approve" ? "approve" : "reject";
    if (!cleanId || decidingIds.has(cleanId)) return null;

    decidingIds.add(cleanId);
    renderWorkbenchBody();
    updateBadgesAndQueueHitl();
    if (drawerOpen) renderDrawerBody();

    try {
      const note = cleanStr(
        noteOverride !== undefined ? noteOverride : (approvalNotes.get(cleanId) || ""),
        400
      );
      const res = await apiRequest(`/api/hitl/approvals/${encodeURIComponent(cleanId)}/decide` + wsParams(), {
        method: "POST",
        body: JSON.stringify({
          decision: act,
          ...(note ? { note } : {}),
        }),
      });
      if (scope !== syncConversationScope()) return null;
      approvalNotes.delete(cleanId);
      const updated = normalizeApproval(res?.approval);
      if (updated) {
        approvals = approvals.map((a) => (a.id === cleanId ? updated : a));
      }
      notify(
        act === "approve"
          ? `Approval #${shortId(cleanId, 10)} recorded (${res?.post_status || "approved"}).`
          : `Approval #${shortId(cleanId, 10)} rejected and held safely (${res?.post_status || "draft"}).`
      );
      hooks()?.reloadTeamPosts?.();
      hooks()?.renderPosts?.();
      await loadApprovals();
      return res;
    } catch (err) {
      if (scope === syncConversationScope()) notify(`Could not record HITL decision: ${err?.message || "Server error."}`);
      return null;
    } finally {
      if (scope === syncConversationScope()) {
        decidingIds.delete(cleanId);
        renderWorkbenchBody();
        updateBadgesAndQueueHitl();
        if (drawerOpen) renderDrawerBody();
      }
    }
  }

  async function loadRuns() {
    if (!isSignedIn()) {
      runsList = [];
      jobsList = [];
      runsLoaded = false;
      stopJobPolling();
      renderWorkbenchBody();
      return;
    }
    runsBusy = true;
    try {
      const res = await apiRequest("/api/ai/runs" + wsParams());
      runsList = Array.isArray(res?.runs) ? res.runs : [];
      jobsList = Array.isArray(res?.jobs) ? res.jobs : [];
      runsLoaded = true;
      runsError = "";
      manageJobPolling();
    } catch (err) {
      runsError = err?.message || "Could not load AI runs and media jobs.";
    } finally {
      runsBusy = false;
      renderWorkbenchBody();
    }
  }

  function hasActiveAsyncJobs() {
    const activeStatuses = new Set(["queued", "running", "processing", "pending"]);
    return jobsList.some((j) => activeStatuses.has(String(j?.status || "").toLowerCase()));
  }

  function stopJobPolling() {
    if (jobPollTimer) {
      clearInterval(jobPollTimer);
      jobPollTimer = null;
    }
    jobPollTicks = 0;
  }

  function manageJobPolling() {
    const mediaVisible = campStudioActive && activeWorkbenchTab === "media";
    if (!isSignedIn() || !mediaVisible || !hasActiveAsyncJobs()) {
      stopJobPolling();
      return;
    }
    if (jobPollTimer) return;
    jobPollTicks = 0;
    jobPollTimer = setInterval(() => {
      jobPollTicks += 1;
      if (jobPollTicks > MAX_JOB_POLL_TICKS || !campStudioActive || activeWorkbenchTab !== "media" || !isSignedIn()) {
        stopJobPolling();
        return;
      }
      void loadRuns();
    }, JOB_POLL_INTERVAL_MS);
  }

  async function checkConnectorStatus(providerId) {
    const slot = mediaState.connectors[providerId];
    if (!slot) return;
    if (!isSignedIn()) {
      slot.loaded = true;
      slot.configured = false;
      slot.error = "Sign in in Settings to inspect workspace BYOK connector status.";
      renderWorkbenchBody();
      return;
    }
    slot.busy = true;
    slot.error = "";
    renderWorkbenchBody();
    try {
      const res = await apiRequest(`/api/ai/connectors/${encodeURIComponent(providerId)}/invoke` + wsParams());
      slot.loaded = true;
      slot.configured = Boolean(res?.configured);
      slot.label = cleanStr(res?.label || slot.label, 80);
      slot.capabilities = Array.isArray(res?.capabilities) ? res.capabilities : [];
      slot.key_source = cleanStr(res?.key_source || "", 60);
      slot.error = "";
    } catch (err) {
      slot.loaded = true;
      slot.error = err?.message || "Could not check connector status.";
    } finally {
      slot.busy = false;
      renderWorkbenchBody();
    }
  }

  async function checkAllConnectors() {
    await Promise.allSettled(CONNECTOR_DEFS.map((c) => checkConnectorStatus(c.id)));
  }

  async function invokeConnector(providerId, action, paramsJsonText) {
    const slot = mediaState.connectors[providerId];
    if (!slot) return;
    let params = {};
    if (String(paramsJsonText || "").trim()) {
      try {
        params = JSON.parse(paramsJsonText);
      } catch {
        slot.error = "Parameters must be valid JSON.";
        renderWorkbenchBody();
        return;
      }
    }
    slot.busy = true;
    slot.error = "";
    renderWorkbenchBody();
    const ephemeralKey = ephemeralConnectorKeys.get(providerId) || "";
    try {
      const res = await apiRequest(`/api/ai/connectors/${encodeURIComponent(providerId)}/invoke` + wsParams(), {
        method: "POST",
        body: JSON.stringify({
          action: cleanStr(action, 80),
          ...(ephemeralKey ? { api_key: ephemeralKey } : {}),
          params,
        }),
      });
      slot.lastResult = res;
      slot.error = "";
      notify(`${slot.label} action "${action}" submitted.`);
      void loadRuns();
    } catch (err) {
      slot.error = err?.message || `${slot.label} invocation failed.`;
    } finally {
      // Immediately scrub any ephemeral per-request key from memory
      ephemeralConnectorKeys.delete(providerId);
      slot.busy = false;
      renderWorkbenchBody();
    }
  }

  // ---------- Trace Inspector Modal (GET /api/ai/runs/:traceId) ----------

  function closeTraceDialog() {
    if (!traceDialog) return;
    const dlg = traceDialog;
    if (dlg.open) dlg.close();
    dlg.remove();
    traceDialog = null;
    if (traceDialogOpener && typeof traceDialogOpener.focus === "function" && traceDialogOpener.isConnected) {
      traceDialogOpener.focus();
    }
    traceDialogOpener = null;
  }

  async function inspectTrace(traceId, opener) {
    const tid = cleanStr(traceId, 120);
    if (!tid || tid === "local-preview") {
      notify("Sign in and run a server-backed pipeline to inspect structured trace spans.");
      return;
    }
    closeTraceDialog();
    traceDialogOpener = opener || document.activeElement;
    const dlg = el("dialog", "ask cr-dialog ta-hitl-dialog");
    dlg.id = "copilot-trace-dialog";
    dlg.setAttribute("aria-labelledby", "copilot-trace-title");
    traceDialog = dlg;

    const pad = el("div", "ask-pad");
    const head = el("div", "cr-modal-head");
    const titleWrap = el("div");
    const h2 = el("h2", "sheet-title", "Multi-Agent Trace Inspector");
    h2.id = "copilot-trace-title";
    titleWrap.append(h2, el("p", "sub", `Trace ID: ${tid}`));
    const closeBtn = el("button", "ghost small", "Close");
    closeBtn.type = "button";
    closeBtn.addEventListener("click", closeTraceDialog);
    head.append(titleWrap, closeBtn);

    const body = el("div", "cr-modal-body");
    body.appendChild(el("p", "sub", "Loading structured spans, artifacts, and HITL records…"));
    pad.append(head, body);
    dlg.appendChild(pad);
    dlg.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeTraceDialog();
    });
    document.body.appendChild(dlg);
    dlg.showModal();

    try {
      const res = await apiRequest(`/api/ai/runs/${encodeURIComponent(tid)}` + wsParams());
      const frag = document.createDocumentFragment();
      const run = res?.run;
      const spans = Array.isArray(res?.spans) ? res.spans : [];
      const artifacts = Array.isArray(res?.artifacts) ? res.artifacts : [];
      const traceApprovals = Array.isArray(res?.approvals) ? res.approvals : [];

      if (run) {
        const metaRow = el("div", "ah-pill-row");
        metaRow.append(
          createBadge(`Status: ${run.status || "unknown"}`, stageBadgeVariant(run.status)),
          createProviderBadge(run.provider || selectedProvider, run.model || ""),
          createBadge(`Cost: ${formatCostUsd(run.total_cost_usd ?? run.cost_usd)}`, ""),
          createBadge(`Created: ${formatDateTime(run.created_at)}`, "")
        );
        frag.appendChild(metaRow);
      }

      const spanCard = el("div", "mod-card");
      spanCard.appendChild(el("h3", "ah-card-title", `Execution spans (${spans.length})`));
      if (!spans.length) {
        spanCard.appendChild(el("p", "sub mt2", "No span rows recorded for this trace."));
      } else {
        const ul = el("ul", "mod-timeline");
        for (const sp of spans) {
          const li = el("li");
          const top = el("div", "meta");
          top.append(
            el("b", "", cleanStr(sp.agent_id || sp.stage || "agent", 80)),
            createBadge(cleanStr(sp.status || "ok", 30), stageBadgeVariant(sp.status)),
            el("span", "meta-text", formatLatency(sp.latency_ms)),
            el("span", "meta-text", `${sp.input_tokens ?? 0} in / ${sp.output_tokens ?? 0} out`),
            el("span", "meta-text", formatCostUsd(sp.total_cost_usd))
          );
          if (Number.isFinite(Number(sp.confidence))) {
            top.appendChild(createScorePill("Conf", sp.confidence, 0.8, 0.7));
          }
          li.appendChild(top);
          const tools = safeArray(sp.tools_called);
          if (tools.length) {
            li.appendChild(el("div", "mod-timeline-meta", `Tools: ${tools.join(", ")}`));
          }
          const errs = safeArray(sp.errors);
          if (errs.length) {
            li.appendChild(el("p", "field-error", `Errors: ${errs.join("; ")}`));
          }
          ul.appendChild(li);
        }
        spanCard.appendChild(ul);
      }
      frag.appendChild(spanCard);

      if (artifacts.length) {
        const artCard = el("div", "mod-card");
        artCard.appendChild(el("h3", "ah-card-title", `Artifacts (${artifacts.length})`));
        const list = el("div", "list mt2");
        for (const a of artifacts) {
          const item = el("div", "item");
          const main = el("div", "main");
          main.append(
            el("div", "title", `${cleanStr(a.kind || a.type || "artifact", 60)} · ${shortId(a.id, 12)}`),
            el("p", "desc", cleanStr(a.summary || a.summary_200t || "", 320))
          );
          item.appendChild(main);
          list.appendChild(item);
        }
        artCard.appendChild(list);
        frag.appendChild(artCard);
      }

      if (traceApprovals.length) {
        const apCard = el("div", "mod-card");
        apCard.appendChild(el("h3", "ah-card-title", `HITL gates (${traceApprovals.length})`));
        for (const rawAp of traceApprovals) {
          const ap = normalizeApproval(rawAp);
          if (ap) apCard.appendChild(renderApprovalCard(ap, true));
        }
        frag.appendChild(apCard);
      }

      body.replaceChildren(frag);
    } catch (err) {
      body.replaceChildren(el("p", "field-error", err?.message || "Could not load trace details."));
    }
  }

  // ---------- 1. Slide-Over Multi-Agent Copilot Drawer (PZ-071) ----------

  function renderPipelineTimelineStrip(stages, meta) {
    const wrap = el("section", "mod-card ah-card");
    wrap.setAttribute("aria-label", "Multi-agent pipeline stages");

    const head = el("div", "dc-card-top");
    const titleBox = el("div");
    titleBox.append(
      el("h3", "ah-card-title", "Live Pipeline Timeline"),
      el("p", "hintline", "Sanitizer → Orchestrator → Fan-Out → Evaluator-Optimizer → HITL")
    );
    const metaBadges = el("div", "ah-pill-row");
    if (meta?.provider) {
      metaBadges.appendChild(createProviderBadge(meta.provider, meta.model, false));
    } else {
      metaBadges.appendChild(createProviderBadge(selectedProvider, selectedModel, false));
    }
    if (meta?.degraded) {
      metaBadges.appendChild(createBadge("Degraded fallback", "warn"));
    }
    if (meta && Number.isFinite(Number(meta.cost_usd))) {
      metaBadges.appendChild(createBadge(`Cost ${formatCostUsd(meta.cost_usd)}`, meta.cost_usd > 0 ? "accent" : "ok"));
    }
    head.append(titleBox, metaBadges);

    const rail = el("div", "ah-pill-row");
    rail.setAttribute("role", "list");
    stages.forEach((st, idx) => {
      const pill = el("span", "ta-agent-mini");
      pill.setAttribute("role", "listitem");
      pill.title = st.detail || st.label;
      const badge = createBadge(
        st.latency_ms !== null ? `${st.status} · ${formatLatency(st.latency_ms)}` : st.status,
        stageBadgeVariant(st.status)
      );
      pill.append(el("strong", "", st.shortLabel), badge);
      rail.appendChild(pill);
      if (idx < stages.length - 1) {
        const arrow = el("span", "meta-text", "→");
        arrow.setAttribute("aria-hidden", "true");
        rail.appendChild(arrow);
      }
    });

    wrap.append(head, rail);

    if (meta?.evaluator || meta?.trace_id) {
      const foot = el("div", "row");
      if (meta.evaluator) {
        foot.append(
          createScorePill("Evaluator", meta.evaluator.score, 0.8, 0.7),
          createScorePill("Confidence", meta.evaluator.confidence, 0.8, 0.7)
        );
      }
      if (meta.trace_id) {
        foot.appendChild(el("code", "ah-mono-chip", `trace: ${shortId(meta.trace_id, 18)}`));
        if (meta.trace_id !== "local-preview") {
          const traceBtn = el("button", "ghost small", "Inspect spans");
          traceBtn.type = "button";
          traceBtn.addEventListener("click", () => void inspectTrace(meta.trace_id, traceBtn));
          foot.appendChild(traceBtn);
        }
      }
      wrap.appendChild(foot);
    }

    return wrap;
  }

  function renderDraftPreviewCard(draft, labelPrefix) {
    const card = el("article", "ta-hitl-section dc-card");
    const top = el("div", "dc-card-top");
    const badges = el("div", "ah-pill-row");
    badges.append(
      createBadge(draft.platform, "accent"),
      createBadge(draft.status === "review" ? "In review" : "Draft", draft.status === "review" ? "warn" : "")
    );
    if (draft.evaluator_score !== null) {
      badges.appendChild(createScorePill("Eval", draft.evaluator_score, 0.8, 0.7));
    }
    if (draft.thread_items.length) {
      badges.appendChild(createBadge(`+${draft.thread_items.length} thread`, ""));
    }
    const charLen = hooks()?.captionLength?.(draft.platform, draft.text) ?? draft.text.length;
    const charLimit = hooks()?.platformLimit?.(draft.platform) || 2200;
    badges.appendChild(
      createBadge(`${charLen}/${charLimit} chars`, charLen > charLimit ? "danger" : "ok")
    );
    top.append(
      el("strong", "dc-card-title", labelPrefix || `${draft.platform} draft`),
      badges
    );

    const caption = el("p", "ta-hitl-caption", draft.text);
    card.append(top, caption);

    if (draft.hashtags) {
      card.appendChild(el("p", "hintline", `First comment / tags: ${draft.hashtags}`));
    }
    if (draft.suggested_date || draft.suggested_time) {
      card.appendChild(
        el(
          "p",
          "hintline",
          `Suggested slot: ${[draft.suggested_date, draft.suggested_time, draft.timezone].filter(Boolean).join(" ")}`
        )
      );
    }
    if (draft.thread_items.length) {
      const details = el("details", "au-delivery-details");
      details.appendChild(el("summary", "", `Preview ${draft.thread_items.length} thread follow-up${draft.thread_items.length === 1 ? "" : "s"}`));
      const ul = el("ul", "mod-timeline");
      draft.thread_items.forEach((ti, i) => {
        const li = el("li");
        li.append(el("div", "mod-timeline-meta", `Part ${i + 2}`), el("p", "desc", ti.text));
        ul.appendChild(li);
      });
      details.appendChild(ul);
      card.appendChild(details);
    }

    const acts = el("div", "row");
    const loadBtn = el("button", "btn small", "Load Draft into Compose");
    loadBtn.type = "button";
    loadBtn.addEventListener("click", () => loadDraftIntoComposer(draft));

    const copyBtn = el("button", "ghost small", "Copy text");
    copyBtn.type = "button";
    copyBtn.addEventListener("click", () => copyText(draft.text, copyBtn, "Draft copied to clipboard."));

    acts.append(loadBtn, copyBtn);
    card.appendChild(acts);
    return card;
  }

  function renderDrawerBody() {
    if (!drawerDialog || !drawerDialog.isConnected) return;
    syncConversationScope();
    const body = drawerDialog.querySelector("#copilot-drawer-body");
    const headBadgeSlot = drawerDialog.querySelector("#copilot-drawer-model-slot");
    if (headBadgeSlot) {
      headBadgeSlot.replaceChildren(
        createProviderBadge(lastPipelineMeta?.provider || selectedProvider, lastPipelineMeta?.model || selectedModel)
      );
    }
    if (!body) return;

    const frag = document.createDocumentFragment();

    if (!isSignedIn()) {
      const notice = el("div", "dc-notice");
      const text = el(
        "span",
        "",
        "Sign in to your workspace server for saved conversations, AI replies and approval records."
      );
      const signInBtn = el("button", "ghost small", "Open Settings");
      signInBtn.type = "button";
      signInBtn.addEventListener("click", () => {
        closeDrawer();
        hooks()?.openSettings?.(true);
      });
      notice.append(text, signInBtn);
      frag.appendChild(notice);
    }

    // Pending HITL inline callout when blocking approvals exist
    const pendingList = approvals.filter((a) => a.status === "pending");
    if (pendingList.length) {
      const callout = el("div", "ah-secret-callout");
      const cHead = el("div", "ah-secret-head");
      cHead.append(
        el("strong", "", `${pendingList.length} Blocking HITL Approval${pendingList.length === 1 ? "" : "s"} awaiting review`),
        createBadge("Fail-closed · Default REJECT", "warn")
      );
      const cActs = el("div", "row");
      const openHitlBtn = el("button", "btn small", "Review HITL Reasoning Cards");
      openHitlBtn.type = "button";
      openHitlBtn.addEventListener("click", () => {
        closeDrawer();
        openWorkbench("hitl");
      });
      cActs.appendChild(openHitlBtn);
      callout.append(cHead, cActs);
      frag.appendChild(callout);
    }

    // Thread Switcher & Model Provider bar
    const threadCard = el("div", "mod-card ah-card");
    const threadRow = el("div", "mod-form-grid");

    const threadSel = document.createElement("select");
    threadSel.id = "copilot-thread-select";
    threadSel.setAttribute("aria-label", "Copilot conversation thread");
    if (!threads.length) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = isSignedIn() ? "No saved threads yet (will auto-create)" : "Local ephemeral preview";
      threadSel.appendChild(opt);
    } else {
      for (const t of threads) {
        const opt = document.createElement("option");
        opt.value = String(t.id);
        const countStr = Number.isFinite(Number(t.message_count)) ? ` (${t.message_count})` : "";
        opt.textContent = `${cleanStr(t.title || "Copilot thread", 64)}${countStr}`;
        threadSel.appendChild(opt);
      }
      threadSel.value = activeThreadId || String(threads[0].id);
    }
    threadSel.addEventListener("change", () => {
      if (threadSel.value) void loadThreadMessages(threadSel.value);
    });

    const provSel = createProviderSelect("copilot-provider-select", selectedProvider, (val) => {
      selectedProvider = val;
      const found = providers.find((p) => p.id === val);
      selectedModel = found?.defaultModel || "";
      renderDrawerBody();
    });

    threadRow.append(
      createLabeledField("Persistent Thread", threadSel),
      createLabeledField("Model / Provider", provSel)
    );

    const threadActs = el("div", "row");
    const newThreadBtn = el("button", "ghost small", showNewThreadForm ? "Cancel new thread" : "New thread");
    newThreadBtn.type = "button";
    newThreadBtn.disabled = !isSignedIn();
    newThreadBtn.addEventListener("click", () => {
      showNewThreadForm = !showNewThreadForm;
      renderDrawerBody();
    });

    const refreshBtn = el("button", "ghost small", "Refresh threads");
    refreshBtn.type = "button";
    refreshBtn.disabled = !isSignedIn();
    refreshBtn.addEventListener("click", () => {
      void loadThreads();
      void loadApprovals();
    });

    const openStudioBtn = el("button", "plain", "Open AI Studio Workbench →");
    openStudioBtn.type = "button";
    openStudioBtn.addEventListener("click", () => {
      closeDrawer();
      openWorkbench("research");
    });

    threadActs.append(newThreadBtn, refreshBtn, openStudioBtn);
    threadCard.append(threadRow, threadActs);

    if (showNewThreadForm && isSignedIn()) {
      const newForm = el("form", "row mt2");
      const titleInput = document.createElement("input");
      titleInput.id = "copilot-new-thread-title";
      titleInput.placeholder = "Thread title, e.g. Q4 Product Launch";
      titleInput.autocomplete = "off";
      titleInput.className = "flex1";
      const createBtn = el("button", "btn small", "Create thread");
      createBtn.type = "submit";
      newForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        createBtn.disabled = true;
        try {
          await createThread(titleInput.value.trim() || "New Copilot Thread");
        } catch (err) {
          notify(err?.message || "Could not create thread.");
        } finally {
          if (createBtn.isConnected) createBtn.disabled = false;
        }
      });
      newForm.append(titleInput, createBtn);
      threadCard.appendChild(newForm);
    }

    frag.appendChild(threadCard);

    // Live 5-Stage Pipeline Timeline
    frag.appendChild(renderPipelineTimelineStrip(lastPipelineStages, lastPipelineMeta));

    if (copilotError) {
      const errBanner = el("div", "ta-verify-banner");
      errBanner.dataset.state = "err";
      errBanner.appendChild(el("p", "desc", copilotError));
      frag.appendChild(errBanner);
    }

    // Message Feed
    const feedCard = el("div", "mod-card ah-card");
    const feedHead = el("div", "dc-card-top");
    feedHead.append(
      el("h3", "ah-card-title", `Conversation (${threadMessages.length})`),
      el("span", "meta-text", "Draft-first · Ready ≠ Posted")
    );
    feedCard.appendChild(feedHead);

    const msgList = el("div", "list");
    if (!threadMessages.length) {
      const empty = el("div", "empty");
      empty.append(
        el("strong", "", "Start a multi-agent Copilot thread"),
        el("p", "", "Ask Copilot to plan, draft, or tighten posts. Every output runs through Sanitizer → Orchestrator → Fan-Out → Evaluator-Optimizer → HITL before landing in Compose.")
      );
      msgList.appendChild(empty);
    } else {
      for (const m of threadMessages) {
        const row = el("div", "item");
        const main = el("div", "main");
        const meta = el("div", "meta");
        meta.append(
          el("strong", "", m.role === "user" ? "You" : "Social OS Copilot"),
          createBadge(m.role === "user" ? "Prompt" : "Assistant", m.role === "user" ? "" : "accent")
        );
        if (m.role === "assistant" && m.provider) {
          meta.appendChild(createProviderBadge(m.provider, m.model, true));
        }
        if (m.degraded) {
          meta.appendChild(createBadge("Fallback", "warn"));
        }
        if (m.created_at) {
          meta.appendChild(el("span", "meta-text", formatDateTime(m.created_at)));
        }
        main.append(meta, el("div", "text", m.content));

        if (m.role === "assistant" && m.drafts.length) {
          const draftsWrap = el("div", "dc-form-grid mt3");
          m.drafts.forEach((d, idx) => {
            draftsWrap.appendChild(
              renderDraftPreviewCard(d, m.drafts.length > 1 ? `Draft ${idx + 1} · ${d.platform}` : `Draft · ${d.platform}`)
            );
          });
          main.appendChild(draftsWrap);
        } else if (m.role === "assistant" && m.content) {
          const fallbackActs = el("div", "row mt2");
          const loadBtn = el("button", "btn small", "Load Draft into Compose");
          loadBtn.type = "button";
          loadBtn.addEventListener("click", () =>
            loadDraftIntoComposer({ platform: copilotPlatform, text: m.content, status: "draft" })
          );
          const cpBtn = el("button", "ghost small", "Copy");
          cpBtn.type = "button";
          cpBtn.addEventListener("click", () => copyText(m.content, cpBtn, "Message copied."));
          fallbackActs.append(loadBtn, cpBtn);
          if (m.trace_id && m.trace_id !== "local-preview") {
            const trBtn = el("button", "ghost small", "Inspect trace");
            trBtn.type = "button";
            trBtn.addEventListener("click", () => void inspectTrace(m.trace_id, trBtn));
            fallbackActs.appendChild(trBtn);
          }
          main.appendChild(fallbackActs);
        }

        if (m.hitl_approval_id) {
          const gateRow = el("div", "row mt2");
          gateRow.appendChild(createBadge(`HITL Gate #${shortId(m.hitl_approval_id, 10)}`, "warn"));
          const jumpBtn = el("button", "ghost small", "Open HITL Approval Card");
          jumpBtn.type = "button";
          jumpBtn.addEventListener("click", () => {
            closeDrawer();
            openWorkbench("hitl");
          });
          gateRow.appendChild(jumpBtn);
          main.appendChild(gateRow);
        }

        row.appendChild(main);
        msgList.appendChild(row);
      }
    }
    feedCard.appendChild(msgList);
    frag.appendChild(feedCard);

    // Inline HITL Approval Card if the latest turn triggered a blocking approval
    if (lastPipelineMeta?.hitl_approval && lastPipelineMeta.hitl_approval.status === "pending") {
      const gateWrap = el("div", "mod-card ah-card");
      gateWrap.appendChild(el("h3", "ah-card-title", "Blocking HITL Approval Required"));
      gateWrap.appendChild(renderApprovalCard(lastPipelineMeta.hitl_approval, true));
      frag.appendChild(gateWrap);
    }

    // Message Composer Form
    const compForm = el("form", "mod-card ah-form");
    compForm.id = "copilot-composer-form";

    const optRow = el("div", "mod-form-grid");
    const platSel = document.createElement("select");
    platSel.id = "copilot-target-platform";
    for (const p of TARGET_PLATFORMS) {
      const o = document.createElement("option");
      o.value = p;
      o.textContent = p;
      platSel.appendChild(o);
    }
    platSel.value = copilotPlatform;
    platSel.addEventListener("change", () => {
      copilotPlatform = platSel.value;
    });

    const actSel = document.createElement("select");
    actSel.id = "copilot-action-mode";
    const actionDefs = [
      ["draft", "Draft post"],
      ["rewrite", "Rewrite & tighten"],
      ["plan", "Plan campaign"],
      ["schedule_proposal", "Propose schedule (HITL)"],
    ];
    for (const [val, lbl] of actionDefs) {
      const o = document.createElement("option");
      o.value = val;
      o.textContent = lbl;
      actSel.appendChild(o);
    }
    actSel.value = copilotAction;
    actSel.addEventListener("change", () => {
      copilotAction = actSel.value;
    });

    optRow.append(
      createLabeledField("Target platform", platSel),
      createLabeledField("Copilot action", actSel)
    );

    const startersRow = el("div", "chips");
    startersRow.setAttribute("role", "group");
    startersRow.setAttribute("aria-label", "Quick Copilot prompts");
    for (const st of COPILOT_STARTERS) {
      const chip = el("button", "chipbtn", st.label);
      chip.type = "button";
      chip.addEventListener("click", () => {
        copilotPromptDraft = st.prompt;
        const ta = drawerDialog?.querySelector("#copilot-prompt-input");
        if (ta) {
          ta.value = st.prompt;
          ta.focus();
        }
      });
      startersRow.appendChild(chip);
    }

    const promptTa = document.createElement("textarea");
    promptTa.id = "copilot-prompt-input";
    promptTa.rows = 3;
    promptTa.placeholder = "Describe the topic, audience, or rewrite goal…";
    promptTa.value = copilotPromptDraft;
    promptTa.addEventListener("input", () => {
      copilotPromptDraft = promptTa.value;
    });

    const saveChkLbl = el("label", "dc-check");
    const saveChk = document.createElement("input");
    saveChk.type = "checkbox";
    saveChk.checked = copilotSaveDrafts;
    saveChk.addEventListener("change", () => {
      copilotSaveDrafts = saveChk.checked;
    });
    saveChkLbl.append(saveChk, el("span", "", "Also save generated output into workspace Drafts (never auto-publishes)"));

    const submitRow = el("div", "row");
    const sendBtn = el("button", "btn", copilotBusy ? "Running pipeline…" : "Send to Copilot");
    sendBtn.type = "submit";
    sendBtn.disabled = copilotBusy;
    submitRow.append(sendBtn, el("span", "meta-text", "Every action stays draft/review until you approve."));

    compForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (copilotBusy) return;
      void sendCopilotMessage(promptTa.value);
    });

    compForm.append(
      optRow,
      startersRow,
      createLabeledField("Message", promptTa),
      saveChkLbl,
      submitRow
    );
    frag.appendChild(compForm);

    body.replaceChildren(frag);
  }

  function openDrawer(opts = {}) {
    syncConversationScope();
    if (opts && opts.platform) copilotPlatform = cleanStr(opts.platform, 60);
    if (opts && opts.prompt) copilotPromptDraft = cleanStr(opts.prompt, 4000);
    if (drawerOpen && drawerDialog && drawerDialog.open) {
      renderDrawerBody();
      return;
    }

    drawerOpener = opts.opener || document.activeElement;
    if (drawerDialog) drawerDialog.remove();

    const dlg = el("dialog", "ask cr-dialog ta-hitl-dialog");
    dlg.id = "copilot-drawer";
    dlg.setAttribute("aria-labelledby", "copilot-drawer-title");
    drawerDialog = dlg;

    const pad = el("div", "ask-pad");
    const head = el("div", "cr-modal-head");
    const titleWrap = el("div");
    const h2 = el("h2", "sheet-title", "Social OS Multi-Agent Copilot");
    h2.id = "copilot-drawer-title";
    const sub = el("p", "sub", "Persistent threads · Bounded evaluator loop · Blocking HITL safety gate");
    const badgeSlot = el("div", "ah-pill-row mt2");
    badgeSlot.id = "copilot-drawer-model-slot";
    titleWrap.append(h2, sub, badgeSlot);

    const closeBtn = el("button", "ghost small", "Close");
    closeBtn.type = "button";
    closeBtn.addEventListener("click", closeDrawer);
    head.append(titleWrap, closeBtn);

    const body = el("div", "cr-modal-body");
    body.id = "copilot-drawer-body";

    pad.append(head, body);
    dlg.appendChild(pad);
    dlg.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeDrawer();
    });
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) closeDrawer();
    });

    document.body.appendChild(dlg);
    drawerOpen = true;
    dlg.showModal();
    renderDrawerBody();

    if (isSignedIn()) {
      void loadThreads();
      void loadApprovals();
    }
  }

  function closeDrawer() {
    drawerOpen = false;
    if (!drawerDialog) return;
    const dlg = drawerDialog;
    if (dlg.open) dlg.close();
    dlg.remove();
    drawerDialog = null;
    if (drawerOpener && typeof drawerOpener.focus === "function" && drawerOpener.isConnected) {
      drawerOpener.focus();
    }
    drawerOpener = null;
  }

  // ---------- 2. Research-to-Post, URL Extractor & AI Thread Splitter (PZ-072..074) ----------

  function renderSanitizationBadge(sanitization) {
    if (!sanitization || typeof sanitization !== "object") return null;
    const flags = safeArray(sanitization.flags || sanitization.injection_flags);
    const quarantined = Boolean(sanitization.quarantined);
    if (quarantined) {
      return createBadge(`Sanitizer quarantined (${flags.length} flag${flags.length === 1 ? "" : "s"})`, "danger");
    }
    if (flags.length) {
      return createBadge(`Sanitizer stripped ${flags.length} injection pattern${flags.length === 1 ? "" : "s"}`, "warn");
    }
    return createBadge("Sanitizer clean", "ok");
  }

  function renderResearchTab() {
    const wrap = el("div", "ah-hub-root");
    const formCard = el("form", "mod-card ah-form");
    formCard.noValidate = true;

    const head = el("div", "mod-card-head");
    const titleBox = el("div");
    titleBox.append(
      el("h2", "", "Research-to-Post Pipeline"),
      el("p", "hintline", "Topic brief → optional BYOK web search → Sanitizer → hook matching → platform-adapted drafts with Evaluator score.")
    );
    head.append(titleBox, createProviderBadge(selectedProvider, selectedModel, true));

    const topicInput = document.createElement("textarea");
    topicInput.id = "cp-res-topic";
    topicInput.rows = 3;
    topicInput.required = true;
    topicInput.placeholder = "Topic or launch brief, e.g. How local-first SQLite + Ed25519 trust gates cut social ops risk";
    topicInput.value = researchState.topic;
    topicInput.addEventListener("input", () => {
      researchState.topic = topicInput.value;
    });

    const metaGrid = el("div", "mod-form-grid");
    const voiceInput = document.createElement("input");
    voiceInput.id = "cp-res-voice";
    voiceInput.value = researchState.voice;
    voiceInput.placeholder = "Tone and brand voice";
    voiceInput.addEventListener("input", () => {
      researchState.voice = voiceInput.value;
    });

    const formatSel = document.createElement("select");
    formatSel.id = "cp-res-format";
    for (const [val, lbl] of [
      ["post", "Single feed post"],
      ["thread", "Multi-part thread"],
      ["carousel", "Carousel outline"],
      ["short_script", "Short video script"],
    ]) {
      const o = document.createElement("option");
      o.value = val;
      o.textContent = lbl;
      formatSel.appendChild(o);
    }
    formatSel.value = researchState.format;
    formatSel.addEventListener("change", () => {
      researchState.format = formatSel.value;
    });

    const searchSel = document.createElement("select");
    searchSel.id = "cp-res-search";
    for (const [val, lbl] of [
      ["none", "Local workspace knowledge only ($0)"],
      ["tavily", "BYOK Tavily web search"],
      ["brave", "BYOK Brave web search"],
    ]) {
      const o = document.createElement("option");
      o.value = val;
      o.textContent = lbl;
      searchSel.appendChild(o);
    }
    searchSel.value = researchState.searchProvider;
    searchSel.addEventListener("change", () => {
      researchState.searchProvider = searchSel.value;
    });

    const provSel = createProviderSelect("cp-res-provider", selectedProvider, (val) => {
      selectedProvider = val;
      const found = providers.find((p) => p.id === val);
      selectedModel = found?.defaultModel || "";
      renderWorkbenchBody();
    });

    metaGrid.append(
      createLabeledField("Voice & tone", voiceInput),
      createLabeledField("Output format", formatSel),
      createLabeledField("Research source", searchSel),
      createLabeledField("AI provider", provSel)
    );

    const platWrap = el("div", "field");
    platWrap.append(
      el("span", "flabel", "Target platforms"),
      createPlatformCheckboxes(researchState.platforms, (next) => {
        researchState.platforms = next.length ? next : ["Instagram"];
      }, "cp-res-plat")
    );

    const saveLbl = el("label", "dc-check");
    const saveCb = document.createElement("input");
    saveCb.type = "checkbox";
    saveCb.checked = researchState.saveDrafts;
    saveCb.addEventListener("change", () => {
      researchState.saveDrafts = saveCb.checked;
    });
    saveLbl.append(saveCb, el("span", "", "Save generated drafts into workspace Queue (status: Draft)"));

    const acts = el("div", "row");
    const runBtn = el("button", "btn", researchState.busy ? "Running Research-to-Post…" : "Generate Research-to-Post Drafts");
    runBtn.type = "submit";
    runBtn.disabled = researchState.busy;
    acts.appendChild(runBtn);

    formCard.addEventListener("submit", async (e) => {
      e.preventDefault();
      const topic = cleanStr(researchState.topic, 2000);
      if (!topic) {
        topicInput.focus();
        notify("Enter a topic or brief first.");
        return;
      }
      researchState.busy = true;
      researchState.error = "";
      renderWorkbenchBody();
      try {
        const res = await apiRequest("/api/ai/research-to-post" + wsParams(), {
          method: "POST",
          body: JSON.stringify({
            topic,
            platforms: researchState.platforms,
            voice: researchState.voice,
            format: researchState.format,
            search_provider: researchState.searchProvider,
            save_drafts: researchState.saveDrafts,
            provider: selectedProvider,
            ...(selectedModel ? { model: selectedModel } : {}),
          }),
        });
        researchState.result = res;
        notify("Research-to-Post drafts generated.");
        if (Array.isArray(res?.saved_posts) && res.saved_posts.length) hooks()?.reloadTeamPosts?.();
        void loadRuns();
      } catch (err) {
        researchState.error = err?.message || "Research-to-Post failed.";
      } finally {
        researchState.busy = false;
        renderWorkbenchBody();
      }
    });

    formCard.append(head, createLabeledField("Topic & brief", topicInput), metaGrid, platWrap, saveLbl, acts);
    wrap.appendChild(formCard);

    if (researchState.error) {
      const errBox = el("div", "ta-verify-banner");
      errBox.dataset.state = "err";
      errBox.appendChild(el("p", "desc", researchState.error));
      wrap.appendChild(errBox);
    }

    if (researchState.result) {
      const r = researchState.result;
      const outCard = el("div", "mod-card ah-card");
      const outHead = el("div", "dc-card-top");
      const pills = el("div", "ah-pill-row");
      pills.appendChild(createProviderBadge(r.provider || selectedProvider, r.model || ""));
      if (r.degraded) pills.appendChild(createBadge("Fallback mode", "warn"));
      const sanBadge = renderSanitizationBadge(r.sanitization);
      if (sanBadge) pills.appendChild(sanBadge);
      if (r.evaluator) {
        pills.append(
          createScorePill("Evaluator", r.evaluator.score, 0.8, 0.7),
          createScorePill("Confidence", r.evaluator.confidence, 0.8, 0.7)
        );
      }
      if (Number.isFinite(Number(r.cost_usd))) {
        pills.appendChild(createBadge(`Cost ${formatCostUsd(r.cost_usd)}`, r.cost_usd > 0 ? "accent" : "ok"));
      }
      outHead.append(el("h3", "ah-card-title", `Generated drafts for "${cleanStr(r.topic || researchState.topic, 80)}"`), pills);
      outCard.appendChild(outHead);

      if (r.trace_id) {
        const trRow = el("div", "row");
        trRow.appendChild(el("code", "ah-mono-chip", `trace: ${shortId(r.trace_id, 20)}`));
        const inspectBtn = el("button", "ghost small", "Inspect spans");
        inspectBtn.type = "button";
        inspectBtn.addEventListener("click", () => void inspectTrace(r.trace_id, inspectBtn));
        trRow.appendChild(inspectBtn);
        outCard.appendChild(trRow);
      }

      const hooksList = safeArray(r.matched_hooks);
      if (hooksList.length) {
        const hooksBox = el("div", "ta-hitl-section");
        hooksBox.appendChild(el("strong", "ta-hitl-subhead", "Matched opening hooks"));
        const ul = el("ul", "mod-timeline");
        for (const h of hooksList) {
          const text = typeof h === "string" ? h : cleanStr(h?.hook || h?.text || h?.title || "", 240);
          if (text) ul.appendChild(el("li", "", text));
        }
        hooksBox.appendChild(ul);
        outCard.appendChild(hooksBox);
      }

      const sources = safeArray(r.sources);
      if (sources.length) {
        const srcDetails = el("details", "au-delivery-details");
        srcDetails.appendChild(el("summary", "", `Research sources (${sources.length})`));
        const ul = el("ul", "mod-timeline");
        for (const s of sources) {
          const li = el("li");
          li.append(
            el("strong", "", cleanStr(s?.title || s?.source || "Source", 140)),
            el("p", "desc", cleanStr(s?.snippet || s?.summary || s?.url || "", 300))
          );
          ul.appendChild(li);
        }
        srcDetails.appendChild(ul);
        outCard.appendChild(srcDetails);
      }

      const drafts = safeArray(r.drafts).map((d) => normalizeDraft(d)).filter(Boolean);
      const grid = el("div", "dc-grid");
      for (const d of drafts) {
        grid.appendChild(renderDraftPreviewCard(d));
      }
      if (!drafts.length) {
        grid.appendChild(el("div", "empty", "No drafts returned for this topic."));
      }
      outCard.appendChild(grid);
      wrap.appendChild(outCard);
    }

    return wrap;
  }

  function renderUrlExtractorTab() {
    const wrap = el("div", "ah-hub-root");
    const formCard = el("form", "mod-card ah-form");
    formCard.noValidate = true;

    const head = el("div", "mod-card-head");
    const titleBox = el("div");
    titleBox.append(
      el("h2", "", "SSRF-Safe URL Article Extractor"),
      el("p", "hintline", "Fetches a public HTTPS article, strips prompt-injection payloads via Sanitizer, and generates platform-specific drafts.")
    );
    head.append(titleBox, createBadge("SSRF + Injection Firewall", "ok"));

    const urlInput = document.createElement("input");
    urlInput.id = "cp-url-input";
    urlInput.type = "url";
    urlInput.inputMode = "url";
    urlInput.autocomplete = "off";
    urlInput.spellcheck = false;
    urlInput.placeholder = "https://example.com/blog/how-we-built-local-first-sync";
    urlInput.value = urlState.url;
    urlInput.addEventListener("input", () => {
      urlState.url = urlInput.value;
    });

    const optsGrid = el("div", "mod-form-grid");
    const varSel = document.createElement("select");
    varSel.id = "cp-url-vars";
    for (const n of [1, 2, 3]) {
      const o = document.createElement("option");
      o.value = String(n);
      o.textContent = `${n} variation${n === 1 ? "" : "s"} per platform`;
      varSel.appendChild(o);
    }
    varSel.value = String(urlState.variations);
    varSel.addEventListener("change", () => {
      urlState.variations = Number(varSel.value) || 1;
    });

    const provSel = createProviderSelect("cp-url-provider", selectedProvider, (val) => {
      selectedProvider = val;
      const found = providers.find((p) => p.id === val);
      selectedModel = found?.defaultModel || "";
      renderWorkbenchBody();
    });

    optsGrid.append(
      createLabeledField("Draft variations", varSel),
      createLabeledField("AI provider", provSel)
    );

    const platWrap = el("div", "field");
    platWrap.append(
      el("span", "flabel", "Target platforms"),
      createPlatformCheckboxes(urlState.platforms, (next) => {
        urlState.platforms = next.length ? next : ["LinkedIn"];
      }, "cp-url-plat")
    );

    const saveLbl = el("label", "dc-check");
    const saveCb = document.createElement("input");
    saveCb.type = "checkbox";
    saveCb.checked = urlState.saveDrafts;
    saveCb.addEventListener("change", () => {
      urlState.saveDrafts = saveCb.checked;
    });
    saveLbl.append(saveCb, el("span", "", "Save extracted drafts into workspace Queue (status: Draft)"));

    const acts = el("div", "row");
    const btn = el("button", "btn", urlState.busy ? "Extracting & sanitizing…" : "Extract URL to Drafts");
    btn.type = "submit";
    btn.disabled = urlState.busy;
    acts.appendChild(btn);

    formCard.addEventListener("submit", async (e) => {
      e.preventDefault();
      const check = validatePublicArticleUrl(urlState.url);
      if (!check.ok) {
        urlState.error = check.error;
        urlInput.focus();
        renderWorkbenchBody();
        return;
      }
      urlState.busy = true;
      urlState.error = "";
      renderWorkbenchBody();
      try {
        const res = await apiRequest("/api/ai/extract-url" + wsParams(), {
          method: "POST",
          body: JSON.stringify({
            url: check.url,
            platforms: urlState.platforms,
            variations: urlState.variations,
            save_drafts: urlState.saveDrafts,
            provider: selectedProvider,
            ...(selectedModel ? { model: selectedModel } : {}),
          }),
        });
        urlState.result = res;
        notify("Article extracted and converted to drafts.");
        if (Array.isArray(res?.saved_posts) && res.saved_posts.length) hooks()?.reloadTeamPosts?.();
        void loadRuns();
      } catch (err) {
        urlState.error = err?.message || "URL extraction failed.";
      } finally {
        urlState.busy = false;
        renderWorkbenchBody();
      }
    });

    formCard.append(
      head,
      createLabeledField("Public article URL", urlInput, "Loopback, private IPs, and non-HTTP schemes are blocked server-side."),
      optsGrid,
      platWrap,
      saveLbl,
      acts
    );
    wrap.appendChild(formCard);

    if (urlState.error) {
      const errBox = el("div", "ta-verify-banner");
      errBox.dataset.state = "err";
      errBox.appendChild(el("p", "desc", urlState.error));
      wrap.appendChild(errBox);
    }

    if (urlState.result) {
      const r = urlState.result;
      const art = r.article || {};
      const outCard = el("div", "mod-card ah-card");
      const outHead = el("div", "dc-card-top");
      const pills = el("div", "ah-pill-row");
      pills.appendChild(createProviderBadge(r.provider || selectedProvider, r.model || ""));
      const sanBadge = renderSanitizationBadge(r.sanitization);
      if (sanBadge) pills.appendChild(sanBadge);
      if (Number.isFinite(Number(art.word_count))) {
        pills.appendChild(createBadge(`${art.word_count} words`, ""));
      }
      outHead.append(el("h3", "ah-card-title", cleanStr(art.title || "Extracted Article", 160)), pills);
      outCard.appendChild(outHead);

      if (art.site_name || art.byline) {
        outCard.appendChild(el("p", "meta-text", [art.site_name, art.byline].filter(Boolean).join(" · ")));
      }
      if (art.summary || art.description) {
        outCard.appendChild(el("p", "desc", cleanStr(art.summary || art.description, 800)));
      }

      const drafts = safeArray(r.drafts).map((d) => normalizeDraft(d)).filter(Boolean);
      const grid = el("div", "dc-grid");
      for (const d of drafts) {
        grid.appendChild(renderDraftPreviewCard(d));
      }
      outCard.appendChild(grid);
      wrap.appendChild(outCard);
    }

    return wrap;
  }

  function localFallbackThreadSplit(rawText, maxChars, numberingMode, includeHook, includeCta, ctaText) {
    const clean = cleanStr(rawText, 24000);
    const budget = Math.max(80, Math.min(3000, Number(maxChars) || 280) - 12);
    const sentences = clean.split(/(?<=[.!?])\s+|\n+/).map((s) => s.trim()).filter(Boolean);
    const chunks = [];
    let buf = "";
    for (const s of sentences) {
      if (!buf) {
        if (s.length <= budget) buf = s;
        else {
          for (let i = 0; i < s.length; i += budget) chunks.push(s.slice(i, i + budget));
        }
      } else if ((buf + " " + s).length <= budget) {
        buf += " " + s;
      } else {
        chunks.push(buf);
        buf = s.slice(0, budget);
      }
    }
    if (buf) chunks.push(buf);
    if (includeCta && ctaText) chunks.push(cleanStr(ctaText, budget));
    const total = chunks.length;
    const segments = chunks.map((text, idx) => {
      const prefix = numberingMode === "fraction"
        ? `${idx + 1}/${total} `
        : numberingMode === "numbered"
          ? `${idx + 1}. `
          : "";
      const full = (prefix + text).trim();
      return {
        index: idx + 1,
        total,
        role: idx === 0 && includeHook ? "hook" : idx === total - 1 && includeCta ? "cta" : "body",
        text: full,
        char_count: full.length,
        weighted_length: full.length,
        within_limit: full.length <= maxChars,
      };
    });
    return {
      platform: threadSplitState.platform,
      max_chars: maxChars,
      count: segments.length,
      provider: "rule_fallback",
      model: "rule-based/deterministic-v1",
      degraded: true,
      segments,
      thread_items: segments.map((s) => ({ text: s.text })),
    };
  }

  function renderThreadSplitterTab() {
    const wrap = el("div", "ah-hub-root");
    const formCard = el("form", "mod-card ah-form");
    formCard.noValidate = true;

    const platMeta = THREAD_PLATFORMS.find((p) => p.id === threadSplitState.platform) || THREAD_PLATFORMS[0];

    const head = el("div", "mod-card-head");
    const titleBox = el("div");
    titleBox.append(
      el("h2", "", "AI Thread Splitter"),
      el("p", "hintline", "Split essays, scripts, or notes into limit-aware numbered threads with opening hook and closing CTA.")
    );
    head.append(titleBox, createBadge(`Limit: ${platMeta.maxChars} chars`, "accent"));

    const textTa = document.createElement("textarea");
    textTa.id = "cp-thread-source";
    textTa.rows = 6;
    textTa.placeholder = "Paste an article, transcript, or long-form notes to split into a platform thread…";
    textTa.value = threadSplitState.text;
    const liveCounter = el("p", "hintline", `${threadSplitState.text.length} characters`);
    textTa.addEventListener("input", () => {
      threadSplitState.text = textTa.value;
      liveCounter.textContent = `${threadSplitState.text.length} characters`;
    });

    const optsGrid = el("div", "mod-form-grid");
    const platSel = document.createElement("select");
    platSel.id = "cp-thread-platform";
    for (const p of THREAD_PLATFORMS) {
      const o = document.createElement("option");
      o.value = p.id;
      o.textContent = p.label;
      platSel.appendChild(o);
    }
    platSel.value = threadSplitState.platform;
    platSel.addEventListener("change", () => {
      threadSplitState.platform = platSel.value;
      renderWorkbenchBody();
    });

    const numSel = document.createElement("select");
    numSel.id = "cp-thread-numbering";
    for (const [val, lbl] of [
      ["fraction", "1/N numbering"],
      ["numbered", "1. numbering"],
      ["none", "No numbering"],
    ]) {
      const o = document.createElement("option");
      o.value = val;
      o.textContent = lbl;
      numSel.appendChild(o);
    }
    numSel.value = threadSplitState.numbering;
    numSel.addEventListener("change", () => {
      threadSplitState.numbering = numSel.value;
    });

    const ctaInput = document.createElement("input");
    ctaInput.id = "cp-thread-cta";
    ctaInput.placeholder = "Optional closing CTA (e.g. Reply with your workflow)";
    ctaInput.value = threadSplitState.ctaText;
    ctaInput.addEventListener("input", () => {
      threadSplitState.ctaText = ctaInput.value;
    });

    const provSel = createProviderSelect("cp-thread-provider", selectedProvider, (val) => {
      selectedProvider = val;
      const found = providers.find((p) => p.id === val);
      selectedModel = found?.defaultModel || "";
      renderWorkbenchBody();
    });

    optsGrid.append(
      createLabeledField("Target platform & limit", platSel),
      createLabeledField("Numbering format", numSel),
      createLabeledField("Closing CTA (optional)", ctaInput),
      createLabeledField("AI provider", provSel)
    );

    const toggleRow = el("div", "row");
    const hookLbl = el("label", "dc-check");
    const hookCb = document.createElement("input");
    hookCb.type = "checkbox";
    hookCb.checked = threadSplitState.includeHook;
    hookCb.addEventListener("change", () => {
      threadSplitState.includeHook = hookCb.checked;
    });
    hookLbl.append(hookCb, el("span", "", "Optimize opening hook"));

    const ctaLbl = el("label", "dc-check");
    const ctaCb = document.createElement("input");
    ctaCb.type = "checkbox";
    ctaCb.checked = threadSplitState.includeCta;
    ctaCb.addEventListener("change", () => {
      threadSplitState.includeCta = ctaCb.checked;
    });
    ctaLbl.append(ctaCb, el("span", "", "Append closing CTA"));
    toggleRow.append(hookLbl, ctaLbl);

    const acts = el("div", "row");
    const splitBtn = el("button", "btn", threadSplitState.busy ? "Splitting thread…" : "Split into Thread");
    splitBtn.type = "submit";
    splitBtn.disabled = threadSplitState.busy;
    acts.appendChild(splitBtn);

    formCard.addEventListener("submit", async (e) => {
      e.preventDefault();
      const source = cleanStr(threadSplitState.text, 24000);
      if (!source) {
        textTa.focus();
        notify("Paste text to split first.");
        return;
      }
      threadSplitState.busy = true;
      threadSplitState.error = "";
      renderWorkbenchBody();
      try {
        if (!isSignedIn()) {
          threadSplitState.result = localFallbackThreadSplit(
            source,
            platMeta.maxChars,
            threadSplitState.numbering,
            threadSplitState.includeHook,
            threadSplitState.includeCta,
            threadSplitState.ctaText
          );
          notify("Split locally in deterministic mode (sign in for AI hook rewriting).");
        } else {
          const res = await apiRequest("/api/ai/split-thread" + wsParams(), {
            method: "POST",
            body: JSON.stringify({
              text: source,
              platform: threadSplitState.platform,
              max_chars: platMeta.maxChars,
              include_hook: threadSplitState.includeHook,
              include_cta: threadSplitState.includeCta,
              cta_text: threadSplitState.ctaText,
              numbering: threadSplitState.numbering,
              provider: selectedProvider,
              ...(selectedModel ? { model: selectedModel } : {}),
            }),
          });
          threadSplitState.result = res;
          notify(`Split into ${res?.count || safeArray(res?.segments).length} thread items.`);
        }
      } catch (err) {
        threadSplitState.error = err?.message || "Thread split failed.";
      } finally {
        threadSplitState.busy = false;
        renderWorkbenchBody();
      }
    });

    const sourceField = createLabeledField("Long-form text", textTa);
    sourceField.appendChild(liveCounter);
    formCard.append(head, sourceField, optsGrid, toggleRow, acts);
    wrap.appendChild(formCard);

    if (threadSplitState.error) {
      const errBox = el("div", "ta-verify-banner");
      errBox.dataset.state = "err";
      errBox.appendChild(el("p", "desc", threadSplitState.error));
      wrap.appendChild(errBox);
    }

    if (threadSplitState.result) {
      const r = threadSplitState.result;
      const segments = safeArray(r.segments);
      const outCard = el("div", "mod-card ah-card");
      const outHead = el("div", "dc-card-top");
      const pills = el("div", "ah-pill-row");
      pills.append(
        createBadge(`${segments.length} parts`, "accent"),
        createBadge(`Max ${r.max_chars || platMeta.maxChars}c`, ""),
        createProviderBadge(r.provider || selectedProvider, r.model || "", true)
      );
      outHead.append(el("h3", "ah-card-title", `${platMeta.name} Thread Preview`), pills);

      const topActs = el("div", "row");
      const loadThreadBtn = el("button", "btn small", "Load Full Thread into Compose");
      loadThreadBtn.type = "button";
      loadThreadBtn.disabled = !segments.length;
      loadThreadBtn.addEventListener("click", () => {
        if (!segments.length) return;
        const primaryText = cleanStr(segments[0]?.text || "", 12000);
        const rest = segments.slice(1).map((s) => ({ text: cleanStr(s?.text || "", 5000), media: "", alt_text: "" }));
        loadDraftIntoComposer({
          platform: platMeta.name,
          text: primaryText,
          thread_items: rest,
          status: "draft",
        });
      });

      const copyAllBtn = el("button", "ghost small", "Copy full thread");
      copyAllBtn.type = "button";
      copyAllBtn.addEventListener("click", () => {
        const joined = segments.map((s) => s.text).join("\n\n---\n\n");
        copyText(joined, copyAllBtn, "Full thread copied.");
      });
      topActs.append(loadThreadBtn, copyAllBtn);

      const list = el("div", "cr-thread-list");
      segments.forEach((seg, idx) => {
        const card = el("div", "cr-thread-item");
        const cHead = el("div", "cr-thread-item-head");
        const left = el("div", "row");
        left.appendChild(el("span", "cr-thread-idx", `${seg.index || idx + 1}/${seg.total || segments.length}`));
        if (seg.role) left.appendChild(createBadge(seg.role, seg.role === "hook" ? "accent" : ""));
        const weighted = Number(seg.weighted_length ?? seg.char_count ?? String(seg.text || "").length);
        const limit = Number(r.max_chars || platMeta.maxChars);
        const within = seg.within_limit !== undefined ? Boolean(seg.within_limit) : weighted <= limit;
        const lenBadge = createBadge(`${weighted}/${limit}c`, within ? "ok" : "danger");
        cHead.append(left, lenBadge);

        card.append(cHead, el("p", "ta-hitl-caption", cleanStr(seg.text || "", 5000)));
        list.appendChild(card);
      });

      outCard.append(outHead, topActs, list);
      wrap.appendChild(outCard);
    }

    return wrap;
  }

  // ---------- 3. AI Image, Video, Slideshow, YouTube-to-Shorts & BYOK Connectors (PZ-075..078, PZ-081) ----------

  function renderMediaAndShortsTab() {
    const wrap = el("div", "ah-hub-root");

    // Row 1: AI Image Generator (PZ-075) + AI Video & Slideshow (PZ-076, PZ-077)
    const topGrid = el("div", "mod-grid-2");

    // Card 1: AI Image Generation (PZ-075)
    const imgCard = el("form", "mod-card ah-form");
    imgCard.noValidate = true;
    const imgHead = el("div", "dc-card-top");
    imgHead.append(
      el("h3", "ah-card-title", "AI Image Generator"),
      createBadge("BYOK · MediaStorage", "accent")
    );
    const imgPrompt = document.createElement("textarea");
    imgPrompt.id = "cp-img-prompt";
    imgPrompt.rows = 2;
    imgPrompt.placeholder = "Describe the visual scene, lighting, and subject…";
    imgPrompt.value = mediaState.imgPrompt;
    imgPrompt.addEventListener("input", () => {
      mediaState.imgPrompt = imgPrompt.value;
    });

    const imgGrid = el("div", "mod-form-grid");
    const imgProv = document.createElement("select");
    imgProv.id = "cp-img-provider";
    for (const [val, lbl] of [
      ["openai", "BYOK OpenAI (gpt-image-1 / dall-e-3)"],
      ["fal", "BYOK Fal.ai (Flux)"],
    ]) {
      const o = document.createElement("option");
      o.value = val;
      o.textContent = lbl;
      imgProv.appendChild(o);
    }
    imgProv.value = mediaState.imgProvider;
    imgProv.addEventListener("change", () => {
      mediaState.imgProvider = imgProv.value;
    });

    const imgSize = document.createElement("select");
    imgSize.id = "cp-img-size";
    for (const [val, lbl] of [
      ["1024x1024", "1:1 Square (1024×1024)"],
      ["1024x1536", "2:3 / 4:5 Portrait"],
      ["1024x1792", "9:16 Vertical Reel/Story"],
      ["1792x1024", "16:9 Landscape"],
    ]) {
      const o = document.createElement("option");
      o.value = val;
      o.textContent = lbl;
      imgSize.appendChild(o);
    }
    imgSize.value = mediaState.imgSize;
    imgSize.addEventListener("change", () => {
      mediaState.imgSize = imgSize.value;
    });

    imgGrid.append(
      createLabeledField("Provider", imgProv),
      createLabeledField("Aspect / Size", imgSize)
    );

    const imgAlt = document.createElement("input");
    imgAlt.id = "cp-img-alt";
    imgAlt.placeholder = "Accessible alt text (recommended)";
    imgAlt.value = mediaState.imgAlt;
    imgAlt.addEventListener("input", () => {
      mediaState.imgAlt = imgAlt.value;
    });

    const imgBtn = el("button", "btn small", mediaState.imgBusy ? "Generating image…" : "Generate Image");
    imgBtn.type = "submit";
    imgBtn.disabled = mediaState.imgBusy;

    imgCard.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!cleanStr(mediaState.imgPrompt, 1200)) {
        imgPrompt.focus();
        notify("Enter an image prompt first.");
        return;
      }
      mediaState.imgBusy = true;
      mediaState.imgError = "";
      renderWorkbenchBody();
      try {
        const res = await apiRequest("/api/ai/generate-image" + wsParams(), {
          method: "POST",
          body: JSON.stringify({
            prompt: cleanStr(mediaState.imgPrompt, 1200),
            provider: mediaState.imgProvider,
            size: mediaState.imgSize,
            expand_prompt: mediaState.imgExpand,
            alt_text: cleanStr(mediaState.imgAlt, 300),
          }),
        });
        mediaState.imgResult = res;
        notify("AI image saved to workspace Media Library.");
        void loadRuns();
      } catch (err) {
        mediaState.imgError = err?.message || "Image generation requires a workspace BYOK key (OPENAI_API_KEY or FAL_KEY).";
      } finally {
        mediaState.imgBusy = false;
        renderWorkbenchBody();
      }
    });

    imgCard.append(
      imgHead,
      createLabeledField("Image prompt", imgPrompt),
      imgGrid,
      createLabeledField("Alt text", imgAlt),
      el("div", "row", "")
    );
    imgCard.lastChild.appendChild(imgBtn);

    if (mediaState.imgError) {
      imgCard.appendChild(el("p", "field-error", mediaState.imgError));
    }
    if (mediaState.imgResult?.media_asset) {
      const asset = mediaState.imgResult.media_asset;
      const prevBox = el("div", "ta-hitl-section");
      const assetUrl = safeMediaUrl(asset.url);
      if (assetUrl) {
        const imgEl = el("img", "library-photo-rotation-preview");
        imgEl.src = assetUrl;
        imgEl.alt = cleanStr(asset.alt_text || mediaState.imgPrompt, 200);
        prevBox.appendChild(imgEl);
      }
      const pRow = el("div", "row");
      pRow.append(
        createBadge(`${asset.width || "—"}×${asset.height || "—"}`, "ok"),
        createBadge(`Cost ${formatCostUsd(mediaState.imgResult.cost_usd)}`, "")
      );
      if (assetUrl) {
        const attachBtn = el("button", "btn small", "Load into Compose");
        attachBtn.type = "button";
        attachBtn.addEventListener("click", () =>
          loadDraftIntoComposer({
            platform: "Instagram",
            text: cleanStr(mediaState.imgResult.prompt_used || mediaState.imgPrompt, 1000),
            media_url: assetUrl,
            status: "draft",
          })
        );
        pRow.appendChild(attachBtn);
      }
      prevBox.appendChild(pRow);
      imgCard.appendChild(prevBox);
    }

    // Card 2: AI Video (PZ-076) & Text Slideshow (PZ-077)
    const vidSlideCard = el("div", "mod-card ah-card");
    const vidForm = el("form", "ah-form");
    vidForm.noValidate = true;
    const vidHead = el("div", "dc-card-top");
    vidHead.append(
      el("h3", "ah-card-title", "AI Video & Text Slideshow"),
      createBadge("Async Job Queue", "accent")
    );
    const vidPrompt = document.createElement("input");
    vidPrompt.id = "cp-vid-prompt";
    vidPrompt.placeholder = "AI Video prompt (Seedance 2.0 / Veo BYOK)…";
    vidPrompt.value = mediaState.vidPrompt;
    vidPrompt.addEventListener("input", () => {
      mediaState.vidPrompt = vidPrompt.value;
    });

    const vidGrid = el("div", "mod-form-grid");
    const vidProv = document.createElement("select");
    vidProv.id = "cp-vid-provider";
    for (const [val, lbl] of [
      ["seedance", "BYOK EvoLink Seedance 2.0"],
      ["veo", "BYOK Google Veo"],
    ]) {
      const o = document.createElement("option");
      o.value = val;
      o.textContent = lbl;
      vidProv.appendChild(o);
    }
    vidProv.value = mediaState.vidProvider;
    vidProv.addEventListener("change", () => {
      mediaState.vidProvider = vidProv.value;
    });

    const vidAsp = document.createElement("select");
    vidAsp.id = "cp-vid-aspect";
    for (const a of ["9:16", "16:9", "1:1"]) {
      const o = document.createElement("option");
      o.value = a;
      o.textContent = a;
      vidAsp.appendChild(o);
    }
    vidAsp.value = mediaState.vidAspect;
    vidAsp.addEventListener("change", () => {
      mediaState.vidAspect = vidAsp.value;
    });

    vidGrid.append(
      createLabeledField("Video provider", vidProv),
      createLabeledField("Aspect ratio", vidAsp)
    );

    const vidSubmit = el("button", "ghost small", mediaState.vidBusy ? "Submitting video job…" : "Queue AI Video Job");
    vidSubmit.type = "submit";
    vidSubmit.disabled = mediaState.vidBusy;

    vidForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!cleanStr(mediaState.vidPrompt, 1000)) {
        vidPrompt.focus();
        notify("Enter a video prompt first.");
        return;
      }
      mediaState.vidBusy = true;
      mediaState.vidError = "";
      renderWorkbenchBody();
      try {
        const res = await apiRequest("/api/ai/generate-video" + wsParams(), {
          method: "POST",
          body: JSON.stringify({
            prompt: cleanStr(mediaState.vidPrompt, 1000),
            provider: mediaState.vidProvider,
            aspect_ratio: mediaState.vidAspect,
            duration_seconds: mediaState.vidDuration,
            generate_audio: false,
          }),
        });
        mediaState.vidResult = res;
        notify(`AI Video job queued (${shortId(res?.job_id || res?.trace_id, 12)}).`);
        void loadRuns();
      } catch (err) {
        mediaState.vidError = err?.message || "Video generation requires BYOK Seedance/Veo server configuration.";
      } finally {
        mediaState.vidBusy = false;
        renderWorkbenchBody();
      }
    });

    vidForm.append(vidHead, createLabeledField("Video prompt", vidPrompt), vidGrid, vidSubmit);
    if (mediaState.vidError) vidForm.appendChild(el("p", "field-error", mediaState.vidError));
    if (mediaState.vidResult) {
      const vr = mediaState.vidResult;
      const box = el("div", "dc-notice");
      box.append(
        el("span", "", `Video job ${shortId(vr.job_id || vr.external_job_id, 14)} · ${vr.provider || mediaState.vidProvider} (${vr.aspect_ratio || mediaState.vidAspect})`),
        createBadge(vr.status || "queued", stageBadgeVariant(vr.status || "queued"))
      );
      vidForm.appendChild(box);
    }

    // Slideshow Sub-Form (PZ-077)
    const slideForm = el("form", "cr-modal-form");
    slideForm.noValidate = true;
    const slideHead = el("div", "dc-card-top");
    slideHead.append(
      el("strong", "dc-card-title", "Image Text Slideshow (Local $0 FFmpeg)"),
      createBadge("TTS gated by Phase 7", "")
    );
    const slideTa = document.createElement("textarea");
    slideTa.id = "cp-slide-lines";
    slideTa.rows = 3;
    slideTa.placeholder = "One slide line per row…";
    slideTa.value = mediaState.slideLines;
    slideTa.addEventListener("input", () => {
      mediaState.slideLines = slideTa.value;
    });

    const slideRow = el("div", "row");
    const slideAsp = document.createElement("select");
    slideAsp.setAttribute("aria-label", "Slideshow aspect ratio");
    for (const a of ["9:16", "1:1", "4:5", "16:9"]) {
      const o = document.createElement("option");
      o.value = a;
      o.textContent = `Aspect ${a}`;
      slideAsp.appendChild(o);
    }
    slideAsp.value = mediaState.slideAspect;
    slideAsp.addEventListener("change", () => {
      mediaState.slideAspect = slideAsp.value;
    });

    const slideBtn = el("button", "btn small", mediaState.slideBusy ? "Composing slideshow…" : "Build Slideshow MP4");
    slideBtn.type = "submit";
    slideBtn.disabled = mediaState.slideBusy;
    slideRow.append(slideAsp, slideBtn);

    slideForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const slides = mediaState.slideLines
        .split(/\r?\n/)
        .map((line) => cleanStr(line, 240))
        .filter(Boolean)
        .map((text, idx) => ({ index: idx + 1, text, duration_seconds: 3 }));
      if (!slides.length) {
        slideTa.focus();
        notify("Enter at least one slide line.");
        return;
      }
      mediaState.slideBusy = true;
      mediaState.slideError = "";
      renderWorkbenchBody();
      try {
        const res = await apiRequest("/api/ai/generate-slideshow" + wsParams(), {
          method: "POST",
          body: JSON.stringify({
            slides,
            aspect_ratio: mediaState.slideAspect,
            crossfade_seconds: mediaState.slideCrossfade,
            enable_tts: false,
          }),
        });
        mediaState.slideResult = res;
        notify(`Slideshow job queued (${slides.length} slides).`);
        void loadRuns();
      } catch (err) {
        mediaState.slideError = err?.message || "Could not create slideshow job.";
      } finally {
        mediaState.slideBusy = false;
        renderWorkbenchBody();
      }
    });

    slideForm.append(
      slideHead,
      createLabeledField("Slide captions (one per line)", slideTa, "Voice TTS narration stays off while OMNI_VOICE_ENABLED=0."),
      slideRow
    );
    if (mediaState.slideError) slideForm.appendChild(el("p", "field-error", mediaState.slideError));
    if (mediaState.slideResult) {
      const sr = mediaState.slideResult;
      const box = el("div", "dc-notice");
      box.append(
        el("span", "", `Slideshow job ${shortId(sr.job_id || sr.trace_id, 14)} · ${safeArray(sr.slides).length} slides (${sr.aspect_ratio || mediaState.slideAspect})`),
        createBadge(sr.status || "queued", stageBadgeVariant(sr.status || "queued"))
      );
      slideForm.appendChild(box);
    }

    vidSlideCard.append(vidForm, slideForm);
    topGrid.append(imgCard, vidSlideCard);
    wrap.appendChild(topGrid);

    // Card 3: YouTube-to-Shorts AI Video Clipper (PZ-078)
    const ytCard = el("form", "mod-card ah-form");
    ytCard.noValidate = true;
    const ytHead = el("div", "mod-card-top dc-card-top");
    const ytTitleBox = el("div");
    ytTitleBox.append(
      el("h3", "ah-card-title", "YouTube-to-Shorts AI Video Clipper"),
      el("p", "hintline", "Extract viral vertical 9:16 highlights with optional burned SRT/ASS captions using Local $0 FFmpeg + Whisper or BYOK RunPod + Deepgram.")
    );
    const ytBadges = el("div", "ah-pill-row");
    ytBadges.append(
      createBadge("Aspect 9:16", "accent"),
      createBadge(mediaState.ytPipeline === "local_ffmpeg" ? "Local FFmpeg $0" : "BYOK RunPod", mediaState.ytPipeline === "local_ffmpeg" ? "ok" : "accent")
    );
    ytHead.append(ytTitleBox, ytBadges);

    const ytUrlInput = document.createElement("input");
    ytUrlInput.id = "cp-yt-url";
    ytUrlInput.type = "url";
    ytUrlInput.inputMode = "url";
    ytUrlInput.autocomplete = "off";
    ytUrlInput.spellcheck = false;
    ytUrlInput.placeholder = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
    ytUrlInput.value = mediaState.ytUrl;
    ytUrlInput.addEventListener("input", () => {
      mediaState.ytUrl = ytUrlInput.value;
    });

    const ytGrid = el("div", "mod-form-grid");
    const ytEngineSel = document.createElement("select");
    ytEngineSel.id = "cp-yt-engine";
    for (const [val, lbl] of [
      ["local_ffmpeg", "Local FFmpeg + Whisper ($0)"],
      ["byok_runpod", "BYOK RunPod + Deepgram (Cloud GPU)"],
    ]) {
      const o = document.createElement("option");
      o.value = val;
      o.textContent = lbl;
      ytEngineSel.appendChild(o);
    }
    ytEngineSel.value = mediaState.ytPipeline;
    ytEngineSel.addEventListener("change", () => {
      mediaState.ytPipeline = ytEngineSel.value;
      renderWorkbenchBody();
    });

    const ytFitSel = document.createElement("select");
    ytFitSel.id = "cp-yt-fit";
    for (const [val, lbl] of [
      ["blur", "9:16 Vertical (Blurred background pad)"],
      ["crop", "9:16 Vertical (Center crop)"],
    ]) {
      const o = document.createElement("option");
      o.value = val;
      o.textContent = lbl;
      ytFitSel.appendChild(o);
    }
    ytFitSel.value = mediaState.ytFitMode;
    ytFitSel.addEventListener("change", () => {
      mediaState.ytFitMode = ytFitSel.value;
    });

    const ytCapFmt = document.createElement("select");
    ytCapFmt.id = "cp-yt-cap-fmt";
    for (const [val, lbl] of [
      ["ass", "Burned ASS styled captions"],
      ["srt", "SRT subtitle track"],
    ]) {
      const o = document.createElement("option");
      o.value = val;
      o.textContent = lbl;
      ytCapFmt.appendChild(o);
    }
    ytCapFmt.value = mediaState.ytCaptionFormat;
    ytCapFmt.disabled = !mediaState.ytBurnCaptions;
    ytCapFmt.addEventListener("change", () => {
      mediaState.ytCaptionFormat = ytCapFmt.value;
    });

    const ytMaxSel = document.createElement("select");
    ytMaxSel.id = "cp-yt-max";
    for (const n of [1, 2, 3, 4, 5]) {
      const o = document.createElement("option");
      o.value = String(n);
      o.textContent = `${n} clip${n === 1 ? "" : "s"}`;
      ytMaxSel.appendChild(o);
    }
    ytMaxSel.value = String(mediaState.ytMaxClips);
    ytMaxSel.addEventListener("change", () => {
      mediaState.ytMaxClips = Number(ytMaxSel.value) || 3;
    });

    ytGrid.append(
      createLabeledField("Processing engine", ytEngineSel),
      createLabeledField("9:16 Framing mode", ytFitSel),
      createLabeledField("Caption format", ytCapFmt),
      createLabeledField("Highlight clips", ytMaxSel)
    );

    const ytToggles = el("div", "row");
    const capLbl = el("label", "dc-check");
    const capCb = document.createElement("input");
    capCb.type = "checkbox";
    capCb.checked = mediaState.ytBurnCaptions;
    capCb.addEventListener("change", () => {
      mediaState.ytBurnCaptions = capCb.checked;
      ytCapFmt.disabled = !capCb.checked;
    });
    capLbl.append(capCb, el("span", "", "Burn captions onto 9:16 vertical clips"));

    const ytDraftLbl = el("label", "dc-check");
    const ytDraftCb = document.createElement("input");
    ytDraftCb.type = "checkbox";
    ytDraftCb.checked = mediaState.ytSaveDrafts;
    ytDraftCb.addEventListener("change", () => {
      mediaState.ytSaveDrafts = ytDraftCb.checked;
    });
    ytDraftLbl.append(ytDraftCb, el("span", "", "Auto-create Draft posts for each clip"));
    ytToggles.append(capLbl, ytDraftLbl);

    const ytSubmitRow = el("div", "row");
    const ytBtn = el("button", "btn", mediaState.ytBusy ? "Analyzing & queuing clips…" : "Clip YouTube to 9:16 Shorts");
    ytBtn.type = "submit";
    ytBtn.disabled = mediaState.ytBusy;
    ytSubmitRow.appendChild(ytBtn);

    ytCard.addEventListener("submit", async (e) => {
      e.preventDefault();
      const check = validatePublicArticleUrl(mediaState.ytUrl);
      if (!check.ok) {
        mediaState.ytError = check.error;
        ytUrlInput.focus();
        renderWorkbenchBody();
        return;
      }
      mediaState.ytBusy = true;
      mediaState.ytError = "";
      renderWorkbenchBody();
      try {
        const res = await apiRequest("/api/ai/clip-youtube" + wsParams(), {
          method: "POST",
          body: JSON.stringify({
            youtube_url: check.url,
            pipeline: mediaState.ytPipeline,
            fit_mode: mediaState.ytFitMode,
            burn_captions: mediaState.ytBurnCaptions,
            caption_format: mediaState.ytCaptionFormat,
            max_clips: mediaState.ytMaxClips,
            channels: mediaState.ytChannels,
            save_drafts: mediaState.ytSaveDrafts,
          }),
        });
        mediaState.ytResult = res;
        notify(`YouTube clipper returned ${safeArray(res?.clips).length} vertical 9:16 highlight clip(s).`);
        if (Array.isArray(res?.saved_posts) && res.saved_posts.length) hooks()?.reloadTeamPosts?.();
        void loadRuns();
      } catch (err) {
        mediaState.ytError = err?.message || "YouTube clipping failed.";
      } finally {
        mediaState.ytBusy = false;
        renderWorkbenchBody();
      }
    });

    ytCard.append(
      ytHead,
      createLabeledField("YouTube video URL", ytUrlInput),
      ytGrid,
      ytToggles,
      ytSubmitRow
    );

    if (mediaState.ytError) ytCard.appendChild(el("p", "field-error", mediaState.ytError));

    if (mediaState.ytResult) {
      const yr = mediaState.ytResult;
      const clips = safeArray(yr.clips);
      const summary = el("div", "dc-notice");
      summary.append(
        el(
          "span",
          "",
          `Job ${shortId(yr.job_id || yr.trace_id, 14)} · ${yr.aspect_ratio || "9:16"} · ${yr.pipeline === "byok_runpod" ? "BYOK RunPod" : "Local FFmpeg $0"} · Captions ${yr.burn_captions ? "ON" : "OFF"}`
        ),
        createBadge(yr.status || "queued", stageBadgeVariant(yr.status || "queued"))
      );
      ytCard.appendChild(summary);

      if (clips.length) {
        const clipGrid = el("div", "dc-grid");
        for (const c of clips) {
          const card = el("article", "dc-card");
          const top = el("div", "dc-card-top");
          const bRow = el("div", "ah-pill-row");
          bRow.append(
            createBadge(`${formatSeconds(c.start_sec)}–${formatSeconds(c.end_sec)}`, "accent"),
            createBadge(`${c.duration_sec || 0}s`, "")
          );
          if (Number.isFinite(Number(c.score))) {
            bRow.appendChild(createScorePill("Hook", c.score, 0.8, 0.65));
          }
          top.append(el("strong", "dc-card-title", cleanStr(c.title || `Clip #${c.index || 1}`, 120)), bRow);
          card.append(top, el("p", "desc", cleanStr(c.caption || "", 500)));
          if (c.filtergraph) {
            card.appendChild(el("code", "ah-mono-chip", cleanStr(c.filtergraph, 120)));
          }
          const cActs = el("div", "dc-actions");
          const loadClipBtn = el("button", "btn small", "Load Draft into Compose");
          loadClipBtn.type = "button";
          loadClipBtn.addEventListener("click", () =>
            loadDraftIntoComposer({
              platform: "YouTube",
              text: cleanStr(c.caption || c.title || "", 2000),
              status: "draft",
            })
          );
          cActs.appendChild(loadClipBtn);
          card.appendChild(cActs);
          clipGrid.appendChild(card);
        }
        ytCard.appendChild(clipGrid);
      }
    }
    wrap.appendChild(ytCard);

    // Card 4: BYOK 3rd-Party Creative Connectors (PZ-081 — HeyGen, Reel.Farm, HubSpot)
    const connCard = el("div", "mod-card ah-card");
    const connHead = el("div", "dc-card-top");
    const connTitle = el("div");
    connTitle.append(
      el("h3", "ah-card-title", "BYOK Creative & CRM Connectors"),
      el("p", "hintline", "Server-side encrypted workspace keys for HeyGen, Reel.Farm, and HubSpot. Keys are never stored in browser storage.")
    );
    const checkAllBtn = el("button", "ghost small", "Check connector status");
    checkAllBtn.type = "button";
    checkAllBtn.addEventListener("click", () => void checkAllConnectors());
    connHead.append(connTitle, checkAllBtn);

    const connGrid = el("div", "dc-grid");
    for (const def of CONNECTOR_DEFS) {
      const slot = mediaState.connectors[def.id];
      const cBox = el("article", "dc-card");
      const cTop = el("div", "dc-card-top");
      const statusBadge = !slot.loaded
        ? createBadge("Status unchecked", "")
        : slot.configured
          ? createBadge(`Configured (${slot.key_source || "server"})`, "ok")
          : createBadge("BYOK setup required", "warn");
      cTop.append(el("strong", "dc-card-title", `${def.label} · ${def.subtitle}`), statusBadge);
      cBox.append(cTop, el("p", "dc-card-desc", def.desc));

      if (slot.capabilities.length) {
        const capRow = el("div", "ah-pill-row");
        for (const cap of slot.capabilities.slice(0, 4)) {
          capRow.appendChild(createBadge(cleanStr(cap, 40), ""));
        }
        cBox.appendChild(capRow);
      }

      const invDetails = el("details", "au-delivery-details");
      invDetails.appendChild(el("summary", "", `Invoke ${def.label} action`));
      const invForm = el("form", "ah-form mt2");

      const actInput = document.createElement("input");
      actInput.value = def.defaultAction;
      actInput.placeholder = "Action name";

      const paramsTa = document.createElement("textarea");
      paramsTa.rows = 3;
      paramsTa.className = "ah-json-input";
      paramsTa.value = JSON.stringify(def.sampleParams, null, 2);

      const keyInput = document.createElement("input");
      keyInput.type = "password";
      keyInput.autocomplete = "off";
      keyInput.spellcheck = false;
      keyInput.placeholder = "Optional one-time BYOK key (memory-only, never saved)";
      keyInput.value = ephemeralConnectorKeys.get(def.id) || "";
      keyInput.addEventListener("input", () => {
        if (keyInput.value) ephemeralConnectorKeys.set(def.id, keyInput.value);
        else ephemeralConnectorKeys.delete(def.id);
      });

      const runBtn = el("button", "ghost small", slot.busy ? "Invoking…" : `Run ${def.label}`);
      runBtn.type = "submit";
      runBtn.disabled = slot.busy;
      invForm.addEventListener("submit", (e) => {
        e.preventDefault();
        void invokeConnector(def.id, actInput.value, paramsTa.value);
      });

      invForm.append(
        createLabeledField("Action", actInput),
        createLabeledField("Payload JSON", paramsTa),
        createLabeledField("One-time key override (optional)", keyInput),
        runBtn
      );
      invDetails.appendChild(invForm);
      cBox.appendChild(invDetails);

      if (slot.error) cBox.appendChild(el("p", "field-error", slot.error));
      if (slot.lastResult) {
        const pre = el("pre", "mcp-snippet-box ah-compact-pre");
        pre.appendChild(el("code", "", JSON.stringify(slot.lastResult.result ?? slot.lastResult, null, 2).slice(0, 1200)));
        cBox.appendChild(pre);
      }
      connGrid.appendChild(cBox);
    }

    connCard.append(connHead, connGrid);
    wrap.appendChild(connCard);

    // Card 5: Live Pipeline & Media Job Status Monitor (GET /api/ai/runs)
    wrap.appendChild(renderJobMonitorCard());
    return wrap;
  }

  function renderJobMonitorCard() {
    const card = el("div", "mod-card ah-card");
    const head = el("div", "dc-card-top");
    const titleBox = el("div");
    titleBox.append(
      el("h3", "ah-card-title", "AI Media & Pipeline Job Monitor"),
      el("p", "hintline", "Live server status for image, video, slideshow, YouTube clipping jobs, and Social OS agent runs.")
    );
    const acts = el("div", "row");
    const filterSel = document.createElement("select");
    filterSel.setAttribute("aria-label", "Filter jobs by status");
    for (const [val, lbl] of [
      ["all", "All statuses"],
      ["queued", "Queued / Running"],
      ["completed", "Completed"],
      ["failed", "Failed / Blocked"],
    ]) {
      const o = document.createElement("option");
      o.value = val;
      o.textContent = lbl;
      filterSel.appendChild(o);
    }
    filterSel.value = runsStatusFilter;
    filterSel.addEventListener("change", () => {
      runsStatusFilter = filterSel.value;
      renderWorkbenchBody();
    });

    const refBtn = el("button", "ghost small", runsBusy ? "Refreshing…" : "Refresh status");
    refBtn.type = "button";
    refBtn.disabled = runsBusy;
    refBtn.addEventListener("click", () => void loadRuns());
    acts.append(filterSel, refBtn);
    head.append(titleBox, acts);

    const combined = [
      ...jobsList.map((j) => ({
        kind: "job",
        id: String(j.id || j.job_id || ""),
        trace_id: cleanStr(j.trace_id || "", 120),
        title: cleanStr(j.job_type || j.type || "media_job", 80),
        status: cleanStr(j.status || j.state || "queued", 32).toLowerCase(),
        provider: cleanStr(j.provider || "", 40),
        model: cleanStr(j.model || "", 60),
        cost_usd: Number(j.cost_usd ?? j.total_cost_usd ?? 0),
        created_at: j.created_at || j.updated_at || "",
        error: cleanStr(j.last_error || j.error || "", 240),
      })),
      ...runsList.map((r) => ({
        kind: "run",
        id: String(r.id || r.trace_id || ""),
        trace_id: cleanStr(r.trace_id || r.id || "", 120),
        title: cleanStr(r.workflow || r.kind || r.task_type || "social_os_run", 80),
        status: cleanStr(r.status || "completed", 32).toLowerCase(),
        provider: cleanStr(r.provider || "", 40),
        model: cleanStr(r.model || "", 60),
        cost_usd: Number(r.total_cost_usd ?? r.cost_usd ?? 0),
        created_at: r.created_at || r.updated_at || "",
        error: cleanStr(r.error || "", 240),
      })),
    ];

    const activeCount = combined.filter((x) => ["queued", "running", "processing", "pending"].includes(x.status)).length;
    const completedCount = combined.filter((x) => ["completed", "passed", "ok", "success"].includes(x.status)).length;
    const totalCost = combined.reduce((sum, x) => sum + (Number.isFinite(x.cost_usd) ? x.cost_usd : 0), 0);

    const kpis = el("div", "mod-kpi-strip");
    for (const [val, lbl] of [
      [isSignedIn() ? String(combined.length) : "—", "Total jobs & runs"],
      [isSignedIn() ? String(activeCount) : "—", "In progress"],
      [isSignedIn() ? String(completedCount) : "—", "Completed"],
      [isSignedIn() ? formatCostUsd(totalCost) : "—", "Recorded spend"],
    ]) {
      const k = el("div", "mod-kpi");
      k.append(el("div", "mod-kpi-val", val), el("div", "mod-kpi-lbl", lbl));
      kpis.appendChild(k);
    }

    const filtered = combined.filter((item) => {
      if (runsStatusFilter === "all") return true;
      if (runsStatusFilter === "queued") return ["queued", "running", "processing", "pending"].includes(item.status);
      if (runsStatusFilter === "completed") return ["completed", "passed", "ok", "success"].includes(item.status);
      if (runsStatusFilter === "failed") return ["failed", "error", "blocked", "rejected"].includes(item.status);
      return true;
    });

    const list = el("div", "list");
    if (!isSignedIn()) {
      list.appendChild(el("div", "empty", "Sign in to your workspace server in Settings to inspect AI media jobs and Social OS pipeline runs."));
    } else if (runsError) {
      list.appendChild(el("p", "field-error", runsError));
    } else if (!filtered.length) {
      list.appendChild(el("div", "empty", "No matching AI jobs or pipeline runs yet."));
    } else {
      for (const item of filtered.slice(0, 30)) {
        const row = el("div", "item");
        const main = el("div", "main");
        const meta = el("div", "meta");
        meta.append(
          el("strong", "", item.title),
          createBadge(item.kind === "job" ? "Media Job" : "Agent Run", item.kind === "job" ? "accent" : ""),
          createBadge(item.status, stageBadgeVariant(item.status))
        );
        if (item.provider) meta.appendChild(createProviderBadge(item.provider, item.model, true));
        meta.append(
          el("span", "meta-text", formatCostUsd(item.cost_usd)),
          el("span", "meta-text", formatDateTime(item.created_at))
        );
        main.appendChild(meta);
        if (item.trace_id) {
          main.appendChild(el("code", "ah-mono-chip", `trace: ${shortId(item.trace_id, 20)}`));
        }
        if (item.error) {
          main.appendChild(el("p", "field-error", item.error));
        }
        const rowActs = el("div", "acts");
        if (item.trace_id) {
          const btn = el("button", "ghost small", "Inspect spans");
          btn.type = "button";
          btn.addEventListener("click", () => void inspectTrace(item.trace_id, btn));
          rowActs.appendChild(btn);
        }
        row.append(main, rowActs);
        list.appendChild(row);
      }
    }

    card.append(head, kpis, list);
    return card;
  }

  // ---------- 4. Blocking HITL Approval Reasoning Cards (/agency-multi-agent-systems-architect) ----------

  function renderApprovalCard(ap, compact = false) {
    const isPending = ap.status === "pending";
    const isBusy = decidingIds.has(ap.id);

    const card = el("article", compact ? "dc-card ta-hitl-section" : "mod-card ah-card");
    card.dataset.hitlId = ap.id;
    card.setAttribute("aria-label", `HITL Approval ${ap.decision_summary}`);

    // Header row: Action summary + status + timeout fail-closed SLA
    const head = el("div", "dc-card-top");
    const titleWrap = el("div");
    titleWrap.append(
      el("h3", "ah-card-title", ap.decision_summary),
      el(
        "p",
        "meta-text",
        [
          `Gate: ${ap.action_type}`,
          ap.post_id ? `Post #${ap.post_id}` : "",
          ap.created_at ? `Created ${formatDateTime(ap.created_at)}` : "",
        ].filter(Boolean).join(" · ")
      )
    );
    const statusPills = el("div", "ah-pill-row");
    statusPills.append(
      createBadge(
        ap.status === "pending" ? "Blocking HITL · Pending" : ap.status === "approved" ? "Approved" : "Rejected",
        stageBadgeVariant(ap.status)
      ),
      createBadge(
        ap.timeout_default === "default_reject" ? "Timeout: Fail-closed REJECT" : `Timeout: ${ap.timeout_default}`,
        "warn"
      )
    );
    head.append(titleWrap, statusPills);
    card.appendChild(head);

    // Calibrated Confidence Score & Evaluator Score bar (tabular-nums)
    const scoreRow = el("div", "ah-pill-row");
    scoreRow.append(
      createScorePill("Confidence", ap.confidence, 0.8, 0.7),
      createScorePill("Evaluator", ap.evaluator_score, 0.8, 0.7)
    );
    if (ap.trace_id) {
      scoreRow.appendChild(el("code", "ah-mono-chip", `trace: ${shortId(ap.trace_id, 18)}`));
    }
    if (ap.expires_at) {
      scoreRow.appendChild(createBadge(`SLA expires ${formatDateTime(ap.expires_at)}`, ""));
    }
    card.appendChild(scoreRow);

    // 1. What the agent decided & why (Reasoning Trace)
    const reasonSec = el("div", "ta-hitl-section");
    reasonSec.appendChild(el("h4", "ta-hitl-subhead", "What the agent decided & why (Reasoning trace)"));
    if (ap.reasoning_text) {
      reasonSec.appendChild(el("p", "ta-hitl-caption", ap.reasoning_text));
    }
    if (ap.reasoning_steps.length) {
      const ul = el("ul", "mod-timeline");
      for (const st of ap.reasoning_steps) {
        ul.appendChild(el("li", "", st));
      }
      reasonSec.appendChild(ul);
    }
    if (!ap.reasoning_text && !ap.reasoning_steps.length) {
      reasonSec.appendChild(el("p", "desc", "Agent triggered a blocking checkpoint requiring human inspection before proceeding."));
    }
    if (ap.draft_text) {
      reasonSec.append(
        el("strong", "flabel", "Proposed caption / payload"),
        el("p", "ta-hitl-caption", ap.draft_text)
      );
    }
    if (ap.failure_reasons.length) {
      const fBox = el("div", "ta-verify-banner");
      fBox.dataset.state = "err";
      fBox.appendChild(el("p", "desc", `Evaluator flags: ${ap.failure_reasons.join(" · ")}`));
      reasonSec.appendChild(fBox);
    }
    card.appendChild(reasonSec);

    // 2. Alternatives Considered + 3. Consequence / Blast Radius (2-column split on desktop)
    const detailGrid = el("div", compact ? "dc-form-grid" : "mod-grid-2");

    const altBox = el("div", "ta-hitl-section");
    altBox.appendChild(el("h4", "ta-hitl-subhead", "Alternatives considered"));
    if (!ap.alternatives.length) {
      altBox.appendChild(el("p", "desc", "No alternative options recorded by the agent."));
    } else {
      const ul = el("ul", "mod-timeline");
      for (const alt of ap.alternatives) {
        const li = el("li");
        li.appendChild(el("strong", "", alt.label));
        if (alt.reason) li.appendChild(el("p", "desc", alt.reason));
        ul.appendChild(li);
      }
      altBox.appendChild(ul);
    }

    const blastBox = el("div", "ah-secret-callout");
    const blastHead = el("div", "ah-secret-head");
    blastHead.append(
      el("h4", "ta-hitl-subhead", "Consequence & Blast radius"),
      createBadge(
        `Blast radius: ${ap.blast_severity.toUpperCase()}`,
        ap.blast_severity === "high" || ap.blast_severity === "critical" ? "danger" : "warn"
      )
    );
    blastBox.appendChild(blastHead);
    if (ap.destination) {
      blastBox.appendChild(el("p", "meta-text", `Destination: ${ap.destination}`));
    }
    blastBox.append(
      el("p", "desc", ap.blast_summary),
      el("p", "hintline", `If approved: ${ap.approve_consequence}`),
      el("p", "hintline", `If rejected / timed out: ${ap.reject_consequence}`)
    );

    detailGrid.append(altBox, blastBox);
    card.appendChild(detailGrid);

    // Frictionless 1-click Approve / Reject controls (POST /api/hitl/approvals/:id/decide)
    if (isPending) {
      const noteInput = document.createElement("input");
      noteInput.type = "text";
      noteInput.autocomplete = "off";
      noteInput.placeholder = "Optional reviewer note (recorded in audit decision)";
      noteInput.setAttribute("aria-label", `Reviewer note for approval ${ap.id}`);
      noteInput.value = approvalNotes.get(ap.id) || "";
      noteInput.addEventListener("input", () => {
        approvalNotes.set(ap.id, noteInput.value);
      });

      const actRow = el("div", "row");
      const approveBtn = el("button", "btn small", isBusy ? "Saving…" : "Approve");
      approveBtn.type = "button";
      approveBtn.disabled = isBusy;
      approveBtn.addEventListener("click", () => void decideApproval(ap.id, "approve"));

      const rejectBtn = el("button", "ghost small danger-text", isBusy ? "Saving…" : "Reject");
      rejectBtn.type = "button";
      rejectBtn.disabled = isBusy;
      rejectBtn.addEventListener("click", () => void decideApproval(ap.id, "reject"));

      actRow.append(approveBtn, rejectBtn);

      if (ap.draft_text) {
        const loadBtn = el("button", "ghost small", "Load Draft into Compose");
        loadBtn.type = "button";
        loadBtn.addEventListener("click", () =>
          loadDraftIntoComposer({
            platform: ap.platform || "Instagram",
            text: ap.draft_text,
            status: "draft",
          })
        );
        actRow.appendChild(loadBtn);
      }

      if (ap.trace_id) {
        const trBtn = el("button", "ghost small", "Inspect trace");
        trBtn.type = "button";
        trBtn.addEventListener("click", () => void inspectTrace(ap.trace_id, trBtn));
        actRow.appendChild(trBtn);
      }

      card.append(noteInput, actRow);
    } else {
      const decidedMeta = el("div", "row");
      decidedMeta.appendChild(
        el(
          "span",
          "meta-text",
          [
            `Decision: ${ap.status}`,
            ap.decided_by ? `by ${ap.decided_by}` : "",
            ap.decided_at ? `on ${formatDateTime(ap.decided_at)}` : "",
            ap.decision_note ? `— "${ap.decision_note}"` : "",
          ].filter(Boolean).join(" ")
        )
      );
      if (ap.trace_id) {
        const trBtn = el("button", "ghost small", "Inspect trace");
        trBtn.type = "button";
        trBtn.addEventListener("click", () => void inspectTrace(ap.trace_id, trBtn));
        decidedMeta.appendChild(trBtn);
      }
      card.appendChild(decidedMeta);
    }

    return card;
  }

  function renderHitlTab() {
    const wrap = el("div", "ah-hub-root");

    const headCard = el("div", "mod-card ah-card");
    const top = el("div", "dc-card-top");
    const titleBox = el("div");
    titleBox.append(
      el("h2", "", "Blocking HITL Approval Reasoning Cards"),
      el("p", "hintline", "High-stakes actions, low-confidence drafts (< 0.70), contradictions, and evaluator escalations pause here with full reasoning traces and fail-closed default-reject timeouts.")
    );
    const controls = el("div", "row");
    const filterSel = document.createElement("select");
    filterSel.id = "cp-hitl-status-filter";
    filterSel.setAttribute("aria-label", "Filter HITL approvals");
    for (const [val, lbl] of [
      ["pending", "Pending approvals"],
      ["approved", "Approved"],
      ["rejected", "Rejected"],
      ["all", "All decisions"],
    ]) {
      const o = document.createElement("option");
      o.value = val;
      o.textContent = lbl;
      filterSel.appendChild(o);
    }
    filterSel.value = approvalStatusFilter;
    filterSel.addEventListener("change", () => {
      approvalStatusFilter = filterSel.value;
      void loadApprovals();
    });

    const refBtn = el("button", "ghost small", approvalsBusy ? "Refreshing…" : "Refresh");
    refBtn.type = "button";
    refBtn.disabled = approvalsBusy;
    refBtn.addEventListener("click", () => void loadApprovals());
    controls.append(filterSel, refBtn);
    top.append(titleBox, controls);
    headCard.appendChild(top);
    wrap.appendChild(headCard);

    if (!isSignedIn()) {
      const empty = el("div", "empty");
      empty.append(
        el("strong", "", "Sign in to manage workspace HITL approvals"),
        el("p", "", "Blocking approval reasoning cards are persisted on your workspace server so every approval and rejection is audited.")
      );
      wrap.appendChild(empty);
      return wrap;
    }

    if (approvalsError) {
      const errBanner = el("div", "ta-verify-banner");
      errBanner.dataset.state = "err";
      errBanner.appendChild(el("p", "desc", approvalsError));
      wrap.appendChild(errBanner);
    }

    if (!approvals.length) {
      const empty = el("div", "empty");
      empty.append(
        el("strong", "", approvalStatusFilter === "pending" ? "No pending HITL approvals" : "No approvals match this filter"),
        el("p", "", "When the multi-agent orchestrator encounters an irreversible publish, spend request, low confidence score, or evaluator plateau, a blocking reasoning card appears here.")
      );
      wrap.appendChild(empty);
      return wrap;
    }

    for (const ap of approvals) {
      wrap.appendChild(renderApprovalCard(ap, false));
    }
    return wrap;
  }

  // ---------- 5. Mount Tabbed Social OS Workbench inside #s-campaigns ----------

  function selectWorkbenchTab(subTab, moveFocus = false) {
    const valid = WORKBENCH_TABS.map((t) => t.id);
    activeWorkbenchTab = valid.includes(subTab) ? subTab : "research";
    const root = document.getElementById("copilot-camp-pane");
    if (root) {
      root.querySelectorAll("[data-cp-subtab]").forEach((btn) => {
        const on = btn.dataset.cpSubtab === activeWorkbenchTab;
        btn.setAttribute("aria-selected", String(on));
        btn.tabIndex = on ? 0 : -1;
        if (on && moveFocus) btn.focus();
      });
    }
    renderWorkbenchBody();
    if (activeWorkbenchTab === "hitl" && isSignedIn()) {
      void loadApprovals();
    } else if (activeWorkbenchTab === "media" && isSignedIn()) {
      void loadRuns();
      const anyUnchecked = CONNECTOR_DEFS.some((c) => !mediaState.connectors[c.id].loaded);
      if (anyUnchecked) void checkAllConnectors();
      manageJobPolling();
    } else {
      stopJobPolling();
    }
  }

  function renderWorkbenchBody() {
    const body = document.getElementById("copilot-workbench-body");
    if (!body) return;

    // Update HITL sub-tab count label
    const hitlBtn = document.getElementById("cp-subtab-hitl");
    const pendingCount = approvals.filter((a) => a.status === "pending").length;
    if (hitlBtn) {
      hitlBtn.textContent = pendingCount > 0 ? `HITL Approvals (${pendingCount})` : "HITL Approvals";
    }

    let content;
    if (activeWorkbenchTab === "research") content = renderResearchTab();
    else if (activeWorkbenchTab === "url") content = renderUrlExtractorTab();
    else if (activeWorkbenchTab === "thread") content = renderThreadSplitterTab();
    else if (activeWorkbenchTab === "media") content = renderMediaAndShortsTab();
    else content = renderHitlTab();

    body.replaceChildren(content);
  }

  function activateCampaignsStudioTab(activate) {
    const sec = document.getElementById("s-campaigns");
    if (!sec) return;
    campStudioActive = Boolean(activate);

    if (campStudioActive) {
      // Cooperate cleanly with native Campaigns tabs and Phase 2 Automations tabs
      for (const pid of ["camp-pane-ads", "camp-pane-aidm", "camp-pane-mcp", "au-pane-rss", "au-pane-webhooks", "au-pane-shortlinks"]) {
        const p = document.getElementById(pid);
        if (p) p.hidden = true;
      }
      sec.querySelectorAll("[data-camp-tab], [data-au-camp-tab]").forEach((b) => {
        b.setAttribute("aria-selected", "false");
        b.tabIndex = -1;
      });
      autoUi()?.selectAutomationTab?.("");
    }

    const tabBtn = document.getElementById("copilot-camp-tab");
    const pane = document.getElementById("copilot-camp-pane");
    if (tabBtn) {
      tabBtn.setAttribute("aria-selected", String(campStudioActive));
      tabBtn.tabIndex = campStudioActive ? 0 : -1;
    }
    if (pane) {
      pane.hidden = !campStudioActive;
    }

    if (campStudioActive) {
      renderWorkbenchBody();
      if (isSignedIn()) {
        if (!threadsLoaded) void loadThreads();
        if (!approvalsLoaded) void loadApprovals();
        if (activeWorkbenchTab === "media") void loadRuns();
      }
    } else {
      stopJobPolling();
    }
  }

  function ensureCampaignsWorkbenchMounted() {
    const sec = document.getElementById("s-campaigns");
    const mountedRoot = document.getElementById("camp-mounted");
    const tablist = mountedRoot?.querySelector('.mod-tabs[role="tablist"]');
    if (!sec || !mountedRoot || !tablist) return;

    if (!document.getElementById("copilot-camp-tab")) {
      const tabBtn = el("button", "", "Social OS & AI Studio");
      tabBtn.type = "button";
      tabBtn.id = "copilot-camp-tab";
      tabBtn.setAttribute("role", "tab");
      tabBtn.setAttribute("aria-controls", "copilot-camp-pane");
      tabBtn.dataset.copilotCampTab = "studio";
      tabBtn.setAttribute("aria-selected", String(campStudioActive));
      tabBtn.tabIndex = campStudioActive ? 0 : -1;
      tabBtn.addEventListener("click", () => activateCampaignsStudioTab(true));
      tablist.appendChild(tabBtn);

      const pane = el("div", "au-auto-pane ah-hub-root");
      pane.id = "copilot-camp-pane";
      pane.setAttribute("role", "tabpanel");
      pane.setAttribute("aria-labelledby", "copilot-camp-tab");
      pane.hidden = !campStudioActive;

      // Workbench header banner with 1-click Copilot Drawer trigger
      const headCard = el("div", "mod-card ah-banner-card");
      const hRow = el("div", "dc-card-top");
      const titleBox = el("div");
      titleBox.append(
        el("h2", "", "Multi-Agent Social OS & AI Creation Suite"),
        el("p", "hintline", "Local Ollama ($0) default with opt-in BYOK cloud models, prompt-injection sanitization, bounded evaluation, and Blocking HITL approvals.")
      );
      const hActs = el("div", "row");
      const openDrawerBtn = el("button", "btn small", "Open Copilot Drawer");
      openDrawerBtn.type = "button";
      openDrawerBtn.addEventListener("click", () => openDrawer({ opener: openDrawerBtn }));
      hActs.appendChild(openDrawerBtn);
      hRow.append(titleBox, hActs);

      const subTabs = el("div", "mod-tabs ah-subtabs mt3");
      subTabs.setAttribute("role", "tablist");
      subTabs.setAttribute("aria-label", "Social OS AI Workbench views");
      for (const t of WORKBENCH_TABS) {
        const b = el("button", "", t.label);
        b.type = "button";
        b.id = "cp-subtab-" + t.id;
        b.setAttribute("role", "tab");
        b.dataset.cpSubtab = t.id;
        b.setAttribute("aria-selected", String(activeWorkbenchTab === t.id));
        b.tabIndex = activeWorkbenchTab === t.id ? 0 : -1;
        b.addEventListener("click", () => selectWorkbenchTab(t.id, false));
        subTabs.appendChild(b);
      }

      subTabs.addEventListener("keydown", (e) => {
        if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
        e.preventDefault();
        const ids = WORKBENCH_TABS.map((t) => t.id);
        const idx = Math.max(0, ids.indexOf(activeWorkbenchTab));
        if (e.key === "Home") selectWorkbenchTab(ids[0], true);
        else if (e.key === "End") selectWorkbenchTab(ids[ids.length - 1], true);
        else if (e.key === "ArrowRight") selectWorkbenchTab(ids[(idx + 1) % ids.length], true);
        else selectWorkbenchTab(ids[(idx - 1 + ids.length) % ids.length], true);
      });

      headCard.append(hRow, subTabs);

      const body = el("div", "ah-subtab-body");
      body.id = "copilot-workbench-body";
      body.setAttribute("role", "tabpanel");

      pane.append(headCard, body);
      mountedRoot.appendChild(pane);

      // Cleanly hide our Social OS pane when any native or Phase 2 Campaigns tab is selected
      if (sec.dataset.copilotCampTabsBound !== "1") {
        sec.dataset.copilotCampTabsBound = "1";
        sec.addEventListener(
          "click",
          (e) => {
            const otherTab = e.target instanceof Element
              ? e.target.closest("[data-camp-tab], [data-au-camp-tab]")
              : null;
            if (otherTab && campStudioActive) {
              activateCampaignsStudioTab(false);
            }
          },
          true
        );
      }

      if (campStudioActive) renderWorkbenchBody();
    }

    updateBadgesAndQueueHitl();
  }

  function openWorkbench(subTab = "research") {
    hooks()?.openSection?.("campaigns");
    ensureCampaignsWorkbenchMounted();
    activateCampaignsStudioTab(true);
    selectWorkbenchTab(subTab, false);
    requestAnimationFrame(() => {
      document.getElementById("copilot-camp-pane")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  // ---------- 6. Header Trigger, Compose Trigger & Queue Blocking HITL Deck ----------

  function ensureComposerTriggerMounted() {
    const toolsRow = document.querySelector("#s-composer .composer-main > details.composer-tools:not([id]) > .row");
    if (!toolsRow || document.getElementById("composer-copilot-btn")) return;
    const btn = el("button", "ghost small", "Ask Copilot");
    btn.type = "button";
    btn.id = "composer-copilot-btn";
    btn.setAttribute("aria-haspopup", "dialog");
    btn.setAttribute("aria-controls", "copilot-drawer");
    btn.addEventListener("click", () => {
      const plat = document.getElementById("p-platform")?.value || "Instagram";
      openDrawer({ platform: plat, opener: btn });
    });
    toolsRow.append(btn);
  }

  function updateBadgesAndQueueHitl() {
    const pending = approvals.filter((a) => a.status === "pending");
    const count = pending.length;

    const campTab = document.getElementById("copilot-camp-tab");
    if (campTab) {
      campTab.textContent = count > 0 ? `Social OS & AI Studio (${count})` : "Social OS & AI Studio";
    }

    // Surface pending Blocking HITL Reasoning Cards directly in #s-queue above #posts
    const postsList = document.getElementById("posts");
    if (!postsList || queueMutationGuard) return;
    queueMutationGuard = true;
    try {
      let deck = document.getElementById("copilot-queue-hitl-deck");
      if (!deck) {
        deck = el("section", "ah-hub-root mb4");
        deck.id = "copilot-queue-hitl-deck";
        deck.setAttribute("aria-label", "Pending Blocking HITL Approvals");
        postsList.before(deck);
      }
      if (!count) {
        deck.hidden = true;
        deck.replaceChildren();
        return;
      }
      deck.hidden = false;
      const frag = document.createDocumentFragment();
      const head = el("div", "dc-notice");
      head.appendChild(
        el(
          "strong",
          "",
          `${count} Blocking HITL Approval${count === 1 ? "" : "s"} waiting for your decision`
        )
      );
      const openAllBtn = el("button", "ghost small", "Open HITL Workbench");
      openAllBtn.type = "button";
      openAllBtn.addEventListener("click", () => openWorkbench("hitl"));
      head.appendChild(openAllBtn);
      frag.appendChild(head);

      for (const ap of pending.slice(0, 3)) {
        frag.appendChild(renderApprovalCard(ap, true));
      }
      deck.replaceChildren(frag);
    } finally {
      queueMutationGuard = false;
    }
  }

  // ---------- 7. Boot & Lifecycle ----------

  function boot() {
    if (booted) return;
    if (
      !document.getElementById("s-campaigns") &&
      !document.getElementById("s-composer") &&
      !document.querySelector("header.app-header")
    ) {
      return;
    }
    booted = true;

    ensureComposerTriggerMounted();
    ensureCampaignsWorkbenchMounted();

    // Observe #s-campaigns in case campaigns-ai.js mounts #camp-mounted after us
    const campSec = document.getElementById("s-campaigns");
    if (campSec && typeof MutationObserver === "function") {
      campObserver = new MutationObserver(() => ensureCampaignsWorkbenchMounted());
      campObserver.observe(campSec, { childList: true });
    }

    // Observe #s-queue activation to keep Blocking HITL cards fresh
    const queueSec = document.getElementById("s-queue");
    if (queueSec && typeof MutationObserver === "function") {
      queueObserver = new MutationObserver(() => {
        if (queueSec.classList.contains("active") && isSignedIn()) {
          void loadApprovals();
        }
      });
      queueObserver.observe(queueSec, { attributes: true, attributeFilter: ["class"] });
    }

    if (isSignedIn()) {
      void loadApprovals();
    }

    if (typeof window !== "undefined") {
      window.addEventListener("storage", (event) => {
        if (event.key !== "sm-backend" && event.key !== null) return;
        syncConversationScope();
        if (drawerOpen) renderDrawerBody();
        updateBadgesAndQueueHitl();
      });
      window.addEventListener("pagehide", () => {
        clearEphemeralSecrets();
        stopJobPolling();
      });
    }
  }

  window.OmniCopilotUI = Object.freeze({
    init: boot,
    openDrawer,
    closeDrawer,
    resetConversationContext: () => {
      const was = conversationRevision;
      if (syncConversationScope() !== was) {
        if (drawerOpen) renderDrawerBody();
        updateBadgesAndQueueHitl();
      }
    },
    openWorkbench,
    selectWorkbenchTab,
    loadDraftIntoComposer,
    loadThreads,
    createThread,
    loadThreadMessages,
    sendCopilotMessage,
    loadApprovals,
    decideApproval,
    loadRuns,
    inspectTrace,
    checkAllConnectors,
    clearEphemeralSecrets,
    getState: () => ({
      drawerOpen,
      activeWorkbenchTab,
      selectedProvider,
      activeThreadId,
      threadCount: threads.length,
      pendingApprovals: approvals.filter((a) => a.status === "pending").length,
      runsCount: runsList.length,
      jobsCount: jobsList.length,
    }),
  });

  if (typeof window !== "undefined") {
    window.addEventListener("omni:app-hooks-ready", () => {
      boot();
      ensureComposerTriggerMounted();
      ensureCampaignsWorkbenchMounted();
      if (isSignedIn()) {
        void loadApprovals();
        if (drawerOpen) void loadThreads();
      }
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
