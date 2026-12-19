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
      note:"Email send uses mailer at deploy (SMTP/Resend env)." } });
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
    const miss = need(deps.fetchInbox, "Unified DM inbox"); if (miss) return res.json({ ...miss, dmPlatforms:DM_PLATFORMS });
    res.json({ ok:true, threads: await deps.fetchInbox(req.user, req.query.platform || null) });
  });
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
    res.json({ ok:true, comments: await deps.fetchComments(req.user, req.query.platform || null) });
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
  r.get("/whatsapp/plan", (_req, res) => res.json({ ok:true, plan:WHATSAPP_PLAN }));
  r.post("/whatsapp/connect", guard("whatsapp:*"), (req, res) => {
    const method = req.body?.method;
    if (!WHATSAPP_PLAN.connect.includes(method))
      return res.status(400).json({ ok:false, code:"bad_request", message:"method: qr_scan | meta_api" });
    const env = deps.env || process.env;
    if (method === "meta_api" && env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID)
      return res.json({ ok:true, method, status:"connected", premium:true,
        message:"WhatsApp Meta API connected (apna system). Agent, limits, human takeover ready." });
    res.json({ ok:false, code:"needs_provider", method,
      message: method === "qr_scan" ? "QR session starts from whatsapp-tool service at deploy."
                                     : "Meta API needs WHATSAPP_TOKEN + WHATSAPP_PHONE_NUMBER_ID env at deploy." });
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
    note:"Notifications go to the sign-in email. Sending needs SMTP/Resend mailer at deploy." }));
  r.post("/email/preview", (req, res) => {
    const r2 = Email.render(req.body?.template, req.body?.data || {});
    res.status(r2.ok ? 200 : 400).json(r2);
  });
  r.post("/email/test", async (req, res) => {
    const to = req.body?.to || req.user?.email;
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
