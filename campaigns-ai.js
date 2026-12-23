/* Ads & Campaigns: plan an ad, hand it over to the ad platform, follow its results, and keep the
   answers that "Reply with AI" uses. Nothing here launches an ad, spends money or sends a message. */
(() => {
  "use strict";
  const CAMP_KEY = "sm-campaigns";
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
    pending_approval: { label: "Waiting for approval", cls: "warn" },
    approved: { label: "Ready to launch", cls: "accent" },
    running: { label: "Running", cls: "ok" },
    paused: { label: "Paused", cls: "warn" },
    finished: { label: "Finished", cls: "" }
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

  const CAMP_TABS = ["ads", "compare", "aidm"];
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
  let openId = "", openView = "plan", openAd = "", shot = "feed", sheetOf = "", editLog = "", landOther = false;
  let showNew = false, newDraft = {}, listFilter = "", listQuery = "", compareBy = "campaigns", range = "all";
  let editAnswer = "", tryText = "", tryReqSeq = 0, dmOpen = { flows: false, model: false };
  let pending = {}, pendingAds = {}, pendingTimer = 0, joined = false;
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
        providerLabel: LLM_PROVIDERS.local.short,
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
        // A person reads and sends a reviewed reply, so the automated-draft line does not belong in it.
        reply: reviewed ? rawText.replace(/!+/g, ".") : appendDisclosure(rawText.replace(/!+/g, "."))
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

  /* ---------- Campaigns: what one record holds ---------- */
  const AD_LIMIT = 10;
  const LOG_LIMIT = 200;
  const PIC_CHARS = 90000;
  const CURRENCIES = ["USD", "PKR", "AED", "GBP", "EUR", "SAR", "INR", "CAD", "AUD"];
  const CTAS = ["Learn more", "Book now", "Get offer", "Send message", "Sign up", "Shop now", "Get quote", "Contact us", "Download", "Apply now"];
  const CHAT_APPS = ["WhatsApp", "Instagram", "Messenger"];
  const METRICS = ["spend", "reach", "clicks", "leads", "sales"];
  const GOALS = {
    leads: { label: "Get leads", hint: "People leave their name and number on your page", objective: "Lead Generation",
      ask: { meta: "Leads", tiktok: "Lead generation", google: "Leads", linkedin: "Lead generation" } },
    messages: { label: "Get messages", hint: "People open a chat with you", objective: "Messages",
      ask: { meta: "Engagement, with messaging apps", tiktok: "Lead generation, with messages", google: "Leads", linkedin: "Lead generation" } },
    traffic: { label: "Get visits", hint: "People open your page", objective: "Website Traffic",
      ask: { meta: "Traffic", tiktok: "Traffic", google: "Website traffic", linkedin: "Website visits" } },
    awareness: { label: "Get seen", hint: "More people know your name", objective: "Brand Awareness",
      ask: { meta: "Awareness", tiktok: "Reach", google: "Awareness", linkedin: "Brand awareness" } },
    sales: { label: "Get sales", hint: "People buy or book and pay", objective: "Conversions",
      ask: { meta: "Sales", tiktok: "Sales", google: "Sales", linkedin: "Website conversions" } }
  };
  const PLATFORMS = {
    meta: { label: "Meta", sub: "Facebook and Instagram", icon: "Facebook", channel: "Meta Ads (IG & FB)", manager: "Meta Ads Manager",
      url: "https://adsmanager.facebook.com/", copy: 125, headline: 40, words: ["Primary text", "Headline", "Button"] },
    tiktok: { label: "TikTok", sub: "TikTok feed", icon: "TikTok", channel: "TikTok Ads", manager: "TikTok Ads Manager",
      url: "https://ads.tiktok.com/", copy: 100, headline: 0, words: ["Ad text", "", "Button"] },
    google: { label: "Google", sub: "Search results", icon: "Google", channel: "Google Search Ads", manager: "Google Ads",
      url: "https://ads.google.com/", copy: 90, headline: 30, words: ["Description", "Headline", ""] },
    linkedin: { label: "LinkedIn", sub: "LinkedIn feed", icon: "LinkedIn", channel: "LinkedIn Ads", manager: "LinkedIn Campaign Manager",
      url: "https://www.linkedin.com/campaignmanager/", copy: 150, headline: 70, words: ["Introductory text", "Headline", "Button"] }
  };
  const POST_PLATFORMS = ["Instagram", "Facebook Page", "TikTok", "LinkedIn Page"];
  const VIEWS = [["plan", "Plan"], ["ads", "Ads"], ["launch", "Launch"], ["results", "Results"]];

  const num = v => typeof v === "number" && Number.isFinite(v) ? v : null;
  const many = (n, one, more = one + "s") => n.toLocaleString("en") + " " + (n === 1 ? one : more);
  const count = v => v === null ? "–" : v.toLocaleString("en", { maximumFractionDigits: 1 });
  const money = (cur, v) => v === null ? "–" : cur + " " + v.toLocaleString("en", v % 1 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {});
  const share = v => v === null ? "–" : (v * 100).toLocaleString("en", { maximumFractionDigits: v < .1 ? 2 : 1 }) + "%";
  const times = v => v === null ? "–" : v.toLocaleString("en", { maximumFractionDigits: 2 }) + "x";
  const part = (a, b) => a === null || !b ? null : a / b;
  const asDay = v => /^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) && Number.isFinite(Date.parse(v + "T00:00:00Z")) ? v : "";
  const dayNum = v => Date.parse(v + "T00:00:00Z") / 864e5;
  const showDay = (v, year) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC", ...(year ? { year: "numeric" } : {}) }).format(new Date(v + "T00:00:00Z"));
  // The day a saved moment fell on, in the owner's own timezone.
  const dayOf = v => {
    const text = String(v || ""), d = new Date(text);
    if (text.length <= 10 || Number.isNaN(d.getTime())) return asDay(text.slice(0, 10));
    try { return new Intl.DateTimeFormat("en-CA", { timeZone: store.get("sm-tz", "Asia/Karachi") }).format(d); } catch { return text.slice(0, 10); }
  };
  const today = () => typeof todayInTz === "function" && typeof store === "object" ? todayInTz(store.get("sm-tz", "Asia/Karachi")) : new Date().toISOString().slice(0, 10);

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
      startDate: asDay(row.startDate), endDate: asDay(row.endDate),
      audience: String(row.audience || ""), places: String(row.places || ""), ages: String(row.ages || ""),
      funnelId: String(row.funnelId || ""), destinationUrl: String(row.destinationUrl || ""),
      funnelName: String(row.funnelName || "").replace(/ \((?:funnel|website|bio|site)\)$/i, ""),
      chatApp: CHAT_APPS.includes(row.chatApp) ? row.chatApp : "WhatsApp",
      flowId: String(row.flowId || ""),
      utmCampaign: slugify(row.utmCampaign) || slugify(row.name) || "campaign",
      checks: row.checks && typeof row.checks === "object" && !Array.isArray(row.checks) ? row.checks : {},
      log: (Array.isArray(row.log) ? row.log : []).filter(r => r && r.id),
      postIds: Array.isArray(row.postIds) ? row.postIds : []
    };
    c.ads = (ads.length ? ads : [{ id: "ad-1", name: "Ad 1", copy: row.copy, headline: row.headline, cta: row.cta }]).map((a, i) => ({
      ...a, name: String(a.name || "Ad " + (i + 1)), copy: String(a.copy || ""), headline: String(a.headline || ""),
      cta: CTAS.includes(a.cta) ? a.cta : "Learn more", src: pictureOk(a.src) ? a.src : "", fileName: String(a.fileName || "")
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
    if (c.funnelId) {
      const p = projects().find(x => x.id === c.funnelId);
      return p ? { type: "project", id: p.id, kind: p.kind, label: p.name, url: p.url }
        : { type: "missing", id: c.funnelId, label: c.funnelName || "Deleted project", url: "" };
    }
    const url = validCampaignUrl(c.destinationUrl);
    return url ? { type: "url", label: new URL(url).hostname, url } : { type: "none", label: "No page chosen", url: "" };
  }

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

  // Totals typed in before results had dates.
  function earlier(c) {
    return [c.spend, c.clicks, c.leads].some(v => num(v) !== null)
      ? { id: "earlier", date: "", adId: "", platform: c.platforms.length === 1 ? c.platforms[0] : "", spend: num(c.spend), reach: null, clicks: num(c.clicks), leads: num(c.leads), sales: null } : null;
  }

  const resultRows = c => [...c.log, earlier(c)].filter(Boolean);

  function tally(rows) {
    const t = { spend: null, reach: null, clicks: null, leads: null, sales: null };
    for (const r of rows) for (const k of METRICS) if (num(r[k]) !== null) t[k] = (t[k] || 0) + r[k];
    // Money that has no lead, click or sale next to it still counts as spend, so a cost never looks lower than it was.
    return { ...t, rate: part(t.clicks, t.reach), cpl: part(t.spend, t.leads), back: part(t.sales, t.spend) };
  }

  const tagOf = v => slugify(v);
  function peopleOf(c) {
    const crm = window.OmniContacts;
    if (!crm?.load) return { tagged: [], funnel: [] };
    let list = [];
    try { list = crm.load() || []; } catch { list = []; }
    const tags = new Set([c.utmCampaign, slugify(c.name)].filter(Boolean));
    const tagged = list.filter(p => p && p.utmCampaign && tags.has(tagOf(p.utmCampaign)));
    const seen = new Set(tagged.map(p => p.id));
    const funnel = c.funnelId && crm.funnelContacts ? crm.funnelContacts({ id: c.funnelId, name: landing(c).label }).filter(p => !seen.has(p.id)) : [];
    return { tagged, funnel };
  }

  const plannedPosts = c => typeof posts !== "undefined" && Array.isArray(posts) ? posts.filter(p => c.postIds.includes(p.id)) : [];

  /* What is ready and what is not, before the owner opens the ad platform. */
  function checks(c) {
    const land = landing(c), p = plan(c), onlyGoogle = c.platforms.length > 0 && c.platforms.every(x => x === "google");
    const noHeadline = c.platforms.length > 0 && c.platforms.every(x => x === "tiktok");
    const noText = c.ads.find(a => !a.copy.trim() || (!noHeadline && !a.headline.trim()));
    const noPic = onlyGoogle ? null : c.ads.find(a => !a.src);
    const datesWrong = Boolean(c.startDate && c.endDate && c.endDate < c.startDate);
    const approved = ["approved", "running", "paused", "finished"].includes(c.status) && Boolean(c.approvedAt);
    const items = [
      { id: "audience", done: Boolean(c.audience.trim()), label: "Audience written", todo: "Say who should see the ad.", view: "plan", focus: "cm-audience" },
      { id: "platforms", done: c.platforms.length > 0, label: "Platforms chosen", todo: "Choose where the ad runs.", view: "plan", focus: "cm-platform-meta" },
      { id: "budget", done: c.budget > 0 && Boolean(c.startDate) && !datesWrong, label: "Budget and dates set",
        todo: datesWrong ? "The end date is before the start date." : c.budget > 0 ? "Choose a start date." : "Add a budget.", ok: p.text, view: "plan", focus: c.budget > 0 ? datesWrong ? "cm-end" : "cm-start" : "cm-budget" },
      { id: "text", done: !noText, label: "Every ad has its text", todo: noText ? `Finish the text${noHeadline ? "" : " and headline"} in ${noText.name}.` : "", view: "ads", ad: noText?.id, focus: noText && !noText.copy.trim() ? "cm-copy" : "cm-headline" },
      ...(onlyGoogle ? [] : [{ id: "picture", done: !noPic, label: "Every ad has a picture or video", todo: noPic ? `Add one to ${noPic.name}.` : "", view: "ads", ad: noPic?.id, focus: "camp-file" }]),
      c.goal === "messages"
        ? { id: "landing", done: true, label: "People land in " + c.chatApp, ok: flowOf(c) ? `First reply: ${flowOf(c).name}` : "No first reply chosen. You can add one in the plan.", view: "plan", focus: "cm-chat" }
        : { id: "landing", done: Boolean(land.url) || c.goal === "awareness", label: "Landing page has a web address", ok: land.url || "Not needed to get seen.",
          todo: land.type === "project" ? `${land.label} has no web address yet.` : land.type === "missing" ? "The linked project was deleted. Choose another page." : "Choose the page people open.",
          view: "plan", focus: land.type === "project" ? "camp-land-address" : "cm-funnel" },
      c.goal === "messages"
        ? { id: "page", manual: true, done: Boolean(c.checks.page), label: "Someone is free to answer messages", todo: "Agree who answers and how fast." }
        : { id: "page", manual: true, done: Boolean(c.checks.page), label: "Page tested on a phone", todo: "Open it on your phone and send one test lead." },
      { id: "payment", manual: true, done: Boolean(c.checks.payment), label: "Payment method added in the ad platform", todo: "The platform will not start without one." },
      { id: "approved", done: approved, label: "Budget approved",
        ok: approved ? `${budgetShort(c)}, approved on ${showDay(dayOf(c.approvedAt), true)}` : "",
        todo: c.status === "pending_approval" ? "Waiting for a yes on the budget." : "Get a yes from your client or team before money is spent.", approve: true }
    ];
    return items;
  }

  function nextStep(c) {
    const ended = c.endDate && c.endDate < today();
    if (c.status === "pending_approval") return { label: "Approve budget", act: "approve" };
    if (c.status === "approved") return { label: "Launch steps", view: "launch" };
    if (c.status === "running") return ended ? { label: "Finish", act: "finish" } : { label: "Add results", view: "results", focus: "log-spend" };
    if (c.status === "paused") return { label: "Resume", act: "resume" };
    if (c.status === "finished") return { label: "See results", view: "results" };
    const open = checks(c).find(x => !x.done && x.view);
    return { label: open ? "Continue" : "Launch steps", view: open ? open.view : "launch" };
  }

  function timing(c) {
    const now = today();
    if (c.status === "running" && c.endDate) {
      const left = dayNum(c.endDate) - dayNum(now);
      return left < 0 ? "End date has passed" : left === 0 ? "Ends today" : "Ends in " + many(left, "day");
    }
    if (c.status === "approved" && c.startDate && c.startDate < now) return "Start date has passed";
    return "";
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
    const base = slugify(name).slice(0, 60) || "campaign", used = new Set(all().filter(c => c.id !== skipId).map(c => c.utmCampaign));
    let tag = base, n = 2;
    while (used.has(tag)) tag = base + "-" + n++;
    return tag;
  }

  function setStatus(id, status, extra, message) {
    flush();
    const old = campaigns.find(c => c.id === id);
    if (!old || !edit(id, c => { Object.assign(c, extra, { status }); })) return;
    paintAds();
    toast(message, () => {
      if (change(list => { const i = list.findIndex(x => x.id === id); if (i < 0) return false;
        const { status: s, approvedAt, launchedAt, finishedAt } = old; Object.assign(list[i], { status: s, approvedAt, launchedAt, finishedAt }); })) paintAds();
    });
  }

  async function approve(id) {
    flush();
    const c = get(id);
    if (!c) return;
    if (!(c.budget > 0)) { openCampaign(id, "plan", "cm-budget"); return toast("Add a budget first, then approve it."); }
    if (!await askConfirm(`Approve ${plan(c).text.replace(/\.$/, "")} for "${c.name}"?\n\nThis only records the yes. No money is spent from here.`, { safeDefault: true, okLabel: "Approve budget" })) return;
    setStatus(id, "approved", { approvedAt: new Date().toISOString() }, "Budget approved.");
  }

  async function markRunning(id) {
    flush();
    const c = get(id), date = asDay($("camp-live-date")?.value) || today();
    if (!c) return;
    const open = checks(c).filter(x => !x.done);
    if (open.length && !await askConfirm(`${many(open.length, "thing is", "things are")} still open: ${open.map(x => x.label.toLowerCase()).join(", ")}.\n\nIs the campaign already running in the ad platform?`, { safeDefault: true, okLabel: "Yes, mark as running" })) return;
    openView = "results";
    setStatus(id, "running", { launchedAt: date, startDate: c.startDate || date }, "Marked as running. Add results when the first numbers come in.");
  }

  function removeCampaign(id) {
    flush();
    const at = campaigns.findIndex(c => c.id === id), row = campaigns[at];
    if (!row || !change(list => { list.splice(list.findIndex(c => c.id === id), 1); })) return;
    if (openId === id) openId = "";
    paintAds();
    toast(`"${row.name || "Campaign"}" deleted.`, () => { if (change(list => { list.splice(Math.min(at, list.length), 0, row); })) paintAds(); });
  }

  function duplicateCampaign(id) {
    flush();
    const c = get(id);
    if (!c) return;
    const name = c.name.replace(/ \(copy\)$/, "") + " (copy)", copy = structuredClone(c);
    Object.assign(copy, { id: uid("cmp"), name, status: "draft", utmCampaign: freeTag(name), log: [], postIds: [], checks: {}, spend: null, clicks: null, leads: null,
      startDate: "", endDate: "", approvedAt: "", launchedAt: "", finishedAt: "", createdAt: new Date().toISOString() });
    if (!change(list => { list.splice(Math.max(0, list.findIndex(x => x.id === id)) + 1, 0, copy); })) return;
    openCampaign(copy.id, "plan", "cm-name");
    toast("Copied with its ads. Choose new dates.");
  }

  function createCampaign({ name, goal = "leads", funnelId = "" }) {
    const c = tidy(full({ id: uid("cmp"), name, status: "draft", goal, funnelId, funnelName: projects().find(p => p.id === funnelId)?.name || "",
      platforms: ["meta"], currency: appPrefs().money ? currencyCode() : campaigns[0]?.currency || "USD", utmCampaign: freeTag(name), spend: null, clicks: null, leads: null, createdAt: new Date().toISOString() }), {});
    return change(list => { list.unshift(c); }) ? c.id : "";
  }

  /* ---------- Campaigns: list ---------- */
  const ico = name => `<svg class="camp-ico" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><use href="vendor/design/lucide-nav.svg#${name}"/></svg>`;
  const arrow = '<svg class="camp-ico" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M15 18l-6-6 6-6"/></svg>';
  const dots = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="12" cy="5" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="19" r="1.8" fill="currentColor"/></svg>';
  const brand = p => typeof platIcon === "function" ? platIcon(PLATFORMS[p].icon) : "";
  const badge = c => `<span class="mod-badge ${STATUS_META[c.status].cls}">${STATUS_META[c.status].label}</span>`;
  const attrs = (act, id, extra = {}) => `data-camp-do="${act}" data-id="${escH(id)}"` + Object.entries(extra).filter(([, v]) => v).map(([k, v]) => ` data-${k}="${escH(v)}"`).join("");
  const button = (cls, act, id, label, extra) => `<button type="button" class="${cls}" ${attrs(act, id, extra)}>${escH(label)}</button>`;
  const options = (list, value) => list.map(([v, t]) => `<option value="${escH(v)}"${String(v) === String(value) ? " selected" : ""}>${escH(t)}</option>`).join("");

  function stepButton(c, cls) {
    const s = nextStep(c);
    return s.act ? button(cls, s.act, c.id, s.label) : button(cls, "open", c.id, s.label, { view: s.view, focus: s.focus });
  }

  function menu(c) {
    const items = [["open", "Edit plan", { view: "plan" }], ["duplicate", "Duplicate"]];
    if (c.status === "running") items.push(["pause", "Pause"]);
    if (["running", "paused"].includes(c.status)) items.push(["finish", "Mark as finished"]);
    if (c.status === "paused") items.push(["resume", "Resume"]);
    if (c.status === "finished") items.push(["resume", "Run again"]);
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

  function newForm() {
    const pages = projects();
    return `<form class="mod-card camp-new" id="camp-create-form" novalidate aria-labelledby="campaign-form-title">
      <h2 id="campaign-form-title">New campaign</h2>
      <div class="field"><label class="flabel" for="cm-new-name">Campaign name</label><input id="cm-new-name" maxlength="120" autocomplete="off" placeholder="January offer for cafes" aria-describedby="cm-new-error"><div class="field-error" id="cm-new-error" role="alert" hidden></div></div>
      <fieldset class="camp-set"><legend>What should it bring you?</legend><div class="camp-picks">${goalPicks("camp-new-goal", newDraft.goal || "leads")}</div></fieldset>
      ${pages.length ? `<div class="field"><label class="flabel" for="cm-new-page">Page people open <span class="meta-text">(you can change it later)</span></label>
        <select id="cm-new-page"><option value="">Choose later</option>${options(pages.map(p => [p.id, p.name]), newDraft.funnelId)}</select></div>` : ""}
      <div class="row"><button type="submit" class="btn" id="campaign-primary">Create campaign</button><button type="button" class="ghost" id="campaign-cancel-edit" data-camp-do="new-cancel">Cancel</button></div>
    </form>`;
  }

  const goalPicks = (name, value, field) => Object.entries(GOALS).map(([k, g]) =>
    `<label class="camp-pick"><input type="radio" name="${name}" value="${k}"${field ? ' data-camp-field="goal"' : ""} id="${name}-${k}"${value === k ? " checked" : ""}><span><b>${g.label}</b><small>${g.hint}</small></span></label>`).join("");

  function rowHTML(c) {
    const t = tally(resultRows(c)), pic = c.ads.find(a => a.src)?.src, late = timing(c);
    const nums = [["Spent", money(c.currency, t.spend)], ["Leads", count(t.leads)], ["Cost per lead", money(c.currency, t.cpl)]];
    return `<li class="camp-row" data-camp-row="${escH(c.id)}">
      <button type="button" class="camp-row-open" ${attrs("open", c.id)}>
        <span class="camp-thumb">${pic ? `<img src="${escH(pic)}" alt="" loading="lazy">` : c.platforms.length ? brand(c.platforms[0]) : ico("megaphone")}</span>
        <span class="camp-row-text"><b>${escH(c.name)}</b><span>${escH([platformsShort(c), datesShort(c), budgetShort(c)].join(" · "))}</span></span>
      </button>
      <span class="camp-row-state">${badge(c)}${late ? `<small>${escH(late)}</small>` : ""}</span>
      <dl class="camp-row-nums">${nums.map(([k, v]) => `<div><dt>${k}</dt><dd>${escH(v)}</dd></div>`).join("")}</dl>
      <div class="camp-row-acts">${stepButton(c, "ghost small")}${menu(c)}</div></li>`;
  }

  function listHTML() {
    const list = all();
    if (!list.length) return `<p class="hintline" id="campaign-save-status" role="status" aria-live="polite"></p>${showNew ? newForm() : `<div class="empty camp-empty"><b>No campaigns yet.</b><p>Start with what you want: leads, messages or sales. Then add the ads, launch them in the ad platform and see what each lead cost.</p>${button("btn", "new", "", "New campaign")}</div>`}`;
    const money2 = sums(list), main = money2[0], rest = money2.slice(1);
    const leads = list.reduce((n, c) => n + (tally(resultRows(c)).leads || 0), 0);
    const present = Object.keys(STATUS_META).filter(s => list.some(c => c.status === s));
    if (listFilter && !present.includes(listFilter)) listFilter = "";
    return `<p class="hintline" id="campaign-save-status" role="status" aria-live="polite"></p>
      ${showNew ? newForm() : ""}
      <div class="mod-kpi-strip camp-kpis">
        ${kpi("Running now", String(list.filter(c => c.status === "running").length))}
        ${kpi(rest.length ? "Spent, plus " + rest.map(([cur, s]) => money(cur, s.spend)).join(" and ") : "Spent", main ? money(main[0], main[1].spend) : "–")}
        ${kpi("Leads", list.some(c => tally(resultRows(c)).leads !== null) ? count(leads) : "–")}
        ${kpi("Cost per lead" + (rest.length ? " in " + main[0] : ""), main ? money(main[0], part(main[1].spend, main[1].leads)) : "–")}
      </div>
      ${list.length > 2 ? `<div class="camp-filter" role="search"><label class="sr-only" for="camp-search">Search campaigns</label><input id="camp-search" type="search" value="${escH(listQuery)}" placeholder="Search by name, audience or page" autocomplete="off">
        <label class="sr-only" for="camp-status">Status</label><select id="camp-status"><option value="">All campaigns</option>${options(present.map(s => [s, STATUS_META[s].label]), listFilter)}</select></div>` : ""}
      <ul class="camp-list" id="camp-list" aria-label="Campaigns"></ul>`;
  }

  function paintRows() {
    const box = $("camp-list");
    if (!box) return;
    const q = listQuery.trim().toLowerCase();
    const list = all().filter(c => (!listFilter || c.status === listFilter) &&
      (!q || [c.name, c.audience, c.places, platformsShort(c), landing(c).label, c.utmCampaign].join(" ").toLowerCase().includes(q)));
    box.innerHTML = list.length ? list.map(rowHTML).join("")
      : `<li class="empty"><b>No campaign matches.</b><p>Try another word or show all campaigns.</p>${button("ghost", "clear-filter", "", "Show all campaigns")}</li>`;
  }

  /* ---------- One campaign ---------- */
  function detailHTML(c) {
    const t = timing(c), step = nextStep(c), here = step.view === openView && !step.act;
    return `<div class="camp-top"><button type="button" class="plain camp-back" data-camp-do="close">${arrow}All campaigns</button></div>
      <div class="pagehead camp-head"><div><h1 class="pagetitle" id="camp-title" tabindex="-1">${escH(c.name)}</h1>
        <p class="sub">${badge(c)}<span id="camp-sub">${escH([platformsShort(c), datesShort(c), budgetShort(c), t].filter(Boolean).join(" · "))}</span></p></div>
        <div class="camp-head-acts">${here ? "" : stepButton(c, "btn")}${menu(c)}</div></div>
      <p class="hintline camp-saved" id="campaign-save-status" role="status" aria-live="polite"></p>
      <div class="mod-tabs camp-views" role="tablist" aria-label="Campaign steps">${VIEWS.map(([v, label]) =>
        `<button type="button" role="tab" id="camp-view-${v}" aria-controls="camp-view" data-camp-view="${v}" aria-selected="${v === openView}"${v === openView ? "" : ' tabindex="-1"'}>${label}${v === "ads" && c.ads.length > 1 ? ` <span class="camp-n">${c.ads.length}</span>` : ""}</button>`).join("")}</div>
      <div id="camp-view" role="tabpanel" aria-labelledby="camp-view-${openView}">${{ plan: planHTML, ads: adsHTML, launch: launchHTML, results: resultsHTML }[openView](c)}</div>`;
  }

  /* ---------- Plan ---------- */
  function planHTML(c) {
    const land = landing(c), pages = projects(), own = !c.funnelId && (c.destinationUrl || landOther), flow = flowOf(c);
    return `<div class="camp-two"><div class="camp-stack">
      <section class="mod-card" aria-labelledby="cp-goal"><h2 id="cp-goal">Goal</h2>
        <div class="field"><label class="flabel" for="cm-name">Campaign name</label><input id="cm-name" maxlength="120" data-camp-field="name" value="${escH(c.name)}" autocomplete="off"></div>
        <fieldset class="camp-set" id="cm-objective"><legend>What should it bring you?</legend><div class="camp-picks">${goalPicks("camp-goal", c.goal, true)}</div></fieldset></section>
      <section class="mod-card" aria-labelledby="cp-who"><h2 id="cp-who">Who should see it</h2>
        <div class="field"><label class="flabel" for="cm-audience">Describe them in your own words</label><textarea id="cm-audience" rows="3" maxlength="1500" data-camp-field="audience" placeholder="Cafe owners who post on Instagram but have no time to edit reels">${escH(c.audience)}</textarea></div>
        <div class="mod-form-grid"><div><label class="flabel" for="cm-places">Where they live</label><input id="cm-places" maxlength="200" data-camp-field="places" value="${escH(c.places)}" placeholder="Lahore and Karachi" autocomplete="off"></div>
          <div><label class="flabel" for="cm-ages">Age</label><input id="cm-ages" maxlength="40" data-camp-field="ages" value="${escH(c.ages)}" placeholder="24 to 45" autocomplete="off"></div></div></section>
      <section class="mod-card" aria-labelledby="cp-where"><h2 id="cp-where">Where it runs</h2>
        <div class="camp-picks" role="group" aria-labelledby="cp-where" id="cm-channel">${Object.entries(PLATFORMS).map(([k, p]) =>
          `<label class="camp-pick"><input type="checkbox" id="cm-platform-${k}" value="${k}" data-camp-platform${c.platforms.includes(k) ? " checked" : ""}><span class="camp-pick-ico">${brand(k)}</span><span><b>${p.label}</b><small>${p.sub}</small></span></label>`).join("")}</div></section>
      <section class="mod-card" aria-labelledby="cp-money"><h2 id="cp-money">Budget and dates</h2>
        <div class="mod-form-grid camp-money">
          <div><label class="flabel" for="cm-budget-type">Budget is</label><select id="cm-budget-type" data-camp-field="budgetType">${options([["daily", "Per day"], ["total", "For the whole campaign"]], c.budgetType)}</select></div>
          <div><label class="flabel" for="cm-budget">Amount</label><input id="cm-budget" type="number" inputmode="decimal" min="0" step="any" data-camp-field="budget" value="${c.budget ?? ""}" placeholder="25"></div>
          <div><label class="flabel" for="cm-currency">Currency</label><select id="cm-currency" data-camp-field="currency">${options([...new Set([...CURRENCIES, c.currency])].map(x => [x, x]), c.currency)}</select></div>
          <div><label class="flabel" for="cm-start">Start date</label><input id="cm-start" type="date" data-camp-field="startDate" value="${c.startDate}"></div>
          <div><label class="flabel" for="cm-end">End date</label><input id="cm-end" type="date" data-camp-field="endDate" value="${c.endDate}" aria-describedby="cm-date-error"></div></div>
        <div class="field-error" id="cm-date-error" role="alert" hidden></div>
        <p class="camp-total" id="camp-total" aria-live="polite"></p></section>
      <section class="mod-card" aria-labelledby="cp-land"><h2 id="cp-land">${c.goal === "messages" ? "Where people write to you" : "Page people open"}</h2>
        ${c.goal === "messages" ? `
          <div class="mod-form-grid"><div><label class="flabel" for="cm-chat">Chat app</label><select id="cm-chat" data-camp-field="chatApp">${options(CHAT_APPS.map(x => [x, x]), c.chatApp)}</select></div>
          <div><label class="flabel" for="cm-flow">First reply</label><select id="cm-flow" data-camp-field="flowId"><option value="">None</option>${options(aiConfig.flows.map(f => [f.id, f.name]), flow?.id || "")}</select></div></div>
          ${flow ? `<blockquote class="camp-quote">${escH([flow.dmMessage, flow.captureLead ? flow.leadPrompt : ""].filter(Boolean).join("\n\n"))}</blockquote>` : '<p class="hintline">Pick a saved reply to paste as the greeting in the ad platform.</p>'}
          <button type="button" class="plain camp-link" data-camp-do="edit-flow" data-id="${escH(flow?.id || "")}">Edit replies</button>`
        : `<div class="field"><label class="flabel" for="cm-funnel">Site or funnel</label><select id="cm-funnel" data-camp-land>
            <option value="">Choose a page</option>${land.type === "missing" ? `<option value="${escH(c.funnelId)}" selected>${escH(land.label)} (deleted)</option>` : ""}${options(pages.map(p => [p.id, p.name]), c.funnelId)}<option value="other"${own ? " selected" : ""}>Another web address</option></select></div>
          ${own ? `<div class="field"><label class="flabel" for="cm-destination">Web address</label><input id="cm-destination" type="url" inputmode="url" maxlength="2048" value="${escH(c.destinationUrl)}" placeholder="https://example.com/offer" aria-describedby="campaign-destination-error"><div id="campaign-destination-error" class="field-error" role="alert" hidden></div></div>` : ""}
          ${land.type === "project" ? `<div class="camp-line"><span>${land.url ? escH(land.url) : "This page has no web address yet. An ad needs one."}</span>${land.url
            ? `<a class="plain" id="camp-land-address" href="${escH(land.url)}" target="_blank" rel="noopener noreferrer">Open page</a>` : `<button type="button" class="ghost small" id="camp-land-address" data-camp-do="site" data-id="${escH(land.id)}" data-view="publish">Add the address</button>`}
            <button type="button" class="plain" data-camp-do="site" data-id="${escH(land.id)}" data-view="edit">Edit page</button></div>` : ""}
          ${!pages.length && !own ? '<p class="hintline">You have no pages yet.</p><button type="button" class="ghost small" data-camp-do="sites">Make a page</button>' : ""}`}</section>
      <div class="row camp-next"><button type="button" class="btn" data-camp-do="view" data-view="ads">Next: ads</button></div></div>
      <section class="mod-card camp-side" aria-labelledby="cp-links"><h2 id="cp-links">Links that count</h2><div id="camp-links"></div></section></div>`;
  }

  function linksHTML(c) {
    const land = landing(c);
    const tag = `<div class="field"><label class="flabel" for="cm-tag">Campaign tag</label><input id="cm-tag" maxlength="60" data-camp-field="utmCampaign" value="${escH(c.utmCampaign)}" autocomplete="off" spellcheck="false">
      <p class="hintline">People saved in Contacts with this tag show up in the results. Keep it the same after launch.</p></div>`;
    if (c.goal === "messages") return tag;
    if (!land.url) return `<p class="hintline">Choose a page with a web address. The link for each platform appears here.</p>${tag}`;
    return `<p class="hintline">Use these in the ad platform, so you can see which one brought each person.</p>
      <ul class="camp-links">${c.platforms.map(p => { const link = trackedLink(c, p, "paid", ""); return `<li><span class="camp-pick-ico">${brand(p)}</span><span class="camp-link-text"><b>${PLATFORMS[p].label}</b><span>${escH(link)}</span></span>
        <button type="button" class="ghost small" data-camp-copy="${escH(link)}" aria-label="Copy the ${PLATFORMS[p].label} link">Copy</button></li>`; }).join("") || '<li class="hintline">Choose a platform first.</li>'}</ul>${tag}`;
  }

  // Everything on the plan that follows from the fields, without touching the field being typed in.
  function paintPlanSide() {
    const c = get(openId);
    if (!c || !$("camp-links")) return;
    const wrong = Boolean(c.startDate && c.endDate && c.endDate < c.startDate), err = $("cm-date-error");
    err.hidden = !wrong; err.textContent = wrong ? "The end date is before the start date." : "";
    $("cm-end").setAttribute("aria-invalid", String(wrong));
    $("camp-total").textContent = plan(c).text + (c.platforms.length > 1 && c.budget > 0 ? " This covers all platforms together." : "");
    if (document.activeElement?.id !== "cm-tag") $("camp-links").innerHTML = linksHTML(c);
  }

  function paintHead() {
    const c = get(openId);
    if (!c) return;
    if ($("camp-title")) $("camp-title").textContent = c.name;
    if ($("camp-sub")) $("camp-sub").textContent = [platformsShort(c), datesShort(c), budgetShort(c), timing(c)].filter(Boolean).join(" · ");
  }

  /* ---------- Ads ---------- */
  const currentAd = c => c.ads.find(a => a.id === openAd) || c.ads[0];

  function limitsText(c, key, value) {
    const n = [...value.trim()].length;
    const over = c.platforms.filter(p => PLATFORMS[p][key] && n > PLATFORMS[p][key]);
    return { n, over, text: over.length ? over.map(p => `${PLATFORMS[p].label} may cut it after ${PLATFORMS[p][key]}`).join(". ") + "." : "" };
  }

  function adsHTML(c) {
    const ad = currentAd(c), google = c.platforms.includes("google");
    if (shot === "search" && !google) shot = "feed";
    const shots = [["feed", "Feed"], ["story", "Story"], ...(google ? [["search", "Search"]] : [])];
    return `<div class="camp-adbar" role="group" aria-label="Ads in this campaign">${c.ads.map(a => `<button type="button" class="camp-adtab" ${attrs("ad", a.id)} id="camp-ad-${escH(a.id)}" aria-pressed="${a.id === ad.id}">${a.src ? `<img src="${escH(a.src)}" alt="">` : ""}<span>${escH(a.name)}</span></button>`).join("")}
        ${c.ads.length < AD_LIMIT ? '<button type="button" class="ghost small" id="camp-ad-new" data-camp-do="ad-new">+ Add ad</button>' : `<span class="hintline">${AD_LIMIT} ads is the most for one campaign.</span>`}</div>
      <div class="camp-two camp-ads"><section class="mod-card camp-stack" aria-label="${escH(ad.name)}">
        <div class="field"><label class="flabel" for="cm-ad-name">Ad name</label><input id="cm-ad-name" maxlength="60" data-ad-field="name" value="${escH(ad.name)}" autocomplete="off"></div>
        <div class="field"><span class="flabel" id="cp-pic">Picture or video</span>
          <div class="camp-drop${ad.src ? " has-pic" : ""}" id="camp-drop">
            ${ad.src ? `<img src="${escH(ad.src)}" alt="Picture for ${escH(ad.name)}">` : ""}
            <div><b>${ad.src ? escH(ad.fileName || (ad.src.startsWith("data:") ? "Picture added" : "Picture from a link")) : "Drop a picture or video here"}</b>
              <span>${ad.src ? ad.kind === "video" ? "The app keeps one still for the preview. Upload the video itself in the ad platform." : ad.src.startsWith("data:") ? "The app keeps a small copy. Upload the original in the ad platform." : escH(new URL(ad.src).hostname) : "JPG, PNG, WebP, MP4 or MOV"}</span>
              <span class="row"><label class="ghost small camp-file" for="camp-file">${ad.src ? "Change" : "Choose from device"}</label><input type="file" id="camp-file" accept="image/*,video/*" aria-labelledby="cp-pic">
              ${ad.src ? button("plain", "pic-remove", ad.id, "Remove") : ""}</span></div></div>
          <div class="camp-piclink"><label class="sr-only" for="camp-pic-link">Picture link</label><input id="camp-pic-link" type="url" inputmode="url" maxlength="2048" placeholder="Or paste a picture link" aria-describedby="camp-pic-error"><button type="button" class="ghost small" data-camp-do="pic-link">Use link</button></div>
          <div class="field-error" id="camp-pic-error" role="alert" hidden></div></div>
        <div class="field"><label class="flabel" for="cm-copy">Main text</label><textarea id="cm-copy" rows="5" maxlength="3000" data-ad-field="copy" placeholder="Say the problem, your offer and what to do next" aria-describedby="cm-copy-count">${escH(ad.copy)}</textarea><p class="hintline camp-count" id="cm-copy-count"></p></div>
        <div class="field"><label class="flabel" for="cm-headline">Headline</label><input id="cm-headline" maxlength="200" data-ad-field="headline" value="${escH(ad.headline)}" placeholder="12 reels edited every month" aria-describedby="cm-headline-count"><p class="hintline camp-count" id="cm-headline-count"></p></div>
        <div class="field"><label class="flabel" for="cm-cta">Button</label><select id="cm-cta" data-ad-field="cta">${options(CTAS.map(x => [x, x]), ad.cta)}</select></div>
        <div class="row">${c.ads.length < AD_LIMIT ? button("ghost small", "ad-copy", ad.id, "Duplicate ad") : ""}${c.ads.length > 1 ? button("plain danger-text", "ad-delete", ad.id, "Delete ad") : ""}</div></section>
      <section class="mod-card camp-side camp-preview"><div class="mod-card-head"><h2>Ad preview</h2><div class="mod-tabs" role="group" aria-label="Preview as">${shots.map(([v, t]) => `<button type="button" data-camp-shot="${v}" id="camp-shot-${v}" aria-pressed="${v === shot}">${t}</button>`).join("")}</div></div>
        <div id="camp-ad-preview"></div></section></div>
      <div class="row camp-next"><button type="button" class="btn" data-camp-do="view" data-view="launch">Next: launch</button></div>`;
  }

  function paintAdPreview() {
    const c = get(openId), box = $("camp-ad-preview");
    if (!c || !box) return;
    const ad = { ...currentAd(c) };
    Object.assign(ad, pendingAds[ad.id]);
    const land = landing(c), place = land.type === "chat" ? land.label : land.url ? new URL(land.url).hostname.replace(/^www\./, "") : "Your page address";
    const head = ad.headline.trim() || "Your headline", text = ad.copy.trim() || "Your main text shows here.";
    const pic = ad.src ? `<img src="${escH(ad.src)}" alt="">${ad.kind === "video" ? '<span class="camp-play" aria-hidden="true"></span>' : ""}` : '<span class="camp-nopic">No picture yet</span>';
    if (shot === "search") box.innerHTML = `<div class="camp-search-ad"><small>Sponsored</small><span>${escH(place)}</span><b>${escH(head)}</b><p>${escH(text)}</p></div>`;
    else if (shot === "story") box.innerHTML = `<div class="camp-story">${pic}<div class="camp-story-top"><i aria-hidden="true"></i><span><b>Your page</b><small>Sponsored</small></span></div><div class="camp-story-foot"><p>${escH(text)}</p><span class="camp-cta">${escH(ad.cta)}</span></div></div>`;
    else box.innerHTML = `<div class="camp-feed"><div class="camp-feed-top"><i aria-hidden="true"></i><span><b>Your page</b><small>Sponsored</small></span></div><p>${escH(text)}</p><div class="camp-feed-pic">${pic}</div>
      <div class="camp-feed-foot"><span><small>${escH(place)}</small><b>${escH(head)}</b></span><span class="camp-cta">${escH(ad.cta)}</span></div></div>`;
    box.querySelector("img")?.addEventListener("error", e => { const s = document.createElement("span"); s.className = "camp-nopic"; s.textContent = "This picture link did not load"; e.target.replaceWith(s); }, { once: true });
    for (const [id, key] of [["cm-copy-count", "copy"], ["cm-headline-count", "headline"]]) {
      const l = limitsText(c, key, ad[key]), el = $(id);
      if (el) { el.textContent = many(l.n, "character") + (l.text ? ". " + l.text : ""); el.classList.toggle("is-over", l.over.length > 0); }
    }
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
        return { src: jpeg(v, v.videoWidth, v.videoHeight), kind: "video" };
      }
      const img = new Image();
      img.src = url;
      await waitFor(img, "load");
      return { src: jpeg(img, img.naturalWidth, img.naturalHeight), kind: "image" };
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

  /* ---------- Launch ---------- */
  function sheet(c, p) {
    const d = PLATFORMS[p], pl = plan(c), flow = flowOf(c), shared = c.platforms.length > 1;
    const cut = v => money(c.currency, Math.round(v / c.platforms.length * 100) / 100);
    const spend = c.budget > 0 ? c.budgetType === "total" ? (shared ? `${cut(c.budget)} in total, an equal part of ${money(c.currency, c.budget)}` : money(c.currency, c.budget) + " in total")
      : shared ? `${cut(c.budget)} a day, an equal part of ${money(c.currency, c.budget)}` : money(c.currency, pl.perDay) + " a day" : "";
    const base = [
      ["Campaign name", c.name], ["Objective, closest match", GOALS[c.goal].ask[p]], ["Budget", spend],
      ["Start date", c.startDate && showDay(c.startDate, true)], ["End date", c.endDate ? showDay(c.endDate, true) : "", "No end date"],
      ["Locations", c.places], ["Age", c.ages], ["Audience", c.audience]
    ];
    if (c.goal === "messages") base.push(["Chat app", c.chatApp], ["Greeting", flow ? [flow.dmMessage, flow.captureLead ? flow.leadPrompt : ""].filter(Boolean).join("\n\n") : ""]);
    const ads = c.ads.map(a => ({ name: a.name, src: a.src, fields: [
      [d.words[0], a.copy], ...(d.words[1] ? [[d.words[1], a.headline]] : []), ...(d.words[2] ? [[d.words[2], a.cta]] : []),
      ...(c.goal === "messages" ? [] : [["Link", trackedLink(c, p, "paid", slugify(a.name))]]),
      ...(p === "google" ? [] : [[a.kind === "video" ? "Video" : "Picture", a.fileName || (a.src && !a.src.startsWith("data:") ? a.src : a.src ? "Picture added" : "")]])
    ] }));
    return { base, ads };
  }

  const asText = (c, p) => {
    const s = sheet(c, p), lines = list => list.filter(([, v]) => v).map(([k, v]) => k + ": " + v).join("\n");
    return [PLATFORMS[p].manager.toUpperCase(), lines(s.base), ...s.ads.map(a => "\n" + a.name + "\n" + lines(a.fields))].join("\n");
  };

  function fieldRow([k, v, none]) {
    return `<div class="camp-field"><dt>${escH(k)}</dt><dd>${v ? escH(v) : `<span class="meta-text">${escH(none || "Not set")}</span>`}</dd>${v ? `<button type="button" class="ghost small" data-camp-copy="${escH(v)}" aria-label="Copy ${escH(k.toLowerCase())}">Copy</button>` : ""}</div>`;
  }

  function checkHTML(c, x) {
    const act = x.manual ? `<label class="camp-tick"><input type="checkbox" data-camp-check="${x.id}" id="camp-check-${x.id}"${x.done ? " checked" : ""}><span>Done</span></label>`
      : x.done ? "" : x.approve ? `<span class="row">${button("ghost small", "approve", c.id, "Approve budget")}${c.status === "draft" ? button("plain", "ask", c.id, "Ask for approval") : button("plain", "ask", c.id, "Copy message again")}</span>`
      : button("ghost small", "open", c.id, "Fix", { view: x.view, focus: x.focus, ad: x.ad });
    return `<li class="camp-check${x.done ? " is-done" : ""}"><span class="camp-check-mark" aria-hidden="true"></span><div><b>${escH(x.label)}</b><span class="sr-only">${x.done ? "Done" : "To do"}</span><p class="hintline">${escH(x.done ? x.ok || "" : x.todo || "")}</p></div>${act}</li>`;
  }

  function launchHTML(c) {
    const list = checks(c), open = list.filter(x => !x.done).length;
    if (!c.platforms.includes(sheetOf)) sheetOf = c.platforms[0] || "";
    const p = sheetOf, s = p && sheet(c, p), d = PLATFORMS[p], live = ["running", "paused", "finished"].includes(c.status);
    return `<div class="camp-two camp-launch"><div class="camp-stack">
      <section class="mod-card" aria-labelledby="cl-check"><div class="mod-card-head"><h2 id="cl-check">Before you launch</h2><span class="resultcount">${open ? `${list.length - open} of ${list.length} done` : "All done"}</span></div>
        <ul class="camp-checks">${list.map(x => checkHTML(c, x)).join("")}</ul></section>
      <section class="mod-card" aria-labelledby="cl-live"><h2 id="cl-live">${live ? "Status" : "After you publish it"}</h2>
        ${live ? `<p>${badge(c)} ${c.launchedAt ? `Started ${escH(showDay(dayOf(c.launchedAt) || today(), true))}.` : ""} ${c.finishedAt && c.status === "finished" ? `Finished ${escH(showDay(dayOf(c.finishedAt) || today(), true))}.` : ""}</p>
          <div class="row">${c.status === "running" ? button("ghost small", "pause", c.id, "Pause") : button("ghost small", "resume", c.id, c.status === "paused" ? "Resume" : "Run again")}${c.status !== "finished" ? button("ghost small", "finish", c.id, "Mark as finished") : ""}</div>
          <p class="hintline">Do the same in the ad platform. This page only keeps track.</p>`
        : `<p class="hintline">When the campaign is on in the ad platform, mark it here and start adding results.</p>
          <div class="camp-live"><div><label class="flabel" for="camp-live-date">Started on</label><input id="camp-live-date" type="date" max="${today()}" value="${c.startDate && c.startDate <= today() ? c.startDate : today()}"></div>${button("btn", "live", c.id, "Mark as running")}</div>`}</section></div>
      <div class="camp-stack"><section class="mod-card" aria-labelledby="cl-sheet"><h2 id="cl-sheet">Copy into the ad platform</h2>
        <p class="hintline" id="camp-scope">OmniSocial does not launch ads or spend money. You create the campaign in the ad platform with these fields.</p>
        ${!p ? `<p>Choose a platform first.</p>${button("ghost small", "open", c.id, "Choose platforms", { view: "plan", focus: "cm-platform-meta" })}` : `
        ${c.platforms.length > 1 ? `<div class="mod-tabs" role="group" aria-label="Ad platform">${c.platforms.map(x => `<button type="button" data-camp-sheet="${x}" id="camp-sheet-${x}" aria-pressed="${x === p}">${PLATFORMS[x].label}</button>`).join("")}</div>` : ""}
        <div class="row"><a class="btn" id="camp-manager" href="${d.url}" target="_blank" rel="noopener noreferrer">Open ${d.manager}</a><button type="button" class="ghost" data-camp-do="copy-all" data-id="${escH(c.id)}">Copy all</button></div>
        <dl class="camp-fields">${s.base.map(fieldRow).join("")}</dl>
        ${s.ads.map(a => `<h3 class="camp-adname">${a.src ? `<img src="${escH(a.src)}" alt="">` : ""}${escH(a.name)}</h3><dl class="camp-fields">${a.fields.map(fieldRow).join("")}</dl>`).join("")}`}</section>
      <section class="mod-card" aria-labelledby="cl-share"><h2 id="cl-share">Share the plan</h2><p class="hintline">One page for a client or teammate. It opens in any browser and prints to PDF.</p>
        <div class="row">${button("ghost small", "brief", c.id, "Download brief")}${button("ghost small", "brief-copy", c.id, "Copy as text")}${button("ghost small", "csv", c.id, "Download CSV")}</div></section>
      ${postsHTML(c)}</div></div>`;
  }

  function postsHTML(c) {
    const list = plannedPosts(c), ad = currentAd(c), names = { draft: "Draft", review: "In review", ready: "Ready", posted: "Posted" };
    const first = c.platforms.includes("meta") || !c.platforms.length ? "Instagram" : c.platforms[0] === "tiktok" ? "TikTok" : c.platforms[0] === "linkedin" ? "LinkedIn Page" : "Instagram";
    return `<section class="mod-card" aria-labelledby="cl-posts"><h2 id="cl-posts">Normal posts for this campaign</h2>
      <p class="hintline">Show the same offer on your own accounts. Each one becomes a draft in Queue and Calendar.</p>
      ${list.length ? `<ul class="camp-posts">${list.map(p => `<li><span class="camp-pick-ico">${typeof platIcon === "function" ? platIcon(p.platform) : ""}</span><span class="camp-link-text"><b>${escH(p.platform)}</b><span>${escH([asDay(p.date) ? showDay(p.date) + (p.time ? ", " + p.time : "") : "No date", names[p.status] || p.status].join(" · "))}</span></span><button type="button" class="plain" data-camp-do="post-open" data-id="${escH(p.id)}" aria-label="Edit the ${escH(p.platform)} post">Edit</button></li>`).join("")}</ul>` : ""}
      <form id="camp-post-form" novalidate><div class="mod-form-grid">
        ${c.ads.length > 1 ? `<div><label class="flabel" for="camp-post-ad">Text and picture from</label><select id="camp-post-ad">${options(c.ads.map(a => [a.id, a.name]), ad.id)}</select></div>` : ""}
        <div><label class="flabel" for="camp-post-date">Date</label><input id="camp-post-date" type="date" min="${today()}" value="${c.startDate > today() ? c.startDate : today()}"></div>
        <div><label class="flabel" for="camp-post-time">Time</label><input id="camp-post-time" type="time" value="${escH(typeof BEST === "object" && BEST[first] || "19:30")}"></div></div>
        <fieldset class="camp-set"><legend>Post on</legend><div class="camp-chips">${POST_PLATFORMS.map((p, i) => `<label><input type="checkbox" name="camp-post-on" id="camp-post-on-${i}" value="${p}"${p === first ? " checked" : ""}><span>${p}</span></label>`).join("")}</div></fieldset>
        <div class="row"><button type="submit" class="ghost small">Add drafts</button>${list.length ? '<button type="button" class="plain" data-camp-do="go" data-id="calendar">Open Calendar</button>' : ""}</div></form></section>`;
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
        timezone: store.get("sm-tz", "Asia/Karachi"), assignee: "", history: [] };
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

  /* ---------- Results of one campaign ---------- */
  function resultsHTML(c) {
    const rows = resultRows(c), t = tally(rows), pl = plan(c), people = peopleOf(c), used = pl.total && t.spend !== null ? t.spend / pl.total : null;
    const byAd = groups(c.log, r => r.adId || "").map(([id, list]) => ({ name: c.ads.find(a => a.id === id)?.name || (id ? "Deleted ad" : "Not split by ad"), cur: c.currency, t: tally(list) }));
    const byPlat = groups(rows, r => r.platform || "").map(([id, list]) => ({ name: PLATFORMS[id]?.label || "Not split by platform", icon: id, cur: c.currency, t: tally(list) }));
    const early = ["draft", "pending_approval", "approved"].includes(c.status);
    return `${early ? `<section class="camp-nextbox"><div><b>Not marked as running yet</b><p>You can still type in results. Mark it as running when it is on in the ad platform.</p></div>${button("ghost", "open", c.id, "Open launch steps", { view: "launch" })}</section>` : ""}
      <div class="mod-kpi-strip camp-kpis is-six">${kpi("Spent", money(c.currency, t.spend))}${kpi("Click rate", share(t.rate))}${kpi("Leads", count(t.leads))}${kpi("Cost per lead", money(c.currency, t.cpl))}${kpi("Sales", money(c.currency, t.sales))}${kpi("Return on spend", times(t.back))}</div>
      ${used !== null ? `<div class="camp-budget"><div><span>${escH(money(c.currency, t.spend))} of ${escH(money(c.currency, pl.total))} spent</span><b class="${used > 1 ? "danger-text" : ""}">${Math.round(used * 100)}%</b></div><div class="camp-bar" role="img" aria-label="${Math.round(used * 100)}% of the budget is spent"><i class="${used > 1 ? "is-over" : ""}" data-dyn="width:${Math.min(100, Math.round(used * 100))}%"></i></div></div>` : ""}
      <div class="camp-two camp-results"><div class="camp-stack">
        <form class="mod-card" id="camp-log-form" novalidate aria-labelledby="cr-add"></form>
        <section class="mod-card" aria-labelledby="cr-log"><div class="mod-card-head"><h2 id="cr-log">Entries</h2>${rows.length ? button("ghost small", "log-csv", c.id, "Download CSV") : ""}</div>
          ${rows.length ? `<ul class="camp-log">${[...c.log].sort((a, b) => String(b.date).localeCompare(String(a.date))).concat(earlier(c) || []).map(r => logRow(c, r)).join("")}</ul>` : '<p class="hintline">Nothing yet. Copy the numbers from the ad platform once a day or once a week.</p>'}</section></div>
      <div class="camp-stack">
        ${byAd.length > 1 ? `<section class="mod-card" aria-labelledby="cr-ads"><h2 id="cr-ads">Ads compared</h2>${compareTable(byAd, "Ad", true)}</section>` : ""}
        ${byPlat.length > 1 ? `<section class="mod-card" aria-labelledby="cr-plat"><h2 id="cr-plat">Platforms compared</h2>${compareTable(byPlat, "Platform", true)}</section>` : ""}
        ${peopleHTML(c, people)}</div></div>`;
  }

  function groups(rows, key) {
    const map = new Map();
    for (const r of rows) { const k = key(r); map.set(k, [...(map.get(k) || []), r]); }
    return [...map];
  }

  function logFormHTML(c) {
    const r = c.log.find(x => x.id === editLog) || (editLog === "earlier" ? earlier(c) : null), old = r?.id === "earlier", tagged = peopleOf(c).tagged.length;
    const input = (k, label, hint) => `<div><label class="flabel" for="log-${k}">${label}</label><input id="log-${k}" type="number" inputmode="decimal" min="0" step="any" value="${r ? r[k] ?? "" : ""}"${hint ? ` aria-describedby="log-${k}-hint"` : ""}>${hint ? `<p class="hintline" id="log-${k}-hint">${hint}</p>` : ""}</div>`;
    return `<h2 id="cr-add">${old ? "Edit earlier totals" : r ? "Edit entry" : "Add results"}</h2>
      ${old ? "" : `<div class="mod-form-grid"><div><label class="flabel" for="log-date">Date</label><input id="log-date" type="date" max="${today()}" value="${r?.date || today()}"></div>
        ${c.ads.length > 1 ? `<div><label class="flabel" for="log-ad">Ad</label><select id="log-ad"><option value="">All ads together</option>${options(c.ads.map(a => [a.id, a.name]), r?.adId || "")}</select></div>` : ""}
        ${c.platforms.length > 1 ? `<div><label class="flabel" for="log-platform">Platform</label><select id="log-platform"><option value="">All platforms together</option>${options(c.platforms.map(p => [p, PLATFORMS[p].label]), r ? r.platform : c.platforms[0])}</select></div>` : ""}</div>`}
      <div class="mod-form-grid">${input("spend", `Spent (${escH(c.currency)})`)}${old ? "" : input("reach", "People reached")}${input("clicks", "Clicks")}${input("leads", "Leads", tagged ? `${tagged} in Contacts ${tagged === 1 ? "has" : "have"} this tag` : "")}${old ? "" : input("sales", `Sales (${escH(c.currency)})`)}</div>
      <div class="field-error" id="log-error" role="alert" hidden></div>
      <div class="row"><button type="submit" class="btn">${r ? "Save changes" : "Add results"}</button>${r ? '<button type="button" class="ghost" data-camp-do="log-cancel">Cancel</button>' : ""}</div>`;
  }

  function logRow(c, r) {
    const t = tally([r]), name = r.id === "earlier" ? "Earlier totals" : r.date ? showDay(r.date, true) : "No date";
    const where = [r.adId && (c.ads.find(a => a.id === r.adId)?.name || "Deleted ad"), PLATFORMS[r.platform]?.label, r.note].filter(Boolean).join(" · ");
    const facts = [r.spend !== null && num(r.spend) !== null && money(c.currency, r.spend) + " spent", num(r.reach) !== null && count(r.reach) + " reached", num(r.clicks) !== null && many(r.clicks, "click"), num(r.leads) !== null && many(r.leads, "lead"), num(r.sales) !== null && money(c.currency, r.sales) + " in sales", t.cpl !== null && money(c.currency, t.cpl) + " per lead"].filter(Boolean).join(" · ");
    return `<li><div><b>${escH(name)}</b>${where ? `<span class="meta-text">${escH(where)}</span>` : ""}<span>${escH(facts)}</span></div><div class="row">${button("plain", "log-edit", r.id, "Edit")}${button("plain danger-text", "log-delete", r.id, "Delete")}</div></li>`;
  }

  function compareTable(rows, head, small) {
    const best = {};
    for (const cur of new Set(rows.map(r => r.cur))) {
      const can = rows.filter(r => r.cur === cur && r.t.cpl !== null);
      if (can.length > 1) best[cur] = can.reduce((a, b) => b.t.cpl < a.t.cpl ? b : a);
    }
    const cols = [["Spent", r => money(r.cur, r.t.spend)], ["Reached", r => count(r.t.reach)], ["Clicks", r => count(r.t.clicks)], ["Click rate", r => share(r.t.rate)], ["Leads", r => count(r.t.leads)], ["Cost per lead", r => money(r.cur, r.t.cpl)], ["Sales", r => money(r.cur, r.t.sales)], ["Return", r => times(r.t.back)]]
      .filter(([k]) => !small || !["Reached", "Clicks", "Sales"].includes(k));
    return `<div class="mod-table-wrap camp-table-wrap"><table class="mod-table camp-table"><thead><tr><th scope="col">${head}</th>${cols.map(([k]) => `<th scope="col" class="num">${k}</th>`).join("")}</tr></thead><tbody>${rows.map(r =>
      `<tr><th scope="row"><span class="camp-cell">${r.icon ? `<span class="camp-pick-ico">${brand(r.icon)}</span>` : ""}<span>${r.id ? `<button type="button" class="plain camp-link" ${attrs("open", r.id, { view: "results", ad: r.ad })}>${escH(r.name)}</button>` : `<b>${escH(r.name)}</b>`}${r.sub ? `<small>${escH(r.sub)}</small>` : ""}${best[r.cur] === r ? '<span class="mod-badge ok">Lowest cost per lead</span>' : ""}</span></span></th>${cols.map(([k, f]) => `<td class="num" data-label="${k}">${escH(f(r))}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  }

  function peopleHTML(c, { tagged, funnel }) {
    const land = landing(c), stages = { lead: "Lead", qualified: "Qualified", proposal: "Proposal", customer: "Customer", opted_out: "Opted out" };
    const row = p => `<li><button type="button" data-camp-do="person" data-id="${escH(p.id)}"><span class="camp-link-text"><b>${escH(p.name || p.handle || p.email || p.phone || "Contact")}</b><span>${escH([PLATFORMS[p.utmSource]?.label || p.utmSource, p.source].filter(Boolean).join(" · "))}</span></span><span class="mod-badge${p.stage === "customer" ? " ok" : ""}">${escH(stages[p.stage] || "Lead")}</span></button></li>`;
    const won = tagged.filter(p => p.stage === "customer").length;
    return `<section class="mod-card" aria-labelledby="cr-people"><h2 id="cr-people">People from this campaign</h2>
      ${tagged.length ? `<p class="hintline">${many(tagged.length, "person", "people")} in Contacts, ${many(won, "customer")}.</p><ul class="camp-people">${tagged.slice(0, 6).map(row).join("")}</ul>${tagged.length > 6 ? `<button type="button" class="ghost small" data-camp-do="people-tag" data-id="${escH(c.utmCampaign)}">See all in Contacts</button>` : ""}`
        : `<p class="hintline">Nobody in Contacts carries the tag <b>${escH(c.utmCampaign)}</b> yet. The tag comes in with the leads when the ad uses the link from the plan.</p>`}
      ${land.type === "project" ? `<div class="camp-line">${funnel.length ? `<span>${many(funnel.length, "more person", "more people")} in ${escH(land.label)} came another way.</span>` : tagged.length ? "" : `<span>Nobody else is in ${escH(land.label)} yet.</span>`}
        ${funnel.length ? `<button type="button" class="ghost small" data-camp-do="people-funnel" data-id="${escH(c.funnelId)}">Show them</button>` : ""}<button type="button" class="plain" data-camp-do="site" data-id="${escH(c.funnelId)}" data-view="flow">Open ${land.kind === "funnel" ? "funnel" : "page"}</button></div>` : ""}</section>`;
  }

  function saveLog() {
    const c = get(openId), old = editLog === "earlier", err = $("log-error"), values = {};
    const fail = (id, text) => { err.textContent = text; err.hidden = false; $(id)?.focus(); };
    err.hidden = true;
    for (const k of METRICS) { const el = $("log-" + k); if (!el) continue;
      const raw = el.value.trim(), v = raw === "" ? null : Number(raw);
      if (el.validity?.badInput || (v !== null && !(Number.isFinite(v) && v >= 0))) return fail("log-" + k, "Use a number of 0 or more, or leave it empty.");
      values[k] = v; }
    if (METRICS.every(k => (values[k] ?? null) === null)) return fail("log-spend", "Fill in at least one number.");
    const date = old ? "" : asDay($("log-date").value);
    if (!old && !date) return fail("log-date", "Choose the date of these numbers.");
    if (date > today()) return fail("log-date", "Choose today or an earlier date.");
    if (!old && editLog === "" && c.log.length >= LOG_LIMIT) return shrinkLog(c);
    const row = { id: editLog || uid("res"), date, adId: $("log-ad") ? $("log-ad").value : c.log.find(x => x.id === editLog)?.adId || (c.ads.length === 1 ? c.ads[0].id : ""), platform: $("log-platform") ? $("log-platform").value : c.platforms.length === 1 ? c.platforms[0] : "", ...values };
    if (!edit(c.id, x => { if (old) Object.assign(x, { spend: values.spend, clicks: values.clicks, leads: values.leads }); else if (editLog) x.log = x.log.map(r => r.id === editLog ? { ...r, ...row } : r); else x.log.push(row); })) return;
    const was = editLog; editLog = "";
    paintAds();
    toast(was ? "Entry saved." : "Results added.");
    $("log-spend")?.focus({ preventScroll: true });
  }

  async function shrinkLog(c) {
    if (!await askConfirm(`This campaign has ${LOG_LIMIT} entries, the most it can keep. Add up the 100 oldest?\n\nTheir totals stay, split by ad and platform. Their single dates go.`, { safeDefault: true, okLabel: "Add them up" })) return;
    const sorted = [...c.log].sort((a, b) => String(a.date).localeCompare(String(b.date))), oldest = sorted.slice(0, 100);
    const lines = groups(oldest, r => (r.adId || "") + "|" + (r.platform || "")).map(([, list]) => { const t = tally(list), last = list.at(-1);
      return { id: uid("res"), date: last.date, adId: last.adId || "", platform: last.platform || "", note: many(list.length, "entry", "entries") + " added up", ...Object.fromEntries(METRICS.map(k => [k, t[k]])) }; });
    if (edit(c.id, x => { const gone = new Set(oldest.map(r => r.id)); x.log = [...lines, ...x.log.filter(r => !gone.has(r.id))]; })) { paintAds(); toast("Added up. You can add new results again."); }
  }

  function deleteLog(rowId) {
    const c = get(openId), before = structuredClone(campaigns.find(x => x.id === openId)), id = openId;
    if (!edit(id, x => { if (rowId === "earlier") Object.assign(x, { spend: null, clicks: null, leads: null }); else x.log = x.log.filter(r => r.id !== rowId); })) return;
    if (editLog === rowId) editLog = "";
    paintAds();
    toast("Entry deleted.", () => { if (edit(id, x => { if (rowId === "earlier") Object.assign(x, { spend: before.spend, clicks: before.clicks, leads: before.leads }); else x.log.push(c.log.find(r => r.id === rowId)); })) paintAds(); });
  }

  function logCsv(c) {
    const head = ["Campaign", "Date", "Ad", "Platform", "Currency", "Spent", "Reached", "Clicks", "Leads", "Sales"];
    return [head, ...resultRows(c).map(r => [c.name, r.date || "Earlier totals", c.ads.find(a => a.id === r.adId)?.name || "", PLATFORMS[r.platform]?.label || "", c.currency, ...METRICS.map(k => r[k] ?? "")])].map(r => r.map(csvCell).join(",")).join("\r\n");
  }

  /* ---------- Results of every campaign ---------- */
  function renderComparePane() {
    const pane = $("camp-pane-compare");
    if (!pane) return;
    const from = range === "all" ? "" : new Date((dayNum(today()) - Number(range) + 1) * 864e5).toISOString().slice(0, 10);
    const list = all().map(c => ({ c, rows: from ? c.log.filter(r => r.date >= from) : resultRows(c) })).filter(x => x.rows.length);
    const undated = from && all().some(c => earlier(c));
    if (!list.length && range === "all") { pane.innerHTML = `<div class="empty camp-empty"><b>No results yet.</b><p>Open a running campaign and add what the ad platform shows: spend, clicks and leads. Then compare them here.</p>${button("btn", "to-list", "", "Open campaigns")}</div>`; return; }
    const rows = compareBy === "campaigns" ? list.map(({ c, rows: r }) => ({ id: c.id, name: c.name, sub: STATUS_META[c.status].label + " · " + platformsShort(c), cur: c.currency, t: tally(r) }))
      : compareBy === "ads" ? list.flatMap(({ c, rows: r }) => groups(r, x => x.adId || "").map(([id, part2]) => ({ id: c.id, ad: id, name: c.ads.find(a => a.id === id)?.name || (id ? "Deleted ad" : "Not split by ad"), sub: c.name, cur: c.currency, t: tally(part2) })))
      : groups(list.flatMap(({ c, rows: r }) => r.map(x => ({ ...x, cur: c.currency }))), x => (x.platform || "") + "|" + x.cur).map(([k, part2]) => { const [p, cur] = k.split("|"); return { name: PLATFORMS[p]?.label || "Not split by platform", icon: p, cur, t: tally(part2) }; });
    rows.sort((a, b) => a.cur.localeCompare(b.cur) || (a.t.cpl ?? Infinity) - (b.t.cpl ?? Infinity) || (b.t.spend || 0) - (a.t.spend || 0));
    pane.innerHTML = `<div class="camp-compare-bar"><div class="mod-tabs" role="group" aria-label="Compare">${[["campaigns", "Campaigns"], ["ads", "Ads"], ["platforms", "Platforms"]].map(([v, t]) => `<button type="button" id="camp-by-${v}" data-camp-by="${v}" aria-pressed="${v === compareBy}">${t}</button>`).join("")}</div>
        <div><label class="sr-only" for="camp-range">Dates</label><select id="camp-range">${options([["all", "All time"], ["7", "Last 7 days"], ["30", "Last 30 days"], ["90", "Last 90 days"]], range)}</select></div></div>
      ${rows.length ? compareTable(rows, { campaigns: "Campaign", ads: "Ad", platforms: "Platform" }[compareBy]) : `<div class="empty"><b>No results in these dates.</b><p>Choose a longer time.</p>${button("ghost", "range-all", "", "Show all time")}</div>`}
      <p class="hintline">${undated ? "Earlier totals have no date, so they only count in All time. " : ""}Click rate is clicks out of people reached. Return is sales divided by spend.</p>`;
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
    keepFocus(() => { pane.innerHTML = c ? detailHTML(c) : listHTML(); });
    if (!c) paintRows();
    else {
      if (openView === "plan") paintPlanSide();
      if (openView === "ads") paintAdPreview();
      if (openView === "results") $("camp-log-form").innerHTML = logFormHTML(c);
    }
    if (activeTab === "compare") renderComparePane();
  }

  function focusField(id) {
    const el = id && $(id);
    if (!el) return false;
    el.focus({ preventScroll: true });
    (el.closest(".mod-card") || el).scrollIntoView({ block: "center", behavior: "instant" });
    return true;
  }

  function openCampaign(id, view = "", focus = "", ad = "") {
    flush();
    const c = get(id);
    if (!c) { openId = ""; paintAds(); return false; }
    if (openId !== id) { editLog = ""; landOther = false; }
    openId = id; showNew = false;
    openAd = ad && c.ads.some(a => a.id === ad) ? ad : openAd;
    openView = VIEWS.some(([v]) => v === view) ? view : c.status === "draft" || c.status === "pending_approval" ? "plan" : c.status === "approved" ? "launch" : "results";
    selectTab("ads");
    paintAds();
    if (!focusField(focus)) { window.scrollTo({ top: 0 }); $("camp-title")?.focus({ preventScroll: true }); }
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

  const ACTIONS_HERE = {
    new: () => newCampaign(),
    "new-cancel": () => { showNew = false; newDraft = {}; paintAds(); $("camp-new-btn")?.focus(); },
    "clear-filter": () => { listFilter = ""; listQuery = ""; paintAds(); },
    "to-list": () => { openId = ""; selectTab("ads"); paintAds(); },
    "range-all": () => { range = "all"; renderComparePane(); },
    open: el => openCampaign(el.dataset.id, el.dataset.view, el.dataset.focus, el.dataset.ad),
    close: () => { flush(); const id = openId; openId = ""; paintAds(); window.scrollTo({ top: 0 }); [...document.querySelectorAll("[data-camp-row]")].find(r => r.dataset.campRow === id)?.querySelector(".camp-row-open")?.focus(); },
    view: el => { showView(el.dataset.view); window.scrollTo({ top: 0 }); $("camp-view-" + openView)?.focus({ preventScroll: true }); },
    approve: el => approve(el.dataset.id),
    ask: async el => {
      flush();
      const c = get(el.dataset.id);
      if (!(c.budget > 0)) { openCampaign(c.id, "plan", "cm-budget"); return toast("Add a budget first, then ask for approval."); }
      if (c.status === "draft" && !edit(c.id, x => { x.status = "pending_approval"; })) return;
      paintAds();
      copyText(briefText(get(c.id)) + "\n\nIs this budget OK to start?", "Message copied. Paste it to your client or team.");
    },
    draft: el => setStatus(el.dataset.id, "draft", { approvedAt: "" }, "Back to draft."),
    live: el => markRunning(el.dataset.id),
    pause: el => setStatus(el.dataset.id, "paused", {}, "Marked as paused. Pause it in the ad platform too."),
    resume: el => { const c = get(el.dataset.id); c.launchedAt ? setStatus(c.id, "running", { finishedAt: "" }, "Marked as running. Turn it on in the ad platform too.") : setStatus(c.id, c.approvedAt ? "approved" : "draft", {}, "Ready to go on with."); },
    finish: el => setStatus(el.dataset.id, "finished", { finishedAt: today() }, "Marked as finished. Turn it off in the ad platform too."),
    duplicate: el => duplicateCampaign(el.dataset.id),
    delete: el => removeCampaign(el.dataset.id),
    ad: el => { flush(); openAd = el.dataset.id; paintAds(); },
    "ad-new": () => addAd({}),
    "ad-copy": el => { flush(); const a = get(openId).ads.find(x => x.id === el.dataset.id); addAd({ ...a, name: a.name + " copy" }); },
    "ad-delete": el => {
      flush();
      const c = get(openId), at = c.ads.findIndex(a => a.id === el.dataset.id), gone = c.ads[at];
      if (c.ads.length < 2 || !edit(c.id, x => { x.ads.splice(at, 1); })) return;
      openAd = ""; paintAds();
      toast(`"${gone.name}" deleted.`, () => { if (edit(c.id, x => { x.ads.splice(at, 0, gone); })) { openAd = gone.id; paintAds(); } });
    },
    "pic-remove": el => {
      flush();
      const id = openId, adId = el.dataset.id, { src, kind, fileName: file } = get(id).ads.find(a => a.id === adId);
      if (!edit(id, c => { Object.assign(c.ads.find(a => a.id === adId), { src: "", kind: "", fileName: "" }); })) return;
      paintAds();
      toast("Picture removed.", () => { if (edit(id, c => { const a = c.ads.find(x => x.id === adId); if (a) Object.assign(a, { src, kind, fileName: file }); })) paintAds(); });
    },
    "pic-link": () => {
      const raw = $("camp-pic-link").value.trim(), url = validCampaignUrl(typeof safeUrl === "function" ? safeUrl(raw) : raw);
      if (!url) { picError("Paste a link that starts with https://"); return $("camp-pic-link").focus(); }
      flush();
      const adId = currentAd(get(openId)).id;
      if (edit(openId, c => { Object.assign(c.ads.find(a => a.id === adId), { src: url, kind: "image", fileName: "" }); })) { paintAds(); note("Saved on this device"); }
    },
    "copy-all": el => copyText(asText(get(el.dataset.id), sheetOf), "All fields copied."),
    brief: el => { flush(); const c = get(el.dataset.id); downloadText(fileName(c, "-brief.html"), briefPage(c), "text/html;charset=utf-8"); toast("Brief downloaded."); },
    "brief-copy": el => copyText(briefText(get(el.dataset.id)), "Plan copied as text."),
    csv: el => { const c = get(el.dataset.id); downloadText(fileName(c, "-ads.csv"), csvFor(c)); toast("CSV downloaded."); },
    "log-csv": el => { const c = get(el.dataset.id); downloadText(fileName(c, "-results.csv"), logCsv(c)); toast("CSV downloaded."); },
    "log-edit": el => { editLog = el.dataset.id; $("camp-log-form").innerHTML = logFormHTML(get(openId)); focusField("log-spend"); },
    "log-cancel": () => { editLog = ""; $("camp-log-form").innerHTML = logFormHTML(get(openId)); $("log-spend").focus({ preventScroll: true }); },
    "log-delete": el => deleteLog(el.dataset.id),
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

  function addAd(from) {
    flush();
    const id = uid("ad"), c = get(openId);
    if (c.ads.length >= AD_LIMIT) return;
    if (!edit(c.id, x => { x.ads.push({ name: "Ad " + (x.ads.length + 1), copy: "", headline: "", cta: c.goal === "messages" ? "Send message" : "Learn more", src: "", fileName: "", ...from, id }); })) return;
    openAd = id; paintAds();
    focusField(from.id ? "cm-ad-name" : "cm-copy");
  }

  function showView(view) {
    flush();
    openView = VIEWS.some(([v]) => v === view) ? view : "plan";
    paintAds();
  }

  const readField = el => el.dataset.campField === "budget" ? (el.value.trim() === "" ? null : Math.max(0, Number(el.value) || 0))
    : el.dataset.campField === "utmCampaign" ? slugify(el.value) : el.value;

  function onType(e) {
    const el = e.target;
    if (el.dataset.adField) { queue({ [el.dataset.adField]: el.value }, currentAd(get(openId)).id); paintAdPreview(); }
    else if (el.dataset.campField && el.type !== "radio" && el.tagName !== "SELECT") queue({ [el.dataset.campField]: readField(el) });
    else if (el.id === "camp-search") { listQuery = el.value; paintRows(); }
    else if (el.id === "ai-try") tryText = el.value;
    else if (el.id === "cm-destination" || el.id === "camp-pic-link") { const err = $(el.id === "cm-destination" ? "campaign-destination-error" : "camp-pic-error"); err.hidden = true; el.removeAttribute("aria-invalid"); }
  }

  function onChange(e) {
    const el = e.target;
    if (el.dataset.adField) {
      flush(); paintAdPreview();
      if (el.dataset.adField === "name") { if (!el.value.trim()) { edit(openId, c => { const i = c.ads.findIndex(a => a.id === currentAd(c).id); c.ads[i].name = "Ad " + (i + 1); }); } paintAds(); }
    } else if (el.dataset.campField) {
      const key = el.dataset.campField;
      if (key === "name" && !el.value.trim()) { el.value = get(openId).name; delete pending.name; return toast("A campaign needs a name."); }
      queue({ [key]: readField(el) });
      flush(); paintHead();
      if (["goal", "flowId", "currency"].includes(key)) paintAds(); else { if (key === "utmCampaign") el.value = get(openId).utmCampaign; paintPlanSide(); }
    } else if (el.matches("[data-camp-platform]")) {
      const on = [...document.querySelectorAll("[data-camp-platform]:checked")].map(x => x.value);
      queue({ platforms: on }); flush(); paintHead(); paintPlanSide();
    } else if (el.matches("[data-camp-land]")) {
      const p = projects().find(x => x.id === el.value);
      landOther = el.value === "other";
      if (el.value === "" || landOther || p) { queue({ funnelId: p?.id || "", funnelName: p?.name || "", ...(landOther ? {} : { destinationUrl: "" }) }); flush(); paintAds(); if (landOther) $("cm-destination")?.focus(); }
    } else if (el.id === "cm-destination") {
      const raw = el.value.trim(), url = raw ? validCampaignUrl(typeof safeUrl === "function" ? safeUrl(raw).replace(/^http:/, "https:") : raw) : "", err = $("campaign-destination-error");
      if (raw && !url) { err.textContent = "Use a full web address, for example https://example.com/offer"; err.hidden = false; el.setAttribute("aria-invalid", "true"); return; }
      el.value = url; queue({ destinationUrl: url }); flush(); paintPlanSide();
    } else if (el.dataset.campCheck) {
      flush();
      if (edit(openId, c => { c.checks = { ...c.checks, [el.dataset.campCheck]: el.checked }; })) paintAds();
    } else if (el.id === "camp-file") { addPicture(el.files[0]); el.value = ""; }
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
      if (made) { showNew = false; newDraft = {}; openCampaign(made, "plan", "cm-audience"); toast("Campaign created. Changes save as you type."); }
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
    if (activeTab === "aidm") renderAiDmPane();
    else if (activeTab === "compare") renderComparePane();
    else if (!$("campaign-save-status")) paintAds();
  }

  function mount() {
    const sec = $("s-campaigns");
    if (!sec || $("camp-mounted")) return;
    sec.innerHTML = `
      <div id="camp-mounted">
        <div class="pagehead camp-head" id="camp-page-head">
          <div><h1 class="pagetitle">Ads &amp; Campaigns</h1><p class="sub">Plan your ads, launch them in the ad platform, then see what each lead cost.</p></div>
          <button type="button" class="btn camp-new-btn" id="camp-new-btn" data-camp-do="new">New campaign</button>
        </div>
        <div class="mod-notice" id="camp-error-banner" role="alert" hidden></div>
        <div class="mod-tabs camp-modes" id="camp-tabs" role="tablist" aria-label="Ads and campaigns">
          <button type="button" role="tab" id="camp-tab-ads" aria-controls="camp-pane-ads" data-camp-tab="ads" aria-selected="true">Campaigns</button>
          <button type="button" role="tab" id="camp-tab-compare" aria-controls="camp-pane-compare" data-camp-tab="compare" aria-selected="false" tabindex="-1">Results</button>
          <button type="button" role="tab" id="camp-tab-aidm" aria-controls="camp-pane-aidm" data-camp-tab="aidm" aria-selected="false" tabindex="-1">Reply answers</button>
        </div>
        <div id="camp-pane-ads" role="tabpanel" aria-labelledby="camp-tab-ads"></div>
        <div id="camp-pane-compare" role="tabpanel" aria-labelledby="camp-tab-compare" hidden></div>
        <div id="camp-pane-aidm" role="tabpanel" aria-labelledby="camp-tab-aidm" hidden></div>
      </div>
    `;
    $("camp-tabs").addEventListener("keydown", arrowKeys);
    sec.addEventListener("keydown", e => { const strip = e.target.closest?.(".camp-views"); if (strip) arrowKeys({ key: e.key, target: e.target, currentTarget: strip, preventDefault: () => e.preventDefault() }); });
    sec.addEventListener("input", onType);
    sec.addEventListener("change", onChange);
    sec.addEventListener("submit", onSubmit);
    sec.addEventListener("dragover", e => { const d = e.target.closest?.("#camp-drop"); if (d) { e.preventDefault(); d.classList.add("is-over"); } });
    sec.addEventListener("dragleave", e => { const d = e.target.closest?.("#camp-drop"); if (d && !d.contains(e.relatedTarget)) d.classList.remove("is-over"); });
    sec.addEventListener("drop", e => { const d = e.target.closest?.("#camp-drop"); if (d) { e.preventDefault(); d.classList.remove("is-over"); addPicture(e.dataTransfer.files[0]); } });
    sec.addEventListener("toggle", e => { if (e.target.dataset?.dmBox) dmOpen[e.target.dataset.dmBox] = e.target.open; }, true);
    sec.addEventListener("click", e => {
      const el = e.target.closest("[data-camp-do],[data-camp-tab],[data-camp-view],[data-camp-shot],[data-camp-sheet],[data-camp-by],[data-camp-copy],[data-flow-select]");
      if (!el) return;
      const d = el.dataset;
      if (d.campDo) { if (el.closest(".more-menu") && typeof closeMoreMenus === "function") closeMoreMenus(); ACTIONS_HERE[d.campDo]?.(el); }
      else if (d.campTab) { flush(); selectTab(d.campTab); }
      else if (d.campView) showView(d.campView);
      else if (d.campShot) { shot = d.campShot; document.querySelectorAll("[data-camp-shot]").forEach(b => b.setAttribute("aria-pressed", String(b === el))); paintAdPreview(); }
      else if (d.campSheet) { sheetOf = d.campSheet; paintAds(); }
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
      if (e.key !== null && e.key !== CAMP_KEY && e.key !== AI_KEY) return;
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
        <div class="camp-words">${splitList(f.keywords).map(w => `<span>${escH(w)}</span>`).join("")}${isStarter(f) ? '<span class="mod-badge warn">Example, not in use</span>' : ""}</div>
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
      : example ? `Only an example matches (“${example.hits.join(", ")}”), and examples are not used.` : "None of your answers match, so a short question is written.";
    const next = !gate && !own ? example ? button("ghost small", "ans-use", example.faq.id, "Use the example answer") : button("ghost small", "ans-from-test", "", "Write an answer for this") : "";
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
          <div class="mod-card-head"><div><h2 id="ans-title">Your answers</h2><p class="hintline">When a message has one of the words, Reply with AI writes your answer in the reply box. You read it before it goes out.</p></div>
            ${editAnswer === "new" ? "" : '<button type="button" class="ghost small" id="ans-add" data-camp-do="ans-add">+ Add answer</button>'}</div>
          ${answersHTML()}
        </section>
        <div class="camp-stack">
          <section class="mod-card" aria-labelledby="try-title"><h2 id="try-title">Try a message</h2>
            <form id="ai-try-form"><div class="field"><label class="flabel" for="ai-try">A customer writes</label><textarea id="ai-try" rows="3" maxlength="1000" placeholder="Hi, how much for 8 reels a month?">${escH(tryText)}</textarea></div>
              <div class="row"><button type="submit" class="btn">See the reply</button></div></form>
            <div id="ai-try-result" class="camp-try" role="status" aria-live="polite"></div></section>
          <form class="mod-card" id="ai-config-form" novalidate>
            <h2>Words and tone</h2>
            <div class="field"><label class="flabel" for="ai-optout">Words that mean stop</label><input id="ai-optout" value="${escH(aiConfig.optOutWords)}" aria-describedby="ai-optout-hint"><p class="hintline" id="ai-optout-hint">No reply is written for these. “Stop”, “unsubscribe” and “no” always count.</p></div>
            <div class="field"><label class="flabel" for="ai-escalate">Words that need a person</label><input id="ai-escalate" value="${escH(aiConfig.escalateWords)}" aria-describedby="ai-escalate-hint"><p class="hintline" id="ai-escalate-hint">Only a short holding reply is written. “Refund”, “human”, “urgent” and “angry” always count.</p></div>
            <div class="field"><label class="flabel" for="ai-tone">How replies should sound</label><input id="ai-tone" value="${escH(aiConfig.tone)}"></div>
            <div class="field"><label class="flabel" for="ai-disclosure">Line under automatic drafts</label><input id="ai-disclosure" value="${escH(aiConfig.disclosure)}"></div>
            <button type="submit" class="btn">Save</button>
          </form>
        </div>
      </div>

      <details class="mod-card camp-more" id="camp-flows-box" data-dm-box="flows"${dmOpen.flows ? " open" : ""}>
        <summary><span><b>Comment to DM replies</b><small>${many((aiConfig.flows || []).length, "saved flow")}. A word in a comment, then the private message you want to send.</small></span></summary>
        <div class="camp-two">
        <form id="flow-builder-form" novalidate>
          <div class="row mb3" role="group" aria-label="Saved flows">
            ${(aiConfig.flows || []).map(f => `
              <button type="button" class="ghost small" id="flow-pick-${escH(f.id)}" data-flow-select="${escH(f.id)}" aria-pressed="${f.id === flow.id ? "true" : "false"}">${escH(f.name)}</button>
            `).join("")}
            <button type="button" class="plain" id="flow-new-btn">+ New flow</button>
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
        <summary><span><b>Write with a model on this computer</b><small>Now: <span id="ai-llm-mode-badge">${escH(LLM_PROVIDERS[llm.provider]?.short || "Local rules")}</span>. Optional and free, with Ollama.</small></span></summary>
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

      <p class="camp-line camp-agent-line"><span>Use OmniSocial from Claude, ChatGPT or another AI app (MCP).</span><button type="button" class="plain" id="camp-tab-mcp" data-camp-tab="mcp">Open in Settings</button></p>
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
              <p class="hintline">Choose your app, copy its setup and paste it there. It works with the OmniSocial server that runs on your own computer.</p>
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
            <p class="hintline mt2 mb3">Your role still counts: an editor can only save drafts and posts for review. Account passwords and tokens are never shared.</p>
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
    if (campaignSnapshot === undefined) note("Your saved campaigns could not be read, so nothing was changed. Export a backup in Settings, then reload this page.", true);
  }

  window.OmniOverviewGrowth = { refresh: refreshOverviewGrowth };
  window.OmniCampaigns = { load, render, selectTab, checkSafetyGate, evaluateDmSandbox, requestProviderDraft,
    usesLocalModel: () => aiConfig?.llm?.provider === "ollama",
    getConfig, saveConfig, testModel, mountAgentSetup, isExampleAnswer: isStarter,
    openCampaign: (id, view) => { goTo("campaigns"); return openCampaign(id, view); }, newCampaign,
    forFunnel: id => forFunnel(id).map(({ id: key, name, status }) => ({ id: key, name, status })),
    resultsOf: id => { const c = get(id); return c && { ...tally(resultRows(c)), tag: c.utmCampaign }; } };
  render();
})();
