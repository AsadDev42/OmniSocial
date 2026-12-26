/* Ads & Campaigns, tab "MCP": connects the MCP server of Meta, TikTok or any other ad platform.
   What can be done here is what the platform offers for this login. Forms are made from its own description of each tool.
   The login, its tokens and every request are on the user's own server (backend/src/ads-mcp.js). */
(() => {
  "use strict";
  const PLACES = {
    meta: { icon: "Facebook", site: "Meta", accounts: "ads_get_ad_accounts", field: /^(?:ad_)?account_id$/, home: "ads_get_ad_entities", homeName: "Campaigns", change: "ads_update_entity", power: "ads_activate_entity" },
    tiktok: { icon: "TikTok", site: "TikTok", accounts: "auth_advertiser_get", field: /^advertiser_ids?$/, home: "campaign_get", homeName: "Campaigns", change: "campaign_update", power: "campaign_status_update" },
    google: { icon: "Google", site: "Google", note: "Google gives its MCP server as a program. Run it on your own server and enter its address.", more: "https://developers.google.com/google-ads/api/docs/developer-toolkit/mcp-server" },
    linkedin: { icon: "LinkedIn", site: "LinkedIn", note: "LinkedIn has no MCP server of its own yet. Enter the address of the one you use." },
    other: { icon: "", site: "the MCP server", note: "Enter the address of any MCP server with a login." }
  };
  const safe = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const nice = k => { const s = String(k).replace(/([a-z])([A-Z])/g, "$1 $2").replace(/_/g, " ").trim(); return (s.charAt(0).toUpperCase() + s.slice(1)).replace(/\b(id|ids|url|cpc|cpm|ctr|roas|cta)\b/gi, x => /s$/i.test(x) && x.length === 3 && x.toLowerCase() === "ids" ? "IDs" : x.toUpperCase()); };
  const pretty = v => /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*$/.test(v) && v.length > 3 ? v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, " ") : v;

  /* The platform sends the browser back with a one-time code. It leaves the address before anything else runs. */
  let back = null;
  if (location.hash.startsWith("#campaigns?mcp_login=")) {
    back = Object.fromEntries(new URLSearchParams(location.hash.slice(11)));
    history.replaceState(null, "", location.pathname + location.search + "#campaigns");
  }

  /* ---------- State ---------- */
  let root = null, data = null, trouble = "", asked = "", place = "", fault = "";
  let kit = null, group = "", open = "", find = "", home = null, turn = 0;
  const seen = new Map(); // ids that came in results, so nobody types them
  const LAST = "sm-mcp-view";
  const server = () => (typeof backend === "object" && backend && backend.url && backend.token ? backend : null);
  const team = () => { let id = typeof workspaceId === "undefined" ? 0 : Number(workspaceId); if (!id) try { id = Number(localStorage.getItem("sm-workspace-id")); } catch { /* private window */ } return id || 0; };
  const keyNow = () => (server() ? [backend.url, backend.email || "", team()].join("|") : "");
  const q = more => { const p = new URLSearchParams(more); if (team()) p.set("workspace_id", team()); return String(p) ? "?" + p : ""; };
  const get = (path, more) => beFetch(path + q(more), { quietRead: true, wait: 95000 });
  const send = (method, path, body = {}) => beFetch(method === "DELETE" ? path + q() : path, { method, quiet: true, wait: 95000, ...(method === "DELETE" ? {} : { body: JSON.stringify({ ...(team() ? { workspace_id: team() } : {}), ...body }) }) });
  const view = () => { let v = {}; try { v = JSON.parse(localStorage.getItem(LAST) || "{}"); } catch { /* damaged */ } return v && typeof v === "object" ? v : {}; };
  const remember = more => { try { localStorage.setItem(LAST, JSON.stringify({ ...view(), ...more })); } catch { /* full: only the last place is not remembered */ } };
  const accountKey = () => `account:${team()}:${place}`;
  const now = () => data?.places.find(p => p.id === place);
  const tool = name => kit?.tools?.find(t => t.name === name);

  async function load() {
    const key = keyNow(); asked = key; trouble = "";
    if (!key) { data = null; return paint(); }
    try { const got = await get("/api/ads/mcp"); if (key !== keyNow()) return load(); data = got; }
    catch (e) { if (key !== keyNow()) return load(); trouble = e.status === 404 ? "old" : "down"; }
    if (data && !data.places.some(p => p.id === place)) place = data.places.some(p => p.id === view().place) ? view().place : (data.places.find(p => p.state === "active") || data.places[0]).id;
    paint();
    if (now()?.state === "active" && !kit) loadKit();
  }
  async function loadKit(anew = false) {
    const mine = ++turn, at = place;
    kit = { loading: true }; home = null; open = ""; find = ""; if (!anew) group = ""; paint();
    try {
      const got = await get(`/api/ads/mcp/${at}/tools`, anew ? { anew: "1" } : {});
      if (mine !== turn) return;
      kit = { ...got, accounts: null, account: "" };
      const P = PLACES[at], t = P.accounts && tool(P.accounts);
      if (t) {
        try {
          const r = await call(t.name, {}); if (mine !== turn) return;
          kit.accounts = rowsOf(r.data).map(x => ({ id: String(x.id ?? x.advertiser_id ?? x.account_id ?? x.ad_account_id ?? ""), name: String(x.name ?? x.advertiser_name ?? x.account_name ?? x.ad_account_name ?? "") })).filter(x => x.id);
        } catch { if (mine !== turn) return; kit.accounts = null; }
        const was = view()[accountKey()];
        kit.account = kit.accounts?.some(a => a.id === was) ? was : kit.accounts?.[0]?.id || "";
      }
      group = hasHome() ? "home" : kit.groups.some(g => g.id === group) ? group : kit.groups[0]?.id || "";
      paint(); if (group === "home") loadHome();
    } catch (e) {
      if (mine !== turn) return;
      kit = { error: e.message };
      if (e.code === "expired" || e.code === "missing") { kit = null; await load(); } else paint();
    }
  }
  const call = (name, args, confirm) => send("POST", `/api/ads/mcp/${place}/call`, { tool: name, args, ...(confirm ? { confirm: true } : {}) });

  /* ---------- Login ---------- */
  async function connect(address) {
    fault = "";
    try {
      const got = await send("POST", `/api/ads/mcp/${place}/connect`, { address, return_url: location.origin + location.pathname + "#campaigns" });
      if (got.connected) { toast("Connected."); kit = null; return load(); }
      const url = new URL(got.url);
      if (url.protocol !== "https:") throw new Error("The server gave no safe login address.");
      if (store.set("sm-backend", backend) === false) throw new Error("This browser could not keep your sign-in. Free some space and try again.");
      remember({ place }); location.assign(url.href);
    } catch (e) { fault = e.message; paint(); root?.querySelector("[data-mcp-fault]")?.focus(); }
  }
  async function finish(said) {
    if (!Object.hasOwn(PLACES, said.mcp_login)) return;
    place = said.mcp_login; remember({ place }); window.OmniCampaigns?.selectTab?.("live");
    if (said.error || !said.code) fault = "The login was stopped. Nothing was connected.";
    else if (!server()) fault = "Your sign-in to the server ended. Sign in, then connect again.";
    else try { await beFetch(`/api/ads/mcp/callback/${place}`, { method: "POST", body: JSON.stringify({ state: said.state, code: said.code }) }); fault = ""; toast(`${nameNow()} is connected.`); }
    catch (e) { fault = e.message; }
    kit = null; await load();
  }
  const nameNow = () => (place === "other" ? "The MCP server" : PLACES[place].site);
  async function disconnect() {
    if (!(await askConfirm(`Disconnect ${PLACES[place].site}?\n\nThe login is deleted here. Your ads keep running.`, { okLabel: "Disconnect", safeDefault: true }))) return;
    try { await send("DELETE", `/api/ads/mcp/${place}`); toast("Disconnected."); } catch (e) { toast(e.message); }
    kit = null; turn++; await load();
  }

  /* ---------- What the platform's description of a tool means ---------- */
  function plain(s, top, depth = 0) {
    if (!s || typeof s !== "object" || depth > 12) return {};
    if (typeof s.$ref === "string" && s.$ref.startsWith("#/")) { const to = s.$ref.slice(2).split("/").reduce((o, k) => o?.[k.replace(/~1/g, "/").replace(/~0/g, "~")], top); return { ...plain(to, top, depth + 1), ...(s.description ? { description: s.description } : {}) }; }
    let r = s;
    if (Array.isArray(s.allOf)) r = s.allOf.reduce((a, x) => { const y = plain(x, top, depth + 1); return { ...a, ...y, properties: { ...a.properties, ...y.properties }, required: [...(a.required || []), ...(y.required || [])] }; }, { ...s, allOf: undefined });
    const any = r.anyOf || r.oneOf;
    if (Array.isArray(any)) { const real = any.map(x => plain(x, top, depth + 1)).filter(x => x.type !== "null"); r = real.length === 1 ? { ...real[0], ...(r.description ? { description: r.description } : {}), ...(r.default !== undefined ? { default: r.default } : {}) } : real.every(x => Array.isArray(x.enum)) && real.length ? { ...r, type: real[0].type, enum: real.flatMap(x => x.enum) } : { ...r, type: "any" }; }
    if (Array.isArray(r.type)) { const real = r.type.filter(x => x !== "null"); r = { ...r, type: real.length === 1 ? real[0] : "any" }; }
    if (!r.type) r = { ...r, type: r.properties ? "object" : r.items ? "array" : r.enum ? "string" : "any" };
    return r;
  }
  const kindOf = (s, top) => {
    if ("const" in s) return "const";
    if (Array.isArray(s.enum)) return "pick";
    if (s.type === "boolean") return "yes";
    if (s.type === "integer" || s.type === "number") return "number";
    if (s.type === "string") return "text";
    if (s.type === "array") { const i = plain(s.items, top); return Array.isArray(i.enum) ? "checks" : ["string", "integer", "number"].includes(i.type) ? "lines" : "json"; }
    if (s.type === "object" && s.properties && Object.keys(s.properties).length) return "group";
    return "json";
  };
  const isAccount = k => PLACES[place].field?.test(k) && kit?.accounts?.length;
  const isLong = k => /(?:text|message|body|description|copy|prompt|query|question)$/i.test(k);
  /* A new campaign at TikTok runs at once unless it is made switched off, so that is what the form offers first. */
  const startOf = (k, s) => (/^(?:operation_)?status$/.test(k) && s.enum ? s.enum.find(x => /^(?:disable|paused)$/i.test(x)) : undefined) ?? (["string", "number", "boolean"].includes(typeof s.default) ? s.default : "");
  let fieldNo = 0;
  function fieldHTML(k, raw, top, must, path, given, depth) {
    const s = plain(raw, top), kind = kindOf(s, top), at = [...path, k], id = `mcp-f${++fieldNo}`, val = given?.[k] ?? startOf(k, s), told = String(s.description || "").trim(), about = told.replace(/[.\s]+$/, "").toLowerCase() === nice(k).toLowerCase() ? "" : told, short = about.length > 150 ? about.slice(0, 149).trimEnd() + "…" : about;
    if (kind === "const") return "";
    const mark = `id="${id}" data-mcp-path="${safe(JSON.stringify(at))}" data-mcp-kind="${kind}"${must ? " required" : ""}${short ? ` aria-describedby="${id}-h"` : ""}`;
    const hint = short ? `<small id="${id}-h"${short !== about ? ` title="${safe(about.slice(0, 1200))}"` : ""}>${safe(short)}</small>` : "";
    const label = `<label for="${id}">${safe(nice(k))}${must ? "" : ' <span class="mcp-opt">optional</span>'}</label>`, row = inner => `<div class="mcp-field">${label}${inner}${hint}</div>`;
    if (isAccount(k)) return `<div class="mcp-field"><label for="${id}">Ad account</label><select ${mark.replace(/data-mcp-kind="\w+"/, `data-mcp-kind="${s.type === "array" ? "one" : "text"}"`)}>${kit.accounts.map(a => `<option value="${safe(a.id)}"${a.id === (given?.[k] ?? kit.account) ? " selected" : ""}>${safe(a.name || a.id)}</option>`).join("")}</select></div>`;
    if (kind === "pick") return row(`<select ${mark}><option value="">${must ? "Choose" : "Not set"}</option>${s.enum.filter(x => x !== null).map(x => `<option value="${safe(JSON.stringify(x))}"${String(x) === String(val) ? " selected" : ""}>${safe(pretty(String(x)))}</option>`).join("")}</select>`);
    if (kind === "yes") return row(`<select ${mark}><option value="">${must ? "Choose" : "Not set"}</option><option value="true"${val === true ? " selected" : ""}>Yes</option><option value="false"${val === false ? " selected" : ""}>No</option></select>`);
    if (kind === "number") return row(`<input type="number" inputmode="decimal" step="${s.type === "integer" ? 1 : "any"}"${Number.isFinite(s.minimum) ? ` min="${s.minimum}"` : ""}${Number.isFinite(s.maximum) ? ` max="${s.maximum}"` : ""} value="${safe(val)}" ${mark}>`);
    if (kind === "checks") { const i = plain(s.items, top), on = Array.isArray(given?.[k]) ? given[k].map(String) : []; return `<fieldset class="mcp-field mcp-checks" ${mark.replace(" required", "")} data-mcp-must="${must ? 1 : ""}"><legend>${safe(nice(k))}${must ? "" : ' <span class="mcp-opt">optional</span>'}</legend><div>${i.enum.map(x => `<label class="mcp-check"><input type="checkbox" value="${safe(JSON.stringify(x))}"${on.includes(String(x)) ? " checked" : ""}><span>${safe(pretty(String(x)))}</span></label>`).join("")}</div>${hint}</fieldset>`; }
    if (kind === "lines") return row(`<textarea rows="2" placeholder="One per line" ${mark}>${safe(Array.isArray(given?.[k]) ? given[k].join("\n") : given?.[k] ?? "")}</textarea>`);
    if (kind === "group" && depth < 3) return `<fieldset class="mcp-group"><legend>${safe(nice(k))}${must ? "" : ' <span class="mcp-opt">optional</span>'}</legend>${hint}${fieldsHTML(s, top, at, given?.[k], depth + 1, must)}</fieldset>`;
    if (kind === "json" || kind === "group") return row(`<textarea rows="3" spellcheck="false" class="mcp-code" placeholder="${s.type === "array" ? "[ ]" : "{ }"}" ${mark.replace('kind="group"', 'kind="json"')} data-mcp-any="${s.type === "any" ? 1 : ""}">${given?.[k] === undefined ? "" : safe(typeof given[k] === "string" ? given[k] : JSON.stringify(given[k], null, 1))}</textarea>`);
    const ids = /(?:^|_)ids?$/.test(k) ? idsFor(k) : [];
    if (isLong(k)) return row(`<textarea rows="3" ${mark}>${safe(val)}</textarea>`);
    return row(`<input type="text" value="${safe(val)}"${ids.length ? ` list="${id}-l"` : ""} ${mark}>${ids.length ? `<datalist id="${id}-l">${ids.map(([v, n]) => `<option value="${safe(v)}">${safe(n)}</option>`).join("")}</datalist>` : ""}`);
  }
  function fieldsHTML(s, top, path, given, depth, needed = true) {
    const must = new Set(needed ? s.required || [] : []), all = Object.entries(s.properties || {}), first = all.filter(([k]) => must.has(k) || isAccount(k) || given?.[k] !== undefined || (depth === 0 && /^(?:operation_)?status$/.test(k))), rest = all.filter(x => !first.includes(x));
    const draw = list => list.map(([k, v]) => fieldHTML(k, v, top, must.has(k), path, given, depth)).join("");
    return draw(first) + (rest.length ? (first.length || depth ? (rest.length > 3 || depth ? `<details class="mcp-rest"><summary>${rest.length} more ${rest.length === 1 ? "field" : "fields"}</summary>${draw(rest)}</details>` : draw(rest)) : draw(rest)) : "");
  }
  /** Reads the form. Gives the arguments, or the first field that is not right. */
  function readForm(form) {
    const args = {};
    for (const el of form.querySelectorAll("[data-mcp-path]")) {
      const path = JSON.parse(el.dataset.mcpPath), kind = el.dataset.mcpKind; let v;
      if (kind === "checks") { v = [...el.querySelectorAll("input:checked")].map(x => JSON.parse(x.value)); if (!v.length) { if (el.dataset.mcpMust) return { bad: el.querySelector("input"), why: "Choose at least one." }; continue; } }
      else {
        const t = el.value.trim();
        if (!t) { if (el.validity?.badInput) return { bad: el, why: "Enter a number." }; if (el.required) return { bad: el, why: "This is needed." }; continue; }
        if (kind === "pick") v = JSON.parse(t);
        else if (kind === "yes") v = t === "true";
        else if (kind === "number") { if (!el.checkValidity()) return { bad: el, why: el.validationMessage }; v = Number(t); }
        else if (kind === "one") v = [t];
        else if (kind === "lines") { const i = plain(schemaAt(path).items, tool(open).input); v = t.split("\n").map(x => x.trim()).filter(Boolean); if (i.type !== "string") { v = v.map(Number); if (v.some(x => !Number.isFinite(x))) return { bad: el, why: "Enter one number per line." }; } }
        else if (kind === "json") { try { v = JSON.parse(t); } catch { if (el.dataset.mcpAny) v = t; else return { bad: el, why: "This is not valid JSON." }; } }
        else v = t;
      }
      let to = args; for (const k of path.slice(0, -1)) to = Object.hasOwn(to, k) ? to[k] : (to[k] = {});
      Object.defineProperty(to, path.at(-1), { value: v, enumerable: true, configurable: true, writable: true });
    }
    return { args };
  }
  function schemaAt(path) { const top = tool(open).input; let s = plain(top, top); for (const k of path) s = plain(s.properties?.[k], top); return s; }

  /* ---------- Results ---------- */
  const isRow = x => x && typeof x === "object" && !Array.isArray(x);
  function rowsOf(d) { // the first list of things in the answer
    const queue = [[d, 0]];
    while (queue.length) { const [x, n] = queue.shift(); if (Array.isArray(x)) { if (x.some(isRow)) return x.filter(isRow); continue; } if (isRow(x) && n < 5) for (const v of Object.values(x)) if (v && typeof v === "object") queue.push([v, n + 1]); }
    return [];
  }
  function flat(o, pre = "", out = {}, depth = 0) {
    for (const [k, v] of Object.entries(o)) {
      const name = pre && k in out ? `${pre} ${k}` : k;
      if (isRow(v) && depth < 2) flat(v, k, out, depth + 1);
      else if (Array.isArray(v)) { if (v.every(x => typeof x !== "object" || x === null)) out[name] = v.join(", "); else if (v.length === 1 && isRow(v[0]) && depth < 2) flat(v[0], k, out, depth + 1); else out[name] = `${v.length} items`; }
      else out[name] = v;
    }
    return out;
  }
  function noteIds(rows) {
    for (const r of rows) { const f = flat(r), name = String(f.name ?? Object.entries(f).find(([k, v]) => /_name$/.test(k) && v)?.[1] ?? ""); for (const [k, v] of Object.entries(f)) if (/(?:^|_)id$/.test(k) && v && String(v).length < 60) { if (!seen.has(k)) seen.set(k, new Map()); if (seen.get(k).size < 300) seen.get(k).set(String(v), name || seen.get(k).get(String(v)) || ""); } }
  }
  const idsFor = k => { const one = k.replace(/ids$/, "id"); return [...(seen.get(one)?.entries() || (seen.get("id")?.entries() || []))].slice(0, 200); };
  const cell = (k, v) => {
    if (v === null || v === undefined || v === "") return "";
    if (typeof v === "boolean") return v ? "Yes" : "No";
    const t = String(v);
    if (/^https:\/\//.test(t)) { const u = safeUrl(t); return u ? (/(?:image|picture|thumbnail|cover|avatar)/i.test(k) ? `<a href="${safe(u)}" target="_blank" rel="noopener noreferrer"><img src="${safe(u)}" alt="" loading="lazy" referrerpolicy="no-referrer"></a>` : `<a href="${safe(u)}" target="_blank" rel="noopener noreferrer">Open</a>`) : safe(t); }
    if (/status$/i.test(k)) return `<span class="mcp-state${/^(?:active|enable|enabled|status_enable|connected)$/i.test(t) ? " is-on" : ""}">${safe(pretty(t))}</span>`;
    if (/^-?\d+(?:\.\d+)?$/.test(t) && t.length < 16 && !/(?:^|_)(?:id|ids|code|phone|zip|year|time|timestamp)$/i.test(k) && !/^0\d/.test(t)) return safe(Number(t).toLocaleString("en-US", { maximumFractionDigits: 2 }));
    const d = /^\d{4}-\d\d-\d\d[T ]\d\d:\d\d/.test(t) ? new Date(t.replace(" ", "T")) : null;
    if (d && !Number.isNaN(+d)) return safe(d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }));
    return t.length > 160 ? `<span title="${safe(t.slice(0, 1500))}">${safe(t.slice(0, 159))}…</span>` : safe(pretty(t));
  };
  const idField = t => { const top = t.input, s = plain(top, top), keys = Object.keys(s.properties || {}).filter(k => /(?:^|_)ids?$/.test(k) && !PLACES[place].field?.test(k)); return keys.find(k => (s.required || []).includes(k)) || keys[0]; };
  function rowActs(row) {
    const P = PLACES[place], f = flat(row), id = f.id ?? f.campaign_id, make = (name, label) => { const t = tool(name), k = t && idField(t); return t && k && id && may(t) ? `<button type="button" class="ghost small" data-mcp="with" data-tool="${safe(name)}" data-key="${safe(k)}" data-id="${safe(id)}">${label}</button>` : ""; };
    const on = /^(?:active|enable)$/i.test(String(f.status ?? f.operation_status ?? "")), power = P.power === "ads_activate_entity" ? (on ? "" : make(P.power, "Switch on")) : make(P.power, "On or off");
    return make(P.change, "Change") + power;
  }
  function tableHTML(rows, acts = false) {
    const list = rows.slice(0, 200).map(r => flat(r)), score = k => (/^(?:name|.*_name|title)$/.test(k) ? 0 : /status$/.test(k) ? 1 : /(?:spend|impressions|clicks|results|budget|reach|ctr|cpc|cpm)/.test(k) ? 2 : /(?:^|_)id$/.test(k) ? 4 : 3);
    const cols = [...new Set(list.flatMap(r => Object.keys(r)))].filter(k => list.some(r => r[k] !== null && r[k] !== undefined && r[k] !== "")).sort((a, b) => score(a) - score(b)), shown = cols.slice(0, 14);
    const extra = acts ? rows.slice(0, 200).map(rowActs) : [], hasActs = extra.some(Boolean);
    if (hasActs) shown.splice(0, shown.length, ...shown.filter(k => !/(?:^|_)id$/.test(k)));
    return `<div class="mcp-table" tabindex="0" role="region" aria-label="Results"><table><thead><tr>${shown.map(k => `<th scope="col">${safe(nice(k))}</th>`).join("")}${hasActs ? '<th scope="col"><span class="sr-only">Actions</span></th>' : ""}</tr></thead><tbody>${list.map((r, i) => `<tr>${shown.map((k, j) => j ? `<td>${cell(k, r[k])}</td>` : `<th scope="row">${cell(k, r[k])}</th>`).join("")}${hasActs ? `<td class="mcp-rowacts">${extra[i]}</td>` : ""}</tr>`).join("")}</tbody></table></div>${rows.length > 200 ? `<p class="hintline">The first 200 of ${rows.length}.</p>` : ""}${cols.length > 14 ? '<p class="hintline">More details are under Everything.</p>' : ""}`;
  }
  function resultHTML(r, acts) {
    const rows = r.data ? rowsOf(r.data) : [], bits = [];
    noteIds(rows);
    if (!r.ok) bits.push(`<p class="mcp-no" role="alert">${safe(nameNow())} did not do it.</p>`);
    for (const n of r.notes || []) bits.push(`<p class="mcp-note">${safe(n)}</p>`);
    if (rows.length) bits.push(tableHTML(rows, acts));
    else if (r.data) { const f = Object.entries(flat(r.data)).filter(([, v]) => v !== null && v !== ""); noteIds([r.data]); bits.push(f.length && !f.every(([, v]) => v === "0 items") ? `<dl class="mcp-facts">${f.slice(0, 60).map(([k, v]) => `<div><dt>${safe(nice(k))}</dt><dd>${cell(k, v)}</dd></div>`).join("")}</dl>` : '<p class="hintline">Nothing here yet.</p>'); }
    if (r.images?.length) bits.push(`<div class="mcp-pics">${r.images.map((s, i) => `<img src="${safe(s)}" alt="Picture ${i + 1} from ${safe(PLACES[place].site)}">`).join("")}</div>`);
    if (r.links?.length) bits.push(`<ul class="mcp-links">${r.links.map(l => { const u = safeUrl(l.url); return u ? `<li><a href="${safe(u)}" target="_blank" rel="noopener noreferrer">${safe(l.name)}</a></li>` : ""; }).join("")}</ul>`);
    if (!bits.length) bits.push('<p class="hintline">Done. There is nothing to show.</p>');
    if (r.data) bits.push(`<details class="mcp-raw"><summary>Everything</summary><pre tabindex="0">${safe(JSON.stringify(r.data, null, 2).slice(0, 200000))}</pre></details>`);
    return bits.join("");
  }

  /* ---------- Overview ---------- */
  function homeArgs() {
    const t = PLACES[place].home && tool(PLACES[place].home); if (!t) return null;
    const s = plain(t.input, t.input), args = {};
    for (const [k, raw] of Object.entries(s.properties || {})) {
      const f = plain(raw, t.input);
      if (PLACES[place].field.test(k) && kit.account) args[k] = f.type === "array" ? [kit.account] : kit.account;
      else if ((s.required || []).includes(k)) { if (f.default !== undefined) args[k] = f.default; else if (f.enum) args[k] = f.enum.find(x => /campaign/i.test(x)) ?? f.enum[0]; else return null; }
    }
    return args;
  }
  const hasHome = () => Boolean(homeArgs());
  async function loadHome() {
    const mine = turn, account = kit.account; home = { loading: true }; paintMain();
    let got; try { got = { r: await call(PLACES[place].home, homeArgs()) }; } catch (e) { got = { error: e.message, code: e.code }; }
    if (mine !== turn || account !== kit?.account) return;
    if (got.code === "expired") { kit = null; return load(); }
    home = got; if (group === "home" && !open) paintMain();
  }

  /* ---------- Drawing ---------- */
  const icon = id => (PLACES[id].icon && typeof platIcon === "function" ? platIcon(PLACES[id].icon) : '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4"/></svg>');
  const RANK = { r: 0, w: 1, l: 2, a: 2, d: 2 }, ROLE = { viewer: 0, editor: 1, admin: 2, owner: 2 };
  const may = t => (ROLE[data?.role] ?? 0) >= RANK[t.care];
  const TAG = { l: "Can spend money", a: "Changes rights", d: "Cannot be undone" };
  const alone = (text, act, label) => `<div class="mcp-card mcp-alone"><p>${safe(text)}</p>${act ? `<button type="button" class="btn small" data-mcp="${act}">${label}</button>` : ""}</div>`;
  const copyRow = (value, label) => `<div class="adacc-copy"><code>${safe(value)}</code><button type="button" class="ghost small" data-mcp="copy" data-text="${safe(value)}" aria-label="Copy ${safe(label)}">Copy</button></div>`;
  function connectHTML(p) {
    const P = PLACES[p.id], can = data.can_connect, over = p.state === "expired";
    const setup = p.id === "meta" && !p.ready ? (can ? `<ol class="adacc-setup"><li><p>Make an app at <a href="https://developers.facebook.com/apps/" target="_blank" rel="noopener noreferrer">Meta for Developers</a>. Choose the use case "Create &amp; manage ads with ads MCP server".</p></li><li><p>Enter this return address in its Facebook Login for Business.</p>${copyRow(p.redirect_uri, "the return address")}</li><li><p>Put its App ID into the file backend/.env of your server and restart it.</p>${copyRow("OMNI_META_MCP_APP_ID=", "the name")}</li></ol>` : '<p class="hintline">Not set up yet. Ask the person who runs your server.</p>') : "";
    const own = p.own && can ? `<div class="mcp-field mcp-address"><label for="mcp-address">Address of the MCP server</label><input type="url" id="mcp-address" name="address" inputmode="url" autocomplete="off" placeholder="https://" value="${safe(p.server)}" required></div>` : "";
    return `<section class="mcp-card mcp-connect" aria-labelledby="mcp-title"><div class="mcp-connect-head"><span class="mcp-ico">${icon(p.id)}</span><div><h2 id="mcp-title">${over ? `The login for ${safe(P.site)} has ended` : `Connect ${p.id === "other" ? "another MCP server" : safe(P.site)}`}</h2><p>${safe(P.note || `You choose at ${P.site} what OmniSocial may see and do.`)}${P.more ? ` <a href="${P.more}" target="_blank" rel="noopener noreferrer">How it works</a>` : ""}</p></div></div>
      ${fault ? `<p class="mcp-no" role="alert" tabindex="-1" data-mcp-fault>${safe(fault)}</p>` : ""}
      ${setup || (can ? `<form data-mcp-form="connect" novalidate>${own}<button type="submit" class="btn">${over ? "Connect again" : "Connect"}</button></form>` : '<p class="hintline">Only an admin of your team can connect it.</p>')}
      ${p.groups.length ? `<ul class="mcp-gets" aria-label="What you get">${p.groups.map(g => `<li><b>${safe(g.name)}</b><span>${safe(g.about)}</span></li>`).join("")}</ul>` : ""}
      <p class="hintline">Ads are paid at ${safe(p.id === "other" ? "the platform" : P.site)}. OmniSocial never takes or moves money.</p></section>`;
  }
  function kitHTML(p) {
    if (!kit || kit.loading) return `<div class="mcp-card mcp-alone" role="status"><p>Asking ${safe(PLACES[p.id].site)} what this login may do.</p></div>`;
    if (kit.error) return alone(kit.error, "again", "Try again");
    const groups = [...(hasHome() ? [{ id: "home", name: PLACES[place].homeName }] : []), ...kit.groups];
    return `<div class="mcp-bar">${kit.accounts?.length ? `<label class="mcp-account"><span>Ad account</span><select data-mcp-pick="account">${kit.accounts.map(a => `<option value="${safe(a.id)}"${a.id === kit.account ? " selected" : ""}>${safe(a.name || a.id)}</option>`).join("")}</select></label>` : `<p class="hintline">${kit.accounts ? "This login has no ad account yet." : p.own ? safe(p.server) : ""}</p>`}
        <span class="mcp-by">${p.by ? `Connected by ${safe(p.by)}` : "Connected"}</span>
        <div class="mcp-bar-acts"><button type="button" class="ghost small" data-mcp="again">Refresh</button>${data.can_connect ? '<button type="button" class="ghost small" data-mcp="off">Disconnect</button>' : ""}</div></div>
      <div class="mcp-work"><nav class="mcp-nav" aria-label="${safe(PLACES[place].site)}">${groups.map(g => `<button type="button" data-mcp="group" data-id="${safe(g.id)}"${g.id === group && !find ? ' aria-current="true"' : ""}>${safe(g.name)}</button>`).join("")}</nav>
        <div class="mcp-main"></div></div>`;
  }
  const missHTML = () => {
    const miss = kit.missing.filter(m => m.group === group), out = kit.outside.filter(m => m.group === group), list = (rows, title) => rows.length ? `<details class="mcp-miss"><summary>${title} (${rows.length})</summary><ul>${rows.map(m => `<li>${safe(m.label)}</li>`).join("")}</ul></details>` : "";
    return list(miss, `Not open for this login`) + list(out, `Moves money, only at ${safe(PLACES[place].site)}`);
  };
  function listHTML() {
    const words = find.toLowerCase().split(/\s+/).filter(Boolean), list = kit.tools.filter(t => (words.length ? words.every(w => `${t.label} ${t.part} ${t.name} ${t.about}`.toLowerCase().includes(w)) : t.group === group)), g = kit.groups.find(x => x.id === group);
    const parts = []; for (const t of list) { let p = parts.find(x => x.name === t.part); if (!p) parts.push(p = { name: t.part, rows: [] }); p.rows.push(t); }
    return `${words.length ? "" : `<h2 tabindex="-1">${safe(g?.name || "")}</h2><p class="hintline">${safe(g?.about || "")}</p>`}
      ${parts.map(p => `<section class="mcp-part">${p.name && p.name !== g?.name ? `<h3>${safe(p.name)}</h3>` : ""}<ul>${p.rows.map(t => `<li><button type="button" data-mcp="open" data-id="${safe(t.name)}"><span><b>${safe(t.label)}</b>${TAG[t.care] ? `<small>${TAG[t.care]}</small>` : ""}</span><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button></li>`).join("")}</ul></section>`).join("") || `<p class="hintline">${words.length ? "Nothing with these words." : "Nothing here for this login."}</p>`}${words.length ? "" : missHTML()}`;
  }
  let given = null;
  function toolHTML(t) {
    const s = plain(t.input, t.input), fields = fieldsHTML(s, t.input, [], given, 0), ok = may(t), about = t.about.length > 220 ? t.about.slice(0, 219).trimEnd() + "…" : t.about;
    return `<button type="button" class="mcp-back" data-mcp="close"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>${safe(group === "home" ? PLACES[place].homeName : kit.groups.find(g => g.id === group)?.name || "Back")}</button>
      <h2 tabindex="-1">${safe(t.label)}</h2>${about ? `<p class="hintline"${about !== t.about ? ` title="${safe(t.about)}"` : ""}>${safe(about)}</p>` : ""}
      <form class="mcp-form" data-mcp-form="tool" novalidate>${fields}${ok ? `<div class="mcp-run"><button type="submit" class="btn">${t.care === "r" ? "Show" : t.care === "d" ? "Continue" : /^(?:New|Copy)/.test(t.label) ? "Create" : "Save"}</button>${TAG[t.care] ? `<span>${TAG[t.care]}. You are asked first.</span>` : ""}</div>` : `<p class="hintline">${t.care === "w" ? "Your role can only look." : "Only an admin of your team can do this."}</p>`}</form>
      <div class="mcp-result" aria-live="polite"></div>`;
  }
  function paintMain(focus = false) {
    const box = root?.querySelector(".mcp-main"); if (!box || !kit?.tools) return;
    const t = open && tool(open);
    const search = kit.tools.length > 12 && !t ? `<div class="mcp-find"><label class="sr-only" for="mcp-find">Find an action</label><input type="search" id="mcp-find" placeholder="Find an action" value="${safe(find)}"></div>` : "";
    box.innerHTML = search + `<div class="mcp-body">${bodyHTML(t)}</div>`;
    root.querySelectorAll(".mcp-nav button").forEach(b => { if (b.dataset.id === group && !find) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); });
    if (focus) { const h = box.querySelector("h2"); h?.focus({ preventScroll: true }); if (box.getBoundingClientRect().top < 0) box.scrollIntoView({ block: "start" }); }
  }
  const bodyHTML = t => {
    if (t) return toolHTML(t);
    if (group === "home" && !find) return `<h2 tabindex="-1">${PLACES[place].homeName}</h2>${!home || home.loading ? '<p class="hintline" role="status">Loading.</p>' : home.error ? `<p class="mcp-no" role="alert">${safe(home.error)}</p>` : resultHTML(home.r, true)}<div class="mcp-run">${["ads_create_campaign", "campaign_create"].filter(n => tool(n) && may(tool(n))).map(n => `<button type="button" class="ghost small" data-mcp="open" data-id="${n}">New campaign</button>`).join("")}<button type="button" class="ghost small" data-mcp="open" data-id="${PLACES[place].home}">Other days or filters</button></div>`;
    return listHTML();
  };
  function paint() {
    if (!root) return;
    if (!server()) root.innerHTML = alone("Sign in first to run your Meta and TikTok ads from here.", "signin", "Sign in");
    else if (trouble === "old") root.innerHTML = alone("Your server is older than this app. Update it to connect ad platforms.", "reload", "Check again");
    else if (trouble && !data) root.innerHTML = alone("Your server did not answer.", "reload", "Try again");
    else if (!data) root.innerHTML = alone("Loading.");
    else {
      const p = now();
      root.innerHTML = `<div class="mcp-places" role="group" aria-label="Platform">${data.places.map(x => `<button type="button" data-mcp="place" data-id="${x.id}" aria-pressed="${x.id === place}"><span class="mcp-ico">${icon(x.id)}</span><span><b>${safe(x.name)}</b><small>${x.state === "active" ? '<i class="adacc-dot is-ok"></i>Connected' : x.state === "expired" ? '<i class="adacc-dot is-bad"></i>Login ended' : "Not connected"}</small></span></button>`).join("")}</div>${p.state === "active" ? kitHTML(p) : connectHTML(p)}`;
      if (p.state === "active") paintMain();
    }
  }

  /* ---------- What a press does ---------- */
  const showFault = (form, el, why) => {
    form.querySelectorAll(".mcp-why").forEach(x => x.remove()); form.querySelectorAll("[aria-invalid]").forEach(x => x.removeAttribute("aria-invalid"));
    for (let d = el.closest("details"); d; d = d.parentElement.closest("details")) d.open = true;
    el.setAttribute("aria-invalid", "true"); (el.closest(".mcp-field") || el).insertAdjacentHTML("beforeend", `<small class="mcp-why" role="alert">${safe(why)}</small>`); el.focus();
  };
  async function run(form) {
    const t = tool(open), read = readForm(form), box = root.querySelector(".mcp-result"), mine = turn, at = open;
    form.querySelectorAll(".mcp-why").forEach(x => x.remove()); form.querySelectorAll("[aria-invalid]").forEach(x => x.removeAttribute("aria-invalid"));
    if (read.bad) return showFault(form, read.bad, read.why);
    box.innerHTML = `<p class="hintline">${safe(nameNow())} is working on it.</p>`;
    const still = () => mine === turn && open === at && box.isConnected;
    try {
      let r;
      try { r = await call(t.name, read.args); } catch (e) {
        if (e.code !== "confirm") throw e;
        if (!still()) return;
        if (!(await askConfirm(`${t.label}?\n\n${e.message}`, { okLabel: t.care === "d" ? "Yes, do it" : "Yes", safeDefault: true }))) { if (still()) box.innerHTML = ""; return; }
        r = await call(t.name, read.args, true);
        if (r.ok) home = null;
      }
      if (still()) box.innerHTML = `${r.care !== "r" && r.ok ? '<p class="mcp-yes">Done.</p>' : ""}${resultHTML(r, t.name === PLACES[place].home)}`;
      else if (r.care !== "r") toast(r.ok ? `${t.label}: done.` : `${nameNow()} did not do it.`);
    } catch (e) {
      if (e.code === "expired") { toast(e.message); kit = null; return load(); }
      if (still()) box.innerHTML = `<p class="mcp-no" role="alert">${safe(e.message)}</p>`; else toast(e.message);
    }
  }
  const acts = {
    signin: () => openSettings(true), reload: load, again: () => loadKit(true), off: disconnect,
    place: b => { if (b.dataset.id === place) return; place = b.dataset.id; fault = ""; kit = null; turn++; seen.clear(); remember({ place }); paint(); root.querySelector(`[data-mcp="place"][data-id="${place}"]`)?.focus(); if (now()?.state === "active") loadKit(); },
    group: b => { group = b.dataset.id; open = ""; find = ""; given = null; paintMain(); if (group === "home" && !home) loadHome(); },
    open: b => { open = b.dataset.id; given = null; paintMain(true); },
    with: b => { const t = tool(b.dataset.tool), s = plain(t.input, t.input), f = plain(s.properties[b.dataset.key], t.input); open = t.name; given = { [b.dataset.key]: f.type === "array" ? [b.dataset.id] : b.dataset.id }; paintMain(true); },
    close: () => { const was = open; open = ""; given = null; paintMain(); if (group === "home" && !home) loadHome(); (root.querySelector(`[data-mcp="open"][data-id="${CSS.escape(was)}"]`) || root.querySelector(".mcp-main h2"))?.focus(); },
    copy: async b => { try { await navigator.clipboard.writeText(b.dataset.text); toast("Copied."); } catch { getSelection().selectAllChildren(b.previousElementSibling); toast("Press Ctrl+C to copy the marked text."); } }
  };
  function mount(el) {
    if (!el) return;
    if (root !== el) {
      root = el; root.classList.add("mcp");
      root.addEventListener("click", e => { const b = e.target.closest("[data-mcp]"); if (!b) return; e.stopPropagation(); withBusy(["off", "again", "reload"].includes(b.dataset.mcp) ? b : null, async () => acts[b.dataset.mcp]?.(b)).catch(x => toast(x.message)); });
      root.addEventListener("submit", e => {
        const f = e.target.closest("[data-mcp-form]"); if (!f) return; e.preventDefault(); e.stopPropagation();
        const btn = f.querySelector('[type="submit"]');
        if (f.dataset.mcpForm === "connect") { const a = f.querySelector("#mcp-address"); if (a && !/^https:\/\/\S+\.\S+/.test(a.value.trim())) return showFault(f, a, "Enter an address that starts with https://"); return withBusy(btn, () => connect(a?.value.trim())); }
        withBusy(btn, () => run(f));
      });
      for (const kind of ["input", "change"]) root.addEventListener(kind, e => {
        e.stopPropagation();
        if (e.target.id === "mcp-find" && kind === "input") { find = e.target.value.trim(); root.querySelector(".mcp-body").innerHTML = bodyHTML(null); root.querySelectorAll(".mcp-nav button").forEach(b => { if (b.dataset.id === group && !find) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); }); }
        else if (kind === "change" && e.target.dataset.mcpPick === "account") { kit.account = e.target.value; remember({ [accountKey()]: kit.account }); seen.clear(); home = null; if (group === "home" && !open) loadHome(); else if (open) paintMain(); }
      });
    }
    if (!data || asked !== keyNow()) { if (asked !== keyNow()) { data = null; kit = null; turn++; place = place || view().place || ""; } paint(); load(); }
    else if (!root.firstChild) paint();
  }
  window.OmniAdsMcp = { mount, places: () => (data?.places || []).map(p => ({ id: p.id, state: p.state })) };
  document.addEventListener("DOMContentLoaded", () => { if (back) { const said = back; back = null; finish(said); } });
})();
