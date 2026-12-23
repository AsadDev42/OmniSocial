/* Movement: page changes, lists, tabs, panels and replies. Menus, dialogs and the toast move in motion.css.
   Nothing here changes what the app does. Just before a press it notes where things are. After the app has
   redrawn, it plays the difference with transform and opacity. The page itself is always in its final state,
   so an interrupted animation can never leave it half done. New screens get the same movement without extra code. */
(() => {
  "use strict";
  const root = document.documentElement;
  const EASE = "cubic-bezier(0.22,1,0.36,1)", SMALL = 140, PANEL = 200, MAX_ROWS = 60;
  const LISTS = '.list,ul,ol,tbody,[role="list"],[role="listbox"],[class*="list"],[class*="grid"],[class*="cards"],[class*="rows"],[class*="posts"],[class*="steps"],[class*="messages"],.chat-body,[data-motion-list]';
  /* Boards: one list of cards over many columns, so a card can travel from one column to another. */
  const BOARDS = [[".cal", "[data-post-id]"], [".crm-kanban", "[data-crm-card]"]];
  const NOT_LISTS = 'svg,select,nav,#bottomnav,#cmd-list,[role="menu"],[role="tablist"],[role="group"],.more-menu,.acts,.chart,.m-ghost';
  const POPOVERS = '.more-menu,.notif-panel,.platform-dd-panel,.profile-pop,.dp-pop,[role="menu"]';
  const DETAIL = '#crm-detail,.inbox-detail-pane,.wa-thread-pane,[data-motion-detail]';
  const BUBBLE = '.bubble,.bubble-group,.chat-msg,[class*="wa-msg"]';
  const GHOST = "m-ghost";

  const still = () => /^(?:reduce|less|off)$/.test(root.dataset.motion || "") || document.hidden || !Element.prototype.animate
    || matchMedia("(prefers-reduced-motion: reduce)").matches;
  const seen = el => el.getClientRects().length > 0;
  const near = r => r.bottom > -80 && r.top < innerHeight + 80;
  const scope = () => [document.querySelector(".section.active"), ...document.querySelectorAll("dialog[open]")].filter(Boolean);

  /* One movement per element: a new one replaces the old one. */
  const live = new WeakMap();
  function play(el, frames, duration, more) {
    live.get(el)?.cancel();
    const a = el.animate(frames, { duration, easing: EASE, ...more });
    live.set(el, a);
    return a;
  }
  const fade = (el, from = 0.35, ms = SMALL) => play(el, [{ opacity: from }, { opacity: 1 }], ms);
  const slide = (el, dx, dy, ms = PANEL) => play(el, [{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], ms);

  /* ---- Page change: only the content fades, everything around it stays where it is ---- */
  let shownPage = null, pageAt = 0, fadedAt = 0;
  function page(sec) {
    const same = sec === shownPage, first = !shownPage, now = performance.now(), hurry = now - fadedAt < 250;
    shownPage = sec;
    if (same || first || still()) return;
    fadedAt = now;
    if (!hurry) fade(sec); /* someone running through the pages sees each one at once */
  }

  /* ---- Where things are now ---- */
  const boardOf = el => BOARDS.find(([box]) => el.matches(box));
  const rowsOf = el => {
    const board = boardOf(el);
    return board ? [...el.querySelectorAll(board[1])] : [...el.children].filter(c => !c.classList.contains(GHOST) && !c.hidden);
  };
  const isList = el => el.matches(LISTS) && !el.closest(NOT_LISTS) && !el.closest(".cal,.crm-kanban") || !!boardOf(el);
  /* A name that finds the same box again after the app has rebuilt it */
  function boxKey(el) {
    if (el.id) return "#" + el.id;
    const home = el.parentElement?.closest("[id]") || document.body, cls = [...el.classList].map(c => "." + CSS.escape(c)).join("");
    return "#" + home.id + " " + el.tagName + cls + "@" + [...home.querySelectorAll(el.tagName + cls)].indexOf(el);
  }
  const words = el => el.textContent.replace(/\s+/g, " ").trim().slice(0, 160);
  function rowName(el) {
    for (const a of el.attributes) if (a.value && /^data-(?:[a-z-]+-)?(?:id|emp|card|uid|key)$/.test(a.name)) return a.name + "=" + a.value;
    if (el.id) return "#" + el.id;
    if (el.matches(BUBBLE)) return "text=" + words(el.querySelector("p") || el);
    for (const b of [el, ...el.querySelectorAll("[data-args]")].slice(0, 4)) {
      const id = /^\["?(\d{6,}|[^"$\d][^"]{3,})"?[,\]]/.exec(b.dataset.args || "")?.[1];
      if (id) return "args=" + id;
    }
    return "text=" + words(el.querySelector("b,strong,h3,h4,.title,.text") || el);
  }
  function named(rows) {
    const names = rows.map(rowName), count = {}, used = {};
    names.forEach(n => { count[n] = (count[n] || 0) + 1; });
    return rows.map((el, i) => {
      let n = count[names[i]] > 1 ? names[i] + "|" + words(el) : names[i];
      used[n] = (used[n] || 0) + 1;
      return used[n] > 1 ? n + "#" + used[n] : n;
    });
  }
  function readList(el) {
    const rows = rowsOf(el), box = el.getBoundingClientRect(), list = { el, count: rows.length, order: [], rows: new Map() };
    if (rows.length > MAX_ROWS) return list;
    list.order = named(rows);
    rows.forEach((r, i) => {
      const q = r.getBoundingClientRect();
      list.rows.set(list.order[i], { el: r, x: q.left - box.left, y: q.top - box.top, w: q.width, h: q.height, on: near(q) });
    });
    return list;
  }
  /* What follows a box on the page: it moves when the box grows or shrinks */
  function below(el) {
    const out = [], end = el.closest(".section,dialog") || document.body;
    for (let n = el; n && n !== end && out.length < 60; n = n.parentElement)
      for (let s = n.nextElementSibling; s; s = s.nextElementSibling) if (!s.classList.contains(GHOST)) out.push(s);
    return out;
  }
  const firstWords = el => words(el.querySelector("h1,h2,h3,h4,b,strong") || el);
  const headed = el => seen(el) ? firstWords(el) : "";

  let snap = { lists: new Map(), tops: new Map(), heads: new Map(), at: 0, scroll: 0 };
  function note() {
    const lists = new Map(), tops = new Map(), heads = new Map();
    for (const home of scope()) {
      const boxes = [...home.querySelectorAll(LISTS), ...home.querySelectorAll(".cal,.crm-kanban")];
      for (const el of new Set(boxes)) {
        if (lists.size > 60) break;
        if (!isList(el) || !seen(el)) continue;
        const list = readList(el);
        lists.set(boxKey(el), list);
      }
      for (const el of [...home.querySelectorAll(":scope>*,:scope>*>*,:scope>*>*>*")].slice(0, 260)) if (seen(el)) tops.set(el, el.getBoundingClientRect().top);
      for (const el of home.querySelectorAll(DETAIL)) heads.set(boxKey(el), headed(el));
    }
    snap = { lists, tops, heads, at: performance.now(), scroll: scrollY };
  }

  /* ---- After the app has redrawn ---- */
  /* A removed row folds up over its old place, as a copy that cannot be pressed or read. A row that comes back
     from Undo unfolds the same way. The margin of 24 keeps its shadow. */
  const OPEN = "inset(-24px -24px -24px -24px)", FOLDED = "inset(-24px -24px 100% -24px)";
  function ghosts(list, box, gone) {
    if (!gone.length || list.tagName === "TBODY" || boardOf(list)) return;
    const home = getComputedStyle(list).position === "static" ? list.offsetParent || document.body : list, h = home.getBoundingClientRect();
    const x = box.left - h.left - home.clientLeft + home.scrollLeft, y = box.top - h.top - home.clientTop + home.scrollTop;
    gone.forEach(old => ghost(list, old, x + old.x, y + old.y));
  }
  function ghost(list, old, left, top) {
    const g = old.el.cloneNode(true);
    for (const n of [g, ...g.querySelectorAll("*")]) for (const a of [...n.attributes]) if (/^(?:id|name|for|role|tabindex|data-.*)$/.test(a.name)) n.removeAttribute(a.name);
    g.classList.add(GHOST); g.inert = true; g.setAttribute("aria-hidden", "true");
    for (const [k, v] of [["width", old.w], ["height", old.h], ["left", left], ["top", top]]) g.style.setProperty(k, v + "px");
    list.append(g);
    const end = () => g.remove();
    play(g, [{ opacity: 0.9, clipPath: OPEN }, { opacity: 0.6, clipPath: "inset(-24px -24px 50% -24px)", offset: 0.5 }, { opacity: 0, clipPath: FOLDED }], PANEL, { fill: "forwards" }).finished.then(end, end);
    setTimeout(end, 400);
  }
  const clearGhosts = () => document.querySelectorAll("." + GHOST).forEach(g => g.remove());

  let leaving = []; /* the copies go in last, so the page is measured only once */
  const running = new Map(); /* so that a second redraw carries on where the first one was */
  function move(key, el, frames, ms = PANEL, more) {
    play(el, frames, ms, more);
    running.set(key, { el, frames, ms, more, at: performance.now() });
  }
  function followers(el, skip) {
    const boxes = below(el), dy = scrollY - snap.scroll, moves = [];
    for (const n of boxes) {
      if (!snap.tops.has(n) || !seen(n) || skip?.has(n)) continue;
      live.get(n)?.cancel();
      const q = n.getBoundingClientRect(), was = snap.tops.get(n) - dy, d = was - q.top;
      if (Math.abs(d) < 2 || Math.abs(d) > innerHeight || (!near(q) && !(was < innerHeight))) continue;
      if (q.height > innerHeight * 3 || /sticky|fixed|absolute/.test(getComputedStyle(n).position)) return;
      moves.push([n, d, q.top]);
    }
    for (const [n, d, top] of moves) { slide(n, 0, d); snap.tops.set(n, top + dy); }
  }
  /* Returns true when something in the list moved */
  function changed(el, key, quiet) {
    const old = snap.lists.get(key), rows = rowsOf(el);
    if (!old || quiet || still() || !seen(el) || rows.length > MAX_ROWS || old.count > MAX_ROWS) {
      if (seen(el)) snap.lists.set(key, readList(el));
      return false;
    }
    const names = named(rows), now = performance.now();
    if (names.join("\n") === old.order.join("\n")) {
      rows.forEach((r, i) => {
        const m = running.get(key + "|" + names[i]);
        if (m && m.el !== r && now - m.at < m.ms) { play(r, m.frames, m.ms, m.more).currentTime = now - m.at; m.el = r; }
        else if (old.rows.get(names[i]).el !== r) badges(old.rows.get(names[i]).el, r);
      });
      snap.lists.set(key, readList(el));
      return false;
    }
    rows.forEach(r => live.get(r)?.cancel());
    const next = readList(el), box = el.getBoundingClientRect(), bubbles = !!rows.find(r => r.matches(BUBBLE));
    const added = names.filter(n => !old.rows.has(n)), removed = old.order.filter(n => !next.rows.has(n)), kept = names.length - added.length;
    snap.lists.set(key, next);
    /* The same rows with new words in them */
    if (added.length && added.length === removed.length && kept && added.every(n => names.indexOf(n) === old.order.indexOf(removed[added.indexOf(n)]))) {
      added.forEach(n => fade(next.rows.get(n).el, 0.45));
      return false;
    }
    /* Another set of rows, for example after a filter */
    if (added.length + removed.length > Math.max(3, kept)) { fade(el); return true; }
    rows.forEach((r, i) => {
      const n = names[i], to = next.rows.get(n), from = old.rows.get(n);
      if (from) {
        const dx = from.x - to.x, dy = from.y - to.y;
        if (Math.abs(dx) + Math.abs(dy) < 1.5 || !(from.on || to.on)) { badges(from.el, r); return; }
        if (Math.abs(dy) > innerHeight * 1.5) fade(r);
        else move(key + "|" + n, r, [{ transform: `translate(${dx}px,${dy}px)`, zIndex: 1 }, { transform: "none", zIndex: 1 }]);
        badges(from.el, r);
      } else if (to.on) {
        const lift = bubbles ? fromReply(r) : -8;
        const fold = !bubbles && !boardOf(el) && r.tagName !== "TR" && added.length < 4;
        move(key + "|" + n, r, [{ opacity: 0, transform: `translateY(${lift}px)`, ...fold && { clipPath: FOLDED } }, { opacity: 1, transform: "none", ...fold && { clipPath: OPEN } }]);
      }
    });
    leaving.push(() => ghosts(el, box, removed.length > 4 ? [] : removed.map(n => old.rows.get(n)).filter(o => o.on && !o.el.isConnected && !o.el.matches(BUBBLE))));
    return true;
  }
  /* A reply starts at the box it was written in, but never flies across the screen */
  function fromReply(row) {
    const home = row.closest(".inbox-detail-pane,[class*='thread'],[class*='reader'],.section,dialog"), box = [...home?.querySelectorAll("textarea,input[type=text]") || []].filter(seen).pop();
    const gap = box ? box.getBoundingClientRect().top - row.getBoundingClientRect().top : 24;
    return Math.min(56, Math.max(16, gap));
  }
  /* A status that changed inside a row that stayed */
  function badges(from, to) {
    if (from === to) return;
    const pick = r => [...r.querySelectorAll(".badge,.st,[class*='pill']")], a = pick(from), b = pick(to);
    if (a.length !== b.length) return;
    b.forEach((el, i) => { if (words(el) !== words(a[i])) play(el, [{ opacity: 0.2, transform: "scale(.94)" }, { opacity: 1, transform: "none" }], SMALL); });
  }

  /* ---- Tabs: the marker glides from the old tab to the chosen one ---- */
  let tab = null;
  const STATE = ["aria-selected", "aria-pressed"];
  function noteTab(target) {
    tab = null;
    const b = target.closest?.("[aria-selected],[aria-pressed]");
    if (!b || b.closest("#nav,#bottomnav,td,option") || !b.parentElement) return;
    const box = b.parentElement, attr = STATE.find(a => b.hasAttribute(a)), all = [...box.children].filter(c => c.hasAttribute(attr));
    const on = all.filter(c => c.getAttribute(attr) === "true");
    if (all.length < 2 || on.length !== 1 || box.querySelector(":scope>.tab-ind")) return;
    const q = on[0].getBoundingClientRect(), p = box.getBoundingClientRect();
    tab = { box, attr, key: boxKey(box), index: all.indexOf(on[0]), el: on[0], x: q.left - p.left, y: q.top - p.top, w: q.width, h: q.height, at: performance.now() };
  }
  const gliding = new Map();
  function glide() {
    if (!tab || performance.now() - tab.at > 900) return false;
    const box = tab.box.isConnected ? tab.box : [...document.querySelectorAll(scope().length ? ".section.active *,dialog[open] *" : "body *")].find(e => e.children.length > 1 && e.className === tab.box.className && boxKey(e) === tab.key);
    if (!box || !seen(box)) return false;
    const all = [...box.children].filter(c => c.hasAttribute(tab.attr)), on = all.filter(c => c.getAttribute(tab.attr) === "true"), to = on[0];
    if (on.length !== 1 || all.indexOf(to) === tab.index) return false;
    const from = tab; tab = null;
    if (still()) return true;
    gliding.forEach(end => end());
    if (getComputedStyle(to, "::before").content !== "none") return true;
    const q = to.getBoundingClientRect(), p = box.getBoundingClientRect();
    const old = from.el.isConnected ? from.el : all[from.index];
    for (const el of [to, old]) el?.setAttribute("data-m-still", "");
    const css = getComputedStyle(to), look = [css.backgroundColor, css.borderColor, css.boxShadow];
    ["--m-bg", "--m-line", "--m-shadow"].forEach((k, i) => to.style.setProperty(k, look[i]));
    to.setAttribute("data-m-glide", "");
    const end = () => {
      if (!gliding.delete(to)) return;
      to.removeAttribute("data-m-glide");
      ["--m-bg", "--m-line", "--m-shadow"].forEach(k => to.style.removeProperty(k));
      void getComputedStyle(to).backgroundColor;
      for (const el of [to, old]) el?.removeAttribute("data-m-still");
    };
    gliding.set(to, end);
    const plain = all.find(c => c !== to && c !== old);
    if (plain) play(to, [{ color: getComputedStyle(plain).color }, {}], PANEL); /* the words stay readable until the marker is under them */
    const a = to.animate([{ transform: `translate(${from.x - (q.left - p.left)}px,${from.y - (q.top - p.top)}px) scale(${from.w / q.width},${from.h / q.height})` }, { transform: "none" }],
      { duration: PANEL, easing: EASE, pseudoElement: "::before" });
    a.finished.then(end, end);
    setTimeout(end, 400);
    return true;
  }

  /* A fault in here may cost a movement, never a click */
  const guard = fn => e => { try { fn(e); } catch (err) { console.warn("Movement skipped:", err); } };
  const settle = guard(update);

  /* ---- Watching the app ---- */
  let waiting = [], frame = 0, typing = 0, pressed = 0;
  let texts = new Map(); /* what the reply boxes held before the press */
  let openPage = document.querySelector(".section.active");
  function update() {
    cancelAnimationFrame(frame); frame = 0;
    const records = waiting; waiting = [];
    if (!records.length) return;
    const now = performance.now(), sec = document.querySelector(".section.active");
    if (sec !== openPage) { openPage = sec; pageAt = now; }
    const newPage = now - pageAt < 300, quiet = newPage || typing > pressed && now - typing < 600, fresh = now - pressed < 1500;
    const lists = new Map(), swapped = new Set(), shown = [], hidden = [], said = new Set();
    for (const r of records) {
      const t = r.target;
      if (r.type === "attributes") {
        if (r.attributeName === "hidden") {
          const was = r.oldValue !== null;
          if (was === t.hidden || t.matches(POPOVERS) || !scope().some(s => s.contains(t))) continue;
          (t.hidden ? hidden : shown).push(t);
        } else if (r.attributeName === "aria-busy") {
          /* A button that finished writing into a reply box, such as Reply with AI */
          if (t.getAttribute("aria-busy") !== "true" && !still()) for (const x of (t.closest("form,.section,dialog") || document).querySelectorAll("textarea"))
            if (seen(x) && x.value && texts.has(x) && texts.get(x) !== x.value) { texts.set(x, x.value); fade(x, 0.4, PANEL); }
        } else if (/thread-open/.test(r.attributeName) && r.oldValue !== t.getAttribute(r.attributeName) && !newPage && !still()) thread(t, t.getAttribute(r.attributeName) === "true");
        continue;
      }
      if (!t.isConnected) continue;
      if ([...r.addedNodes, ...r.removedNodes].every(n => n.classList?.contains(GHOST))) continue;
      const word = t.closest('[role="status"],[aria-live]');
      if (word && word.id !== "toast" && !word.closest(".sr-only") && words(word)) { said.add(word); if (!word.querySelector(LISTS)) continue; }
      const board = t.closest(".cal,.crm-kanban"), el = board || t;
      if (isList(el)) lists.set(el, boxKey(el));
      else swapped.add(el);
      for (const n of r.addedNodes) if (n.nodeType === 1 && n.isConnected && !board) for (const l of [n, ...n.querySelectorAll(LISTS)]) if (isList(l)) lists.set(l, boxKey(l));
    }
    const tabbed = glide(), faded = new Set(), inFade = el => [...faded].some(f => f.contains(el));
    if (!still() && !newPage) {
      for (const el of document.querySelectorAll(DETAIL)) {
        if (!seen(el) || !snap.heads.has(boxKey(el))) continue;
        const head = headed(el), was = snap.heads.get(boxKey(el));
        if (was && was !== head && [...swapped, ...lists.keys()].some(t => el.contains(t))) { fade(el); faded.add(el); }
        snap.heads.set(boxKey(el), head);
      }
      const show = shown.filter(el => el.isConnected && seen(el) && !shown.some(o => o !== el && o.contains(el)) && !inFade(el));
      if (fresh && !quiet) {
        show.forEach(el => { fade(el, hidden.length ? 0.35 : 0); faded.add(el); });
        if (show.length + hidden.length === 1) followers(show[0] || hidden[0]);
      }
      /* A tab that redraws its panel instead of showing another one */
      if (tabbed && !show.length) for (const el of swapped) if (seen(el) && el.offsetHeight > 120 && el !== sec && ![...swapped].some(o => o !== el && o.contains(el)) && !inFade(el)) { fade(el); faded.add(el); }
      if (fresh && !quiet) for (const el of said) if (el.isConnected && seen(el) && !inFade(el) && el.offsetHeight < 200) fade(el, 0.2);
    }
    const moved = [];
    if (!newPage) for (const [el, key] of lists) if (el.isConnected && !(boardOf(el) && inFade(el))) if (changed(el, key, quiet || inFade(el) || now - snap.at > 8000)) moved.push(el);
    if (moved.length && moved.length < 4) moved.forEach(el => { if (!moved.some(o => o !== el && el.contains(o))) followers(el); });
    leaving.forEach(add => add()); leaving = [];
    observer.takeRecords().forEach(r => { if (![...r.addedNodes, ...r.removedNodes].every(n => n.classList?.contains(GHOST))) waiting.push(r); });
    if (waiting.length && !frame) frame = requestAnimationFrame(settle);
    for (const [k, m] of running) if (now - m.at > 600) running.delete(k);
  }
  /* Phones show the list or the open conversation. Opening comes from the right, going back from the left. */
  function thread(box, open) {
    if (innerWidth >= 960 && !root.classList.contains("phone-shell")) return;
    const pane = open ? box.querySelector(".inbox-detail-pane,.wa-thread-pane") : box.querySelector(".inbox-list-pane,.wa-inbox-grid>section");
    if (pane && seen(pane)) play(pane, [{ opacity: 0.3, transform: `translateX(${open ? 24 : -24}px)` }, { opacity: 1, transform: "none" }], PANEL);
  }
  const observer = new MutationObserver(records => {
    if (document.hidden) { waiting = []; return; }
    waiting.push(...records);
    if (!frame) frame = requestAnimationFrame(settle);
  });

  /* ---- Just before the app hears about it ---- */
  let busy = false; /* one press can fire several events before anything is drawn: the first one counts */
  function before(e) {
    if (busy) return;
    busy = true; setTimeout(() => { busy = false; });
    const records = observer.takeRecords();
    if (records.length) waiting.push(...records);
    if (waiting.length) settle();
    clearGhosts();
    pressed = performance.now();
    if (still() || e.target.closest?.("#nav,#bottomnav")) return;
    /* A menu opened on a row that is still moving stays above the other rows */
    for (const m of running.values()) if (m.el.contains(e.target)) { m.frames = m.frames.map(k => ({ ...k, zIndex: 3 })); live.get(m.el)?.effect.setKeyframes(m.frames); }
    noteTab(e.target);
    note();
    texts = new Map(scope().flatMap(s => [...s.querySelectorAll("textarea")]).map(x => [x, x.value]));
  }
  const on = (type, fn) => addEventListener(type, guard(fn), true);
  on("click", e => { openDetails(e); before(e); });
  on("submit", before);
  on("drop", before);
  on("change", e => { before(e); if (!window.gsap && e.target.matches?.("input[type=checkbox],input[type=radio]") && !still()) play(e.target, [{ transform: "scale(.88)" }, { transform: "none" }], SMALL); });
  on("keydown", e => {
    const inText = e.target.closest?.("input,textarea,[contenteditable=true]");
    if (e.key === "Enter" || !inText && /^(?: |Delete|Backspace|Arrow.*)$/.test(e.key)) before(e);
  });
  on("input", e => {
    if (e.isTrusted) { typing = performance.now(); return; }
    /* Text that the app wrote into a field, for example a suggested reply. It can be edited at once. */
    if (e.target.matches?.("textarea") && e.target.value.length > 12 && seen(e.target) && !still()) fade(e.target, 0.4, PANEL);
  });
  let dropped = 0;
  on("pointerdown", e => {
    clearGhosts();
    const grip = e.target.closest?.('.draghandle,[class*="handle"],[draggable="true"]');
    if (!grip) return;
    /* A card is measured when it is picked up, so everything around it must be at rest */
    cancelAnimationFrame(dropped);
    const records = observer.takeRecords();
    if (records.length) waiting.push(...records);
    if (waiting.length) settle();
    grip.closest(".section,dialog")?.getAnimations({ subtree: true }).forEach(a => { if (live.get(a.effect?.target) === a) a.cancel(); });
    running.clear(); clearGhosts();
  });
  /* Dropping a card: it settles from under the pointer into its place, also when the order did not change */
  on("pointerup", e => {
    const card = document.querySelector(".dragging,.is-dragging,[data-dragging=true]");
    if (!card || still()) return;
    before(e);
    const list = [...snap.lists.values()].find(l => [...l.rows.values()].some(r => r.el === card)), was = list && [...list.rows.values()].find(r => r.el === card);
    if (was) dropped = requestAnimationFrame(guard(() => {
      if (!card.isConnected || !list.el.isConnected) return;
      const q = card.getBoundingClientRect(), p = list.el.getBoundingClientRect(), dx = was.x - q.left + p.left, dy = was.y - q.top + p.top;
      if (Math.abs(dx) + Math.abs(dy) > 2) slide(card, dx, dy);
    }));
  });

  /* ---- Details: motion.css opens and closes them while this mark is on ---- */
  const opening = new WeakMap();
  function openDetails(e) {
    const s = e.target.closest?.("summary"), d = s?.parentElement;
    if (!d || d.tagName !== "DETAILS" || still() || e.defaultPrevented) return;
    const menu = d.matches(".ad-menu,.more-actions,.wa-thread-more,#site-new-project,[data-menu]") || [...d.children].some(c => c !== s && getComputedStyle(c).position === "absolute");
    d.dataset.mDetails = menu ? "menu" : "flow";
    clearTimeout(opening.get(d));
    opening.set(d, setTimeout(() => { delete d.dataset.mDetails; }, PANEL + 80));
  }

  observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeOldValue: true,
    attributeFilter: ["hidden", "aria-busy", "aria-selected", "aria-pressed", "data-thread-open", "data-wa-thread-open"] });
  window.OmniMotion = { page, still, fade, slide };
})();
