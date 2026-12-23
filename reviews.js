/* Contacts > Reviews: where people can review you, asking customers, a QR card, reviews you keep, and using them.
   sm-reviews = {places, ask, card, items, asked:{contact id: day}}. Nothing is sent from here: the person sends each message from
   their own app and then says so. Rules that this file keeps: every customer is in the list, people who opted out never are,
   a message with a gift or a wish for a good review cannot be used, and only a review with permission can be shown. */
(function () {
  "use strict";
  const KEY = "sm-reviews", GAP_DAYS = 90, MAX_ITEMS = 1000, PIC_LETTERS = 600, DAY = 864e5;
  const PLACES = { google: "Google", facebook: "Facebook", trustpilot: "Trustpilot", own: "My own page", other: "Another place" };
  const SOURCES = { ...PLACES, whatsapp: "WhatsApp", email: "E-mail", other: "Told me in person" };
  const TEXTS = {
    en: { label: "English", us: "us", text: "Hi {name}, thank you for choosing {business}. Could you tell other people how it went? Good or bad, your honest words help. It takes one minute: {link}" },
    ur: { label: "Urdu", us: "ہم", text: "السلام علیکم {name}، {business} پر اعتماد کرنے کا شکریہ۔ کیا آپ دوسروں کو بتا سکتے ہیں کہ کام کیسا رہا؟ اچھا ہو یا برا، آپ کی سچی رائے کام آتی ہے۔ ایک منٹ لگے گا: {link}" },
    ro: { label: "Roman Urdu", us: "hum", text: "Assalam o alaikum {name}, {business} par bharosa karne ka shukria. Kya aap doosron ko bata sakte hain ke kaam kaisa raha? Acha ho ya bura, aap ki sachi rai kaam aati hai. Aik minute lagega: {link}" }
  };
  const MAY_I = "Thank you for your kind words. May we show them on our page and in a post, with your name? A yes or a no is fine.";
  const isObj = v => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const letters = v => [...String(v ?? "")];
  const line = (v, max) => letters(String(v ?? "").replace(/\s+/g, " ").trim()).slice(0, max).join("");
  const block = (v, max) => letters(String(v ?? "").replace(/\r\n?/g, "\n").replace(/[^\S\n]+/g, " ").replace(/\n{3,}/g, "\n\n").trim()).slice(0, max).join("");
  const isDay = v => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && Number.isFinite(Date.parse(v));
  const okId = v => typeof v === "string" && /^[\w-]{1,64}$/.test(v);
  const web = v => { try { const u = new URL(String(v ?? "").trim()); return /^https?:$/.test(u.protocol) && !u.username && !u.password && u.href.length <= 1500 ? u.href : ""; } catch { return ""; } };
  const today = () => karachiDate();
  const newId = kind => kind + "-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const $ = id => document.getElementById(id);
  const dayText = iso => isDay(iso) ? new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC", ...(iso.slice(0, 4) === today().slice(0, 4) ? {} : { year: "numeric" }) }) : "";

  /* ---------- saved data ---------- */
  function cleanItem(v) {
    if (!isObj(v) || !okId(v.id)) return null;
    const text = block(v.text, 3000), stars = Math.round(Number(v.stars));
    if (!text && !(stars >= 1 && stars <= 5)) return null;
    return { id: v.id, name: line(v.name, 120), stars: stars >= 1 && stars <= 5 ? stars : 0, text, source: Object.hasOwn(SOURCES, v.source) ? v.source : "other", url: web(v.url), date: isDay(v.date) ? v.date : "", allowed: v.allowed === true,
      used: { ...(isDay(v.used?.post) ? { post: v.used.post } : {}), ...(isDay(v.used?.page) ? { page: v.used.page } : {}) } };
  }
  function clean(v) {
    if (!isObj(v)) return null;
    const list = x => Array.isArray(x) ? x : [], seen = new Set(), once = x => x && !seen.has(x.id) && seen.add(x.id);
    const places = list(v.places).slice(0, 20).map(p => isObj(p) && okId(p.id) && web(p.url) ? { id: p.id, kind: Object.hasOwn(PLACES, p.kind) ? p.kind : "other", name: line(p.name, 80), url: web(p.url) } : null).filter(once);
    const asked = Object.fromEntries(Object.entries(isObj(v.asked) ? v.asked : {}).filter(([id, day]) => id.length <= 120 && !["__proto__", "constructor", "prototype"].includes(id) && isDay(day)).slice(-5000));
    return { v: 1, places, ask: { text: block(v.ask?.text, 1000), place: okId(v.ask?.place) ? v.ask.place : "" }, card: { title: line(v.card?.title, 80), line: line(v.card?.line, 160), place: okId(v.card?.place) ? v.card.place : "" },
      items: list(v.items).slice(0, MAX_ITEMS).map(cleanItem).filter(once), asked };
  }
  const read = () => clean(store.get(KEY, null)) || clean({});
  function save(edit) {
    const d = read(); edit(d); const next = clean(d);
    if (!store.set(KEY, next)) { toast("Not saved. This browser has no room left, or does not allow saving."); return false; }
    window.recordBackupBaselineKey?.(KEY, JSON.stringify(next));
    return true;
  }
  const placeName = p => p.name || PLACES[p.kind];
  const placeFor = (d, id) => d.places.find(p => p.id === id) || d.places[0] || null;
  const business = () => window.OmniBrand?.get().name || "";

  /* ---------- who can be asked ---------- */
  const digits = v => String(v || "").replace(/\D/g, "").replace(/^0+/, ""), mail = v => String(v || "").trim().toLowerCase();
  /* Everyone who said no in any part of the app: the contact, another contact with the same number or address, a WhatsApp chat, a brand not to contact. */
  function people() {
    const rows = store.get("sm-contacts", []), all = (Array.isArray(rows) ? rows : []).filter(c => isObj(c) && c.id !== undefined), no = c => c.optedOut === true || c.stage === "opted_out";
    const tail = v => digits(v).slice(-9), phones = new Set(), mails = new Set(), ids = new Set();
    all.filter(no).forEach(c => { if (digits(c.phone).length >= 7) phones.add(tail(c.phone)); if (mail(c.email)) mails.add(mail(c.email)); });
    let chats = []; try { chats = window.OmniWhatsAppInbox?.threads?.() || []; } catch { /* the chats are not open yet */ }
    if (!chats.length) { const raw = store.get("sm-wa-local-threads", []); chats = Array.isArray(raw) ? raw.filter(isObj) : []; }
    chats.filter(t => t.optedOut === true).forEach(t => { if (t.contactId) ids.add(String(t.contactId)); if (digits(t.phone).length >= 7) phones.add(tail(t.phone)); });
    return all.filter(c => !no(c) && !ids.has(String(c.id)) && !(digits(c.phone).length >= 7 && phones.has(tail(c.phone))) && !mails.has(mail(c.email)) && !(typeof outStopped === "function" && c.name && outStopped(c.name)))
      .map(c => ({ id: String(c.id), name: line(c.name || c.handle || c.email || c.phone, 120) || "Contact", phone: String(c.phone || ""), email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(c.email || "").trim()) ? String(c.email).trim() : "", customer: c.stage === "customer" }));
  }
  const askedLately = (d, id) => isDay(d.asked[id]) && Date.parse(today()) - Date.parse(d.asked[id]) < GAP_DAYS * DAY;
  /* Customers who were not asked in the last 90 days. "all" adds the other contacts. Good and bad experiences are not known here, on purpose. */
  function candidates(all = false, d = read()) { return people().filter(c => (all || c.customer) && !askedLately(d, c.id)); }

  /* What is wrong with a text. stop: it cannot be used. */
  function rules(text) {
    const t = String(text || ""), out = [];
    if (/\b(gifts?|discounts?|coupons?|vouchers?|rewards?|prizes?|cash ?back|giveaway|lucky draw|tohfa|riayat|muft|inaam)\b|\bfree (?!to\b)[a-z]+|\d\s?%|تحفہ|تحفے|رعایت|ڈسکاؤنٹ|مفت|انعام|کوپن/i.test(t)) out.push({ stop: true, text: "Take out the gift, discount or prize. Google does not allow anything in return for a review." });
    if (/\b(five|5)[\s-]*stars?\b|\b(good|great|positive|nice|excellent|best|achi|acha|achha)\s+(reviews?|ratings?|feedback|words|rai)\b|پانچ ستار|۵ ستار|5 ستار|اچھی رائے|اچھا ریویو/i.test(t)) out.push({ stop: true, text: "Ask for honest words, not for a good review." });
    if (/\bif you(?:'re| are| were|r)? (?:happy|satisfied|pleased)|\bif you (?:really )?(?:liked|loved|enjoyed|like|love)\b|\bagar aap (?:khush|mutmain)|اگر آپ (?:خوش|مطمئن)/i.test(t)) out.push({ stop: true, text: "Ask everyone in the same way. Words such as “if you were happy” pick only some people, and Google does not allow that." });
    if (t.trim() && !t.includes("{link}")) out.push({ stop: false, text: "Put {link} where the address of your review page should be." });
    return out;
  }
  const isRtl = t => { const m = /[A-Za-z\u00C0-\u024F\u0590-\u08FF\uFB1D-\uFEFC]/.exec(String(t || "")); return Boolean(m) && /[\u0590-\u08FF\uFB1D-\uFEFC]/.test(m[0]); };
  function messageFor(d, person) {
    const text = d.ask.text || TEXTS.en.text, lang = isRtl(text) ? "ur" : text === TEXTS.ro.text ? "ro" : "en", place = placeFor(d, d.ask.place);
    return text.replaceAll("{name}", person.name).replaceAll("{business}", business() || TEXTS[lang].us).replaceAll("{link}", place ? place.url : "");
  }

  /* ---------- QR code: bytes, error level M, up to version 13. The maker is in qr.js. ---------- */
  const qrCells = words => window.OmniQR ? OmniQR.cells(words) : null; // qr.js

  /* ---------- pictures ---------- */
  const shorten = (text, max = PIC_LETTERS) => { const all = letters(text); if (all.length <= max) return text; const part = all.slice(0, max).join(""), gap = part.lastIndexOf(" "); return part.slice(0, gap > part.length * .7 ? gap : undefined).replace(/[\s,;:،؛]+$/, "") + "…"; };
  /* Lines that fit in a width. A word that is too long for one line is broken. width(text) gives the size of a text. */
  function wrap(width, text, max) {
    const out = [];
    for (const part of text.split("\n")) {
      let now = "";
      for (let word of part.split(" ").filter(Boolean)) {
        if (now && width(now + " " + word) <= max) { now += " " + word; continue; }
        if (now) out.push(now);
        while (width(word) > max) { const all = letters(word); let n = all.length - 1; while (n > 1 && width(all.slice(0, n).join("")) > max) n--; out.push(all.slice(0, n).join("")); word = all.slice(n).join(""); }
        now = word;
      }
      out.push(now);
    }
    while (out.length && !out[out.length - 1]) out.pop();
    return out;
  }
  /* The largest type size at which the whole text fits in the box. widthAt(size, text) measures. */
  function fit(widthAt, text, w, h, { max = 84, min = 26, lead = 1.3 } = {}) {
    let size = max, lines = [];
    for (; size >= min; size -= 2) { lines = wrap(t => widthAt(size, t), text, w); if (lines.length * size * lead <= h) return { size, lines, lead, cut: false }; }
    const room = Math.max(1, Math.floor(h / (min * lead))); lines = lines.slice(0, room); lines[room - 1] = lines[room - 1].replace(/\s*\S*$/, "") + "…";
    return { size: min, lines, lead, cut: true };
  }
  const loadPic = async src => { const img = new Image(); img.src = src; await img.decode(); return img; };
  const canvasOf = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
  const textFont = (kind, size, weight) => { const b = window.OmniBrand, f = b?.get().fonts || {}; return `${weight} ${size}px ${b ? b.face(kind === "head" ? f.head || f.text : f.text) : "sans-serif"}`; };
  function star(ctx, x, y, r) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * .42 : r; ctx.lineTo(x + d * Math.cos(a), y + d * Math.sin(a)); } ctx.closePath(); ctx.fill(); }
  /* The logo with a plate behind it when it would not be seen. at: 0 start, .5 middle, 1 end. Gives back its height, or 0 without a logo. */
  async function drawLogo(ctx, bg, x, y, maxW, maxH, at) {
    const l = window.OmniBrand?.logoFor(bg); if (!l) return 0;
    const img = await loadPic(l.src), pad = l.plate ? 20 : 0, k = Math.min((maxW - pad * 2) / l.w, (maxH - pad * 2) / l.h), w = l.w * k, h = l.h * k, left = x + (maxW - w - pad * 2) * at;
    if (l.plate) { ctx.fillStyle = l.plate; ctx.beginPath(); ctx.roundRect(left, y, w + pad * 2, h + pad * 2, 16); ctx.fill(); }
    ctx.imageSmoothingQuality = "high"; ctx.drawImage(img, left + pad, y + pad, w, h); return h + pad * 2;
  }
  const shownName = (name, how) => how === "none" ? "" : how === "first" ? name.split(" ")[0] : name;
  /* 1080 x 1350, the tall size of Instagram. */
  async function reviewPicture(item, { look = "brand", who = "full", stars = true } = {}) {
    if (!item.allowed) throw new Error("no permission");
    const W = 1080, H = 1350, edge = 96, c = canvasOf(W, H), ctx = c.getContext("2d"), B = window.OmniBrand, colors = B?.get().colors || [], main = colors[0] || "#6d28d9";
    const bg = look === "light" ? "#ffffff" : look === "dark" ? "#17171a" : main, ink = B ? B.inkOn(bg) : "#111113", extra = [look === "brand" ? colors[1] : main, colors[1], ink].find(x => x && (!B || B.contrast(x, bg) >= 2.5)) || ink;
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const said = shorten(item.text), rtl = isRtl(said || item.name), side = rtl ? W - edge : edge, withStars = stars && item.stars > 0, name = shownName(item.name, who), from = ["google", "facebook", "trustpilot"].includes(item.source) ? "Review on " + PLACES[item.source] : "";
    const foot = B?.logoFor(bg) || business() ? 120 : 0, top = withStars ? 56 + 48 : 0, end = (name ? 62 : 0) + (from ? 46 : 0) + (name || from ? 44 : 0), room = H - edge * 2 - foot - (foot ? 48 : 0);
    const widthAt = (size, t) => { ctx.font = textFont("head", size, 600); return ctx.measureText(t).width; };
    ctx.direction = rtl ? "rtl" : "ltr"; ctx.textAlign = rtl ? "right" : "left"; ctx.textBaseline = "alphabetic";
    const t = said ? fit(widthAt, "“" + said + "”", W - edge * 2, room - top - end, { max: 84, min: 28, lead: rtl ? 1.7 : 1.28 }) : { size: 0, lines: [], lead: 1 };
    const tall = top + t.lines.length * t.size * t.lead + end; let y = edge + Math.max(0, (room - tall) / 2);
    if (withStars) { for (let i = 0; i < 5; i++) { ctx.fillStyle = extra; ctx.globalAlpha = i < item.stars ? 1 : .28; star(ctx, side + (rtl ? -1 : 1) * (28 + i * 68), y + 28, 28); } ctx.globalAlpha = 1; y += top; }
    ctx.fillStyle = ink; ctx.font = textFont("head", t.size || 40, 600);
    for (const l of t.lines) { ctx.fillText(l, side, y + t.size * (t.lead / 2 + .34)); y += t.size * t.lead; }
    if (name || from) y += 44;
    if (name) { ctx.font = textFont("text", 38, 650); ctx.fillText(wrap(x => ctx.measureText(x).width, name, W - edge * 2)[0], side, y + 38); y += 62; }
    if (from) { ctx.globalAlpha = .82; ctx.font = textFont("text", 28, 400); ctx.fillText(from, side, y + 24); ctx.globalAlpha = 1; }
    const has = !foot ? 0 : await drawLogo(ctx, bg, edge, H - edge - foot, 420, foot, rtl ? 1 : 0).catch(() => 0);
    if (has === 0 && business()) { ctx.globalAlpha = .9; ctx.font = textFont("text", 32, 600); ctx.fillText(wrap(x => ctx.measureText(x).width, business(), W - edge * 2)[0], side, H - edge); ctx.globalAlpha = 1; }
    return { canvas: c, cut: t.cut || said !== item.text };
  }
  /* A6 for the printer: 1240 x 1748 */
  async function cardPicture(place, title, words) {
    const cells = qrCells(place.url); if (!cells) return null;
    const W = 1240, H = 1748, edge = 110, c = canvasOf(W, H), ctx = c.getContext("2d"), ink = "#171717";
    ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H); ctx.fillStyle = ink; ctx.textAlign = "center"; ctx.textBaseline = "alphabetic";
    const say = (text, kind, weight, y, h, max, min) => { ctx.direction = isRtl(text) ? "rtl" : "ltr"; const t = fit((size, x) => { ctx.font = textFont(kind, size, weight); return ctx.measureText(x).width; }, text, W - edge * 2, h, { max, min, lead: isRtl(text) ? 1.7 : 1.2 }); ctx.font = textFont(kind, t.size, weight); for (const l of t.lines) { ctx.fillText(l, W / 2, y + t.size * (t.lead / 2 + .34)); y += t.size * t.lead; } return y; };
    let y = edge; const logo = await drawLogo(ctx, "#ffffff", edge, y, W - edge * 2, 170, .5).catch(() => 0); ctx.fillStyle = ink;
    if (logo) y += logo + 60; else if (business()) y = say(business(), "text", 650, y, 120, 56, 36) + 50;
    y = say(title, "head", 700, y, 270, 112, 52) + 24; ctx.fillStyle = "#45454c"; y = say(words, "text", 400, y, 170, 50, 32); ctx.fillStyle = "#111111";
    const n = cells.length, foot = 110, dot = Math.floor(Math.min(H - edge - foot - y - 50, W - edge * 2) / n), size = n * dot, left = Math.round((W - size) / 2), at = Math.round(y + 50 + Math.max(0, (H - edge - foot - y - 50 - size) / 2));
    cells.forEach((row, r) => row.forEach((on, k) => { if (on) ctx.fillRect(left + k * dot, at + r * dot, dot, dot); }));
    ctx.fillStyle = "#45454c"; let host = ""; try { host = new URL(place.url).hostname.replace(/^www\./, ""); } catch { /* checked before */ }
    say(host, "text", 400, H - edge - 60, 60, 36, 26);
    return c;
  }
  /* A smaller drawing for the screen: a browser makes text rough when it shrinks a big canvas by itself. */
  function preview(view, big) { const w = Math.min(big.width, Math.round((view.clientWidth || 280) * 2)); view.width = w; view.height = Math.round(big.height * w / big.width); const ctx = view.getContext("2d"); ctx.imageSmoothingQuality = "high"; ctx.drawImage(big, 0, 0, view.width, view.height); }
  const toBlob = (c, type = "image/jpeg") => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error("no picture")), type, .92));
  function download(blob, name) { const a = document.createElement("a"), url = URL.createObjectURL(blob); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 20000); }
  const fileName = (words, end) => (line(words, 60).replace(/[\\/:*?"<>|]/g, "-") || "picture") + end;

  /* ---------- reviews on a site page ---------- */
  const SAMPLE = /^Paste a real client quote here/;
  const liveBlocks = (proj, pg) => proj.kind === "funnel" && pg.ab?.active === "B" && Array.isArray(pg.ab.variantB) ? pg.ab.variantB : pg.blocks;
  const siteList = () => { const list = window.OmniSites?.load?.(); return Array.isArray(list) ? JSON.parse(JSON.stringify(list)) : []; };
  function saveSites(list) {
    if ($("site-form-review")?.dataset.unsaved) { toast("Save or copy your open changes in Sites first."); return false; }
    if (!store.set("sm-sites", list)) { toast("Not saved. This browser has no room left, or does not allow saving."); return false; }
    window.recordBackupBaselineKey?.("sm-sites", JSON.stringify(list)); window.OmniSites.load(); window.OmniSites.render(); return true;
  }
  /* Adds reviews to the first Testimonials block of a page, or makes that block. Returns how many were added. A review without permission is left out. */
  function putOnPage(proj, pageId, items, who = "full") {
    const pg = proj.pages.find(p => p.id === pageId), blocks = pg && liveBlocks(proj, pg); if (!Array.isArray(blocks)) return -1;
    let b = blocks.find(x => x.type === "proof" && !x.hidden && Array.isArray(x.items));
    const add = items.filter(x => x.allowed && x.text).map(x => ({ text: letters(x.text).slice(0, 2000).join(""), name: shownName(x.name, who) || "Customer", role: ["google", "facebook", "trustpilot"].includes(x.source) ? "Review on " + PLACES[x.source] : "" }));
    if (!b) {
      if (blocks.length >= 60 || !add.length) return add.length ? -1 : 0;
      b = { id: newId("b"), type: "proof", heading: "What clients say", body: "", items: [] };
      const at = blocks.findIndex(x => ["form", "cta"].includes(x.type)); blocks.splice(at < 0 ? blocks.length : at, 0, b);
    }
    b.items = b.items.filter(x => !SAMPLE.test(x.text || ""));
    const fresh = add.filter(x => !b.items.some(y => y.text === x.text)).slice(0, Math.max(0, 24 - b.items.length)); b.items.push(...fresh);
    return fresh.length;
  }
  /* Takes the words of a review off every page. Changes the list and returns the number of pages. */
  function takeOff(list, text) {
    let pages = 0; const words = letters(text).slice(0, 2000).join(""); if (!words) return 0;
    for (const proj of list) for (const pg of proj.pages || []) {
      let hit = false;
      for (const [host, key] of [[pg, "blocks"], [pg.ab || {}, "variantB"]]) if (Array.isArray(host[key])) host[key] = host[key].filter(b => {
        if (b.type !== "proof" || !Array.isArray(b.items)) return true;
        const kept = b.items.filter(x => x.text !== words); if (kept.length === b.items.length) return true;
        hit = true; b.items = kept; return kept.length > 0;
      });
      if (hit) pages++;
    }
    return pages;
  }
  function removeFromPages(text) { const list = siteList(), n = takeOff(list, text); return n && saveSites(list) ? n : 0; }

  /* ---------- the page ---------- */
  let tab = "", every = false, showAll = 0, sending = null, search = "";
  const starsHtml = n => `<span class="rw-stars" role="img" aria-label="${n} of 5 stars">${[1, 2, 3, 4, 5].map(i => `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"${i <= n ? "" : ' class="off"'}><path d="m12 2.6 2.900 5.900 6.500.950-4.700 4.600 1.100 6.450L12 17.450 6.200 20.500l1.100-6.450-4.700-4.600 6.500-.950z"/></svg>`).join("")}</span>`;
  const empty = (title, words, button = "") => `<div class="empty"><b>${title}</b> ${words}${button ? `<div class="emptyact">${button}</div>` : ""}</div>`;
  const page = () => $("rw-page");

  function paintKept(d) {
    const rows = d.items, shown = rows.slice(0, 30 + showAll), may = rows.filter(x => x.allowed).length, rated = rows.filter(x => x.stars);
    if (!rows.length) return empty("No reviews saved yet.", "Paste one you got on Google, on WhatsApp or in person. Then use it in a post or on a page.");
    return `<p class="rw-line">${plural(rows.length, "review", "reviews")}, ${may} with permission${rated.length ? ". Average " + (rated.reduce((a, x) => a + x.stars, 0) / rated.length).toFixed(1) + " of 5" : ""}</p>
      <div class="v-rows rw-rows">${shown.map(x => `<article class="v-row rw-item" data-id="${esc(x.id)}" aria-label="Review${x.name ? " by " + esc(x.name) : ""}"><div class="v-row-main">
        <div class="rw-top"><span class="v-title" dir="auto">${esc(x.name || "No name")}</span>${x.stars ? starsHtml(x.stars) : ""}<span class="v-status ${x.allowed ? "posted" : "draft"}">${x.allowed ? "May be shown" : "No permission yet"}</span></div>
        ${x.text ? `<p class="rw-text" dir="auto">${esc(x.text)}</p>` : ""}
        <div class="v-meta">${[SOURCES[x.source], x.date ? dayText(x.date) : "", x.used.post ? "In a post on " + dayText(x.used.post) : "", x.used.page ? "On a page since " + dayText(x.used.page) : ""].filter(Boolean).map(esc).join(", ")}</div></div>
        <div class="acts">${x.allowed ? `<button type="button" class="ghost small" data-rw="post">Make a post</button>${x.text ? '<button type="button" class="ghost small" data-rw="page">Show on a page</button>' : ""}` : '<button type="button" class="ghost small" data-rw="may">Copy a question to ask</button>'}<button type="button" class="ghost small" data-rw="edit" aria-label="Edit the review${x.name ? " by " + esc(x.name) : ""}">Edit</button></div></article>`).join("")}</div>
      ${rows.length > shown.length ? `<button type="button" class="ghost" data-rw="more">Show ${Math.min(30, rows.length - shown.length)} more</button>` : ""}`;
  }
  function askRow(c, blocked) {
    if (sending && sending.id === c.id) return `<div class="v-row rw-person is-open" data-id="${esc(c.id)}"><div class="v-row-main"><span class="v-title" dir="auto">${esc(c.name)}</span><span class="v-meta">${{ whatsapp: "The message is ready in WhatsApp. Press send there.", email: "The message is ready in your e-mail app. Press send there.", copy: "The message is copied. Paste it in a chat and send it." }[sending.way]} Did you send it?</span></div>
      <div class="acts"><button type="button" class="ghost small" data-rw="sent">Yes, I asked</button><button type="button" class="ghost small" data-rw="notsent">Not yet</button></div></div>`;
    const wa = c.phone && window.OmniWhatsAppHub?.chatLink?.(c.phone, "x"), off = blocked ? " disabled" : "";
    return `<div class="v-row rw-person" data-id="${esc(c.id)}"><div class="v-row-main"><span class="v-title" dir="auto">${esc(c.name)}</span><span class="v-meta">${esc(c.phone || c.email || "No number or e-mail saved")}</span></div>
      <div class="acts">${wa ? `<button type="button" class="ghost small" data-rw="whatsapp"${off}>WhatsApp</button>` : ""}${c.email ? `<button type="button" class="ghost small" data-rw="email"${off}>E-mail</button>` : ""}<button type="button" class="ghost small" data-rw="copy"${off} aria-label="Copy the message for ${esc(c.name)}">Copy</button></div></div>`;
  }
  const askList = d => {
    const q = search.trim().toLowerCase(), list = candidates(every, d).filter(c => !q || (c.name + " " + c.phone + " " + c.email).toLowerCase().includes(q)), blocked = !d.places.length || rules(d.ask.text || TEXTS.en.text).some(r => r.stop);
    const max = 40 + showAll;
    return list.length ? `<div class="v-rows rw-rows">${list.slice(0, max).map(c => askRow(c, blocked)).join("")}</div>${list.length > max ? `<button type="button" class="ghost" data-rw="more">Show ${Math.min(40, list.length - max)} more</button>` : ""}`
      : q ? empty("Nobody found.", "Try another name, number or e-mail.")
      : every ? empty("Nobody left to ask.", "Everyone here was asked in the last 90 days or opted out.")
      : empty("No customers to ask now.", "People with the stage Customer show up here, 90 days after you last asked them.", '<button type="button" class="ghost" data-rw="every">Show all contacts</button>');
  };
  function paintAsk(d) {
    if (!d.places.length) return empty("Where can people review you?", "Add your Google, Facebook or Trustpilot address first. Then every message gets the right link.", '<button type="button" class="btn" data-rw="add-place">Add a place</button>');
    const text = d.ask.text || TEXTS.en.text, lately = people().filter(c => askedLately(d, c.id)).sort((a, b) => d.asked[b.id].localeCompare(d.asked[a.id]));
    return `<div class="v-split rw-split"><div class="rw-main"><div class="rw-bar"><div class="seg" role="group" aria-label="Who to show"><button type="button" class="chipbtn" data-rw="customers" aria-pressed="${!every}">Customers</button><button type="button" class="chipbtn" data-rw="every" aria-pressed="${every}">All contacts</button></div><input type="search" id="rw-search" placeholder="Search people" aria-label="Search people" value="${esc(search)}"></div>
        <div id="rw-people">${askList(d)}</div>
        ${lately.length ? `<details class="rw-lately"><summary>Asked in the last 90 days (${lately.length})</summary><div class="v-rows rw-rows">${lately.map(c => `<div class="v-row" data-id="${esc(c.id)}"><div class="v-row-main"><span class="v-title" dir="auto">${esc(c.name)}</span><span class="v-meta">Asked on ${dayText(d.asked[c.id])}</span></div><div class="acts"><button type="button" class="ghost small" data-rw="unask" aria-label="Take back the note for ${esc(c.name)}">Not asked</button></div></div>`).join("")}</div></details>` : ""}</div>
      <div class="v-side rw-side"><div class="v-sheet v-pad"><h2 class="rw-h">Your message</h2>
        <div class="rw-langs" role="group" aria-label="Start from a ready text">${Object.entries(TEXTS).map(([k, x]) => `<button type="button" class="chipbtn" data-rw="text" data-lang="${k}" aria-pressed="${text === x.text}">${x.label}</button>`).join("")}</div>
        <label class="flabel" for="rw-text">Text</label><textarea id="rw-text" rows="7" maxlength="1000" dir="auto">${esc(text)}</textarea>
        <p class="hintline">{name}, {business} and {link} are filled in for each person.</p><p class="rw-warn" id="rw-warn" role="status">${rules(text).map(r => esc(r.text)).join(" ")}</p>
        ${d.places.length > 1 ? `<label class="flabel" for="rw-place">Link to</label><select id="rw-place">${d.places.map(p => `<option value="${esc(p.id)}"${p === placeFor(d, d.ask.place) ? " selected" : ""}>${esc(placeName(p))}</option>`).join("")}</select>` : ""}</div>
        <ul class="rw-rules"><li>You press send yourself, in your own app. OmniSocial sends nothing.</li><li>Ask everyone, not only happy customers.</li><li>Never give a gift or a discount for a review.</li></ul><p class="hintline">Google forbids choosing people and paying for reviews. It can remove your reviews for that.</p></div></div>`;
  }
  function paintWhere(d) {
    const p = placeFor(d, d.card.place);
    return `${d.places.length ? `<div class="v-rows rw-rows">${d.places.map(x => `<div class="v-row" data-id="${esc(x.id)}"><div class="v-row-main"><span class="v-title" dir="auto">${esc(placeName(x))}</span><span class="v-meta">${esc(x.url.replace(/^https?:\/\/(www\.)?/, "").slice(0, 90))}</span></div>
        <div class="acts"><a class="ghost small" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">Open</a><button type="button" class="ghost small" data-rw="copy-link">Copy link</button><button type="button" class="ghost small" data-rw="edit-place" aria-label="Edit ${esc(placeName(x))}">Edit</button></div></div>`).join("")}</div>`
      : empty("Where can people review you?", "Add your Google, Facebook or Trustpilot address. Your messages and the QR card use it.", '<button type="button" class="btn" data-rw="add-place">Add a place</button>')}
      <div class="rw-notes"><p>You can also ask on a page of your own. <button type="button" class="ghost small" data-rw="own-page">Make a “Tell us how it went” page</button></p><p class="hintline">OmniSocial cannot read or answer your Google reviews by itself yet. That needs access from Google. Until then, paste the ones you want to keep under Saved.</p></div>
      ${p ? `<section class="v-sheet v-pad rw-card" aria-labelledby="rw-card-t"><div class="rw-card-pic"><canvas id="rw-card" role="img" aria-label="QR card with the text ${esc(d.card.title || "How did it go?")}"></canvas></div>
        <div class="rw-card-set"><h2 class="rw-h" id="rw-card-t">QR card to print</h2><p class="sub">Put it on the counter or in the box. People scan it with the camera of their phone.</p>
        <div><label class="flabel" for="rw-card-title">Title</label><input type="text" id="rw-card-title" maxlength="80" dir="auto" value="${esc(d.card.title)}" placeholder="How did it go?"></div>
        <div><label class="flabel" for="rw-card-line">Line below</label><input type="text" id="rw-card-line" maxlength="160" dir="auto" value="${esc(d.card.line)}" placeholder="Scan and tell us, good or bad."></div>
        ${d.places.length > 1 ? `<div><label class="flabel" for="rw-card-place">Opens</label><select id="rw-card-place">${d.places.map(x => `<option value="${esc(x.id)}"${x === p ? " selected" : ""}>${esc(placeName(x))}</option>`).join("")}</select></div>` : ""}
        <p class="rw-warn" id="rw-card-warn" role="status"></p>
        <div class="row"><button type="button" class="ghost" data-rw="print" data-n="1">Print one, A6</button><button type="button" class="ghost" data-rw="print" data-n="4">Print four on A4</button><button type="button" class="ghost" data-rw="save-card">Save as a picture</button></div></div></section>` : ""}`;
  }
  let cardTurn = 0, cardNow = null;
  async function paintCard() {
    const view = $("rw-card"); if (!view) return;
    const d = read(), mine = ++cardTurn, p = placeFor(d, $("rw-card-place")?.value || d.card.place), title = $("rw-card-title").value.trim() || "How did it go?", words = $("rw-card-line").value.trim() || "Scan and tell us, good or bad.";
    const bad = rules(title + " " + words + " {link}").filter(r => r.stop), c = p && !bad.length ? await cardPicture(p, title, words) : null; if (mine !== cardTurn || !$("rw-card")) return;
    $("rw-card-warn").textContent = bad.length ? bad.map(r => r.text).join(" ") : c ? "" : "This address is too long for a QR code. Use a shorter link.";
    document.querySelectorAll('[data-rw="print"],[data-rw="save-card"]').forEach(b => { b.disabled = !c; });
    cardNow = c; if (c) preview(view, c);
  }
  function paint() {
    const el = page(); if (!el || el.hidden) return;
    const d = read(); if (!tab) tab = d.items.length ? "kept" : d.places.length ? "ask" : "where";
    const held = document.activeElement && el.contains(document.activeElement) ? document.activeElement.id : "", tabs = [["kept", "Saved"], ["ask", "Ask"], ["where", "Places and QR card"]];
    el.innerHTML = `<div class="rw-head"><div class="seg" role="group" aria-label="Reviews">${tabs.map(([k, l]) => `<button type="button" class="chipbtn" data-rw-tab="${k}" aria-pressed="${k === tab}">${l}</button>`).join("")}</div>${tab === "kept" ? '<button type="button" class="btn" data-rw="add">Add a review</button>' : tab === "where" && d.places.length ? '<button type="button" class="btn" data-rw="add-place">Add a place</button>' : ""}</div>${{ kept: paintKept, ask: paintAsk, where: paintWhere }[tab](d)}`;
    if (tab === "where") void paintCard();
    if (held) $(held)?.focus({ preventScroll: true });
  }

  /* ---------- dialogs ---------- */
  function sheet(id, title, html, wide) {
    $(id)?.remove();
    const d = document.createElement("dialog"); d.id = id; d.className = "ask rw-dialog" + (wide ? " is-wide" : ""); d.setAttribute("aria-labelledby", id + "-t");
    d.innerHTML = `<h2 class="sheet-title" id="${id}-t">${title}</h2>${html}`; document.body.append(d);
    d.addEventListener("close", () => d.remove()); d.addEventListener("click", e => { if (e.target === d || e.target.closest("[data-rw-close]")) d.close(); });
    d.showModal(); return d;
  }
  const foot = (ok, extra = "") => `<div class="bd-foot">${extra}<button type="button" class="ghost" data-rw-close>Cancel</button><button type="submit" class="btn">${ok}</button></div>`;
  function editPlace(id) {
    const old = read().places.find(p => p.id === id);
    const d = sheet("rw-place-d", old ? "Edit place" : "Add a place", `<form class="v-form" novalidate><div><label class="flabel" for="rw-p-kind">Where</label><select id="rw-p-kind">${Object.entries(PLACES).map(([k, l]) => `<option value="${k}"${(old?.kind || "google") === k ? " selected" : ""}>${l}</option>`).join("")}</select></div>
      <div><label class="flabel" for="rw-p-url">Address of your review page</label><input id="rw-p-url" type="url" inputmode="url" autocapitalize="off" spellcheck="false" maxlength="1500" placeholder="https://" value="${esc(old?.url || "")}"><p class="hintline" id="rw-p-help"></p><p class="field-error" id="rw-p-err" role="alert"></p></div>
      <div><label class="flabel" for="rw-p-name">Name <span class="rw-soft">(only if you have more than one)</span></label><input id="rw-p-name" type="text" maxlength="80" dir="auto" value="${esc(old?.name || "")}" placeholder="Clifton branch"></div>
      ${foot("Save", old ? '<button type="button" class="ghost danger" data-rw-drop>Remove</button>' : "")}</form>`);
    const help = () => { $("rw-p-help").textContent = { google: "In your Google Business Profile, choose Ask for reviews and copy the link.", facebook: "Open your Facebook page, choose Reviews, and copy the address.", trustpilot: "Copy the address of your page on Trustpilot.", own: "Publish the page in Sites first, then paste its address.", other: "Any page where people can write a review." }[$("rw-p-kind").value]; };
    help(); $("rw-p-kind").addEventListener("change", help); $("rw-p-url").focus();
    d.querySelector("form").addEventListener("submit", e => {
      e.preventDefault(); const raw = $("rw-p-url").value.trim(), url = web(/^[a-z]+:/i.test(raw) || !raw ? raw : "https://" + raw), kind = $("rw-p-kind").value;
      const err = !url || !/\./.test(new URL(url).hostname) ? "Paste the whole address, such as https://g.page/r/your-shop/review" : kind === "google" && !/(^|\.)(google\.[a-z.]+|g\.page|goo\.gl|maps\.app\.goo\.gl)$/.test(new URL(url).hostname) ? "This is not a Google address. Check it, or choose another place above." : read().places.some(p => p.url === url && p.id !== id) ? "This address is already in your list." : "";
      $("rw-p-err").textContent = err; if (err) return $("rw-p-url").focus();
      const row = { id: old?.id || newId("pl"), kind, name: $("rw-p-name").value, url };
      if (!old && read().places.length >= 20) return void ($("rw-p-err").textContent = "You can keep up to 20 places.");
      if (save(x => { const i = x.places.findIndex(p => p.id === row.id); if (i < 0) x.places.push(row); else x.places[i] = row; })) { d.close(); paint(); toast(old ? "Place saved" : "Place added"); }
    });
    d.querySelector("[data-rw-drop]")?.addEventListener("click", () => { const at = read().places.findIndex(p => p.id === id); if (!save(x => { x.places.splice(at, 1); })) return; d.close(); paint(); toast("Place removed", () => { if (save(x => { x.places.splice(at, 0, old); })) paint(); }); });
  }
  function editReview(id) {
    const old = read().items.find(x => x.id === id); let stars = old ? old.stars : 5;
    const d = sheet("rw-item-d", old ? "Edit review" : "Add a review", `<form class="v-form" novalidate><div><label class="flabel" for="rw-i-text">What they wrote</label><textarea id="rw-i-text" rows="6" maxlength="3000" dir="auto" placeholder="Paste their words. Do not change them.">${esc(old?.text || "")}</textarea><p class="field-error" id="rw-i-err" role="alert"></p></div>
      <div><label class="flabel" for="rw-i-name">Name</label><input id="rw-i-name" type="text" maxlength="120" dir="auto" autocomplete="off" value="${esc(old?.name || "")}"></div>
      <div><span class="flabel">Stars</span><div class="seg rw-pick" role="group" aria-label="Stars">${[1, 2, 3, 4, 5, 0].map(n => `<button type="button" class="chipbtn" data-stars="${n}" aria-pressed="${n === stars}"${n ? ` aria-label="${plural(n, "star", "stars")}"` : ""}>${n || "None"}</button>`).join("")}</div></div>
      <div class="rw-two"><div><label class="flabel" for="rw-i-from">Where it came from</label><select id="rw-i-from">${Object.entries(SOURCES).map(([k, l]) => `<option value="${k}"${(old?.source || "google") === k ? " selected" : ""}>${l}</option>`).join("")}</select></div><div><label class="flabel" for="rw-i-date">Day</label><input id="rw-i-date" type="date" max="${today()}" value="${esc(old ? old.date : today())}"></div></div>
      <div><label class="flabel" for="rw-i-url">Link to it <span class="rw-soft">(optional)</span></label><input id="rw-i-url" type="url" inputmode="url" maxlength="1500" placeholder="https://" value="${esc(old?.url || "")}"></div>
      <label class="bd-check"><input type="checkbox" id="rw-i-ok"${old?.allowed ? " checked" : ""}><span>They said I may show this<br><span class="rw-soft">Without a yes the review is kept here and never shown.</span></span></label>
      ${foot("Save", old ? '<button type="button" class="ghost danger" data-rw-drop>Remove</button>' : "")}</form>`);
    $("rw-i-text").focus();
    d.addEventListener("click", e => { const b = e.target.closest("[data-stars]"); if (!b) return; stars = +b.dataset.stars; d.querySelectorAll("[data-stars]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
    d.querySelector("form").addEventListener("submit", e => {
      e.preventDefault(); const link = $("rw-i-url").value.trim();
      const row = cleanItem({ id: old?.id || newId("rv"), name: $("rw-i-name").value, stars, text: $("rw-i-text").value, source: $("rw-i-from").value, url: link, date: $("rw-i-date").value, allowed: $("rw-i-ok").checked, used: old?.used || {} });
      const err = !row ? "Paste their words, or choose the stars they gave." : link && !row.url ? "The link does not look right. Start it with https://" : !old && read().items.length >= MAX_ITEMS ? "You can keep up to " + MAX_ITEMS + " reviews. Remove an old one first." : "";
      $("rw-i-err").textContent = err; if (err) return $("rw-i-text").focus();
      /* Without permission, or with other words, the old text must not stay on a page. */
      const off = old && (!row.allowed || row.text !== old.text) ? removeFromPages(old.text) : 0; if (off) delete row.used.page;
      if (!save(x => { const i = x.items.findIndex(y => y.id === row.id); if (i < 0) x.items.unshift(row); else x.items[i] = row; })) return;
      d.close(); tab = "kept"; paint(); toast(off ? "Saved, and taken off " + plural(off, "page", "pages") + ". Publish " + (off === 1 ? "it" : "them") + " again." : old ? "Review saved" : "Review added");
    });
    d.querySelector("[data-rw-drop]")?.addEventListener("click", async () => {
      const at = read().items.findIndex(x => x.id === id), on = takeOff(siteList(), old.text);
      if (on && !(await askConfirm("This review is on " + plural(on, "page", "pages") + " in Sites. Remove it there too?", { okLabel: "Remove" }))) return;
      if (on && !removeFromPages(old.text)) return; if (!save(x => { x.items.splice(at, 1); })) return;
      d.close(); paint(); toast("Review removed", () => { if (save(x => { x.items.splice(at, 0, { ...old, used: on ? {} : old.used }); })) paint(); });
    });
  }
  function pictureDialog(item) {
    const opt = { look: "brand", who: item.name ? "full" : "none", stars: item.stars > 0 }; let now = null, turn = 0;
    const seg = (key, label, list) => `<div><span class="flabel">${label}</span><div class="seg" role="group" aria-label="${label}">${list.map(([v, l]) => `<button type="button" class="chipbtn" data-opt="${key}" data-v="${v}" aria-pressed="${opt[key] === v}">${l}</button>`).join("")}</div></div>`;
    const d = sheet("rw-post-d", "Make a post", `<form class="rw-post" novalidate><canvas id="rw-pic" role="img" aria-label="Picture with the review"></canvas><div class="rw-post-set">${seg("look", "Colours", [["brand", "Brand"], ["light", "Light"], ["dark", "Dark"]])}${item.name ? seg("who", "Name", [["full", "Full"], ["first", "First name"], ["none", "None"]]) : ""}
      ${item.stars ? '<label class="bd-check"><input type="checkbox" id="rw-with-stars" checked><span>Show the stars</span></label>' : ""}<p class="hintline" id="rw-pic-note" role="status"></p><p class="hintline">Colours, fonts and logo come from Settings, Brand.</p><button type="button" class="ghost" data-rw-save>Save as a picture</button></div>${foot("Use in a post")}</form>`, true);
    const draw = async () => {
      const mine = ++turn; let out; try { out = await reviewPicture(item, opt); } catch (e) { console.error(e); toast("The picture could not be made. Try again."); return d.close(); }
      if (mine !== turn || !d.open) return; now = out.canvas; preview($("rw-pic"), now);
      $("rw-pic-note").textContent = out.cut ? "This review is long, so the picture shows the first part. The post text has all of it." : "";
    };
    d.addEventListener("click", async e => { const b = e.target.closest("[data-opt]"); if (b) { opt[b.dataset.opt] = b.dataset.v; b.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b))); return draw(); } if (e.target.closest("[data-rw-save]") && now) download(await toBlob(now), fileName("Review " + item.name, ".jpg")); });
    $("rw-with-stars")?.addEventListener("change", e => { opt.stars = e.target.checked; draw(); });
    d.querySelector("form").addEventListener("submit", async e => {
      e.preventDefault(); if (!now) return; const blob = await toBlob(now), who = shownName(item.name, opt.who); d.close();
      const still = read().items.find(x => x.id === item.id); if (!still?.allowed) return toast("This review has no permission any more, so it was not used.");
      const text = (item.text ? "“" + sliceChars(item.text, 1500) + "”" : plural(item.stars, "star", "stars") + " of 5") + (who ? "\n\n" + who : "");
      if (!(await useInPost({ text, type: "post" }, "Review added to Write a post. Check it, then add it to the queue"))) return;
      await window.OmniMedia?.addFiles?.([new File([blob], fileName("Review " + (who || item.id), ".jpg"), { type: "image/jpeg" })]);
      save(x => { const r = x.items.find(y => y.id === item.id); if (r) r.used = { ...r.used, post: today() }; });
    });
    void draw();
  }
  function pageDialog(item) {
    const list = siteList().map(p => ({ ...p, pages: (p.pages || []).filter(g => (g.mode || "visual") === "visual") })).filter(p => p.pages.length), may = read().items.filter(x => x.allowed && x.text);
    if (!list.length) { const d = sheet("rw-page-d", "Make a page first", `<p class="sub">You have no site or funnel yet. Make one in Sites, then add your reviews to it.</p><div class="bd-foot"><button type="button" class="ghost" data-rw-close>Cancel</button><button type="button" class="btn" data-go>Open Sites</button></div>`); d.querySelector("[data-go]").addEventListener("click", () => { d.close(); openSection("sites"); }); return; }
    const d = sheet("rw-page-d", "Show on a page", `<form class="v-form" novalidate><div><label class="flabel" for="rw-g-page">Page</label><select id="rw-g-page">${list.map((p, i) => `<optgroup label="${esc(p.name)}">${p.pages.map(g => `<option value="${i}|${esc(g.id)}">${esc(g.title || "Page")}</option>`).join("")}</optgroup>`).join("")}</select></div>
      <fieldset class="rw-checks"><legend class="flabel">Reviews</legend>${may.map(x => `<label class="bd-check"><input type="checkbox" value="${esc(x.id)}"${x.id === item.id ? " checked" : ""}><span dir="auto"><b>${esc(x.name || "No name")}</b> ${esc(letters(x.text).slice(0, 90).join(""))}${letters(x.text).length > 90 ? "…" : ""}</span></label>`).join("")}</fieldset>
      <div><span class="flabel">Name</span><div class="seg" role="group" aria-label="Name"><button type="button" class="chipbtn" data-who="full" aria-pressed="true">Full</button><button type="button" class="chipbtn" data-who="first" aria-pressed="false">First name</button></div></div>
      <p class="hintline">They go into the Testimonials part of the page. Only reviews with permission are in this list.</p>${foot("Add to the page")}</form>`);
    let who = "full"; d.addEventListener("click", e => { const b = e.target.closest("[data-who]"); if (b) { who = b.dataset.who; d.querySelectorAll("[data-who]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); } });
    d.querySelector("form").addEventListener("submit", e => {
      e.preventDefault(); const [i, pageId] = $("rw-g-page").value.split("|"), ids = [...d.querySelectorAll(".rw-checks input:checked")].map(x => x.value); if (!ids.length) return toast("Choose a review first.");
      const items = read().items.filter(x => ids.includes(x.id) && x.allowed), before = siteList(), sites = siteList(), proj = sites.find(p => p.id === list[+i].id), n = proj ? putOnPage(proj, pageId, items, who) : -1;
      if (n < 0) return toast("This page is full or was removed. Choose another one."); if (!n) return toast("These reviews are already on that page, or it is full.");
      if (!saveSites(sites)) return; const old = read().items;
      save(x => { x.items.forEach(r => { if (ids.includes(r.id)) r.used = { ...r.used, page: today() }; }); }); d.close(); paint();
      toast(plural(n, "review", "reviews") + " added. Publish the page again to show " + (n === 1 ? "it." : "them."), () => { if (saveSites(before) && save(x => { x.items = old; })) paint(); });
    });
  }
  function makeOwnPage() {
    const b = (type, more) => ({ id: newId("b"), type, ...more }), made = window.OmniSites?.addProject?.({ name: "Tell us how it went", kind: "website", pages: [{ id: newId("pg"), title: "Tell us how it went", slug: "review", seoDesc: "Tell us how it went, good or bad.", mode: "visual", leads: 0, customHtml: "", customCss: "", customJs: "",
      blocks: [b("form", { heading: "Tell us how it went", body: "Good or bad, please be honest. It takes one minute.", cta: "Send", formAction: "", done: "Thank you. We read every answer.", fields: [{ type: "name", label: "Your name", required: true }, { type: "text", label: "Stars, from 1 to 5", required: true }, { type: "message", label: "How did it go?", required: true }, { type: "consent", label: "You may show my words and my name", required: false }] })] }] }, { view: "edit" });
    if (!made) return; openSection("sites"); toast("Page made. Choose where the answers go, then publish it. Add the answers you want to keep under Contacts, Reviews.");
  }

  /* ---------- actions ---------- */
  function ask(way, id) {
    const d = read(), person = candidates(every, d).find(c => c.id === id); if (!person) { paint(); return toast("This person cannot be asked now."); }
    const stop = rules(d.ask.text || TEXTS.en.text).find(r => r.stop); if (stop) return toast(stop.text);
    const text = messageFor(d, person);
    if (way === "whatsapp") { const link = window.OmniWhatsAppHub?.chatLink?.(person.phone, text); if (!link) return toast("This number cannot be opened in WhatsApp. Check it in Contacts."); window.open(link, "_blank", "noopener"); }
    else if (way === "email") { const a = document.createElement("a"); a.href = "mailto:" + encodeURIComponent(person.email).replace(/%40/g, "@") + "?subject=" + encodeURIComponent(isRtl(text) ? "کام کیسا رہا؟" : "How did it go?") + "&body=" + encodeURIComponent(text); a.click(); }
    else copyText(text, "Message for " + person.name + " copied");
    sending = { id, way }; refreshPeople(); page().querySelector('.is-open [data-rw="sent"]')?.focus();
  }
  function refreshPeople() { const el = $("rw-people"); if (el) el.innerHTML = askList(read()); }
  function setText(value) {
    const all = Object.values(TEXTS).find(x => x.text === value.trim()); save(x => { x.ask.text = value.trim() === TEXTS.en.text ? "" : value; });
    $("rw-warn").textContent = rules(value.trim() || TEXTS.en.text).map(r => r.text).join(" "); page().querySelectorAll('[data-rw="text"]').forEach(b => b.setAttribute("aria-pressed", String(all === TEXTS[b.dataset.lang]))); refreshPeople();
  }
  async function print(n) {
    if (!cardNow) return; const box = document.createElement("div"); box.id = "an-print"; box.className = "rw-print is-" + n; $("an-print")?.remove();
    const src = cardNow.toDataURL("image/png"); box.innerHTML = Array.from({ length: n }, () => '<img alt="">').join(""); await Promise.all([...box.children].map(x => { x.src = src; return x.decode().catch(() => {}); }));
    document.body.append(box); document.documentElement.classList.add("an-printing");
    addEventListener("afterprint", () => { box.remove(); document.documentElement.classList.remove("an-printing"); }, { once: true }); window.print();
  }
  const ACTIONS = {
    add: () => editReview(), edit: id => editReview(id), "add-place": () => editPlace(), "edit-place": id => editPlace(id), more: () => { showAll += 40; paint(); }, "own-page": makeOwnPage,
    may: () => copyText(MAY_I, "Question copied. Send it, and tick the permission when they say yes"),
    post: id => { const x = read().items.find(r => r.id === id); if (x?.allowed) pictureDialog(x); }, page: id => { const x = read().items.find(r => r.id === id); if (x?.allowed) pageDialog(x); },
    customers: () => { every = false; sending = null; paint(); }, every: () => { every = true; sending = null; paint(); },
    whatsapp: id => ask("whatsapp", id), email: id => ask("email", id), copy: id => ask("copy", id),
    sent: id => { const was = read().asked[id]; sending = null; if (save(x => { x.asked[id] = today(); })) { paint(); toast("Noted as asked today", () => { if (save(x => { if (was) x.asked[id] = was; else delete x.asked[id]; })) paint(); }); } },
    notsent: () => { sending = null; refreshPeople(); },
    unask: id => { const was = read().asked[id]; if (save(x => { delete x.asked[id]; })) { paint(); toast("Back in the list", () => { if (save(x => { x.asked[id] = was; })) paint(); }); } },
    text: (id, b) => { const box = $("rw-text"), was = box.value, own = was.trim() && !Object.values(TEXTS).some(x => x.text === was.trim()); box.value = TEXTS[b.dataset.lang].text; setText(box.value); if (own) toast("Text changed", () => { const now = $("rw-text"); if (now) now.value = was; if (save(x => { x.ask.text = was; })) paint(); }); },
    "copy-link": id => { const p = read().places.find(x => x.id === id); if (p) copyText(p.url, "Link copied"); },
    print: (id, b) => print(+b.dataset.n), "save-card": async () => { if (cardNow) download(await toBlob(cardNow, "image/png"), "Review card.png"); }
  };
  function wire(el) {
    el.addEventListener("click", e => {
      const t = e.target.closest("[data-rw-tab]"), b = e.target.closest("[data-rw]");
      if (t) { tab = t.dataset.rwTab; showAll = 0; sending = null; search = ""; paint(); return page().querySelector(`[data-rw-tab="${tab}"]`).focus({ preventScroll: true }); }
      if (b) ACTIONS[b.dataset.rw]?.(b.closest("[data-id]")?.dataset.id, b);
    });
    let timer = 0;
    el.addEventListener("input", e => {
      if (e.target.id === "rw-search") { search = e.target.value; refreshPeople(); }
      if (e.target.id === "rw-text") { clearTimeout(timer); const v = e.target.value; timer = setTimeout(() => { if ($("rw-text")) setText(v); }, 400); }
      if (/^rw-card-(title|line)$/.test(e.target.id)) { clearTimeout(timer); timer = setTimeout(paintCard, 200); }
    });
    el.addEventListener("change", e => {
      const v = e.target.value;
      if (e.target.id === "rw-text") { clearTimeout(timer); setText(v); }
      if (e.target.id === "rw-place") save(x => { x.ask.place = v; });
      if (e.target.id === "rw-card-place") { save(x => { x.card.place = v; }); void paintCard(); }
      if (e.target.id === "rw-card-title" || e.target.id === "rw-card-line") save(x => { x.card[e.target.id.slice(8)] = v; });
    });
  }
  /* The two tabs of Contacts. The address of this one is #contacts/reviews. */
  function show(on) {
    const host = $("crm-mounted"); if (!host || !page()) return;
    host.classList.toggle("rw-on", on); page().hidden = !on; if (!on) sending = null;
    $("rw-tabs").querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String((b.dataset.rwView === "reviews") === on)));
    if (currentSection === "contacts") history.replaceState(history.state, "", "#contacts" + (on ? "/reviews" : ""));
    paint();
  }
  function mount() {
    const host = $("crm-mounted"); if (!host || page()) return;
    const tabs = document.createElement("div"); tabs.className = "v-tabs"; tabs.id = "rw-tabs"; tabs.setAttribute("role", "group"); tabs.setAttribute("aria-label", "Contacts and reviews");
    tabs.innerHTML = '<button type="button" data-rw-view="people" aria-pressed="true">People</button><button type="button" data-rw-view="reviews" aria-pressed="false">Reviews</button>';
    tabs.addEventListener("click", e => { const b = e.target.closest("[data-rw-view]"); if (b) show(b.dataset.rwView === "reviews"); });
    const el = document.createElement("div"); el.id = "rw-page"; el.hidden = true; wire(el);
    (host.querySelector(".pagehead") || host.firstElementChild).after(tabs); host.append(el);
    if (/^#contacts\/reviews$/.test(location.hash)) show(true);
  }

  window.OmniReviews = { mount, show, clean, candidates, rules, messageFor: (person, d = read()) => messageFor(d, person), wrap, fit, shorten, isRtl, qrCells, putOnPage, takeOff, reviewPicture, allowed: () => read().items.filter(x => x.allowed), reload: paint };
  mount();
})();
