/* Queue > More > From a website feed. The server looks at a website's news feed and writes each new article as a draft
   (backend/src/rss-poller.js). Nothing here posts: a person looks at every draft first. The feeds live on the server only. */
(() => {
  "use strict";
  const PATTERN = "{{title}}\n\n{{summary}}\n\n{{link}}", OFTEN = [[60, "Every hour"], [360, "Every 6 hours"], [1440, "Once a day"]];
  const many = (n, one, more) => fmtNum(n) + " " + (n === 1 ? one : more);
  const canEdit = () => !(typeof myRole === "string" && myRole === "viewer");
  const space = () => typeof workspaceId === "number" && workspaceId ? workspaceId : 0;
  let feeds = [], checked = null;

  /* The server speaks in field names; a person reads this */
  const plain = m => /name must be/.test(m) ? "Give the feed a name of up to 120 characters." : /channel_keys/.test(m) ? "Choose up to 20 accounts."
    : /template must/.test(m) ? "The text needs 1 to 2,000 characters." : /Maximum of 50/.test(m) ? "This workspace has 50 feeds, which is the limit. Delete one first." : /RSS feed URL/.test(m) ? "Enter the public https address of the website or its feed." : m;
  const call = (path, method, body) => beFetch("/api/rss-feeds" + path, { method: method || "GET", quiet: true, ...(body ? { body: JSON.stringify(body) } : {}) }).catch(e => { throw new Error(plain(e.message)); });
  const accountWords = keys => { const names = keys.map(k => k.replace(":", " ")); return names.slice(0, 2).join(", ") + (names.length > 2 ? " and " + (names.length - 2) + " more" : ""); };
  const host = url => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; } };

  function mount() {
    const bar = document.getElementById("q-toolbar"); if (!bar || document.getElementById("q-more")) return;
    document.getElementById("q-count").insertAdjacentHTML("beforebegin", `<div class="acts q-more"><button type="button" class="ghost small" id="q-more" aria-haspopup="menu" aria-expanded="false" data-act="toggleMore" data-ev="click" data-args='["$this",0]'>More</button>
      <div class="more-menu" role="menu" hidden><button type="button" role="menuitem" data-feeds>From a website feed</button><button type="button" role="menuitem" data-act="exportCSV" data-ev="click" data-args='["posts"]'>Export CSV</button><button type="button" role="menuitem" id="q-pause" data-act="pausePosting" data-ev="click" hidden>Pause posting</button></div></div>`);
    bar.querySelector("[data-feeds]").addEventListener("click", open);
    /* Only where the server can stop an account for this person */
    document.getElementById("q-more").addEventListener("click", () => { const b = document.getElementById("q-pause"); b.hidden = !canPause(); b.textContent = pausable().some(c => c.publishing_queue.paused) ? "Pause or resume posting" : "Pause posting"; });
  }

  function open() {
    if (!backend.token || !backend.url) {
      const d = libWindow("From a website feed", `<p class="lnk-say">Your server writes a draft for each new article of a website. Nothing is posted by itself.</p><p class="lnk-say">${backend.url ? "Log in to your server to use it." : "It needs a server, because this app can only look while it is open. No server address is set."}</p>`, { ok: "Open server login", save: () => { d.close(); openSettings(true); }, focus: '[type="submit"]' });
      return;
    }
    show('<p class="hintline" role="status">Loading the feeds…</p>'); load();
  }
  function show(body, opts) { const d = libWindow("From a website feed", '<div id="feed-box">' + body + "</div>", { focus: "button", ...opts }); if (!d._feeds) { d._feeds = true; d.addEventListener("click", onClick); } return d; }
  const box = () => document.querySelector("#lib-dialog[open] #feed-box");
  async function load() {
    try {
      if (!space()) await loadWorkspaces();
      feeds = (await call(space() ? "?workspace_id=" + space() : "")).feeds || [];
      if (box()) list();
    } catch (e) { const el = box(); if (el) el.innerHTML = `<p class="hintline over" role="alert">The feeds could not be loaded. ${esc(e.message)}</p><button type="button" class="ghost" data-feed="reload">Try again</button>`; }
  }
  function row(f) {
    const id = esc(f.id), name = esc(f.name), on = f.enabled;
    const said = f.last_error ? `<p class="feed-bad">${esc(f.last_error)}</p>` : "";
    return `<li class="feed-row"><div class="v-row-main"><b dir="auto">${name}</b>
      <span>${esc(accountWords(f.channel_keys))}. ${f.target_status === "review" ? "In review" : "Draft"}, up to ${f.max_items} per check</span>
      <span>${on ? "" : "Paused. "}${f.last_polled_at ? "Last check " + esc(agoText(f.last_polled_at)) : "Not checked yet"}${f.seen_count ? ", " + esc(many(f.seen_count, "article seen", "articles seen")) : ""}</span>${said}</div>
      ${canEdit() ? `<div class="acts"><button type="button" class="ghost" data-feed="poll" data-id="${id}" aria-label="Check ${name} now">Check now</button>
      ${kebabMenu("More actions for " + f.name, []).replace("hidden></div>", `hidden><button type="button" role="menuitem" data-feed="edit" data-id="${id}">Edit</button><button type="button" role="menuitem" data-feed="pause" data-id="${id}">${on ? "Pause" : "Go on"}</button><button type="button" role="menuitem" class="danger" data-feed="delete" data-id="${id}">Delete</button></div>`)}</div>` : ""}</li>`;
  }
  function list(say = "") {
    show(`<p class="lnk-say">New articles become drafts in your queue. Nothing is posted from here.</p>${say ? `<p class="feed-said" role="status">${esc(say)}</p>` : ""}
      ${feeds.length ? `<ul class="feed-list">${feeds.map(row).join("")}</ul>` : '<p class="lnk-say"><b>No feeds yet.</b> Add a blog or news site, such as your own.</p>'}`, canEdit() ? { ok: "Add a feed", save: () => form(null), focus: '[type="submit"]' } : {}).querySelector(".ask-actions .ghost").textContent = "Close";
  }

  async function onClick(e) {
    const b = e.target.closest("[data-feed]"); if (!b) return;
    const f = feeds.find(x => x.id === b.dataset.id), act = b.dataset.feed;
    if (act === "reload") return load();
    if (!f) return;
    if (act === "edit") return form(f);
    if (act === "poll") return withBusy(b, async () => {
      let say;
      try {
        const r = await call("/" + f.id + "/poll", "POST"), n = (r.created_post_ids || []).length;
        say = r.error ? "" : n ? many(n, "draft is", "drafts are") + " new in your queue." : "No new articles in " + f.name + ".";
        if (n) { await mergeTeamPosts(); renderPosts(); }
      } catch (err) { say = f.name + " could not be checked. " + err.message; }
      if (box()) { try { feeds = (await call(space() ? "?workspace_id=" + space() : "")).feeds || []; } catch { /* the old list stays */ } if (box()) list(say); } else if (say) toast(say);
    });
    if (act === "pause") {
      try { const r = await call("/" + f.id, "PATCH", { enabled: !f.enabled }); feeds = feeds.map(x => x.id === f.id ? r.feed : x); list(r.feed.enabled ? f.name + " is checked again." : f.name + " is paused."); } catch (err) { toast(err.message); }
      return;
    }
    if (act === "delete") {
      if (!(await askConfirm("Delete the feed " + f.name + "? This cannot be undone. Its drafts stay in your queue.", { okLabel: "Delete feed" }))) return;
      try { await call("/" + f.id, "DELETE"); feeds = feeds.filter(x => x.id !== f.id); if (box()) list(f.name + " is deleted."); } catch (err) { toast(err.message); }
    }
  }

  const fill = (pattern, a) => pattern.replace(/\{\{\s*(title|summary|description|link|date|feed_name)\s*\}\}/gi, (_, k) => ({ title: a.title, summary: a.summary, description: a.summary, link: a.link, date: a.date, feed_name: a.feed })[k.toLowerCase()] || "").replace(/\n{3,}/g, "\n\n").trim();
  function form(f) {
    checked = null;
    const had = new Set(f ? f.channel_keys : []), seen = new Set();
    const rows = PLATFORMS.map(p => ({ platform: basePlatform(p.name), user: isPlaceholderHandle(p.user) ? "" : p.user })).filter(p => p.platform !== "WhatsApp Business").map(p => ({ key: p.platform + (p.user ? ":" + p.user : ""), text: p.platform + (p.user ? " " + p.user : "") }));
    had.forEach(k => rows.some(r => r.key === k) || rows.push({ key: k, text: k.replace(":", " ") }));
    const list1 = rows.filter(r => !seen.has(r.key) && seen.add(r.key));
    const d = libWindow(f ? "Edit feed" : "Add a feed", `<label class="flabel" for="feed-url">Website or feed address</label><div class="feed-find"><input id="feed-url" type="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://"><button type="button" class="ghost" id="feed-look">Look</button></div>
      <p class="hintline" id="feed-note" role="status" hidden></p><label class="flabel" for="feed-name">Name</label><input id="feed-name" autocomplete="off" dir="auto" maxlength="120" placeholder="Such as Our blog">
      <fieldset class="feed-accounts"><legend class="flabel">Write drafts for</legend>${list1.map((r, i) => `<label class="lib-check"><input type="checkbox" value="${esc(r.key)}"${had.has(r.key) || !f && list1.length === 1 ? " checked" : ""} id="feed-acc-${i}"> ${esc(r.text)}</label>`).join("")}</fieldset>
      <details class="lnk-more"${f ? " open" : ""}><summary>More details</summary><label class="flabel" for="feed-text">Text of each draft</label><textarea id="feed-text" maxlength="2000" dir="auto"></textarea><p class="hintline">{{title}}, {{summary}} and {{link}} are filled in from the article.</p>
        <div id="feed-show" hidden><p class="flabel">With the newest article</p><p class="feed-pre" dir="auto"></p></div>
        <label class="flabel" for="feed-status">New posts start as</label><select id="feed-status"><option value="draft">Draft</option><option value="review">In review</option></select>
        <label class="flabel" for="feed-max">Articles per check, at most</label><select id="feed-max">${Array.from({ length: 10 }, (_, i) => `<option>${i + 1}</option>`).join("")}</select>
        <label class="flabel" for="feed-often">Look for new articles</label><select id="feed-often">${[...OFTEN, ...(f && !OFTEN.some(o => o[0] === f.poll_interval_minutes) ? [[f.poll_interval_minutes, "Every " + f.poll_interval_minutes + " minutes"]] : [])].map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}</select></details>
      <p class="hintline over" id="feed-problem" role="alert" hidden></p>`, { ok: f ? "Save" : "Add feed", save });
    const el = id => d.querySelector("#feed-" + id);
    el("url").value = f ? f.url : ""; el("name").value = f ? f.name : ""; el("text").value = f ? f.template : PATTERN; el("status").value = f ? f.target_status : "draft"; el("max").value = f ? f.max_items : 3; el("often").value = f ? f.poll_interval_minutes : 60;
    const paint = () => { const a = checked && checked.items[0]; el("show").hidden = !a; if (a) d.querySelector(".feed-pre").textContent = fill(el("text").value, { ...a, feed: el("name").value }); };
    async function look() {
      const raw = el("url").value.trim(); if (!raw) { paintLibNote("feed-note", "Enter the address of a website.", "bad"); return false; }
      paintLibNote("feed-note", "Looking for a feed…", "");
      try {
        const r = await call("/check", "POST", { url: /^https?:\/\//i.test(raw) ? raw : "https://" + raw, ...(space() ? { workspace_id: space() } : {}) });
        if (!d.open || el("url")?.value.trim() !== raw) return false;
        checked = r.feed; el("url").value = r.feed.url; if (!el("name").value.trim()) el("name").value = (r.feed.title || host(r.feed.url)).slice(0, 120);
        paintLibNote("feed-note", "Found " + many(r.feed.total, "article", "articles") + (r.feed.items[0] ? ". Newest: " + r.feed.items[0].title : "") + ".", ""); paint(); return true;
      } catch (e) { if (el("note")) paintLibNote("feed-note", e.message, "bad"); return false; }
    }
    el("look").addEventListener("click", () => withBusy(el("look"), look));
    el("url").addEventListener("input", () => { checked = null; paint(); paintLibNote("feed-note", "", ""); });
    el("text").addEventListener("input", paint);
    let working = false;
    async function save() {
      if (working) return; paintLibNote("feed-problem", "", "");
      const bad = (msg, to) => { paintLibNote("feed-problem", msg, "bad"); to?.closest("details")?.setAttribute("open", ""); to?.focus(); };
      working = true; const ok = d.querySelector('[type="submit"]'); ok.disabled = true; ok.setAttribute("aria-busy", "true");
      try {
        if (!checked && (!f || el("url").value.trim() !== f.url) && !(await look())) return el("url")?.focus();
        const keys = [...d.querySelectorAll(".feed-accounts input:checked")].map(x => x.value);
        if (!keys.length) return bad("Choose at least one account.", d.querySelector(".feed-accounts input"));
        if (!el("text").value.trim()) return bad("Write the text of the drafts, such as {{title}} and {{link}}.", el("text"));
        const body = { name: el("name").value.trim() || host(el("url").value), url: el("url").value.trim(), channel_keys: keys, template: el("text").value, target_status: el("status").value, max_items: +el("max").value, poll_interval_minutes: +el("often").value };
        const r = await call(f ? "/" + f.id : "", f ? "PATCH" : "POST", f || !space() ? body : { ...body, workspace_id: space() });
        feeds = f ? feeds.map(x => x.id === f.id ? r.feed : x) : [...feeds, r.feed];
        list(f ? r.feed.name + " is saved." : r.feed.name + " is added. Press Check now to get the first drafts.");
      } catch (e) { bad(e.message); }
      finally { working = false; if (ok.isConnected) { ok.disabled = false; ok.removeAttribute("aria-busy"); } }
    }
  }

  window.OmniFeeds = { open };
  mount();
})();
