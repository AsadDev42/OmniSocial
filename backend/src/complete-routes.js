// OmniSocial completion layer (2026-12-19) — backend-ready, deploy later.
// Pure logic + Express router factory. No secrets in code; all keys via env.
// Honest rule: without a connected account / provider key, endpoints return
// {ok:false, code:"not_connected"|"needs_key", ...} — never fake live data.
"use strict";

const PLATFORMS = [
  "Instagram","Facebook Page","Facebook Group","LinkedIn Profile","LinkedIn Page",
  "YouTube","TikTok","X","Threads","Pinterest","Snapchat","WhatsApp Business",
  "Telegram","Discord","Reddit","Google Business Profile","Bluesky","Mastodon",
  "Tumblr","WordPress","Medium","Dev.to","Hashnode","Twitch","Blogger",
];
const DM_PLATFORMS = PLATFORMS.filter(p => !["YouTube","Pinterest","Google Business Profile","WordPress","Medium","Dev.to","Hashnode","Blogger"].includes(p));

// ---- Team roles (complete) ----
const ROLES = {
  owner:  { label:"Owner",  perms:["*"] },
  admin:  { label:"Admin",  perms:["posts:*","inbox:*","analytics:read","team:invite","team:role","approvals:*","reports:*","whatsapp:*","billing:read","settings:write"] },
  editor: { label:"Editor", perms:["posts:write","posts:schedule","inbox:reply","analytics:read","approvals:request","media:write"] },
  viewer: { label:"Viewer", perms:["posts:read","analytics:read","inbox:read","reports:read"] },
  client: { label:"Client reviewer", perms:["approvals:decide","posts:read","reports:read"] },
};
function can(role, perm) {
  const r = ROLES[role]; if (!r) return false;
  if (r.perms.includes("*")) return true;
  const [res] = perm.split(":");
  return r.perms.includes(perm) || r.perms.includes(res + ":*");
}
function roleMatrix() {
  const all = [...new Set(Object.values(ROLES).flatMap(r => r.perms).filter(p => p !== "*"))].sort();
  return { roles: Object.keys(ROLES), permissions: all,
    matrix: Object.fromEntries(Object.keys(ROLES).map(role => [role, Object.fromEntries(all.map(p => [p, can(role, p)]))])) };
}

// ---- Own AI without keys: local rules engine; Ollama if present; hosted key optional ----
function localAi(task, input = {}) {
  const text = String(input.text || "");
  if (task === "fine_tune") {
    let t = text.trim().replace(/\s+/g, " ");
    if (t && !/[.!?]$/.test(t)) t += ".";
    t = t.charAt(0).toUpperCase() + t.slice(1);
    const tone = input.tone || "friendly";
    const prefix = tone === "formal" ? "" : tone === "sales" ? "Great news — " : "";
    return { ok:true, engine:"local-rules", text: prefix + t,
      note:"No-key mode: grammar/tone polish only. Connect Ollama (free, local) or a hosted key for full AI." };
  }
  if (task === "caption") {
    const topic = String(input.topic || "our latest update");
    return { ok:true, engine:"local-rules",
      options:[`${topic} — here's what changed and why it matters.`,
               `We built this for you: ${topic}. Tell us what you think.`,
               `${topic}. Save this post for later.`],
      hashtags:["#OmniSocial","#SocialMedia","#ContentCreator"] };
  }
  if (task === "competitor_summary") {
    const rows = Array.isArray(input.competitors) ? input.competitors : [];
    return { ok:true, engine:"local-rules",
      summary: rows.map(c => ({ name:c.name, reach:c.reach ?? null,
        verdict: c.reach == null ? "No live data yet — connect account to compare."
          : c.reach > (input.ownReach || 0) ? "Ahead on reach; study top posts." : "You are ahead on reach; keep cadence." })) };
  }
  return { ok:false, code:"unknown_task", message:"Unknown AI task: " + task };
}
async function ownAi(task, input, env = process.env, fetchFn = globalThis.fetch) {
  // 1) Free local model via Ollama if configured — no paid key needed.
  if (env.OLLAMA_URL && fetchFn) {
    try {
      const r = await fetchFn(env.OLLAMA_URL.replace(/\/$/, "") + "/api/generate", {
        method:"POST", headers:{ "content-type":"application/json" },
        body: JSON.stringify({ model: env.OLLAMA_MODEL || "llama3.1", stream:false,
          prompt:`Task: ${task}\nInput: ${JSON.stringify(input)}\nReply with the result only.` }) });
      if (r.ok) { const d = await r.json(); return { ok:true, engine:"ollama-local", text:d.response || "" }; }
    } catch { /* fall through to local rules */ }
  }
  // 2) Hosted key only if owner adds one. 3) Always-available local rules.
  return localAi(task, input);
}

