/* One link for a client to approve many posts: a week, a month or the posts that were selected.
   In the app: the window that makes the link, the list of links in Queue, and what the clients answered for the bell.
   For the client: a page without a login, opened with ?set=...&be=... . The server keeps the answers (backend/src/share-sets.js). */
(() => {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s), DAYS = [7, 14, 30, 60, 90], MOST = 100;
  const post$ = (url, body) => fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const dayLong = ds => validDate(ds) ? new Date(ds + "T12:00:00Z").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }) : "No date yet";
  const dayPlain = ds => new Date(ds + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
  const monthOf = ds => validDate(ds) ? new Date(ds + "T12:00:00Z").toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }) : "";

  /* ---------- the window that makes the link ---------- */
  const placeKey = p => p.workspace_id ? "t" + p.workspace_id : "me";
  const whoKey = p => [placeKey(p), String(p.account || "").trim().replace(/^@+/, "").toLowerCase()].join("|");
  function start(from) {
    const month = from === "calendar", ids = new Set(month ? calDates : []);
    const all = month ? posts.filter(p => ids.has(p.date) && calVisible(p)) : posts.filter(p => selectedPosts.has(p.id));
    const list = all.filter(p => p.status !== "posted").sort((a, b) => (postDueMs(a) - postDueMs(b)) || a.id - b.id);
    if (!list.length) return toast(all.length ? "These posts are already posted. There is nothing left to approve" : month ? "There are no posts here to send" : "Select the posts first");
    if (!backend.token) return postDialog({ title: "Send to client", body: `<p class="sub">Your client gets one link and can approve ${list.length === 1 ? "this post" : "these " + list.length + " posts"} without a login. Sign in to your server first.</p>
        <p class="sub">Without a server you can send the plan as text.</p>
        <div class="row"><button type="button" class="btn" data-ca="login">Sign in</button><button type="button" class="ghost" data-ca="text">Copy the plan as text</button></div>`,
      wire: dlg => dlg.addEventListener("click", e => { const b = e.target.closest("[data-ca]"); if (!b) return; dlg.close(); if (b.dataset.ca === "login") openSettings(true);
        else copyText(list.map(p => [whenText(p), p.platform + (p.account ? " " + p.account : ""), "", effectiveVariant(p)].join("\n")).join("\n\n\n"), "Plan copied. Paste it into a message to your client"); }) });

    /* The posts by account. From the calendar nothing is ticked when there are several names, so the posts of one client never go to another by mistake. */
    const groups = [...list.reduce((m, p) => { const k = whoKey(p) + "|" + p.platform; m.has(k) ? m.get(k).push(p) : m.set(k, [p]); return m; }, new Map()).values()];
    const names = new Set(list.map(whoKey)).size, ticked = !month || names === 1, first = list.find(p => p.date), title = month ? $("#cal-title").textContent.trim() : first ? monthOf(first.date) : "";
    const row = (g, i) => `<label class="ca-acc"><input type="checkbox" data-ca-group="${i}"${ticked ? " checked" : ""}>${platChip(g[0].platform)}<span><b dir="auto">${esc(g[0].account || g[0].platform)}</b><small>${esc(g[0].account ? g[0].platform : "No account name")}${g[0].workspace_id ? ", team " + esc(g[0].workspace_name || "") : ""}</small></span><span class="ca-n">${plural(g.length, "post", "posts")}</span></label>`;
    postDialog({ title: "Send to client", okLabel: "Make the link",
      body: `<p class="sub">Your client approves each post or asks for a change, without a login. An approved post with a date becomes Ready.</p>
        <fieldset class="ca-accs"><legend class="flabel">${groups.length > 1 ? "Posts of these accounts" : "Posts"}</legend>${ticked || groups.length < 2 ? "" : '<p class="hintline">Tick only the accounts of this client.</p>'}${groups.map(row).join("")}</fieldset>
        <label class="flabel" for="ca-name">Name your client sees</label><input id="ca-name" autocomplete="off" dir="auto" value="${esc(title ? title + " posts" : "Posts to approve")}">
        <div class="ca-two"><div><label class="flabel" for="ca-days">Works for</label><select id="ca-days">${DAYS.map(d => `<option value="${d}"${d === 14 ? " selected" : ""}>${d} days</option>`).join("")}</select></div>
        <div><label class="flabel" for="ca-pass">Password (optional)</label><input id="ca-pass" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="No password"></div></div>
        <p class="hintline" id="ca-sum" role="status"></p>`,
      wire: dlg => {
        dlg.classList.add("ca-make");
        const paint = () => { const n = pick(dlg).length, words = dlg.querySelector('[type="submit"]'); words.textContent = n ? "Make a link for " + plural(n, "post", "posts") : "Make the link";
          const left = all.length - list.length, bare = pick(dlg).filter(p => !p.date).length;
          $("#ca-sum", dlg).textContent = [bare ? plural(bare, "post has", "posts have") + " no date. An approval is saved, and the post waits until you give it one." : "", left ? plural(left, "post is", "posts are") + " already posted and stays out." : ""].filter(Boolean).join(" "); };
        dlg.addEventListener("change", paint); paint();
      },
      onOk: dlg => make(dlg, pick(dlg)) });
    function pick(dlg) { return [...dlg.querySelectorAll("[data-ca-group]:checked")].flatMap(b => groups[+b.dataset.caGroup]); }
  }

  /* The client sees what the server has, so everything that is newer here goes there first. */
  async function toServer(list) {
    const fresh = () => list.map(p => posts.find(x => x.id === p.id)).filter(Boolean);
    let now = fresh(), left = 0;
    const withFiles = now.filter(p => Array.isArray(p.files) && p.files.length);
    if (withFiles.length && window.OmniMedia?.toServer) {
      await dmOnServer();
      const was = new Map(withFiles.map(p => [p.id, filesForServer(p)])); left = await OmniMedia.toServer(withFiles, filesPlace);
      const sent = withFiles.filter(p => filesForServer(p) !== was.get(p.id));
      /* A team post is saved on the server at once, so its files are told there too */
      if (filesOnServer()) for (const p of sent.filter(x => x.workspace_id && x.server_id)) {
        try { const d = await saveTeamEdit(p, { media_files: filesForServer(p) }); if (d.edit_version) p.edit_version = d.edit_version; if (d.status) p.status = d.status; }
        catch (e) { p.files.forEach(f => { delete f.asset; delete f.asset_at; }); left++; console.warn("The files of a team post were not saved", e); } // tried again next time
      }
      if (sent.length) store.set("sm-posts", posts);
    }
    const waits = () => fresh().filter(p => !p.workspace_id && !onServerAsIs(p));
    if (waits().length) { if (window.OmniSync?.on()) await window.OmniSync.run(); else await backendPushInner(); }
    if (waits().length && window.OmniSync?.on()) { await new Promise(r => setTimeout(r, 1200)); await window.OmniSync.run(); }
    now = fresh();
    return { ids: now.map(p => serverId(p.server_id || (p.workspace_id ? p.id : null))).filter(Boolean), waits: waits().length, left };
  }
  async function make(dlg, list) {
    const name = $("#ca-name", dlg), pass = $("#ca-pass", dlg), days = +$("#ca-days", dlg).value, say = t => { $("#ca-sum", dlg).textContent = t; };
    if (!list.length) return "Tick at least one account.";
    if (list.length > MOST) return `One link holds up to ${MOST} posts. You chose ${list.length}. Choose fewer accounts or a shorter time.`;
    if (new Set(list.map(placeKey)).size > 1) return "One link can hold posts of one team only. Make a second link for the others.";
    if (!name.value.trim() || charCount(name.value.trim()) > 80) { name.focus(); return "Give the link a name of up to 80 characters."; }
    if (pass.value && (pass.value.length < 4 || pass.value.length > 100)) { pass.focus(); return "Use at least 4 characters for the password, or leave it empty."; }
    if (!notSample("sm-posts", list).length) return "These are sample posts. Write your own posts first, then send them to a client.";
    if (notSample("sm-posts", list).length < list.length) return "Some of these are sample posts. They stay on this device, so leave them out.";
    try {
      say("Getting the posts ready on your server");
      const up = await toServer(list);
      if (up.waits || up.ids.length < list.length) return "Not every post is on your server yet. Check the connection under Settings, Server login, then try again.";
      say("Making the link");
      const brand = await window.OmniBrand?.forClient().catch(() => null);
      const d = await beFetch("/api/share-sets", { method: "POST", body: JSON.stringify({ name: name.value.trim(), days, post_ids: up.ids, ...(pass.value ? { password: pass.value } : {}), ...(brand ? { brand } : {}) }) });
      const link = location.origin + location.pathname + "?set=" + encodeURIComponent(d.token) + "&be=" + encodeURIComponent(backend.url);
      const told = { link, name: name.value.trim(), total: d.total, until: String(d.expires_at).slice(0, 10), pass: !!pass.value, left: up.left };
      setTimeout(() => ready(told), 0); void load(); return true;
    } catch (e) {
      say("");
      const old = e.status === 404 && await beFetch("/api/share-sets", { quietRead: true }).then(() => false, x => x.status === 404);
      return old ? "Your server is older than this app and cannot make this link yet. Update the server first." : e.message;
    }
  }
  function ready(d) {
    postDialog({ title: "The link is ready", body: `<p class="sub">Send this link to your client. It works until ${esc(dayPlain(d.until))} and is shown only now.</p>
        <label class="flabel" for="ca-link">Link for ${plural(d.total, "post", "posts")}</label><input id="ca-link" readonly value="${esc(d.link)}">
        <div class="row"><button type="button" class="btn" data-ca="link">Copy link</button><button type="button" class="ghost" data-ca="mail">Copy a message</button><a class="ghost btnlink" href="${esc(d.link)}" target="_blank" rel="noopener noreferrer">See it as your client</a></div>
        ${d.pass ? '<p class="hintline">Send the password in another message, not together with the link.</p>' : ""}${d.left ? `<p class="hintline">${plural(d.left, "photo or video is", "photos or videos are")} not on the server. Your client sees the name of the file instead.</p>` : ""}
        <p class="hintline">The answers appear in Queue, under Client share links, and in the bell.</p>`,
      wire: dlg => { dlg.classList.add("ca-make"); $("#ca-link", dlg).addEventListener("focus", e => e.target.select());
        dlg.addEventListener("click", e => { const b = e.target.closest("[data-ca]"); if (!b) return;
          if (b.dataset.ca === "link") copyInDialog(dlg, d.link, '[data-ca="link"]');
          else copyInDialog(dlg, `Hi, here ${d.total === 1 ? "is one post" : "are " + d.total + " posts"} for you to look at: ${d.name}\n${d.link}\n\nYou can approve each post or ask for a change. The link works until ${dayPlain(d.until)}.`, '[data-ca="mail"]'); }); } });
  }

  /* ---------- the links in Queue, and the bell ---------- */
  let sets = [], loaded = false, again = 0;
  const seenAll = () => { try { return JSON.parse(localStorage.getItem("sm-share-seen") || "{}") || {}; } catch { return {}; } };
  const isOpen = s => !s.revoked && Date.parse(s.expires_at.replace(" ", "T") + "Z") > Date.now();
  const fresh = () => { const seen = seenAll(); return sets.map(s => ({ s, posts: s.posts.filter(p => p.at && p.at > (seen["set:" + s.id] || "")) })).filter(x => x.posts.length); };
  function saw() {
    const seen = seenAll(); let any = false;
    for (const s of sets) if (s.last_answer_at && (seen["set:" + s.id] || "") < s.last_answer_at) { seen["set:" + s.id] = s.last_answer_at; any = true; }
    if (any) try { localStorage.setItem("sm-share-seen", JSON.stringify(seen)); renderNavCounts(); } catch { /* the bell shows them once more */ }
  }
  const looking = () => { const box = $("#share-sets-list"); return !!box && box.checkVisibility(); };
  async function load() {
    if (!backend.token) { sets = []; loaded = false; return paint(); }
    try {
      const d = await beFetch("/api/share-sets", { quietRead: true }); sets = Array.isArray(d.share_sets) ? d.share_sets : []; loaded = true;
      paint(); renderNavCounts();
      /* The server changed posts because of an answer: get them */
      if (fresh().length) { if (window.OmniSync?.on()) void window.OmniSync.run(); if (looking()) saw(); }
    } catch (e) { if (e.status !== 404) console.warn("Client links were not loaded", e); }
  }
  const localPost = id => posts.find(p => serverId(p.server_id) === id || (p.workspace_id && serverId(p.id) === id));
  const STATE = { waiting: "waiting", approved: "approved", changes: "changes asked", changed: "changed after the answer", posted: "posted without an answer" };
  function paint() {
    const list = $("#share-links-list"); if (!list) return;
    let box = $("#share-sets-list");
    if (!box) { box = document.createElement("div"); box.id = "share-sets-list"; list.before(box);
      box.addEventListener("click", e => { const b = e.target.closest("[data-ca]"); if (!b) return; const id = +b.dataset.id;
        if (b.dataset.ca === "close") return closeLink(id, b);
        const p = localPost(id); if (!p) return toast(window.OmniSync?.on() ? "This post is not on this device yet. Try again in a minute" : "Press Get data from server in Settings, Server login, then open the post here"); editPost(p.id); });
      list.closest("details")?.addEventListener("toggle", () => { if (looking()) setTimeout(saw, 1500); }); }
    list.classList.toggle("ca-has-sets", !!sets.length);
    if (!sets.length) { box.innerHTML = ""; return; }
    const asked = s => s.posts.filter(p => p.state === "changes");
    box.innerHTML = `<h3 class="ca-h">Links for many posts</h3><div class="list">${sets.map(s => { const open = isOpen(s), c = s.counts, more = ["changes", "changed", "waiting", "posted"].filter(k => c[k]).map(k => c[k] + " " + (k === "changes" && c[k] === 1 ? "change asked" : STATE[k])).join(", ");
      return `<div class="item ca-set"><div class="main"><div class="meta"><b dir="auto">${esc(s.name)}</b><span class="badge ${open ? "posted" : "closed"}">${s.revoked ? "Closed" : open ? "Open" : "Ended"}</span><span>${open ? "Until " + esc(dayPlain(s.expires_at.slice(0, 10))) : "Made " + esc(dayPlain(s.created_at.slice(0, 10)))}</span>${s.has_password ? "<span>With password</span>" : ""}</div>
        <p class="ca-line"><b>${c.approved} of ${s.total} approved</b>${more ? `<span>${esc(more)}</span>` : ""}</p><span class="ca-bar" aria-hidden="true"><i data-dyn="--ca-w:${s.total ? Math.round(c.approved / s.total * 100) : 0}%"></i></span>
        ${asked(s).length ? `<ul class="ca-asked">${asked(s).slice(0, 20).map(p => `<li><div><b dir="auto">${esc(p.by || "Your client")}</b> <span>${esc(p.platform + (p.account ? " " + p.account : "") + (validDate(p.date) ? ", " + dayPlain(p.date) : ""))}</span><p dir="auto">${esc(p.note || "")}</p></div><button type="button" class="ghost small" data-ca="open" data-id="${+p.id}">Open the post</button></li>`).join("")}</ul>` : ""}</div>
        <div class="acts">${open ? `<button type="button" class="plain" data-ca="close" data-id="${+s.id}" aria-label="Close the link ${esc(s.name)}">Close link</button>` : ""}</div></div>`; }).join("")}</div><h3 class="ca-h">Links for one post</h3>`;
  }
  async function closeLink(id, btn) {
    if (!(await askConfirm("Close this link? Your client can no longer open it. The answers stay here."))) return;
    return withBusy(btn, async () => { try { await beFetch("/api/share-sets/" + id, { method: "DELETE" }); toast("Link closed"); await load(); } catch (e) { toast("The link is still open: " + e.message); } });
  }
  /* For the bell: every asked change on its own, approvals as one line for each link */
  function news() {
    return fresh().flatMap(({ s, posts: list }) => {
      const at = p => Date.parse(p.at.replace(" ", "T") + "Z"), out = list.filter(p => p.state === "changes").slice(0, 10).map(p => ({ id: "ask-" + s.id + "-" + p.id + "-" + p.at, kind: "posts", plat: p.platform, rank: 2, t: at(p),
        title: (p.by || "Your client") + " asks for a change", sub: p.note, when: s.name, tag: "Change", cls: "due", go: "share" }));
      const yes = list.filter(p => p.state === "approved");
      if (yes.length) out.push({ id: "yes-" + s.id + "-" + s.last_answer_at, kind: "posts", icon: "Client", rank: 3, t: Math.max(...yes.map(at)), title: `${s.counts.approved} of ${s.total} approved`, sub: s.name, when: "", tag: "Approved", cls: "info", go: "share" });
      return out;
    });
  }
  const count = () => fresh().reduce((n, x) => n + x.posts.length, 0);

  /* ---------- the page of the client ---------- */
  async function clientPage(token, be) {
    let at; try { at = new URL(be); } catch { return; }
    if (at.username || at.password || at.search || at.hash || (at.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(at.hostname))) return;
    const base = be.replace(/\/+$/, "") + "/api/share-set/" + encodeURIComponent(token), dlg = document.createElement("dialog"), open = new Set(), words = new Map(), blobs = [];
    dlg.className = "ca-page share-view"; dlg.setAttribute("aria-label", "Posts to approve"); dlg.innerHTML = '<div class="ca-in" data-client-top tabindex="-1"></div>'; document.body.append(dlg);
    dlg.addEventListener("cancel", e => e.preventDefault()); /* there is nothing behind this page for a client */
    dlg.addEventListener("keydown", e => { if (e.key === "Escape") e.preventDefault(); e.stopPropagation(); });
    const inside = $(".ca-in", dlg); let d = null, password, who = "", busy = false, asking = false, last = "";
    try { who = sessionStorage.getItem("ca-name") || ""; } catch { /* asked again */ }
    dlg.showModal();
    const words$ = async res => { const j = await res.json().catch(() => ({})); if (!res.ok) { const e = new Error(j.error || "Something went wrong. Try again."); Object.assign(e, { status: res.status, code: j.code, data: j }); throw e; } return j; };
    const send = async (path, body) => { let res; try { res = await post$(base + path, { ...body, ...(password ? { password } : {}) }); } catch { const e = new Error("No connection. Check your internet and try again."); e.code = "offline"; throw e; } return words$(res); };

    async function reload() {
      if (!d) inside.innerHTML = '<p class="ca-wait" role="status">Opening the posts</p>';
      try { d = await send("/open", {}); draw(); }
      catch (e) {
        if (["password_needed", "password_wrong", "too_many_tries"].includes(e.code)) return lock(e.code === "password_needed" ? "" : e.message);
        inside.innerHTML = `<div class="ca-end"><h1>${e.code === "offline" ? "No connection" : "This link does not work any more"}</h1><p>${e.code === "offline" ? "Check your internet, then try again." : "It was closed or its time is over. Ask the person who sent it for a new one."}</p>${e.code === "offline" || e.status === 429 || e.status >= 500 ? '<button type="button" class="btn" data-c="again">Try again</button>' : ""}</div>`;
      }
    }
    function lock(err) {
      password = undefined;
      inside.innerHTML = `<form class="ca-end" data-c-form="pass" novalidate><h1>This link has a password</h1><p>The person who sent you the link has it.</p><label class="flabel" for="cap-pass">Password</label><input id="cap-pass" type="password" autocomplete="off"${err ? ' aria-invalid="true"' : ""} aria-describedby="cap-err"><p class="field-error" id="cap-err" role="alert">${esc(err)}</p><button type="submit" class="btn">Open the posts</button></form>`;
      $("#cap-pass", dlg).focus();
    }
    const left = () => d.posts.filter(p => ["waiting", "changed"].includes(p.state) && p.status !== "posted");
    const place = z => z && z !== Intl.DateTimeFormat().resolvedOptions().timeZone ? " (" + z.split("/").pop().replace(/_/g, " ") + " time)" : "";
    const TAG = { approved: ["posted", "Approved"], changes: ["due", "You asked for a change"], changed: ["review", "Changed since your answer"], posted: ["posted", "Already posted"], waiting: ["", ""] };
    function files(p) {
      if (!p.files.length) return safeUrl(p.media) ? (picLink(p.media) ? `<div class="ca-pics"><figure><img alt="Picture of this post" src="${esc(picLink(p.media))}"></figure></div>` : `<p class="ca-media">Media: <a href="${esc(safeUrl(p.media))}" target="_blank" rel="noopener noreferrer">${esc(sliceChars(p.media, 80))}</a></p>`) : "";
      return `<div class="ca-pics${p.files.length > 1 ? " many" : ""}"${p.files.length > 1 ? ` tabindex="0" role="group" aria-label="${p.files.length} pictures and videos, scroll sideways"` : ""}>${p.files.map((f, i) => `<figure>${!f.url ? `<div class="ca-nofile"><b dir="auto">${esc(f.name || "File")}</b><span>This ${f.kind === "video" ? "video" : "picture"} is not online yet. Ask for it.</span></div>` : f.kind === "video" ? `<video controls playsinline preload="none" data-c-src="${esc(f.url)}"${f.poster ? ` data-c-poster="${esc(f.poster)}"` : ""} aria-label="${esc(f.alt || "Video " + (i + 1))}"></video>` : `<img data-c-src="${esc(f.url)}" alt="${esc(f.alt || "Picture " + (i + 1) + " of this post")}">`}${p.files.length > 1 ? `<figcaption>${i + 1} of ${p.files.length}</figcaption>` : ""}</figure>`).join("")}</div>`;
    }
    function card(p) {
      const [cls, tag] = TAG[p.state] || TAG.waiting, done = p.state === "approved", say = open.has(p.id), name = esc(p.platform + (p.time ? " at " + clockText(p.time) : ""));
      return `<article class="ca-post is-${esc(p.state)}" data-c-post="${+p.id}" tabindex="-1"><header>${platChip(p.platform)}<div><b>${esc(p.platform)}</b><span dir="auto">${esc([p.account, p.time ? clockText(p.time) + place(p.timezone) : ""].filter(Boolean).join(", "))}</span></div>${tag ? `<span class="badge ${cls}">${tag}</span>` : ""}</header>
        ${files(p)}<p class="ca-text" dir="auto">${esc(p.text)}</p>${p.comment ? `<p class="ca-comment"><b>First comment</b> <span dir="auto">${esc(p.comment)}</span></p>` : ""}${p.carousel_slides_private ? '<p class="ca-media">The slides of this post are not shown here. Ask for them.</p>' : ""}
        ${p.state === "changes" ? `<p class="ca-comment"><b>You wrote</b> <span dir="auto">${esc(p.request)}</span></p>` : ""}${p.due_now && !done && p.state !== "posted" ? '<p class="ca-media">The planned time has passed. After your approval this post can go out right away.</p>' : ""}
        ${p.state === "posted" || p.status === "posted" ? "" : say ? `<form class="ca-say" data-c-form="ask" novalidate><label class="flabel" for="ca-ask-${+p.id}">What should change?</label><textarea id="ca-ask-${+p.id}" dir="auto" rows="3" placeholder="For example: please use the photo with the blue door">${esc(words.get(p.id) || "")}</textarea><p class="field-error" role="alert"></p><div class="ca-acts"><button type="button" class="ghost" data-c="cancel">Cancel</button><button type="submit" class="btn">Send</button></div></form>`
          : `<div class="ca-acts">${done ? "" : `<button type="button" class="btn" data-c="yes" aria-label="Approve ${name}">Approve</button>`}<button type="button" class="ghost" data-c="ask" aria-label="${p.state === "changes" ? "Write again about" : "Ask for a change to"} ${name}">${p.state === "changes" ? "Write again" : "Ask for a change"}</button></div>`}</article>`;
    }
    function draw() {
      const typing = document.activeElement?.id, top = inside.scrollTop, n = left().length, c = d.counts, days = [];
      for (const p of d.posts) { const g = days.at(-1); g && g.date === (p.date || "") ? g.list.push(p) : days.push({ date: p.date || "", list: [p] }); }
      blobs.splice(0).forEach(u => URL.revokeObjectURL(u)); let month = "";
      inside.innerHTML = `<header class="ca-head"><h1 dir="auto">${esc(d.name)}</h1><p>Look at each post, then approve it or say what should change. The link works until ${esc(dayPlain(d.expires_at.slice(0, 10)))}.</p>
          <p class="ca-line" role="status"><b>${c.approved} of ${d.posts.length} approved</b>${c.changes ? `<span>${plural(c.changes, "change", "changes")} asked</span>` : ""}</p><span class="ca-bar" aria-hidden="true"><i></i></span>
          <label class="flabel" for="cap-name">Your name (optional)</label><input id="cap-name" autocomplete="name" dir="auto" value="${esc(who)}"></header>
        ${d.posts.length ? days.map(g => { const m = monthOf(g.date), h = m !== month && days.some(x => monthOf(x.date) !== m) ? `<h2 class="ca-month">${esc(m || "Without a date")}</h2>` : ""; month = m; return `${h}<section><h3 class="ca-day">${esc(dayLong(g.date))}</h3>${g.list.map(card).join("")}</section>`; }).join("") : '<div class="ca-end"><p>There are no posts in this link any more. Ask the person who sent it.</p></div>'}
        <footer class="ca-foot">${!d.posts.length ? "" : n ? asking ? `<span role="alert">Approve ${n === 1 ? "this post" : "these " + n + " posts"}?</span><span class="ca-acts"><button type="button" class="ghost" data-c="no">No</button><button type="button" class="btn" data-c="all">Yes, approve ${n}</button></span>` : `<span>${plural(n, "post", "posts")} left</span><button type="button" class="btn" data-c="rest">Approve all that are left</button>` : `<span role="status">${c.changes ? "All answered. The posts you asked about come back here when they are changed." : "All answered. You can close this page."}</span>`}</footer>`;
      const bar = $(".ca-head .ca-bar i", dlg); bar.style.setProperty("--ca-w", (d.posts.length ? c.approved / d.posts.length * 100 : 0) + "%");
      window.OmniBrand?.paintClient(dlg, d.brand); media(); inside.scrollTop = top;
      if (typing) document.getElementById(typing)?.focus({ preventScroll: true });
    }
    /* Pictures are on the server of the sender. A signed address opens each of them for an hour. */
    function media() {
      const look = new IntersectionObserver(list => list.forEach(x => { if (!x.isIntersecting) return; look.unobserve(x.target); void fill(x.target); }), { root: inside, rootMargin: "600px" });
      inside.querySelectorAll("[data-c-src]").forEach(el => look.observe(el));
    }
    async function fill(el) {
      const full = u => /^https?:/i.test(u) ? u : be.replace(/\/+$/, "") + u;
      const put = async (u, prop) => {
        u = full(u); if (/^https:/i.test(u)) { el.crossOrigin = "anonymous"; el[prop] = u; return; }
        const res = await fetch(u); if (!res.ok) throw new Error("gone"); const b = URL.createObjectURL(await res.blob()); blobs.push(b); el[prop] = b;
      };
      const gone = () => { const f = el.closest("figure"); if (f && el.isConnected) { const box = document.createElement("div"); box.className = "ca-nofile"; box.innerHTML = "<b>This picture did not load</b><span>Open the link again to see it.</span>"; el.replaceWith(box); } };
      el.addEventListener("error", () => { if (el.crossOrigin && !el.dataset.plain) { el.dataset.plain = "1"; el.removeAttribute("crossorigin"); el.src = full(el.dataset.cSrc); } else gone(); });
      try { if (el.dataset.cPoster) await put(el.dataset.cPoster, "poster").catch(() => {}); await put(el.dataset.cSrc, "src"); } catch { gone(); }
    }
    const tell = t => { let el = $(".ca-tell", dlg); if (!el) { el = document.createElement("div"); el.className = "ca-tell"; el.setAttribute("role", "status"); dlg.append(el); } el.textContent = t; el.classList.add("on"); clearTimeout(tell.t); tell.t = setTimeout(() => el.classList.remove("on"), 4500); };
    async function answer(body, el, said) {
      if (busy) return; busy = true; dlg.classList.add("is-busy"); if (el) el.setAttribute("aria-busy", "true");
      try { const r = await send("/answer", { name: who.trim(), ...body }); d = { ...d, posts: r.posts, counts: r.counts }; asking = false; body.posts.forEach(x => { if (r.posts.find(p => p.id === x.id)?.state === (body.decision === "approve" ? "approved" : "changes")) { open.delete(x.id); words.delete(x.id); } }); draw(); tell(typeof said === "function" ? said(r) : said); return r; }
      catch (e) {
        if (["password_needed", "password_wrong", "too_many_tries"].includes(e.code)) return lock(e.message);
        if (e.code === "review_changed") { d = { ...d, posts: e.data.posts, counts: e.data.counts }; draw(); }
        else if (e.status === 404 || e.code === "already_posted") void reload();
        tell(e.message); return null;
      } finally { busy = false; dlg.classList.remove("is-busy"); if (el?.isConnected) el.removeAttribute("aria-busy"); }
    }
    const seen = p => ({ id: p.id, version: p.version });
    const next = id => { const list = d.posts, i = list.findIndex(p => p.id === id), to = list.slice(i + 1).find(p => ["waiting", "changed"].includes(p.state) && p.status !== "posted"); const el = $(`[data-c-post="${+(to || list[i]).id}"]`, dlg); if (el) { el.focus({ preventScroll: true }); if (to) el.scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" }); } };
    dlg.addEventListener("click", async e => {
      const b = e.target.closest("[data-c]"); if (!b || busy) return; const does = b.dataset.c, id = +b.closest("[data-c-post]")?.dataset.cPost, p = d?.posts.find(x => x.id === id);
      if (does === "again") return reload();
      if (does === "rest" || does === "no") { asking = does === "rest"; draw(); return $(`[data-c="${asking ? "all" : "rest"}"]`, dlg)?.focus(); }
      if (does === "all") return void answer({ decision: "approve", rest: true, posts: left().map(seen) }, b, r => plural(r.recorded, "post", "posts") + " approved" + (r.skipped ? ". " + plural(r.skipped, "post was", "posts were") + " changed meanwhile, look again" : "")).then(r => r && inside.focus({ preventScroll: true }));
      if (!p) return;
      if (does === "yes") return void answer({ decision: "approve", posts: [seen(p)] }, b, "Approved").then(r => r && next(id));
      if (does === "ask") { open.add(id); draw(); return $("#ca-ask-" + id, dlg)?.focus(); }
      if (does === "cancel") { open.delete(id); draw(); return $(`[data-c-post="${id}"] [data-c="ask"]`, dlg)?.focus(); }
    });
    dlg.addEventListener("input", e => { if (e.target.id === "cap-name") { who = e.target.value; try { sessionStorage.setItem("ca-name", who); } catch { /* asked again */ } } else if (/^ca-ask-/.test(e.target.id)) words.set(+e.target.id.slice(7), e.target.value); });
    dlg.addEventListener("submit", async e => {
      e.preventDefault(); const f = e.target, err = $(".field-error", f);
      if (f.dataset.cForm === "pass") { password = $("#cap-pass", f).value; if (!password) { err.textContent = "Type the password."; return $("#cap-pass", f).focus(); } const b = $('[type="submit"]', f); b.setAttribute("aria-busy", "true"); await reload(); return; }
      const id = +f.closest("[data-c-post]").dataset.cPost, text = $("textarea", f).value.trim();
      if (!text) { err.textContent = "Write what should change."; return $("textarea", f).focus(); }
      if (charCount(text) > 2000) { err.textContent = "Use up to 2,000 characters."; return; }
      const r = await answer({ decision: "changes", body: text, posts: [seen(d.posts.find(p => p.id === id))] }, $('[type="submit"]', f), "Sent. The post comes back here when it is changed."); if (r) next(id);
    });
    /* Coming back to the page later: show what changed meanwhile, but never while something is written */
    document.addEventListener("visibilitychange", () => { if (!document.hidden && d && !busy && !open.size && Date.now() - again > 60000) { again = Date.now(); void reload(); } });
    again = Date.now(); await reload();
  }

  const q = new URLSearchParams(location.search);
  if (q.get("set") && q.get("be")) { void clientPage(q.get("set"), q.get("be")); }
  else { setTimeout(load, 4000); setInterval(() => { if (backend.token && !document.hidden) void load(); }, 300000); }
  window.OmniClientApproval = { start, toServer, load, news, count, isLoaded: () => loaded };
})();
