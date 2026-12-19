// Scheduler wiring: due posts -> native publish adapters (the live-publishing gap).
// Adapters injected: { "Instagram": async (account, post) => ({id,url}), ... }
// Approval hard gate + per-platform results + retry with backoff. No adapter /
// no connected account = honest skipped result, never fake published.
"use strict";
const { approvalState } = require("./complete-routes");
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function publishPost(post, adapters = {}, accounts = {}, opts = {}) {
  const gate = approvalState(post);
  if (!gate.publishable) return { ok:false, code:"approval_gate", state:gate, results:[] };
  const results = [];
  for (const platform of post.platforms || []) {
    const adapter = adapters[platform], account = accounts[platform];
    if (!adapter) { results.push({ platform, status:"skipped", code:"no_adapter" }); continue; }
    if (!account) { results.push({ platform, status:"skipped", code:"not_connected" }); continue; }
    let lastErr;
    for (let attempt = 1; attempt <= (opts.maxAttempts || 3); attempt++) {
      try {
        const out = await adapter(account, post);
        results.push({ platform, status:"published", attempt, id:out?.id || null, url:out?.url || null });
        lastErr = null; break;
      } catch (e) {
        lastErr = e;
        if (attempt < (opts.maxAttempts || 3)) await sleep((opts.backoffMs ?? 1000) * attempt);
      }
    }
    if (lastErr) results.push({ platform, status:"failed", code:"adapter_error", message:String(lastErr.message || lastErr) });
  }
  return { ok: results.some(r => r.status === "published"), results };
}

async function dispatchDuePosts(posts, adapters, accounts, now = new Date(), opts = {}) {
  const due = posts.filter(p => p.status === "scheduled" && p.scheduledAt && new Date(p.scheduledAt) <= now);
  const out = [];
  for (const post of due) out.push({ postId: post.id, ...(await publishPost(post, adapters, accounts, opts)) });
  return { checked: posts.length, due: due.length, dispatched: out };
}
// Deploy wiring: setInterval(() => dispatchDuePosts(loadScheduled(), nativeAdapters, connectedAccounts()), 60_000)
module.exports = { publishPost, dispatchDuePosts };
