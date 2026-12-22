// Funnel map: where people come from, the steps they see, and where each lead ends up.
// Reads this browser's Messages, Comments, WhatsApp and Outreach only to list people. Nobody is
// added to a funnel until the owner picks them, and nothing here counts visits or clicks.
(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const escH = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = s => String(s ?? "").trim().toLowerCase();
  const plural = (n, one, many = one + "s") => n.toLocaleString("en") + " " + (n === 1 ? one : many);
  const usd = n => "$" + n.toLocaleString("en", { maximumFractionDigits: 2 });
  const rows = key => {
    try { const list = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(list) ? list.filter(x => x && typeof x === "object") : []; }
    catch { return []; }
  };
  const icon = id => `<svg class="ff-ico" width="18" height="18" aria-hidden="true" focusable="false"><use href="vendor/design/lucide-nav.svg#${id}"></use></svg>`;

  function inboxPeople(kind) {
    const comment = kind === "comment", people = new Map();
    rows("sm-inbox")
      .filter(m => String(m.sender || "").trim() && (m.kind === "comment") === comment)
      .sort((a, b) => String(b.received_at || "").localeCompare(String(a.received_at || "")))
      .forEach(m => {
        const name = String(m.sender).trim(), key = norm(m.platform) + "|" + norm(name);
        if (people.has(key)) return;
        const text = String(m.message || "").slice(0, 180);
        people.set(key, {
          name, handle: name.startsWith("@") ? name : "", channel: m.platform || "Instagram", source: comment ? "Comments" : "Messages",
          utmSource: norm(m.platform || "instagram"), tags: ["inbox", comment ? "comment" : "dm"],
          note: (comment ? "Comment: " : "DM: ") + text, detail: text, via: m.platform || "Instagram"
        });
      });
    return [...people.values()];
  }

  function whatsappPeople() {
    return rows("sm-wa-local-threads").filter(t => t.displayName || t.phone).map(t => {
      const last = (Array.isArray(t.messages) ? t.messages : []).filter(m => m?.direction === "inbound").pop();
      const text = String(last?.body || "").slice(0, 180);
      return {
        name: t.displayName || t.phone, phone: t.phone || "", channel: "WhatsApp Business", source: "WhatsApp Inbox", utmSource: "whatsapp",
        tags: ["whatsapp"], note: text ? "WhatsApp: " + text : "Added from WhatsApp", detail: text, via: t.phone || "WhatsApp"
      };
    });
  }

  function outreachPeople() {
    const blocked = new Set((() => {
      try { const raw = JSON.parse(localStorage.getItem("sm-outreach-opt-outs") || "[]"); return Array.isArray(raw) ? raw : []; } catch { return []; }
    })().map(x => norm(typeof x === "string" ? x : x?.brand)));
    return rows("sm-outreach").filter(o => o.brand && o.status === "replied" && !blocked.has(norm(o.brand))).map(o => {
      const text = String(o.reply || o.note || "").slice(0, 180), name = String(o.brand).trim();
      return {
        name, handle: name.startsWith("@") ? name : "", channel: "Instagram", source: "Brand outreach", stage: "qualified", utmSource: "outreach",
        tags: ["outreach", "replied"], note: text ? "Outreach reply: " + text : "Replied to outreach", detail: text, via: "Replied to outreach"
      };
    });
  }

  // utm is the tag its share link carries, so a form lead can be traced back to the place that sent it.
  const SOURCES = [
    { id: "dm", label: "Messages", icon: "inbox", people: () => inboxPeople("dm"), section: "inbox" },
    { id: "comment", label: "Comments", icon: "message-circle", people: () => inboxPeople("comment"), section: "comments" },
    { id: "whatsapp", label: "WhatsApp", icon: "contact", people: whatsappPeople, section: "whatsapp" },
    { id: "outreach", label: "Outreach", icon: "send", people: outreachPeople, section: "outreach" }
  ];
  const LINKS = [
    { id: "bio-link", label: "Link in bio", hint: "Your profile link", action: "bio", button: "Add to bio links" },
    { id: "post", label: "Post or story", hint: "Goes into a new caption", action: "post", button: "Use in a post" },
    { id: "dm", label: "Message replies", hint: "Send it to people who ask" },
    { id: "comment", label: "Comment replies", hint: "Answer with the link" },
    { id: "whatsapp", label: "WhatsApp", hint: "For chats and status" },
    { id: "outreach", label: "Outreach emails", hint: "For brands you contact" }
  ];
  const STAGES = [["lead", "Lead"], ["qualified", "Qualified"], ["proposal", "Proposal"], ["customer", "Customer"]];

  function originOf(c) {
    if (c.channel === "Website / Funnel") return "form";
    const from = norm(c.source) + " " + (c.tags || []).map(norm).join(" ");
    if (/comment/.test(from)) return "comment";
    if (/outreach/.test(from)) return "outreach";
    if (/whatsapp/.test(from + " " + norm(c.channel))) return "whatsapp";
    if (/message|inbox|\bdm\b/.test(from)) return "dm";
    return "other";
  }

  function waitingPeople(source) {
    const crm = window.OmniContacts;
    if (!crm?.createFinder) return [];
    const find = crm.createFinder();
    return source.people().filter(p => { const c = find(p); return !c || (!c.optedOut && !crm.hasFunnel(c)); });
  }

  function shareLink(proj, api, id) {
    const base = api.safeUrl(proj.domain);
    if (!/^https?:/.test(base)) return "";
    const url = new URL(base);
    url.searchParams.set("utm_source", id);
    url.searchParams.set("utm_medium", "social");
    url.searchParams.set("utm_campaign", api.slug(proj.name, "funnel"));
    return url.href;
  }

  // Counts saved posts or bio links that already carry this funnel's address and campaign tag.
  function usesLink(text, proj, api) {
    const base = api.safeUrl(proj.domain);
    if (!base) return false;
    const u = new URL(base), t = String(text || "").toLowerCase();
    return t.includes(u.host + u.pathname.replace(/\/$/, "").toLowerCase());
  }

  function nextAction(proj, api, checks, waiting, people) {
    const urgent = ["forms", "links", "sample"].map(id => checks.find(c => c.id === id)?.problems[0]).find(Boolean);
    if (urgent) return { title: urgent.text + ".", text: proj.kind === "funnel" ? "Fix this first, or the funnel can’t bring in leads." : "Fix this before the page goes online.", button: urgent.fix, attr: `data-ff-go="edit" data-page="${escH(urgent.page || "")}" data-focus="${escH(urgent.focus || "")}"` };
    if (!api.safeUrl(proj.domain)) return { title: "Put it online, then add its web address.", text: "Download the files, upload them to your host, and come back with the address to get share links.", button: "Open Publish", attr: 'data-ff-go="publish"' };
    const total = waiting.reduce((n, w) => n + w.people.length, 0);
    if (total) return { title: plural(total, "person has", "people have") + " talked to you but aren’t in any funnel.", text: "Pick the ones who fit this offer and follow them from lead to customer.", button: "Review people", attr: `data-ff-add="${waiting.find(w => w.people.length).source.id}"` };
    if (!people.length) return { title: "Share the link to bring in the first lead.", text: "Each place gets its own link, so you can see which one works.", button: "See share links", attr: 'data-ff-focus="ff-share-title"' };
    return null;
  }

  function stepCard(proj, page, i, api) {
    const funnel = proj.kind === "funnel", next = api.nextStep(proj, page);
    const code = page.mode === "code", blocks = code ? [] : api.blocks(proj, page);
    const form = blocks.find(b => b.type === "form"), dest = form && api.formDestination(form.formAction);
    const variantB = funnel && Array.isArray(page.ab?.variantB);
    const facts = [
      code ? '<span class="mod-badge">Custom code</span>'
        : form ? `<span class="mod-badge ${dest.kind === "disabled" ? "warn" : "ok"}">${dest.kind === "disabled" ? "Form not connected" : dest.kind === "email" ? "Form opens an email" : "Form connected"}</span>` : "",
      variantB ? `<span class="mod-badge">Variant ${page.ab.active === "B" ? "B" : "A"} in use</span>` : ""
    ].join("");
    const ordered = proj.pages[i + 1];
    const jump = funnel && next && (next.page ? next.page !== ordered : true);
    return `<li class="ff-step">
      <div class="ff-step-top"><span class="ff-num" aria-hidden="true">${i + 1}</span>
        <div class="ff-step-name"><b>${escH(page.title || "Untitled")}</b><span>/${escH(page.slug || "")}</span></div>
        <button type="button" class="ghost small" data-ff-go="edit" data-page="${escH(page.id)}" data-focus="#se-page-title" aria-label="Edit ${escH(page.title || "Untitled")}">Edit</button></div>
      ${facts ? `<div class="ff-facts">${facts}</div>` : ""}
      ${jump ? `<p class="ff-jump">${next.missing ? "Leads to a removed step" : "Then opens " + escH(next.page ? next.page.title : next.url || "a web link")}</p>`
        : funnel && !next && ordered ? '<p class="ff-jump">Ends here</p>' : ""}
    </li>`;
  }

  function render(host, proj, api) {
    if (!host || !proj) return;
    const crm = window.OmniContacts, funnel = proj.kind === "funnel";
    const people = crm?.funnelContacts ? crm.funnelContacts({ id: proj.id, name: proj.name }) : [];
    const live = people.filter(c => !c.optedOut);
    const waiting = SOURCES.map(source => ({ source, people: waitingPeople(source) }));
    const checks = api.checks(proj);
    const count = id => people.filter(c => originOf(c) === id).length;
    const action = nextAction(proj, api, checks, waiting, people);
    const customers = live.filter(c => c.stage === "customer");
    const sum = list => list.reduce((n, c) => n + (Number(c.dealValue) || 0), 0);
    const won = sum(customers), open = sum(live.filter(c => c.stage !== "customer"));
    const most = Math.max(1, ...STAGES.map(([id]) => live.filter(c => c.stage === id).length));
    const other = count("other"), optedOut = people.length - live.length;
    const kindWord = funnel ? "funnel" : proj.kind === "bio" ? "page" : "site";
    const domain = api.safeUrl(proj.domain);
    const posts = domain ? rows("sm-posts").filter(p => usesLink([p.text, p.comment].join(" "), proj, api)).length : 0;
    const bioLinks = domain ? rows("sm-bio").filter(b => usesLink(b.url, proj, api)).length : 0;
    const placed = { post: posts && "In " + plural(posts, "post"), "bio-link": bioLinks && "In your bio links" };

    host.innerHTML = `
      ${action ? `<section class="ff-next" aria-label="Next step for this ${kindWord}">
        <div><b>${escH(action.title)}</b><p>${escH(action.text)}</p></div>
        <button type="button" class="btn" ${action.attr}>${escH(action.button)}</button></section>` : ""}
      <div class="ff-map">
        <section class="ff-col" aria-labelledby="ff-in-title">
          <h2 id="ff-in-title">People come in</h2>
          <ul class="ff-list">
            <li class="ff-row"><span class="ff-row-ico">${icon("globe")}</span><div class="ff-row-main"><b>Lead form</b><span>${plural(count("form"), "lead")} saved</span></div>
              <button type="button" class="ghost small" id="ff-import">Import leads</button><input type="file" id="ff-import-file" accept=".csv,text/csv" hidden aria-label="CSV file from your form service"></li>
            ${waiting.map(({ source, people: list }) => `<li class="ff-row"><span class="ff-row-ico">${icon(source.icon)}</span>
              <div class="ff-row-main"><b>${escH(source.label)}</b><span>${count(source.id) ? plural(count(source.id), "person", "people") + " in this " + kindWord : "Nobody added yet"}</span></div>
              ${list.length ? `<button type="button" class="ghost small" data-ff-add="${source.id}" aria-label="Review ${plural(list.length, "person", "people")} from ${escH(source.label)}">Add ${list.length > 99 ? "99+" : list.length}</button>`
                : `<button type="button" class="plain" data-ff-open="${source.section}" aria-label="Open ${escH(source.label)}">Open</button>`}</li>`).join("")}
            ${other ? `<li class="ff-row"><span class="ff-row-ico">${icon("user-check")}</span><div class="ff-row-main"><b>Added in Contacts</b><span>${plural(other, "person", "people")} in this ${kindWord}</span></div></li>` : ""}
          </ul>
        </section>
        <section class="ff-col" aria-labelledby="ff-steps-title">
          <h2 id="ff-steps-title">${funnel ? "They follow the steps" : "They see your " + (proj.pages.length > 1 ? "pages" : "page")}</h2>
          <ol class="ff-steps${funnel ? " is-linked" : ""}">${proj.pages.map((page, i) => stepCard(proj, page, i, api)).join("")}</ol>
          ${proj.kind === "bio" ? "" : `<button type="button" class="ghost small ff-add-step" id="ff-add-step">+ Add ${funnel ? "step" : "page"}</button>`}
        </section>
        <section class="ff-col" aria-labelledby="ff-out-title">
          <h2 id="ff-out-title">Leads become customers</h2>
          <ul class="ff-list ff-stages">
            ${STAGES.map(([id, label]) => {
              const n = live.filter(c => c.stage === id).length;
              return `<li><button type="button" class="ff-stage" data-ff-stage="${id}"${n ? "" : " disabled"} aria-label="${label}: ${n}. Open in Contacts">
                <span class="ff-stage-name">${label}</span><span class="ff-bar" aria-hidden="true"><i data-dyn="width:${Math.round(n / most * 100)}%"></i></span><b>${n.toLocaleString("en")}</b></button></li>`;
            }).join("")}
          </ul>
          <dl class="ff-money"><div><dt>Won</dt><dd>${usd(won)}</dd></div><div><dt>Still open</dt><dd>${usd(open)}</dd></div>
            <div><dt>Became customers</dt><dd>${live.length ? Math.round(customers.length / live.length * 100) + "%" : "—"}</dd></div></dl>
          ${optedOut ? `<p class="hintline">${plural(optedOut, "person", "people")} opted out and ${optedOut === 1 ? "isn’t" : "aren’t"} counted.</p>` : ""}
          <button type="button" class="ghost small" data-ff-stage="">Open ${people.length ? plural(people.length, "person", "people") : "Contacts"}${people.length ? " in Contacts" : ""}</button>
        </section>
      </div>
      <section class="ff-share" aria-labelledby="ff-share-title">
        <div class="ff-share-head"><div><h2 id="ff-share-title" tabindex="-1">Share links</h2>
          <p class="hintline">One link per place. When a form lead comes back, you see which link brought it. Visits and clicks aren’t measured.</p></div></div>
        <form class="ff-domain" id="ff-domain-form" novalidate>
          <label class="flabel" for="ff-domain">Web address of this ${kindWord}</label>
          <div class="ff-domain-row"><input id="ff-domain" type="text" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" value="${escH(proj.domain || "")}" placeholder="offers.yourdomain.com" aria-describedby="ff-domain-hint">
            <button type="submit" class="ghost">${proj.domain ? "Update" : "Save address"}</button></div>
          <p class="hintline" id="ff-domain-hint" role="status">${proj.domain && !domain ? "This doesn’t look like a web address. Try offers.yourdomain.com." : domain ? "" : "Add the address where you uploaded the files."}</p>
        </form>
        ${domain ? `<ul class="ff-links">${LINKS.map(link => {
          const leads = people.filter(c => originOf(c) === "form" && norm(c.utmSource) === link.id).length;
          return `<li class="ff-link"><div class="ff-link-main"><b>${escH(link.label)}</b><span>${escH([placed[link.id] || link.hint, leads && plural(leads, "form lead")].filter(Boolean).join(" · "))}</span></div>
            <div class="ff-link-acts">${link.button && !(link.action === "bio" && bioLinks) ? `<button type="button" class="ghost small" data-ff-use="${link.action}">${escH(link.button)}</button>` : ""}
            <button type="button" class="ghost small" data-ff-copy="${link.id}" aria-label="Copy the ${escH(link.label)} link">Copy</button></div></li>`;
        }).join("")}</ul>` : ""}
      </section>`;
  }

  /* ---- Add people ---- */
  let picking = null;
  function peopleDialog() {
    let d = $("ff-people");
    if (d) return d;
    document.body.insertAdjacentHTML("beforeend", `<dialog class="ask ff-dialog" id="ff-people" aria-labelledby="ff-people-title"><form method="dialog" class="ask-pad" id="ff-people-form">
      <h2 class="sectitle nomargin" id="ff-people-title"></h2><p class="hintline" id="ff-people-sub"></p>
      <label class="ff-all"><input type="checkbox" id="ff-all" checked><span>Select all</span></label>
      <ul class="ff-people-list" id="ff-people-list"></ul>
      <div class="row ff-dialog-acts"><button type="button" class="ghost" id="ff-people-cancel">Cancel</button><button type="submit" class="btn" id="ff-people-ok"></button></div></form></dialog>`);
    d = $("ff-people");
    const boxes = () => [...$("ff-people-list").querySelectorAll("input")];
    const count = () => {
      const all = boxes(), n = all.filter(b => b.checked).length;
      $("ff-people-ok").textContent = n ? "Add " + plural(n, "person", "people") : "Add people";
      $("ff-people-ok").disabled = !n;
      $("ff-all").checked = n === all.length;
      $("ff-all").indeterminate = n > 0 && n < all.length;
    };
    d.addEventListener("change", e => {
      if (e.target.id === "ff-all") boxes().forEach(b => { b.checked = e.target.checked; });
      count();
    });
    d.addEventListener("click", e => { if (e.target === d) d.close(); });
    $("ff-people-cancel").addEventListener("click", () => d.close());
    $("ff-people-form").addEventListener("submit", e => {
      e.preventDefault();
      const job = picking;
      if (!job) return d.close();
      const chosen = boxes().filter(b => b.checked).map(b => job.people[Number(b.value)]).filter(Boolean)
        .map(({ detail, via, ...person }) => person);
      const result = window.OmniContacts.addToFunnel(chosen, job.funnel);
      d.close();
      if (!result.ok) return toast(result.reason === "none" ? "They are already in a funnel, or Contacts is full."
        : result.reason === "quota" ? "Browser storage is full. Nobody was added." : "Contacts could not be saved. Nobody was added.");
      window.OmniSites.render();
      const n = result.added + result.linked;
      toast(plural(n, "person", "people") + " added to " + job.funnel.name + (result.skipped ? ". " + result.skipped + " skipped" : ""), () => {
        if (!result.undo()) return toast("Contacts changed since then, so this can’t be undone.");
        window.OmniSites.render();
      });
      document.querySelector(`#site-view-flow [data-ff-add="${job.source}"], #site-view-flow [data-ff-stage=""]`)?.focus({ preventScroll: true });
    });
    d.countPicked = count;
    return d;
  }

  function addPeople(id, proj) {
    const source = SOURCES.find(s => s.id === id);
    if (!source) return;
    const people = waitingPeople(source).slice(0, 200);
    if (!people.length) return toast("Everyone from " + source.label + " is already in a funnel.");
    const d = peopleDialog();
    picking = { source: id, people, funnel: { id: proj.id, name: proj.name } };
    $("ff-people-title").textContent = "Add people from " + source.label;
    $("ff-people-sub").textContent = "They are saved in Contacts under “" + proj.name + "”. Nothing is sent to them.";
    $("ff-people-list").innerHTML = people.map((p, i) => `<li><label class="ff-person"><input type="checkbox" value="${i}" checked>
      <span><b>${escH(p.name)}</b> <small>${escH(p.via)}</small>${p.detail ? `<span class="ff-person-msg">${escH(p.detail)}</span>` : ""}</span></label></li>`).join("");
    d.countPicked();
    d.showModal();
  }

  function bind(host, api, current) {
    if (!host) return;
    host.addEventListener("click", e => {
      const proj = current(), b = e.target.closest("button");
      if (!b || !proj) return;
      const d = b.dataset;
      if (d.ffGo) return api.goTo(d.ffGo, d.page, d.focus);
      if (d.ffAdd) return addPeople(d.ffAdd, proj);
      if (d.ffOpen) return openSection(d.ffOpen);
      if (d.ffStage !== undefined) return window.OmniContacts.showFunnel(proj.id, d.ffStage);
      if (d.ffFocus) { $(d.ffFocus)?.scrollIntoView({ block: "center" }); return $(d.ffFocus)?.focus({ preventScroll: true }); }
      if (b.id === "ff-add-step") return api.addStep();
      if (b.id === "ff-import") return $("ff-import-file").click();
      if (d.ffCopy) return copyText(shareLink(proj, api, d.ffCopy), "Link copied");
      if (d.ffUse === "post") return addLinkToPost(shareLink(proj, api, "post"));
      if (d.ffUse === "bio" && addBioLink(proj.name, shareLink(proj, api, "bio-link"))) window.OmniSites.render();
    });
    host.addEventListener("submit", e => {
      if (e.target.id !== "ff-domain-form") return;
      e.preventDefault();
      const value = $("ff-domain").value.trim();
      if (value && !/^https?:/.test(api.safeUrl(value))) {
        $("ff-domain-hint").textContent = "This doesn’t look like a web address. Try offers.yourdomain.com.";
        return $("ff-domain").focus();
      }
      if (api.saveDomain(value)) { toast(value ? "Web address saved" : "Web address removed"); $("ff-domain")?.focus({ preventScroll: true }); }
    });
    host.addEventListener("change", async e => {
      if (e.target.id !== "ff-import-file") return;
      const file = e.target.files[0], proj = current();
      e.target.value = "";
      if (!file || !proj) return;
      if (file.size > 2 * 1024 * 1024) return toast("This file is over 2 MB. Export a smaller date range.");
      const defaults = { funnelId: proj.id, funnelName: proj.name };
      try {
        const result = window.OmniContacts.importCsvText(await file.text(), undefined, defaults);
        if (!result.ok) return toast(result.message);
      } catch { return toast("This file could not be read. Export a CSV from your form service."); }
      window.OmniSites.render();
    });
  }

  window.OmniFunnelFlow = { render, bind };
})();
