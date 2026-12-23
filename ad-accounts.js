/* Ad accounts: connects Meta, Google, TikTok and LinkedIn to the Ads page.
   The login itself, its tokens and every request to a platform are on the user's own server.
   Money rule: nothing here can switch an ad on or raise a budget. */
(() => {
  "use strict";
  const PLACES = {
    meta: { name: "Meta", icon: "Facebook", ask: "Use the Facebook login that manages your ads.", manager: "Meta Ads Manager", open: "https://adsmanager.facebook.com/", apps: "https://developers.facebook.com/apps/", site: "Meta for Developers" },
    google: { name: "Google", icon: "Google", ask: "Use the Google login that opens your Google Ads.", manager: "Google Ads", open: "https://ads.google.com/", apps: "https://console.cloud.google.com/apis/credentials", site: "Google Cloud" },
    tiktok: { name: "TikTok", icon: "TikTok", ask: "Use your TikTok for Business login.", manager: "TikTok Ads Manager", open: "https://ads.tiktok.com/", apps: "https://business-api.tiktok.com/portal", site: "TikTok API for Business" },
    linkedin: { name: "LinkedIn", icon: "LinkedIn", ask: "Use the LinkedIn login that manages your ads.", manager: "LinkedIn Campaign Manager", open: "https://www.linkedin.com/campaignmanager/", apps: "https://www.linkedin.com/developers/apps", site: "LinkedIn Developers" }
  };
  const IDS = Object.keys(PLACES);
  const FRESH = 5 * 60000, AGAIN = 60000;
  const safe = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* The platform sends the browser back with a one-time code. It leaves the address before anything else runs. */
  let back = null;
  if (location.hash.startsWith("#campaigns?ads_login=")) {
    back = Object.fromEntries(new URLSearchParams(location.hash.slice(11)));
    history.replaceState(null, "", location.pathname + location.search + "#campaigns");
  }

  /* ---------- What the server says ---------- */
  let data = null, dataKey = "", dataAt = 0, triedAt = 0, asking = null, trouble = "", root = null, onChange = null, setup = "", reading = "";
  const faults = {};
  const server = () => (typeof backend === "object" && backend && backend.url && backend.token ? backend : null);
  const team = () => { let id = typeof workspaceId === "undefined" ? 0 : Number(workspaceId); if (!id) try { id = Number(localStorage.getItem("sm-workspace-id")); } catch { /* private window */ } return id || 0; };
  const keyNow = () => (server() ? [backend.url, backend.email || "", team()].join("|") : "");
  const inTeam = path => path + (team() ? (path.includes("?") ? "&" : "?") + "workspace_id=" + team() : "");
  const get = path => beFetch(inTeam(path), { quietRead: true });
  const send = (method, path, body = {}) => beFetch(method === "DELETE" ? inTeam(path) : path, { method, ...(method === "DELETE" ? {} : { body: JSON.stringify({ ...(team() ? { workspace_id: team() } : {}), ...body }) }) });

  function changed() {
    paint();
    try { onChange?.(); } catch (e) { console.error(e); }
    document.dispatchEvent(new CustomEvent("omni:ad-accounts"));
  }
  // anew: something was changed, so an answer that is already on its way is too old.
  function load(anew = false) {
    const key = keyNow();
    if (!key) return Promise.resolve();
    if (!anew && asking?.key === key) return asking.done;
    triedAt = Date.now();
    const done = Promise.all([get("/api/ads/platforms"), get("/api/ads/accounts")]).then(([p, a]) => ({ platforms: p.platforms || [], mayConnect: p.can_connect === true, accounts: a.accounts || [], logins: a.logins || [] }), e => ({ error: e }))
      .then(got => {
        if (asking?.done !== done) return;
        asking = null;
        if (key !== keyNow()) return ensure(); // the team was not known yet when it was asked
        const before = JSON.stringify([data, trouble]);
        if (got.error) trouble = got.error.status === 404 ? "old" : "down"; else { data = got; trouble = ""; dataAt = Date.now(); }
        if (JSON.stringify([data, trouble]) !== before) changed(); else paint();
        readNew();
      });
    asking = { key, done };
    return done;
  }
  // Asked whenever the page looks at the accounts, so another login or team never shows old ones.
  function ensure() {
    const key = keyNow();
    if (key !== dataKey) { dataKey = key; data = null; trouble = ""; dataAt = triedAt = 0; setTimeout(paint); }
    if (key && asking?.key !== key && Date.now() - Math.max(dataAt, triedAt) > (trouble ? AGAIN : FRESH)) load();
  }
  // A new account has no numbers yet. They are read once, right away.
  const readOnce = new Set();
  function readNew() {
    const a = data?.accounts.find(x => x.selected && x.status === "active" && !x.last_sync_at && !x.last_error && !readOnce.has(x.id));
    if (a) { readOnce.add(a.id); read(a.id).catch(() => {}); }
  }
  async function read(id) {
    reading = String(id); paint();
    try { await send("POST", `/api/ads/accounts/${id}/sync`); } finally { reading = ""; await load(true); }
  }

  /* ---------- For the page ---------- */
  const list = () => { ensure(); return (data?.accounts || []).map(a => ({ ...a })); };
  const of = p => (data?.accounts || []).filter(a => a.platform === p);
  const chosen = p => of(p).find(a => a.selected) || (of(p).length === 1 ? of(p)[0] : null);
  const selected = p => { ensure(); const a = chosen(p); return a ? { ...a } : null; };
  function state() {
    ensure();
    if (!server() || trouble === "old") return "no_server";
    const all = data?.accounts || [];
    if (all.some(a => a.status === "active")) return "ready";
    if (all.some(a => a.status === "expired")) return "expired";
    return data && !data.platforms.some(p => p.ready) ? "not_configured" : "none";
  }
  const plain = message => Object.assign(new Error(message), { code: "invalid" });
  async function create(c) {
    if (!server()) throw plain("Sign in to your server first.");
    if (!data) await load();
    const a = c?.account_id ? (data?.accounts || []).find(x => String(x.id) === String(c.account_id)) : chosen(c?.platform);
    if (!a) throw plain("Connect an ad account first.");
    const place = data.platforms.find(p => p.id === a.platform), body = { account_id: a.id, local_id: String(c.id || ""), idempotency_key: `camp-${String(c.id || "").replace(/[^\w.-]/g, "").slice(0, 120)}-${a.id}`, campaign: { ...c } };
    if (place?.consent) {
      if (!(await askConfirm(`${PLACES[a.platform].name} asks you to confirm this:\n\n${place.consent}`, { okLabel: "I confirm" }))) throw plain("Nothing was created.");
      body.campaign.not_political = true;
    }
    // Pictures can take a while. The same key is sent again, so a second try never makes a second campaign.
    for (const end = Date.now() + 150000; ;) {
      try { return await send("POST", "/api/ads/campaigns", body); } catch (e) {
        if (e.status === 413) throw plain("The pictures of these ads are too large together. Use smaller ones.");
        if (["expired", "needs_payment"].includes(e.code)) load(true);
        if (!(e.code === "busy" || (!e.status && /30 seconds/.test(e.message))) || Date.now() > end) throw e;
        await wait(4000);
      }
    }
  }
  const pause = id => send("PATCH", `/api/ads/campaigns/${encodeURIComponent(id)}`, { status: "paused" });
  async function campaigns(range = {}) {
    if (!server()) throw plain("Sign in to your server first.");
    const q = new URLSearchParams();
    for (const k of ["account", "from", "to"]) if (range?.[k]) q.set(k, range[k]);
    return get("/api/ads/campaigns" + (String(q) ? "?" + q : ""));
  }

  /* ---------- Login ---------- */
  async function connect(id) {
    delete faults[id];
    let url;
    try {
      url = new URL((await send("POST", `/api/ads/connect/${id}`, { return_url: location.origin + location.pathname + "#campaigns" })).url);
      if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))) throw plain("The server gave no safe login address.");
      if (store.set("sm-backend", backend) === false) throw plain("This browser could not keep your sign-in. Free some space and try again.");
    } catch (e) { return failed(id)(e); }
    location.assign(url.href);
  }
  async function finish(said) {
    const id = said.ads_login, p = PLACES[id];
    if (!p) return;
    if (said.error || !said.code) faults[id] = `The login with ${p.name} was stopped. Nothing was connected.`;
    else if (!server()) faults[id] = "Your sign-in to the server ended. Sign in, then connect again.";
    else try {
      const got = await beFetch(`/api/ads/callback/${id}`, { method: "POST", body: JSON.stringify({ state: said.state, code: said.code }) });
      toast(got.accounts ? `${p.name} is connected.` : `${p.name} login worked, but it has no ad account yet.`);
    } catch (e) { faults[id] = e.message; }
    if (faults[id]) toast(faults[id]);
    ensure(); await load(true); paint();
  }

  /* ---------- The rows ---------- */
  const when = iso => { const d = new Date(iso); if (!iso || Number.isNaN(+d)) return ""; const t = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); return `${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }).replace(" ", "\u00a0")},\u00a0${typeof clockText === "function" ? clockText(t) : t}`; };
  const button = (act, id, label, more = "") => `<button type="button" class="${more === "main" ? "btn" : "ghost"} small" data-adacc="${act}" data-id="${safe(id)}">${safe(label)}</button>`;
  const link = (href, label) => { const url = safeUrl(href); return url ? `<a class="ghost small adacc-out" href="${safe(url)}" target="_blank" rel="noopener noreferrer">${safe(label)}</a>` : ""; };
  const menu = (id, items) => `<button type="button" class="ghost icon-more" aria-haspopup="menu" aria-expanded="false" aria-label="More for ${safe(PLACES[id].name)}" title="More actions" data-act="toggleMore" data-ev="click" data-args='["$this",0]'><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><circle cx="12" cy="5" r="1.8" fill="currentColor"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><circle cx="12" cy="19" r="1.8" fill="currentColor"/></svg></button>
    <div class="more-menu" role="menu" hidden>${items.filter(Boolean).map(([label, act, danger]) => `<button type="button" role="menuitem"${danger ? ' class="danger"' : ""} data-adacc="${act}" data-id="${id}">${safe(label)}</button>`).join("")}</div>`;
  const TELL = { expired: "login expired", needs_payment: "needs payment", disabled: "switched off" };
  const pickHTML = (act, id, label, options, value, empty) => `<label class="adacc-pick"><span>${label}</span><select data-adacc-pick="${act}" data-id="${id}">${value ? "" : `<option value="">${empty}</option>`}${options.map(([v, t]) => `<option value="${safe(v)}"${String(v) === String(value) ? " selected" : ""}>${safe(t)}</option>`).join("")}</select></label>`;

  function setupHTML(p) {
    const m = PLACES[p.id], copy = (value, label) => `<div class="adacc-copy"><code>${safe(value)}</code><button type="button" class="ghost small" data-adacc="copy" data-id="${p.id}" data-text="${safe(value)}" aria-label="Copy ${safe(label)}">Copy</button></div>`;
    return `<ol class="adacc-setup" id="adacc-setup-${p.id}">
      <li><p>Make an app at <a href="${safe(m.apps)}" target="_blank" rel="noopener noreferrer">${safe(m.site)}</a>.</p></li>
      <li><p>Enter this address there as the return address of the login.</p>${copy(p.redirect_uri, "the return address")}</li>
      <li><p>Put ${p.missing.length > 1 ? "these names with their values" : "this name with its value"} into the file backend/.env of your server and restart it.</p>${copy(p.missing.map(x => x + "=").join("\n"), "the names")}</li></ol>`;
  }
  // One state, one sentence, one action.
  function rowOf(p, main) {
    const m = PLACES[p.id], all = of(p.id), a = chosen(p.id), may = data.mayConnect, login = data.logins.filter(l => l.platform === p.id), again = [`Log in to ${m.name} again`, "connect"], off = [`Disconnect ${m.name}`, "remove", true];
    const row = (rank, tone, text, action = "", items = null, more = "") => ({ rank, html: `<li class="adacc-row${action && items ? " is-wide" : ""}" data-platform="${p.id}"><span class="adacc-ico" aria-hidden="true">${typeof platIcon === "function" ? platIcon(m.icon) : ""}</span>
      <div class="adacc-main"><b>${safe(a ? `${m.name}: ${a.name}` : m.name)}</b><p>${tone ? `<i class="adacc-dot is-${tone}" aria-hidden="true"></i>` : ""}<span>${safe(faults[p.id] || text)}</span></p></div>
      ${action || items ? `<div class="adacc-acts acts">${action}${items && may ? menu(p.id, items) : ""}</div>` : ""}${more ? `<div class="adacc-more">${more}</div>` : ""}</li>` });
    if (!all.length) {
      if (!p.ready) return row(4, "", may ? "Not set up on your server yet." : "Not set up yet. Ask the person who runs your server.", may ? `<button type="button" class="ghost small" data-adacc="setup" data-id="${p.id}" aria-expanded="${setup === p.id}"${setup === p.id ? ` aria-controls="adacc-setup-${p.id}"` : ""}>${setup === p.id ? "Close" : "Set up"}</button>` : "", null, setup === p.id && may ? setupHTML(p) : "");
      if (login.some(l => l.status === "active")) return row(2, "warn", `This login has no ad account yet. Make one at ${m.name}, then log in again.`, link(m.open, "Make one"), [again, off]);
      if (login.length) return row(1, "bad", "The login has expired.", may ? button("connect", p.id, "Reconnect") : "", [off]);
      return row(3, faults[p.id] ? "bad" : "", may ? m.ask : "Not connected. Only an admin of your team can connect it.", may ? button("connect", p.id, "Connect", main === p.id ? "main" : "") : "");
    }
    const pick = may && (all.length > 1 || !a) ? pickHTML("account", p.id, "Ad account", all.map(x => [x.id, [x.name, x.currency, TELL[x.status]].filter(Boolean).join(", ")]), a?.id, "Choose an account") : "";
    if (!a) return row(1, "warn", may ? `This login has ${all.length} ad accounts. Choose the one for your campaigns.` : "Your admin has not chosen an ad account yet.", "", [again, off], pick);
    const pages = may && a.pages?.length > 1 ? pickHTML("page", p.id, "Ads appear as", a.pages.map(x => [x.id, x.name]), a.page_id, "Choose a Page") : "", more = pick + pages;
    const see = link(a.manage_url || m.open, "Open " + m.manager), items = [["Read the numbers now", "read"], again, off];
    if (a.status === "expired") return row(0, "bad", "The login has expired, so its numbers are old.", may ? button("connect", p.id, "Reconnect") : "", [off], more);
    if (a.status === "needs_payment") return row(1, "warn", `Add a payment method at ${m.name}. Without it no ad can run.`, see, items, more);
    if (a.status === "disabled") return row(1, "bad", `${m.name} has switched this account off. The reason is shown there.`, see, items, more);
    if (reading === String(a.id)) return row(3, "", "Reading your campaigns.", "", items, more);
    if (a.last_error) return row(1, "warn", a.last_error, button("read", p.id, "Try again"), [again, off], more);
    if (pages && !a.page_id) return row(1, "warn", "Choose the Facebook Page your ads appear as.", "", items, more);
    return row(3, "ok", a.last_sync_at ? `Connected. Numbers from ${when(a.last_sync_at)}.` : "Connected.", "", items, more);
  }
  const single = (text, action = "") => `<div class="adacc-row is-single${action ? " is-wide" : ""}"><span class="adacc-ico adacc-icons" aria-hidden="true">${typeof platIcon === "function" ? IDS.map(p => platIcon(PLACES[p].icon)).join("") : ""}</span><div class="adacc-main"><p><span>${safe(text)}</span></p></div>${action ? `<div class="adacc-acts acts">${action}</div>` : ""}</div>`;
  function bodyHTML(first) {
    if (!server()) return single("Sign in to your server first. It keeps the logins of your ad accounts safe.", button("signin", "", "Sign in", first ? "main" : ""));
    if (trouble === "old") return single("Your server is older than this app. Update it to connect ad accounts.", button("reload", "", "Check again"));
    if (!data) return trouble ? single("Your server did not answer.", button("reload", "", "Try again")) : single("Loading your ad accounts.");
    const known = IDS.map(id => data.platforms.find(p => p.id === id)).filter(Boolean), main = first && !data.logins.length ? known.find(p => p.ready)?.id : "";
    // What needs a hand comes first.
    return `<ul class="adacc-list" aria-label="Ad accounts">${known.map(p => rowOf(p, main)).sort((x, y) => x.rank - y.rank).map(r => r.html).join("")}</ul>`;
  }
  let painted = "";
  function paint() {
    if (!root) return;
    const html = bodyHTML(Boolean(root.closest(".camp-start")));
    if (html === painted) return;
    // The button that was pressed keeps the focus when its row is drawn again.
    const el = root.contains(document.activeElement) ? document.activeElement : null, at = el && { row: el.closest("[data-platform]")?.dataset.platform, act: el.dataset.adacc || el.dataset.adaccPick || "" };
    painted = root.innerHTML = html;
    if (!at) return;
    const row = at.row ? root.querySelector(`[data-platform="${at.row}"]`) : root;
    ([...(row?.querySelectorAll("[data-adacc],[data-adacc-pick]") || [])].find(x => (x.dataset.adacc || x.dataset.adaccPick) === at.act && x.checkVisibility()) || row?.querySelector("button,a,select") || root.querySelector("button,a,select"))?.focus({ preventScroll: true });
  }

  /* ---------- What a press does ---------- */
  const failed = id => e => { if (id) faults[id] = e.message; toast(e.message); paint(); };
  async function remove(id) {
    const m = PLACES[id], names = of(id).map(a => a.name);
    if (!(await askConfirm(`Disconnect ${m.name}?\n\n${names.length ? `${names.length > 3 ? names.length + " ad accounts" : names.join(", ")} and the numbers read from ${names.length > 1 ? "them" : "it"}` : "The login"} will be deleted here. Nothing changes at ${m.name}: ads that run there keep running.`, { okLabel: "Disconnect", safeDefault: true }))) return;
    for (const l of data.logins.filter(x => x.platform === id)) await send("DELETE", `/api/ads/logins/${l.id}`);
    await load(true);
    for (const a of of(id)) await send("DELETE", `/api/ads/accounts/${a.id}`);
    delete faults[id];
    await load(true);
    toast(`${m.name} is disconnected.`);
  }
  const acts = {
    signin: () => openSettings(true),
    reload: () => load(true),
    connect: id => connect(id),
    setup: id => { setup = setup === id ? "" : id; paint(); },
    copy: async (id, b) => { try { await navigator.clipboard.writeText(b.dataset.text); toast("Copied."); } catch { getSelection().selectAllChildren(b.previousElementSibling); toast("Press Ctrl+C to copy the marked text."); } },
    read: async id => { delete faults[id]; const a = chosen(id); if (a) await read(a.id); },
    remove
  };
  function press(e) {
    const b = e.target.closest("[data-adacc]");
    if (!b || !root.contains(b)) return;
    const id = b.dataset.id || "";
    withBusy(b, async () => acts[b.dataset.adacc]?.(id, b)).catch(failed(id));
  }
  async function picked(e) {
    const s = e.target.closest("[data-adacc-pick]");
    if (!s?.value) return;
    const id = s.dataset.id, page = s.dataset.adaccPick === "page";
    s.disabled = true;
    try {
      const a = page ? chosen(id) : { id: s.value };
      await send("POST", `/api/ads/accounts/${a.id}/select`, page ? { page_id: s.value } : { selected: true });
      delete faults[id];
      await load(true);
    } catch (err) { failed(id)(err); painted = ""; }
    s.disabled = false; paint();
  }
  function mount(el, opts = {}) {
    if (!el) return;
    root = el; painted = ""; onChange = typeof opts.onChange === "function" ? opts.onChange : null;
    root.classList.add("adacc");
    root.addEventListener("click", press);
    root.addEventListener("change", picked);
    ensure(); paint();
  }

  window.OmniAdAccounts = { mount, list, selected, state, create, pause, campaigns };
  // Back from making an account or paying at the platform: look again.
  document.addEventListener("visibilitychange", () => { if (!document.hidden && root?.isConnected && server() && Date.now() - dataAt > AGAIN) load(); });
  document.addEventListener("DOMContentLoaded", () => { if (back) { const said = back; back = null; finish(said); } });
})();