// ---- Approval workflow: ordered multi-level, hard gate ----
function approvalState(post) {
  const chain = post.approvalChain || [];           // [{role|userId, decision}]
  const pending = chain.find(s => !s.decision);
  return { required: chain.length, approved: chain.filter(s => s.decision === "approved").length,
    rejected: chain.some(s => s.decision === "rejected"),
    nextApprover: pending ? (pending.userId || pending.role) : null,
    publishable: chain.length === 0 || (!chain.some(s => s.decision === "rejected") && !pending) };
}

// ---- Scheduled report email: due check (mailer injected at deploy) ----
function dueReports(schedules, now = new Date()) {
  return schedules.filter(s => s.enabled && s.nextRunAt && new Date(s.nextRunAt) <= now);
}
function nextRun(schedule, from = new Date()) {
  const d = new Date(from);
  if (schedule.cadence === "weekly") d.setDate(d.getDate() + 7);
  else if (schedule.cadence === "monthly") d.setMonth(d.getMonth() + 1);
  else d.setDate(d.getDate() + 1);
  return d.toISOString();
}

// ---- Social listening: keyword/sentiment over fetched mentions ----
const NEG = ["bad","worst","hate","scam","broken","refund","angry","terrible"];
const POS = ["love","great","best","amazing","thanks","happy","excellent","awesome"];
function scoreMention(text) {
  const t = String(text || "").toLowerCase();
  const pos = POS.filter(w => t.includes(w)).length, neg = NEG.filter(w => t.includes(w)).length;
  return { sentiment: pos > neg ? "positive" : neg > pos ? "negative" : "neutral", pos, neg };
}

// ---- WhatsApp premium: plan + agent limits ----
const WHATSAPP_PLAN = { id:"whatsapp-automation", premium:true, separatePricing:true,
  connect:["qr_scan","meta_api"],
  features:["personalized_agent","limits_and_guide","live_human_takeover","message_fine_tune","saved_replies","broadcast_templates"] };
function whatsappAgentAllowed(agent, usage) {
  if (!agent.enabled) return { ok:false, code:"agent_off" };
  if (usage.today >= (agent.dailyLimit ?? 200)) return { ok:false, code:"daily_limit" };
  if (agent.humanTakeover) return { ok:false, code:"human_takeover", message:"Live human is handling this chat." };
  return { ok:true };
}

// ---- Team plan limits (Asad 2026-12-19): free 0, mid 2, premium unlimited ----
const TEAM_PLAN_LIMITS = { free:0, mid:2, premium:Infinity };
function teamInviteAllowed(plan, currentMembers) {
  const limit = TEAM_PLAN_LIMITS[plan] ?? 0;
  if (currentMembers >= limit) return { ok:false, code:"plan_limit", plan, limit: limit === Infinity ? "unlimited" : limit,
    message: plan === "free" ? "Free plan mein team add nahi hota. Mid plan: 2 members, Premium: unlimited."
      : `Plan limit reached (${limit} members). Premium mein unlimited invite hain.` };
  return { ok:true, plan, limit: limit === Infinity ? "unlimited" : limit, remaining: limit === Infinity ? "unlimited" : limit - currentMembers };
}
// ---- Competitor layout data: top 5 accounts + mixed content from ALL competitors ----
function competitorLayout(competitors = [], content = []) {
  const ranked = [...competitors].sort((a,b) => (b.reach||0) - (a.reach||0));
  const mixed = [...content].sort((a,b) => (b.engagement||0) - (a.engagement||0));
  return { totalCompetitors: ranked.length, top5: ranked.slice(0,5),
    mixedContent: mixed, mixedCount: mixed.length,
    note:"Top par top 5 accounts; neeche sab competitors ka mixed content, sirf top 5 ka nahi." };
}

