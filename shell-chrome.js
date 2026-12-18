/* Shell chrome controls:
   1. Top-right Notifications button & real-state popover (#header-notif-btn / #header-notif-menu)
   2. Top-right User Profile button & Workspace popover (#header-profile-btn / #header-profile-menu)
   3. Compact sidebar footer hydration (#sync-line single-line badge, segmented #shortcuts-btn + #theme-toggle, separated utility links)
   Strict CSP: zero inline styles, zero inline event handlers. */
(() => {
  "use strict";

  const READ_KEY = "sm-shell-notif-read";
  const MAX_READ_IDS = 300;
  const MAX_NOTIFS_SHOWN = 25;

  const $ = id => document.getElementById(id);
  const escH = s => String(s ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

  /* Unified Lucide line icon set: 16x16, stroke-width 1.5 across all shell chrome */
  const ICONS = {
    bell: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10.268 21a2 2 0 0 0 3.464 0"/><path d="M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326"/></svg>',
    user: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    chevronDown: '<svg class="shell-profile-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m6 9 6 6 6-6"/></svg>',
    chevronRight: '<svg class="shell-notif-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m9 18 6-6-6-6"/></svg>',
    checkCircle: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M21.801 10A10 10 0 1 1 17 3.335"/><path d="m9 11 3 3L22 4"/></svg>',
    sun: '<svg class="shell-util-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
    moon: '<svg class="shell-util-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
    keyboard: '<svg class="shell-util-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="M6 8h.01"/><path d="M10 8h.01"/><path d="M14 8h.01"/><path d="M18 8h.01"/><path d="M8 12h.01"/><path d="M12 12h.01"/><path d="M16 12h.01"/><path d="M7 16h10"/></svg>',
    settings: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915"/><circle cx="12" cy="12" r="3"/></svg>',
    accounts: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M7 21v-2a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2"/></svg>',
    team: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 21a8 8 0 0 0-16 0"/><circle cx="10" cy="8" r="5"/><path d="M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3"/></svg>',
    download: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>'
  };

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      const parsed = JSON.parse(raw);
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  }

  function loadReadSet() {
    const raw = readJson(READ_KEY, []);
    return new Set(Array.isArray(raw) ? raw.filter(x => typeof x === "string") : []);
  }

  function saveReadSet(set, activeIds) {
    try {
      const activeSet = activeIds ? new Set(activeIds) : null;
      const kept = [...set].filter(id => !activeSet || activeSet.has(id)).slice(-MAX_READ_IDS);
      localStorage.setItem(READ_KEY, JSON.stringify(kept));
    } catch {}
  }

  function getBackendState() {
    if (typeof backend === "object" && backend) return backend;
    const stored = readJson("sm-backend", { url: "", token: "", email: "" });
    return stored && typeof stored === "object" ? stored : { url: "", token: "", email: "" };
  }

  function getLivePosts() {
    if (typeof posts !== "undefined" && Array.isArray(posts)) return posts;
    const stored = readJson("sm-posts", []);
    return Array.isArray(stored) ? stored : [];
  }

  function getLiveOutreach() {
    if (typeof outreach !== "undefined" && Array.isArray(outreach)) return outreach;
    const stored = readJson("sm-outreach", []);
    return Array.isArray(stored) ? stored : [];
  }

  function getLiveCampaigns() {
    const stored = readJson("sm-campaigns", []);
    return Array.isArray(stored) ? stored : [];
  }

  function getLiveContacts() {
    const stored = readJson("sm-contacts", []);
    return Array.isArray(stored) ? stored : [];
  }

  function isPostOverdueSafe(p) {
    if (!p || !p.date || p.status !== "ready") return false;
    if (typeof isOverdueReadyPost === "function") return isOverdueReadyPost(p);
    if (p.platform === "WhatsApp Business") return false;
    if (typeof OmniPostClock !== "undefined" && OmniPostClock && typeof OmniPostClock.classify === "function") {
      try {
        const cls = OmniPostClock.classify(p.date, p.time || "", p.timezone || "Asia/Karachi");
        return !!(cls && cls.past);
      } catch { /* fall through */ }
    }
    const ms = Date.parse(p.date + "T" + (p.time || "09:00") + ":00");
    return Number.isFinite(ms) && ms < Date.now();
  }

  function isOutreachDueSafe(o) {
    if (!o) return false;
    if (typeof isDue === "function") return isDue(o);
    return false;
  }

  function truncate(text, max) {
    const clean = String(text || "").replace(/\s+/g, " ").trim();
    if (!clean) return "";
    return clean.length > max ? clean.slice(0, max - 1).trimEnd() + "…" : clean;
  }

  function formatCompactSyncLabel(raw) {
    const clean = String(raw || "").replace(/\s+/g, " ").trim();
    if (!clean) return "Local · browser only";
    if (/^local mode\.?\s*data stays in this browser\.?$/i.test(clean)) {
      return "Local · browser only";
    }
    return clean.replace(/\.$/, "");
  }

  function emailInitials(email) {
    const clean = String(email || "").trim();
    if (!clean) return "";
    const local = clean.split("@")[0] || clean;
    const parts = local.split(/[._-]+/).filter(Boolean);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return local.slice(0, 2).toUpperCase();
  }

  function emailShortLabel(email) {
    const clean = String(email || "").trim();
    if (!clean) return "Local";
    return clean.split("@")[0] || clean;
  }

  /* ---- Compute ONLY real, truthful workspace notifications ---- */
  function collectNotifications() {
    const items = [];
    const seenOverdueIds = new Set();

    // 1. Overdue posts
    for (const p of getLivePosts()) {
      if (!isPostOverdueSafe(p)) continue;
      seenOverdueIds.add(p.id);
      const caption = truncate(p.text, 84) || "Scheduled post needs attention";
      const meta = [p.date, p.time].filter(Boolean).join(" ");
      items.push({
        id: `post-overdue:${p.id}:${p.date || ""}:${p.time || ""}`,
        priority: 1,
        tag: p.status === "review" ? "Overdue · In review" : "Overdue post",
        tagCls: "is-danger",
        meta,
        title: `${p.platform || "Post"}${p.account ? " · " + p.account : ""}`,
        detail: caption,
        section: "queue",
        filter: p.status === "review" ? "review" : "ready",
        postId: p.id
      });
    }

    // 2. Pending campaign spend approvals
    for (const c of getLiveCampaigns()) {
      if (!c || c.status !== "pending_approval") continue;
      const budget = Number.isFinite(Number(c.dailyBudget))
        ? `${c.currency || "USD"} ${c.dailyBudget}/day`
        : "Budget set";
      items.push({
        id: `campaign-approval:${c.id}`,
        priority: 2,
        tag: "Spend approval",
        tagCls: "is-warn",
        meta: budget,
        title: `Approve spend: ${truncate(c.name || "Campaign", 56)}`,
        detail: [c.channel, c.objective].filter(Boolean).join(" · ") || "Awaiting owner spend approval",
        section: "campaigns",
        tab: "ads"
      });
    }

    // 3. Outreach follow-ups due
    for (const o of getLiveOutreach()) {
      if (!isOutreachDueSafe(o)) continue;
      const dueDate = typeof outreachDueDate === "function" ? outreachDueDate(o) : "";
      const stepLabel = o.status === "followup" ? "Second follow-up due" : "First follow-up due";
      items.push({
        id: `outreach-due:${o.id || o.brand}:${o.status || ""}:${dueDate}`,
        priority: 3,
        tag: "Follow-up due",
        tagCls: "is-warn",
        meta: dueDate,
        title: `Follow up with ${o.brand}`,
        detail: truncate(o.website_issue || o.issue, 84) || stepLabel,
        section: "outreach",
        outreachRecord: { id: o.id, brand: o.brand }
      });
    }

    // 4. Posts waiting in review (excluding ones already surfaced as Overdue · In review)
    for (const p of getLivePosts()) {
      if (!p || p.status !== "review" || seenOverdueIds.has(p.id)) continue;
      const caption = truncate(p.text, 84) || "Waiting for a review decision";
      items.push({
        id: `post-review:${p.id}`,
        priority: 4,
        tag: "In review",
        tagCls: "is-accent",
        meta: p.date || "Unscheduled",
        title: `${p.platform || "Post"}${p.workspace_name ? " · " + p.workspace_name : p.account ? " · " + p.account : ""}`,
        detail: caption,
        section: "queue",
        filter: "review",
        postId: p.id
      });
    }

    // 5. New leads in Contacts
    for (const c of getLiveContacts()) {
      if (!c || c.stage !== "lead" || c.optedOut) continue;
      const who = c.name || c.handle || c.email || "Contact";
      const detail = [c.channel, c.source ? "Source: " + c.source : ""].filter(Boolean).join(" · ");
      items.push({
        id: `contact-lead:${c.id}`,
        priority: 5,
        tag: "New lead",
        tagCls: "is-info",
        meta: c.channel || "",
        title: truncate(who, 56),
        detail: detail || "New lead saved in Contacts",
        section: "contacts",
        contactId: c.id
      });
    }

    items.sort((a, b) => a.priority - b.priority);
    return items;
  }

  /* ---- Navigation helper from notification or profile item ---- */
  function navigateToNotification(item) {
    if (!item || !item.section) return;
    // An individual alert is not the aggregate View due action.
    if (item.outreachRecord) {
      const { id, brand } = item.outreachRecord;
      if (typeof focusOutreachRecord !== "function") {
        if (typeof toast === "function") toast("Reload before opening this brand.");
        $("header-notif-btn")?.focus({ preventScroll: true });
      } else if (!focusOutreachRecord(id, brand)) {
        $("header-notif-btn")?.focus({ preventScroll: true });
      }
      return;
    }
    if (typeof openSection === "function") {
      openSection(item.section);
    }
    if (item.section === "queue") {
      if (typeof clearQueueFilters === "function") clearQueueFilters(false);
      if (typeof saveQueueEntry === "function") saveQueueEntry();
      if (typeof setQueueFilter === "function") setQueueFilter(item.filter || "");
      if (item.postId != null) {
        const row = document.querySelector(`#posts [data-post-id="${CSS.escape(String(item.postId))}"]`);
        if (row) {
          row.scrollIntoView({ block: "center", behavior: "instant" });
          const targetBtn = row.querySelector("button, a, input") || row;
          if (targetBtn === row && targetBtn.tabIndex < 0) targetBtn.tabIndex = -1;
          targetBtn.focus({ preventScroll: true });
          return;
        }
      }
    } else if (item.section === "campaigns" && item.tab) {
      window.OmniCampaigns?.selectTab?.(item.tab);
    } else if (item.section === "contacts" && item.contactId) {
      window.OmniContacts?.openContact?.(item.contactId);
      return;
    }
    const main = $("main");
    if (main) main.focus({ preventScroll: true });
  }

  /* ---- Popover state & mounting ---- */
  let lastProfileMenuMarkup = "";
  let openPopover = ""; // "" | "notif" | "profile"
  let currentNotifs = [];
  let workspaceUnread = 0;

  function mountHeaderChrome() {
    const header = document.querySelector(".app-header");
    if (!header || header.querySelector(".shell-header-actions")) return;

    const actions = document.createElement("div");
    actions.className = "shell-header-actions";
    actions.innerHTML = `
      <div class="shell-popover-wrap" id="shell-notif-wrap">
        <button type="button" id="header-notif-btn" class="shell-icon-btn" aria-haspopup="dialog" aria-expanded="false" aria-controls="header-notif-menu" aria-label="Notifications" title="Notifications">
          ${ICONS.bell}
          <span class="shell-notif-badge" id="header-notif-badge" hidden></span>
        </button>
        <div id="header-notif-menu" class="shell-popover shell-popover-notif" role="region" aria-label="Workspace notifications" tabindex="-1" hidden></div>
      </div>
      <div class="shell-popover-wrap" id="shell-profile-wrap">
        <button type="button" id="header-profile-btn" class="shell-profile-btn" aria-haspopup="menu" aria-expanded="false" aria-controls="header-profile-menu" aria-label="Account and workspace menu" title="Account and workspace menu">
          <span class="shell-avatar" id="header-profile-avatar" aria-hidden="true">
            <span id="header-profile-glyph">${ICONS.user}</span>
            <span class="shell-avatar-dot" id="header-profile-dot"></span>
          </span>
          <span class="shell-profile-name" id="header-profile-name">Local</span>
          ${ICONS.chevronDown}
        </button>
        <div id="header-profile-menu" class="shell-popover shell-popover-profile" role="region" aria-label="Account and workspace menu" tabindex="-1" hidden></div>
      </div>
    `;
    // Some modules can mount before the shell on a cold load. Move their
    // existing controls into the toolbar instead of letting them add grid rows.
    const focused = document.activeElement;
    for (const id of ["copilot-open-btn", "omni-locale-btn"]) {
      const control = document.getElementById(id);
      if (control?.parentElement === header) actions.prepend(control);
    }
    header.appendChild(actions);
    if (actions.contains(focused)) focused.focus({ preventScroll: true });
  }

  function closePopovers(restoreFocus = false) {
    const prev = openPopover;
    if (!prev) return;
    openPopover = "";
    const notifMenu = $("header-notif-menu");
    const notifBtn = $("header-notif-btn");
    const profMenu = $("header-profile-menu");
    const profBtn = $("header-profile-btn");
    if (notifMenu) notifMenu.hidden = true;
    if (notifBtn) notifBtn.setAttribute("aria-expanded", "false");
    if (profMenu) profMenu.hidden = true;
    if (profBtn) profBtn.setAttribute("aria-expanded", "false");
    if (restoreFocus) {
      const trigger = prev === "notif" ? notifBtn : profBtn;
      trigger?.focus({ preventScroll: true });
    }
  }

  function focusHeaderItem(menu, item) {
    item.focus({ preventScroll: true });
    const edge = menu.getBoundingClientRect();
    const rect = item.getBoundingClientRect();
    const top = edge.top + menu.clientTop + 4;
    const bottom = top + menu.clientHeight - 8;
    if (rect.top < top) menu.scrollTop += rect.top - top;
    else if (rect.bottom > bottom) menu.scrollTop += rect.bottom - bottom;
  }

  function openNamedPopover(which, viaKeyboard = false) {
    if (openPopover === which) {
      closePopovers(viaKeyboard);
      return;
    }
    closePopovers(false);
    openPopover = which;
    if (which === "notif") {
      renderNotifications(true);
      const menu = $("header-notif-menu");
      const btn = $("header-notif-btn");
      if (menu) {
        menu.hidden = false;
        menu.scrollTop = 0;
      }
      if (btn) btn.setAttribute("aria-expanded", "true");
      if (viaKeyboard && menu) {
        const first = menu.querySelector("button:not(:disabled), a[href]");
        (first || menu).focus({ preventScroll: true });
      }
    } else if (which === "profile") {
      renderProfile();
      const menu = $("header-profile-menu");
      const btn = $("header-profile-btn");
      if (menu) {
        menu.hidden = false;
        menu.scrollTop = 0;
      }
      if (btn) btn.setAttribute("aria-expanded", "true");
      if (viaKeyboard && menu) {
        const first = menu.querySelector("button:not(:disabled), a[href]");
        (first || menu).focus({ preventScroll: true });
      }
    }
  }

  /* ---- Render Notifications badge + dropdown ---- */
  function renderNotifications(forcePanel = false) {
    currentNotifs = collectNotifications();
    const readSet = loadReadSet();
    const unreadItems = currentNotifs.filter(n => !readSet.has(n.id));
    const unreadCount = unreadItems.length;

    workspaceUnread = unreadCount;
    refreshServerNotificationAccess();

    const menu = $("header-notif-menu");
    if (!menu || (!forcePanel && openPopover !== "notif")) return;

    const visible = currentNotifs.slice(0, MAX_NOTIFS_SHOWN);
    const overflow = currentNotifs.length - visible.length;

    const listHtml = visible.length
      ? `<ul class="shell-notif-list">${visible.map((item, idx) => {
          const isRead = readSet.has(item.id);
          return `
            <li>
              <button type="button" class="shell-notif-item${isRead ? " is-read" : ""}" data-notif-idx="${idx}">
                <span class="shell-notif-dot" aria-hidden="true"></span>
                <span class="shell-notif-body">
                  <span class="shell-notif-top">
                    <span class="shell-notif-tag ${item.tagCls}">${escH(item.tag)}</span>
                    ${item.meta ? `<span class="shell-notif-meta">${escH(item.meta)}</span>` : ""}
                  </span>
                  <span class="shell-notif-title">${escH(item.title)}</span>
                  <span class="shell-notif-detail">${escH(item.detail)}</span>
                </span>
                ${ICONS.chevronRight}
              </button>
            </li>
          `;
        }).join("")}</ul>`
      : `<div class="shell-notif-empty">
           <span class="shell-notif-empty-icon" aria-hidden="true">${ICONS.checkCircle}</span>
           <strong>All caught up</strong>
           <p>Overdue posts, posts in review, follow-ups due, spend approvals, and new leads appear here</p>
         </div>`;

    menu.innerHTML = `
      <div class="shell-popover-head">
        <div class="shell-popover-title-wrap">
          <span class="shell-popover-title">Notifications</span>
          ${currentNotifs.length ? `<span class="shell-popover-count" aria-label="${unreadCount} unread of ${currentNotifs.length}">${unreadCount}</span>` : ""}
        </div>
        <button type="button" class="shell-mark-read-btn" id="header-notif-mark-all"${unreadCount === 0 ? " disabled" : ""}>Mark all read</button>
      </div>
      <div class="shell-notif-server" id="header-server-notif-entry" hidden>
        <button type="button" class="ghost small" id="header-server-notif-open" aria-haspopup="dialog">
          <span id="header-server-notif-label"></span>
          <span class="shell-popover-count" id="header-server-notif-count" hidden></span>
        </button>
      </div>
      ${listHtml}
      ${overflow > 0 ? `<div class="shell-notif-foot">Showing ${visible.length} of ${currentNotifs.length} workspace items</div>` : ""}
    `;
    refreshServerNotificationAccess();
  }

  function refreshServerNotificationAccess() {
    const summary = window.OmniI18n?.getNotificationSummary?.();
    const serverTotal = summary?.total || 0;
    // The sources can overlap. Keep the workspace count intact and show the
    // independent server count in the popover. Never show their sum.
    const badge = $("header-notif-badge");
    const button = $("header-notif-btn");
    const topCount = workspaceUnread || serverTotal;
    if (badge) {
      badge.textContent = topCount > 99 ? "99+" : topCount ? String(topCount) : "";
      badge.hidden = !topCount;
    }
    if (button) {
      const counts = [
        workspaceUnread ? `${workspaceUnread} workspace unread` : "",
        serverTotal ? `${serverTotal} server ${serverTotal === 1 ? "update" : "updates"}` : "",
      ].filter(Boolean);
      const label = counts.length ? `Notifications (${counts.join("; ")})` : "Notifications";
      button.setAttribute("aria-label", label);
      button.title = label;
    }
    const entry = $("header-server-notif-entry");
    if (!entry) return;
    entry.hidden = !summary;
    if (!summary) return;
    $("header-server-notif-label").textContent = summary.label;
    const count = $("header-server-notif-count");
    count.textContent = serverTotal ? String(serverTotal) : "";
    count.hidden = !serverTotal;
  }

  /* ---- Render Profile button + dropdown ---- */
  function getSyncSnapshot() {
    const line = $("sync-line");
    const dot = $("sync-dot");
    const txt = $("sync-text");
    let dotState = "";
    if (dot) {
      if (dot.classList.contains("on")) dotState = "on";
      else if (dot.classList.contains("busy")) dotState = "busy";
      else if (dot.classList.contains("err")) dotState = "err";
    }
    const raw = (line?.dataset.fullSync || txt?.textContent || "").trim();
    const text = formatCompactSyncLabel(raw || "Local · browser only");
    return { dotState, text };
  }

  function renderProfile() {
    const be = getBackendState();
    const signedIn = Boolean(be && be.token && be.email);
    const sync = getSyncSnapshot();
    const isLight = document.documentElement.dataset.theme === "light";

    const avatar = $("header-profile-avatar");
    const glyph = $("header-profile-glyph");
    const dot = $("header-profile-dot");
    const nameEl = $("header-profile-name");

    if (avatar) avatar.classList.toggle("is-signed-in", signedIn);
    if (glyph) {
      if (signedIn) glyph.textContent = emailInitials(be.email);
      else glyph.innerHTML = ICONS.user;
    }
    if (dot) dot.className = "shell-avatar-dot" + (sync.dotState ? " " + sync.dotState : "");
    if (nameEl) nameEl.textContent = signedIn ? emailShortLabel(be.email) : "Local";

    const menu = $("header-profile-menu");
    if (!menu) return;

    const primaryLabel = signedIn ? be.email : "Local workspace";
    const statusText = signedIn
      ? sync.text
      : "Saved on this device";
    const themeActionLabel = isLight ? "Switch to dark theme" : "Switch to light theme";
    const themeIcon = isLight ? ICONS.moon : ICONS.sun;

    const markup = `
      <div class="shell-profile-card">
        <span class="shell-avatar shell-avatar-lg${signedIn ? " is-signed-in" : ""}" aria-hidden="true">
          ${signedIn ? escH(emailInitials(be.email)) : ICONS.user}
        </span>
        <div class="shell-profile-meta">
          <div class="shell-profile-primary" title="${escH(primaryLabel)}">${escH(primaryLabel)}</div>
          <div class="shell-profile-status" title="${escH(statusText)}">
            <span class="syncdot${sync.dotState ? " " + sync.dotState : ""}" aria-hidden="true"></span>
            <span class="shell-profile-status-text">${escH(statusText)}</span>
          </div>
        </div>
      </div>
      <div class="shell-menu-group" role="menu" aria-label="Account actions">
        <button type="button" class="shell-menu-item" role="menuitem" data-profile-act="settings">
          ${ICONS.settings}
          <span class="shell-menu-item-label">Settings &amp; sign-in</span>
        </button>
        <button type="button" class="shell-menu-item" role="menuitem" data-profile-act="accounts">
          ${ICONS.accounts}
          <span class="shell-menu-item-label">Accounts &amp; connections</span>
        </button>
        <button type="button" class="shell-menu-item" role="menuitem" data-profile-act="team">
          ${ICONS.team}
          <span class="shell-menu-item-label">Team</span>
        </button>
        <hr class="shell-menu-sep" role="separator">
        <button type="button" class="shell-menu-item" role="menuitem" data-profile-act="theme">
          ${themeIcon}
          <span class="shell-menu-item-label">${escH(themeActionLabel)}</span>
          <kbd class="shell-menu-kbd">T</kbd>
        </button>
        <button type="button" class="shell-menu-item" role="menuitem" data-profile-act="shortcuts">
          ${ICONS.keyboard}
          <span class="shell-menu-item-label">Keyboard shortcuts</span>
          <kbd class="shell-menu-kbd">?</kbd>
        </button>
        <button type="button" class="shell-menu-item" role="menuitem" data-profile-act="export">
          ${ICONS.download}
          <span class="shell-menu-item-label">Data backup</span>
        </button>
      </div>
      <div class="shell-menu-links" aria-label="OmniSocial links">
        <a href="website/index.html">Website</a>
        <button type="button" class="plain" data-profile-act="support">Help and support</button>
        <a href="privacy.html">Privacy</a>
        <a href="terms.html">Terms</a>
        <a href="https://github.com/AsadDev42/OmniSocial" target="_blank" rel="noopener noreferrer">GitHub</a>
      </div>
    `;
    // Notifications and sync can refresh this while someone is using the
    // menu. Don't replace identical controls or discard their keyboard focus.
    if (markup === lastProfileMenuMarkup) return;
    lastProfileMenuMarkup = markup;
    const focused = menu.contains(document.activeElement) ? document.activeElement : null;
    const action = focused?.getAttribute("data-profile-act");
    const href = focused?.getAttribute("href");
    const scrollTop = menu.scrollTop;
    menu.innerHTML = markup;
    if (focused && !menu.hidden) {
      const current = [...menu.querySelectorAll("button[data-profile-act], a[href]")].find(item =>
        action ? item.getAttribute("data-profile-act") === action : href && item.getAttribute("href") === href
      );
      menu.scrollTop = scrollTop;
      if (current) focusHeaderItem(menu, current);
    }
  }

  /* ---- Compact Sidebar Footer Hydration ---- */
  function syncSidebarFooter() {
    const syncLine = $("sync-line");
    const syncText = $("sync-text");
    if (syncLine && syncText) {
      const current = (syncText.textContent || "").trim();
      if (current !== syncText.dataset.shellCompact) {
        const full = current || "Local mode. Data stays in this browser.";
        const compact = formatCompactSyncLabel(full);
        syncLine.dataset.fullSync = full;
        syncLine.title = full;
        syncLine.setAttribute("aria-label", full);
        syncText.dataset.shellCompact = compact;
        if (syncText.textContent !== compact) {
          syncText.textContent = compact;
        }
      }
    }

    const isLight = document.documentElement.dataset.theme === "light";
    const themeBtn = $("theme-toggle");
    if (themeBtn) {
      const fullLabel = isLight ? "Switch to dark theme" : "Switch to light theme";
      const shortLabel = isLight ? "Dark" : "Light";
      const icon = isLight ? ICONS.moon : ICONS.sun;
      themeBtn.setAttribute("aria-label", fullLabel);
      themeBtn.title = fullLabel;
      themeBtn.innerHTML = `${icon}<span class="shell-util-label">${shortLabel}</span>`;
    }

    const shortcutsBtn = $("shortcuts-btn");
    if (shortcutsBtn && !shortcutsBtn.dataset.shellHydrated) {
      shortcutsBtn.dataset.shellHydrated = "1";
      shortcutsBtn.setAttribute("aria-label", "Keyboard shortcuts (?)");
      shortcutsBtn.title = "Keyboard shortcuts (?)";
      shortcutsBtn.innerHTML = `${ICONS.keyboard}<span class="shell-util-label">Shortcuts</span>`;
    }
  }

  /* ---- Event wiring ---- */
  function wireEvents() {
    document.addEventListener("click", event => {
      if (!(event.target instanceof Element)) return;

      const notifBtn = event.target.closest("#header-notif-btn");
      if (notifBtn) {
        event.stopPropagation();
        openNamedPopover("notif", event.detail === 0);
        return;
      }

      const profBtn = event.target.closest("#header-profile-btn");
      if (profBtn) {
        event.stopPropagation();
        openNamedPopover("profile", event.detail === 0);
        return;
      }

      const serverInbox = event.target.closest("#header-server-notif-open");
      if (serverInbox && typeof window.OmniI18n?.openNotifDrawer === "function") {
        event.stopPropagation();
        closePopovers(true);
        window.OmniI18n.openNotifDrawer("inbox", $("header-notif-btn"));
        return;
      }

      const markAllBtn = event.target.closest("#header-notif-mark-all");
      if (markAllBtn) {
        event.stopPropagation();
        const readSet = loadReadSet();
        const ids = currentNotifs.map(n => n.id);
        for (const id of ids) readSet.add(id);
        saveReadSet(readSet, ids);
        renderNotifications();
        if (event.detail === 0) {
          $("header-notif-menu")?.focus({ preventScroll: true });
        }
        return;
      }

      const notifItem = event.target.closest("[data-notif-idx]");
      if (notifItem) {
        event.stopPropagation();
        const idx = Number(notifItem.dataset.notifIdx);
        const item = currentNotifs[idx];
        if (item) {
          const readSet = loadReadSet();
          readSet.add(item.id);
          saveReadSet(readSet, currentNotifs.map(n => n.id));
          renderNotifications();
          closePopovers(false);
          navigateToNotification(item);
        }
        return;
      }

      const profAct = event.target.closest("[data-profile-act]");
      if (profAct) {
        event.stopPropagation();
        const act = profAct.dataset.profileAct;
        closePopovers(false);
        if (act === "settings") {
          if (typeof openSettings === "function") openSettings(true);
          else if (typeof openSection === "function") openSection("settings");
        } else if (act === "accounts") {
          if (typeof openSection === "function") openSection("accounts");
        } else if (act === "team") {
          if (typeof openSection === "function") openSection("team");
        } else if (act === "support") {
          if (typeof openSupportDesk === "function") openSupportDesk();
          else location.href = "help.html";
        } else if (act === "theme") {
          $("theme-toggle")?.click();
        } else if (act === "shortcuts") {
          $("shortcuts-btn")?.click();
        } else if (act === "export") {
          openSection("settings");
          requestAnimationFrame(()=>{const target=$("library-backup-title");target?.scrollIntoView({block:"center"});target?.focus({preventScroll:true});});
        }
        return;
      }

      if (event.target.closest("#header-profile-menu a")) {
        closePopovers(false);
        return;
      }

      if (openPopover && !event.target.closest(".shell-popover")) {
        closePopovers(false);
      }
    });

    // Keyboard: Escape closes active popover & restores focus; Arrow navigation inside popovers
    document.addEventListener("keydown", event => {
      if (!openPopover) return;
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        closePopovers(true);
        return;
      }
      if (((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") || event.key === "?") {
        closePopovers(false);
        return;
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp" || event.key === "Home" || event.key === "End") {
        const menu = $(openPopover === "notif" ? "header-notif-menu" : "header-profile-menu");
        if (!menu || !menu.contains(document.activeElement)) return;
        const focusables = [...menu.querySelectorAll("button:not(:disabled), a[href]")];
        if (!focusables.length) return;
        event.preventDefault();
        const idx = focusables.indexOf(document.activeElement);
        let next = 0;
        if (event.key === "ArrowDown") next = idx < 0 ? 0 : (idx + 1) % focusables.length;
        else if (event.key === "ArrowUp") next = idx <= 0 ? focusables.length - 1 : idx - 1;
        else if (event.key === "Home") next = 0;
        else if (event.key === "End") next = focusables.length - 1;
        if (openPopover === "profile") focusHeaderItem(menu, focusables[next]);
        else focusables[next]?.focus();
      }
    }, true);

    // Close open header popovers when opening command palette or tabbing outside active popover
    $("cmd-open")?.addEventListener("click", () => closePopovers(false));
    document.addEventListener("focusout", event => {
      if (!openPopover || !(event.relatedTarget instanceof Node)) return;
      const wrap = $(openPopover === "notif" ? "shell-notif-wrap" : "shell-profile-wrap");
      if (wrap && !wrap.contains(event.relatedTarget)) {
        closePopovers(false);
      }
    });

    // Re-sync sidebar theme button & profile menu whenever theme changes
    const themeObserver = new MutationObserver(() => {
      syncSidebarFooter();
      renderProfile();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"]
    });

    // Re-sync compact sync badge & profile status whenever #sync-text or #sync-dot changes
    const syncLine = $("sync-line");
    if (syncLine) {
      const syncObserver = new MutationObserver(() => {
        syncSidebarFooter();
        renderProfile();
      });
      syncObserver.observe(syncLine, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["class"]
      });
    }

    // Refresh notifications reactively when workspace nav badges mutate or user interacts
    let refreshTimer = 0;
    const scheduleRefresh = () => {
      clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        renderNotifications();
        if (openPopover === "profile") renderProfile();
      }, 180);
    };

    const navEl = $("nav");
    if (navEl) {
      const navObserver = new MutationObserver(scheduleRefresh);
      navObserver.observe(navEl, { subtree: true, childList: true, characterData: true });
    }

    document.addEventListener("submit", scheduleRefresh, true);
    const mainEl = $("main");
    if (mainEl) {
      mainEl.addEventListener("click", scheduleRefresh);
      mainEl.addEventListener("change", scheduleRefresh);
      // Native focus may leave a control partly behind a sticky/fixed bar,
      // especially after routes restore focus with preventScroll.
      mainEl.addEventListener("focusin", event => {
        const target = event.target;
        if (!(target instanceof HTMLElement) || target === mainEl || target.closest("dialog")) return;
        requestAnimationFrame(() => {
          if (target !== document.activeElement || !target.matches(":focus-visible")) return;
          const area = target.getBoundingClientRect();
          const header = document.querySelector(".app-header")?.getBoundingClientRect();
          const bottom = $("bottomnav")?.getBoundingClientRect();
          const start = Math.max(0, header?.bottom || 0) + 8;
          const end = (bottom?.height ? bottom.top : window.innerHeight) - 8;
          if (!area.height || area.height > end - start) return;
          const delta = area.top < start ? area.top - start : area.bottom > end ? area.bottom - end : 0;
          if (delta) window.scrollBy({ top: delta, behavior: "instant" });
        });
      });
    }
    window.addEventListener("storage", () => {
      renderNotifications();
      renderProfile();
      syncSidebarFooter();
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) {
        renderNotifications();
        renderProfile();
      }
    });
    window.setInterval(() => {
      if (!document.hidden) renderNotifications();
    }, 30000);
  }

  /* ---- Init ---- */
  mountHeaderChrome();
  syncSidebarFooter();
  renderProfile();
  renderNotifications(true);
  wireEvents();

  window.OmniShellChrome = {
    refreshNotifications: renderNotifications,
    refreshServerNotificationAccess,
    refreshProfile: renderProfile,
    closePopovers
  };
})();
