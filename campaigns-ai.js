// Phase 5: Campaigns, Ads Approval Gate, Visual Comment-to-DM Flow Builder & Draft-First AI DM Assistant.
// Voice & phone call agents stay explicitly paused and on hold per owner direction.
(() => {
  "use strict";
  const CAMP_KEY = "sm-campaigns";
  const AI_KEY = "sm-ai-dm";
  const AI_KEYS_KEY = "sm-ai-dm-keys";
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
      label: "Groq free tier (your API key)",
      short: "Groq (your key)"
    },
    cloudflare: {
      label: "Cloudflare Workers AI (your token)",
      short: "Cloudflare AI"
    }
  };

  const STATUS_META = {
    draft: { label: "Draft", cls: "" },
    pending_approval: { label: "Waiting for spend approval", cls: "warn" },
    approved: { label: "Approved · ready to connect", cls: "ok" },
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
        publicReply: "Check your inbox — we sent the 30-day content checklist.",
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
      ollamaModel: "llama3.2:3b",
      groqModel: "llama-3.1-8b-instant",
      cfAccountId: "",
      cfModel: "@cf/meta/llama-3.1-8b-instruct"
    };
  }

  function defaultAiConfig() {
    return {
      channel: "Instagram DM",
      mode: "suggest",
      tone: "Helpful, direct, plain English with no hype or filler",
      disclosure: "Automated draft — a team member is available anytime.",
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
    { name: "create_post", access: "Write", cls: "accent", desc: "Draft or schedule a post with platform limits and workspace role checks" },
    { name: "update_post_status", access: "Write", cls: "accent", desc: "Move a post between draft, review, ready, and posted" },
    { name: "delete_post", access: "Destructive", cls: "danger", desc: "Delete a post by ID after verifying workspace permission" },
    { name: "list_accounts", access: "Read-only", cls: "", desc: "List saved social handles and connection status" },
    { name: "list_outreach", access: "Read-only", cls: "", desc: "List brand outreach records by follow-up status" },
    { name: "add_outreach", access: "Write", cls: "accent", desc: "Add a brand outreach record with date and status" },
    { name: "analytics_summary", access: "Read-only", cls: "", desc: "Return latest followers, reach, and engagement per account" },
    { name: "list_workspaces", access: "Read-only", cls: "", desc: "List your workspaces and active role in each" },
    { name: "list_connections", access: "Read-only", cls: "", desc: "List social connections without returning provider tokens" },
    { name: "list_team_members", access: "Read-only", cls: "", desc: "List active teammates and roles for a workspace ID" },
    { name: "list_inbox", access: "Read-only", cls: "", desc: "List manual inbox comments and DMs by status" },
    { name: "update_post_result", access: "Write", cls: "accent", desc: "Record reach, saves, and clicks for a published post" },
    { name: "publish_queue", access: "Read-only", cls: "", desc: "Check publish queue status, copy-paste items, and failures" }
  ];

  let campaigns = [];
  let aiConfig = defaultAiConfig();
  let llmKeys = { groqKey: "", cfToken: "" };
  let activeTab = "ads"; // ads | aidm | mcp
  let mcpFilter = "all";
  let mcpServerPath = "backend/mcp-server.js";
  let mcpUserId = "1";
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
      crmSynced: false,
      crmLastNote: "",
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
      provider: Object.hasOwn(LLM_PROVIDERS, p) ? p : "local",
      ollamaUrl: ($("ai-ollama-url")?.value || "http://localhost:11434/v1").trim(),
      ollamaModel: ($("ai-ollama-model")?.value || "llama3.2:3b").trim(),
      groqModel: ($("ai-groq-model")?.value || "llama-3.1-8b-instant").trim(),
      cfAccountId: ($("ai-cf-account")?.value || "").trim(),
      cfModel: ($("ai-cf-model")?.value || "@cf/meta/llama-3.1-8b-instruct").trim()
    };
    // Preserve saved keys when the password field is left blank on Save.
    const nextGroqKey = ($("ai-groq-key")?.value || "").trim();
    if (nextGroqKey) llmKeys.groqKey = nextGroqKey;
    const nextCfToken = ($("ai-cf-token")?.value || "").trim();
    if (nextCfToken) llmKeys.cfToken = nextCfToken;
  }

  function parseOptNonNeg(raw) {
    const t = String(raw ?? "").trim();
    if (t === "") return null;
    const n = Number(t);
    return Number.isFinite(n) && n >= 0 ? n : undefined;
  }

  function load() {
    try {
      const raw = JSON.parse(localStorage.getItem(CAMP_KEY) || "[]");
      campaigns = Array.isArray(raw) ? raw.filter(x => x && x.id) : [];
    } catch { campaigns = []; }
    try {
      const rawAi = JSON.parse(localStorage.getItem(AI_KEY) || "null");
      if (rawAi && typeof rawAi === "object" && !Array.isArray(rawAi)) {
        const defs = defaultAiConfig();
        const flows = Array.isArray(rawAi.flows) && rawAi.flows.length
          ? rawAi.flows.slice(0, 30).map((f, i) => normalizeFlow(f, i))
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
            ...rawLlm,
            provider: Object.hasOwn(LLM_PROVIDERS, rawLlm.provider) ? rawLlm.provider : "local"
          }
        };
      } else {
        aiConfig = defaultAiConfig();
      }
    } catch { aiConfig = defaultAiConfig(); }
    try {
      const rawKeys = JSON.parse(localStorage.getItem(AI_KEYS_KEY) || "null");
      if (rawKeys && typeof rawKeys === "object" && !Array.isArray(rawKeys)) {
        llmKeys = {
          groqKey: String(rawKeys.groqKey || ""),
          cfToken: String(rawKeys.cfToken || "")
        };
      } else {
        llmKeys = { groqKey: "", cfToken: "" };
      }
    } catch { llmKeys = { groqKey: "", cfToken: "" }; }
    if (!aiConfig.flows.some(f => f.id === flowSim.flowId)) {
      flowSim = createFreshSim(aiConfig.activeFlowId);
    }
  }

  function save() {
    try {
      localStorage.setItem(CAMP_KEY, JSON.stringify(campaigns.slice(0, 200)));
      localStorage.setItem(AI_KEY, JSON.stringify(aiConfig));
      localStorage.setItem(AI_KEYS_KEY, JSON.stringify(llmKeys));
    } catch {}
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
      return wordCount <= 5 && /^no(?:[\s,.:;-]|$)/.test(stripped);
    }
    const pattern = w.split(/\s+/).map(escRe).join("\\s+");
    return new RegExp("(?:^|[^a-z0-9])" + pattern + "(?:$|[^a-z0-9])", "i").test(text);
  }

  function matchesTriggerWord(cleanText, word) {
    const w = String(word || "").trim().toLowerCase();
    if (!w) return false;
    const text = String(cleanText || "").trim().toLowerCase();
    if (!text) return false;
    const pattern = w.split(/\s+/).map(escRe).join("\\s+");
    if (new RegExp("(?:^|[^a-z0-9])" + pattern + "(?:$|[^a-z0-9])", "i").test(text)) return true;
    return w.length >= 4 && text.includes(w);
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
        reason: `Matched opt-out word "${optHit}". Automated replies are turned off, no model was called, and this contact is marked Do-Not-Contact in Contacts.`,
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
        badge: "Handed off to human",
        badgeCls: "warn",
        reason: `Matched escalation word "${escHit}". Automation is paused, no model was called, and this thread goes to ${who}.`,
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
    const lower = clean.toLowerCase();
    const safety = checkSafetyGate(clean);
    if (safety) return safety;
    const match = (aiConfig.faqs || []).find(f => splitList(f.keywords).some(k => lower.includes(k)));
    if (match) {
      return {
        outcome: "draft_ready",
        badge: "Draft ready · FAQ matched",
        badgeCls: "ok",
        reason: `Matched FAQ entry (${match.keywords}). Saved as a draft only — nothing sends without a connected channel.`,
        reply: appendDisclosure(match.answer)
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

  function extractLeadContact(text) {
    const s = String(text || "");
    const emailMatch = s.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
    const phoneCandidates = s.match(/(?:\+\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?){2,5}\d{2,4}/g) || [];
    const phoneMatch = phoneCandidates.find(p => p.replace(/\D+/g, "").length >= 7) || "";
    return {
      email: emailMatch ? emailMatch[0].trim() : "",
      phone: phoneMatch ? phoneMatch.trim() : ""
    };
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

  function sanitizeProviderUrl(raw, allowLocalhost) {
    const s = String(raw || "").trim().replace(/\/+$/, "");
    if (!s) return "";
    try {
      const u = new URL(s);
      if (u.username || u.password) return "";
      if (u.protocol === "https:") return u.origin + u.pathname.replace(/\/+$/, "");
      if (allowLocalhost && u.protocol === "http:" && (u.hostname === "localhost" || u.hostname === "127.0.0.1")) {
        return u.origin + u.pathname.replace(/\/+$/, "");
      }
    } catch {}
    return "";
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
    if (mode === "local") {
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
      const base = sanitizeProviderUrl(cfg.ollamaUrl || "http://localhost:11434/v1", true);
      if (!base) {
        return {
          ok: false,
          fallback: true,
          providerLabel,
          reason: "Ollama URL isn't valid. Use http://localhost:11434/v1 or an HTTPS address without embedded credentials. Used a local rule draft instead.",
          reply: baseReply
        };
      }
      endpoint = base.endsWith("/chat/completions") ? base : `${base}/chat/completions`;
      model = cfg.ollamaModel || "llama3.2:3b";
    } else if (mode === "groq") {
      if (!llmKeys.groqKey) {
        return {
          ok: false,
          fallback: true,
          providerLabel,
          reason: "No Groq API key saved in this browser. Used a local rule draft instead.",
          reply: baseReply
        };
      }
      endpoint = "https://api.groq.com/openai/v1/chat/completions";
      headers.Authorization = `Bearer ${llmKeys.groqKey}`;
      model = cfg.groqModel || "llama-3.1-8b-instant";
    } else if (mode === "cloudflare") {
      const acc = String(cfg.cfAccountId || "").trim();
      if (!/^[a-f0-9]{16,64}$/i.test(acc) || !llmKeys.cfToken) {
        return {
          ok: false,
          fallback: true,
          providerLabel,
          reason: "Add a valid Cloudflare Account ID and browser-local API token first. Used a local rule draft instead.",
          reply: baseReply
        };
      }
      endpoint = `https://api.cloudflare.com/client/v4/accounts/${acc}/ai/v1/chat/completions`;
      headers.Authorization = `Bearer ${llmKeys.cfToken}`;
      model = cfg.cfModel || "@cf/meta/llama-3.1-8b-instruct";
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
      if (timer) clearTimeout(timer);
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
      return {
        ok: true,
        fallback: false,
        providerLabel: `${providerLabel} (${model})`,
        reason: `Drafted with ${providerLabel} after safety checks passed. Nothing was sent.`,
        reply: appendDisclosure(rawText.replace(/!+/g, "."))
      };
    } catch {
      if (timer) clearTimeout(timer);
      const hint = mode === "ollama"
        ? `Couldn't reach Ollama at ${cfg.ollamaUrl || "http://localhost:11434/v1"}. Make sure it's running locally. Used a local rule draft instead.`
        : mode === "cloudflare"
          ? "Couldn't reach Cloudflare Workers AI directly from this browser (usually CORS or network). Try a Workers proxy or local Ollama. Used a local rule draft instead."
          : `Couldn't reach ${providerLabel} (network or browser CORS). Used a local rule draft instead.`;
      return {
        ok: false,
        fallback: true,
        providerLabel,
        reason: hint,
        reply: baseReply
      };
    }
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
    box.innerHTML = `
      <div class="ad-preview-card">
        <div class="ad-preview-head">
          <div><b>${escH(channel)}</b><div class="meta-text">Sponsored · Preview only, no spend</div></div>
          <span class="mod-badge accent">${budget ? escH(currency + " " + budget + "/day") : "No budget set"}</span>
        </div>
        <div class="ad-preview-body">${escH(copy)}</div>
        <div class="ad-preview-foot">
          <div><b>${escH(headline)}</b><div class="meta-text">${escH($("cm-funnel")?.selectedOptions?.[0]?.textContent || "No site or funnel linked")}</div></div>
          <span class="mod-badge">${escH(cta)}</span>
        </div>
      </div>
    `;
  }

  function mount() {
    const sec = $("s-campaigns");
    if (!sec || $("camp-mounted")) return;
    sec.innerHTML = `
      <div id="camp-mounted">
        <div class="pagehead">
          <div>
            <h2 class="pagetitle">Campaigns &amp; AI Assistant</h2>
            <p class="sub">Draft ad campaigns with owner spend approval, map Comment-to-DM flows, and connect local AI agents over MCP</p>
          </div>
        </div>
        <div class="mod-tabs" role="tablist" aria-label="Campaigns and AI modules">
          <button type="button" role="tab" id="camp-tab-ads" aria-controls="camp-pane-ads" data-camp-tab="ads" aria-selected="true">Ad campaigns &amp; spend approval</button>
          <button type="button" role="tab" id="camp-tab-aidm" aria-controls="camp-pane-aidm" data-camp-tab="aidm" aria-selected="false" tabindex="-1">AI DM assistant (Draft-first)</button>
          <button type="button" role="tab" id="camp-tab-mcp" aria-controls="camp-pane-mcp" data-camp-tab="mcp" aria-selected="false" tabindex="-1">AI Agents &amp; MCP</button>
        </div>
        <div id="camp-pane-ads" role="tabpanel" aria-labelledby="camp-tab-ads"></div>
        <div id="camp-pane-aidm" role="tabpanel" aria-labelledby="camp-tab-aidm" hidden></div>
        <div id="camp-pane-mcp" role="tabpanel" aria-labelledby="camp-tab-mcp" hidden></div>
      </div>
    `;

    function activateTab(nextTab, moveFocus = false) {
      activeTab = CAMP_TABS.includes(nextTab) ? nextTab : "ads";
      sec.querySelectorAll("[data-camp-tab]").forEach(b => {
        const on = b.dataset.campTab === activeTab;
        b.setAttribute("aria-selected", String(on));
        b.tabIndex = on ? 0 : -1;
        if (on && moveFocus) b.focus();
      });
      $("camp-pane-ads").hidden = activeTab !== "ads";
      $("camp-pane-aidm").hidden = activeTab !== "aidm";
      $("camp-pane-mcp").hidden = activeTab !== "mcp";
      if (activeTab === "ads") renderAdsPane();
      else if (activeTab === "aidm") renderAiDmPane();
      else renderMcpHubPane();
    }

    sec.querySelector('[role="tablist"]')?.addEventListener("keydown", e => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      const idx = Math.max(0, CAMP_TABS.indexOf(activeTab));
      if (e.key === "Home") activateTab(CAMP_TABS[0], true);
      else if (e.key === "End") activateTab(CAMP_TABS[CAMP_TABS.length - 1], true);
      else if (e.key === "ArrowRight") activateTab(CAMP_TABS[(idx + 1) % CAMP_TABS.length], true);
      else activateTab(CAMP_TABS[(idx - 1 + CAMP_TABS.length) % CAMP_TABS.length], true);
    });

    sec.addEventListener("click", async e => {
      const tab = e.target.closest("[data-camp-tab]");
      if (tab) {
        activateTab(tab.dataset.campTab, false);
        return;
      }
      const actBtn = e.target.closest("[data-camp-act]");
      if (actBtn) {
        const [id, act] = actBtn.dataset.campAct.split(":");
        const c = campaigns.find(x => x.id === id);
        if (!c) return;
        if (act === "submit") {
          c.status = "pending_approval";
          save(); renderAdsPane(); updateNavAndOverview(); toast("Submitted for owner spend approval");
        } else if (act === "approve") {
          const ok = typeof askConfirm === "function"
            ? await askConfirm(`Approve "${c.name}" on ${c.channel} with a daily cap of ${c.currency} ${c.dailyBudget}/day?\n\nThis only records your approval in this browser. No money is spent until you connect a verified ad account.`, { safeDefault: true })
            : true;
          if (!ok) return;
          c.status = "approved";
          c.approvedAt = new Date().toISOString();
          save(); renderAdsPane(); updateNavAndOverview(); toast("Spend cap approved. Connect an ad account before running live");
        } else if (act === "pause") {
          c.status = "paused";
          save(); renderAdsPane(); updateNavAndOverview(); toast("Campaign paused");
        } else if (act === "results") {
          const spendRaw = typeof askPrompt === "function" ? await askPrompt("Recorded spend (" + c.currency + ") — leave blank if unknown", c.spend ?? "") : null;
          if (spendRaw === null) return;
          const spend = parseOptNonNeg(spendRaw);
          if (spend === undefined) return toast("Spend must be 0 or higher, or leave it blank");
          const clicksRaw = typeof askPrompt === "function" ? await askPrompt("Recorded clicks — leave blank if unknown", c.clicks ?? "") : null;
          if (clicksRaw === null) return;
          const clicks = parseOptNonNeg(clicksRaw);
          if (clicks === undefined) return toast("Clicks must be 0 or higher, or leave it blank");
          const leadsRaw = typeof askPrompt === "function" ? await askPrompt("Recorded leads — leave blank if unknown", c.leads ?? "") : null;
          if (leadsRaw === null) return;
          const leads = parseOptNonNeg(leadsRaw);
          if (leads === undefined) return toast("Leads must be 0 or higher, or leave it blank");
          c.spend = spend;
          c.clicks = clicks;
          c.leads = leads;
          save(); renderAdsPane(); updateNavAndOverview(); toast("Campaign numbers saved");
        } else if (act === "delete") {
          const ok = typeof askConfirm === "function"
            ? await askConfirm(`Delete campaign "${c.name}"?`, { safeDefault: true })
            : true;
          if (!ok) return;
          campaigns = campaigns.filter(x => x.id !== id);
          save(); renderAdsPane(); updateNavAndOverview(); toast("Campaign deleted");
        }
        return;
      }
      const delFaq = e.target.closest("[data-faq-del]");
      if (delFaq) {
        syncAiConfigFromForm();
        syncFlowFromForm();
        syncLlmFromForm();
        aiConfig.faqs = (aiConfig.faqs || []).filter(f => f.id !== delFaq.dataset.faqDel);
        save(); renderAiDmPane(); toast("FAQ entry removed");
        return;
      }
      const selectFlowBtn = e.target.closest("[data-flow-select]");
      if (selectFlowBtn) {
        syncAiConfigFromForm();
        syncFlowFromForm();
        syncLlmFromForm();
        aiConfig.activeFlowId = selectFlowBtn.dataset.flowSelect;
        flowSim = createFreshSim(aiConfig.activeFlowId);
        save(); renderAiDmPane();
        return;
      }
      if (e.target.closest("[data-open-contacts]")) {
        if (typeof openSection === "function") openSection("contacts");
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
        if (!client) return;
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
      <div class="mod-notice"><b>Spend protection:</b> No campaign can spend money without your approval and a connected ad account (Meta Ads or Google Ads). Previews and approvals in this browser never charge anything.</div>
      <div class="mod-kpi-strip">
        <div class="mod-kpi"><div class="mod-kpi-val">${total}</div><div class="mod-kpi-lbl">Campaigns</div></div>
        <div class="mod-kpi"><div class="mod-kpi-val">${pending}</div><div class="mod-kpi-lbl">Waiting for approval</div></div>
        <div class="mod-kpi"><div class="mod-kpi-val">${approved}</div><div class="mod-kpi-lbl">Approved · ready</div></div>
        <div class="mod-kpi"><div class="mod-kpi-val">${hasLeads ? totalLeads : "—"}</div><div class="mod-kpi-lbl">Recorded leads</div></div>
      </div>
      <div class="mod-split mb4">
        <form class="mod-card" id="camp-create-form" novalidate>
          <div class="mod-card-head"><h3>New ad campaign draft</h3></div>
          <div class="mod-form-grid">
            <div><label class="flabel" for="cm-name">Campaign name</label><input id="cm-name" placeholder="Q1 agency lead offer" required></div>
            <div><label class="flabel" for="cm-channel">Ad channel</label>
              <select id="cm-channel"><option>Meta Ads (IG &amp; FB)</option><option>TikTok Ads</option><option>LinkedIn Ads</option><option>Google Search Ads</option><option>Multi-Channel</option></select>
            </div>
            <div><label class="flabel" for="cm-objective">Objective</label>
              <select id="cm-objective"><option>Lead Generation</option><option>Website Traffic</option><option>Brand Awareness</option><option>Conversions</option></select>
            </div>
            <div><label class="flabel" for="cm-funnel">Linked site or funnel</label>
              <select id="cm-funnel"><option value="">None (external URL)</option>${funnels.map(f => `<option value="${escH(f.id)}">${escH(f.name)} (${escH(f.kind)})</option>`).join("")}</select>
            </div>
            <div><label class="flabel" for="cm-currency">Currency</label>
              <select id="cm-currency"><option>USD</option><option>PKR</option><option>AED</option><option>GBP</option><option>EUR</option></select>
            </div>
            <div><label class="flabel" for="cm-budget">Daily budget cap</label><input id="cm-budget" type="number" min="1" step="1" placeholder="25" required></div>
          </div>
          <div class="field mt3"><label class="flabel" for="cm-audience">Target audience</label><input id="cm-audience" placeholder="E-commerce and tech founders, 24–45, English"></div>
          <div class="field"><label class="flabel" for="cm-headline">Ad headline</label><input id="cm-headline" placeholder="Get 12 reels edited every month"></div>
          <div class="field"><label class="flabel" for="cm-copy">Main ad copy</label><textarea id="cm-copy" placeholder="Clear hook, proof, and next step"></textarea></div>
          <div class="row">
            <select id="cm-cta" class="sel-auto" aria-label="Call to action"><option>Learn more</option><option>Book now</option><option>Get offer</option><option>Send message</option><option>Sign up</option></select>
            <button type="submit" class="btn">Save campaign draft</button>
          </div>
        </form>
        <div class="mod-card">
          <div class="mod-card-head"><h3>Ad preview</h3></div>
          <div id="camp-ad-preview"></div>
        </div>
      </div>
      <div class="mod-card">
        <div class="mod-card-head"><h3>Campaign list &amp; results</h3><span class="resultcount">${total} campaign${total === 1 ? "" : "s"}</span></div>
        <div class="list">
          ${campaigns.length ? campaigns.map(c => {
            const st = STATUS_META[c.status] || STATUS_META.draft;
            const cpl = Number.isFinite(c.spend) && Number.isFinite(c.leads) && c.leads > 0 ? (c.spend / c.leads).toFixed(2) : "—";
            return `<div class="item"><div class="main">
              <div class="meta"><b>${escH(c.name)}</b><span class="mod-badge ${st.cls}">${escH(st.label)}</span><span class="mod-badge accent">${escH(c.channel)}</span><span>${escH(c.currency)} ${escH(c.dailyBudget)}/day</span></div>
              <div class="text mt2">${escH(c.headline || c.copy)}</div>
              <div class="desc mt2">Objective: ${escH(c.objective)}${c.audience ? " · Audience: " + escH(c.audience) : ""}${c.funnelName ? " · Funnel: " + escH(c.funnelName) : ""}</div>
              <div class="desc mt2">Spend: ${Number.isFinite(c.spend) ? escH(c.currency + " " + c.spend) : "—"} · Clicks: ${Number.isFinite(c.clicks) ? c.clicks : "—"} · Leads: ${Number.isFinite(c.leads) ? c.leads : "—"} · CPL: ${cpl === "—" ? "—" : escH(c.currency + " " + cpl)}</div>
            </div><div class="acts">
              ${c.status === "draft" ? `<button type="button" class="ghost small" data-camp-act="${escH(c.id)}:submit">Submit for approval</button>` : ""}
              ${c.status === "pending_approval" || c.status === "paused" ? `<button type="button" class="btn" data-camp-act="${escH(c.id)}:approve">Approve spend</button>` : ""}
              ${c.status === "approved" ? `<button type="button" class="ghost small" data-camp-act="${escH(c.id)}:pause">Pause</button>` : ""}
              <button type="button" class="plain" data-camp-act="${escH(c.id)}:results">Record results</button>
              <button type="button" class="plain" data-camp-act="${escH(c.id)}:delete">Delete</button>
            </div></div>`;
          }).join("") : '<div class="empty"><b>No campaigns yet.</b> Create a draft above, check the preview, and send it through owner spend approval.</div>'}
        </div>
      </div>
    `;

    paintAdPreview();
    ["cm-channel", "cm-headline", "cm-copy", "cm-cta", "cm-budget", "cm-currency", "cm-funnel"].forEach(id => {
      $(id)?.addEventListener("input", paintAdPreview);
      $(id)?.addEventListener("change", paintAdPreview);
    });
    $("camp-create-form").addEventListener("submit", e => {
      e.preventDefault();
      const name = $("cm-name").value.trim();
      const budget = Number($("cm-budget").value);
      if (!name) { $("cm-name").focus(); return toast("Enter a campaign name first"); }
      if (!Number.isFinite(budget) || budget <= 0) { $("cm-budget").focus(); return toast("Enter a daily budget cap above 0"); }
      const funnelSel = $("cm-funnel");
      const funnelName = funnelSel.value ? funnelSel.selectedOptions[0].textContent : "";
      campaigns.unshift({
        id: uid("cmp"),
        name,
        channel: $("cm-channel").value,
        objective: $("cm-objective").value,
        funnelId: funnelSel.value,
        funnelName,
        currency: $("cm-currency").value,
        dailyBudget: budget,
        audience: $("cm-audience").value.trim(),
        headline: $("cm-headline").value.trim(),
        copy: $("cm-copy").value.trim(),
        cta: $("cm-cta").value,
        status: "draft",
        spend: null, clicks: null, leads: null,
        createdAt: new Date().toISOString()
      });
      save(); renderAdsPane(); updateNavAndOverview(); toast("Campaign draft saved");
    });
  }

  function simStatusMeta(status) {
    if (status === "opted_out") return { label: "Blocked · Do-Not-Contact", cls: "danger" };
    if (status === "escalated") return { label: "Paused · Assigned to human", cls: "warn" };
    if (status === "lead_captured") return { label: "Lead saved to Contacts", cls: "ok" };
    if (status === "awaiting_lead") return { label: "Waiting for contact info", cls: "accent" };
    if (status === "active") return { label: "Draft active", cls: "ok" };
    return { label: "Ready · Local test", cls: "" };
  }

  function paintFlowSim() {
    const threadEl = $("flow-sim-thread");
    const statusEl = $("flow-sim-status-badge");
    const crmBar = $("flow-sim-crm-bar");
    if (!threadEl) return;

    const meta = simStatusMeta(flowSim.status);
    if (statusEl) {
      statusEl.className = "mod-badge " + meta.cls;
      statusEl.textContent = meta.label;
    }

    if (crmBar) {
      if (flowSim.crmSynced) {
        crmBar.hidden = false;
        crmBar.innerHTML = `
          <span class="meta-text">${escH(flowSim.crmLastNote || "Saved to Contacts")}</span>
          <button type="button" class="ghost small" data-open-contacts="1">Open Contacts</button>
        `;
      } else {
        crmBar.hidden = true;
        crmBar.innerHTML = "";
      }
    }

    if (!flowSim.events.length) {
      const flow = getActiveFlow();
      const firstKey = splitList(flow.keywords)[0]?.toUpperCase() || "PRICE";
      threadEl.innerHTML = `<li class="desc"><b>No turns tested yet.</b> Try the 3-step sequence above (trigger "${escH(firstKey)}", share an email or phone, then test STOP or escalation), or type any message below. Nothing leaves this browser.</li>`;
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
    toggle("ai-llm-groq-fields", mode === "groq");
    toggle("ai-llm-cf-fields", mode === "cloudflare");
    const badge = $("ai-llm-mode-badge");
    if (badge) badge.textContent = LLM_PROVIDERS[mode]?.short || "Local rules";
    const groqInput = $("ai-groq-key");
    if (groqInput) groqInput.placeholder = llmKeys.groqKey ? "Saved locally — paste to replace" : "gsk_...";
    const cfInput = $("ai-cf-token");
    if (cfInput) cfInput.placeholder = llmKeys.cfToken ? "Saved locally — paste to replace" : "Workers AI token";
    const clearBtn = $("ai-llm-clear-keys");
    if (clearBtn) clearBtn.hidden = !(llmKeys.groqKey || llmKeys.cfToken);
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
    const hasKeys = Boolean(llmKeys.groqKey || llmKeys.cfToken);

    pane.innerHTML = `
      <div class="mod-notice"><b>Consent, disclosure &amp; voice status:</b> AI DM Assistant and Comment-to-DM flows run draft-first in this browser. Opt-out words stop replies before any action or model call, and escalation words pause automation for a human teammate. <b>Voice notes and audio call agents remain paused and on hold per owner request.</b></div>

      <div class="mod-split mb4">
        <form class="mod-card" id="flow-builder-form" novalidate>
          <div class="mod-card-head">
            <div>
              <h3>Comment-to-DM flow builder</h3>
              <p class="hintline">Local draft flow. Nothing connects to social accounts or sends messages</p>
            </div>
            <span class="mod-badge accent">Draft · Browser only</span>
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
                <h4>Step 1 · Trigger</h4>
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
                <h4>Step 2 · Safety check</h4>
                <span class="mod-badge warn">Always first</span>
              </div>
              <p class="desc"><b>Opt-out:</b> ${escH(optListPreview)} marks the contact Do-Not-Contact in Contacts and sends no reply.</p>
              <p class="desc"><b>Human handoff:</b> ${escH(escListPreview)} pauses automation right away and assigns a teammate.</p>
              <div class="field">
                <label class="flabel" for="flow-assignee">Escalation assignee</label>
                <input id="flow-assignee" value="${escH(flow.assignee)}" placeholder="Sales team or teammate name">
              </div>
              <p class="hintline">Safety rules always run before any reply or model call. This step can't be moved or skipped</p>
            </div>

            <div class="flow-connector" aria-hidden="true"><span>Safe messages move to the draft reply</span></div>

            <div class="flow-step is-action" data-step="actions">
              <div class="meta">
                <h4>Step 3 · Draft reply</h4>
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
                  <span>Ask for contact info (saves email or phone to Contacts)</span>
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
              <h3>Multi-turn flow test</h3>
              <p class="hintline">Walk through a 3-turn chat (comment trigger, contact info, then STOP or escalation) with local Contacts sync</p>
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

          <div class="row mt3" aria-label="Quick 3-turn test steps">
            <button type="button" class="ghost small" id="flow-sim-t1">1. Trigger "${escH(firstKw)}"</button>
            <button type="button" class="ghost small" id="flow-sim-t2">2. Share email &amp; phone</button>
            <button type="button" class="ghost small" id="flow-sim-t3-stop">3a. Send STOP</button>
            <button type="button" class="ghost small" id="flow-sim-t3-esc">3b. Escalate urgent</button>
          </div>

          <div class="row mt3" id="flow-sim-crm-bar" hidden></div>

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
            <h3>Optional free LLM drafting</h3>
            <p class="hintline">No paid subscriptions. Draft locally with built-in rules, Ollama on your computer, or your own free-tier key</p>
          </div>
          <span class="mod-badge" id="ai-llm-mode-badge">${escH(LLM_PROVIDERS[llm.provider]?.short || "Local rules")}</span>
        </div>

        <form id="ai-llm-form" novalidate>
          <div class="mod-form-grid">
            <div>
              <label class="flabel" for="ai-llm-provider">Drafting engine</label>
              <select id="ai-llm-provider">
                ${Object.entries(LLM_PROVIDERS).map(([k, v]) => `<option value="${escH(k)}"${llm.provider === k ? " selected" : ""}>${escH(v.label)}</option>`).join("")}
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

          <div id="ai-llm-groq-fields" class="mod-form-grid mt3"${llm.provider === "groq" ? "" : " hidden"}>
            <div>
              <label class="flabel" for="ai-groq-model">Groq free model</label>
              <input id="ai-groq-model" value="${escH(llm.groqModel)}" placeholder="llama-3.1-8b-instant">
            </div>
            <div>
              <label class="flabel" for="ai-groq-key">Groq API key (saved in this browser only)</label>
              <input id="ai-groq-key" type="password" autocomplete="off" value="" placeholder="${llmKeys.groqKey ? "Saved locally — paste to replace" : "gsk_..."}">
            </div>
          </div>

          <div id="ai-llm-cf-fields" class="mod-form-grid mt3"${llm.provider === "cloudflare" ? "" : " hidden"}>
            <div>
              <label class="flabel" for="ai-cf-account">Cloudflare Account ID</label>
              <input id="ai-cf-account" autocomplete="off" value="${escH(llm.cfAccountId)}" placeholder="32-char account ID">
            </div>
            <div>
              <label class="flabel" for="ai-cf-model">Workers AI model</label>
              <input id="ai-cf-model" value="${escH(llm.cfModel)}" placeholder="@cf/meta/llama-3.1-8b-instruct">
            </div>
            <div>
              <label class="flabel" for="ai-cf-token">Cloudflare API token (saved in this browser only)</label>
              <input id="ai-cf-token" type="password" autocomplete="off" value="" placeholder="${llmKeys.cfToken ? "Saved locally — paste to replace" : "Workers AI token"}">
            </div>
          </div>

          <div class="row mt3">
            <button type="submit" class="btn" id="ai-llm-save">Save provider settings</button>
            <button type="button" class="ghost small" id="ai-llm-test">Test draft</button>
            <button type="button" class="plain" id="ai-llm-clear-keys"${hasKeys ? "" : " hidden"}>Clear saved keys</button>
          </div>
        </form>

        <div id="ai-llm-status" role="region" aria-live="polite" aria-label="LLM provider test result"></div>

        <div class="ai-privacy-note">
          <b>Privacy and safety:</b> Don't send private customer DMs or personal details to the Gemini API Free Tier, since Google's free-tier terms allow human review and training on submitted prompts. Opt-out words (STOP, UNSUBSCRIBE, NO) and escalation triggers (refund, human, urgent, angry) always run before any model call, so blocked or escalated messages never leave your browser. Saved keys stay in this browser only, aren't included in JSON backups, and aren't sent to OmniSocial servers.
        </div>
      </div>

      <div class="mod-split">
        <form class="mod-card" id="ai-config-form">
          <div class="mod-card-head"><h3>DM playbook &amp; safety rules</h3></div>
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
          <h4 class="sectitle">Approved FAQs (${(aiConfig.faqs || []).length})</h4>
          <div class="list mb4">
            ${(aiConfig.faqs || []).map(f => `<div class="item"><div class="main"><div class="meta"><b>Keywords: ${escH(f.keywords)}</b></div><div class="desc mt2">${escH(f.answer)}</div></div><div class="acts"><button type="button" class="plain" data-faq-del="${escH(f.id)}">Remove</button></div></div>`).join("")}
          </div>
          <div class="mod-form-grid">
            <div><label class="flabel" for="ai-faq-keys">New FAQ keywords</label><input id="ai-faq-keys" placeholder="portfolio, samples, work"></div>
            <div><label class="flabel" for="ai-faq-ans">Approved reply</label><input id="ai-faq-ans" placeholder="Here are our latest case studies"></div>
          </div>
          <button type="button" class="ghost small mt3" id="ai-add-faq">Add FAQ entry</button>
        </form>
        <div class="mod-card">
          <div class="mod-card-head">
            <div><h3>DM reply sandbox</h3><p class="hintline">Test opt-out, escalation, and FAQ rules here without messaging any real customer</p></div>
            <span class="mod-badge accent">Local sandbox</span>
          </div>
          <form id="ai-sandbox-form">
            <label class="flabel" for="ai-test-msg">Test incoming DM</label>
            <textarea id="ai-test-msg" placeholder="Try: 'What is your monthly pricing?', 'STOP', or 'I want a refund'"></textarea>
            <div class="row mt3">
              <button type="submit" class="btn">Test draft reply</button>
              <button type="button" class="ghost small" id="ai-try-price">Try pricing DM</button>
              <button type="button" class="ghost small" id="ai-try-stop">Try STOP opt-out</button>
              <button type="button" class="ghost small" id="ai-try-esc">Try escalation</button>
            </div>
          </form>
          <div id="ai-sandbox-out" role="region" aria-live="polite" aria-label="AI DM sandbox result"></div>
        </div>
      </div>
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
      save();
      renderAiDmPane();
      toast("Flow draft saved");
    });

    $("flow-new-btn")?.addEventListener("click", () => {
      syncAiConfigFromForm();
      syncFlowFromForm();
      syncLlmFromForm();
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
      aiConfig.flows.push(created);
      aiConfig.activeFlowId = created.id;
      flowSim = createFreshSim(created.id);
      save();
      renderAiDmPane();
      $("flow-name")?.focus();
      toast("New flow added");
    });

    $("flow-reset-starters")?.addEventListener("click", () => {
      syncAiConfigFromForm();
      syncLlmFromForm();
      aiConfig.flows = defaultFlows();
      aiConfig.activeFlowId = aiConfig.flows[0].id;
      flowSim = createFreshSim(aiConfig.activeFlowId);
      save();
      renderAiDmPane();
      toast("Starter flows restored");
    });

    $("flow-delete-btn")?.addEventListener("click", () => {
      if ((aiConfig.flows || []).length <= 1) return;
      syncAiConfigFromForm();
      syncLlmFromForm();
      const curId = getActiveFlow().id;
      aiConfig.flows = aiConfig.flows.filter(f => f.id !== curId);
      aiConfig.activeFlowId = aiConfig.flows[0].id;
      flowSim = createFreshSim(aiConfig.activeFlowId);
      save();
      renderAiDmPane();
      toast("Flow removed");
    });

    // ---- Multi-turn Flow Simulator ----
    $("flow-sim-handle")?.addEventListener("input", e => {
      flowSim.handle = e.target.value.trim() || "@nadia.studio";
    });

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
      const handle = ($("flow-sim-handle")?.value || flowSim.handle || "@nadia.studio").trim();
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
          reason: "This contact is marked Do-Not-Contact in Contacts. No reply was drafted and no model was called."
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
          reason: `Automation stays paused while assigned to ${flowSim.assignedTo || flow.assignee}. A teammate handles replies from here.`
        });
        paintFlowSim();
        return;
      }

      // Step 2: Deterministic safety gate ALWAYS runs first on every turn.
      const safety = checkSafetyGate(incoming, flow.assignee);
      if (safety?.outcome === "blocked_optout") {
        flowSim.status = "opted_out";
        window.OmniContacts?.upsert({
          name: flowSim.capturedEmail ? flowSim.capturedEmail.split("@")[0] : handle,
          handle,
          email: flowSim.capturedEmail,
          phone: flowSim.capturedPhone,
          channel: flow.channel,
          source: "DM Flow Opt-out · " + flow.name,
          optedOut: true,
          stage: "opted_out",
          tags: dedupeList(["opted-out", "dnc", flow.leadTag]),
          utmSource: attr.utmSource,
          utmCampaign: attr.utmCampaign,
          funnelName: attr.funnelName,
          note: `Opt-out word "${safety.keyword}" in flow "${flow.name}": ${incoming}`
        });
        updateNavAndOverview();
        flowSim.crmSynced = true;
        flowSim.crmLastNote = `${handle} marked Do-Not-Contact in Contacts`;
        flowSim.events.push({
          actor: "Step 2 · Safety check",
          turn,
          badge: "Do-Not-Contact saved · No reply",
          badgeCls: "danger",
          reason: safety.reason
        });
        paintFlowSim();
        return;
      }

      if (safety?.outcome === "escalated") {
        flowSim.status = "escalated";
        flowSim.assignedTo = flow.assignee || "Support owner";
        window.OmniContacts?.upsert({
          name: flowSim.capturedEmail ? flowSim.capturedEmail.split("@")[0] : handle,
          handle,
          email: flowSim.capturedEmail,
          phone: flowSim.capturedPhone,
          channel: flow.channel,
          source: "DM Flow Escalation · " + flow.name,
          stage: "qualified",
          owner: flowSim.assignedTo,
          tags: dedupeList(["escalated", "human-takeover", flow.leadTag]),
          utmSource: attr.utmSource,
          utmCampaign: attr.utmCampaign,
          funnelName: attr.funnelName,
          note: `Escalated (${safety.keyword}) in flow "${flow.name}" — assigned to ${flowSim.assignedTo}: ${incoming}`
        });
        updateNavAndOverview();
        flowSim.crmSynced = true;
        flowSim.crmLastNote = `Automation paused and assigned to ${flowSim.assignedTo} in Contacts`;
        flowSim.events.push({
          actor: "Step 2 · Safety check",
          turn,
          badge: `Paused · Assigned to ${flowSim.assignedTo}`,
          badgeCls: "warn",
          reason: safety.reason,
          text: safety.reply
        });
        paintFlowSim();
        return;
      }

      // Check for Lead Capture (email or phone) on follow-up turn.
      const lead = extractLeadContact(incoming);
      if (lead.email || lead.phone) {
        if (lead.email) flowSim.capturedEmail = lead.email;
        if (lead.phone) flowSim.capturedPhone = lead.phone;
        flowSim.status = "lead_captured";
        const tags = dedupeList([
          flow.leadTag,
          "comment-to-dm",
          attr.utmCampaign ? "utm:" + attr.utmCampaign : ""
        ]);
        window.OmniContacts?.upsert({
          name: handle.replace(/^@+/, "") || (lead.email ? lead.email.split("@")[0] : "Flow Lead"),
          handle,
          email: flowSim.capturedEmail,
          phone: flowSim.capturedPhone,
          channel: flow.channel,
          source: "Comment-to-DM Flow · " + flow.name,
          stage: flow.id === "flow-booking" ? "qualified" : "lead",
          tags,
          utmSource: attr.utmSource,
          utmCampaign: attr.utmCampaign,
          funnelName: attr.funnelName,
          note: `Lead captured via "${flow.name}" (${attr.utmSource} / ${attr.utmCampaign}): ${incoming}`
        });
        updateNavAndOverview();
        flowSim.crmSynced = true;
        const capturedBits = [flowSim.capturedEmail, flowSim.capturedPhone].filter(Boolean).join(" · ");
        flowSim.crmLastNote = `Saved ${capturedBits} to Contacts · UTM ${attr.utmCampaign}`;
        flowSim.events.push({
          actor: "Step 3 · Lead saved",
          channel: "Private DM",
          turn,
          badge: "Lead saved · UTM tagged",
          badgeCls: "ok",
          reason: `Saved ${capturedBits} to Contacts with tags [${tags.join(", ")}] and UTM "${attr.utmSource} / ${attr.utmCampaign}".`,
          text: appendDisclosure("Got it, we saved your details for our team and will follow up shortly. Reply STOP anytime to opt out.")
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
          reason: `Passed safety check and matched "${triggerHit.toUpperCase()}". Draft only — nothing was sent.`,
          publicReply: pub,
          text: baseReply
        };
        flowSim.events.push(evObj);
        paintFlowSim();

        if ((aiConfig.llm?.provider || "local") === "ollama") {
          const reqId = ++simReqSeq;
          evObj.reason = "Passed safety check. Asking local Ollama for a draft...";
          paintFlowSim();
          const draftRes = await requestProviderDraft({
            incoming,
            channel: flow.channel,
            contextNote: `Flow "${flow.name}" triggered by "${triggerHit}". Base message: ${flow.dmMessage}${flow.captureLead && flow.leadPrompt ? " Lead ask: " + flow.leadPrompt : ""}`,
            baseReply
          });
          if (reqId !== simReqSeq) return;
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
      runFlowTurn("Sure, send it to nadia@northstarstudio.co or +92 300 4128890");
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
      save();
      if ($("ai-groq-key")) $("ai-groq-key").value = "";
      if ($("ai-cf-token")) $("ai-cf-token").value = "";
      paintProviderFieldVisibility();
      toast("Provider settings saved in this browser");
    });

    $("ai-llm-clear-keys")?.addEventListener("click", () => {
      llmKeys = { groqKey: "", cfToken: "" };
      if ($("ai-groq-key")) $("ai-groq-key").value = "";
      if ($("ai-cf-token")) $("ai-cf-token").value = "";
      save();
      paintProviderFieldVisibility();
      toast("Saved API keys cleared");
    });

    $("ai-llm-test")?.addEventListener("click", async () => {
      syncAiConfigFromForm();
      syncFlowFromForm();
      syncLlmFromForm();
      save();
      if ($("ai-groq-key")) $("ai-groq-key").value = "";
      if ($("ai-cf-token")) $("ai-cf-token").value = "";
      paintProviderFieldVisibility();
      const statusBox = $("ai-llm-status");
      if (!statusBox) return;
      const sampleMsg = $("ai-test-msg")?.value.trim() || "What are your monthly pricing packages for edited reels?";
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

      const reqId = ++providerTestSeq;
      const mode = aiConfig.llm?.provider || "local";
      statusBox.innerHTML = `<div class="sandbox-result"><p class="desc">Testing ${escH(LLM_PROVIDERS[mode]?.short || mode)} draft...</p></div>`;
      const res = await requestProviderDraft({
        incoming: sampleMsg,
        channel: aiConfig.channel,
        contextNote: "Playbook test sample",
        baseReply: baseEval.reply
      });
      if (reqId !== providerTestSeq) return;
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
      save();
      renderAiDmPane();
      toast("DM playbook saved");
    });

    $("ai-add-faq").addEventListener("click", () => {
      const k = $("ai-faq-keys").value.trim(), a = $("ai-faq-ans").value.trim();
      if (!k || !a) {
        (!k ? $("ai-faq-keys") : $("ai-faq-ans"))?.focus();
        return toast("Enter both keywords and an approved reply");
      }
      syncAiConfigFromForm();
      syncFlowFromForm();
      syncLlmFromForm();
      aiConfig.faqs.push({ id: uid("faq"), keywords: k, answer: a });
      save(); renderAiDmPane(); toast("FAQ entry added");
    });

    function paintSandboxResult(incoming, res, engineNote) {
      $("ai-sandbox-out").innerHTML = `
        <div class="sandbox-result">
          <div class="meta"><span class="mod-badge ${res.badgeCls}">${escH(res.badge)}</span><span class="meta-text">${escH(aiConfig.channel)}${engineNote ? " · " + escH(engineNote) : ""}</span></div>
          <p class="desc">${escH(res.reason)}</p>
          ${res.reply ? `<div class="mod-card"><b>Suggested draft:</b><p class="sandbox-reply-text">${escH(res.reply)}</p></div>
            <div class="row">
              <button type="button" class="ghost small" id="ai-copy-reply">Copy draft</button>
              <button type="button" class="ghost small" id="ai-log-crm">Save to Contacts</button>
            </div>` : `<div class="row"><button type="button" class="ghost small" id="ai-mark-optout-crm">Record opt-out in Contacts</button></div>`}
        </div>
      `;
      $("ai-copy-reply")?.addEventListener("click", () => {
        navigator.clipboard?.writeText(res.reply).then(() => toast("Draft copied")).catch(() => toast("Couldn't copy draft"));
      });
      $("ai-log-crm")?.addEventListener("click", () => {
        window.OmniContacts?.upsert({
          name: "DM Sandbox Lead", channel: aiConfig.channel, source: "AI DM Sandbox",
          stage: res.outcome === "escalated" ? "qualified" : "lead",
          tags: ["ai-dm", res.outcome],
          utmSource: channelToUtmSource(aiConfig.channel),
          utmCampaign: "ai-dm-sandbox",
          note: "Customer: " + incoming + " | Drafted: " + res.reply
        });
        updateNavAndOverview();
        toast("Saved to Contacts");
      });
      $("ai-mark-optout-crm")?.addEventListener("click", () => {
        window.OmniContacts?.upsert({
          name: "Opted-out Contact", channel: aiConfig.channel, source: "AI DM Opt-out",
          optedOut: true, tags: ["opted-out"],
          utmSource: channelToUtmSource(aiConfig.channel),
          utmCampaign: "ai-dm-optout",
          note: "Opt-out triggered by message: " + incoming
        });
        updateNavAndOverview();
        toast("Opt-out saved in Contacts");
      });
    }

    async function runTest(sampleText) {
      if (sampleText !== undefined) $("ai-test-msg").value = sampleText;
      const incoming = $("ai-test-msg").value.trim();
      if (!incoming) { $("ai-test-msg")?.focus(); return toast("Enter a test message first"); }
      syncAiConfigFromForm();
      syncLlmFromForm();
      const res = evaluateDmSandbox(incoming);
      const isGateHit = res.outcome === "blocked_optout" || res.outcome === "escalated";
      paintSandboxResult(incoming, res, isGateHit ? "Model skipped by safety check" : "Local rules");

      if (!isGateHit && (aiConfig.llm?.provider || "local") === "ollama") {
        const reqId = ++sandboxReqSeq;
        const draftRes = await requestProviderDraft({
          incoming,
          channel: aiConfig.channel,
          contextNote: "Interactive DM sandbox",
          baseReply: res.reply
        });
        if (reqId !== sandboxReqSeq) return;
        paintSandboxResult(
          incoming,
          {
            ...res,
            reason: draftRes.reason,
            reply: draftRes.reply
          },
          draftRes.ok ? draftRes.providerLabel : "Ollama offline · Local fallback"
        );
      }
    }

    $("ai-sandbox-form").addEventListener("submit", e => { e.preventDefault(); runTest(); });
    $("ai-try-price").addEventListener("click", () => runTest("Hi, what are your monthly pricing packages for reels?"));
    $("ai-try-stop").addEventListener("click", () => runTest("STOP messaging me please"));
    $("ai-try-esc").addEventListener("click", () => runTest("I am unhappy and want a refund from a manager"));
  }

  function getSafeMcpSettings() {
    const rawPath = String(mcpServerPath || "").trim().replace(/[\r\n]/g, "");
    const serverPath = rawPath || "backend/mcp-server.js";
    const rawId = String(mcpUserId || "").trim();
    const userId = /^\d+$/.test(rawId) && Number(rawId) >= 1 ? rawId : "1";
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
      "# 1. List all 14 local MCP tools over stdio",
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
        badge: "Local stdio · Works now",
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
        badge: "Local stdio · Works now",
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
        badge: "Local stdio · Works now",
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
        badge: "Codex local · ChatGPT needs HTTPS",
        badgeCls: "accent",
        target: "~/.codex/config.toml",
        desc: "Codex CLI connects locally over stdio right now. Web ChatGPT custom connectors require a hosted HTTPS backend once deployed.",
        snippet: codexToml,
        note: "Zero paid relay or OmniSocial subscription required for local Codex usage."
      },
      {
        id: "cli",
        filterLabel: "CLI / n8n / Make",
        title: "CLI / n8n / Make Webhooks",
        badge: "Local CLI & REST · Env vars only",
        badgeCls: "warn",
        target: "Shell · n8n HTTP node · Make module",
        desc: "Smoke-test the local MCP server from your terminal, or trigger draft posts from n8n and Make using environment variables.",
        snippet: cliAndWebhookSnippet,
        note: "Store OMNI_API_TOKEN in n8n or Make credentials. Never hardcode real tokens in workflow exports."
      }
    ];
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
      navigator.clipboard.writeText(text).then(done).catch(() => toast("Couldn't access clipboard — copy the snippet above"));
    } else {
      toast("Clipboard unavailable — select and copy the snippet above");
    }
  }

  function paintMcpCards() {
    const filterWrap = $("mcp-filter-bar");
    const grid = $("mcp-hub-cards");
    if (!grid) return;
    const clients = buildMcpClients();
    if (filterWrap) {
      filterWrap.querySelectorAll("[data-mcp-filter]").forEach(btn => {
        const on = (btn.dataset.mcpFilter || "all") === mcpFilter;
        btn.setAttribute("aria-pressed", String(on));
      });
    }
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
        <div class="mod-notice"><b>Built-in local MCP server:</b> OmniSocial runs directly against your local <code>backend/mcp-server.js</code> (14 stdio JSON-RPC tools) with zero paid subscription required. Local desktop agents connect right away; remote web agents need a hosted HTTPS backend. <b>Voice notes and audio call agents remain paused and on hold per owner request.</b></div>

        <div class="mod-card mb4">
          <div class="mod-card-head">
            <div>
              <h3>AI Agents, MCP &amp; CLI Hub</h3>
              <p class="hintline">Copy ready-to-paste snippets for your agent client using placeholder environment variables only</p>
            </div>
            <div class="row">
              <span class="mod-badge ok">Runs against local backend/mcp-server.js</span>
              <span class="mod-badge accent">$0 · No subscription required</span>
            </div>
          </div>

          <div class="mod-form-grid mcp-path-bar">
            <div>
              <label class="flabel" for="mcp-path-input">Local MCP script path</label>
              <input id="mcp-path-input" value="${escH(mcpServerPath)}" placeholder="backend/mcp-server.js" autocomplete="off" spellcheck="false">
            </div>
            <div>
              <label class="flabel" for="mcp-userid-input">OMNI_USER_ID (local account ID)</label>
              <input id="mcp-userid-input" value="${escH(mcpUserId)}" inputmode="numeric" placeholder="1" autocomplete="off">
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
            <summary>Built-in MCP tool catalog (14 stdio JSON-RPC tools in backend/mcp-server.js)</summary>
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
    const grid = document.querySelector("#s-dashboard .overview-grid");
    if (!grid) return;
    let card = $("overview-growth-card");
    if (!card) {
      card = document.createElement("section");
      card.id = "overview-growth-card";
      card.className = "workspace-surface workspace-rollup";
      card.setAttribute("aria-labelledby", "overview-growth-title");
      card.innerHTML = `
        <div class="workspace-surface-head">
          <div><h2 id="overview-growth-title">Growth &amp; audience workspace</h2><p>Jump into contacts, competitor benchmarks, sites, campaigns, or WhatsApp</p></div>
        </div>
        <div class="overview-growth-grid" id="overview-growth-grid"></div>
      `;
      card.addEventListener("click", e => {
        const btn = e.target.closest("[data-growth-open]");
        if (btn && typeof openSection === "function") openSection(btn.dataset.growthOpen);
      });
      grid.appendChild(card);
    }
    const readArr = k => { try { const v = JSON.parse(localStorage.getItem(k) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; } };
    const crm = readArr("sm-contacts");
    const comps = readArr("sm-competitors");
    const sites = window.OmniSites?.load ? window.OmniSites.load() : readArr("sm-sites");
    const siteLeads = sites.reduce((sum, p) => sum + (Array.isArray(p.pages) ? p.pages.reduce((s, pg) => s + (Number(pg.leads) || 0), 0) : 0), 0);
    const camps = readArr(CAMP_KEY);
    const pendingCamps = camps.filter(c => c.status === "pending_approval").length;
    const waThreads = readArr("sm-wa-local-threads");

    const tiles = [
      { sec: "contacts", title: "Contacts CRM", meta: crm.length ? `${crm.length} contact${crm.length === 1 ? "" : "s"}` : "No contacts yet" },
      { sec: "competitors", title: "Competitors", meta: comps.length ? `${comps.length} tracked` : "Review benchmarks" },
      { sec: "sites", title: "Sites & Funnels", meta: `${sites.length} project${sites.length === 1 ? "" : "s"} · ${siteLeads} lead${siteLeads === 1 ? "" : "s"}` },
      { sec: "campaigns", title: "Campaigns & AI", meta: pendingCamps ? `${pendingCamps} waiting for approval` : (camps.length ? `${camps.length} campaign${camps.length === 1 ? "" : "s"}` : "Draft ads & DM flows") },
      { sec: "whatsapp", title: "WhatsApp Inbox", meta: waThreads.length ? `${waThreads.length} local thread${waThreads.length === 1 ? "" : "s"}` : "Open shared inbox" }
    ];
    const mountEl = $("overview-growth-grid");
    if (mountEl) {
      mountEl.innerHTML = tiles.map(t =>
        `<button type="button" class="overview-growth-tile" data-growth-open="${t.sec}"><strong>${escH(t.title)}</strong><span>${escH(t.meta)}</span></button>`
      ).join("");
    }
  }

  function updateNavAndOverview() {
    const navCount = $("nav-campaigns");
    if (navCount) navCount.textContent = campaigns.length ? String(campaigns.length) : "";
    refreshOverviewGrowth();
  }

  function render() {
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
  window.OmniCampaigns = { load, render, checkSafetyGate, evaluateDmSandbox };
  render();
})();
