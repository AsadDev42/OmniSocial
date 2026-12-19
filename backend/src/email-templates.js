// OmniSocial automated email feature (Asad, 2026-12-19).
// All notifications go to the email the user signed in with (or a chosen
// report/invite address). Templates are pure functions: render(id, data)
// -> {subject, text, html}. Sending needs a mailer at deploy
// (SMTP/Resend env) — sendEmail() returns honest not_connected without one.
// Never fake "sent".
"use strict";

const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const APP = "OmniSocial";

// id: [category, subject(data), body lines(data), ctaLabel, ctaPath]
const TEMPLATES = {
  // Onboarding / account
  welcome: ["onboarding", d => `Welcome to ${APP} — connect your first account`,
    d => [`Your ${APP} account is ready.`, "Next step: connect your first social account, then schedule your first post.", "Everything stays locked until an account is connected, so your dashboard only shows real data."], "Connect an account", "/connect"],
  verify_email: ["onboarding", () => `Verify your ${APP} email`,
    d => [`Tap the button below to verify ${d.email || "your email"} and secure your account.`, "This link expires in 24 hours. If you did not sign up, ignore this email."], "Verify email", "/verify"],
  onboarding_step: ["onboarding", d => `One step left: ${d.step || "connect an account"}`,
    d => [`You are almost set up on ${APP}.`, `Remaining step: ${d.step || "connect an account"}.`, "Finish it and your analytics, inbox and scheduling unlock automatically."], "Continue setup", "/onboarding"],
  account_connected: ["onboarding", d => `Thank you — ${d.platform || "your account"} is connected`,
    d => [`Thank you for connecting ${d.platform || "your account"}${d.handle ? " (" + d.handle + ")" : ""} to ${APP}.`,
          "Live analytics, DM inbox, comments and scheduling for this platform are now on.",
          "AI competitor analysis for this account has started; top competitors will appear in AI Competitors."], "View dashboard", "/dashboard"],
  account_disconnected: ["onboarding", d => `${d.platform || "An account"} was disconnected`,
    d => [`${d.platform || "An account"}${d.handle ? " (" + d.handle + ")" : ""} is no longer connected to ${APP}.`,
          "Scheduled posts for it are paused. Reconnect anytime to resume."], "Reconnect", "/connect"],
  account_reconnect_needed: ["onboarding", d => `Action needed: reconnect ${d.platform || "your account"}`,
    d => [`${d.platform || "Your account"} needs reconnecting (token expired or permission changed).`,
          "Publishing and analytics are paused for it until you reconnect."], "Reconnect now", "/connect"],

  // Posts
  post_scheduled: ["posts", d => `Post scheduled for ${d.when || "later"}`,
    d => [`Your post is scheduled${d.platforms ? " for " + d.platforms : ""}${d.when ? " at " + d.when : ""}.`,
          d.preview ? `Preview: "${d.preview}"` : "You can edit or cancel it anytime before it publishes."], "View queue", "/queue"],
  post_published: ["posts", d => `Your post is live${d.platforms ? " on " + d.platforms : ""}`,
    d => ["Your post published successfully.", d.url ? `Live link: ${d.url}` : "Open the dashboard to see live analytics."], "See analytics", "/analytics"],
  post_failed: ["posts", d => `Post failed${d.platforms ? " on " + d.platforms : ""} — action needed`,
    d => [`Your post could not publish${d.reason ? ": " + d.reason : "."}`,
          "Nothing was posted. Fix the issue and retry from the queue; the draft is safe."], "Fix and retry", "/queue"],
  post_reminder: ["posts", d => `Reminder: post goes out ${d.when || "soon"}`,
    d => [`Your scheduled post publishes ${d.when || "soon"}${d.platforms ? " on " + d.platforms : ""}.`, "Last chance to edit it before it goes live."], "Review post", "/queue"],
  queue_empty: ["posts", () => "Your queue is empty — schedule your next post",
    () => ["No posts are scheduled. Keep your pages active: schedule the next post in one minute."], "Create a post", "/compose"],
  best_time_tip: ["posts", d => `Best time to post${d.platform ? " on " + d.platform : ""}: ${d.when || "today"}`,
    d => [`Your audience is most active ${d.when || "at this time"}.`, "Schedule now and let OmniSocial publish at the best moment."], "Schedule post", "/compose"],

  // Engagement: comments + DMs
  comment_received: ["engagement", d => `New comment${d.platform ? " on " + d.platform : ""}`,
    d => [`${d.from || "Someone"} commented${d.platform ? " on " + d.platform : ""}: "${d.text || ""}"`,
          "Reply from the Comments tab — every platform in one place."], "Reply to comment", "/comments"],
  dm_received: ["engagement", d => `New DM${d.platform ? " on " + d.platform : ""}`,
    d => [`${d.from || "Someone"} sent you a message${d.platform ? " on " + d.platform : ""}: "${d.text || ""}"`,
          "Reply from your unified inbox."], "Open inbox", "/inbox"],
  mention_received: ["engagement", d => `You were mentioned${d.platform ? " on " + d.platform : ""}`,
    d => [`${d.from || "Someone"} mentioned you${d.platform ? " on " + d.platform : ""}: "${d.text || ""}"`], "View mention", "/comments"],
  listening_alert: ["engagement", d => `Listening alert: "${d.keyword || "your keyword"}" mentioned`,
    d => [`Your keyword "${d.keyword || ""}" was mentioned${d.platform ? " on " + d.platform : ""} (${d.sentiment || "neutral"}).`,
          d.text ? `"${d.text}"` : "Open Listening to see full context."], "Open listening", "/listening"],

  // Approvals + team
  approval_requested: ["team", d => `Approval needed: ${d.title || "a post"}`,
    d => [`${d.from || "A team member"} requested your approval for "${d.title || "a post"}".`,
          "The post cannot publish until every approver approves."], "Review and approve", "/approvals"],
  approval_decided: ["team", d => `Post ${d.decision || "reviewed"}: ${d.title || ""}`.trim(),
    d => [`"${d.title || "Your post"}" was ${d.decision || "reviewed"}${d.by ? " by " + d.by : ""}.`,
          d.decision === "approved" ? "It will publish at its scheduled time." : "Edit it and request approval again."], "View post", "/approvals"],
  team_invite: ["team", d => `${d.from || "Someone"} invited you to ${d.workspace || APP}`,
    d => [`You are invited to join ${d.workspace || "a workspace"} on ${APP} as ${d.role || "a member"}.`,
          "Accept the invite to start working with the team."], "Accept invite", "/invite"],
  team_member_joined: ["team", d => `${d.name || "A member"} joined your team`,
    d => [`${d.name || "A new member"} (${d.email || ""}) joined as ${d.role || "member"}.`], "Manage team", "/team"],
  team_role_changed: ["team", d => `Your role is now ${d.role || "updated"}`,
    d => [`Your role in ${d.workspace || APP} was changed to ${d.role || "a new role"}.`], "Open workspace", "/team"],
  client_share: ["team", d => `Review link: ${d.title || "content for approval"}`,
    d => [`${d.from || "The team"} shared content for your review.`, "Approve or request changes from the link — no account needed."], "Review content", "/share"],

  // Reports + analytics
  report_ready: ["reports", d => `Your ${d.cadence || ""} report is ready`.replace(/\s+/g, " "),
    d => [`Your ${d.cadence || ""} analytics report${d.platforms ? " for " + d.platforms : ""} is ready.`.replace(/\s+/g, " "),
          d.summary || "Open Reports to download PDF/CSV/Excel/PowerPoint."], "Download report", "/reports"],
  report_scheduled: ["reports", d => `Report scheduled: ${d.cadence || "weekly"} to ${d.email || "your email"}`,
    d => [`Your ${d.cadence || "weekly"} report will be emailed to ${d.email || "your sign-in email"}.`,
          d.nextRunAt ? `First send: ${d.nextRunAt}.` : "Change cadence or address anytime in Reports."], "Manage reports", "/reports"],
  analytics_digest: ["reports", d => `Your week on ${APP}: reach ${d.reach ?? "—"}, engagement ${d.engagement ?? "—"}`,
    d => [`Reach: ${d.reach ?? "—"} · Engagement: ${d.engagement ?? "—"} · New followers: ${d.followers ?? "—"}.`,
          d.topPost ? `Top post: "${d.topPost}"` : "Full breakdown is in Live Analytics."], "See analytics", "/analytics"],
  competitor_alert: ["reports", d => `Competitor update: ${d.competitor || "a competitor"} is moving`,
    d => [`${d.competitor || "A competitor"} ${d.change || "posted high-engagement content"}.`,
          "See top 5 competitors and mixed content from all competitors in AI Competitors."], "View competitors", "/competitors"],

  // Billing / payments / plan
  payment_success: ["billing", d => `Payment received — ${d.plan || APP} plan active`,
    d => [`Thank you. Your payment${d.amount ? " of " + d.amount : ""} was received and your ${d.plan || ""} plan is active.`.replace(/\s+/g, " "),
          d.nextBilling ? `Next billing date: ${d.nextBilling}.` : "Invoice is available in Billing."], "View invoice", "/billing"],
  payment_failed: ["billing", () => "Payment failed — please update your payment method",
    d => [`We could not charge your payment method${d.amount ? " (" + d.amount + ")" : ""}.`,
          "Your plan stays active for a short grace period. Update payment details to avoid interruption."], "Update payment", "/billing"],
  payment_missing: ["billing", () => "Payment missing — action needed",
    d => [`A payment for your ${d.plan || APP} plan is missing${d.due ? " (due " + d.due + ")" : ""}.`,
          "Pay now to keep scheduling, inbox and analytics running."], "Pay now", "/billing"],
  plan_upgraded: ["billing", d => `You are now on the ${d.plan || "new"} plan`,
    d => [`Your plan changed to ${d.plan || "a new plan"}.`, d.perks || "New limits and features are active immediately."], "See plan", "/billing"],
  plan_limit_reached: ["billing", d => `Plan limit reached: ${d.limit || "usage"}`,
    d => [`You reached your plan limit (${d.limit || "usage"}).`, d.hint || "Upgrade for higher limits — Mid: 2 team members, Premium: unlimited team."], "Upgrade plan", "/billing"],
  trial_ending: ["billing", d => `Your trial ends ${d.when || "soon"}`,
    d => [`Your ${APP} trial ends ${d.when || "soon"}.`, "Add payment details to keep everything running without a break."], "Continue with a plan", "/billing"],
  invoice_ready: ["billing", d => `Invoice ready${d.amount ? ": " + d.amount : ""}`,
    d => [`Your invoice${d.number ? " " + d.number : ""}${d.amount ? " for " + d.amount : ""} is ready in Billing.`], "Download invoice", "/billing"],

  // WhatsApp automation (premium add-on)
  whatsapp_connected: ["whatsapp", () => "WhatsApp connected — automation is live",
    d => [`WhatsApp${d.number ? " (" + d.number + ")" : ""} is connected via ${d.method === "meta_api" ? "Meta API" : "QR scan"}.`,
          "Your personalized agent, limits and live human takeover are ready."], "Open WhatsApp automation", "/whatsapp"],
  whatsapp_human_needed: ["whatsapp", () => "WhatsApp chat needs a human",
    d => [`A customer chat${d.from ? " from " + d.from : ""} needs live human takeover.`, d.text ? `"${d.text}"` : "Agent paused for this chat."], "Take over chat", "/whatsapp"],
  whatsapp_limit: ["whatsapp", () => "WhatsApp daily limit reached",
    d => [`Your agent hit today's limit (${d.limit ?? "daily cap"}).`, "Raise the limit or wait for tomorrow; chats are queued safely."], "Adjust limits", "/whatsapp"],

  // Security
  security_new_signin: ["security", () => `New sign-in to your ${APP} account`,
    d => [`A new sign-in happened${d.device ? " on " + d.device : ""}${d.location ? " near " + d.location : ""}.`,
          "If this was you, ignore this email. If not, change your password immediately."], "Secure account", "/settings/security"],
  password_changed: ["security", () => `Your ${APP} password was changed`,
    () => ["Your password was changed successfully.", "If you did not do this, reset it now and contact support."], "Account settings", "/settings/security"],
  password_reset: ["security", () => `Reset your ${APP} password`,
    () => ["Use the button below to set a new password. This link expires in 1 hour.", "If you did not request this, ignore this email."], "Reset password", "/reset"],
};

