/* Small movements that answer what a person does: the bell, the icons, saved and sent, numbers, charts.
   The app always draws its final state first. A movement here only plays on top of it, can be stopped at any
   moment, and leaves nothing behind. Lists, tabs, panels and dialogs are in motion.js. Needs GSAP.

   A page asks for a movement with an attribute and needs no script:
     data-alive="count"    a number that counts from its old value to its new one
     data-alive="bar"      a bar that grows from the left; its size is its own style width
     data-alive="bar-up"   a column that grows from below; its size is its own style height
     data-alive="line"     an svg whose polylines, .an-line paths and [data-line] paths draw themselves
     data-alive="art"      the drawing of an empty page, settles once
     data-alive="off"      nothing in here moves
     data-alive-key="..."  the same thing after the page is drawn again, when its words are not enough
     data-gesture="inbox"  a button whose icon moves like the one of that page in the side bar
     data-alive-done       set it on an element when its work succeeded: a check draws itself there
     aria-busy="true"      a button that waits; aria-invalid="true"  a field that needs another look */
(() => {
  "use strict";
  const g = window.gsap, motion = window.OmniMotion;
  if (!g || !motion) return;
  g.config({ autoSleep: 30 }); /* the ticker stops half a second after the last movement */
  const root = document.documentElement, $ = id => document.getElementById(id), NS = "http://www.w3.org/2000/svg";

  /* ---- On, less, off ---- */
  const system = () => matchMedia("(prefers-reduced-motion: reduce)"); /* asked each time: Settings answers this question too */
  /* full: everything. less: short fades, nothing travels or repeats. off: nothing. Read each time, so a switch works at once. */
  const mode = () => {
    const m = root.dataset.motion;
    if (m === "less") return "less";
    return m === "off" || m === "reduce" || system().matches ? "off" : "full";
  };
  const off = () => document.hidden || mode() !== "full"; /* no movement */
  const fades = () => !document.hidden && mode() === "less";
  const seen = el => !!el?.isConnected && el.checkVisibility() && el.getClientRects().length > 0;
  const quiet = el => !!el.closest('[data-alive="off"]');
  const near = q => q.width > 0 && q.bottom > 0 && q.top < innerHeight && q.right > 0 && q.left < innerWidth;

  /* ---- One timeline for each thing that moves ---- */
  const CLEAR = ["transform", "translate", "rotate", "scale", "transform-origin", "opacity", "transition", "animation", "stroke-dasharray", "stroke-dashoffset", "clip-path"];
  /* Gives an element back as it was. GSAP can do this too, but it measures the page once for every shape. */
  function clean(t) {
    for (const p of CLEAR) t.style.removeProperty(p);
    if (t.ownerSVGElement) { t.removeAttribute("transform"); t.removeAttribute("data-svg-origin"); }
    if (t._gsap) t._gsap.uncache = 1;
  }
  const live = new Map();
  function run(key, targets, build, after) {
    stop(key);
    const list = [].concat(targets).filter(Boolean);
    if (off() || !list.length) { after?.(); return null; }
    for (const t of list) t.style.transition = "none"; /* the app's own transitions would drag behind */
    const tl = g.timeline({ onComplete: () => stop(key) });
    const m = { tl, list, after, write: null };
    live.set(key, m);
    build(tl, m);
    if (m.write) { tl.eventCallback("onUpdate", m.write); m.write(); }
    return tl;
  }
  /* A whole drawing moves through this stand-in. To measure an <svg>, GSAP takes it out of the page and puts it
     back, which costs far more than the movement. So GSAP moves these numbers and they are written here. */
  const poses = new WeakMap();
  function pose(m, svg, origin = "50% 50%", start = {}) {
    const o = { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1, ...start };
    poses.set(svg, o);
    svg.style.transformOrigin = origin;
    m.write = () => { svg.style.transform = `translate(${o.x}px,${o.y}px) rotate(${o.rotation}deg) scale(${o.scale})`; if (o.opacity < 1) svg.style.opacity = o.opacity; else svg.style.removeProperty("opacity"); };
    return o;
  }
  function stop(key) {
    const m = live.get(key);
    if (!m) return;
    live.delete(key);
    m.tl.kill();
    m.list.forEach(clean);
    m.after?.();
  }
  /* Movements that the browser plays by itself, kept in the same list so that everything can be stopped */
  function hold(key, moves, after, list = []) {
    if (!moves.length) { after?.(); return; }
    live.set(key, { tl: { kill: () => moves.forEach(m => m.cancel()) }, list, after });
    moves[moves.length - 1].onfinish = () => stop(key);
  }
  function fade(key, els, from = 0) {
    stop(key);
    hold(key, [].concat(els).filter(seen).map(el => el.animate([{ opacity: from }, {}], { duration: 130, easing: "linear" })));
  }
  const stopAll = () => [...live.keys()].forEach(stop);
  /* What only covers something for a moment ends as soon as the person does anything */
  const reading = new Set();
  const letGo = () => { for (const k of reading) stop(k); reading.clear(); };

  /* ---- A sheet above the page for things that belong to no element: rings, checks, the flying post ----
     It lies outside body, takes no presses, is hidden from screen readers and shows only while something is on it.
     Its pieces live in a shadow tree: adding a node to the page itself makes the browser look at every :has() rule. */
  const LOOK = `
    div{position:absolute;box-sizing:border-box}
    svg{display:block;width:100%;height:100%}
    .al-mark svg,.al-swap svg{fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
    .al-wave{border:2px solid var(--color-accent);border-radius:999px}
    .al-mark{border-radius:50%;background:#14713f;color:#fff;box-shadow:0 0 0 2px var(--color-surface)}
    .al-post{display:grid;place-items:center;overflow:hidden;border:1px solid var(--color-border-strong);border-radius:14px;background:var(--color-surface);box-shadow:0 10px 28px rgb(46 16 101/.22)}
    .al-post svg{width:26px;height:26px}
    .al-post img{width:100%;height:100%;object-fit:cover}
    .al-shine{overflow:hidden}
    .al-shine i{position:absolute;inset:0 auto 0 0;width:45%;background:linear-gradient(100deg,transparent,rgb(255 255 255/.34),transparent)}
    .al-bit{border-radius:1.5px;background:#6d28d9}
    .al-bit-1{background:#c4b5fd}.al-bit-2{background:#f5b83d}.al-bit-3{background:#1fa971}`;
  let host = null, air = null;
  try {
    const css = new CSSStyleSheet();
    css.replaceSync(LOOK);
    host = document.createElement("div");
    host.id = "alive-layer"; host.setAttribute("aria-hidden", "true"); host.setAttribute("popover", "manual");
    air = host.attachShadow({ mode: "open" });
    air.adoptedStyleSheets = [css];
    root.append(host);
  } catch { host = air = null; } /* an older browser goes without these */
  const scale = () => host.getBoundingClientRect().width / host.offsetWidth || 1;
  /* A piece at a place on the screen, given as a rectangle */
  function piece(cls, q, inner = []) {
    if (host.showPopover && !host.matches(":popover-open")) host.showPopover(); /* above an open dialog too */
    const home = host.getBoundingClientRect(), k = scale(), el = document.createElement("div");
    el.className = cls;
    for (const [p, v] of [["left", q.left - home.left], ["top", q.top - home.top], ["width", q.width], ["height", q.height]]) el.style.setProperty(p, v / k + "px");
    el.append(...inner);
    air.append(el);
    return el;
  }
  const drop = el => () => { el.remove(); if (!air.childElementCount && host.matches(":popover-open")) host.hidePopover(); };
  function drawing(paths, size = 24) {
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
    for (const d of paths) { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); svg.append(p); }
    return svg;
  }
  /* These follow a place on the page, so they end when the page scrolls. The flight goes to a fixed place. */
  const pinned = new Set();

  /* ---- The bell ---- */
  const bellBtn = () => $("notif-btn");
  function unread() {
    const badge = $("notif-badge");
    if (!badge || badge.hidden) return 0;
    return +(/\d+/.exec(bellBtn()?.getAttribute("aria-label") || "") || [parseInt(badge.textContent, 10) || 0])[0];
  }
  function ring(power) {
    const btn = bellBtn(), svg = btn?.querySelector("svg");
    if (!seen(btn) || !svg || live.has(svg) && power < 1) return;
    const clapper = svg.children.length === 2 ? svg.children[1] : null, a = 17 * power, now = live.has(svg) && poses.get(svg)?.rotation || 0; /* a bell that is swinging goes on from where it is */
    run(svg, [svg, clapper], (tl, m) => {
      tl.to(pose(m, svg, "50% 8%"), { keyframes: { rotation: [now, a, -a * .84, a * .64, -a * .46, a * .28, -a * .13, 0], easeEach: "sine.inOut" }, duration: .55 + .55 * power, ease: "none" }, 0);
      if (clapper) tl.to(clapper, { keyframes: { x: [0, -2.2 * power, 2 * power, -1.5 * power, 1.1 * power, -.6 * power, 0], easeEach: "sine.inOut" }, duration: .5 + .5 * power, ease: "none" }, .05);
    });
  }
  function pop(el, size = 1.28) {
    if (seen(el)) run(el, el, (tl, m) => tl.fromTo(el.matches("svg") ? pose(m, el) : el, { scale: 1 }, { keyframes: { scale: [1, size, .93, 1], easeEach: "sine.inOut" }, duration: .34, ease: "none" }));
  }
  function wave(el) {
    if (!air || off() || !seen(el)) return;
    const w = piece("al-wave", el.getBoundingClientRect());
    pinned.add(w);
    run(w, w, tl => tl.fromTo(w, { scale: .9, opacity: .7 }, { scale: 2.3, opacity: 0, duration: .65, ease: "power2.out" }), () => { pinned.delete(w); drop(w)(); });
  }
  let bellCount = unread(), greeted = false, waitingNews = false, bellTimer = 0;
  function bell() {
    const n = unread(), was = bellCount;
    if (n === was) return;
    bellCount = n;
    if (!greeted) return; /* the app is still filling itself */
    if (n > was) { if (document.hidden) waitingNews = true; else news(); }
    else if (n) pop($("notif-badge"), 1.16);
    remind();
  }
  function news() { waitingNews = false; if (fades()) { fade("badge", $("notif-badge"), .3); return; } ring(1); pop($("notif-badge")); wave($("notif-badge")); }
  /* While something is unread the bell swings softly from time to time. A timer waits, nothing runs. */
  function remind(ms = 20000) {
    clearTimeout(bellTimer);
    bellTimer = 0;
    if (!bellCount || off()) return;
    bellTimer = setTimeout(() => { const b = bellBtn(); if (b?.getAttribute("aria-expanded") !== "true" && !b?.matches(":hover")) ring(.5); remind(); }, ms);
  }
  function greet() {
    if (greeted) return;
    if (document.hidden) return; /* a tab opened in the background greets when it is looked at */
    greeted = true; bellCount = unread();
    if (bellCount) news();
    remind();
  }

  /* ---- Icons of the side bar and the bottom bar ---- */
  let symbols = null; /* the drawings behind <use>, read once so that their parts can move */
  const drawings = () => document.querySelectorAll("#nav svg>use,#bottomnav svg>use,#more-sheet svg>use,[data-gesture] svg>use");
  function readSymbols() {
    const file = drawings()[0]?.getAttribute("href")?.split("#")[0];
    if (!file || symbols) return;
    symbols = new Map();
    fetch(file).then(r => r.ok ? r.text() : "").then(t => {
      for (const s of new DOMParser().parseFromString(t, "image/svg+xml").querySelectorAll("symbol")) symbols.set(s.id, s);
      drawings().forEach(use => parts(use));
    }).catch(() => {});
  }
  /* The parts of a drawing lie hidden beside it. They are shown in its place for the length of a gesture. */
  function parts(use) {
    const svg = use.parentNode, name = (use.getAttribute("href") || "").split("#")[1], old = svg.querySelector("g[data-parts]");
    if (old?.dataset.parts === name) return old;
    old?.remove();
    const s = symbols?.get(name);
    if (!s || s.getAttribute("viewBox") !== svg.getAttribute("viewBox")) return null;
    const box = document.createElementNS(NS, "g");
    for (const a of s.attributes) if (!/^(?:id|viewBox)$/.test(a.name)) box.setAttribute(a.name, a.value);
    box.dataset.parts = name; box.setAttribute("display", "none"); /* an attribute, so a copy of the icon as text stays allowed */
    for (const c of s.children) box.append(document.importNode(c, true));
    svg.append(box);
    return box;
  }
  function shapes(svg) {
    const use = svg.querySelector("use");
    if (!use) return { list: [...svg.children], end() {} };
    const box = parts(use);
    if (!box) return { list: [], end() {} };
    box.removeAttribute("display"); use.setAttribute("visibility", "hidden");
    return { list: [...box.children], end() { box.setAttribute("display", "none"); use.removeAttribute("visibility"); } };
  }
  const swing = (tl, el, prop, values, duration, at = 0) => tl.to(el, { keyframes: { [prop]: values, easeEach: "sine.inOut" }, duration, ease: "none" }, at);
  const sketch = (tl, el, duration, at = 0, len = 24) => tl.fromTo(el, { strokeDasharray: len + " " + 2 * len, strokeDashoffset: len }, { strokeDashoffset: 0, duration, ease: "power2.out" }, at);
  const is = tag => el => el.tagName.toLowerCase() === tag;
  const pair = (tl, p) => { /* two people: the first nods, then the one behind */
    const heads = p.filter(is("circle"));
    if (heads.length > 1) heads.forEach((h, i) => swing(tl, h, "y", [0, -2.4, .5, 0], .3, i * .08));
    else { if (heads[0]) swing(tl, heads[0], "y", [0, -2.4, .5, 0], .3); swing(tl, p[p.length - 1], "x", [0, 1.8, -.4, 0], .3, .08); }
  };
  const GESTURES = {
    dashboard: (tl, p) => tl.fromTo(p, { scale: .55, transformOrigin: "50% 50%" }, { scale: 1, duration: .24, ease: "back.out(2)", stagger: .035 }),
    composer(tl, p) { /* the pencil writes, the line under it follows */
      const pen = p[p.length - 1];
      swing(tl, pen, "x", [0, -2.2, -.6, -2.6, 0], .4); swing(tl, pen, "y", [0, .8, -1, .6, 0], .4);
      if (/^M12 20h/.test(p[0].getAttribute("d") || "")) sketch(tl, p[0], .34, .06, 9);
    },
    queue: (tl, p) => p.forEach((l, i) => sketch(tl, l, .32, i * .04, 16)),
    calendar(tl, p, svg) { /* the page folds up to the line under the rings and falls back */
      const page = p.find(is("rect")), days = p.filter(e => /h\.01$/.test(e.getAttribute("d") || ""));
      if (!page) { GESTURES.other(tl, p, svg); return; }
      tl.set(page, { svgOrigin: "12 " + (page.getAttribute("y") || 4) }).to(page, { scaleY: .33, duration: .15, ease: "power2.in" }).to(page, { scaleY: 1, duration: .24, ease: "back.out(1.6)" });
      if (days.length) tl.to(days, { opacity: 0, duration: .05 }, 0).to(days, { opacity: 1, duration: .1, stagger: .02 }, .24);
    },
    outreach(tl, p, svg) { swing(tl, svg, "x", [0, 1.8, 0, -1.6, 0], .42); swing(tl, svg, "y", [0, -1.4, -2.2, -.8, 0], .42); },
    inbox: (tl, p) => tl.to(p, { x: 20, y: -20, duration: .17, ease: "power2.in" }).set(p, { x: -20, y: 20 }).to(p, { x: 0, y: 0, duration: .24, ease: "back.out(1.3)" }),
    comments(tl, p, svg) { swing(tl, svg, "rotation", [0, -11, 7, -3, 0], .38); },
    whatsapp(tl, p, svg) { swing(tl, svg, "rotation", [0, 9, -7, 3, 0], .38); },
    accounts(tl, p) { const head = p.find(is("circle")); swing(tl, head, "y", [0, -2.6, .5, 0], .32); },
    connect(tl, p) { swing(tl, p[0], "x", [0, 2.4, -.6, 0], .32); swing(tl, p[p.length - 1], "x", [0, -2.4, .6, 0], .32); },
    analytics: (tl, p) => p.length > 1 ? p.forEach((l, i) => sketch(tl, l, .28, i * .06, 20)) : sketch(tl, p, .36, 0, 20),
    competitors: pair, team: pair,
    campaigns(tl, p, svg) { swing(tl, svg, "rotation", [0, -13, 9, -6, 3, 0], .4); },
    sites(tl, p) { /* the lines from pole to pole pass to the other side, so it seems to turn */
      const lines = p.filter(e => /^M12 [23]a/.test(e.getAttribute("d") || ""));
      if (lines.length) tl.set(lines, { svgOrigin: "12 12" }).to(lines, { scaleX: -1, duration: .4, ease: "power1.inOut" });
    },
    contacts(tl, p) { const tick = p.find(e => is("polyline")(e) || /^m1[67] 1/.test(e.getAttribute("d") || "")); if (tick) sketch(tl, tick, .32, 0, 10); else GESTURES.accounts(tl, p); },
    library(tl, p) { /* a shelf tips its last book, one book opens its cover */
      if (is("rect")(p[0])) { tl.set(p[p.length - 1], { transformOrigin: "80% 100%" }); swing(tl, p[p.length - 1], "rotation", [0, -11, 4, 0], .38); }
      else tl.set(p[0], { svgOrigin: "4 12" }).to(p[0], { scaleX: .3, duration: .16, ease: "power2.in" }).to(p[0], { scaleX: 1, duration: .22, ease: "back.out(1.5)" });
    },
    settings: (tl, p, svg) => tl.to(svg, { rotation: 90, duration: .4, ease: "back.out(1.5)" }),
    assistant: (tl, p) => p.slice(-2).forEach((s, i) => { tl.set(s, { transformOrigin: "50% 50%" }, 0); swing(tl, s, "scale", i ? [1, 0, 1.35, 1] : [1, .7, 1.12, 1], .36, i * .06); }),
    more: (tl, p) => p.forEach((d, i) => swing(tl, d, "y", [0, -3.4, 1, 0], .3, i * .05)),
    other(tl, p, svg) { swing(tl, svg, "scale", [1, 1.16, .96, 1], .3); }
  };
  const HINGE = { comments: "14% 88%", whatsapp: "14% 88%", campaigns: "20% 60%" };
  function gesture(btn) {
    const svg = btn?.querySelector("svg");
    if (!svg || off() || live.has(svg) || !seen(svg) || quiet(btn)) return;
    const made = shapes(svg), name = btn.dataset.gesture || (btn.id === "more-open" ? "more" : btn.dataset.s || btn.dataset.more);
    const move = made.list.length && GESTURES[name] || GESTURES.other;
    run(svg, [svg, ...made.list], (tl, m) => move(tl, made.list, pose(m, svg, HINGE[name])), made.end);
  }
  const ICONS = "#nav button[data-s],#bottomnav button,#more-sheet button[data-more],[data-gesture]";

  /* ---- Counts in the side bar and the bottom bar ---- */
  let holdQueue = false; /* the queue count waits for the post that is on its way to it */
  function counts(list) {
    if (!greeted || list.size > 4) return; /* the whole app was just filled, not one thing changed */
    for (const el of list) if (el.textContent.trim() && !(holdQueue && el.closest('[data-s="queue"]'))) pop(el);
  }

  /* ---- What was pressed last, and where it was ---- */
  let press = null;
  function noted(el, how) {
    const inMenu = el.closest('.more-menu,[role="menu"]');
    const at = inMenu && el.closest("[data-post-id],.item,.an-card,tr,li")?.querySelector('[aria-haspopup="menu"]') || el;
    press = { el: at, how, at: performance.now() };
  }
  /* The best place to answer: the control itself, or the message at the bottom when the control has gone */
  function place() {
    if (press && performance.now() - press.at < 6000 && seen(press.el)) { const q = press.el.getBoundingClientRect(); if (near(q)) return { q, el: press.el }; }
    return null;
  }

  /* ---- A check that draws itself ---- */
  const CHECK = "M7 12.6l3.4 3.4L17 9";
  function mark(q, el) {
    if (!air || off() && !fades()) return;
    stop("mark");
    const size = 22, x = Math.min(innerWidth - size - 4, Math.max(4, q.right - size * .6)), y = Math.max(4, q.top - size * .4);
    const m = piece("al-mark", { left: x, top: y, width: size, height: size }, [drawing([CHECK])]), line = m.querySelector("path");
    if (el) pinned.add(m);
    const end = () => { pinned.delete(m); drop(m)(); };
    if (fades()) { hold("mark", [m.animate([{ opacity: 0 }, { opacity: 1, offset: .17 }, { opacity: 1, offset: .82 }, { opacity: 0 }], 700)], end, [m]); return; }
    run("mark", [m, line], tl => {
      tl.fromTo(m, { scale: .3, opacity: 0 }, { scale: 1, opacity: 1, duration: .2, ease: "back.out(2.2)" }, 0);
      sketch(tl, line, .24, .1, 16);
      tl.to(m, { scale: .8, opacity: 0, duration: .14, ease: "power2.in" }, .56);
    }, end);
  }
  /* The icon of the pressed button becomes a check and comes back */
  function swap(el) {
    const icon = el.querySelector("svg");
    if (!air || off() || !icon || icon.getBoundingClientRect().width > 28) return false;
    const m = piece("al-swap", icon.getBoundingClientRect(), [drawing([CHECK])]), line = m.querySelector("path");
    m.style.color = getComputedStyle(el).color;
    pinned.add(m);
    run("mark", [icon, m, line], (tl, move) => {
      const o = pose(move, icon);
      tl.to(o, { opacity: 0, scale: .6, duration: .1 }, 0);
      sketch(tl, line, .24, .06, 16);
      tl.to(m, { opacity: 0, duration: .12 }, .56).to(o, { opacity: 1, scale: 1, duration: .14, ease: "back.out(2)" }, .56);
    }, () => { pinned.delete(m); drop(m)(); });
    return true;
  }
  function answer(kind) {
    const at = place();
    if (at) { if (kind !== "copied" || !swap(at.el)) mark(at.q, at.el); return; }
    atMessage();
  }
  /* The dialog or the row is gone: the check goes to the message that says so */
  function atMessage() {
    const t = $("toast");
    if (t) setTimeout(() => { if (seen(t) && t.classList.contains("show")) { const q = t.getBoundingClientRect(); mark({ right: q.left + 14, top: q.top }); } }, 210);
  }
  const GOOD = /\b(?:copied|saved|sent|connected|added|created|scheduled|answered|renamed|updated|uploaded|imported|confirmed|joined|restored|downloaded|exported|verified|ready|noted)\b/i;
  const BAD = /\b(?:not|no|nothing|never|cannot|failed|first|choose|keep|enter|already|invalid|limit|full|expired|paused|copy your|was no longer|if the)\b|can[’']t|couldn[’']t|didn[’']t|^add |^copy /i;
  function message() {
    const text = ($("toast")?.firstChild?.nodeValue || "").trim();
    if (!text) return;
    const posted = postsChanged();
    if (posted) { postedNow(posted); return; }
    if (BAD.test(text) || !GOOD.test(text) || flying && performance.now() - flying < 900) return;
    if (press?.how === "toggle") return; /* the switch itself already moved */
    answer(/\bcopied\b/i.test(text) ? "copied" : "saved");
  }

  /* ---- Posts: the first one marked Posted, a queue that is done ---- */
  const allPosts = () => { try { return Array.isArray(posts) ? posts : []; } catch { return []; } };
  const tally = () => { const done = new Set(); let open = 0; for (const p of allPosts()) if (p.status === "posted") done.add(p.id); else if (p.status === "ready") open++; return { done, open }; };
  let before = tally();
  /* The posts that became Posted since the last look, when it was one press and not a whole import */
  function postsChanged() {
    const was = before, now = before = tally(), fresh = [...now.done].filter(id => !was.done.has(id));
    if (!fresh.length || fresh.length > 50 || !press || performance.now() - press.at > 8000) return null;
    return { ids: fresh, first: !was.done.size, clear: was.open > 0 && !now.open && allPosts().length > 1 };
  }
  function postedNow({ ids, first, clear }) {
    if (off() && !fades()) return;
    const card = document.querySelector(`.section.active [data-post-id="${ids[0]}"]`), chip = [...card?.querySelectorAll(".badge") || []].find(b => /posted/i.test(b.textContent));
    /* Only at the badge of this very post. When the post has moved to another group, a different one lies where it was. */
    const q = seen(chip) ? chip.getBoundingClientRect() : null, here = !!q && near(q);
    if (here) mark(q, true); else atMessage();
    const kind = off() ? "" : first && remember("first") ? "first" : clear && remember("clear") ? "clear" : "";
    if (kind) paper(here ? q : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 });
  }
  /* A small celebration happens once in the life of a workspace. It is kept with the other choices in sm-prefs. */
  function remember(kind) {
    try {
      const prefs = appPrefs();
      if (prefs.cheered?.[kind] || window.OmniStorage?.state) return false;
      return store.set("sm-prefs", { ...prefs, cheered: { ...prefs.cheered, [kind]: 1 } });
    } catch { return false; }
  }
  function paper(q) {
    if (!air) return;
    const x = q.left + q.width / 2, y = q.top + q.height / 2;
    const bits = Array.from({ length: 14 }, (_, i) => piece("al-bit al-bit-" + i % 4, { left: x - 3, top: y - 5, width: 6, height: 10 }));
    run("paper", bits, tl => bits.forEach((b, i) => {
      const angle = Math.PI * (1.06 + .88 * i / 13), far = 58 + i * 37 % 46, up = Math.sin(angle) * far;
      tl.to(b, { x: Math.cos(angle) * far, duration: .68, ease: "power2.out" }, 0)
        .to(b, { y: up, duration: .28, ease: "power2.out" }, 0).to(b, { y: up + 74, duration: .4, ease: "power1.in" }, .28)
        .to(b, { rotation: (i % 2 ? 1 : -1) * (160 + i * 23), rotationX: 200 + i * 31, duration: .68, ease: "none" }, 0)
        .to(b, { opacity: 0, duration: .18 }, .5);
    }), () => bits.forEach(b => drop(b)()));
  }

  /* ---- A scheduled post flies to the Queue ---- */
  let parcel = null, flying = 0;
  /* What the post looks like is taken before the app saves it and empties the composer */
  function pack(btn) {
    const box = $("p-media-area")?.closest(".section") || btn.closest(".section") || document;
    const shot = [...box.querySelectorAll("#pv-media img,#pv-body img,#om-tiles img,#pv-media video,#om-tiles video")].find(seen), icon = box.querySelector(".pv-card .plat-ico");
    const from = [shot, box.querySelector(".pv-card"), btn].find(e => seen(e) && near(e.getBoundingClientRect())) || btn;
    parcel = { from: from.getBoundingClientRect(), shot, icon: icon?.cloneNode(true), at: performance.now() };
    if (icon) { const now = getComputedStyle(icon); parcel.icon.style.color = now.color; parcel.icon.style.filter = now.filter; }
    if (shot) parcel.src = shot.currentSrc || shot.src || shot.poster;
  }
  function fly() {
    const to = [...document.querySelectorAll('#nav [data-s="queue"],#bottomnav [data-s="queue"]')].find(b => seen(b) && near(b.getBoundingClientRect()));
    const box = parcel;
    parcel = null;
    if (!air || !to || !box || off() || performance.now() - box.at > 5000) return false;
    const face = [];
    if (box.src && !(box.shot instanceof HTMLVideoElement)) { const i = new Image(); i.alt = ""; i.src = box.src; face.push(i); }
    else if (box.icon) face.push(box.icon);
    const size = 56, sx = Math.min(innerWidth - size, Math.max(0, box.from.left + box.from.width / 2 - size / 2)), sy = Math.min(innerHeight - size - 20, Math.max(8, box.from.top + Math.min(box.from.height, 160) / 2 - size / 2));
    const icon = to.querySelector("svg")?.getBoundingClientRect() || to.getBoundingClientRect();
    const card = piece("al-post" + (box.src ? " al-photo" : ""), { left: sx, top: sy, width: size, height: size }, face), turn = icon.left < sx ? -1 : 1;
    const k = scale();
    const dx = (icon.left + icon.width / 2 - sx - size / 2) / k, dy = (icon.top + icon.height / 2 - sy - size / 2) / k;
    flying = performance.now(); holdQueue = true;
    run("flight", card, tl => {
      tl.fromTo(card, { scale: .7, opacity: 0 }, { scale: 1, opacity: 1, duration: .12, ease: "power2.out" }, 0)
        .to(card, { y: dy < 0 ? 10 : -34, duration: .14, ease: "power2.out" }, 0)
        .to(card, { x: dx, duration: .52, ease: "power2.in" }, .12)
        .to(card, { y: dy, duration: .52, ease: dy < 0 ? "power2.out" : "power2.in" }, .14)
        .to(card, { rotation: turn * 14, duration: .3, ease: "power1.inOut" }, .12)
        .to(card, { scale: .26, duration: .5, ease: "power2.in" }, .16)
        .to(card, { opacity: 0, duration: .06 }, .62);
    }, () => { drop(card)(); holdQueue = false; if (off()) return; gesture(to); const n = to.querySelector(".count,.bn"); if (n) pop(n, 1.36); });
    return true;
  }

  /* ---- A new page ---- */
  let visit = null;
  const visitOf = sec => ({ sec, shine: false, empties: new Set(), bars: new Map(), drawn: new Map(), keys: new WeakMap() });
  /* The title and the first blocks. Tall blocks are opened up, so only what is on screen moves. */
  function firstBlocks(box, out = [], depth = 0) {
    for (const el of box.children) {
      if (out.length >= 9) break;
      if (el.hidden || /^(?:SCRIPT|STYLE|TEMPLATE|DIALOG)$/.test(el.tagName) || el.matches(".sr-only,.chat-shell,.m-ghost")) continue;
      const q = el.getBoundingClientRect();
      if (!q.height && el.children.length && getComputedStyle(el).display === "contents") { firstBlocks(el, out, depth); continue; }
      if (!near(q)) { if (q.top >= innerHeight) break; continue; }
      if (q.height > innerHeight * .55 && depth < 3 && el.children.length && !el.matches("table,.cal,.crm-kanban")) firstBlocks(el, out, depth + 1);
      else if (!/fixed|sticky/.test(getComputedStyle(el).position)) out.push(el);
    }
    return out;
  }
  /* The app is busiest while a page opens, so the browser itself moves these, apart from the scripts */
  function rise(blocks) {
    const moves = blocks.map((el, i) => el.animate([{ transform: "translateY(8px)" }, { transform: "none" }], { duration: 220, delay: 120 * i / Math.max(1, blocks.length - 1), easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" }));
    hold("page", moves);
    reading.add("page");
  }
  let openedAt = 0;
  function opened(sec) {
    if (!sec || visit?.sec === sec) return;
    const first = !visit, hurry = performance.now() - openedAt < 250;
    openedAt = performance.now();
    visit = visitOf(sec);
    stop("page"); letGo();
    if (off()) { if (fades() && !first) fade("page", firstBlocks(sec), .3); look(sec); return; }
    if (!first && !hurry) {
      rise(firstBlocks(sec));
    }
    look(sec);
  }
  const page = motion.page;
  motion.page = sec => { page(sec); try { opened(sec); } catch (err) { console.warn("Movement skipped:", err); } };

  /* ---- Numbers count when they change. The four on Today are counted by the app itself. ---- */
  const NUMBERS = ".an-kv,.ad-kv,.ad-cv>b,.mod-kpi-val,.v-stat-n,.v-stats dd,[data-alive~='count']";
  const shown = new Map(), counting = new Map();
  /* The open page, and a window that lies over it */
  const boxes = sec => [sec, ...document.querySelectorAll("dialog[open]")].filter((b, i) => !i || !sec.contains(b));
  const PARTS = /^(\D*?)(-?\d[\d,]*(?:\.\d+)?)(\D*)$/;
  function numbers(sec) {
    const list = sec.querySelectorAll(NUMBERS);
    if (!list.length) return;
    const used = {};
    for (const el of list) {
      if (el.closest('[role="status"],[aria-live]') || quiet(el) || counting.has(el.firstChild)) continue; /* a number on its way is not a new value */
      const label = [...el.parentElement.children].find(c => c !== el && c.textContent.trim() && !/\d/.test(c.textContent))?.textContent.trim() || "";
      let key = sec.id + "|" + (el.closest("[data-alive-key]")?.dataset.aliveKey || el.className + "|" + label);
      used[key] = (used[key] || 0) + 1; key += "|" + used[key];
      const text = el.textContent, was = shown.get(key);
      if (was === text) continue;
      shown.set(key, text);
      if (was !== undefined && !off()) count(el, was, text);
    }
  }
  function count(el, from, to) {
    const a = PARTS.exec(from.trim()), b = PARTS.exec(to.trim()), node = el.firstChild;
    if (!a || !b || a[1] !== b[1] || a[3] !== b[3] || el.childNodes.length !== 1 || node.nodeType !== 3 || !seen(el) || !near(el.getBoundingClientRect())) return;
    const digits = (b[2].split(".")[1] || "").length, commas = b[2].includes(","), num = s => +s.replace(/,/g, "");
    const o = { v: num(a[2]) }, end = () => { node.nodeValue = to; counting.delete(node); };
    const write = () => { node.nodeValue = b[1] + o.v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: commas }) + b[3]; };
    write();
    counting.set(node, { end, tween: g.to(o, { v: num(b[2]), duration: .42, ease: "power3.out", onUpdate: write, onComplete: end }) });
  }
  const endCounts = () => { for (const c of [...counting.values()]) { c.tween.kill(); c.end(); } };

  /* ---- Charts ---- */
  const BARS = ".an-bar,.an-meter>i,.ff-bar>i,.rv-bar>i,[data-alive~='bar'],[data-alive~='bar-up']", LINES = "svg.an-svg,svg.an-mini,svg[data-alive~='line']";
  const upright = bar => bar.matches("[data-alive~='bar-up']");
  const sizeOf = bar => upright(bar) ? parseFloat(bar.style.height) || 0 : bar.matches("i,[data-alive]") ? parseFloat(bar.style.width) || 0 : [...bar.children].reduce((n, i) => n + (parseFloat(i.style.width) || 0), 0) || parseFloat(bar.style.width) || 0;
  const eye = new IntersectionObserver(entries => {
    for (const e of entries) if (e.isIntersecting) { eye.unobserve(e.target); if (visit && e.target.isConnected) draw(e.target, visit.keys.get(e.target), 0); }
  });
  /* Each chart is drawn once on a visit. When the app rebuilds it in the meantime, the new one carries on. */
  function draw(el, key, from, at = performance.now()) {
    visit.drawn.set(key, { from, at });
    const tl = off() ? null : el.matches(LINES) ? line(el) : grow(el, from), gone = (performance.now() - at) / 1000;
    if (tl && gone > .02) tl.time(gone);
  }
  function grow(bar, from) {
    const way = upright(bar) ? "scaleY" : "scaleX";
    return run(bar, bar, tl => tl.fromTo(bar, { [way]: from, transformOrigin: "0 100%" }, { [way]: 1, duration: .36, ease: "power3.out" }), () => still(bar));
  }
  const still = bar => { bar.style.animation = "none"; }; /* the page's own entrance must not start a second time */
  const strokes = svg => { const own = svg.querySelectorAll(".an-line,[data-line]"); return [...own.length ? own : svg.querySelectorAll("polyline")].slice(0, 6); };
  function line(svg) {
    const paths = strokes(svg), area = svg.querySelector(".an-area"), dots = [...svg.querySelectorAll(":scope>circle,.an-dot")].slice(0, 40);
    if (!paths.length) return null;
    /* A drawing that is stretched to its box has no true length, so it is uncovered from the left */
    if (paths.some(p => p.getAttribute("vector-effect"))) return run(svg, svg, tl => tl.fromTo(svg, { clipPath: "inset(-6px 100% -6px -6px)" }, { clipPath: "inset(-6px -2% -6px -6px)", duration: .55, ease: "power2.inOut" }));
    const long = paths.map(p => Math.ceil(p.getTotalLength()) + 2);
    return run(svg, [...paths, area, ...dots], tl => {
      paths.forEach((p, i) => tl.fromTo(p, { strokeDasharray: long[i] + " " + long[i], strokeDashoffset: long[i] }, { strokeDashoffset: 0, duration: .55, ease: "power2.inOut" }, 0));
      if (area) tl.from(area, { opacity: 0, duration: .3 }, .3);
      if (dots.length) tl.fromTo(dots, { opacity: 0 }, { opacity: 1, duration: .12, stagger: { amount: .36 } }, dots.length > 1 ? .08 : .4);
    });
  }
  function charts(all) {
    const used = {}, now = performance.now();
    for (const el of all.flatMap(b => [...b.querySelectorAll(BARS + "," + LINES)])) {
      if (quiet(el)) continue;
      const isLine = el.matches(LINES), row = el.closest("tr,li,.an-acc,.ff-stage,.rv-row,.rv-pair,button") || el.parentElement;
      let key = (isLine ? "line " : "bar ") + (el.closest("[data-alive-key]")?.dataset.aliveKey || el.closest("[data-fkey]")?.dataset.fkey || row.querySelector("b,span,th")?.textContent.replace(/[\d.,]+/g, "").trim() || "");
      used[key] = (used[key] || 0) + 1; key = visit.keys.get(el) || key + "|" + used[key];
      const size = isLine ? strokes(el).map(p => p.getAttribute("d") || p.getAttribute("points")).join("|") : sizeOf(el), was = visit.bars.get(key);
      if (visit.keys.has(el) && was === size) continue;
      visit.keys.set(el, key); visit.bars.set(key, size);
      if (!isLine) still(el);
      const drawn = visit.drawn.get(key), inSight = near(el.getBoundingClientRect());
      if (!inSight) { if (!drawn || was !== size) { visit.drawn.delete(key); eye.observe(el); } }
      else if (!drawn) draw(el, key, 0);
      else if (was !== size) draw(el, key, !isLine && size > 0 ? Math.min(4, was / size) : 0);
      else if (now - drawn.at < 600) draw(el, key, drawn.from, drawn.at);
    }
  }

  /* ---- An empty page: its drawing settles once ---- */
  function empties(sec) {
    for (const el of sec.querySelectorAll(".empty,[data-alive~='art']")) {
      const name = el.dataset.aliveKey || el.textContent.slice(0, 60);
      if (visit.empties.has(name) || quiet(el) || !seen(el) || !near(el.getBoundingClientRect())) continue;
      visit.empties.add(name);
      const art = el.matches("svg,img") ? el : [...el.querySelectorAll("svg")].find(s => s.getBoundingClientRect().width >= 32), look = getComputedStyle(el, "::before");
      const frames = [{ opacity: 0, transform: "translateY(10px) rotate(-5deg) scale(.94)" }, { opacity: 1, transform: "translateY(-2px) rotate(1.5deg)", offset: .7 }, { opacity: 1, transform: "none" }], time = { duration: 700, easing: "cubic-bezier(.22,1,.36,1)" };
      if (art) art.animate(frames, time);
      else if (look.content !== "none" && parseFloat(look.width) >= 32) el.animate(frames, { ...time, pseudoElement: "::before" });
    }
  }

  function look(sec) {
    if (!visit || sec !== visit.sec) return;
    const all = boxes(sec);
    all.forEach(numbers);
    if (off()) return;
    charts(all);
    all.forEach(empties);
  }

  /* ---- An answer from the assistant ---- */
  let waited = null;
  function talk(box) {
    const last = box.id === "ai-answer" ? box : [...box.querySelectorAll(".chat-msg")].pop();
    if (!last) { waited = null; return; }
    if (last.classList.contains("wait")) {
      waited = box;
      const p = last.querySelector(".chat-bubble p") || last.querySelector(".chat-bubble");
      if (p && !off()) { const d = document.createElement("span"); d.className = "al-dots"; d.setAttribute("aria-hidden", "true"); d.append(...[0, 1, 2].map(() => document.createElement("i"))); p.append(d); }
      return;
    }
    if (last.matches(".user") || box.id !== "ai-answer" && waited !== box) return;
    waited = null;
    read(box.id === "ai-answer" ? [box] : [...last.querySelectorAll(".chat-bubble>*")]);
  }
  /* The whole answer is there at once. It is uncovered line by line, and any press, key or scroll shows it all. */
  function read(blocks) {
    const list = blocks.filter(el => seen(el) && near(el.getBoundingClientRect())).slice(0, 12);
    if (fades()) { fade("read", list); return; }
    if (off() || !list.length || list.length === 1 && list[0].textContent.trim().length < 24) return;
    const lines = list.map(el => Math.max(1, Math.min(14, Math.round(el.offsetHeight / (parseFloat(getComputedStyle(el).lineHeight) || 22))))), all = lines.reduce((a, b) => a + b), each = Math.min(.07, .66 / all);
    run("read", list, tl => {
      let at = 0;
      list.forEach((el, i) => { tl.fromTo(el, { clipPath: "inset(0 -8px 100% -8px)" }, { clipPath: "inset(0 -8px 0% -8px)", duration: each * lines[i], ease: `steps(${lines[i]})` }, at); at += each * lines[i]; });
    });
    reading.add("read");
  }

  /* ---- A field that needs another look ---- */
  function shake(el) {
    if (!press || performance.now() - press.at > 1200 || !seen(el)) return;
    run(el, el, tl => swing(tl, el, "x", [0, -6, 5, -4, 2, 0], .34));
  }

  /* ---- Files that finished uploading ---- */
  let loading = null; /* the files that were there before, while new ones are being read */
  function files(list) {
    const ids = () => [...list.children].map(n => n.dataset.omId).filter(Boolean);
    if (list.querySelector(".om-wait")) { loading ||= new Set(ids()); return; }
    if (!loading) return;
    const old = loading;
    loading = null;
    requestAnimationFrame(() => { /* the list is drawn several times while the file is saved */
      const fresh = [...list.children].filter(n => n.dataset.omId && !old.has(n.dataset.omId)).slice(0, 10).map(n => n.querySelector(".om-box") || n).filter(seen);
      if (fades()) fade("files", fresh);
      else fresh.forEach((box, i) => run(box, box, tl => tl.fromTo(box, { clipPath: "inset(100% 0 0 0 round 10px)" }, { clipPath: "inset(0% 0 0 0 round 10px)", duration: .36, ease: "power3.out" }, i * .05)));
      const q = fresh[fresh.length - 1]?.getBoundingClientRect();
      if (q && near(q)) mark(q, true);
    });
  }

  /* ---- The main button catches the light once on each page ---- */
  function shine(btn) {
    if (!air || !visit || visit.shine || off() || btn.disabled || btn.getAttribute("aria-busy") === "true") return;
    visit.shine = true;
    const q = btn.getBoundingClientRect(), light = document.createElement("i"), s = piece("al-shine", q, [light]);
    s.style.borderRadius = getComputedStyle(btn).borderRadius;
    pinned.add(s);
    run("shine", light, tl => tl.fromTo(light, { xPercent: -110 }, { xPercent: 260, duration: .65, ease: "power1.inOut" }), () => { pinned.delete(s); drop(s)(); });
  }
  const MAIN = ".section.active .btn:not(.small),#create-post";

  /* ---- Listening. A fault in here may cost a movement, never a click. ---- */
  const guard = fn => e => { try { fn(e); } catch (err) { console.warn("Movement skipped:", err); } };
  const on = (type, fn, more) => addEventListener(type, guard(fn), { capture: true, passive: true, ...more });
  const enters = (e, sel) => { const el = e.target.closest?.(sel); return el && !el.contains(e.relatedTarget) ? el : null; };
  on("pointerover", e => {
    if (e.pointerType !== "mouse" || off()) return;
    const icon = enters(e, ICONS);
    if (icon) { gesture(icon); return; }
    if (enters(e, "#notif-btn")) { ring(.7); return; }
    const main = enters(e, MAIN);
    if (main) shine(main);
  });
  on("focusin", e => {
    if (off() || !e.target.matches?.(":focus-visible")) return;
    if (e.target.id === "notif-btn") ring(.7);
    else if (e.target.matches(MAIN) && e.target.matches("button,a")) shine(e.target);
  });
  on("pointerdown", e => { letGo(); if (e.button) return; const b = e.target.closest?.(ICONS); if (b) gesture(b); });
  on("keydown", letGo);
  on("wheel", letGo);
  on("scroll", () => { if (pinned.size) for (const [k, m] of [...live]) if (m.list.some(t => pinned.has(t) || pinned.has(t.parentElement))) stop(k); });
  on("click", e => {
    const el = e.target.closest?.("button,a,summary,label,[role=button],[role=menuitem]");
    if (!el || el.closest("#toast")) return;
    noted(el, el.matches("label") ? "toggle" : "press");
    if (el.id === "add-post-btn") pack(el);
    if (off()) return;
    if (!e.detail && el.matches(ICONS)) gesture(el);
    if (el.id === "theme-toggle") requestAnimationFrame(() => { /* the app puts the other icon in first */
      const s = el.querySelector("svg");
      if (s) run(s, s, (tl, m) => tl.fromTo(pose(m, s), { rotation: -80, scale: .5 }, { rotation: 0, scale: 1, duration: .34, ease: "back.out(1.7)" }));
    });
    if (el.matches(".chat-react-btn")) { const args = el.dataset.args; requestAnimationFrame(() => { const now = seen(el) ? el : [...document.querySelectorAll(".chat-react-btn")].find(b => b.dataset.args === args); if (now?.getAttribute("aria-pressed") === "true") pop(now.firstElementChild, 1.5); }); }
  });
  on("submit", e => { const b = e.submitter; if (b) noted(b, "press"); });
  on("change", e => {
    const el = e.target;
    if (!el.matches?.("input,select,textarea")) return;
    const box = el.matches("[type=checkbox],[type=radio]");
    noted(el, box ? "toggle" : "press");
    if (box) run(el, el, tl => tl.fromTo(el, { scale: .74 }, { keyframes: { scale: [.74, 1.14, .97, 1], easeEach: "sine.inOut" }, duration: .28, ease: "none" }));
  });
  addEventListener("omni-post-saved", guard(e => { if (!e.detail?.edited && e.detail?.status !== "posted") fly(); parcel = null; }));

  const heard = guard(records => {
    const changed = new Set();
    let tiles = null, said = false, rang = false, chat = null, drew = false, gone = false;
    for (const r of records) {
      const t = r.target;
      if (r.type === "attributes") {
        if (r.attributeName === "data-alive-done") { if (t.hasAttribute("data-alive-done") && seen(t) && !quiet(t)) { const q = t.getBoundingClientRect(); if (near(q)) mark(q, t); } continue; }
        if (r.attributeName === "aria-invalid") { if (t.getAttribute("aria-invalid") === "true") shake(t); }
        else if (t.id === "notif-btn" || t.id === "notif-badge") rang = true;
        continue;
      }
      if (r.removedNodes.length) gone = true;
      if (t.id === "toast") said = true;
      else if (t.id === "notif-badge") rang = true;
      else if (t.id === "chat-messages" || t.id === "ai-answer") chat = t;
      else if (t.id === "om-tiles") tiles = t;
      else if (t.matches(".count,.bn")) { if (t.closest("#nav,#bottomnav")) changed.add(t); }
      else drew = true;
    }
    if (gone) for (const [k, m] of [...live]) if (m.list[0]?.isConnected === false) stop(k);
    if (rang) bell();
    if (changed.size) counts(changed);
    if (said) message();
    if (chat) talk(chat);
    if (tiles) files(tiles);
    if (drew && visit) { const sec = document.querySelector(".section.active"); if (sec === visit.sec) look(sec); }
  });
  new MutationObserver(heard).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["aria-invalid", "aria-label", "hidden", "data-alive-done"] });

  /* A hidden tab, or the setting, ends everything at once in its final state */
  function change() {
    if (off()) { stopAll(); reading.clear(); endCounts(); clearTimeout(bellTimer); bellTimer = 0; return; }
    if (!greeted) setTimeout(greet, 700);
    else if (waitingNews) setTimeout(() => { if (waitingNews && !document.hidden) news(); remind(); }, 500);
    else remind();
  }
  document.addEventListener("visibilitychange", guard(change));
  system().addEventListener?.("change", guard(change));
  new MutationObserver(guard(change)).observe(root, { attributes: true, attributeFilter: ["data-motion"] });

  opened(document.querySelector(".section.active"));
  (window.requestIdleCallback || setTimeout)(readSymbols);
  setTimeout(guard(greet), 1100);
})();
