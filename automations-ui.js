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

  // Restore only the List layout, not the previous client's scope or query.
  const CAL_LIST_VISIT = "omni-calendar-list-view";
  function shouldRestoreListView() {
    try { return sessionStorage.getItem(CAL_LIST_VISIT) === "list"; }
    catch { return false; }
  }
  function rememberListView(active) {
    try {
      if (active) sessionStorage.setItem(CAL_LIST_VISIT, "list");
      else sessionStorage.removeItem(CAL_LIST_VISIT);
    } catch { /* layout still works when session storage is unavailable */ }
  }

  let mounted = false;
  let extView = ""; // "" (native Month/Week) | "day" | "list"
  let dayAnchor = "";
  let listSort = "date_asc"; // date_asc | date_desc | platform | status | client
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

  function replacementListAction(previous) {
    const id = previous?.closest(".au-cal-list-row")?.dataset.postId;
    const action = previous?.dataset.calendarListAction;
    if (!id || !action || extView !== "list") return null;
    const panel = document.querySelector("#s-calendar.active #cal-list-panel:not([hidden])");
    const row = Array.from(panel?.querySelectorAll(".au-cal-list-row") || []).find(node => node.dataset.postId === id);
    return row?.querySelector(action === "reschedule" ? '[data-calendar-list-action="reschedule"]' : '[data-calendar-list-action="open"]')
      || panel?.querySelector('input[type="search"]') || null;
  }

  function closeModal() {
    if (!activeModal) return;
    const dlg = activeModal;
    if (dlg.open) dlg.close();
    dlg.remove();
    activeModal = null;
    if (activeModalOpener && typeof activeModalOpener.focus === "function" && activeModalOpener.isConnected) {
      activeModalOpener.focus();
    } else {
      replacementListAction(activeModalOpener)?.focus();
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

  let clientGroupScope = null;
  let clientGroupPhase = "loading";
  let clientGroupRequest = 0;

  function groupScope() {
    return isSignedIn()
      ? JSON.stringify([hooks()?.getSessionEpoch?.(), hooks()?.getBackend?.()?.url, activeWorkspaceId()])
      : "local";
  }

  function paintClientGroupState(selectionChanged = false) {
    renderClientGroupsSidebar();
    renderCalendarClientFilter();
    hooks()?.refreshClientPlanner?.(selectionChanged);
    window.dispatchEvent(new CustomEvent("omni:customers-changed"));
  }

  async function loadCustomers(force = false) {
    const scope = groupScope();
    if (scope === clientGroupScope && !force) return customers;
    const changed = scope !== clientGroupScope;
    clientGroupScope = scope;
    const request = ++clientGroupRequest;
    const own = () => request === clientGroupRequest && scope === groupScope();
    const hadFilter = changed && Boolean(activeCustomerId);
    if (changed) {
      customers = [];
      activeCustomerId = "";
      if (activeModal?.dataset.clientGroups) closeModal();
    }
    if (!isSignedIn()) {
      const local = safeLocalRead(CUSTOMERS_LOCAL_KEY, []);
      customers = (Array.isArray(local) ? local : []).map(normalizeCustomer)
        .filter((c) => c && !c.workspace_id);
      clientGroupPhase = "ready";
      paintClientGroupState(hadFilter);
      return customers;
    }

    const workspace = activeWorkspaceId();
    clientGroupPhase = "loading";
    paintClientGroupState(hadFilter);
    if (!workspace) return [];
    try {
      const res = await hooks().beFetch("/api/customers" + wsQuery(), { quietRead: true, cache: "no-store" });
      if (!own()) return [];
      if (String(res?.workspace_id) !== String(workspace) || !Array.isArray(res.customers)) throw new Error();
      customers = res.customers.map(normalizeCustomer).filter((c) => c && String(c.workspace_id) === String(workspace));
      clientGroupPhase = "ready";
    } catch {
      if (!own()) return [];
      customers = [];
      clientGroupPhase = "error";
    }
    const cleared = activeCustomerId && !customers.some((c) => c.id === activeCustomerId);
    if (cleared) activeCustomerId = "";
    paintClientGroupState(Boolean(cleared));
    return customers;
  }

  function setActiveCustomerId(id) {
    const next = customers.some((customer) => customer.id === String(id)) ? String(id) : "";
    const changed = activeCustomerId !== next;
    activeCustomerId = next;
    renderClientGroupsSidebar();
    renderCalendarClientFilter();
    if (changed) {
      hooks()?.replaceDatedClientFilter?.(snapshotClientFilter());
      hooks()?.refreshClientPlanner?.(true);
    }
    window.dispatchEvent(new CustomEvent("omni:customer-filter-changed", { detail: { customerId: activeCustomerId } }));
  }

  function matchesClientGroup(post, groupId = activeCustomerId) {
    if (!groupId) return true;
    const group = customerById(groupId);
    if (!group || !post || String(post.workspace_id || "") !== String(group.workspace_id || "")) return false;
    const explicit = String(post.customer_id || "");
    if (explicit) return explicit === groupId;
    const account = String(post.account || "").trim().toLowerCase().replace(/^@+/, "");
    const postSlug = cc()?.resolveSlug?.(post.platform);
    if (!account || !postSlug) return false;
    const matching = (cc()?.getDirectConnections?.() || []).filter((c) =>
      c.status !== "disconnected" &&
      String(c.workspace_id || "") === String(post.workspace_id || "") &&
      cc()?.resolveSlug?.(c.platform) === postSlug &&
      String(c.handle || "").trim().toLowerCase().replace(/^@+/, "") === account
    );
    return matching.length === 1 && String(matching[0].customer_id || "") === groupId;
  }

  function matchesCalendarFilters(post) {
    return Boolean(post && hooks()?.calendarPostVisible?.(post));
  }

  function renderClientGroupsSidebar() {
    const host = document.getElementById("au-client-sidebar");
    if (!host) return;

    const frag = document.createDocumentFragment();
    const details = el("details", "au-client-details");
    details.open = clientGroupPhase === "error" || Boolean(activeCustomerId || customers.length > 0);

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
    if (clientGroupPhase !== "ready") {
      const status = el("p", "meta-text", clientGroupPhase === "error"
        ? "Could not load client groups for this workspace. Open Calendar to retry." : "Loading workspace client groups…");
      status.setAttribute("role", "status");
      body.appendChild(status);
    }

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
    if (clientGroupPhase === "ready") body.appendChild(manageBtn);

    details.appendChild(body);
    frag.appendChild(details);
    host.replaceChildren(frag);
  }

  function openClientGroupsModal(opener) {
    if (clientGroupPhase !== "ready") return;
    const scope = groupScope();
    let dialog;
    const validScope = () => activeModal === dialog && scope === groupScope() && scope === clientGroupScope;
    openModal(
      "Agency client groups",
      "Organize channels and scheduled posts by client brand or workspace group.",
      (body) => {
        dialog = activeModal;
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
                  if (!validScope()) return;
                  if (isSignedIn() && hooks()?.beFetch) {
                    await hooks().beFetch("/api/customers/" + encodeURIComponent(cust.id), { method: "DELETE" });
                  }
                  if (!validScope()) return;
                  customers = customers.filter((c) => c.id !== cust.id);
                  if (scope === "local") safeLocalWrite(CUSTOMERS_LOCAL_KEY, customers);
                  const cleared = activeCustomerId === cust.id;
                  if (cleared) activeCustomerId = "";
                  renderClientGroupsSidebar();
                  renderCalendarClientFilter();
                  hooks()?.refreshClientPlanner?.(cleared);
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
            if (!validScope()) return;
            const ws = activeWorkspaceId();
            if (editingId) {
              let updated;
              if (isSignedIn() && hooks()?.beFetch) {
                const res = await hooks().beFetch("/api/customers/" + encodeURIComponent(editingId), {
                  method: "PATCH",
                  body: JSON.stringify({ name, color, notes }),
                });
                if (!validScope()) return;
                updated = normalizeCustomer(res?.customer);
              } else {
                updated = normalizeCustomer({ id: editingId, name, color, notes });
              }
              if (!updated || String(updated.workspace_id || "") !== String(ws || "")) {
                throw new Error("The updated client group could not be confirmed. Reopen the manager to check.");
              }
              customers = customers.map((c) => (c.id === editingId ? updated : c));
              if (scope === "local") safeLocalWrite(CUSTOMERS_LOCAL_KEY, customers);
              notify(`Updated client group "${updated.name}".`);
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
                if (!validScope()) return;
                created = normalizeCustomer(res?.customer);
              } else {
                created = normalizeCustomer({ id: genId("cust_"), name, color, notes });
              }
              if (!created || String(created.workspace_id || "") !== String(ws || "")) {
                throw new Error("The new client group could not be confirmed. Reopen the manager to check.");
              }
              customers = [...customers.filter((c) => c.id !== created.id), created];
              if (scope === "local") safeLocalWrite(CUSTOMERS_LOCAL_KEY, customers);
              notify(`Created client group "${created.name}".`);
            }
            nameInp.value = "";
            notesInp.value = "";
            renderClientGroupsSidebar();
            renderCalendarClientFilter();
            hooks()?.refreshClientPlanner?.();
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
    if (activeModal) activeModal.dataset.clientGroups = "true";
  }

  function clientWorkspaceMatches(group, workspace) {
    return !workspace || (group.workspace_id ? String(group.workspace_id) : "personal") === workspace;
  }

  function clientGroupForWorkspace(workspace = "") {
    const group = customerById(activeCustomerId);
    return group && clientWorkspaceMatches(group, workspace) ? group.id : "";
  }

  function renderCalendarClientFilter() {
    const sel = document.getElementById("au-cal-client-filter");
    if (sel) {
      const workspace = document.getElementById("cal-workspace")?.value || "";
      const groups = customers.filter((group) => clientWorkspaceMatches(group, workspace));
      const localScope = !isSignedIn() ? "personal" : String(activeWorkspaceId() || "");
      const incompatible = Boolean(workspace && workspace !== localScope);
      const label = incompatible ? "Client filter unavailable in this workspace"
        : clientGroupPhase === "error" ? "Client groups unavailable"
        : clientGroupPhase === "loading" ? "Loading client groups…" : "All clients";
      const items = [["", label], ...groups.map((c) => [c.id, `Client: ${c.name}`])];
      const key = JSON.stringify(items);
      if (sel.dataset.clients !== key) {
        sel.dataset.clients = key;
        sel.replaceChildren(...items.map(([id, name]) => new Option(name, id)));
      }
      sel.value = clientGroupForWorkspace(workspace);
      sel.disabled = incompatible || clientGroupPhase !== "ready";
      let retry = document.getElementById("au-cal-client-retry");
      if (!retry) {
        retry = el("button", "ghost small", "Retry client groups");
        retry.id = "au-cal-client-retry";
        retry.type = "button";
        retry.addEventListener("click", () => { void loadCustomers(true); });
        sel.after(retry);
      }
      retry.hidden = incompatible || clientGroupPhase !== "error";
    }
  }

  function clientHistoryOwner() {
    const backend = hooks()?.getBackend?.();
    return isSignedIn() ? JSON.stringify([backend.url, backend.email]) : "local";
  }

  function snapshotClientFilter() {
    const group = customerById(activeCustomerId);
    return group ? { id: group.id, owner: clientHistoryOwner(), workspace: String(group.workspace_id || "") } : null;
  }

  function resolveClientFilter(saved, workspace) {
    const mode = saved.workspace || "personal";
    if (saved.owner !== clientHistoryOwner()) return { state: "unavailable" };
    if (workspace && workspace !== mode) return { state: "paused" };
    if (isSignedIn() && activeWorkspaceId() && String(activeWorkspaceId()) !== saved.workspace)
      return { state: "unavailable" };
    if (clientGroupPhase === "loading") return { state: "loading" };
    if (clientGroupPhase === "error") return { state: "error" };
    const group = customerById(saved.id);
    return clientGroupPhase === "ready" && group && String(group.workspace_id || "") === saved.workspace
      ? { id: group.id } : { state: "unavailable" };
  }

  function renderQueueClientBanner(workspace = "", dated = null) {
    const queueBanner = document.getElementById("au-queue-client-banner");
    if (queueBanner) {
      const exact = document.getElementById("s-queue")?.classList.contains("queue-focused-post");
      const activeCust = exact ? null : customerById(dated ? dated.id : clientGroupForWorkspace(workspace));
      const state = exact ? "" : dated ? dated.state || "" : activeCustomerId && !activeCust ? "paused" : "";
      const key = activeCust ? JSON.stringify([activeCust.id, activeCust.name, activeCust.colorKey, Boolean(dated)]) : state;
      if (queueBanner.dataset.clientKey === key) return;
      queueBanner.dataset.clientKey = key;
      queueBanner.hidden = !activeCust && !state;
      if (activeCust) {
        const frag = document.createDocumentFragment();
        const dot = el("span", "au-color-dot");
        dot.dataset.tagColor = activeCust.colorKey;
        dot.setAttribute("aria-hidden", "true");
        const msg = el("span", "", `Filtered by client group: ${activeCust.name}`);
        const clr = el("button", "ghost small", "Clear client filter");
        clr.type = "button";
        clr.addEventListener("click", () => dated ? hooks()?.clearDatedClientFilter?.() : setActiveCustomerId(""));
        frag.append(dot, msg, clr);
        queueBanner.replaceChildren(frag);
      } else if (state === "paused") {
        queueBanner.replaceChildren(el("span", "", "The client filter is not applied to this workspace."));
      } else if (state) {
        const msg = el("span", "", state === "loading" ? "Checking the client filter for this date."
          : state === "error" ? "Could not check the client filter. Try again or clear it."
            : "This client filter is no longer available. Clear it to see other posts on this date.");
        const clr = el("button", "ghost small", "Clear client filter");
        clr.type = "button";
        clr.addEventListener("click", () => hooks()?.clearDatedClientFilter?.());
        if (state === "error") {
          const retry = el("button", "ghost small", "Retry client filter");
          retry.type = "button";
          retry.addEventListener("click", () => { void loadCustomers(true); });
          queueBanner.replaceChildren(msg, retry, clr);
        } else queueBanner.replaceChildren(msg, clr);
      } else {
        queueBanner.replaceChildren();
      }
    }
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
    const calSection = document.getElementById("s-calendar");
    if (calSection) calSection.dataset.calMode = extView;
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
    rememberListView(extView === "list");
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
      titleEl.textContent = "Search, sort and reschedule posts across dates.";
    }

    const allPosts = (hooks()?.getPosts?.() || []).filter((p) => matchesCalendarFilters(p));
    const q = listSearch.trim().toLowerCase();
    const filtered = allPosts.filter((p) => {
      if (q) {
        const hay = [p.platform, p.account, p.text, hooks()?.effectiveVariant?.(p), p.date, customerById(p.customer_id)?.name || ""]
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

    // The toolbar stays mounted. Updating results must not lose the input
    // caret, reopen a select or reset the user's filters.
    let controls = panel.querySelector(".au-list-controls");
    if (!controls) {
      controls = el("div", "au-list-controls");
      const searchInp = el("input");
      searchInp.type = "search";
      searchInp.placeholder = "Search posts";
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

      const countSpan = el("span", "meta-text au-list-count");
      countSpan.setAttribute("role","status");
      controls.append(searchInp, sortSel, countSpan);
      panel.appendChild(controls);
    }
    controls.querySelector(".au-list-count").textContent = sorted.length + (sorted.length === 1 ? " post" : " posts");

    // Compact sortable list table/rows
    const listWrap = el("div", "list au-cal-list");
    if (!sorted.length) {
      const empty = el("div", "empty");
      empty.append(
        el("strong", "", allPosts.length ? "No matching posts" : "No posts yet"),
        el("p", "sub", allPosts.length ? "Try a different search or filter." : "Create a post or change the workspace or client filter.")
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
        openBtn.dataset.calendarListAction = "open";
        openBtn.addEventListener("click", () => hooks()?.openCalPost?.(p.id));

        const reschedBtn = el("button", "ghost small", isPosted ? "Locked" : "Reschedule");
        reschedBtn.type = "button";
        reschedBtn.dataset.calendarListAction = "reschedule";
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
    const previousList = panel.querySelector(".au-cal-list");
    const focused = document.activeElement;
    const wasFocused = previousList?.contains(focused);
    previousList?.remove();
    panel.appendChild(listWrap);
    if (wasFocused) replacementListAction(focused)?.focus();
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

    }

    renderClientGroupsSidebar();
    renderCalendarClientFilter();
  }

  // ---------- 5. Phase 2 Automations Tabs in #s-campaigns (RSS Feeds, Webhooks, Shortlinks) ----------

  const WEBHOOK_EVENTS = Object.freeze([
    { id: "post.published", label: "post.published", defaultOn: true },
    { id: "post.failed", label: "post.failed", defaultOn: true },
    { id: "post.review_requested", label: "post.review_requested", defaultOn: true },
    { id: "post.approved", label: "post.approved", defaultOn: true },
    { id: "rss.item_imported", label: "rss.item_imported", defaultOn: false },
    { id: "agent.trust_alert", label: "agent.trust_alert", defaultOn: true },
  ]);

  const SHORTLINK_PROVIDERS = Object.freeze([
    { id: "local", label: "Local /r/ ($0 self-hosted)" },
    { id: "dub", label: "Dub (BYOK)" },
    { id: "shortio", label: "Short.io (BYOK)" },
    { id: "kutt", label: "Kutt (BYOK)" },
    { id: "linkdrip", label: "LinkDrip (BYOK)" },
  ]);

  const DEFAULT_RSS_TEMPLATE = "{{title}}\n\n{{summary}}\n\n{{link}}";

  let activeAutoTab = ""; // "" (native Campaigns tab) | "rss" | "webhooks" | "shortlinks"
  let rssFeeds = [];
  let rssPollFeedback = new Map(); // feedId -> { ok, text }
  let editingRssId = "";
  let webhooks = [];
  let webhookDeliveriesById = new Map(); // webhookId -> deliveries[]
  let webhookTestFeedback = new Map(); // webhookId -> { ok, text }
  let pendingWebhookSecret = null; // { name, secret, warning } — memory only, NEVER browser storage
  let editingWebhookId = "";
  let shortLinks = [];
  let shortLinkStatsById = new Map(); // linkId -> { clicks_count, recent_clicks }
  let campAutoObserver = null;

  function formatAutoDate(iso) {
    if (!iso) return "—";
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return String(iso);
      return d.toLocaleString("en", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" });
    } catch {
      return String(iso);
    }
  }

  function copyAutoText(text, btn, okMsg) {
    const done = () => {
      if (btn) {
        const orig = btn.dataset.origLabel || btn.textContent;
        btn.dataset.origLabel = orig;
        btn.textContent = "Copied";
        setTimeout(() => {
          if (btn.isConnected) btn.textContent = orig;
        }, 1600);
      }
      notify(okMsg || "Copied.");
    };
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      navigator.clipboard.writeText(String(text || "")).then(done).catch(() => notify("Could not copy to clipboard."));
    } else {
      notify("Clipboard unavailable.");
    }
  }

  function renderSignInPrompt(container, message) {
    const notice = el("div", "dc-notice");
    notice.appendChild(el("span", "", message));
    const btn = el("button", "btn small", "Open Settings sign-in");
    btn.type = "button";
    btn.addEventListener("click", () => hooks()?.openSettings?.(true));
    notice.appendChild(btn);
    container.replaceChildren(notice);
  }

  function setAutoBusy(busy) {
    const root = document.getElementById("auto-hub-root") || document.getElementById("s-campaigns");
    if (!root) return;
    if (busy) root.setAttribute("aria-busy", "true");
    else root.removeAttribute("aria-busy");
  }

  function setAutoAlert(msg) {
    const root = document.getElementById("auto-hub-root") || document.getElementById("camp-pane-ads");
    if (!root) return;
    let alertEl = root.querySelector("#auto-hub-alert");
    const text = String(msg || "").trim();
    if (!text) {
      alertEl?.remove();
      return;
    }
    if (!alertEl) {
      alertEl = el("div", "mod-notice");
      alertEl.id = "auto-hub-alert";
      alertEl.setAttribute("role", "alert");
      root.prepend(alertEl);
    }
    alertEl.textContent = text;
  }

  async function loadRssFeeds() {
    if (!isSignedIn() || !hooks()?.beFetch) {
      rssFeeds = [];
      setAutoAlert("");
      if (activeAutoTab === "rss") renderRssPane();
      return [];
    }
    setAutoBusy(true);
    setAutoAlert("");
    try {
      const res = await hooks().beFetch("/api/rss-feeds" + wsQuery());
      rssFeeds = Array.isArray(res?.feeds) ? res.feeds : [];
    } catch {
      rssFeeds = [];
      setAutoAlert("Couldn't load RSS feeds from the server. Check your connection and retry.");
    } finally {
      setAutoBusy(false);
    }
    if (activeAutoTab === "rss") renderRssPane();
    return rssFeeds;
  }

  async function loadWebhooks() {
    if (!isSignedIn() || !hooks()?.beFetch) {
      webhooks = [];
      setAutoAlert("");
      if (activeAutoTab === "webhooks") renderWebhooksPane();
      return [];
    }
    setAutoBusy(true);
    setAutoAlert("");
    try {
      const res = await hooks().beFetch("/api/webhooks" + wsQuery());
      webhooks = Array.isArray(res?.webhooks) ? res.webhooks : [];
      for (const wh of webhooks) {
        if (Array.isArray(wh.recent_deliveries)) {
          webhookDeliveriesById.set(String(wh.id), wh.recent_deliveries);
        }
      }
    } catch {
      webhooks = [];
      setAutoAlert("Couldn't load outbound webhooks from the server. Check your connection and retry.");
    } finally {
      setAutoBusy(false);
    }
    if (activeAutoTab === "webhooks") renderWebhooksPane();
    return webhooks;
  }

  async function loadWebhookDeliveries(webhookId) {
    if (!isSignedIn() || !hooks()?.beFetch || !webhookId) return [];
    try {
      const res = await hooks().beFetch("/api/webhooks/" + encodeURIComponent(String(webhookId)) + "/deliveries" + wsQuery());
      const rows = Array.isArray(res?.deliveries) ? res.deliveries : [];
      webhookDeliveriesById.set(String(webhookId), rows);
      if (activeAutoTab === "webhooks") renderWebhooksPane();
      return rows;
    } catch {
      return [];
    }
  }

  async function loadShortLinks() {
    if (!isSignedIn() || !hooks()?.beFetch) {
      shortLinks = [];
      if (activeAutoTab === "shortlinks") renderShortLinksPane();
      return [];
    }
    try {
      const res = await hooks().beFetch("/api/short-links" + wsQuery());
      shortLinks = Array.isArray(res?.short_links) ? res.short_links : [];
    } catch {
      shortLinks = [];
    }
    if (activeAutoTab === "shortlinks") renderShortLinksPane();
    return shortLinks;
  }

  async function loadShortLinkStats(linkId) {
    if (!isSignedIn() || !hooks()?.beFetch || !linkId) return null;
    try {
      const res = await hooks().beFetch("/api/short-links/" + encodeURIComponent(String(linkId)) + "/stats" + wsQuery());
      const stats = {
        clicks_count: Number(res?.clicks_count ?? res?.short_link?.clicks_count ?? 0) || 0,
        recent_clicks: Array.isArray(res?.recent_clicks) ? res.recent_clicks : [],
      };
      shortLinkStatsById.set(String(linkId), stats);
      if (activeAutoTab === "shortlinks") renderShortLinksPane();
      return stats;
    } catch (err) {
      notify("Could not load click stats: " + (err?.message || "Server error."));
      return null;
    }
  }

  function renderRssPane() {
    const pane = document.getElementById("au-pane-rss");
    if (!pane) return;
    if (!isSignedIn()) {
      renderSignInPrompt(pane, "Sign in to your workspace server in Settings to configure SSRF-safe RSS & Atom auto-post feeds.");
      return;
    }

    const frag = document.createDocumentFragment();
    const editingFeed = editingRssId ? rssFeeds.find((f) => String(f.id) === String(editingRssId)) || null : null;

    // Create / Edit RSS Feed Card
    const formCard = el("div", "mod-card au-auto-card");
    const fHead = el("div", "mod-card-head");
    const fLeft = el("div");
    fLeft.append(
      el("h2", "", editingFeed ? `Edit RSS Feed: ${editingFeed.name}` : "RSS & Atom Auto-Post Feeds (PZ-056)"),
      el("p", "hintline", "Polls public HTTPS RSS 2.0 / Atom feeds hourly (SSRF-blocked, XXE-hardened) and imports new items as Draft or Review posts on the next open channel slot.")
    );
    const refBtn = el("button", "ghost small", "Refresh feeds");
    refBtn.type = "button";
    refBtn.addEventListener("click", () => void loadRssFeeds());
    fHead.append(fLeft, refBtn);

    const form = el("form", "ah-form");
    form.noValidate = true;

    const g1 = el("div", "mod-form-grid");
    const nameF = el("div", "field");
    const nameL = el("label", "flabel", "Feed name");
    nameL.htmlFor = "au-rss-name";
    const nameInp = el("input");
    nameInp.id = "au-rss-name";
    nameInp.required = true;
    nameInp.maxLength = 100;
    nameInp.placeholder = "e.g. Engineering Blog";
    nameInp.value = editingFeed?.name || "";
    nameF.append(nameL, nameInp);

    const urlF = el("div", "field");
    const urlL = el("label", "flabel", "Feed URL (HTTPS RSS/Atom)");
    urlL.htmlFor = "au-rss-url";
    const urlInp = el("input");
    urlInp.id = "au-rss-url";
    urlInp.type = "url";
    urlInp.required = true;
    urlInp.placeholder = "https://example.com/feed.xml";
    urlInp.value = editingFeed?.url || "";
    urlF.append(urlL, urlInp);

    const statusF = el("div", "field");
    const statusL = el("label", "flabel", "Imported post status (HITL safe)");
    statusL.htmlFor = "au-rss-status";
    const statusSel = el("select");
    statusSel.id = "au-rss-status";
    statusSel.appendChild(new Option("Draft (safest default)", "draft"));
    statusSel.appendChild(new Option("In review (HITL approval)", "review"));
    statusSel.value = editingFeed?.target_status || "draft";
    statusF.append(statusL, statusSel);

    const modeF = el("div", "field");
    const modeL = el("label", "flabel", "Formatting mode");
    modeL.htmlFor = "au-rss-mode";
    const modeSel = el("select");
    modeSel.id = "au-rss-mode";
    modeSel.appendChild(new Option("Template (deterministic $0)", "template"));
    modeSel.appendChild(new Option("AI Rewrite (opt-in)", "ai_rewrite"));
    modeSel.value = editingFeed?.mode || "template";
    modeF.append(modeL, modeSel);

    const intF = el("div", "field");
    const intL = el("label", "flabel", "Poll interval (minutes)");
    intL.htmlFor = "au-rss-interval";
    const intInp = el("input");
    intInp.id = "au-rss-interval";
    intInp.type = "number";
    intInp.min = "15";
    intInp.max = "1440";
    intInp.value = String(editingFeed?.poll_interval_minutes || 60);
    intF.append(intL, intInp);

    g1.append(nameF, urlF, statusF, modeF, intF);

    const chanF = el("div", "field");
    const chanL = el("label", "flabel", "Target channels (comma-separated, e.g. bluesky, mastodon, linkedin_profile)");
    chanL.htmlFor = "au-rss-channels";
    const chanInp = el("input");
    chanInp.id = "au-rss-channels";
    chanInp.placeholder = "bluesky, mastodon";
    const initChans = Array.isArray(editingFeed?.channel_keys) ? editingFeed.channel_keys : [];
    chanInp.value = initChans.join(", ");
    chanF.append(chanL, chanInp);

    const tplF = el("div", "field");
    const tplL = el("label", "flabel", "Post template ({{title}}, {{summary}}, {{link}})");
    tplL.htmlFor = "au-rss-template";
    const tplTa = el("textarea");
    tplTa.id = "au-rss-template";
    tplTa.rows = 3;
    tplTa.value = editingFeed?.template || DEFAULT_RSS_TEMPLATE;
    tplF.append(tplL, tplTa);

    const enabledLbl = el("label", "dc-check");
    const enabledCb = el("input");
    enabledCb.type = "checkbox";
    enabledCb.checked = editingFeed ? Boolean(editingFeed.enabled) : true;
    enabledLbl.append(enabledCb, el("span", "", "Enable automatic hourly polling"));

    const errEl = el("p", "field-error");
    errEl.setAttribute("role", "alert");

    const btnRow = el("div", "row");
    const saveBtn = el("button", "btn small", editingFeed ? "Update RSS feed" : "Add RSS feed");
    saveBtn.type = "submit";
    btnRow.appendChild(saveBtn);
    if (editingFeed) {
      const cancelBtn = el("button", "ghost small", "Cancel edit");
      cancelBtn.type = "button";
      cancelBtn.addEventListener("click", () => {
        editingRssId = "";
        renderRssPane();
      });
      btnRow.appendChild(cancelBtn);
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      errEl.textContent = "";
      const name = cleanStr(nameInp.value, 100);
      const url = cleanStr(urlInp.value, 500);
      if (!name) {
        errEl.textContent = "Enter a feed name.";
        nameInp.focus();
        return;
      }
      if (!/^https:\/\//i.test(url)) {
        errEl.textContent = "Enter a valid public https:// RSS or Atom feed URL.";
        urlInp.focus();
        return;
      }
      const channelKeys = cleanStr(chanInp.value, 300)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const payload = {
        ...(activeWorkspaceId() ? { workspace_id: activeWorkspaceId() } : {}),
        name,
        url,
        channel_keys: channelKeys.length ? channelKeys : ["bluesky"],
        mode: modeSel.value,
        template: tplTa.value.trim() || DEFAULT_RSS_TEMPLATE,
        target_status: statusSel.value,
        poll_interval_minutes: Math.max(15, Math.min(1440, Number(intInp.value) || 60)),
        enabled: enabledCb.checked,
      };
      saveBtn.disabled = true;
      try {
        if (editingFeed) {
          await hooks().beFetch("/api/rss-feeds/" + encodeURIComponent(String(editingFeed.id)) + wsQuery(), {
            method: "PATCH",
            body: JSON.stringify(payload),
          });
          editingRssId = "";
          notify(`Updated RSS feed "${name}".`);
        } else {
          await hooks().beFetch("/api/rss-feeds", {
            method: "POST",
            body: JSON.stringify(payload),
          });
          notify(`Added RSS feed "${name}".`);
        }
        await loadRssFeeds();
      } catch (err) {
        errEl.textContent = err?.message || "Could not save RSS feed.";
      } finally {
        if (saveBtn.isConnected) saveBtn.disabled = false;
      }
    });

    form.append(g1, chanF, tplF, enabledLbl, errEl, btnRow);
    formCard.append(fHead, form);
    frag.appendChild(formCard);

    // Feeds list
    const listCard = el("div", "mod-card au-auto-card mt4");
    const lHead = el("div", "mod-card-head");
    lHead.append(
      el("h3", "", `Configured RSS Feeds (${rssFeeds.length})`),
      el("span", "meta-text", "Deduplicated via rss_seen_items; zero duplicate imports")
    );
    const listWrap = el("div", "list");
    if (!rssFeeds.length) {
      const empty = el("div", "empty");
      empty.append(
        el("strong", "", "No RSS feeds configured yet"),
        el("span", "", "Add an RSS or Atom feed above to turn new blog posts or newsletters into scheduled drafts automatically.")
      );
      listWrap.appendChild(empty);
    } else {
      for (const feed of rssFeeds) {
        const isEnabled = feed.enabled !== 0 && feed.enabled !== false;
        const row = el("div", "item");
        const main = el("div", "main");
        const top = el("div", "meta");
        top.append(
          el("strong", "", feed.name || "RSS Feed"),
          el("span", "mod-badge " + (isEnabled ? "ok" : "warn"), isEnabled ? "Active" : "Paused"),
          el("span", "mod-badge accent", `Status: ${feed.target_status || "draft"}`),
          el("span", "au-meta-pill", `Every ${feed.poll_interval_minutes || 60}m`)
        );
        if (Number.isFinite(Number(feed.seen_count))) {
          top.appendChild(el("span", "au-meta-pill", `${Number(feed.seen_count)} seen`));
        }
        const chans = Array.isArray(feed.channel_keys) ? feed.channel_keys : [];
        const metaDesc = el(
          "div",
          "desc",
          `${feed.url} · Channels: ${chans.length ? chans.join(", ") : "default"} · Last polled: ${formatAutoDate(feed.last_polled_at)}`
        );
        main.append(top, metaDesc);

        if (feed.last_error) {
          const errNote = el("p", "dc-status-msg", `Last error: ${feed.last_error}`);
          errNote.dataset.state = "err";
          main.appendChild(errNote);
        }
        const fb = rssPollFeedback.get(String(feed.id));
        if (fb) {
          const fbEl = el("p", "dc-status-msg", fb.text);
          fbEl.dataset.state = fb.ok ? "ok" : "err";
          main.appendChild(fbEl);
        }

        const acts = el("div", "acts");
        const pollBtn = el("button", "btn small", "Poll Now");
        pollBtn.type = "button";
        pollBtn.addEventListener("click", async () => {
          pollBtn.disabled = true;
          pollBtn.textContent = "Polling...";
          try {
            const res = await hooks().beFetch(
              "/api/rss-feeds/" + encodeURIComponent(String(feed.id)) + "/poll" + wsQuery(),
              { method: "POST", body: "{}" }
            );
            const imported = Number(res?.imported) || 0;
            const fetched = Number(res?.fetched) || 0;
            const skipped = Number(res?.skipped) || 0;
            const msg = res?.error
              ? `Poll finished with error: ${res.error}`
              : `Polled ${fetched} item${fetched === 1 ? "" : "s"}: imported ${imported}, skipped ${skipped} duplicate${skipped === 1 ? "" : "s"}.`;
            rssPollFeedback.set(String(feed.id), { ok: !res?.error, text: msg });
            notify(msg);
            if (imported > 0) {
              await hooks().reloadTeamPosts?.();
              hooks().renderPosts?.();
              hooks().renderCal?.();
            }
            await loadRssFeeds();
          } catch (err) {
            const msg = err?.message || "Poll failed.";
            rssPollFeedback.set(String(feed.id), { ok: false, text: msg });
            notify("RSS poll failed: " + msg);
            renderRssPane();
          } finally {
            if (pollBtn.isConnected) {
              pollBtn.disabled = false;
              pollBtn.textContent = "Poll Now";
            }
          }
        });

        const toggleBtn = el("button", "ghost small", isEnabled ? "Pause" : "Resume");
        toggleBtn.type = "button";
        toggleBtn.addEventListener("click", async () => {
          toggleBtn.disabled = true;
          try {
            await hooks().beFetch("/api/rss-feeds/" + encodeURIComponent(String(feed.id)) + wsQuery(), {
              method: "PATCH",
              body: JSON.stringify({ enabled: !isEnabled }),
            });
            notify(isEnabled ? `Paused feed "${feed.name}".` : `Resumed feed "${feed.name}".`);
            await loadRssFeeds();
          } catch (err) {
            notify("Could not update feed: " + (err?.message || "Server error."));
          } finally {
            if (toggleBtn.isConnected) toggleBtn.disabled = false;
          }
        });

        const editBtn = el("button", "ghost small", "Edit");
        editBtn.type = "button";
        editBtn.addEventListener("click", () => {
          editingRssId = String(feed.id);
          renderRssPane();
        });

        const delBtn = el("button", "ghost small danger-text", "Delete");
        delBtn.type = "button";
        delBtn.addEventListener("click", async () => {
          const ok = hooks()?.askConfirm
            ? await hooks().askConfirm(`Delete RSS feed "${feed.name}"? Existing imported posts will remain in your Queue.`, { safeDefault: true, okLabel: "Delete feed" })
            : true;
          if (!ok) return;
          delBtn.disabled = true;
          try {
            await hooks().beFetch("/api/rss-feeds/" + encodeURIComponent(String(feed.id)) + wsQuery(), { method: "DELETE" });
            rssPollFeedback.delete(String(feed.id));
            if (editingRssId === String(feed.id)) editingRssId = "";
            notify(`Deleted RSS feed "${feed.name}".`);
            await loadRssFeeds();
          } catch (err) {
            notify("Could not delete feed: " + (err?.message || "Server error."));
          } finally {
            if (delBtn.isConnected) delBtn.disabled = false;
          }
        });

        acts.append(pollBtn, toggleBtn, editBtn, delBtn);
        row.append(main, acts);
        listWrap.appendChild(row);
      }
    }
    listCard.append(lHead, listWrap);
    frag.appendChild(listCard);

    pane.replaceChildren(frag);
  }

  function renderWebhooksPane() {
    const pane = document.getElementById("au-pane-webhooks");
    if (!pane) return;
    if (!isSignedIn()) {
      renderSignInPrompt(pane, "Sign in to your workspace server in Settings to configure HMAC-SHA256 outbound webhooks for n8n, Make, and Zapier.");
      return;
    }

    const frag = document.createDocumentFragment();
    const editingWh = editingWebhookId ? webhooks.find((w) => String(w.id) === String(editingWebhookId)) || null : null;

    // One-time HMAC signing secret callout (in-memory only)
    if (pendingWebhookSecret) {
      const box = el("div", "ah-secret-callout mb4");
      box.setAttribute("role", "status");
      const head = el("div", "ah-secret-head");
      head.append(
        el("strong", "", `Webhook HMAC signing secret: ${pendingWebhookSecret.name}`),
        el("span", "mod-badge warn", "Shown once · Verify X-Omni-Signature-256")
      );
      const pre = el("pre", "mcp-snippet-box ah-secret-code");
      pre.tabIndex = 0;
      pre.appendChild(el("code", "", pendingWebhookSecret.secret));
      const acts = el("div", "row mt2");
      const cp = el("button", "btn small", "Copy signing secret");
      cp.type = "button";
      cp.addEventListener("click", () => copyAutoText(pendingWebhookSecret.secret, cp, "Signing secret copied."));
      const clr = el("button", "ghost small", "Clear from screen");
      clr.type = "button";
      clr.addEventListener("click", () => {
        pendingWebhookSecret = null;
        renderWebhooksPane();
      });
      acts.append(cp, clr);
      box.append(
        head,
        el("p", "hintline", pendingWebhookSecret.warning || "Verify HMAC-SHA256 using header X-Omni-Signature-256: t=<unix>,v1=<hex> in n8n, Make, or Zapier."),
        pre,
        acts
      );
      frag.appendChild(box);
    }

    // Create / Edit Webhook Form
    const formCard = el("div", "mod-card au-auto-card");
    const fHead = el("div", "mod-card-head");
    const fLeft = el("div");
    fLeft.append(
      el("h2", "", editingWh ? `Edit Webhook: ${editingWh.name}` : "Outbound Webhooks (PZ-057 · n8n / Make / Zapier Ready)"),
      el("p", "hintline", "Every delivery is SSRF-blocked, signed with HMAC-SHA256 (X-Omni-Signature-256, X-Omni-Event, X-Omni-Delivery), and retried with exponential backoff.")
    );
    const refBtn = el("button", "ghost small", "Refresh webhooks");
    refBtn.type = "button";
    refBtn.addEventListener("click", () => void loadWebhooks());
    fHead.append(fLeft, refBtn);

    const form = el("form", "ah-form");
    form.noValidate = true;

    const g1 = el("div", "mod-form-grid");
    const nameF = el("div", "field");
    const nameL = el("label", "flabel", "Webhook name");
    nameL.htmlFor = "au-wh-name";
    const nameInp = el("input");
    nameInp.id = "au-wh-name";
    nameInp.required = true;
    nameInp.maxLength = 100;
    nameInp.placeholder = "e.g. n8n Publish Notifier";
    nameInp.value = editingWh?.name || "";
    nameF.append(nameL, nameInp);

    const urlF = el("div", "field");
    const urlL = el("label", "flabel", "Destination URL (HTTPS)");
    urlL.htmlFor = "au-wh-url";
    const urlInp = el("input");
    urlInp.id = "au-wh-url";
    urlInp.type = "url";
    urlInp.required = true;
    urlInp.placeholder = "https://hooks.n8n.example/webhook/omnisocial";
    urlInp.value = editingWh?.url || "";
    urlF.append(urlL, urlInp);
    g1.append(nameF, urlF);

    const evFs = el("fieldset", "cr-check-grid ah-scope-grid");
    evFs.appendChild(el("legend", "flabel", "Subscribed Events"));
    const existingEvSet = new Set(Array.isArray(editingWh?.events) ? editingWh.events : []);
    const evChecks = [];
    for (const ev of WEBHOOK_EVENTS) {
      const lbl = el("label", "dc-check ah-check-compact");
      const cb = el("input");
      cb.type = "checkbox";
      cb.value = ev.id;
      cb.checked = editingWh ? existingEvSet.has(ev.id) : ev.defaultOn;
      evChecks.push(cb);
      lbl.append(cb, el("span", "", ev.label));
      evFs.appendChild(lbl);
    }

    const enabledLbl = el("label", "dc-check");
    const enabledCb = el("input");
    enabledCb.type = "checkbox";
    enabledCb.checked = editingWh ? Boolean(editingWh.enabled) : true;
    enabledLbl.append(enabledCb, el("span", "", "Webhook enabled"));

    const errEl = el("p", "field-error");
    errEl.setAttribute("role", "alert");

    const btnRow = el("div", "row");
    const saveBtn = el("button", "btn small", editingWh ? "Update webhook" : "Create webhook");
    saveBtn.type = "submit";
    btnRow.appendChild(saveBtn);
    if (editingWh) {
      const cancelBtn = el("button", "ghost small", "Cancel edit");
      cancelBtn.type = "button";
      cancelBtn.addEventListener("click", () => {
        editingWebhookId = "";
        renderWebhooksPane();
      });
      btnRow.appendChild(cancelBtn);
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      errEl.textContent = "";
      const name = cleanStr(nameInp.value, 100);
      const url = cleanStr(urlInp.value, 500);
      const events = evChecks.filter((c) => c.checked).map((c) => c.value);
      if (!name) {
        errEl.textContent = "Enter a webhook name.";
        nameInp.focus();
        return;
      }
      if (!/^https:\/\//i.test(url)) {
        errEl.textContent = "Enter a valid public https:// destination URL.";
        urlInp.focus();
        return;
      }
      if (!events.length) {
        errEl.textContent = "Select at least one event.";
        return;
      }
      saveBtn.disabled = true;
      try {
        const body = {
          ...(activeWorkspaceId() ? { workspace_id: activeWorkspaceId() } : {}),
          name,
          url,
          events,
          enabled: enabledCb.checked,
        };
        if (editingWh) {
          await hooks().beFetch("/api/webhooks/" + encodeURIComponent(String(editingWh.id)) + wsQuery(), {
            method: "PATCH",
            body: JSON.stringify(body),
          });
          editingWebhookId = "";
          notify(`Updated webhook "${name}".`);
        } else {
          const res = await hooks().beFetch("/api/webhooks", {
            method: "POST",
            body: JSON.stringify(body),
          });
          if (typeof res?.signing_secret === "string" && res.signing_secret) {
            pendingWebhookSecret = { name, secret: res.signing_secret, warning: res?.warning || "" };
          }
          notify(`Created webhook "${name}".`);
        }
        await loadWebhooks();
      } catch (err) {
        errEl.textContent = err?.message || "Could not save webhook.";
      } finally {
        if (saveBtn.isConnected) saveBtn.disabled = false;
      }
    });

    form.append(g1, evFs, enabledLbl, errEl, btnRow);
    formCard.append(fHead, form);
    frag.appendChild(formCard);

    // Webhooks list + delivery logs
    const listCard = el("div", "mod-card au-auto-card mt4");
    const lHead = el("div", "mod-card-head");
    lHead.append(
      el("h3", "", `Outbound Webhooks & Delivery Log (${webhooks.length})`),
      el("span", "meta-text", "Compatible with packages/n8n-node, Make HTTP modules, and Zapier Catch Hook")
    );
    const listWrap = el("div", "list");
    if (!webhooks.length) {
      const empty = el("div", "empty");
      empty.append(
        el("strong", "", "No outbound webhooks yet"),
        el("span", "", "Create a webhook above to push signed events to n8n, Make, Zapier, or your own server.")
      );
      listWrap.appendChild(empty);
    } else {
      for (const wh of webhooks) {
        const isEnabled = wh.enabled !== 0 && wh.enabled !== false;
        const evList = Array.isArray(wh.events) ? wh.events : [];
        const deliveries = webhookDeliveriesById.get(String(wh.id)) || (Array.isArray(wh.recent_deliveries) ? wh.recent_deliveries : []);

        const row = el("div", "item au-wh-item");
        const main = el("div", "main");
        const top = el("div", "meta");
        top.append(
          el("strong", "", wh.name || "Webhook"),
          el("span", "mod-badge " + (isEnabled ? "ok" : "warn"), isEnabled ? "Enabled" : "Disabled"),
          el("span", "au-meta-pill", `${evList.length} event${evList.length === 1 ? "" : "s"}`)
        );
        const pills = el("div", "ah-pill-row");
        for (const ev of evList) pills.appendChild(el("span", "au-meta-pill", ev));
        main.append(top, el("div", "desc", `${wh.url} · Created: ${formatAutoDate(wh.created_at)}`), pills);

        const fb = webhookTestFeedback.get(String(wh.id));
        if (fb) {
          const fbEl = el("p", "dc-status-msg", fb.text);
          fbEl.dataset.state = fb.ok ? "ok" : "err";
          main.appendChild(fbEl);
        }

        if (deliveries.length) {
          const det = el("details", "au-delivery-details mt2");
          det.appendChild(el("summary", "", `Recent deliveries (${deliveries.length})`));
          const ul = el("ul", "mod-timeline");
          for (const d of deliveries.slice(0, 6)) {
            const li = document.createElement("li");
            const ok = Boolean(d.success);
            li.append(
              el(
                "div",
                "mod-timeline-meta",
                `${d.event_type || "event"} · ${ok ? "OK" : "FAILED"} (HTTP ${d.status_code ?? "—"}, attempt ${d.attempt ?? 1}) · ${formatAutoDate(d.delivered_at)}`
              ),
              d.error ? el("div", "desc", `Error: ${d.error}`) : el("div", "desc", "HMAC-SHA256 signed delivery recorded.")
            );
            ul.appendChild(li);
          }
          det.appendChild(ul);
          main.appendChild(det);
        }

        const acts = el("div", "acts");
        const testBtn = el("button", "btn small", "Send Test Event");
        testBtn.type = "button";
        testBtn.addEventListener("click", async () => {
          testBtn.disabled = true;
          testBtn.textContent = "Sending...";
          try {
            const res = await hooks().beFetch(
              "/api/webhooks/" + encodeURIComponent(String(wh.id)) + "/test" + wsQuery(),
              { method: "POST", body: "{}" }
            );
            const deliv = res?.delivery || {};
            const ok = Boolean(deliv.success);
            const text = ok
              ? `Test event delivered (HTTP ${deliv.status_code || 200}, HMAC-SHA256 signed).`
              : `Test delivery failed (HTTP ${deliv.status_code || 0}${deliv.error ? ": " + deliv.error : ""}).`;
            webhookTestFeedback.set(String(wh.id), { ok, text });
            notify(text);
            await loadWebhookDeliveries(wh.id);
          } catch (err) {
            const msg = err?.message || "Test event failed.";
            webhookTestFeedback.set(String(wh.id), { ok: false, text: msg });
            notify("Webhook test failed: " + msg);
            renderWebhooksPane();
          } finally {
            if (testBtn.isConnected) {
              testBtn.disabled = false;
              testBtn.textContent = "Send Test Event";
            }
          }
        });

        const logBtn = el("button", "ghost small", "Log");
        logBtn.type = "button";
        logBtn.addEventListener("click", () => void loadWebhookDeliveries(wh.id));

        const editBtn = el("button", "ghost small", "Edit");
        editBtn.type = "button";
        editBtn.addEventListener("click", () => {
          editingWebhookId = String(wh.id);
          renderWebhooksPane();
        });

        const delBtn = el("button", "ghost small danger-text", "Delete");
        delBtn.type = "button";
        delBtn.addEventListener("click", async () => {
          const ok = hooks()?.askConfirm
            ? await hooks().askConfirm(`Delete webhook "${wh.name}"?`, { safeDefault: true, okLabel: "Delete webhook" })
            : true;
          if (!ok) return;
          delBtn.disabled = true;
          try {
            await hooks().beFetch("/api/webhooks/" + encodeURIComponent(String(wh.id)) + wsQuery(), { method: "DELETE" });
            webhookDeliveriesById.delete(String(wh.id));
            webhookTestFeedback.delete(String(wh.id));
            if (editingWebhookId === String(wh.id)) editingWebhookId = "";
            notify(`Deleted webhook "${wh.name}".`);
            await loadWebhooks();
          } catch (err) {
            notify("Could not delete webhook: " + (err?.message || "Server error."));
          } finally {
            if (delBtn.isConnected) delBtn.disabled = false;
          }
        });

        acts.append(testBtn, logBtn, editBtn, delBtn);
        row.append(main, acts);
        listWrap.appendChild(row);
      }
    }
    listCard.append(lHead, listWrap);
    frag.appendChild(listCard);

    pane.replaceChildren(frag);
  }

  function renderShortLinksPane() {
    const pane = document.getElementById("au-pane-shortlinks");
    if (!pane) return;
    if (!isSignedIn()) {
      renderSignInPrompt(pane, "Sign in to your workspace server in Settings to create /r/:slug shortlinks and inspect privacy-preserving click stats.");
      return;
    }

    const frag = document.createDocumentFragment();
    const baseUrl = String(hooks()?.getBackend?.()?.url || "").trim().replace(/\/+$/, "");

    // Create Shortlink card
    const formCard = el("div", "mod-card au-auto-card");
    const fHead = el("div", "mod-card-head");
    const fLeft = el("div");
    fLeft.append(
      el("h2", "", "Shortlinks & Privacy-Safe Click Stats (PZ-058)"),
      el("p", "hintline", "Create $0 self-hosted /r/:slug redirect links (zero PII/IP storage) or route through BYOK Dub, Short.io, Kutt, or LinkDrip.")
    );
    const refBtn = el("button", "ghost small", "Refresh links");
    refBtn.type = "button";
    refBtn.addEventListener("click", () => void loadShortLinks());
    fHead.append(fLeft, refBtn);

    const form = el("form", "ah-form");
    form.noValidate = true;

    const g1 = el("div", "mod-form-grid");
    const urlF = el("div", "field");
    const urlL = el("label", "flabel", "Destination URL (http/https)");
    urlL.htmlFor = "au-sl-url";
    const urlInp = el("input");
    urlInp.id = "au-sl-url";
    urlInp.type = "url";
    urlInp.required = true;
    urlInp.placeholder = "https://example.com/launch?utm_source=bluesky";
    urlF.append(urlL, urlInp);

    const slugF = el("div", "field");
    const slugL = el("label", "flabel", "Custom slug (optional, 3–48 chars)");
    slugL.htmlFor = "au-sl-slug";
    const slugInp = el("input");
    slugInp.id = "au-sl-slug";
    slugInp.maxLength = 48;
    slugInp.autocomplete = "off";
    slugInp.placeholder = "e.g. launch-2026";
    slugF.append(slugL, slugInp);

    const provF = el("div", "field");
    const provL = el("label", "flabel", "Shortener provider");
    provL.htmlFor = "au-sl-provider";
    const provSel = el("select");
    provSel.id = "au-sl-provider";
    for (const p of SHORTLINK_PROVIDERS) provSel.appendChild(new Option(p.label, p.id));
    provF.append(provL, provSel);

    g1.append(urlF, slugF, provF);

    // Optional BYOK fields (shown only when provider !== 'local'; memory-only, never stored in browser storage)
    const byokWrap = el("div", "mod-form-grid");
    byokWrap.hidden = true;
    const keyF = el("div", "field");
    const keyL = el("label", "flabel", "Provider API Key (sent once to server, never stored in browser)");
    keyL.htmlFor = "au-sl-byok-key";
    const keyInp = el("input");
    keyInp.id = "au-sl-byok-key";
    keyInp.type = "password";
    keyInp.autocomplete = "off";
    keyInp.placeholder = "Paste BYOK provider API key";
    keyF.append(keyL, keyInp);

    const domF = el("div", "field");
    const domL = el("label", "flabel", "Custom BYOK domain (optional)");
    domL.htmlFor = "au-sl-byok-domain";
    const domInp = el("input");
    domInp.id = "au-sl-byok-domain";
    domInp.autocomplete = "off";
    domInp.placeholder = "e.g. go.yourdomain.com";
    domF.append(domL, domInp);
    byokWrap.append(keyF, domF);

    provSel.addEventListener("change", () => {
      byokWrap.hidden = provSel.value === "local";
    });

    const errEl = el("p", "field-error");
    errEl.setAttribute("role", "alert");
    const saveBtn = el("button", "btn small", "Create shortlink");
    saveBtn.type = "submit";

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      errEl.textContent = "";
      const targetUrl = cleanStr(urlInp.value, 2048);
      const slug = cleanStr(slugInp.value, 48);
      const provider = provSel.value || "local";
      if (!/^https?:\/\//i.test(targetUrl)) {
        errEl.textContent = "Enter a valid http:// or https:// destination URL.";
        urlInp.focus();
        return;
      }
      if (provider !== "local" && !keyInp.value.trim()) {
        errEl.textContent = `Enter a BYOK API key for ${provider} (or switch to Local /r/).`;
        keyInp.focus();
        return;
      }
      saveBtn.disabled = true;
      try {
        await hooks().beFetch("/api/short-links", {
          method: "POST",
          body: JSON.stringify({
            ...(activeWorkspaceId() ? { workspace_id: activeWorkspaceId() } : {}),
            target_url: targetUrl,
            ...(slug ? { slug } : {}),
            provider,
            ...(provider !== "local" ? { provider_api_key: keyInp.value.trim() } : {}),
            ...(provider !== "local" && domInp.value.trim() ? { domain: domInp.value.trim() } : {}),
          }),
        });
        urlInp.value = "";
        slugInp.value = "";
        keyInp.value = "";
        notify("Shortlink created.");
        await loadShortLinks();
      } catch (err) {
        errEl.textContent = err?.message || "Could not create shortlink.";
      } finally {
        if (saveBtn.isConnected) saveBtn.disabled = false;
      }
    });

    form.append(g1, byokWrap, errEl, saveBtn);
    formCard.append(fHead, form);
    frag.appendChild(formCard);

    // Shortlinks list
    const listCard = el("div", "mod-card au-auto-card mt4");
    const lHead = el("div", "mod-card-head");
    lHead.append(
      el("h3", "", `Active Shortlinks (${shortLinks.length})`),
      el("span", "meta-text", "302 redirects · daily-salted UA hash · zero IP/PII saved")
    );
    const listWrap = el("div", "list");
    if (!shortLinks.length) {
      const empty = el("div", "empty");
      empty.append(
        el("strong", "", "No shortlinks yet"),
        el("span", "", "Create a /r/:slug link above to track click counts cleanly across your channels.")
      );
      listWrap.appendChild(empty);
    } else {
      for (const link of shortLinks) {
        const displayUrl = link.external_short_url || link.short_url || (baseUrl ? `${baseUrl}/r/${link.slug}` : `/r/${link.slug}`);
        const stats = shortLinkStatsById.get(String(link.id));
        const clickCount = stats ? stats.clicks_count : (Number(link.clicks_count) || 0);

        const row = el("div", "item");
        const main = el("div", "main");
        const top = el("div", "meta");
        top.append(
          el("code", "ah-uri-code", displayUrl),
          el("span", "mod-badge accent", link.provider || "local"),
          el("span", "mod-badge ok", `${clickCount} click${clickCount === 1 ? "" : "s"}`)
        );
        main.append(
          top,
          el("div", "desc", `Target: ${link.target_url} · Created: ${formatAutoDate(link.created_at)}`)
        );

        if (stats) {
          const statBox = el("div", "au-stats-box mt2");
          if (!stats.recent_clicks.length) {
            statBox.appendChild(el("p", "meta-text", "No clicks recorded yet for this shortlink."));
          } else {
            const ul = el("ul", "mod-timeline");
            for (const c of stats.recent_clicks.slice(0, 6)) {
              const li = document.createElement("li");
              li.append(
                el(
                  "div",
                  "mod-timeline-meta",
                  `${formatAutoDate(c.clicked_at)} · Referrer: ${c.referrer || "Direct"} · Country: ${c.country || "—"}`
                )
              );
              ul.appendChild(li);
            }
            statBox.appendChild(ul);
          }
          main.appendChild(statBox);
        }

        const acts = el("div", "acts");
        const cpBtn = el("button", "ghost small", "Copy URL");
        cpBtn.type = "button";
        cpBtn.addEventListener("click", () => copyAutoText(displayUrl, cpBtn, "Shortlink copied."));

        const statsBtn = el("button", "ghost small", "Click stats");
        statsBtn.type = "button";
        statsBtn.addEventListener("click", () => void loadShortLinkStats(link.id));

        const delBtn = el("button", "ghost small danger-text", "Delete");
        delBtn.type = "button";
        delBtn.addEventListener("click", async () => {
          const ok = hooks()?.askConfirm
            ? await hooks().askConfirm(`Delete shortlink /r/${link.slug}?`, { safeDefault: true, okLabel: "Delete shortlink" })
            : true;
          if (!ok) return;
          delBtn.disabled = true;
          try {
            await hooks().beFetch("/api/short-links/" + encodeURIComponent(String(link.id)) + wsQuery(), { method: "DELETE" });
            shortLinkStatsById.delete(String(link.id));
            notify(`Deleted shortlink /r/${link.slug}.`);
            await loadShortLinks();
          } catch (err) {
            notify("Could not delete shortlink: " + (err?.message || "Server error."));
          } finally {
            if (delBtn.isConnected) delBtn.disabled = false;
          }
        });

        acts.append(cpBtn, statsBtn, delBtn);
        row.append(main, acts);
        listWrap.appendChild(row);
      }
    }
    listCard.append(lHead, listWrap);
    frag.appendChild(listCard);

    pane.replaceChildren(frag);
  }

  function selectAutomationTab(tabId) {
    const sec = document.getElementById("s-campaigns");
    if (!sec) return;
    const valid = ["rss", "webhooks", "shortlinks"];
    activeAutoTab = valid.includes(tabId) ? tabId : "";

    const isAuto = Boolean(activeAutoTab);
    if (isAuto) {
      // Hide native Campaigns panes & deselect native tab buttons without modifying campaigns-ai.js internals
      for (const pid of ["camp-pane-ads", "camp-pane-aidm", "camp-pane-mcp"]) {
        const p = document.getElementById(pid);
        if (p) p.hidden = true;
      }
      sec.querySelectorAll("[data-camp-tab]").forEach((b) => {
        b.setAttribute("aria-selected", "false");
        b.tabIndex = -1;
      });
    }

    sec.querySelectorAll("[data-au-camp-tab]").forEach((b) => {
      const on = b.dataset.auCampTab === activeAutoTab;
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
    });

    for (const tid of valid) {
      const pane = document.getElementById("au-pane-" + tid);
      if (pane) pane.hidden = activeAutoTab !== tid;
    }

    if (activeAutoTab === "rss") {
      renderRssPane();
      if (isSignedIn()) void loadRssFeeds();
    } else if (activeAutoTab === "webhooks") {
      renderWebhooksPane();
      if (isSignedIn()) void loadWebhooks();
    } else if (activeAutoTab === "shortlinks") {
      renderShortLinksPane();
      if (isSignedIn()) void loadShortLinks();
    }
  }

  function ensureCampaignAutomationTabs() {
    const sec = document.getElementById("s-campaigns");
    const mountedRoot = document.getElementById("camp-mounted");
    const tablist = mountedRoot?.querySelector('.mod-tabs[role="tablist"]');
    if (!sec || !mountedRoot || !tablist) return;

    if (!document.getElementById("au-tab-rss")) {
      const defs = [
        ["rss", "RSS Auto-Post"],
        ["webhooks", "Webhooks"],
        ["shortlinks", "Shortlinks"],
      ];
      for (const [id, label] of defs) {
        const btn = el("button", "", label);
        btn.type = "button";
        btn.id = "au-tab-" + id;
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-controls", "au-pane-" + id);
        btn.dataset.auCampTab = id;
        btn.setAttribute("aria-selected", String(activeAutoTab === id));
        btn.tabIndex = activeAutoTab === id ? 0 : -1;
        btn.addEventListener("click", () => selectAutomationTab(id));
        tablist.appendChild(btn);

        const pane = el("div", "au-auto-pane");
        pane.id = "au-pane-" + id;
        pane.setAttribute("role", "tabpanel");
        pane.setAttribute("aria-labelledby", btn.id);
        pane.hidden = activeAutoTab !== id;
        mountedRoot.appendChild(pane);
      }

      // When any native Campaigns tab is clicked, cleanly hide Phase 2 automation panes
      if (sec.dataset.auCampTabsBound !== "1") {
        sec.dataset.auCampTabsBound = "1";
        sec.addEventListener(
          "click",
          (e) => {
            const nativeTab = e.target instanceof Element ? e.target.closest("[data-camp-tab]") : null;
            if (nativeTab && activeAutoTab) {
              selectAutomationTab("");
            }
          },
          true
        );
      }
    }
  }

  function mountCampaignAutomations() {
    const sec = document.getElementById("s-campaigns");
    if (!sec) return;
    ensureCampaignAutomationTabs();
    if (!campAutoObserver && typeof MutationObserver === "function") {
      campAutoObserver = new MutationObserver(() => ensureCampaignAutomationTabs());
      campAutoObserver.observe(sec, { childList: true });
    }
    if (typeof window !== "undefined") {
      window.addEventListener("pagehide", () => {
        pendingWebhookSecret = null;
      });
    }
  }

  function boot() {
    if (mounted) return;
    if (!document.getElementById("s-calendar")) return;
    mounted = true;
    mountCalendarExtensions();
    if (shouldRestoreListView()) setExtendedView("list");
    mountClientGroupsUI();
    mountCampaignAutomations();
    void loadCustomers();
  }

  window.OmniAutomationsUI = Object.freeze({
    init: boot,
    loadCustomers,
    getCustomers: () => customers.map((c) => ({ ...c })),
    getActiveCustomerId: () => activeCustomerId,
    clientGroupForWorkspace,
    snapshotClientFilter,
    resolveClientFilter,
    renderCalendarClientFilter,
    matchesClientGroup,
    renderQueueClientBanner,
    setActiveCustomerId,
    openClientGroupsModal,
    setCalendarView: setExtendedView,
    getCalendarView: () => extView || hooks()?.getCalendarState?.()?.calView || "month",
    reschedulePost,
    selectAutomationTab,
    loadRssFeeds,
    loadWebhooks,
    loadShortLinks,
    refreshViews: () => {
      enhanceNativeCalendarDrag();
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
