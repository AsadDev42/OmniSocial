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
// Dawa sach (chunk B): DM_PLATFORMS sirf woh 9 hain jahan native engine asal
// mein DM bhej sakta hai (coverage dmSend="native"). Purani list 17 ka dawa
// karti thi — LinkedIn/TikTok/Threads/Snapchat/Facebook Group/Tumblr/Twitch
// par DM API hai hi nahi. Test coverage se cross-check karta hai.
// INBOX_PLATFORMS = 8 jahan inbox fetch hota hai; WhatsApp inbox webhook/QR
// store se ata hai (coverage inbox="webhook_only"), fetch se nahi.
const DM_PLATFORMS = ["Instagram","Facebook Page","WhatsApp Business","X","Telegram","Discord","Reddit","Bluesky","Mastodon"];
const INBOX_PLATFORMS = ["Instagram","Facebook Page","X","Telegram","Discord","Reddit","Bluesky","Mastodon"];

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
      const parsed = new URL(String(env.OLLAMA_URL).trim());
      if (["http:", "https:"].includes(parsed.protocol) && !parsed.username && !parsed.password) {
        const init = {
          method:"POST", redirect:"error", headers:{ "content-type":"application/json" },
          body: JSON.stringify({ model: env.OLLAMA_MODEL || "llama3.1", stream:false,
            prompt:`Task: ${task}\nInput: ${JSON.stringify(input)}\nReply with the result only.` }),
        };
        if (typeof AbortSignal !== "undefined" && AbortSignal.timeout) {
          try { init.signal = AbortSignal.timeout(Number(env.OLLAMA_TIMEOUT_MS) || 15000); } catch {}
        }
        const r = await fetchFn(parsed.origin + parsed.pathname.replace(/\/$/, "") + "/api/generate", init);
        if (r.ok) { const d = await r.json(); return { ok:true, engine:"ollama-local", text:d.response || "" }; }
      }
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
    message: plan === "free" ? "The Free plan cannot add team members. Mid plan: 2 members, Premium: unlimited."
      : `Plan limit reached (${limit} members). Premium allows unlimited invites.` };
  return { ok:true, plan, limit: limit === Infinity ? "unlimited" : limit, remaining: limit === Infinity ? "unlimited" : limit - currentMembers };
}
// ---- Coverage summary: dawa numbers coverage rows se bante hain, hardcode nahi ----
function coverageSummary(rows = []) {
  const count = field => rows.reduce((m, r) => (m[r[field]] = (m[r[field]] || 0) + 1, m), {});
  const publish = count("publish"), analytics = count("analytics"), inbox = count("inbox"),
    dmSend = count("dmSend"), comments = count("comments"), commentReply = count("commentReply");
  const partial = rows.filter(r => r.analyticsPartial).length;
  const connected = rows.filter(r => r.connected).length;
  const claim = `${rows.length} platforms listed. Publish: ${publish.native || 0} native, ` +
    `${publish.manual_route || 0} manual_route, ${publish.unsupported || 0} unsupported. ` +
    `Analytics live fetch: ${analytics.live || 0} (${partial} partial, no follower metrics), ` +
    `${analytics.manual_route || 0} manual_route, ${analytics.unsupported || 0} unsupported. ` +
    `DM send: ${dmSend.native || 0} native. Inbox fetch: ${inbox.native || 0} native` +
    `${inbox.webhook_only ? `, ${inbox.webhook_only} webhook_only (WhatsApp)` : ""}. ` +
    `Comments: ${comments.native || 0} native, reply ${commentReply.native || 0} native. ` +
    `Connected now: ${connected}.`;
  return { platforms: rows.length, publish, analytics, analyticsPartial: partial,
    inbox, dmSend, comments, commentReply, connected, claim };
}

// ---- Team invite gate: order lazmi hai — pehle login, phir role, phir plan
// limit, us ke baad hi input validation / invite. Limit pehle check hota hai
// taake free-plan user ko ghalat email par 400 ki jagah asal wajah (402) mile,
// aur bina login ke koi invite na bane (401, role ka 403 nahi). ----
function teamInviteGate({ user, plan, currentMembers } = {}) {
  if (!user || !(user.id || user.email))
    return { ok:false, status:401, code:"login_required",
      message:"Log in first to invite team members." };
  if (!can(user.role || "viewer", "team:invite"))
    return { ok:false, status:403, code:"forbidden",
      message:`Role ${user.role || "viewer"} cannot team:invite` };
  const allowed = teamInviteAllowed(plan, currentMembers);
  if (!allowed.ok) return { ...allowed, status:402 };
  return { ...allowed, status:200 };
}