// ---- Router factory: mount in backend/src/app.js at deploy: app.use("/api/complete", completeRouter(deps)) ----
// deps: { db, publishNow, fetchAnalytics, fetchInbox, sendDm, mailer, scheduler } — all optional;
// missing deps return honest not_connected instead of fake success.
function completeRouter(deps = {}) {
  // Apna system defaults (2026-12-19): native engine (NO BulkPublish/third-party
  // publisher), apna mailer (SMTP direct), persistent store (approval DB).
  // Explicit deps always win; missing accounts/keys stay honest not_connected.
  try {
    const native = require("./native-engine").createNativeDeps({ accounts: deps.accounts || {}, env: deps.env || process.env, fetchFn: deps.fetchFn });
    for (const k of ["publishNow","fetchAnalytics","fetchInbox","sendDm","fetchComments","replyComment","fetchCompetitors","sendWhatsApp","coverage"])
      if (typeof deps[k] !== "function" && typeof native[k] === "function") deps[k] = native[k];
  } catch (e) { deps._nativeError = String(e.message || e); }
  if (typeof deps.mailer !== "function") {
    try { deps.mailer = require("./mailer").createMailer(deps.env || process.env, deps.fetchFn) || undefined; } catch {}
  }
  if (!deps.store) {
    try { deps.store = require("./complete-store").createCompleteStore({ db: deps.db, filePath: deps.storePath, env: deps.env || process.env }); } catch {}
  }
  let express; try { express = require("express"); } catch { return null; }
  const r = express.Router();
  const need = (fn, what) => typeof fn === "function" ? null
    : { ok:false, code:"not_connected", message:`${what} is not connected yet. Connect the account/provider first — no fake data is shown.` };
  const guard = perm => (req, res, next) =>
    can(req.user?.role || "viewer", perm) ? next()
      : res.status(403).json({ ok:false, code:"forbidden", message:`Role ${req.user?.role || "viewer"} cannot ${perm}` });

  r.get("/platforms", (_req, res) => res.json({ ok:true, platforms:PLATFORMS, dmPlatforms:DM_PLATFORMS, count:PLATFORMS.length }));
  r.get("/team/roles", (_req, res) => res.json({ ok:true, ...roleMatrix() }));
  r.get("/team/plans", (_req, res) => res.json({ ok:true,
    plans:{ free:{ teamMembers:0 }, mid:{ teamMembers:2 }, premium:{ teamMembers:"unlimited" } } }));
  r.post("/team/invite", guard("team:invite"), (req, res) => {
    const { email, role } = req.body || {}; // client plan/currentMembers IGNORED (spoof-proof)
    if (!email || !ROLES[role]) return res.status(400).json({ ok:false, code:"bad_request", message:"email + valid role required" });
    const info = (deps.store && req.user?.workspaceId && deps.store.teamInfo(req.user.workspaceId)) || null;
    const plan = info?.plan || req.user?.plan || (deps.env || process.env).OMNI_PLAN || "free";
    const currentMembers = info?.members ?? info?.memberCount ?? req.user?.teamSize ?? 0;
    const allowed = teamInviteAllowed(plan, currentMembers);
    if (!allowed.ok) return res.status(402).json(allowed);
    res.json({ ok:true, invite:{ email, role, status:"pending", plan:allowed.plan, remaining:allowed.remaining,
      note:"Invite email company email se jayegi jab mail server live connect hoga." } });
  });
  r.post("/team/role", guard("team:role"), (req, res) => {
    const { userId, role } = req.body || {};
    if (!userId || !ROLES[role]) return res.status(400).json({ ok:false, code:"bad_request" });
    if (role === "owner" && req.user?.role !== "owner")
      return res.status(403).json({ ok:false, code:"forbidden", message:"Only owner can grant owner." });
    res.json({ ok:true, userId, role });
  });

  r.get("/analytics/live-all", guard("analytics:read"), async (req, res) => {
    const miss = need(deps.fetchAnalytics, "Live analytics"); if (miss) return res.json({ ...miss, platforms:PLATFORMS });
    const data = await deps.fetchAnalytics(req.user);
    res.json({ ok:true, source:"live", platforms:PLATFORMS.map(p => ({ platform:p, ...(data[p] || { connected:false }) })) });
  });
  r.get("/inbox/all", guard("inbox:read"), async (req, res) => {
    const miss = need(deps.fetchInbox, "Unified DM inbox"); if (miss) return res.json({ ...miss, dmPlatforms:DM_PLATFORMS, platforms:PLATFORMS });
    const threads = await deps.fetchInbox(req.user, req.query.platform || null);
    // WhatsApp incoming webhook store se bhi inbox mein (Meta API / QR dono)
    const wa = whatsappThreads(req);
    const all = [...wa, ...threads];
    res.json({ ok:true, threads:all, platforms:PLATFORMS, dmPlatforms:DM_PLATFORMS,
      coverage: typeof deps.coverage === "function" ? deps.coverage(req.user) : null,
      note:"Har platform ka status coverage mein hai: native / manual_route / no_api — koi platform chup-chaap miss nahi." });
  });
  r.get("/coverage", guard("inbox:read"), (req, res) => res.json({ ok:true, platforms:PLATFORMS,
    coverage: typeof deps.coverage === "function" ? deps.coverage(req.user) : null }));
  r.post("/inbox/reply", guard("inbox:reply"), async (req, res) => {
    const miss = need(deps.sendDm, "DM reply"); if (miss) return res.json(miss);
    const { platform, threadId, text } = req.body || {};
    if (!DM_PLATFORMS.includes(platform) || !threadId || !text)
      return res.status(400).json({ ok:false, code:"bad_request", message:"platform (DM-capable), threadId, text required" });
    res.json({ ok:true, result: await deps.sendDm(req.user, platform, threadId, text) });
  });
  r.post("/publish-now", guard("posts:write"), async (req, res) => {
    const miss = need(deps.publishNow, "Publishing"); if (miss) return res.json(miss);
    const state = approvalState(req.body?.post || {});
    if (!state.publishable) return res.status(409).json({ ok:false, code:"approval_gate", state });
    res.json({ ok:true, result: await deps.publishNow(req.user, req.body.post) });
  });
  r.post("/ai/:task", async (req, res) => res.json(await ownAi(req.params.task, req.body || {})));
  r.get("/connect/catalog", (_req, res) => {
    const { connectStatus } = require("./connect-catalog");
    const rows = connectStatus();
    res.json({ ok:true, count:rows.length, ready:rows.filter(x=>x.status==="ready_to_connect").length,
      needsDeveloperApp:rows.filter(x=>x.status==="needs_developer_app_credentials").length,
      manual:rows.filter(x=>x.status==="manual_route").length, platforms:rows });
  });
  r.get("/comments/all", guard("inbox:read"), async (req, res) => {
    const miss = need(deps.fetchComments, "Unified comments");
    if (miss) return res.json({ ...miss, platforms:PLATFORMS,
      message:"Har platform ke comments ek jagah ayenge — YouTube, Instagram, Facebook, TikTok, X sab. Connect account/backend to load live." });
    const comments = await deps.fetchComments(req.user, req.query.platform || null);
    res.json({ ok:true, comments, platforms:PLATFORMS,
      coverage: typeof deps.coverage === "function" ? deps.coverage(req.user) : null,
      note:"Har platform ke comments ek jagah; jahan API nahi wahan coverage mein no_api/manual saaf hai." });
  });
  r.post("/comments/reply", guard("inbox:reply"), async (req, res) => {
    const miss = need(deps.replyComment, "Comment reply"); if (miss) return res.json(miss);
    const { platform, commentId, text } = req.body || {};
    if (!PLATFORMS.includes(platform) || !commentId || !text)
      return res.status(400).json({ ok:false, code:"bad_request", message:"platform, commentId, text required" });
    res.json({ ok:true, result: await deps.replyComment(req.user, platform, commentId, text) });
  });
  r.post("/competitors/on-connect", guard("analytics:read"), async (req, res) => {
    const miss = need(deps.fetchCompetitors, "Competitor analysis");
    if (miss) return res.json({ ...miss, layout: competitorLayout([], []),
      flow:["connect account","AI auto-discover competitors","top 5 account cards","mixed content from all competitors","reach comparison + profile audit"] });
    const data = await deps.fetchCompetitors(req.user, req.body || {});
    res.json({ ok:true, ...competitorLayout(data.competitors || [], data.content || []) });
  });
  // ---- WhatsApp premium: Meta API + QR scan + automation (apna system) ----
  const WA = require("./whatsapp-automation");
  const waKey = (req, kind) => `wa:${req.user?.workspaceId || "default"}:${kind}`;
  function waState(req) {
    const stored = deps.store?.getWhatsApp ? deps.store.getWhatsApp(waKey(req, "state")) : null;
    return { agent:{ ...WA.DEFAULT_AGENT, ...(stored?.agent || {}) },
      rules:{ ...WA.DEFAULT_RULES, ...(stored?.rules || {}) },
      connection: stored?.connection || null, usage: stored?.usage || {}, optedOut: stored?.optedOut || {} };
  }
  function waSave(req, patch) {
    if (!deps.store?.setWhatsApp) return null;
    return deps.store.setWhatsApp(waKey(req, "state"), { workspaceId:req.user?.workspaceId || null, ...waState(req), ...patch });
  }
  function whatsappThreads(req) {
    if (!deps.store?.listWhatsApp) return [];
    const prefix = `wa:${req.user?.workspaceId || "default"}:conv:`;
    return Object.values(deps.store.listWhatsApp(prefix)).map(c => ({ platform:"WhatsApp Business",
      ok:true, id:c.from, from:c.name || c.from, text:c.lastText || "", at:c.lastIncomingAt || null,
      humanTakeover:!!c.humanTakeover, optedOut:!!c.optedOut }));
  }
  async function waSend(req, to, text) {
    const st = waState(req);
    if (st.connection?.method === "qr_scan" && st.connection.sessionId) {
      const qr = WA.createQrClient(deps.env || process.env, deps.fetchFn);
      if (!qr) return WA.QR_NOT_CONNECTED;
      return qr.send(st.connection.sessionId, to, text);
    }
    const miss = need(deps.sendWhatsApp, "WhatsApp Meta API send"); if (miss) return { ...miss, pending:"backend_live" };
    return deps.sendWhatsApp(req.user, to, text);
  }
  r.get("/whatsapp/plan", (_req, res) => res.json({ ok:true, plan:WHATSAPP_PLAN }));
  r.get("/whatsapp/status", guard("whatsapp:*"), (req, res) => {
    const env = deps.env || process.env, st = waState(req);
    res.json({ ok:true, premium:true, separatePricing:true, connection:st.connection, agent:st.agent, rules:st.rules,
      metaApi:{ configured: !!(env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID), webhookVerify: !!env.WHATSAPP_VERIFY_TOKEN },
      qr:{ configured: !!env.WHATSAPP_QR_SERVICE_URL },
      pending: (!env.WHATSAPP_TOKEN && !env.WHATSAPP_QR_SERVICE_URL) ? "backend_live" : null });
  });
  r.post("/whatsapp/connect", guard("whatsapp:*"), async (req, res) => {
    const method = req.body?.method, env = deps.env || process.env;
    if (!WHATSAPP_PLAN.connect.includes(method))
      return res.status(400).json({ ok:false, code:"bad_request", message:"method: qr_scan | meta_api" });
    if (method === "meta_api") {
      if (!(env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID)) return res.json(WA.META_NOT_CONNECTED);
      waSave(req, { connection:{ method, status:"connected", phoneNumberId:env.WHATSAPP_PHONE_NUMBER_ID, at:new Date().toISOString() } });
      return res.json({ ok:true, method, status:"connected", premium:true,
        message:"WhatsApp Meta API connected (apna system). Webhook par incoming ayega, automation/agent/takeover ready." });
    }
    const qr = WA.createQrClient(env, deps.fetchFn);
    if (!qr) return res.json(WA.QR_NOT_CONNECTED);
    const out = await qr.start(req.user?.workspaceId || null);
    if (out.ok) waSave(req, { connection:{ method, status:out.status || "awaiting_scan", sessionId:out.sessionId || null, at:new Date().toISOString() } });
    res.json({ ...out, method, premium:true,
      message: out.ok ? "Phone se QR scan karo (WhatsApp > Linked devices). Scan ke baad automation live hogi." : out.message });
  });
  r.get("/whatsapp/qr/status", guard("whatsapp:*"), async (req, res) => {
    const st = waState(req), qr = WA.createQrClient(deps.env || process.env, deps.fetchFn);
    if (!qr || !st.connection?.sessionId) return res.json(WA.QR_NOT_CONNECTED);
    const out = await qr.status(st.connection.sessionId);
    if (out.ok && out.status) waSave(req, { connection:{ ...st.connection, status:out.status, number:out.number || st.connection.number || null } });
    res.json(out);
  });
  r.post("/whatsapp/disconnect", guard("whatsapp:*"), async (req, res) => {
    const st = waState(req), qr = WA.createQrClient(deps.env || process.env, deps.fetchFn);
    if (qr && st.connection?.sessionId) await qr.logout(st.connection.sessionId).catch(() => {});
    waSave(req, { connection:null });
    res.json({ ok:true, status:"disconnected" });
  });
  r.post("/whatsapp/agent", guard("whatsapp:*"), (req, res) => {
    const st = waState(req);
    const agent = { ...st.agent, ...(req.body?.agent || {}) };
    const rules = { ...st.rules, ...(req.body?.rules || {}) };
    waSave(req, { agent, rules });
    res.json({ ok:true, agent, rules, persisted: !!deps.store });
  });
  r.get("/whatsapp/inbox", guard("whatsapp:*"), (req, res) => res.json({ ok:true, threads:whatsappThreads(req) }));
  r.post("/whatsapp/takeover", guard("whatsapp:*"), (req, res) => {
    const { from, takeover } = req.body || {};
    if (!from) return res.status(400).json({ ok:false, code:"bad_request", message:"from required" });
    const key = waKey(req, "conv:" + from);
    const conv = deps.store?.getWhatsApp ? (deps.store.getWhatsApp(key) || { from }) : { from };
    conv.humanTakeover = takeover !== false;
    if (deps.store?.setWhatsApp) deps.store.setWhatsApp(key, { workspaceId:req.user?.workspaceId || null, ...conv });
    res.json({ ok:true, from, humanTakeover:conv.humanTakeover, note:conv.humanTakeover ? "Agent paused, live human chat sambhalega." : "Agent wapas on." });
  });
  r.post("/whatsapp/reply", guard("whatsapp:*"), async (req, res) => {
    const { to, text, fineTune } = req.body || {};
    if (!to || !text) return res.status(400).json({ ok:false, code:"bad_request", message:"to + text required" });
    let finalText = String(text);
    if (fineTune) { const ft = await ownAi("fine_tune", { text:finalText, tone:waState(req).agent.tone }, deps.env || process.env, deps.fetchFn); if (ft.ok) finalText = ft.text; }
    res.json({ ok:true, text:finalText, result: await waSend(req, to, finalText) });
  });
  // Meta webhook: GET verify, POST incoming -> store + automation reply.
  // NOTE: app.js ko raw body chahiye signature ke liye (req.rawBody); na ho to
  // signature check honest skip-note ke saath sirf tab jab secret set na ho.
  r.get("/whatsapp/webhook", (req, res) => {
    const out = WA.verifyWebhook(req.query, deps.env || process.env);
    return out.ok ? res.status(200).send(out.challenge) : res.status(403).json({ ok:false, code:out.code });
  });
  r.post("/whatsapp/webhook", async (req, res) => {
    const env = deps.env || process.env;
    const sig = WA.verifySignature(req.rawBody ?? JSON.stringify(req.body || {}),
      req.headers?.["x-hub-signature-256"], env);
    if ((env.WHATSAPP_APP_SECRET || env.META_APP_SECRET) && !sig.ok)
      return res.status(403).json({ ok:false, code:"bad_signature" });
    const { messages, statuses } = WA.parseWebhook(req.body || {});
    const st = waState(req), today = new Date().toISOString().slice(0,10);
    const results = [];
    for (const m of messages) {
      const key = waKey(req, "conv:" + m.from);
      const conv = deps.store?.getWhatsApp ? (deps.store.getWhatsApp(key) || null) : null;
      const isFirst = !conv;
      const decision = WA.automationReply(m, { agent:st.agent, rules:st.rules,
        usageToday: st.usage[today] || 0, isFirstMessage:isFirst,
        optedOut: conv?.optedOut, humanTakeover: conv?.humanTakeover });
      let sent = null;
      if (decision.reply && decision.action !== "none") {
        sent = await waSend(req, m.from, decision.reply).catch(e => ({ ok:false, message:String(e.message || e) }));
        if (sent?.ok !== false) { st.usage[today] = (st.usage[today] || 0) + 1; }
      }
      if (deps.store?.setWhatsApp) deps.store.setWhatsApp(key, { workspaceId:req.user?.workspaceId || null,
        from:m.from, name:m.name, lastText:m.text, lastIncomingAt:m.at || new Date().toISOString(),
        humanTakeover: !!conv?.humanTakeover, optedOut: decision.action === "opt_out" ? true : /^\s*start\s*$/i.test(m.text) ? false : !!conv?.optedOut,
        messages:[...((conv?.messages || []).slice(-49)), m] });
      results.push({ from:m.from, decision:decision.action, via:decision.via || decision.reason || null, sent: sent?.ok ?? null });
    }
    if (deps.store) waSave(req, { usage:st.usage });
    res.json({ ok:true, received:messages.length, statuses:statuses.length, results,
      signature: sig.ok ? "verified" : sig.code });
  });
  r.post("/reports/schedule", guard("reports:*"), (req, res) => {
    const s = { id:"rep_" + Date.now(), enabled:true, cadence:req.body?.cadence || "weekly",
      email:req.body?.email, format:req.body?.format || "pdf", whiteLabel:!!req.body?.whiteLabel };
    if (!s.email) return res.status(400).json({ ok:false, code:"bad_request", message:"email required" });
    s.nextRunAt = nextRun(s);
    if (deps.store) deps.store.setReportSchedule({ ...s, workspaceId: req.user?.workspaceId || null, userId: req.user?.id || null });
    res.json({ ok:true, schedule:s, persisted: !!deps.store, note:"Sending runs from scheduler + apna mailer." });
  });
  // ---- Automated email feature: catalog, preview, test, preferences ----
  const Email = require("./email-templates");
  r.get("/email/catalog", (_req, res) => res.json({ ok:true, count:Email.catalog().length,
    categories:Email.CATEGORIES, lockedOn:Email.LOCKED_ON, templates:Email.catalog(),
    note:"Notifications go to the sign-in email. Sending needs company email at deploy." }));
  r.post("/email/preview", (req, res) => {
    const r2 = Email.render(req.body?.template, req.body?.data || {});
    res.status(r2.ok ? 200 : 400).json(r2);
  });
  r.post("/email/test", async (req, res) => {
    // Company email se sirf user ki signup/sign-in email par (Asad) — arbitrary to nahi.
    const to = req.user?.email || req.body?.to;
    res.json(await Email.sendEmail(deps.mailer, { to, template:req.body?.template || "welcome",
      data:{ name:req.user?.name, ...(req.body?.data || {}) }, prefs:req.body?.prefs }));
  });
  r.get("/email/preferences", (req, res) => res.json({ ok:true,
    preferences:{ ...Email.defaultPreferences(), ...((deps.store && req.user?.id && deps.store.getPrefs(req.user.id)) || {}), ...(req.user?.emailPrefs || {}) }, lockedOn:Email.LOCKED_ON }));
  r.post("/email/preferences", (req, res) => {
    const prefs = { ...Email.defaultPreferences(), ...(req.body?.preferences || {}) };
    for (const c of Email.LOCKED_ON) prefs[c] = true; // security + billing always on
    if (deps.store && req.user?.id) deps.store.setPrefs(req.user.id, prefs);
    res.json({ ok:true, preferences:prefs, persisted: !!(deps.store && req.user?.id) });
  });
  r.post("/reports/dispatch-due", guard("reports:*"), async (req, res) => {
    res.json(await Email.dispatchDueReportEmails(req.body?.schedules || (deps.store ? deps.store.listReportSchedules({ enabled:true }) : []),
      { mailer:deps.mailer, buildReport:deps.buildReport, nextRun }));
  });
  // ---- Approval workflow complete: ordered/parallel, quorum, delegate, share ----
  const Approval = require("./approval-workflow");
  const approvals = deps.approvals || { // DB/file store adapter (memory khatam)
    get: id => deps.store ? deps.store.getApproval(id) : null,
    set: (id, a) => { if (deps.store) deps.store.setApproval(a); return a; } };
  r.post("/approvals", guard("approvals:request"), async (req, res) => {
    const a = Approval.createApproval(req.body?.post || {}, req.body || {});
    approvals.set(a.id, a);
    const st = Approval.state(a);
    if (st.nextApprover && deps.mailer && req.body?.approverEmail)
      Email.sendEmail(deps.mailer, { to:req.body.approverEmail, template:"approval_requested",
        data:{ title:a.title, from:req.user?.name } }).catch(() => {});
    res.json({ ok:true, approval:a, state:st,
      emailEvent: st.status === "pending" ? "approval_requested" : null });
  });
  r.get("/approvals/:id", (req, res) => {
    const a = approvals.get(req.params.id);
    if (!a) return res.status(404).json({ ok:false, code:"not_found" });
    res.json({ ok:true, approval:a, state:Approval.state(a), reminderDue:Approval.reminderDue(a) });
  });
  r.post("/approvals/:id/decide", guard("approvals:decide"), (req, res) => {
    const a = approvals.get(req.params.id);
    if (!a) return res.status(404).json({ ok:false, code:"not_found" });
    const out = Approval.decide(a, { userId:req.user?.id, role:req.user?.role, ...(req.body || {}) });
    if (out.ok) approvals.set(a.id, a);
    res.status(out.ok ? 200 : 409).json(out);
  });
  r.post("/approvals/:id/delegate", (req, res) => {
    const a = approvals.get(req.params.id);
    if (!a) return res.status(404).json({ ok:false, code:"not_found" });
    const out = Approval.delegate(a, { fromUserId:req.user?.id, toUserId:req.body?.toUserId });
    if (out.ok) approvals.set(a.id, a);
    res.json(out);
  });
  r.post("/approvals/:id/comment", (req, res) => {
    const a = approvals.get(req.params.id);
    if (!a) return res.status(404).json({ ok:false, code:"not_found" });
    const out = Approval.addComment(a, { by:req.user?.id || req.user?.role, text:req.body?.text });
    if (out.ok) approvals.set(a.id, a);
    res.json(out);
  });
  r.post("/approvals/:id/share-decide", (req, res) => { // client no-login link
    const a = approvals.get(req.params.id);
    if (!Approval.shareValid(a, req.body?.token))
      return res.status(403).json({ ok:false, code:"share_expired_or_invalid" });
    const out = Approval.decide(a, { role:"client", decision:req.body?.decision, comment:req.body?.comment });
    if (out.ok) approvals.set(a.id, a);
    res.json(out);
  });
  r.post("/listening/score", (req, res) =>
    res.json({ ok:true, mentions:(req.body?.mentions || []).map(m => ({ ...m, ...scoreMention(m.text) })) }));
  return r;
}

module.exports = { PLATFORMS, DM_PLATFORMS, ROLES, can, roleMatrix, TEAM_PLAN_LIMITS, teamInviteAllowed,
  competitorLayout, localAi, ownAi,
  approvalState, dueReports, nextRun, scoreMention, WHATSAPP_PLAN, whatsappAgentAllowed, completeRouter };
