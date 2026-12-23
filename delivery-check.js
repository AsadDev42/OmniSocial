/* Delivery check: the server sent a post and got no clear answer, so it holds the post instead of sending it twice.
   Here the person looks at the account and records what they found. Nothing on this page sends or retries a post. */
(() => {
  "use strict";
  const ACTION = "delivery-check"; // an "omni-post-part" action, see post-parts.js
  const PREFIX = /^delivery-verification-required:\s*/;
  let held = new Set();
  const isHeld = p => !!(p && p.server_id && backend.token && held.has(p.server_id));

  /* Every answer of /api/queue comes through here: which posts are held, and the held ones first. */
  function read(d) {
    const rows = Array.isArray(d.queue) ? d.queue : [];
    const next = new Set([...(Array.isArray(d.delivery_holds) ? d.delivery_holds : []), ...rows.filter(q => q.verification_required).map(q => q.post_id)].map(serverId).filter(Boolean));
    const changed = next.size !== held.size || [...next].some(id => !held.has(id));
    held = next;
    const title = document.querySelector(".queue-extra > summary");
    if (title) {
      let mark = document.getElementById("dc-count");
      if (!mark) { mark = document.createElement("span"); mark.id = "dc-count"; mark.className = "badge due"; title.append(" ", mark); }
      mark.hidden = !held.size; mark.textContent = held.size ? plural(held.size, "post to check", "posts to check") : "";
    }
    if (changed) refreshPostViews();
    return [...rows.filter(q => q.verification_required), ...rows.filter(q => !q.verification_required)];
  }
  const clear = () => { if (held.size) read({}); };

  /* ---------- on the post, and in Publishing status ---------- */
  const note = p => isHeld(p) ? '<div class="desc mt2 ta-warn">Nobody knows yet if this post went out. Check the account before you send it again.</div>' : "";
  const makeButton = (post, cls) => `<button type="button" class="${cls}" data-post-part="${ACTION}" data-post-ref="${serverId(post)}">Check delivery</button>`;
  const button = p => isHeld(p) ? makeButton(p.server_id, "btn") : "";
  const rowButton = q => q.can_resolve_hold === true ? makeButton(q.post_id, "ghost") : "";
  const detail = q => String(q.detail || "").replace(PREFIX, "").replace(/provider_post_id:/g, "Post number on the platform:").replace(/provider_post_url:/g, "Link:")
    .replace("Operator confirmed not published. The worker will wait for an explicit retry.", "Checked on the account: not published. It waits until you press Requeue.").replace("Operator confirmed published", "Checked on the account: published");
  /* Requeue only where the server accepts it. An older server does not say, so the button stays as it was. */
  const canRetry = q => q.state === "failed" && !q.verification_required && q.can_retry !== false;

  /* ---------- the dialog ---------- */
  async function open(postId) {
    const id = serverId(postId), epoch = authEpoch;
    if (!id || !backend.token) return;
    let d;
    try { d = await beFetch("/api/queue?post_id=" + id, { cache: "no-store" }); }
    catch (e) { return toast("Could not load the delivery record. " + e.message); }
    if (epoch !== authEpoch) return;
    const q = (d.queue || []).find(x => serverId(x.post_id) === id && x.verification_required);
    if (!q) { await loadPublishQueue(); return toast("This delivery is already settled"); }
    const local = posts.find(p => p.server_id === id), hold = serverId(q.id);
    if (d.hold_resolution_schema !== 1 || q.can_resolve_hold !== true || !hold) return void askConfirm(why(q), { okLabel: "OK" });
    const live = q.can_confirm_published === true, where = q.platform + (q.account ? " (" + q.account + ")" : "");
    const text = String(q.text || "");
    postDialog({
      id: local ? local.id : 0, title: "Did this post go out?", okLabel: "Save",
      body: `<p>OmniSocial sent this post to ${esc(where)} but got no clear answer. Open the account, look for the post, then record what you found. Nothing is sent from here.</p>
        <div class="ta-text" tabindex="0" role="group" aria-label="Caption">${esc(charCount(text) > 600 ? sliceChars(text, 600) + "…" : text)}</div>
        <p class="hintline ta-extra">Due ${esc(local ? whenText(local) : (q.due_at || "at an unknown time") + (q.due_at ? " (Pakistan time)" : ""))}. ${esc(detail(q))}</p>
        <fieldset class="ta-picks"><legend class="flabel">What did you find?</legend>
          <label class="ta-pick"><input type="radio" name="dc-found" value="yes"${live ? "" : " disabled"}><span><b>The post is there</b><span class="hintline">${live ? "It becomes Posted" : "This cannot be recorded, because the saved post is not the one that was sent. If you see the post on the account, close this and leave it on hold"}</span></span></label>
          <label class="ta-pick"><input type="radio" name="dc-found" value="no"><span><b>The post is not there</b><span class="hintline">The hold ends. You can then send it again yourself</span></span></label></fieldset>
        <div id="dc-link-box" hidden><label class="flabel" for="dc-link">Link to the post (optional)</label><input id="dc-link" type="url" inputmode="url" autocomplete="off" maxlength="500" placeholder="https://"></div>`,
      wire: dlg => dlg.querySelectorAll('[name="dc-found"]').forEach(r => r.addEventListener("change", () => { dlg.querySelector("#dc-link-box").hidden = r.value !== "yes" || !r.checked; })),
      onOk: async dlg => {
        const found = dlg.querySelector('[name="dc-found"]:checked')?.value;
        if (!found) return "Choose what you found on the account";
        const link = found === "yes" ? liveLink(dlg.querySelector("#dc-link").value) : "";
        if (link === null || (link && !link.startsWith("https://"))) return "The link must start with https://";
        if (epoch !== authEpoch) return "The sign-in changed. Close this and open it again";
        return save(id, hold, found === "yes", link, local);
      }
    });
  }
  function why(q) {
    const role = q.workspace_id ? (workspaces.find(w => w.id === q.workspace_id) || {}).role : "owner";
    return ["owner", "admin"].includes(role) ? "This attempt is still running, or there is more than one. Wait a few minutes and try again." : "Only an owner or admin of this team can record what happened to this post.";
  }
  const CHANGED = ["DELIVERY_HOLD_CHANGED", "NO_DELIVERY_HOLD"];
  async function save(id, hold, published, link, local) {
    let r;
    try {
      r = await beFetch("/api/queue/" + id + "/resolve-hold", { method: "POST", body: JSON.stringify({
        resolution: published ? "confirmed_published" : "confirmed_not_published", expected_hold_id: hold, ...(link ? { provider_post_url: link } : {}) }) });
    } catch (e) {
      if (CHANGED.includes(e.code)) { await loadPublishQueue(); toast("The delivery record changed. Nothing was saved. Check it again"); return true; }
      if (e.code === "DELIVERY_IN_PROGRESS") return "The attempt is still running. Wait a few minutes and try again";
      if (e.code === "DELIVERY_RECEIPT_UNAVAILABLE" || e.code === "DELIVERY_REVISION_CHANGED") return "The saved post is not the one that was sent, so it cannot become Posted here. Nothing was changed";
      return e.status === 403 ? "Only an owner or admin of this team can record this" : "Not saved. " + e.message;
    }
    if (r.ok !== true || (published && r.post_status !== "posted")) return "The server did not confirm this. Close this and check the record again";
    if (published && local && posts.includes(local)) {
      if (local.status !== "posted") addHistory(local, "Checked on the account: published");
      local.status = "posted"; if (link) local.live_url = link;
      store.set("sm-posts", posts);
    }
    if (local && local.workspace_id) await mergeTeamPosts();
    await loadPublishQueue(); refreshPostViews();
    toast(published ? "Recorded as published. The post is Posted" : r.can_retry ? "Recorded. To send it again, press Requeue under Publishing status" : "Recorded as not published. Nothing was sent");
    return true;
  }

  window.addEventListener("omni-post-part", e => { if (e.detail.action === ACTION) open(e.detail.id); });
  window.OmniDeliveryCheck = Object.freeze({ read, clear, note, button, rowButton, detail, canRetry, open, isHeld });
})();