// ---- Onboarding ek-click list: har step, asal action, aur sach ke kaunsi
// platform ek-click hai, kaunsi paste-token, kaunsi developer-app pehle. ----
function onboardingChecklist({ user = {}, coverage = [], catalog = null, plan = "free",
    teamMembers = 0, state = {} } = {}) {
  const rows = catalog || require("./connect-catalog").connectStatus();
  const byMode = mode => rows.filter(r => r.connectMode === mode).map(r => r.platform);
  const oneClickPlatforms = byMode("one_click_oauth");
  const oneStepPlatforms = rows.filter(r => r.oneStep).map(r => r.platform);
  const pasteTokenPlatforms = byMode("paste_token");
  const needsDeveloperApp = byMode("developer_app_first");
  const manualRoutePlatforms = byMode("manual_route");
  const connected = coverage.filter(c => c.connected).map(c => c.platform);
  const invite = teamInviteAllowed(plan, teamMembers);
  const steps = [
    { id:"verify_email", label:"Verify your email", done: user.emailVerified === true,
      action:{ method:"POST", path:"/api/auth/resend-verify" }, oneClick:true },
    { id:"connect_first_account", label:"Connect your first account",
      done: connected.length > 0, connected,
      action:{ method:"GET", path:"/api/complete/connect/catalog" },
      oneClick: oneClickPlatforms.length > 0, oneClickPlatforms, pasteTokenPlatforms,
      needsDeveloperApp, manualRoutePlatforms,
      note:"Only oneClickPlatforms connect in one click. Paste-token platforms take one extra step, developer-app platforms need an app and review first, and manual platforms cannot connect through an API." },
    { id:"invite_team", label:"Invite a team member",
      done: state.teamInvited === true || teamMembers > 1,
      action:{ method:"POST", path:"/api/complete/team/invite" },
      loginRequired:true, oneClick:false,
      ...(invite.ok ? {} : { blocked:{ code:invite.code, message:invite.message } }) },
    { id:"create_first_post", label:"Create your first post", done: state.hasPost === true,
      action:{ method:"POST", path:"/api/posts" }, oneClick:false },
    { id:"schedule_first_post", label:"Schedule your first post",
      done: state.hasScheduledPost === true,
      action:{ method:"POST", path:"/api/posts" }, oneClick:false },
    { id:"email_preferences", label:"Set email notifications",
      done: state.emailPrefsSet === true,
      action:{ method:"POST", path:"/api/complete/email/preferences" }, oneClick:true,
      note:"Security and billing emails are always on." },
    { id:"whatsapp_premium", label:"Connect WhatsApp premium (optional)",
      done: state.whatsappConnected === true, optional:true,
      action:{ method:"POST", path:"/api/complete/whatsapp/connect" }, oneClick:false,
      note:"QR scan or Meta API; premium is a separate plan." },
  ];
  const required = steps.filter(x => !x.optional);
  const doneCount = required.filter(x => x.done).length;
  return { steps, doneCount, total: required.length,
    percent: required.length ? Math.round(doneCount / required.length * 100) : 100,
    nextStep: (steps.find(x => !x.done && !x.blocked) || steps.find(x => !x.done) || null)?.id || null,
    oneClickPlatforms, oneStepPlatforms, pasteTokenPlatforms,
    needsDeveloperApp, manualRoutePlatforms, connected };
}

// ---- Calendar label: chip label + full label + aria label, timezone ke saath ----
const CALENDAR_STATUS_LABELS = { scheduled:"Scheduled", queued:"Queued",
  published:"Published", failed:"Failed", draft:"Draft", cancelled:"Cancelled",
  canceled:"Cancelled", pending_approval:"Pending approval",
  approval_pending:"Pending approval", manual_route:"Manual post",
  needs_manual:"Manual post" };
function calendarLabel(post, { timezone = "Asia/Karachi", locale = "en-GB" } = {}) {
  post = post && typeof post === "object" ? post : {};
  const platforms = Array.isArray(post.platforms) && post.platforms.length
    ? post.platforms : (post.platform ? [post.platform] : []);
  const platformLabel = platforms.length ? platforms.join(", ") : "No platform";
  const rawStatus = String(post.status || "draft").toLowerCase();
  const statusLabel = CALENDAR_STATUS_LABELS[rawStatus] ||
    rawStatus.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
  const title = String(post.title || post.text || post.content || "Untitled post")
    .replace(/\s+/g, " ").trim().slice(0, 60) || "Untitled post";
  const when = post.scheduledAt || post.scheduled_at || post.publishAt || post.date || null;
  const d = when ? new Date(when) : null;
  let tz = timezone, dateLabel = "No date set", timeLabel = "", validDate = false;
  if (d && !Number.isNaN(d.getTime())) {
    try {
      dateLabel = new Intl.DateTimeFormat(locale,
        { timeZone: tz, day:"numeric", month:"short", year:"numeric" }).format(d);
      timeLabel = new Intl.DateTimeFormat(locale,
        { timeZone: tz, hour:"numeric", minute:"2-digit", hour12:true }).format(d);
      validDate = true;
    } catch { // ghalat timezone naam: UTC par gir jao, chup-chaap ghalat waqt nahi
      tz = "UTC";
      dateLabel = new Intl.DateTimeFormat(locale,
        { timeZone: tz, day:"numeric", month:"short", year:"numeric" }).format(d);
      timeLabel = new Intl.DateTimeFormat(locale,
        { timeZone: tz, hour:"numeric", minute:"2-digit", hour12:true }).format(d);
      validDate = true;
    }
  }
  const whenLabel = validDate ? `${dateLabel}, ${timeLabel} (${tz})` : dateLabel;
  return { id: post.id ?? null, title, platforms, platformLabel,
    status: rawStatus, statusLabel, timezone: tz, validDate, dateLabel, timeLabel,
    chipLabel: `${validDate ? timeLabel + " " : ""}${platformLabel} · ${statusLabel}`,
    label: `${platformLabel} · ${statusLabel} · ${whenLabel}`,
    ariaLabel: `Calendar post: ${title}. ${platformLabel}. ${statusLabel}. ${whenLabel}.` };
}
const calendarLabels = (posts = [], opts) => (Array.isArray(posts) ? posts : []).map(p => calendarLabel(p, opts));

