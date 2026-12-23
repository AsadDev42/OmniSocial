/* Ads, the parts around a campaign: a post as an ad, people who know you, the form inside Facebook or Instagram,
   bringing in its leads, and own templates. campaigns-ai.js draws the steps and asks this file for its blocks.
   Nothing here talks to an ad platform. Lists and leads travel as files the owner moves. */
(() => {
  "use strict";
  const KEY = "sm-ad-templates", TEMPLATE_LIMIT = 30;
  const h = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  const arr = v => Array.isArray(v) ? v : [], obj = v => v && typeof v === "object" && !Array.isArray(v) ? v : {};
  const many = (n, one, more) => `${Number(n).toLocaleString("en")} ${n === 1 ? one : more}`;
  const web = v => { try { const u = new URL(String(v || "").trim()); return u.protocol === "https:" && !u.username && u.hostname.includes(".") ? u.href : ""; } catch { return ""; } };
  const day = iso => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? "" : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }); };
  const C = () => window.OmniCampaigns, crm = () => window.OmniContacts;
  const tell = (text, undo) => { if (typeof toast === "function") toast(text, undo); };
  const options = (list, value) => list.map(([v, t]) => `<option value="${h(v)}"${String(v) === String(value) ? " selected" : ""}>${h(t)}</option>`).join("");

  /* ---------- Who agreed to ads ----------
     contact.adsConsent = { at, how } is a yes. { at, no: true } is a yes that was taken back. It has nothing to do with
     the yes for WhatsApp messages, and an opt-out always wins. */
  const HOW = [["form", "on a form"], ["message", "in a message"], ["talk", "in person or by phone"], ["paper", "on paper"]];
  const stopped = p => Boolean(p?.optedOut || p?.stage === "opted_out");
  const saidYes = p => Boolean(p?.adsConsent?.at && !p.adsConsent.no);
  const agreed = p => saidYes(p) && !stopped(p);
  const howText = v => HOW.find(x => x[0] === v)?.[1] || "";
  const consentText = p => saidYes(p) ? ["Agreed " + howText(p.adsConsent.how), day(p.adsConsent.at)].filter(Boolean).join(", ").replace("Agreed ,", "Agreed,") : p?.adsConsent?.no ? "No longer agrees since " + day(p.adsConsent.at) : "";
  // Two entries of one person become one: a "no" on either side counts.
  const mergeConsent = (a, b) => [a, b].map(x => x?.adsConsent).filter(x => x?.at).sort((x, y) => Number(Boolean(y.no)) - Number(Boolean(x.no)))[0];

  function contactHTML(p) {
    const out = stopped(p), on = agreed(p);
    return `<section class="crm-part adx-agree" aria-labelledby="crm-ads-title"><h3 id="crm-ads-title">Ads</h3>
      <label class="adx-tick"><input type="checkbox" id="crm-ads-yes"${on ? " checked" : ""}${out ? " disabled" : ""}><span>Agreed to ads<small>${h(out ? "Opted out, so never in a list for ads." : consentText(p) || "Tick it only if this person said yes. Then they can be in a customer list for ads.")}</small></span></label>
      ${on ? `<label class="adx-how"><span>How they said yes</span><select id="crm-ads-how">${options([["", "Not noted"], ...HOW], p.adsConsent.how || "")}</select></label>` : ""}</section>`;
  }

  /* ---------- The customer list ---------- */
  const digitsOf = s => String(s || "").replace(/\D+/g, "");
  // The number with its country code, digits only. "" when the code is missing and nobody told it.
  function fullNumber(raw, code) {
    const text = String(raw || "").trim(), cc = digitsOf(code).replace(/^0+/, "");
    let d = digitsOf(text);
    if (/^\+/.test(text)) { /* the code is there */ }
    else if (d.startsWith("00")) d = d.slice(2);
    else if (d[0] === "0") d = cc ? cc + d.replace(/^0+/, "") : "";
    else if (cc && !(d.startsWith(cc) && d.length >= cc.length + 8)) d = cc + d;
    else if (!cc && d.length < 11) d = "";
    return d.length >= 8 && d.length <= 15 && d[0] !== "0" ? d : "";
  }
  const mailOf = v => { const s = String(v || "").trim().toLowerCase(); return /^[^\s@,;"'<>=]+@[^\s@,;"'<>]+\.[a-z]{2,}$/.test(s) && !/^[+\-@]/.test(s) ? s : ""; };
  function nameParts(p) {
    const name = String(p.name || "").replace(/[,;"]+/g, " ").replace(/(^|\s)[=+\-@|]+/g, "$1").trim();
    if (!name || /[@\d]/.test(name) || name === p.handle) return ["", ""];
    const parts = name.split(/\s+/);
    return [parts[0], parts.slice(1).join(" ")];
  }
  // Written with spaces a spreadsheet keeps the number as text. Meta ignores the spaces.
  const spaced = d => d ? [d.slice(0, 2), d.slice(2, 5), d.slice(5)].join(" ") : "";
  const LISTS = {
    meta: { name: "Meta", least: 100, head: ["email", "phone", "fn", "ln"], row: x => [x.email, spaced(x.phone), x.first, x.last],
      steps: ["In Ads Manager open Audiences, press Create audience, then Custom audience.", "Choose Customer list and upload this file.", "Name it as shown below, then choose it in the ad set."], open: ["Open Audiences", "https://www.facebook.com/adsmanager/audiences"] },
    google: { name: "Google", least: 100, head: ["Email", "Phone"], row: x => [x.email, x.phone && "+" + x.phone],
      steps: ["In Google Ads open Tools, then Shared library, then Audience manager.", "Press the plus button, choose Customer list and upload this file as plain text data.", "Google decides by the age and history of your account if you may use such a list in Search."], open: ["Open Google Ads", "https://ads.google.com/aw/audiences"] },
    tiktok: { name: "TikTok", least: 1000, head: ["Email", "Phone"], row: x => [x.email, x.phone && "+" + x.phone],
      steps: ["In TikTok Ads Manager open Tools, then Audience manager.", "Press Create audience, then Custom audience, then Customer file, and upload this file.", "Choose the audience in the ad group."], open: ["Open TikTok Ads Manager", "https://ads.tiktok.com/"] },
    linkedin: { name: "LinkedIn", least: 300, head: ["email", "firstname", "lastname"], row: x => [x.email, x.first, x.last], mail: true,
      steps: ["In Campaign Manager open Plan, then Audiences.", "Press Create audience, then Upload a list, choose Contact list and upload this file.", "Choose the audience in the campaign."], open: ["Open Campaign Manager", "https://www.linkedin.com/campaignmanager/"] }
  };
  const cell = v => { const s = String(v ?? ""); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const csv = rows => rows.map(r => r.map(cell).join(",")).join("\r\n") + "\r\n";
  const inFilter = (p, f) => (!f.stage || p.stage === f.stage) && (!f.tag || arr(p.tags).some(t => String(t).toLowerCase() === String(f.tag).toLowerCase()));

  // Who is in, and why the others are not. Nobody comes in without a yes, whatever the filter says.
  function customerList(filter, people, needMail) {
    const f = obj(filter), out = { in: [], noYes: 0, stopped: 0, noWay: 0, noCode: 0 }, seen = new Set();
    for (const p of arr(people)) {
      if (!p || !inFilter(p, f)) continue;
      if (stopped(p)) { out.stopped++; continue; }
      if (!agreed(p)) { out.noYes++; continue; }
      const email = mailOf(p.email), phone = fullNumber(p.phone, f.code), local = !phone && digitsOf(p.phone).length >= 7;
      if (local) out.noCode++;
      if (!email && (needMail || !phone)) { out.noWay++; continue; }
      const key = email || phone;
      if (seen.has(key)) continue;
      seen.add(key);
      const [first, last] = nameParts(p);
      out.in.push({ email, phone, first, last, p });
    }
    return out;
  }
  const listFile = (platform, filter, people) => { const d = LISTS[platform]; return csv([d.head, ...customerList(filter, people, d.mail).in.map(d.row)]); };
  // To read or to keep as proof: names, whole numbers as text, and when each person said yes.
  const readable = (filter, people) => csv([["Name", "Email", "Phone", "Agreed on", "Agreed how"], ...customerList(filter, people).in.map(x =>
    [[x.first, x.last].filter(Boolean).join(" "), x.email, spaced(x.phone), String(x.p.adsConsent.at).slice(0, 10), howText(x.p.adsConsent.how)])]);

  /* ---------- People who know you: the block in the audience step ----------
     campaign.audiences = [{ kind, filter, days, size, at }]. size and at say how big the list was when it was downloaded. */
  const KINDS = {
    list: ["Your customers", "People from Contacts who agreed to ads. You upload the list."],
    visitors: ["People who opened your page", "Needs the pixel on your page before they come."],
    engaged: ["People who wrote or watched", "They sent a message, commented or watched a video."],
    similar: ["People like them", "New people who look like one of these lists."]
  };
  const CAN = { meta: ["list", "visitors", "engaged", "similar"], tiktok: ["list", "visitors", "engaged", "similar"], google: ["list", "visitors"], linkedin: ["list", "visitors", "engaged"] };
  const DAYS = [7, 14, 30, 60, 90, 180];
  function audiencesOf(c) {
    const seen = new Set();
    return arr(c?.audiences).filter(x => x && KINDS[x.kind] && !seen.has(x.kind) && seen.add(x.kind)).map(x => {
      const f = obj(x.filter);
      return { ...x, days: DAYS.includes(Number(x.days)) ? Number(x.days) : 30, filter: { stage: String(f.stage || ""), tag: String(f.tag || ""), code: digitsOf(f.code).slice(0, 4), from: ["list", "visitors", "engaged"].includes(f.from) ? f.from : "" } };
    });
  }
  const audienceName = (c, kind) => `${c.name}: ${{ list: "customers", visitors: "page visitors", engaged: "wrote or watched", similar: "similar people" }[kind]}`;
  // "Similar people" can only grow from a list that is chosen too.
  const sourceOf = c => { const list = audiencesOf(c), s = list.find(x => x.kind === "similar"), rest = list.filter(x => x.kind !== "similar"); return s ? rest.find(x => x.kind === s.filter.from) || rest[0] || null : null; };
  const people = () => { try { return arr(crm()?.load?.()); } catch { return []; } };
  const STAGES = [["", "Every stage"], ["lead", "Lead"], ["qualified", "Qualified"], ["proposal", "Proposal"], ["customer", "Customer"], ["lost", "Lost"]];

  function audienceHTML(c, open) {
    const list = audiencesOf(c), on = k => list.find(x => x.kind === k), all = people();
    const box = (k, inner) => `<div class="adx-kind${on(k) ? " is-on" : ""}"><label class="camp-pick"><input type="checkbox" id="adx-kind-${k}" data-adx-kind="${k}"${on(k) ? " checked" : ""}><span><b>${KINDS[k][0]}</b><small>${KINDS[k][1]}</small></span></label>${on(k) ? `<div class="adx-in">${inner(on(k))}</div>` : ""}</div>`;
    const days = x => `<label class="adx-days">In the last <select id="adx-days-${x.kind}" data-adx-days="${x.kind}">${options(DAYS.map(d => [d, d + " days"]), x.days)}</select></label>`;
    const not = k => c.platforms.filter(p => CAN[p] && !CAN[p].includes(k)).map(p => LISTS[p].name).join(" and ");
    const cannot = k => not(k) ? `<p class="hintline">${h(not(k))} does not offer this, so it is only used on the other platforms.</p>` : "";
    return `<details class="camp-more adx-known" data-dm-box="known"${open ? " open" : ""}><summary><span><b>People who know you</b><small>${list.length ? h(list.map(x => KINDS[x.kind][0]).join(", ")) : "Customers, page visitors, people who wrote, and people like them"}</small></span></summary>
      <div class="adx-kinds" role="group" aria-label="People who know you">
      ${box("list", x => customersHTML(c, x, all))}
      ${box("visitors", x => days(x) + cannot("visitors"))}
      ${box("engaged", x => days(x) + `<p class="hintline">Meta and TikTok know them already. There is nothing to upload.</p>` + cannot("engaged"))}
      ${box("similar", x => { const rest = list.filter(y => y.kind !== "similar"); return (rest.length ? `<label class="adx-days">Like <select id="adx-from" data-adx-from>${options(rest.map(y => [y.kind, KINDS[y.kind][0].replace(/^./, m => m.toLowerCase())]), sourceOf(c)?.kind)}</select></label><p class="hintline">First make that list in the ad platform. Meta wants at least 100 people in it from one country.</p>` : `<p class="adx-warn">This needs a first list. Tick your customers, visitors or people who wrote above.</p>`) + (c.category ? '<p class="hintline">Meta does not allow it for a special ad category.</p>' : "") + cannot("similar"); })}
      </div>
      <p class="hintline">${list.length ? "You choose these in the ad platform. The launch steps show where. Uploading a list from here needs an extra approval by each platform, so for now you upload the file yourself." : "Leave this closed for a first ad to new people."}</p></details>`;
  }

  function customersHTML(c, x, all) {
    const f = x.filter, tags = [...new Map(all.flatMap(p => arr(p.tags)).map(t => [String(t).toLowerCase(), String(t)])).values()].sort((a, b) => a.localeCompare(b)).slice(0, 200), got = customerList(f, all), n = got.in.length;
    if (!all.length) return '<p class="hintline">You have no contacts yet. Add or import them first.</p><button type="button" class="ghost small" data-adx="contacts">Open Contacts</button>';
    const left = [got.noYes && `${got.noYes} did not agree to ads`, got.stopped && `${got.stopped} opted out`, got.noWay && `${got.noWay} ${got.noWay === 1 ? "has" : "have"} no email or full phone number`].filter(Boolean);
    const where = (c.platforms.length ? c.platforms : ["meta"]).filter(p => LISTS[p]);
    return `<div class="mod-form-grid"><div><label class="flabel" for="adx-stage">Stage</label><select id="adx-stage" data-adx-filter="stage">${options(STAGES, f.stage)}</select></div>
        <div><label class="flabel" for="adx-tag">Tag</label><select id="adx-tag" data-adx-filter="tag"><option value="">Every tag</option>${options([...tags.map(t => [t, t]), ...(f.tag && !tags.includes(f.tag) ? [[f.tag, f.tag]] : [])], f.tag)}</select></div></div>
      <p class="adx-count" role="status"><b>${many(n, "person", "people")} in the list.</b> ${left.length ? "Left out: " + h(left.join(", ")) + "." : ""}</p>
      <div class="row"><button type="button" class="${n ? "ghost" : "btn"} small" id="adx-who" data-adx="who">Mark who agreed</button></div>
      ${got.noCode || f.code ? `<div class="field camp-short"><label class="flabel" for="adx-code">Country code for numbers without one</label><input id="adx-code" data-adx-filter="code" inputmode="tel" maxlength="5" autocomplete="off" value="${f.code ? "+" + h(f.code) : ""}" placeholder="+92">${got.noCode ? `<p class="hintline">${many(got.noCode, "number has", "numbers have")} no country code. The platforms cannot use ${got.noCode === 1 ? "it" : "them"} like that.</p>` : ""}</div>` : ""}
      ${n ? `<ul class="adx-files">${where.map(p => { const d = LISTS[p], m = d.mail ? customerList(f, all, true).in.length : n, few = m < d.least; return `<li><span><b>List for ${d.name}</b><small class="${few ? "adx-warn" : ""}">${few ? `${d.name} needs at least ${d.least.toLocaleString("en")} people. You have ${m.toLocaleString("en")}.` : `${d.name} needs at least ${d.least.toLocaleString("en")} people it can find, and it never finds everyone.`}</small></span><button type="button" class="ghost small" data-adx="file" data-p="${p}"${m ? "" : " disabled"}>Download CSV</button>
          <details><summary>How to upload it</summary><ol>${d.steps.map(s => `<li>${h(s)}</li>`).join("")}</ol><a class="camp-out" href="${h(d.open[1])}" target="_blank" rel="noopener noreferrer">${h(d.open[0])}<span class="sr-only"> (opens a new tab)</span></a></details></li>`; }).join("")}
        <li><span><b>To read in Excel</b><small>Names, whole numbers and the day of each yes. Keep it as your proof.</small></span><button type="button" class="ghost small" data-adx="file" data-p="read">Download CSV</button></li></ul>
        ${x.at ? `<p class="hintline">Last downloaded on ${h(day(x.at))} with ${many(x.size || 0, "person", "people")}. Upload a new file when people opt out.</p>` : ""}
        ${where.some(p => p !== "meta") ? '<p class="hintline">Upload the platform file as it is. Saving it again in Excel can shorten long numbers.</p>' : ""}` : ""}`;
  }

  // Lines for the launch steps.
  function audienceLines(c, p) {
    const list = audiencesOf(c).filter(x => CAN[p]?.includes(x.kind) && (x.kind !== "similar" || (sourceOf(c) && !(p === "meta" && c.category))));
    if (!list.length) return [];
    const field = { meta: "Custom audience", google: "Audience segment", tiktok: "Audience", linkedin: "Matched audience" }[p], src = sourceOf(c);
    return list.flatMap(x => [{ k: field, v: audienceName(c, x.kind) }, { t: {
      list: "Upload the customer list first. You download it in the Audience step.",
      visitors: `Make it from your website visitors of the last ${x.days} days. It needs the pixel or tag on your page.`,
      engaged: p === "meta" ? `Make it under Custom audience from your Page and Instagram account: people who wrote, reacted or watched in the last ${x.days} days.` : `Make it from people who watched, liked or commented in the last ${x.days} days.`,
      similar: `Make it as a lookalike audience from “${src ? audienceName(c, src.kind) : ""}”. Start with the narrowest size.` }[x.kind] }]);
  }
  const byHandNote = (c, p) => { const n = audienceLines(c, p).filter(l => l.k); return n.length ? `Choose ${n.map(l => `“${l.v}”`).join(" and ")} in ${LISTS[p].name} before you switch it on. The app cannot do that yet, so without it the ad goes to everyone in your places and ages.` : ""; };

  function whoDialog() {
    const c = C()?.current?.(), x = audiencesOf(c).find(a => a.kind === "list"), list = people().filter(p => inFilter(p, x?.filter || {}) && !stopped(p)).slice(0, 2000);
    const dlg = dialog("adx-who-dialog", "Who agreed to ads?", `<p class="sub">Tick only people who said yes to ads from your business. A yes to WhatsApp messages is not a yes to ads.</p>
      ${list.length ? `<input type="search" id="adx-find" aria-label="Search people" placeholder="Search" autocomplete="off"${list.length < 8 ? " hidden" : ""}>
      <ul class="wa-agree adx-people">${list.map(p => `<li><label><input type="checkbox" value="${h(p.id)}"${agreed(p) ? " checked" : ""}><span>${h(p.name)}<small>${h(consentText(p) || p.email || p.phone || "No email or phone")}</small></span></label></li>`).join("")}</ul>
      <label class="flabel" for="adx-how">The people you tick now said yes</label><select id="adx-how">${options([["", "Not noted"], ...HOW], "")}</select>` : "<p>Nobody has this stage and tag, or everyone in it opted out.</p>"}
      <div class="ask-actions"><button type="button" class="ghost" data-adx="close">Cancel</button>${list.length ? '<button type="submit" class="btn">Save</button>' : ""}</div>`, () => {
      const moved = [...dlg.querySelectorAll('input[type="checkbox"]')].filter(b => b.checked !== b.defaultChecked), ids = yes => moved.filter(b => b.checked === yes).map(b => b.value);
      if (!moved.length) return dlg.close();
      const done = crm().setAdsConsent([...ids(true).map(id => [id, true]), ...ids(false).map(id => [id, false])], dlg.querySelector("#adx-how").value);
      if (!done) return;
      dlg.close(); C().repaint(); document.getElementById("adx-who")?.focus({ preventScroll: true });
      tell("Saved in Contacts", () => { if (done.undo()) C().repaint(); });
    });
    dlg.querySelector("#adx-find")?.addEventListener("input", e => { const q = e.target.value.trim().toLowerCase(); dlg.querySelectorAll("li").forEach(li => { li.hidden = !li.textContent.toLowerCase().includes(q); }); });
  }

  function dialog(id, title, html, submit) {
    const from = document.activeElement?.id, dlg = document.createElement("dialog");
    document.getElementById(id)?.remove();
    dlg.className = "ask wa-dialog adx-dialog"; dlg.id = id; dlg.setAttribute("aria-labelledby", id + "-title");
    dlg.innerHTML = `<form class="ask-pad" novalidate><h3 id="${id}-title" tabindex="-1">${h(title)}</h3>${html}</form>`;
    dlg.firstChild.addEventListener("submit", e => { e.preventDefault(); submit?.(); });
    dlg.addEventListener("click", e => { if (e.target.closest?.('[data-adx="close"]')) dlg.close(); });
    dlg.addEventListener("close", () => { dlg.remove(); if (from) document.getElementById(from)?.focus({ preventScroll: true }); });
    document.body.append(dlg); dlg.showModal(); dlg.querySelector("h3").focus();
    return dlg;
  }

  /* ---------- The form inside Facebook, Instagram or TikTok ----------
     campaign.leadForm = { on, ask: [ids], own: "one per line", privacy, thanks, kind: "more" | "better" } */
  const ASK = [["name", "Full name"], ["email", "Email"], ["phone", "Phone number"], ["city", "City"], ["company", "Company name"], ["job", "Job title"]];
  const formOf = c => { const f = obj(c?.leadForm); return { on: f.on === true, ask: (Array.isArray(f.ask) ? f.ask : ["name", "phone"]).filter(k => ASK.some(a => a[0] === k)), own: String(f.own || ""), privacy: String(f.privacy || ""), thanks: String(f.thanks || ""), kind: f.kind === "better" ? "better" : "more" }; };
  const ownAsks = f => f.own.split(/\n/).map(x => x.trim()).filter(Boolean).slice(0, 3);
  const canForm = c => c.goal === "leads" && (!c.platforms.length || c.platforms.some(p => p === "meta" || p === "tiktok"));
  const usesForm = c => canForm(c) && formOf(c).on;
  const formPlace = c => c.platforms.includes("tiktok") ? c.platforms.includes("meta") ? "Facebook, Instagram or TikTok" : "TikTok" : "Facebook or Instagram";
  // What is still missing, as one sentence and the field that fixes it.
  function formOpen(c) {
    const f = formOf(c), rest = c.platforms.filter(p => !["meta", "tiktok"].includes(p)).map(p => LISTS[p].name);
    if (rest.length) return { todo: `${rest.join(" and ")} cannot use this form. Choose a page, or take ${rest.length > 1 ? "them" : rest[0]} out of this campaign.`, focus: "cm-funnel" };
    if (!f.ask.some(k => k === "email" || k === "phone")) return { todo: "Ask for a phone number or an email in the form.", focus: "adx-ask-phone" };
    if (!web(f.privacy)) return { todo: "Add the address of your privacy page. The form does not work without one.", focus: "adx-privacy" };
    return null;
  }
  function formHTML(c) {
    const f = formOf(c), bad = f.privacy && !web(f.privacy);
    return `<div class="field"><span class="flabel" id="adx-ask-l">What the form asks</span><div class="camp-chips" role="group" aria-labelledby="adx-ask-l">${ASK.map(([k, t]) => `<label><input type="checkbox" id="adx-ask-${k}" data-adx-ask="${k}"${f.ask.includes(k) ? " checked" : ""}>${t}</label>`).join("")}</div><p class="hintline">Fewer questions bring more leads. Name and phone fill themselves in.</p></div>
      <div class="field"><label class="flabel" for="adx-own">Your own questions <span class="meta-text">(up to 3, one per line)</span></label><textarea id="adx-own" rows="2" maxlength="500" data-adx-form="own" placeholder="When is your wedding?">${h(f.own)}</textarea></div>
      <div class="field"><label class="flabel" for="adx-privacy">Address of your privacy page</label><input id="adx-privacy" type="url" inputmode="url" maxlength="500" autocomplete="off" spellcheck="false" data-adx-form="privacy" value="${h(f.privacy)}" placeholder="https://example.com/privacy"${bad ? ' aria-invalid="true" aria-describedby="adx-privacy-error"' : ""}>${bad ? '<p class="field-error" id="adx-privacy-error" role="alert">Use a full address that starts with https://</p>' : ""}</div>
      <div class="field"><label class="flabel" for="adx-thanks">What they read after sending</label><input id="adx-thanks" maxlength="200" autocomplete="off" data-adx-form="thanks" value="${h(f.thanks)}" placeholder="Thank you. We call you today."></div>
      <fieldset class="camp-set"><legend class="flabel">What matters more</legend><div class="camp-picks">${[["more", "More leads", "They send it with one tap."], ["better", "Better leads", "They check their answers once before they send."]].map(([v, t, s]) => `<label class="camp-pick"><input type="radio" name="adx-kind-of-form" id="adx-form-${v}" value="${v}" data-adx-form="kind"${f.kind === v ? " checked" : ""}><span><b>${t}</b><small>${s}</small></span></label>`).join("")}</div></fieldset>
      <p class="hintline">You make the form in the ad platform. The launch steps have every field ready to copy, and in Results you bring in the leads as a file. Doing both from here needs an extra approval by Meta, called leads_retrieval, that this app does not have yet.</p>`;
  }
  const formMock = c => { const f = formOf(c); return `<div class="camp-phone is-page"><span class="camp-phone-tag">The form</span><div class="camp-page-top"><b>${h(currentHead(c) || "Your headline")}</b></div><ul class="adx-mock">${[...ASK.filter(a => f.ask.includes(a[0])).map(a => a[1]), ...ownAsks(f)].map(t => `<li>${h(t)}</li>`).join("")}</ul><small>${web(f.privacy) ? "Links to your privacy page" : "No privacy page yet"}</small></div>`; };
  const currentHead = c => arr(c.ads).find(a => !a.off && a.headline?.trim())?.headline.trim() || "";
  // The screen "Form" in the launch steps.
  function formLines(c, p) {
    const f = formOf(c), more = ownAsks(f), tt = p === "tiktok";
    return [{ t: tt ? "In the ad press Instant form, then Create." : "In the ad, under Destination, choose Instant form, then press Create form." }, { k: "Form name", v: c.name + ": form" },
      { k: "Form type", pick: tt ? "The general form" : f.kind === "better" ? "Higher intent" : "More volume" }, { k: "Headline", v: currentHead(c), none: "Your headline" },
      { k: "Questions", pick: ASK.filter(a => f.ask.includes(a[0])).map(a => a[1]).join(", ") || "None chosen" }, ...more.map((q, i) => ({ k: "Own question " + (i + 1), v: q })),
      { k: "Privacy policy link", v: web(f.privacy) }, { k: "Message after sending", v: f.thanks || "Thank you. We will contact you soon." },
      { t: "A form cannot be changed after you publish it, so read it once more. Then send yourself one test lead." }];
  }

  /* ---------- Bring in the leads ---------- */
  async function readText(file) {
    const bytes = new Uint8Array(await file.arrayBuffer()), [a, b] = bytes;
    if (a === 0x50 && b === 0x4b) throw new Error("This is an Excel file. Open it, save it as CSV, then choose it again.");
    const kind = a === 0xff && b === 0xfe || (bytes.length > 3 && b === 0 && bytes[3] === 0) ? "utf-16le" : a === 0xfe && b === 0xff ? "utf-16be" : "utf-8";
    return new TextDecoder(kind).decode(bytes).replace(/^\uFEFF/, "");
  }
  const flat = v => String(v || "").replace(/^\uFEFF/, "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  // Columns the platforms add themselves. They are not answers of the person.
  const OWN_COLUMNS = new Set(["id", "leadid", "adid", "adsetid", "adsetname", "adgroupid", "adgroupname", "campaignid", "formid", "isorganic", "leadstatus", "status", "stage", "partnername", "retaileritemid", "vehicle", "homelisting", "inboxurl"]);
  const FIXED = { createdtime: "at", createtime: "at", createdat: "at", submittedtime: "at", datecreated: "at", platform: "place", channel: "place", campaignname: "campaign", campaign: "campaign", adname: "ad", formname: "form", workemail: "email", workphonenumber: "phone", companyname: "person", source: "skip", sources: "skip", owner: "skip", optedout: "skip" };
  const unmark = v => String(v ?? "").trim().replace(/^'(?=[+=\-@])/, "").replace(/^(?:p|l|ag|as|c|f|z):(?=[+\d])/, "");
  function readLeads(text) {
    const api = crm()?.csv, rows = api ? api.parse(text) : [];
    if (rows.length < 2) throw new Error("There are no leads in this file.");
    const head = rows[0].map(x => String(x).trim()), known = api.columns(head);
    const cols = head.map((name, i) => { const k = flat(name); return OWN_COLUMNS.has(k) ? "skip" : FIXED[k] || (["name", "firstName", "lastName", "email", "email2", "phone", "phone2", "handle", "contact", "person", "website", "tags"].includes(known[i]) || known[i].startsWith("own:") ? known[i] : k ? "answer" : "skip"); });
    if (!cols.some(x => ["name", "firstName", "email", "phone", "contact"].includes(x))) throw new Error("This file has no name, email or phone. Choose the file with leads, not the one with numbers of the ad.");
    const at = cols.indexOf("campaign"), body = rows.slice(1).filter(r => r.some(x => String(x).trim()) && !r.some(x => /^<?test lead:/i.test(String(x).trim())));
    if (!body.length) throw new Error("This file only has test leads.");
    return { head, cols, rows: body, tests: rows.length - 1 - body.length, campaigns: at < 0 ? [] : [...new Set(body.map(r => String(r[at] || "").trim()).filter(Boolean))] };
  }
  // The people of the file, in the shape Contacts imports. pick: which campaign of the file, "" for all.
  function leadPeople(file, c, { pick = "", agree = false } = {}) {
    const { head, cols } = file, at = cols.indexOf("campaign"), when = cols.indexOf("at"), ad = cols.indexOf("ad"), place = cols.indexOf("place");
    const map = cols.map(x => ["at", "place", "campaign", "ad", "form", "answer", "skip"].includes(x) ? "" : x);
    return file.rows.filter(r => !pick || at < 0 || String(r[at] || "").trim() === pick).map(raw => {
      const r = raw.map(unmark), p = crm().csv.people([r], map, {})[0];
      if (!p) return null;
      const t = when < 0 ? NaN : Date.parse(r[when]), where = String(r[place] || "").toLowerCase(), answers = cols.map((x, i) => x === "answer" && r[i] ? `${head[i].replace(/_/g, " ").replace(/\?$/, "")}: ${r[i].replace(/_/g, " ")}` : "").filter(Boolean);
      const src = c.platforms.includes("tiktok") && !c.platforms.includes("meta") ? "tiktok" : /^(ig|instagram)$/.test(where) ? "instagram" : /^(fb|facebook)$/.test(where) ? "facebook" : c.platforms[0] || "meta";
      return { ...p, channel: { instagram: "Instagram", facebook: "Facebook", tiktok: "TikTok" }[src] || "Facebook", source: "Ad form", stage: "lead", optedOut: false, utmSource: src, utmCampaign: c.utmCampaign, tags: [...new Set([...p.tags, c.utmCampaign])],
        note: [`Filled in the form of ${c.name}`, ad >= 0 && r[ad] ? "Ad: " + r[ad] : "", ...answers].filter(Boolean).join(". ").slice(0, 1500), ...(Number.isNaN(t) ? {} : { noteAt: new Date(t).toISOString() }),
        ...(agree ? { adsConsent: { at: new Date(Number.isNaN(t) ? Date.now() : t).toISOString(), how: "form" } } : {}) };
    });
  }

  function leadsDialog() {
    const c = C()?.current?.();
    if (!c) return;
    const tt = c.platforms.includes("tiktok") && !c.platforms.includes("meta");
    let file = null;
    const dlg = dialog("adx-leads-dialog", "Bring in the leads", `<div id="adx-leads-box"></div>`, () => {
      if (!file) return;
      const agree = dlg.querySelector("#adx-leads-yes").checked, out = crm().addPeople(leadPeople(file, c, { pick: dlg.querySelector("#adx-leads-pick")?.value || "", agree }));
      if (!out || !(out.added + out.merged)) { dlg.querySelector("#adx-leads-error").textContent = out?.capped ? "Contacts is full. Delete old contacts first." : "Nobody was added. Try again after reloading the page."; return; }
      dlg.close(); C().repaint();
      tell([out.added && many(out.added, "new person", "new people"), out.merged && many(out.merged, "was", "were") + " already in Contacts", out.capped && `${out.capped} did not fit`].filter(Boolean).join(", "), () => { if (out.undo()) C().repaint(); });
    });
    const box = dlg.querySelector("#adx-leads-box");
    const first = error => {
      file = null;
      box.innerHTML = `<ol class="adx-steps">${(tt ? ["In TikTok Ads Manager open Tools, then Leads center.", "Choose your form and download the leads as CSV."] : ["In Meta Business Suite open All tools, then Leads center.", "Choose your form, press Download and take the CSV file."]).map(s => `<li>${s}</li>`).join("")}<li>Choose that file here.</li></ol>
        <p class="hintline">The platform keeps leads for 90 days, so do this often. New leads do not come in by themselves yet.</p>
        <label class="ghost adx-file" for="adx-leads-file">Choose the file</label><input type="file" id="adx-leads-file" class="sr-only" accept=".csv,.tsv,.txt,text/csv">
        <p class="wa-dialog-error" role="alert">${h(error || "")}</p><div class="ask-actions"><button type="button" class="ghost" data-adx="close">Cancel</button></div>`;
    };
    const check = () => {
      const pick = box.querySelector("#adx-leads-pick")?.value || "", yes = box.querySelector("#adx-leads-yes")?.checked, rows = leadPeople(file, c, { pick }), list = rows.filter(Boolean), find = crm().createFinder(), seen = new Set();
      let fresh = 0, known = 0, off = 0;
      for (const p of list) { const old = find(p), key = p.email.toLowerCase() || p.phone; if (old) { known++; if (stopped(old)) off++; } else if (key && seen.has(key)) known++; else fresh++; seen.add(key); }
      const answers = file.head.filter((_, i) => file.cols[i] === "answer");
      box.innerHTML = `<p class="adx-count"><b>${many(list.length, "lead", "leads")} in this file.</b> ${fresh} new, ${known} already known.${off ? ` ${off} opted out and ${off === 1 ? "stays" : "stay"} opted out.` : ""}${rows.length > list.length ? ` ${rows.length - list.length} without a name, email or phone.` : ""}${file.tests ? ` ${many(file.tests, "test lead", "test leads")} left out.` : ""}</p>
        ${file.campaigns.length > 1 ? `<label class="flabel" for="adx-leads-pick">Leads of</label><select id="adx-leads-pick"><option value="">Every campaign in the file</option>${options(file.campaigns.map(x => [x, x]), pick)}</select>` : ""}
        <ul class="adx-sample">${list.slice(0, 3).map(p => `<li><b>${h(p.name)}</b><small>${h([p.phone, p.email].filter(Boolean).join(", "))}</small></li>`).join("")}</ul>
        ${answers.length ? `<p class="hintline">Kept as a note: ${h(answers.slice(0, 6).map(x => x.replace(/_/g, " ").replace(/\?$/, "")).join(", "))}${answers.length > 6 ? " and more" : ""}.</p>` : ""}
        <p class="hintline">They come into Contacts as leads of ${h(c.name)}.</p>
        <label class="adx-tick"><input type="checkbox" id="adx-leads-yes"${yes ? " checked" : ""}><span>The form asked them to agree to ads from me<small>Leave it empty if it did not. A lead is not a yes to ads.</small></span></label>
        <p class="wa-dialog-error" id="adx-leads-error" role="alert"></p>
        <div class="ask-actions"><button type="button" class="ghost" data-adx-again>Another file</button><button type="submit" class="btn"${list.length ? "" : " disabled"}>Add ${many(list.length, "lead", "leads")}</button></div>`;
    };
    box.addEventListener("click", e => { if (e.target.closest("[data-adx-again]")) { first(); box.querySelector("input").focus(); } });
    box.addEventListener("change", async e => {
      if (e.target.id === "adx-leads-pick") { check(); box.querySelector("#adx-leads-pick").focus(); }
      if (e.target.id !== "adx-leads-file" || !e.target.files[0]) return;
      try { file = readLeads(await readText(e.target.files[0])); check(); box.querySelector('[type="submit"]').focus(); } catch (err) { first(err.message || "This file could not be read."); }
    });
    first();
  }

  /* ---------- A post as an ad ---------- */
  const postOn = name => /^(instagram|facebook)( page| business)?$/i.test(name) ? "meta" : /^tiktok/i.test(name) ? "tiktok" : /^linkedin page$/i.test(name) ? "linkedin" : "";
  // The ad shows the post itself, with its likes. postUse false: the text and the picture were only the start.
  const usesPost = (a, p) => Boolean(a && a.postUse === true && a.postOn && (p === undefined || a.postOn === p));
  const onlyPost = (c, a) => usesPost(a) && c.platforms.length > 0 && c.platforms.every(p => a.postOn === p);
  // Meta's own number of a Facebook post, when its address shows both parts. An Instagram address never does.
  function storyId(url) {
    try {
      const u = new URL(url), host = u.hostname.toLowerCase();
      if (!/(^|\.)facebook\.com$/.test(host)) return "";
      const m = /^\/(\d{5,25})\/posts\/(?:[^/]*\/)?(\d{5,25})\/?$/.exec(u.pathname), a = m ? m[1] : u.searchParams.get("id"), b = m ? m[2] : u.searchParams.get("story_fbid"), one = /^\/(\d{5,25}_\d{5,25})\/?$/.exec(u.pathname);
      return one ? one[1] : /^\d{5,25}$/.test(a || "") && /^\d{5,25}$/.test(b || "") ? `${a}_${b}` : "";
    } catch { return ""; }
  }
  function postCampaign(p) {
    const text = String((typeof effectiveVariant === "function" ? effectiveVariant(p) : p.text) || "").trim(), name = String(p.platform || "").split(",")[0].trim(), on = postOn(name);
    const url = web(p.live_url), link = web(obj(p.dm).link) || web((/https:\/\/[^\s<>"')]+/.exec(text) || [""])[0].replace(/[.,;:!?]+$/, "")), words = text.replace(/https?:\/\/\S+/g, "").replace(/#\S+/g, "").replace(/\s+/g, " ").trim();
    return { name: "Post: " + (([...words].length > 40 ? [...words].slice(0, 41).join("").replace(/\s+\S*$/, "") : words) || name || "ad"), goal: link ? "traffic" : "awareness", platforms: [on || "meta"], destinationUrl: link, postIds: [], ads: [{ id: "ad-1", name: "Ad 1", copy: text.slice(0, 3000), headline: "", cta: "Learn more", src: "", postUrl: url, postOn: on, postName: name, postUse: Boolean(on), postDate: String(p.date || "") }] };
  }
  async function postPicture(p) {
    for (const f of arr(p.files)) {
      try {
        const rec = await window.OmniMedia?.fileStore?.get(f.id), blob = rec && (rec.blob || rec.thumb);
        if (blob && /^(image|video)\//.test(blob.type || f.type || "")) return { ...(await C().readPicture(new File([blob], f.name || "post", { type: blob.type || f.type }))), fileName: String(f.name || "From your post").slice(0, 160) };
      } catch { /* the next file, or no picture */ }
    }
    const url = web(p.media);
    return /\.(png|jpe?g|webp|gif)(\?|$)/i.test(url) ? { src: url, kind: "image" } : {};
  }
  let starting = false;
  async function fromPost(id) {
    const p = typeof posts !== "undefined" && posts.find(x => x.id === id);
    if (!p || starting) return;
    starting = true;
    try {
      const row = postCampaign(p);
      Object.assign(row.ads[0], await postPicture(p));
      if (typeof openSection === "function") openSection("campaigns");
      const made = C().startFrom(row, { view: "ad" });
      if (made) tell("Your post is in a new campaign. Nothing runs yet.", () => C().drop(made));
    } finally { starting = false; }
  }
  function postHTML(c, a) {
    if (!a.postName) return "";
    const open = web(a.postUrl), use = usesPost(a);
    return `<div class="adx-post"><p><b>From your ${h(a.postName)} post</b>${use ? " The ad shows the post itself, so its likes and comments stay." + (onlyPost(c, a) ? " The picture and text below are only for this plan. To change them, change the post." : "") : " This is a new ad with its text and picture. It starts without likes and comments."}</p>
      ${use && !c.platforms.includes(a.postOn) ? `<p class="adx-warn">${LISTS[a.postOn].name} is not in this campaign, so the post itself cannot be used.</p>` : use && !onlyPost(c, a) ? "<p>The other platforms get a new ad with this text and picture.</p>" : ""}
      <div class="row">${a.postOn ? `<button type="button" class="ghost small" data-adx="post-use" data-id="${h(a.id)}">${use ? "Make a new ad from it instead" : "Use the post itself"}</button>` : ""}${open ? `<a class="camp-out" href="${h(open)}" target="_blank" rel="noopener noreferrer">Open the post<span class="sr-only"> (opens a new tab)</span></a>` : ""}</div></div>`;
  }
  const quote = a => { const t = a.copy.replace(/\s+/g, " ").trim(); return t ? `“${[...t].slice(0, 50).join("")}${[...t].length > 50 ? "…" : ""}”` : "yours"; };
  function postLines(a, p) {
    const link = web(a.postUrl) ? [{ k: "Address of the post", v: web(a.postUrl) }] : [], when = a.postDate ? ` from ${day(a.postDate + "T12:00:00Z")}` : "";
    return { meta: [{ k: "Ad setup", pick: "Use existing post" }, { t: `Press Select post, open the ${/insta/i.test(a.postName) ? "Instagram" : "Facebook"} tab and choose ${quote(a)}${when}.` }, ...link],
      tiktok: [{ k: "Identity", pick: "Use a TikTok account to deliver Spark Ads" }, { t: `Choose the video ${quote(a)}${when}.` }, ...link],
      linkedin: [{ t: `Press Browse existing content and choose the post ${quote(a)}${when}.` }, ...link] }[p] || link;
  }
  // Can the server use this post itself? Only a Facebook post whose address shows its number.
  const postTrouble = (c, p) => c.ads.some(a => !a.off && usesPost(a, p) && !(p === "meta" && storyId(a.postUrl))) ? "The app cannot find this post in your ad account by its address. Create the campaign by hand below, or make a new ad from the post in the Ads step." : "";

  /* ---------- Own templates ----------
     [{ id, name, at, campaign }]. The campaign has no dates, no money, no results and no ad account. */
  const readTemplates = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || "[]"); return arr(v).filter(t => t && t.id && t.name && t.campaign && typeof t.campaign === "object"); } catch { return []; } };
  function writeTemplates(list) {
    try { const json = JSON.stringify(list); localStorage.setItem(KEY, json); window.recordBackupBaselineKey?.(KEY, json); return true; }
    catch (e) { tell(e?.name === "QuotaExceededError" ? "Not saved. This browser's storage is full." : "Not saved. Check that this browser allows storage."); return false; }
  }
  const KEEP = ["goal", "platforms", "currency", "budgetType", "business", "category", "keywords", "audience", "places", "ages", "offer", "funnelId", "funnelName", "destinationUrl", "chatApp", "phone", "hello", "flowId", "leadForm"];
  const KEEP_AD = ["id", "name", "copy", "headline", "more", "moreText", "cta", "src", "fileName", "kind", "w", "h"];
  const some = (from, keys) => Object.fromEntries(keys.filter(k => from[k] !== undefined).map(k => [k, structuredClone(from[k])]));
  const templateOf = c => ({ ...some(c, KEEP), audiences: audiencesOf(c).map(({ kind, filter, days }) => ({ kind, filter, days })), ads: arr(c.ads).map(a => some(a, KEEP_AD)) });
  function saveTemplate(id) {
    const c = C().row(id);
    if (!c) return;
    const list = readTemplates(), same = list.findIndex(t => t.name === c.name), before = localStorage.getItem(KEY);
    if (same < 0 && list.length >= TEMPLATE_LIMIT) return tell(`You have ${TEMPLATE_LIMIT} templates. Delete one under New campaign first.`);
    const t = { id: same < 0 ? "adt-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) : list[same].id, name: c.name, at: new Date().toISOString(), campaign: templateOf(c) };
    if (!writeTemplates(same < 0 ? [t, ...list] : list.map((x, i) => i === same ? t : x))) return;
    tell(same < 0 ? "Saved as a template. You find it under New campaign." : "Template updated.", () => { before === null ? localStorage.removeItem(KEY) : writeTemplates(JSON.parse(before)); C().repaint(); });
  }
  function templatesHTML(goals, platforms) {
    const list = readTemplates();
    return list.length ? `<section class="adx-templates" aria-labelledby="adx-t-title"><h3 id="adx-t-title">Start from your template</h3><ul>${list.map(t => `<li><button type="button" class="adx-template" data-adx="use" data-id="${h(t.id)}">${arr(t.campaign.ads).some(a => a.src) ? `<img src="${h(arr(t.campaign.ads).find(a => a.src).src)}" alt="">` : ""}<span><b>${h(t.name)}</b><small>${h([goals[t.campaign.goal], arr(t.campaign.platforms).map(p => platforms[p]).filter(Boolean).join(" and "), many(arr(t.campaign.ads).length, "ad", "ads")].filter(Boolean).join(", "))}</small></span></button><button type="button" class="plain danger-text" data-adx="forget" data-id="${h(t.id)}" aria-label="Delete the template ${h(t.name)}">Delete</button></li>`).join("")}</ul><p class="hintline">Its texts, audience and page are filled in. You add dates and a budget.</p></section>` : "";
  }
  function useTemplate(id) {
    const t = readTemplates().find(x => x.id === id);
    if (!t) return C().repaint();
    const typed = document.getElementById("cm-new-name")?.value.trim();
    if (C().startFrom({ ...structuredClone(t.campaign), name: typed || t.name }, { view: "goal", focus: "cm-name" })) tell("Filled in from your template. Add dates and a budget.");
  }
  function forget(id) {
    const list = readTemplates(), t = list.find(x => x.id === id);
    if (!t || !writeTemplates(list.filter(x => x.id !== id))) return;
    C().repaint();
    tell(`Template "${t.name}" deleted.`, () => { if (writeTemplates([t, ...readTemplates()])) C().repaint(); });
  }

  /* ---------- What a new workspace takes over ---------- */
  // Nothing of the other client's own places goes along: no page, address, phone, saved reply, contact tag or privacy page.
  const templatesForCopy = (list, withSites) => arr(list).filter(t => t && t.id && t.name && t.campaign).map(t => {
    const { phone, flowId, destinationUrl, funnelId, funnelName, business, ...c } = t.campaign, form = obj(c.leadForm);
    return { id: t.id, name: t.name, at: t.at, campaign: { ...c, ...(withSites && funnelId ? { funnelId, funnelName } : {}), ...(c.leadForm ? { leadForm: { ...form, privacy: "" } } : {}), audiences: arr(c.audiences).map(x => ({ ...x, filter: { ...obj(x.filter), tag: "" } })) } };
  });
  const safeBlocks = list => arr(list).map(b => { const { tested, formAction, ...rest } = obj(b); return rest; });
  function sitesForCopy(list) {
    return arr(list).filter(s => s && s.id && Array.isArray(s.pages) && !s.archived).map(s => {
      const { domain, versions, exported, host, publish, track, archived, ...rest } = structuredClone(s);
      return { ...rest, domain: "", versions: [], pages: rest.pages.map(pg => ({ ...pg, leads: 0, blocks: safeBlocks(pg.blocks), ...(pg.ab ? { ab: { ...pg.ab, leads: { A: 0, B: 0 }, ...(pg.ab.variantB ? { variantB: safeBlocks(pg.ab.variantB) } : {}) } } : {}) })) };
    });
  }
  const plansForCopy = (list, sites) => arr(list).filter(p => p && sites.some(s => s.id === p.id)).map(p => ({ id: p.id, on: false, since: 0, steps: arr(p.steps).map(s => ({ ...s })), stages: p.stages, visits: {}, visitsAt: 0, post: null }));

  // Comment to DM: own starts are kept in sm-prefs.dmStarts, and come from the rules of earlier posts.
  const cleanStarts = v => { const seen = new Set(); return arr(v).filter(s => s && String(s.words || "").trim() && String(s.message || "").trim()).map(s => ({ label: String(s.label || String(s.words).split(",")[0]).trim().slice(0, 40), words: String(s.words).trim().slice(0, 200), message: String(s.message).trim().slice(0, 900) })).filter(s => { const k = s.words.toLowerCase(); return !seen.has(k) && seen.add(k); }).slice(0, 8); };
  const startsForCopy = (own, rows) => cleanStarts([...arr(own), ...arr(rows).filter(p => p?.dm && p.dm.match !== "any").map(p => ({ words: p.dm.words, message: String(p.dm.message || "").replace(/https?:\/\/\S+/g, "").trim() }))]);

  /* ---------- Presses ---------- */
  const setKind = (kind, fn) => C().change(c => { c.audiences = audiencesOf(c).map(x => x.kind === kind ? fn(x) : x); });
  const setForm = fields => C().change(c => { c.leadForm = { ...formOf(c), on: true, ...fields }; });
  function download(p) {
    const c = C().current(), x = audiencesOf(c).find(a => a.kind === "list"), all = people(), tag = c.utmCampaign;
    if (!x) return;
    const n = customerList(x.filter, all, LISTS[p]?.mail).in.length;
    if (p === "read") return downloadText(`${tag}-agreed-to-ads.csv`, readable(x.filter, all));
    downloadText(`${tag}-customers-${p}.csv`, listFile(p, x.filter, all), "text/csv;charset=utf-8", true);
    setKind("list", y => ({ ...y, size: n, at: new Date().toISOString() }));
    tell(`${many(n, "person", "people")} in the file. Now upload it at ${LISTS[p].name}.`);
  }
  function onClick(e) {
    const b = e.target instanceof Element && e.target.closest("[data-adx]");
    if (!b || b.disabled) return;
    const act = b.dataset.adx;
    if (act === "who") whoDialog();
    else if (act === "file") download(b.dataset.p);
    else if (act === "contacts") openSection("contacts");
    else if (act === "leads") leadsDialog();
    else if (act === "use") useTemplate(b.dataset.id);
    else if (act === "forget") forget(b.dataset.id);
    else if (act === "post-use") C().change(c => { const a = c.ads.find(x => x.id === b.dataset.id); if (a) a.postUse = !a.postUse; });
  }
  function onChange(e) {
    const el = e.target, d = el.dataset;
    if (!d) return;
    if (d.adxKind) C().change(c => { const list = audiencesOf(c); c.audiences = el.checked ? [...list, { kind: d.adxKind, filter: {}, days: 30 }] : list.filter(x => x.kind !== d.adxKind); });
    else if (d.adxDays) setKind(d.adxDays, x => ({ ...x, days: Number(el.value) }));
    else if (d.adxFrom !== undefined) setKind("similar", x => ({ ...x, filter: { from: el.value } }));
    else if (d.adxFilter) setKind("list", x => ({ ...x, filter: { ...x.filter, [d.adxFilter]: d.adxFilter === "code" ? digitsOf(el.value).replace(/^0+/, "") : el.value } }));
    else if (d.adxAsk) { const c = C().current(), ask = formOf(c).ask; setForm({ ask: el.checked ? [...ask, d.adxAsk] : ask.filter(k => k !== d.adxAsk) }); }
    else if (d.adxForm) { let v = el.value; if (d.adxForm === "privacy" && v.trim() && !/^[a-z]+:/i.test(v.trim())) v = "https://" + v.trim(); setForm({ [d.adxForm]: v.trim() }); }
  }

  window.OmniAdExtras = {
    KEY, LISTS, HOW, agreed, consentText, mergeConsent, contactHTML, fullNumber, customerList, listFile, readable,
    audiencesOf, audienceHTML, audienceLines, byHandNote, canForm, usesForm, formOf, formOpen, formHTML, formMock, formLines, formPlace,
    readLeads, leadPeople, usesPost, onlyPost, storyId, postCampaign, postHTML, postLines, postTrouble, fromPost,
    templates: readTemplates, templateOf, saveTemplate, templatesHTML, templatesForCopy, sitesForCopy, plansForCopy, cleanStarts, startsForCopy
  };
  document.addEventListener("click", onClick);
  document.addEventListener("change", onChange);
  window.addEventListener("omni-post-part", e => { if (e.detail?.action === "ad-post") void fromPost(e.detail.id); });
  window.OmniPostParts?.add({ key: "", read: () => null, write() {}, menu: p => p.status === "posted" ? [["Run as an ad", "ad-post"]] : [] });
})();
