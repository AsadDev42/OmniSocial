/* Workspace UI: use the existing route, queue and outreach actions. */
(() => {
  const get = id => document.getElementById(id);
  const isVisibleOnPage = section => get("s-" + section)?.classList.contains("active");
  const syncViews = () => {
    // Review is a scoped Queue filter, not a third planning view.
    const current = isVisibleOnPage("calendar") ? "calendar" : "queue";
    document.querySelectorAll("[data-plan-view]").forEach(control => {
      const pressed = String(control.dataset.planView === current);
      if (control.getAttribute("aria-pressed") !== pressed) control.setAttribute("aria-pressed", pressed);
    });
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
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      const target = get(control.dataset.inPage);
      if (target?.id === "library-captions") {
        openSection("library", {scroll:false});
        if (!isVisibleOnPage("library")) return;
        const search=get("lib-search");
        if (search?.value) { search.value=""; renderLibrary(); }
        target.tabIndex=-1;
      }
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
      // Reselecting the active view must not clear the Calendar day or account.
      if (control.dataset.planView === "queue" && isVisibleOnPage("queue")) return;
      const key = control.dataset.queueView || control.dataset.planView;
      if (!["draft", "review", "ready", "queue", "all"].includes(key)) return;
      openQueue(["draft", "review", "ready"].includes(key) ? key : "");
    }
    if (event.detail === 0 || !control.getClientRects().length) get("main").focus({ preventScroll: true });
    syncViews();
  });
  const viewObserver = new MutationObserver(syncViews);
  for (const id of ["s-queue", "s-calendar"]) viewObserver.observe(get(id), { attributes: true, attributeFilter: ["class"] });
  syncViews();
})();