// ---- Competitor layout data: top 5 accounts + mixed content from ALL competitors ----
function competitorLayout(competitors = [], content = []) {
  const ranked = [...competitors].sort((a,b) => (b.reach||0) - (a.reach||0));
  const mixed = [...content].sort((a,b) => (b.engagement||0) - (a.engagement||0));
  return { totalCompetitors: ranked.length, top5: ranked.slice(0,5),
    mixedContent: mixed, mixedCount: mixed.length,
    note:"The top 5 accounts are listed first; below them is mixed content from all competitors, not only the top 5." };
}

// ---- Router factory: mount in backend/src/app.js at deploy: app.use("/api/complete", completeRouter(deps)) ----
// deps: { db, publishNow, fetchAnalytics, fetchInbox, sendDm, mailer, scheduler } — all optional;
// missing deps return honest not_connected instead of fake success.
function completeRouter(deps = {}) {
  // app.js says who owns the server. The webhook of Meta has no user: it answers from the number it came in on.
  const mayUseEnv = (user) => !deps.isServerOwner || user?.viaWebhook === true || Boolean(user && deps.isServerOwner(user));
  // Apna system defaults (2026-12-19): native engine (NO BulkPublish/third-party
  // publisher), apna mailer (SMTP direct), persistent store (approval DB).
  // Explicit deps always win; missing accounts/keys stay honest not_connected.
  try {
    const native = require("./native-engine").createNativeDeps({ accounts: deps.accounts || {}, env: deps.env || process.env, fetchFn: deps.fetchFn, mayUseEnv });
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
  const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
  const tenantScope = req => {
    if (req.user?.workspaceId != null && String(req.user.workspaceId).trim() !== "") return String(req.user.workspaceId);
    if (req.user?.id != null && String(req.user.id).trim() !== "") return "user:" + String(req.user.id);
    return null;
  };
  const sameTenant = (record, req) => {
    if (!record || !record.workspaceId) return false; // a record that names no workspace belongs to nobody here
    const scope = tenantScope(req);
    return !!scope && String(record.workspaceId) === String(scope);
  };
  const need = (fn, what) => typeof fn === "function" ? null
    : { ok:false, code:"not_connected", message:`${what} is not connected yet. Connect the account/provider first — no fake data is shown.` };
  const guard = perm => (req, res, next) =>
    can(req.user?.role || "viewer", perm) ? next()
      : res.status(403).json({ ok:false, code:"forbidden", message:`Role ${req.user?.role || "viewer"} cannot ${perm}` });
  // Login gate: req.user na ho to 401 (guard ka viewer-403 nahi). app.js
  // /api/complete ko requireAuth ke peeche mount karta hai; ye gate
  // standalone mount par bhi sach rakhta hai.
  const requireLogin = (req, res, next) =>
    (req.user && (req.user.id || req.user.email)) ? next()
      : res.status(401).json({ ok:false, code:"login_required", message:"Log in first." });
  // CSP note (chunk B): ye router sirf JSON API hai, is liye sakht CSP
  // (default-src 'none'; frame-ancestors 'none') sahi hai — app.js pehle se
  // yehi lagata hai, standalone mount par bhi ab lagta hai. KHABARDAR: ye
  // header panel/website HTML par mat lagana, wahan script-src 'self' wali
  // alag CSP chahiye warna panel scripts band ho jayengi.
  r.use((_req, res, next) => {
    res.set({ "Content-Security-Policy":"default-src 'none'; frame-ancestors 'none'",
      "X-Content-Type-Options":"nosniff", "Referrer-Policy":"no-referrer",
      "Cache-Control":"no-store" });
    next();
  });

  r.get("/platforms", (req, res) => {
    const rows = typeof deps.coverage === "function" ? deps.coverage(req.user) : null;
    res.json({ ok:true, platforms:PLATFORMS, dmPlatforms:DM_PLATFORMS,
      inboxPlatforms:INBOX_PLATFORMS, count:PLATFORMS.length,
      dmCount:DM_PLATFORMS.length, inboxCount:INBOX_PLATFORMS.length,
      ...(rows ? { summary:coverageSummary(rows) } : {}),
      note:"DM is only available on dmPlatforms (9 native). The WhatsApp inbox comes from the webhook or QR session, not from a fetch." });
  });
  r.get("/team/roles", (_req, res) => res.json({ ok:true, ...roleMatrix() }));
  r.get("/team/plans", (_req, res) => res.json({ ok:true,
    plans:{ free:{ teamMembers:0 }, mid:{ teamMembers:2 }, premium:{ teamMembers:"unlimited" } } }));
  r.post("/team/invite", (req, res) => {
    // Order: login gate -> role -> plan limit PEHLE -> phir input validation.
    // client plan/currentMembers IGNORED (spoof-proof).
    const info = (deps.store && req.user?.workspaceId && deps.store.teamInfo(req.user.workspaceId)) || null;
    const plan = info?.plan || req.user?.plan || (deps.env || process.env).OMNI_PLAN || "free";
    // memberCount pehle: info.members ARRAY hai, usay number samajhna limit
    // bypass tha (array >= limit hamesha false). Pending invites bhi gine
    // jate hain kyunki memberCount sab rows ginta hai.
    const currentMembers = info?.memberCount
      ?? (Array.isArray(info?.members) ? info.members.length : undefined)
      ?? req.user?.teamSize ?? 0;
    const gate = teamInviteGate({ user:req.user, plan, currentMembers });
    if (!gate.ok) return res.status(gate.status).json(gate);
    const allowed = gate;
    const { email, role } = req.body || {};
    if (!email || !ROLES[role]) return res.status(400).json({ ok:false, code:"bad_request", message:"email + valid role required" });
    // Nothing is stored or sent here, so it does not say so. The real invites are in the workspace routes.
    res.status(501).json({ ok:false, code:"not_saved", plan:allowed.plan, remaining:allowed.remaining,
      message:"This address does not save invites. Use POST /api/workspaces/:id/invite." });
  });
  r.post("/team/role", guard("team:role"), (req, res) => {
    const { userId, role } = req.body || {};
    if (!userId || !ROLES[role]) return res.status(400).json({ ok:false, code:"bad_request" });
    if (role === "owner" && req.user?.role !== "owner")
      return res.status(403).json({ ok:false, code:"forbidden", message:"Only owner can grant owner." });
    res.status(501).json({ ok:false, code:"not_saved", message:"This address does not save roles. Use PUT /api/workspaces/:id/members/:memberId." });
  });

  r.get("/analytics/live-all", guard("analytics:read"), asyncRoute(async (req, res) => {
    const miss = need(deps.fetchAnalytics, "Live analytics"); if (miss) return res.json({ ...miss, platforms:PLATFORMS });
    const data = await deps.fetchAnalytics(req.user);
    res.json({ ok:true, source:"live", platforms:PLATFORMS.map(p => ({ platform:p, ...(data[p] || { connected:false }) })) });
  }));
  r.get("/inbox/all", guard("inbox:read"), asyncRoute(async (req, res) => {
    const miss = need(deps.fetchInbox, "Unified DM inbox"); if (miss) return res.json({ ...miss, dmPlatforms:DM_PLATFORMS, platforms:PLATFORMS });
    const threads = await deps.fetchInbox(req.user, req.query.platform || null);
    // WhatsApp incoming webhook store se bhi inbox mein (Meta API / QR dono)
    const wa = whatsappThreads(req);
    const all = [...wa, ...threads];
    res.json({ ok:true, threads:all, platforms:PLATFORMS, dmPlatforms:DM_PLATFORMS,
      coverage: typeof deps.coverage === "function" ? deps.coverage(req.user) : null,
      note:"Every platform's status is in coverage: native / manual_route / no_api, so no platform is silently missed." });
  }));
  r.get("/coverage", guard("inbox:read"), (req, res) => {
    const rows = typeof deps.coverage === "function" ? deps.coverage(req.user) : null;
    res.json({ ok:true, platforms:PLATFORMS, coverage:rows,
      summary: rows ? coverageSummary(rows) : null,
      claim: rows ? coverageSummary(rows).claim : null });
  });
  // Onboarding ek-click list (login lazmi: steps user ke apne hain)
  r.get("/onboarding/checklist", requireLogin, (req, res) => {
    const info = (deps.store && req.user?.workspaceId && deps.store.teamInfo(req.user.workspaceId)) || null;
    const plan = info?.plan || req.user?.plan || (deps.env || process.env).OMNI_PLAN || "free";
    const teamMembers = info?.memberCount
      ?? (Array.isArray(info?.members) ? info.members.length : undefined)
      ?? req.user?.teamSize ?? 0;
    const { connectStatus } = require("./connect-catalog");
    res.json({ ok:true, ...onboardingChecklist({ user:req.user,
      coverage: typeof deps.coverage === "function" ? deps.coverage(req.user) : [],
      catalog: connectStatus(deps.env || process.env), plan, teamMembers,
      state: req.user?.onboardingState || {} }) });
  });
  // Calendar labels: chip/label/aria, timezone ke saath
  r.post("/calendar/labels", requireLogin, guard("posts:read"), (req, res) => {
    const posts = Array.isArray(req.body?.posts) ? req.body.posts : [];
    res.json({ ok:true, count:posts.length,
      labels: calendarLabels(posts, { timezone: req.body?.timezone || req.user?.timezone || "Asia/Karachi",
        locale: req.body?.locale || "en-GB" }) });
  });
  r.post("/inbox/reply", guard("inbox:reply"), asyncRoute(async (req, res) => {
    const miss = need(deps.sendDm, "DM reply"); if (miss) return res.json(miss);
    const { platform, threadId, text } = req.body || {};
    if (!DM_PLATFORMS.includes(platform) || !threadId || !text)
      return res.status(400).json({ ok:false, code:"bad_request", message:"platform (DM-capable), threadId, text required" });
    res.json({ ok:true, result: await deps.sendDm(req.user, platform, threadId, text) });
  }));
  r.post("/publish-now", guard("posts:write"), asyncRoute(async (req, res) => {
    const miss = need(deps.publishNow, "Publishing"); if (miss) return res.json(miss);
    const post = req.body?.post || {};
    // Server-side persisted approval verification: never let client bypass a stored pending/rejected approval.
    const scope = tenantScope(req);
    let storedApproval = null;
    if (deps.store) {
      if (req.body?.approvalId) {
        const byId = deps.store.getApproval(req.body.approvalId);
        if (!byId || !sameTenant(byId, req)) return res.status(404).json({ ok:false, code:"not_found", message:"Approval record not found." });
        storedApproval = byId;
      } else if (post.id != null && typeof deps.store.listApprovals === "function") {
        const list = deps.store.listApprovals(scope ? { workspaceId: scope } : {});
        const matching = list.filter(a => String(a.postId ?? "") === String(post.id));
        if (matching.length) storedApproval = matching[matching.length - 1];
      }
    }
    if (storedApproval) {
      const ApprovalMod = require("./approval-workflow");
      const persistedState = ApprovalMod.state(storedApproval);
      if (!persistedState.publishable) return res.status(409).json({ ok:false, code:"approval_gate", state:persistedState });
    }
    const state = approvalState(post);
    if (!state.publishable) return res.status(409).json({ ok:false, code:"approval_gate", state });
    res.json({ ok:true, result: await deps.publishNow(req.user, post) });
  }));
  r.post("/ai/:task", asyncRoute(async (req, res) => res.json(await ownAi(req.params.task, req.body || {}, deps.env || process.env, deps.fetchFn))));
  r.get("/connect/catalog", (_req, res) => {
    const { connectStatus } = require("./connect-catalog");
    const rows = connectStatus();
    res.json({ ok:true, count:rows.length, ready:rows.filter(x=>x.status==="ready_to_connect").length,
      needsDeveloperApp:rows.filter(x=>x.status==="needs_developer_app_credentials").length,
      manual:rows.filter(x=>x.status==="manual_route").length,
      oneClickPlatforms:rows.filter(x=>x.oneClick).map(x=>x.platform),
      oneStepPlatforms:rows.filter(x=>x.oneStep).map(x=>x.platform),
      pasteTokenPlatforms:rows.filter(x=>x.connectMode==="paste_token").map(x=>x.platform),
      platforms:rows });
  });
  r.get("/comments/all", guard("inbox:read"), asyncRoute(async (req, res) => {
    const miss = need(deps.fetchComments, "Unified comments");
    if (miss) return res.json({ ...miss, platforms:PLATFORMS,
      message:"Comments from every platform will appear in one place: YouTube, Instagram, Facebook, TikTok and X. Connect an account or the backend to load live data." });
    const comments = await deps.fetchComments(req.user, req.query.platform || null);
    res.json({ ok:true, comments, platforms:PLATFORMS,
      coverage: typeof deps.coverage === "function" ? deps.coverage(req.user) : null,
      note:"Comments from every platform are in one place; where there is no API, coverage says no_api or manual." });
  }));
  r.post("/comments/reply", guard("inbox:reply"), asyncRoute(async (req, res) => {
    const miss = need(deps.replyComment, "Comment reply"); if (miss) return res.json(miss);
    const { platform, commentId, text } = req.body || {};
    if (!PLATFORMS.includes(platform) || !commentId || !text)
      return res.status(400).json({ ok:false, code:"bad_request", message:"platform, commentId, text required" });
    res.json({ ok:true, result: await deps.replyComment(req.user, platform, commentId, text) });
  }));
  r.post("/competitors/on-connect", guard("analytics:read"), asyncRoute(async (req, res) => {
    const miss = need(deps.fetchCompetitors, "Competitor analysis");
    if (miss) return res.json({ ...miss, layout: competitorLayout([], []),
      flow:["connect account","AI auto-discover competitors","top 5 account cards","mixed content from all competitors","reach comparison + profile audit"] });
    const data = await deps.fetchCompetitors(req.user, req.body || {});
    res.json({ ok:true, ...competitorLayout(data.competitors || [], data.content || []) });
  }));
  // ---- WhatsApp premium: Meta API + QR scan + automation (apna system) ----
  const WA = require("./whatsapp-automation");
  const waScope = (req, fallbackScope = null) => tenantScope(req) || fallbackScope || "unscoped";
  const waKey = (req, kind, fallbackScope = null) => `wa:${waScope(req, fallbackScope)}:${kind}`;
  function waState(req, fallbackScope = null) {
    const stored = deps.store?.getWhatsApp ? deps.store.getWhatsApp(waKey(req, "state", fallbackScope)) : null;
    return { agent:{ ...WA.DEFAULT_AGENT, ...(stored?.agent || {}) },
      rules:{ ...WA.DEFAULT_RULES, ...(stored?.rules || {}) },
      connection: stored?.connection || null, usage: stored?.usage || {}, optedOut: stored?.optedOut || {} };
  }
  function waSave(req, patch, fallbackScope = null) {
    if (!deps.store?.setWhatsApp) return null;
    const sc = waScope(req, fallbackScope);
    return deps.store.setWhatsApp(waKey(req, "state", fallbackScope), { workspaceId: sc, ...waState(req, fallbackScope), ...patch });
  }
  function whatsappThreads(req) {
    if (!deps.store?.listWhatsApp) return [];
    const sc = tenantScope(req);
    if (!sc) return [];
    const prefix = `wa:${sc}:conv:`;
    return Object.values(deps.store.listWhatsApp(prefix)).map(c => ({ platform:"WhatsApp Business",
      ok:true, id:c.from, from:c.name || c.from, text:c.lastText || "", at:c.lastIncomingAt || null,
      humanTakeover:!!c.humanTakeover, optedOut:!!c.optedOut }));
  }
  async function waSend(req, to, text, fallbackScope = null) {
    const st = waState(req, fallbackScope);
    if (st.connection?.method === "qr_scan" && st.connection.sessionId) {
      const qr = WA.createQrClient(deps.env || process.env, deps.fetchFn);
      if (!qr) return WA.QR_NOT_CONNECTED;
      return qr.send(st.connection.sessionId, to, text);
    }
    const miss = need(deps.sendWhatsApp, "WhatsApp Meta API send"); if (miss) return { ...miss, pending:"backend_live" };
    return deps.sendWhatsApp(req.user || (fallbackScope ? { viaWebhook:true } : undefined), to, text);
  }
  r.get("/whatsapp/plan", (_req, res) => res.json({ ok:true, plan:WHATSAPP_PLAN }));
  r.get("/whatsapp/status", requireLogin, guard("whatsapp:*"), (req, res) => {
    const env = deps.env || process.env, st = waState(req);
    res.json({ ok:true, premium:true, separatePricing:true, connection:st.connection, agent:st.agent, rules:st.rules,
      metaApi:{ configured: !!(env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID), webhookVerify: !!env.WHATSAPP_VERIFY_TOKEN },
      qr:{ configured: !!env.WHATSAPP_QR_SERVICE_URL },
      pending: (!env.WHATSAPP_TOKEN && !env.WHATSAPP_QR_SERVICE_URL) ? "backend_live" : null });
  });
  r.post("/whatsapp/connect", requireLogin, guard("whatsapp:*"), asyncRoute(async (req, res) => {
    const method = req.body?.method, env = deps.env || process.env;
    if (!WHATSAPP_PLAN.connect.includes(method))
      return res.status(400).json({ ok:false, code:"bad_request", message:"method: qr_scan | meta_api" });
    if (method === "meta_api") {
      if (!mayUseEnv(req.user) || !(env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID)) return res.json(WA.META_NOT_CONNECTED);
      waSave(req, { connection:{ method, status:"connected", phoneNumberId:env.WHATSAPP_PHONE_NUMBER_ID, at:new Date().toISOString() } });
      return res.json({ ok:true, method, status:"connected", premium:true,
        message:"WhatsApp Meta API connected (your own system). Incoming messages arrive on the webhook; automation, agent and takeover are ready." });
    }
    const qr = WA.createQrClient(env, deps.fetchFn);
    if (!qr) return res.json(WA.QR_NOT_CONNECTED);
    const out = await qr.start(tenantScope(req));
    if (out.ok) waSave(req, { connection:{ method, status:out.status || "awaiting_scan", sessionId:out.sessionId || null, at:new Date().toISOString() } });
    res.json({ ...out, method, premium:true,
      message: out.ok ? "Scan the QR code with your phone (WhatsApp > Linked devices). Automation goes live after the scan." : out.message });
  }));
  r.get("/whatsapp/qr/status", requireLogin, guard("whatsapp:*"), asyncRoute(async (req, res) => {
    const st = waState(req), qr = WA.createQrClient(deps.env || process.env, deps.fetchFn);
    if (!qr || !st.connection?.sessionId) return res.json(WA.QR_NOT_CONNECTED);
    const out = await qr.status(st.connection.sessionId);
    if (out.ok && out.status) waSave(req, { connection:{ ...st.connection, status:out.status, number:out.number || st.connection.number || null } });
    res.json(out);
  }));
  r.post("/whatsapp/disconnect", requireLogin, guard("whatsapp:*"), asyncRoute(async (req, res) => {
    const st = waState(req), qr = WA.createQrClient(deps.env || process.env, deps.fetchFn);
    if (qr && st.connection?.sessionId) await qr.logout(st.connection.sessionId).catch(() => {});
    waSave(req, { connection:null });
    res.json({ ok:true, status:"disconnected" });
  }));
  r.post("/whatsapp/agent", requireLogin, guard("whatsapp:*"), (req, res) => {
    const st = waState(req);
    const agent = { ...st.agent, ...(req.body?.agent || {}) };
    const rules = { ...st.rules, ...(req.body?.rules || {}) };
    waSave(req, { agent, rules });
    res.json({ ok:true, agent, rules, persisted: !!deps.store });
  });
  r.get("/whatsapp/inbox", requireLogin, guard("whatsapp:*"), (req, res) => res.json({ ok:true, threads:whatsappThreads(req) }));
  r.post("/whatsapp/takeover", requireLogin, guard("whatsapp:*"), (req, res) => {
    const { from, takeover } = req.body || {};
    if (!from) return res.status(400).json({ ok:false, code:"bad_request", message:"from required" });
    const key = waKey(req, "conv:" + from);
    const conv = deps.store?.getWhatsApp ? (deps.store.getWhatsApp(key) || { from }) : { from };
    conv.humanTakeover = takeover !== false;
    if (deps.store?.setWhatsApp) deps.store.setWhatsApp(key, { workspaceId: tenantScope(req), ...conv });
    res.json({ ok:true, from, humanTakeover:conv.humanTakeover, note:conv.humanTakeover ? "Agent paused, a live human will handle the chat." : "Agent is back on." });
  });
  r.post("/whatsapp/reply", requireLogin, guard("whatsapp:*"), asyncRoute(async (req, res) => {
    const { to, text, fineTune } = req.body || {};
    if (!to || !text) return res.status(400).json({ ok:false, code:"bad_request", message:"to + text required" });
    let finalText = String(text);
    if (fineTune) { const ft = await ownAi("fine_tune", { text:finalText, tone:waState(req).agent.tone }, deps.env || process.env, deps.fetchFn); if (ft.ok) finalText = ft.text; }
    res.json({ ok:true, text:finalText, result: await waSend(req, to, finalText) });
  }));
  // Meta webhook: GET verify, POST incoming -> fail-closed HMAC verify + store + automation reply.
  r.get("/whatsapp/webhook", (req, res) => {
    const out = WA.verifyWebhook(req.query, deps.env || process.env);
    return out.ok ? res.status(200).send(out.challenge) : res.status(403).json({ ok:false, code:out.code });
  });
  r.post("/whatsapp/webhook", asyncRoute(async (req, res) => {
    const env = deps.env || process.env;
    if (!(env.WHATSAPP_APP_SECRET || env.META_APP_SECRET)) {
      return res.status(503).json({ ok:false, code:"webhook_secret_not_configured",
        message:"WHATSAPP_APP_SECRET (or META_APP_SECRET) must be configured before accepting Meta webhooks." });
    }
    const sig = WA.verifySignature(req.rawBody ?? JSON.stringify(req.body || {}),
      req.headers?.["x-hub-signature-256"], env);
    if (!sig.ok) return res.status(403).json({ ok:false, code:"bad_signature" });
    const { messages, statuses } = WA.parseWebhook(req.body || {});
    const today = new Date().toISOString().slice(0,10);
    const results = [];
    const touchedScopes = new Map();
    for (const m of messages) {
      // Resolve tenant by phoneNumberId when webhook arrives unauthenticated from Meta.
      let scope = tenantScope(req);
      if (!scope && m.phoneNumberId && deps.store?.listWhatsApp) {
        const allStates = deps.store.listWhatsApp("wa:");
        for (const [k, v] of Object.entries(allStates)) {
          if (k.endsWith(":state") && v?.connection?.phoneNumberId === m.phoneNumberId && v.workspaceId) {
            scope = String(v.workspaceId);
            break;
          }
        }
      }
      if (!scope) scope = m.phoneNumberId ? `phone:${m.phoneNumberId}` : "webhook";
      const st = touchedScopes.get(scope) || waState(req, scope);
      touchedScopes.set(scope, st);
      const key = waKey(req, "conv:" + m.from, scope);
      const conv = deps.store?.getWhatsApp ? (deps.store.getWhatsApp(key) || null) : null;
      const isFirst = !conv;
      const decision = WA.automationReply(m, { agent:st.agent, rules:st.rules,
        usageToday: st.usage[today] || 0, isFirstMessage:isFirst,
        optedOut: conv?.optedOut, humanTakeover: conv?.humanTakeover });
      let sent = null;
      if (decision.reply && decision.action !== "none") {
        sent = await waSend(req, m.from, decision.reply, scope).catch(e => ({ ok:false, message:String(e.message || e) }));
        if (sent?.ok !== false) { st.usage[today] = (st.usage[today] || 0) + 1; }
      }
      if (deps.store?.setWhatsApp) deps.store.setWhatsApp(key, { workspaceId: scope,
        from:m.from, name:m.name, lastText:m.text, lastIncomingAt:m.at || new Date().toISOString(),
        humanTakeover: !!conv?.humanTakeover, optedOut: decision.action === "opt_out" ? true : /^\s*start\s*$/i.test(m.text) ? false : !!conv?.optedOut,
        messages:[...((conv?.messages || []).slice(-49)), m] });
      results.push({ from:m.from, decision:decision.action, via:decision.via || decision.reason || null, sent: sent?.ok ?? null });
    }
    if (deps.store) {
      for (const [sc, st] of touchedScopes.entries()) waSave(req, { usage:st.usage }, sc);
    }
    res.json({ ok:true, received:messages.length, statuses:statuses.length, results, signature: "verified" });
  }));
  r.post("/reports/schedule", requireLogin, guard("reports:*"), (req, res) => {
    const s = { id:"rep_" + Date.now(), enabled:true, cadence:req.body?.cadence || "weekly",
      email:req.body?.email || req.user?.email, format:req.body?.format || "pdf", whiteLabel:!!req.body?.whiteLabel };
    if (!s.email) return res.status(400).json({ ok:false, code:"bad_request", message:"email required" });
    // Never an open mail sender: only an address that said yes, and only the owner's own workspace.
    const no = deps.db ? require("./mail-notices").refuseReport(deps.db, tenantScope(req), req.user.id, s.email)
      : isAllowedWorkspaceEmail(req, s.email) ? null : { code:"address_not_confirmed", message:"Only an address of your team can get the report." };
    if (no) return res.status(403).json({ ok:false, ...no });
    s.nextRunAt = nextRun(s);
    if (deps.store) deps.store.setReportSchedule({ ...s, workspaceId: tenantScope(req), userId: req.user?.id || null });
    res.json({ ok:true, schedule:s, persisted: !!deps.store, note:"Sending runs from the scheduler and your own mailer." });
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
  r.post("/email/test", requireLogin, asyncRoute(async (req, res) => {
    // Company email se sirf user ki signup/sign-in email par (Asad) —
    // arbitrary to kabhi nahi, bina login test email bhi nahi.
    const to = req.user.email;
    res.json(await Email.sendEmail(deps.mailer, { to, template:req.body?.template || "welcome",
      data:{ name:req.user?.name, ...(req.body?.data || {}) }, prefs:req.body?.prefs }));
  }));
  r.get("/email/preferences", requireLogin, (req, res) => res.json({ ok:true,
    preferences:{ ...Email.defaultPreferences(), ...((deps.store && req.user?.id && deps.store.getPrefs(req.user.id)) || {}), ...(req.user?.emailPrefs || {}) }, lockedOn:Email.LOCKED_ON }));
  r.post("/email/preferences", requireLogin, (req, res) => {
    const prefs = { ...Email.defaultPreferences(), ...(req.body?.preferences || {}) };
    for (const c of Email.LOCKED_ON) prefs[c] = true; // security + billing always on
    if (deps.store && req.user?.id) deps.store.setPrefs(req.user.id, prefs);
    res.json({ ok:true, preferences:prefs, persisted: !!(deps.store && req.user?.id) });
  });
  r.post("/reports/dispatch-due", requireLogin, guard("reports:*"), asyncRoute(async (req, res) => {
    // Never accept arbitrary client-supplied schedule recipients (prevents open email relay).
    const scope = tenantScope(req);
    // With a database the report is written on the server and goes through the outbox, so no report goes out twice.
    if (deps.db && /^\d+$/.test(scope)) {
      const made = await require("./mail-notices").dispatchOld(deps.db, Number(scope), { env:deps.env || process.env, mailer:deps.mailer });
      return res.json(made ? { ok:true, due:made.length, dispatched:made }
        : { ok:true, due:0, dispatched:[], code:"not_connected", message:"Your server has no mail account yet. Nothing was sent." });
    }
    const schedules = deps.store
      ? deps.store.listReportSchedules({ workspaceId: scope, enabled: true })
      : [];
    res.json(await Email.dispatchDueReportEmails(schedules.filter(s => isAllowedWorkspaceEmail(req, s.email)),
      { mailer:deps.mailer, buildReport:deps.buildReport, nextRun }));
  }));
  // ---- Approval workflow complete: ordered/parallel, quorum, delegate, share ----
  const Approval = require("./approval-workflow");
  const approvals = deps.approvals || { // DB/file store adapter (memory khatam)
    get: id => deps.store ? deps.store.getApproval(id) : null,
    set: (id, a) => { if (deps.store) deps.store.setApproval(a); return a; } };
  function isAllowedWorkspaceEmail(req, candidate) {
    const target = String(candidate || "").trim().toLowerCase();
    if (!target) return false;
    if (req.user?.email && String(req.user.email).trim().toLowerCase() === target) return true;
    const info = deps.store && req.user?.workspaceId ? deps.store.teamInfo(req.user.workspaceId) : null;
    if (info && Array.isArray(info.members)) {
      return info.members.some(m => m.email && String(m.email).trim().toLowerCase() === target && (!m.status || m.status === "active"));
    }
    return false;
  }
  r.post("/approvals", requireLogin, guard("approvals:request"), asyncRoute(async (req, res) => {
    const a = Approval.createApproval(req.body?.post || {}, req.body || {});
    a.workspaceId = tenantScope(req);
    a.createdBy = req.user?.id || null;
    approvals.set(a.id, a);
    const st = Approval.state(a);
    if (st.nextApprover && deps.mailer && req.body?.approverEmail && isAllowedWorkspaceEmail(req, req.body.approverEmail))
      Email.sendEmail(deps.mailer, { to:req.body.approverEmail, template:"approval_requested",
        data:{ title:a.title, from:req.user?.name } }).catch(() => {});
    // Raw share token SIRF is jawab mein ek dafa; store mein hash hai,
    // dobara nahi milega. Baqi har jawab publicApproval (token/hash nahi).
    res.json({ ok:true, approval:{ ...Approval.publicApproval(a), shareToken:a.shareToken },
      state:st, shareNote:"The share token is shown only now; the server stores only its hash.",
      emailEvent: st.status === "pending" ? "approval_requested" : null });
  }));
  r.get("/approvals/:id", requireLogin, (req, res) => {
    const a = approvals.get(req.params.id);
    if (!a || !sameTenant(a, req)) return res.status(404).json({ ok:false, code:"not_found" });
    res.json({ ok:true, approval:Approval.publicApproval(a), state:Approval.state(a), reminderDue:Approval.reminderDue(a) });
  });
  r.post("/approvals/:id/decide", requireLogin, guard("approvals:decide"), (req, res) => {
    const a = approvals.get(req.params.id);
    if (!a || !sameTenant(a, req)) return res.status(404).json({ ok:false, code:"not_found" });
    const out = Approval.decide(a, { userId:req.user?.id, role:req.user?.role, decision:req.body?.decision, comment:req.body?.comment });
    if (out.ok) approvals.set(a.id, a);
    res.status(out.ok ? 200 : 409).json(out);
  });
  r.post("/approvals/:id/delegate", requireLogin, (req, res) => {
    const a = approvals.get(req.params.id);
    if (!a || !sameTenant(a, req)) return res.status(404).json({ ok:false, code:"not_found" });
    const out = Approval.delegate(a, { fromUserId:req.user?.id, toUserId:req.body?.toUserId });
    if (out.ok) approvals.set(a.id, a);
    res.json(out);
  });
  r.post("/approvals/:id/comment", requireLogin, (req, res) => {
    const a = approvals.get(req.params.id);
    if (!a || !sameTenant(a, req)) return res.status(404).json({ ok:false, code:"not_found" });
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

module.exports = { PLATFORMS, DM_PLATFORMS, INBOX_PLATFORMS, ROLES, can, roleMatrix, TEAM_PLAN_LIMITS, teamInviteAllowed,
  teamInviteGate, coverageSummary, onboardingChecklist, calendarLabel, calendarLabels,
  competitorLayout, localAi, ownAi,
  approvalState, dueReports, nextRun, scoreMention, WHATSAPP_PLAN, whatsappAgentAllowed, completeRouter };
