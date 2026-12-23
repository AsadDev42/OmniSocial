/* Side bar on wide screens: the button that folds it to icons, Ctrl B, the name shown beside an icon, and the fade at
   the end of a long menu. The choice belongs to the person, not to a workspace (sm-sidebar). theme.js sets the first
   state before anything is drawn. Phones have their own bar at the bottom and never see this. */
(() => {
  "use strict";
  const root = document.documentElement, KEY = "sm-sidebar", $ = id => document.getElementById(id);
  const aside = document.querySelector("body > aside"), nav = $("nav"), btn = $("side-toggle");
  if (!aside || !nav || !btn) return;
  const wide = matchMedia("(min-width:900px)"), roomy = matchMedia("(min-width:1001px)");
  const compact = () => root.dataset.sidebar === "compact";
  const saved = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const calm = () => /^(?:less|off|reduce)$/.test(root.dataset.motion || "") || document.hidden || matchMedia("(prefers-reduced-motion:reduce)").matches;

  function paint() {
    const on = !compact(), name = on ? "Collapse side bar" : "Expand side bar";
    btn.setAttribute("aria-expanded", String(on)); btn.setAttribute("aria-label", name);
    btn.dataset.tip = name + " (Ctrl B)"; btn.title = on ? btn.dataset.tip : ""; edges();
  }
  function set(on) { if (on) root.dataset.sidebar = "compact"; else delete root.dataset.sidebar; hideTip(); paint(); }
  function toggle() {
    const next = !compact();
    try { localStorage.setItem(KEY, next ? "compact" : "full"); } catch { /* the choice then lasts until the page is closed */ }
    if (calm() || !document.startViewTransition) return set(next);
    root.classList.add("side-moving");
    const t = document.startViewTransition(() => set(next));
    t.ready.catch(() => {}); t.finished.finally(() => root.classList.remove("side-moving"));
  }
  /* Without a choice of the person a tablet starts with icons and a wide window with names */
  const auto = () => { const s = saved(); set(s ? s === "compact" : !roomy.matches); };

  btn.addEventListener("click", toggle);
  document.addEventListener("keydown", e => {
    if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== "b" || !wide.matches) return;
    if (e.target.closest?.("input,textarea,select,[contenteditable]:not([contenteditable=false]),dialog[open]")) return;
    e.preventDefault(); toggle();
  });
  roomy.addEventListener("change", auto);
  addEventListener("storage", e => { if (e.key === KEY) auto(); });

  /* Name of an icon while the bar is folded. The button text itself stays readable for screen readers. */
  const tip = document.createElement("div"); tip.className = "side-tip"; tip.setAttribute("aria-hidden", "true"); tip.hidden = true; document.body.append(tip);
  function hideTip() { tip.hidden = true; }
  function showTip(e) {
    const b = e.target.closest?.("button"); if (!b || !compact() || !wide.matches || !aside.contains(b)) return hideTip();
    const count = b.querySelector(".count.alert"), r = b.getBoundingClientRect();
    tip.textContent = b.dataset.tip || b.getAttribute("aria-label")?.split(".")[0] || b.textContent.trim();
    if (count?.title || count?.textContent) { const s = document.createElement("small"); s.textContent = count.title || count.textContent; tip.append(s); }
    tip.hidden = false; tip.style.top = Math.round(r.top + r.height / 2) + "px"; tip.style.left = Math.round(r.right + 10) + "px";
  }
  aside.addEventListener("pointerover", showTip); aside.addEventListener("focusin", e => { if (e.target.matches(":focus-visible")) showTip(e); });
  aside.addEventListener("pointerleave", hideTip); aside.addEventListener("focusout", hideTip); aside.addEventListener("pointerdown", hideTip);
  nav.querySelectorAll("button[title]").forEach(b => { b.dataset.tip = b.title; b.removeAttribute("title"); });

  /* A long menu on a low window scrolls by itself; the edge fades while there is more */
  function edges() {
    nav.dataset.more = nav.scrollHeight - nav.clientHeight < 4 ? "" : (nav.scrollTop > 4 ? "up " : "") + (nav.scrollTop + nav.clientHeight < nav.scrollHeight - 4 ? "down" : "");
  }
  nav.addEventListener("scroll", () => { edges(); hideTip(); }, { passive: true });
  new ResizeObserver(edges).observe(nav);
  new MutationObserver(() => {
    const a = nav.querySelector('[aria-current="page"]'); if (!a || !nav.dataset.more) return;
    const n = nav.getBoundingClientRect(), r = a.getBoundingClientRect();
    if (r.top < n.top + 8) nav.scrollTop -= n.top + 24 - r.top; else if (r.bottom > n.bottom - 8) nav.scrollTop += r.bottom - n.bottom + 24;
  }).observe(nav, { subtree: true, attributes: true, attributeFilter: ["aria-current"] });
  auto();
})();
