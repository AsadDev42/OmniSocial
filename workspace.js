/* Workspace UI: use the existing route, queue and outreach actions. */
(() => {
  const get = id => document.getElementById(id);
  const isVisibleOnPage = section => get("s-" + section)?.classList.contains("active");
  const syncViews = () => {
    const calendar = isVisibleOnPage("calendar");
    const queue = isVisibleOnPage("queue");
    const current = calendar ? "calendar" : queue && get("q-filter").value === "review" ? "review" : "queue";
    document.querySelectorAll("[data-plan-view]").forEach(control => {
      const pressed = String(control.dataset.planView === current);
      if (control.getAttribute("aria-pressed") !== pressed) control.setAttribute("aria-pressed", pressed);
    });
    // Calendar is a Planning view, not an active item in the mobile More menu.
    if (calendar) {
      const plan = document.querySelector('#bottomnav button[data-s="queue"]');
      plan?.classList.add("active");
      plan?.setAttribute("aria-current", "location");
      get("more-open")?.classList.remove("active");
      get("more-open")?.removeAttribute("aria-current");
    }
  };
  function openQueue(status) {
    openSection("queue");
    clearQueueFilters(false);
    saveQueueEntry();
    setQueueFilter(status);
    syncViews();
  }
  document.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const control = event.target.closest("[data-queue-view], [data-plan-view], [data-outreach-due], [data-in-page]");
    if (!control) return;
    if (control.dataset.inPage) {
      event.preventDefault();
      const target = get(control.dataset.inPage);
      target?.scrollIntoView({ block: "start", behavior: scrollMotion() });
      target?.focus({ preventScroll: true });
      return;
    }
    if (control.hasAttribute("data-outreach-due")) {
      openSection("outreach");
      get("o-search").value = "";
      get("o-filter").value = "due";
      get("o-sort").value = "due";
      renderOutreach();
    } else if (control.dataset.planView === "calendar") {
      openSection("calendar");
    } else {
      const key = control.dataset.queueView || control.dataset.planView;
      if (!["draft", "review", "ready", "queue", "all"].includes(key)) return;
      openQueue(["draft", "review", "ready"].includes(key) ? key : "");
    }
    if (event.detail === 0 || !control.getClientRects().length) get("main").focus({ preventScroll: true });
    syncViews();
  });
  // Move the existing Inbox shortcut rather than adding a second one.
  const inboxShortcut = document.querySelector("#s-outreach .pagehead button.plain");
  const messagingLinks = document.querySelector("#s-outreach .workspace-context-links");
  if (inboxShortcut && messagingLinks) {
    inboxShortcut.className = "ghost";
    messagingLinks.prepend(inboxShortcut);
  }
  const viewObserver = new MutationObserver(syncViews);
  for (const id of ["s-queue", "s-calendar"]) viewObserver.observe(get(id), { attributes: true, attributeFilter: ["class"] });
  viewObserver.observe(get("q-chips"), { childList: true });
  syncViews();
})();
