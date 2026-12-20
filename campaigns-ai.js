// Phase 5: Campaigns, Ads Approval Gate, Visual Comment-to-DM Flow Builder & Draft-First AI DM Assistant.
// Voice & phone call agents stay explicitly paused and on hold per owner direction.
(() => {
  "use strict";
  const CAMP_KEY = "sm-campaigns";
  const CAMPAIGN_LIMIT = 200;
  let campaignSnapshot, campaignEdit = null;
  const campaignFields = {
    name:"cm-name", channel:"cm-channel", objective:"cm-objective", funnelId:"cm-funnel",
    destinationUrl:"cm-destination", currency:"cm-currency", dailyBudget:"cm-budget",
    audience:"cm-audience", headline:"cm-headline", copy:"cm-copy", cta:"cm-cta"
  };
  const AI_KEY = "sm-ai-dm";
  const FLOW_LIMIT = 30;
  let aiSnapshot;
  const LEGACY_AI_KEYS_KEY = "sm-ai-dm-keys";
  const $ = id => document.getElementById(id);
  const escH = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const escRe = s => String(s ?? "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const uid = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const slugify = s => String(s || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  const splitList = s => String(s || "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
  const dedupeList = arr => [...new Set(arr.map(x => String(x || "").trim().toLowerCase()).filter(Boolean))];

  const FLOW_CHANNELS = [
    "Instagram Comment",
    "Instagram DM",
    "WhatsApp",
    "Facebook Comment",
    "TikTok Comment"
  ];
  const COMMENT_CHANNELS = new Set(["Instagram Comment", "Facebook Comment", "TikTok Comment"]);
  const HARD_OPTOUT_FLOOR = ["stop", "unsubscribe", "no"];
  const HARD_ESCALATE_FLOOR = ["refund", "human", "urgent", "angry"];

  const LLM_PROVIDERS = {
    local: {
      label: "Built-in rules only (Default)",
      short: "Local rules"
    },
    ollama: {
      label: "Ollama on this computer (http://localhost:11434/v1)",
      short: "Ollama local"
    },
    groq: {
      label: "Groq (server setup required)",
      requiresServer: true,
      short: "Groq"
    },
    cloudflare: {
      label: "Cloudflare Workers AI (server setup required)",
      requiresServer: true,
      short: "Cloudflare AI"
    }
  };

  const STATUS_META = {
    draft: { label: "Draft", cls: "" },
    pending_approval: { label: "Waiting for spend approval", cls: "warn" },
    approved: { label: "Approved locally", cls: "ok" },
    paused: { label: "Paused", cls: "danger" }
  };

  function defaultFlows() {
    return [
      {
        id: "flow-pricing",
        name: "Pricing Comment-to-DM",
        channel: "Instagram Comment",
        keywords: "PRICE, RATES, PACKAGES",
        assignee: "Sales team",
        publicReply: "Sent our monthly package details to your DMs.",
        dmMessage: "Thanks for commenting. Our monthly social management and reel editing packages depend on how many posts you need each week. Let us know your main platforms and we'll share the right option.",
        captureLead: true,
        leadPrompt: "Reply with your work email or WhatsApp number and we'll send over the rate sheet.",
        leadTag: "pricing-flow",
        utmCampaign: "ig-pricing-comment-dm",
        linkedCampaignId: ""
      },
      {
        id: "flow-magnet",
        name: "Lead Magnet Delivery",
        channel: "Instagram Comment",
        keywords: "GUIDE, CHECKLIST, TEMPLATE",
        assignee: "Growth ops",
        publicReply: "Check your inbox. We sent the 30-day content checklist.",
        dmMessage: "Here's our 30-day short-form content checklist. Want the editable spreadsheet and shot-list pack too?",
        captureLead: true,
        leadPrompt: "Reply with your email address and we'll send the full pack.",
        leadTag: "lead-magnet",
        utmCampaign: "ig-guide-lead-magnet",
        linkedCampaignId: ""
      },
      {
        id: "flow-booking",
        name: "Booking Qualification",
        channel: "WhatsApp",
        keywords: "BOOK, AUDIT, CALL, INFO",
        assignee: "Account lead",
        publicReply: "",
        dmMessage: "Happy to set up a 15-minute channel review. Share your main social handle and a time window that works for you (PKT or UTC).",
        captureLead: true,
        leadPrompt: "Drop your email or phone number so we can send the calendar invite.",
        leadTag: "booking-qualified",
        utmCampaign: "wa-booking-qual",
        linkedCampaignId: ""
      }
    ];
  }

  function defaultLlmConfig() {
    return {
      provider: "local",
      ollamaUrl: "http://localhost:11434/v1",
      ollamaModel: "llama3.2:3b"
    };
  }

  function defaultAiConfig() {
    return {
      channel: "Instagram DM",
      mode: "suggest",
      tone: "Helpful, direct, plain English with no hype or filler",
      disclosure: "Automated draft. A team member is available anytime.",
      optOutWords: "stop, unsubscribe, no, opt out, do not message, remove me",
      escalateWords: "refund, human, urgent, angry, complaint, manager, legal, cancel, broken, scam",
      faqs: [
        { id: "faq-1", keywords: "price, pricing, cost, package, rate, retainer", answer: "Our monthly social management and editing packages depend on how much you post each week. Share your handle and main platforms and we'll send exact options." },
        { id: "faq-2", keywords: "call, book, meeting, schedule, demo, audit", answer: "Happy to walk through your channel together. Share a day and time that works (PKT or UTC) and we'll send a calendar invite." },
        { id: "faq-3", keywords: "turnaround, time, delivery, fast, how long", answer: "Standard turnaround for edited reels and graphics is 48 hours after we get your raw footage." }
      ],
      flows: defaultFlows(),
      activeFlowId: "flow-pricing",
      llm: defaultLlmConfig()
    };
  }

  function normalizeFlow(raw, fallbackIdx = 0) {
    const base = defaultFlows()[fallbackIdx % 3];
    const ch = FLOW_CHANNELS.includes(raw?.channel) ? raw.channel : base.channel;
    return {
      id: typeof raw?.id === "string" && raw.id.trim() ? raw.id.trim() : uid("flow"),
      name: String(raw?.name || base.name).trim() || "Untitled flow",
      channel: ch,
      keywords: String(raw?.keywords ?? base.keywords).trim(),
      assignee: String(raw?.assignee ?? base.assignee).trim() || "Support owner",
      publicReply: String(raw?.publicReply ?? "").trim(),
      dmMessage: String(raw?.dmMessage ?? base.dmMessage).trim(),
      captureLead: raw?.captureLead !== undefined ? Boolean(raw.captureLead) : true,
      leadPrompt: String(raw?.leadPrompt ?? base.leadPrompt).trim(),
      leadTag: String(raw?.leadTag ?? base.leadTag).trim(),
      utmCampaign: String(raw?.utmCampaign ?? base.utmCampaign).trim(),
      linkedCampaignId: String(raw?.linkedCampaignId ?? "").trim()
    };
  }

  const CAMP_TABS = ["ads", "aidm", "mcp"];
  const MCP_TOOLS = [
    { name: "list_posts", access: "Read-only", cls: "", desc: "List posts with optional status filter (draft, review, ready, posted)" },
    { name: "create_post", access: "Write", cls: "accent", desc: "Draft or schedule a post with platform limits, workspace role checks, and trust gate" },
    { name: "update_post_status", access: "Write", cls: "accent", desc: "Move a post between draft, review, ready, and posted with trust verification" },
    { name: "delete_post", access: "Destructive", cls: "danger", desc: "Delete a post by ID after verifying workspace permission and trust gate" },
    { name: "list_accounts", access: "Read-only", cls: "", desc: "List saved social handles and connection status" },
    { name: "list_outreach", access: "Read-only", cls: "", desc: "List brand outreach records by follow-up status" },
    { name: "add_outreach", access: "Write", cls: "accent", desc: "Add a brand outreach record with date and status" },
    { name: "analytics_summary", access: "Read-only", cls: "", desc: "Return latest followers, reach, and engagement per account" },
    { name: "list_workspaces", access: "Read-only", cls: "", desc: "List your workspaces and active role in each" },
    { name: "list_connections", access: "Read-only", cls: "", desc: "List social connections without returning provider tokens" },
    { name: "list_team_members", access: "Read-only", cls: "", desc: "List active teammates and roles for a workspace ID" },
    { name: "list_inbox", access: "Read-only", cls: "", desc: "List manual inbox comments and DMs by status" },
    { name: "update_post_result", access: "Write", cls: "accent", desc: "Record reach, saves, and clicks for a published post" },
    { name: "publish_queue", access: "Read-only", cls: "", desc: "Check publish queue status, copy-paste items, and failures" },
    { name: "get_platform_schema", access: "Read-only", cls: "", desc: "Inspect supported channel tiers, limits, direct fields, and platform_meta schemas" },
    { name: "get_post", access: "Read-only", cls: "", desc: "Fetch full details, thread items, and platform_meta for a single post ID" },
    { name: "update_post", access: "Write", cls: "accent", desc: "Edit post text, schedule, thread items, or platform_meta with trust gate checks" },
    { name: "reschedule_post", access: "Write", cls: "accent", desc: "Move a scheduled post date/time while keeping published posts locked" },
    { name: "find_next_slot", access: "Read-only", cls: "", desc: "Find the next open channel posting slot honoring timezone and cadence" },
    { name: "list_channel_sets", access: "Read-only", cls: "", desc: "List reusable multi-channel sets for the active workspace" },
    { name: "list_rss_feeds", access: "Read-only", cls: "", desc: "List configured RSS and Atom auto-post feeds and poll status" },
    { name: "create_rss_feed", access: "Write", cls: "accent", desc: "Register an SSRF-safe RSS or Atom auto-post feed (defaults to draft/review)" },
    { name: "list_webhooks", access: "Read-only", cls: "", desc: "List outbound HMAC-SHA256 webhooks without returning signing secrets" },
    { name: "create_short_link", access: "Write", cls: "accent", desc: "Create a self-hosted /r/:slug or BYOK shortlink with privacy-safe click tracking" },
    { name: "get_posting_streak", access: "Read-only", cls: "", desc: "Return server-synced current and longest posting streak metrics" },
    { name: "get_agent_trust_status", access: "Read-only", cls: "", desc: "Inspect an agent's Ed25519 identity status, penalty trust score, and ledger health" },
    { name: "omnisocial_publish_now", access: "Write", cls: "accent", desc: "Publish a ready post now after the trust gate and role checks" },
    { name: "omnisocial_dm_reply", access: "Write", cls: "accent", desc: "Send a reply to a direct message through a connected channel" },
    { name: "omnisocial_schedule_report", access: "Write", cls: "accent", desc: "Schedule a recurring analytics report for a workspace" },
    { name: "omnisocial_inbox_all", access: "Read-only", cls: "", desc: "Read the combined inbox across connected channels" },
    { name: "omnisocial_live_analytics", access: "Read-only", cls: "", desc: "Read live provider analytics for connected accounts" },
    { name: "omnisocial_competitor_analysis", access: "Read-only", cls: "", desc: "Compare your accounts with saved competitors" },
    { name: "omnisocial_ai", access: "Read-only", cls: "", desc: "Ask the built-in assistant about your queue and results" },
    { name: "omnisocial_team_roles", access: "Read-only", cls: "", desc: "List workspace members and their roles" },
    { name: "omnisocial_whatsapp_plan", access: "Read-only", cls: "", desc: "Read the WhatsApp plan and usage limits" },
    { name: "omnisocial_listening_score", access: "Read-only", cls: "", desc: "Score recent mentions found by social listening" }
  ];

  let campaigns = [];
  let aiConfig = defaultAiConfig();
  let legacyCredentialCleanupFailed = false;
  let activeTab = "ads"; // ads | aidm | mcp
  let mcpFilter = "all";
  let mcpServerPath = "backend/mcp-server.js";
  let mcpUserId = "";
  let sandboxReqSeq = 0;
  let simReqSeq = 0;
  let providerTestSeq = 0;

  let flowSim = createFreshSim("flow-pricing");

  function createFreshSim(flowId) {
    return {
      flowId: flowId || "flow-pricing",
      handle: "@nadia.studio",
      status: "idle", // idle | active | awaiting_lead | lead_captured | opted_out | escalated
      turnCount: 0,
      assignedTo: "",
      capturedEmail: "",
      capturedPhone: "",
      events: []
    };
  }

  function getActiveFlow() {
    if (!Array.isArray(aiConfig.flows) || !aiConfig.flows.length) {
      aiConfig.flows = defaultFlows();
    }
    const found = aiConfig.flows.find(f => f.id === aiConfig.activeFlowId);
    if (found) return found;
    aiConfig.activeFlowId = aiConfig.flows[0].id;
    return aiConfig.flows[0];
  }

  function syncAiConfigFromForm() {
    if (!$("ai-channel")) return;
    aiConfig.channel = $("ai-channel").value;
    aiConfig.mode = $("ai-mode").value;
    aiConfig.tone = $("ai-tone").value.trim();
    aiConfig.disclosure = $("ai-disclosure").value.trim();
    aiConfig.optOutWords = $("ai-optout").value.trim();
    aiConfig.escalateWords = $("ai-escalate").value.trim();
  }

  function syncFlowFromForm() {
    if (!$("flow-name")) return;
    const f = getActiveFlow();
    f.name = $("flow-name").value.trim() || f.name || "Untitled flow";
    f.channel = FLOW_CHANNELS.includes($("flow-channel")?.value) ? $("flow-channel").value : f.channel;
    f.keywords = $("flow-keywords")?.value.trim() || "";
    f.utmCampaign = $("flow-utm")?.value.trim() || "";
    f.linkedCampaignId = $("flow-campaign-link")?.value || "";
    f.assignee = $("flow-assignee")?.value.trim() || "Support owner";
    f.publicReply = $("flow-public-reply")?.value.trim() || "";
    f.dmMessage = $("flow-dm-message")?.value.trim() || "";
    f.captureLead = Boolean($("flow-capture-enabled")?.checked);
    f.leadPrompt = $("flow-lead-prompt")?.value.trim() || "";
    f.leadTag = $("flow-lead-tag")?.value.trim() || "";
  }

  function syncLlmFromForm() {
    if (!$("ai-llm-provider")) return;
    const p = $("ai-llm-provider").value;
    aiConfig.llm = {
      provider: p === "ollama" ? "ollama" : "local",
      ollamaUrl: ($("ai-ollama-url")?.value || "http://localhost:11434/v1").trim(),
      ollamaModel: ($("ai-ollama-model")?.value || "llama3.2:3b").trim()
    };
  }

  function parseOptNonNeg(raw) {
    const t = String(raw ?? "").trim();
    if (t === "") return null;
    const n = Number(t);
    return Number.isFinite(n) && n >= 0 ? n : undefined;
  }

  function load() {
    try {
      campaignSnapshot = localStorage.getItem(CAMP_KEY);
      const raw = JSON.parse(campaignSnapshot || "[]");
      if (!Array.isArray(raw)) throw new Error("Invalid campaign list");
      campaigns = Array.isArray(raw) ? raw.filter(x => x && x.id) : [];
    } catch { campaigns = []; campaignSnapshot = undefined; }
    try {
      aiSnapshot = localStorage.getItem(AI_KEY);
      const rawAi = JSON.parse(aiSnapshot || "null");
      if (rawAi !== null && (typeof rawAi !== "object" || Array.isArray(rawAi))) {
        throw new Error("Invalid local playbook");
      }
      if (rawAi) {
        const defs = defaultAiConfig();
        const flows = Array.isArray(rawAi.flows) && rawAi.flows.length
          ? rawAi.flows.map((f, i) => normalizeFlow(f, i))
          : defs.flows;
        const rawLlm = rawAi.llm && typeof rawAi.llm === "object" && !Array.isArray(rawAi.llm) ? rawAi.llm : {};
        aiConfig = {
          ...defs,
          ...rawAi,
          faqs: Array.isArray(rawAi.faqs) ? rawAi.faqs : defs.faqs,
          flows,
          activeFlowId: flows.some(f => f.id === rawAi.activeFlowId) ? rawAi.activeFlowId : flows[0].id,
          llm: {
            ...defaultLlmConfig(),
            provider: rawLlm.provider === "ollama" ? "ollama" : "local",
            ollamaUrl: String(rawLlm.ollamaUrl || defaultLlmConfig().ollamaUrl),
            ollamaModel: String(rawLlm.ollamaModel || defaultLlmConfig().ollamaModel)
          }
        };
      } else {
        aiConfig = defaultAiConfig();
      }
    } catch { aiConfig = defaultAiConfig(); aiSnapshot = undefined; }
    // The old prototype's key container is retired. Remove it without reading it.
    try { localStorage.removeItem(LEGACY_AI_KEYS_KEY); legacyCredentialCleanupFailed = false; }
    catch { legacyCredentialCleanupFailed = true; }
    if (!aiConfig.flows.some(f => f.id === flowSim.flowId)) {
      flowSim = createFreshSim(aiConfig.activeFlowId);
    }
  }

  function reportAiSaveFailure(message) {
    const status = $("dm-save-status");
    if (status) {
      status.textContent = message;
      status.setAttribute("role", "alert");
    }
    const err = $("camp-error-banner");
    if (err) {
      err.textContent = message;
      err.hidden = !message;
    }
    toast(message);
    return false;
  }

  function saveAiConfig() {
    try {
      if (aiSnapshot === undefined) {
        return reportAiSaveFailure("DM settings weren’t loaded. Reload and check browser storage before retrying.");
      }
      if (localStorage.getItem(AI_KEY) !== aiSnapshot) {
        return reportAiSaveFailure("DM settings changed in another tab. Copy any unsaved edits, then reload to review the latest version.");
      }
      const json = JSON.stringify(aiConfig);
      localStorage.setItem(AI_KEY, json);
      aiSnapshot = json;
      if (typeof window.recordBackupBaselineKey === "function") window.recordBackupBaselineKey(AI_KEY, json);
      else window.recordBackupBaseline?.(AI_KEY, json);
      const status = $("dm-save-status");
      if (status) status.textContent = "";
      return true;
    } catch {
      return reportAiSaveFailure("DM changes weren’t saved. Check browser storage and try again.");
    }
  }

  function changeAiConfig(edit) {
    const before = structuredClone(aiConfig);
    edit();
    if (saveAiConfig()) return true;
    aiConfig = before;
    return false;
  }

  function saveCampaigns(next, message) {
    const status = $("campaign-save-status");
    const fail = text => { if (status) status.textContent = text; };
    if (next.length > CAMPAIGN_LIMIT && next.length > campaigns.length) {
      return fail("Campaign limit reached. Delete a campaign before saving this draft.");
    }
    try {
      if (campaignSnapshot === undefined) {
        return fail("Campaigns could not be loaded. Reload and check browser storage before retrying.");
      }
      if (localStorage.getItem(CAMP_KEY) !== campaignSnapshot) {
        return fail("Campaigns changed in another tab. Copy any unsaved text, then reload to review the latest list.");
      }
      const json = JSON.stringify(next);
      localStorage.setItem(CAMP_KEY, json);
      campaignSnapshot = json;
      if (typeof window.recordBackupBaselineKey === "function") window.recordBackupBaselineKey(CAMP_KEY, json);
      else window.recordBackupBaseline?.(CAMP_KEY, json);
    } catch {
      return fail("Campaign change wasn’t saved. Check browser storage and try again.");
    }
    campaigns = next;
    const edit = campaignEdit;
    campaignEdit = null;
    renderAdsPane();
    if (edit) restoreCampaignEntry(edit);
    updateNavAndOverview();
    const savedStatus = $("campaign-save-status");
    if (savedStatus) savedStatus.textContent = message;
    return true;
  }

  function matchesSafetyWord(cleanText, word) {
    const w = String(word || "").trim().toLowerCase();
    if (!w) return false;
    const text = String(cleanText || "").trim().toLowerCase();
    if (!text) return false;
    if (w === "no") {
      const stripped = text.replace(/^[.,\s]+|[.,!?\s]+$/g, "");
      if (stripped === "no") return true;
      const wordCount = stripped.split(/\s+/).filter(Boolean).length;
      return wordCount <= 5 && /^no(?:[\s,.:;!?-]|$)/.test(stripped);
    }
    const pattern = w.split(/\s+/).map(escRe).join("\\s+");
    return new RegExp("(?:^|[^a-z0-9])" + pattern + "(?:$|[^a-z0-9])", "i").test(text);
  }

  function matchesKeywordPhrase(cleanText, word) {
    const w = String(word || "").trim().toLowerCase();
    if (!w) return false;
    const text = String(cleanText || "").trim().toLowerCase();
    if (!text) return false;
    const parts = w.split(/\s+/).filter(Boolean);
    const pattern = parts.map(escRe).join("\\s+");
    const suffix = parts.length === 1 && w.length >= 4 ? "(?:s|es|ed|ing)?" : "";
    return new RegExp("(?:^|[^a-z0-9])" + pattern + suffix + "(?:$|[^a-z0-9])", "i").test(text);
  }

  function matchesTriggerWord(cleanText, word) {
    return matchesKeywordPhrase(cleanText, word);
  }

  function getOptOutList() {
    return dedupeList([...HARD_OPTOUT_FLOOR, ...splitList(aiConfig.optOutWords)]);
  }

  function getEscalateList() {
    return dedupeList([...HARD_ESCALATE_FLOOR, ...splitList(aiConfig.escalateWords)]);
  }

  // Deterministic safety gate: ALWAYS executes before actions and before any LLM call.
  function checkSafetyGate(incoming, assignee) {
    const clean = String(incoming || "").trim();
    const optHit = getOptOutList().find(w => matchesSafetyWord(clean, w));
    if (optHit) {
      return {
        outcome: "blocked_optout",
        keyword: optHit,
        badge: "Opt-out honored · Blocked",
        badgeCls: "danger",
        reason: `Matched opt-out word "${optHit}". The simulation blocks replies. No model was called and no contact changed.`,
        reply: ""
      };
    }
    const escHit = getEscalateList().find(w => matchesSafetyWord(clean, w));
    if (escHit) {
      const who = String(assignee || "a human teammate").trim();
      return {
        outcome: "escalated",
        keyword: escHit,
        assignee: who,
        badge: "Handoff preview",
        badgeCls: "warn",
        reason: `Matched escalation word "${escHit}". The simulation pauses replies and shows ${who} as the assignee. Nobody was notified and no model was called.`,
        reply: "Thanks for flagging this. I've passed your message to our team so a person can review it and reply shortly."
      };
    }
    return null;
  }

  function appendDisclosure(text) {
    const body = String(text || "").trim();
    if (!body) return "";
    const disc = String(aiConfig.disclosure || "").trim();
    if (!disc || body.includes(disc)) return body;
    return `${body}\n\n— ${disc}`;
  }

  function evaluateDmSandbox(incoming) {
    const clean = String(incoming || "").trim();
    const safety = checkSafetyGate(clean);
    if (safety) return safety;
    let bestFaq = null;
    let bestScore = 0;
    for (const f of (aiConfig.faqs || [])) {
      const hits = splitList(f.keywords).filter(k => matchesKeywordPhrase(clean, k)).length;
      if (hits > bestScore) {
        bestScore = hits;
        bestFaq = f;
      }
    }
    if (bestFaq) {
      return {
        outcome: "draft_ready",
        badge: "Draft ready · FAQ matched",
        badgeCls: "ok",
        reason: `Matched FAQ entry (${bestFaq.keywords}). Preview only. Nothing was saved or sent.`,
        reply: appendDisclosure(bestFaq.answer)
      };
    }
    const fallback = appendDisclosure("Thanks for reaching out. Could you share a bit more about what you need so our team can give you an exact answer?");
    return {
      outcome: "draft_fallback",
      badge: "Draft ready · General reply",
      badgeCls: "accent",
      reason: "No FAQ matched. Drafted a short clarifying reply for you to review.",
      reply: fallback
    };
  }

  function isLikelyDateOrNonPhone(raw, sourceText, matchIndex) {
    const trimmed = raw.trim();
    // Reject ISO dates (YYYY-MM-DD / YYYY/MM/DD / YYYY.MM.DD) and DMY/MDY dates (DD.MM.YYYY, MM-DD-YYYY).
    if (/^(?:19|20)\d{2}[-/.](?:0?[1-9]|1[0-2])[-/.](?:0?[1-9]|[12]\d|3[01])$/.test(trimmed)) return true;
    if (/^(?:0?[1-9]|[12]\d|3[01])[-/.](?:0?[1-9]|[12]\d|3[01])[-/.](?:19|20)\d{2}$/.test(trimmed)) return true;
    const digits = trimmed.replace(/\D+/g, "");
    if (digits.length < 7 || digits.length > 15) return true;
    const before = sourceText.slice(Math.max(0, matchIndex - 16), matchIndex);
    const after = sourceText.slice(matchIndex + raw.length, matchIndex + raw.length + 12);
    // Reject IDs/amounts prefixed by #, currency symbols, or order/budget labels, or suffixed by currency codes.
    if (/(?:#|[$€£]|(?:order|invoice|ref|id|budget|spend|price|cost|pkr|usd|rs\.?|aed)\s*#?\s*)$/i.test(before)) return true;
    if (/^\s*(?:(?:pkr|rs\.?|rupees?|usd|aed|gbp|eur)\b|[$€£%])/i.test(after)) return true;
    // A bare unformatted integer (no +, no separators, no parens) must look like a real phone number (>= 10 digits or leading 0).
    const hasPhoneFormatting = /[+\s().-]/.test(trimmed);
    if (!hasPhoneFormatting && digits.length < 10 && !trimmed.startsWith("0")) return true;
    return false;
  }

  function extractLeadContact(text) {
    const s = String(text || "");
    const emailMatch = s.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    let phoneMatch = "";
    const phoneRe = /(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?){2,5}\d{2,4}/g;
    for (const m of s.matchAll(phoneRe)) {
      const candidate = m[0].trim();
      if (!isLikelyDateOrNonPhone(candidate, s, m.index ?? 0)) {
        phoneMatch = candidate;
        break;
      }
    }
    return {
      email: emailMatch ? emailMatch[0].trim() : "",
      phone: phoneMatch
    };
  }

  function normalizeLocalizedDigits(text) {
    return String(text || "").replace(/[\u0660-\u0669\u06F0-\u06F9\uFF10-\uFF19]/g, ch => {
      const code = ch.charCodeAt(0);
      if (code >= 0x0660 && code <= 0x0669) return String(code - 0x0660);
      if (code >= 0x06f0 && code <= 0x06f9) return String(code - 0x06f0);
      return String(code - 0xff10);
    });
  }

  function extractCommercialAmounts(text) {
    const out = new Set();
    const s = normalizeLocalizedDigits(text);
    const re = /(?:(?<![A-Za-z0-9])(-)?(pkr|rs\.?|rupees?|usd|aed|gbp|eur|\$|€|£|روپے)\s*|(?<![A-Za-z0-9]))(-)?(\d{1,3}(?:,\d{2,3})+|\d+)(?:\.(\d+))?(?:([kKmM])(?![A-Za-z0-9])|\s+(hazaar|hazar|thousand|lakhs|lakh|lacs|lac|crores|crore|million|ہزار|لاکھ|کروڑ)(?![A-Za-z0-9]))?(?:\s*(pkr|rs\.?|rupees?|usd|aed|gbp|eur|percent|\$|€|£|%|روپے|فیصد))?(?![A-Za-z0-9])/gi;
    for (const m of s.matchAll(re)) {
      const prefixCurrency = m[2];
      const hasMinus = Boolean(m[1] || m[3]);
      const mag = (m[6] || m[7] || "").toLowerCase();
      const suffixCurrency = m[8];
      const hasCommercialMarker = Boolean(prefixCurrency || mag || suffixCurrency);
      if (!hasCommercialMarker) continue;
      const idx = m.index ?? 0;
      const prevChar = idx > 0 ? s[idx - 1] : "";
      const isRangeHyphen = Boolean(m[3]) && !prefixCurrency && /[0-9A-Za-z]/.test(prevChar);
      const rawNum = Number(`${hasMinus && !isRangeHyphen ? "-" : ""}${m[4].replace(/,/g, "")}${m[5] ? "." + m[5] : ""}`);
      if (!Number.isFinite(rawNum)) continue;
      const mult =
        mag === "k" || mag === "hazar" || mag === "hazaar" || mag === "thousand" || mag === "ہزار" ? 1000 :
        mag === "lac" || mag === "lakh" || mag === "lacs" || mag === "lakhs" || mag === "لاکھ" ? 100000 :
        mag === "m" || mag === "million" ? 1000000 :
        mag === "crore" || mag === "crores" || mag === "کروڑ" ? 10000000 : 1;
      out.add(rawNum * mult);
    }
    return out;
  }

  function hasUngroundedCommercialClaim(draftText, referenceText) {
    const allowed = extractCommercialAmounts(referenceText);
    for (const amount of extractCommercialAmounts(draftText)) {
      if (!allowed.has(amount)) return true;
    }
    return false;
  }

  function channelToUtmSource(ch) {
    return slugify(ch).replace(/-/g, "_") || "social_dm";
  }

  function resolveFlowAttribution(flow) {
    const linked = flow.linkedCampaignId ? campaigns.find(c => c.id === flow.linkedCampaignId) : null;
    const utmSource = channelToUtmSource(flow.channel);
    const utmCampaign = flow.utmCampaign || (linked ? slugify(linked.name) : slugify(flow.name));
    const funnelName = linked?.funnelName || linked?.name || flow.name;
    return { utmSource, utmCampaign, funnelName, linkedCampaignName: linked?.name || "" };
  }

  function sanitizeProviderUrl(raw) {
    try {
      const u = new URL(String(raw || "").trim());
      if (u.protocol !== "http:" || !["localhost", "127.0.0.1"].includes(u.hostname) ||
          u.username || u.password || u.search || u.hash) return "";
      const path = u.pathname.replace(/\/+$/, "");
      if (!["/v1", "/v1/chat/completions"].includes(path)) return "";
      return u.origin + path;
    } catch { return ""; }
  }

  async function requestProviderDraft({ incoming, channel, contextNote, baseReply }) {
    // Defense-in-depth: safety gate ALWAYS runs before any external or local model call.
    const safety = checkSafetyGate(incoming);
    if (safety) {
      return {
        ok: false,
        blocked: true,
        providerLabel: "Safety check",
        reason: safety.reason,
        reply: safety.reply
      };
    }
    const cfg = aiConfig.llm || defaultLlmConfig();
    const mode = cfg.provider || "local";
    if (mode !== "ollama") {
      return {
        ok: true,
        fallback: false,
        providerLabel: LLM_PROVIDERS.local.short,
        reason: "Drafted with built-in rules only. Nothing left this browser.",
        reply: baseReply
      };
    }

    const systemPrompt = [
      "You draft short, helpful, honest customer DM replies for OmniSocial.",
      "Never claim a human sent this manually, never invent pricing or guarantees, and keep replies under 60 words with zero exclamation marks.",
      aiConfig.tone ? "Tone: " + aiConfig.tone : "",
      contextNote ? "Flow context: " + contextNote : ""
    ].filter(Boolean).join(" ");

    const userPrompt = [
      `Channel: ${channel || aiConfig.channel}`,
      `Incoming customer message: ${incoming}`,
      baseReply ? `Reference approved draft: ${baseReply}` : "",
      "Write a concise draft reply for human review."
    ].filter(Boolean).join("\n");

    let endpoint = "";
    let headers = { "Content-Type": "application/json" };
    let model = "";
    let providerLabel = LLM_PROVIDERS[mode]?.short || mode;

    if (mode === "ollama") {
      const base = sanitizeProviderUrl(cfg.ollamaUrl || "http://localhost:11434/v1");
      if (!base) {
        return {
          ok: false,
          fallback: true,
          providerLabel,
          reason: "Ollama needs a loopback URL on this computer, such as http://localhost:11434/v1. Used a built-in rule draft instead.",
          reply: baseReply
        };
      }
      endpoint = base.endsWith("/chat/completions") ? base : `${base}/chat/completions`;
      model = cfg.ollamaModel || "llama3.2:3b";
    }

    const ctrl = typeof AbortController === "function" ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 5000) : null;
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers,
        credentials: "omit",
        referrerPolicy: "no-referrer",
        redirect: "error",
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: systemPrompt },
            { role: "user", content: userPrompt }
          ],
          temperature: 0.3,
          max_tokens: 220,
          stream: false
        }),
        ...(ctrl ? { signal: ctrl.signal } : {})
      });
      if (!res.ok) {
        return {
          ok: false,
          fallback: true,
          providerLabel,
          reason: `${providerLabel} returned HTTP ${res.status}. Used a local rule draft instead.`,
          reply: baseReply
        };
      }
      const data = await res.json();
      const rawText = String(data?.choices?.[0]?.message?.content || data?.result?.response || "").trim();
      if (!rawText) {
        return {
          ok: false,
          fallback: true,
          providerLabel,
          reason: `${providerLabel} returned an empty reply. Used a local rule draft instead.`,
          reply: baseReply
        };
      }
      // Only trusted store copy (approved base draft, flow context, and configured FAQs)
      // may authorize commercial numbers — never untrusted incoming customer text.
      const faqAnswers = (aiConfig.faqs || []).map(f => f && f.answer).filter(Boolean);
      const groundedRef = [baseReply, contextNote, ...faqAnswers].filter(Boolean).join("\n");
      if (hasUngroundedCommercialClaim(rawText, groundedRef)) {
        return {
          ok: false,
          fallback: true,
          providerLabel,
          reason: `${providerLabel} drafted an unverified price or discount claim. Kept the approved local rule draft instead.`,
          reply: baseReply
        };
      }
      return {
        ok: true,
        fallback: false,
        providerLabel: `${providerLabel} (${model})`,
        reason: `Drafted with ${providerLabel} after safety checks passed. Nothing was sent.`,
        reply: appendDisclosure(rawText.replace(/!+/g, "."))
      };
    } catch {
      if (timer) clearTimeout(timer);
      const hint = "Could not reach Ollama on this computer. Make sure it is running locally. Used a built-in rule draft instead.";
      return {
        ok: false,
        fallback: true,
        providerLabel,
        reason: hint,
        reply: baseReply
      };
    }
  }

  function validCampaignUrl(raw) {
    if (typeof raw !== "string" || raw.length > 2048 || !/^https:\/\//i.test(raw) ||
        /[\s\u0000-\u001f\u007f\\]/.test(raw)) return "";
    try {
      const u = new URL(raw);
      return u.hostname && !u.username && !u.password ? raw : "";
    } catch { return ""; }
  }

  function paintAdPreview() {
    const box = $("camp-ad-preview");
    if (!box) return;
    const channel = $("cm-channel")?.value || "Meta Ads (IG & FB)";
    const headline = $("cm-headline")?.value.trim() || "Your ad headline shows up here";
    const copy = $("cm-copy")?.value.trim() || "Write your main ad text with a clear offer and next step";
    const cta = $("cm-cta")?.value || "Learn more";
    const budget = $("cm-budget")?.value.trim();
    const currency = $("cm-currency")?.value || "USD";
    const linked = $("cm-funnel");
    const external = $("cm-destination");
    const destinationUrl = validCampaignUrl(external.value.trim());
    $("campaign-external-destination").hidden = !!linked.value;
    external.disabled = !!linked.value;
    const destination = linked.value ? linked.selectedOptions[0].textContent :
      destinationUrl ? new URL(destinationUrl).hostname : "No destination set";
    box.innerHTML = `
      <div class="ad-preview-card">
        <div class="ad-preview-head">
          <div><b>${escH(channel)}</b><div class="meta-text">Sponsored · Preview only, no spend</div></div>
          <span class="mod-badge accent">${budget ? escH(currency + " " + budget + "/day") : "No budget set"}</span>
        </div>
        <div class="ad-preview-body">${escH(copy)}</div>
        <div class="ad-preview-foot">
          <div><b>${escH(headline)}</b><div class="meta-text">${escH(destination)}</div></div>
          <span class="mod-badge">${escH(cta)}</span>
        </div>
      </div>
    `;
  }

  function readCampaignFields() {
    return Object.fromEntries(Object.entries(campaignFields).map(([key,id]) => [key,$(id).value]));
  }

  function canReturnCampaignToDraft(row) {
    return row.status === "pending_approval" &&
      !campaigns.some(other => other !== row && other.id === row.id);
  }

  function setCampaignFields(values) {
    for (const [key, id] of Object.entries(campaignFields)) {
      if (Object.hasOwn(values, key)) $(id).value = values[key] ?? "";
    }
  }

  function restoreCampaignEntry(edit) {
    setCampaignFields(edit.previous);
    paintAdPreview();
    [...$("camp-pane-ads").querySelectorAll("[data-camp-act]")].find(
      button => button.dataset.campAct === edit.row.id + ":edit")?.focus();
  }

  function startCampaignEdit(row) {
    if (campaignEdit || row.status !== "draft") return;
    campaignEdit = { row, previous: readCampaignFields() };
    const select = $("cm-funnel");
    if (row.funnelId && ![...select.options].some(option => option.value === row.funnelId)) {
      const option = new Option((row.funnelName || "Linked project") + " (unavailable)", row.funnelId);
      option.dataset.missing = "true";
      select.add(option);
    }
    setCampaignFields({ ...row, destinationUrl:row.destinationUrl || "", funnelId:row.funnelId || "" });
    $("campaign-form-title").textContent = "Edit ad campaign draft";
    $("campaign-primary").textContent = "Save changes";
    $("campaign-cancel-edit").hidden = false;
    $("cm-currency").disabled = Number.isFinite(row.spend);
    $("campaign-save-status").textContent = Number.isFinite(row.spend)
      ? "Currency is fixed because spend is already recorded." : "Editing a saved draft in this browser.";
    $("camp-pane-ads").querySelectorAll("[data-camp-act]").forEach(button => { button.disabled = true; });
    paintAdPreview();
    $("cm-name").focus();
  }

  function selectTab(nextTab) {
    mount();
    const sec = $("s-campaigns");
    activeTab = CAMP_TABS.includes(nextTab) ? nextTab : "ads";
    sec?.querySelectorAll("[data-camp-tab]").forEach(b => {
      const on = b.dataset.campTab === activeTab;
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
    });
    if ($("camp-pane-ads")) $("camp-pane-ads").hidden = activeTab !== "ads";
    if ($("camp-pane-aidm")) $("camp-pane-aidm").hidden = activeTab !== "aidm";
    if ($("camp-pane-mcp")) $("camp-pane-mcp").hidden = activeTab !== "mcp";
    if (activeTab === "ads") {
      // Switching tools is not a submit or discard action.
      if (!$("camp-create-form")) renderAdsPane();
    } else if (activeTab === "aidm") renderAiDmPane();
    else renderMcpHubPane();
  }

  function mount() {
    const sec = $("s-campaigns");
    if (!sec || $("camp-mounted")) return;
    sec.innerHTML = `
      <div id="camp-mounted">
        <div class="pagehead">
          <div>
            <h1 class="pagetitle">Campaigns &amp; AI</h1>
            <p class="sub">Plan ads and draft replies.</p>
          </div>
        </div>
        <div class="mod-notice" id="camp-error-banner" role="alert" hidden></div>
        <div class="mod-tabs camp-modes" role="tablist" aria-label="Campaigns and AI modules">
          <button type="button" role="tab" id="camp-tab-ads" aria-controls="camp-pane-ads" data-camp-tab="ads" aria-selected="true">Ad drafts</button>
          <button type="button" role="tab" id="camp-tab-aidm" aria-controls="camp-pane-aidm" data-camp-tab="aidm" aria-selected="false" tabindex="-1">DM drafts</button>
          <button type="button" role="tab" id="camp-tab-mcp" aria-controls="camp-pane-mcp" data-camp-tab="mcp" aria-selected="false" tabindex="-1">Agents &amp; MCP</button>
        </div>
        <div id="camp-pane-ads" role="tabpanel" aria-labelledby="camp-tab-ads"></div>
        <div id="camp-pane-aidm" role="tabpanel" aria-labelledby="camp-tab-aidm" hidden></div>
        <div id="camp-pane-mcp" role="tabpanel" aria-labelledby="camp-tab-mcp" hidden></div>
      </div>
    `;

    sec.querySelector(".camp-modes")?.addEventListener("keydown", e => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      const tabs = [...e.currentTarget.querySelectorAll(':scope > button[role="tab"]:not([disabled]):not([hidden])')];
      const idx = tabs.indexOf(e.target.closest('button[role="tab"]'));
      if (idx < 0) return;
      e.preventDefault();
      const step = e.key === "ArrowRight" ? 1 : -1;
      const next = e.key === "Home" ? tabs[0] : e.key === "End" ? tabs.at(-1)
        : tabs[(idx + step + tabs.length) % tabs.length];
      // Extended tools attach their own click handlers and close their old panes there.
      if (next.getAttribute("aria-selected") !== "true") next.click();
      next.focus({ preventScroll: true });
      const strip = e.currentTarget;
      const { left, right } = next.getBoundingClientRect();
      const bounds = strip.getBoundingClientRect();
      const offset = left < bounds.left ? left - bounds.left : right > bounds.right ? right - bounds.right : 0;
      if (offset) strip.scrollBy({ left: offset, behavior: "instant" });
    });

    sec.addEventListener("click", async e => {
      const tab = e.target.closest("[data-camp-tab]");
      if (tab) {
        selectTab(tab.dataset.campTab);
        return;
      }
      const actBtn = e.target.closest("[data-camp-act]");
      if (actBtn) {
        const [id, act] = actBtn.dataset.campAct.split(":");
        const c = campaigns.find(x => x.id === id);
        if (!c || campaignEdit) return;
        if (act === "edit") {
          startCampaignEdit(c);
        } else if (act === "submit") {
          if (c.status !== "draft") return;
          saveCampaigns(campaigns.map(row => row === c ? { ...c, status: "pending_approval" } : row), "Draft marked for spend-cap review in this browser.");
        } else if (act === "return-draft") {
          if (!canReturnCampaignToDraft(c)) return;
          const entry = {row:c, previous:readCampaignFields()};
          if (saveCampaigns(campaigns.map(row => row === c ? { ...c, status: "draft" } : row),
            "Campaign returned to Draft. Edit it before marking it for review again.")) {
            restoreCampaignEntry(entry);
          }
        } else if (act === "approve") {
          const ok = typeof askConfirm === "function"
            ? await askConfirm(`Approve "${c.name}" on ${c.channel} with a daily cap of ${c.currency} ${c.dailyBudget}/day?\n\nThis only records your approval in this browser. This planner cannot launch ads or spend money.`, { safeDefault: true })
            : true;
          if (!ok) return;
          if (!campaigns.includes(c) || !["pending_approval", "paused"].includes(c.status)) return;
          saveCampaigns(campaigns.map(row => row === c ? { ...c, status: "approved", approvedAt: new Date().toISOString() } : row), "Spend cap recorded in this browser. Nothing was launched.");
        } else if (act === "pause") {
          if (c.status !== "approved") return;
          saveCampaigns(campaigns.map(row => row === c ? { ...c, status: "paused" } : row), "Local campaign plan paused.");
        } else if (act === "results") {
          const spendRaw = typeof askPrompt === "function" ? await askPrompt("Recorded spend (" + c.currency + "), leave blank if unknown", c.spend ?? "") : null;
          if (spendRaw === null) return;
          const spend = parseOptNonNeg(spendRaw);
          if (spend === undefined) return toast("Spend must be 0 or higher, or leave it blank");
          const clicksRaw = typeof askPrompt === "function" ? await askPrompt("Recorded clicks (leave blank if unknown)", c.clicks ?? "") : null;
          if (clicksRaw === null) return;
          const clicks = parseOptNonNeg(clicksRaw);
          if (clicks === undefined) return toast("Clicks must be 0 or higher, or leave it blank");
          const leadsRaw = typeof askPrompt === "function" ? await askPrompt("Recorded leads (leave blank if unknown)", c.leads ?? "") : null;
          if (leadsRaw === null) return;
          const leads = parseOptNonNeg(leadsRaw);
          if (leads === undefined) return toast("Leads must be 0 or higher, or leave it blank");
          if (!campaigns.includes(c)) return;
          saveCampaigns(campaigns.map(row => row === c ? { ...c, spend, clicks, leads } : row), "Campaign results saved in this browser.");
        } else if (act === "delete") {
          const ok = typeof askConfirm === "function"
            ? await askConfirm(`Delete campaign "${c.name}"?`, { safeDefault: true })
            : true;
          if (!ok) return;
          if (!campaigns.includes(c)) return;
          saveCampaigns(campaigns.filter(row => row !== c), "Local campaign deleted.");
        }
        return;
      }
      const delFaq = e.target.closest("[data-faq-del]");
      if (delFaq) {
        if (!changeAiConfig(() => {
          syncAiConfigFromForm();
          syncFlowFromForm();
          syncLlmFromForm();
          aiConfig.faqs = (aiConfig.faqs || []).filter(f => f.id !== delFaq.dataset.faqDel);
        })) return;
        renderAiDmPane(); toast("FAQ entry removed");
        return;
      }
      const selectFlowBtn = e.target.closest("[data-flow-select]");
      if (selectFlowBtn) {
        if (aiConfig.activeFlowId === selectFlowBtn.dataset.flowSelect) return;
        if (!changeAiConfig(() => {
          syncAiConfigFromForm();
          syncFlowFromForm();
          syncLlmFromForm();
          aiConfig.activeFlowId = selectFlowBtn.dataset.flowSelect;
        })) return;
        flowSim = createFreshSim(aiConfig.activeFlowId);
        renderAiDmPane();
        return;
      }
      const filterBtn = e.target.closest("[data-mcp-filter]");
      if (filterBtn) {
        mcpFilter = filterBtn.dataset.mcpFilter || "all";
        paintMcpCards();
        return;
      }
      const copyBtn = e.target.closest("[data-mcp-copy]");
      if (copyBtn) {
        const [clientId, variant] = String(copyBtn.dataset.mcpCopy || "").split(":");
        const client = buildMcpClients().find(c => c.id === clientId);
        if (!client?.snippet) return;
        const payload = variant === "cli" && client.cliSnippet ? client.cliSnippet : client.snippet;
        copyMcpSnippet(payload, copyBtn, variant === "cli" ? "CLI command copied" : `${client.title} config copied`);
      }
    });
  }

  function renderAdsPane() {
    const pane = $("camp-pane-ads");
    if (!pane) return;
    const total = campaigns.length;
    const pending = campaigns.filter(c => c.status === "pending_approval").length;
    const approved = campaigns.filter(c => c.status === "approved").length;
    const totalLeads = campaigns.reduce((acc, c) => acc + (Number.isFinite(c.leads) ? c.leads : 0), 0);
    const hasLeads = campaigns.some(c => Number.isFinite(c.leads));
    const funnels = window.OmniSites ? window.OmniSites.listProjects() : [];

    pane.innerHTML = `
      <div class="hintline camp-local-scope"><b>Planning only:</b> No ad accounts connect. No ads run and no money is spent.</div>
      <p class="hintline" id="campaign-save-status" role="status" aria-live="polite"></p>
      <div class="mod-split mb4">
        <form class="mod-card" id="camp-create-form" novalidate>
          <div class="mod-card-head"><h2 id="campaign-form-title">New ad campaign draft</h2></div>
          <div class="mod-form-grid">
            <div><label class="flabel" for="cm-name">Campaign name</label><input id="cm-name" placeholder="Q1 agency lead offer" required></div>
            <div><label class="flabel" for="cm-channel">Ad channel</label>
              <select id="cm-channel"><option>Meta Ads (IG &amp; FB)</option><option>TikTok Ads</option><option>LinkedIn Ads</option><option>Google Search Ads</option><option>Multi-Channel</option></select>
            </div>
            <div><label class="flabel" for="cm-objective">Objective</label>
              <select id="cm-objective"><option>Lead Generation</option><option>Website Traffic</option><option>Brand Awareness</option><option>Conversions</option></select>
            </div>
            <div><label class="flabel" for="cm-funnel">Linked site or funnel</label>
              <select id="cm-funnel"><option value="">No linked site or funnel</option>${funnels.map(f => `<option value="${escH(f.id)}">${escH(f.name)} (${escH(f.kind)})</option>`).join("")}</select>
            </div>
            <div><label class="flabel" for="cm-currency">Currency</label>
              <select id="cm-currency"><option>USD</option><option>PKR</option><option>AED</option><option>GBP</option><option>EUR</option></select>
            </div>
            <div><label class="flabel" for="cm-budget">Daily budget cap</label><input id="cm-budget" inputmode="numeric" type="number" min="1" step="1" placeholder="25" required></div>
          </div>
          <div class="field mt3" id="campaign-external-destination">
            <label class="flabel" for="cm-destination">External landing page <span class="meta-text">(optional)</span></label>
            <input id="cm-destination" type="url" inputmode="url" maxlength="2048" placeholder="https://example.com/offer" aria-describedby="campaign-destination-error">
            <div id="campaign-destination-error" class="field-error" role="alert" hidden></div>
          </div>
          <div class="field mt3"><label class="flabel" for="cm-audience">Target audience</label><input id="cm-audience" placeholder="E-commerce and tech founders, 24–45, English"></div>
          <div class="field"><label class="flabel" for="cm-headline">Ad headline</label><input id="cm-headline" placeholder="Get 12 reels edited every month"></div>
          <div class="field"><label class="flabel" for="cm-copy">Main ad copy</label><textarea id="cm-copy" placeholder="Clear hook, proof, and next step"></textarea></div>
          <div class="row">
            <select id="cm-cta" class="sel-auto" aria-label="Call to action"><option>Learn more</option><option>Book now</option><option>Get offer</option><option>Send message</option><option>Sign up</option></select>
            <button type="button" class="ghost" id="campaign-cancel-edit" hidden>Cancel edit</button>
            <button type="submit" class="btn" id="campaign-primary">Save campaign draft</button>
          </div>
        </form>
        <div class="mod-card">
          <div class="mod-card-head"><h2>Ad preview</h2></div>
          <div id="camp-ad-preview"></div>
        </div>
      </div>
      <div class="mod-kpi-strip">
        <div class="mod-kpi"><div class="mod-kpi-val">${total}</div><div class="mod-kpi-lbl">Campaigns</div></div>
        <div class="mod-kpi"><div class="mod-kpi-val">${pending}</div><div class="mod-kpi-lbl">Waiting for approval</div></div>
        <div class="mod-kpi"><div class="mod-kpi-val">${approved}</div><div class="mod-kpi-lbl">Approved locally</div></div>
        <div class="mod-kpi"><div class="mod-kpi-val">${hasLeads ? totalLeads : "—"}</div><div class="mod-kpi-lbl">Recorded leads</div></div>
      </div>
      <div class="mod-card">
        <div class="mod-card-head"><h2 id="camp-results-title">Campaign list &amp; results</h2><span class="resultcount">${total} campaign${total === 1 ? "" : "s"}</span></div>
        <div class="list">
          ${campaigns.length ? campaigns.map(c => {
            const st = STATUS_META[c.status] || STATUS_META.draft;
            const cpl = Number.isFinite(c.spend) && Number.isFinite(c.leads) && c.leads > 0 ? (c.spend / c.leads).toFixed(2) : "—";
            const destination = c.funnelId ? (c.funnelName || "Linked project") :
              (validCampaignUrl(c.destinationUrl) || "Not set");
            return `<div class="item"><div class="main">
              <div class="meta"><b>${escH(c.name)}</b><span class="mod-badge ${st.cls}">${escH(st.label)}</span><span class="mod-badge accent">${escH(c.channel)}</span><span>${escH(c.currency)} ${escH(c.dailyBudget)}/day</span></div>
              <div class="text mt2">${escH(c.headline || c.copy)}</div>
              <div class="desc mt2">Objective: ${escH(c.objective)}${c.audience ? " · Audience: " + escH(c.audience) : ""}</div>
              <div class="desc mt2 campaign-target">Destination: ${escH(destination)}</div>
              <div class="desc mt2">Spend: ${Number.isFinite(c.spend) ? escH(c.currency + " " + c.spend) : "—"} · Clicks: ${Number.isFinite(c.clicks) ? c.clicks : "—"} · Leads: ${Number.isFinite(c.leads) ? c.leads : "—"} · CPL: ${cpl === "—" ? "—" : escH(c.currency + " " + cpl)}</div>
            </div><div class="acts">
              ${c.status === "draft" ? `<button type="button" class="ghost small" data-camp-act="${escH(c.id)}:edit">Edit draft</button>
              <button type="button" class="ghost small" data-camp-act="${escH(c.id)}:submit">Mark for review</button>` : ""}
              ${canReturnCampaignToDraft(c) ? `<button type="button" class="ghost small" data-camp-act="${escH(c.id)}:return-draft">Return to draft</button>` : ""}
              ${c.status === "pending_approval" || c.status === "paused" ? `<button type="button" class="btn" data-camp-act="${escH(c.id)}:approve">Record local approval</button>` : ""}
              ${c.status === "approved" ? `<button type="button" class="ghost small" data-camp-act="${escH(c.id)}:pause">Pause</button>` : ""}
              <button type="button" class="plain" data-camp-act="${escH(c.id)}:results">Record results</button>
              <button type="button" class="plain" data-camp-act="${escH(c.id)}:delete">Delete</button>
            </div></div>`;
          }).join("") : '<div class="empty"><b>No campaigns yet.</b> Create a draft above, check the preview, and record a local spend cap.</div>'}
        </div>
      </div>
    `;

    window.OmniTasks?.mount("campaigns");
    const taskLinks = pane.querySelector(".task-links");
    if (taskLinks) pane.querySelector(".mod-split")?.after(taskLinks);
    paintAdPreview();
    ["cm-channel", "cm-headline", "cm-copy", "cm-cta", "cm-budget", "cm-currency", "cm-funnel"].forEach(id => {
      $(id)?.addEventListener("input", paintAdPreview);
      $(id)?.addEventListener("change", paintAdPreview);
    });
    const destinationInput = $("cm-destination");
    const destinationError = $("campaign-destination-error");
    const clearDestinationError = () => {
      destinationInput.removeAttribute("aria-invalid");
      destinationError.textContent = "";
      destinationError.hidden = true;
    };
    destinationInput.addEventListener("input", () => { clearDestinationError(); paintAdPreview(); });
    $("cm-funnel").addEventListener("change", clearDestinationError);
    $("campaign-cancel-edit").addEventListener("click", () => {
      if (!campaignEdit) return;
      const edit = campaignEdit;
      campaignEdit = null;
      renderAdsPane();
      restoreCampaignEntry(edit);
    });
    $("camp-create-form").addEventListener("submit", e => {
      e.preventDefault();
      const name = $("cm-name").value.trim();
      const budget = Number($("cm-budget").value);
      if (!name) { $("cm-name").focus(); return toast("Enter a campaign name first"); }
      if (!Number.isFinite(budget) || budget <= 0) { $("cm-budget").focus(); return toast("Enter a daily budget cap above 0"); }
      const funnelSel = $("cm-funnel");
      if (funnelSel.selectedOptions[0]?.dataset.missing) {
        funnelSel.focus();
        return toast("Choose an available project or remove the missing link.");
      }
      const funnelName = funnelSel.value ? funnelSel.selectedOptions[0].textContent : "";
      const rawDestination = funnelSel.value ? "" : destinationInput.value.trim();
      const destinationUrl = validCampaignUrl(rawDestination);
      if (rawDestination && !destinationUrl) {
        destinationInput.setAttribute("aria-invalid", "true");
        destinationError.hidden = false;
        destinationError.textContent = "Enter an HTTPS URL without a username or password, or leave this blank.";
        destinationInput.focus();
        return;
      }
      const fields = {
        name,
        channel: $("cm-channel").value,
        objective: $("cm-objective").value,
        funnelId: funnelSel.value,
        funnelName,
        destinationUrl,
        currency: $("cm-currency").value,
        dailyBudget: budget,
        audience: $("cm-audience").value.trim(),
        headline: $("cm-headline").value.trim(),
        copy: $("cm-copy").value.trim(),
        cta: $("cm-cta").value
      };
      const editing = campaignEdit?.row;
      if (editing) {
        if (editing.status !== "draft" || !campaigns.includes(editing)) {
          $("campaign-save-status").textContent = "This draft changed. Reload Campaigns before editing again.";
          return;
        }
        if (Number.isFinite(editing.spend)) fields.currency = editing.currency;
        saveCampaigns(campaigns.map(row => row === editing ? {...row,...fields} : row),
          "Campaign draft updated in this browser.");
        return;
      }
      const draft = {
        ...fields, id: uid("cmp"), status: "draft",
        spend: null, clicks: null, leads: null,
        createdAt: new Date().toISOString()
      };
      saveCampaigns([draft, ...campaigns], "Campaign draft saved in this browser.");
    });
  }

  function simStatusMeta(status) {
    if (status === "opted_out") return { label: "Blocked · Do-Not-Contact", cls: "danger" };
    if (status === "escalated") return { label: "Handoff preview", cls: "warn" };
    if (status === "lead_captured") return { label: "Lead capture preview", cls: "ok" };
    if (status === "awaiting_lead") return { label: "Waiting for contact info", cls: "accent" };
    if (status === "active") return { label: "Draft active", cls: "ok" };
    return { label: "Ready · Local test", cls: "" };
  }

  function paintFlowSim() {
    const threadEl = $("flow-sim-thread");
    const statusEl = $("flow-sim-status-badge");
    if (!threadEl) return;

    const meta = simStatusMeta(flowSim.status);
    if (statusEl) {
      statusEl.className = "mod-badge " + meta.cls;
      statusEl.textContent = meta.label;
    }

    if (!flowSim.events.length) {
      const flow = getActiveFlow();
      const firstKey = splitList(flow.keywords)[0]?.toUpperCase() || "PRICE";
      threadEl.innerHTML = `<li class="desc"><b>No turns tested yet.</b> Try the 3-step sequence above (trigger "${escH(firstKey)}", share an email or phone, then test STOP or escalation), or type any message below. Nothing is sent to a social account or saved to Contacts.</li>`;
      return;
    }

    threadEl.innerHTML = flowSim.events.map(ev => `
      <li>
        <div class="mod-timeline-meta">
          <b>${escH(ev.actor)}</b>
          ${ev.channel ? ` · ${escH(ev.channel)}` : ""}
          ${ev.turn ? ` · Turn ${ev.turn}` : ""}
          ${ev.badge ? ` <span class="mod-badge ${escH(ev.badgeCls || "")}">${escH(ev.badge)}</span>` : ""}
        </div>
        ${ev.reason ? `<div class="desc mt2">${escH(ev.reason)}</div>` : ""}
        ${ev.publicReply ? `<div class="sandbox-reply-text"><b>Public comment reply draft:</b> ${escH(ev.publicReply)}</div>` : ""}
        ${ev.text ? `<div class="sandbox-reply-text">${escH(ev.text)}</div>` : ""}
      </li>
    `).join("");
  }

  function paintProviderFieldVisibility() {
    const mode = $("ai-llm-provider")?.value || aiConfig.llm?.provider || "local";
    const toggle = (id, show) => { const el = $(id); if (el) el.hidden = !show; };
    toggle("ai-llm-local-fields", mode === "local");
    toggle("ai-llm-ollama-fields", mode === "ollama");
    const badge = $("ai-llm-mode-badge");
    if (badge) badge.textContent = LLM_PROVIDERS[mode]?.short || "Local rules";
  }

  function paintPublicReplyHint() {
    const hint = $("flow-public-hint");
    const ch = $("flow-channel")?.value || getActiveFlow().channel;
    if (!hint) return;
    hint.textContent = COMMENT_CHANNELS.has(ch)
      ? "Optional public reply drafted under the comment before starting a private DM"
      : "Direct message channel selected, so the public comment reply is skipped";
  }

  function renderAiDmPane() {
    const pane = $("camp-pane-aidm");
    if (!pane) return;
    const flow = getActiveFlow();
    const llm = aiConfig.llm || defaultLlmConfig();
    const firstKw = splitList(flow.keywords)[0]?.toUpperCase() || "PRICE";
    const optListPreview = getOptOutList().slice(0, 6).map(w => w.toUpperCase()).join(", ");
    const escListPreview = getEscalateList().slice(0, 6).join(", ");

    pane.innerHTML = `
      <div class="mod-notice"><b>Consent, disclosure &amp; voice status:</b> This browser previews AI DM and Comment-to-DM flows. It does not receive or send messages. Opt-out words stop replies before any action or model call, and escalation words pause automation for a human teammate. <b>Voice notes and audio call agents remain paused and on hold per owner request.</b></div>

      <p class="hintline" id="dm-save-status" role="status" aria-live="polite"></p>
      <div class="mod-split mb4">
        <form class="mod-card" id="flow-builder-form" novalidate>
          <div class="mod-card-head">
            <div>
              <h2>Comment-to-DM flow builder</h2>
              <p class="hintline">Local draft flow. Nothing connects to social accounts or sends messages</p>
            </div>
          </div>

          <div class="row mb3" role="group" aria-label="Starter flow templates">
            ${(aiConfig.flows || []).map(f => `
              <button type="button" class="ghost small" data-flow-select="${escH(f.id)}" aria-pressed="${f.id === flow.id ? "true" : "false"}">${escH(f.name)}</button>
            `).join("")}
            <button type="button" class="plain" id="flow-new-btn">New flow</button>
          </div>

          <div class="flow-builder">
            <div class="flow-step is-trigger" data-step="trigger">
              <div class="meta">
                <h3>Step 1 · Trigger</h3>
                <span class="mod-badge">${escH(flow.channel)}</span>
              </div>
              <div class="mod-form-grid">
                <div>
                  <label class="flabel" for="flow-name">Flow name</label>
                  <input id="flow-name" value="${escH(flow.name)}" placeholder="Pricing Comment-to-DM">
                </div>
                <div>
                  <label class="flabel" for="flow-channel">Channel</label>
                  <select id="flow-channel">
                    ${FLOW_CHANNELS.map(c => `<option value="${escH(c)}"${flow.channel === c ? " selected" : ""}>${escH(c)}</option>`).join("")}
                  </select>
                </div>
                <div>
                  <label class="flabel" for="flow-keywords">Trigger words (comma-separated)</label>
                  <input id="flow-keywords" value="${escH(flow.keywords)}" placeholder="PRICE, GUIDE, INFO">
                </div>
                <div>
                  <label class="flabel" for="flow-utm">UTM campaign tag</label>
                  <input id="flow-utm" value="${escH(flow.utmCampaign)}" placeholder="ig-pricing-comment-dm">
                </div>
              </div>
              <div class="field">
                <label class="flabel" for="flow-campaign-link">Linked ad campaign (optional)</label>
                <select id="flow-campaign-link">
                  <option value="">None (use flow UTM tag)</option>
                  ${campaigns.map(c => `<option value="${escH(c.id)}"${flow.linkedCampaignId === c.id ? " selected" : ""}>${escH(c.name)} (${escH(c.channel)})</option>`).join("")}
                </select>
              </div>
            </div>

            <div class="flow-connector" aria-hidden="true"><span>Runs safety check first on every message</span></div>

            <div class="flow-step is-safety is-locked" data-step="safety">
              <div class="meta">
                <h3>Step 2 · Safety check</h3>
                <span class="mod-badge warn">Always first</span>
              </div>
              <p class="desc"><b>Opt-out:</b> ${escH(optListPreview)} blocks replies in the test thread. Contacts do not change.</p>
              <p class="desc"><b>Human handoff:</b> ${escH(escListPreview)} pauses the test thread and shows who would take over.</p>
              <div class="field">
                <label class="flabel" for="flow-assignee">Escalation assignee</label>
                <input id="flow-assignee" value="${escH(flow.assignee)}" placeholder="Sales team or teammate name">
              </div>
              <p class="hintline">Safety rules always run before any reply or model call. This step can't be moved or skipped</p>
            </div>

            <div class="flow-connector" aria-hidden="true"><span>Safe messages move to the draft reply</span></div>

            <div class="flow-step is-action" data-step="actions">
              <div class="meta">
                <h3>Step 3 · Draft reply</h3>
                <span class="mod-badge ok">Draft-first</span>
              </div>
              <div class="field">
                <label class="flabel" for="flow-public-reply">Optional public comment reply</label>
                <input id="flow-public-reply" value="${escH(flow.publicReply)}" placeholder="Sent the details to your inbox">
                <p class="hintline" id="flow-public-hint"></p>
              </div>
              <div class="field">
                <label class="flabel" for="flow-dm-message">Private DM draft</label>
                <textarea id="flow-dm-message" placeholder="Write the private DM reply to draft when the trigger matches">${escH(flow.dmMessage)}</textarea>
              </div>
              <div class="row">
                <label class="copy-pick-row">
                  <input type="checkbox" class="copy-pick" id="flow-capture-enabled"${flow.captureLead ? " checked" : ""}>
                  <span>Ask for contact info in the draft</span>
                </label>
              </div>
              <div class="mod-form-grid">
                <div>
                  <label class="flabel" for="flow-lead-prompt">Lead capture prompt</label>
                  <input id="flow-lead-prompt" value="${escH(flow.leadPrompt)}" placeholder="Reply with your email or phone number">
                </div>
                <div>
                  <label class="flabel" for="flow-lead-tag">Contact tag</label>
                  <input id="flow-lead-tag" value="${escH(flow.leadTag)}" placeholder="pricing-flow">
                </div>
              </div>
            </div>
          </div>

          <div class="row mt4">
            <button type="submit" class="btn">Save flow draft</button>
            <button type="button" class="ghost small" id="flow-reset-starters">Reset starter flows</button>
            ${(aiConfig.flows || []).length > 1 ? '<button type="button" class="plain" id="flow-delete-btn">Delete flow</button>' : ""}
          </div>
        </form>

        <div class="mod-card">
          <div class="mod-card-head">
            <div>
              <h2>Multi-turn flow test</h2>
              <p class="hintline">Test a trigger, contact details, and STOP or escalation. The test does not change Contacts or send messages.</p>
            </div>
            <span class="mod-badge" id="flow-sim-status-badge">Ready · Local test</span>
          </div>

          <div class="mod-form-grid">
            <div>
              <label class="flabel" for="flow-sim-handle">Test contact handle</label>
              <input id="flow-sim-handle" value="${escH(flowSim.handle)}" placeholder="@nadia.studio">
            </div>
            <div class="row row-end">
              <button type="button" class="ghost small" id="flow-sim-reset">Reset thread</button>
            </div>
          </div>

          <div class="row mt3" aria-label="Quick flow and playbook test steps">
            <button type="button" class="ghost small" id="flow-sim-t1">1. Trigger "${escH(firstKw)}"</button>
            <button type="button" class="ghost small" id="flow-sim-t2">2. Share email &amp; phone</button>
            <button type="button" class="ghost small" id="flow-sim-faq">FAQ pricing test</button>
            <button type="button" class="ghost small" id="flow-sim-t3-stop">3a. Send STOP</button>
            <button type="button" class="ghost small" id="flow-sim-t3-esc">3b. Escalate urgent</button>
          </div>


          <ul class="mod-timeline" id="flow-sim-thread" role="region" aria-live="polite" aria-label="Multi-turn test transcript"></ul>

          <form class="mt3" id="flow-sim-form">
            <label class="flabel" for="flow-sim-input">Next test customer message</label>
            <div class="row">
              <input id="flow-sim-input" class="flex1" placeholder="Type a comment, email, STOP, or refund request">
              <button type="submit" class="btn">Send turn</button>
            </div>
          </form>
        </div>
      </div>

      <div class="ai-provider-panel">
        <div class="mod-card-head">
          <div>
            <h2>Optional free LLM drafting</h2>
            <p class="hintline">Draft with built-in rules or Ollama on this computer. Both are optional for drafting.</p>
          </div>
          <span class="mod-badge" id="ai-llm-mode-badge">${escH(LLM_PROVIDERS[llm.provider]?.short || "Local rules")}</span>
        </div>

        <form id="ai-llm-form" novalidate>
          <div class="mod-form-grid">
            <div>
              <label class="flabel" for="ai-llm-provider">Drafting engine</label>
              <select id="ai-llm-provider">
                ${Object.entries(LLM_PROVIDERS).map(([k, v]) => `<option value="${escH(k)}"${llm.provider === k ? " selected" : ""}${v.requiresServer ? " disabled" : ""}>${escH(v.label)}</option>`).join("")}
              </select>
            </div>
          </div>

          <div id="ai-llm-local-fields" class="mt3"${llm.provider === "local" ? "" : " hidden"}>
            <p class="desc">Uses only your built-in rules and approved FAQs. Makes no network requests and needs no API key.</p>
          </div>

          <div id="ai-llm-ollama-fields" class="mod-form-grid mt3"${llm.provider === "ollama" ? "" : " hidden"}>
            <div>
              <label class="flabel" for="ai-ollama-url">Ollama base URL</label>
              <input id="ai-ollama-url" type="url" value="${escH(llm.ollamaUrl)}" placeholder="http://localhost:11434/v1">
            </div>
            <div>
              <label class="flabel" for="ai-ollama-model">Ollama model</label>
              <input id="ai-ollama-model" value="${escH(llm.ollamaModel)}" placeholder="llama3.2:3b">
            </div>
          </div>

          <p class="desc mt3">Groq and Cloudflare Workers AI are unavailable until server-side setup is added. Do not paste API keys into the browser.</p>
          ${legacyCredentialCleanupFailed ? '<p class="desc mt3" role="status">This browser blocked clearing old key storage. Clear saved site data or revoke the old provider key.</p>' : ""}
          <div class="row mt3">
            <button type="submit" class="btn" id="ai-llm-save">Save provider settings</button>
            <button type="button" class="ghost small" id="ai-llm-test">Test draft</button>
          </div>
        </form>

        <div id="ai-llm-status" role="region" aria-live="polite" aria-label="LLM provider test result"></div>

        <div class="ai-privacy-note">
          <b>Privacy and safety:</b> Keep customer details out of prompts you do not need to send. Built-in rules make no model requests; Ollama sends inputs only to the local service you select. Opt-out and human-escalation messages skip both.
        </div>
      </div>

      <form class="mod-card" id="ai-config-form">
          <div class="mod-card-head">
            <div><h2>DM playbook &amp; safety rules</h2><p class="hintline">All opt-out, escalation, and FAQ rules below run live inside the Multi-turn flow test above.</p></div>
          </div>
          <div class="mod-form-grid">
            <div><label class="flabel" for="ai-channel">Channel</label>
              <select id="ai-channel">${["Instagram DM", "WhatsApp Business", "Facebook Messenger", "LinkedIn DM"].map(c => `<option${aiConfig.channel === c ? " selected" : ""}>${escH(c)}</option>`).join("")}</select>
            </div>
            <div><label class="flabel" for="ai-mode">Automation boundary</label>
              <select id="ai-mode">
                <option value="suggest"${aiConfig.mode === "suggest" ? " selected" : ""}>Suggest drafts only</option>
                <option value="guarded"${aiConfig.mode === "guarded" ? " selected" : ""}>Guarded auto-draft</option>
              </select>
            </div>
          </div>
          <div class="field mt3"><label class="flabel" for="ai-tone">Voice &amp; tone</label><input id="ai-tone" value="${escH(aiConfig.tone)}"></div>
          <div class="field"><label class="flabel" for="ai-disclosure">AI disclosure footer</label><input id="ai-disclosure" value="${escH(aiConfig.disclosure)}"></div>
          <div class="field"><label class="flabel" for="ai-optout">Opt-out words (comma-separated)</label><input id="ai-optout" value="${escH(aiConfig.optOutWords)}"></div>
          <div class="field"><label class="flabel" for="ai-escalate">Human escalation words (comma-separated)</label><input id="ai-escalate" value="${escH(aiConfig.escalateWords)}"></div>
          <button type="submit" class="btn">Save playbook</button>
          <h3 class="sectitle">Approved FAQs (${(aiConfig.faqs || []).length})</h3>
          <div class="list mb4">
            ${(aiConfig.faqs || []).map(f => `<div class="item"><div class="main"><div class="meta"><b>Keywords: ${escH(f.keywords)}</b></div><div class="desc mt2">${escH(f.answer)}</div></div><div class="acts"><button type="button" class="plain" data-faq-del="${escH(f.id)}">Remove</button></div></div>`).join("")}
          </div>
          <div class="mod-form-grid">
            <div><label class="flabel" for="ai-faq-keys">New FAQ keywords</label><input id="ai-faq-keys" placeholder="portfolio, samples, work"></div>
            <div><label class="flabel" for="ai-faq-ans">Approved reply</label><input id="ai-faq-ans" placeholder="Here are our latest case studies"></div>
          </div>
          <button type="button" class="ghost small mt3" id="ai-add-faq">Add FAQ entry</button>
      </form>
    `;

    paintPublicReplyHint();
    paintProviderFieldVisibility();
    paintFlowSim();

    // ---- Flow Builder listeners ----
    $("flow-channel")?.addEventListener("change", () => {
      syncFlowFromForm();
      paintPublicReplyHint();
    });

    $("flow-builder-form")?.addEventListener("submit", e => {
      e.preventDefault();
      syncAiConfigFromForm();
      syncFlowFromForm();
      syncLlmFromForm();
      if (!saveAiConfig()) return;
      renderAiDmPane();
      toast("Flow draft saved");
    });

    $("flow-new-btn")?.addEventListener("click", () => {
      if (aiConfig.flows.length >= FLOW_LIMIT) {
        reportAiSaveFailure("Flow limit reached. You can edit existing drafts or remove one to make room.");
        return;
      }
      const created = normalizeFlow({
        id: uid("flow"),
        name: "Custom Flow " + ((aiConfig.flows?.length || 0) + 1),
        channel: "Instagram Comment",
        keywords: "INFO, DETAILS",
        assignee: "Support owner",
        publicReply: "Sent the details to your inbox.",
        dmMessage: "Thanks for reaching out. Here's the summary you asked for.",
        captureLead: true,
        leadPrompt: "Share your email address if you'd like us to follow up.",
        leadTag: "custom-flow",
        utmCampaign: "ig-custom-flow"
      });
      if (!changeAiConfig(() => {
        syncAiConfigFromForm();
        syncFlowFromForm();
        syncLlmFromForm();
        aiConfig.flows.push(created);
        aiConfig.activeFlowId = created.id;
      })) return;
      flowSim = createFreshSim(created.id);
      renderAiDmPane();
      $("flow-name")?.focus();
      toast("New flow added");
    });

    $("flow-reset-starters")?.addEventListener("click", async () => {
      if (!await askConfirm("Restore the starter flows? This replaces all saved and custom flow drafts on this device.", {
        safeDefault: true, okLabel: "Restore starters"
      })) return;
      if (!changeAiConfig(() => {
        syncAiConfigFromForm();
        syncLlmFromForm();
        aiConfig.flows = defaultFlows();
        aiConfig.activeFlowId = aiConfig.flows[0].id;
      })) return;
      flowSim = createFreshSim(aiConfig.activeFlowId);
      renderAiDmPane();
      toast("Starter flows restored");
    });

    $("flow-delete-btn")?.addEventListener("click", async () => {
      if ((aiConfig.flows || []).length <= 1) return;
      const current = getActiveFlow();
      if (!await askConfirm(`Delete "${$("flow-name").value.trim() || current.name}" from local drafts?`, {
        safeDefault: true, okLabel: "Delete flow"
      })) return;
      if (getActiveFlow().id !== current.id) return;
      syncAiConfigFromForm();
      syncLlmFromForm();
      if (!changeAiConfig(() => {
        aiConfig.flows = aiConfig.flows.filter(f => f.id !== current.id);
        aiConfig.activeFlowId = aiConfig.flows[0].id;
      })) return;
      flowSim = createFreshSim(aiConfig.activeFlowId);
      renderAiDmPane();
      toast("Flow removed");
    });

    // ---- Multi-turn Flow Simulator ----
    $("flow-sim-reset")?.addEventListener("click", () => {
      const keepHandle = $("flow-sim-handle")?.value.trim() || "@nadia.studio";
      flowSim = createFreshSim(getActiveFlow().id);
      flowSim.handle = keepHandle;
      paintFlowSim();
      toast("Test thread cleared");
    });

    async function runFlowTurn(rawMessage) {
      const incoming = String(rawMessage || "").trim();
      if (!incoming) {
        $("flow-sim-input")?.focus();
        return toast("Type a test customer message first");
      }
      syncAiConfigFromForm();
      syncFlowFromForm();
      syncLlmFromForm();
      const flow = getActiveFlow();
      const handle = $("flow-sim-handle")?.value.trim() || "@nadia.studio";
      if (flowSim.handle.toLowerCase() !== handle.toLowerCase() || flowSim.flowId !== flow.id) {
        flowSim = createFreshSim(flow.id);
      }
      const run = flowSim;
      const reqId = ++simReqSeq;
      if (run.pendingDraft) {
        run.pendingDraft.reason = "Local draft preview. A newer test message superseded the model request.";
        run.pendingDraft = null;
      }
      flowSim.handle = handle;
      flowSim.flowId = flow.id;
      flowSim.turnCount += 1;
      const turn = flowSim.turnCount;
      const attr = resolveFlowAttribution(flow);

      flowSim.events.push({
        actor: handle,
        channel: turn === 1 ? flow.channel : "Private DM",
        turn,
        text: incoming
      });

      if (flowSim.status === "opted_out") {
        flowSim.events.push({
          actor: "Safety check",
          turn,
          badge: "Blocked · Do-Not-Contact",
          badgeCls: "danger",
          reason: "This test thread opted out. No reply was drafted and no model was called."
        });
        paintFlowSim();
        return;
      }

      if (flowSim.status === "escalated") {
        flowSim.events.push({
          actor: "Human handoff",
          turn,
          badge: "Automation paused",
          badgeCls: "warn",
          reason: `The test thread stays paused. It shows ${flowSim.assignedTo || flow.assignee} as the proposed assignee.`
        });
        paintFlowSim();
        return;
      }

      // Step 2: Deterministic safety gate ALWAYS runs first on every turn.
      const safety = checkSafetyGate(incoming, flow.assignee);
      if (safety?.outcome === "blocked_optout") {
        flowSim.status = "opted_out";
        flowSim.events.push({
          actor: "Step 2 · Safety check",
          turn,
          badge: "Test opt-out · No reply",
          badgeCls: "danger",
          reason: safety.reason
        });
        paintFlowSim();
        return;
      }

      if (safety?.outcome === "escalated") {
        flowSim.status = "escalated";
        flowSim.assignedTo = flow.assignee || "Support owner";
        flowSim.events.push({
          actor: "Step 2 · Safety check",
          turn,
          badge: `Handoff preview: ${flowSim.assignedTo}`,
          badgeCls: "warn",
          reason: safety.reason,
          text: safety.reply
        });
        paintFlowSim();
        return;
      }

      // Check for Lead Capture (email or phone) on follow-up turn.
      const lead = flow.captureLead && ["awaiting_lead", "lead_captured"].includes(flowSim.status)
        ? extractLeadContact(incoming) : {};
      if (lead.email || lead.phone) {
        if (lead.email) flowSim.capturedEmail = lead.email;
        if (lead.phone) flowSim.capturedPhone = lead.phone;
        flowSim.status = "lead_captured";
        const tags = dedupeList([
          flow.leadTag,
          "comment-to-dm",
          attr.utmCampaign ? "utm:" + attr.utmCampaign : ""
        ]);
        const capturedBits = [flowSim.capturedEmail, flowSim.capturedPhone].filter(Boolean).join(" · ");
        flowSim.events.push({
          actor: "Step 3 · Lead capture preview",
          channel: "Private DM",
          turn,
          badge: "Test lead · Not saved",
          badgeCls: "ok",
          reason: `Would capture ${capturedBits} with tags [${tags.join(", ")}] and UTM "${attr.utmSource} / ${attr.utmCampaign}". Contacts were not changed.`,
          text: appendDisclosure("Thanks for sharing your details. Reply STOP anytime to opt out.")
        });
        paintFlowSim();
        return;
      }

      // Step 1 Trigger Match -> Step 3 Action Chain.
      const triggerHit = splitList(flow.keywords).find(k => matchesTriggerWord(incoming, k));
      if (triggerHit) {
        const pub = COMMENT_CHANNELS.has(flow.channel) ? flow.publicReply : "";
        const dmParts = [flow.dmMessage];
        if (flow.captureLead && flow.leadPrompt) dmParts.push(flow.leadPrompt);
        const baseReply = appendDisclosure(dmParts.filter(Boolean).join("\n\n"));
        flowSim.status = flow.captureLead ? "awaiting_lead" : "active";

        const evObj = {
          actor: "Step 3 · Draft reply",
          channel: flow.channel,
          turn,
          badge: `Matched "${triggerHit.toUpperCase()}" · Local rules`,
          badgeCls: "ok",
          reason: `Passed safety check and matched "${triggerHit.toUpperCase()}". Draft only; nothing was sent.`,
          publicReply: pub,
          text: baseReply
        };
        flowSim.events.push(evObj);
        paintFlowSim();

        if ((aiConfig.llm?.provider || "local") === "ollama") {
          evObj.reason = "Passed safety check. Asking local Ollama for a draft...";
          run.pendingDraft = evObj;
          paintFlowSim();
          const draftRes = await requestProviderDraft({
            incoming,
            channel: flow.channel,
            contextNote: `Flow "${flow.name}" triggered by "${triggerHit}". Base message: ${flow.dmMessage}${flow.captureLead && flow.leadPrompt ? " Lead ask: " + flow.leadPrompt : ""}`,
            baseReply
          });
          if (reqId !== simReqSeq || flowSim !== run) return;
          run.pendingDraft = null;
          evObj.badge = draftRes.ok ? `Matched · ${draftRes.providerLabel}` : "Matched · Local fallback";
          evObj.reason = draftRes.reason;
          evObj.text = draftRes.reply;
          paintFlowSim();
        }
        return;
      }

      // General fallback using playbook FAQ matcher (post-safety).
      const fallbackRes = evaluateDmSandbox(incoming);
      flowSim.events.push({
        actor: "Playbook fallback",
        channel: flow.channel,
        turn,
        badge: fallbackRes.badge,
        badgeCls: fallbackRes.badgeCls,
        reason: fallbackRes.reason,
        text: fallbackRes.reply
      });
      paintFlowSim();
    }

    $("flow-sim-form")?.addEventListener("submit", e => {
      e.preventDefault();
      const val = $("flow-sim-input")?.value || "";
      if ($("flow-sim-input")) $("flow-sim-input").value = "";
      runFlowTurn(val);
    });

    $("flow-sim-t1")?.addEventListener("click", () => {
      syncFlowFromForm();
      const f = getActiveFlow();
      const kw = splitList(f.keywords)[0]?.toUpperCase() || "PRICE";
      runFlowTurn(`${kw} please, can you share details for our brand?`);
    });
    $("flow-sim-t2")?.addEventListener("click", () => {
      runFlowTurn("Sure, send it to qa@example.invalid or +1 555 010 0101");
    });
    $("flow-sim-faq")?.addEventListener("click", () => {
      runFlowTurn("Hi, what are your monthly pricing packages for reels?");
    });
    $("flow-sim-t3-stop")?.addEventListener("click", () => {
      runFlowTurn("STOP");
    });
    $("flow-sim-t3-esc")?.addEventListener("click", () => {
      runFlowTurn("I need a human right away, this is urgent");
    });

    // ---- BYO Free LLM Config listeners ----
    $("ai-llm-provider")?.addEventListener("change", () => {
      syncLlmFromForm();
      paintProviderFieldVisibility();
    });

    $("ai-llm-form")?.addEventListener("submit", e => {
      e.preventDefault();
      syncLlmFromForm();
      if (!saveAiConfig()) return;
      paintProviderFieldVisibility();
      toast("Provider settings saved in this browser");
    });

    $("ai-llm-test")?.addEventListener("click", async () => {
      syncAiConfigFromForm();
      syncFlowFromForm();
      syncLlmFromForm();
      paintProviderFieldVisibility();
      const statusBox = $("ai-llm-status");
      if (!statusBox) return;
      const reqId = ++providerTestSeq;
      const sampleMsg = $("flow-sim-input")?.value.trim() || "What are your monthly pricing packages for edited reels?";
      const baseEval = evaluateDmSandbox(sampleMsg);

      if (baseEval.outcome === "blocked_optout" || baseEval.outcome === "escalated") {
        statusBox.innerHTML = `
          <div class="sandbox-result">
            <div class="meta"><span class="mod-badge ${baseEval.badgeCls}">${escH(baseEval.badge)}</span><span class="meta-text">Model skipped</span></div>
            <p class="desc">${escH(baseEval.reason)}</p>
          </div>
        `;
        return;
      }

      const mode = aiConfig.llm?.provider || "local";
      statusBox.setAttribute("aria-busy", "true");
      statusBox.innerHTML = `<div class="sandbox-result"><p class="desc">Loading ${escH(LLM_PROVIDERS[mode]?.short || mode)} draft...</p></div>`;
      let res;
      try {
        res = await requestProviderDraft({
          incoming: sampleMsg,
          channel: aiConfig.channel,
          contextNote: "Playbook test sample",
          baseReply: baseEval.reply
        });
      } finally {
        statusBox.removeAttribute("aria-busy");
      }
      if (reqId !== providerTestSeq || $("ai-llm-status") !== statusBox) return;
      const badgeCls = res.ok && !res.fallback ? "ok" : "warn";
      const badgeText = res.ok && !res.fallback ? `${res.providerLabel} · Draft ready` : `${res.providerLabel} · Local fallback`;
      statusBox.innerHTML = `
        <div class="sandbox-result">
          <div class="meta"><span class="mod-badge ${badgeCls}">${escH(badgeText)}</span><span class="meta-text">Draft only · nothing sent</span></div>
          <p class="desc">${escH(res.reason)}</p>
          ${res.reply ? `<div class="mod-card"><b>Draft preview:</b><p class="sandbox-reply-text">${escH(res.reply)}</p></div>` : ""}
        </div>
      `;
    });

    // ---- Existing Playbook & Interactive DM Sandbox listeners (preserved 100%) ----
    $("ai-config-form").addEventListener("submit", e => {
      e.preventDefault();
      syncAiConfigFromForm();
      syncFlowFromForm();
      syncLlmFromForm();
      if (!saveAiConfig()) return;
      renderAiDmPane();
      toast("DM playbook saved");
    });

    $("ai-add-faq").addEventListener("click", () => {
      const k = $("ai-faq-keys").value.trim(), a = $("ai-faq-ans").value.trim();
      if (!k || !a) {
        (!k ? $("ai-faq-keys") : $("ai-faq-ans"))?.focus();
        return toast("Enter both keywords and an approved reply");
      }
      if (!changeAiConfig(() => {
        syncAiConfigFromForm();
        syncFlowFromForm();
        syncLlmFromForm();
        aiConfig.faqs.push({ id: uid("faq"), keywords: k, answer: a });
      })) return;
      renderAiDmPane(); toast("FAQ entry added");
    });
  }

  function getSafeMcpSettings() {
    const rawPath = String(mcpServerPath || "").trim().replace(/[\r\n]/g, "");
    const serverPath = rawPath || "backend/mcp-server.js";
    const rawId = String(mcpUserId || "").trim();
    const userId = /^\d+$/.test(rawId) && Number(rawId) >= 1 && Number(rawId) <= 1000000000 ? rawId : null;
    return { serverPath, userId };
  }

  function shellQuoteArg(val) {
    return /[^A-Za-z0-9_./:-]/.test(val) ? JSON.stringify(val) : val;
  }

  function buildMcpClients() {
    const { serverPath, userId } = getSafeMcpSettings();
    const stdioJson = JSON.stringify({
      mcpServers: {
        omnisocial: {
          command: "node",
          args: [serverPath],
          env: {
            OMNI_USER_ID: userId
          }
        }
      }
    }, null, 2);

    const typedStdioJson = JSON.stringify({
      mcpServers: {
        omnisocial: {
          type: "stdio",
          command: "node",
          args: [serverPath],
          env: {
            OMNI_USER_ID: userId
          }
        }
      }
    }, null, 2);

    const codexToml = [
      "[mcp_servers.omnisocial]",
      'command = "node"',
      `args = [${JSON.stringify(serverPath)}]`,
      "",
      "[mcp_servers.omnisocial.env]",
      `OMNI_USER_ID = ${JSON.stringify(userId)}`
    ].join("\n");

    const cliArg = shellQuoteArg(serverPath);
    const cliAndWebhookSnippet = [
      "# 1. List all 26 MCP tools over stdio",
      `printf '{"jsonrpc":"2.0","id":1,"method":"tools/list"}\\n' | OMNI_USER_ID=${userId} node ${cliArg}`,
      "",
      "# 2. Call your local or self-hosted API from n8n or Make (set env vars in your runner)",
      'curl -X POST "${OMNI_API_URL:-http://127.0.0.1:3000}/api/posts" \\',
      '  -H "Authorization: Bearer $OMNI_API_TOKEN" \\',
      '  -H "Content-Type: application/json" \\',
      '  -d \'{"platform":"Instagram","text":"Draft queued from automation","status":"draft"}\''
    ].join("\n");

    return [
      {
        id: "claude",
        filterLabel: "Claude",
        title: "Claude Desktop / Claude Code",
        badge: "Local stdio",
        badgeCls: "ok",
        target: "claude_desktop_config.json · claude mcp add",
        desc: "Connect Claude Desktop, Claude Code, or Claude Cowork straight to your local SQLite workspace over stdio JSON-RPC.",
        snippet: stdioJson,
        cliSnippet: `claude mcp add omnisocial -e OMNI_USER_ID=${userId} -- node ${cliArg}`,
        note: "Use the full file path to backend/mcp-server.js when configuring Claude Desktop outside the repo folder."
      },
      {
        id: "cursor",
        filterLabel: "Cursor",
        title: "Cursor",
        badge: "Local stdio",
        badgeCls: "ok",
        target: ".cursor/mcp.json",
        desc: "Add this file to your repo or user Cursor settings so Cursor can inspect posts, accounts, outreach, inbox items, and analytics.",
        snippet: typedStdioJson,
        note: "Matches the project's tracked mcp.json format and keeps tokens out of Git."
      },
      {
        id: "gemini",
        filterLabel: "Antigravity / Gemini",
        title: "Antigravity / Gemini",
        badge: "Local stdio",
        badgeCls: "ok",
        target: "mcp.json · ~/.gemini/settings.json",
        desc: "Register OmniSocial as a local stdio MCP server in Antigravity or Gemini CLI with zero external cloud relay.",
        snippet: typedStdioJson,
        note: "For a fresh local SQLite database with no registered account yet, run once with OMNI_CREATE_USER=1."
      },
      {
        id: "codex",
        filterLabel: "Codex / ChatGPT",
        title: "OpenAI Codex / ChatGPT",
        badge: "Local stdio (Codex CLI)",
        badgeCls: "accent",
        target: "~/.codex/config.toml",
        desc: "Codex CLI connects locally over stdio right now. The local stdio snippets do not connect web ChatGPT.",
        snippet: codexToml,
        note: "Zero paid relay or OmniSocial subscription required for local Codex usage."
      },
      {
        id: "cli",
        filterLabel: "CLI / n8n / Make",
        title: "CLI / n8n / Make Webhooks",
        badge: "CLI and REST",
        badgeCls: "warn",
        target: "Shell · n8n HTTP node · Make module",
        desc: "Smoke-test the local MCP server from your terminal, or trigger draft posts from n8n and Make using environment variables.",
        snippet: cliAndWebhookSnippet,
        note: "Store OMNI_API_TOKEN in n8n or Make credentials. Never hardcode real tokens in workflow exports."
      }
    ].map(client => userId ? client : { ...client, snippet: null, cliSnippet: null });
  }

  function copyMcpSnippet(text, btn, okMsg) {
    const done = () => {
      if (btn) {
        const orig = btn.dataset.origLabel || btn.textContent;
        btn.dataset.origLabel = orig;
        btn.textContent = "Copied";
        setTimeout(() => {
          if (btn.isConnected) btn.textContent = orig;
        }, 1600);
      }
      toast(okMsg || "Config copied");
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(text).then(done).catch(() => toast("Couldn't access clipboard. Copy the snippet above."));
    } else {
      toast("Clipboard unavailable. Select and copy the snippet above.");
    }
  }

  function paintMcpCards() {
    const filterWrap = $("mcp-filter-bar");
    const grid = $("mcp-hub-cards");
    if (!grid) return;
    const clients = buildMcpClients();
    const valid = getSafeMcpSettings().userId !== null;
    const idInput = $("mcp-userid-input");
    if (idInput) idInput.setAttribute("aria-invalid", String(!valid));
    const status = $("mcp-userid-status");
    if (status) status.textContent = valid ? "" : "Enter your local account ID (1 through 1,000,000,000) to show configuration.";
    if (filterWrap) {
      filterWrap.querySelectorAll("[data-mcp-filter]").forEach(btn => {
        const on = (btn.dataset.mcpFilter || "all") === mcpFilter;
        btn.setAttribute("aria-pressed", String(on));
      });
    }
    if (!valid) { grid.replaceChildren(); return; }
    const visible = mcpFilter === "all" ? clients : clients.filter(c => c.id === mcpFilter);
    grid.innerHTML = visible.map(c => `
      <article class="mcp-card" data-mcp-client="${escH(c.id)}">
        <div class="mcp-card-head">
          <div>
            <h3>${escH(c.title)}</h3>
            <div class="meta-text">${escH(c.target)}</div>
          </div>
          <span class="mod-badge ${escH(c.badgeCls)}">${escH(c.badge)}</span>
        </div>
        <p class="desc">${escH(c.desc)}</p>
        <pre class="mcp-snippet-box" tabindex="0" aria-label="${escH(c.title)} configuration snippet"><code>${escH(c.snippet)}</code></pre>
        <div class="mcp-card-foot">
          <div class="row">
            <button type="button" class="ghost small" data-mcp-copy="${escH(c.id)}:config">Copy config</button>
            ${c.cliSnippet ? `<button type="button" class="plain" data-mcp-copy="${escH(c.id)}:cli">Copy CLI</button>` : ""}
          </div>
          <p class="hintline">${escH(c.note)}</p>
        </div>
      </article>
    `).join("");
  }

  function renderMcpHubPane() {
    const pane = $("camp-pane-mcp");
    if (!pane) return;
    const clients = buildMcpClients();
    pane.innerHTML = `
      <div id="mcp-hub-root">
        <div class="mod-notice"><b>Built-in MCP server:</b> OmniSocial runs directly against <code>backend/mcp-server.js</code> (26 stdio &amp; Streamable HTTP JSON-RPC tools + 4 sandboxed <code>ui://</code> widgets) with zero paid subscription required. Every write passes through the Ed25519 Trust Gate and SHA-256 Evidence Ledger. <b>Voice notes and audio call agents remain paused and on hold per owner request.</b></div>

        <div class="mod-card mb4">
          <div class="mod-card-head">
            <div>
              <h2>AI Agents, MCP &amp; CLI Hub</h2>
              <p class="hintline">Copy ready-to-paste snippets for your agent client using placeholder environment variables only</p>
            </div>
          </div>

          <div class="mod-form-grid mcp-path-bar">
            <div>
              <label class="flabel" for="mcp-path-input">Local MCP script path</label>
              <input id="mcp-path-input" value="${escH(mcpServerPath)}" placeholder="backend/mcp-server.js" autocomplete="off" spellcheck="false">
            </div>
            <div>
              <label class="flabel" for="mcp-userid-input">OMNI_USER_ID (local account ID)</label>
              <input id="mcp-userid-input" aria-describedby="mcp-userid-status" value="${escH(mcpUserId)}" inputmode="numeric" placeholder="Enter account ID" autocomplete="off">
              <p class="hintline" id="mcp-userid-status" role="status"></p>
            </div>
          </div>

          <div class="mcp-filter-bar mt3" id="mcp-filter-bar" role="group" aria-label="Filter AI agent clients">
            <button type="button" class="ghost small" data-mcp-filter="all" aria-pressed="${mcpFilter === "all" ? "true" : "false"}">All clients (${clients.length})</button>
            ${clients.map(c => `<button type="button" class="ghost small" data-mcp-filter="${escH(c.id)}" aria-pressed="${mcpFilter === c.id ? "true" : "false"}">${escH(c.filterLabel)}</button>`).join("")}
          </div>
        </div>

        <div class="mcp-hub-grid" id="mcp-hub-cards"></div>

        <div class="mod-card mt4">
          <details class="mcp-tools-details">
            <summary>Built-in MCP tool catalog (${MCP_TOOLS.length} JSON-RPC tools shared by stdio &amp; Streamable HTTP)</summary>
            <p class="hintline mt2 mb3">Workspace permissions apply on every call: editors can only save draft or review posts, and list_connections never returns provider tokens.</p>
            <div class="mcp-tool-list">
              ${MCP_TOOLS.map(t => `
                <div class="mcp-tool-row">
                  <div class="mcp-tool-head">
                    <code>${escH(t.name)}</code>
                    <span class="mod-badge ${escH(t.cls)}">${escH(t.access)}</span>
                  </div>
                  <p class="desc">${escH(t.desc)}</p>
                </div>
              `).join("")}
            </div>
          </details>
        </div>
      </div>
    `;

    paintMcpCards();

    $("mcp-path-input")?.addEventListener("input", e => {
      mcpServerPath = e.target.value;
      paintMcpCards();
    });
    $("mcp-userid-input")?.addEventListener("input", e => {
      mcpUserId = e.target.value;
      paintMcpCards();
    });
  }

  function refreshOverviewGrowth() {
    // FLOW-MAP V-20: Overview stays focused on daily work; do not clone sidebar nav tiles into Overview.
    $("overview-growth-card")?.remove();
  }

  function updateNavAndOverview() {
    const navCount = $("nav-campaigns");
    if (navCount) navCount.textContent = campaigns.length ? String(campaigns.length) : "";
    refreshOverviewGrowth();
  }

  function render() {
    campaignEdit = null;
    mount();
    load();
    updateNavAndOverview();
    if (!$("camp-pane-ads")) return;
    $("camp-pane-ads").hidden = activeTab !== "ads";
    $("camp-pane-aidm").hidden = activeTab !== "aidm";
    if ($("camp-pane-mcp")) $("camp-pane-mcp").hidden = activeTab !== "mcp";
    renderAdsPane();
    if (activeTab === "aidm" || !$("ai-config-form")) renderAiDmPane();
    if (activeTab === "mcp" || !$("mcp-hub-root")) renderMcpHubPane();
  }

  window.OmniOverviewGrowth = { refresh: refreshOverviewGrowth };
  window.OmniCampaigns = { load, render, selectTab, checkSafetyGate, evaluateDmSandbox };
  render();
})();
