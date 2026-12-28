/* One brand for one workspace: name, logo, colours, fonts, words and tone.
   Settings > Brand is drawn here with OmniBrand.draw(element). Other pages read it with OmniBrand.get().
   sm-brand holds the logo, colours, fonts and the place of the logo on pictures. The name, the words and the tone stay
   where they always were: sm-prefs.reportBrand, sm-prefs.brand.use and .avoid, sm-ai-dm.tone. The logo of OmniSocial is never touched. */
(function () {
  "use strict";
  const KEY = "sm-brand", MAX_COLORS = 6, MAX_LOGO = 120000, PLAIN = "#6d28d9";
  const HEX = /^#[0-9a-f]{6}$/i, PIC = /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/;
  const CORNERS = { tl: "Top left", tr: "Top right", bl: "Bottom left", br: "Bottom right" };
  const MARK = { corner: "br", size: 20, strength: 90 };
  const isObj = v => Boolean(v) && typeof v === "object" && !Array.isArray(v);
  const cut = (v, max) => [...String(v ?? "").replace(/\s+/g, " ").trim()].slice(0, max).join("");
  const $ = id => document.getElementById(id);
  const within = (v, low, high, other) => Number.isFinite(+v) && v !== "" && v !== null ? Math.min(high, Math.max(low, Math.round(+v))) : other;

  /* ---------- colours ---------- */
  const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  const toHex = list => "#" + list.map(v => Math.min(255, Math.max(0, Math.round(v))).toString(16).padStart(2, "0")).join("");
  const lightOf = list => { const [r, g, b] = list.map(v => { const c = v / 255; return c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }); return .2126 * r + .7152 * g + .0722 * b; };
  const apart = (a, b) => (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  const contrast = (a, b) => apart(lightOf(rgb(a)), lightOf(rgb(b)));
  /* White text when it can be read on this colour, otherwise dark text. */
  const inkOn = hex => contrast(hex, "#ffffff") >= 4.5 || contrast(hex, "#ffffff") >= contrast(hex, "#111113") ? "#ffffff" : "#111113";
  function notes(colors) {
    const [main, second] = colors || [], out = [];
    if (!main) return out;
    const white = contrast(main, "#ffffff");
    if (white < 1.5) out.push("Your main color is almost white. A button in it is hard to see on a white page.");
    else if (inkOn(main) !== "#ffffff") out.push("White text is hard to read on your main color, so buttons get dark text.");
    else if (white < 4.5) out.push("Text on your main color is a little hard to read. A darker color helps.");
    if (second && contrast(main, second) < 3) out.push("Your first two colors are close to each other. Do not put text in one on the other.");
    return out;
  }
  /* The colours that lead in a picture. Clear colours come before greys, and the white of the paper is left out. */
  function paletteOf(px) {
    const bins = new Map(); let all = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i + 3] < 140) continue;
      const key = (px[i] >> 4) << 8 | (px[i + 1] >> 4) << 4 | px[i + 2] >> 4, b = bins.get(key) || [0, 0, 0, 0];
      b[0]++; b[1] += px[i]; b[2] += px[i + 1]; b[3] += px[i + 2]; bins.set(key, b); all++;
    }
    const rows = [...bins.values()].map(([n, r, g, b]) => { const c = [r / n, g / n, b / n], top = Math.max(...c), low = Math.min(...c); return { c, low, score: n * (.12 + (top ? (top - low) / top : 0)), n }; })
      .filter(x => x.n > all * .012 && x.low < 238).sort((a, b) => b.score - a.score);
    const out = [];
    for (const x of rows) if (out.length < MAX_COLORS && out.every(o => Math.hypot(o[0] - x.c[0], o[1] - x.c[1], o[2] - x.c[2]) > 56)) out.push(x.c);
    return out.map(toHex);
  }

  /* ---------- saved data ---------- */
  function cleanLogo(v) {
    if (!isObj(v) || typeof v.src !== "string" || v.src.length > MAX_LOGO || !PIC.test(v.src)) return null;
    const lum = Number(v.lum);
    return { src: v.src, w: within(v.w, 1, 4000, 1), h: within(v.h, 1, 4000, 1), lum: lum >= 0 && lum <= 1 ? lum : .5, pic: /^im[0-9a-f]{16}$/.test(v.pic) ? v.pic : "" };
  }
  const cleanMark = v => { v = isObj(v) ? v : {}; return { corner: Object.hasOwn(CORNERS, v.corner) ? v.corner : MARK.corner, size: within(v.size, 8, 40, MARK.size), strength: within(v.strength, 20, 100, MARK.strength) }; };
  function clean(v) {
    if (!isObj(v)) return null;
    const colors = [...new Set((Array.isArray(v.colors) ? v.colors : []).filter(c => typeof c === "string" && HEX.test(c)).map(c => c.toLowerCase()))].slice(0, MAX_COLORS);
    const font = k => typeof k === "string" && /^[a-z]{2,20}$/.test(k) ? k : "";
    return { v: 1, logo: { light: cleanLogo(v.logo?.light), dark: cleanLogo(v.logo?.dark) }, colors, fonts: { head: font(v.fonts?.head), text: font(v.fonts?.text) }, mark: cleanMark(v.mark) };
  }
  const read = () => clean(store.get(KEY, null)) || clean({});
  const prefs = () => { const v = store.get("sm-prefs", null); return isObj(v) ? v : {}; };
  const full = () => toast("Not saved. This browser has no room left, or does not allow saving.");
  function write(key, value) {
    if (!store.set(key, value)) { full(); return false; }
    window.recordBackupBaselineKey?.(key, JSON.stringify(value));
    return true;
  }
  function save(edit) {
    const b = read(); edit(b);
    if (!write(KEY, clean(b))) return false;
    dispatchEvent(new CustomEvent("omni-brand"));
    return true;
  }
  /* The name typed in Settings or in a report, then the open account group of an older version, then the workspace. */
  function nameOf() {
    const groups = store.get("sm-brands", []), open = (Array.isArray(groups) ? groups : []).find(b => b && b.active), ws = window.OmniWorkspaces?.current?.()?.name || "";
    return cut(prefs().reportBrand || open?.name || (ws === "My workspace" ? "" : ws), 80);
  }
  const aiTone = () => { const now = window.OmniCampaigns?.getConfig?.()?.tone, kept = store.get("sm-ai-dm", null); return String(now ?? (isObj(kept) ? kept.tone : "") ?? ""); };
  /* Everything about the brand in one read. */
  function get() {
    const b = read(), words = prefs().brand;
    return { name: nameOf(), logo: b.logo, colors: b.colors, fonts: b.fonts, mark: b.mark, use: String((isObj(words) && words.use) || ""), avoid: String((isObj(words) && words.avoid) || ""), tone: aiTone() };
  }
  const fonts = () => window.OmniSites?.fonts || { clean: ["Clean", 'system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif'] };
  const face = key => (fonts()[key] || fonts().clean)[1];

  /* What an AI model is told. Switched off with "Use my brand" in Settings, if that switch is there. */
  function note(withTone) {
    if (appPrefs().ai?.brand === false) return "";
    const p = prefs(), w = isObj(p.brand) ? p.brand : {}, end = s => /[.!?۔؟]$/.test(s) ? s : s + ".", name = nameOf(), tone = withTone ? cut(aiTone(), 300) : "";
    return [name && "The business is called " + end(name), w.about && "What it does: " + end(cut(w.about, 500)), w.audience && "Who it is for: " + end(cut(w.audience, 300)),
      w.use && "Words that fit this brand, use one only where it reads naturally: " + end(cut(w.use, 400)), w.avoid && "Never use these words: " + end(cut(w.avoid, 400)), tone && "Tone: " + end(tone)].filter(Boolean).join(" ");
  }

  /* ---------- logo ---------- */
  const plain = words => Object.assign(new Error(words), { plain: true });
  const drawn = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  async function openPicture(src) { const img = new Image(); img.src = src; await img.decode(); return img; }
  async function openFile(file) {
    if (!/^image\/(?:png|jpeg|webp|svg\+xml)$/.test(file.type)) throw plain("Choose a PNG, JPG, WebP or SVG picture.");
    if (file.size > 10e6) throw plain("This picture is larger than 10 MB. Save a smaller one and try again.");
    const url = URL.createObjectURL(file);
    try { return await openPicture(url); } catch { throw plain("This picture could not be opened. The file may be damaged."); } finally { URL.revokeObjectURL(url); }
  }
  async function makeLogo(file) {
    const img = await openFile(file), w = img.naturalWidth || 480, h = img.naturalHeight || 480, k = Math.min(1, 960 / Math.max(w, h)), up = file.type === "image/svg+xml" ? 960 / Math.max(w, h) : k;
    const c = drawn(w * up, h * up), ctx = c.getContext("2d", { willReadFrequently: true }); ctx.drawImage(img, 0, 0, c.width, c.height);
    const px = ctx.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1, light = 0, weight = 0, solid = true;
    for (let y = 0, i = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, i += 4) {
      const a = px[i + 3]; if (a < 250) solid = false; if (a < 12) continue;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      light += lightOf([px[i], px[i + 1], px[i + 2]]) * a; weight += a;
    }
    if (x1 < 0) throw plain("This picture is empty. Choose another file.");
    const cw = x1 - x0 + 1, ch = y1 - y0 + 1; // the empty edge around a logo is cut off
    for (const [side, type, q] of [[480, "image/png"], [480, "image/webp", .9], [320, "image/png"], [320, "image/webp", .85], [240, "image/png"], [160, "image/png"]]) {
      const s = Math.min(1, side / Math.max(cw, ch)), out = drawn(cw * s, ch * s), o = out.getContext("2d");
      o.imageSmoothingQuality = "high"; o.drawImage(c, x0, y0, cw, ch, 0, 0, out.width, out.height);
      const src = out.toDataURL(solid && type === "image/png" ? "image/jpeg" : type, solid ? .9 : q), pic = "im" + [...crypto.getRandomValues(new Uint8Array(8))].map(b => b.toString(16).padStart(2, "0")).join("");
      const logo = cleanLogo({ src, w: out.width, h: out.height, lum: light / weight, pic }); if (logo) return logo;
    }
    throw plain("This picture is too detailed for a logo. Save a smaller one and try again.");
  }
  async function colorsOf(img) {
    const w = img.naturalWidth || 480, h = img.naturalHeight || 480, k = 96 / Math.max(w, h), c = drawn(w * k, h * k), ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return paletteOf(ctx.getImageData(0, 0, c.width, c.height).data);
  }
  /* The logo that shows best on a background, and if it needs a plate behind it. bg is a colour or a brightness from 0 to 1. */
  function logoFor(bg, logo = read().logo) {
    const at = typeof bg === "number" ? bg : lightOf(rgb(bg)), list = ["light", "dark"].filter(s => logo[s]).map(s => ({ side: s, ...logo[s], reads: apart(logo[s].lum, at) }));
    /* The version made for this background goes first when both can be seen. */
    const fit = at > .4 ? "light" : "dark", best = list.sort((a, b) => (b.reads >= 2.2 ? 100 : b.reads) + (b.side === fit ? .1 : 0) - (a.reads >= 2.2 ? 100 : a.reads) - (a.side === fit ? .1 : 0))[0];
    return best ? { ...best, plate: best.reads < 1.9 ? (best.lum > .4 ? "#1b1b1e" : "#ffffff") : "" } : null;
  }

  /* ---------- for other pages ---------- */
  /* A new site starts with the brand. What a template or a copy already chose stays. */
  function forSite(raw) {
    const b = read(), logo = b.logo.light || b.logo.dark, look = { ...(raw.look || {}) };
    if (!b.colors.length && !logo && !b.fonts.head && !b.fonts.text) return raw;
    if (b.fonts.text) look.font = b.fonts.text;
    if (b.fonts.head) look.fontHead = b.fonts.head;
    if (logo?.pic && window.OmniSites?.fileStore?.put) { look.logo = logo.pic; void keepForSites(logo); }
    return { ...raw, ...(b.colors[0] ? { accent: b.colors[0] } : {}), look };
  }
  async function keepForSites(logo) {
    try {
      const [head, data] = logo.src.split(","), type = /image\/\w+/.exec(head)[0], bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
      await window.OmniSites.fileStore.put({ id: logo.pic, blob: new Blob([bytes], { type }), type, kind: "image", name: "Logo", w: logo.w, h: logo.h, at: Date.now() });
      window.OmniSites.render?.();
    } catch (e) { console.warn("The logo was not added to the new site", e); }
  }
  /* What a client sees on a review link: the name, one colour and a small logo. Nothing else leaves this browser. */
  async function forClient() {
    const b = read(), out = { name: nameOf() };
    if (!b.colors.length && !b.logo.light && !b.logo.dark) return null;
    if (b.colors[0]) out.color = b.colors[0];
    for (const side of ["light", "dark"]) {
      if (!b.logo[side]) continue;
      try {
        const img = await openPicture(b.logo[side].src);
        for (const max of [320, 240, 160, 96]) { const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = drawn(img.naturalWidth * k, img.naturalHeight * k); c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); const src = c.toDataURL("image/png"); if (src.length <= 40000) { out[side] = src; break; } }
      } catch { /* the link works without a logo */ }
    }
    return out;
  }
  /* Draws the brand of the sender on the page of a client. Everything here comes from a server, so it is checked again. */
  function paintClient(dialog, v) {
    dialog.querySelector(".bd-client")?.remove(); dialog.classList.remove("has-brand"); dialog.style.removeProperty("--bd-c"); dialog.style.removeProperty("--bd-on");
    if (!isObj(v)) return;
    const name = cut(v.name, 80), pic = s => typeof s === "string" && s.length <= 60000 && PIC.test(s) ? s : "", light = pic(v.light), dark = pic(v.dark);
    if (typeof v.color === "string" && HEX.test(v.color)) { dialog.classList.add("has-brand"); dialog.style.setProperty("--bd-c", v.color); dialog.style.setProperty("--bd-on", inkOn(v.color)); }
    if (!name && !light && !dark) return;
    const box = document.createElement("div"); box.className = "bd-client";
    if (light || dark) box.innerHTML = `<span class="bd-client-l${light && dark ? " both" : light ? " on-light" : " on-dark"}">${light ? `<img class="is-light" src="${esc(light)}" alt="">` : ""}${dark ? `<img class="is-dark" src="${esc(dark)}" alt="">` : ""}</span>`;
    if (name) { const b = document.createElement("b"); b.dir = "auto"; b.textContent = name; box.append(b); }
    const at = dialog.querySelector("#share-body"), top = dialog.querySelector("[data-client-top]");
    if (at) at.before(box); else top?.prepend(box);
  }

  /* ---------- the logo on a picture ---------- */
  /* Where the logo goes: size is a part of the picture's width for a wide logo, and never more than a third of its height. */
  function markBox(W, H, w, h, mark) {
    const edge = Math.min(W, H) * .045, wide = Math.min(w / h, 3) / 3, k = Math.min(W * mark.size / 100 * (.55 + .45 * wide) / w, H * Math.min(.34, mark.size / 75) / h, (W - 2 * edge) / w), bw = w * k, bh = h * k;
    return { x: mark.corner[1] === "l" ? edge : W - edge - bw, y: mark.corner[0] === "t" ? edge : H - edge - bh, w: bw, h: bh };
  }
  /* side: "" picks the logo that can be seen best on that corner. */
  async function putLogo(ctx, W, H, mark, side = "", logos = read().logo) {
    const any = logos[side] || logos.light || logos.dark; if (!any) return null;
    let pick = logos[side] ? { ...logos[side] } : null;
    if (!pick) {
      const at = markBox(W, H, any.w, any.h, mark), px = ctx.getImageData(Math.max(0, Math.floor(at.x)), Math.max(0, Math.floor(at.y)), Math.max(1, Math.floor(at.w)), Math.max(1, Math.floor(at.h))).data, step = Math.max(4, Math.floor(px.length / 16000) * 4);
      let sum = 0, n = 0; for (let i = 0; i < px.length; i += step) { sum += lightOf([px[i], px[i + 1], px[i + 2]]); n++; }
      pick = logoFor(n ? sum / n : 1, logos);
    }
    const img = await openPicture(pick.src), box = markBox(W, H, pick.w, pick.h, mark);
    ctx.save(); ctx.globalAlpha = mark.strength / 100; ctx.imageSmoothingQuality = "high"; ctx.drawImage(img, box.x, box.y, box.w, box.h); ctx.restore();
    return box;
  }
  async function withLogo(blob, mark, side, max = 4096) {
    const url = URL.createObjectURL(blob);
    try {
      const img = await openPicture(url), k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = drawn(img.naturalWidth * k, img.naturalHeight * k), ctx = c.getContext("2d", { willReadFrequently: true });
      ctx.imageSmoothingQuality = "high"; ctx.drawImage(img, 0, 0, c.width, c.height); await putLogo(ctx, c.width, c.height, mark, side); return c;
    } finally { URL.revokeObjectURL(url); }
  }
  const toFile = (canvas, name, png) => new Promise((ok, no) => canvas.toBlob(b => b ? ok(new File([b], name.replace(/\.[a-z0-9]{2,5}$/i, "") + (png ? ".png" : ".jpg"), { type: b.type })) : no(plain("The picture could not be made. Try again.")), png ? "image/png" : "image/jpeg", .92));

  const canMark = f => f.kind === "image" && f.mime !== "image/gif";
  function openMark() {
    const media = window.OmniMedia?.edit; if (!media) return;
    const b = read(), pics = media.list().filter(canMark); if (!pics.length) return toast("Add a photo first. The logo goes on photos, not on videos.");
    let d = $("bd-mark"); d?.remove();
    d = document.createElement("dialog"); d.id = "bd-mark"; d.className = "ask bd-mark"; d.setAttribute("aria-labelledby", "bd-mark-t"); document.body.append(d);
    d.addEventListener("close", () => d.remove());
    d.addEventListener("click", e => { if (e.target === d || e.target.closest("[data-bd-close]")) d.close(); });
    if (!b.logo.light && !b.logo.dark) {
      d.innerHTML = `<h2 class="sheet-title" id="bd-mark-t">Add your logo first</h2><p class="sub">Add your logo once in Settings, Brand. Then you can put it on any photo here.</p>
        <div class="bd-foot"><button type="button" class="ghost" data-bd-close>Cancel</button><button type="button" class="btn" data-bd-go>Open Brand settings</button></div>`;
      d.querySelector("[data-bd-go]").addEventListener("click", () => { d.close(); openSection("settings/brand"); });
      return d.showModal();
    }
    const mark = { ...b.mark }, both = b.logo.light && b.logo.dark; let side = "", at = 0, turn = 0;
    const seg = (name, list, now) => `<div class="seg" role="group" aria-label="${name}">${list.map(([v, l]) => `<button type="button" class="chipbtn" data-bd-set="${name === "Corner" ? "corner" : "side"}" data-v="${v}" aria-pressed="${v === now}">${l}</button>`).join("")}</div>`;
    d.innerHTML = `<h2 class="sheet-title" id="bd-mark-t">Add my logo</h2><p class="sub">A copy of the photo is made. The first photo is kept, so you can take the logo off again.</p>
      <div class="bd-mark-pic"><canvas id="bd-mark-c" role="img" aria-label="The photo with your logo"></canvas></div>
      ${pics.length > 1 ? `<div class="bd-mark-nav"><button type="button" class="ghost small" data-bd-step="-1">Previous photo</button><span id="bd-mark-n" role="status"></span><button type="button" class="ghost small" data-bd-step="1">Next photo</button></div>` : ""}
      <div class="bd-mark-set"><div><span class="flabel">Corner</span>${seg("Corner", Object.entries(CORNERS), mark.corner)}</div>
      ${both ? `<div><span class="flabel">Logo</span>${seg("Logo", [["", "Best match"], ["light", "For light"], ["dark", "For dark"]], "")}</div>` : ""}
      <div class="bd-ranges"><label><span class="flabel">Size</span><input type="range" id="bd-mark-size" min="8" max="40" value="${mark.size}"></label><label><span class="flabel">Strength</span><input type="range" id="bd-mark-strength" min="20" max="100" step="5" value="${mark.strength}"></label></div>
      ${pics.length > 1 ? `<label class="bd-check"><input type="checkbox" id="bd-mark-all" checked> <span>On all ${pics.length} photos of this post</span></label>` : ""}</div>
      <div class="bd-foot"><button type="button" class="ghost" id="bd-mark-off" hidden>Take the logo off</button><button type="button" class="ghost" data-bd-close>Cancel</button><button type="button" class="btn" id="bd-mark-ok">Add logo</button></div>`;
    /* A photo that already carries the logo is drawn again from the first one, so two logos never lie on each other. */
    const first = async f => (f.from && await media.read(f.from)) || await media.read(f.id);
    async function paint() {
      const mine = ++turn, f = pics[at], rec = await first(f).catch(() => null);
      if (mine !== turn || !d.open) return;
      if ($("bd-mark-n")) $("bd-mark-n").textContent = "Photo " + (at + 1) + " of " + pics.length;
      $("bd-mark-off").hidden = !pics.some(x => x.from);
      if (!rec) { toast("This photo is no longer in this browser. Add it again."); return d.close(); }
      try { const c = await withLogo(rec.blob, mark, side, 900); if (mine !== turn || !d.open) return; const view = $("bd-mark-c"); view.width = c.width; view.height = c.height; view.getContext("2d").drawImage(c, 0, 0); }
      catch { toast("This photo could not be opened. Add it again."); d.close(); }
    }
    d.addEventListener("click", async e => {
      const set = e.target.closest("[data-bd-set]"), step = e.target.closest("[data-bd-step]");
      if (set) { if (set.dataset.bdSet === "corner") mark.corner = set.dataset.v; else side = set.dataset.v; set.parentElement.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === set))); return paint(); }
      if (step) { at = (at + Number(step.dataset.bdStep) + pics.length) % pics.length; return paint(); }
      const off = e.target.id === "bd-mark-off", ok = e.target.id === "bd-mark-ok"; if (!off && !ok) return;
      const chosen = off || $("bd-mark-all")?.checked ? pics.filter(f => ok || f.from) : [pics[at]];
      if (!chosen.length) return toast("No photo here has a logo to take off");
      d.querySelectorAll("button,input").forEach(x => { x.disabled = true; });
      const done = [];
      try {
        for (const f of chosen) {
          const rec = await first(f); if (!rec) throw plain("A photo is no longer in this browser. Add it again.");
          const file = ok ? await toFile(await withLogo(rec.blob, mark, side), rec.name, rec.mime === "image/png") : null;
          const swap = ok ? await media.copy(f.id, file, f.from || f.id) : media.back(f.id, rec); if (!swap) throw plain("That post is no longer open.");
          done.push(swap);
        }
        if (ok) save(x => { x.mark = mark; });
      } catch (err) { if (!err.plain) console.error(err); d.close(); media.undo(done); return toast(err.plain ? err.message : "The logo could not be added. Your photos stay as they were."); }
      d.close();
      const n = done.length; toast(ok ? "Logo added to " + (n === 1 ? "the photo" : n + " photos") : "Logo taken off", () => { if (!media.undo(done)) toast("That post is no longer open"); });
    });
    d.addEventListener("input", e => { if (e.target.id === "bd-mark-size") mark.size = +e.target.value; else if (e.target.id === "bd-mark-strength") mark.strength = +e.target.value; else return; paint(); });
    d.showModal(); paint();
  }
  /* The button sits under the photos of Write a post, and only when there is a photo. */
  function wireComposer() {
    const area = $("p-media-area"); if (!area || !window.OmniMedia?.edit) return;
    const button = document.createElement("button"); button.type = "button"; button.className = "plain small"; button.id = "bd-add-logo"; button.textContent = "Add my logo"; button.setAttribute("aria-haspopup", "dialog");
    button.addEventListener("click", openMark);
    const place = () => { const tip = area.querySelector(".om-tip"); if (tip && tip.nextElementSibling !== button) tip.after(button); const none = !window.OmniMedia.edit.list().some(canMark); if (button.hidden !== none) button.hidden = none; };
    place(); new MutationObserver(place).observe(area, { childList: true, subtree: true });
  }

  /* ---------- Settings > Brand ---------- */
  const TONES = [["Friendly", "Friendly and plain, like a helpful shop owner"], ["Professional", "Professional and calm, with full sentences"], ["Warm", "Warm and personal, like writing to a friend"], ["Short", "Short and direct, one idea in a sentence"]];
  let picked = 0;
  const FRAME = `<p class="sub bd-lead">Set it once. New sites, client reports, review links, AI texts and the logo on your photos use it. <span class="bd-saved" id="bd-saved" role="status"></span></p>
    <div class="bd-sample" id="bd-sample" role="group" aria-label="Preview of your brand">
      <figure><div class="bd-s-post"><span class="bd-s-logo"></span><b dir="auto">What we made this week</b><i dir="auto">Swipe to see it</i></div><figcaption>A post picture</figcaption></figure>
      <div class="bd-s-side"><figure><div class="bd-s-page"><span class="bd-s-top"><span class="bd-s-logo"></span><em dir="auto"></em></span><b dir="auto">Made for busy people</b><i dir="auto">A short line about what you do.</i><strong>Book a call</strong></div><figcaption>The top of a page</figcaption></figure>
      <figure><div class="bd-s-paper"><span class="bd-s-logo"></span><span><b dir="auto"></b><i>Social media report, last 30 days</i></span></div><figcaption>The top of a report</figcaption></figure></div></div>
    <div class="bd-row"><div class="bd-what"><label class="flabel" for="bd-name">Business name</label><p class="hintline">Shown on reports and review links.</p></div><div class="bd-ctl"><input id="bd-name" type="text" maxlength="80" dir="auto" autocomplete="organization" placeholder="Your business"></div></div>
    <div class="bd-row"><div class="bd-what"><span class="flabel">Logo</span><p class="hintline">PNG or SVG without a background works best. The empty edge is cut off.</p></div><div class="bd-ctl bd-logos">${["light", "dark"].map(s => `<div class="bd-logo" data-side="${s}"><div class="bd-logo-pic"></div><div class="bd-logo-acts"><label class="ghost small bd-file"><input type="file" id="bd-logo-${s}" accept="image/png,image/jpeg,image/webp,image/svg+xml" aria-label="Logo for ${s} backgrounds"><span></span></label><button type="button" class="ghost small" data-bd-act="unlogo" data-side="${s}" aria-label="Remove the logo for ${s} backgrounds" hidden>Remove</button></div></div>`).join("")}<p class="bd-notes" id="bd-logo-note" role="status"></p></div></div>
    <div class="bd-row"><div class="bd-what"><span class="flabel">Colors</span><p class="hintline">Up to 6. The first is for buttons and links, the second goes beside it.</p></div><div class="bd-ctl"><div class="bd-colors" id="bd-colors" role="group" aria-label="Your colors"></div><div class="bd-edit" id="bd-edit" hidden><input type="color" id="bd-pick" aria-label="Choose the color"><input type="text" id="bd-hex" maxlength="7" spellcheck="false" autocapitalize="off" aria-label="Color code"><button type="button" class="ghost small" data-bd-act="first">Make it the main one</button><button type="button" class="ghost small" data-bd-act="uncolor">Remove</button></div>
      <div class="bd-more"><button type="button" class="ghost small" data-bd-act="from-logo">Take colors from the logo</button><label class="ghost small bd-file"><input type="file" id="bd-from-pic" accept="image/png,image/jpeg,image/webp,image/svg+xml" aria-label="Take colors from a picture"><span>Take colors from a picture</span></label></div><label class="bd-check"><input type="checkbox" id="bd-app"> <span>Use the main color in the app too</span></label><p class="bd-notes" id="bd-color-note" role="status"></p></div></div>
    <div class="bd-row"><div class="bd-what"><span class="flabel">Fonts</span><p class="hintline">Every device has these, so pages open fast.</p></div><div class="bd-ctl bd-two"><label><span>Headings</span><select id="bd-head"></select></label><label><span>Text</span><select id="bd-text"></select></label></div></div>
    <div class="bd-row"><div class="bd-what"><label class="flabel" for="bd-use">Words to use</label><p class="hintline">Put a comma between them. AI texts use them where they fit.</p></div><div class="bd-ctl"><textarea id="bd-use" rows="2" maxlength="400" dir="auto" placeholder="handmade, same day, Lahore"></textarea></div></div>
    <div class="bd-row"><div class="bd-what"><label class="flabel" for="bd-avoid">Words to avoid</label><p class="hintline">AI texts are told to leave these out. Check the text before you post it.</p></div><div class="bd-ctl"><textarea id="bd-avoid" rows="2" maxlength="400" dir="auto" placeholder="cheap, best ever"></textarea></div></div>
    <div class="bd-row"><div class="bd-what"><label class="flabel" for="bd-tone">Tone</label><p class="hintline">How AI texts and reply drafts should sound.</p></div><div class="bd-ctl"><textarea id="bd-tone" rows="2" maxlength="300" dir="auto"></textarea><div class="bd-tones" role="group" aria-label="Ready tones">${TONES.map(([l], i) => `<button type="button" class="chipbtn" data-bd-tone="${i}">${l}</button>`).join("")}</div></div></div>`;
  let savedTimer = 0;
  function sayIt(root, words = "Saved") { const s = root.querySelector("#bd-saved"); if (!s) return; s.textContent = words; s.removeAttribute("data-alive-done"); s.setAttribute("data-alive-done", ""); clearTimeout(savedTimer); savedTimer = setTimeout(() => { s.textContent = ""; s.removeAttribute("data-alive-done"); }, 2500); }
  const bad = e => { if (!e.plain) console.error(e); toast(e.plain ? e.message : "This picture could not be read. Try another file."); };

  function paintSample(root) {
    const v = get(), box = root.querySelector("#bd-sample"), main = v.colors[0] || PLAIN, second = v.colors[1] || "", name = v.name || "Your business";
    const set = (k, x) => box.style.setProperty(k, x);
    set("--c1", main); set("--on1", inkOn(main)); set("--c2", second || main); set("--fh", face(v.fonts.head || v.fonts.text)); set("--ft", face(v.fonts.text)); set("--ms", Math.round(v.mark.size * .9 + 8) + "%"); set("--ma", v.mark.strength / 100);
    box.querySelector(".bd-s-post").dataset.corner = v.mark.corner; box.classList.toggle("has-second", Boolean(second));
    const logo = (el, bg) => { const l = logoFor(bg, v.logo); el.className = "bd-s-logo" + (l ? l.plate ? " has-plate" : "" : " is-none"); if (l) { el.style.setProperty("--plate", l.plate || "transparent"); el.innerHTML = `<img src="${esc(l.src)}" alt="">`; } else el.textContent = [...name][0].toLocaleUpperCase(); };
    logo(box.querySelector(".bd-s-post .bd-s-logo"), main); logo(box.querySelector(".bd-s-page .bd-s-logo"), "#ffffff"); logo(box.querySelector(".bd-s-paper .bd-s-logo"), "#ffffff");
    box.querySelector(".bd-s-page em").textContent = box.querySelector(".bd-s-paper b").textContent = name;
  }
  function paintColors(root) {
    const { colors } = read(); picked = Math.min(picked, Math.max(0, colors.length - 1));
    const list = root.querySelector("#bd-colors");
    list.innerHTML = colors.map((c, i) => `<button type="button" class="bd-color" data-bd-color="${i}" aria-pressed="${i === picked}" aria-label="${["Main color", "Second color"][i] || "Color " + (i + 1)}, ${c}"><i></i><span>${["Main", "Second"][i] || c}</span></button>`).join("")
      + (colors.length < MAX_COLORS ? `<button type="button" class="bd-color is-add" data-bd-act="color" aria-label="Add a color"><i>+</i><span>Add</span></button>` : "");
    list.querySelectorAll("[data-bd-color] i").forEach((el, i) => el.style.setProperty("--c", colors[i]));
    root.querySelector("#bd-edit").hidden = !colors.length;
    if (colors.length) { root.querySelector("#bd-pick").value = colors[picked]; const hex = root.querySelector("#bd-hex"); if (document.activeElement !== hex) hex.value = colors[picked]; root.querySelector('[data-bd-act="first"]').hidden = picked === 0; }
    root.querySelector("#bd-app").checked = prefs().accent === "brand"; root.querySelector("#bd-app").closest("label").hidden = !colors.length || !window.OmniWorkspaces?.paintColor;
    root.querySelector("#bd-color-note").textContent = notes(colors).join(" ");
  }
  function paintLogos(root) {
    const { logo } = read(), say = [];
    for (const side of ["light", "dark"]) {
      const box = root.querySelector(`.bd-logo[data-side="${side}"]`), l = logo[side], pic = box.querySelector(".bd-logo-pic");
      pic.innerHTML = l ? `<img src="${esc(l.src)}" alt="Your logo for ${side} backgrounds">` : `<span>On ${side}</span>`;
      box.querySelector(".bd-file span").textContent = l ? "Replace" : "Add logo"; box.querySelector('[data-bd-act="unlogo"]').hidden = !l;
    }
    if (logo.light && apart(logo.light.lum, 1) < 1.9) say.push("The logo for light is almost white. Use it for dark instead.");
    if (logo.dark && apart(logo.dark.lum, lightOf(rgb("#1b1b1e"))) < 1.9) say.push("The logo for dark is almost black, so it cannot be seen there. Use a white one.");
    if (logo.light && !logo.dark && apart(logo.light.lum, 0) < 5) say.push("Your logo is dark. Add a white one too, for dark pages and photos.");
    root.querySelector("#bd-logo-note").textContent = say.join(" ");
    root.querySelector('[data-bd-act="from-logo"]').hidden = !logo.light && !logo.dark;
  }
  function paint(root) {
    const v = get(), put = (id, x) => { const el = root.querySelector(id); if (document.activeElement !== el) el.value = x; };
    put("#bd-name", v.name); put("#bd-use", v.use); put("#bd-avoid", v.avoid); put("#bd-tone", v.tone);
    const options = first => `<option value="">${first}</option>` + Object.entries(fonts()).map(([k, [label]]) => `<option value="${esc(k)}">${esc(label)}</option>`).join("");
    root.querySelector("#bd-head").innerHTML = options("Same as the text"); root.querySelector("#bd-text").innerHTML = options("As the page has it"); root.querySelector("#bd-head").value = v.fonts.head; root.querySelector("#bd-text").value = v.fonts.text;
    paintLogos(root); paintColors(root); paintSample(root);
  }
  /* A new main colour colours the app too, unless that was switched off here. */
  function setColors(root, next, words) {
    const before = read().colors, accent = prefs().accent;
    if (!save(b => { b.colors = next; })) return;
    const mine = accent !== "brand" && (window.OmniWorkspaces?.current()?.color || "violet") !== "violet"; // a colour chosen by hand stays
    if (next[0] && next[0] !== before[0] && accent !== "off" && !mine) inApp("brand");
    paintColors(root); paintSample(root); sayIt(root);
    if (words) toast(words, () => { if (save(b => { b.colors = before; })) { inApp(accent); repaint(); } });
  }
  /* "brand" = the app has the main colour, "off" = never, nothing = the colour of the workspace */
  function inApp(v) { const ok = prefs().accent === v || write("sm-prefs", { ...prefs(), accent: v }); window.OmniWorkspaces?.paintColor?.(); return ok; }
  const setPrefs = (root, patch) => { if (write("sm-prefs", { ...prefs(), ...patch })) { paintSample(root); sayIt(root); } };
  const setWords = (root, patch) => setPrefs(root, { brand: { ...(isObj(prefs().brand) ? prefs().brand : {}), ...patch } });
  function setTone(root, tone) {
    const api = window.OmniCampaigns;
    if (api?.saveConfig) { const r = api.saveConfig({ tone }); if (!r.ok) return toast(r.message); }
    else { const old = store.get("sm-ai-dm", null); if (!write("sm-ai-dm", { ...(isObj(old) ? old : {}), tone })) return; }
    sayIt(root);
  }
  async function takeFrom(root, img) {
    const next = await colorsOf(img); if (!next.length) return toast("No clear colors were found. Choose them by hand.");
    picked = 0; setColors(root, next, next.length === 1 ? "1 color taken" : next.length + " colors taken");
  }
  function wire(root) {
    root.addEventListener("click", async e => {
      const color = e.target.closest("[data-bd-color]"), tone = e.target.closest("[data-bd-tone]"), act = e.target.closest("[data-bd-act]")?.dataset.bdAct, b = read();
      if (color) { picked = +color.dataset.bdColor; paintColors(root); return root.querySelector(`[data-bd-color="${picked}"]`).focus(); }
      if (tone) { const box = root.querySelector("#bd-tone"); box.value = TONES[+tone.dataset.bdTone][1]; return setTone(root, box.value); }
      if (act === "color") { const fresh = ["#1f6f5c", "#f2b134", "#1d4e89", "#d1495b", "#111113", "#f4efe6"].find(c => !b.colors.includes(c)); picked = b.colors.length; setColors(root, [...b.colors, fresh]); return root.querySelector("#bd-hex").focus(); }
      if (act === "uncolor") { const gone = b.colors[picked]; setColors(root, b.colors.filter((_, i) => i !== picked), "Color " + gone + " removed"); return (root.querySelector(`[data-bd-color="${picked}"]`) || root.querySelector('[data-bd-act="color"]')).focus(); }
      if (act === "first") { const c = b.colors[picked]; picked = 0; setColors(root, [c, ...b.colors.filter(x => x !== c)]); return root.querySelector('[data-bd-color="0"]').focus(); }
      if (act === "unlogo") { const side = e.target.closest("[data-side]").dataset.side, old = b.logo[side]; if (save(x => { x.logo[side] = null; })) { paintLogos(root); paintSample(root); root.querySelector("#bd-logo-" + side).focus(); toast("Logo removed", () => { if (save(x => { x.logo[side] = old; })) repaint(); }); } }
      if (act === "from-logo") try { await takeFrom(root, await openPicture((b.logo.light || b.logo.dark).src)); } catch (err) { bad(err); }
    });
    root.addEventListener("change", async e => {
      const el = e.target, id = el.id;
      if (id === "bd-app") { if (inApp(el.checked ? "brand" : "off")) sayIt(root); return paintColors(root); }
      if (id === "bd-logo-light" || id === "bd-logo-dark") {
        const file = el.files[0], side = id.slice(8); el.value = ""; if (!file) return;
        try { const logo = await makeLogo(file), before = read(); if (!save(x => { x.logo[side] = logo; })) return; paintLogos(root); paintSample(root); sayIt(root);
          if (!before.colors.length) { const found = await colorsOf(await openPicture(logo.src)); if (found.length) { picked = 0; setColors(root, found, "Logo added, and its colors taken"); } } } catch (err) { bad(err); }
      } else if (id === "bd-from-pic") { const file = el.files[0]; el.value = ""; if (file) try { await takeFrom(root, await openFile(file)); } catch (err) { bad(err); } }
      else if (id === "bd-name") setPrefs(root, { reportBrand: cut(el.value, 80) });
      else if (id === "bd-use") setWords(root, { use: cut(el.value, 400) });
      else if (id === "bd-avoid") setWords(root, { avoid: cut(el.value, 400) });
      else if (id === "bd-tone") setTone(root, el.value.trim());
      else if (id === "bd-head" || id === "bd-text") { if (save(x => { x.fonts[id === "bd-head" ? "head" : "text"] = el.value; })) { paintSample(root); sayIt(root); } }
      else if (id === "bd-hex" || id === "bd-pick") {
        const raw = el.value.trim().replace(/^#?/, "#"), hex = /^#[0-9a-f]{3}$/i.test(raw) ? "#" + [...raw.slice(1)].map(c => c + c).join("") : raw, { colors } = read();
        if (!HEX.test(hex)) { toast("Type a colour code such as #1f6f5c."); el.value = colors[picked]; return; }
        if (colors.some((c, i) => c === hex.toLowerCase() && i !== picked)) { toast("This color is already in your list."); el.value = colors[picked]; return; }
        colors[picked] = hex.toLowerCase(); setColors(root, colors); el.value = hex.toLowerCase();
      }
    });
    /* The sample follows while the name is typed and the colour is dragged. Saving waits for the end. */
    root.addEventListener("input", e => {
      const box = root.querySelector("#bd-sample");
      if (e.target.id === "bd-name") box.querySelector(".bd-s-page em").textContent = box.querySelector(".bd-s-paper b").textContent = e.target.value.trim() || "Your business";
      if (e.target.id === "bd-pick") { root.querySelector(`[data-bd-color="${picked}"] i`)?.style.setProperty("--c", e.target.value); if (picked < 2) box.style.setProperty("--c" + (picked + 1), e.target.value); if (!picked) box.style.setProperty("--on1", inkOn(e.target.value)); }
    });
  }
  /* Draws the Brand settings into any element. A second call only refreshes them. */
  function draw(el) {
    let root = el.querySelector(":scope > .bd");
    if (!root) { root = document.createElement("div"); root.className = "bd"; root.innerHTML = FRAME; el.append(root); wire(root); }
    paint(root);
  }
  const repaint = () => document.querySelectorAll(".bd").forEach(paint);

  window.OmniBrand = { get, draw, clean, note, forSite, forClient, paintClient, logoFor, putLogo, inkOn, contrast, notes, paletteOf, markBox, face, colorsOf, reload: repaint };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", wireComposer); else wireComposer();
})();
