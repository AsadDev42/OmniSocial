// More for the pages of Sites & Funnels: a popup, a bar that stays in view, forms one question at a time,
// a quiz with results, where a plan is paid, and saved blocks. sites-funnels.js calls these at the right places
// and hands over its own helpers with connect(). Nothing here changes a page that does not use it.
(() => {
  "use strict";
  const KEY = "sm-site-blocks", MAX_SAVED = 40, MAX_RESULTS = 5, MAX_POINTS = 100, MAX_WAIT = 120;
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const cut = (value, max) => String(value ?? "").slice(0, max);
  const whole = (value, max, fallback = 0) => { const n = Math.round(Number(value)); return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : fallback; };
  const plain = v => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const pane = () => document.getElementById("site-editor-pane");
  const CROSS = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
  let T = {}; // helpers of sites-funnels.js
  // What the preview shows now: the page whose popup is open, and the question each form is at.
  const shown = { pop: "", at: new Map() };

  /* ---- Saved data ---- */
  const WHEN = { popup: ["seconds", "half", "leave", "button"], bar: ["now", "seconds", "half"] };
  function cleanTo(raw) {
    const to = T.cleanTo ? T.cleanTo(raw) : "";
    return /^file:/.test(to) ? "" : to;
  }
  function cleanPart(kind, raw) {
    if (!plain(raw)) return null;
    const part = { on: raw.on === true, text: cut(raw.text, kind === "bar" ? 200 : 1000), when: WHEN[kind].includes(raw.when) ? raw.when : WHEN[kind][0], after: whole(raw.after, MAX_WAIT, 8) };
    if (raw.cta) part.cta = cut(raw.cta, 120);
    if (cleanTo(raw.to)) part.to = cleanTo(raw.to);
    if (kind === "popup") {
      part.title = cut(raw.title, 200);
      part.inside = raw.inside === "form" ? "form" : "button";
      if (part.to === "popup") delete part.to;
    } else part.place = raw.place === "bottom" ? "bottom" : "top";
    return part;
  }
  function cleanPage(raw) {
    const more = {};
    for (const kind of ["popup", "bar"]) { const part = cleanPart(kind, raw[kind]); if (part) more[kind] = part; }
    return more;
  }
  // Adds what this file keeps in a form block. The fields are already checked.
  function cleanForm(raw, block) {
    if (["steps", "quiz"].includes(raw.flow)) block.flow = raw.flow;
    if (Array.isArray(raw.results)) {
      const results = raw.results.filter(plain).slice(0, MAX_RESULTS).map(r => ({ title: cut(r.title, 120), text: cut(r.text, 1000), from: whole(r.from, 1200),
        ...(T.picId?.(r.image) ? { image: r.image } : {}), ...(r.cta ? { cta: cut(r.cta, 120) } : {}), ...(cleanTo(r.to) ? { to: cleanTo(r.to) } : {}) }));
      if (results.length) block.results = results;
    }
  }
  const cleanPoints = raw => Array.isArray(raw) ? { points: raw.slice(0, 12).map(n => whole(n, MAX_POINTS)) } : {};
  const PAY = {
    "": ["The button of this block", ""], stripe: ["A Stripe payment link", "https://buy.stripe.com/…"], paypal: ["PayPal", "https://paypal.me/your-name"],
    bank: ["Bank or wallet details", ""], whatsapp: ["A WhatsApp chat with you", ""], link: ["Another web address", "https://"]
  };
  function cleanItem(raw, item) {
    if (raw.pay && Object.hasOwn(PAY, raw.pay)) item.pay = raw.pay;
    if (raw.bank) item.bank = cut(raw.bank, 1000);
    if (raw.phone) item.phone = cut(raw.phone, 40);
  }

  /* ---- The form: one question at a time, and the quiz ---- */
  const flowOf = b => b?.type === "form" && ["steps", "quiz"].includes(b.flow) ? b.flow : "";
  const REACH = ["name", "email", "phone", "contact", "message"];
  const fieldsOf = b => b.fields || T.LEGACY_FIELDS;
  // In a quiz the questions come first, then who it is, then the agreement.
  const rank = f => f.type === "consent" ? 2 : REACH.includes(f.type) ? 1 : 0;
  const order = b => flowOf(b) === "quiz" ? [0, 1, 2].flatMap(n => fieldsOf(b).filter(f => rank(f) === n)) : null;
  // Points beside the answers that are really shown. Without a choice yet, later answers count more.
  function pointsOf(b, f) {
    if (flowOf(b) !== "quiz" || f.type !== "choice") return {};
    return { points: (f.options || []).map((o, i) => [o.trim(), pointAt(f, i)]).filter(x => x[0]).map(x => x[1]) };
  }
  const pointAt = (f, i) => Array.isArray(f.points) && f.points[i] !== undefined ? f.points[i] : i;
  const reserved = b => flowOf(b) === "quiz" ? ["quiz_result"] : [];
  // Points stay with their answer while the list of answers is edited.
  function keepPoints(field, before) {
    if (!Array.isArray(field.points)) return;
    const old = before.map((o, i) => [o.trim(), field.points[i] ?? i]);
    if (before.length !== field.options.length) field.points = field.options.map((o, i) => (old.find(x => x[0] && x[0] === o.trim()) || [0, i])[1]);
  }
  function range(b) {
    let low = 0, high = 0;
    for (const f of fieldsOf(b)) {
      const { points } = pointsOf(b, f);
      if (!points?.length) continue;
      high += Math.max(...points);
      low += f.required === false ? 0 : Math.min(...points);
    }
    return { low, high };
  }
  const resultsOf = b => flowOf(b) === "quiz" ? (b.results || []).filter(r => r.title.trim()) : [];
  function serverQuiz(b) {
    const results = resultsOf(b).map(r => ({ title: r.title.trim(), text: r.text.trim(), from: r.from }));
    return results.length > 1 ? { quiz: results } : {};
  }

  const listed = words => words.length < 2 ? words.join("") : words.slice(0, -1).join(", ") + " and " + words.at(-1);
  // The parts of a form that asks one thing at a time. Without scripts everything shows at once, so it can still be sent.
  function form(b, { drawn, list, forExport, way, live, next, nextHref, button, pic }) {
    const flow = flowOf(b);
    if (!flow) return null;
    const groups = [];
    list.forEach((f, n) => {
      if (!drawn[n]) return;
      const last = groups.at(-1), join = last && (f.type === "consent" || flow === "quiz" && last.reach && rank(f) === 1);
      if (join) last.html += drawn[n]; else groups.push({ html: drawn[n], reach: rank(f) === 1 });
    });
    const quiz = flow === "quiz", results = way === "other" ? [] : resultsOf(b); // another service shows its own page after sending
    const asks = [...new Set(list.filter(f => rank(f) === 1 && f.type !== "message").map(f => ({ name: "name", email: "email", phone: "phone number", contact: "email or WhatsApp" })[f.type]))];
    const intro = quiz && results.length ? `<p class="s-quiz-note">${asks.length ? `We ask for your ${esc(listed(asks))} before you see your result.` : "You see your result at the end."}</p>` : "";
    const result = (r, i) => {
      const label = r.cta || (next ? "Continue" : "");
      const link = !label ? "" : r.to ? button(label, { to: r.to }) : !next ? "" : forExport
        ? nextHref ? `<a class="s-btn" href="${esc(nextHref)}"${next.page ? " data-step" : ""}>${esc(label)}</a>` : ""
        : `<span class="s-btn" data-go="${next.page ? "page:" + esc(next.page.id) : ""}" data-say="${esc(next.page ? `Opens ${next.page.title || "the next step"}.` : "Opens your link.")}">${esc(label)}</span>`;
      return `<div class="s-result"${forExport ? ` data-result="${i}" data-from="${r.from}" data-name="${esc(r.title.trim())}" tabindex="-1" hidden` : ""}>${r.image ? pic(r.image, "") : ""}<p class="s-result-top">Your result</p><h3>${esc(r.title)}</h3>${r.text ? `<p>${esc(r.text)}</p>` : ""}${link}</div>`;
    };
    if (forExport) {
      const points = {};
      if (quiz) T.namedFields(b).filter(f => f.points).forEach(f => { points[f.name] = f.options.map((o, i) => [o, f.points[i]]); });
      return {
        attrs: ` data-flow="${flow}"${quiz ? ` data-quiz="${esc(JSON.stringify(points))}"` : ""}`, intro,
        fields: (quiz && results.length ? '<input type="hidden" name="quiz_result" data-label="Quiz result" data-ask>' : "") + groups.map(g => `<div class="s-part">${g.html}</div>`).join(""),
        end: results.map(result).join("")
      };
    }
    const id = String(b.id), at = live ? shown.at.get(id) ?? 0 : 0;
    if (typeof at === "string") {
      const n = Math.min(Number(at.slice(1)) || 0, results.length - 1);
      if (n >= 0) return { bare: true, intro: "", preview: () => result(results[n], n) + `<small>Only in this preview:</small><div class="s-flow-acts"><button type="button" class="s-back" data-go="px:at:${esc(id)}:0" data-say="Back to the first question.">Start again</button>${results.length > 1 ? `<button type="button" class="s-back" data-go="px:at:${esc(id)}:r${(n + 1) % results.length}" data-say="Result ${(n + 1) % results.length + 1} of ${results.length}.">See the next result</button>` : ""}</div>` };
    }
    const n = Math.min(Number(at) || 0, Math.max(0, groups.length - 1)), last = n >= groups.length - 1;
    const step = (to, label, cls = "") => `<button type="button"${cls} data-go="px:at:${esc(id)}:${to}" data-say="">${label}</button>`;
    return { intro, preview: send => (groups.length > 1 ? `<div class="s-prog"><span>${n + 1} of ${groups.length}</span><progress max="${groups.length}" value="${n + 1}" aria-hidden="true"></progress></div>` : "")
      + (groups[n]?.html || "") + `<div class="s-flow-acts">${n ? step(n - 1, "Back", ' class="s-back"') : ""}${!last ? step(n + 1, "Next") : quiz && results.length ? step("r0", esc(b.cta || "Send")) : send}</div>` };
  }

  /* ---- Popup and bar ---- */
  const popupReady = (pg, hasForm) => pg?.popup?.on === true && (pg.popup.inside !== "form" || hasForm);
  const barReady = pg => pg?.bar?.on === true && Boolean(pg.bar.text.trim() || pg.bar.cta);
  const timing = part => ` data-when="${part.when}" data-after="${part.after}"`;
  function pageParts(pg, { blocks, forExport, live, button, formHtml, canUseForm }) {
    const out = { top: "", end: "" }, pop = pg.popup, bar = pg.bar;
    if (barReady(pg)) {
      const words = `${bar.text.trim() ? `<p>${esc(bar.text.trim())}</p>` : ""}${button(bar.cta, bar)}`;
      const html = forExport ? `<aside class="s-bar is-${bar.place}" aria-label="Notice" data-bar="${esc(pg.id)}"${timing(bar)} hidden>${words}<button type="button" class="s-x" aria-label="Close this notice">${CROSS}</button></aside>`
        : `<aside class="s-bar is-${bar.place}" data-go="px:edit:bar" data-say="These are the settings of the bar.">${words}<span class="s-x" data-go="" data-say="Closes the bar until tomorrow.">${CROSS}</span></aside>`;
      out[bar.place === "bottom" ? "end" : "top"] = html;
    }
    const usable = blocks.find(b => b.type === "form" && (!forExport || canUseForm(b)));
    if (popupReady(pg, Boolean(usable)) && (forExport || live && shown.pop === pg.id)) {
      const withForm = pop.inside === "form", title = pop.title.trim() || (withForm ? usable.heading : "") || "";
      const body = `${pop.text.trim() ? `<p>${esc(pop.text.trim())}</p>` : ""}${withForm ? formHtml(usable, blocks.indexOf(usable), "pop-") : button(pop.cta, pop)}`;
      out.end = (forExport
        ? `<dialog class="s-pop" id="page-popup" ${title ? 'aria-labelledby="page-popup-title"' : 'aria-label="Message"'} data-pop="${esc(pg.id)}"${timing(pop)}><div class="s-pop-box"><button type="button" class="s-x" aria-label="Close">${CROSS}</button>${title ? `<h2 id="page-popup-title">${esc(title)}</h2>` : ""}${body}</div></dialog>`
        : `<div class="s-pop is-shown" data-go="px:close" data-say=""><div class="s-pop-box" data-go="px:edit:popup" data-say="These are the settings of the popup."><span class="s-x" data-go="px:close" data-say="">${CROSS}</span>${title ? `<h2>${esc(title)}</h2>` : ""}${body}</div></div>`) + out.end;
    }
    return out;
  }
  const NEEDS = / data-(?:flow|pop|bar)=/, STYLED = /class="s-(?:pop|bar|pay|result|quiz-note|part)\b/;
  const headFor = html => / data-(?:pop|bar)=/.test(html) ? "<noscript><style>dialog.s-pop{display:block;position:static;max-height:none;margin:24px auto}.s-bar[hidden]{display:flex}.s-x{display:none}</style></noscript>" : "";

  // Runs only in made pages. It is written into them as text, so it can't use anything from the app.
  function pageRun(seenAt) {
    const all = (q, from = document) => [...from.querySelectorAll(q)], day = new Date().toDateString();
    let keeps = true;
    try { localStorage.getItem("seen"); } catch { keeps = false; }
    // On the owner's own server a page has no storage of its own, so the server remembers it for the day.
    const ask = async (key, method) => { try { const r = await fetch(seenAt + encodeURIComponent(key), { method }); return r.ok && (await r.json()).seen === true; } catch { return false; } };
    const wasSeen = async key => { if (!keeps) return seenAt ? ask(key, "GET") : false; return localStorage.getItem("seen-" + key) === day; };
    const markSeen = key => { if (!keeps) { if (seenAt) ask(key, "POST"); return; } try { localStorage.setItem("seen-" + key, day); } catch {} };
    const asking = () => Boolean(document.querySelector(".s-ask"));
    const later = (free, run) => { if (free()) run(); else setTimeout(() => later(free, run), 700); };
    const wait = (box, run) => {
      const { when, after } = box.dataset, root = document.documentElement, room = () => root.scrollHeight - innerHeight;
      if (when === "seconds") return setTimeout(run, after * 1000);
      if (when === "leave") {
        if (matchMedia("(hover:hover) and (pointer:fine)").matches) root.addEventListener("mouseleave", e => { if (e.clientY <= 0) run(); });
        return;
      }
      if (when !== "half") return when === "now" ? run() : 0;
      if (room() < 80) return setTimeout(run, 5000);
      const look = () => { if (scrollY < room() / 2) return; removeEventListener("scroll", look); run(); };
      addEventListener("scroll", look, { passive: true });
      look();
    };

    all("[data-pop]").forEach(async pop => {
      const key = "popup-" + pop.dataset.pop;
      let from = null, done = false;
      const open = by => { if (pop.open) return; from = by || document.activeElement; done = true; pop.showModal(); markSeen(key); };
      const close = () => pop.close();
      pop.querySelector(".s-x").addEventListener("click", close);
      pop.addEventListener("click", e => {
        if (e.target === pop) return close();
        const a = e.target.closest('a[href^="#"]'), to = a && document.getElementById(a.getAttribute("href").slice(1));
        if (!to) return;
        e.preventDefault(); from = null; close();
        to.scrollIntoView();
        to.querySelector("input:not([type=hidden],[tabindex='-1']),textarea,select")?.focus({ preventScroll: true });
      });
      pop.addEventListener("close", () => { if (from?.isConnected && from !== document.body) from.focus({ preventScroll: true }); });
      all("a[data-popup]").forEach(a => { a.setAttribute("role", "button"); a.setAttribute("aria-haspopup", "dialog");
        a.addEventListener("click", e => { e.preventDefault(); open(a); });
        a.addEventListener("keydown", e => { if (e.key === " ") { e.preventDefault(); open(a); } }); });
      document.addEventListener("lead", () => { done = true; markSeen(key); });
      if (pop.dataset.when === "button" || await wasSeen(key)) return;
      // Never over the cookie question, another window, or someone who is typing or watching.
      const free = () => !asking() && document.visibilityState === "visible" && !document.querySelector("dialog[open]") && !/^(?:INPUT|TEXTAREA|SELECT|IFRAME)$/.test(document.activeElement?.tagName || "");
      const show = () => { if (!done) open(); };
      wait(pop, () => { if (pop.dataset.when === "leave") { if (free()) show(); } else later(() => done || free(), show); });
    });

    all("[data-bar]").forEach(async bar => {
      const key = "bar-" + bar.dataset.bar;
      bar.querySelector(".s-x").addEventListener("click", () => { bar.hidden = true; markSeen(key); });
      if (!await wasSeen(key)) wait(bar, () => later(() => !asking(), () => { bar.hidden = false; }));
    });

    let sent = null;
    const results = new Map();
    document.addEventListener("lead", () => {
      const form = sent, pick = results.get(form)?.();
      if (!pick) return;
      // The result takes the place of the thank-you words. Its button leads to the next step.
      delete form.dataset.next;
      form.replaceChildren = () => { Element.prototype.replaceChildren.call(form, pick); pick.hidden = false; pick.focus(); };
    });
    all("form[data-flow]").forEach(form => {
      const parts = all(".s-part", form), send = form.querySelector("button[type=submit]"), last = parts.length - 1, small = all(":scope>small,:scope>.s-next", form);
      const boxes = all("[data-result]", form), out = form.querySelector("[name=quiz_result]"), way = form.dataset.way;
      boxes.forEach(box => box.remove());
      if (boxes.length) {
        const points = JSON.parse(form.dataset.quiz);
        const best = () => {
          const data = new FormData(form);
          let sum = 0;
          for (const [name, list] of Object.entries(points)) sum += (list.find(x => x[0] === data.get(name)) || [0, 0])[1];
          const sorted = [...boxes].sort((a, b) => a.dataset.from - b.dataset.from);
          return sorted.filter(box => box.dataset.from <= sum).pop() || sorted[0];
        };
        let hit = null;
        results.set(form, () => hit);
        form.addEventListener("submit", () => {
          hit = best(); sent = form;
          if (out) out.value = hit.dataset.name;
          if (way === "whatsapp" || way === "email") setTimeout(() => { boxes.forEach(box => box.remove()); hit.hidden = false; form.append(hit); hit.focus(); });
        }, true);
      }
      if (last < 1) return;
      const make = (tag, cls, words) => { const el = document.createElement(tag); el.className = cls; if (tag === "button") el.type = "button"; if (words) el.textContent = words; return el; };
      const prog = make("div", "s-prog"), count = make("span", ""), line = make("progress", ""), acts = make("div", "s-flow-acts"), back = make("button", "s-back", "Back"), next = make("button", "s-go", "Next");
      count.setAttribute("role", "status"); line.max = parts.length; line.setAttribute("aria-hidden", "true"); prog.append(count, line); parts[0].before(prog); send.before(acts); acts.append(back, next, send);
      let at = 0;
      const show = (n, focus) => {
        at = n;
        parts.forEach((part, i) => { part.hidden = i !== n; });
        back.hidden = !n; next.hidden = n === last; send.hidden = n !== last;
        small.forEach(x => x.classList.toggle("is-off", n !== last));
        count.textContent = n + 1 + " of " + parts.length;
        line.value = n + 1;
        if (focus) (parts[n].querySelector(":checked") || parts[n].querySelector("input,select,textarea"))?.focus();
      };
      const go = () => {
        const bad = all("input,select,textarea", parts[at]).find(f => !f.checkValidity());
        if (bad) bad.reportValidity(); else show(at + 1, true);
      };
      next.addEventListener("click", go);
      back.addEventListener("click", () => show(at - 1, true));
      form.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches("input,select") && at < last) { e.preventDefault(); go(); } });
      form.addEventListener("submit", e => { if (at < last) { e.preventDefault(); e.stopImmediatePropagation(); go(); } }, true);
      show(0);
    });
  }

  /* ---- Where a plan is paid ---- */
  const hostOf = url => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };
  const isStripe = url => /(^|\.)stripe\.com$/.test(hostOf(url)), isPaypal = url => /(^|\.)paypal\.(com|me)$/.test(hostOf(url));
  // Older plans only have a link. What it is can be read from the address.
  const payOf = x => x.pay ? x.pay : !x.url ? "" : isStripe(T.safeUrl(x.url)) ? "stripe" : isPaypal(T.safeUrl(x.url)) ? "paypal" : "link";
  const planOf = x => [x.title, [x.price, x.note].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  const orderLink = x => T.chatLink(x.phone, `Hi, I would like this plan: ${planOf(x) || "your offer"}.`);
  // Null means the plan keeps the button it always had.
  function payButton(x, b, { forExport, button }) {
    const label = x.cta || b.cta;
    if (x.pay === "whatsapp") {
      const link = orderLink(x), words = label || "Order on WhatsApp";
      return link ? button(words, { ...b, to: "url:" + link }) : forExport ? "" : `<span class="s-btn" data-go="" data-fix data-say="Add your WhatsApp number to turn this button on.">${esc(words)}</span>`;
    }
    if (x.pay === "bank") {
      const details = String(x.bank || "").trim();
      if (!details && forExport) return "";
      return `<details class="s-pay"><summary class="s-btn">${esc(label || "Show payment details")}</summary><div>${planOf(x) ? `<b>${esc(planOf(x))}</b>` : ""}<p>${esc(details || "Your bank or wallet details show here.")}</p></div></details>`;
    }
    return x.pay && !x.url ? forExport ? "" : button(label || "Go to payment", { ...b, to: "url:" }) : null;
  }
  const paysItself = (b, items) => b.type === "pricing" && items.length > 0 && items.every(x => x.pay || x.url);

  /* ---- Editor ---- */
  const px = key => `data-px="${esc(key)}"`;
  function whereField(key, label, to, proj, pg, auto, more = []) {
    const kind = String(to || "").startsWith("url:") ? "url" : to || "", id = "px-" + key.replace(/:/g, "-") + "-to";
    const list = [["", auto], ...(T.shownBlocks(proj, pg).some(b => b.type === "form") ? [["form", "The form on this page"]] : []), ...more,
      ...proj.pages.filter(x => x !== pg).map(x => ["page:" + x.id, (proj.kind === "funnel" ? "Step: " : "Page: ") + (x.title || "Untitled")]), ["url", "A web address"], ["whatsapp", "A WhatsApp chat with you"]];
    if (kind.startsWith("page:") && !list.some(x => x[0] === kind)) list.push([kind, "Removed page"]);
    return T.pickRow(id, label, px(key + ":to"), kind, list, to ? T.buttonTarget(proj, pg, { to }).say : "")
      + (kind === "url" ? T.fieldRow(id + "url", "Web address", `${px(key + ":url")} inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false"`, to.slice(4), { place: "https://" }) : "");
  }
  const autoWords = (proj, pg) => { const to = T.buttonTarget(proj, pg, {}); return to.broken && !to.waiting ? "Automatic (nothing to open yet)" : to.go === "form" ? "Automatic: the form on this page" : to.page ? "Automatic: " + (to.page.title || "Untitled") : "Automatic"; };
  const waitField = (kind, part) => part.when === "seconds" ? T.fieldRow(`px-${kind}-after`, "Seconds to wait", `${px(kind + ":after")} type="number" min="0" max="${MAX_WAIT}" inputmode="numeric"`, part.after) : "";
  const tick = (key, on, words) => `<label class="site-check-line"><input type="checkbox" ${px(key)}${on ? " checked" : ""}> <span>${words}</span></label>`;

  function pagePanel(proj, pg) {
    if (pg.mode === "code") return "";
    const pop = pg.popup || {}, bar = pg.bar || {}, has = T.shownBlocks(proj, pg).some(b => b.type === "form");
    const popup = !pop.on ? "" : `${T.fieldRow("px-popup-title", "Title", px("popup:title"), pop.title, { place: "Get the free guide" })}
      ${T.fieldRow("px-popup-text", "Text (optional)", px("popup:text"), pop.text, { rows: 2 })}
      ${T.pickRow("px-popup-inside", "What is inside", px("popup:inside"), pop.inside, [["form", "The form of this page"], ["button", "A button"]], pop.inside === "form" && !has ? "This page has no form yet. Add a lead form block first." : "")}
      ${pop.inside === "form" ? "" : T.fieldRow("px-popup-cta", "Button text", px("popup:cta"), pop.cta, { place: "Leave empty for no button" }) + (pop.cta ? whereField("popup", "The button opens", pop.to, proj, pg, autoWords(proj, pg)) : "")}
      ${T.pickRow("px-popup-when", "When it shows", px("popup:when"), pop.when, [["seconds", "After some seconds"], ["half", "After half of the page"], ["leave", "When someone is about to leave (computer only)"], ["button", "Only when a button is pressed"]],
        pop.when === "button" ? "Choose “The popup of this page” under “This button opens” on any button." : "Once per visitor and day, and never before the cookie question is answered.")}
      ${waitField("popup", pop)}
      <div class="row"><button type="button" class="ghost small" data-px-act="see">See it in the preview</button></div>`;
    const strip = !bar.on ? "" : `${T.fieldRow("px-bar-text", "Text", px("bar:text"), bar.text, { place: "Free delivery until Sunday" })}
      ${T.fieldRow("px-bar-cta", "Button text", px("bar:cta"), bar.cta, { place: "Leave empty for no button" })}
      ${bar.cta ? whereField("bar", "The button opens", bar.to, proj, pg, autoWords(proj, pg), pop.on ? [["popup", "The popup of this page"]] : []) : ""}
      <div class="site-pair">${T.pickRow("px-bar-place", "Place", px("bar:place"), bar.place, [["top", "Top of the page"], ["bottom", "Bottom of the page"]])}
      ${T.pickRow("px-bar-when", "When it shows", px("bar:when"), bar.when, [["now", "Right away"], ["seconds", "After some seconds"], ["half", "After half of the page"]])}</div>
      ${waitField("bar", bar)}<p class="hintline">Visitors can close it. It stays closed for them until the next day.</p>`;
    return `<fieldset class="site-set" id="px-popup"><legend>Popup</legend>${tick("popup:on", pop.on, "Show a popup on this page")}${popup}</fieldset>
      <fieldset class="site-set" id="px-bar"><legend>Bar that stays in view</legend>${tick("bar:on", bar.on, "Show a bar on this page")}${strip}</fieldset>`;
  }

  function quizPanel(b, idx, proj, pg) {
    const { low, high } = range(b), asks = fieldsOf(b).map((f, n) => [f, n]).filter(([f]) => f.type === "choice"), results = b.results || [], auto = T.nextStep(proj, pg);
    const points = asks.map(([f, n]) => { const options = (f.options || []).map((o, i) => [o.trim(), i]).filter(x => x[0]);
      return `<fieldset class="px-points"><legend>${esc(f.label || "Your question")}</legend>${options.map(([o, i]) => `<label><span>${esc(o)}</span><input type="number" min="0" max="${MAX_POINTS}" inputmode="numeric" ${px(`points:${idx}:${n}:${i}`)} value="${pointAt(f, i)}" aria-label="${esc(`Points for ${o}`)}"></label>`).join("") || '<p class="hintline">Write the answers above first.</p>'}</fieldset>`; }).join("");
    const sorted = results.map((r, n) => [r.from, n]).sort((x, y) => x[0] - y[0]);
    const span = n => { const at = sorted.findIndex(x => x[1] === n), from = at ? sorted[at][0] : low, to = sorted[at + 1] ? sorted[at + 1][0] - 1 : high; return from > high ? `Nobody can reach this. The most is ${high} points.` : to < from ? "Another result starts at the same points." : `Shown from ${from} to ${to} points.`; };
    const rows = results.map((r, n) => { const id = `px-r-${idx}-${n}-`, key = `result:${idx}:${n}`;
      return `<div class="site-sub" role="group" aria-label="Result ${n + 1}"><div class="site-sub-head"><b>Result ${n + 1}</b><span>${T.iconBtn("trash", `Remove result ${n + 1}`, `data-px-act="result-del" data-at="${idx}:${n}"`, results.length < 3)}</span></div>
        <div class="px-from">${T.fieldRow(id + "title", "Name of the result", px(key + ":title"), r.title, { place: "Ready to start" })}${T.fieldRow(id + "from", "From points", `${px(key + ":from")} type="number" min="0" inputmode="numeric"`, r.from)}</div>
        <p class="hintline" data-px-span="${n}">${span(n)}</p>
        ${T.fieldRow(id + "text", "Text", px(key + ":text"), r.text, { rows: 3 })}
        ${T.picField(`result:${b.id}:${n}`, r.image, "Picture (optional)")}
        ${T.fieldRow(id + "cta", "Button text (optional)", px(key + ":cta"), r.cta, { place: auto ? "Continue" : "Leave empty for no button" })}
        ${r.cta ? whereField(key, "The button opens", r.to, proj, pg, auto?.page ? "Automatic: " + (auto.page.title || "the next step") : auto ? "Automatic: your link" : "Choose where it goes") : ""}</div>`; }).join("");
    return `<fieldset class="site-set"><legend>Points</legend>${asks.length ? `<p class="hintline">Each answer gives points. Together people get ${low} to ${high}.</p>${points}` : '<p class="hintline">Add a question with “Choices to pick from” above. Its answers get points here.</p>'}</fieldset>
      <fieldset class="site-set"><legend>Results</legend><p class="hintline">People see one of these after they send the form. Its name also goes to their contact as a tag${T.formTarget(b.formAction).kind === "omni" ? "" : " when entries go to Contacts in this app"}.</p>
        <div class="site-subs">${rows}</div><button type="button" class="ghost small" data-px-act="result-add" data-at="${idx}"${results.length >= MAX_RESULTS ? " disabled" : ""}>+ Add a result</button></fieldset>`;
  }
  function formPanel(b, idx, proj, pg) {
    const flow = flowOf(b);
    return `<fieldset class="site-set"><legend>How the form is shown</legend>${T.pickRow("px-flow-" + idx, "Questions", px("flow:" + idx), flow, [["", "All together"], ["steps", "One question at a time"], ["quiz", "As a quiz with a result at the end"]],
      flow === "steps" ? "With a Back button and how far people are." : flow === "quiz" ? "Questions come first, then name and email, then the result." : "")}</fieldset>
      ${flow === "quiz" ? `<div class="px-quiz" id="px-quiz-${idx}">${quizPanel(b, idx, proj, pg)}</div>` : ""}`;
  }

  const WRONG_PHONE = "Start with the country code, such as +92, and leave out the first 0.", PHONE_SAY = "The message already names the plan and its price.";
  function linkSay(kind, raw) {
    const url = T.safeUrl(raw);
    return !raw ? "" : !/^https?:/.test(url) ? "This does not look like a web address."
      : kind === "stripe" && !isStripe(url) ? "This address is not from Stripe. Check it before you publish."
      : kind === "paypal" && !isPaypal(url) ? "This address is not from PayPal. Check it before you publish." : "";
  }
  const phoneSay = raw => raw && !T.chatLink(raw, "") ? `<span class="site-warn">${WRONG_PHONE}</span>` : PHONE_SAY;
  function payFields(b, idx, n, x) {
    const kind = payOf(x), key = `pay:${idx}:${n}`, id = `px-pay-${idx}-${n}-`, link = ["stripe", "paypal", "link"].includes(kind);
    return `${T.fieldRow(`se-i-${idx}-${n}-cta`, "Own button text (optional)", `data-item="${idx}:${n}" data-key="cta"`, x.cta)}
      ${T.pickRow(id + "kind", "Where do they pay?", px(key + ":kind"), kind, Object.entries(PAY).map(([k, v]) => [k, v[0]]))}
      ${link ? T.fieldRow(`se-i-${idx}-${n}-url`, kind === "stripe" ? "Stripe payment link" : kind === "paypal" ? "PayPal link" : "Web address", `data-item="${idx}:${n}" data-key="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false"`, x.url, { place: PAY[kind][1], hint: `<span class="site-warn">${esc(linkSay(kind, x.url))}</span>` }) : ""}
      ${kind === "bank" ? T.fieldRow(id + "bank", "Bank or wallet details", px(key + ":bank"), x.bank, { rows: 4, place: "Bank name, account name, account number", hint: "Visitors see this after they press the button. Everyone who opens the page can read it." }) : ""}
      ${kind === "whatsapp" ? T.fieldRow(id + "phone", "WhatsApp number with country code", `${px(key + ":phone")} inputmode="tel" autocomplete="off"`, x.phone, { place: "+92 300 1234567", hint: phoneSay(x.phone) }) : ""}`;
  }
  // The address to paste at Stripe or PayPal, so buyers come back. It never says that someone paid.
  function payBack(b, proj, pg, items) {
    const kinds = new Set(items.map(payOf).filter(k => ["stripe", "paypal", "link"].includes(k)));
    if (!kinds.size) return "";
    const page = proj.pages.find(x => x.role === "thanks" && x !== pg), base = T.safeUrl(proj.domain) || (proj.host?.online ? T.hostUrl(proj) : "");
    const where = kinds.has("stripe") ? "In Stripe it goes under After payment, Redirect customers to your website." : kinds.has("paypal") ? "In PayPal it is called the return address." : "Paste it where your payment service asks for a return address.";
    const url = page && /^https?:/.test(base) ? new URL(T.fileNames(proj).names.get(page.id), base.replace(/\/?$/, "/")).href : "";
    return `<div class="px-back"><span class="flabel">Bring buyers back after they pay</span>${url
      ? `<div class="site-copy"><code>${esc(url)}</code><button type="button" class="ghost small" data-copy="${esc(url)}">Copy</button></div><p class="hintline">${where} This page cannot see whether someone paid. Check that in your payment account.</p>`
      : `<p class="hintline">${page ? "Publish the pages first. Then the address of your thank you page shows here, to paste into your payment service." : `Add a thank you ${proj.kind === "funnel" ? "step" : "page"} first. Then its address shows here, to paste into your payment service.`}</p>`}</div>`;
  }

  // One change in one of the fields above. Gives back what to focus after the editor is drawn again, or "".
  function input(field, { proj, pg, blocks }) {
    const [kind, a, n, c] = field.dataset.px.split(":"), value = field.value;
    const setTo = (holder, key, name) => {
      if (name === "url") { holder.to = "url:" + value.trim(); const hint = document.getElementById(`px-${key.replace(/:/g, "-")}-to-hint`); if (hint) hint.textContent = T.buttonTarget(proj, pg, holder).say; return ""; }
      const chat = value === "whatsapp" ? window.OmniWhatsAppHub?.link?.() || "https://wa.me/" : "";
      if (value === "url" || chat) holder.to = "url:" + chat; else if (value) holder.to = value; else delete holder.to;
      if (chat === "https://wa.me/") window.toast?.("Add your number after wa.me/ with the country code, such as 923001234567.");
      return `[data-px="${key}:${holder.to?.startsWith("url:") ? "url" : "to"}"]`;
    };
    if (kind === "popup" || kind === "bar") {
      const part = pg[kind] ||= cleanPart(kind, { inside: T.shownBlocks(proj, pg).some(b => b.type === "form") ? "form" : "button" });
      if (kind === "popup") shown.pop = pg.id;
      if (a === "to" || a === "url") return setTo(part, kind, a);
      if (a === "on") { part.on = field.checked; return `[data-px="${kind}:on"]`; }
      if (a === "after") { part.after = whole(value, MAX_WAIT); return ""; }
      const had = Boolean(part.cta);
      part[a] = value;
      // The choice of where the button goes appears with its first letter, without losing the place in the text.
      if (a === "cta" && had !== Boolean(value)) return `[data-px="${kind}:cta"]`;
      return ["inside", "when", "place"].includes(a) ? `[data-px="${kind}:${a}"]` : "";
    }
    const b = blocks[Number(a)];
    if (!b) return null;
    if (kind === "flow") {
      if (value) b.flow = value; else delete b.flow;
      if (value === "quiz" && !(b.results?.length > 1)) b.results = [{ title: "", text: "", from: 0 }, { title: "", text: "", from: Math.max(1, Math.ceil((range(b).low + range(b).high) / 2)) }];
      shown.at.delete(String(b.id));
      return `[data-px="flow:${a}"]`;
    }
    if (kind === "points") {
      const f = b.fields?.[Number(n)];
      if (!f) return null;
      f.points = (f.options || []).map((o, i) => i === Number(c) ? whole(value, MAX_POINTS) : pointAt(f, i));
      return "";
    }
    if (kind === "result") {
      const r = b.results?.[Number(n)], key = `result:${a}:${n}`;
      if (!r) return null;
      shown.at.set(String(b.id), "r" + Math.max(0, resultsOf(b).indexOf(r)));
      if (c === "to" || c === "url") return setTo(r, key, c);
      if (c === "from") { r.from = whole(value, 1200); return ""; }
      const had = Boolean(r.cta);
      r[c] = value;
      return c === "cta" && had !== Boolean(value) ? `[data-px="${key}:cta"]` : "";
    }
    if (kind === "pay") {
      const x = T.listFor(b)[Number(n)];
      if (!x) return null;
      if (c === "kind") { if (value) x.pay = value; else { delete x.pay; delete x.url; }
        if (value === "whatsapp" && !x.phone) { const saved = /wa\.me\/(\d+)/.exec(window.OmniWhatsAppHub?.link?.() || ""); if (saved) x.phone = "+" + saved[1]; }
        return `[data-px="pay:${a}:${n}:kind"]`; }
      x[c] = value;
      return "";
    }
    return null;
  }
  // Points and ranges follow while the answers are typed. The field being typed in is never redrawn.
  function typed(field, { proj, pg, blocks }) {
    const spot = /^(\d+):(\d+)$/.exec(field.dataset.key === "url" && field.dataset.item || "") || /^pay:(\d+):(\d+):phone$/.exec(field.dataset.px || ""), hint = spot && document.getElementById(field.id + "-hint");
    if (hint) hint.innerHTML = field.dataset.px ? phoneSay(field.value) : `<span class="site-warn">${esc(linkSay(payOf(blocks[spot[1]]?.items?.[spot[2]] || {}), field.value))}</span>`;
    const idx = field.dataset.ffOptions?.split(":")[0] ?? (/^(?:points|result):(\d+)/.exec(field.dataset.px || "") || [])[1], b = blocks[Number(idx)];
    if (idx === undefined || flowOf(b) !== "quiz") return;
    const box = document.getElementById("px-quiz-" + idx);
    if (!box) return;
    if (!box.contains(field)) { box.innerHTML = quizPanel(b, idx, proj, pg); return; }
    const fresh = document.createElement("div");
    fresh.innerHTML = quizPanel(b, idx, proj, pg);
    const now = box.querySelectorAll(".hintline"), next = fresh.querySelectorAll(".hintline");
    if (now.length === next.length) now.forEach((x, i) => { if (!x.id && !x.closest(".site-pic")) x.innerHTML = next[i].innerHTML; });
  }

  const unsaved = () => T.unsaved() && !(window.toast?.("Your last edits are not saved yet. Free up browser storage first."), false);
  function edit(run, focus) {
    if (unsaved() || !T.change(run)) return false;
    T.render();
    const el = focus && pane().querySelector(focus);
    if (el) { T.reveal(el); el.focus({ preventScroll: true }); }
    return true;
  }
  function click(button) {
    const act = button.dataset.pxAct, proj = T.currentProject(), pg = T.currentPage();
    if (act === "use-saved") return openSaved(button);
    if (!proj || !pg) return;
    const blocks = T.getEditableBlocks(proj, pg), [idx, n] = String(button.dataset.at || "").split(":").map(Number), b = blocks[idx];
    if (act === "see") {
      shown.pop = pg.id; T.paintPreview();
      if (!document.getElementById("site-preview-frame")?.getClientRects().length) return;
      return document.getElementById("site-preview-frame").scrollIntoView({ block: "nearest" });
    }
    if (!b) return;
    if (act === "save-block") return void saveBlock(b);
    const id = b.id, hit = () => T.everyBlock(id)?.block;
    if (act === "result-add") return edit(() => { const x = hit(); if (!x || (x.results || []).length >= MAX_RESULTS) return false; x.results = [...(x.results || []), { title: "", text: "", from: Math.min(1200, Math.max(0, ...(x.results || []).map(r => r.from)) + 1) }]; }, `[data-px="result:${idx}:${(b.results || []).length}:title"]`);
    if (act === "result-del") {
      const old = JSON.parse(JSON.stringify(b.results));
      if (edit(() => { const x = hit(); if (!x || x.results.length < 3) return false; x.results.splice(n, 1); }, `[data-px="result:${idx}:${Math.max(0, n - 1)}:title"]`))
        T.toastUndo("Result removed", () => { const x = hit(); if (!x) return false; x.results = old; });
    }
  }
  // Presses inside the preview, which runs no scripts of its own.
  function preview(go) {
    const [act, id, at] = go.split(":");
    if (act === "at") shown.at.set(id, /^r/.test(at) ? at : Number(at));
    if (act === "pop") shown.pop = T.currentPage()?.id || "";
    if (act === "close") shown.pop = "";
    if (act === "edit") { T.showEditTab("page"); const box = document.getElementById("px-" + id); box?.scrollIntoView({ block: "nearest" }); return box?.querySelector("input[type=text],input:not([type]),textarea")?.focus({ preventScroll: true }); }
    T.paintPreview();
  }
  // The open popup would cover the page while its blocks are edited.
  const leaves = tab => { if (!shown.pop || tab === "page") return false; shown.pop = ""; return true; };

  /* ---- The list before publishing ---- */
  function checks(proj, pg, blocks, at, { forms, links, photos }) {
    const name = pg.title || "Untitled", open = blocks.filter(b => !b.hidden), focus = key => `[data-px="${key}"]`, lost = to => to && T.buttonTarget(proj, pg, { to }).broken;
    blocks.forEach((b, i) => {
      if (b.hidden) return;
      if (b.type === "pricing") (b.items || []).forEach((x, n) => {
        const plan = `${name}: the plan ${x.title ? `“${x.title}”` : n + 1}`;
        if (["stripe", "paypal", "link"].includes(x.pay) && !/^https?:/.test(T.safeUrl(x.url))) links.push(at(`${plan} has no payment link yet`, `[data-item="${i}:${n}"][data-key="url"]`, "Add link", b));
        if (x.pay === "bank" && !String(x.bank || "").trim()) links.push(at(`${plan} has no bank or wallet details yet`, focus(`pay:${i}:${n}:bank`), "Add details", b));
        if (x.pay === "whatsapp" && !T.chatLink(x.phone, "")) links.push(at(`${plan} has no working WhatsApp number`, focus(`pay:${i}:${n}:phone`), "Add number", b));
      });
      if (flowOf(b) !== "quiz") return;
      const { high } = range(b), results = b.results || [], empty = results.findIndex(r => !r.title.trim());
      if (!fieldsOf(b).some(f => f.type === "choice")) forms.push(at(`${name}: the quiz has no question with answers to pick from`, `[data-field-add="${i}"]`, "Add a question", b));
      else {
        const far = results.findIndex(r => r.title.trim() && r.from > high), twin = results.findIndex((r, n) => results.some((x, m) => m < n && x.from === r.from));
        if (far >= 0) forms.push(at(`${name}: nobody can reach the result “${results[far].title}”`, focus(`result:${i}:${far}:from`), "Change points", b));
        if (twin >= 0) forms.push(at(`${name}: two quiz results start at the same points`, focus(`result:${i}:${twin}:from`), "Change points", b));
      }
      if (empty >= 0) forms.push(at(`${name}: a quiz result has no name yet`, focus(`result:${i}:${empty}:title`), "Name it", b));
      if (T.formTarget(b.formAction).service === "other") forms.push(at(`${name}: this form service opens its own page, so the quiz result does not show`, `[data-dest="${i}"]`, "Change service", b));
      results.forEach((r, n) => {
        if (r.cta && (lost(r.to) || !r.to && !T.nextStep(proj, pg))) links.push(at(`${name}: “${r.cta}” in a quiz result does not lead anywhere yet`, focus(`result:${i}:${n}:to`), "Choose where it goes", b));
        if (r.image && T.picsMissing.has(r.image)) photos.push(at(`${name}: a quiz picture is no longer in this browser`, focus(`result:${i}:${n}:title`), "Add it again", b));
      });
    });
    const pop = pg.popup, bar = pg.bar;
    if (pop?.on) {
      if (pop.inside === "form" && !open.some(b => b.type === "form")) forms.push(at(`${name}: the popup shows the form of this page, but there is none`, focus("popup:inside"), "Change it"));
      else if (pop.inside === "button" && !pop.title.trim() && !pop.text.trim()) links.push(at(`${name}: the popup is empty`, focus("popup:title"), "Add a title"));
      if (pop.inside === "button" && pop.cta && T.buttonTarget(proj, pg, { to: pop.to }).broken) links.push(at(`${name}: the button in the popup does not lead anywhere yet`, focus("popup:to"), "Choose where it goes"));
      if (pop.when === "button" && bar?.to !== "popup" && !open.some(b => b.to === "popup" || (b.results || []).some(r => r.to === "popup"))) links.push(at(`${name}: no button opens the popup`, focus("popup:when"), "Change when it shows"));
    }
    if (bar?.on) {
      if (!bar.text.trim() && !bar.cta) links.push(at(`${name}: the bar at the ${bar.place} is empty`, focus("bar:text"), "Add text"));
      if (bar.cta && T.buttonTarget(proj, pg, { to: bar.to }).broken) links.push(at(`${name}: the button in the bar does not lead anywhere yet`, focus("bar:to"), "Choose where it goes"));
    }
  }

  // Links to pages follow when a project is copied.
  function repoint(pg, point) {
    [pg.popup, pg.bar, ...[...pg.blocks, ...(pg.ab?.variantB || [])].flatMap(b => b.results || [])].forEach(x => { if (x?.to) x.to = point(x.to); });
  }

  /* ---- Saved blocks ---- */
  function readSaved() {
    let list = [];
    try { list = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { /* an unreadable list counts as empty */ }
    return (Array.isArray(list) ? list : []).filter(x => plain(x) && x.id && plain(x.block)).slice(0, MAX_SAVED)
      .map(x => ({ ...x, id: String(x.id), name: cut(x.name, 120) || "Saved block", block: T.sanitizeSiteBlock(x.block) }));
  }
  function writeSaved(list) {
    try {
      const json = JSON.stringify(list);
      localStorage.setItem(KEY, json);
      window.recordBackupBaselineKey?.(KEY, json);
      return true;
    } catch { window.toast?.("Not saved. Browser storage is unavailable or full."); return false; }
  }
  const labelOf = b => T.BLOCK_LABELS[b.type] || "Block";
  async function saveBlock(b) {
    if (readSaved().length >= MAX_SAVED) return window.toast(`You can keep ${MAX_SAVED} saved blocks. Remove one to save another.`);
    const { tested, hidden, ...block } = JSON.parse(JSON.stringify(b));
    const words = String(b.heading || b.cta || "").split("\n")[0].trim().slice(0, 60);
    const name = await askPrompt("Name for this saved block", words ? labelOf(b) + ": " + words : labelOf(b));
    if (name === null) return;
    const list = readSaved();
    if (list.length >= MAX_SAVED) return window.toast(`You can keep ${MAX_SAVED} saved blocks. Remove one to save another.`);
    if (writeSaved([{ id: T.uid("sb"), name: cut(String(name).trim(), 120) || labelOf(b), at: new Date().toISOString(), block }, ...list])) window.toast("Block saved. Find it under Add a block.");
  }
  // A saved block can come from another project, so a link to one of its pages is dropped.
  function fitTo(block, proj, pg) {
    const [copy] = T.cloneBlocks([block]), fits = to => to === "popup" ? pg.popup?.on === true : !/^page:/.test(to) || proj.pages.some(x => "page:" + x.id === to && x !== pg);
    [copy, ...(copy.results || [])].forEach(x => { if (x.to && !fits(x.to)) delete x.to; });
    return copy;
  }
  function useSaved(id) {
    const hit = readSaved().find(x => x.id === id), proj = T.currentProject(), pg = T.currentPage();
    if (!hit || !proj || !pg || unsaved()) return false;
    if (T.getEditableBlocks(proj, pg).length >= T.MAX_BLOCKS) { window.toast(`This page can hold ${T.MAX_BLOCKS} blocks. Remove a block to add another.`); return false; }
    const block = fitTo(hit.block, proj, pg);
    if (!T.change(() => { T.getEditableBlocks(T.currentProject(), T.currentPage()).push(block); }, "Could not add the block. Browser storage is unavailable or full.")) return false;
    T.showNew(block.id);
    window.toast(hit.name + " added at the end of the page");
    return true;
  }
  function openSaved(opener) {
    const box = document.createElement("dialog");
    box.className = "ff-dialog px-saved";
    box.setAttribute("aria-labelledby", "px-saved-title");
    const draw = focus => {
      const list = readSaved(), proj = T.currentProject();
      box.innerHTML = `<div class="ff-dialog-head"><h2 id="px-saved-title">Saved blocks</h2><button type="button" class="ghost" data-close>Close</button></div>
        <div class="px-saved-list">${list.length ? `<ul>${list.map(x => `<li data-id="${esc(x.id)}"><span class="px-saved-pic" data-pic></span><div><b>${esc(x.name)}</b><small>${esc(labelOf(x.block))}</small>
          <div class="row"><button type="button" class="btn" data-use aria-label="${esc("Use " + x.name)}">Use</button><button type="button" class="ghost" data-rename aria-label="${esc("Rename " + x.name)}">Rename</button><button type="button" class="ghost px-del" data-del aria-label="${esc("Remove " + x.name)}">Remove</button></div></div></li>`).join("")}</ul>`
          : '<div class="empty"><b>No saved blocks yet.</b> Open a block on a page and press the bookmark. It then waits here for every page and project.</div>'}</div>`;
      list.forEach(x => { const row = box.querySelector(`[data-id="${CSS.escape(x.id)}"] [data-pic]`);
        if (row) T.drawDraft(row, { name: proj?.name || "Page", kind: "website", accent: proj?.accent, look: proj?.look, pages: [{ id: "one", title: " ", slug: "one", blocks: [x.block] }] }, "px-" + x.id); });
      if (focus) (box.querySelector(focus) || box.querySelector("[data-use]") || box.querySelector("[data-close]")).focus();
    };
    box.addEventListener("click", async e => {
      if (e.target === box || e.target.closest("[data-close]")) return box.close();
      const id = e.target.closest("[data-id]")?.dataset.id, list = id ? readSaved() : [], at = list.findIndex(x => x.id === id);
      if (at < 0) return;
      const row = `[data-id="${CSS.escape(id)}"] `;
      if (e.target.closest("[data-use]")) { if (useSaved(id)) { opener = null; box.close(); } return; }
      if (e.target.closest("[data-rename]")) {
        const name = await askPrompt("Name of this saved block", list[at].name), now = readSaved(), hit = now.find(x => x.id === id);
        if (name === null || !String(name).trim() || !hit) return;
        hit.name = cut(String(name).trim(), 120);
        if (writeSaved(now)) draw(row + "[data-rename]");
        return;
      }
      if (!e.target.closest("[data-del]")) return;
      const [gone] = list.splice(at, 1);
      if (!writeSaved(list)) return;
      draw("[data-del]");
      window.toast(`“${gone.name}” removed`, () => {
        const now = readSaved();
        if (now.length >= MAX_SAVED || now.some(x => x.id === gone.id)) return false;
        now.splice(Math.min(at, now.length), 0, gone);
        if (!writeSaved(now)) return false;
        if (box.isConnected) draw(row + "[data-use]");
      });
    });
    box.addEventListener("close", () => { box.remove(); if (opener?.isConnected) opener.focus({ preventScroll: true }); });
    document.body.append(box);
    draw();
    box.showModal();
  }
  const savedCount = () => readSaved().length;

  window.OmniPageExtras = {
    connect: tools => { T = tools; },
    cleanPage, cleanForm, cleanPoints, cleanItem, order, reserved, pointsOf, keepPoints, serverQuiz, form, pageParts, popupReady, headFor,
    script: html => NEEDS.test(html), styled: html => STYLED.test(html), pageRun, payButton, paysItself,
    pagePanel, formPanel, payFields, payBack, input, typed, click, preview, leaves, checks, repoint, savedCount, readSaved
  };
})();