const CATEGORIES = [...new Set(Object.values(TEMPLATES).map(t => t[0]))];
// Default preferences: security + billing always on (cannot disable);
// engagement/posts/reports/team/onboarding/whatsapp user-toggleable.
const LOCKED_ON = ["security", "billing"];
function defaultPreferences() {
  return Object.fromEntries(CATEGORIES.map(c => [c, true]));
}
function preferenceAllowed(prefs, category) {
  if (LOCKED_ON.includes(category)) return true;
  return !prefs || prefs[category] !== false;
}

function render(id, data = {}) {
  const t = TEMPLATES[id];
  if (!t) return { ok:false, code:"unknown_template", message:"Unknown email template: " + id };
  const [category, subject, lines, ctaLabel, ctaPath] = t;
  const body = lines(data);
  const base = (data.appUrl || "https://omnisocial.app").replace(/\/$/, "");
  const url = data.ctaUrl || (base + ctaPath);
  const text = [`Hi ${data.name || "there"},`, "", ...body, "", `${ctaLabel}: ${url}`, "",
    `— Team ${APP}`, "You get this email because it is your sign-in email for OmniSocial. Manage notifications in Settings > Email."].join("\n");
  // Design: same shadcn/ui tokens as platform/website (complete-ui.css):
  // bg #fff, fg #111, muted #6b7280, border #e5e7eb, accent #111827,
  // Inter/Geist, card radius 16, pill button. Copy refined (copywriting):
  // one clear benefit per line, one CTA, no hype, no fake claims.
  const html = `<div style="background:#f9fafb;padding:32px 16px;font-family:Inter,Geist,Arial,sans-serif">`
    + `<div style="max-width:560px;margin:auto;background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:32px;color:#111">`
    + `<div style="font-size:18px;font-weight:700;letter-spacing:-.02em;margin-bottom:20px">${esc(APP)}</div>`
    + `<p style="margin:0 0 14px;font-size:15px;line-height:1.6">Hi ${esc(data.name || "there")},</p>`
    + body.map(l => `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#374151">${esc(l)}</p>`).join("")
    + `<p style="margin:22px 0 6px"><a href="${esc(url)}" style="display:inline-block;background:#111827;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:600;font-size:15px">${esc(ctaLabel)}</a></p>`
    + `<p style="margin:18px 0 0;color:#6b7280;font-size:13px;line-height:1.6">— Team ${APP}<br>You get this email because it is your sign-in email for OmniSocial. Manage notifications in Settings &gt; Email.</p>`
    + `</div></div>`;
  return { ok:true, id, category, subject: subject(data), text, html, cta:{ label:ctaLabel, url } };
}

