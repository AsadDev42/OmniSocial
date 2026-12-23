/* Settings > Notifications > By e-mail: what the own server writes, to whom, and the weekly or monthly report.
   window.OmniMailSettings.draw(element) draws it into the given element. Nothing is saved in the browser: the server keeps it. */
(() => {
  "use strict";
  const KINDS = [["lead", "New lead", "Somebody fills in a form on your published page"], ["post", "A post needs you", "It did not go out, or you must post it by hand"],
    ["login", "A login ends", "7 days before the login of an account ends, and when it has ended"], ["approval", "A post waits for approval", "Not for posts you wrote yourself"], ["review", "A client answers", "On a review link"]];
  const KIND_NAMES = { ...Object.fromEntries(KINDS.map(k => [k[0], k[1]])), report: "Report", test: "Test", confirm: "Confirm mail" };
  const STATE = { sent: ["Sent", "posted"], waiting: ["Waiting", "review"], sending: ["Sending", "review"], refused: ["Refused", "late"], failed: ["Not sent", "late"], unknown: ["Not sure it arrived", "review"], dropped: ["Not sent", "draft"] };
  const WHO = { ok: ["Confirmed", "ready"], new: ["Not confirmed", "draft"], asked: ["Asked, not confirmed", "review"], stopped: ["Stopped", "draft"], refused: ["Address refused", "late"] };
  const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  let host = null, data = null, owned = [], chosen = 0, trouble = "", session = "", asked = 0, note = "", busy = false;

  const status = ([word, cls]) => `<span class="v-status ${cls}">${esc(word)}</span>`;
  const button = (act, words, cls = "ghost", more = "") => `<button type="button" class="${cls}" data-ml="${act}"${more}>${esc(words)}</button>`;
  const ownZone = () => document.getElementById("set-tz")?.value || Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  const zone = () => data?.time_zone || ownZone();
  function at(iso, tz) {
    const d = new Date(iso); if (!iso || Number.isNaN(d.getTime())) return "";
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: tz || ownZone(), day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(d).map(x => [x.type, x.value]));
    return `${p.day} ${p.month.slice(0, 3)}, ${clockText(p.hour + ":" + p.minute)}`;
  }
  const brand = () => anBrand() || window.OmniWorkspaces?.current().name || "";
  /* The name and the colour on top of each mail, and where its button opens the app. */
  const look = () => ({ brand: brand().slice(0, 60), color: window.OmniWorkspaces?.current().color || "violet", app_url: location.origin + location.pathname, time_zone: zone() });

  /* ---------- the server ---------- */
  const call = (method, path, body) => beFetch("/api/mail/" + path, { quiet: true, method, ...(body ? { body: JSON.stringify({ workspace_id: chosen || undefined, ...body }) } : {}) });
  async function load() {
    const now = backend.token ? backend.url + "|" + backend.token : "", mine = ++asked;
    if (now !== session) { session = now; data = null; owned = []; chosen = 0; trouble = ""; note = ""; }
    paint();
    if (!now) return;
    try {
      const list = (await beFetch("/api/workspaces", { quiet: true })).workspaces || [];
      if (mine !== asked) return;
      owned = list.filter(w => w.role === "owner");
      if (!owned.some(w => w.id === chosen)) chosen = (owned.find(w => w.id === workspaceId) || owned[0] || { id: 0 }).id;
      const got = chosen ? await call("GET", "settings?workspace_id=" + chosen) : null;
      if (mine !== asked) return;
      data = got; trouble = got ? "" : "owner";
    } catch (e) {
      if (mine !== asked) return;
      data = null; trouble = e.status === 404 ? "old" : e.status === 403 ? "owner" : e.message;
    }
    paint();
  }
  /* One change at a time. The answer of the server is what the page then shows. */
  async function change(method, path, body, words) {
    if (busy) return null;
    busy = true; host?.setAttribute("aria-busy", "true");
    const now = session, ws = chosen;
    try {
      const got = await call(method, path, body);
      if (now !== session || ws !== chosen) return null;
      if (got.kinds) data = got;
      if (words) toast(words);
      return got;
    } catch (e) { toast(e.message); return null; } finally { busy = false; host?.removeAttribute("aria-busy"); paint(); }
  }
  const save = (patch, words = "Saved") => change("PUT", "settings", { ...look(), ...patch }, words);

  /* ---------- drawing ---------- */
  const say = (title, text, more = "") => `<div class="ml-say"><b>${esc(title)}</b><p class="hintline">${text}</p>${more}</div>`;
  function body() {
    if (!backend.token) return say("Sign in to your server first", "Your own server writes these e-mails, also while OmniSocial is closed.", button("login", "Open Server login"));
    if (trouble === "owner") return say("Only the owner can set this up", "E-mails and the report belong to the owner of the workspace on your server.");
    if (trouble === "old") return say("Your server is older than this app", "Update it to get e-mails.", button("again", "Check again"));
    if (trouble) return say("Your server did not answer", esc(trouble), button("again", "Try again"));
    if (!data) return '<p class="hintline" role="status">Asking your server</p>';
    const a = data.account;
    if (!a.ready) {
      const only = a.missing.length === 1 && a.missing[0] === "OMNI_PUBLIC_ORIGIN";
      return pick() + say(only ? "Your server does not know its own address yet" : "Your server has no mail account yet",
        only ? "The confirm and stop links in each mail need it. Add this key to the .env file of your server, for example https://social.example.com, then start the server again." : "Nothing is sent until these keys are in the .env file of your server. Use the mail account of your own domain, then start the server again.",
        `<ul class="ml-keys">${a.missing.map(k => `<li><code>${esc(k)}</code></li>`).join("")}</ul>${button("again", "Check again")}`);
    }
    return pick() + account() + kinds() + report() + people() + recent();
  }
  const pick = () => owned.length < 2 ? "" : `<div class="st-row"><div class="st-what"><label class="flabel" for="ml-ws">Workspace on your server</label></div><div class="st-ctl"><select id="ml-ws" data-ml-set="ws">${owned.map(w => `<option value="${w.id}"${w.id === chosen ? " selected" : ""}>${esc(w.name)}</option>`).join("")}</select></div></div>`;
  function account() {
    const me = data.people.find(p => p.me), to = data.me?.email || "", state = me?.state || "new";
    const act = state === "stopped" ? button("start", "Start again") : state === "ok" || state === "refused" ? button("test", "Send a test") : button("test", state === "asked" ? "Send the confirm mail again" : "Confirm this address");
    const words = { ok: "", refused: "Your mail server refused this address three times. Send a test when it works again.", stopped: "You stopped these e-mails with the link in a mail.", new: "Confirm it once. Then your e-mails start.", asked: "Open the mail we sent there and press Confirm." }[state];
    return `<div class="st-row"><div class="st-what"><span class="flabel">Your address</span></div><div class="st-ctl ml-me"><span class="ml-mail">${esc(to)}</span>${status(WHO[state])}${act}</div>
      ${words ? `<p class="hintline">${words}</p>` : ""}${a11yNote()}${data.account.clock ? "" : '<p class="hintline">The timer of your server is off (OMNI_SCHEDULER_MODE), so only tests and “Send now” go out.</p>'}</div>`;
  }
  const a11yNote = () => `<p class="hintline ml-note" role="status">${esc(note)}</p>`;
  const kinds = () => `<div class="st-card ml-kinds">${KINDS.map(([k, t, d]) => `<label class="wt-toggle st-toggle"><span><b>${t}</b><span class="hintline">${d}</span></span><input type="checkbox" data-ml-kind="${k}"${data.kinds[k] ? " checked" : ""}></label>${k === "lead" && data.kinds.lead
    ? `<div class="st-row"><div class="st-what"><span class="flabel">Mails about leads</span></div><div class="seg" role="group" aria-label="Mails about leads">${seg("lead", data.lead_mode, [["each", "One mail each"], ["hour", "One mail an hour"]])}</div></div>` : ""}`).join("")}</div>`;
  const seg = (name, value, options) => options.map(([v, t]) => `<button type="button" class="chipbtn" data-ml-seg="${name}" data-v="${v}" aria-pressed="${v === value}">${t}</button>`).join("");
  function zones() {
    const own = [...(document.getElementById("set-tz")?.options || [])].map(o => o.value), all = Intl.supportedValuesOf ? Intl.supportedValuesOf("timeZone") : [];
    return [...new Set([zone(), ...own, ...all])].filter(Boolean).map(z => `<option${z === zone() ? " selected" : ""}>${esc(z)}</option>`).join("");
  }
  function report() {
    const r = data.report, month = r.cadence === "monthly", gets = data.people.filter(p => p.reports && p.state === "ok").length, last = r.last || {};
    const was = !last.at ? "" : last.reason === "empty" ? `On ${at(last.at, zone())} there was nothing to report, so nothing was sent.` : last.reason === "nobody" ? `On ${at(last.at, zone())} no confirmed address wanted the report.` : `Last report: ${at(last.at, zone())}, for ${plural(last.count, "address", "addresses")}.`;
    return `<h3>Report by e-mail</h3><p class="hintline">The same numbers as the report you print in Analytics, for ${esc(data.workspace.name)}.</p>
      <div class="st-row"><div class="st-what"><span class="flabel">How often</span></div><div class="seg" role="group" aria-label="How often">${seg("cadence", r.cadence, [["weekly", "Every week"], ["monthly", "Every month"]])}</div></div>
      <div class="st-row"><div class="st-what"><label class="flabel" for="ml-day">Day and time</label></div><div class="st-ctl ml-when"><select id="ml-day" data-ml-set="day">${(month ? Array.from({ length: 28 }, (_, i) => [i + 1, "Day " + (i + 1)]) : DAYS.map((d, i) => [i + 1, d])).map(([v, t]) => `<option value="${v}"${v === (month ? r.monthday : r.weekday) ? " selected" : ""}>${t}</option>`).join("")}</select>
        <input type="time" id="ml-time" data-ml-set="time" value="${esc(r.time)}" aria-label="Time of the report"></div></div>
      <div class="st-row"><div class="st-what"><label class="flabel" for="ml-zone">Time zone</label></div><div class="st-ctl"><select id="ml-zone" data-ml-set="zone">${zones()}</select></div></div>
      <div class="st-row"><div class="st-what">${status(r.on ? ["On", "ready"] : ["Off", "draft"])}</div><div class="st-ctl">${r.on ? button("preview", "Preview") + button("send", "Send now") + button("off", "Turn off") : button("preview", "Preview and turn on", "btn")}</div>
        <p class="hintline">${r.on ? `Next report: ${at(r.next_at, zone())}, ${gets ? "for " + plural(gets, "address", "addresses") : "but no confirmed address gets it yet"}. ` : ""}${was}</p></div>`;
  }
  const role = p => p.role === "client" ? "Client" : [p.name, p.me ? "you" : p.role].filter(Boolean).join(", ");
  const people = () => `<h3>Who gets them</h3><p class="hintline">Your team and clients. Each address must confirm once before it gets anything. Clients only get the report.</p>
      <ul class="ml-people">${data.people.map(p => `<li data-id="${p.id}"><div class="ml-who"><b>${esc(p.email)}</b><span class="hintline">${esc(role(p))}</span></div>${status(WHO[p.state])}
        <div class="ml-gets">${p.role === "client" ? "" : `<label><input type="checkbox" data-ml-gets="notices"${p.notices ? " checked" : ""} aria-label="Notices for ${esc(p.email)}">Notices</label>`}<label><input type="checkbox" data-ml-gets="reports"${p.reports ? " checked" : ""} aria-label="Report for ${esc(p.email)}">Report</label></div>
        <div class="ml-acts">${["new", "asked"].includes(p.state) && !p.me ? button("ask", p.state === "asked" ? "Ask again" : "Ask to confirm", "ghost", ` aria-label="${p.state === "asked" ? "Ask again" : "Ask to confirm"}: ${esc(p.email)}"`) : ""}${p.role === "client" ? button("remove", "Remove", "ghost", ` aria-label="Remove ${esc(p.email)}"`) : ""}</div></li>`).join("")}</ul>
      <form class="ml-add" novalidate><label class="flabel" for="ml-email">Add a client address</label><div><input id="ml-email" type="email" maxlength="254" autocomplete="off" inputmode="email" placeholder="name@example.com"><button type="submit" class="ghost">Ask to confirm</button></div>
      <p class="hintline">They get one mail with a Confirm button. Nothing else is sent before they press it.</p></form>`;
  const recent = () => !data.recent.length ? "" : `<h3>Last e-mails</h3><ul class="ml-log">${data.recent.map(m => `<li><b>${esc(KIND_NAMES[m.kind] || m.kind)}</b><span class="ml-to">${esc(m.email)}</span><span>${at(m.at)}</span>${status(STATE[m.state] || STATE.waiting)}${m.error ? `<p class="hintline">${esc(m.error)}</p>` : ""}</li>`).join("")}</ul>`;

  const keyOf = el => el && host?.contains(el) ? el.id ? "#" + el.id : ["ml", "mlKind", "mlSeg", "mlGets"].filter(k => el.dataset[k]).map(k => `[data-${k.replace(/[A-Z]/g, c => "-" + c.toLowerCase())}="${el.dataset[k]}"]`).join("") + (el.dataset.v ? `[data-v="${el.dataset.v}"]` : "") : "";
  function paint() {
    if (!host) return;
    const typed = host.querySelector("#ml-email")?.value || "", row = document.activeElement?.closest?.(".ml-people li")?.dataset.id, key = keyOf(document.activeElement);
    host.innerHTML = `<section class="ml-part" aria-labelledby="ml-title"><h3 id="ml-title">By e-mail</h3>${body()}</section>`;
    const box = host.querySelector("#ml-email"); if (box) box.value = typed;
    if (key) (host.querySelector((row ? `.ml-people li[data-id="${row}"] ` : "") + key) || host.querySelector(".ml-note"))?.focus?.({ preventScroll: true });
  }

  /* ---------- the preview, drawn like the printed page ---------- */
  function paper(m) {
    const table = p => `<table><thead><tr>${p.head.map((h, i) => `<th scope="col"${i ? ' class="num"' : ""}>${esc(h)}</th>`).join("")}</tr></thead><tbody>${p.rows.map(r => "<tr>" + r.map((v, i) => i ? `<td class="num">${esc(v)}</td>` : `<th scope="row">${v.name === undefined ? esc(v) : esc(v.name) + (v.small ? `<small>${esc(v.small)}</small>` : "")}</th>`).join("") + "</tr>").join("")}</tbody></table>`;
    const part = p => p.kind === "text" ? `<p class="an-paper-s">${esc(p.text)}</p>` : p.kind === "numbers" ? `<div class="an-paper-k">${p.items.map(n => `<div><span>${esc(n.label)}</span><b>${esc(n.value)}</b><small>${esc(n.note || "")}</small></div>`).join("")}</div>`
      : `<section><h2>${esc(p.title)}</h2>${p.kind === "table" ? table(p) : `<ul class="an-paper-b">${p.items.map(b => `<li><span>${esc(b.label)}</span><span class="an-bar" data-dyn="width:${Math.round(b.value / Math.max(1, ...p.items.map(x => x.value)) * 100)}%"><i class="posted"></i></span><b>${esc(b.shown)}</b></li>`).join("")}</ul>`}</section>`;
    return `<header><h1>${esc(m.title)}</h1><p>${esc(m.line)}</p></header>${m.parts.map(part).join("")}<footer>${esc(m.foot)}</footer>`;
  }
  async function preview() {
    const r = data.report, got = await change("GET", `report/preview?workspace_id=${chosen}&cadence=${r.cadence}&time_zone=${encodeURIComponent(zone())}&brand=${encodeURIComponent(look().brand)}`);
    if (!got) return;
    let d = document.getElementById("ml-preview");
    if (!d) {
      d = document.createElement("dialog"); d.id = "ml-preview"; d.className = "cmd an-rep"; d.setAttribute("aria-labelledby", "ml-preview-t"); document.body.append(d);
      d.addEventListener("click", async e => {
        if (e.target === d || e.target.closest('[data-ml="close"]')) return d.close();
        if (e.target.closest('[data-ml="on"]') && await save({ report: { on: true } }, "The report is on")) d.close();
      });
    }
    d.innerHTML = `<div class="an-rep-h"><h2 class="sheet-title" id="ml-preview-t">${r.cadence === "monthly" ? "Monthly" : "Weekly"} report</h2><div class="ml-end">${r.on ? "" : button("on", r.cadence === "monthly" ? "Turn on monthly report" : "Turn on weekly report", "btn")}<button type="button" class="ghost" data-ml="close">Close</button></div></div>
      <p class="hintline">Subject: ${esc(got.subject)}</p>${got.empty ? '<p class="hintline">There is nothing to report yet, and an empty report is not sent. It starts with your first posted post or your first numbers.</p>' : ""}
      <div class="an-rep-p" tabindex="0" role="region" aria-label="Report preview"><article class="an-paper">${paper(got)}</article></div>`;
    d.showModal();
  }

  /* ---------- what people press ---------- */
  function told(got) {
    const r = got?.result; if (!r) return;
    note = r.state === "sent" ? (r.confirm ? `A mail is on its way to ${r.email}. It has a Confirm button.` : `The test is on its way to ${r.email}.`) : `The mail to ${r.email} did not go out. ${r.error}`;
    paint(); toast(note);
  }
  const ACT = {
    login: () => openSection("settings/login"),
    again: () => { trouble = ""; load(); },
    test: async () => { if (await save({}, "")) told(await change("POST", "test", {})); },
    start: () => change("POST", "start", {}, "You get these e-mails again"),
    off: () => save({ report: { on: false } }, "The report is off"),
    preview,
    async send() {
      const to = data.people.filter(p => p.reports && p.state === "ok").map(p => p.email);
      if (!to.length) return toast("No confirmed address gets the report yet");
      if (!(await askConfirm(`Send the ${data.report.cadence} report now to:\n${to.join("\n")}`, { okLabel: "Send now" }))) return;
      if (!(await save({}, ""))) return;
      const got = await change("POST", "report/send", {}); if (!got?.results) return;
      const bad = got.results.filter(x => x.state !== "sent");
      note = bad.length ? `Sent to ${got.results.length - bad.length} of ${got.results.length}. ${bad.map(x => x.email + ": " + (x.error || "waiting")).join(" ")}` : `Sent to ${plural(got.results.length, "address", "addresses")}.`;
      paint(); toast(note);
    },
    ask: async id => told(await change("POST", `people/${id}/ask`, {})),
    async remove(id) {
      const p = data.people.find(x => x.id === +id); if (p && await askConfirm(`Remove ${p.email} from the list? They get no more reports.`, { okLabel: "Remove" })) change("DELETE", "people/" + id, {}, "Removed");
    },
  };
  function onClick(e) {
    const b = e.target.closest("button"); if (!b || busy) return;
    if (b.dataset.ml) ACT[b.dataset.ml]?.(b.closest("li")?.dataset.id);
    else if (b.dataset.mlSeg === "lead") save({ lead_mode: b.dataset.v });
    else if (b.dataset.mlSeg === "cadence") save({ report: { cadence: b.dataset.v } });
  }
  function onChange(e) {
    const t = e.target, set = t.dataset.mlSet;
    e.stopPropagation(); // the rest of Settings listens for its own boxes
    if (busy) return void paint();
    if (t.dataset.mlKind) save({ kinds: { [t.dataset.mlKind]: t.checked } });
    else if (t.dataset.mlGets) change("PUT", "people/" + t.closest("li").dataset.id, { [t.dataset.mlGets]: t.checked }, "Saved");
    else if (set === "ws") { chosen = +t.value; data = null; note = ""; load(); }
    else if (set === "day") save({ report: { [data.report.cadence === "monthly" ? "monthday" : "weekday"]: +t.value } });
    else if (set === "time") { if (t.value) save({ report: { time: t.value.slice(0, 5) } }); else { paint(); toast("Choose a time"); } }
    else if (set === "zone") save({ time_zone: t.value });
  }
  async function onSubmit(e) {
    e.preventDefault();
    const box = host.querySelector("#ml-email"), email = box.value.trim();
    if (!email || !box.checkValidity()) { box.focus(); return toast("Enter the e-mail address of the client"); }
    if (!(await save({}, ""))) return;
    const got = await change("POST", "people", { email }); if (!got) return;
    const again = host.querySelector("#ml-email"); if (again) again.value = "";
    told(got);
  }
  function draw(el) {
    if (!el) return;
    if (host !== el) {
      if (host) host.innerHTML = ""; // it is shown in one place only
      host = el;
      if (!el.dataset.mlReady) { el.dataset.mlReady = "1"; el.addEventListener("click", onClick); el.addEventListener("change", onChange); el.addEventListener("submit", onSubmit); }
    }
    load();
  }
  window.OmniMailSettings = { draw };
  // Settings draws the parts named here at the end of the page with that name.
  window.OmniSettingsParts = { ...window.OmniSettingsParts, notifications: draw };
})();
