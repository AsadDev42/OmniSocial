/* Rows that run out of the screen (tabs, filters, accounts), on every page.
   They get a thin scroll line, a fade where there is more, dragging with the mouse and two arrows while the mouse is on them.
   Tables and boards keep their own scroll bar and their own dragging. */
(() => {
  "use strict";
  const LEAVE = ".crm-kanban,.ff-line-row,.om-pv-track,table,.chartdata,body>aside,textarea,pre,code,[data-no-strip]";
  const mouse = matchMedia("(hover:hover) and (pointer:fine)"), calm = matchMedia("(prefers-reduced-motion:reduce)");
  const room = el => el.scrollWidth - el.clientWidth, at = el => Math.abs(el.scrollLeft);
  const strips = new Set();

  function edges(el) {
    const max = room(el), x = at(el), rtl = getComputedStyle(el).direction === "rtl", before = max > 3 && x > 3, after = max > 3 && x < max - 3;
    const more = [(rtl ? after : before) && "left", (rtl ? before : after) && "right"].filter(Boolean).join(" ");
    if (el.dataset.strip !== more) el.dataset.strip = more;
    if (el === over) place();
  }
  const fits = el => { const s = getComputedStyle(el); return /auto|scroll/.test(s.overflowX) && el.clientHeight < 130 && el.clientWidth > 60 && !/^(?:block|table)$/.test(el.querySelector(":scope>table") ? "table" : "") && !el.matches(LEAVE) && !el.closest(LEAVE) && el.childElementCount > 0; };
  function scan() {
    for (const el of strips) if (!el.isConnected || room(el) < 4) { strips.delete(el); size.unobserve(el); delete el.dataset.strip; if (el === over) hide(); }
    // The page that is open, and what lies on top of it
    for (const root of document.querySelectorAll(".section.active,dialog[open],[role=dialog]")) for (const el of root.querySelectorAll("*"))
      if (!strips.has(el) && el.scrollWidth - el.clientWidth > 3 && el.clientHeight && fits(el)) { strips.add(el); size.observe(el); edges(el); showChosen(el); }
  }
  let timer = 0; const later = () => { if (!timer) timer = setTimeout(() => { timer = 0; scan(); strips.forEach(edges); }, 200); };
  const size = new ResizeObserver(later);
  function reveal(el, item, smooth) {
    const a = item.getBoundingClientRect(), s = el.getBoundingClientRect(), d = a.left < s.left + 32 ? a.left - s.left - 40 : a.right > s.right - 32 ? a.right - s.right + 40 : 0;
    if (d) el.scrollBy({ left: d, behavior: smooth && !calm.matches ? "smooth" : "auto" });
  }
  function showChosen(el) { const on = el.querySelector('[aria-selected="true"],[aria-pressed="true"],[aria-current]:not([aria-current="false"])'); if (on) reveal(el, on); }

  /* Arrows: one pair for the row under the mouse */
  let over = null, gone = 0;
  const pair = [-1, 1].map(dir => { const b = document.createElement("button"); b.type = "button"; b.className = "strip-go"; b.tabIndex = -1; b.hidden = true; b.setAttribute("aria-hidden", "true"); b.textContent = dir < 0 ? "‹" : "›";
    b.addEventListener("click", () => over?.scrollBy({ left: dir * over.clientWidth * .7, behavior: calm.matches ? "auto" : "smooth" }));
    b.addEventListener("pointerenter", () => clearTimeout(gone)); b.addEventListener("pointerleave", leave); document.body.append(b); return b; });
  function place() {
    if (!over) return; const r = over.getBoundingClientRect(), more = over.dataset.strip || "";
    pair.forEach((b, i) => { b.hidden = !more.includes(i ? "right" : "left"); b.style.top = Math.round(r.top + over.clientHeight / 2) + "px"; b.style.left = Math.round(i ? Math.min(r.right, innerWidth) - 30 : r.left + 2) + "px"; });
  }
  function hide() { over = null; pair.forEach(b => { b.hidden = true; }); }
  function leave() { clearTimeout(gone); gone = setTimeout(hide, 250); }
  document.addEventListener("pointerover", e => {
    if (!mouse.matches || e.pointerType === "touch") return;
    const el = e.target.closest?.("[data-strip]"); if (!el) { if (over && !e.target.closest?.(".strip-go")) leave(); return; }
    clearTimeout(gone); if (el !== over && !el.closest("dialog") && !el.matches(".cx-tabs")) { over = el; place(); }
  });
  addEventListener("scroll", e => { if (e.target.dataset?.strip !== undefined) edges(e.target); else if (over) hide(); }, { capture: true, passive: true });

  /* Dragging. A press that moved is no click on the tab under it. */
  let drag = null;
  document.addEventListener("pointerdown", e => {
    if (e.button || e.pointerType !== "mouse" || e.target.closest?.("input,select,textarea,[draggable=true],[contenteditable=true]")) return;
    const el = e.target.closest?.("[data-strip]"); if (el && e.clientY < el.getBoundingClientRect().top + el.clientTop + el.clientHeight) drag = { el, x: e.clientX, from: el.scrollLeft, moved: false };
  });
  addEventListener("pointermove", e => {
    if (!drag) return; if (!e.buttons) { drag = null; return; }
    const d = e.clientX - drag.x; if (!drag.moved && Math.abs(d) < 6) return;
    drag.moved = true; drag.el.classList.add("strip-drag"); drag.el.scrollLeft = drag.from - d; getSelection()?.removeAllRanges();
  });
  addEventListener("pointerup", () => { if (!drag) return; const { el, moved } = drag; drag = null; el.classList.remove("strip-drag"); if (moved) { const stop = e => { e.preventDefault(); e.stopPropagation(); }; addEventListener("click", stop, { capture: true, once: true }); setTimeout(() => removeEventListener("click", stop, true), 0); } });
  document.addEventListener("dragstart", e => { if (drag) e.preventDefault(); });
  document.addEventListener("click", e => { const el = e.target.closest?.("[data-strip]"), item = el && e.target.closest("button,a,label"); if (item && el.contains(item)) reveal(el, item, true); });
  document.addEventListener("focusin", e => { const el = e.target.closest?.("[data-strip]"); if (el && e.target.matches(":focus-visible")) reveal(el, e.target); });

  new MutationObserver(later).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["hidden", "open", "class"] });
  addEventListener("resize", later); later();
  window.OmniStrips = { scan };
})();
