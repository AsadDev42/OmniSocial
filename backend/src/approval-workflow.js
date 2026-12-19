// OmniSocial approval workflow — complete (Asad, 2026-12-19).
// Open-source check: Postiz (AGPL-3.0) and TryPost (AGPL-3.0) have approval
// patterns but AGPL code was NOT copied (would force OmniSocial open-source).
// Mixpost Lite is MIT but approval is paid Pro only. So this is original code
// following the same product pattern: submit -> ordered/parallel review ->
// approve / request changes / reject -> publish gate, with audit trail.
"use strict";

const crypto = require("crypto");
const id = p => p + "_" + crypto.randomBytes(6).toString("hex");

// Share token security (chunk B): raw token sirf create ke jawab mein ek dafa
// jata hai. Store/DB mein sirf SHA-256 hash rehta hai (shareTokenHash) —
// complete-store raw token strip kar deta hai, aur publicApproval() hash bhi
// bahar nahi bhejta. Token 24 random bytes (192-bit), purana 6-byte wala nahi.
const hashShareToken = token =>
  crypto.createHash("sha256").update(String(token || "")).digest("hex");
function safeEqual(a, b) {
  const ba = Buffer.from(String(a || "")), bb = Buffer.from(String(b || ""));
  return ba.length === bb.length && ba.length > 0 && crypto.timingSafeEqual(ba, bb);
}
// Bahar bhejne wala view: raw token aur us ka hash dono kabhi nahi.
function publicApproval(a) {
  if (!a) return a;
  const { shareToken, shareTokenHash, ...safe } = a;
  return safe;
}

// chain: [{userId|role, mode:"ordered"|"parallel"}] — default ordered.
// quorum: approvals needed in parallel mode (default all).
function createApproval(post, { chain = [], mode = "ordered", quorum, expiresInHours = 72, now = new Date() } = {}) {
  const shareToken = "shr_" + crypto.randomBytes(24).toString("hex");
  return {
    id: id("apr"), postId: post.id, title: post.title || "Untitled post",
    version: post.version || 1, mode,
    quorum: mode === "parallel" ? Math.min(quorum || chain.length, chain.length) : chain.length,
    status: chain.length ? "pending" : "approved",
    steps: chain.map((s, i) => ({ index:i, userId:s.userId || null, role:s.role || null,
      decision:null, comment:null, decidedAt:null, delegatedTo:null })),
    comments: [], audit: [{ at:now.toISOString(), event:"created", by:post.authorId || null }],
    expiresAt: new Date(now.getTime() + expiresInHours * 3600e3).toISOString(),
    // shareToken = raw, sirf caller ko ek dafa dikhane ke liye; persist
    // karte waqt store isay hata kar sirf shareTokenHash rakhta hai.
    shareToken, shareTokenHash: hashShareToken(shareToken),
    shareExpiresAt: new Date(now.getTime() + 7 * 24 * 3600e3).toISOString(),
  };
}

function currentStep(a) {
  if (a.mode === "parallel") return null;
  return a.steps.find(s => !s.decision) || null;
}
function approvedCount(a) { return a.steps.filter(s => s.decision === "approved").length; }

function state(a, now = new Date()) {
  if (!a) return { publishable:true, status:"none" };
  const expired = a.status === "pending" && new Date(a.expiresAt) <= now;
  const status = expired ? "expired" : a.status;
  return { status, mode:a.mode, required:a.quorum, total:a.steps.length,
    approved:approvedCount(a),
    rejected:a.steps.some(s => s.decision === "rejected"),
    changesRequested:a.steps.some(s => s.decision === "changes_requested"),
    nextApprover: currentStep(a) ? (currentStep(a).delegatedTo || currentStep(a).userId || currentStep(a).role) : null,
    publishable: status === "approved",
    expiresAt:a.expiresAt };
}

// decision: approved | rejected | changes_requested. Ordered mode enforces turn.
function decide(a, { userId, role, decision, comment, now = new Date() } = {}) {
  if (!["approved","rejected","changes_requested"].includes(decision))
    return { ok:false, code:"bad_decision" };
  if (state(a, now).status !== "pending")
    return { ok:false, code:"not_pending", status:state(a, now).status };
  const mine = s => (s.delegatedTo && s.delegatedTo === userId) || (s.userId && s.userId === userId) || (s.role && s.role === role);
  let step;
  if (a.mode === "ordered") {
    step = currentStep(a);
    if (!step || !mine(step)) return { ok:false, code:"not_your_turn",
      message:"Ordered approval: it is the previous approver's turn." };
  } else {
    step = a.steps.find(s => !s.decision && mine(s));
    if (!step) return { ok:false, code:"not_an_approver" };
  }
  step.decision = decision; step.comment = comment || null; step.decidedAt = now.toISOString();
  if (comment) a.comments.push({ by:userId || role, text:comment, at:now.toISOString() });
  a.audit.push({ at:now.toISOString(), event:decision, by:userId || role });
  if (decision === "rejected") a.status = "rejected";
  else if (decision === "changes_requested") a.status = "changes_requested";
  else if (approvedCount(a) >= a.quorum) a.status = "approved";
  return { ok:true, state:state(a, now),
    emailEvent: a.status === "approved" ? "approval_decided"
      : a.status === "pending" ? "approval_requested" : "approval_decided" };
}

// Editing the post invalidates approvals (stale-approval guard).
function invalidateOnEdit(a, newVersion, now = new Date()) {
  if (!a || a.status === "approved" && newVersion === a.version) return a;
  a.steps.forEach(s => { s.decision = null; s.decidedAt = null; });
  a.status = a.steps.length ? "pending" : "approved";
  a.version = newVersion;
  a.audit.push({ at:now.toISOString(), event:"invalidated_by_edit", by:null });
  return a;
}

function delegate(a, { fromUserId, toUserId, now = new Date() } = {}) {
  const step = a.steps.find(s => !s.decision && s.userId === fromUserId);
  if (!step) return { ok:false, code:"no_pending_step" };
  step.delegatedTo = toUserId;
  a.audit.push({ at:now.toISOString(), event:"delegated", by:fromUserId, to:toUserId });
  return { ok:true, state:state(a, now) };
}

function addComment(a, { by, text, now = new Date() } = {}) {
  if (!text) return { ok:false, code:"bad_request" };
  a.comments.push({ by, text, at:now.toISOString() });
  return { ok:true, comments:a.comments };
}

// Reminder due: pending >24h without decision (email approval_requested again).
function reminderDue(a, now = new Date()) {
  if (!a || state(a, now).status !== "pending") return false;
  const last = a.audit[a.audit.length - 1];
  return now - new Date(last.at) >= 24 * 3600e3;
}

// Client share link: no-login review, token + expiry checked.
// Hash se compare (timing-safe). Legacy rows jin mein raw shareToken save
// tha, wo bhi chalte hain — agli save par store unhein hash mein badal
// kar raw hata deta hai (complete-store shapeApproval).
function shareValid(a, token, now = new Date()) {
  if (!a || !token || !(new Date(a.shareExpiresAt) > now)) return false;
  if (a.shareTokenHash) return safeEqual(hashShareToken(token), a.shareTokenHash);
  return !!a.shareToken && safeEqual(token, a.shareToken);
}

module.exports = { createApproval, state, decide, invalidateOnEdit, delegate,
  addComment, reminderDue, shareValid, hashShareToken, publicApproval };
