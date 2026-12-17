/* OmniSocial Phase 1 Automations & Calendar UX Module (window.OmniAutomationsUI).
   Features:
   - Additive Day & List Calendar Views alongside protected Month/Week views (PZ-043)
   - Team Calendar Drag-Drop Reschedule & Published-Post Lock Safeguard (PZ-044)
   - Agency Client Groups Collapsible Sidebar Filter & CRUD Manager (PZ-110)
   Extensible hook surface for Phase 2/4 RSS, Webhooks, and Channel Plugs.
   Strict Zero-CDN CSP: pure DOM construction, class/data-attribute styling,
   addEventListener bindings, and zero external CDN URLs. */
(() => {
  "use strict";

  const CUSTOMERS_LOCAL_KEY = "sm-client-groups";
  const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F]/g;

  const CLIENT_PALETTE = Object.freeze([
    { key: "violet", label: "Violet", hex: "#6938dc" },
    { key: "blue", label: "Blue", hex: "#2563eb" },
    { key: "emerald", label: "Emerald", hex: "#059669" },
    { key: "amber", label: "Amber", hex: "#d97706" },
    { key: "rose", label: "Rose", hex: "#e11d48" },
    { key: "teal", label: "Teal", hex: "#0d9488" },
    { key: "indigo", label: "Indigo", hex: "#4f46e5" },
    { key: "slate", label: "Slate", hex: "#475569" },
  ]);

  const DAY_SLOT_HOURS = Object.freeze([
    "07:00", "08:00", "09:00", "10:00", "11:00", "12:00",
    "13:00", "14:00", "15:00", "16:00", "17:00", "18:00",
    "19:00", "20:00", "21:00", "22:00",
  ]);

  let mounted = false;
  let extView = ""; // "" (native Month/Week) | "day" | "list"
  let dayAnchor = "";
  let listSort = "date_asc"; // date_asc | date_desc | platform | status | client
  let listStatusFilter = ""; // "" | draft | review | ready | posted
  let listSearch = "";
  let customers = [];
  let activeCustomerId = "";
  let activeTeamDragPost = null;
  let activeDayDragPost = null;
  let activeModal = null;
  let activeModalOpener = null;
  let calMutationGuard = false;

  function hooks() {
    return window.OmniAppHooks || null;
  }

  function cc() {
    return window.OmniChannelConnect || null;
  }

  function rich() {
    return window.OmniComposerRich || null;
  }

  function isSignedIn() {
    return Boolean(hooks()?.getBackend?.()?.token);
  }

  function activeWorkspaceId() {
    return hooks()?.getWorkspaceId?.() || null;
  }

  function wsQuery() {
    const ws = activeWorkspaceId();
    return ws ? "?workspace_id=" + encodeURIComponent(String(ws)) : "";
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null && text !== "") node.textContent = String(text);
    return node;
  }

  function cleanStr(v, max = 240) {
    return String(v == null ? "" : v).replace(CONTROL_RE, "").trim().slice(0, max);
  }

  function genId(prefix) {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return prefix + crypto.randomUUID().slice(0, 12);
    }
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function colorKeyFromHex(raw) {
    if (rich()?.colorKeyFromHex) return rich().colorKeyFromHex(raw);
    const val = String(raw || "").trim().toLowerCase();
    const byKey = CLIENT_PALETTE.find((p) => p.key === val);
    if (byKey) return byKey.key;
    const byHex = CLIENT_PALETTE.find((p) => p.hex === val);
    return byHex ? byHex.key : "violet";
  }

  function hexFromColorKey(key) {
    return (CLIENT_PALETTE.find((p) => p.key === key) || CLIENT_PALETTE[0]).hex;
  }

  function safeLocalRead(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed !== null && parsed !== undefined ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  function safeLocalWrite(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch {
      return false;
    }
  }

  function notify(msg, undoFn, undoLabel) {
    hooks()?.toast?.(msg, undoFn, undoLabel);
  }

  function todayDate() {
    return hooks()?.karachiDate?.() || new Date().toISOString().slice(0, 10);
  }

  function currentDayDate() {
    return dayAnchor || hooks()?.getCalendarState?.()?.date || todayDate();
  }

  function formatDayHeading(ds) {
    try {
      return new Date(ds + "T12:00:00Z").toLocaleDateString("en", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      });
    } catch {
      return ds;
    }
  }

  function canEditTeamPost(p) {
    if (!p || !p.workspace_id || !p.server_id) return false;
    if (!isSignedIn()) return false;
    const role = hooks()?.workspaceRole?.(p.workspace_id) || "";
    return ["owner", "admin", "editor"].includes(role);
  }

  function customerById(id) {
    if (!id) return null;
    return customers.find((c) => String(c.id) === String(id)) || null;
  }

  function normalizeCustomer(raw) {
    if (!raw || typeof raw !== "object") return null;
    const name = cleanStr(raw.name, 80);
    if (!name) return null;
    const colorKey = colorKeyFromHex(raw.color);
    return {
      id: String(raw.id || genId("cust_")),
      workspace_id: raw.workspace_id ?? null,
      name,
      color: hexFromColorKey(colorKey),
      colorKey,
      notes: cleanStr(raw.notes || "", 500),
    };
  }

  // ---------- Modal Helper ----------

  function closeModal() {
    if (!activeModal) return;
    const dlg = activeModal;
    if (dlg.open) dlg.close();
    dlg.remove();
    activeModal = null;
    if (activeModalOpener && typeof activeModalOpener.focus === "function" && activeModalOpener.isConnected) {
      activeModalOpener.focus();
    }
    activeModalOpener = null;
  }

  function openModal(titleText, subtitleText, buildBody, opener) {
    closeModal();
    activeModalOpener = opener || document.activeElement;
    const dlg = el("dialog", "ask cr-dialog");
    dlg.setAttribute("aria-labelledby", "au-modal-title");
    activeModal = dlg;

    const pad = el("div", "ask-pad");
    const head = el("div", "cr-modal-head");
    const titleWrap = el("div");
    const h2 = el("h2", "sheet-title", titleText);
    h2.id = "au-modal-title";
    titleWrap.appendChild(h2);
    if (subtitleText) titleWrap.appendChild(el("p", "sub", subtitleText));
    const closeBtn = el("button", "ghost small", "Close");
    closeBtn.type = "button";
    closeBtn.addEventListener("click", closeModal);
    head.append(titleWrap, closeBtn);

    const body = el("div", "cr-modal-body");
    buildBody(body);

    pad.append(head, body);
    dlg.appendChild(pad);
    dlg.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeModal();
    });
    document.body.appendChild(dlg);
    dlg.showModal();
  }

  // ---------- 1. Agency Client Groups (PZ-110) ----------

  async function loadCustomers() {
    if (isSignedIn() && hooks()?.beFetch) {
      try {
        const res = await hooks().beFetch("/api/customers" + wsQuery());
        const rows = Array.isArray(res?.customers) ? res.customers : [];
        customers = rows.map(normalizeCustomer).filter(Boolean);
        if (activeCustomerId && !customers.some((c) => c.id === activeCustomerId)) {
          activeCustomerId = "";
        }
        renderClientGroupsSidebar();
        renderCalendarClientFilter();
        applyClientFiltersToDom();
        window.dispatchEvent(new CustomEvent("omni:customers-changed"));
        return customers;
      } catch {
        // Fallback below
      }
    }
    const local = safeLocalRead(CUSTOMERS_LOCAL_KEY, []);
    customers = (Array.isArray(local) ? local : []).map(normalizeCustomer).filter(Boolean);
    if (activeCustomerId && !customers.some((c) => c.id === activeCustomerId)) {
      activeCustomerId = "";
    }
    renderClientGroupsSidebar();
    renderCalendarClientFilter();
    applyClientFiltersToDom();
    window.dispatchEvent(new CustomEvent("omni:customers-changed"));
    return customers;
  }

  function setActiveCustomerId(id) {
    const next = String(id || "");
    activeCustomerId = next;
    renderClientGroupsSidebar();
    renderCalendarClientFilter();
    applyClientFiltersToDom();
    if (extView === "day") renderDayView();
    if (extView === "list") renderListView();
    window.dispatchEvent(new CustomEvent("omni:customer-filter-changed", { detail: { customerId: activeCustomerId } }));
  }

  function matchesClientGroup(post) {
    if (!activeCustomerId) return true;
    if (!post) return false;
    if (String(post.customer_id || "") === activeCustomerId) return true;
    // Also match via connected direct channel assigned to this client group
    const conns = cc()?.getDirectConnections?.() || [];
    const postSlug = cc()?.resolveSlug?.(post.platform) || "";
    return conns.some(
      (c) =>
        String(c.customer_id || "") === activeCustomerId &&
        cc()?.resolveSlug?.(c.platform) === postSlug &&
        (!post.account || String(c.handle || "").toLowerCase() === String(post.account || "").toLowerCase())
    );
  }

  function matchesCalendarFilters(post) {
    if (!post) return false;
    const wf = document.getElementById("cal-workspace")?.value || "";
    const wsOk = !wf || (wf === "personal" ? !post.workspace_id : String(post.workspace_id) === wf);
    return wsOk && matchesClientGroup(post);
  }

  function renderClientGroupsSidebar() {
    const host = document.getElementById("au-client-sidebar");
    if (!host) return;

    const frag = document.createDocumentFragment();
    const details = el("details", "au-client-details");
    details.open = Boolean(activeCustomerId || customers.length > 0);

    const summary = el("summary", "au-client-summary");
    summary.appendChild(el("span", "", "Client groups"));
    const countBadge = el("span", "au-client-count", String(customers.length));
    summary.appendChild(countBadge);
    details.appendChild(summary);

    const body = el("div", "au-client-body");

    const allBtn = el("button", "au-client-item", "All clients");
    allBtn.type = "button";
    allBtn.setAttribute("aria-pressed", String(!activeCustomerId));
    allBtn.addEventListener("click", () => setActiveCustomerId(""));
    body.appendChild(allBtn);

    for (const c of customers) {
      const btn = el("button", "au-client-item");
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(activeCustomerId === c.id));
      const dot = el("span", "au-color-dot");
      dot.dataset.tagColor = c.colorKey || colorKeyFromHex(c.color);
      dot.setAttribute("aria-hidden", "true");
      const nameSpan = el("span", "au-client-name", c.name);
      btn.append(dot, nameSpan);
      btn.addEventListener("click", () => setActiveCustomerId(activeCustomerId === c.id ? "" : c.id));
      body.appendChild(btn);
    }

    const manageBtn = el("button", "ghost small au-client-manage", customers.length ? "Manage clients" : "+ Add client group");
    manageBtn.type = "button";
    manageBtn.addEventListener("click", () => openClientGroupsModal(manageBtn));
    body.appendChild(manageBtn);

    details.appendChild(body);
    frag.appendChild(details);
    host.replaceChildren(frag);
  }

  function openClientGroupsModal(opener) {
    openModal(
      "Agency client groups",
      "Organize channels and scheduled posts by client brand or workspace group.",
      (body) => {
        const listEl = el("div", "list cr-modal-list");
        const errEl = el("p", "field-error");
        errEl.setAttribute("role", "alert");

        const paintList = () => {
          const frag = document.createDocumentFragment();
          if (!customers.length) {
            frag.appendChild(el("p", "meta-text", "No client groups yet. Create one below to filter channels and posts."));
          } else {
            for (const cust of customers) {
              const row = el("div", "item");
              const main = el("div", "main");
              const titleRow = el("div", "title au-client-row-title");
              const dot = el("span", "au-color-dot");
              dot.dataset.tagColor = cust.colorKey || colorKeyFromHex(cust.color);
              dot.setAttribute("aria-hidden", "true");
              titleRow.append(dot, el("span", "", cust.name));
              main.appendChild(titleRow);
              if (cust.notes) main.appendChild(el("div", "desc", cust.notes));

              const acts = el("div", "acts");
              const filterBtn = el("button", "ghost small", activeCustomerId === cust.id ? "Active filter" : "Filter");
              filterBtn.type = "button";
              filterBtn.setAttribute("aria-pressed", String(activeCustomerId === cust.id));
              filterBtn.addEventListener("click", () => {
                setActiveCustomerId(activeCustomerId === cust.id ? "" : cust.id);
                paintList();
              });

              const editBtn = el("button", "ghost small", "Rename");
              editBtn.type = "button";
              editBtn.addEventListener("click", () => {
                nameInp.value = cust.name;
                colSel.value = cust.colorKey || colorKeyFromHex(cust.color);
                notesInp.value = cust.notes || "";
                editingId = cust.id;
                saveBtn.textContent = "Update client group";
                cancelEditBtn.hidden = false;
                nameInp.focus();
              });

              const delBtn = el("button", "ghost small danger-text", "Delete");
              delBtn.type = "button";
              delBtn.addEventListener("click", async () => {
                delBtn.disabled = true;
                try {
                  if (isSignedIn() && hooks()?.beFetch) {
                    await hooks().beFetch("/api/customers/" + encodeURIComponent(cust.id), { method: "DELETE" });
                  }
                  customers = customers.filter((c) => c.id !== cust.id);
                  safeLocalWrite(CUSTOMERS_LOCAL_KEY, customers);
                  if (activeCustomerId === cust.id) activeCustomerId = "";
                  renderClientGroupsSidebar();
                  renderCalendarClientFilter();
                  applyClientFiltersToDom();
                  window.dispatchEvent(new CustomEvent("omni:customers-changed"));
                  paintList();
                  notify(`Deleted client group "${cust.name}".`);
                } catch (err) {
                  errEl.textContent = err?.message || "Could not delete client group.";
                } finally {
                  if (delBtn.isConnected) delBtn.disabled = false;
                }
              });

              acts.append(filterBtn, editBtn, delBtn);
              row.append(main, acts);
              frag.appendChild(row);
            }
          }
          listEl.replaceChildren(frag);
        };

        let editingId = "";
        const form = el("form", "cr-modal-form");
        form.noValidate = true;

        const row1 = el("div", "cr-grid-2");
        const nameField = el("div", "field");
        const nameLbl = el("label", "flabel", "Client group name");
        nameLbl.htmlFor = "au-cust-name";
        const nameInp = el("input");
        nameInp.id = "au-cust-name";
        nameInp.maxLength = 80;
        nameInp.placeholder = "e.g. Acme Coffee Co.";
        nameField.append(nameLbl, nameInp);

        const colField = el("div", "field");
        const colLbl = el("label", "flabel", "Badge color");
        colLbl.htmlFor = "au-cust-color";
        const colSel = el("select");
        colSel.id = "au-cust-color";
        for (const p of CLIENT_PALETTE) {
          colSel.appendChild(new Option(p.label, p.key));
        }
        colField.append(colLbl, colSel);
        row1.append(nameField, colField);

        const notesField = el("div", "field");
        const notesLbl = el("label", "flabel", "Notes (optional)");
        notesLbl.htmlFor = "au-cust-notes";
        const notesInp = el("input");
        notesInp.id = "au-cust-notes";
        notesInp.maxLength = 500;
        notesInp.placeholder = "Approval cadence, brand voice, or point of contact";
        notesField.append(notesLbl, notesInp);

        const btnRow = el("div", "row");
        const saveBtn = el("button", "btn small", "Create client group");
        saveBtn.type = "submit";
        const cancelEditBtn = el("button", "ghost small", "Cancel edit");
        cancelEditBtn.type = "button";
        cancelEditBtn.hidden = true;
        cancelEditBtn.addEventListener("click", () => {
          editingId = "";
          nameInp.value = "";
          notesInp.value = "";
          saveBtn.textContent = "Create client group";
          cancelEditBtn.hidden = true;
        });
        btnRow.append(saveBtn, cancelEditBtn);

        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          errEl.textContent = "";
          const name = cleanStr(nameInp.value, 80);
          const color = hexFromColorKey(colSel.value);
          const notes = cleanStr(notesInp.value, 500);
          if (!name) {
            errEl.textContent = "Enter a client group name.";
            nameInp.focus();
            return;
          }
          saveBtn.disabled = true;
          try {
            const ws = activeWorkspaceId();
            if (editingId) {
              let updated;
              if (isSignedIn() && hooks()?.beFetch) {
                const res = await hooks().beFetch("/api/customers/" + encodeURIComponent(editingId), {
                  method: "PATCH",
                  body: JSON.stringify({ name, color, notes }),
                });
                updated = normalizeCustomer(res?.customer || { id: editingId, name, color, notes });
              } else {
                updated = normalizeCustomer({ id: editingId, name, color, notes });
              }
              if (updated) {
                customers = customers.map((c) => (c.id === editingId ? updated : c));
                safeLocalWrite(CUSTOMERS_LOCAL_KEY, customers);
                notify(`Updated client group "${updated.name}".`);
              }
              editingId = "";
              saveBtn.textContent = "Create client group";
              cancelEditBtn.hidden = true;
            } else {
              let created;
              if (isSignedIn() && hooks()?.beFetch) {
                const res = await hooks().beFetch("/api/customers", {
                  method: "POST",
                  body: JSON.stringify({ ...(ws ? { workspace_id: ws } : {}), name, color, notes }),
                });
                created = normalizeCustomer(res?.customer || { name, color, notes });
              } else {
                created = normalizeCustomer({ id: genId("cust_"), name, color, notes });
              }
              if (created) {
                customers = [...customers, created];
                safeLocalWrite(CUSTOMERS_LOCAL_KEY, customers);
                notify(`Created client group "${created.name}".`);
              }
            }
            nameInp.value = "";
            notesInp.value = "";
            renderClientGroupsSidebar();
            renderCalendarClientFilter();
            applyClientFiltersToDom();
            window.dispatchEvent(new CustomEvent("omni:customers-changed"));
            paintList();
          } catch (err) {
            errEl.textContent = err?.message || "Could not save client group.";
          } finally {
            saveBtn.disabled = false;
          }
        });

        form.append(row1, notesField, errEl, btnRow);
        paintList();
        body.append(listEl, form);
      },
      opener
    );
  }

  function renderCalendarClientFilter() {
    const sel = document.getElementById("au-cal-client-filter");
    if (sel) {
      const frag = document.createDocumentFragment();
      frag.appendChild(new Option("All clients", ""));
      for (const c of customers) {
        frag.appendChild(new Option(`Client: ${c.name}`, c.id));
      }
      sel.replaceChildren(frag);
      sel.value = activeCustomerId || "";
    }
    const queueBanner = document.getElementById("au-queue-client-banner");
    if (queueBanner) {
      const activeCust = customerById(activeCustomerId);
      queueBanner.hidden = !activeCust;
      if (activeCust) {
        const frag = document.createDocumentFragment();
        const dot = el("span", "au-color-dot");
        dot.dataset.tagColor = activeCust.colorKey;
        dot.setAttribute("aria-hidden", "true");
        const msg = el("span", "", `Filtered by client group: ${activeCust.name}`);
        const clr = el("button", "ghost small", "Clear client filter");
        clr.type = "button";
        clr.addEventListener("click", () => setActiveCustomerId(""));
        frag.append(dot, msg, clr);
        queueBanner.replaceChildren(frag);
      } else {
        queueBanner.replaceChildren();
      }
    }
  }

  function applyClientFiltersToDom() {
    const allPosts = hooks()?.getPosts?.() || [];
    const byId = new Map(allPosts.map((p) => [String(p.id), p]));

    // Filter Queue items via class without modifying app.js renderPosts
    document.querySelectorAll("#posts .item[data-post-id]").forEach((row) => {
      const p = byId.get(row.dataset.postId);
      const hidden = Boolean(activeCustomerId && p && !matchesClientGroup(p));
      row.classList.toggle("is-client-filtered-out", hidden);
    });

    // Filter Month/Week calendar chips via class without touching Month/Week layout geometry
    document.querySelectorAll("#cal .chip.day-post[data-post-id]").forEach((chip) => {
      const p = byId.get(chip.dataset.postId);
      const hidden = Boolean(activeCustomerId && p && !matchesClientGroup(p));
      chip.classList.toggle("is-client-filtered-out", hidden);
    });
  }

  // ---------- 2. Team Calendar Drag-Drop Reschedule & Published-Post Safeguard (PZ-044) ----------

  async function reschedulePost(post, targetDate, targetTime) {
    if (!post) return false;
    if (post.status === "posted") {
      notify("Published posts are locked and cannot be rescheduled by drag-and-drop.");
      return false;
    }
    const tz = post.timezone || "Asia/Karachi";
    const nextTime = targetTime || post.time || "09:00";

    // Team / server post -> PATCH /api/posts/:id/reschedule
    if (post.workspace_id && post.server_id) {
      if (!canEditTeamPost(post)) {
        notify("Only workspace editors, admins, or owners can reschedule team posts.");
        return false;
      }
      const prevDate = post.date;
      const prevTime = post.time;
      try {
        const res = await hooks().beFetch(
          "/api/posts/" + encodeURIComponent(String(post.server_id)) + "/reschedule",
          {
            method: "PATCH",
            body: JSON.stringify({ date: targetDate, time: nextTime, timezone: tz }),
          }
        );
        if (res && res.ok && res.post) {
          hooks()?.applyServerRescheduledPost?.(post.id, res.post);
          if (extView === "day") renderDayView();
          if (extView === "list") renderListView();
          notify(
            `Team post rescheduled to ${res.post.date || targetDate} ${res.post.time || nextTime}.`,
            prevDate
              ? async () => {
                  try {
                    const reverted = await hooks().beFetch(
                      "/api/posts/" + encodeURIComponent(String(post.server_id)) + "/reschedule",
                      {
                        method: "PATCH",
                        body: JSON.stringify({ date: prevDate, time: prevTime || "09:00", timezone: tz }),
                      }
                    );
                    if (reverted?.ok && reverted.post) {
                      hooks()?.applyServerRescheduledPost?.(post.id, reverted.post);
                      if (extView === "day") renderDayView();
                      if (extView === "list") renderListView();
                      notify("Reschedule undone.");
                    }
                  } catch (undoErr) {
                    notify("Could not undo reschedule: " + (undoErr?.message || "Server error."));
                  }
                }
              : undefined
          );
          return true;
        }
        throw new Error(res?.error || "Server did not confirm reschedule.");
      } catch (err) {
        if (err?.code === "POST_ALREADY_PUBLISHED" || err?.status === 409) {
          notify("Published posts are locked and cannot be rescheduled.");
        } else {
          notify("Could not reschedule team post: " + (err?.message || "Server error."));
        }
        return false;
      }
    }

    // Local personal post reschedule (used by Day/List views; Month/Week uses native app.js handler)
    const localRes = hooks()?.updateLocalPostSchedule?.(post.id, targetDate, nextTime);
    if (localRes && localRes.ok) {
      if (extView === "day") renderDayView();
      if (extView === "list") renderListView();
      notify(
        `Post moved to ${targetDate} ${nextTime}.`,
        localRes.oldDate
          ? () => {
              hooks()?.updateLocalPostSchedule?.(post.id, localRes.oldDate, localRes.oldTime);
              if (extView === "day") renderDayView();
              if (extView === "list") renderListView();
            }
          : undefined
      );
      return true;
    }
    notify("Could not move this post. Open it in Compose to edit its schedule.");
    return false;
  }

  function enhanceNativeCalendarDrag() {
    const cal = document.getElementById("cal");
    if (!cal || calMutationGuard) return;
    calMutationGuard = true;
    try {
      const allPosts = hooks()?.getPosts?.() || [];
      const byId = new Map(allPosts.map((p) => [String(p.id), p]));

      cal.querySelectorAll(".chip.day-post[data-post-id]").forEach((chip) => {
        const p = byId.get(chip.dataset.postId);
        if (!p) return;

        // Client group filter class
        chip.classList.toggle("is-client-filtered-out", Boolean(activeCustomerId && !matchesClientGroup(p)));

        // Published-post safeguard (PZ-044)
        if (p.status === "posted") {
          chip.dataset.postedLocked = "1";
          chip.classList.add("cal-chip-posted-locked");
          chip.draggable = true;
          if (!chip.querySelector(".cal-lock-tag")) {
            const lockTag = el("span", "cal-lock-tag", "Locked");
            lockTag.title = "Published posts cannot be rescheduled by drag-and-drop";
            chip.appendChild(lockTag);
          }
        } else if (p.workspace_id && p.server_id && canEditTeamPost(p)) {
          chip.dataset.teamDraggable = "1";
          chip.classList.add("cal-chip-team-drag");
          chip.draggable = true;
        }
      });
    } finally {
      calMutationGuard = false;
    }
  }

  function bindCalendarDragSafeguards() {
    const cal = document.getElementById("cal");
    if (!cal || cal.dataset.auDragBound === "1") return;
    cal.dataset.auDragBound = "1";

    // Capture-phase dragstart intercepts posted locks & team drags without touching personal drags
    cal.addEventListener(
      "dragstart",
      (e) => {
        const chip = e.target instanceof Element ? e.target.closest(".chip.day-post[data-post-id]") : null;
        if (!chip) return;
        const allPosts = hooks()?.getPosts?.() || [];
        const p = allPosts.find((x) => String(x.id) === chip.dataset.postId);
        if (!p) return;

        if (p.status === "posted" || chip.dataset.postedLocked === "1") {
          e.preventDefault();
          e.stopImmediatePropagation();
          chip.classList.add("is-lock-shake");
          setTimeout(() => chip.classList.remove("is-lock-shake"), 380);
          notify("Published posts are locked and cannot be rescheduled by drag-and-drop.");
          return;
        }

        if (chip.dataset.teamDraggable === "1" && p.workspace_id && p.server_id) {
          activeTeamDragPost = p;
          chip.classList.add("dragging");
          e.stopPropagation();
          try {
            e.dataTransfer.setData("text/plain", "team:" + p.id);
            e.dataTransfer.effectAllowed = "move";
          } catch {
            // Ignore DataTransfer errors in synthetic environments
          }
        }
      },
      true
    );

    cal.addEventListener(
      "dragend",
      () => {
        activeTeamDragPost = null;
        cal.querySelectorAll(".dragover, .dragging").forEach((n) => {
          n.classList.remove("dragover", "dragging");
        });
      },
      true
    );

    cal.addEventListener(
      "dragover",
      (e) => {
        if (!activeTeamDragPost) return;
        const dayCell = e.target instanceof Element ? e.target.closest(".day[data-date]") : null;
        if (!dayCell) return;
        e.preventDefault();
        e.stopPropagation();
        dayCell.classList.add("dragover");
      },
      true
    );

    cal.addEventListener(
      "dragleave",
      (e) => {
        if (!activeTeamDragPost) return;
        const dayCell = e.target instanceof Element ? e.target.closest(".day[data-date]") : null;
        if (dayCell && !dayCell.contains(e.relatedTarget)) {
          dayCell.classList.remove("dragover");
        }
      },
      true
    );

    cal.addEventListener(
      "drop",
      async (e) => {
        if (!activeTeamDragPost) return;
        const dayCell = e.target instanceof Element ? e.target.closest(".day[data-date]") : null;
        if (!dayCell) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        dayCell.classList.remove("dragover");
        const post = activeTeamDragPost;
        activeTeamDragPost = null;
        const targetDate = dayCell.dataset.date;
        if (!targetDate || targetDate === post.date) return;
        await reschedulePost(post, targetDate, post.time || "09:00");
      },
      true
    );
  }

  // ---------- 3. Additive Day & List Calendar Views (PZ-043) ----------

  function syncCalendarViewButtons() {
    const monthBtn = document.getElementById("cal-view-month");
    const weekBtn = document.getElementById("cal-view-week");
    const dayBtn = document.getElementById("cal-view-day");
    const listBtn = document.getElementById("cal-view-list");
    const cal = document.getElementById("cal");
    const dayPanel = document.getElementById("cal-day-panel");
    const listPanel = document.getElementById("cal-list-panel");
    const prevBtn = document.getElementById("cal-prev");
    const nextBtn = document.getElementById("cal-next");

    const isNative = extView === "";
    if (cal) cal.hidden = !isNative;
    if (dayPanel) dayPanel.hidden = extView !== "day";
    if (listPanel) listPanel.hidden = extView !== "list";

    if (!isNative) {
      if (monthBtn) monthBtn.setAttribute("aria-pressed", "false");
      if (weekBtn) weekBtn.setAttribute("aria-pressed", "false");
    }
    if (dayBtn) dayBtn.setAttribute("aria-pressed", String(extView === "day"));
    if (listBtn) listBtn.setAttribute("aria-pressed", String(extView === "list"));

    if (extView === "day") {
      if (prevBtn) prevBtn.textContent = "Previous day";
      if (nextBtn) nextBtn.textContent = "Next day";
    } else if (extView === "list") {
      if (prevBtn) prevBtn.textContent = "Previous month";
      if (nextBtn) nextBtn.textContent = "Next month";
    }
  }

  function setExtendedView(mode) {
    extView = mode === "day" || mode === "list" ? mode : "";
    if (extView === "day" && !dayAnchor) {
      dayAnchor = hooks()?.getCalendarState?.()?.date || todayDate();
    }
    syncCalendarViewButtons();
    if (extView === "day") {
      renderDayView();
    } else if (extView === "list") {
      renderListView();
    } else {
      enhanceNativeCalendarDrag();
    }
  }

  function openComposeAtDateTime(ds, timeHhmm) {
    hooks()?.calDay?.(ds);
    requestAnimationFrame(() => {
      const timeEl = document.getElementById("p-time");
      if (timeEl && timeHhmm) {
        timeEl.value = timeHhmm;
        timeEl.dispatchEvent(new Event("change", { bubbles: true }));
      }
    });
  }

  function buildPostBadges(p) {
    const wrap = el("div", "au-post-badges");
    const st = el("span", "badge " + (p.status || "draft"), hooks()?.statusLabel?.(p.status) || p.status || "Draft");
    wrap.appendChild(st);
    if (p.workspace_id) {
      wrap.appendChild(el("span", "badge review", p.workspace_name ? `Team: ${p.workspace_name}` : "Team"));
    }
    if (p.status === "posted") {
      const lock = el("span", "cal-lock-tag", "Locked");
      lock.title = "Published posts cannot be rescheduled";
      wrap.appendChild(lock);
    }
    if (Array.isArray(p.thread_items) && p.thread_items.length) {
      wrap.appendChild(el("span", "au-meta-pill", `Thread +${p.thread_items.length}`));
    }
    if (p.repeat_every_days) {
      wrap.appendChild(el("span", "au-meta-pill", `Every ${p.repeat_every_days}d`));
    }
    const cust = customerById(p.customer_id);
    if (cust) {
      const cPill = el("span", "cr-tag-pill", cust.name);
      cPill.dataset.tagColor = cust.colorKey;
      wrap.appendChild(cPill);
    }
    const allTags = rich()?.getTags?.() || [];
    if (Array.isArray(p.tag_ids) && p.tag_ids.length) {
      for (const tid of p.tag_ids.slice(0, 3)) {
        const hit = allTags.find((t) => String(t.id) === String(tid));
        if (hit) {
          const tPill = el("span", "cr-tag-pill", hit.name);
          tPill.dataset.tagColor = hit.colorKey || colorKeyFromHex(hit.color);
          wrap.appendChild(tPill);
        }
      }
    }
    return wrap;
  }

  function openQuickRescheduleModal(post, opener) {
    if (!post) return;
    if (post.status === "posted") {
      notify("Published posts are locked and cannot be rescheduled.");
      return;
    }
    openModal(
      "Reschedule post",
      `${post.platform}${post.account ? " · " + post.account : ""}`,
      (body) => {
        const form = el("form", "cr-modal-form");
        form.noValidate = true;
        const row = el("div", "cr-grid-2");

        const dField = el("div", "field");
        const dLbl = el("label", "flabel", "Date");
        dLbl.htmlFor = "au-resched-date";
        const dInp = el("input");
        dInp.id = "au-resched-date";
        dInp.type = "date";
        dInp.required = true;
        dInp.value = post.date || todayDate();
        dField.append(dLbl, dInp);

        const tField = el("div", "field");
        const tLbl = el("label", "flabel", "Time");
        tLbl.htmlFor = "au-resched-time";
        const tInp = el("input");
        tInp.id = "au-resched-time";
        tInp.type = "time";
        tInp.step = "60";
        tInp.value = post.time || "09:00";
        tField.append(tLbl, tInp);

        row.append(dField, tField);
        const errEl = el("p", "field-error");
        errEl.setAttribute("role", "alert");
        const saveBtn = el("button", "btn small", "Move post");
        saveBtn.type = "submit";

        form.addEventListener("submit", async (e) => {
          e.preventDefault();
          errEl.textContent = "";
          if (!dInp.value || !hooks()?.validDate?.(dInp.value)) {
            errEl.textContent = "Choose a valid date.";
            dInp.focus();
            return;
          }
          saveBtn.disabled = true;
          const ok = await reschedulePost(post, dInp.value, tInp.value || "09:00");
          saveBtn.disabled = false;
          if (ok) closeModal();
        });

        form.append(row, errEl, saveBtn);
        body.appendChild(form);
      },
      opener
    );
  }

  function renderDayView() {
    const panel = document.getElementById("cal-day-panel");
    if (!panel || extView !== "day") return;
    const ds = currentDayDate();
    const titleEl = document.getElementById("cal-title");
    if (titleEl) {
      titleEl.textContent = `${formatDayHeading(ds)} · Day timeline (drag posts between slots to reschedule; published posts stay locked).`;
    }

    const allPosts = (hooks()?.getPosts?.() || []).filter((p) => p.date === ds && matchesCalendarFilters(p));
    const slotTimesSet = new Set(DAY_SLOT_HOURS);
    for (const p of allPosts) {
      if (p.time && /^\d{2}:\d{2}$/.test(p.time)) {
        slotTimesSet.add(p.time.slice(0, 2) + ":00");
      }
    }
    const orderedHours = [...slotTimesSet].sort();

    const frag = document.createDocumentFragment();
    const head = el("div", "au-view-head");
    const heading = el("h2", "au-view-title", `${formatDayHeading(ds)} (${allPosts.length} post${allPosts.length === 1 ? "" : "s"})`);
    const addDayBtn = el("button", "btn small", "+ New post on this day");
    addDayBtn.type = "button";
    addDayBtn.addEventListener("click", () => hooks()?.calDay?.(ds));
    head.append(heading, addDayBtn);
    frag.appendChild(head);

    // Unscheduled / no-time bucket for this date
    const undatedTime = allPosts.filter((p) => !p.time);
    if (undatedTime.length) {
      const anyRow = el("div", "au-day-slot");
      anyRow.appendChild(el("div", "au-day-hour", "Any time"));
      const bucket = el("div", "au-day-cards");
      for (const p of undatedTime) bucket.appendChild(buildDayPostCard(p));
      anyRow.appendChild(bucket);
      frag.appendChild(anyRow);
    }

    const timeline = el("div", "au-day-timeline");
    for (const hour of orderedHours) {
      const hh = hour.slice(0, 2);
      const slotPosts = allPosts
        .filter((p) => p.time && p.time.slice(0, 2) === hh)
        .sort((a, b) => (a.time || "").localeCompare(b.time || ""));

      const row = el("div", "au-day-slot" + (slotPosts.length ? " has-posts" : ""));
      row.dataset.slotTime = hour;

      row.addEventListener("dragover", (e) => {
        if (!activeDayDragPost) return;
        e.preventDefault();
        row.classList.add("dragover");
      });
      row.addEventListener("dragleave", (e) => {
        if (!row.contains(e.relatedTarget)) row.classList.remove("dragover");
      });
      row.addEventListener("drop", async (e) => {
        if (!activeDayDragPost) return;
        e.preventDefault();
        row.classList.remove("dragover");
        const dropped = activeDayDragPost;
        activeDayDragPost = null;
        await reschedulePost(dropped, ds, hour);
      });

      const hourCol = el("div", "au-day-hour", hour);
      const contentCol = el("div", "au-day-cards");

      if (!slotPosts.length) {
        const planBtn = el("button", "au-slot-empty-btn", `+ Plan at ${hour}`);
        planBtn.type = "button";
        planBtn.addEventListener("click", () => openComposeAtDateTime(ds, hour));
        contentCol.appendChild(planBtn);
      } else {
        for (const p of slotPosts) {
          contentCol.appendChild(buildDayPostCard(p));
        }
      }

      row.append(hourCol, contentCol);
      timeline.appendChild(row);
    }

    frag.appendChild(timeline);
    panel.replaceChildren(frag);
  }

  function buildDayPostCard(p) {
    const isPosted = p.status === "posted";
    const card = el("article", "au-day-card" + (isPosted ? " cal-chip-posted-locked" : ""));
    card.draggable = true;
    card.dataset.postId = String(p.id);
    if (isPosted) card.dataset.postedLocked = "1";

    card.addEventListener("dragstart", (e) => {
      if (isPosted) {
        e.preventDefault();
        card.classList.add("is-lock-shake");
        setTimeout(() => card.classList.remove("is-lock-shake"), 380);
        notify("Published posts are locked and cannot be rescheduled by drag-and-drop.");
        return;
      }
      activeDayDragPost = p;
      card.classList.add("dragging");
      try {
        e.dataTransfer.setData("text/plain", String(p.id));
        e.dataTransfer.effectAllowed = "move";
      } catch {
        // Ignore DataTransfer errors
      }
    });
    card.addEventListener("dragend", () => {
      activeDayDragPost = null;
      card.classList.remove("dragging");
      document.querySelectorAll("#cal-day-panel .dragover").forEach((n) => n.classList.remove("dragover"));
    });

    const top = el("div", "au-day-card-top");
    const platInfo = el("div", "au-day-card-plat");
    platInfo.append(
      el("strong", "", p.time || "09:00"),
      el("span", "", `${p.platform}${p.account ? " · " + p.account : ""}`)
    );
    top.append(platInfo, buildPostBadges(p));

    const caption = hooks()?.effectiveVariant?.(p) || p.text || "";
    const excerpt = el("p", "au-day-card-text", caption.length > 140 ? caption.slice(0, 140) + "…" : caption);

    const acts = el("div", "au-day-card-acts");
    const openBtn = el("button", "ghost small", "Open");
    openBtn.type = "button";
    openBtn.addEventListener("click", () => hooks()?.openCalPost?.(p.id));

    const moveBtn = el("button", "ghost small", isPosted ? "Locked" : "Reschedule");
    moveBtn.type = "button";
    if (isPosted) {
      moveBtn.setAttribute("aria-disabled", "true");
      moveBtn.title = "Published posts cannot be rescheduled";
    }
    moveBtn.addEventListener("click", () => openQuickRescheduleModal(p, moveBtn));

    acts.append(openBtn, moveBtn);
    card.append(top, excerpt, acts);
    return card;
  }

  function renderListView() {
    const panel = document.getElementById("cal-list-panel");
    if (!panel || extView !== "list") return;

    const titleEl = document.getElementById("cal-title");
    if (titleEl) {
      titleEl.textContent = "Calendar list view · Sort, filter, and reschedule upcoming posts.";
    }

    const allPosts = (hooks()?.getPosts?.() || []).filter((p) => matchesCalendarFilters(p));
    const q = listSearch.trim().toLowerCase();
    const filtered = allPosts.filter((p) => {
      if (listStatusFilter && p.status !== listStatusFilter) return false;
      if (q) {
        const hay = [p.platform, p.account, p.text, p.date, customerById(p.customer_id)?.name || ""]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = filtered.slice().sort((a, b) => {
      const ka = (a.date || "9999-99-99") + " " + (a.time || "99:99");
      const kb = (b.date || "9999-99-99") + " " + (b.time || "99:99");
      if (listSort === "date_desc") return kb.localeCompare(ka);
      if (listSort === "platform") return (a.platform || "").localeCompare(b.platform || "") || ka.localeCompare(kb);
      if (listSort === "status") return (a.status || "").localeCompare(b.status || "") || ka.localeCompare(kb);
      if (listSort === "client") {
        const ca = customerById(a.customer_id)?.name || "zzz";
        const cb = customerById(b.customer_id)?.name || "zzz";
        return ca.localeCompare(cb) || ka.localeCompare(kb);
      }
      return ka.localeCompare(kb);
    });

    const frag = document.createDocumentFragment();

    // Controls bar
    const controls = el("div", "au-list-controls");
    const searchInp = el("input");
    searchInp.type = "search";
    searchInp.placeholder = "Filter list by caption, platform, account, or date";
    searchInp.setAttribute("aria-label", "Filter calendar list");
    searchInp.value = listSearch;
    searchInp.addEventListener("input", () => {
      listSearch = searchInp.value;
      renderListView();
    });

    const sortSel = el("select");
    sortSel.setAttribute("aria-label", "Sort calendar list");
    for (const [val, lbl] of [
      ["date_asc", "Sort: Date (earliest)"],
      ["date_desc", "Sort: Date (latest)"],
      ["platform", "Sort: Platform"],
      ["status", "Sort: Status"],
      ["client", "Sort: Client group"],
    ]) {
      sortSel.appendChild(new Option(lbl, val));
    }
    sortSel.value = listSort;
    sortSel.addEventListener("change", () => {
      listSort = sortSel.value;
      renderListView();
    });

    const countSpan = el("span", "meta-text au-list-count", `${sorted.length} post${sorted.length === 1 ? "" : "s"}`);
    controls.append(searchInp, sortSel, countSpan);
    frag.appendChild(controls);

    // Status filter chips
    const chips = el("div", "chips au-list-chips");
    chips.setAttribute("role", "group");
    chips.setAttribute("aria-label", "Filter calendar list by status");
    for (const [val, lbl] of [["", "All"], ["draft", "Draft"], ["review", "In review"], ["ready", "Ready"], ["posted", "Posted"]]) {
      const btn = el("button", "chipbtn", lbl);
      btn.type = "button";
      btn.setAttribute("aria-pressed", String(listStatusFilter === val));
      btn.addEventListener("click", () => {
        listStatusFilter = val;
        renderListView();
      });
      chips.appendChild(btn);
    }
    frag.appendChild(chips);

    // Compact sortable list table/rows
    const listWrap = el("div", "list au-cal-list");
    if (!sorted.length) {
      const empty = el("div", "empty");
      empty.append(
        el("strong", "", "No matching scheduled posts"),
        el("span", "", "Adjust filters or create a new post to populate the calendar list.")
      );
      listWrap.appendChild(empty);
    } else {
      for (const p of sorted) {
        const isPosted = p.status === "posted";
        const row = el("div", "item au-cal-list-row" + (isPosted ? " cal-chip-posted-locked" : ""));
        row.dataset.postId = String(p.id);

        const dateCol = el("div", "au-list-when");
        dateCol.append(
          el("strong", "", p.date || "Undated"),
          el("span", "meta-text", p.time || "No time")
        );

        const mainCol = el("div", "main");
        const topMeta = el("div", "au-list-top");
        topMeta.append(
          el("span", "fwmed", `${p.platform}${p.account ? " — " + p.account : ""}`),
          buildPostBadges(p)
        );
        const caption = hooks()?.effectiveVariant?.(p) || p.text || "";
        const textEl = el("div", "desc", caption.length > 160 ? caption.slice(0, 160) + "…" : caption);
        mainCol.append(topMeta, textEl);

        const acts = el("div", "acts");
        const openBtn = el("button", "ghost small", "Open");
        openBtn.type = "button";
        openBtn.addEventListener("click", () => hooks()?.openCalPost?.(p.id));

        const reschedBtn = el("button", "ghost small", isPosted ? "Locked" : "Reschedule");
        reschedBtn.type = "button";
        if (isPosted) {
          reschedBtn.setAttribute("aria-disabled", "true");
          reschedBtn.title = "Published posts cannot be rescheduled";
        }
        reschedBtn.addEventListener("click", () => openQuickRescheduleModal(p, reschedBtn));

        acts.append(openBtn, reschedBtn);
        row.append(dateCol, mainCol, acts);
        listWrap.appendChild(row);
      }
    }
    frag.appendChild(listWrap);
    panel.replaceChildren(frag);
  }

  // ---------- 4. Mount & Initialization ----------

  function mountCalendarExtensions() {
    const calSec = document.getElementById("s-calendar");
    const monthBtn = document.getElementById("cal-view-month");
    const weekBtn = document.getElementById("cal-view-week");
    const calGrid = document.getElementById("cal");
    if (!calSec || !monthBtn || !weekBtn || !calGrid) return;

    // 1. Add Day | List view buttons strictly alongside Month | Week inside existing view group
    const viewGroup = monthBtn.parentElement;
    if (viewGroup && !document.getElementById("cal-view-day")) {
      const dayBtn = el("button", "chipbtn", "Day");
      dayBtn.type = "button";
      dayBtn.id = "cal-view-day";
      dayBtn.setAttribute("aria-pressed", "false");
      dayBtn.addEventListener("click", () => setExtendedView("day"));

      const listBtn = el("button", "chipbtn", "List");
      listBtn.type = "button";
      listBtn.id = "cal-view-list";
      listBtn.setAttribute("aria-pressed", "false");
      listBtn.addEventListener("click", () => setExtendedView("list"));

      viewGroup.append(dayBtn, listBtn);

      monthBtn.addEventListener("click", () => setExtendedView(""));
      weekBtn.addEventListener("click", () => setExtendedView(""));
    }

    // 2. Add Client Group filter dropdown next to #cal-workspace
    const wsSel = document.getElementById("cal-workspace");
    if (wsSel && !document.getElementById("au-cal-client-filter")) {
      const clientSel = el("select");
      clientSel.id = "au-cal-client-filter";
      clientSel.setAttribute("aria-label", "Filter calendar by client group");
      clientSel.appendChild(new Option("All clients", ""));
      clientSel.addEventListener("change", () => setActiveCustomerId(clientSel.value));
      wsSel.after(clientSel);
      wsSel.addEventListener("change", () => {
        if (extView === "day") renderDayView();
        if (extView === "list") renderListView();
      });
    }

    // 3. Intercept Prev / Today / Next ONLY while Day view is active (Month/Week remain 100% untouched)
    const prevBtn = document.getElementById("cal-prev");
    const nowBtn = document.getElementById("cal-now");
    const nextBtn = document.getElementById("cal-next");
    const bindDayNav = (btn, delta) => {
      if (!btn || btn.dataset.auDayNav === "1") return;
      btn.dataset.auDayNav = "1";
      btn.addEventListener(
        "click",
        (e) => {
          if (extView !== "day") return;
          e.preventDefault();
          e.stopImmediatePropagation();
          if (delta === 0) {
            dayAnchor = todayDate();
          } else {
            const addDays = hooks()?.addDaysISO;
            const cur = currentDayDate();
            const moved = addDays ? addDays(cur, delta) : cur;
            if (moved) dayAnchor = moved;
          }
          renderDayView();
        },
        true
      );
    };
    bindDayNav(prevBtn, -1);
    bindDayNav(nowBtn, 0);
    bindDayNav(nextBtn, 1);

    // 4. Mount additive Day & List sibling panels right after #cal
    if (!document.getElementById("cal-day-panel")) {
      const dayPanel = el("section", "panel au-cal-panel");
      dayPanel.id = "cal-day-panel";
      dayPanel.setAttribute("aria-label", "Calendar day view");
      dayPanel.hidden = true;

      const listPanel = el("section", "panel au-cal-panel");
      listPanel.id = "cal-list-panel";
      listPanel.setAttribute("aria-label", "Calendar list view");
      listPanel.hidden = true;

      calGrid.after(dayPanel, listPanel);
    }

    // 5. Observe native #cal mutations to decorate Team drag-drop & posted locks cleanly
    bindCalendarDragSafeguards();
    if (typeof MutationObserver === "function") {
      new MutationObserver(() => {
        if (calMutationGuard) return;
        enhanceNativeCalendarDrag();
        if (extView === "day") renderDayView();
        if (extView === "list") renderListView();
      }).observe(calGrid, { childList: true });
    }
    enhanceNativeCalendarDrag();
  }

  function mountClientGroupsUI() {
    const sidebar = document.querySelector("aside.app-sidebar");
    const sidefoot = sidebar?.querySelector(".sidefoot");
    if (sidebar && !document.getElementById("au-client-sidebar")) {
      const wrap = el("div", "au-client-sidebar");
      wrap.id = "au-client-sidebar";
      if (sidefoot) sidefoot.before(wrap);
      else sidebar.appendChild(wrap);
    }

    // Queue active client filter banner
    const postsList = document.getElementById("posts");
    if (postsList && !document.getElementById("au-queue-client-banner")) {
      const banner = el("div", "dc-notice au-queue-client-banner");
      banner.id = "au-queue-client-banner";
      banner.setAttribute("role", "status");
      banner.hidden = true;
      postsList.before(banner);

      if (typeof MutationObserver === "function") {
        new MutationObserver(() => applyClientFiltersToDom()).observe(postsList, { childList: true });
      }
    }

    renderClientGroupsSidebar();
    renderCalendarClientFilter();
  }

  function boot() {
    if (mounted) return;
    if (!document.getElementById("s-calendar")) return;
    mounted = true;
    mountCalendarExtensions();
    mountClientGroupsUI();
    void loadCustomers();
  }

  window.OmniAutomationsUI = Object.freeze({
    init: boot,
    loadCustomers,
    getCustomers: () => customers.map((c) => ({ ...c })),
    getActiveCustomerId: () => activeCustomerId,
    setActiveCustomerId,
    openClientGroupsModal,
    setCalendarView: setExtendedView,
    getCalendarView: () => extView || hooks()?.getCalendarState?.()?.calView || "month",
    reschedulePost,
    refreshViews: () => {
      enhanceNativeCalendarDrag();
      applyClientFiltersToDom();
      if (extView === "day") renderDayView();
      if (extView === "list") renderListView();
    },
  });

  if (typeof window !== "undefined") {
    window.addEventListener("omni:app-hooks-ready", boot);
  }
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", boot, { once: true });
    } else {
      boot();
    }
  }
})();
