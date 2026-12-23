/* Links that count: Library > Links, and the "Count clicks" button under a text.
   The server keeps the short addresses and counts (backend/src/shortlinks.js). This browser keeps a copy in "sm-links",
   so a text can always be turned back into its full links, also without a connection.

   For other pages:
     OmniLinks.attach(field, { place, name, contact })   puts the button under a text field
     await OmniLinks.swap(text, { back, contact, name })  -> { text, made, links, problem }
     OmniLinks.ready()                                    -> { ok, why, title, text }
   An item: { id, kind: "counted" | "words", name, slug, url, target, clicks, last, made, contact, auto, told, post, days } */
(() => {
  "use strict";
  const KEY = "sm-links", MAX = 500, DAY = 864e5, $ = id => document.getElementById(id);
  let items = [], total = 0, state = "idle", problem = "", busy = null, tidying = false, sort = "new", readAt = 0;
  const fresh = new Set(); /* made while the list was on its way: the answer does not know them yet */

  /* ---------- the saved copy ---------- */
  const line = (v, n) => typeof v === "string" ? v.replace(/[\u0000-\u001F\u007F\u202A-\u202E\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim().slice(0, n) : "";
  const web = v => { try { const u = new URL(line(v, 2048)); return /^https?:$/.test(u.protocol) && !u.username && !u.password ? u.href : ""; } catch { return ""; } };
  const count = v => Number.isFinite(+v) && +v > 0 ? Math.min(1e12, Math.floor(+v)) : 0;
  const stamp = v => { const t = Date.parse(typeof v === "string" ? v : ""); return Number.isFinite(t) ? new Date(t).toISOString() : ""; };
  function clean(x) {
    if (!x || typeof x !== "object") return null;
    const url = web(x.url), target = web(x.target), id = /^[A-Za-z0-9_-]{1,80}$/.test(x.id || "") ? x.id : "";
    if (!url || !target || !id) return null;
    const out = { id, kind: x.kind === "words" ? "words" : "counted", name: line(x.name, 120), slug: /^[A-Za-z0-9_-]{3,48}$/.test(x.slug || "") ? x.slug : "", url, target,
      clicks: count(x.clicks), last: stamp(x.last), made: stamp(x.made) || new Date(0).toISOString() };
    if (/^[A-Za-z0-9_-]{1,80}$/.test(String(x.contact || ""))) { out.contact = String(x.contact); out.told = stamp(x.told); }
    if (x.auto === true) out.auto = true;
    if (count(x.post)) out.post = count(x.post);
    if (Array.isArray(x.days)) out.days = x.days.slice(-90).map(count);
    return out;
  }
  const isSample = x => x.id.startsWith("demo-link-");
  function load() {
    let saved = []; try { saved = JSON.parse(localStorage.getItem(KEY)) || []; } catch { /* a broken copy starts empty, the server has the links */ }
    const ids = new Set();
    items = (Array.isArray(saved) ? saved : []).map(clean).filter(x => x && !ids.has(x.id) && ids.add(x.id)).slice(0, MAX);
    total = items.length;
    list();
  }
  function save(next) {
    const before = items; items = next.slice(0, MAX);
    if (items.length ? store.set(KEY, items) : (localStorage.removeItem(KEY), true)) return true;
    items = before; return false;
  }

  /* ---------- can clicks be counted? ---------- */
  const base = () => String(backend.url || "").trim().replace(/\/+$/, "");
  const PRIVATE = /^(?:localhost|.*\.(?:localhost|local|lan|internal|home)|127\..*|10\..*|192\.168\..*|169\.254\..*|172\.(?:1[6-9]|2\d|3[01])\..*|0\.0\.0\.0|\[.*\]|[^.]+)$/i;
  function ready() {
    let u = null; try { u = new URL(base()); } catch { /* no address yet */ }
    const no = (why, title, text) => ({ ok: false, why, title, text });
    if (!u) return no("server", "Counting clicks needs a server", "A short link opens your server first, and the server counts it. No server address is set in this app.");
    if (!backend.token) return no("login", "Log in to count clicks", "Your server keeps the short links and counts how often they are opened. Log in to it first.");
    if (u.protocol !== "https:" || PRIVATE.test(u.hostname)) return no("local", "Your server is not on the internet", "It runs at " + u.host + ", which other people cannot open. Put it online with an https address, and short links work for everyone.");
    if (typeof myRole === "string" && myRole === "viewer") return no("viewer", "You can look, not change", "An editor of this workspace can make short links.");
    return { ok: true, why: "", title: "", text: "" };
  }

  /* ---------- links in a text ---------- */
  const SHORT = /\/r\/([A-Za-z0-9_-]{3,48})\/?$/;
  /* Finds what a person would call a link, without the full stop after it. A link with a placeholder inside stays as it is. */
  function find(text) {
    const out = [];
    for (const m of String(text ?? "").matchAll(/(?:https?:\/\/|www\.)[^\s<>"']+/gi)) {
      let raw = m[0].replace(/[.,!?;:*~]+$/, "");
      while (raw.endsWith(")") && (raw.match(/\)/g) || []).length > (raw.match(/\(/g) || []).length) raw = raw.slice(0, -1).replace(/[.,!?;:*~]+$/, "");
      const url = web(/^www\./i.test(raw) ? "https://" + raw : raw);
      if (url && !/[{}[\]]|%7B|%7D/i.test(raw) && /\.[^.]/.test(new URL(url).hostname)) out.push({ raw, url, at: m.index });
    }
    return out;
  }
  const byUrl = url => items.find(x => x.kind === "counted" && (x.url === url || x.url === url.replace(/\/$/, "")));
  const isShort = url => !!byUrl(url) || (SHORT.test(new URL(url).pathname) && !!base() && url.startsWith(base() + "/r/"));
  const rebuild = (text, swaps) => { let out = "", from = 0; swaps.forEach(s => { out += text.slice(from, s.at) + s.to; from = s.at + s.raw.length; }); return out + text.slice(from); };

  async function swap(text, opts = {}) {
    text = String(text ?? "");
    const out = { text, made: 0, links: [], problem: "" }, swaps = [];
    if (opts.back) {
      for (const l of find(text)) if (isShort(l.url)) {
        const item = byUrl(l.url);
        if (item) { swaps.push({ ...l, to: item.target }); out.links.push(item); }
        else out.problem = "The full address of this short link is not known here. Open Library, Links once to load it.";
      }
      return { ...out, text: rebuild(text, swaps) };
    }
    const can = ready(); if (!can.ok) return { ...out, problem: can.text, why: can.why };
    const known = opts.known || new Map();
    for (const l of find(text)) {
      if (isShort(l.url)) continue;
      let item = known.get(l.url);
      if (!item) {
        try { item = await make({ target: l.url, name: opts.name, contact: opts.contact, auto: !opts.contact }); }
        catch (e) { out.problem = "The short link could not be made. " + e.message; break; }
        known.set(l.url, item); out.made++;
      }
      swaps.push({ ...l, to: item.url }); out.links.push(item);
    }
    return { ...out, text: rebuild(text, swaps) };
  }

  /* ---------- the server ---------- */
  const inSpace = body => typeof workspaceId === "number" && workspaceId ? { ...body, workspace_id: workspaceId } : body;
  function fromServer(s, old = {}) {
    return clean({ ...old, id: s.id, kind: "counted", name: s.name ?? old.name, slug: s.slug, url: s.external_short_url || base() + s.local_path, target: s.target_url,
      clicks: s.clicks_count, last: s.last_clicked_at || "", made: s.created_at, contact: s.contact_id || "", post: s.post_id || 0 });
  }
  const send = (method, path, body) => beFetch("/api/short-links" + path, { method, quiet: true, ...(body ? { body: JSON.stringify(body) } : {}) }).catch(e => { throw new Error(plain(e.message)); });
  /* The server speaks in field names; a person reads this */
  const plain = m => /already taken/.test(m) ? "This ending is already in use. Choose another one."
    : /3-48/.test(m) ? "Use 3 to 48 letters, numbers or hyphens for the ending." : /reserved/.test(m) ? "This ending is kept for the server. Choose another one."
    : /Maximum of/.test(m) ? "This workspace has 5,000 links, which is the limit. Delete old ones first." : /already a short link/.test(m) ? "This address is already a short link."
    : /target_url/.test(m) ? "Enter a complete web address that starts with https://" : m;
  async function make({ target, name = "", slug = "", contact = "", auto = false }) {
    const d = await send("POST", "", inSpace({ target_url: target, name: name || "", ...(slug ? { slug } : {}), ...(contact ? { contact_id: contact } : {}) }));
    const item = fromServer(d.short_link, auto ? { auto: true } : {});
    if (!item) throw new Error("The server gave no usable address.");
    if (busy) fresh.add(item.id);
    save([item, ...items.filter(x => x.id !== item.id)]); total++; list();
    return item;
  }
  function refresh() {
    if (!backend.token || !base()) return Promise.resolve(false);
    if (busy) return busy;
    state = "busy"; fresh.clear(); list();
    return busy = (async () => {
      try {
        const rows = []; let all = 0;
        for (let from = 0; from < MAX; from += 200) {
          const d = await beFetch("/api/short-links?limit=200&offset=" + from + (workspaceId ? "&workspace_id=" + workspaceId : ""), { quietRead: true });
          rows.push(...(d.short_links || [])); all = d.total || rows.length;
          if (rows.length >= all || !(d.short_links || []).length) break;
        }
        const old = new Map(items.map(x => [x.id, x]));
        const got = rows.map(s => fromServer(s, old.get(s.id))).filter(Boolean), have = new Set(got.map(x => x.id));
        save([...got, ...items.filter(x => x.kind === "words" || isSample(x) || fresh.has(x.id) && !have.has(x.id))].sort((a, b) => a.made < b.made ? 1 : -1));
        total = all + items.length - got.length; state = "idle"; problem = ""; readAt = Date.now();
        tell(); fillPosts(); await tidy(); await join();
        return true;
      } catch (e) { state = "error"; problem = e.message; return false; }
      finally { busy = null; list(); }
    })();
  }

  /* ---------- posts ---------- */
  const wordsOf = p => [p.text, p.comment, ...Object.values(p.variants && typeof p.variants === "object" ? p.variants : {})].filter(t => typeof t === "string");
  /* short address -> the posts that carry it */
  function carriers() {
    const by = new Map(), known = new Map(items.filter(x => x.kind === "counted").map(x => [x.url, x]));
    if (known.size) posts.forEach(p => new Set(wordsOf(p).flatMap(t => find(t).map(l => l.url.replace(/\/$/, "")))).forEach(u => { if (known.has(u)) by.set(u, [...(by.get(u) || []), p]); }));
    return by;
  }
  /* The clicks of a posted post. A number from the platform or one typed by hand is never touched. A link that several posts share counts for none. */
  function fillPosts() {
    const sums = new Map();
    carriers().forEach((list, url) => { if (list.length === 1 && list[0].status === "posted") sums.set(list[0], (sums.get(list[0]) || 0) + byUrl(url).clicks); });
    let changed = false;
    sums.forEach((n, p) => {
      const info = p.result_info || {};
      if ((info.got || {}).clicks !== undefined || (p.result_clicks && p.result_clicks !== info.links) || n === (info.links || 0) && n === (p.result_clicks || 0)) return;
      p.result_clicks = n; p.result_info = cleanResultInfo({ ...info, links: n }) || undefined; changed = true;
    });
    if (changed && store.set("sm-posts", posts)) refreshPostViews();
  }
  /* A post that goes to several accounts starts with one short link. Each post gets its own, so the clicks can be told apart.
     A post that is out, a post of a team and a link with an ending of its own stay as they are. */
  async function tidy() {
    if (tidying || !ready().ok) return;
    tidying = true; let changed = 0;
    try {
      for (const [url, list] of carriers()) {
        const item = byUrl(url);
        if (list.length < 2 || !item || !item.auto || item.contact) continue;
        const keep = list.find(p => p.status === "posted") || list[0];
        for (const p of list) {
          if (p === keep || p.status === "posted" || p.workspace_id || changed >= 40) continue;
          const own = await make({ target: item.target, name: item.name, auto: true });
          const swapIn = t => rebuild(t, find(t).filter(l => l.url.replace(/\/$/, "") === url).map(l => ({ ...l, to: own.url })));
          p.text = swapIn(p.text || ""); if (p.comment) p.comment = swapIn(p.comment);
          if (p.variants) Object.keys(p.variants).forEach(k => { if (typeof p.variants[k] === "string") p.variants[k] = swapIn(p.variants[k]); });
          changed++;
        }
      }
    } catch { /* they share the link until the next time */ } finally { tidying = false; }
    if (changed && store.set("sm-posts", posts)) refreshPostViews();
  }
  /* Tells the server which post a link belongs to, for its own reports */
  async function join() {
    if (!ready().ok) return;
    let left = 25;
    for (const [url, list] of carriers()) {
      const item = byUrl(url), id = list.length === 1 ? +list[0].server_id || 0 : 0;
      if (!item || !id || item.post === id || !left--) continue;
      try { await send("PATCH", "/" + item.id, { post_id: id }); item.post = id; } catch { item.post = id; /* the post is not in this workspace: do not ask again */ }
    }
    store.set(KEY, items);
  }

  /* ---------- one person ---------- */
  const people = () => { try { return window.OmniContacts?.load?.() || []; } catch { return []; } };
  const personLine = c => [c.name || c.handle || c.email || c.phone, c.phone || c.email || c.handle].filter((x, i, a) => x && a.indexOf(x) === i).join(", ");
  function tell() {
    let changed = false;
    items.filter(x => x.contact && x.last && !isSample(x) && x.last > (x.told || "")).forEach(x => {
      const c = window.OmniContacts?.get?.(x.contact);
      if (c) OmniContacts.upsert({ name: c.name, email: c.email, phone: c.phone, handle: c.handle, channel: c.channel,
        note: "Opened the link " + title(x) + " on " + when(x.last) + (x.clicks > 1 ? ", " + x.clicks + " times in all" : "") }, { dedupeTimeline: true });
      x.told = x.last; changed = true;
    });
    if (changed) store.set(KEY, items);
  }

  /* ---------- words ---------- */
  const when = iso => { const d = new Date(iso), p = n => String(n).padStart(2, "0"); return d.getDate() + " " + d.toLocaleDateString("en-GB", { month: "short" }) + (d.getFullYear() === new Date().getFullYear() ? "" : " " + d.getFullYear()) + ", " + clockText(p(d.getHours()) + ":" + p(d.getMinutes())); };
  const many = (n, one, more) => fmtNum(n) + " " + (n === 1 ? one : more);
  const bare = url => url.replace(/^https?:\/\/(?:www\.)?/i, "").replace(/\/$/, "");
  const cut = (t, n) => t.length > n ? t.slice(0, n - 1) + "…" : t;
  const title = x => x.name || cut(bare(x.target).split(/[?#]/)[0], 60);
  const ICON = { copy: "Copy", qr: "QR code" };

  /* Adds the words other statistics (such as Google Analytics) read from an address */
  function tagged(url, { source, medium = "social", campaign = "" }) {
    const slug = v => v.trim().toLowerCase().replace(/\s+/g, "-"), u = new URL(url);
    if (slug(source)) { u.searchParams.set("utm_source", slug(source)); u.searchParams.set("utm_medium", slug(medium) || "social"); }
    if (slug(campaign)) u.searchParams.set("utm_campaign", slug(campaign)); else if (slug(source)) u.searchParams.delete("utm_campaign");
    return u.href;
  }
  function typedUrl(v) {
    const c = bioUrlCheck(v, -2), url = web(c.url || safeBioUrl(v)); /* the check of Link in bio; an address may be in that list and here */
    if (url && /\.[^.]/.test(new URL(url).hostname)) return { url, msg: "" };
    return { url: "", msg: !v.trim() ? "Enter the address the link should open." : /^(?:mailto|tel):/.test(c.url || "") || /phone number|email/.test(c.msg) ? "Use a web address that starts with http or https. Other addresses cannot be used here." : c.ok ? "Enter a web address, such as https://your-site.com" : c.msg };
  }

  /* ---------- Library > Links ---------- */
  function mount() {
    const tab = document.querySelector('#s-library [data-libtab="bio"]'), group = document.querySelector('.libgroup[data-libgroup="bio"]');
    if (!tab || !group || $("link-list")) return;
    tab.insertAdjacentHTML("afterend", '<button type="button" class="chipbtn" data-libtab="links" aria-pressed="false">Links</button>');
    tab.nextElementSibling.addEventListener("click", () => { showLibTab("links"); if (Date.now() - readAt > 15000) refresh(); });
    group.insertAdjacentHTML("afterend", `<div class="libgroup lnk" data-libgroup="links">
      <div class="lib-head"><div><h2 class="sectitle">Links</h2><p class="sub lib-tool">Short addresses that count how often they are opened.</p></div>
      <button type="button" class="btn lib-tool" data-lnk="new" id="link-new"></button></div>
      <div class="v-soft lnk-need lib-tool" id="link-need" hidden></div>
      <div class="lnk-bar-top lib-tool" id="link-sum" hidden></div>
      <div class="list v-rows" id="link-list"></div></div>`);
    $("s-library").querySelector('[data-libgroup="links"]').addEventListener("click", onClick);
    $("link-sum").addEventListener("change", e => { sort = e.target.value; list(); });
    group.nextElementSibling.style.display = "none";
  }
  function menu(label, rows) {
    return kebabMenu(label, []).replace("hidden></div>", "hidden>" + rows.filter(Boolean).map(([text, act, id, danger]) => `<button type="button" role="menuitem"${danger ? ' class="danger"' : ""} data-lnk="${act}" data-id="${esc(id)}">${esc(text)}</button>`).join("") + "</div>");
  }
  function row(x) {
    const counted = x.kind === "counted", id = esc(x.id), name = title(x);
    return `<div class="item lnk-row" data-link="${id}"><div class="v-row-main">
      <button type="button" class="v-title lnk-name" data-lnk="${counted ? "stats" : "edit"}" data-id="${id}" dir="auto">${esc(name)}</button>
      <div class="v-meta" dir="ltr"><span class="lnk-short">${esc(cut(bare(counted ? x.url : x.target), 70))}</span>${isSample(x) ? ' <span class="lnk-sample">Sample</span>' : ""}</div></div>
      <div class="lnk-n">${counted ? `<b data-alive="count" data-alive-key="link-${esc(x.id)}">${fmtNum(x.clicks)}</b><span>${x.clicks === 1 ? "click" : "clicks"}${x.last ? ", last " + esc(when(x.last)) : ""}</span>` : "<span>Counted by your website, not here</span>"}</div>
      <div class="acts"><button type="button" class="ghost" data-lnk="copy" data-id="${id}" aria-label="Copy the address of ${esc(name)}">${ICON.copy}</button>
      ${menu("More actions for " + name, [counted && ["Show clicks", "stats", x.id], [ICON.qr, "qr", x.id], ["Edit", "edit", x.id], !counted && ready().ok && ["Count its clicks", "count", x.id], ["Use in a post", "post", x.id], ["Delete", "delete", x.id, true]])}</div></div>`;
  }
  function list() {
    const box = $("link-list"); if (!box) return;
    const q = libQuery(), can = ready();
    const rows = items.filter(x => !q || searchFold([x.name, x.url, x.target].join(" ")).includes(q));
    if (sort === "clicks") rows.sort((a, b) => b.clicks - a.clicks); else if (sort === "last") rows.sort((a, b) => a.last < b.last ? 1 : -1);
    libHits.links = rows.length;
    if (typeof libTab === "string" && libTab !== "links" && !q) return;
    $("link-new").textContent = can.ok ? "New link" : "Add tracking words"; $("link-new").hidden = can.why === "viewer" || !can.ok && !items.length;
    const need = $("link-need"), samples = items.some(isSample);
    need.hidden = can.ok && state !== "error" || !can.ok && !items.length;
    need.innerHTML = need.hidden ? "" : state === "error" && can.ok
      ? `<div><b>The clicks could not be loaded.</b><p>${esc(problem)}</p></div><button type="button" class="ghost" data-lnk="again">Try again</button>`
      : `<div><b>${esc(can.title)}</b><p>${esc(can.text)}${samples ? " The links below are samples and open nothing." : ""}</p></div>${can.why === "viewer" ? "" : '<button type="button" class="ghost" data-lnk="login">Open server login</button>'}`;
    const counted = items.filter(x => x.kind === "counted"), sum = $("link-sum");
    sum.hidden = items.length < 2;
    preserveFocus(() => {
      if (!sum.hidden) sum.innerHTML = `<p>${many(total, "link", "links")}, ${many(counted.reduce((n, x) => n + x.clicks, 0), "click", "clicks")}${total > items.length ? ". Showing the newest " + items.length : ""}${state === "busy" ? ". Loading…" : ""}</p>
        <label class="sr-only" for="link-sort">Sort links</label><select id="link-sort" data-fkey="link-sort">${[["new", "Newest first"], ["clicks", "Most clicks"], ["last", "Last opened"]].map(([v, l]) => `<option value="${v}"${v === sort ? " selected" : ""}>${l}</option>`).join("")}</select>`;
      box.innerHTML = rows.length ? rows.map(row).join("") : q ? "" : can.ok
        ? '<div class="empty"><b>No links yet.</b> Make one here, or press "Count clicks" under a post that has a link.</div>'
        : `<div class="empty"><b>${esc(can.title)}.</b> ${esc(can.text)} Until then you can add tracking words, which your website's own statistics read.<div class="emptyact"><button type="button" class="btn" data-lnk="new">Add tracking words</button>${can.why === "viewer" ? "" : '<button type="button" class="ghost" data-lnk="login">Open server login</button>'}</div></div>`;
    });
  }

  const byId = id => items.find(x => x.id === id);
  function onClick(e) {
    const b = e.target.closest("[data-lnk]"); if (!b) return;
    const x = byId(b.dataset.id), act = b.dataset.lnk;
    if (act === "new") return edit(null);
    if (act === "again") return refresh();
    if (act === "login") return openSettings(true);
    if (!x) return;
    if (act === "copy") copyText(x.url, "Link copied");
    else if (act === "stats") stats(x);
    else if (act === "qr") qr(x);
    else if (act === "edit") edit(x);
    else if (act === "post") addLinkToPost(x.url);
    else if (act === "count") count1(x, b);
    else if (act === "delete") remove(x);
  }
  async function count1(x, b) {
    try {
      const made = await make({ target: x.target, name: x.name });
      save(items.filter(i => i.id !== x.id)); total--; list(); toast("Clicks are counted from now on. Use the new address: " + bare(made.url));
    } catch (e) { toast(e.message); }
  }

  /* Where an address is in use, in words */
  function uses(x) {
    const out = (carriers().get(x.url) || []).map(p => ({ text: (p.status === "posted" ? "Posted on " : "Post for ") + p.platform + (p.date ? ", " + when(p.date + "T" + (p.time || "00:00")) : "") }));
    const has = (key, words) => { let v = ""; try { v = localStorage.getItem(key) || ""; } catch { /* no storage */ } if (find(v.replace(/\\[nrt"]/g, " ")).some(l => l.url === x.url)) out.push({ text: words }); };
    if (bio.some(b => b.url === x.url)) out.push({ text: "Link in bio" });
    has("sm-wa-saved-replies", "Saved replies in WhatsApp"); has("sm-outreach-templates", "Outreach templates"); has("sm-sites", "Sites & Funnels");
    return out;
  }
  async function remove(x) {
    const used = x.kind === "counted" && !isSample(x) ? uses(x) : [];
    if (used.length && !(await askConfirm("This link is still used in " + many(used.length, "place", "places") + ": " + used.slice(0, 3).map(u => u.text).join("; ") + ". After deleting, everyone who opens it gets a page that says the link no longer works.", { okLabel: "Delete link" }))) return;
    const server = x.kind === "counted" && !isSample(x), at = items.indexOf(x);
    if (server) try { if (busy) await busy; await send("DELETE", "/" + x.id); } catch (e) { return toast("The link was not deleted. " + e.message); }
    if (!save(items.filter(i => i.id !== x.id))) return;
    total--; renderLibrary();
    toast("Link deleted", async () => {
      if (server) try { await send("POST", "/" + x.id + "/restore", {}); } catch (e) { return toast("The link could not be brought back. " + e.message); }
      const next = items.slice(); next.splice(Math.min(at, next.length), 0, x);
      if (save(next)) { total++; renderLibrary(); }
    });
  }

  /* ---------- windows ---------- */
  const field = (id, label, attrs = "", hint = "") => `<label class="flabel" for="${id}">${label}</label><input id="${id}" autocomplete="off" ${attrs}>${hint ? `<p class="hintline">${hint}</p>` : ""}`;
  const WEB = 'type="url" inputmode="url" autocapitalize="off" spellcheck="false"';
  const PLACES = '<datalist id="lnk-places">' + ["instagram", "facebook", "linkedin", "tiktok", "youtube", "whatsapp", "newsletter", "flyer"].map(v => `<option value="${v}">`).join("") + "</datalist>";
  const wordFields = medium => field("lnk-source", "Where you will use it", 'list="lnk-places" autocapitalize="off" placeholder="instagram"') + PLACES + field("lnk-campaign", "Campaign (optional)", 'autocapitalize="off" placeholder="spring-sale"') + (medium ? field("lnk-medium", "Kind of traffic", 'autocapitalize="off" value="social"') : "");
  const val = (d, id) => (d.querySelector("#" + id)?.value || "").trim();
  const words = d => ({ source: val(d, "lnk-source"), medium: val(d, "lnk-medium") || "social", campaign: val(d, "lnk-campaign") });
  const PRIVACY = "Some links we send you show us that you opened them, and when. We use this only to see whether our message was useful to you. Tell us if you do not want this.";

  /* New link, or a link that exists. Without a server it makes a link with tracking words. */
  function edit(x) {
    const counted = x ? x.kind === "counted" : ready().ok, sample = x && isSample(x), used = x && counted && !sample ? uses(x) : [];
    if (x && counted && !sample && !ready().ok) return need();
    const c = x && x.contact && window.OmniContacts?.get?.(x.contact), folk = counted ? people() : [];
    const body = field("lnk-target", "Address to open", WEB + ' placeholder="https://"') + '<p class="hintline over" id="lnk-problem" role="alert" hidden></p>' + field("lnk-name", "Name", 'dir="auto" maxlength="120" placeholder="Such as Price list"')
      + (counted ? `<details class="lnk-more"${x && (x.contact || !x.auto) ? " open" : ""}><summary>More details</summary>
        <label class="flabel" for="lnk-slug">Own ending (optional)</label><div class="lnk-ending"><span dir="ltr">${esc(cut(bare(sample ? x.url.replace(SHORT, "") : base()), 28))}/r/</span><input id="lnk-slug" maxlength="48" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="price-list"></div>
        ${folk.length || c ? field("lnk-person", "Only for one person (optional)", 'list="lnk-people" placeholder="Name of a contact"') + `<datalist id="lnk-people">${folk.slice(0, 2000).map(p => `<option value="${esc(personLine(p))}">`).join("")}</datalist><div id="lnk-person-note" hidden><p class="hintline">When this link is opened, that goes into the person's history in Contacts. Send it to this person only, and say so in your privacy text.</p><button type="button" class="ghost v-quiet" data-lnk-privacy>Copy a sentence for your privacy text</button></div>` : ""}
        ${x ? "" : wordFields(false)}</details>` : x ? "" : wordFields(true) + '<p class="hintline">Your website\'s own statistics, such as Google Analytics, read these words. Clicks are not counted here.</p>');
    const d = libWindow(x ? "Edit link" : counted ? "New link" : "Add tracking words", body, { save: () => submit(), ok: x ? "Save" : counted ? "Make link" : "Save link" });
    const set = (id, v) => { const el = d.querySelector("#" + id); if (el) el.value = v; };
    set("lnk-target", x ? x.target : ""); if (x) { set("lnk-name", x.name); set("lnk-slug", x.slug); if (c) set("lnk-person", personLine(c)); }
    const personNote = () => { const n = d.querySelector("#lnk-person-note"); if (n) n.hidden = !val(d, "lnk-person"); };
    personNote(); d.querySelector("#lnk-person")?.addEventListener("input", personNote);
    d.querySelector("[data-lnk-privacy]")?.addEventListener("click", () => copyText(PRIVACY, "Sentence copied"));
    d.querySelector("#lnk-slug")?.addEventListener("input", e => { const v = e.target.value.replace(/\s+/g, "-"); if (v !== e.target.value) e.target.value = v; });
    const stop = (msg, id) => { const p = d.querySelector("#lnk-problem"), el = d.querySelector("#" + id); paintLibNote("lnk-problem", msg, "bad"); if (el) { el.closest("details")?.setAttribute("open", ""); (el.closest(".lnk-ending") || el).after(p); el.focus(); } };
    let working = false;
    async function submit() {
      if (working) return;
      const t = typedUrl(val(d, "lnk-target")), name = val(d, "lnk-name"), who = val(d, "lnk-person"), slug = val(d, "lnk-slug"); paintLibNote("lnk-problem", "", "");
      if (!t.url) return stop(t.msg, "lnk-target");
      if (slug && !/^[A-Za-z0-9_-]{3,48}$/.test(slug)) return stop("Use 3 to 48 letters, numbers or hyphens for the ending.", "lnk-slug");
      const person = who ? folk.find(p => personLine(p) === who) || (c && personLine(c) === who ? c : null) : null;
      if (who && !person) return stop("Choose a contact from the list, or leave this empty.", "lnk-person");
      const w = words(d), target = x || !w.source && !w.campaign ? t.url : tagged(t.url, w);
      if (!counted && !x && !w.source) return stop("Say where you will use the link, such as instagram.", "lnk-source");
      if (!x && !counted) {
        const item = clean({ id: "w" + uid(), kind: "words", name, url: target, target, made: new Date().toISOString() });
        if (save([item, ...items])) { total++; d.close(); renderLibrary(); copyText(target, "Link saved and copied"); }
        return;
      }
      if (x && !counted) { if (save(items.map(i => i === x ? clean({ ...x, name, url: target, target }) : i))) { d.close(); renderLibrary(); toast("Link saved"); } return; }
      if (sample) { d.close(); return toast("This is a sample link. Make your own to change its address."); }
      const moved = x && t.url !== x.target, renamed = x && slug && slug !== x.slug;
      if (used.length && (moved || renamed) && !(await askConfirm(renamed ? "This link is used in " + many(used.length, "place", "places") + ". The old address stops working there. Change the ending?" : "Everyone who opens this link from now on goes to the new address, also from posts that are out. Change it?", { okLabel: "Change it" }))) return;
      working = true; const ok = d.querySelector('[type="submit"]'); ok.disabled = true; ok.setAttribute("aria-busy", "true");
      try {
        if (!x) { const made = await make({ target, name, slug: slug.toLowerCase(), contact: person ? String(person.id) : "" }); d.close(); renderLibrary(); copyText(made.url, "Link made and copied"); return; }
        const got = await send("PATCH", "/" + x.id, { name, target_url: t.url, ...(renamed ? { slug } : {}), contact_id: person ? String(person.id) : "" });
        const next = fromServer(got.short_link, { ...x, auto: x.auto && !renamed });
        save(items.map(i => i.id === x.id ? next : i)); d.close(); renderLibrary(); toast("Link saved");
      } catch (e) { stop(e.message, /ending/.test(e.message) ? "lnk-slug" : "lnk-target"); }
      finally { working = false; ok.disabled = false; ok.removeAttribute("aria-busy"); }
    }
  }

  function qr(x) {
    const pic = OmniQR.svg(x.url, "QR code for " + title(x));
    const d = libWindow("QR code", pic ? `<div class="lnk-qr" data-alive="art" data-alive-key="qr-${esc(x.id)}">${pic}</div><p class="lnk-under" dir="ltr">${esc(cut(bare(x.url), 80))}</p><p class="hintline">${x.kind === "counted" ? "Scans are counted like clicks. The code keeps working when you change the address behind it." : "Print it or put it in a picture. Scan it once with your phone before you print."}</p>`
      : '<p class="hintline">This address is too long for a QR code. A short link makes it fit.</p>', pic ? { ok: "Save as picture", save: () => OmniQR.save(x.url, title(x)), focus: '[type="submit"]' } : { focus: "button" });
    d.querySelector(".ask-actions .ghost").textContent = "Close";
  }

  /* ---------- clicks of one link ---------- */
  const dayKey = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const dayWords = key => { const d = new Date(key + "T12:00:00"); return d.getDate() + " " + d.toLocaleDateString("en-GB", { month: "short" }); };
  async function stats(x, span = 30) {
    const d = libWindow(title(x), `<div class="lnk-stats" data-id="${esc(x.id)}"><p class="lnk-addr"><span dir="ltr">${esc(cut(bare(x.url), 60))}</span><button type="button" class="ghost v-quiet" data-copy>Copy</button></p>
      <p class="hintline lnk-to">Opens <a href="${esc(x.target)}" target="_blank" rel="noopener noreferrer" dir="ltr">${esc(cut(bare(x.target), 90))}</a></p><div id="lnk-body"><p class="hintline" role="status">Loading the clicks…</p></div></div>`, { focus: "[data-copy]" });
    d.querySelector("[data-copy]").addEventListener("click", () => copyText(x.url, "Link copied"));
    const here = () => d.open && d.querySelector(`.lnk-stats[data-id="${CSS.escape(x.id)}"]`) && d.querySelector("#lnk-body");
    let got = null;
    try {
      if (isSample(x)) got = { days: (x.days || []).map((n, i, a) => ({ day: dayKey(new Date(Date.now() - (a.length - 1 - i) * DAY)), clicks: n })), sources: [{ site: "instagram.com", clicks: Math.round(x.clicks * .6) }, { site: "linkedin.com", clicks: Math.round(x.clicks * .2) }].filter(s => s.clicks), link: x };
      else {
        const r = await beFetch("/api/short-links/" + x.id + "/stats?days=90&offset=" + -new Date().getTimezoneOffset(), { quietRead: true });
        const link = fromServer(r.short_link, byId(x.id) || x); save(items.map(i => i.id === x.id ? link : i)); tell(); list();
        got = { days: r.days || [], sources: r.sources || [], link };
      }
    } catch (e) { const el = here(); if (el) { el.innerHTML = `<p class="hintline over" role="alert">The clicks could not be loaded. ${esc(e.message)}</p><button type="button" class="ghost" data-again>Try again</button>`; el.querySelector("[data-again]").addEventListener("click", () => stats(byId(x.id) || x, span)); } return; }
    const paint = n => {
      const el = here(); if (!el) return;
      const by = new Map(got.days.map(r => [r.day, r.clicks])), days = Array.from({ length: n }, (_, i) => { const day = dayKey(new Date(Date.now() - (n - 1 - i) * DAY)); return [day, by.get(day) || 0]; });
      const sum = days.reduce((a, r) => a + r[1], 0), top = Math.max(1, ...days.map(r => r[1])), high = top < 4 ? top : Math.ceil(top / 2) * 2, used = isSample(x) ? [] : uses(got.link), known = got.sources.reduce((a, s) => a + s.clicks, 0);
      const best = days.reduce((a, r) => r[1] > a[1] ? r : a, ["", 0]);
      el.innerHTML = `<dl class="v-stats"><div><dt>Clicks in all</dt><dd>${fmtNum(got.link.clicks)}</dd></div>${got.link.last ? `<div><dt>Last click</dt><dd class="lnk-last">${esc(when(got.link.last))}</dd></div>` : ""}</dl>
        ${got.link.clicks ? `<div class="lnk-ch-h"><h3>${fmtNum(sum)} ${sum === 1 ? "click" : "clicks"} in ${n} days</h3><div class="seg" role="group" aria-label="Days shown">${[30, 90].map(v => `<button type="button" class="chipbtn" data-span="${v}" aria-pressed="${v === n}">${v} days</button>`).join("")}</div></div>
        <div class="lnk-ch" role="img" aria-label="Clicks per day for ${n} days. ${best[1] ? "Most on " + dayWords(best[0]) + ": " + best[1] + "." : "No clicks in this time."}"><div class="lnk-ch-y" aria-hidden="true"><span>${fmtNum(high)}</span>${high > 1 && high % 2 === 0 ? `<span>${fmtNum(high / 2)}</span>` : ""}<span>0</span></div>
          <div class="lnk-ch-p${n > 40 ? " dense" : ""}" data-alive-key="link-days">${days.map(([k, v]) => `<i data-tip="${esc(dayWords(k))}: ${v} ${v === 1 ? "click" : "clicks"}"><b data-alive="bar-up"></b></i>`).join("")}<span class="lnk-tip" hidden></span></div>
          <div class="lnk-ch-x" aria-hidden="true"><span>${esc(dayWords(days[0][0]))}</span><span>${esc(dayWords(days[Math.floor(n / 2)][0]))}</span><span>Today</span></div></div>` : '<div class="empty"><b>Not opened yet.</b> The first click shows here a moment after it happens.</div>'}
        ${got.sources.length ? `<h3>Where people came from</h3><ul class="lnk-from">${got.sources.map(s => `<li><span>${esc(s.site)}</span><b>${fmtNum(s.clicks)}</b></li>`).join("")}${got.link.clicks > known ? `<li><span>Not known</span><b>${fmtNum(got.link.clicks - known)}</b></li>` : ""}</ul>` : ""}
        ${used.length ? `<h3>Where you use it</h3><ul class="lnk-from">${used.slice(0, 6).map(u => `<li><span>${esc(u.text)}</span></li>`).join("")}</ul>${used.filter(u => /^Post/.test(u.text)).length > 1 ? '<p class="hintline">Several posts share this address, so their clicks cannot be told apart.</p>' : ""}` : ""}
        ${sum ? `<details class="lnk-more"><summary>Clicks per day as a table</summary><table class="v-table lnk-t"><thead><tr><th scope="col">Day</th><th scope="col" class="v-num">Clicks</th></tr></thead><tbody>${days.filter(r => r[1]).reverse().map(([k, v]) => `<tr><td>${esc(dayWords(k))}</td><td class="v-num">${fmtNum(v)}</td></tr>`).join("")}</tbody></table></details>` : ""}
        <p class="hintline">One person pressing twice within ten seconds counts once. Programs that only read the link for a preview are left out as far as they say who they are.</p>`;
      el.querySelectorAll(".lnk-ch-p>i").forEach((bar, i) => { bar.firstChild.style.height = days[i][1] / high * 100 + "%"; });
      el.querySelectorAll("[data-span]").forEach(b => b.addEventListener("click", () => { paint(+b.dataset.span); here().querySelector(`[data-span="${b.dataset.span}"]`).focus(); }));
      const plot = el.querySelector(".lnk-ch-p"), tip = el.querySelector(".lnk-tip");
      if (!plot) return;
      plot.addEventListener("pointermove", e => {
        const bars = plot.querySelectorAll("i"), box = plot.getBoundingClientRect(), i = Math.max(0, Math.min(bars.length - 1, Math.floor((e.clientX - box.left) / box.width * bars.length)));
        plot.querySelector(".on")?.classList.remove("on"); bars[i].classList.add("on"); tip.hidden = false; tip.textContent = bars[i].dataset.tip;
        const w = tip.offsetWidth; tip.style.setProperty("--x", Math.max(0, Math.min(box.width - w, (i + .5) / bars.length * box.width - w / 2)) + "px");
      });
      plot.addEventListener("pointerleave", () => { tip.hidden = true; plot.querySelector(".on")?.classList.remove("on"); });
    };
    paint(span);
  }

  /* ---------- the button under a text ---------- */
  /* Says what is missing and offers the tracking words instead */
  function need(target) {
    const r = ready();
    libWindow(r.title, `<p class="lnk-say">${esc(r.text)}</p>${target ? '<p class="lnk-say">You can add tracking words now. Your website\'s own statistics, such as Google Analytics, then show which post the visitors came from.</p>' : ""}${r.why === "viewer" ? "" : '<button type="button" class="ghost v-quiet" data-lnk-login>Open server login</button>'}`,
      target ? { ok: "Add tracking words", save: () => wordsFor(target), focus: '[type="submit"]' } : { focus: "button" })
      .querySelector("[data-lnk-login]")?.addEventListener("click", () => { $("lib-dialog").close(); openSettings(true); });
  }
  function wordsFor(el) {
    const first = find(el.value).find(l => !isShort(l.url)); if (!first) return $("lib-dialog")?.close();
    const d = libWindow("Add tracking words", `<p class="lnk-under" dir="ltr">${esc(cut(bare(first.url), 90))}</p>` + wordFields(true) + '<p class="hintline over" id="lnk-problem" role="alert" hidden></p>', { ok: "Add to the link", save() {
      const w = words(d); if (!w.source) { paintLibNote("lnk-problem", "Say where you will use the link, such as instagram.", "bad"); return d.querySelector("#lnk-source").focus(); }
      const now = find(el.value).find(l => l.url === first.url); d.close(); if (!now) return;
      put(el, rebuild(el.value, find(el.value).filter(l => l.url === first.url).map(l => ({ ...l, to: tagged(l.url, w) })))); toast("Tracking words added");
    } });
  }
  function put(el, text) { if (el.value === text) return; el.value = text; el.dispatchEvent(new Event("input", { bubbles: true })); }

  const attached = new Set();
  function attach(el, opts = {}) {
    if (!el || el.dataset.lnkBar) return;
    el.dataset.lnkBar = "1";
    const known = new Map(), bar = document.createElement("div"); bar.className = "lnk-bar"; bar.hidden = true;
    bar.innerHTML = '<button type="button" class="ghost v-quiet"></button><span role="status"></span>';
    (opts.after || el).insertAdjacentElement("afterend", bar);
    const btn = bar.firstElementChild, say = bar.lastElementChild;
    let seen = null;
    const paint = force => {
      if (!force && seen === el.value + "|" + backend.token) return; seen = el.value + "|" + backend.token;
      const all = el.value.length > 4 ? find(el.value) : [], short = all.filter(l => isShort(l.url)).length, full = all.length - short;
      bar.hidden = !all.length; if (!all.length) return;
      btn.dataset.do = full ? "count" : "back";
      btn.textContent = full ? "Count clicks" : all.length > 1 ? "Show the full links" : "Show the full link";
      say.textContent = full ? "" : opts.place === "post" && (window.__crossSelection?.() || []).length ? "Clicks are counted. Each post gets its own short address when you save." : "Clicks are counted.";
    };
    btn.addEventListener("click", () => withBusy(btn, async () => {
      const back = btn.dataset.do === "back", can = ready();
      if (!back && !can.ok) return need(el);
      const o = { back, known, name: typeof opts.name === "function" ? opts.name() : opts.name, contact: typeof opts.contact === "function" ? opts.contact() : opts.contact };
      let before = el.value, r = await swap(before, o);
      while (el.value !== before) { before = el.value; r = { ...await swap(before, o), problem: r.problem }; } /* typed on while waiting: the same links again, nothing new is made for them */
      put(el, r.text); paint(true); if (r.problem) toast(r.problem);
    }));
    el.addEventListener("input", () => paint());
    attached.add({ el, paint }); paint();
  }
  /* A field that was filled or emptied by the app gives no input event */
  const lookAgain = () => setTimeout(() => attached.forEach(a => a.el.isConnected ? a.paint() : attached.delete(a)), 80);
  document.addEventListener("click", lookAgain); document.addEventListener("focusin", lookAgain);

  /* ---------- start ---------- */
  window.addEventListener("omni-post-saved", () => { lookAgain(); if (items.some(x => x.auto)) setTimeout(() => tidy().then(() => { fillPosts(); return join(); }), 300); });
  const again = () => { if (document.visibilityState === "visible" && backend.token && Date.now() - readAt > 3e5 && items.some(x => x.kind === "counted" && !isSample(x))) refresh(); };
  document.addEventListener("visibilitychange", again); setInterval(again, 6e4); setTimeout(again, 3000);

  window.OmniLinks = { attach, swap, ready, find, load, list, refresh, qr: url => { const u = web(url); if (u) qr(byUrl(u) || { id: "x", kind: "words", name: "", url: u, target: u }); }, privacy: PRIVACY };
  mount(); load();
  attach($("p-text"), { place: "post" });
  attach($("bio-url"), { place: "bio", after: $("bio-check"), name: () => $("bio-name").value.trim() });
  if (typeof renderLibrary === "function" && $("s-library")) renderLibrary();
})();