// One destination list serves both local shortcuts and workspace search.
// Only static labels are indexed. No draft or contact values are read.
window.OmniTasks = (() => {
  const routes = {
    composer: [
      ["Preview", "#pv-who", "Preview post"],
      ["Schedule", ".side .composer-settings-title", "Schedule a post", "date time"],
      ["Caption", "#p-text", "Write caption"],
      ["Media", "#composer-media-field", "Attach media", "photo video upload"],
      ["UTM link", "#utm-url", "Build UTM link"],
      ["Review", "#composer-review-title", "Review and save post"],
      ["Bulk posts", "#bulk-text", "Compose bulk posts"]
    ],
    library: [
      ["Saved media", "#lib-upload-btn", "Saved media", "library images videos upload"],
      ["Hashtags", "h2:has(+ #tags)", "Hashtag sets"],
      ["Ideas", "#idea-title", "Add an idea"],
      ["Feed import", "#feed-import-file", "Import a feed file", "rss atom"],
      ["Bio links", "#bio-name", "Edit link in bio"],
      ["Save item", "#custom-name", "Create a saved item"],
      ["Captions", "h2:has(+ #prompts)", "Captions and prompts"],
      ["Media links", "#media-name", "Save a media link"],
      ["CSV tools", "#library-csv > summary", "Import and export CSV", "spreadsheet post brands"]
    ],
    competitors: [
      ["Track", "#comp-name", "Track a competitor"],
      ["Compare", "#comp-filter-plat", "Compare competitors", "side by side"],
      ["Sources", "#comp-wiki-date", "Wikipedia page views"],
      ["Bluesky", "#comp-bsky-handle", "Bluesky public profile"],
      ["Notes", ".mod-card-head:has(+ #comp-list) :is(h2,h3)", "Tracked competitors and notes"]
    ],
    campaigns: [
      ["New draft", "#cm-name", "New ad campaign draft"],
      ["Preview", ".mod-card-head:has(+ #camp-ad-preview) :is(h2,h3)", "Preview ad"],
      ["Results", "#camp-results-title", "Campaign results"]
    ],
    sites: [
      ["Editor", "#site-editor-pane", "Funnel step editor"],
      ["Preview", ".site-preview-bar", "Preview site"],
      ["Test lead", "#sl-name", "Test lead capture"],
      ["Versions", "#site-versions-card", "Saved versions and domain"]
    ],
    settings: [
      ["Time slots", "#slot-scope", "Queue time slots"],
      ["Backup", "#library-backup-title", "Data backup and restore"],
      ["Account", "#backend-anchor", "Account and sync", "sign in server"]
    ],
    outreach: [
      ["Find brand", "#o-search", "Find a brand"],
      ["Log message", "#o-brand", "Record a sent message"]
    ]
  };
  const searchOnly = {
    contacts: [["", "#crm-search", "Search contact directory"], ["", "#crm-add-toggle", "Add contact"]],
    analytics: [["", "#record-metrics-title", "Record metrics"]],
    team: [["", "#team-accept-ws", "Join a workspace", "invitation"]],
    accounts: [["", "#acc-search", "Find a social account"]],
    connect: [["", "#conn-search", "Find a provider"]],
    inbox: [["", "#in-from-date", "Filter messages by date"]],
    calendar: [["", "#cal-workspace", "Filter calendar by workspace"]],
    queue: [["", "#share-links-list", "Client share links"], ["", "#publish-queue", "Publishing status"]],
    dashboard: [["", ".workspace-times > summary", "Suggested posting times", "posting schedule guidance best times"]],
    whatsapp: [["", "#wa-url", "WhatsApp service URL"]]
  };
  function jump(route, selector) {
    const section = document.querySelector("#s-" + route + ".active");
    if (!section) return;
    const target = section.querySelector(selector);
    if (!target || target.closest("[hidden]")) {
      section.querySelector(".pagetitle")?.setAttribute("tabindex", "-1");
      section.querySelector(".pagetitle")?.focus();
      return;
    }
    if (route === "contacts" && selector === "#crm-add-toggle") {
      if (target.getAttribute("aria-expanded") === "false") target.click();
      else section.querySelector("#crm-name")?.focus();
      return;
    }
    for (let parent = target.parentElement; parent !== section; parent = parent.parentElement) {
      if (parent.matches("details")) parent.open = true;
    }
    if (target.tabIndex < 0) target.tabIndex = -1;
    target.classList.add("task-target");
    target.focus({preventScroll:true});
    target.scrollIntoView({block:"start", behavior:"instant"});
  }
  function mount(route) {
    const tasks = routes[route];
    if (!tasks) return;
    const section = document.getElementById("s-" + route);
    const pane = route === "campaigns" ? section.querySelector("#camp-pane-ads") : section;
    if (!pane || pane.querySelector(".task-links")) return;
    const row = document.createElement("div");
    row.className = "task-links";
    row.setAttribute("role", "group");
    row.setAttribute("aria-label", "Jump to a task");
    const extra = document.createElement("div");
    extra.id = route + "-extra-tasks";
    extra.hidden = true;
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.setAttribute("aria-controls", extra.id);
    function expand(open) {
      extra.hidden = !open;
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "Less −" : "More +";
    }
    tasks.forEach(([label, selector, title], i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.setAttribute("aria-label", "Jump to " + label);
      button.title = title;
      button.addEventListener("click", () => {
        expand(false);
        jump(route, selector);
      });
      (tasks.length > 3 && i >= 2 ? extra : row).append(button);
    });
    if (extra.childElementCount) {
      expand(false);
      toggle.addEventListener("click", () => expand(extra.hidden));
      row.addEventListener("keydown", e => {
        if (e.key === "Escape" && !extra.hidden) {
          e.stopPropagation();
          expand(false);
          toggle.focus();
        }
      });
      row.append(toggle, extra);
    }
    if (route === "campaigns") pane.prepend(row);
    else if (route === "composer") pane.querySelector(".composer-feedback")?.after(row);
    else section.querySelector(".pagehead")?.after(row);
  }
  function commands() {
    return Object.entries({...routes, ...searchOnly}).flatMap(([route, tasks]) =>
      tasks.map(([, selector, label, keywords]) => ({
        label, keywords, where:"Task", run() {
          if (!document.querySelector("#s-" + route + ".active")) openSection(route);
          if (document.querySelector("#s-entry.active")) {
            document.getElementById("entry-title").focus({preventScroll:true});
            return;
          }
          if (route === "campaigns" && document.getElementById("camp-pane-ads")?.hidden)
            document.getElementById("camp-tab-ads").click();
          requestAnimationFrame(() => jump(route, selector));
        }
      })));
  }
  document.addEventListener("DOMContentLoaded", () => mount(document.querySelector(".section.active")?.id.slice(2)));
  return {mount, commands};
})();

/* First visit: one direct action, while deep links and the shared gate keep their scope. */
(() => {
  const gate = document.getElementById("s-entry");
  const local = document.getElementById("entry-local");
  const draft = document.getElementById("entry-manual");
  const intro = gate?.querySelector(".entry-intro");
  if (!gate || !local || !draft || !intro) return;
  const firstVisit = () => gate.classList.contains("active") && currentSection === "dashboard" &&
    !backend.token && !local.hidden && needsWorkspaceSetup("dashboard");

  const replaceText = (selector, value) => {
    const target = gate.querySelector(selector);
    if (target && target.textContent !== value) target.textContent = value;
  };
  const paint = () => {
    const first = firstVisit();
    gate.toggleAttribute("data-first-draft", first);
    const choice = first ? "Start with a caption or set up a shared workspace." : "Choose how you want to work.";
    if (intro.textContent !== choice) intro.textContent = choice;
    if (!first) return;
    replaceText("#entry-context", "Start with a draft");
    replaceText("#entry-local h2", "Draft on this device");
    replaceText("#entry-local-note", "No sign-in or social account needed. Your draft stays in this browser.");
    replaceText("#entry-manual", "Write a draft");
    replaceText("#entry-workspace", "Connect accounts or invite a team");
  };
  // Core setup paints after async session changes too. Keep the label and
  // click scope in agreement without overriding other entry destinations.
  new MutationObserver(paint).observe(gate, {
    attributes: true, attributeFilter: ["class", "hidden"], childList: true, subtree: true
  });
  draft.addEventListener("click", event => {
    if (!firstVisit()) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (chooseManualPublishing()) void openNewPost();
  }, { capture: true });
  paint();
})();

