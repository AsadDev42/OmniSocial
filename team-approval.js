/* Team approval: a post of an online team is read, talked about and approved in one dialog in the Queue.
   The server keeps the rules (who may decide, which version, two approvals). This file shows them and sends the choice.
   Every choice names the version that was on screen, so nobody approves a text they have not seen. */
(() => {
  "use strict";
  const ACTION = "team-review", REOPEN = "team-reopen"; // "omni-post-part" actions, see post-parts.js
  const VERSION = /^[a-f0-9]{64}$/;
  const NOTE_MAX = 100, ASKED = "Changes requested: ";
  const $ = id => document.getElementById(id);
  const roleIn = ws => (workspaces.find(w => w.id === ws) || {}).role || "";
  const decides = p => ["owner", "admin"].includes(roleIn(p.workspace_id));
  const takesPart = p => decides(p) || roleIn(p.workspace_id) === "editor";
  const known = p => !!(p && p.workspace_id && p.server_id && backend.token && VERSION.test(p.review_decision_version || ""));
  const needsTwo = p => p.required_approvals === 2;
  const failed = e => e && e.message ? e.message : "The server did not answer. Try again";

  /* What the server says about a review, kept on the team post in this browser until the next answer. */
  const keep = x => ({
    review_decision_version: VERSION.test(x.review_decision_version || "") ? x.review_decision_version : "",
    review_input_supported: x.review_input_supported === true,
    required_approvals: x.required_approvals === 2 ? 2 : 0,
    required_approval_held: x.required_approval_held === true
  });

  /* ---------- on the post in the Queue ---------- */
  function note(p) {
    if (!p.workspace_id) return "";
    if (p.status === "review" && known(p) && needsTwo(p)) return '<div class="desc mt2">Needs two approvals before it can be Ready</div>';
    if (p.status === "ready" && p.required_approval_held) return '<div class="desc mt2 ta-warn">On hold. The two approvals no longer count for this post, so it will not go out. Return it to review.</div>';
    const last = p.status === "draft" && Array.isArray(p.history) ? p.history[p.history.length - 1] : null;
    return last && String(last.what || "").startsWith(ASKED) ? `<div class="desc mt2 ta-warn">Changes asked for: ${esc(last.what.slice(ASKED.length))}</div>` : "";
  }
  const partButton = (p, action, label, cls) => `<button type="button" class="${cls}" data-post-part="${action}" data-post-ref="${numId(p.id)}" data-fkey="${action}-${numId(p.id)}">${label}</button>`;
  function button(p) {
    if (!known(p)) return "";
    if (p.status === "review" && takesPart(p)) return partButton(p, ACTION, "Review", "btn");
    return p.status === "ready" && needsTwo(p) && decides(p) ? partButton(p, REOPEN, "Return to review", "ghost") : "";
  }

  /* "Change status" asks here first. True when the choice is made in this file. */
  function take(id, next) {
    const p = posts.find(x => x.id === id);
    if (!known(p)) return false;
    if (p.status === "review" && next === "ready") { open(id); return true; }
    if (p.status === "ready" && next === "review" && needsTwo(p)) { reopen(id); return true; }
    return false;
  }

  /* ---------- the dialog ---------- */
  const teamLine = r => r.required_approvals === 2
    ? r.support + " of 2 approvals" + (r.changes ? ". " + plural(r.changes, "person asks", "people ask") + " for changes" : "")
    : !r.support && !r.changes ? "Nobody on the team has said anything yet"
      : [r.support ? plural(r.support, "person likes it", "people like it") : "", r.changes ? plural(r.changes, "person asks", "people ask") + " for changes" : ""].filter(Boolean).join(", ");
  const count = n => Number.isSafeInteger(n) && n >= 0;
  const sameReview = (r, p, version) => !!r && r.post_id === p.server_id && r.workspace_id === p.workspace_id
    && r.review_decision_version === version && count(r.support) && count(r.changes);

  function open(id, message) {
    const p = posts.find(x => x.id === id);
    if (!known(p) || p.status !== "review") return void toast("This post is no longer in review");
    const version = p.review_decision_version, key = p.server_id, epoch = authEpoch, two = needsTwo(p), decide = decides(p);
    const current = () => epoch === authEpoch && posts.some(x => x.id === id && x.server_id === key && x.status === "review" && x.review_decision_version === version);
    const extra = [p.comment ? "First comment: " + p.comment : "", safeUrl(p.media) ? "Media: " + safeUrl(p.media) : ""].filter(Boolean);
    let busy = false, votes = null;
    const dlg = postDialog({
      id, title: "Review post",
      body: `${message ? `<p class="ta-warn" role="status">${esc(message)}</p>` : ""}${postLine(p)}
        <div class="ta-text" tabindex="0" role="group" aria-label="Caption">${esc(effectiveVariant(p))}</div>
        ${extra.map(x => `<p class="hintline ta-extra">${esc(x)}</p>`).join("")}
        <section class="ta-part" id="ta-team" aria-labelledby="ta-team-title"${p.review_input_supported ? "" : " hidden"}>
          <h3 id="ta-team-title">${two ? "Approvals" : "What the team says"}</h3>
          <p class="hintline" id="ta-line" role="status">Loading…</p>
          <div class="status-picks" id="ta-votes" role="group" aria-label="Your opinion" hidden>
            <button type="button" data-vote="support" aria-pressed="false">${two ? "I approve this post" : "Looks good to me"}</button>
            <button type="button" data-vote="changes" aria-pressed="false">It needs changes</button></div></section>
        ${decide ? `<section class="ta-part" aria-labelledby="ta-decide-title"><h3 id="ta-decide-title">Your decision</h3>
          <div class="row"><button type="button" class="btn" id="ta-approve">${two ? "Mark Ready" : "Approve"}</button></div>
          <p class="hintline" id="ta-approve-why"${two ? "" : " hidden"}></p>
          <label class="flabel" for="ta-note">Or say what should change</label>
          <input id="ta-note" autocomplete="off" maxlength="${NOTE_MAX}" placeholder="E.g. use the new logo">
          <div class="row"><button type="button" class="ghost" id="ta-changes">Ask for changes</button></div></section>` : ""}`
    });
    dlg.classList.add("ta-dialog");
    const q = s => dlg.querySelector(s), err = q(".field-error"), buttons = () => dlg.querySelectorAll("#ta-votes button,#ta-approve,#ta-changes");
    const paint = () => {
      const ready = !two || (!!votes && votes.support >= 2 && !votes.changes);
      buttons().forEach(b => { b.disabled = busy || (b.id === "ta-approve" && !ready); });
      if (two && decide) q("#ta-approve-why").textContent = ready ? "" : "This opens when two people other than the author approve, and nobody asks for changes.";
      if (!votes) return;
      q("#ta-line").textContent = teamLine(votes) + (votes.can_record ? "" : ". You wrote this post, so other people review it");
      q("#ta-votes").hidden = !votes.can_record;
      q("#ta-votes").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.vote === votes.my_opinion)));
    };
    /* The post on the server is not the one on screen: show the new one, decide nothing. */
    const outdated = async () => {
      await mergeTeamPosts();
      if (!dlg.isConnected) return;
      dlg.close();
      const now = posts.find(x => x.id === id);
      if (known(now) && now.status === "review") open(id, "This post changed after you opened it. This is the new version.");
      else toast(now ? "This post is now " + STATUS_LABEL[now.status] : "This post is no longer on the server");
    };
    const run = async work => {
      if (busy) return;
      if (!current()) return void outdated();
      busy = true; err.textContent = ""; paint();
      try { await work(); }
      catch (e) {
        if (!dlg.isConnected) return;
        if (e.status === 409 && (e.code === "review_refresh_required" || /no longer in review/i.test(e.message))) return void await outdated();
        err.textContent = failed(e);
        if (e.code === "review_quorum_required") await loadVotes();
      } finally { busy = false; if (dlg.isConnected) paint(); }
    };
    const path = "/api/posts/" + key;
    const loadVotes = async () => {
      if (!p.review_input_supported) return;
      try {
        const r = await beFetch(path + "/review-opinion", { quietRead: true, cache: "no-store" });
        if (!dlg.isConnected) return;
        if (!sameReview(r, p, version) || (r.required_approvals === 2) !== two) return void await outdated();
        votes = r; paint();
      } catch (e) { if (dlg.isConnected) { q("#ta-line").textContent = "Could not load what the team says. " + failed(e); } }
    };
    const vote = opinion => run(async () => {
      const r = await beFetch(path + "/review-opinion", { method: "POST", body: JSON.stringify({ opinion, review_decision_version: version, ...(two ? { formal: true } : {}) }) });
      if (!sameReview(r, p, version)) throw new Error("The server did not confirm your opinion. Open the post again to check");
      votes = r;
    });
    const decideNow = body => run(async () => {
      const r = await beFetch(path + "/review-decision", { method: "POST", body: JSON.stringify({ ...body, review_decision_version: version }) });
      const next = body.decision === "approve" ? "ready" : "draft";
      await mergeTeamPosts();
      if (r.id !== key || r.status !== next) throw new Error("The server did not confirm this decision. Check the post in Queue");
      loadPublishQueue();
      dlg.close();
      toast(next === "ready" ? "Approved. The post is Ready for " + whenText(p) : "Sent back to Draft with your note");
    });
    const approve = async () => {
      if (busy) return;
      const missing = [p.account ? "" : "an account", p.date ? "" : "a date", p.time ? "" : "a time"].filter(Boolean);
      if (missing.length || charCount(effectiveVariant(p)) > (LIMITS[p.platform] || 70000)) {
        const why = missing.length ? "Add " + missing.join(" and ") + " before you approve this post." : "The caption is over the " + p.platform + " limit, so it cannot be approved.";
        if (await askConfirm(why + " Open the post to fix it?", { okLabel: "Open the post" })) { dlg.close(); editPost(id); }
        return;
      }
      const past = postDueMs(p) <= Date.now();
      if (past && !(await askConfirm("The time of this post has passed. If you approve it, it is due right away. Approve anyway?", { okLabel: "Approve" }))) return;
      return decideNow({ decision: "approve", confirm_due: past });
    };
    const askChanges = () => {
      const field = q("#ta-note"), text = field.value.replace(/\s+/g, " ").trim();
      if (!hasVisible(text) || hasBadChars(text)) { err.textContent = "Write in a few plain words what should change"; field.focus(); return; }
      return decideNow({ decision: "changes", note: text });
    };
    dlg.querySelectorAll("[data-vote]").forEach(b => b.addEventListener("click", () => vote(b.dataset.vote)));
    q("#ta-approve")?.addEventListener("click", approve);
    q("#ta-changes")?.addEventListener("click", askChanges);
    q("#ta-note")?.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); askChanges(); } });
    paint(); loadVotes();
  }

  async function reopen(id) {
    const p = posts.find(x => x.id === id);
    if (!known(p) || p.status !== "ready") return;
    const epoch = authEpoch;
    if (!(await askConfirm("Return this post to review? It will not go out until two people approve it again.", { okLabel: "Return to review" })) || epoch !== authEpoch) return;
    return oncePerPost(id, async () => {
      try {
        const r = await beFetch("/api/posts/" + p.server_id + "/review-decision", { method: "POST", body: JSON.stringify({ decision: "reopen", review_decision_version: p.review_decision_version }) });
        await mergeTeamPosts(); loadPublishQueue();
        toast(r.status === "review" ? "Back in review. It needs two new approvals" : "The server did not confirm this. Check the post in Queue");
      } catch (e) { await mergeTeamPosts(); toast(failed(e)); }
    });
  }

  /* ---------- the rule, in My team ---------- */
  let asked = null;
  function rule(ws, value) {
    const before = $("team-audit")?.previousElementSibling?.previousElementSibling; // the "Team activity" heading
    if (!before) return;
    let box = $("team-rule");
    if (!box) {
      box = document.createElement("section"); box.id = "team-rule"; box.className = "mb6"; box.setAttribute("aria-labelledby", "team-rule-title");
      box.innerHTML = '<h2 class="sectitle" id="team-rule-title">Approval rule</h2><div class="panel"><label class="wt-toggle st-toggle"><span><b>Two people must approve every post</b><span class="hintline" id="team-rule-text"></span></span><input type="checkbox" id="team-rule-on"></label><p class="field-error" id="team-rule-error" role="alert"></p></div>';
      before.before(box);
      $("team-rule-on").addEventListener("change", change);
    }
    box.hidden = value !== 0 && value !== 2; // an older server has no such rule
    asked = { ws, on: value === 2 };
    const input = $("team-rule-on");
    input.checked = asked.on; input.disabled = myRole !== "owner";
    $("team-rule-error").textContent = "";
    $("team-rule-text").textContent = (asked.on ? "On. Two people other than the author approve a post before it can be Ready." : "Off. One owner or admin approves a post.")
      + (myRole === "owner" ? "" : " Only an owner can change this.");
  }
  async function change() {
    const input = $("team-rule-on"), was = asked, on = input.checked;
    if (!was || was.on === on) return;
    input.disabled = true;
    const back = text => { if (asked !== was) return; input.checked = was.on; input.disabled = false; $("team-rule-error").textContent = text || ""; };
    if (!(await askConfirm(on ? "Two people other than the author must then approve every post of this team before it can be Ready. A team needs at least three people for this." : "One owner or admin can then approve a post again. Approvals given so far are cleared.",
      { okLabel: on ? "Turn on" : "Turn off" }))) return back();
    try {
      const r = await beFetch("/api/workspaces/" + was.ws + "/two-person-approval", { method: "PUT", body: JSON.stringify({ enabled: on }) });
      if (r.workspace_id !== was.ws || r.required_approvals !== (on ? 2 : 0)) return back("The server did not confirm the change. Press Reload and check");
      toast(on ? "Two approvals are now needed" : "One approval is enough again");
      await loadTeam();
    } catch (e) { back(e.status === 409 ? "Some team posts are Ready. Post them or move them back to Draft first, then change the rule." : failed(e)); }
  }

  Object.assign(AUDIT_LABEL, { "post.changes_requested": "Changes asked for", "post.review_reopened": "Post returned to review", "post.approval_policy_changed": "Approval rule changed",
    "queue.hold_resolved_published": "Delivery recorded as published", "queue.hold_resolved_not_published": "Delivery recorded as not published" });
  window.addEventListener("omni-post-part", e => {
    if (e.detail.action === ACTION) open(e.detail.id);
    else if (e.detail.action === REOPEN) reopen(e.detail.id);
  });
  window.OmniTeamApproval = Object.freeze({ keep, note, button, take, open, rule });
})();
