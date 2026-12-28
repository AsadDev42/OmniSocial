/* Ads & Campaigns: plan an ad, hand it over to the ad platform, follow its results, and keep the
   answers that "Reply with AI" uses. Nothing here launches an ad, spends money or sends a message. */
(() => {
  "use strict";
  const CAMP_KEY = "sm-campaigns";
  const X = window.OmniAdExtras; // a post as an ad, own lists, lead form, templates
  const CAMPAIGN_LIMIT = 200;
  let campaignSnapshot;
  const AI_KEY = "sm-ai-dm";
  const FLOW_LIMIT = 30;
  const ANSWER_LIMIT = 100;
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
      short: "Off"
    },
    ollama: {
      label: "Ollama on this computer (http://localhost:11434/v1)",
      short: "On"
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
    draft: { label: "Draft", cls: "", dot: "draft" },
    pending_approval: { label: "Waiting for approval", cls: "warn", dot: "review" },
    approved: { label: "Ready to launch", cls: "accent", dot: "ready" },
    running: { label: "Running", cls: "ok", dot: "posted" },
    paused: { label: "Paused", cls: "warn", dot: "" },
    finished: { label: "Finished", cls: "", dot: "" }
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

  const CAMP_TABS = ["ads", "live", "compare", "aidm"];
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
  let activeTab = "ads"; // ads | compare | aidm
  let openId = "", openView = "goal", openAd = "", shot = "feed", sheetOf = "", openScreen = "", editLog = "", landOther = false;
  let showNew = false, newDraft = {}, listFilter = "", listQuery = "", compareBy = "campaigns", range = "all";
  let editAnswer = "", tryText = "", tryReqSeq = 0, dmOpen = { flows: false, model: false };
  let pending = {}, pendingAds = {}, pendingTimer = 0, joined = false;
  let addBy = "type", dayBy = "spend", imp = null;
  let mcpFilter = "all";
  let mcpServerPath = "backend/mcp-server.js";
  let mcpUserId = "";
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
    if (!$("ai-tone")) return;
    const words = id => $(id).value.trim().replace(/\s*,?\s*\n\s*/g, ", ");
    aiConfig.tone = $("ai-tone").value.trim();
    aiConfig.disclosure = $("ai-disclosure").value.trim();
    aiConfig.optOutWords = words("ai-optout");
    aiConfig.escalateWords = words("ai-escalate");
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

  function load() {
    loadCampaigns();
    loadAi();
  }

  function loadAi() {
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
        reason: `Matched escalation word "${escHit}". The simulation pauses replies and shows ${who} as the assignee. Nobody was notified.`,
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
    return `${body}\n\n${disc}`;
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

  async function requestProviderDraft({ incoming, channel, contextNote, baseReply, reviewed = false }) {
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
        providerLabel: "Built-in rules",
        reason: "Drafted with built-in rules only. Nothing left this browser.",
        reply: baseReply
      };
    }

    const systemPrompt = [
      "You draft short, helpful, honest customer DM replies for OmniSocial.",
      "Never claim a human sent this manually, never invent pricing or guarantees, and keep replies under 60 words with zero exclamation marks.",
      aiConfig.tone ? "Tone: " + aiConfig.tone : "",
      appPrefs().ai?.brand === false ? "" : brandNote(),
      appPrefs().ai?.lang ? "Always write in " + appPrefs().ai.lang + "." : "Write in the language of the customer message.",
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
    let providerLabel = mode === "ollama" ? "Your AI model" : LLM_PROVIDERS[mode]?.short || mode;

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
        // A person reads and sends a reviewed reply, so the automated-draft line does not belong in it.
        reply: reviewed ? rawText.replace(/!+/g, ".") : appendDisclosure(rawText.replace(/!+/g, "."))
      };
    } catch {
      const hint = "Could not reach Ollama on this computer. Make sure it is running locally. Used a built-in rule draft instead.";
      return {
        ok: false,
        fallback: true,
        providerLabel,
        reason: hint,
        reply: baseReply
      };
    } finally {
      if (timer) clearTimeout(timer);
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

  /* ---------- Campaigns: what one record holds ---------- */
  const AD_LIMIT = 10;
  const LOG_LIMIT = 200;
  const PIC_CHARS = 90000;
  const CURRENCIES = ["USD", "PKR", "AED", "GBP", "EUR", "SAR", "INR", "CAD", "AUD"];
  const CTAS = ["Learn more", "Book now", "Get offer", "Send message", "Sign up", "Shop now", "Get quote", "Contact us", "Download", "Apply now"];
  const CHAT_APPS = ["WhatsApp", "Instagram", "Messenger"];
  const METRICS = ["spend", "impressions", "reach", "clicks", "leads", "sales"];

  /* one, more: what counts as a result. key: the number that holds it. enough: how many are needed before a verdict (our rule). */
  const GOALS = {
    leads: { label: "Get leads", hint: "People leave their name and number on your page", objective: "Lead Generation", one: "lead", more: "leads", key: "leads", enough: 10,
      path: [["ad", "Sees your ad"], ["page", "Opens your page"], ["leads", "Leaves name and number"], ["person", "You call back"]],
      ask: { meta: "Leads", tiktok: "Lead generation", google: "Leads", linkedin: "Lead generation" } },
    messages: { label: "Get messages", hint: "People open a chat with you", objective: "Messages", one: "chat", more: "chats", key: "leads", enough: 10,
      path: [["ad", "Sees your ad"], ["messages", "Opens the chat"], ["person", "You answer"], ["sales", "You agree the sale"]],
      ask: { meta: "Engagement", tiktok: "Lead generation", google: "Leads", linkedin: "Lead generation" } },
    traffic: { label: "Get visits", hint: "People open your page", objective: "Website Traffic", one: "click", more: "clicks", key: "clicks", enough: 100,
      path: [["ad", "Sees your ad"], ["traffic", "Taps the button"], ["page", "Looks around on your page"]],
      ask: { meta: "Traffic", tiktok: "Traffic", google: "Website traffic", linkedin: "Website visits" } },
    awareness: { label: "Get seen", hint: "More people know your name", objective: "Brand Awareness", one: "1,000 views", more: "thousand views", key: "impressions", enough: 10,
      path: [["ad", "Sees your ad"], ["awareness", "Sees it again"], ["person", "Remembers your name"]],
      ask: { meta: "Awareness", tiktok: "Reach", google: "Awareness", linkedin: "Brand awareness" } },
    sales: { label: "Get sales", hint: "People buy or book and pay", objective: "Conversions", one: "order", more: "orders", key: "leads", enough: 10,
      path: [["ad", "Sees your ad"], ["page", "Opens your page"], ["sales", "Buys or books"]],
      ask: { meta: "Sales", tiktok: "Sales", google: "Sales", linkedin: "Website conversions" } }
  };

  /* Limits, minimum budgets, review times and the order of the screens come from the help pages of Meta, Google,
     TikTok and LinkedIn. The platforms change them, so read them again before you change a number here. */
  const RULES_READ = "23 December 2026";
  const PLATFORMS = {
    meta: { label: "Meta", sub: "Facebook and Instagram", icon: "Facebook", channel: "Meta Ads (IG & FB)", manager: "Meta Ads Manager",
      url: "https://adsmanager.facebook.com/", copy: 150, headline: 27, words: ["Primary text", "Headline", "Button"], good: "Good for shops, services and anything you can show in a picture.",
      most: "Meta may spend 75% more on one day, but never more than 7 daily budgets in a week.", mostUrl: "https://www.facebook.com/business/help/190490051321426", over: 1.75,
      learn: 50, learnText: "Meta says an ad set usually needs about 50 results in a week to finish learning.", learnUrl: "https://www.facebook.com/business/help/112167992830700",
      review: "Meta reviews most ads within 24 hours.", rate: .01, idName: "Campaign ID or link" },
    tiktok: { label: "TikTok", sub: "TikTok feed", icon: "TikTok", channel: "TikTok Ads", manager: "TikTok Ads Manager",
      url: "https://ads.tiktok.com/", copy: 100, headline: 0, words: ["Ad text", "", "Button"], good: "Good when you can film yourself or your product. Needs a vertical video.", floor: 20,
      floorText: "TikTok asks for more than 20 US dollars a day for one ad group.", learn: 25, learnText: "TikTok says results usually settle after about 25 results or 7 days.", learnUrl: "https://ads.tiktok.com/resources/help/article/learning-phase",
      review: "TikTok reviews most ads within 24 hours.", rate: .01, idName: "Campaign ID or link" },
    google: { label: "Google", sub: "Search results", icon: "Google", channel: "Google Search Ads", manager: "Google Ads",
      url: "https://ads.google.com/", copy: 90, headline: 30, words: ["Description", "Headline", ""], good: "Good when people already search for what you sell. Text only, no picture.",
      most: "Google may spend double on one day, but never more than 30.4 daily budgets in a month.", mostUrl: "https://support.google.com/google-ads/answer/2375454", over: 2,
      learn: 0, learnText: "Google says learning takes no more than 7 days.", learnUrl: "https://support.google.com/google-ads/answer/13020501", review: "Google reviews most ads within one business day.", rate: .03, idName: "Campaign ID or link" },
    linkedin: { label: "LinkedIn", sub: "LinkedIn feed", icon: "LinkedIn", channel: "LinkedIn Ads", manager: "LinkedIn Campaign Manager",
      url: "https://www.linkedin.com/campaignmanager/", copy: 150, headline: 70, words: ["Introductory text", "Headline", "Button"], good: "Good for reaching people by job title or company.", floor: 10,
      floorText: "LinkedIn asks for at least 10 US dollars a day.", learn: 0, review: "LinkedIn checks every ad before it runs.", rate: .004, idName: "Campaign ID or link" }
  };
  const POST_PLATFORMS = ["Instagram", "Facebook Page", "TikTok", "LinkedIn Page"];

  /* What the owner needs once, before the first ad. Every link is a page of the platform itself. */
  const SETUP = {
    meta: [
      { id: "page", label: "A Facebook Page", why: "The ad runs in its name. Connect your Instagram account to it too.", act: "Create a Page", url: "https://www.facebook.com/pages/create", help: "https://www.facebook.com/business/help/473994396650734" },
      { id: "account", label: "An ad account", why: "This is where the ad is made and where it runs.", act: "Open Ads Manager", url: "https://adsmanager.facebook.com/", help: "https://www.facebook.com/business/help/407323696966570" },
      { id: "payment", label: "A payment method", why: "No ad starts without one.", act: "Add it", url: "https://business.facebook.com/billing_hub/payment_settings", help: "https://www.facebook.com/business/help/132073386867900" },
      { id: "tracking", label: "The Meta Pixel on your page", why: "It tells Meta which clicks became leads or sales. You can skip it for messages.", act: "Set it up", url: "https://business.facebook.com/events_manager2", help: "https://www.facebook.com/business/help/952192354843755", later: true },
      { id: "whatsapp", label: "WhatsApp connected to your Page", why: "Only for ads that open a WhatsApp chat.", act: "How to connect it", url: "https://www.facebook.com/business/help/1583303048513172", later: true }],
    tiktok: [
      { id: "page", label: "A TikTok account", why: "The ad runs in its name.", act: "Open TikTok", url: "https://www.tiktok.com/signup" },
      { id: "account", label: "An ad account", why: "This is where the ad is made and where it runs.", act: "Sign up", url: "https://ads.tiktok.com/i18n/signup" },
      { id: "payment", label: "A payment method", why: "No ad starts without one.", act: "How to add it", url: "https://ads.tiktok.com/resources/help/article/add-a-payment-method-for-automatic-payment-in-tiktok-ads-manager" },
      { id: "tracking", label: "The TikTok Pixel on your page", why: "It tells TikTok which clicks became leads or sales.", act: "How to set it up", url: "https://ads.tiktok.com/resources/help/article/get-started-pixel", later: true }],
    google: [
      { id: "account", label: "A Google Ads account", why: "This is where the ad is made and where it runs.", act: "Open Google Ads", url: "https://ads.google.com/", help: "https://support.google.com/google-ads/answer/6366720" },
      { id: "payment", label: "A payment method", why: "No ad starts without one. Google asks for it when you sign up.", act: "How to add it", url: "https://support.google.com/google-ads/answer/6366720" },
      { id: "tracking", label: "Conversion tracking on your page", why: "It tells Google which clicks became leads or sales.", act: "How to set it up", url: "https://support.google.com/google-ads/answer/16560108", later: true }],
    linkedin: [
      { id: "page", label: "A company page", why: "The ad runs in its name.", act: "Create a page", url: "https://www.linkedin.com/company/setup/new/" },
      { id: "account", label: "An ad account", why: "This is where the ad is made and where it runs.", act: "Open Campaign Manager", url: "https://www.linkedin.com/campaignmanager/", help: "https://www.linkedin.com/help/lms/answer/a9509121" },
      { id: "payment", label: "A payment method", why: "Add a credit card under Billing. LinkedIn asks for it when you launch.", act: "Open Campaign Manager", url: "https://www.linkedin.com/campaignmanager/" },
      { id: "tracking", label: "The Insight Tag on your page", why: "It tells LinkedIn which clicks became leads or sales.", act: "How to set it up", url: "https://www.linkedin.com/help/lms/answer/a418880", later: true }]
  };

  const CATEGORIES = { housing: "Housing or property", jobs: "Jobs", finance: "Loans, credit, insurance or investing", politics: "Politics or social issues" };

  /* Starting points only: [title, who, where, age]. They are ideas written by hand, not measured data. */
  const BUSINESS = {
    food: { label: "Cafe or restaurant", ideas: [["Weekday lunch", "People who work or study close by and eat out at lunch", "Within 3 km of your address", "20 to 45"], ["Family weekend", "Parents who look for an easy place to eat with children at the weekend", "Within 8 km of your address", "28 to 50"], ["Orders to the door", "People who order food at home in the evening", "Your delivery area", "18 to 45"]], search: "lunch near me, family restaurant, food delivery" },
    shop: { label: "Online shop", ideas: [["First order", "People who bought something similar online but do not know your shop yet", "Every city you ship to", "22 to 45"], ["Gift buyers", "People who look for a gift for a birthday, wedding or holiday", "Every city you ship to", "24 to 50"], ["Fans of the style", "People who follow brands with the same style as yours", "Every city you ship to", "18 to 35"]], search: "buy online, gift ideas, free delivery" },
    local: { label: "Repair, cleaning or home service", ideas: [["Needs it now", "People with a problem at home that has to be fixed this week", "Your service area", "28 to 65"], ["New in the home", "People who just moved and need several things done", "Your service area", "25 to 50"], ["Offices and shops", "Small offices and shops that want a regular service", "Your service area", "28 to 60"]], search: "repair near me, same day service, home cleaning price" },
    beauty: { label: "Salon, spa or clinic", ideas: [["First visit", "People close by who want to try a new salon", "Within 5 km of your address", "20 to 50"], ["Before an event", "People with a wedding, party or photo day coming up", "Your city", "20 to 40"], ["Regular care", "People who book the same treatment every month", "Within 8 km of your address", "25 to 55"]], search: "salon near me, bridal makeup, facial price" },
    fitness: { label: "Gym, coach or sport", ideas: [["Starting again", "People who want to start training and are not sure how", "Within 5 km of your address", "22 to 45"], ["Short on time", "Office workers who can train 30 minutes before or after work", "Within 5 km of the office area", "25 to 50"], ["Online coaching", "People who train at home and want a plan and a coach", "Every city you coach in", "20 to 45"]], search: "gym near me, personal trainer price, online coach" },
    course: { label: "Course, school or training", ideas: [["Career change", "People who want a new skill for a better job", "Your country", "21 to 40"], ["Parents", "Parents who look for extra lessons for their children", "Your city", "30 to 50"], ["Freelancers", "Freelancers who want to charge more for their work", "Your country", "20 to 38"]], search: "online course, evening classes, learn with certificate" },
    agency: { label: "Agency or freelancer", ideas: [["Busy owners", "Owners of small businesses who post themselves and have no time for it", "The cities you work in", "26 to 50"], ["Marketing managers", "Marketing managers in small companies who need extra hands", "The countries you work in", "26 to 45"], ["New brands", "People who start a business and need everything from zero", "The cities you work in", "22 to 40"]], search: "marketing agency, video editor price, website designer" },
    software: { label: "Software or app", ideas: [["Doing it by hand", "Teams that still do this job in a spreadsheet", "The countries you sell to", "25 to 50"], ["Switching", "People who use another tool and are not happy with it", "The countries you sell to", "25 to 50"], ["The person who decides", "Team leads and owners in companies with 5 to 50 people", "The countries you sell to", "28 to 55"]], search: "best tool for, alternative to, software price" },
    property: { label: "Property", ideas: [["First home", "People who look for a first home and need clear prices", "The area of the property", ""], ["Moving for work", "People who move to the city for a job", "The city of the property", ""], ["Owners who sell", "Owners who think about selling and want to know the price", "The area you work in", ""]], search: "flat for sale, house for rent, property agent" },
    event: { label: "Events, photo or video", ideas: [["Couples", "Couples who planned a date and now look for people to hire", "The cities you travel to", "22 to 38"], ["Company events", "People who organize events in companies", "The cities you travel to", "25 to 50"], ["Family moments", "Parents who want photos of a birth, birthday or school day", "Within 20 km of you", "25 to 45"]], search: "wedding photographer, event planner price, birthday photo shoot" },
    other: { label: "Something else", ideas: [["Best customers", "People like your three best customers. What do they do, and what did they need?", "Where your best customers live", ""], ["Has the problem today", "People who have the problem you solve right now", "Where you can deliver", ""], ["Knows you already", "People who follow you or visited your page before", "Where your followers live", ""]], search: "" }
  };

  /* The guided path. ask and why are shown at the top of each step, after is what the next step does. */
  const STEPS = [
    { id: "goal", label: "Goal", ask: "What should the ad bring you?", why: "The goal decides who the platform looks for and what you count as a result." },
    { id: "audience", label: "Audience", ask: "Who should see it, and where?", why: "Think of one kind of customer. The clearer you see them, the easier the ad is to write.", after: "Say who should see it." },
    { id: "budget", label: "Budget", ask: "How much, and for how long?", why: "Start with an amount you can afford to lose. The first week shows you what works.", after: "Set a safe amount and the dates." },
    { id: "ad", label: "Ad", ask: "What will people see?", why: "The picture stops them, the text gives a reason, the button says what to do.", after: "Make the picture and the text." },
    { id: "landing", label: "Landing", ask: "Where do people go when they tap?", why: "It has to say the same as the ad. Leads are tagged for this campaign.", after: "Choose what opens after a tap." },
    { id: "check", label: "Check", ask: "Is everything ready?", why: "Fix it now. A change after launch can make the platform learn from the start again.", after: "Look at everything once more and approve the budget." },
    { id: "launch", label: "Launch", ask: "Put it live in the ad platform", why: "OmniSocial does not launch ads or spend money. Follow the platform's own screens and copy each field.", after: "Copy the plan into the ad platform." },
    { id: "results", label: "Results", ask: "What did it bring?", why: "Add the numbers every two or three days. The rest is worked out for you.", after: "Bring the numbers back here." },
    { id: "decide", label: "Decide", ask: "What should you do now?", why: "The advice comes from your numbers and a few fixed rules. You see the rule each time.", after: "See what the numbers tell you to do." }
  ];
  const PLAN_STEPS = ["audience", "budget", "ad", "landing"];
  // Other pages open a field or an old tab name. This finds the step it belongs to.
  const FOCUS_STEP = [[/^(cm-(name|objective)|camp-goal)/, "goal"], [/^cm-(audience|places|ages|platform|channel|business|keywords|category)/, "audience"], [/^cm-(budget|currency|start|end|target|sale|rate)/, "budget"],
    [/^(cm-(ad-name|copy|headline|cta|more)|camp-(file|pic|drop|offer))/, "ad"], [/^(cm-(funnel|destination|chat|flow|tag|phone|hello)|camp-land)/, "landing"]];

  const num = v => typeof v === "number" && Number.isFinite(v) ? v : null;
  const many = (n, one, more = one + "s") => n.toLocaleString("en") + " " + (n === 1 ? one : more);
  const count = v => v === null ? "–" : v.toLocaleString("en", { maximumFractionDigits: 1 });
  const money = (cur, v) => v === null ? "–" : cur + " " + v.toLocaleString("en", v % 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {});
  const share = v => v === null ? "–" : (v * 100).toLocaleString("en", { maximumFractionDigits: v < .1 ? 2 : 1 }) + "%";
  const times = v => v === null ? "–" : v.toLocaleString("en", { maximumFractionDigits: 2 }) + "x";
  const part = (a, b) => a === null || !b ? null : a / b;
  const cap = s => s ? s[0].toUpperCase() + s.slice(1) : "";
  const asDay = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) && Number.isFinite(Date.parse(v + "T00:00:00Z")) ? v : "";
  const dayNum = v => Date.parse(v + "T00:00:00Z") / 864e5;
  const addDays = (v, n) => new Date((dayNum(v) + n) * 864e5).toISOString().slice(0, 10);
  const showDay = (v, year) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC", ...(year ? { year: "numeric" } : {}) }).format(new Date(v + "T00:00:00Z"));
  // The day a saved moment fell on, in the owner's own timezone.
  const dayOf = v => {
    const text = String(v || ""), d = new Date(text);
    if (text.length <= 10 || Number.isNaN(d.getTime())) return asDay(text.slice(0, 10));
    try { return new Intl.DateTimeFormat("en-CA", { timeZone: homeTz() }).format(d); } catch { return text.slice(0, 10); }
  };
  const today = () => typeof todayInTz === "function" && typeof store === "object" ? todayInTz(homeTz()) : new Date().toISOString().slice(0, 10);
  const plainObject = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
  const above = v => num(v) > 0 ? v : null;

  // Older records have one text, one channel and one daily budget. They are read as a full campaign here.
  function full(row) {
    const old = PLATFORMS_BY_CHANNEL(row.channel);
    const ads = (Array.isArray(row.ads) ? row.ads : []).filter(a => a && a.id).slice(0, AD_LIMIT);
    const c = {
      ...row,
      name: String(row.name || "Untitled campaign"),
      status: STATUS_META[row.status] ? row.status : "draft",
      goal: GOALS[row.goal] ? row.goal : Object.keys(GOALS).find(k => GOALS[k].objective === row.objective) || "leads",
      platforms: (Array.isArray(row.platforms) ? row.platforms : old).filter((p, i, all) => PLATFORMS[p] && all.indexOf(p) === i),
      currency: String(row.currency || "USD"),
      budgetType: row.budgetType === "total" ? "total" : "daily",
      budget: num(row.budget) ?? num(row.dailyBudget),
      target: above(row.target), saleValue: above(row.saleValue), closeRate: above(row.closeRate),
      startDate: asDay(row.startDate), endDate: asDay(row.endDate),
      business: BUSINESS[row.business] ? row.business : "", category: CATEGORIES[row.category] ? row.category : "", keywords: String(row.keywords || ""),
      audience: String(row.audience || ""), places: String(row.places || ""), ages: String(row.ages || ""),
      offer: Object.fromEntries(["what", "gain", "pain", "price"].map(k => [k, String(plainObject(row.offer)[k] || "")])),
      funnelId: String(row.funnelId || ""), destinationUrl: String(row.destinationUrl || ""),
      funnelName: String(row.funnelName || "").replace(/ \((?:funnel|website|bio|site)\)$/i, ""),
      chatApp: CHAT_APPS.includes(row.chatApp) ? row.chatApp : "WhatsApp",
      phone: String(row.phone || ""), hello: String(row.hello || ""),
      flowId: String(row.flowId || ""),
      utmCampaign: slugify(row.utmCampaign) || slugify(row.name) || "campaign",
      checks: plainObject(row.checks), links: plainObject(row.links),
      accounts: plainObject(row.accounts), made: plainObject(row.made),
      sheet: (Array.isArray(row.sheet) ? row.sheet : []).filter(x => typeof x === "string"),
      oldTags: (Array.isArray(row.oldTags) ? row.oldTags : []).filter(x => x && typeof x === "string"),
      decisions: (Array.isArray(row.decisions) ? row.decisions : []).filter(d => d && d.id && asDay(d.at)),
      log: (Array.isArray(row.log) ? row.log : []).filter(r => r && r.id),
      postIds: Array.isArray(row.postIds) ? row.postIds : []
    };
    c.ads = (ads.length ? ads : [{ id: "ad-1", name: "Ad 1", copy: row.copy, headline: row.headline, cta: row.cta }]).map((a, i) => ({
      ...a, name: String(a.name || "Ad " + (i + 1)), copy: String(a.copy || ""), headline: String(a.headline || ""), more: String(a.more || ""), moreText: String(a.moreText || ""),
      cta: CTAS.includes(a.cta) ? a.cta : "Learn more", src: pictureOk(a.src) ? a.src : "", fileName: String(a.fileName || ""), w: above(a.w), h: above(a.h), off: a.off === true
    }));
    return c;
  }

  function PLATFORMS_BY_CHANNEL(channel) {
    const id = Object.keys(PLATFORMS).find(k => PLATFORMS[k].channel === channel);
    return id ? [id] : [];
  }

  const pictureOk = src => typeof src === "string" && (/^data:image\/(?:png|jpeg|webp|gif);base64,/.test(src) || Boolean(validCampaignUrl(src)));
  const budgetKey = c => [c.currency, c.budgetType, c.budget, c.startDate, c.endDate].join("|");
  const all = () => campaigns.map(full);
  const get = id => { const row = campaigns.find(c => c.id === id); return row ? full(row) : null; };
  const isLive = c => ["running", "paused", "finished"].includes(c.status);

  // Keeps the short fields other parts read (channel, objective, daily budget, first ad text) equal to the plan.
  function tidy(c, before) {
    if (c.platforms.length) c.channel = c.platforms.length === 1 ? PLATFORMS[c.platforms[0]].channel : "Multi-Channel";
    c.objective = GOALS[c.goal].objective;
    c.dailyBudget = plan(c).perDay;
    const first = c.ads[0];
    c.headline = first.headline; c.copy = first.copy; c.cta = first.cta;
    if (["approved", "pending_approval"].includes(c.status) && c.status === before.status && budgetKey(c) !== budgetKey(before)) {
      c.status = "draft"; c.approvedAt = "";
      setTimeout(() => toast("The budget changed, so it needs approval again."), 0);
    }
    return c;
  }

  function plan(c) {
    const b = c.budget > 0 ? c.budget : null, m = v => money(c.currency, v);
    const days = c.startDate && c.endDate && c.endDate >= c.startDate ? dayNum(c.endDate) - dayNum(c.startDate) + 1 : 0;
    if (b === null) return { days, perDay: null, total: null, text: "Add a budget to see the total." };
    if (c.budgetType === "total") return days
      ? { days, perDay: Math.round(b / days * 100) / 100, total: b, text: `${m(b)} over ${many(days, "day")} is about ${m(Math.round(b / days * 100) / 100)} a day.` }
      : { days, perDay: null, total: b, text: `${m(b)} in total. Add both dates to see the amount per day.` };
    return days
      ? { days, perDay: b, total: b * days, text: `${m(b)} a day for ${many(days, "day")} is ${m(b * days)} in total.` }
      : { days, perDay: b, total: null, text: `${m(b)} a day with no end date is about ${m(b * 30)} every 30 days.` };
  }

  function budgetShort(c) {
    const p = plan(c);
    return p.total !== null ? money(c.currency, p.total) + " in total" : p.perDay !== null ? money(c.currency, p.perDay) + " a day" : "No budget yet";
  }

  function datesShort(c) {
    if (c.startDate && c.endDate) return showDay(c.startDate) + " to " + showDay(c.endDate);
    return c.startDate ? "From " + showDay(c.startDate) : "No dates yet";
  }

  const platformsShort = c => c.platforms.length ? c.platforms.map(p => PLATFORMS[p].label).join(", ")
    : c.channel === "Multi-Channel" ? "Several platforms" : "No platform yet";

  function projects() {
    try {
      const raw = JSON.parse(localStorage.getItem("sm-sites") || "[]");
      return (Array.isArray(raw) ? raw : []).filter(p => p && p.id && p.name).map(p => ({
        id: String(p.id), name: String(p.name), kind: String(p.kind || "website"),
        url: typeof safeUrl === "function" ? safeUrl(p.domain) : validCampaignUrl(p.domain)
      }));
    } catch { return []; }
  }

  function landing(c) {
    if (c.goal === "messages") return { type: "chat", label: c.chatApp + " chat", url: "" };
    if (X.usesForm(c)) return { type: "form", label: "Form inside " + X.formPlace(c), url: "" };
    if (c.funnelId) {
      const p = projects().find(x => x.id === c.funnelId);
      return p ? { type: "project", id: p.id, kind: p.kind, label: p.name, url: p.url }
        : { type: "missing", id: c.funnelId, label: c.funnelName || "Deleted project", url: "" };
    }
    const url = validCampaignUrl(c.destinationUrl);
    return url ? { type: "url", label: new URL(url).hostname, url } : { type: "none", label: "No page chosen", url: "" };
  }

  const landingForm = c => landing(c).type === "form";

  function trackedLink(c, source, medium, content) {
    const base = landing(c).url;
    if (!base) return "";
    try {
      const u = new URL(base);
      u.searchParams.set("utm_source", source); u.searchParams.set("utm_medium", medium);
      u.searchParams.set("utm_campaign", c.utmCampaign);
      if (content) u.searchParams.set("utm_content", content);
      return u.href;
    } catch { return ""; }
  }

  const flowOf = c => aiConfig.flows.find(f => f.id === c.flowId) || aiConfig.flows.find(f => f.linkedCampaignId === c.id) || null;

  /* A chat has no link with a tag, so the first message carries it: "(Ref: january-offer)". */
  const refOf = c => "Ref: " + c.utmCampaign;
  const firstMessage = c => (c.hello.trim() || "Hi, I saw your ad and I want to know more.") + " (" + refOf(c) + ")";
  const phoneDigits = v => { const d = String(v || "").replace(/^\s*00/, "").replace(/\D/g, ""); return d.length >= 8 && d.length <= 15 ? d : ""; };
  const waLink = c => phoneDigits(c.phone) ? "https://wa.me/" + phoneDigits(c.phone) + "?text=" + encodeURIComponent(firstMessage(c)) : "";

  // The first screen of the linked page, so the ad and the page can be read next to each other.
  function firstScreen(id) {
    try {
      const site = (JSON.parse(localStorage.getItem("sm-sites") || "[]") || []).find(s => s && String(s.id) === id), page = site?.pages?.[0];
      const blocks = (Array.isArray(page?.blocks) ? page.blocks : []).filter(b => b && (b.heading || b.body)), top = blocks.find(b => b.type === "hero") || blocks[0];
      if (!top || page.mode === "custom" || page.customHtml) return null;
      return { heading: String(top.heading || ""), body: String(top.body || ""), cta: String(top.cta || ""), form: blocks.some(b => b.type === "form"), accent: /^#[0-9a-f]{6}$/i.test(site.accent) ? site.accent : "" };
    } catch { return null; }
  }

  // Totals typed in before results had dates.
  function earlier(c) {
    return [c.spend, c.clicks, c.leads].some(v => num(v) !== null)
      ? { id: "earlier", date: "", adId: "", platform: c.platforms.length === 1 ? c.platforms[0] : "", spend: num(c.spend), reach: null, clicks: num(c.clicks), leads: num(c.leads), sales: null } : null;
  }

  const resultRows = c => [...c.log, earlier(c)].filter(Boolean);

  function tally(rows) {
    const t = Object.fromEntries(METRICS.map(k => [k, null]));
    let seen = null;
    for (const r of rows) {
      for (const k of METRICS) if (num(r[k]) !== null) t[k] = (t[k] || 0) + r[k];
      const views = num(r.impressions) ?? num(r.reach);
      if (views !== null) seen = (seen || 0) + views;
    }
    // Money that has no lead, click or sale next to it still counts as spend, so a cost never looks lower than it was.
    return { ...t, seen, rate: part(t.clicks, seen), cpc: part(t.spend, t.clicks), cpl: part(t.spend, t.leads), back: part(t.sales, t.spend) };
  }

  // What counts as a result for this goal, and what one of them cost.
  function resultOf(c, t) {
    const n = c.goal === "awareness" ? t.seen === null ? null : t.seen / 1000 : t[GOALS[c.goal].key];
    return { n, cost: part(t.spend, n) };
  }
  const results = (c, n) => c.goal === "awareness" ? count(n * 1000) + " views" : many(n, GOALS[c.goal].one, GOALS[c.goal].more);

  const tagOf = v => slugify(v);
  // The tag of a campaign, and the ones it had before. Links and chats that are out there still carry those.
  const tagsOf = c => [c.utmCampaign, ...(c.oldTags || [])];
  // Another campaign that has this tag. The saved rows are enough, so a long list stays fast.
  const tagOwner = (tag, skipId) => campaigns.find(x => x.id !== skipId && ((x.utmCampaign && slugify(x.utmCampaign) === tag) || (Array.isArray(x.oldTags) && x.oldTags.includes(tag))));
  const holdsRef = (text, c) => new RegExp("\\bref:?\\s*(?:" + tagsOf(c).map(escRe).join("|") + ")(?![a-z0-9-])", "i").test(String(text || ""));

  // Everyone the app can tie to this campaign: by the tag in Contacts, by the code in a chat, by a Comment to DM post.
  function peopleOf(c) {
    const out = { tagged: [], funnel: [], chats: [], comments: [] }, crm = window.OmniContacts;
    if (crm?.load) {
      let list = [];
      try { list = crm.load() || []; } catch { list = []; }
      // The name counts too, unless that is the tag of another campaign. Then those people belong there.
      const mine = tagsOf(c), named = slugify(c.name), tags = new Set([...mine, tagOwner(named, c.id) ? "" : named].filter(Boolean));
      // Someone who came through an earlier campaign keeps that one, and carries this tag too.
      out.tagged = list.filter(p => p && ((p.utmCampaign && tags.has(tagOf(p.utmCampaign))) || (Array.isArray(p.tags) && mine.some(t => p.tags.includes(t)))));
      const seen = new Set(out.tagged.map(p => p.id));
      out.funnel = c.funnelId && crm.funnelContacts ? crm.funnelContacts({ id: c.funnelId, name: landing(c).label }).filter(p => !seen.has(p.id)) : [];
    }
    const threads = store.get("sm-wa-local-threads", []), rows = typeof inbox !== "undefined" && Array.isArray(inbox) ? inbox : [];
    out.chats = (Array.isArray(threads) ? threads : []).filter(t => (t?.messages || []).some(m => m?.direction === "inbound" && holdsRef(m.body, c)))
      .map(t => ({ id: String(t.id), name: String(t.displayName || t.phone || "Chat"), where: "whatsapp" }));
    const senders = new Set();
    for (const m of rows) if (m && m.kind !== "comment" && ((m.utmCampaign || m.utm_campaign) && tagsOf(c).includes(tagOf(m.utmCampaign || m.utm_campaign)) || holdsRef(m.message, c)) && !senders.has(m.sender)) { senders.add(m.sender); out.chats.push({ id: String(m.id), name: String(m.sender || "Message"), where: "inbox" }); }
    const parts = window.OmniPostParts;
    if (parts?.matches && typeof posts !== "undefined") {
      const mine = posts.filter(p => { const rule = p?.dm && parts.cleanDm(p.dm); return rule && (c.postIds.includes(p.id) || (c.funnelId && rule.siteId === c.funnelId) || new RegExp("[?&]utm_campaign=(?:" + tagsOf(c).map(escRe).join("|") + ")(?:&|#|$)").test(rule.link || "")); });
      const names = new Set();
      for (const p of mine) for (const m of rows) if (m?.kind === "comment" && m.post_id === p.id && (m.dm_sent || parts.matches(p.dm, m.message))) { const key = String(m.sender || m.id).toLowerCase(); if (!names.has(key)) { names.add(key); out.comments.push({ id: String(m.id), name: String(m.sender || "Comment"), where: "comments" }); } }
    }
    return out;
  }

  const plannedPosts = c => typeof posts !== "undefined" && Array.isArray(posts) ? posts.filter(p => c.postIds.includes(p.id)) : [];

  /* ---------- Before the first ad: remembered once per workspace ---------- */
  const workspaceId = () => String(window.OmniWorkspaces?.id || "main");
  function setup() {
    const s = plainObject(plainObject(store.get("sm-prefs", {})).adsSetup), mine = String(s.ws || "main") === workspaceId();
    return { on: mine && Array.isArray(s.on) ? s.on.filter(x => typeof x === "string") : [], platform: SETUP[s.platform] ? s.platform : "meta" };
  }
  function saveSetup(patch) {
    const ok = store.set("sm-prefs", { ...plainObject(store.get("sm-prefs", {})), adsSetup: { ...setup(), ...patch, ws: workspaceId() } });
    if (!ok) note("Not saved. Check that this browser allows storage, then try again.", true);
    return ok;
  }
  const hasSetup = (p, id) => setup().on.includes(p + ":" + id) || (["account", "payment"].includes(id) && accountsOf(p).some(canUse));

  /* ---------- Ad accounts ----------
     ad-accounts.js logs in to the platforms. Without that file, a server or a login, everything on this page is done by hand. */
  const bridge = () => typeof window.OmniAdAccounts?.mount === "function" ? window.OmniAdAccounts : null;
  function bridgeState() { try { return bridge() ? String(bridge().state()) : ""; } catch { return ""; } }
  function accountsOf(p = "") { try { return (bridge()?.list() || []).filter(a => a?.id && PLATFORMS[a.platform] && (!p || a.platform === p)); } catch { return []; } }
  // The account this campaign uses on one platform: its own choice, else the chosen one, else the only one.
  function accountFor(c, p) {
    const list = accountsOf(p), own = String(c.accounts[p] || "");
    return own === "hand" ? null : list.find(a => String(a.id) === own) || list.find(a => a.selected) || (list.length === 1 ? list[0] : null);
  }
  const canUse = a => a?.status === "active";
  const accountTrouble = a => ({ expired: "The login has expired.", needs_payment: "It has no working payment method.", disabled: "The platform has switched it off." })[a?.status] || "";
  // The platforms count money in the currency of the account, so the plan has to use the same one.
  const otherMoney = (c, a) => !!a?.currency && a.currency !== c.currency;
  const accountCurrency = c => c.platforms.map(p => accountFor(c, p)).find(a => a?.currency)?.currency || "";

  /* Campaigns read from the connected accounts. They are never written into the plan, only shown next to it. */
  const remote = { list: [], at: 0, tried: 0, busy: false, error: "" };
  const ON = /^(active|enabled?|running|in_process|campaign_status_enable|campaign_status_delivery_ok)$/i, OFF = /paus|disable|draft|off/i;
  const remoteStatus = r => ON.test(r.status) ? "running" : OFF.test(r.status) ? "paused" : "finished";
  const asNum = v => v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? null : Number(v);
  function cleanRemote(r) {
    const a = accountsOf().find(x => String(x.id) === String(r.account_id));
    return { id: String(r.id), ext: String(r.external_id || ""), local: String(r.local_id || ""), platform: a?.platform || (PLATFORMS[r.platform] ? r.platform : ""), account: String(r.account_id || ""), name: String(r.name || "Campaign without a name"),
      status: String(r.status || ""), currency: String(r.currency || a?.currency || "USD"), budget: asNum(r.daily_budget), label: String(r.result_label || "results"), updated: Date.parse(r.updated_at) || 0,
      ...Object.fromEntries([["spend", "spend"], ["impressions", "impressions"], ["reach", "reach"], ["clicks", "clicks"], ["leads", "results"]].map(([k, from]) => [k, asNum(r[from])])), sales: null };
  }
  async function readRemote(range) {
    const got = await bridge().campaigns(range || {}), list = Array.isArray(got) ? got : got?.campaigns;
    return { list: (Array.isArray(list) ? list : []).filter(r => r?.id).map(cleanRemote).filter(r => r.platform), at: Date.parse(got?.loaded_at) || Date.now() };
  }
  const linked = c => remote.list.filter(r => r.local === c.id || (r.ext && String(c.made[r.platform]?.id || c.links[r.platform] || "").split(/\D+/).includes(r.ext)));
  async function loadRemote(force) {
    if (!accountsOf().length) { remote.list = []; remote.error = ""; return; }
    if (remote.busy || (!force && Date.now() - remote.tried < 60000)) return;
    remote.busy = true; remote.tried = Date.now(); paintLoaded();
    try { const got = await readRemote(); remote.list = got.list; remote.at = got.at; remote.error = ""; followStatus(); }
    catch (err) { remote.error = String(err?.message || "The numbers could not be loaded."); }
    remote.busy = false;
    if (!$("s-campaigns")?.classList.contains("active")) return;
    if (openId) { if (["results", "decide"].includes(openView)) readDays(force); else paintHead(); } else paintAds();
  }
  // On or off is decided in the platform, so the plan follows it.
  function followStatus() {
    for (const c of all()) {
      const mine = linked(c), on = mine.some(r => remoteStatus(r) === "running"), fresh = mine.some(r => r.updated > (Date.parse(c.statusAt) || 0));
      if (!mine.length || !fresh || c.status === "finished") continue;
      if (on && c.status !== "running") edit(c.id, x => { x.status = "running"; x.launchedAt = x.launchedAt || today(); x.startDate = x.startDate || today(); x.statusAt = new Date().toISOString(); });
      else if (!on && c.status === "running") edit(c.id, x => { x.status = "paused"; x.statusAt = new Date().toISOString(); });
    }
  }
  const ago = at => { const m = Math.floor((Date.now() - at) / 60000); return m < 1 ? "just now" : m < 60 ? many(m, "minute") + " ago" : m < 1440 ? many(Math.floor(m / 60), "hour") + " ago" : many(Math.floor(m / 1440), "day") + " ago"; };
  const loadedText = () => remote.busy ? "Loading the numbers" : remote.error || (remote.at ? "Loaded " + ago(remote.at) : "");
  function paintLoaded() { for (const el of document.querySelectorAll("[data-camp-loaded]")) el.textContent = loadedText(); }

  /* Numbers by day for the open campaign, one day at a time, for days that nobody has written down yet. */
  let daysBusy = "";
  const daysRead = {};
  async function readDays(force) {
    const c = get(openId), id = openId, mine = c ? linked(c) : [];
    if (!mine.length || daysBusy || (!force && Date.now() - (daysRead[id] || 0) < 300000)) return;
    daysBusy = id; daysRead[id] = Date.now(); paintAds();
    const first = [asDay(c.launchedAt) || dayOf(c.launchedAt) || c.startDate || addDays(today(), -30), addDays(today(), -30)].sort().at(-1), rows = [];
    try {
      for (let d = first; d <= today(); d = addDays(d, 1)) {
        const typed = p => c.log.some(r => r.src !== "account" && (r.platform || c.platforms[0]) === p && (asDay(r.from) || r.date) <= d && r.date >= d), old = c.log.some(r => r.src === "account" && r.date === d);
        if (mine.every(r => typed(r.platform)) || (old && d < addDays(today(), -3))) continue;
        for (const r of (await readRemote({ from: d, to: d })).list) if (r.currency === c.currency && mine.some(m => m.id === r.id) && !typed(r.platform) && METRICS.some(k => r[k])) rows.push({ id: `acc-${r.id}-${d}`, src: "account", date: d, adId: "", platform: r.platform, ...Object.fromEntries(METRICS.map(k => [k, r[k]])) });
      }
      const total = mine.reduce((n, r) => n + (r.spend || 0), 0), sum = rows.reduce((n, r) => n + (r.spend || 0), 0);
      // A server that cannot split by day gives the same total for every day. Then nothing is written down.
      if (rows.length && !(rows.length > 1 && sum > total * 1.1)) edit(id, x => { const ids = new Set(rows.map(r => r.id)); x.log = [...x.log.filter(r => !ids.has(r.id)), ...rows].slice(-LOG_LIMIT); });
    } catch (err) { remote.error = String(err?.message || "The numbers could not be loaded."); }
    daysBusy = "";
    if (openId === id) paintAds();
  }

  let making = "", makeError = "";
  // Some plans can only be made by hand. The words say why.
  const createStop = (c, p) => landing(c).type === "form" ? "The app cannot make the form yet. Create this campaign by hand below, with every field ready to copy." : X.postTrouble(c, p);
  async function createThere(id, p) {
    flush();
    const c = get(id), a = c && accountFor(c, p), d = PLATFORMS[p];
    if (!c || making || c.made[p] || !canUse(a) || otherMoney(c, a)) return;
    const open = checks(c).find(x => !x.done);
    if (open) { openCampaign(id, open.step, open.focus, open.ad); return toast(open.todo); }
    if (createStop(c, p)) return;
    making = p; makeError = ""; paintAds();
    try {
      const n = c.platforms.length, share = Math.round(c.budget / n * 100) / 100, copy = structuredClone(c);
      const got = await bridge().create({ ...copy, budget: share, dailyBudget: plan({ ...copy, budget: share }).perDay, ads: copy.ads.filter(x => !x.off).map(x => X.usesPost(x, p) ? { ...x, post: X.storyId(x.postUrl) } : x), platform: p, account_id: a.id, links: Object.fromEntries(c.ads.filter(x => !x.off).map(x => [x.id, placeUrl(c, p, x)])) });
      const url = validCampaignUrl(String(got?.manage_url || ""));
      if (edit(id, x => { x.made = { ...x.made, [p]: { id: String(got?.external_id || ""), url, at: new Date().toISOString(), account: String(a.name || "") } }; x.links = { ...x.links, [p]: url || String(got?.external_id || "") }; })) toast(`Created in ${d.label}, switched off.`);
      remote.tried = 0;
    } catch (err) { making = ""; makeError = `Not created. ${String(err?.message || "Try again in a minute.")}`; return paintAds(); }
    making = "";
    if (openId === id) { paintAds(); $("camp-made")?.focus({ preventScroll: true }); }
    loadRemote(true);
  }

  // Switching off is always allowed. Switching on is not: that is only done in the platform.
  async function pauseLinked(id, there) {
    const names = [...new Set(there.map(r => PLATFORMS[r.platform].label))].join(" and ");
    try { for (const r of there) { await bridge().pause(r.id); r.status = "paused"; } }
    catch (err) { note(`Not switched off in ${names}. ${String(err?.message || "")} Switch it off in ${there.map(r => PLATFORMS[r.platform].manager)[0]} yourself.`, true); $("camp-error-banner").scrollIntoView({ block: "center" }); return; }
    note("");
    if (openId === id && openView === "decide") decided(id, "Paused the campaign");
    if (id) edit(id, x => { x.status = "paused"; x.statusAt = new Date().toISOString(); });
    paintAds();
    toast(`Switched off in ${names}. To run it again, switch it on there.`);
  }
  async function pauseThere(id) {
    const r = remote.list.find(x => x.id === id);
    if (r && await askConfirm(`Switch off "${r.name}" in ${PLATFORMS[r.platform].label}?\n\nYou can only switch it on again in ${PLATFORMS[r.platform].manager}.`, { safeDefault: true, okLabel: "Switch off" })) pauseLinked("", [r]);
  }
  // A campaign made in the platform gets a place here, so its days and the advice can be read.
  function adopt(id) {
    const r = remote.list.find(x => x.id === id);
    if (!r) return;
    const c = tidy(full({ id: uid("cmp"), name: r.name, status: remoteStatus(r), statusAt: new Date().toISOString(), goal: /lead|form/i.test(r.label) ? "leads" : /purchase|sale|order/i.test(r.label) ? "sales" : /messag|conversation/i.test(r.label) ? "messages" : /click|visit|view/i.test(r.label) ? "traffic" : "leads",
      platforms: [r.platform], currency: r.currency, budgetType: "daily", budget: r.budget, utmCampaign: freeTag(r.name), links: { [r.platform]: r.ext }, accounts: { [r.platform]: r.account }, approvedAt: new Date().toISOString(), launchedAt: today(), spend: null, clicks: null, leads: null, createdAt: new Date().toISOString() }), {});
    if (!change(list => { list.unshift(c); })) return;
    openCampaign(c.id, "results"); readDays(true);
    toast("Its numbers are read by day now.", () => { if (change(list => { const i = list.findIndex(x => x.id === c.id); if (i < 0) return false; list.splice(i, 1); })) { openId = ""; paintAds(); } });
  }

  // The connect box keeps its state while the page around it is painted again, so it is made once and moved.
  let connectBox = null;
  function placeConnect() {
    const slot = $("camp-connect");
    if (!slot || !bridge()) return;
    if (!connectBox) { connectBox = document.createElement("div"); connectBox.className = "camp-connectbox"; slot.append(connectBox); try { bridge().mount(connectBox, { onChange: accountsChanged }); } catch { connectBox.remove(); connectBox = null; } }
    else if (connectBox.parentNode !== slot) slot.append(connectBox);
  }
  function accountsChanged() { remote.tried = 0; if ($("s-campaigns")?.classList.contains("active")) { if (activeTab === "ads") paintAds(); loadRemote(true); } }

  // One line on top when a login ran out.
  function alertHTML() {
    const gone = accountsOf().filter(a => a.status === "expired");
    if (!gone.length) return "";
    const names = [...new Set(gone.map(a => PLATFORMS[a.platform].label))].join(" and ");
    return `<div class="camp-alert" role="status">${drawn("warn", 18)}<span>The login for ${escH(names)} has expired, so ${gone.length > 1 ? "their" : "its"} numbers are old.</span><button type="button" class="ghost small" data-camp-do="reconnect">Reconnect</button></div>`;
  }

  /* ---------- What is ready, what is open, what comes next ---------- */
  const headlinesOf = a => [a.headline, ...a.more.split(/\n/)].map(x => x.trim()).filter((x, i, l) => x && l.indexOf(x) === i);
  const descriptionsOf = a => [a.copy.replace(/\s+/g, " "), ...a.moreText.split(/\n/)].map(x => x.trim()).filter((x, i, l) => x && l.indexOf(x) === i);

  /* Each line belongs to a step. An empty step is a step with nothing open. */
  function checks(c) {
    const land = landing(c), p = plan(c), google = c.platforms.includes("google"), onlyGoogle = c.platforms.length > 0 && c.platforms.every(x => x === "google");
    const noHeadline = c.platforms.length > 0 && c.platforms.every(x => x === "tiktok"), ads = c.ads.filter(a => !a.off);
    const noText = ads.find(a => !X.onlyPost(c, a) && (!a.copy.trim() || (!noHeadline && !a.headline.trim())));
    const noPic = onlyGoogle ? null : ads.find(a => !a.src && !X.onlyPost(c, a));
    const thin = google && !noText ? ads.find(a => headlinesOf(a).length < 3 || descriptionsOf(a).length < 2) : null;
    const datesWrong = Boolean(c.startDate && c.endDate && c.endDate < c.startDate);
    const noChat = c.goal === "messages" && c.platforms.some(x => x !== "meta") && !waLink(c);
    const approved = ["approved", "running", "paused", "finished"].includes(c.status) && Boolean(c.approvedAt);
    const paid = c.checks.payment || (c.platforms.length > 0 && c.platforms.every(x => (hasSetup(x, "account") && hasSetup(x, "payment")) || canUse(accountFor(c, x))));
    return [
      { id: "audience", step: "audience", done: Boolean(c.audience.trim()), label: "Audience written", todo: "Say who should see the ad.", ok: c.audience, focus: "cm-audience" },
      { id: "platforms", step: "audience", done: c.platforms.length > 0, label: "Platform chosen", todo: "Choose where the ad runs.", ok: platformsShort(c), focus: "cm-platform-meta" },
      ...(google ? [{ id: "keywords", step: "audience", done: Boolean(c.keywords.trim()), label: "Search words for Google", todo: "Write what people type into Google.", ok: c.keywords, focus: "cm-keywords" }] : []),
      { id: "budget", step: "budget", done: c.budget > 0 && Boolean(c.startDate) && !datesWrong, label: "Budget and dates set",
        todo: datesWrong ? "The end date is before the start date." : c.budget > 0 ? "Choose a start date." : "Add a budget.", ok: p.text, focus: c.budget > 0 ? datesWrong ? "cm-end" : "cm-start" : "cm-budget" },
      { id: "text", step: "ad", done: !noText, label: "Every ad has its text", todo: noText ? `Finish the text${noHeadline ? "" : " and headline"} in ${noText.name}.` : "", ad: noText?.id, focus: noText && !noText.copy.trim() ? "cm-copy" : "cm-headline" },
      ...(thin ? [{ id: "google-text", step: "ad", done: false, label: "Enough texts for Google", todo: `Google needs 3 headlines and 2 descriptions in ${thin.name}.`, ad: thin.id, focus: headlinesOf(thin).length < 3 ? "cm-more" : "cm-more-text" }] : []),
      ...(onlyGoogle ? [] : [{ id: "picture", step: "ad", done: !noPic, label: "Every ad has a picture or video", todo: noPic ? `Add a picture or video to ${noPic.name}.` : "", ad: noPic?.id, focus: "camp-file" }]),
      c.goal === "messages"
        ? { id: "landing", step: "landing", done: !noChat, label: "People land in " + (c.platforms.length && c.platforms.every(x => x !== "meta") ? "WhatsApp" : c.chatApp), ok: flowOf(c) ? `First reply: ${flowOf(c).name}` : "No first reply chosen.", todo: noChat ? `Add your WhatsApp number. ${PLATFORMS[c.platforms.find(x => x !== "meta")].label} opens the chat with it.` : "", focus: noChat ? "cm-phone" : "cm-chat" }
        : land.type === "form" ? { id: "landing", step: "landing", done: !X.formOpen(c), label: "The form is ready to copy", ok: land.label, todo: X.formOpen(c)?.todo || "", focus: X.formOpen(c)?.focus || "cm-funnel" }
        : { id: "landing", step: "landing", done: Boolean(land.url) || c.goal === "awareness", label: "Landing page has a web address", ok: land.url || "Not needed to get seen.",
          todo: land.type === "project" ? `${land.label} has no web address yet.` : land.type === "missing" ? "The linked project was deleted. Choose another page." : "Choose the page people open.",
          focus: land.type === "project" ? "camp-land-address" : "cm-funnel" },
      c.goal === "messages"
        ? { id: "page", step: "check", manual: true, done: Boolean(c.checks.page), label: "Someone is free to answer messages", todo: "Agree who answers and how fast." }
        : land.type === "form" ? { id: "page", step: "check", manual: true, done: Boolean(c.checks.page), label: "Someone is free to call the leads", todo: "Agree who calls and how fast. The same day works best." }
        : { id: "page", step: "check", manual: true, done: Boolean(c.checks.page), label: "Page tested on a phone", todo: "Open it on your phone and send one test lead." },
      { id: "payment", step: "check", manual: true, done: Boolean(paid), label: "Ad account and payment method ready", todo: "The platform will not start without them." },
      { id: "approved", step: "check", done: approved, label: "Budget approved",
        ok: approved ? `${budgetShort(c)}, approved on ${showDay(dayOf(c.approvedAt), true)}` : "",
        todo: c.status === "pending_approval" ? "Waiting for a yes on the budget." : "Say yes to the amount before money is spent.", approve: true }
    ];
  }

  /* Things that work, but usually go wrong for a first ad. Each one says why. */
  function cautions(c) {
    const out = [], p = plan(c), days = p.days, n = c.platforms.length || 1, each = p.perDay === null ? null : p.perDay / n, noun = GOALS[c.goal].one;
    const add = (step, text, focus) => out.push({ step, text, focus });
    if (!isLive(c) && c.startDate && c.startDate < today()) add("budget", "The start date is in the past. Choose today or later.", "cm-start");
    if (days && days < 5) add("budget", `${many(days, "day")} is short. The platforms need about a week to find the right people.`, "cm-end");
    if (c.budgetType === "total" && c.budget > 0 && !days) add("budget", "A total budget needs an end date.", "cm-end");
    for (const x of c.platforms) { const d = PLATFORMS[x]; if (d.floor && each !== null && c.currency === "USD" && (x === "tiktok" ? each <= d.floor : each < d.floor)) add("budget", `${d.floorText} Yours is ${money("USD", Math.round(each * 100) / 100)}.`, "cm-budget"); }
    if (each !== null && c.target && each < c.target) add("budget", `One ${noun} may cost ${money(c.currency, c.target)}, but each platform gets ${money(c.currency, Math.round(each * 100) / 100)} a day. Expect days without a ${noun}.`, "cm-budget");
    if (n > 1 && each !== null) add("budget", `The budget is shared by ${n} platforms. For a first test, one platform learns faster.`, "cm-platform-meta");
    if (c.category === "politics") add("audience", "Political ads have extra rules, and they are not allowed everywhere. Meta does not run them in the European Union.", "cm-category");
    if (c.platforms.includes("tiktok") && !c.ads.some(a => a.kind === "video")) add("ad", "TikTok is a video app. A picture alone rarely works there.", "camp-file");
    if (["leads", "sales"].includes(c.goal) && !isLive(c) && landing(c).type !== "form") for (const x of c.platforms) if (!hasSetup(x, "tracking")) add("landing", `Without ${SETUP[x].find(s => s.id === "tracking").label.replace(/^The /, "the ").replace(/ on your page$/, "")}, ${PLATFORMS[x].label} cannot see your ${GOALS[c.goal].more}. Leads in Contacts are still counted here.`, "camp-setup-" + x);
    const last = c.ads.find(a => a.src && a.w && a.w < 600);
    if (last && c.platforms.includes("meta")) add("ad", `The picture in ${last.name} is ${last.w} pixels wide. Meta asks for at least 600.`, "camp-file");
    for (const a of c.ads) if (!a.off) for (const w of wordWarnings(a, c)) add("ad", `${c.ads.length > 1 ? a.name + ": " : ""}${w}`, "cm-copy");
    return out;
  }

  /* A simple word check, based on Meta's rule about personal attributes and Google's editorial rules. It is not the platform's review. */
  function wordWarnings(a, c) {
    const text = [a.copy, a.headline, a.more, a.moreText].join("\n"), out = [];
    if ((text.match(/\b[A-Z]{4,}\b/g) || []).length > 1) out.push("Several words are in capitals. Google does not allow that for emphasis.");
    if (/[!?]{2,}/.test(text) || (text.match(/!/g) || []).length > 2) out.push("Fewer exclamation marks read better and pass the review more easily.");
    if (/\b(guaranteed?|100 ?%|miracle|risk[- ]free|get rich|instant results|double your (money|income))\b/i.test(text)) out.push("A promise like “guaranteed” can get the ad refused. Say what you really do.");
    if (/\b(are|do|is|have) (you|your)\b[^.?!\n]{0,40}\b(overweight|fat|depress\w*|anxious|anxiety|diabet\w*|cancer|sick|ill|disabled|bankrupt|broke|in debt|jobless|gay|lesbian|christian|muslim|hindu|jewish|divorced|pregnant)\b/i.test(text)) out.push("Meta does not allow personal claims about the reader, such as health or faith. Write about your offer.");
    if (c.platforms.includes("google") && /\+?\d[\d\s().-]{7,}\d/.test(text)) out.push("Google does not allow a phone number in the ad text.");
    return out;
  }

  const stepOpen = (c, id) => checks(c).filter(x => x.step === id && !x.done);

  // The last day with numbers, and how long a running ad has been without new ones.
  const lastDay = c => c.log.reduce((d, r) => r.date > d ? r.date : d, "");
  function quiet(c) {
    if (c.status !== "running") return 0;
    const from = lastDay(c) || dayOf(c.launchedAt) || c.startDate;
    const gap = from ? dayNum(today()) - dayNum(from) : 0;
    return gap >= RULE.stale ? gap : 0;
  }

  function stepsDone(c) {
    const open = checks(c).filter(x => !x.done), has = resultRows(c).length > 0;
    return { goal: true, ...Object.fromEntries(PLAN_STEPS.map(s => [s, !open.some(x => x.step === s)])), check: !open.length, launch: isLive(c), results: has, decide: has && (c.status === "finished" || Boolean(lastDecision(c))) };
  }

  /* The one thing to do now. view is the step, act is set when a single press does it. */
  function nextStep(c) {
    const ended = c.endDate && c.endDate < today(), open = checks(c).find(x => !x.done && PLAN_STEPS.includes(x.step));
    if (c.status === "pending_approval") return { label: "Approve budget", act: "approve", view: "check" };
    if (c.status === "running") {
      if (ended) return { label: "Finish", act: "finish", view: "decide" };
      const fresh = freshAds(c)[0], todo = fresh && stepOpen(c, "ad").find(x => x.ad === fresh.id);
      if (fresh) return todo ? { label: "Finish the new ad", view: "ad", focus: todo.focus, ad: fresh.id } : { label: "Add the new ad", view: "launch" };
      if (!resultRows(c).length || quiet(c)) return { label: "Add results", view: "results", focus: "log-spend" };
      return lastDecision(c) ? { label: "See results", view: "results" } : { label: "What to do now", view: "decide" };
    }
    if (c.status === "paused") return { label: "Resume", act: "resume", view: "decide" };
    if (c.status === "finished") return { label: "Plan the next test", act: "next-test", view: "decide" };
    if (open) return { label: "Continue", view: open.step, focus: open.focus, ad: open.ad };
    if (Object.keys(c.made).length) return { label: "Switch it on", view: "launch" };
    return c.status === "approved" ? { label: "Launch steps", view: "launch" } : { label: "Check it", view: "check" };
  }

  function timing(c) {
    const now = today(), still = quiet(c);
    if (c.status === "running" && c.endDate && c.endDate < now) return "End date has passed";
    if (still) return "No numbers for " + many(still, "day");
    if (c.status === "running" && c.endDate) { const left = dayNum(c.endDate) - dayNum(now); return left === 0 ? "Ends today" : "Ends in " + many(left, "day"); }
    if (c.status === "approved" && c.startDate && c.startDate < now) return "Start date has passed";
    return "";
  }

  /* ---------- Decide: the rules ----------
     These are rules of thumb of this app, not of a platform, except where the text names the platform.
     days, stale: days. spend: times the target cost. rate comes from PLATFORMS. turn: share of clicks that become a result. */
  const RULE = { days: 3, stale: 3, spend: 3, look: 3, turn: { leads: .05, messages: .1, sales: .01 }, good: .8, bad: 1.5, stop: 3, raise: .2, often: 3, loser: 1.5 };

  const lastDecision = c => { const d = c.decisions.at(-1); return d && d.sig === signature(c) ? d : null; };
  const signature = c => { const t = tally(resultRows(c)); return [t.spend, t.clicks, t.leads, t.seen].join("|"); };
  const coveredDays = rows => { const days = new Set(); for (const r of rows) if (asDay(r.date)) for (let d = dayNum(asDay(r.from) || r.date); d <= dayNum(r.date); d++) days.add(d); return days.size; };

  // Which ads win and lose. Off ads are left out.
  function adScores(c) {
    const list = c.ads.map(a => { const rows = c.log.filter(r => r.adId === a.id), t = tally(rows); return { ad: a, t, ...resultOf(c, t) }; }).filter(x => x.t.spend !== null);
    const live = list.filter(x => !x.ad.off), can = live.filter(x => x.cost !== null && x.n >= Math.min(5, GOALS[c.goal].enough)), best = can.length ? can.reduce((a, b) => b.cost < a.cost ? b : a) : null;
    return list.map(x => {
      if (x.ad.off) return { ...x, say: "Off", id: "off" };
      if (live.length < 2) return { ...x, say: "Only ad", id: "only" };
      if (best && x === best) return { ...x, say: "Best so far", id: "best" };
      if (best && x.t.spend >= best.cost * RULE.spend && (x.cost === null || x.cost >= best.cost * RULE.loser)) return { ...x, say: x.cost === null ? "Spent " + money(c.currency, x.t.spend) + ", no " + GOALS[c.goal].one : "Costs " + times(Math.round(x.cost / best.cost * 10) / 10).replace("x", " times") + " the best", id: "loser", best };
      return { ...x, say: "Too early to say", id: "early" };
    });
  }

  function judge(c) {
    const rows = resultRows(c), t = tally(rows), g = GOALS[c.goal], r = resultOf(c, t), n = r.n || 0, T = c.target, cur = v => money(c.currency, Math.round(v * 100) / 100);
    const days = coveredDays(c.log) || (rows.length ? RULE.days : 0), launched = dayOf(c.launchedAt) || c.startDate, still = quiet(c);
    const limit = Math.min(...(c.platforms.length ? c.platforms : ["meta"]).map(p => PLATFORMS[p].rate)), weak = t.rate !== null && t.rate < limit && t.seen >= 1000;
    const turn = t.clicks ? n / t.clicks : null, leaks = RULE.turn[c.goal] && t.clicks >= 50 && turn !== null && turn < RULE.turn[c.goal];
    const act = (label, does, id, extra) => ({ label, does, id, extra }), go = (label, view, focus, ad) => ({ label, does: "open", id: c.id, extra: { view, focus, ad } });
    const land = landing(c), nouns = g.more, costs = r.cost === null ? "" : `One ${g.one} costs ${cur(r.cost)}`;
    const keep = act("Keep it running", "decided", c.id), version = ad => act("Make a new version of the ad", "ad-version", ad || adScores(c).find(x => x.id === "best")?.ad.id || c.ads.find(a => !a.off)?.id || c.ads[0].id);
    const page = land.type === "project" ? act("Open the page editor", "site", land.id, { view: "edit" }) : go(c.goal === "messages" ? "Change the first message" : "Look at the page step", "landing", c.goal === "messages" ? "cm-hello" : "cm-funnel");
    const say = (id, tone, title, why, rule, acts, extra) => ({ id, tone, title, why, rule, acts, ...extra });
    const need = [[g.more, n, g.enough, x => count(x)], ["days", days, RULE.days, x => count(x)], ...(T ? [["spent", t.spend || 0, T * RULE.spend, cur]] : [])];

    if (!isLive(c)) return say("early", "wait", "Nothing to decide yet", "Launch the ad first. The advice starts with the first numbers.", "", [go("Go to Launch", "launch")]);
    if (c.status === "finished") {
      const best = adScores(c).find(x => x.id === "best");
      return say("next", "go", "Plan the next test", rows.length ? `This campaign is finished. ${costs ? costs + ". " : ""}${best ? `“${best.ad.name}” was the best ad, so start from it.` : "Keep what worked and change one thing."}` : "This campaign is finished without numbers. Next time, add them every two or three days.",
        "Change one thing at a time. Then you know what made the difference.", [act("Plan the next test", "next-test", c.id)]);
    }
    if (c.endDate && c.endDate < today()) return say("finish", "go", "Finish this campaign", `It ended on ${showDay(c.endDate)}. ${still || !rows.length ? "Add the last numbers first, then close it." : "Close it here and look at what you learned."}`, "", [...(still || !rows.length ? [go("Add the last numbers", "results", "log-spend")] : []), act("Mark as finished", "finish", c.id)]);
    if (!rows.length) return launched && dayNum(today()) - dayNum(launched) < 1
      ? say("wait", "wait", "Wait until tomorrow", "The ad started today. The platform still has to review it and find people.", "Leave it alone for the first three days.", [go("Add results", "results", "log-spend")])
      : say("stale", "ask", "Add the first numbers", "The ad is running, but there are no numbers here yet.", `We ask for new numbers after ${RULE.stale} days.`, [go("Add results", "results", "log-spend")]);
    if (still) return say("stale", "ask", "Add new numbers first", `The last numbers are from ${showDay(lastDay(c) || launched)}, ${many(still, "day")} ago. A decision on old numbers can cost you money.`, `We ask for new numbers after ${RULE.stale} days.`, [go("Add results", "results", "log-spend")]);

    const enough = days >= RULE.days && (n >= g.enough || (T ? (t.spend || 0) >= T * RULE.spend : (t.clicks || 0) >= 100));
    if (!enough) return say("wait", "wait", "Wait, it is too early", `You have ${results(c, n)}${t.spend !== null ? " for " + cur(t.spend) : ""} after ${many(days, "day")}. A few more or less would change the picture, so leave the ad alone.`,
      `We judge after ${RULE.days} days and ${count(g.enough)} ${nouns}${T ? `, or when ${RULE.spend} times your target cost is spent` : c.goal === "traffic" || c.goal === "awareness" ? "" : ", or after 100 clicks"}. ${c.platforms.includes("meta") ? "Meta also says to wait with changes while an ad set is learning." : ""}`, [act("Keep it running", "decided", c.id)], { need });

    const lose = adScores(c).find(x => x.id === "loser"), back = a => a.t.spend ? (a.t.sales || 0) / a.t.spend : 0;
    if (lose && back(lose) > back(lose.best)) return say("keep", "keep", "Keep both ads", `“${lose.ad.name}” costs more for one ${g.one}, but it brings ${cur(lose.t.sales)} in sales.`, "We compare sales first, when you log them.", [keep]);
    if (lose) return say("cut_ad", "change", `Turn off “${lose.ad.name}”`, `${lose.cost === null ? `It spent ${cur(lose.t.spend)} without a ${g.one}` : `It costs ${cur(lose.cost)} for one ${g.one}`}. “${lose.best.ad.name}” costs ${cur(lose.best.cost)}. The money does more there.`,
      `An ad is weaker when it costs ${RULE.loser} times as much as the best one and has spent enough to be sure.`, [act("Mark it as off", "ad-off", lose.ad.id), version(lose.best.ad.id)]);
    if (n === 0) return leaks ? say("page", "change", "Fix the page, not the ad", `${many(t.clicks, "person", "people")} clicked and nobody became a ${g.one}. The ad does its work, the page does not.`, `We look at the page when 50 people clicked and fewer than ${share(RULE.turn[c.goal])} of them became a ${g.one}.`, [page, keep])
      : weak ? say("ad", "change", "Change the ad", `Only ${share(t.rate)} of the people who saw it clicked, and there is no ${g.one} yet.`, `Below ${share(limit)} we call a click rate weak.`, [version(), act("Pause it", "pause", c.id)])
      : say("audience", "change", "Try another audience", `${cur(t.spend || 0)} is spent without a ${g.one}. The ad gets clicks, but from the wrong people.`, `We say this when ${RULE.spend} times your target cost is spent without a ${g.one}.`, [act("Plan a test with a new audience", "next-test", c.id, { change: "audience" }), act("Pause it", "pause", c.id)]);
    if (!T) return weak ? say("ad", "change", "Change the ad", `Only ${share(t.rate)} of the people who saw it clicked.`, `Below ${share(limit)} we call a click rate weak.`, [version(), keep])
      : say("target", "ask", `Say what a ${g.one === "1,000 views" ? "thousand views" : g.one} may cost`, `${costs}. Whether that is good depends on what you earn from it.`, "With your limit, this page can say keep, change or stop.", [go("Set my limit", "budget", "cm-target"), keep]);
    const x = r.cost / T, tried = c.decisions.filter(d => ["ad", "audience", "page", "cut_ad"].includes(d.verdict)).length, versus = `${costs}. Your limit is ${cur(T)}.`;
    if (x > RULE.stop || (x > RULE.bad && tried >= 2)) return say("stop", "stop", "Stop this campaign", `${versus} ${tried >= 2 ? "Two changes did not bring it down." : "That is too far off to save with a small change."}`, `We say stop above ${RULE.stop} times your limit, or above ${RULE.bad} times after two changes.`, [act("Pause it", "pause", c.id), act("Plan the next test", "next-test", c.id)]);
    if (x > 1) {
      if (weak) return say("ad", "change", "Change the ad", `${versus} Only ${share(t.rate)} of the people who saw it clicked, so start with the ad.`, `Below ${share(limit)} we call a click rate weak.`, [version(), keep]);
      if (leaks) return say("page", "change", "Fix the page, not the ad", `${versus} People click, but only ${share(turn)} of them become a ${g.one}.`, `Below ${share(RULE.turn[c.goal])} we look at the page first.`, [page, keep]);
      if (x > RULE.bad) return say("audience", "change", "Try another audience", `${versus} The ad gets clicks and the page works, so the people are the next thing to change.`, `We say this above ${RULE.bad} times your limit.`, [act("Plan a test with a new audience", "next-test", c.id, { change: "audience" }), keep]);
      return say("watch", "wait", "Keep it, but watch it", `${versus} It is close. Give it ${RULE.look} more days before you change something.`, `Between your limit and ${RULE.bad} times your limit we wait once more.`, [keep, version()]);
    }
    const often = t.impressions && t.reach ? t.impressions / t.reach : null;
    if (often !== null && often >= RULE.often) return say("ad", "change", "Bring a fresh ad", `${versus} That is good, but each person has seen it ${count(Math.round(often * 10) / 10)} times. A new picture keeps it working.`, `Above ${RULE.often} times per person we suggest a new ad.`, [version(), keep]);
    const p = plan(c), runs = launched ? dayNum(lastDay(c) || today()) - dayNum(launched) + 1 : days;
    const raised = c.decisions.filter(d => d.verdict === "raise" && /^Raised/.test(d.did)).at(-1);
    if (raised && asDay(raised.next) > today()) return say("keep", "go", "Keep it running", `The budget went up on ${showDay(raised.at)}. Look again on ${showDay(raised.next)}.`, `After a raise we wait ${RULE.look} days.`, [keep]);
    if (x <= RULE.good && n >= g.enough && runs >= 7 && c.budget > 0) { const more = Math.round(c.budget * (1 + RULE.raise) * 100) / 100;
      return say("raise", "go", "Raise the budget slowly", `${versus} It works, so give it a little more.`, `We raise ${share(RULE.raise)} at a time after a good week, then look again after ${RULE.look} days. ${c.platforms.includes("meta") ? "Meta says a big budget change can start the learning again." : ""}`, [act(`Raise to ${cur(more)}${c.budgetType === "daily" ? " a day" : " in total"}`, "raise", c.id), keep], { more, p }); }
    return say("keep", "go", "Keep it running", `${versus} That is good. Change nothing.`, `At or under your limit we leave an ad alone.${runs < 7 ? " After a week we look at raising the budget." : ""}`, [keep]);
  }

  /* ---------- Saving ---------- */
  function note(text, bad) {
    const status = $("campaign-save-status"), banner = $("camp-error-banner");
    if (status) status.textContent = bad ? "" : text;
    if (banner) { banner.textContent = bad ? text : ""; banner.hidden = !bad; }
    return !bad;
  }

  function loadCampaigns() {
    try {
      campaignSnapshot = localStorage.getItem(CAMP_KEY);
      const raw = JSON.parse(campaignSnapshot || "[]");
      if (!Array.isArray(raw)) throw new Error("Invalid campaign list");
      campaigns = raw.filter(x => x && x.id);
    } catch { campaigns = []; campaignSnapshot = undefined; }
  }

  // Every change starts from the newest saved list, so two open tabs do not overwrite each other.
  function change(edit) {
    try {
      if (campaignSnapshot !== undefined && localStorage.getItem(CAMP_KEY) !== campaignSnapshot) loadCampaigns();
      if (campaignSnapshot === undefined) return note("Your saved campaigns could not be read, so nothing was changed. Export a backup in Settings, then reload this page.", true);
      const next = structuredClone(campaigns);
      if (edit(next) === false) return false;
      if (next.length > CAMPAIGN_LIMIT && next.length > campaigns.length) return note("This device keeps up to 200 campaigns. Delete one you no longer need, then try again.", true);
      const json = JSON.stringify(next);
      localStorage.setItem(CAMP_KEY, json);
      campaignSnapshot = json;
      if (typeof window.recordBackupBaselineKey === "function") window.recordBackupBaselineKey(CAMP_KEY, json);
      else window.recordBackupBaseline?.(CAMP_KEY, json);
      campaigns = next;
    } catch (error) {
      return note(error?.name === "QuotaExceededError"
        ? "Not saved. This browser's storage is full. Remove a picture or use a picture link, then try again."
        : "Not saved. Check that this browser allows storage, then try again.", true);
    }
    updateNavAndOverview();
    return true;
  }

  function edit(id, fn) {
    return change(list => {
      const i = list.findIndex(x => x.id === id);
      if (i < 0) return note("This campaign was deleted in another tab.", true);
      const before = full(list[i]), c = structuredClone(before);
      if (fn(c) === false) return false;
      list[i] = tidy(c, before);
    });
  }

  // Typing is saved after a short pause, and at once when the field is left.
  function queue(fields, adId) {
    if (adId) pendingAds[adId] = { ...pendingAds[adId], ...fields };
    else Object.assign(pending, fields);
    clearTimeout(pendingTimer);
    pendingTimer = setTimeout(flush, 500);
  }

  function flush() {
    clearTimeout(pendingTimer);
    const fields = pending, adFields = pendingAds;
    if (!Object.keys(fields).length && !Object.keys(adFields).length) return true;
    pending = {}; pendingAds = {};
    const ok = edit(openId, c => {
      Object.assign(c, fields);
      c.ads = c.ads.map(a => ({ ...a, ...adFields[a.id] }));
    });
    if (ok) note("Saved on this device");
    else if (get(openId)) { pending = { ...fields, ...pending }; pendingAds = { ...adFields, ...pendingAds }; }
    return ok;
  }

  function freeTag(name, skipId) {
    const base = slugify(name).slice(0, 60) || "campaign", used = new Set(all().filter(c => c.id !== skipId).flatMap(tagsOf));
    let tag = base, n = 2;
    while (used.has(tag)) tag = base + "-" + n++;
    return tag;
  }

  function setStatus(id, status, extra, message) {
    flush();
    const old = campaigns.find(c => c.id === id);
    if (!old || !edit(id, c => { Object.assign(c, extra, { status, statusAt: new Date().toISOString() }); })) return;
    paintAds();
    toast(message, () => {
      if (change(list => { const row = list.find(x => x.id === id); if (!row) return false;
        for (const k of ["status", "approvedAt", "launchedAt", "finishedAt", ...Object.keys(extra)]) if (old[k] === undefined) delete row[k]; else row[k] = old[k]; })) paintAds();
    });
  }

  /* The amounts go too: 3,000 rupees must not become 3,000 dollars. Results keep their numbers, so that is asked first.
     Undo puts back the row as it was, with its approval. */
  const MONEY_KEYS = ["currency", "budget", "dailyBudget", "target", "saleValue", "status", "approvedAt"];
  async function setCurrency(id, cur) {
    flush();
    const c = get(id), old = campaigns.find(x => x.id === id);
    if (!c || cur === c.currency) return false;
    if ((c.log.length || num(c.spend) !== null) && !await askConfirm(`Count in ${cur} from now on?\n\nResults keep their numbers. The budget is cleared.`, { safeDefault: true, okLabel: "Use " + cur })) return false;
    if (!edit(id, x => { Object.assign(x, { currency: cur, budget: null, target: null, saleValue: null }); })) return false;
    setTimeout(() => toast(`The plan counts in ${cur} now. Type the amount in ${cur}.`, () => {
      if (change(list => { const row = list.find(x => x.id === id); if (!row) return false; for (const k of MONEY_KEYS) if (old[k] === undefined) delete row[k]; else row[k] = old[k]; })) paintAds();
    }), 0);
    return true;
  }

  // One tag belongs to one campaign. People who came with the old tag still count.
  function setTag(id, value) {
    const c = get(id), tag = slugify(value) || freeTag(c.name, id);
    if (tag === c.utmCampaign) return;
    if (tagOwner(tag, id)) return toast(`“${tag}” is the tag of another campaign.`);
    const who = peopleOf(c), used = isLive(c) || who.tagged.length > 0 || who.chats.length > 0, { utmCampaign, oldTags } = c;
    if (!edit(id, x => { x.utmCampaign = tag; x.oldTags = [...oldTags.filter(t => t !== tag), ...(used ? [utmCampaign] : [])]; })) return;
    if (used) toast("Tag changed. People with the old tag still count.", () => { if (edit(id, x => { Object.assign(x, { utmCampaign, oldTags }); })) paintAds(); });
  }

  async function approve(id) {
    flush();
    const c = get(id);
    if (!c) return;
    if (!(c.budget > 0)) { openCampaign(id, "budget", "cm-budget"); return toast("Add a budget first, then approve it."); }
    if (!await askConfirm(`Approve ${budgetShort(c)} for "${c.name}"?${plan(c).perDay && plan(c).total ? `\n${plan(c).text}` : ""}\n\nNo money is spent from here.`, { safeDefault: true, okLabel: "Approve budget" })) return;
    // An ad that is out there already stays running, paused or finished.
    setStatus(id, isLive(c) ? c.status : "approved", { approvedAt: new Date().toISOString() }, "Budget approved.");
  }

  async function markRunning(id) {
    flush();
    const c = get(id), date = asDay($("camp-live-date")?.value) || today(), links = { ...c?.links };
    if (!c) return;
    for (const p of c.platforms) if ($("camp-live-link-" + p)) links[p] = $("camp-live-link-" + p).value.trim().slice(0, 500);
    if (date > today()) { $("camp-live-date").focus(); return toast("Choose today or an earlier date."); }
    const open = checks(c).filter(x => !x.done);
    if (open.length && !await askConfirm(`Is this campaign already running?\n\nStill open: ${open.slice(0, 4).map(x => x.label.toLowerCase()).join(", ")}${open.length > 4 ? ` and ${open.length - 4} more` : ""}.`, { safeDefault: true, okLabel: "Yes, mark as running" })) return;
    openView = "results";
    setStatus(id, "running", { launchedAt: date, startDate: c.startDate || date, links }, "Marked as running. Come back tomorrow with the first numbers.");
    window.scrollTo({ top: 0 });
  }

  function removeCampaign(id) {
    flush();
    const at = campaigns.findIndex(c => c.id === id), row = campaigns[at];
    if (!row || !change(list => { list.splice(list.findIndex(c => c.id === id), 1); })) return;
    if (openId === id) openId = "";
    paintAds();
    toast(`"${row.name || "Campaign"}" deleted.`, () => { if (change(list => { list.splice(Math.min(at, list.length), 0, row); })) paintAds(); });
  }

  // In a copy no ad is newer than the rest.
  const freshCopy = ads => structuredClone(ads).map(({ added, ...a }) => a);
  const freshRun = () => ({ status: "draft", log: [], postIds: [], oldTags: [], checks: {}, sheet: [], links: {}, made: {}, decisions: [], spend: null, clicks: null, leads: null,
    startDate: "", endDate: "", approvedAt: "", launchedAt: "", finishedAt: "", createdAt: new Date().toISOString() });

  function duplicateCampaign(id) {
    flush();
    const c = get(id);
    if (!c) return;
    const name = c.name.replace(/ \(copy\)$/, "") + " (copy)", copy = Object.assign(structuredClone(c), freshRun(), { id: uid("cmp"), name, utmCampaign: freeTag(name), ads: freshCopy(c.ads) });
    if (!change(list => { list.splice(Math.max(0, list.findIndex(x => x.id === id)) + 1, 0, copy); })) return;
    openCampaign(copy.id, "goal", "cm-name");
    toast("Copied with its ads. Choose new dates.");
  }

  /* The next test starts from what worked: the best ad, the same budget and length, and one thing to change. */
  function nextTest(id, what) {
    flush();
    const c = get(id);
    if (!c) return;
    const base = c.name.replace(/, test \d+$/, ""), used = new Set(all().map(x => x.name)), days = plan(c).days || 7;
    let n = 2;
    while (used.has(base + ", test " + n)) n++;
    const name = base + ", test " + n, best = adScores(c).find(x => x.id === "best")?.ad, live = c.ads.filter(a => !a.off);
    const ads = freshCopy(best ? [best] : live.length ? live : c.ads).map(a => ({ ...a, off: false }));
    const start = addDays(today(), 1), copy = Object.assign(structuredClone(c), freshRun(), { id: uid("cmp"), name, from: id, utmCampaign: freeTag(name), ads, startDate: start, endDate: addDays(start, days - 1), ...(what === "audience" ? { audience: "" } : {}) });
    if (!change(list => { list.splice(Math.max(0, list.findIndex(x => x.id === id)), 0, copy); })) return;
    decided(id, "Planned " + name);
    openCampaign(copy.id, what === "audience" ? "audience" : "ad", what === "audience" ? "cm-audience" : "");
    toast(what === "audience" ? "New test made. Write the new audience." : best ? `New test made with “${best.name}”. Change one thing.` : "New test made. Change one thing.", () => { if (change(list => { const i = list.findIndex(x => x.id === copy.id); if (i < 0) return false; list.splice(i, 1); })) { openId = id; openView = "decide"; paintAds(); } });
  }

  // Writes down what the owner did after the advice, so the next advice can take it into account.
  function decided(id, did) {
    return edit(id, c => { const v = judge(c); c.decisions = [...c.decisions, { id: uid("dec"), at: today(), verdict: v.id, title: v.title, did, sig: signature(c), next: addDays(today(), RULE.look) }].slice(-50); });
  }

  function raiseBudget(id) {
    flush();
    const c = get(id), v = judge(c), before = structuredClone(campaigns.find(x => x.id === id));
    if (!v.more) return;
    if (!decided(id, `Raised the budget from ${money(c.currency, c.budget)} to ${money(c.currency, v.more)}`) || !edit(id, x => { x.budget = v.more; })) return;
    paintAds();
    toast(`Budget is ${money(c.currency, v.more)} here. Change it in ${c.platforms.map(p => PLATFORMS[p].manager).join(" and ") || "the ad platform"} too.`, () => { if (edit(id, x => { x.budget = before.budget; x.decisions = x.decisions.slice(0, -1); })) paintAds(); });
  }

  function createCampaign({ name, goal = "leads", funnelId = "" }) {
    const last = campaigns[0] && full(campaigns[0]), mine = accountsOf().filter(canUse), platform = (mine.find(a => a.selected) || mine[0])?.platform || (setup().on.length ? setup().platform : last?.platforms[0] || "meta");
    const c = tidy(full({ id: uid("cmp"), name, status: "draft", goal, funnelId, funnelName: projects().find(p => p.id === funnelId)?.name || "", business: last?.business || appPrefs().reportBrand || "",
      platforms: [platform], currency: accountsOf(platform).find(a => a.selected && a.currency)?.currency || (accountsOf(platform).length === 1 && accountsOf(platform)[0].currency) || (appPrefs().money ? currencyCode() : "") || last?.currency || "USD", utmCampaign: freeTag(name), spend: null, clicks: null, leads: null, createdAt: new Date().toISOString(),
      ads: [{ id: "ad-1", name: "Ad 1", copy: "", headline: "", cta: goal === "messages" ? "Send message" : goal === "sales" ? "Shop now" : goal === "leads" ? "Sign up" : "Learn more" }] }), {});
    return change(list => { list.unshift(c); }) ? c.id : "";
  }

  // A campaign that is filled in already, from a post or a template. It is a draft without dates, money and results.
  function startFrom(row, { view = "", focus = "" } = {}) {
    flush();
    const name = String(row.name || "Campaign").slice(0, 120), base = campaigns[0] && full(campaigns[0]);
    const c = tidy(full({ currency: accountsOf(row.platforms?.[0]).find(a => a.selected && a.currency)?.currency || base?.currency || (appPrefs().money ? currencyCode() : "") || "USD", business: base?.business || "", ...row, ...freshRun(), id: uid("cmp"), name, utmCampaign: freeTag(name), budget: null, target: null, saleValue: null, closeRate: null }), {});
    if (!change(list => { list.unshift(c); })) return "";
    showNew = false; newDraft = {};
    openCampaign(c.id, view, focus);
    return c.id;
  }

  /* ---------- Small parts ---------- */
  const ico = name => `<svg class="camp-ico" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><use href="vendor/design/lucide-nav.svg#${name}"/></svg>`;
  const arrow = '<svg class="camp-ico" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M15 18l-6-6 6-6"/></svg>';
  const dots = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="12" cy="5" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="19" r="1.8" fill="currentColor"/></svg>';
  const DRAWN = {
    ad: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 14h16M8 17.5h5"/>',
    page: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/>',
    leads: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h4"/>',
    messages: '<path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-9l-5 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/><path d="M8 11h8"/>',
    traffic: '<path d="M5 4l6 16 2.4-6.6L20 11z"/>',
    awareness: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    sales: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
    person: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    wait: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    go: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    change: '<path d="M4 9a8 8 0 0 1 14-3l2 2M20 15a8 8 0 0 1-14 3l-2-2M20 3v5h-5M4 21v-5h5"/>',
    stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    ask: '<path d="M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6"/>',
    warn: '<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17.2v.1"/>'
  };
  const drawn = (name, size = 20) => `<svg class="camp-ico" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" focusable="false">${DRAWN[name] || ""}</svg>`;
  const brand = p => typeof platIcon === "function" ? platIcon(PLATFORMS[p].icon) : "";
  const badge = c => `<span class="v-status ${STATUS_META[c.status].dot}">${STATUS_META[c.status].label}</span>`;
  const attrs = (act, id, extra = {}) => `data-camp-do="${act}" data-id="${escH(id)}"` + Object.entries(extra).filter(([, v]) => v).map(([k, v]) => ` data-${k}="${escH(v)}"`).join("");
  const button = (cls, act, id, label, extra) => `<button type="button" class="${cls}" ${attrs(act, id, extra)}>${escH(label)}</button>`;
  const options = (list, value) => list.map(([v, t]) => `<option value="${escH(v)}"${String(v) === String(value) ? " selected" : ""}>${escH(t)}</option>`).join("");
  const outside = (url, label, cls = "camp-out") => `<a class="${cls}" href="${escH(url)}" target="_blank" rel="noopener noreferrer">${escH(label)}<span class="sr-only"> (opens a new tab)</span></a>`;
  const ownName = () => { try { return typeof anBrand === "function" && anBrand() || "Your page"; } catch { return "Your page"; } };
  const cutAt = (text, n) => { const t = [...text]; if (!n || t.length <= n) return text; const s = t.slice(0, n).join(""); return s.slice(0, Math.max(s.lastIndexOf(" "), n - 14)).trimEnd() + "…"; };

  function stepButton(c, cls) {
    const s = nextStep(c);
    return s.act ? button(cls, s.act, c.id, s.label) : button(cls, "open", c.id, s.label, { view: s.view, focus: s.focus, ad: s.ad });
  }

  function menu(c) {
    const items = [["open", "Edit plan", { view: "goal" }], ["report", "Client report"], ["duplicate", "Duplicate"], ["give", "Give to someone"], ["template", "Save as template"]];
    if (c.status === "running") items.push(["pause", "Pause"]);
    if (["running", "paused"].includes(c.status)) items.push(["finish", "Mark as finished"]);
    if (c.status === "paused") items.push(["resume", "Resume"]);
    if (c.status === "finished") items.push(["next-test", "Plan the next test"], ["resume", "Run again"]);
    if (c.status === "pending_approval") items.push(["draft", "Back to draft"]);
    return `<div class="acts camp-acts-menu"><button type="button" class="ghost icon-more" aria-haspopup="menu" aria-expanded="false" aria-label="More actions for ${escH(c.name)}" title="More actions" data-act="toggleMore" data-ev="click" data-args='["$this",0]'>${dots}</button>
      <div class="more-menu" role="menu" hidden>${items.map(([act, label, extra]) => `<button type="button" role="menuitem" ${attrs(act, c.id, extra)}>${label}</button>`).join("")}<button type="button" role="menuitem" class="danger" ${attrs("delete", c.id)}>Delete</button></div></div>`;
  }

  function sums(list) {
    const by = new Map();
    for (const c of list) { const t = tally(resultRows(c)), s = by.get(c.currency) || { spend: 0, leads: 0, any: false };
      s.spend += t.spend || 0; s.leads += t.leads || 0; s.any = s.any || t.spend !== null; by.set(c.currency, s); }
    return [...by].filter(([, s]) => s.any).sort((a, b) => b[1].spend - a[1].spend);
  }

  function kpi(label, value) { return `<div class="mod-kpi"><div class="mod-kpi-val">${escH(value)}</div><div class="mod-kpi-lbl">${escH(label)}</div></div>`; }

  /* ---------- Campaigns: start and list ---------- */
  const goalPicks = (name, value, field) => Object.entries(GOALS).map(([k, g]) =>
    `<label class="camp-pick is-goal"><input type="radio" name="${name}" value="${k}"${field ? ' data-camp-field="goal"' : ""} id="${name}-${k}"${value === k ? " checked" : ""}><span class="camp-goal-ico">${drawn(k, 22)}</span><span><b>${g.label}</b><small>${g.hint}</small></span></label>`).join("");

  const pathHTML = goal => `<ol class="camp-path" aria-label="What happens after someone sees the ad">${GOALS[goal].path.map(([i, t]) => `<li>${drawn(i, 22)}<span>${t}</span></li>`).join("")}</ol>`;

  function newForm() {
    const pages = projects(), goal = newDraft.goal || "leads", month = new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" }).format(new Date(today() + "T00:00:00Z"));
    return `<form class="mod-card camp-new" id="camp-create-form" novalidate aria-labelledby="campaign-form-title">
      ${X.templatesHTML(Object.fromEntries(Object.entries(GOALS).map(([k, g]) => [k, g.label])), Object.fromEntries(Object.entries(PLATFORMS).map(([k, p]) => [k, p.label])))}
      <div><h2 id="campaign-form-title">What should the ad bring you?</h2><p class="hintline">Pick one. You can change everything later, and nothing is spent here.</p></div>
      <fieldset class="camp-set"><legend class="sr-only">Goal</legend><div class="camp-picks">${goalPicks("camp-new-goal", goal)}</div></fieldset>
      <div class="mod-form-grid"><div class="field"><label class="flabel" for="cm-new-name">Campaign name</label><input id="cm-new-name" maxlength="120" autocomplete="off" value="${escH(newDraft.name ?? (newDraft.funnelId ? pages.find(p => p.id === newDraft.funnelId)?.name || "" : ""))}" placeholder="${month} offer" aria-describedby="cm-new-error"><div class="field-error" id="cm-new-error" role="alert" hidden></div></div>
      ${pages.length ? `<div class="field"><label class="flabel" for="cm-new-page">Page people open <span class="meta-text">(you can choose it later)</span></label>
        <select id="cm-new-page"><option value="">Choose later</option>${options(pages.map(p => [p.id, p.name]), newDraft.funnelId)}</select></div>` : ""}</div>
      <div class="row"><button type="submit" class="btn" id="campaign-primary">Create and go on</button><button type="button" class="ghost" id="campaign-cancel-edit" data-camp-do="new-cancel">Cancel</button></div>
    </form>`;
  }

  /* The nine steps as one line. In a campaign they are buttons, on the start page they are a picture. */
  function stepperHTML(c) {
    const done = stepsDone(c), next = nextStep(c).view, at = STEPS.findIndex(s => s.id === openView);
    return `<nav class="camp-steps" aria-label="Campaign steps"><div class="camp-steps-now"><button type="button" class="plain" aria-haspopup="menu" aria-expanded="false" aria-label="Step ${at + 1} of ${STEPS.length}: ${STEPS[at].label}. All steps" data-act="toggleMore" data-ev="click" data-args='["$this",0]'>Step ${at + 1} of ${STEPS.length}: ${STEPS[at].label}</button><div class="more-menu" role="menu" aria-label="All steps" hidden>${STEPS.map((s, i) => `<button type="button" role="menuitem" data-camp-view="${s.id}"${s.id === openView ? ' aria-current="step"' : ""}>${i + 1}. ${s.label}${done[s.id] ? ", done" : ""}</button>`).join("")}</div></div><ol>${STEPS.map((s, i) => {
      const on = s.id === openView, state = done[s.id] ? "done" : s.id === next ? "next" : "to do";
      return `<li class="${on ? "is-on " : ""}${done[s.id] ? "is-done" : ""}${s.id === next && !on ? " is-next" : ""}"><button type="button" id="camp-view-${s.id}" data-camp-view="${s.id}"${on ? ' aria-current="step"' : ""} aria-label="Step ${i + 1}, ${s.label}, ${state}"><i aria-hidden="true">${done[s.id] ? drawn("check", 14) : i + 1}</i><span aria-hidden="true">${s.label}</span></button></li>`;
    }).join("")}</ol></nav>`;
  }

  function startHTML() {
    const state = bridgeState(), ready = accountsOf().some(canUse), ask = bridge() && !ready;
    const road = [["Plan it here", "Goal, audience, budget, ad and page.", "leads"], ready ? ["Create it from here", "It arrives in the ad platform switched off. You switch it on there.", "go"] : ["Launch it in the ad platform", "Every field is ready to copy, screen by screen.", "go"], ["Read the results", ready ? "The numbers load by themselves." : "Type them in or import the file.", "ask"], ["Decide", "Wait, keep, change, stop or raise, with the reason.", "check"]];
    return `<section class="camp-start" aria-labelledby="camp-start-title">
      <div class="camp-start-text"><h2 id="camp-start-title">${ask ? state === "expired" ? "Connect your ad account again" : "Do you have an ad account?" : "Plan your first ad"}</h2>
        <p>${ask ? "Connect it to see your campaigns and numbers here, and to create planned ads, switched off." : "You answer a few questions. Then you know what to launch, what it costs and how to judge it."}</p>
        ${ask ? '<div id="camp-connect"></div>' : ""}
        <div class="camp-start-acts"><button type="button" class="${ask && state !== "no_server" && state !== "not_configured" ? "ghost" : "btn"}" data-camp-do="new" data-id="">${ask ? "No, plan an ad without one" : "Start a campaign"}</button></div>
        <p class="hintline">Planning costs nothing. This app never switches an ad on and never raises a budget by itself.</p></div>
      <ol class="camp-road" aria-label="How it goes">${road.map(([t, d, i]) => `<li><i aria-hidden="true">${drawn(i, 20)}</i><div><b>${t}</b><span>${d}</span></div></li>`).join("")}</ol></section>`;
  }

  function accountsHTML() {
    const list = accountsOf(), ok = list.filter(canUse);
    return `<details class="camp-setup" data-dm-box="accounts"${dmOpen.accounts ? " open" : ""}><summary><span><b>Ad accounts</b><small>${list.length ? escH(ok.length ? ok.map(a => `${PLATFORMS[a.platform].label}: ${a.name}`).join(", ") : "None can be used right now") : "Not connected. You launch and count by hand."}</small></span></summary><div id="camp-connect"></div></details>`;
  }

  /* What is needed once, before the first ad. Ticks are kept with the other preferences of this workspace. */
  function setupHTML(open) {
    const s = setup(), p = s.platform, items = SETUP[p], must = items.filter(x => !x.later), linkedUp = x => (x.id === "account" || x.id === "payment") && accountsOf(p).some(canUse), has = must.filter(x => s.on.includes(p + ":" + x.id) || linkedUp(x)).length;
    return `<details class="camp-setup" data-dm-box="setup"${open ? " open" : ""}><summary><span><b>Before your first ad</b><small>${has === must.length ? `${PLATFORMS[p].label} is ready` : `${has} of ${must.length} ready for ${PLATFORMS[p].label}`}</small></span></summary>
      <div class="mod-tabs" role="group" aria-label="Ad platform">${Object.keys(SETUP).map(x => `<button type="button" id="camp-setup-${x}" ${attrs("setup-platform", x)} aria-pressed="${x === p}">${PLATFORMS[x].label}</button>`).join("")}</div>
      <p class="hintline">${PLATFORMS[p].good}${PLATFORMS[p].floorText ? " " + PLATFORMS[p].floorText : ""} You do this once. Tick what you have.</p>
      <ul class="camp-need">${items.map(x => { const on = s.on.includes(p + ":" + x.id) || linkedUp(x); return `<li class="${on ? "is-done" : ""}"><label class="camp-tick"><input type="checkbox" data-camp-setup="${p}:${x.id}" id="camp-need-${x.id}"${on ? " checked" : ""}><span><b>${x.label}${x.later ? ' <span class="meta-text">(can wait)</span>' : ""}</b><small>${x.why}</small></span></label><span class="camp-need-links">${outside(x.url, x.act)}${x.help ? outside(x.help, "Read how", "camp-out is-soft") : ""}</span></li>`; }).join("")}</ul></details>`;
  }

  const cost2 = v => v === null ? null : Math.round(v * 100) / 100;
  const nums3 = (cur, spend, n, noun, cost) => `<dl class="camp-row-nums"><div><dt>Spent</dt><dd>${escH(money(cur, spend))}</dd></div><div><dt>Results</dt><dd>${n === null ? "–" : count(n)}${n === null ? "" : ` <small>${escH(noun)}</small>`}</dd></div><div><dt>Cost per result</dt><dd>${escH(money(cur, cost2(cost)))}</dd></div></dl>`;

  function rowHTML(c) {
    const seen = linked(c), its = seen.find(r => r.spend !== null)?.currency, there = its ? seen.filter(r => r.currency === its) : seen, read = Boolean(its), t = tally(read ? there : resultRows(c)), pic = c.ads.find(a => a.src && !a.off)?.src, late = timing(c), next = nextStep(c), at = STEPS.findIndex(s => s.id === next.view), g = GOALS[c.goal], r = resultOf(c, t);
    return `<li class="camp-row" data-camp-row="${escH(c.id)}">
      <button type="button" class="camp-row-open" data-gesture="campaigns" ${attrs("open", c.id)}>
        <span class="camp-thumb" data-plat="${c.platforms[0] || ""}">${pic ? `<img src="${escH(pic)}" alt="" loading="lazy">` : c.platforms.length ? brand(c.platforms[0]) : ico("megaphone")}</span>
        <span class="camp-row-text"><b>${escH(c.name)}</b><span>${escH([platformsShort(c), datesShort(c), budgetShort(c), window.OmniTeam?.withWhom("cmp", c.id)].filter(Boolean).join(", ").replace(/, (No|From) /g, m => m.toLowerCase()))}</span></span>
      </button>
      <span class="camp-row-state">${badge(c)}${late && !read ? `<small${quiet(c) ? ' class="is-warn"' : ""}>${escH(late)}</small>` : ""}</span>
      ${isLive(c) || t.spend !== null ? nums3(read ? there.find(r => r.spend !== null).currency : c.currency, t.spend, r.n, c.goal === "awareness" ? "times shown" : r.n === 1 ? g.one : g.more, r.cost) : `<span class="camp-row-steps">Step ${at + 1} of ${STEPS.length}: ${STEPS[at].label}</span>`}
      <div class="camp-row-acts">${stepButton(c, "ghost small")}${menu(c)}</div></li>`;
  }

  // A campaign that exists in the platform and has no plan here.
  function remoteRowHTML(r) {
    const d = PLATFORMS[r.platform], st = remoteStatus(r), on = STATUS_META[st];
    return `<li class="camp-row" data-camp-there="${escH(r.id)}">
      <span class="camp-row-open is-plain"><span class="camp-thumb" data-plat="${r.platform}">${brand(r.platform)}</span>
        <span class="camp-row-text"><b>${escH(r.name)}</b><span>${escH([`Made in ${d.label}`, r.budget === null ? "" : money(r.currency, r.budget) + " a day"].filter(Boolean).join(", "))}</span></span></span>
      <span class="camp-row-state"><span class="v-status ${on.dot}">${on.label}</span></span>
      ${nums3(r.currency, r.spend, r.leads, r.label, part(r.spend, r.leads))}
      <div class="camp-row-acts">${button("ghost small", "adopt", r.id, "See its days")}<div class="acts camp-acts-menu"><button type="button" class="ghost icon-more" aria-haspopup="menu" aria-expanded="false" aria-label="More actions for ${escH(r.name)}" title="More actions" data-act="toggleMore" data-ev="click" data-args='["$this",0]'>${dots}</button>
        <div class="more-menu" role="menu" hidden><a role="menuitem" href="${escH(d.url)}" target="_blank" rel="noopener noreferrer">Open ${escH(d.manager)}</a>${st === "running" ? `<button type="button" role="menuitem" ${attrs("pause-there", r.id)}>Switch off</button>` : ""}</div></div></div></li>`;
  }

  const strangers = list => remote.list.filter(r => !list.some(c => linked(c).includes(r)));

  function listHTML() {
    const list = all(), status = '<p class="hintline" id="campaign-save-status" role="status" aria-live="polite"></p>', there = strangers(list), linkOn = accountsOf().length > 0;
    if (!list.length && !there.length) return status + (showNew ? newForm() : startHTML()) + (bridge() && (showNew || accountsOf().some(canUse)) ? accountsHTML() : "") + setupHTML(!showNew && !bridge());
    const readOf = c => { const mine = linked(c); return mine.some(r => r.spend !== null) ? mine : null; };
    const money2 = new Map(), addUp = (cur, t) => { const s = money2.get(cur) || { spend: 0, leads: 0 }; s.spend += t.spend || 0; s.leads += t.leads || 0; money2.set(cur, s); };
    // The ad account says in which money it counts. The plan can say something else.
    for (const c of list) { const read = readOf(c); if (read) { for (const r of read) if (r.spend !== null) addUp(r.currency, r); } else { const t = tally(resultRows(c)); if (t.spend !== null) addUp(c.currency, t); } }
    for (const r of there) if (r.spend !== null) addUp(r.currency, r);
    const totals = [...money2].sort((a, b) => b[1].spend - a[1].spend), main = totals[0], rest = totals.slice(1);
    // With one campaign that has numbers, its own row already says the results.
    const several = list.filter(c => readOf(c) || tally(resultRows(c)).spend !== null).length + there.filter(r => r.spend !== null).length > 1;
    const present = Object.keys(STATUS_META).filter(s => list.some(c => c.status === s) || there.some(r => remoteStatus(r) === s));
    if (listFilter && !present.includes(listFilter)) listFilter = "";
    const ready = SETUP[setup().platform].filter(x => !x.later).every(x => hasSetup(setup().platform, x.id));
    const stat = (k, v) => `<div><dt>${escH(k)}</dt><dd data-alive="count">${escH(v)}</dd></div>`;
    return `${status}${alertHTML()}
      ${showNew ? newForm() : ""}
      ${main ? `<dl class="v-stats camp-kpis">
        ${stat(rest.length ? "spent, plus " + rest.map(([cur, s]) => money(cur, s.spend)).join(" and ") : "spent", money(main[0], cost2(main[1].spend)))}
        ${several && main[1].leads ? stat(rest.length ? "results in " + main[0] : "results", count(main[1].leads)) + stat("cost per result", money(main[0], cost2(main[1].spend / main[1].leads))) : ""}
        ${stat("running now", String(list.filter(c => c.status === "running").length + there.filter(r => remoteStatus(r) === "running").length))}
      </dl>` : ""}
      ${list.length + there.length > 5 ? `<div class="camp-filter" role="search"><label class="sr-only" for="camp-search">Search campaigns</label><input id="camp-search" type="search" value="${escH(listQuery)}" placeholder="Search by name, audience or page" autocomplete="off">
        <label class="sr-only" for="camp-status">Status</label><select id="camp-status"><option value="">All campaigns</option>${options(present.map(s => [s, STATUS_META[s].label]), listFilter)}</select></div>` : ""}
      <div class="camp-table-list"><div class="camp-list-head" aria-hidden="true"><span>Campaign</span><span>Status</span><span class="v-num">Spent</span><span class="v-num">Results</span><span class="v-num">Cost per result</span><span></span></div>
        <ul class="camp-list" id="camp-list" aria-label="Campaigns"></ul>
        ${linkOn ? `<p class="camp-loaded"><span data-camp-loaded>${escH(loadedText())}</span><button type="button" class="v-quiet ghost small" data-camp-do="reload">Load again</button></p>` : ""}</div>
      ${bridge() ? accountsHTML() : ""}${setupHTML(dmOpen.setup === undefined ? !ready && !list.some(isLive) && !showNew && !accountsOf().some(canUse) : dmOpen.setup)}`;
  }

  function paintRows() {
    const box = $("camp-list");
    if (!box) return;
    const q = listQuery.trim().toLowerCase();
    const list = all().filter(c => (!listFilter || c.status === listFilter) &&
      (!q || [c.name, c.audience, c.places, platformsShort(c), landing(c).label, c.utmCampaign].join(" ").toLowerCase().includes(q)));
    const there = strangers(all()).filter(r => (!listFilter || remoteStatus(r) === listFilter) && (!q || (r.name + " " + PLATFORMS[r.platform].label).toLowerCase().includes(q)));
    box.innerHTML = list.length + there.length ? list.map(rowHTML).join("") + there.map(remoteRowHTML).join("")
      : `<li class="empty"><b>No campaign matches.</b><p>Try another word or show all campaigns.</p>${button("ghost", "clear-filter", "", "Show all campaigns")}</li>`;
  }

  /* ---------- One campaign ---------- */
  const PANES = { goal: c => goalHTML(c), audience: c => audienceHTML(c), budget: c => budgetHTML(c), ad: c => adsHTML(c), landing: c => landingHTML(c), check: c => checkStepHTML(c), launch: c => launchHTML(c), results: c => resultsHTML(c), decide: c => decideHTML(c) };

  const personText = id => (window.OmniTeam?.withWhom("cmp", id) || "").replace(/^w/, "W");
  const paintPerson = () => { const el = $("camp-person"); if (el) el.textContent = personText(openId); };
  function detailHTML(c) {
    const step = STEPS.find(s => s.id === openView), next = nextStep(c), at = STEPS.indexOf(step), ns = STEPS.find(s => s.id === next.view), away = next.view !== openView && next.view !== STEPS[at + 1]?.id, [ask, why] = stepHead(c, step);
    return `<div class="camp-top"><button type="button" class="plain camp-back" data-camp-do="close">${arrow}All campaigns</button><span class="hintline camp-saved" id="campaign-save-status" role="status" aria-live="polite"></span></div>
      <div class="pagehead camp-head${at ? "" : " is-first"}"><div><h1 class="pagetitle" id="camp-title" tabindex="-1">${escH(c.name)}</h1>
        <p class="sub">${badge(c)}<span id="camp-sub">${escH(headLine(c))}</span><span id="camp-person">${escH(personText(c.id))}</span></p></div>
        <div class="camp-head-acts">${away ? button("ghost", "open", c.id, ns.label, { view: next.view, focus: next.focus, ad: next.ad }) : ""}${menu(c)}</div></div>
      ${c.platforms.some(p => accountFor(c, p)?.status === "expired") ? alertHTML() : ""}${stepperHTML(c)}
      <section class="camp-stage" id="camp-view" aria-labelledby="camp-step-title">
        <header class="camp-ask"><h2 id="camp-step-title" tabindex="-1">${escH(ask)}</h2><p>${escH(why)}</p></header>
        ${PANES[openView](c)}
        <footer class="camp-foot" id="camp-foot"></footer></section>`;
  }

  // The launch step says something else before the launch, with a connected account, and while the ad runs.
  function stepHead(c, step) {
    const names = c.platforms.map(p => PLATFORMS[p].label).join(" and ") || "the ad platform";
    if (step.id === "launch" && isLive(c)) return [c.status === "running" ? `It runs in ${names}` : c.status === "paused" ? `It is paused in ${names}` : "It is finished", "Change it in the ad platform first, then here. This page only keeps track."];
    if (step.id === "launch" && c.platforms.some(p => c.made[p])) return ["Switch it on in the ad platform", "It is there now, and it is off. Only you can switch it on."];
    if (step.id === "launch" && c.platforms.some(p => accountFor(c, p))) return ["Send it to your ad account", "It arrives switched off, so nothing is spent before you look at it there."];
    if (step.id === "results" && linked(c).length) return [step.ask, `The numbers come from ${names}. Add sales yourself, the ad platform does not know them.`];
    return [step.ask, step.why];
  }

  const headLine = c => [platformsShort(c), datesShort(c), budgetShort(c), timing(c)].filter(Boolean).join(", ").replace(/, (No|From) /g, m => m.toLowerCase());

  /* Back, what is still open here, and what the next step does. Painted again while the owner types. */
  function paintFoot() {
    const c = get(openId), box = $("camp-foot");
    if (!c || !box) return;
    const i = STEPS.findIndex(s => s.id === openView), prev = STEPS[i - 1], next = STEPS[i + 1], open = ["results", "decide", "launch", "check"].includes(openView) ? [] : stepOpen(c, openView);
    const wait = openView === "check" && stepOpen(c, "check").some(x => x.approve), quietNext = openView === "results" || (openView === "launch" && !isLive(c)) || wait;
    box.innerHTML = `${prev ? `<button type="button" class="ghost" ${attrs("view", "", { view: prev.id })}>Back</button>` : ""}
      ${next ? `<button type="button" class="${quietNext ? "ghost" : "btn"}" id="camp-go-next" ${attrs("view", "", { view: next.id })}>Next: ${next.label}</button>` : ""}
      <p class="hintline">${open.length ? `<b>Still open here:</b> ${escH(open.map(x => x.todo).join(" "))}` : next ? escH("Then: " + next.after) : ""}</p>`;
  }

  const cautionHTML = (c, step) => { const list = cautions(c).filter(x => x.step === step); return list.length ? `<ul class="camp-cautions">${list.map(x => `<li>${drawn("warn", 18)}<span>${escH(x.text)}</span></li>`).join("")}</ul>` : ""; };

  /* ---------- Step 1: goal ---------- */
  function goalHTML(c) {
    return `<div class="camp-stack"><section class="mod-card">
        <fieldset class="camp-set" id="cm-objective"><legend class="sr-only">Goal</legend><div class="camp-picks">${goalPicks("camp-goal", c.goal, true)}</div></fieldset>
        <div class="camp-pathbox"><p class="flabel">What happens then</p>${pathHTML(c.goal)}<p class="hintline">One result is one <b>${GOALS[c.goal].one}</b>. ${c.platforms.length ? c.platforms.map(p => `${PLATFORMS[p].label} calls this goal “${escH(GOALS[c.goal].ask[p])}”`).join(", ") + "." : ""}</p></div></section>
      <section class="mod-card"><div class="field camp-short"><label class="flabel" for="cm-name">Campaign name</label><input id="cm-name" maxlength="120" data-camp-field="name" value="${escH(c.name)}" autocomplete="off"><p class="hintline">Use the same name in the ad platform. Then an imported results file finds its way back.</p></div></section></div>`;
  }

  /* ---------- Step 2: audience and platforms ---------- */
  function audienceHTML(c) {
    const b = BUSINESS[c.business], google = c.platforms.includes("google");
    return `<div class="camp-two camp-even"><section class="mod-card camp-stack" aria-labelledby="cp-who"><h3 id="cp-who">Who</h3>
        <div class="field"><label class="flabel" for="cm-business">Your business</label><select id="cm-business" data-camp-field="business"><option value="">Choose to see ideas</option>${options(Object.entries(BUSINESS).map(([k, x]) => [k, x.label]), c.business)}</select></div>
        ${b ? `<div class="camp-ideas" role="group" aria-label="Ideas for ${escH(b.label)}">${b.ideas.map(([title, who], i) => `<button type="button" ${attrs("idea", String(i))}><b>${title}</b><span>${escH(who)}</span><em>${c.audience.trim() === who ? "In use" : "Use this"}</em></button>`).join("")}</div>
          <p class="hintline">Starting points written by us, not measured data. Change the words until they sound like your customer.</p>` : ""}
        <div class="field"><label class="flabel" for="cm-audience">Describe them in your own words</label><textarea id="cm-audience" rows="3" maxlength="1500" data-camp-field="audience" placeholder="Cafe owners who post on Instagram but have no time to edit reels">${escH(c.audience)}</textarea></div>
        <div class="mod-form-grid"><div><label class="flabel" for="cm-places">Where they live</label><input id="cm-places" maxlength="200" data-camp-field="places" value="${escH(c.places)}" placeholder="Lahore and Karachi" autocomplete="off"></div>
          <div><label class="flabel" for="cm-ages">Age</label><input id="cm-ages" maxlength="40" data-camp-field="ages" value="${escH(c.ages)}" placeholder="24 to 45" autocomplete="off"></div></div>
        <div class="field"><label class="flabel" for="cm-category">Is the ad about one of these?</label><select id="cm-category" data-camp-field="category"><option value="">No</option>${options(Object.entries(CATEGORIES), c.category)}</select>
          ${c.category ? `<p class="hintline">Tell the platform when you create the ad. Meta then limits what you can choose for age, gender and place. ${outside("https://www.facebook.com/business/help/298000447747885", "Read Meta's rule")}</p>` : ""}</div>
        ${X.audienceHTML(c, dmOpen.known)}</section>
      <section class="mod-card camp-stack" aria-labelledby="cp-where"><div><h3 id="cp-where">Where it runs</h3><p class="hintline">One is enough for a first test.</p></div>
        <div class="camp-plats" role="group" aria-labelledby="cp-where" id="cm-channel">${Object.entries(PLATFORMS).map(([k, p]) =>
          `<label class="camp-pick"><input type="checkbox" id="cm-platform-${k}" value="${k}" data-camp-platform${c.platforms.includes(k) ? " checked" : ""}><span class="camp-pick-ico">${brand(k)}</span><span><b>${p.label}</b> <small class="camp-in">${p.sub}</small><small>${p.good}${p.floorText ? " " + p.floorText : ""}</small></span></label>`).join("")}</div>
        ${google ? `<div class="field"><label class="flabel" for="cm-keywords">Words people type into Google</label><textarea id="cm-keywords" rows="3" maxlength="1500" data-camp-field="keywords" placeholder="${escH(b?.search || "reel editor price, video editor near me")}">${escH(c.keywords)}</textarea><p class="hintline">Use commas. Start with 5 to 15 phrases that show someone wants to buy.</p></div>` : ""}
        ${cautionHTML(c, "audience")}</section></div>`;
  }

  /* ---------- Step 3: budget and dates ---------- */
  /* A first test that can give an answer: ten results in a week, and never under the platform's own minimum. */
  function testPlan(c) {
    if (!c.target) return null;
    const list = c.platforms.length ? c.platforms : ["meta"], usd = c.currency === "USD";
    const per = p => { const need = Math.ceil(c.target * GOALS[c.goal].enough / 7), floor = usd && PLATFORMS[p].floor ? PLATFORMS[p].floor + (p === "tiktok" ? 1 : 0) : 0; return Math.max(need, floor); };
    const day = list.reduce((n, p) => n + per(p), 0), learn = list.filter(p => PLATFORMS[p].learn).map(p => ({ p, day: Math.ceil(PLATFORMS[p].learn * c.target / 7) }));
    return { day, days: 7, total: day * 7, learn: ["traffic", "awareness"].includes(c.goal) ? [] : learn };
  }
  // From what one sale earns to the most one result may cost. A lead gets a third of its worth, an order half.
  function limitFromSale(c) {
    if (!c.saleValue) return null;
    if (c.goal === "sales") return { worth: c.saleValue, limit: c.saleValue / 2 };
    const worth = c.saleValue * Math.min(10, c.closeRate || 0) / 10;
    return worth ? { worth, limit: worth / 3 } : null;
  }
  const tidyMoney = v => v >= 20 ? Math.round(v) : Math.round(v * 100) / 100;

  // Which ad account pays. Its currency and its time zone count, not ours.
  function accountPick(c) {
    const has = c.platforms.filter(p => accountsOf(p).length), cur = accountCurrency(c);
    if (!has.length) return "";
    return has.map(p => { const a = accountFor(c, p), list = accountsOf(p), bad = accountTrouble(a);
      return `<div class="field camp-account"><label class="flabel" for="cm-account-${p}">Ad account${c.platforms.length > 1 ? " for " + PLATFORMS[p].label : ""}</label><select id="cm-account-${p}" data-camp-account="${p}">${options([...list.map(x => [String(x.id), [x.name, x.currency].filter(Boolean).join(", ")]), ["hand", "None, I create it by hand"]], a ? String(a.id) : "hand")}</select>
        ${bad ? `<p class="camp-openline">${drawn("warn", 18)}<span>${bad} ${a.status === "expired" ? '<button type="button" class="plain camp-link" data-camp-do="reconnect">Reconnect</button>' : outside(SETUP[p].find(x => x.id === "payment").url, "Fix it at " + PLATFORMS[p].label)}</span></p>` : a?.timezone ? `<p class="hintline">Its days start and end in ${escH(String(a.timezone).replace(/_/g, " "))}.</p>` : ""}</div>`; }).join("")
      + (cur && cur !== c.currency ? `<p class="camp-openline">${drawn("warn", 18)}<span>The ad account counts in ${escH(cur)}, this plan in ${escH(c.currency)}. <button type="button" class="plain camp-link" ${attrs("account-currency", cur)}>Plan in ${escH(cur)}</button></span></p>` : "");
  }

  function budgetHTML(c) {
    const noun = c.goal === "awareness" ? "1,000 views" : "one " + GOALS[c.goal].one, sale = !["traffic", "awareness"].includes(c.goal);
    return `<div class="camp-two camp-even"><section class="mod-card camp-stack" aria-labelledby="cp-money"><h3 id="cp-money">Your budget</h3>
        ${accountPick(c)}
        <div class="mod-form-grid camp-money">
          <div><label class="flabel" for="cm-budget-type">Budget is</label><select id="cm-budget-type" data-camp-field="budgetType">${options([["daily", "Per day"], ["total", "For the whole campaign"]], c.budgetType)}</select></div>
          <div><label class="flabel" for="cm-budget">Amount</label><input id="cm-budget" type="number" inputmode="decimal" min="0" step="any" data-camp-field="budget" value="${c.budget ?? ""}" placeholder="25"></div>
          <div><label class="flabel" for="cm-currency">Currency</label><select id="cm-currency" data-camp-field="currency">${options([...new Set([...CURRENCIES, c.currency])].map(x => [x, x]), c.currency)}</select></div>
          <div><label class="flabel" for="cm-start">Start date</label><input id="cm-start" type="date" data-camp-field="startDate" value="${c.startDate}"></div>
          <div><label class="flabel" for="cm-end">End date</label><input id="cm-end" type="date" data-camp-field="endDate" value="${c.endDate}" aria-describedby="cm-date-error"></div></div>
        <div class="field-error" id="cm-date-error" role="alert" hidden></div>
        <div id="camp-money-now"></div></section>
      <section class="mod-card camp-stack camp-helper" aria-labelledby="cp-help"><div><h3 id="cp-help">Not sure how much?</h3><p class="hintline">Tell us what ${escH(noun)} may cost you. We work out a small test from it.</p></div>
        <div class="field camp-short"><label class="flabel" for="cm-target">The most ${escH(noun)} may cost (${escH(c.currency)})</label><input id="cm-target" type="number" inputmode="decimal" min="0" step="any" data-camp-field="target" value="${c.target ?? ""}" placeholder="${c.goal === "traffic" ? "0.50" : "15"}"></div>
        ${sale ? `<details class="camp-more" data-dm-box="sale"${dmOpen.sale || (!c.target && c.saleValue) ? " open" : ""}><summary><span><b>Work it out from one sale</b></span></summary>
          <div class="mod-form-grid"><div><label class="flabel" for="cm-sale">One sale earns you, after costs</label><input id="cm-sale" type="number" inputmode="decimal" min="0" step="any" data-camp-field="saleValue" value="${c.saleValue ?? ""}" placeholder="300"></div>
          ${c.goal === "sales" ? "" : `<div><label class="flabel" for="cm-rate">Out of 10 ${GOALS[c.goal].more}, how many buy?</label><input id="cm-rate" type="number" inputmode="decimal" min="0" max="10" step="any" data-camp-field="closeRate" value="${c.closeRate ?? ""}" placeholder="2"></div>`}</div><div id="camp-limit"></div></details>` : ""}
        <div id="camp-test" aria-live="polite"></div></section></div>`;
  }

  /* Money over the days: the planned total grows day by day, and what was really spent is drawn in front of it. */
  function daysHTML(c) {
    const p = plan(c);
    if (!p.days || p.perDay === null) return "";
    const size = Math.max(1, Math.ceil(p.days / 31)), bars = Math.ceil(p.days / size), spent = isLive(c) ? c.log.filter(r => r.date && num(r.spend) !== null) : [];
    return `<div class="camp-days" role="img" aria-label="${escH(`The planned total grows from ${money(c.currency, p.perDay)} on ${showDay(c.startDate)} to ${money(c.currency, p.total)} on ${showDay(c.endDate)}`)}">${Array.from({ length: bars }, (_, i) => {
      const day = Math.min(p.days, (i + 1) * size), date = addDays(c.startDate, day - 1), sum = Math.round(p.perDay * day * 100) / 100, real = spent.filter(r => r.date <= date).reduce((n, r) => n + r.spend, 0);
      return `<span data-dyn="--h:${Math.round(day / p.days * 100)}%" title="${escH(`${showDay(date)}: ${money(c.currency, sum)}`)}">${spent.length && date <= (lastDay(c) || "") ? `<i data-dyn="height:${Math.min(100, Math.round(real / p.total * 100))}%"></i>` : ""}</span>`; }).join("")}</div>
      <div class="camp-days-legend"><span>${showDay(c.startDate)}</span><span>${showDay(c.endDate)}, <b>${escH(money(c.currency, p.total))}</b></span></div>`;
  }

  function moneyNowHTML(c) {
    const p = plan(c), over = c.platforms.filter(x => PLATFORMS[x].over), n = c.platforms.length || 1;
    return `<p class="camp-total" id="camp-total">${escH(p.text + (c.platforms.length > 1 && c.budget > 0 ? " This covers all platforms together." : ""))}</p>${daysHTML(c)}
      ${p.perDay !== null ? over.map(x => `<p class="hintline">${PLATFORMS[x].most} That is up to <b>${escH(money(c.currency, Math.round(p.perDay / n * PLATFORMS[x].over * 100) / 100))}</b> on one day for you. ${outside(PLATFORMS[x].mostUrl, "Read it at " + PLATFORMS[x].label)}</p>`).join("") : ""}
      ${c.platforms.filter(x => PLATFORMS[x].floor && c.currency !== "USD").map(x => `<p class="hintline">${PLATFORMS[x].floorText} Check what that is in ${escH(c.currency)}.</p>`).join("")}
      ${cautionHTML(c, "budget")}`;
  }

  function testHTML(c) {
    const t = testPlan(c), g = GOALS[c.goal], goalNoun = c.goal === "awareness" ? "10,000 views" : count(g.enough) + " " + g.more;
    if (!t) return `<p class="hintline">Not known yet? Leave it empty and start small. After 7 days you see the real cost.</p>`;
    const same = c.budgetType === "daily" && c.budget === t.day && plan(c).days === t.days;
    return `<div class="camp-test"><p><b>A small first test</b></p><p class="camp-test-sum"><strong>${escH(money(c.currency, t.day))}</strong> a day for ${t.days} days <span>${escH(money(c.currency, t.total))} in total</span></p>
      <p class="hintline">That pays for about ${goalNoun}, if ${c.goal === "awareness" ? "1,000 views really cost" : "one " + g.one + " really costs"} ${escH(money(c.currency, c.target))}. Fewer than that tells you little.</p>
      ${same ? '<p class="camp-inuse">In use</p>' : button("ghost", "use-test", c.id, "Use this test budget")}
      ${t.learn.map(x => `<p class="hintline">${PLATFORMS[x.p].learnText} At your cost that is about ${escH(money(c.currency, x.day))} a day. You can grow to that later. ${outside(PLATFORMS[x.p].learnUrl, "Read it at " + PLATFORMS[x.p].label)}</p>`).join("")}</div>`;
  }

  function limitHTML(c) {
    const l = limitFromSale(c), noun = GOALS[c.goal].one;
    if (!l) return "";
    const v = tidyMoney(l.limit), cur = x => escH(money(c.currency, tidyMoney(x)));
    return `<p class="hintline">${c.goal === "sales" ? `At ${cur(l.worth)} per order nothing is left for you. We suggest half: <b>${cur(l.limit)}</b>.` : `One ${noun} is worth about ${cur(l.worth)} to you. We suggest to pay a third of that at most: <b>${cur(l.limit)}</b>.`} This is our rule of thumb.</p>${c.target === v ? "" : `<button type="button" class="ghost small" ${attrs("use-limit", c.id, { view: String(v) })}>Use ${cur(l.limit)}</button>`}`;
  }

  /* ---------- Step 4: the ad ---------- */
  const currentAd = c => c.ads.find(a => a.id === openAd) || c.ads.find(a => !a.off) || c.ads[0];

  function limitsText(c, key, value) {
    const n = [...value.trim()].length;
    const over = c.platforms.filter(p => PLATFORMS[p][key] && n > PLATFORMS[p][key]);
    return { n, over, text: over.length ? over.map(p => `${PLATFORMS[p].label} may cut it after ${PLATFORMS[p][key]}`).join(". ") + "." : "" };
  }

  /* Where the ad shows up: [name, platform, best shape in words, best width / height]. */
  const PLACES = {
    feed: ["Facebook", "meta", "4:5, for example 1440 x 1800", .8], insta: ["Instagram", "meta", "4:5, for example 1440 x 1800", .8], story: ["Story and Reel", "meta", "9:16, for example 1080 x 1920", .5625],
    tiktok: ["TikTok", "tiktok", "9:16, for example 1080 x 1920", .5625], search: ["Google", "google", "", 0], linkedin: ["LinkedIn", "linkedin", "1:1, for example 1200 x 1200", 1]
  };
  const placesOf = c => { const list = Object.keys(PLACES).filter(k => c.platforms.includes(PLACES[k][1])); return list.length ? list : ["feed", "story"]; };

  /* Three texts made from the owner's own words with fixed patterns. No AI is asked. */
  const CALL = { leads: "Tap the button and leave your number.", messages: "Send us a message.", traffic: "Tap to see how it works.", awareness: "", sales: "Order today." };
  function variants(c) {
    const clean = v => v.trim().replace(/\s+/g, " ").replace(/[.!]+$/, ""), { what, gain, pain, price } = Object.fromEntries(Object.entries(c.offer).map(([k, v]) => [k, clean(v)]));
    if (!what || !gain) return [];
    const end = CALL[c.goal], join = list => list.filter(Boolean).join("\n"), dot = v => v ? cap(v) + (/[?]$/.test(v) ? "" : ".") : "", low = v => /^[A-Z][a-z]/.test(v) ? v[0].toLowerCase() + v.slice(1) : v;
    const head = Math.min(...c.platforms.map(p => PLATFORMS[p].headline).filter(Boolean), 40), h = (...list) => cap(list.find(v => v && v.length <= head) || cutAt(list.find(Boolean), head));
    return [
      { name: "Offer first", copy: join([dot(what), dot(gain), dot(price), end]), headline: h(what, price) },
      pain ? { name: "Problem first", copy: join([/\?$/.test(pain) ? cap(pain) : cap(pain) + "?", dot(what), dot(gain), end]), headline: h(gain, what) } : { name: "Benefit first", copy: join([dot(gain), `That is what you get with ${low(what)}.`, end]), headline: h(gain, what) },
      { name: "Short", copy: [dot(what), price ? dot(price) : dot(gain), c.goal === "awareness" ? "" : end].filter(Boolean).join(" "), headline: h(price && `${what}, ${price}`, what, price || gain) }
    ];
  }

  function variantsHTML(c) {
    const list = variants(c);
    return list.length ? `<ul class="camp-variants">${list.map((v, i) => `<li><b>${v.name}</b><p>${escH(v.copy)}</p><p class="camp-v-head">${escH(v.headline)}</p><span class="row">${button("ghost small", "variant", String(i), "Use this text")}${c.ads.length < AD_LIMIT ? button("plain", "variant-ad", String(i), "Make a second ad") : ""}</span></li>`).join("")}</ul><p class="hintline">Built from your words with fixed patterns. Read it once and make it sound like you.</p>`
      : '<p class="hintline">Fill in the first two lines to see three texts.</p>';
  }

  function adsHTML(c) {
    const ad = currentAd(c), places = placesOf(c), google = c.platforms.includes("google"), onlyGoogle = google && c.platforms.length === 1;
    if (!places.includes(shot)) shot = places[0];
    const offerOpen = dmOpen.offer ?? !ad.copy.trim(), ask = (k, label, hint, opt) => `<div><label class="flabel" for="camp-offer-${k}">${label}${opt ? ' <span class="meta-text">(optional)</span>' : ""}</label><input id="camp-offer-${k}" maxlength="200" data-camp-offer="${k}" value="${escH(c.offer[k])}" placeholder="${hint}" autocomplete="off"></div>`;
    return `<div class="camp-adbar" role="group" aria-label="Ads in this campaign">${c.ads.map(a => `<button type="button" class="camp-adtab${a.off ? " is-off" : ""}" ${attrs("ad", a.id)} id="camp-ad-${escH(a.id)}" aria-pressed="${a.id === ad.id}">${a.src ? `<img src="${escH(a.src)}" alt="">` : ""}<span>${escH(a.name)}${a.off ? ", off" : ""}</span></button>`).join("")}
        ${c.ads.length < AD_LIMIT ? '<button type="button" class="ghost small" id="camp-ad-new" data-camp-do="ad-new">+ Add ad</button>' : `<span class="hintline">${AD_LIMIT} ads is the most for one campaign.</span>`}</div>
      <div class="camp-two camp-ads"><section class="mod-card camp-stack" aria-label="${escH(ad.name)}">
        <div class="field"><label class="flabel" for="cm-ad-name">Ad name</label><input id="cm-ad-name" maxlength="60" data-ad-field="name" value="${escH(ad.name)}" autocomplete="off"></div>
        ${X.postHTML(c, ad)}
        ${onlyGoogle ? "" : `<div class="field"><span class="flabel" id="cp-pic">Picture or video</span>
          <div class="camp-drop${ad.src ? " has-pic" : ""}" id="camp-drop">
            ${ad.src ? `<img src="${escH(ad.src)}" alt="Picture for ${escH(ad.name)}">` : ""}
            <div><b>${ad.src ? escH(ad.fileName || (ad.src.startsWith("data:") ? "Picture added" : "Picture from a link")) : "Drop a picture or video here"}</b>
              <span>${ad.src ? ad.kind === "video" ? "The app keeps one still for the preview. Upload the video itself in the ad platform." : ad.src.startsWith("data:") ? "The app keeps a small copy. Upload the original in the ad platform." : escH(new URL(ad.src).hostname) : "JPG, PNG, WebP, MP4 or MOV"}</span>
              <span class="row"><label class="ghost small camp-file" for="camp-file">${ad.src ? "Change" : "Choose from device"}</label><input type="file" id="camp-file" accept="image/*,video/*" aria-labelledby="cp-pic">
              ${ad.src ? button("plain", "pic-remove", ad.id, "Remove") : ""}</span></div></div>
          <div class="camp-piclink"><label class="sr-only" for="camp-pic-link">Picture link</label><input id="camp-pic-link" type="url" inputmode="url" maxlength="2048" placeholder="Or paste a picture link" aria-describedby="camp-pic-error"><button type="button" class="ghost small" data-camp-do="pic-link">Use link</button></div>
          <div class="field-error" id="camp-pic-error" role="alert" hidden></div></div>`}
        <details class="camp-more camp-writer" data-dm-box="offer"${offerOpen ? " open" : ""}><summary><span><b>Help me write it</b><small>Answer in a few words, get three texts</small></span></summary>
          <div class="mod-form-grid">${ask("what", "What do you offer?", "12 edited reels every month")}${ask("gain", "What does the customer get from it?", "You post every week without editing")}${ask("pain", "What bothers them today?", "No time to edit your videos", true)}${ask("price", "Price or deal", "From 750 a month", true)}</div>
          <div id="camp-variants">${variantsHTML(c)}</div></details>
        <div class="field"><label class="flabel" for="cm-copy">${onlyGoogle ? "Description" : "Main text"}</label><textarea id="cm-copy" rows="${onlyGoogle ? 2 : 5}" maxlength="3000" data-ad-field="copy" placeholder="Say the problem, your offer and what to do next" aria-describedby="cm-copy-count">${escH(ad.copy)}</textarea><p class="hintline camp-count" id="cm-copy-count"></p></div>
        <div class="field"><label class="flabel" for="cm-headline">Headline</label><input id="cm-headline" maxlength="200" data-ad-field="headline" value="${escH(ad.headline)}" placeholder="12 reels edited every month" aria-describedby="cm-headline-count"><p class="hintline camp-count" id="cm-headline-count"></p></div>
        ${google ? `<div class="field"><label class="flabel" for="cm-more">More headlines for Google, one per line</label><textarea id="cm-more" rows="3" maxlength="900" data-ad-field="more" placeholder="Fixed monthly price&#10;Ready in 48 hours" aria-describedby="cm-more-count">${escH(ad.more)}</textarea><p class="hintline camp-count" id="cm-more-count"></p></div>
          <div class="field"><label class="flabel" for="cm-more-text">More descriptions for Google, one per line</label><textarea id="cm-more-text" rows="2" maxlength="900" data-ad-field="moreText" placeholder="Send your footage today. You get the first reel in two days." aria-describedby="cm-more-text-count">${escH(ad.moreText)}</textarea><p class="hintline camp-count" id="cm-more-text-count"></p></div>` : ""}
        ${onlyGoogle ? "" : `<div class="field camp-short"><label class="flabel" for="cm-cta">Button</label><select id="cm-cta" data-ad-field="cta">${options(CTAS.map(x => [x, x]), ad.cta)}</select></div>`}
        <div id="camp-ad-cautions"></div>
        <div class="row">${c.ads.length < AD_LIMIT ? button("ghost small", "ad-copy", ad.id, "Duplicate ad") : ""}${isLive(c) && c.ads.length > 1 ? button("ghost small", ad.off ? "ad-on" : "ad-off", ad.id, ad.off ? "Mark as on" : "Mark as off") : ""}${c.ads.length > 1 ? button("plain danger-text", "ad-delete", ad.id, "Delete ad") : ""}</div></section>
      <section class="mod-card camp-side camp-preview"><div class="mod-card-head"><h2>Ad preview</h2><div class="mod-tabs" role="group" aria-label="Preview as">${places.map(v => `<button type="button" data-camp-shot="${v}" id="camp-shot-${v}" aria-pressed="${v === shot}">${PLACES[v][0]}</button>`).join("")}</div></div>
        <div id="camp-ad-preview"></div><p class="hintline camp-fit" id="camp-fit"></p></section></div>`;
  }

  // Compares the shape of the picture with the shape this place shows.
  function fitText(place, w, h, small) {
    const [name, , want, best] = PLACES[place], r = w / h;
    if (!best) return "";
    if (small) return `Only ${w} pixels wide. Use a bigger picture, ${want}.`;
    if (Math.abs(r - best) < .04) return `The shape fits ${name}.`;
    if (best < .6) return `Not full screen in ${name}. Use ${want}.`;
    if (place === "linkedin") return r >= .78 && r <= 1.95 ? "The shape works on LinkedIn." : `LinkedIn shows it better in ${want}.`;
    return r < best ? `Taller than ${name} shows. The top and bottom are cut to 4:5.` : `It works in ${name}. A taller picture, ${want}, takes more of the screen.`;
  }

  /* The ad as it looks in the app of the platform: the text is cut where the platform cuts it. */
  function mockHTML(c, ad, place) {
    const land = landing(c), where = land.type === "chat" ? land.label : land.url ? new URL(land.url).hostname.replace(/^www\./, "") : "Your page address", p = PLACES[place][1], name = escH(ownName());
    const head = ad.headline.trim() || "Your headline", text = ad.copy.trim() || "Your main text shows here.", short = cutAt(text, PLATFORMS[p].copy), body = escH(short) + (short !== text ? " <span>See more</span>" : "");
    const pic = ad.src ? `<img src="${escH(ad.src)}" alt="">${ad.kind === "video" ? '<span class="camp-play" aria-hidden="true"></span>' : ""}` : '<span class="camp-nopic">No picture yet</span>', face = `<i aria-hidden="true">${escH([...ownName()][0].toUpperCase())}</i>`;
    if (place === "search") {
      const heads = headlinesOf(ad).slice(0, 3).map(x => cutAt(x, 30)), lines = descriptionsOf(ad).slice(0, 2).map(x => cutAt(x, 90));
      return `<div class="camp-search-ad"><small>Sponsored</small><div class="camp-search-top">${face}<span><b>${name}</b><em>${escH(where)}</em></span></div><h3>${escH(heads.join(" | ") || "Your headline")}</h3><p>${escH(lines.join(" ") || "Your description shows here.")}</p></div>`;
    }
    if (place === "story" || place === "tiktok") return `<div class="camp-story is-${place}">${pic}${place === "story" ? `<div class="camp-story-top">${face}<span><b>${name}</b><small>Sponsored</small></span></div>` : '<div class="camp-tt-side" aria-hidden="true"><i></i><i></i><i></i></div>'}
      <div class="camp-story-foot">${place === "tiktok" ? `<b>${name}</b>` : ""}<p>${body}</p>${place === "tiktok" ? "<small>Sponsored</small>" : ""}<span class="camp-cta">${escH(ad.cta)}</span></div></div>`;
    const bar = place === "insta" ? `<div class="camp-feed-foot is-insta"><b>${escH(ad.cta)}</b><span aria-hidden="true">›</span></div>` : `<div class="camp-feed-foot"><span><small>${escH(where)}</small><b>${escH(head)}</b></span><span class="camp-cta">${escH(ad.cta)}</span></div>`;
    const top = `<div class="camp-feed-top">${face}<span><b>${name}</b><small>${place === "linkedin" ? "Promoted" : "Sponsored"}</small></span></div>`, words = `<p>${place === "insta" ? `<b>${name}</b> ` : ""}${body}</p>`, shape = ad.w && ad.h ? Math.min(1.91, Math.max(.8, ad.w / ad.h)) : 1;
    const frame = `<div class="camp-feed-pic" data-dyn="aspect-ratio:${shape.toFixed(3)}">${pic}</div>`;
    return `<div class="camp-feed is-${place}">${top}${place === "insta" ? frame + bar + words : words + frame + bar}</div>`;
  }

  function paintAdPreview() {
    const c = get(openId), box = $("camp-ad-preview");
    if (!c || !box) return;
    c.ads = c.ads.map(a => ({ ...a, ...pendingAds[a.id] }));
    const ad = currentAd(c), fit = $("camp-fit");
    box.innerHTML = mockHTML(c, ad, shot);
    const img = box.querySelector("img"), say = (w, h, real) => { fit.textContent = fitText(shot, w, h, real && w < (shot === "tiktok" ? 540 : 600)); fit.hidden = !fit.textContent; };
    fit.hidden = true;
    if (img && ad.w && ad.h) say(ad.w, ad.h, true);
    else if (img) { const go = () => { if (img.isConnected && img.naturalWidth) { say(img.naturalWidth, img.naturalHeight, false); const f = img.closest(".camp-feed-pic"); if (f) f.style.setProperty("aspect-ratio", String(Math.min(1.91, Math.max(.8, img.naturalWidth / img.naturalHeight)))); } }; if (img.complete) go(); else img.addEventListener("load", go, { once: true }); }
    img?.addEventListener("error", e => { const s = document.createElement("span"); s.className = "camp-nopic"; s.textContent = "This picture link did not load"; e.target.replaceWith(s); fit.hidden = true; }, { once: true });
    for (const [id, key] of [["cm-copy-count", "copy"], ["cm-headline-count", "headline"]]) {
      const l = limitsText(c, key, ad[key]), el = $(id);
      if (el) { el.textContent = many(l.n, "character") + (l.text ? ". " + l.text : ""); el.classList.toggle("is-over", l.over.length > 0); }
    }
    for (const [id, list, need, max] of [["cm-more-count", headlinesOf(ad), 3, 30], ["cm-more-text-count", descriptionsOf(ad), 2, 90]]) {
      const el = $(id), long = list.filter(x => [...x].length > max);
      if (el) { el.textContent = `${list.length} of at least ${need}, with the one above.` + (long.length ? ` ${many(long.length, "line is", "lines are")} longer than ${max} characters.` : ""); el.classList.toggle("is-over", long.length > 0 || list.length < need); }
    }
    const warn = $("camp-ad-cautions");
    if (warn) warn.innerHTML = cautionHTML({ ...c, ads: [ad] }, "ad");
  }

  function jpeg(source, w, h) {
    let side = 1080, q = .84;
    for (let i = 0; i < 14; i++) {
      const s = Math.min(1, side / Math.max(w, h)), cv = document.createElement("canvas");
      cv.width = Math.max(1, Math.round(w * s)); cv.height = Math.max(1, Math.round(h * s));
      const g = cv.getContext("2d");
      g.fillStyle = "white"; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(source, 0, 0, cv.width, cv.height);
      const data = cv.toDataURL("image/jpeg", q);
      if (data.length <= PIC_CHARS) return data;
      if (q > .6) q -= .08; else side *= .82;
    }
    throw new Error("too large");
  }

  const waitFor = (el, ok) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("timeout")), 10000);
    el.addEventListener(ok, () => { clearTimeout(timer); resolve(); }, { once: true });
    el.addEventListener("error", () => { clearTimeout(timer); reject(new Error("unreadable")); }, { once: true });
  });

  async function readPicture(file) {
    const url = URL.createObjectURL(file);
    try {
      if (file.type.startsWith("video/")) {
        const v = document.createElement("video");
        v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = url;
        await waitFor(v, "loadeddata");
        const at = Math.min(1, (v.duration || 1) / 3);
        if (at > 0) { const seeked = waitFor(v, "seeked"); v.currentTime = at; await seeked; }
        return { src: jpeg(v, v.videoWidth, v.videoHeight), kind: "video", w: v.videoWidth, h: v.videoHeight };
      }
      const img = new Image();
      img.src = url;
      await waitFor(img, "load");
      return { src: jpeg(img, img.naturalWidth, img.naturalHeight), kind: "image", w: img.naturalWidth, h: img.naturalHeight };
    } finally { URL.revokeObjectURL(url); }
  }

  function picError(text) {
    const el = $("camp-pic-error");
    if (el) { el.textContent = text; el.hidden = !text; }
  }

  async function addPicture(file) {
    if (!file) return;
    flush();
    const id = openId, adId = currentAd(get(id)).id, drop = $("camp-drop");
    picError("");
    if (!/^(image|video)\//.test(file.type)) return picError("Choose a picture or a video file.");
    drop?.setAttribute("aria-busy", "true");
    try {
      const pic = await readPicture(file);
      if (edit(id, c => { const a = c.ads.find(x => x.id === adId); if (!a) return false; Object.assign(a, pic, { fileName: String(file.name || "").slice(0, 160) }); })) { paintAds(); note("Saved on this device"); }
    } catch {
      picError(file.type.startsWith("video/") ? "This video could not be read. Try an MP4, or add a picture from it." : "This picture could not be read. Try a JPG or PNG.");
    } finally { drop?.removeAttribute("aria-busy"); }
  }

  /* ---------- Step 5: where people land ---------- */
  function landingHTML(c) {
    const land = landing(c), form0 = land.type === "form", pages = projects(), own = !form0 && !c.funnelId && (c.destinationUrl || landOther), flow = flowOf(c), chat = c.goal === "messages", wa = chat && (c.chatApp === "WhatsApp" || c.platforms.some(x => x !== "meta"));
    const form = chat ? `<h3 id="cp-land">Where people write to you</h3>
        <div class="mod-form-grid"><div><label class="flabel" for="cm-chat">Chat app</label><select id="cm-chat" data-camp-field="chatApp">${options(CHAT_APPS.map(x => [x, x]), c.chatApp)}</select></div>
        <div><label class="flabel" for="cm-flow">Your first reply</label><select id="cm-flow" data-camp-field="flowId"><option value="">None</option>${options(aiConfig.flows.map(f => [f.id, f.name]), flow?.id || "")}</select></div></div>
        <div class="field"><label class="flabel" for="cm-hello">First message, ready for them to send</label><input id="cm-hello" maxlength="200" data-camp-field="hello" value="${escH(c.hello)}" placeholder="Hi, I saw your ad and I want to know more." autocomplete="off"><p class="hintline">We add “(${escH(refOf(c))})”. That code ties the chat to this campaign.</p></div>
        ${wa ? `<div class="field camp-short"><label class="flabel" for="cm-phone">Your WhatsApp number <span class="meta-text">(for a link)</span></label><input id="cm-phone" type="tel" inputmode="tel" maxlength="30" data-camp-field="phone" value="${escH(c.phone)}" placeholder="+92 300 1234567" autocomplete="off"></div>` : ""}
        <button type="button" class="plain camp-link" data-camp-do="edit-flow" data-id="${escH(flow?.id || "")}">Edit saved replies</button>`
      : `<h3 id="cp-land">${form0 ? "Form people fill in" : "Page people open"}</h3><div class="field"><label class="flabel" for="cm-funnel">${X.canForm(c) ? "Page or form" : "Site or funnel"}</label><select id="cm-funnel" data-camp-land>
          <option value="">Choose a page</option>${land.type === "missing" ? `<option value="${escH(c.funnelId)}" selected>${escH(land.label)} (deleted)</option>` : ""}${options(pages.map(p => [p.id, p.name]), c.funnelId)}<option value="other"${own ? " selected" : ""}>Another web address</option>${X.canForm(c) ? `<option value="form"${form0 ? " selected" : ""}>Form inside ${escH(X.formPlace(c))}</option>` : ""}</select></div>
        ${form0 ? X.formHTML(c) : ""}${own ? `<div class="field"><label class="flabel" for="cm-destination">Web address</label><input id="cm-destination" type="url" inputmode="url" maxlength="2048" value="${escH(c.destinationUrl)}" placeholder="https://example.com/offer" aria-describedby="campaign-destination-error"><div id="campaign-destination-error" class="field-error" role="alert" hidden></div></div>` : ""}
        ${land.type === "project" ? `<div class="camp-line"><span>${land.url ? escH(land.url) : "This page has no web address yet. An ad needs one."}</span>${land.url
          ? `<a class="camp-link" id="camp-land-address" href="${escH(land.url)}" target="_blank" rel="noopener noreferrer">Open page</a>` : `<button type="button" class="ghost small" id="camp-land-address" data-camp-do="site" data-id="${escH(land.id)}" data-view="publish">Add the address</button>`}
          <button type="button" class="plain camp-link" data-camp-do="site" data-id="${escH(land.id)}" data-view="edit">Edit page</button></div>` : ""}
        ${!pages.length && !own && !form0 ? '<p class="hintline">You have no pages yet. Make one, then come back. This campaign waits for you.</p><button type="button" class="ghost small" data-camp-do="sites">Make a page</button>' : ""}`;
    return `<div class="camp-two camp-even"><div class="camp-stack"><section class="mod-card camp-stack" aria-labelledby="cp-land">${form}${cautionHTML(c, "landing")}</section>
        <section class="mod-card camp-stack" aria-labelledby="cp-links"><h3 id="cp-links">${form0 ? "Leads that count" : "Links that count"}</h3><div id="camp-links"></div></section></div>
      <section class="mod-card camp-match" aria-labelledby="cp-match"><div><h3 id="cp-match">${chat ? "What they see" : "Do these two say the same?"}</h3><p class="hintline">${chat ? "The first message is ready. They only press send." : `People leave when the ${form0 ? "form" : "page"} talks about something else than the ad.`}</p></div>${matchHTML(c)}</section></div>`;
  }

  /* The ad and the first screen of the page next to each other, or the chat that opens. */
  function matchHTML(c) {
    const ad = currentAd(c), land = landing(c), flow = flowOf(c), place = placesOf(c)[0];
    const small = `<div class="camp-phone is-ad"><span class="camp-phone-tag">The ad</span>${place === "search" ? mockHTML(c, ad, "search") : `<div class="camp-phone-pic">${ad.src ? `<img src="${escH(ad.src)}" alt="">` : '<span class="camp-nopic">No picture yet</span>'}</div><b>${escH(ad.headline.trim() || "Your headline")}</b><p>${escH(cutAt(ad.copy.trim() || "Your main text shows here.", 90))}</p><span class="camp-cta">${escH(ad.cta)}</span>`}</div>`;
    let next;
    if (land.type === "form") next = X.formMock(c);
    else if (land.type === "chat") next = `<div class="camp-phone is-chat"><span class="camp-phone-tag">${escH(c.chatApp)}</span><p class="is-them">${escH(firstMessage(c))}</p>${flow ? `<p class="is-you">${escH([flow.dmMessage, flow.captureLead ? flow.leadPrompt : ""].filter(Boolean).join("\n\n"))}</p>` : '<p class="hintline">Choose a first reply to see it here.</p>'}</div>`;
    else {
      const s = land.type === "project" ? firstScreen(land.id) : null;
      next = `<div class="camp-phone is-page"${s?.accent ? ` data-dyn="--page:${s.accent}"` : ""}><span class="camp-phone-tag">Your page</span>${s ? `<div class="camp-page-top"><b>${escH(s.heading || "No heading yet")}</b><p>${escH(cutAt(s.body, 110))}</p>${s.cta ? `<span class="camp-cta">${escH(s.cta)}</span>` : ""}</div>${s.form ? '<div class="camp-page-form" aria-hidden="true"><i></i><i></i></div><small>Has a form</small>' : "<small>No form on this page</small>"}`
        : `<p class="hintline">${land.type === "url" ? `Open ${escH(land.label)} and compare it yourself.` : land.type === "project" ? "This page has no preview here. Open it and compare." : "Choose a page to see it here."}</p>`}</div>`;
    }
    return `<div class="camp-pair">${small}<span class="camp-pair-go" aria-hidden="true">›</span>${next}</div>`;
  }

  const copyRow = (icon, title, text) => `<li><span class="camp-pick-ico">${icon}</span><span class="camp-link-text"><b>${escH(title)}</b><span>${escH(text)}</span></span><button type="button" class="ghost small" data-camp-copy="${escH(text)}" aria-label="Copy: ${escH(title)}">Copy</button></li>`;

  function linksHTML(c) {
    const land = landing(c), wa = waLink(c);
    const tag = `<div class="field"><label class="flabel" for="cm-tag">Campaign tag</label><input id="cm-tag" maxlength="60" data-camp-field="utmCampaign" value="${escH(c.utmCampaign)}" autocomplete="off" spellcheck="false">
      <p class="hintline">People saved in Contacts with this tag show up in the results. Keep it the same after launch.</p></div>`;
    if (c.goal === "messages") return `<ul class="camp-links">${copyRow(drawn("messages"), "First message", firstMessage(c))}${wa ? copyRow(typeof platIcon === "function" ? platIcon("WhatsApp Business") : "", "WhatsApp link", wa) : ""}</ul>
      <p class="hintline">${wa ? "Use the link in your bio, posts and page. The ad opens the chat by itself." : "Paste the first message in the ad platform. It is asked for in the launch steps."}</p>${tag}`;
    if (land.type === "form") return `<p class="hintline">There is no link to share. The leads you bring in from the form get this tag.</p>${tag}`;
    if (!land.url) return `<p class="hintline">Choose a page with a web address. The link for each platform appears here.</p>${tag}`;
    return `<p class="hintline">The launch steps use these links. You can see later which platform brought each person.</p>
      <ul class="camp-links">${c.platforms.map(p => copyRow(brand(p), PLATFORMS[p].label, trackedLink(c, p, "paid", ""))).join("") || '<li class="hintline">Choose a platform first.</li>'}</ul>${tag}`;
  }

  // Everything on a planning step that follows from its fields, without touching the field being typed in.
  function paintPlanSide() {
    const c = get(openId);
    if (!c) return;
    if ($("camp-money-now")) {
      const wrong = Boolean(c.startDate && c.endDate && c.endDate < c.startDate), err = $("cm-date-error");
      err.hidden = !wrong; err.textContent = wrong ? "The end date is before the start date." : "";
      $("cm-end").setAttribute("aria-invalid", String(wrong));
      $("camp-money-now").innerHTML = moneyNowHTML(c);
      $("camp-test").innerHTML = testHTML(c);
      if ($("camp-limit")) $("camp-limit").innerHTML = limitHTML(c);
    }
    if ($("camp-links") && document.activeElement?.id !== "cm-tag") $("camp-links").innerHTML = linksHTML(c);
    if ($("camp-variants")) $("camp-variants").innerHTML = variantsHTML(c);
    paintFoot();
  }

  function paintHead() {
    const c = get(openId);
    if (!c) return;
    if ($("camp-title")) $("camp-title").textContent = c.name;
    if ($("camp-sub")) $("camp-sub").textContent = headLine(c);
    const steps = document.querySelector("#s-campaigns .camp-steps");
    if (steps) keepFocus(() => { steps.outerHTML = stepperHTML(c); });
  }

  /* ---------- Step 6: check and approve ---------- */
  function checkHTML(c, x, first) {
    const act = x.manual ? `<label class="camp-tick"><input type="checkbox" data-camp-check="${x.id}" id="camp-check-${x.id}"${x.done ? " checked" : ""}><span>Done</span></label>`
      : x.done ? "" : x.approve ? `<span class="row">${button(first ? "btn" : "ghost small", "approve", c.id, "Approve budget")}${button("plain", "ask", c.id, c.status === "draft" ? "Ask for approval" : "Copy message again")}</span>`
      : button(first ? "btn" : "ghost small", "open", c.id, "Fix", { view: x.step, focus: x.focus, ad: x.ad });
    return `<li class="camp-check${x.done ? " is-done" : ""}"><span class="camp-check-mark" aria-hidden="true"></span><div><b>${escH(x.label)}</b><span class="sr-only">${x.done ? "Done" : "To do"}</span><p class="hintline">${escH(cutAt(x.done ? x.ok || "" : x.todo || "", 160))}</p></div>${act}</li>`;
  }

  function checkStepHTML(c) {
    const list = checks(c), open = list.filter(x => !x.done), done = list.filter(x => x.done), warn = cautions(c), ad = currentAd(c), place = placesOf(c)[0], live = c.ads.filter(a => !a.off);
    return `<div class="camp-two camp-even"><div class="camp-stack">
        <section class="mod-card" aria-labelledby="cl-check"><div class="mod-card-head"><h3 id="cl-check">${open.length ? "Still open" : "Everything is ready"}</h3><span class="resultcount">${done.length} of ${list.length} done</span></div>
          ${open.length ? `<ul class="camp-checks">${open.map(x => checkHTML(c, x, x === open.find(y => !y.manual))).join("")}</ul>` : ""}
          ${done.length ? `<details class="camp-more camp-donebox" data-dm-box="done"${dmOpen.done || !open.length ? " open" : ""}><summary><span><b>${open.length ? "Already done" : "What is set"}</b></span></summary><ul class="camp-checks">${done.map(x => checkHTML(c, x)).join("")}</ul></details>` : ""}</section>
        ${warn.length ? `<section class="mod-card" aria-labelledby="cl-warn"><h3 id="cl-warn">Look at these before you spend money</h3><ul class="camp-cautions">${warn.map(x => `<li>${drawn("warn", 18)}<span>${escH(x.text)}</span>${button("plain", "open", c.id, "Look", { view: x.focus.startsWith("camp-setup") ? "landing" : x.step, focus: x.focus })}</li>`).join("")}</ul><p class="hintline">These do not stop you. The platform makes its own review.</p></section>` : ""}</div>
      <section class="mod-card camp-stack" aria-labelledby="cl-share"><div><h3 id="cl-share">What you are about to launch</h3></div>
        <div class="camp-sum"><div class="camp-sum-ad">${mockHTML(c, ad, place)}${live.length > 1 ? `<small>${escH(ad.name)}, 1 of ${live.length} ads</small>` : ""}</div>
        <dl class="camp-facts">${[["Goal", GOALS[c.goal].label], ["For", c.audience || "Not written yet"], ["Where", [c.places, c.ages && "age " + c.ages].filter(Boolean).join(", ")], ["On", platformsShort(c)], ["Costs", budgetShort(c)], ["Runs", datesShort(c)], ["Opens", landing(c).label]].filter(([, v]) => v).map(([k, v]) => `<div><dt>${k}</dt><dd>${escH(cutAt(v, 140))}</dd></div>`).join("")}</dl></div>
        <div class="camp-share"><p class="hintline">Someone else has to say yes? Give them one page they can open or print.</p><div class="row">${button("ghost small", "brief", c.id, "Download brief")}${button("ghost small", "brief-copy", c.id, "Copy as text")}${button("ghost small", "csv", c.id, "Download CSV")}</div></div></section></div>`;
  }

  /* ---------- Step 7: launch ---------- */
  // The budget one platform gets, as the owner types it there.
  const spendText = c => c.budget > 0 ? money(c.currency, Math.round(c.budget / (c.platforms.length || 1) * 100) / 100) + (c.budgetType === "total" ? " in total" : " a day") : "Not set";
  function spendOn(c) {
    const n = c.platforms.length || 1, v = c.budget > 0 ? Math.round(c.budget / n * 100) / 100 : null;
    return v === null ? "" : `${c.currency} ${v}${c.budgetType === "total" ? " in total" : " a day"}${n > 1 ? `, an equal part of ${money(c.currency, c.budget)}` : ""}`;
  }
  const placeUrl = (c, p, a) => c.goal === "messages" ? (p === "meta" ? "" : waLink(c)) : trackedLink(c, p, "paid", slugify(a.name));

  /* The screens of each platform in their own order, read in their help pages. Lines: put = copy this value,
     pick = choose this, tell = what to know. The names of the buttons there change now and then. */
  function screens(c, p) {
    const d = PLATFORMS[p], chat = c.goal === "messages", flow = flowOf(c), goal = GOALS[c.goal].ask[p], pl = plan(c), n = c.platforms.length || 1;
    const put = (k, v, none) => ({ k, v, none }), pick = (k, v) => ({ k, pick: v }), tell = t => ({ t });
    const start = put("Start date", c.startDate && showDay(c.startDate, true)), end = c.endDate ? put("End date", showDay(c.endDate, true)) : pick("End date", "None"), special = pick("Special ad category", c.category ? CATEGORIES[c.category] : "None");
    const budget = put(c.budgetType === "total" ? "Lifetime budget" : "Daily budget", spendOn(c)), people = [put("Location", c.places), put("Age", c.ages), put("Audience", c.audience), ...X.audienceLines(c, p)], form = landing(c).type === "form", formScreen = form ? [{ id: "form", t: "Form", lines: X.formLines(c, p) }] : [];
    const live = c.ads.filter(a => !a.off), file = a => ({ k: a.kind === "video" ? "Video" : "Picture", pic: a }), url = a => placeUrl(c, p, a), tracked = hasSetup(p, "tracking");
    const made = { meta: () => [
        { id: "start", t: "Start", lines: [tell("Press Create."), pick("Buying type", "Auction"), pick("Campaign objective", goal), tell("Press Continue.")] },
        { id: "campaign", t: "Campaign", lines: [put("Campaign name", c.name), pick("Budget", "Ad set budget"), pick("A/B test", "Off"), special, tell("Press Next.")] },
        { id: "set", t: "Ad set", lines: [
          ...(chat ? [pick("Conversion location", "Message destinations"), pick("Message destination", c.chatApp), pick("Performance goal", "Conversations")]
            : c.goal === "awareness" ? [pick("Performance goal", "Reach")] : form ? [pick("Conversion location", "Instant forms"), pick("Performance goal", "Leads")] : [pick("Conversion location", "Website"), pick("Performance goal", c.goal === "traffic" || !tracked ? "Link clicks" : "Conversions"), ...(!tracked && c.goal !== "traffic" ? [tell("You have not ticked the Meta Pixel, so Meta cannot look for " + GOALS[c.goal].more + " yet. Set up the Pixel, or choose Traffic.")] : [])]),
          budget, start, end, ...people, pick("Placements", "Leave the suggestion on"), tell("Press Next.")] },
        ...live.map(a => ({ id: "ad:" + a.id, t: a.name, lines: [put("Ad name", a.name), pick("Identity", "Your Facebook Page and Instagram account"), ...(X.usesPost(a, p) ? X.postLines(a, p) : [pick("Ad setup", `Create ad, ${a.kind === "video" ? "single video" : "single image"}`), file(a), put("Primary text", a.copy), put("Headline", a.headline)]), pick("Call to action", a.cta),
          ...(chat ? [put("Greeting in the message template", flow ? [flow.dmMessage, flow.captureLead ? flow.leadPrompt : ""].filter(Boolean).join("\n\n") : "", "No first reply chosen"), put("Ready message for the customer", firstMessage(c))] : form ? [pick("Destination", "Instant form")] : [put("Website URL", url(a)), tell("This link already has your campaign tag, so leave URL parameters empty.")])] })),
        ...formScreen,
        { id: "publish", t: "Publish", lines: [tell("Look at the preview for each place, then press Publish. " + d.review)] }],
      google: () => [
        { id: "start", t: "Start", lines: [tell("Open Campaigns, press the plus button, then New campaign."), pick("Objective", goal), pick("Campaign type", "Search"), tell("Check the conversion goals, then press Continue.")] },
        { id: "campaign", t: "Settings", lines: [put("Campaign name", c.name), pick("Bidding focus", tracked ? "Conversions" : "Clicks"), ...(tracked ? [] : [tell("Without conversion tracking Google cannot look for " + GOALS[c.goal].more + ", so start with clicks.")]), pick("Networks", "Turn Display Network off for a first test"), put("Locations", c.places), pick("Languages", "The language of your ad"), ...X.audienceLines(c, p), start, end] },
        { id: "set", t: "Keywords", lines: [put("Keywords", splitList(c.keywords.replace(/\n/g, ",")).join("\n"))] },
        ...live.map(a => ({ id: "ad:" + a.id, t: a.name, lines: [put("Final URL", url(a)), ...headlinesOf(a).slice(0, 15).map((h, i) => put("Headline " + (i + 1), h)), ...descriptionsOf(a).slice(0, 4).map((h, i) => put("Description " + (i + 1), h))] })),
        { id: "publish", t: "Budget and publish", lines: [put("Average daily budget", pl.perDay !== null ? c.currency + " " + Math.round(pl.perDay / n * 100) / 100 : spendOn(c)), tell("Read the overview, then press Publish. " + d.review)] }],
      tiktok: () => [
        { id: "start", t: "Start", lines: [tell("Press Create ad."), pick("Objective", goal), pick("Campaign type", "Manual campaign"), tell("Press Continue.")] },
        { id: "campaign", t: "Campaign", lines: [put("Campaign name", c.name), special, pick("Split test and campaign budget", "Off")] },
        { id: "set", t: "Ad group", lines: [put("Ad group name", c.name), pick("Placement", "TikTok"), ...(form ? [pick("Optimization location", "Instant form")] : []), ...people, budget, start, end, tell("Leave bidding as it is.")] },
        ...live.map(a => ({ id: "ad:" + a.id, t: a.name, lines: [put("Ad name", a.name), ...(X.usesPost(a, p) ? X.postLines(a, p) : [pick("Identity", "Your TikTok account"), pick("Format", a.kind === "video" ? "Single video" : "Single video, or Carousel for pictures"), file(a), put("Text", a.copy)]), pick("Call to action", a.cta), form ? pick("Destination", "Instant form") : put("URL", url(a))] })),
        ...formScreen,
        { id: "publish", t: "Submit", lines: [tell("Look at the preview, then press Submit. " + d.review)] }],
      linkedin: () => [
        { id: "start", t: "Start", lines: [tell("Press Create, then Campaign."), put("Campaign name", c.name), pick("Objective", goal), pick("Budget optimization", "Off")] },
        { id: "set", t: "Audience and budget", lines: [put("Location", c.places), put("Audience", c.audience), ...X.audienceLines(c, p), tell("Choose job titles, industries or company sizes. LinkedIn needs 300 people and suggests 50,000."), pick("Ad format", "Single image"), pick("Placement", "LinkedIn"), budget, start, end, pick("Bidding", "Maximum delivery")] },
        ...live.map(a => ({ id: "ad:" + a.id, t: a.name, lines: [put("Ad name", a.name), ...(X.usesPost(a, p) ? X.postLines(a, p) : [file(a), put("Introductory text", a.copy), put("Headline", a.headline)]), put("Destination URL", url(a)), pick("Call to action", a.cta)] })),
        { id: "publish", t: "Review and launch", lines: [tell("Read the overview, add your payment method if LinkedIn asks for it, then launch. " + d.review)] }]
    }[p]();
    return made.map(s => ({ ...s, key: p + ":" + s.id, done: c.sheet.includes(p + ":" + s.id) }));
  }

  // Ads made after launch are not in the ad platform yet.
  const freshAds = c => isLive(c) && c.status !== "finished" ? c.ads.filter(a => a.added && !a.off && !c.platforms.every(p => c.sheet.includes(p + ":ad:" + a.id))) : [];

  const asText = (c, p) => [PLATFORMS[p].manager.toUpperCase(), ...screens(c, p).map(s => "\n" + s.t + "\n" + s.lines.map(l => l.t || (l.pic ? l.k + ": " + (l.pic.fileName || "your file") : l.pick ? l.k + ": " + l.pick : l.v ? l.k + ": " + l.v : "")).filter(Boolean).join("\n"))].join("\n");

  function lineHTML(l) {
    if (l.t) return `<li class="is-tell">${escH(l.t)}</li>`;
    if (l.pick) return `<li><span>${escH(l.k)}</span><p class="is-pick">${escH(l.pick)}</p></li>`;
    if (l.pic) { const a = l.pic, own = a.src.startsWith("data:"); return `<li><span>${escH(l.k)}</span><p class="camp-line-pic">${a.src ? `<img src="${escH(a.src)}" alt="">` : ""}<span>${escH(a.fileName || (a.src ? "Picture added" : "Nothing added yet"))}${own ? `<small>${a.kind === "video" ? "Upload the video from your device. Only a still is kept here." : "Use the original from your device if you have it. Only a small copy is kept here."}</small>` : ""}</span></p>${a.src && a.kind !== "video" ? own ? button("ghost small", "pic-save", a.id, "Download") : outside(a.src, "Open picture", "ghost small") : ""}</li>`; }
    return `<li><span>${escH(l.k)}</span><p>${l.v ? escH(l.v) : `<span class="meta-text">${escH(l.none || "Not set")}</span>`}</p>${l.v ? `<button type="button" class="ghost small" data-camp-copy="${escH(l.v)}" aria-label="Copy ${escH(l.k.toLowerCase())}">Copy</button>` : ""}</li>`;
  }

  const screensHTML = (list, at) => `<ol class="camp-screens">${list.map((s, i) => `<li class="${s.done ? "is-done" : ""}${s.key === at ? " is-open" : ""}"><h4><button type="button" ${attrs("screen", s.key)} id="camp-screen-${escH(s.key.replace(/:/g, "-"))}" aria-expanded="${s.key === at}"><i aria-hidden="true">${s.done ? drawn("check", 14) : i + 1}</i><span>${escH(s.t)}</span><span class="sr-only">${s.done ? "Done" : "To do"}</span></button></h4>
          ${s.key === at ? `<ul class="camp-lines">${s.lines.map(lineHTML).join("")}</ul><div class="row">${s.done ? button("ghost small", "screen-undo", s.key, "Not done yet") : button("ghost", "screen-done", s.key, i === list.length - 1 ? "Done" : "Done, next screen")}</div>` : ""}</li>`).join("")}</ol>`;

  /* With a connected account the app creates the campaign, always switched off. The way by hand stays below it. */
  function createHTML(c, p, acc, made, tabs, list, at, done) {
    const d = PLATFORMS[p], open = checks(c).filter(x => !x.done), bad = accountTrouble(acc), other = !bad && otherMoney(c, acc), busy = making === p, stop = made ? "" : createStop(c, p), hand = X.byHandNote(c, p);
    const byHand = `<details class="camp-more camp-card" data-dm-box="hand"${dmOpen.hand ?? Boolean(stop) ? " open" : ""}><summary><span><b>${made ? "Look the fields up" : "Create it by hand instead"}</b><small>${done ? `${done} of ${list.length} screens done` : `Every field for ${escH(d.manager)}, ready to copy`}</small></span></summary><div class="row">${outside(d.url, "Open " + d.manager, "ghost")}<button type="button" class="ghost" data-camp-do="copy-all" data-id="${escH(c.id)}">Copy everything</button></div>${screensHTML(list, at)}</details>`;
    const facts = (rows, id) => `<dl class="camp-facts camp-facts-row"${id ? ` id="${id}"` : ""}>${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${escH(v)}</dd></div>`).join("")}</dl>`;
    const main = made ? `<section class="mod-card camp-stack" aria-labelledby="camp-made"><div><h3 id="camp-made" tabindex="-1">Created in ${d.label}, switched off</h3><p class="hintline">Nothing is shown and nothing is spent until you switch it on in ${escH(d.manager)}. This app cannot do that for you.</p></div>
        <ol class="camp-now"><li><b>Look at it there once</b><span>Check the picture, the text and the budget of ${escH(spendText(c))}.</span></li>${hand ? `<li><b>Choose your audience</b><span>${escH(hand)}</span></li>` : ""}<li><b>Turn on the switch</b><span>For the campaign, and for the ad set and the ad if they are off. ${escH(d.review)}</span></li><li><b>Come back and say so</b><span>Then the numbers are read here every day.</span></li></ol>
        <div class="row">${outside(made.url || d.url, `Open it in ${d.manager}`, "btn")}${button("ghost", "live", c.id, "I switched it on")}</div></section>`
      : `<section class="mod-card camp-stack" aria-labelledby="camp-make"><div><h3 id="camp-make">Create it in ${d.label}</h3><p class="hintline">The campaign, the audience, the budget and ${many(c.ads.filter(a => !a.off).length, "ad")} are sent to your ad account. It arrives switched off.</p></div>
        ${facts([["Ad account", acc.name], ["Budget", spendText(c)], ["Dates", datesShort(c)], ["Opens", placeUrl(c, p, c.ads[0]).replace(/^https?:\/\/|\?.*$/g, "") || (c.goal === "messages" ? c.chatApp : landing(c).type === "form" ? "The form" : "Not set")]])}
        ${bad ? `<p class="camp-openline">${drawn("warn", 18)}<span>${bad} ${acc.status === "expired" ? '<button type="button" class="plain camp-link" data-camp-do="reconnect">Reconnect</button>' : outside(SETUP[p].find(x => x.id === "payment").url, "Fix it at " + d.label)}</span></p>` : other ? `<p class="camp-openline">${drawn("warn", 18)}<span>The ad account counts in ${escH(acc.currency)}, this plan in ${escH(c.currency)}. ${button("plain camp-link", "open", c.id, "Change the budget", { view: "budget" })}</span></p>` : open.length ? `<p class="camp-openline">${drawn("warn", 18)}<span>${escH(many(open.length, "thing is", "things are"))} still open in the check. ${button("plain camp-link", "open", c.id, "Show", { view: "check" })}</span></p>` : ""}
        ${stop ? `<p class="camp-openline">${drawn("warn", 18)}<span>${escH(stop)}</span></p>` : hand ? `<p class="hintline">${escH(hand)}</p>` : ""}
        ${makeError ? `<p class="field-error" role="alert">${escH(makeError)}</p>` : ""}
        <div class="row"><button type="button" class="btn" id="camp-create" ${attrs("create", c.id)}${bad || other || stop || open.length || making ? " disabled" : ""}${busy ? ' aria-busy="true"' : ""}>${busy ? `Creating in ${d.label}` : `Create in ${d.label}, switched off`}</button></div>
        <p class="hintline">You switch it on yourself. This app never switches an ad on and never raises a budget.</p></section>`;
    return `<div class="camp-stack">${tabs}${main}<div class="camp-folds">${byHand}${postsHTML(c)}</div></div>`;
  }

  function launchHTML(c) {
    if (!c.platforms.includes(sheetOf)) sheetOf = c.platforms[0] || "";
    const p = sheetOf, live = isLive(c), fresh = freshAds(c);
    if (!p) return `<div class="empty camp-empty"><b>Choose a platform first.</b><p>Then you get its screens here, with every field ready to copy.</p>${button("btn", "open", c.id, "Choose a platform", { view: "audience", focus: "cm-platform-meta" })}</div>`;
    const d = PLATFORMS[p], onlyNew = live && fresh.length > 0, list = screens(c, p).filter(s => !onlyNew || fresh.some(a => s.id === "ad:" + a.id)), done = list.filter(s => s.done).length, all2 = done === list.length, open = checks(c).filter(x => !x.done);
    const at = openScreen && list.some(s => s.key === openScreen) ? openScreen : openScreen === "none" ? "" : list.find(s => !s.done)?.key || "";
    const acc = accountFor(c, p), made = c.made[p], tabs = c.platforms.length > 1 ? `<div class="mod-tabs" role="group" aria-label="Ad platform">${c.platforms.map(x => `<button type="button" data-camp-sheet="${x}" id="camp-sheet-${x}" aria-pressed="${x === p}">${PLATFORMS[x].label}</button>`).join("")}</div>` : "";
    if (!live && (made || acc)) return createHTML(c, p, acc, made, tabs, list, at, done);
    const sheet = `<section class="mod-card camp-sheet" aria-labelledby="cl-sheet"><div class="mod-card-head"><div><h3 id="cl-sheet">${onlyNew ? "Add the new ad in " : "In "}${d.manager}</h3><p class="hintline" id="camp-scope">${onlyNew ? "Open your campaign there and add this ad to it." : `The same order as the screens there. We read them on ${RULES_READ}, so a button can have another name.`}</p></div>
        <span class="resultcount" id="camp-sheet-count">${done} of ${list.length} done</span></div>
        ${tabs}
        <div class="row">${outside(d.url, "Open " + d.manager, all2 || live && !onlyNew ? "ghost" : "btn").replace("<a ", '<a id="camp-manager" ')}<button type="button" class="ghost" data-camp-do="copy-all" data-id="${escH(c.id)}">Copy everything</button></div>
        ${screensHTML(list, at)}</section>`;
    if (live && !onlyNew) return `<div class="camp-stack">${statusCard(c)}<details class="camp-more camp-card" data-dm-box="sheet"${dmOpen.sheet ? " open" : ""}><summary><span><b>Launch steps again</b><small>All fields, ready to copy</small></span></summary>${sheet}</details>${postsHTML(c)}</div>`;
    return `<div class="camp-two camp-launch"><div class="camp-stack">${sheet}${onlyNew ? "" : postsHTML(c)}</div>
      <div class="camp-stack">${live ? statusCard(c) : `<section class="mod-card camp-stack camp-golive" aria-labelledby="cl-live"><div><h3 id="cl-live">Is it on in ${c.platforms.length > 1 ? "the ad platforms" : d.label}?</h3><p class="hintline">Say so here. Then this page asks you for the numbers and tells you what to do with them.</p></div>
        ${open.length ? `<p class="camp-openline">${drawn("warn", 18)}<span>${escH(many(open.length, "thing is", "things are"))} still open in the check. ${button("plain", "open", c.id, "Show", { view: "check" })}</span></p>` : ""}
        <div class="field"><label class="flabel" for="camp-live-date">Started on</label><input id="camp-live-date" type="date" max="${today()}" value="${c.startDate && c.startDate <= today() ? c.startDate : today()}"></div>
        ${c.platforms.map(x => `<div class="field"><label class="flabel" for="camp-live-link-${x}">${c.platforms.length > 1 ? PLATFORMS[x].label + ": campaign" : "Campaign"} link or ID <span class="meta-text">(optional)</span></label><input id="camp-live-link-${x}" maxlength="500" autocomplete="off" spellcheck="false" value="${escH(c.links[x] || "")}" placeholder="Copy it from ${escH(PLATFORMS[x].manager)}"></div>`).join("")}
        ${button(all2 ? "btn" : "ghost", "live", c.id, "Mark as running")}</section>
        <section class="mod-card camp-after" aria-labelledby="cl-after"><h3 id="cl-after">What happens then</h3><ol><li><b>Review</b><span>${c.platforms.map(x => PLATFORMS[x].review).join(" ")}</span></li><li><b>First three days</b><span>Leave it alone. The platform is still finding people.</span></li><li><b>Every two or three days</b><span>Add the numbers here. The bell reminds you when they are old.</span></li></ol></section>`}</div></div>`;
  }

  function statusCard(c) {
    return `<section class="mod-card camp-stack" aria-labelledby="cl-live"><div class="mod-card-head"><h3 id="cl-live">Status</h3>${badge(c)}</div>
      <p>${c.launchedAt ? `Started ${escH(showDay(dayOf(c.launchedAt) || today(), true))}.` : ""}${c.finishedAt && c.status === "finished" ? ` Finished ${escH(showDay(dayOf(c.finishedAt) || today(), true))}.` : ""}</p>
      ${c.platforms.map(x => { const v = String(c.links[x] || ""), url = validCampaignUrl(v); return `<div class="field"><label class="flabel" for="camp-link-${x}">${PLATFORMS[x].label} campaign link or ID</label><div class="camp-inline"><input id="camp-link-${x}" maxlength="500" data-camp-link="${x}" autocomplete="off" spellcheck="false" value="${escH(v)}" placeholder="Copy it from ${escH(PLATFORMS[x].manager)}">${outside(url || PLATFORMS[x].url, url ? "Open campaign" : "Open " + PLATFORMS[x].label, "ghost small")}</div></div>`; }).join("")}
      <div class="row">${c.status === "running" ? button("ghost small", "pause", c.id, "Pause") : button("ghost small", "resume", c.id, c.status === "paused" ? "Resume" : "Run again")}${c.status !== "finished" ? button("ghost small", "finish", c.id, "Mark as finished") : ""}</div>
      </section>`;
  }

  // The suggested hours are Pakistan time, and a post keeps the time of its own timezone.
  function suggestedTime(platform, day) {
    const time = typeof BEST === "object" && BEST[platform] || "19:30", zone = homeTz();
    return typeof postDueMs === "function" && typeof wallAt === "function" ? wallAt(postDueMs({ date: day, time, timezone: "Asia/Karachi" }), zone).time : time;
  }

  function postsHTML(c) {
    const list = plannedPosts(c), ad = currentAd(c), names = { draft: "Draft", review: "In review", ready: "Ready", posted: "Posted" };
    const first = c.platforms.includes("meta") || !c.platforms.length ? "Instagram" : c.platforms[0] === "tiktok" ? "TikTok" : c.platforms[0] === "linkedin" ? "LinkedIn Page" : "Instagram";
    return `<details class="camp-more camp-card" data-dm-box="posts"${dmOpen.posts || list.length ? " open" : ""}><summary><span><b>Post the same offer on your own accounts</b><small>${list.length ? many(list.length, "post") + " planned" : "Free, and it helps the ad"}</small></span></summary>
      <p class="hintline">Each one becomes a draft in Queue and Calendar.</p>
      ${list.length ? `<ul class="camp-posts">${list.map(p => `<li><span class="camp-pick-ico">${typeof platIcon === "function" ? platIcon(p.platform) : ""}</span><span class="camp-link-text"><b>${escH(p.platform)}</b><span>${escH([asDay(p.date) ? showDay(p.date) + (p.time ? ", " + p.time : "") : "No date", names[p.status] || p.status].join(" · "))}</span></span><button type="button" class="plain" data-camp-do="post-open" data-id="${escH(p.id)}" aria-label="Edit the ${escH(p.platform)} post">Edit</button></li>`).join("")}</ul>` : ""}
      <form id="camp-post-form" novalidate><div class="mod-form-grid">
        ${c.ads.length > 1 ? `<div><label class="flabel" for="camp-post-ad">Text and picture from</label><select id="camp-post-ad">${options(c.ads.map(a => [a.id, a.name]), ad.id)}</select></div>` : ""}
        <div><label class="flabel" for="camp-post-date">Date</label><input id="camp-post-date" type="date" min="${today()}" value="${c.startDate > today() ? c.startDate : today()}"></div>
        <div><label class="flabel" for="camp-post-time">Time</label><input id="camp-post-time" type="time" value="${escH(suggestedTime(first, c.startDate > today() ? c.startDate : today()))}"></div></div>
        <fieldset class="camp-set"><legend>Post on</legend><div class="camp-chips">${POST_PLATFORMS.map((p, i) => `<label><input type="checkbox" name="camp-post-on" id="camp-post-on-${i}" value="${p}"${p === first ? " checked" : ""}><span>${p}</span></label>`).join("")}</div></fieldset>
        <div class="row"><button type="submit" class="ghost small">Add drafts</button>${list.length ? '<button type="button" class="plain" data-camp-do="go" data-id="calendar">Open Calendar</button>' : ""}</div></form></details>`;
  }

  function planPosts() {
    const c = get(openId), ad = c.ads.find(a => a.id === $("camp-post-ad")?.value) || currentAd(c);
    const date = asDay($("camp-post-date").value), time = $("camp-post-time").value;
    const on = [...document.querySelectorAll('[name="camp-post-on"]:checked')].map(x => x.value);
    const text = ad.copy.trim() || ad.headline.trim();
    if (!on.length) return toast("Choose where to post it.");
    if (!date) { $("camp-post-date").focus(); return toast("Choose a date."); }
    if (!text) { openCampaign(c.id, "ads", "cm-copy", ad.id); return toast(`Write the main text of ${ad.name} first.`); }
    if (posts.length + on.length > 5000) return toast("Queue is full. Delete old posts first.");
    const made = on.map(platform => {
      const link = trackedLink(c, slugify(platform.split(" ")[0]), "social", slugify(ad.name));
      const post = { id: Math.max(Date.now() * 1000, ...posts.map(p => Number(p.id) || 0)) + 1, order: nextOrder(), platform, account: defaultAccountFor(platform), date, time, status: "draft", text: link ? text + "\n\n" + link : text,
        media: ad.kind === "video" ? "" : ad.src, comment: "", recycle: 0, workspace_id: null, workspace_name: "", server_id: null, variants: {}, post_type: "post",
        timezone: homeTz(), assignee: "", history: [] };
      addHistory(post, "Planned in the campaign " + c.name);
      posts.push(post);
      return post;
    });
    const ids = new Set(made.map(p => p.id)), undo = () => { for (let i = posts.length - 1; i >= 0; i--) if (ids.has(posts[i].id)) posts.splice(i, 1); };
    if (!store.set("sm-posts", posts)) { undo(); return; }
    edit(c.id, x => { x.postIds = [...x.postIds, ...ids].slice(-200); });
    const show = () => { renderPosts(); renderDash(); if (typeof renderNavCounts === "function") renderNavCounts(); paintAds(); };
    show();
    toast(many(made.length, "draft") + " added to Queue and Calendar.", () => { undo(); if (store.set("sm-posts", posts)) { edit(c.id, x => { x.postIds = x.postIds.filter(i => !ids.has(i)); }); show(); } });
  }

  function csvFor(c) {
    const head = ["Campaign", "Platform", "Objective", "Ad", "Main text", "Headline", "Button", "Link", "Picture or video", "Audience", "Locations", "Age", "Currency", "Budget type", "Budget for all platforms", "Start date", "End date", "Campaign total", "Campaign tag"];
    const rows = (c.platforms.length ? c.platforms : [""]).flatMap(p => c.ads.map(a => [c.name, PLATFORMS[p]?.manager || "", p ? GOALS[c.goal].ask[p] : GOALS[c.goal].label, a.name, a.copy, a.headline, a.cta,
      p ? trackedLink(c, p, "paid", slugify(a.name)) : landing(c).url, a.fileName || (a.src.startsWith("https:") ? a.src : ""), c.audience, c.places, c.ages, c.currency, c.budgetType === "total" ? "Whole campaign" : "Per day",
      c.budget ?? "", c.startDate, c.endDate, plan(c).total ?? "", c.utmCampaign]));
    return [head, ...rows].map(r => r.map(csvCell).join(",")).join("\r\n");
  }

  function briefText(c) {
    const land = landing(c);
    return [c.name, "Goal: " + GOALS[c.goal].label, "Audience: " + (c.audience || "Not written yet"), c.places && "Where: " + c.places, c.ages && "Age: " + c.ages, "Platforms: " + platformsShort(c),
      "Budget: " + plan(c).text, "Dates: " + datesShort(c), "People open: " + (land.url || land.label), ...c.ads.map(a => `\n${a.name}\n${[a.copy, a.headline && "Headline: " + a.headline, "Button: " + a.cta, a.fileName && "File: " + a.fileName].filter(Boolean).join("\n")}`)].filter(Boolean).join("\n");
  }

  // A page of its own that a client can open or print. It is a file, not part of the app,
  // and it uses plain HTML only, so it looks the same in a browser, in an email and on paper.
  function briefPage(c) {
    const land = landing(c), lines = v => escH(v).replace(/\r?\n/g, "<br>");
    const row = (k, v) => v ? `<tr><th align="left" valign="top" width="170">${escH(k)}</th><td valign="top">${lines(v)}</td></tr>` : "";
    const table = rows => `<table width="100%" cellpadding="8" cellspacing="0" border="1" rules="rows" frame="hsides" bordercolor="#dddddd">${rows}</table>`;
    const link = land.url ? `<tr><th align="left" valign="top">People open</th><td valign="top"><a href="${escH(land.url)}">${escH(land.url)}</a></td></tr>` : row("People open", land.label);
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escH(c.name)}</title></head>
<body text="#171719" bgcolor="#ffffff"><font face="system-ui, Segoe UI, Arial, sans-serif"><table width="92%" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td>
<h1>${escH(c.name)}</h1><p>${escH(GOALS[c.goal].label)}</p>
${table(row("Audience", c.audience) + row("Where they live", c.places) + row("Age", c.ages) + row("Platforms", platformsShort(c)) + row("Budget", plan(c).text) + row("Dates", datesShort(c)) + link)}
${c.ads.map(a => `<h2>${escH(a.name)}</h2>${a.src ? `<p><img src="${escH(a.src)}" width="280" alt=""></p>` : ""}${table(row("Main text", a.copy) + row("Headline", a.headline) + row("Button", a.cta) + row("File", a.fileName))}`).join("\n")}
<br><p>Budget approved by: ______________________ &nbsp; Date: ____________</p></td></tr></table></font></body></html>`;
  }

  const fileName = (c, end) => (slugify(c.name) || "campaign") + end;

  /* ---------- Step 8: results ---------- */
  function sentence(c, t) {
    const g = GOALS[c.goal], r = resultOf(c, t);
    if (t.spend === null && r.n === null) return "";
    const got = r.n === null ? "no " + g.more + " are written down yet" : "got " + results(c, r.n);
    return `You spent ${money(c.currency, t.spend || 0)} and ${got}.${r.cost !== null ? ` ${c.goal === "awareness" ? "1,000 views" : "One " + g.one} cost ${money(c.currency, Math.round(r.cost * 100) / 100)}${c.target ? `, and your limit is ${money(c.currency, c.target)}` : ""}.` : ""}`;
  }

  /* Seen, clicked, result, customer: each bar is drawn against the step before it, because the real shares are too small to see. */
  function flowHTML(c, t, people) {
    const g = GOALS[c.goal], won = [...people.tagged].filter(p => p.stage === "customer").length, res = ["traffic", "awareness"].includes(c.goal) ? null : t.leads;
    const list = [["Times shown", t.impressions ?? t.seen, ""], ["Clicks", t.clicks, "clicked"], ...(res !== null || !["traffic", "awareness"].includes(c.goal) ? [[cap(g.more), t.leads, `became ${/^[aeiou]/.test(g.one) ? "an" : "a"} ${g.one}`]] : []), ...(won ? [["Customers", won, "bought"]] : [])];
    return `<ol class="camp-flow">${list.map(([k, v, verb], i) => { const before = i ? list[i - 1][1] : null, r = i ? part(v, before) : null; return `<li>${i ? `<em>${r === null ? "–" : share(r)} <span>${verb}</span></em>` : ""}<b>${v === null ? "–" : count(v)}</b><span>${escH(k)}</span></li>`; }).join("")}</ol>`;
  }

  function daysChart(c) {
    const g = GOALS[c.goal], rows = c.log.filter(r => asDay(r.date)), days = groups(rows, r => (asDay(r.from) || r.date) + "|" + r.date).map(([k, list]) => ({ from: k.split("|")[0], date: k.split("|")[1], t: tally(list) })).sort((a, b) => a.date.localeCompare(b.date));
    if (days.length < 2) return "";
    const by = { spend: ["Spent", x => x.t.spend, v => money(c.currency, Math.round(v * 100) / 100)], clicks: ["Clicks", x => x.t.clicks, v => count(v)], leads: [cap(g.key === "leads" ? g.more : "leads"), x => x.t.leads, v => count(v)] }, now = by[dayBy] ? dayBy : "spend", [name, get2, show] = by[now];
    const single = days.every(d => d.from === d.date), span = dayNum(days.at(-1).date) - dayNum(days[0].date) + 1, slots = single && span <= 45 ? Array.from({ length: span }, (_, i) => { const date = addDays(days[0].date, i); return days.find(d => d.date === date) || { from: date, date, t: null }; }) : days.slice(-45);
    const top = Math.max(...slots.map(d => d.t && get2(d) || 0)) || 1;
    return `<section class="mod-card" aria-labelledby="cr-days"><div class="mod-card-head"><h3 id="cr-days">Day by day</h3><div class="mod-tabs" role="group" aria-label="Show">${Object.entries(by).map(([k, [l]]) => `<button type="button" id="camp-day-${k}" data-camp-day="${k}" aria-pressed="${k === now}">${l}</button>`).join("")}</div></div>
      <div class="camp-chart" data-alive-key="camp-days" role="img" aria-label="${escH(`${name} by day, highest ${show(top)}. The same numbers are in Entries.`)}"><small>${escH(show(top))}</small><div>${slots.map(d => { const v = d.t ? get2(d) : null; return `<span title="${escH((d.from !== d.date ? showDay(d.from) + " to " : "") + showDay(d.date) + ": " + (v === null ? "no number" : show(v)))}"><i data-alive="bar-up" data-dyn="height:${v ? Math.max(3, Math.round(v / top * 100)) : 0}%"></i></span>`; }).join("")}</div></div>
      <div class="camp-days-legend"><span>${showDay(slots[0].from)}</span><span>${showDay(slots.at(-1).date)}</span></div></section>`;
  }

  function resultsHTML(c) {
    const rows = resultRows(c), t = tally(rows), g = GOALS[c.goal], pl = plan(c), people = peopleOf(c), used = pl.total && t.spend !== null ? t.spend / pl.total : null;
    const byAd = groups(rows, r => r.adId || "").map(([id, list]) => { const a = c.ads.find(x => x.id === id); return { name: a?.name || (id ? "Deleted ad" : "Not split by ad"), pic: a?.src, cur: c.currency, t: tally(list) }; });
    const byPlat = groups(rows, r => r.platform || "").map(([id, list]) => ({ name: PLATFORMS[id]?.label || "Not split by platform", icon: id, cur: c.currency, t: tally(list) }));
    const costs = [["Spent", money(c.currency, t.spend)], ["Per click", money(c.currency, t.cpc === null ? null : Math.round(t.cpc * 100) / 100)], ...(["traffic", "awareness"].includes(c.goal) && t.leads === null ? [] : [["Per " + (g.key === "leads" ? g.one : "lead"), money(c.currency, t.cpl === null ? null : Math.round(t.cpl * 100) / 100)]]), ...(t.sales !== null ? [["Sales", money(c.currency, t.sales)], ["Back for each 1 spent", times(t.back)]] : [])];
    const add = `<section class="mod-card camp-stack camp-add" aria-labelledby="cr-add"><div class="mod-card-head"><h3 id="cr-add">${editLog ? editLog === "earlier" ? "Edit earlier totals" : "Edit entry" : "Add results"}</h3>${editLog ? "" : `<div class="mod-tabs" role="group" aria-label="How">${[["type", "Type them in"], ["file", "Import a file"]].map(([v, l]) => `<button type="button" id="camp-how-${v}" data-camp-how="${v}" aria-pressed="${v === addBy}">${l}</button>`).join("")}</div>`}</div>
        ${addBy === "file" && !editLog ? `<div id="camp-import">${importHTML(c)}</div>` : '<form id="camp-log-form" novalidate aria-labelledby="cr-add"></form>'}</section>`;
    const seen = `<section class="mod-card camp-stack camp-story-card" aria-labelledby="camp-results-title"><div class="mod-card-head"><h3 id="camp-results-title">${rows.length ? "So far" : "No numbers yet"}</h3>${rows.length ? button("ghost small", "report", c.id, "Client report") : ""}</div>
        ${rows.length ? `<p class="camp-lead">${escH(sentence(c, t))}</p>${flowHTML(c, t, people)}<dl class="camp-costs">${costs.map(([k, v]) => `<div><dt>${k}</dt><dd>${escH(v)}</dd></div>`).join("")}</dl>
        ${used !== null ? `<div class="camp-budget"><div><span>${escH(money(c.currency, t.spend))} of ${escH(money(c.currency, pl.total))} spent</span><b class="${used > 1 ? "danger-text" : ""}">${Math.round(used * 100)}%</b></div><div class="camp-bar" role="img" aria-label="${Math.round(used * 100)}% of the budget is spent"><i class="${used > 1 ? "is-over" : ""}" data-alive="bar" data-alive-key="camp-used" data-dyn="width:${Math.min(100, Math.round(used * 100))}%"></i></div></div>` : ""}`
        : `<p>Copy the numbers from ${escH(c.platforms.map(p => PLATFORMS[p].manager).join(" or ") || "the ad platform")}, or import its file. Then you see what one ${g.one === "1,000 views" ? "thousand views" : g.one} costs.</p>`}</section>`;
    return `${!isLive(c) ? `<section class="camp-nextbox"><div><b>Not marked as running yet</b><p>You can still add results. Mark it as running when it is on in the ad platform.</p></div>${button("ghost", "open", c.id, "Open launch steps", { view: "launch" })}</section>` : ""}
      <div class="camp-two camp-results"><div class="camp-stack">${rows.length ? seen : add}${daysChart(c)}
        ${byAd.length > 1 ? `<section class="mod-card" aria-labelledby="cr-ads"><h3 id="cr-ads">Ads compared</h3>${compareTable(byAd, "Ad", true, c.goal)}</section>` : ""}
        ${byPlat.length > 1 ? `<section class="mod-card" aria-labelledby="cr-plat"><h3 id="cr-plat">Platforms compared</h3>${compareTable(byPlat, "Platform", true, c.goal)}</section>` : ""}
        ${linked(c).length ? `<p class="camp-loaded is-alone"><span>${daysBusy === c.id ? "Reading the numbers day by day" : escH(`Read from ${[...new Set(linked(c).map(r => PLATFORMS[r.platform].label))].join(" and ")}. ${loadedText()}`)}</span><button type="button" class="v-quiet ghost small" data-camp-do="reload"${daysBusy ? " disabled" : ""}>Load again</button></p>` : ""}
        <details class="camp-more camp-card" data-dm-box="log"${dmOpen.log ? " open" : ""}><summary><span><b id="cr-log">Entries</b><small>${rows.length ? many(rows.length, "entry", "entries") : "Nothing yet"}</small></span></summary>
          ${rows.length ? `<div class="row">${button("ghost small", "log-csv", c.id, "Download CSV")}</div><ul class="camp-log">${[...c.log].sort((a, b) => String(b.date).localeCompare(String(a.date))).concat(earlier(c) || []).map(r => logRow(c, r)).join("")}</ul>` : '<p class="hintline">Each day or week you add shows here. You can change or delete it later.</p>'}</details></div>
      <div class="camp-stack">${rows.length ? add : seen}${peopleHTML(c, people)}</div></div>`;
  }

  function groups(rows, key) {
    const map = new Map();
    for (const r of rows) { const k = key(r); map.set(k, [...(map.get(k) || []), r]); }
    return [...map];
  }

  function logFormHTML(c) {
    const r = c.log.find(x => x.id === editLog) || (editLog === "earlier" ? earlier(c) : null), old = r?.id === "earlier", who = peopleOf(c), g = GOALS[c.goal], noun = g.key === "leads" ? cap(g.more) : "Leads";
    const known = c.goal === "messages" ? who.chats.length : who.tagged.length, hint = known && !r ? c.goal === "messages" ? `${known} ${known === 1 ? "chat has" : "chats have"} your code` : `${known} in Contacts ${known === 1 ? "has" : "have"} this tag` : "";
    const input = (k, label, text) => `<div><label class="flabel" for="log-${k}">${label}</label><input id="log-${k}" type="number" inputmode="decimal" min="0" step="any" value="${r ? r[k] ?? "" : ""}"${text ? ` aria-describedby="log-${k}-hint"` : ""}>${text ? `<p class="hintline" id="log-${k}-hint">${text}</p>` : ""}</div>`;
    return `${old ? "" : `<div class="mod-form-grid"><div><label class="flabel" for="log-date">Date</label><input id="log-date" type="date" max="${today()}" value="${r?.date || today()}"></div>
        ${c.ads.length > 1 ? `<div><label class="flabel" for="log-ad">Ad</label><select id="log-ad"><option value="">All ads together</option>${options(c.ads.map(a => [a.id, a.name]), r?.adId || "")}</select></div>` : ""}
        ${c.platforms.length > 1 ? `<div><label class="flabel" for="log-platform">Platform</label><select id="log-platform"><option value="">All platforms together</option>${options(c.platforms.map(p => [p, PLATFORMS[p].label]), r ? r.platform : c.platforms[0])}</select></div>` : ""}</div>`}
      <div class="mod-form-grid">${input("spend", `Spent (${escH(c.currency)})`)}${old ? "" : input("impressions", "Times shown")}${input("clicks", "Clicks")}${input("leads", noun, hint)}${old ? "" : input("reach", "People reached")}${old ? "" : input("sales", `Sales (${escH(c.currency)})`)}</div>
      <p class="hintline">${old ? "" : "Numbers for this day only, not the total so far. Leave empty what you do not know."}</p>
      <div class="field-error" id="log-error" role="alert" hidden></div>
      <div class="row"><button type="submit" class="btn">${r ? "Save changes" : "Add results"}</button>${r ? '<button type="button" class="ghost" data-camp-do="log-cancel">Cancel</button>' : ""}</div>`;
  }

  function logRow(c, r) {
    const t = tally([r]), g = GOALS[c.goal], one = g.key === "leads" ? g.one : "lead", more = g.key === "leads" ? g.more : "leads", name = r.id === "earlier" ? "Earlier totals" : r.date ? (asDay(r.from) && r.from !== r.date ? showDay(r.from) + " to " : "") + showDay(r.date, true) : "No date";
    const where = [r.adId && (c.ads.find(a => a.id === r.adId)?.name || "Deleted ad"), PLATFORMS[r.platform]?.label, r.note].filter(Boolean).join(" · ");
    const facts = [num(r.spend) !== null && money(c.currency, r.spend) + " spent", num(r.impressions) !== null && count(r.impressions) + " shown", num(r.reach) !== null && count(r.reach) + " reached", num(r.clicks) !== null && many(r.clicks, "click"), num(r.leads) !== null && many(r.leads, one, more), num(r.sales) !== null && money(c.currency, r.sales) + " in sales", t.cpl !== null && money(c.currency, Math.round(t.cpl * 100) / 100) + " per " + one].filter(Boolean).join(" · ");
    return `<li><div><b>${escH(name)}</b>${where ? `<span class="meta-text">${escH(where)}</span>` : ""}<span>${escH(facts)}</span></div><div class="row">${button("plain", "log-edit", r.id, "Edit")}${button("plain danger-text", "log-delete", r.id, "Delete")}</div></li>`;
  }

  function compareTable(rows, head, small, goal = "leads") {
    const g = GOALS[goal].key === "leads" ? GOALS[goal] : GOALS.leads, best = {};
    for (const cur of new Set(rows.map(r => r.cur))) {
      const can = rows.filter(r => r.cur === cur && r.t.cpl !== null);
      if (can.length > 1) best[cur] = can.reduce((a, b) => b.t.cpl < a.t.cpl ? b : a);
    }
    const cents = v => v === null ? null : Math.round(v * 100) / 100;
    const cols = [["Spent", r => money(r.cur, r.t.spend)], ["Shown", r => count(r.t.impressions ?? r.t.reach)], ["Clicks", r => count(r.t.clicks)], ["Click rate", r => share(r.t.rate)], ["Per click", r => money(r.cur, cents(r.t.cpc))], [cap(g.more), r => count(r.t.leads)], ["Cost per " + g.one, r => money(r.cur, cents(r.t.cpl))], ["Sales", r => money(r.cur, r.t.sales)], ["Return", r => times(r.t.back)]]
      .filter(([k, f]) => (!small || !["Shown", "Clicks", "Return"].includes(k)) && (!["Sales", "Return"].includes(k) || rows.some(r => r.t.sales !== null)));
    return `<div class="mod-table-wrap camp-table-wrap"><table class="mod-table camp-table"><thead><tr><th scope="col">${head}</th>${cols.map(([k]) => `<th scope="col" class="num">${k}</th>`).join("")}</tr></thead><tbody>${rows.map(r =>
      `<tr><th scope="row"><span class="camp-cell">${r.icon ? `<span class="camp-pick-ico">${brand(r.icon)}</span>` : r.pic ? `<img class="camp-cell-pic" src="${escH(r.pic)}" alt="" loading="lazy">` : ""}<span>${r.id ? `<button type="button" class="plain camp-link" ${attrs("open", r.id, { view: "results", ad: r.ad })}>${escH(r.name)}</button>` : `<b>${escH(r.name)}</b>`}${r.sub ? `<small>${escH(r.sub)}</small>` : ""}${best[r.cur] === r ? `<span class="mod-badge ok">Lowest cost per ${g.one}</span>` : ""}</span></span></th>${cols.map(([k, f]) => `<td class="num" data-label="${k}">${escH(f(r))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }

  function peopleHTML(c, { tagged, funnel, chats, comments }) {
    const land = landing(c), stages = Object.fromEntries(nameStages([["lead", "Lead"], ["qualified", "Qualified"], ["proposal", "Proposal"], ["customer", "Customer"], ["lost", "Lost"], ["opted_out", "Opted out"]]));
    const row = p => `<li><button type="button" data-camp-do="person" data-id="${escH(p.id)}"><span class="camp-link-text"><b>${escH(p.name || p.handle || p.email || p.phone || "Contact")}</b><span>${escH([PLATFORMS[p.utmSource]?.label || p.utmSource, p.source].filter(Boolean).join(" · "))}</span></span><span class="mod-badge${p.stage === "customer" ? " ok" : ""}">${escH(stages[p.stage] || "Lead")}</span></button></li>`;
    const won = tagged.filter(p => p.stage === "customer").length, total = tagged.length + chats.length + comments.length;
    const group = (list, title, act, id, label) => list.length ? `<div class="camp-line"><span><b>${list.length}</b> ${title}<small>${escH(list.slice(0, 3).map(x => x.name).join(", "))}${list.length > 3 ? " and more" : ""}</small></span><button type="button" class="plain" data-camp-do="${act}" data-id="${escH(id)}">${label}</button></div>` : "";
    return `<section class="mod-card" aria-labelledby="cr-people"><h3 id="cr-people">People from this campaign</h3>
      ${total ? "" : c.goal === "messages" ? `<p class="hintline">No chat carries the code <b>${escH(refOf(c))}</b> yet. It comes in when people send the ready message.</p>`
        : land.type === "form" ? `<p class="hintline">No leads yet. They wait in the ad platform until you bring them in.</p>`
        : `<p class="hintline">Nobody in Contacts carries the tag <b>${escH(c.utmCampaign)}</b> yet. Leads get it when the ad uses the link from the Landing step.</p>`}
      ${tagged.length ? `<p class="hintline">${many(tagged.length, "person", "people")} in Contacts, ${many(won, "customer")}.</p><ul class="camp-people">${tagged.slice(0, 5).map(row).join("")}</ul>${tagged.length > 5 ? `<button type="button" class="ghost small" data-camp-do="people-tag" data-id="${escH(c.utmCampaign)}">See all in Contacts</button>` : ""}` : ""}
      ${land.type === "form" ? `<div class="row"><button type="button" class="${total ? "ghost" : "btn"} small" id="adx-leads" data-adx="leads">Bring in the leads</button></div>` : ""}
      ${group(chats, chats.length === 1 ? "chat with your code" : "chats with your code", "go", chats.every(x => x.where === "whatsapp") ? "whatsapp" : "inbox", "Open")}
      ${group(comments, comments.length === 1 ? "person asked in a comment" : "people asked in a comment", "go", "comments", "Open")}
      ${land.type === "project" ? `<div class="camp-line">${funnel.length ? `<span>${many(funnel.length, "more person", "more people")} in ${escH(land.label)} came another way.</span>` : tagged.length ? "" : `<span>Nobody else is in ${escH(land.label)} yet.</span>`}
        ${funnel.length ? `<button type="button" class="ghost small" data-camp-do="people-funnel" data-id="${escH(c.funnelId)}">Show them</button>` : ""}<button type="button" class="plain" data-camp-do="site" data-id="${escH(c.funnelId)}" data-view="flow">Open ${land.kind === "funnel" ? "funnel" : "page"}</button></div>` : ""}</section>`;
  }

  async function saveLog() {
    const c = get(openId), old = editLog === "earlier", err = $("log-error"), values = {};
    const fail = (id, text) => { err.textContent = text; err.hidden = false; $(id)?.focus(); };
    err.hidden = true;
    for (const k of METRICS) { const el = $("log-" + k); if (!el) continue;
      const raw = el.value.trim(), v = raw === "" ? null : Number(raw);
      if (el.validity?.badInput || (v !== null && !(Number.isFinite(v) && v >= 0))) return fail("log-" + k, "Use a number of 0 or more, or leave it empty.");
      values[k] = v; }
    if (METRICS.every(k => (values[k] ?? null) === null)) return fail("log-spend", "Fill in at least one number.");
    if (values.clicks && values.impressions !== null && values.clicks > values.impressions) return fail("log-clicks", "There are more clicks than times shown. Check both numbers.");
    const date = old ? "" : asDay($("log-date").value), before = c.log.find(x => x.id === editLog);
    if (!old && !date) return fail("log-date", "Choose the date of these numbers.");
    if (date > today()) return fail("log-date", "Choose today or an earlier date.");
    if (!old && editLog === "" && c.log.length >= LOG_LIMIT) return shrinkLog(c);
    const row = { id: editLog || uid("res"), date, adId: $("log-ad") ? $("log-ad").value : before?.adId || (c.ads.length === 1 ? c.ads[0].id : ""), platform: $("log-platform") ? $("log-platform").value : c.platforms.length === 1 ? c.platforms[0] : "", ...values };
    if (before?.from && before.from > date) row.from = "";
    // The same day, ad and platform typed twice would count twice.
    const twin = !old && !before && c.log.find(r => r.src !== "account" && !asDay(r.from) && r.date === date && (r.adId || "") === row.adId && (r.platform || "") === row.platform);
    if (twin && (!await askConfirm(`Replace the numbers of ${showDay(date)}?\n\nThis day already has numbers.`, { safeDefault: true, okLabel: "Replace" }) || openId !== c.id)) return;
    let out = [];
    if (!edit(c.id, x => { if (old) Object.assign(x, { spend: values.spend, clicks: values.clicks, leads: values.leads }); else if (editLog) x.log = x.log.map(r => r.id === editLog ? { ...r, ...row, src: "" } : r); else { const rest = withoutRead(x.log, [row]).filter(r => r.id !== twin?.id); out = x.log.filter(r => !rest.includes(r)); x.log = [...rest, row]; } })) return;
    const was = editLog; editLog = "";
    paintAds();
    toast(was ? "Entry saved." : "Results added. Next: decide what to do.", was ? undefined : () => { if (edit(c.id, x => { x.log = [...x.log.filter(r => r.id !== row.id), ...out]; })) paintAds(); });
    $("log-spend")?.focus({ preventScroll: true });
  }

  // What the owner writes down replaces what was read from the account for the same day, so nothing counts twice.
  const withoutRead = (log, rows) => log.filter(r => r.src !== "account" || !rows.some(n => n.date === r.date && (!n.platform || n.platform === r.platform)));

  async function shrinkLog(c) {
    if (!await askConfirm(`Add up the 100 oldest entries?\n\nThe list is full. Totals stay, single dates go.`, { safeDefault: true, okLabel: "Add them up" })) return;
    const sorted = [...c.log].sort((a, b) => String(a.date).localeCompare(String(b.date))), oldest = sorted.slice(0, 100);
    const lines = groups(oldest, r => (r.adId || "") + "|" + (r.platform || "")).map(([, list]) => { const t = tally(list), last = list.at(-1);
      return { id: uid("res"), from: asDay(list[0].from) || list[0].date, date: last.date, adId: last.adId || "", platform: last.platform || "", note: many(list.length, "entry", "entries") + " added up", ...Object.fromEntries(METRICS.map(k => [k, t[k]])) }; });
    if (edit(c.id, x => { const gone = new Set(oldest.map(r => r.id)); x.log = [...lines, ...x.log.filter(r => !gone.has(r.id))]; })) { paintAds(); toast("Added up. You can add new results again."); }
  }

  function deleteLog(rowId) {
    const before = structuredClone(campaigns.find(x => x.id === openId)), id = openId, gone = before?.log?.find(r => r.id === rowId);
    if (!edit(id, x => { if (rowId === "earlier") Object.assign(x, { spend: null, clicks: null, leads: null }); else x.log = x.log.filter(r => r.id !== rowId); })) return;
    if (editLog === rowId) editLog = "";
    paintAds();
    toast("Entry deleted.", () => { if (edit(id, x => { if (rowId === "earlier") Object.assign(x, { spend: before.spend, clicks: before.clicks, leads: before.leads }); else if (gone && !x.log.some(r => r.id === rowId)) x.log.push(gone); })) paintAds(); });
  }

  function logCsv(c) {
    const head = ["Campaign", "From", "Date", "Ad", "Platform", "Currency", "Spent", "Times shown", "Reached", "Clicks", "Leads", "Sales"];
    return [head, ...resultRows(c).map(r => [c.name, asDay(r.from) || r.date || "", r.date || "Earlier totals", c.ads.find(a => a.id === r.adId)?.name || "", PLATFORMS[r.platform]?.label || "", c.currency, ...METRICS.map(k => r[k] ?? "")])].map(r => r.map(csvCell).join(",")).join("\r\n");
  }

  /* ---------- Import from the ads manager ----------
     The names below are the column names the four platforms use in English. The first match in a list wins. */
  const COLUMNS = {
    date: ["day", "date", "by day", "start date", "reporting starts"], end: ["reporting ends", "end date"],
    campaign: ["campaign name", "campaign"], ad: ["ad name", "ad"],
    spend: ["amount spent", "total spent", "cost", "total cost", "spend"], impressions: ["impressions", "impr", "impr."], reach: ["reach"],
    clicks: ["link clicks", "clicks (destination)", "destination clicks", "clicks", "clicks (all)"],
    leads: { messages: ["messaging conversations started", "conversations started", "results", "conversions", "leads"], sales: ["purchases", "website purchases", "complete payment", "results", "conversions"], other: ["leads", "website leads", "on-facebook leads", "results", "conversions"] },
    sales: ["purchases conversion value", "purchase conversion value", "website purchases conversion value", "conv. value", "conversion value", "total conversion value"], currency: ["currency", "currency code"]
  };
  const COL_NAMES = { spend: "money spent", impressions: "times shown", clicks: "clicks", leads: "results", date: "date" };
  const HOW_EXPORT = {
    meta: "In Ads Manager open Ads, choose Breakdown, By time, Day. Then Export, Export as .csv.",
    google: "In Google Ads open Campaigns or Ads, choose Segment, Time, Day. Then Download, .csv.",
    tiktok: "In TikTok Ads Manager make a report by ad and by day, then export it as CSV.",
    linkedin: "In Campaign Manager export an ad performance report with daily time breakdown as CSV."
  };
  const colKey = v => String(v || "").replace(/^\uFEFF/, "").toLowerCase().replace(/\((?:[a-z]{3}|in utc)\)/g, "").replace(/\s+/g, " ").trim();

  async function readText(file) {
    const bytes = new Uint8Array(await file.arrayBuffer()), [a, b] = bytes;
    if (a === 0x50 && b === 0x4b) throw new Error("This is an Excel file. Open it, save it as CSV, then choose it again.");
    const kind = a === 0xff && b === 0xfe || (bytes.length > 3 && b === 0 && bytes[3] === 0) ? "utf-16le" : a === 0xfe && b === 0xff ? "utf-16be" : "utf-8";
    return new TextDecoder(kind).decode(bytes).replace(/^\uFEFF/, "");
  }

  function splitCsv(text, by) {
    const rows = [[]];
    let cell = "", inside = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inside) { if (ch !== '"') cell += ch; else if (text[i + 1] === '"') { cell += '"'; i++; } else inside = false; }
      else if (ch === '"' && !cell) inside = true;
      else if (ch === by) { rows.at(-1).push(cell.trim()); cell = ""; }
      else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; rows.at(-1).push(cell.trim()); cell = ""; rows.push([]); }
      else cell += ch;
      if (rows.length > 20000) break;
    }
    rows.at(-1).push(cell.trim());
    return rows.filter(r => r.some(Boolean));
  }

  const spreadCols = goal => ({ ...COLUMNS, leads: COLUMNS.leads[goal] || COLUMNS.leads.other });
  function findCols(head, goal) {
    const keys = head.map(colKey), map = {};
    for (const [k, names] of Object.entries(spreadCols(goal))) for (const n of names) { const i = keys.indexOf(n); if (i >= 0) { map[k] = i; break; } }
    return map;
  }

  // Meta and Google write a title, dates or totals above or below the table, so the header is searched for.
  function readTable(text, goal) {
    let best = null;
    for (const by of [",", ";", "\t"]) {
      const rows = splitCsv(text, by);
      rows.slice(0, 15).forEach((r, i) => { const map = findCols(r, goal), n = Object.keys(map).length; if (r.length > 1 && n > (best?.n || 0)) best = { by, n, map, head: r, rows: rows.slice(i + 1), above: rows.slice(0, i).map(x => x.join(" ")).join("\n") }; });
    }
    return best;
  }

  function asNumber(v, by) {
    let s = String(v ?? "").replace(/[^\d.,-]/g, "");
    if (!/\d/.test(s)) return null;
    const comma = s.lastIndexOf(","), dot = s.lastIndexOf(".");
    if (comma >= 0 && dot >= 0) s = comma > dot ? s.replace(/\./g, "").replace(",", ".") : s.replace(/,/g, "");
    else if (comma >= 0) s = /^-?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, "") : s.replace(",", ".");
    else if (dot >= 0 && by === ";" && /^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    const n = Number(s);
    return Number.isFinite(n) && n >= 0 ? n : null;
  }

  const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
  const isoDay = (y, m, d) => asDay([String(y).padStart(4, "20"), String(m).padStart(2, "0"), String(d).padStart(2, "0")].join("-"));
  function asDate(v, dayFirst) {
    const s = String(v || "").trim();
    let m = s.match(/^(\d{4})[-/.]?(\d{2})[-/.]?(\d{2})(?!\d)/);
    if (m) return isoDay(m[1], m[2], m[3]);
    m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
    if (m) return dayFirst ? isoDay(m[3], m[2], m[1]) : isoDay(m[3], m[1], m[2]);
    m = s.match(/([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/i);
    if (m && MONTHS.includes(m[1].toLowerCase())) return isoDay(m[3], MONTHS.indexOf(m[1].toLowerCase()) + 1, m[2]);
    m = s.match(/(\d{1,2})\.?\s+([a-z]{3})[a-z]*\.?,?\s+(\d{4})/i);
    return m && MONTHS.includes(m[2].toLowerCase()) ? isoDay(m[3], MONTHS.indexOf(m[2].toLowerCase()) + 1, m[1]) : "";
  }

  // "Total" or "Total: campaigns" in the place of a name adds up the others. A campaign may well be called "Total Fitness".
  const sumLine = (r, map, at) => { const own = ["campaign", "ad", "date"].filter(k => map[k] !== undefined).map(k => at(r, k)), sum = x => /^(?:grand )?totals?(?:\s*[:\-–(].*|\s+(?:results?|rows?|campaigns?|ads?|account|of .*))?$/i.test(x.trim()); return own.some(sum) || (r.findIndex(x => String(x).trim()) >= 0 && sum(String(r.find(x => String(x).trim())))); };

  const sameName = (a, b) => slugify(a) === slugify(b) && slugify(a) !== "";

  async function openImport(file) {
    if (!file) return;
    const c = get(openId), fail = text => { imp = { error: text, name: file.name }; paintImport(); };
    if (file.size > 5e6) return fail("This file is larger than 5 MB. Export fewer days or one campaign.");
    try {
      const table = readTable(await readText(file), c.goal);
      if (!table || table.n < 2) return fail("No known columns found. Choose the CSV from the ads manager, with a column for the money spent.");
      const { map, head, rows, above, by } = table, keys = head.map(colKey), at = (r, k) => map[k] === undefined ? "" : r[map[k]] || "";
      // A line without a name, or one that says total, adds up the others.
      const real = rows.filter(r => !sumLine(r, map, at) && (map.campaign !== undefined ? at(r, "campaign") : map.ad !== undefined ? at(r, "ad") : map.date !== undefined ? at(r, "date") : true));
      const names = [...new Set(real.map(r => at(r, "campaign")).filter(Boolean))];
      const slash = real.map(r => at(r, "date").match(/^(\d{1,2})[-/.](\d{1,2})[-/.]\d{2,4}/)).filter(Boolean), order = slash.some(m => +m[1] > 12) ? "day" : slash.some(m => +m[2] > 12) ? "month" : "";
      const looks = keys.includes("reporting starts") || keys.includes("amount spent") ? "meta" : keys.some(k => /^impr\.?$|^conv\. value$/.test(k)) ? "google" : keys.some(k => /destination|by day/.test(k)) ? "tiktok" : keys.includes("total spent") ? "linkedin" : "";
      const span = [...above.matchAll(/[a-z]{3,9}\.? \d{1,2},? \d{4}|\d{1,2} [a-z]{3,9} \d{4}|\d{4}-\d{2}-\d{2}/gi)].map(m => asDate(m[0])).filter(Boolean);
      const unit = head[map.spend]?.match(/\(([A-Z]{3})\)/)?.[1] || real.map(r => at(r, "currency")).find(x => /^[A-Z]{3}$/.test(x)) || "";
      imp = { name: file.name, by, map, head, rows: real, totals: rows.length - real.length, names, campaign: names.find(n => sameName(n, c.name) || sameName(n, c.utmCampaign)) || (names.length === 1 ? names[0] : ""),
        slash: slash.length > 0, order, platform: c.platforms.includes(looks) ? looks : c.platforms.length === 1 ? c.platforms[0] : looks || c.platforms[0] || "", looks, unit, from: span[0] || c.startDate || "", to: span[1] || today(), replace: true };
      if (imp.to > today()) imp.to = today();
    } catch (error) { return fail(/Excel/.test(error.message) ? error.message : "This file could not be read. Choose a CSV file."); }
    paintImport();
  }

  /* What the file would do to the saved results: lines to add, lines that change, and lines that are already here. */
  function importPlan(c) {
    const { map, rows, by } = imp, at = (r, k) => map[k] === undefined ? "" : r[map[k]] || "", unknown = new Map(), made = new Map();
    let badDates = 0;
    const undated = map.date === undefined, oneAd = c.ads.length === 1 ? c.ads[0].id : "", names = new Set(rows.map(r => at(r, "ad")).filter(Boolean));
    for (const r of rows) {
      if (imp.campaign && imp.campaign !== "*" && map.campaign !== undefined && at(r, "campaign") !== imp.campaign) continue;
      const day = undated ? asDay(imp.from) : asDate(at(r, "date"), imp.order === "day"), last = undated ? asDay(imp.to) : map.end !== undefined ? asDate(at(r, "end"), imp.order === "day") || day : day;
      if (!day || !last || last < day) { badDates++; continue; }
      const name = at(r, "ad"), ad = name ? c.ads.find(a => sameName(a.name, name))?.id || (names.size === 1 ? oneAd : "") : oneAd;
      if (name && !ad) unknown.set(name, true);
      const key = [day, last, ad, imp.platform].join("|"), row = made.get(key) || { date: last, ...(last !== day ? { from: day } : {}), adId: ad, platform: imp.platform };
      for (const k of METRICS) if (map[k] !== undefined) { const v = asNumber(at(r, k), by); if (v !== null) row[k] = Math.round(((row[k] || 0) + v) * 100) / 100; }
      made.set(key, row);
    }
    let list = [...made.values()].filter(r => METRICS.some(k => num(r[k]) !== null)).sort((a, b) => a.date.localeCompare(b.date));
    const start = r => asDay(r.from) || r.date, same = (a, b) => start(a) === start(b) && a.date === b.date && (a.adId || "") === (b.adId || "") && (a.platform || "") === (b.platform || "");
    // More lines than one campaign can keep: add them up per week.
    const weekly = c.log.length + list.length > LOG_LIMIT;
    if (weekly) list = groups(list, r => [Math.floor((dayNum(r.date) + 3) / 7), r.adId, r.platform].join("|")).map(([, g]) => { const t = tally(g), out = { date: g.at(-1).date, from: g.reduce((d, r) => start(r) < d ? start(r) : d, g[0].date), adId: g[0].adId, platform: g[0].platform }; for (const k of METRICS) if (t[k] !== null) out[k] = Math.round(t[k] * 100) / 100; return out; });
    const fresh = [], changed = [], here = [];
    for (const r of list) { const old = c.log.find(x => same(x, r)); if (!old) fresh.push(r); else if (METRICS.every(k => num(r[k]) === null || num(old[k]) === r[k])) here.push(r); else changed.push({ ...r, id: old.id }); }
    const overlaps = c.log.filter(x => x.date && !list.some(r => same(x, r)) && list.some(r => start(r) <= x.date && r.date >= start(x) && (!x.adId || !r.adId || x.adId === r.adId) && (!x.platform || !r.platform || x.platform === r.platform)));
    return { list, fresh, changed, here, overlaps, badDates, unknown: [...unknown.keys()], weekly };
  }

  function importHTML(c) {
    const where = c.platforms.length ? c.platforms : ["meta"];
    const drop = `<div class="camp-drop camp-csv" id="camp-csv-drop"><div><b>Drop the CSV file here</b><span>From ${escH(where.map(p => PLATFORMS[p].manager).join(" or "))}</span><span class="row"><label class="ghost small camp-file" for="camp-csv">Choose file</label><input type="file" id="camp-csv" accept=".csv,.txt,.tsv,text/csv" aria-label="Results file"></span></div></div>`;
    const how = `<details class="camp-more" data-dm-box="how"${dmOpen.how ? " open" : ""}><summary><span><b>How to get the file</b></span></summary><ul class="camp-how">${where.map(p => `<li><b>${PLATFORMS[p].label}</b><span>${HOW_EXPORT[p]}</span></li>`).join("")}</ul><p class="hintline">Set the ads manager to English first. The file stays on this device.</p></details>`;
    if (!imp) return drop + how;
    if (imp.error) return `<p class="field-error" role="alert">${escH(imp.error)}</p>${drop}${how}`;
    const { map, head } = imp, unit = imp.unit && imp.unit !== c.currency, lost = ["spend", "impressions", "clicks", "leads"].filter(k => map[k] === undefined), p = map.spend === undefined ? null : importPlan(c);
    const pickName = imp.names.length > 1 || (imp.names.length === 1 && imp.campaign !== imp.names[0]), named = imp.names.length === 1 && imp.campaign && !sameName(imp.campaign, c.name);
    const top = `<div class="camp-csv-top"><span><b>${escH(imp.name)}</b><small>${many(imp.rows.length, "line")}${imp.totals ? `, ${many(imp.totals, "total line")} left out` : ""}</small></span><button type="button" class="plain" data-camp-do="csv-reset">Choose another</button></div>`;
    if (!p) return `${top}<p class="field-error" role="alert">No column for the money spent. We look for ${escH(COLUMNS.spend.slice(0, 3).map(cap).join(", "))}. This file has: ${escH(head.filter(Boolean).slice(0, 12).join(", "))}. Add the column and export again.</p>${how}`;
    if (unit) return `${top}<p class="field-error" role="alert">The file is in ${escH(imp.unit)}, this campaign is in ${escH(c.currency)}. We do not convert money.</p><div class="row">${c.log.length || c.spend ? button("ghost small", "open", c.id, "Change the currency", { view: "budget", focus: "cm-currency" }) : button("ghost small", "csv-currency", imp.unit, `Use ${imp.unit} for this campaign`)}</div>`;
    const ask = `${pickName ? `<div class="field"><label class="flabel" for="camp-csv-name">Which campaign in the file is this?</label><select id="camp-csv-name"><option value="">Choose</option>${options(imp.names.map(n => [n, n]), imp.campaign)}<option value="*"${imp.campaign === "*" ? " selected" : ""}>All of them together</option></select></div>` : ""}
      ${c.platforms.length > 1 ? `<div class="field"><label class="flabel" for="camp-csv-platform">Platform</label><select id="camp-csv-platform">${options(c.platforms.map(x => [x, PLATFORMS[x].label]), imp.platform)}</select></div>` : ""}
      ${imp.slash && !imp.order ? `<div class="field"><label class="flabel" for="camp-csv-order">The first date is written ${escH(imp.rows[0][map.date] || "")}. What comes first?</label><select id="camp-csv-order"><option value="">Choose</option><option value="month">The month</option><option value="day">The day</option></select></div>` : ""}
      ${map.date === undefined ? `<div class="mod-form-grid"><div><label class="flabel" for="camp-csv-from">Numbers from</label><input id="camp-csv-from" type="date" max="${today()}" value="${imp.from}"></div><div><label class="flabel" for="camp-csv-to">until</label><input id="camp-csv-to" type="date" max="${today()}" value="${imp.to}"></div></div><p class="hintline">No day column, so it counts as one period. With days you also see a chart.</p>` : ""}`;
    const wait = pickName && !imp.campaign || imp.slash && !imp.order, notes = [
      named && `In the file the campaign is called “${imp.campaign}”.`, lost.length && `The file has no column for ${lost.map(k => COL_NAMES[k]).join(" and ")}. The rest is imported.`, p.badDates && `${many(p.badDates, "line has", "lines have")} no date we can read and ${p.badDates === 1 ? "is" : "are"} left out.`,
      p.unknown.length && c.ads.length > 1 && `No ad here is called ${p.unknown.slice(0, 3).map(n => "“" + n + "”").join(", ")}. The numbers count for the whole campaign. Use the same ad name to split them.`, p.weekly && "There are many days, so we add them up per week."].filter(Boolean);
    const shown = p.list.slice(-4).reverse(), n = p.fresh.length + p.changed.length;
    return `${top}${ask}${wait ? "" : `<p class="camp-csv-sum"><b>${p.fresh.length}</b> new, <b>${p.changed.length}</b> with new numbers, <b>${p.here.length}</b> already here</p>
      ${p.list.length ? `<div class="mod-table-wrap camp-csv-table"><table class="mod-table"><thead><tr><th scope="col">Date</th>${c.ads.length > 1 ? '<th scope="col">Ad</th>' : ""}${["spend", "impressions", "clicks", "leads"].filter(k => map[k] !== undefined).map(k => `<th scope="col" class="num" title="${escH(head[map[k]])}">${k === "spend" ? "Spent" : k === "impressions" ? "Shown" : k === "clicks" ? "Clicks" : cap(GOALS[c.goal].key === "leads" ? GOALS[c.goal].more : "leads")}</th>`).join("")}</tr></thead><tbody>${shown.map(r => `<tr><th scope="row">${r.from ? showDay(r.from) + " to " : ""}${showDay(r.date)}</th>${c.ads.length > 1 ? `<td>${escH(c.ads.find(a => a.id === r.adId)?.name || "Not split")}</td>` : ""}${["spend", "impressions", "clicks", "leads"].filter(k => map[k] !== undefined).map(k => `<td class="num">${k === "spend" ? escH(money(c.currency, num(r[k]))) : count(num(r[k]))}</td>`).join("")}</tr>`).join("")}</tbody></table></div><p class="hintline">${p.list.length > 4 ? "The last 4 lines. " : ""}We read ${["spend", "impressions", "clicks", "leads"].filter(k => map[k] !== undefined).map(k => "“" + escH(head[map[k]]) + "”").join(", ")}.</p>` : '<p class="field-error" role="alert">There is no line with numbers for this campaign in the file.</p>'}
      ${notes.length ? `<ul class="camp-cautions">${notes.map(x => `<li>${drawn("warn", 18)}<span>${escH(x)}</span></li>`).join("")}</ul>` : ""}
      ${p.overlaps.length ? `<label class="camp-tick camp-over"><input type="checkbox" id="camp-csv-replace"${imp.replace ? " checked" : ""}><span>Replace ${many(p.overlaps.length, "entry", "entries")} for the same days, so nothing counts twice</span></label>` : ""}
      <div class="row"><button type="button" class="btn" data-camp-do="csv-save" id="camp-csv-save"${n ? "" : " disabled"}>${n ? "Import " + many(n, "line") : "Nothing new to import"}</button></div>`}`;
  }

  function paintImport() {
    const box = $("camp-import"), c = get(openId);
    if (box && c) keepFocus(() => { box.innerHTML = importHTML(c); });
  }

  function saveImport() {
    const c = get(openId), p = imp && !imp.error && importPlan(c);
    if (!p || !(p.fresh.length + p.changed.length)) return;
    const gone = new Set(imp.replace ? p.overlaps.map(r => r.id) : []), before = structuredClone(c.log), id = c.id, total = c.log.length - gone.size + p.fresh.length;
    if (total > LOG_LIMIT) return toast(`One campaign keeps ${LOG_LIMIT} entries. Export fewer days.`);
    if (!edit(id, x => { x.log = [...x.log.filter(r => !gone.has(r.id)).map(r => { const n = p.changed.find(y => y.id === r.id); return n ? { ...r, ...n, src: "" } : r; }), ...p.fresh.map(r => ({ id: uid("res"), ...r }))]; })) return;
    imp = null; paintAds(); window.scrollTo({ top: 0 });
    toast(`${many(p.fresh.length + p.changed.length, "line")} imported.`, () => { if (edit(id, x => { x.log = before; })) paintAds(); });
  }

  /* ---------- Step 9: decide ---------- */
  function decideHTML(c) {
    const v = judge(c), last = c.decisions.at(-1), fresh = lastDecision(c), scores = adScores(c).filter(x => x.id !== "only"), hist = [...c.decisions].reverse();
    const face = { go: "go", wait: "wait", change: "change", stop: "stop", ask: "ask" }[v.tone];
    return `<div class="camp-two camp-even"><div class="camp-stack"><section class="mod-card camp-verdict is-${v.tone}" aria-labelledby="cd-title"><span class="camp-verdict-ico">${drawn(face, 26)}</span><div class="camp-stack"><div><h3 id="cd-title">${escH(v.title)}</h3><p>${escH(v.why)}</p></div>
        ${v.need ? `<ul class="camp-needs">${v.need.map(([k, have, want, show]) => `<li><span>${escH(k)}</span><div class="camp-bar" role="img" aria-label="${escH(`${show(have)} of ${show(want)} ${k}`)}"><i data-alive="bar" data-alive-key="camp-need-${escH(k)}" data-dyn="width:${Math.min(100, Math.round(have / want * 100))}%"></i></div><b>${escH(show(have))} of ${escH(show(want))}</b></li>`).join("")}</ul>` : ""}
        ${v.rule ? `<p class="camp-rule"><b>The rule</b> ${escH(v.rule)}</p>` : ""}
        ${fresh ? `<p class="camp-inuse">${escH(`${showDay(fresh.at)}: ${fresh.did}. Look again on ${showDay(fresh.next)}, or when you add new numbers.`)}</p>` : ""}
        <div class="row">${v.acts.map((a, i) => button(i || fresh ? "ghost" : "btn", a.does, a.id, a.label, a.extra)).join("")}</div></div></section>
        <p class="hintline">Rules of thumb from the numbers above, not a promise.</p>
        ${hist.length ? `<section class="mod-card" aria-labelledby="cd-hist"><h3 id="cd-hist">What you decided</h3><ol class="camp-hist">${hist.slice(0, 8).map(d => `<li><time datetime="${escH(d.at)}">${showDay(d.at)}</time><span><b>${escH(d.did)}</b><small>${escH(d.title)}</small></span></li>`).join("")}</ol></section>` : ""}</div>
      <div class="camp-stack">${scores.length ? `<section class="mod-card" aria-labelledby="cd-ads"><h3 id="cd-ads">Ad by ad</h3><ul class="camp-scores">${scores.map(x => `<li class="is-${x.id}"><span class="camp-thumb">${x.ad.src ? `<img src="${escH(x.ad.src)}" alt="">` : ico("megaphone")}</span><span class="camp-link-text"><b>${escH(x.ad.name)}</b><span>${escH([money(c.currency, x.t.spend), x.n === null ? "" : results(c, x.n), x.cost === null ? "" : money(c.currency, Math.round(x.cost * 100) / 100) + " each"].filter(Boolean).join(" · "))}</span></span><em>${escH(x.say)}</em></li>`).join("")}</ul></section>` : ""}
        <section class="mod-card" aria-labelledby="cd-all"><h3 id="cd-all">All the answers you can get here</h3><ul class="camp-legend">${[["wait", "Wait", "Too few numbers to be sure"], ["go", "Keep or raise", "One result costs less than your limit"], ["change", "Change one thing", "The ad, the page or the audience, whichever is weakest"], ["stop", "Stop", "Far above your limit, or two changes did not help"]].map(([i, t, d]) => `<li class="is-${i}">${drawn(i, 18)}<span><b>${t}</b><small>${d}</small></span></li>`).join("")}</ul></section></div></div>`;
  }

  /* ---------- Client report ---------- */
  function reportPaper(c, name, noteText) {
    const rows = resultRows(c), t = tally(rows), g = GOALS[c.goal], r = resultOf(c, t), who = peopleOf(c), v = judge(c), cents = x => x === null ? null : Math.round(x * 100) / 100;
    const first = c.log.reduce((d, x) => { const s = asDay(x.from) || x.date; return s && (!d || s < d) ? s : d; }, ""), last = lastDay(c), kpi2 = (k, val, sub) => `<div><span>${escH(k)}</span><b>${escH(val)}</b><small>${escH(sub || "")}</small></div>`;
    const byAd = c.ads.map(a => ({ a, t: tally(c.log.filter(x => x.adId === a.id)) })).filter(x => x.t.spend !== null || x.t.clicks !== null), days = groups(c.log.filter(x => x.date), x => x.date).map(([d, list]) => [d, tally(list)]).sort((a, b) => a[0].localeCompare(b[0])).slice(-14), max = Math.max(...days.map(([, x]) => x.spend || 0)) || 1;
    return `<header><h1>${escH(c.name)}</h1><p>${escH([name, platformsShort(c), first && last ? showDay(first) + " to " + showDay(last, true) : datesShort(c)].filter(Boolean).join(", "))}</p></header>
      <p class="an-paper-s">${escH(rows.length ? sentence(c, t).replace(/^You spent/, "We spent").replace(/your limit/, "the limit") : "There are no results yet.")}</p>${noteText ? `<p class="an-paper-n">${escH(noteText)}</p>` : ""}
      <div class="an-paper-k">${kpi2("Spent", money(c.currency, t.spend), plan(c).total ? "of " + money(c.currency, plan(c).total) : "")}${kpi2("Times shown", count(t.impressions ?? t.seen))}${kpi2("Clicks", count(t.clicks), t.rate !== null ? share(t.rate) + " click rate" : "")}${kpi2(cap(g.key === "leads" ? g.more : "leads"), count(t.leads), t.cpl !== null ? money(c.currency, cents(t.cpl)) + " each" : "")}${t.sales !== null ? kpi2("Sales", money(c.currency, t.sales), times(t.back) + " of the spend") : ""}</div>
      ${byAd.length ? `<section><h2>Ads</h2><table><thead><tr><th scope="col">Ad</th><th scope="col" class="num">Spent</th><th scope="col" class="num">Clicks</th><th scope="col" class="num">${cap(g.key === "leads" ? g.more : "leads")}</th><th scope="col" class="num">Cost each</th>${t.sales !== null ? '<th scope="col" class="num">Sales</th>' : ""}</tr></thead><tbody>${byAd.map(x => `<tr><th scope="row">${escH(x.a.name)}</th><td class="num">${escH(money(c.currency, x.t.spend))}</td><td class="num">${count(x.t.clicks)}</td><td class="num">${count(x.t.leads)}</td><td class="num">${escH(money(c.currency, cents(x.t.cpl)))}</td>${t.sales !== null ? `<td class="num">${escH(money(c.currency, x.t.sales))}</td>` : ""}</tr>`).join("")}</tbody></table></section>` : ""}
      ${days.length > 1 ? `<section><h2>Spent by day</h2><ul class="an-paper-b camp-paper-days">${days.map(([d, x]) => `<li><span>${showDay(d)}</span><span class="an-bar" data-dyn="width:${Math.round((x.spend || 0) / max * 100)}%"><i class="posted"></i></span><b>${escH(money(c.currency, cents(x.spend)))}</b></li>`).join("")}</ul></section>` : ""}
      ${who.tagged.length ? `<section><h2>People</h2><p>${many(who.tagged.length, "person", "people")} from this campaign ${who.tagged.length === 1 ? "is" : "are"} in our contact list. ${many(who.tagged.filter(p => p.stage === "customer").length, "customer")} so far.</p></section>` : ""}
      ${rows.length ? `<section><h2>Next step</h2><p>${escH(lastDecision(c)?.did || v.title)}.</p></section>` : ""}
      <footer>Numbers from ${escH(c.platforms.map(p => PLATFORMS[p].manager).join(", ") || "the ad platform")}, ${rows.some(r => r.src === "account") ? "read from the ad account or added by hand." : "added by hand or by file."}${r.n !== null && c.goal !== "awareness" ? ` A ${escH(g.one)} is counted the way the ad platform counts it.` : ""}</footer>`;
  }

  function reportText(c, name, noteText) {
    const rows = resultRows(c), t = tally(rows), g = GOALS[c.goal];
    return [name, c.name, "", rows.length ? sentence(c, t).replace(/^You spent/, "We spent").replace(/your limit/, "the limit") : "There are no results yet.", noteText, "",
      `Spent: ${money(c.currency, t.spend)}`, `Times shown: ${count(t.impressions ?? t.seen)}`, `Clicks: ${count(t.clicks)} (${share(t.rate)})`, `${cap(g.key === "leads" ? g.more : "leads")}: ${count(t.leads)}`, t.sales !== null && `Sales: ${money(c.currency, t.sales)}`, rows.length && `\nNext step: ${lastDecision(c)?.did || judge(c).title}`].filter(x => x || x === "").join("\n").replace(/\n{3,}/g, "\n\n").trim();
  }

  function openReport(id) {
    flush();
    let d = $("camp-report");
    if (!d) {
      d = document.createElement("dialog"); d.id = "camp-report"; d.className = "cmd an-rep"; d.setAttribute("aria-labelledby", "camp-rep-t");
      d.innerHTML = `<div class="an-rep-h"><h2 class="sheet-title" id="camp-rep-t">Client report</h2><button type="button" class="ghost small" data-rep="close">Close</button></div>
        <form class="an-rep-f"><label>Brand name<input id="camp-rep-brand" type="text" maxlength="80" autocomplete="off" placeholder="Shown at the top"></label><label class="wide">Note for the client, optional<textarea id="camp-rep-note" rows="2" maxlength="600"></textarea></label><div class="an-rep-a"><button type="submit" class="btn">Print or save as PDF</button><button type="button" class="ghost" data-rep="copy">Copy as text</button><span>In the print window, choose Save as PDF to get a file.</span></div></form>
        <div class="an-rep-p" tabindex="0" role="region" aria-label="Report preview"><article class="an-paper"></article></div>`;
      document.body.append(d);
      const args = () => [get(d.dataset.id), $("camp-rep-brand").value.trim(), $("camp-rep-note").value.trim()];
      d.paint = () => { d.querySelector(".an-paper").innerHTML = reportPaper(...args()); };
      d.addEventListener("input", () => d.paint());
      d.addEventListener("click", e => { const b = e.target.closest("[data-rep]"); if (e.target === d || b?.dataset.rep === "close") d.close(); else if (b?.dataset.rep === "copy") { d.close(); copyText(reportText(...args()), "Report copied as text."); } });
      d.querySelector("form").addEventListener("submit", e => {
        e.preventDefault();
        const copy = document.createElement("div"), title = document.title;
        copy.id = "an-print"; copy.append(d.querySelector(".an-paper").cloneNode(true)); document.body.append(copy);
        const done = () => { copy.remove(); document.title = title; document.documentElement.classList.remove("an-printing"); removeEventListener("afterprint", done); };
        document.title = get(d.dataset.id).name + " report " + today(); document.documentElement.classList.add("an-printing"); addEventListener("afterprint", done); window.print();
      });
    }
    d.dataset.id = id; $("camp-rep-note").value = ""; if (!$("camp-rep-brand").value) $("camp-rep-brand").value = ownName() === "Your page" ? "" : ownName();
    d.paint(); d.showModal();
  }

  /* ---------- Results of every campaign ---------- */
  function renderComparePane() {
    const pane = $("camp-pane-compare");
    if (!pane) return;
    const from = range === "all" ? "" : new Date((dayNum(today()) - Number(range) + 1) * 864e5).toISOString().slice(0, 10);
    const list = all().map(c => ({ c, rows: from ? c.log.filter(r => r.date >= from) : resultRows(c) })).filter(x => x.rows.length);
    const undated = from && all().some(c => earlier(c));
    if (!list.length && range === "all") { pane.innerHTML = `<div class="empty camp-empty"><b>No results yet.</b><p>Open a running campaign and add what the ad platform shows: spend, clicks and leads. Then compare them here.</p>${button("btn", "to-list", "", "Open campaigns")}</div>`; return; }
    const rows = compareBy === "campaigns" ? list.map(({ c, rows: r }) => ({ id: c.id, name: c.name, sub: STATUS_META[c.status].label + ", " + platformsShort(c), cur: c.currency, t: tally(r) }))
      : compareBy === "ads" ? list.flatMap(({ c, rows: r }) => groups(r, x => x.adId || "").map(([id, part2]) => ({ id: c.id, ad: id, name: c.ads.find(a => a.id === id)?.name || (id ? "Deleted ad" : "Not split by ad"), sub: c.name, cur: c.currency, t: tally(part2) })))
      : groups(list.flatMap(({ c, rows: r }) => r.map(x => ({ ...x, cur: c.currency }))), x => (x.platform || "") + "|" + x.cur).map(([k, part2]) => { const [p, cur] = k.split("|"); return { name: PLATFORMS[p]?.label || "Not split by platform", icon: p, cur, t: tally(part2) }; });
    rows.sort((a, b) => a.cur.localeCompare(b.cur) || (a.t.cpl ?? Infinity) - (b.t.cpl ?? Infinity) || (b.t.spend || 0) - (a.t.spend || 0));
    pane.innerHTML = `<div class="camp-compare-bar"><div class="mod-tabs" role="group" aria-label="Compare">${[["campaigns", "By campaign"], ["ads", "By ad"], ["platforms", "By platform"]].map(([v, t]) => `<button type="button" id="camp-by-${v}" data-camp-by="${v}" aria-pressed="${v === compareBy}">${t}</button>`).join("")}</div>
        <div><label class="sr-only" for="camp-range">Dates</label><select id="camp-range">${options([["all", "All time"], ["7", "Last 7 days"], ["30", "Last 30 days"], ["90", "Last 90 days"]], range)}</select></div></div>
      ${rows.length ? compareTable(rows, { campaigns: "Campaign", ads: "Ad", platforms: "Platform" }[compareBy]) : `<div class="empty"><b>No results in these dates.</b><p>Choose a longer time.</p>${button("ghost", "range-all", "", "Show all time")}</div>`}
      <p class="hintline">${undated ? "Earlier totals have no date, so they only count in All time. " : ""}Click rate is clicks out of times shown. Return is sales divided by spend.</p>`;
  }

  /* ---------- Page frame, actions and saving while typing ---------- */
  // Repaints without losing the field or button the owner is on.
  function keepFocus(paint) {
    const el = document.activeElement, id = el?.id, sel = id && "selectionStart" in el ? [el.selectionStart, el.selectionEnd] : null;
    paint();
    const next = id && document.activeElement !== el && $("s-campaigns")?.contains($(id)) ? $(id) : null;
    if (!next) return;
    next.focus({ preventScroll: true });
    try { if (sel && sel[0] !== null) next.setSelectionRange(...sel); } catch { /* not a text field */ }
  }

  function paintAds() {
    const pane = $("camp-pane-ads"), c = openId ? get(openId) : null;
    if (!pane) return;
    if (!c) openId = "";
    const inside = Boolean(c) && activeTab === "ads";
    $("camp-page-head").hidden = inside;
    $("camp-tabs").hidden = inside;
    // Without a campaign the start page has its own button, and the form has its own too.
    paintNewButton();
    keepFocus(() => { pane.innerHTML = c ? detailHTML(c) : listHTML(); });
    placeConnect();
    if (!c) paintRows();
    else {
      paintPlanSide();
      if (openView === "ad") paintAdPreview();
      if ($("camp-log-form")) $("camp-log-form").innerHTML = logFormHTML(c);
      document.querySelector("#s-campaigns .camp-steps .is-on")?.scrollIntoView({ block: "nearest", inline: "center", behavior: "instant" });
    }
    if (activeTab === "compare") renderComparePane();
  }

  function focusField(id) {
    const el = id && $(id);
    if (!el) return false;
    if (el.closest("details:not([open])")) el.closest("details").open = true;
    el.focus({ preventScroll: true });
    (el.closest(".field, .mod-form-grid > div") || el).scrollIntoView({ block: "center", behavior: "instant" });
    return true;
  }

  // "plan" and "ads" are the names other pages used before there were steps.
  function stepFor(c, view, focus) {
    const byField = FOCUS_STEP.find(([r]) => r.test(focus || ""))?.[1];
    if (STEPS.some(s => s.id === view)) return view;
    return view === "ads" ? "ad" : byField || (view === "plan" ? checks(c).find(x => !x.done && PLAN_STEPS.includes(x.step))?.step || "goal" : nextStep(c).view);
  }

  function openCampaign(id, view = "", focus = "", ad = "") {
    flush();
    const c = get(id);
    if (!c) { openId = ""; paintAds(); return false; }
    if (openId !== id) { editLog = ""; landOther = false; imp = null; openScreen = ""; addBy = "type"; delete dmOpen.offer; delete dmOpen.sale; }
    openId = id; showNew = false;
    openAd = ad && c.ads.some(a => a.id === ad) ? ad : openAd;
    openView = stepFor(c, view, focus);
    if (focus.startsWith("camp-setup-") || focus.startsWith("camp-need")) { openId = ""; saveSetup({ platform: focus.split("-")[2] }); dmOpen.setup = true; }
    if (focus === "log-spend") addBy = "type";
    selectTab("ads");
    paintAds();
    if (["results", "decide"].includes(openView)) readDays(false);
    if (!focusField(focus)) { window.scrollTo({ top: 0 }); $(openId ? view ? "camp-step-title" : "camp-title" : "camp-new-btn")?.focus({ preventScroll: true }); }
    return true;
  }

  function newCampaign({ funnelId = "", goal = "" } = {}) {
    if (typeof openSection === "function" && !$("s-campaigns")?.classList.contains("active")) openSection("campaigns");
    flush();
    openId = ""; showNew = true; newDraft = { funnelId, goal };
    selectTab("ads"); paintAds();
    window.scrollTo({ top: 0 });
    $("cm-new-name")?.focus({ preventScroll: true });
  }

  const goTo = section => { if (typeof openSection === "function") openSection(section); };

  function openAgentSettings() {
    goTo("settings/ai");
    const box = $("wt-set-agent");
    if (!box) return;
    box.scrollIntoView({ block: "start", behavior: "instant" });
    const title = box.querySelector("h2");
    if (title) { title.tabIndex = -1; title.focus({ preventScroll: true }); }
  }

  // Adds a new version of an ad. While the campaign runs, it also has to be added in the ad platform.
  function addAd(from, after) {
    flush();
    const id = uid("ad"), c = get(openId);
    if (c.ads.length >= AD_LIMIT) { toast(`${AD_LIMIT} ads is the most for one campaign. Delete one first.`); return ""; }
    if (!edit(c.id, x => { x.ads.push({ name: "Ad " + (x.ads.length + 1), copy: "", headline: "", cta: x.ads[0]?.cta || "Learn more", src: "", fileName: "", ...from, off: false, id, ...(isLive(x) ? { added: today() } : {}) }); })) return "";
    openAd = id; openView = "ad"; delete dmOpen.offer;
    if (after) after(c.id);
    paintAds();
    focusField(from.id ? "cm-ad-name" : "cm-copy");
    return id;
  }

  function switchAd(adId, off) {
    flush();
    const c = get(openId), a = c.ads.find(x => x.id === adId), log = openView === "decide" && off;
    if (!a || (log && !decided(c.id, `Turned off “${a.name}”`))) return;
    if (!edit(c.id, x => { x.ads.find(y => y.id === adId).off = off; })) return;
    paintAds();
    toast(`“${a.name}” is marked as ${off ? "off" : "on"} here. Turn it ${off ? "off" : "on"} in the ad platform too.`, () => { if (edit(c.id, x => { const y = x.ads.find(z => z.id === adId); if (y) y.off = !off; if (log) x.decisions = x.decisions.slice(0, -1); })) paintAds(); });
  }

  function savePicture(adId) {
    const a = get(openId)?.ads.find(x => x.id === adId), m = a?.src.match(/^data:(image\/(\w+));base64,(.+)$/);
    if (!m) return;
    const bytes = Uint8Array.from(atob(m[3]), ch => ch.charCodeAt(0)), url = URL.createObjectURL(new Blob([bytes], { type: m[1] })), link = document.createElement("a");
    link.href = url; link.download = (slugify(a.name) || "ad") + "." + m[2].replace("jpeg", "jpg"); link.click();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    toast("Picture downloaded. It is the small copy this app keeps.");
  }

  const useVariant = (i, asNew) => {
    flush();
    const c = get(openId), v = variants(c)[i], a = currentAd(c);
    if (!v) return;
    if (asNew) { if (addAd({ copy: v.copy, headline: v.headline, cta: a.cta, src: a.src, kind: a.kind, fileName: a.fileName, w: a.w, h: a.h })) toast("Second ad made with the same picture. Change one thing, then you see what works."); return; }
    if (!edit(c.id, x => { Object.assign(x.ads.find(y => y.id === a.id), { copy: v.copy, headline: v.headline }); })) return;
    paintAds(); note("Saved on this device");
    toast("Text added. Read it once and make it yours.", () => { if (edit(c.id, x => { const y = x.ads.find(z => z.id === a.id); if (y) Object.assign(y, { copy: a.copy, headline: a.headline }); })) paintAds(); });
  };

  const ACTIONS_HERE = {
    new: () => newCampaign(),
    give: el => window.OmniTeam?.choose("cmp", el.dataset.id),
    "new-cancel": () => { showNew = false; newDraft = {}; paintAds(); ($("camp-new-btn")?.hidden ? document.querySelector('.camp-start [data-camp-do="new"]') : $("camp-new-btn"))?.focus(); },
    "clear-filter": () => { listFilter = ""; listQuery = ""; paintAds(); },
    "to-list": () => { openId = ""; selectTab("ads"); paintAds(); },
    "range-all": () => { range = "all"; renderComparePane(); },
    open: el => openCampaign(el.dataset.id, el.dataset.view, el.dataset.focus, el.dataset.ad),
    close: () => { flush(); const id = openId; openId = ""; paintAds(); window.scrollTo({ top: 0 }); [...document.querySelectorAll("[data-camp-row]")].find(r => r.dataset.campRow === id)?.querySelector(".camp-row-open")?.focus(); },
    view: el => showView(el.dataset.view),
    approve: el => approve(el.dataset.id),
    ask: async el => {
      flush();
      const c = get(el.dataset.id);
      if (!(c.budget > 0)) { openCampaign(c.id, "budget", "cm-budget"); return toast("Add a budget first, then ask for approval."); }
      if (c.status === "draft" && !edit(c.id, x => { x.status = "pending_approval"; })) return;
      paintAds();
      copyText(briefText(get(c.id)) + "\n\nIs this budget OK to start?", "Message copied. Paste it to your client or team.");
    },
    draft: el => setStatus(el.dataset.id, "draft", { approvedAt: "" }, "Back to draft."),
    live: el => markRunning(el.dataset.id),
    reconnect: () => { flush(); openId = ""; dmOpen.accounts = true; selectTab("ads"); paintAds(); (connectBox?.querySelector("button") || $("camp-connect"))?.focus?.({ preventScroll: true }); $("camp-connect")?.scrollIntoView({ block: "center", behavior: "instant" }); },
    reload: () => loadRemote(true),
    "account-currency": async el => { const id = openId; if (await setCurrency(id, el.dataset.id)) openCampaign(id, "budget", "cm-budget"); },
    create: el => createThere(el.dataset.id, sheetOf),
    adopt: el => adopt(el.dataset.id),
    "pause-there": el => pauseThere(el.dataset.id),
    pause: el => { const id = el.dataset.id, there = linked(get(id)).filter(r => remoteStatus(r) === "running"); if (there.length) return pauseLinked(id, there); if (openId === id && openView === "decide") decided(id, "Paused the campaign"); setStatus(id, "paused", {}, "Marked as paused. Pause it in the ad platform too."); },
    // An end date that has passed would say "finish it" at once, so it is cleared and asked again.
    resume: el => {
      const c = get(el.dataset.id), over = Boolean(c.endDate && c.endDate < today()), extra = over ? { endDate: "" } : {};
      if (c.launchedAt) setStatus(c.id, "running", { finishedAt: "", ...extra }, over ? "Marked as running. Choose a new end date." : "Marked as running. Turn it on in the ad platform too.");
      else setStatus(c.id, c.approvedAt ? "approved" : "draft", extra, over ? "Ready to go on with. Choose a new end date." : "Ready to go on with.");
      if (over) openCampaign(c.id, "budget", "cm-end");
    },
    finish: el => setStatus(el.dataset.id, "finished", { finishedAt: today() }, "Marked as finished. Turn it off in the ad platform too."),
    duplicate: el => duplicateCampaign(el.dataset.id),
    template: el => { flush(); X.saveTemplate(el.dataset.id); },
    delete: el => removeCampaign(el.dataset.id),
    report: el => openReport(el.dataset.id),
    idea: el => {
      flush();
      const id = openId, c = get(id), old = { audience: c.audience, places: c.places, ages: c.ages }, [, audience, places, ages] = BUSINESS[c.business].ideas[Number(el.dataset.id)];
      if (!edit(id, x => { x.audience = audience; x.places = x.places || places; x.ages = x.ages || ages; })) return;
      paintAds(); paintHead(); focusField("cm-audience");
      toast("Idea added. Change the words until they fit.", () => { if (edit(id, x => { Object.assign(x, old); })) paintAds(); });
    },
    "use-test": el => {
      flush();
      const id = el.dataset.id, c = get(id), t = testPlan(c), old = { budget: c.budget, budgetType: c.budgetType, startDate: c.startDate, endDate: c.endDate };
      if (!t) return;
      const start = c.startDate >= today() ? c.startDate : addDays(today(), 1);
      if (!edit(id, x => { Object.assign(x, { budget: t.day, budgetType: "daily", startDate: start, endDate: addDays(start, t.days - 1) }); })) return;
      paintAds(); toast("Test budget and dates set.", () => { if (edit(id, x => { Object.assign(x, old); })) paintAds(); });
    },
    "use-limit": el => { flush(); if (edit(el.dataset.id, x => { x.target = Number(el.dataset.view); })) { paintAds(); focusField("cm-target"); } },
    variant: el => useVariant(Number(el.dataset.id)),
    "variant-ad": el => useVariant(Number(el.dataset.id), true),
    "setup-platform": el => { if (saveSetup({ platform: el.dataset.id })) { dmOpen.setup = true; paintAds(); } },
    screen: el => { const k = el.dataset.id; openScreen = el.getAttribute("aria-expanded") === "true" ? "none" : k; paintAds(); },
    "screen-done": el => {
      const k = el.dataset.id;
      if (!edit(openId, x => { x.sheet = [...new Set([...x.sheet, k])].slice(-200); })) return;
      openScreen = ""; paintAds();
      const next = document.querySelector("#s-campaigns .camp-screens .is-open button") || $("camp-live-date") || $("camp-step-title");
      next?.focus({ preventScroll: true }); next?.scrollIntoView({ block: "nearest", behavior: "instant" });
    },
    "screen-undo": el => { const k = el.dataset.id; if (edit(openId, x => { x.sheet = x.sheet.filter(s => s !== k); })) { openScreen = k; paintAds(); } },
    ad: el => { flush(); openAd = el.dataset.id; delete dmOpen.offer; paintAds(); },
    "ad-new": () => addAd({}),
    "ad-copy": el => { flush(); const a = get(openId).ads.find(x => x.id === el.dataset.id); addAd({ ...a, name: a.name + " copy" }); },
    "ad-version": el => {
      const a = get(openId).ads.find(x => x.id === el.dataset.id), base = a.name.replace(/ v\d+$/, ""), used = new Set(get(openId).ads.map(x => x.name));
      let n = 2; while (used.has(`${base} v${n}`)) n++;
      if (addAd({ ...a, name: `${base} v${n}` }, id => decided(id, `Made a new version of “${a.name}”`))) { focusField($("camp-file") ? "camp-file" : "cm-copy"); toast("New version made. Change the picture or the first line, not both."); }
    },
    "ad-off": el => switchAd(el.dataset.id, true),
    "ad-on": el => switchAd(el.dataset.id, false),
    "ad-delete": el => {
      flush();
      const c = get(openId), at = c.ads.findIndex(a => a.id === el.dataset.id), gone = c.ads[at];
      if (c.ads.length < 2 || !edit(c.id, x => { x.ads.splice(at, 1); })) return;
      openAd = ""; paintAds();
      toast(`"${gone.name}" deleted.`, () => { if (edit(c.id, x => { x.ads.splice(at, 0, gone); })) { openAd = gone.id; paintAds(); } });
    },
    "pic-remove": el => {
      flush();
      const id = openId, adId = el.dataset.id, { src, kind, fileName: file, w, h } = get(id).ads.find(a => a.id === adId);
      if (!edit(id, c => { Object.assign(c.ads.find(a => a.id === adId), { src: "", kind: "", fileName: "", w: null, h: null }); })) return;
      paintAds();
      toast("Picture removed.", () => { if (edit(id, c => { const a = c.ads.find(x => x.id === adId); if (a) Object.assign(a, { src, kind, fileName: file, w, h }); })) paintAds(); });
    },
    "pic-link": () => {
      const raw = $("camp-pic-link").value.trim(), url = validCampaignUrl(typeof safeUrl === "function" ? safeUrl(raw) : raw);
      if (!url) { picError("Paste a link that starts with https://"); return $("camp-pic-link").focus(); }
      flush();
      const adId = currentAd(get(openId)).id;
      if (edit(openId, c => { Object.assign(c.ads.find(a => a.id === adId), { src: url, kind: "image", fileName: "", w: null, h: null }); })) { paintAds(); note("Saved on this device"); }
    },
    "pic-save": el => savePicture(el.dataset.id),
    "copy-all": el => copyText(asText(get(el.dataset.id), sheetOf), "All fields copied."),
    brief: el => { flush(); const c = get(el.dataset.id); downloadText(fileName(c, "-brief.html"), briefPage(c), "text/html;charset=utf-8"); toast("Brief downloaded."); },
    "brief-copy": el => copyText(briefText(get(el.dataset.id)), "Plan copied as text."),
    csv: el => { const c = get(el.dataset.id); downloadText(fileName(c, "-ads.csv"), csvFor(c)); toast("CSV downloaded."); },
    "csv-reset": () => { imp = null; paintImport(); $("camp-csv")?.focus(); },
    "csv-currency": async el => { if (await setCurrency(openId, el.dataset.id)) { paintHead(); paintImport(); } },
    "csv-save": () => saveImport(),
    "log-csv": el => { const c = get(el.dataset.id); downloadText(fileName(c, "-results.csv"), logCsv(c)); toast("CSV downloaded."); },
    "log-edit": el => { editLog = el.dataset.id; paintAds(); focusField("log-spend"); },
    "log-cancel": () => { editLog = ""; paintAds(); $("log-spend")?.focus({ preventScroll: true }); },
    "log-delete": el => deleteLog(el.dataset.id),
    decided: el => { if (decided(el.dataset.id, "Kept it running")) { paintAds(); toast(`Noted. Look again on ${showDay(addDays(today(), RULE.look))}.`, () => { if (edit(el.dataset.id, x => { x.decisions = x.decisions.slice(0, -1); })) paintAds(); }); } },
    raise: el => raiseBudget(el.dataset.id),
    "next-test": el => nextTest(el.dataset.id, el.dataset.change),
    "post-open": el => editPost(Number(el.dataset.id)),
    go: el => goTo(el.dataset.id),
    sites: () => goTo("sites"),
    site: el => { flush(); goTo("sites"); window.OmniSites?.openProject?.(el.dataset.id, el.dataset.view); },
    person: el => { goTo("contacts"); window.OmniContacts?.openContact?.(el.dataset.id); },
    "people-funnel": el => window.OmniContacts?.showFunnel?.(el.dataset.id),
    "people-tag": el => { window.OmniContacts?.showFunnel?.(""); if ($("crm-funnel-filter")) $("crm-funnel-filter").value = ""; const s = $("crm-search"); if (s) { s.value = el.dataset.id; s.dispatchEvent(new Event("input", { bubbles: true })); s.focus({ preventScroll: true }); } },
    "edit-flow": el => { flush(); const id = el.dataset.id; if (id && aiConfig.activeFlowId !== id) changeAiConfig(() => { aiConfig.activeFlowId = id; }); dmOpen.flows = true; openId = ""; selectTab("aidm"); paintAds(); focusField("flow-dm-message"); },
    "ans-add": () => { editAnswer = "new"; renderAiDmPane(); focusField("ai-faq-keys"); },
    "ans-edit": el => { editAnswer = el.dataset.id; renderAiDmPane(); focusField("ai-faq-keys"); },
    "ans-cancel": () => { editAnswer = ""; renderAiDmPane(); $("ans-add")?.focus(); },
    "ans-use": el => { if (changeAiConfig(() => { aiConfig.faqs = aiConfig.faqs.map(f => f.id === el.dataset.id ? { ...f, approved: true } : f); })) { renderAiDmPane(); toast("Reply with AI can use this answer now."); } },
    "ans-delete": el => {
      const at = aiConfig.faqs.findIndex(f => f.id === el.dataset.id), gone = aiConfig.faqs[at];
      if (!gone || !changeAiConfig(() => { aiConfig.faqs = aiConfig.faqs.filter(f => f !== gone); })) return;
      editAnswer = ""; renderAiDmPane();
      toast("Answer deleted.", () => { if (changeAiConfig(() => { aiConfig.faqs = [...aiConfig.faqs]; aiConfig.faqs.splice(at, 0, gone); })) renderAiDmPane(); });
    },
    "ans-from-test": () => { editAnswer = "new"; const text = tryText; renderAiDmPane(); if ($("ai-faq-keys")) $("ai-faq-keys").value = text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(w => w.length > 4).slice(0, 3).join(", "); focusField("ai-faq-keys"); }
  };

  function showView(view) {
    flush();
    if (view !== openView) { openView = STEPS.some(s => s.id === view) ? view : "goal"; editLog = ""; openScreen = ""; makeError = ""; }
    paintAds();
    if (["results", "decide"].includes(openView)) readDays(false);
    window.scrollTo({ top: 0 });
    $("camp-step-title")?.focus({ preventScroll: true });
  }

  const NUMBER_FIELDS = ["budget", "target", "saleValue", "closeRate"];
  const readField = el => NUMBER_FIELDS.includes(el.dataset.campField) ? (el.value.trim() === "" ? null : Math.max(0, Number(el.value) || 0))
    : el.value;

  function onType(e) {
    const el = e.target;
    if (el.dataset.adField) { queue({ [el.dataset.adField]: el.value }, currentAd(get(openId)).id); paintAdPreview(); }
    else if (el.dataset.campOffer) { const c = get(openId); queue({ offer: { ...c.offer, ...pending.offer, [el.dataset.campOffer]: el.value } }); $("camp-variants").innerHTML = variantsHTML({ ...c, offer: pending.offer }); }
    else if (el.dataset.campField === "utmCampaign") return; // half a tag could be the tag of another campaign, so it waits for onChange
    else if (el.dataset.campField && el.type !== "radio" && el.tagName !== "SELECT") queue({ [el.dataset.campField]: readField(el) });
    else if (el.id === "camp-search") { listQuery = el.value; paintRows(); }
    else if (el.id === "ai-try") tryText = el.value;
    else if (el.id === "cm-destination" || el.id === "camp-pic-link") { const err = $(el.id === "cm-destination" ? "campaign-destination-error" : "camp-pic-error"); err.hidden = true; el.removeAttribute("aria-invalid"); }
  }

  function onChange(e) {
    const el = e.target;
    if (el.dataset.adField) {
      flush(); paintAdPreview(); paintFoot(); paintHead();
      if (el.dataset.adField === "name") { if (!el.value.trim()) { edit(openId, c => { const i = c.ads.findIndex(a => a.id === currentAd(c).id); c.ads[i].name = "Ad " + (i + 1); }); } paintAds(); }
    } else if (el.dataset.campOffer) flush();
    else if (el.dataset.campField) {
      const key = el.dataset.campField;
      if (key === "name" && !el.value.trim()) { el.value = get(openId).name; delete pending.name; return toast("A campaign needs a name."); }
      if (key === "currency") return void setCurrency(openId, el.value).then(() => paintAds());
      if (key === "utmCampaign") { flush(); setTag(openId, el.value); el.value = get(openId).utmCampaign; return paintPlanSide(); }
      queue({ [key]: readField(el) });
      flush(); paintHead();
      if (["goal", "flowId", "chatApp", "business", "category", "hello"].includes(key)) paintAds(); else paintPlanSide();
    } else if (el.matches("[data-camp-platform]")) {
      const on = [...document.querySelectorAll("[data-camp-platform]:checked")].map(x => x.value);
      queue({ platforms: on }); flush(); paintAds();
    } else if (el.dataset.campAccount) {
      const p = el.dataset.campAccount; flush();
      if (edit(openId, c => { c.accounts = { ...c.accounts, [p]: el.value }; const a = accountFor(full(c), p); if (a?.currency && !c.budget) c.currency = a.currency; })) paintAds();
    } else if (el.matches("[data-camp-land]")) {
      const p = projects().find(x => x.id === el.value);
      landOther = el.value === "other";
      const form = el.value === "form";
      if (form !== landingForm(get(openId))) { flush(); edit(openId, c => { c.leadForm = { ...X.formOf(c), on: form }; }); }
      if (form) { paintAds(); paintHead(); return; }
      if (el.value === "" || landOther || p) { queue({ funnelId: p?.id || "", funnelName: p?.name || "", ...(landOther ? {} : { destinationUrl: "" }) }); flush(); paintAds(); if (landOther) $("cm-destination")?.focus(); }
    } else if (el.id === "cm-destination") {
      const raw = el.value.trim(), url = raw ? validCampaignUrl(typeof safeUrl === "function" ? safeUrl(raw).replace(/^http:/, "https:") : raw) : "", err = $("campaign-destination-error");
      if (raw && !url) { err.textContent = "Use a full web address, for example https://example.com/offer"; err.hidden = false; el.setAttribute("aria-invalid", "true"); return; }
      el.value = url; queue({ destinationUrl: url }); flush(); paintHead(); paintPlanSide();
    } else if (el.dataset.campCheck) {
      flush();
      if (edit(openId, c => { c.checks = { ...c.checks, [el.dataset.campCheck]: el.checked }; })) paintAds();
    } else if (el.dataset.campSetup) {
      const id = el.dataset.campSetup, on = setup().on;
      if (saveSetup({ on: el.checked ? [...new Set([...on, id])] : on.filter(x => x !== id) })) { dmOpen.setup = true; paintAds(); } else el.checked = !el.checked;
    } else if (el.dataset.campLink) {
      const p = el.dataset.campLink, v = el.value.trim();
      if (edit(openId, c => { c.links = { ...c.links, [p]: v }; })) { paintAds(); note("Saved on this device"); }
    } else if (el.id === "camp-file") { addPicture(el.files[0]); el.value = ""; }
    else if (el.id === "camp-csv") { const f = el.files[0]; el.value = ""; openImport(f); }
    else if (imp && el.id.startsWith("camp-csv-")) {
      const k = el.id.slice(9);
      if (k === "replace") imp.replace = el.checked; else imp[{ name: "campaign", platform: "platform", order: "order", from: "from", to: "to" }[k]] = el.value;
      paintImport();
    }
    else if (el.id === "camp-status") { listFilter = el.value; paintRows(); }
    else if (el.id === "camp-range") { range = el.value; keepFocus(renderComparePane); }
  }

  function onSubmit(e) {
    const id = e.target.id;
    if (id === "camp-create-form") {
      e.preventDefault();
      const name = $("cm-new-name").value.trim(), err = $("cm-new-error");
      err.hidden = Boolean(name); err.textContent = name ? "" : "Give the campaign a name.";
      if (!name) return $("cm-new-name").focus();
      const made = createCampaign({ name, goal: e.target.querySelector('[name="camp-new-goal"]:checked')?.value, funnelId: $("cm-new-page")?.value || "" });
      if (made) { showNew = false; newDraft = {}; openCampaign(made, "audience"); note("Created. Changes save as you type."); }
    } else if (id === "camp-log-form") { e.preventDefault(); saveLog(); }
    else if (id === "camp-post-form") { e.preventDefault(); planPosts(); }
  }

  function arrowKeys(e) {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    const tabs = [...e.currentTarget.querySelectorAll('[role="tab"]')], i = tabs.indexOf(e.target.closest('[role="tab"]'));
    if (i < 0) return;
    e.preventDefault();
    const step = e.key === "ArrowRight" ? 1 : -1;
    const next = e.key === "Home" ? tabs[0] : e.key === "End" ? tabs.at(-1) : tabs[(i + step + tabs.length) % tabs.length], id = next.id;
    next.click();
    $(id)?.focus({ preventScroll: true });
  }

  function paintNewButton() { $("camp-new-btn").hidden = ["aidm", "live"].includes(activeTab) || showNew || !(campaigns.length || strangers([]).length); }

  function selectTab(nextTab) {
    if (nextTab === "mcp") return openAgentSettings();
    mount();
    activeTab = CAMP_TABS.includes(nextTab) ? nextTab : "ads";
    const sec = $("s-campaigns");
    if (!$("camp-mounted")) return;
    sec.querySelectorAll("[data-camp-tab]").forEach(b => {
      const on = b.dataset.campTab === activeTab;
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
    });
    for (const t of CAMP_TABS) $("camp-pane-" + t).hidden = activeTab !== t;
    const inside = Boolean(openId) && activeTab === "ads";
    $("camp-page-head").hidden = inside;
    $("camp-tabs").hidden = inside;
    paintNewButton();
    if (activeTab === "aidm") renderAiDmPane();
    else if (activeTab === "compare") renderComparePane();
    else if (activeTab === "live") window.OmniAdsMcp?.mount($("camp-pane-live"));
    else if (!$("campaign-save-status")) paintAds();
  }

  function mount() {
    const sec = $("s-campaigns");
    if (!sec || $("camp-mounted")) return;
    sec.innerHTML = `
      <div id="camp-mounted">
        <div class="pagehead camp-head" id="camp-page-head">
          <div><h1 class="pagetitle">Ads &amp; Campaigns</h1></div>
          <button type="button" class="btn camp-new-btn" id="camp-new-btn" data-camp-do="new">New campaign</button>
        </div>
        <div class="mod-notice" id="camp-error-banner" role="alert" hidden></div>
        <div class="v-tabs camp-modes" id="camp-tabs" role="tablist" aria-label="Ads and campaigns">
          <button type="button" role="tab" id="camp-tab-ads" aria-controls="camp-pane-ads" data-camp-tab="ads" aria-selected="true">Campaigns</button>
          <button type="button" role="tab" id="camp-tab-live" aria-controls="camp-pane-live" data-camp-tab="live" aria-selected="false" tabindex="-1">Ad platforms</button>
          <button type="button" role="tab" id="camp-tab-compare" aria-controls="camp-pane-compare" data-camp-tab="compare" aria-selected="false" tabindex="-1">Results</button>
          <button type="button" role="tab" id="camp-tab-aidm" aria-controls="camp-pane-aidm" data-camp-tab="aidm" aria-selected="false" tabindex="-1">Reply answers</button>
        </div>
        <div id="camp-pane-ads" role="tabpanel" aria-labelledby="camp-tab-ads"></div>
        <div id="camp-pane-live" role="tabpanel" aria-labelledby="camp-tab-live" hidden></div>
        <div id="camp-pane-compare" role="tabpanel" aria-labelledby="camp-tab-compare" hidden></div>
        <div id="camp-pane-aidm" role="tabpanel" aria-labelledby="camp-tab-aidm" hidden></div>
      </div>
    `;
    const DROPS = { "camp-drop": addPicture, "camp-csv-drop": openImport }, dropOf = e => e.target.closest?.("#camp-drop, #camp-csv-drop");
    $("camp-tabs").addEventListener("keydown", arrowKeys);
    document.addEventListener("omni:ad-accounts", accountsChanged);
    document.addEventListener("omni-team-work", () => { if (currentSection === "campaigns" && !openId) paintAds(); else if (openId) paintPerson(); });
    sec.addEventListener("input", onType);
    // Leaving a field paints the page again. While the mouse is down that would replace the button under it and lose the click, so it waits for the click.
    let pressing = false; const held = [], letGo = () => { pressing = false; held.splice(0).forEach(onChange); };
    sec.addEventListener("mousedown", () => { letGo(); pressing = true; }, true);
    document.addEventListener("mouseup", () => { if (pressing) setTimeout(letGo, 0); }, true);
    sec.addEventListener("click", letGo, true);
    sec.addEventListener("change", e => { if (pressing) held.push({ target: e.target }); else onChange(e); });
    sec.addEventListener("submit", onSubmit);
    sec.addEventListener("dragover", e => { const d = dropOf(e); if (d) { e.preventDefault(); d.classList.add("is-over"); } });
    sec.addEventListener("dragleave", e => { const d = dropOf(e); if (d && !d.contains(e.relatedTarget)) d.classList.remove("is-over"); });
    sec.addEventListener("drop", e => { const d = dropOf(e); if (d) { e.preventDefault(); d.classList.remove("is-over"); DROPS[d.id](e.dataTransfer.files[0]); } });
    sec.addEventListener("toggle", e => { if (e.target.dataset?.dmBox) dmOpen[e.target.dataset.dmBox] = e.target.open; }, true);
    sec.addEventListener("click", e => {
      const el = e.target.closest("[data-camp-do],[data-camp-tab],[data-camp-view],[data-camp-shot],[data-camp-sheet],[data-camp-by],[data-camp-how],[data-camp-day],[data-camp-copy],[data-flow-select]");
      if (!el) return;
      const d = el.dataset;
      if (d.campDo) { if (el.closest(".more-menu") && typeof closeMoreMenus === "function") closeMoreMenus(); ACTIONS_HERE[d.campDo]?.(el); }
      else if (d.campTab) { flush(); selectTab(d.campTab); }
      else if (d.campView) { if (el.closest(".more-menu") && typeof closeMoreMenus === "function") closeMoreMenus(); showView(d.campView); }
      else if (d.campShot) { shot = d.campShot; document.querySelectorAll("[data-camp-shot]").forEach(b => b.setAttribute("aria-pressed", String(b === el))); paintAdPreview(); }
      else if (d.campSheet) { makeError = ""; sheetOf = d.campSheet; openScreen = ""; paintAds(); }
      else if (d.campHow) { addBy = d.campHow; imp = null; paintAds(); }
      else if (d.campDay) { dayBy = d.campDay; paintAds(); }
      else if (d.campBy) { compareBy = d.campBy; keepFocus(renderComparePane); }
      else if (d.campCopy) copyText(d.campCopy, "Copied.");
      else if (d.flowSelect && aiConfig.activeFlowId !== d.flowSelect) {
        if (!changeAiConfig(() => { syncForms(); aiConfig.activeFlowId = d.flowSelect; })) return;
        flowSim = createFreshSim(aiConfig.activeFlowId);
        keepFocus(renderAiDmPane);
      }
    });
  }

  /* ---------- Joined with the other pages ---------- */
  const forFunnel = id => id ? all().filter(c => c.funnelId === String(id)) : [];

  // The bell asks for this: running campaigns that wait for numbers or for a decision to stop.
  const reminders = () => { loadCampaigns(); return all().filter(c => c.status === "running").map(c => ({ id: c.id, name: c.name, days: quiet(c), since: lastDay(c) || "start", ended: Boolean(c.endDate && c.endDate < today()) })).filter(x => x.days || x.ended)
    .concat(all().filter(c => c.status === "pending_approval").map(c => ({ id: c.id, name: c.name, approve: budgetShort(c) }))); };
  const stateOf = id => { const c = get(id), s = c && STATUS_META[c.status]; return s ? s.label : ""; };
  const byTag = tag => { const t = slugify(tag); return t && (all().find(c => c.utmCampaign === t) || all().find(c => c.oldTags.includes(t)) || all().find(c => slugify(c.name) === t))?.id || ""; };

  // The funnel map shows which campaigns send people into it.
  function funnelBlock(host, proj) {
    if (!host || !proj?.id || host.querySelector("[data-camp-funnel]")) return;
    loadCampaigns();
    const list = forFunnel(proj.id), box = document.createElement("section");
    box.className = "camp-funnel"; box.dataset.campFunnel = proj.id;
    box.setAttribute("aria-labelledby", "camp-funnel-title");
    box.innerHTML = `<div class="mod-card-head"><div><h2 id="camp-funnel-title">Ads for this ${proj.kind === "funnel" ? "funnel" : "page"}</h2><p class="hintline">${list.length ? "Campaigns that send people here." : "No campaign sends people here yet."}</p></div><button type="button" class="ghost small" data-funnel-new>New campaign</button></div>
      ${list.length ? `<ul>${list.map(c => { const t = tally(resultRows(c)); return `<li><button type="button" data-funnel-open="${escH(c.id)}"><span class="camp-link-text"><b>${escH(c.name)}</b><span>${escH([platformsShort(c), t.spend !== null ? money(c.currency, t.spend) + " spent" : budgetShort(c), t.leads !== null && many(t.leads, "lead"), t.cpl !== null && money(c.currency, t.cpl) + " per lead"].filter(Boolean).join(" · "))}</span></span>${badge(c)}</button></li>`; }).join("")}</ul>` : ""}`;
    box.addEventListener("click", e => {
      const open = e.target.closest("[data-funnel-open]");
      if (open) { goTo("campaigns"); openCampaign(open.dataset.funnelOpen); }
      else if (e.target.closest("[data-funnel-new]")) newCampaign({ funnelId: proj.id });
    });
    host.append(box);
  }

  // Saved answers for "Reply with AI". The words must be in the message, the answer is the owner's own text.
  function matchAnswer(text, pool) {
    let best = null;
    for (const f of pool) {
      const hits = splitList(f.keywords).filter(k => matchesKeywordPhrase(text, k));
      if (hits.length > (best?.hits.length || 0)) best = { faq: f, hits };
    }
    return best;
  }

  const STARTERS = defaultAiConfig().faqs;
  const isStarter = f => !f.approved && STARTERS.some(s => s.id === f.id && s.answer === f.answer && s.keywords === f.keywords);
  const ownAnswers = () => (aiConfig.faqs || []).filter(f => f && f.answer && !isStarter(f));
  const answersOn = () => appPrefs().ai?.faqs !== false; // the switch in Settings, AI replies

  function wrapReplies() {
    const engine = window.OmniReplyAI, plain = engine?.suggest;
    if (!plain || plain.withAnswers) return;
    const suggest = async args => {
      const { messages } = args || {}, list = (Array.isArray(messages) ? messages : []).filter(m => m && String(m.body || "").trim());
      let i = list.length;
      while (i > 0 && list[i - 1].direction === "inbound") i--;
      const text = list.slice(i).map(m => String(m.body)).join(" ").replace(/\s+/g, " ").slice(0, 2000);
      const hit = text && answersOn() ? matchAnswer(text, ownAnswers()) : null;
      return plain(hit ? { ...args, answer: { word: hit.hits[0], text: hit.faq.answer } } : args);
    };
    suggest.withAnswers = true;
    engine.suggest = suggest;
  }

  function joinOtherPages() {
    if (joined) return;
    joined = true;
    const go = () => {
      wrapReplies();
      const flow = window.OmniFunnelFlow, plain = flow?.render;
      if (plain && !plain.withAds) {
        const next = (host, proj, api) => { plain(host, proj, api); funnelBlock(host, proj); };
        next.withAds = true; flow.render = next;
        if ($("s-sites")?.classList.contains("active")) window.OmniSites?.render?.();
      }
    };
    if (document.readyState === "complete") go(); else document.addEventListener("DOMContentLoaded", go, { once: true });
    window.addEventListener("pagehide", flush);
    window.addEventListener("storage", e => {
      if (e.key !== null && e.key !== CAMP_KEY && e.key !== AI_KEY && e.key !== X.KEY) return;
      const typing = $("s-campaigns")?.contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
      if (typing || !$("s-campaigns")?.classList.contains("active")) { load(); updateNavAndOverview(); } else render();
    });
  }

  /* ---------- Reply answers ---------- */
  function simStatusMeta(status) {
    if (status === "opted_out") return { label: "Blocked · Do-Not-Contact", cls: "danger" };
    if (status === "escalated") return { label: "Handoff preview", cls: "warn" };
    if (status === "lead_captured") return { label: "Lead capture preview", cls: "ok" };
    if (status === "awaiting_lead") return { label: "Waiting for contact info", cls: "accent" };
    if (status === "active") return { label: "Draft active", cls: "ok" };
    return { label: "Ready", cls: "" };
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
      threadEl.innerHTML = `<li class="desc"><b>No turns tested yet.</b> Try the 3 steps above (trigger "${escH(firstKey)}", an email, then STOP) or type any message. Nothing is sent or saved.</li>`;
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
    if (badge) badge.textContent = LLM_PROVIDERS[mode]?.short || "Off";
  }

  function paintPublicReplyHint() {
    const hint = $("flow-public-hint");
    const ch = $("flow-channel")?.value || getActiveFlow().channel;
    if (!hint) return;
    hint.textContent = COMMENT_CHANNELS.has(ch)
      ? "Optional public reply drafted under the comment before starting a private DM"
      : "Direct message channel selected, so the public comment reply is skipped";
  }

  function syncForms() {
    syncAiConfigFromForm();
    syncFlowFromForm();
    syncLlmFromForm();
  }

  function answerFormHTML(f) {
    return `<form class="camp-answer-form" id="ai-faq-form" novalidate><div class="field"><label class="flabel" for="ai-faq-keys">Words customers use <span class="meta-text">(with commas)</span></label><input id="ai-faq-keys" maxlength="300" value="${escH(f?.keywords || "")}" placeholder="price, cost, kitne" autocomplete="off"></div>
      <div class="field"><label class="flabel" for="ai-faq-ans">Your answer</label><textarea id="ai-faq-ans" rows="4" maxlength="2000" placeholder="Our monthly plan starts at ...">${escH(f?.answer || "")}</textarea></div>
      <div class="field-error" id="ai-faq-error" role="alert" hidden></div>
      <div class="row"><button type="submit" class="btn" id="ai-add-faq">Save answer</button><button type="button" class="ghost" data-camp-do="ans-cancel">Cancel</button></div></form>`;
  }

  function answersHTML() {
    const list = (aiConfig.faqs || []).filter(f => f && f.id);
    return `${editAnswer === "new" ? answerFormHTML(null) : ""}${list.length ? `<ul class="camp-answers">${list.map(f => editAnswer === f.id ? `<li>${answerFormHTML(f)}</li>` : `<li>
        <div class="camp-words">${splitList(f.keywords).map(w => `<span>${escH(w)}</span>`).join("")}${isStarter(f) ? '<span class="mod-badge">Not in use</span>' : ""}</div>
        <p>${escH(f.answer)}</p>
        <div class="row">${isStarter(f) ? button("ghost small", "ans-use", f.id, "Use this answer") : ""}${button(isStarter(f) ? "plain" : "ghost small", "ans-edit", f.id, "Edit")}${button("plain danger-text", "ans-delete", f.id, "Delete")}</div></li>`).join("")}</ul>`
      : editAnswer ? "" : `<div class="empty"><b>No answers yet.</b><p>Write the answer you give most often, such as your price or how long the work takes.</p></div>`}`;
  }

  // Shows exactly what "Reply with AI" would put in the reply box for this message.
  async function tryAnswer() {
    const box = $("ai-try-result"), text = tryText.trim(), seq = ++tryReqSeq;
    if (!text) { $("ai-try")?.focus(); return toast("Type a message a customer could send."); }
    const gate = checkSafetyGate(text), own = matchAnswer(text, ownAnswers()), example = own ? null : matchAnswer(text, (aiConfig.faqs || []).filter(isStarter));
    const say = gate?.outcome === "blocked_optout" ? `They ask to stop (“${gate.keyword}”), so no reply is written.`
      : gate ? `This needs a person (“${gate.keyword}”), so only a short holding reply is written.`
      : own && !answersOn() ? `Your answer for “${own.hits.join(", ")}” fits, but answers are switched off in Settings, AI replies.`
      : own ? `Uses your answer for “${own.hits.join(", ")}”.`
      : example ? `The answer for “${example.hits.join(", ")}” fits, but it is not in use yet.` : "None of your answers match, so a short question is written.";
    const next = !gate && !own ? example ? button("ghost small", "ans-use", example.faq.id, "Use this answer") : button("ghost small", "ans-from-test", "", "Write an answer for this") : "";
    box.innerHTML = `<p><b>${escH(say)}</b></p>${next}`;
    if (gate?.outcome === "blocked_optout" || !window.OmniReplyAI?.suggest) return;
    box.setAttribute("aria-busy", "true");
    let out = null;
    try { out = await window.OmniReplyAI.suggest({ messages: [{ direction: "inbound", body: text }], channel: aiConfig.channel }); } catch { out = null; }
    if (seq !== tryReqSeq || $("ai-try-result") !== box) return;
    box.removeAttribute("aria-busy");
    if (out?.text) { const q = document.createElement("blockquote"); q.className = "camp-quote"; q.textContent = out.text; box.querySelector("p").after(q); }
  }

  function renderAiDmPane() {
    const pane = $("camp-pane-aidm");
    if (!pane) return;
    const flow = getActiveFlow();
    const llm = aiConfig.llm || defaultLlmConfig();
    const firstKw = splitList(flow.keywords)[0]?.toUpperCase() || "PRICE";

    pane.innerHTML = `
      <p class="hintline" id="dm-save-status" role="status" aria-live="polite"></p>
      <div class="camp-two camp-dm">
        <section class="mod-card" aria-labelledby="ans-title">
          <div class="mod-card-head"><div><h2 id="ans-title">Your answers</h2><p class="hintline">Reply with AI uses your answer when a message has one of these words.</p></div>
            ${editAnswer === "new" ? "" : '<button type="button" class="ghost small" id="ans-add" data-camp-do="ans-add">Add answer</button>'}</div>
          ${answersHTML()}
        </section>
        <div class="camp-stack">
          <section class="mod-card" aria-labelledby="try-title"><h2 id="try-title">Try a message</h2>
            <form id="ai-try-form"><div class="field"><label class="flabel" for="ai-try">A customer writes</label><textarea id="ai-try" rows="3" maxlength="1000" placeholder="Hi, how much for 8 reels a month?">${escH(tryText)}</textarea></div>
              <div class="row"><button type="submit" class="ghost">See the reply</button></div></form>
            <div id="ai-try-result" class="camp-try" role="status" aria-live="polite"></div></section>
          <form class="mod-card" id="ai-config-form" novalidate>
            <h2>Words and tone</h2>
            <div class="field"><label class="flabel" for="ai-optout">Words that mean stop</label><textarea id="ai-optout" class="camp-grow" rows="2" aria-describedby="ai-optout-hint">${escH(aiConfig.optOutWords)}</textarea><p class="hintline" id="ai-optout-hint">No reply is written for these. “Stop”, “unsubscribe” and “no” always count.</p></div>
            <div class="field"><label class="flabel" for="ai-escalate">Words that need a person</label><textarea id="ai-escalate" class="camp-grow" rows="2" aria-describedby="ai-escalate-hint">${escH(aiConfig.escalateWords)}</textarea><p class="hintline" id="ai-escalate-hint">Only a short holding reply is written. “Refund”, “human”, “urgent” and “angry” always count.</p></div>
            <div class="field"><label class="flabel" for="ai-tone">How replies should sound</label><textarea id="ai-tone" class="camp-grow" rows="2">${escH(aiConfig.tone)}</textarea></div>
            <div class="field"><label class="flabel" for="ai-disclosure">Line under automatic drafts</label><textarea id="ai-disclosure" class="camp-grow" rows="2">${escH(aiConfig.disclosure)}</textarea></div>
            <button type="submit" class="btn">Save</button>
          </form>
        </div>
      </div>

      <details class="mod-card camp-more" id="camp-flows-box" data-dm-box="flows"${dmOpen.flows ? " open" : ""}>
        <summary><span><b>Comment to DM replies</b><small>${many((aiConfig.flows || []).length, "saved flow")}. A word in a comment sends a private message.</small></span></summary>
        <div class="camp-two">
        <form id="flow-builder-form" novalidate>
          <div class="row mb3" role="group" aria-label="Saved flows">
            ${(aiConfig.flows || []).map(f => `
              <button type="button" class="ghost small" id="flow-pick-${escH(f.id)}" data-flow-select="${escH(f.id)}" aria-pressed="${f.id === flow.id ? "true" : "false"}">${escH(f.name)}</button>
            `).join("")}
            <button type="button" class="plain" id="flow-new-btn">New flow</button>
          </div>

          <div class="flow-builder">
            <div class="flow-step is-trigger" data-step="trigger">
              <div class="meta"><h3>1. When someone writes</h3></div>
              <div class="mod-form-grid">
                <div><label class="flabel" for="flow-name">Flow name</label><input id="flow-name" value="${escH(flow.name)}" placeholder="Pricing Comment-to-DM"></div>
                <div><label class="flabel" for="flow-channel">Where</label><select id="flow-channel">${FLOW_CHANNELS.map(c => `<option value="${escH(c)}"${flow.channel === c ? " selected" : ""}>${escH(c)}</option>`).join("")}</select></div>
                <div><label class="flabel" for="flow-keywords">Words <span class="meta-text">(with commas)</span></label><input id="flow-keywords" value="${escH(flow.keywords)}" placeholder="PRICE, GUIDE, INFO"></div>
                <div><label class="flabel" for="flow-utm">Campaign tag</label><input id="flow-utm" value="${escH(flow.utmCampaign)}" placeholder="ig-pricing-comment-dm"></div>
              </div>
              <div class="field"><label class="flabel" for="flow-campaign-link">For this campaign <span class="meta-text">(optional)</span></label>
                <select id="flow-campaign-link"><option value="">None</option>${campaigns.map(c => `<option value="${escH(c.id)}"${flow.linkedCampaignId === c.id ? " selected" : ""}>${escH(c.name)}</option>`).join("")}</select></div>
            </div>
            <div class="flow-step is-safety is-locked" data-step="safety">
              <div class="meta"><h3>2. Stop and hand-over words come first</h3></div>
              <p class="desc">Always checked before any reply. You can change the words above.</p>
              <div class="field"><label class="flabel" for="flow-assignee">Who takes over</label><input id="flow-assignee" value="${escH(flow.assignee)}" placeholder="Sales team or a name"></div>
            </div>
            <div class="flow-step is-action" data-step="actions">
              <div class="meta"><h3>3. What you answer</h3></div>
              <div class="field"><label class="flabel" for="flow-public-reply">Under the comment <span class="meta-text">(optional)</span></label><input id="flow-public-reply" value="${escH(flow.publicReply)}" placeholder="Details are in your messages"><p class="hintline" id="flow-public-hint"></p></div>
              <div class="field"><label class="flabel" for="flow-dm-message">Private message</label><textarea id="flow-dm-message" rows="4" placeholder="Write the message they get">${escH(flow.dmMessage)}</textarea></div>
              <div class="row"><label class="copy-pick-row"><input type="checkbox" class="copy-pick" id="flow-capture-enabled"${flow.captureLead ? " checked" : ""}><span>Ask for an email or phone number</span></label></div>
              <div class="mod-form-grid">
                <div><label class="flabel" for="flow-lead-prompt">How you ask</label><input id="flow-lead-prompt" value="${escH(flow.leadPrompt)}" placeholder="Reply with your email or phone number"></div>
                <div><label class="flabel" for="flow-lead-tag">Contact tag</label><input id="flow-lead-tag" value="${escH(flow.leadTag)}" placeholder="pricing-flow"></div>
              </div>
            </div>
          </div>
          <div class="row mt4">
            <button type="submit" class="btn">Save flow</button>
            <button type="button" class="ghost small" id="flow-reset-starters">Restore starter flows</button>
            ${(aiConfig.flows || []).length > 1 ? '<button type="button" class="plain danger-text" id="flow-delete-btn">Delete flow</button>' : ""}
          </div>
        </form>

        <div>
          <div class="mod-card-head"><div><h3>Test the conversation</h3><p class="hintline">Only a test. No message goes out and Contacts does not change.</p></div><span class="mod-badge" id="flow-sim-status-badge">Ready</span></div>
          <div class="row camp-simhandle"><div><label class="flabel" for="flow-sim-handle">Test person</label><input id="flow-sim-handle" value="${escH(flowSim.handle)}" placeholder="@nadia.studio"></div><button type="button" class="ghost small" id="flow-sim-reset">Start again</button></div>
          <div class="row mt3" role="group" aria-label="Test messages">
            <button type="button" class="ghost small" id="flow-sim-t1">Write "${escH(firstKw)}"</button>
            <button type="button" class="ghost small" id="flow-sim-t2">Give email and phone</button>
            <button type="button" class="ghost small" id="flow-sim-faq">Ask about price</button>
            <button type="button" class="ghost small" id="flow-sim-t3-stop">Write STOP</button>
            <button type="button" class="ghost small" id="flow-sim-t3-esc">Ask for a person</button>
          </div>
          <ul class="mod-timeline" id="flow-sim-thread" role="region" aria-live="polite" aria-label="Test conversation"></ul>
          <form class="mt3" id="flow-sim-form"><label class="flabel" for="flow-sim-input">Next message</label>
            <div class="row"><input id="flow-sim-input" class="flex1" placeholder="Type a comment, an email or STOP"><button type="submit" class="ghost">Test</button></div></form>
        </div></div>
      </details>

      <details class="mod-card camp-more" id="camp-model-box" data-dm-box="model"${dmOpen.model ? " open" : ""}>
        <summary><span><b>Freer wording with an AI model</b><small>Now: <span id="ai-llm-mode-badge">${escH(LLM_PROVIDERS[llm.provider]?.short || "Off")}</span></small></span></summary>
        <form id="ai-llm-form" novalidate>
          <div class="field"><label class="flabel" for="ai-llm-provider">Who writes the drafts</label>
            <select id="ai-llm-provider">${Object.entries(LLM_PROVIDERS).filter(([, v]) => !v.requiresServer).map(([k, v]) => `<option value="${escH(k)}"${llm.provider === k ? " selected" : ""}>${escH(v.label)}</option>`).join("")}</select></div>
          <div id="ai-llm-local-fields"${llm.provider === "local" ? "" : " hidden"}><p class="hintline">Uses your answers and simple rules. Nothing leaves this browser.</p></div>
          <div id="ai-llm-ollama-fields" class="mod-form-grid"${llm.provider === "ollama" ? "" : " hidden"}>
            <div><label class="flabel" for="ai-ollama-url">Ollama address</label><input id="ai-ollama-url" type="url" value="${escH(llm.ollamaUrl)}" placeholder="http://localhost:11434/v1"></div>
            <div><label class="flabel" for="ai-ollama-model">Model</label><input id="ai-ollama-model" value="${escH(llm.ollamaModel)}" placeholder="llama3.2:3b"></div>
          </div>
          ${legacyCredentialCleanupFailed ? '<p class="desc mt3" role="status">This browser blocked clearing an old key. Clear the site data, or cancel that key with its provider.</p>' : ""}
          <div class="row mt3"><button type="submit" class="btn" id="ai-llm-save">Save</button><button type="button" class="ghost small" id="ai-llm-test">Test it</button></div>
        </form>
        <div id="ai-llm-status" class="camp-try" role="status" aria-live="polite"></div>
      </details>
    `;

    $("ai-try-form").addEventListener("submit", e => { e.preventDefault(); tryAnswer(); });
    $("ai-faq-form")?.addEventListener("submit", e => {
      e.preventDefault();
      const keywords = splitList($("ai-faq-keys").value).join(", "), answer = $("ai-faq-ans").value.trim(), err = $("ai-faq-error");
      if (!keywords || !answer) {
        err.textContent = keywords ? "Write the answer." : "Add at least one word customers use."; err.hidden = false;
        return $(keywords ? "ai-faq-ans" : "ai-faq-keys").focus();
      }
      if (editAnswer === "new" && aiConfig.faqs.length >= ANSWER_LIMIT) { err.textContent = `You can keep ${ANSWER_LIMIT} answers. Delete one you do not use.`; err.hidden = false; return; }
      if (!changeAiConfig(() => {
        syncForms();
        aiConfig.faqs = editAnswer === "new" ? [{ id: uid("faq"), keywords, answer, approved: true }, ...aiConfig.faqs]
          : aiConfig.faqs.map(f => f.id === editAnswer ? { ...f, keywords, answer, approved: true } : f);
      })) return;
      editAnswer = "";
      renderAiDmPane();
      toast("Answer saved.");
      $("ans-add")?.focus();
      if (tryText.trim()) tryAnswer();
    });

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
      if (!await askConfirm("Restore the starter flows? All your own flows on this device are replaced.", {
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
      if (!await askConfirm(`Delete "${$("flow-name").value.trim() || current.name}"?`, {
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

    // ---- Local model ----
    $("ai-llm-provider")?.addEventListener("change", () => {
      syncLlmFromForm();
      paintProviderFieldVisibility();
    });

    $("ai-llm-form")?.addEventListener("submit", e => {
      e.preventDefault();
      syncForms();
      if (aiConfig.llm.provider === "ollama" && !sanitizeProviderUrl(aiConfig.llm.ollamaUrl)) {
        $("ai-ollama-url").focus();
        return showModelResult({ ok: false, text: MODEL_ADDRESS_HELP });
      }
      if (!saveAiConfig()) return;
      paintProviderFieldVisibility();
      toast("Saved.");
    });

    $("ai-llm-test")?.addEventListener("click", async () => {
      syncForms();
      paintProviderFieldVisibility();
      const box = $("ai-llm-status"), seq = ++providerTestSeq;
      box.setAttribute("aria-busy", "true");
      box.textContent = "Asking for a test reply";
      const res = await testModel();
      if (seq !== providerTestSeq || $("ai-llm-status") !== box) return;
      box.removeAttribute("aria-busy");
      showModelResult(res);
    });

    $("ai-config-form").addEventListener("submit", e => {
      e.preventDefault();
      syncForms();
      if (!saveAiConfig()) return;
      renderAiDmPane();
      toast("Saved.");
    });
  }

  const MODEL_ADDRESS_HELP = "Use the address of Ollama on this computer, such as http://localhost:11434/v1";

  function showModelResult({ ok, text }) {
    const box = $("ai-llm-status");
    if (!box) return;
    box.textContent = text;
    box.classList.toggle("is-bad", !ok);
  }

  /* ---------- For Settings: the same local model controls ---------- */
  function getConfig() {
    loadAi();
    const { tone, disclosure, optOutWords, escalateWords, llm } = aiConfig;
    return { provider: llm.provider, ollamaUrl: llm.ollamaUrl, ollamaModel: llm.ollamaModel, tone, disclosure, optOutWords, escalateWords };
  }

  function saveConfig(part = {}) {
    loadAi();
    const now = getConfig(), next = { ...now };
    for (const k of Object.keys(now)) if (typeof part[k] === "string") next[k] = part[k].trim();
    if (!["local", "ollama"].includes(next.provider)) return { ok: false, message: "Choose built-in rules or Ollama." };
    if (next.provider === "ollama" && !sanitizeProviderUrl(next.ollamaUrl)) return { ok: false, message: MODEL_ADDRESS_HELP };
    if (next.provider === "ollama" && !next.ollamaModel) return { ok: false, message: "Type the name of the model, such as llama3.2:3b" };
    const { tone, disclosure, optOutWords, escalateWords, ...llm } = next;
    const ok = changeAiConfig(() => { Object.assign(aiConfig, { tone, disclosure, optOutWords, escalateWords, llm }); });
    if (ok && $("ai-config-form")) renderAiDmPane();
    return { ok, message: ok ? "Saved." : "Not saved. Check that this browser allows storage, then try again." };
  }

  // Writes one test reply with the settings in use. Nothing is sent to a customer.
  async function testModel() {
    if (aiConfig.llm?.provider !== "ollama") return { ok: true, text: "Built-in rules are in use, so there is no model to test." };
    const res = await requestProviderDraft({ incoming: "Hi, how much is a monthly plan for 8 reels?", channel: "WhatsApp",
      baseReply: "Thanks for asking. Tell me how many reels you need and by when, and I will send an exact quote.", reviewed: true });
    return res.ok ? { ok: true, text: `${aiConfig.llm.ollamaModel} answered: ${res.reply}` } : { ok: false, text: res.reason };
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
    if (status) status.textContent = valid ? "" : "Type your account number to see the setup.";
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

  // The setup guide for AI apps. Settings shows it; this file only builds it.
  function mountAgentSetup(pane) {
    if (!pane) return;
    const clients = buildMcpClients();
    pane.innerHTML = `
      <div id="mcp-hub-root">
        <div class="mod-card mb4">
          <div class="mod-card-head">
            <div>
              <h2>Set up your AI app</h2>
              <p class="hintline">Choose your app, copy its setup and paste it there. It needs the OmniSocial server on your computer.</p>
            </div>
          </div>

          <div class="mod-form-grid mcp-path-bar">
            <div>
              <label class="flabel" for="mcp-path-input">Path to the server file</label>
              <input id="mcp-path-input" value="${escH(mcpServerPath)}" placeholder="backend/mcp-server.js" autocomplete="off" spellcheck="false">
            </div>
            <div>
              <label class="flabel" for="mcp-userid-input">Your account number</label>
              <input id="mcp-userid-input" aria-describedby="mcp-userid-status" value="${escH(mcpUserId)}" inputmode="numeric" placeholder="1" autocomplete="off">
              <p class="hintline" id="mcp-userid-status" role="status"></p>
            </div>
          </div>

          <div class="mcp-filter-bar mt3" id="mcp-filter-bar" role="group" aria-label="AI app">
            <button type="button" class="ghost small" data-mcp-filter="all" aria-pressed="${mcpFilter === "all" ? "true" : "false"}">All (${clients.length})</button>
            ${clients.map(c => `<button type="button" class="ghost small" data-mcp-filter="${escH(c.id)}" aria-pressed="${mcpFilter === c.id ? "true" : "false"}">${escH(c.filterLabel)}</button>`).join("")}
          </div>
        </div>

        <div class="mcp-hub-grid" id="mcp-hub-cards"></div>

        <div class="mod-card mt4">
          <details class="mcp-tools-details">
            <summary>What an AI app can do here (${MCP_TOOLS.length} tools)</summary>
            <p class="hintline mt2 mb3">Your role still counts. Account passwords and tokens are never shared.</p>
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
    $("mcp-hub-root").addEventListener("click", e => {
      const filter = e.target.closest("[data-mcp-filter]"), copy = e.target.closest("[data-mcp-copy]");
      if (filter) { mcpFilter = filter.dataset.mcpFilter || "all"; paintMcpCards(); }
      if (!copy) return;
      const [clientId, variant] = String(copy.dataset.mcpCopy || "").split(":");
      const client = buildMcpClients().find(c => c.id === clientId);
      if (client?.snippet) copyMcpSnippet(variant === "cli" && client.cliSnippet ? client.cliSnippet : client.snippet, copy, variant === "cli" ? "Command copied" : `${client.title} setup copied`);
    });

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
    flush();
    mount();
    load();
    updateNavAndOverview();
    joinOtherPages();
    if (!$("camp-pane-ads")) return;
    selectTab(activeTab);
    paintAds();
    loadRemote(false);
    if (campaignSnapshot === undefined) note("Your saved campaigns could not be read, so nothing was changed. Export a backup in Settings, then reload this page.", true);
  }

  window.OmniOverviewGrowth = { refresh: refreshOverviewGrowth };
  window.OmniCampaigns = { load, render, selectTab, checkSafetyGate, evaluateDmSandbox, requestProviderDraft,
    usesLocalModel: () => aiConfig?.llm?.provider === "ollama",
    getConfig, saveConfig, testModel, mountAgentSetup, isExampleAnswer: isStarter,
    openCampaign: (id, view) => { goTo("campaigns"); return openCampaign(id, view); }, newCampaign, reminders, byTag, stateOf, nameOf: id => get(id)?.name || "",
    forFunnel: id => forFunnel(id).map(({ id: key, name, status }) => ({ id: key, name, status })),
    // for ad-extras.js
    current: () => { flush(); return openId ? get(openId) : null; }, row: get, repaint: () => { paintAds(); if (openId) paintHead(); }, startFrom, readPicture,
    change: fn => { flush(); if (openId && edit(openId, fn)) { paintAds(); paintHead(); note("Saved on this device"); } },
    drop: id => { if (change(list => { const i = list.findIndex(x => x.id === id); if (i < 0) return false; list.splice(i, 1); })) { if (openId === id) openId = ""; paintAds(); } },
    resultsOf: id => { const c = get(id); return c && { ...tally(resultRows(c)), tag: c.utmCampaign }; } };
  render();
})();