/* Settings groups existing actions without changing their session/role checks. */
(() => {
  const settings = document.getElementById("s-settings");
  const account = settings?.querySelector(".settings-account");
  const data = settings?.querySelector(".settings-data");
  const plan = settings?.querySelector(".settings-plan");
  if (!account || !data || !plan) return;
  const group = (id, title, controls) => {
    const found = controls.filter(Boolean);
    if (!found.length) return;
    const details = document.createElement("details");
    details.id = id;
    details.className = "settings-disclosure";
    const summary = document.createElement("summary");
    summary.textContent = title;
    const row = document.createElement("div");
    row.className = "row";
    found[0].closest(".row").after(details);
    row.append(...found);
    details.append(summary, row);
  };
  group("settings-account-help", "Password and email help",
    ["forgotPassword", "resetWithToken", "verifyEmailFlow"].map(action =>
      account.querySelector('[data-act="'+action+'"]')));
  group("settings-data-removal", "Remove data or delete account",
    ["reset-data-btn", "delete-account-btn"].map(id => document.getElementById(id)));
  const notifications = plan.querySelector("h2");
  const copy = notifications?.nextElementSibling;
  const action = copy?.nextElementSibling;
  if (action?.querySelector("#notify-state")) plan.append(notifications, copy, action);
})();

/* Open the real sign-in form when the public website's Sign in link is used. */
document.addEventListener("DOMContentLoaded", () => {
  const url = new URL(location.href);
  if (url.searchParams.get("entry") !== "signin" || url.hash !== "#settings" || currentSection !== "settings") return;
  url.searchParams.delete("entry");
  history.replaceState(history.state, "", url.pathname + url.search + url.hash);
  if (backend.token) return; // Active sessions stay in ordinary Settings.
  openSection("settings", { mode: "replace", setupFor: "dashboard", scroll: false });
  requestAnimationFrame(() => {
    if (currentSection !== "settings" || backend.token) return;
    const input = document.getElementById(hostedPlanner && document.getElementById("be-url").value === location.origin ? "be-email" : "be-url");
    input?.scrollIntoView({ block: "center", behavior: "instant" });
    input?.focus({ preventScroll: true });
  });
}, { once: true });

(() => {
  const panel = document.getElementById("install-planner");
  if (!panel) return;
  const button = panel.querySelector("button"), status = panel.querySelector("p");
  let promptEvent;
  if (document.documentElement.hasAttribute("data-native") ||
      matchMedia("(display-mode: standalone)").matches || navigator.standalone) {
    panel.hidden = true;
    return;
  }
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    promptEvent = event;
    button.hidden = false;
  });
  window.addEventListener("appinstalled", () => {
    promptEvent = null;
    button.hidden = true;
    status.textContent = "OmniSocial is installed.";
  });
  button.addEventListener("click", async () => {
    const current = promptEvent;
    if (!current) return;
    promptEvent = null;
    button.hidden = true;
    try {
      await current.prompt();
    } catch {
      status.textContent = "Use your browser’s menu to install OmniSocial or add it to your home screen.";
    }
  });
})();

// Keep the review tied to the exact text and session that requested it.
(() => {
  const panel=document.getElementById("caption-check");
  const [include,avoid]=panel.querySelectorAll("input");
  const button=panel.querySelector("button"), status=panel.querySelector("[role=status]");
  const text=document.getElementById("p-text"), platform=document.getElementById("p-platform");
  const snapshot=()=>JSON.stringify({text:text.value,platform:platform.value,include:include.value,avoid:avoid.value});
  let generation=0;
  const clear=()=>{generation++;status.textContent="";};
  for(const field of [text,platform,include,avoid]) field.addEventListener("input",clear);
  new MutationObserver(()=>{
    if(currentSection!=="composer"){clear();include.value=avoid.value="";panel.open=false;}
  }).observe(document.getElementById("s-composer"),{attributes:true,attributeFilter:["class"]});
  button.addEventListener("click",async()=>{
    if(!text.value.trim()){status.textContent="Write a caption first.";return;}
    if(!backend.token){status.textContent="Sign in to your server in Settings to check wording.";return;}
    const body=snapshot(), epoch=authEpoch, review=++generation;
    button.disabled=true;
    status.textContent="Checking the main caption…";
    const valid=()=>review===generation && epoch===authEpoch && body===snapshot();
    try{
      const result=await beFetch("/api/caption-check",{method:"POST",body});
      if(valid())status.textContent="Writing checks: "+result.score+"/100. "+(result.tips.join(" ")||"No issues found by these rules.");
    }catch{
      if(valid())status.textContent="Check unavailable. Check sign-in, server version and caption length.";
    }finally{
      if(!valid()&&review===generation)clear();
      button.disabled=false;
    }
  });
})();