function catalog() {
  return Object.entries(TEMPLATES).map(([id, t]) => ({ id, category:t[0],
    subjectExample: t[1]({ name:"Asad", platform:"Instagram", plan:"Premium" }) }));
}

// Send via injected mailer (deploy: SMTP/Resend). Honest without one.
async function sendEmail(mailer, { to, template, data = {}, prefs } = {}) {
  const r = render(template, data);
  if (!r.ok) return r;
  if (!to) return { ok:false, code:"no_recipient", message:"Recipient email required (sign-in email)." };
  if (!preferenceAllowed(prefs, r.category))
    return { ok:true, skipped:true, reason:"preference_off", category:r.category, template };
  if (typeof mailer !== "function")
    return { ok:false, code:"not_connected", template, category:r.category,
      message:"Mailer not connected yet. Add SMTP/Resend env at deploy — email was NOT sent.", preview:{ to, subject:r.subject } };
  const result = await mailer({ to, subject:r.subject, text:r.text, html:r.html });
  return { ok:true, sent:true, to, template, category:r.category, result };
}

// Scheduled report email dispatch: due schedules -> report_ready emails.
// buildReport(schedule) may return {summary, attachment...}; mailer injected.
async function dispatchDueReportEmails(schedules, { mailer, buildReport, now = new Date(), nextRun } = {}) {
  const due = (schedules || []).filter(s => s.enabled && s.nextRunAt && new Date(s.nextRunAt) <= now);
  const out = [];
  for (const s of due) {
    const report = buildReport ? await buildReport(s) : {};
    const sent = await sendEmail(mailer, { to:s.email, template:"report_ready",
      data:{ name:s.name, cadence:s.cadence, platforms:s.platforms, summary:report.summary } });
    out.push({ scheduleId:s.id, email:s.email, ...sent,
      nextRunAt: nextRun ? nextRun(s, now) : undefined });
  }
  return { ok:true, due:due.length, dispatched:out };
}

module.exports = { TEMPLATES, CATEGORIES, LOCKED_ON, defaultPreferences, preferenceAllowed,
  render, catalog, sendEmail, dispatchDueReportEmails };
